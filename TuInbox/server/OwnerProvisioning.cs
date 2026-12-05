using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;

namespace TuInbox;

public static class OwnerProvisioning
{
    public static async Task Run(InboxDb db, SiteStore site)
    {
        string username, password, name;
        if (Console.IsInputRedirected)
        {
            var input = JsonSerializer.Deserialize<JsonElement>(await Console.In.ReadToEndAsync());
            username = input.GetProperty("username").GetString() ?? "";
            password = input.GetProperty("password").GetString() ?? "";
            name = input.GetProperty("name").GetString() ?? "";
        }
        else
        {
            Console.Write("Username: "); username = Console.ReadLine() ?? "";
            Console.Write("Display name: "); name = Console.ReadLine() ?? "";
            Console.Write("Password (hidden, at least 8 characters): "); password = "";
            while (true)
            {
                var key = Console.ReadKey(true);
                if (key.Key == ConsoleKey.Enter) break;
                if (key.Key == ConsoleKey.Backspace) { if (password.Length > 0) password = password[..^1]; }
                else if (!char.IsControl(key.KeyChar)) password += key.KeyChar;
            }
            Console.WriteLine();
        }
        username = username.Trim().ToLowerInvariant(); name = name.Trim();
        if (!Regex.IsMatch(username, "^[a-z0-9][a-z0-9._-]{2,39}$") || password.Length is < 8 or > 200 || name.Length is < 1 or > 100)
            throw new InvalidOperationException("Invalid owner details. No password was saved.");
        await site.Update(async data =>
        {
            var current = data.OwnerAccountId == null ? null : await db.Accounts.SingleOrDefaultAsync(u => u.Id == data.OwnerAccountId);
            var match = await db.Accounts.SingleOrDefaultAsync(u => u.UserName == username);
            if (current != null && (match != null && match.Id != current.Id || current.UserName != null && current.UserName != username))
                throw new InvalidOperationException("A different website owner exists. No changes made.");
            var account = current ?? match;
            await using var tx = await db.Database.BeginTransactionAsync();
            if (account == null)
            {
                // Reserved .invalid address is an internal identifier, never a public contact.
                account = new Account { UserName = username, Name = name, Email = username + "@users.invalid" };
                db.Accounts.Add(account);
            }
            account.UserName = username; account.Name = name; account.PasswordHash = Passwords.Hash(password);
            account.Stamp = Ids.New(); account.Disabled = false;
            if (!await db.Members.AnyAsync(m => m.UserId == account.Id && m.Active && m.Role == "owner"))
            {
                var shop = new Shop { Name = "Không gian của Tú" }; db.Shops.Add(shop);
                db.Members.Add(new Member { ShopId = shop.Id, UserId = account.Id, Role = "owner" });
                db.Templates.Add(new ReplyTemplate { ShopId = shop.Id, Title = "Lời chào", Shortcut = "chao", Content = "Chào {{ten}}, mình có thể hỗ trợ gì cho bạn?" });
            }
            await db.SaveChangesAsync(); await tx.CommitAsync();
            data.OwnerAccountId = account.Id; data.Profile.Name = name;
            if (string.IsNullOrWhiteSpace(data.Profile.Projects)) data.Profile.Projects = "Tú Space — Website cá nhân và không gian làm việc đa năng.\nHộp thư đa kênh, quản lý công việc, trợ lý AI và thư viện nhạc trong cùng một ứng dụng.";
        });
        Console.WriteLine("Website owner configured. Sign in with your username. Password stored as a salted hash.");
    }
}
