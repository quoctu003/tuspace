using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace TuInbox;

public static class PostgresConfig
{
    public static string? ResolveConnectionString(IConfiguration config)
    {
        var raw = config["DATABASE_URL"]
            ?? Environment.GetEnvironmentVariable("DATABASE_URL")
            ?? config.GetConnectionString("Postgres");
        if (string.IsNullOrWhiteSpace(raw)) return null;
        raw = raw.Trim();

        if (raw.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase) ||
            raw.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase))
        {
            var uri = new Uri(raw);
            var userInfo = uri.UserInfo.Split(':', 2);
            var user = Uri.UnescapeDataString(userInfo[0]);
            var pass = userInfo.Length > 1 ? Uri.UnescapeDataString(userInfo[1]) : "";
            var dbName = uri.AbsolutePath.Trim('/');
            if (string.IsNullOrWhiteSpace(dbName)) dbName = "postgres";

            var builder = new NpgsqlConnectionStringBuilder
            {
                Host = uri.Host,
                Port = uri.Port > 0 ? uri.Port : 5432,
                Username = user,
                Password = pass,
                Database = dbName,
                SslMode = SslMode.Require,
                Pooling = true,
                MaxPoolSize = 15,
                KeepAlive = 30,
                Timeout = 20,
                CommandTimeout = 30
            };
            return builder.ConnectionString;
        }

        return raw;
    }

    public static bool IsPostgres(InboxDb db) =>
        db.Database.ProviderName?.Contains("Npgsql", StringComparison.OrdinalIgnoreCase) == true;
}

public static class CloudBlobStore
{
    public const string SiteConfigKey = "site-private.json";

    public static async Task SaveAsync(InboxDb db, string key, byte[] bytes, CancellationToken ct = default)
    {
        if (!PostgresConfig.IsPostgres(db)) return;
        var row = await db.CloudBlobs.SingleOrDefaultAsync(b => b.Key == key, ct);
        if (row == null)
        {
            db.CloudBlobs.Add(new CloudBlob { Key = key, Data = bytes, UpdatedAt = DateTime.UtcNow });
        }
        else
        {
            row.Data = bytes;
            row.UpdatedAt = DateTime.UtcNow;
        }
        await db.SaveChangesAsync(ct);
    }

    public static async Task<byte[]?> LoadAsync(InboxDb db, string key, CancellationToken ct = default)
    {
        if (!PostgresConfig.IsPostgres(db)) return null;
        var row = await db.CloudBlobs.AsNoTracking().SingleOrDefaultAsync(b => b.Key == key, ct);
        return row?.Data;
    }

    public static async Task DeleteAsync(InboxDb db, string key, CancellationToken ct = default)
    {
        if (!PostgresConfig.IsPostgres(db)) return;
        await db.CloudBlobs.Where(b => b.Key == key).ExecuteDeleteAsync(ct);
    }
}

public static class LocalToPostgresMigrator
{
    public static async Task RunAsync(string localDataRoot, IServiceProvider cloudServices)
    {
        var sqlitePath = Path.Combine(localDataRoot, "inbox.db");
        if (!File.Exists(sqlitePath))
            throw new InvalidOperationException("Local SQLite database not found at: " + sqlitePath);

        var sqliteOpts = new DbContextOptionsBuilder<InboxDb>()
            .UseSqlite("Data Source=" + sqlitePath + ";Mode=ReadOnly")
            .Options;

        await using var src = new InboxDb(sqliteOpts);
        using var scope = cloudServices.CreateScope();
        var dst = scope.ServiceProvider.GetRequiredService<InboxDb>();
        var dstSite = scope.ServiceProvider.GetRequiredService<SiteStore>();

        if (!PostgresConfig.IsPostgres(dst))
            throw new InvalidOperationException("Target database is not PostgreSQL. Set DATABASE_URL first.");

        // 1) Sync Accounts, Shops, Members, Templates, Records, Guestbook, Bookings, LoungePosts idempotently
        foreach (var acc in await src.Accounts.AsNoTracking().ToListAsync())
        {
            if (!await dst.Accounts.AnyAsync(x => x.Id == acc.Id || x.Email == acc.Email))
                dst.Accounts.Add(acc);
        }
        foreach (var shop in await src.Shops.AsNoTracking().ToListAsync())
        {
            if (!await dst.Shops.AnyAsync(x => x.Id == shop.Id))
                dst.Shops.Add(shop);
        }
        await dst.SaveChangesAsync();

        foreach (var mem in await src.Members.AsNoTracking().ToListAsync())
        {
            if (!await dst.Members.AnyAsync(x => x.Id == mem.Id || (x.ShopId == mem.ShopId && x.UserId == mem.UserId)))
                dst.Members.Add(mem);
        }
        foreach (var tpl in await src.Templates.AsNoTracking().ToListAsync())
        {
            if (!await dst.Templates.AnyAsync(x => x.Id == tpl.Id))
                dst.Templates.Add(tpl);
        }
        foreach (var rec in await src.Records.AsNoTracking().ToListAsync())
        {
            if (!await dst.Records.AnyAsync(x => x.Id == rec.Id))
                dst.Records.Add(rec);
        }
        foreach (var gb in await src.GuestbookEntries.AsNoTracking().ToListAsync())
        {
            if (!await dst.GuestbookEntries.AnyAsync(x => x.Id == gb.Id))
                dst.GuestbookEntries.Add(gb);
        }
        foreach (var bk in await src.BookingSlots.AsNoTracking().ToListAsync())
        {
            if (!await dst.BookingSlots.AnyAsync(x => x.Id == bk.Id))
                dst.BookingSlots.Add(bk);
        }
        foreach (var lp in await src.LoungePosts.AsNoTracking().ToListAsync())
        {
            if (!await dst.LoungePosts.AnyAsync(x => x.Id == lp.Id))
                dst.LoungePosts.Add(lp);
        }
        foreach (var rc in await src.RecoveryCodes.AsNoTracking().ToListAsync())
        {
            if (!await dst.RecoveryCodes.AnyAsync(x => x.Id == rc.Id))
                dst.RecoveryCodes.Add(rc);
        }
        await dst.SaveChangesAsync();

        foreach (var f in await src.Files.AsNoTracking().ToListAsync())
        {
            var localFile = Path.Combine(localDataRoot, "files", f.Id);
            if (!File.Exists(localFile)) continue;
            await CloudBlobStore.SaveAsync(dst, "file:" + f.Id, await File.ReadAllBytesAsync(localFile));
            if (!await dst.Files.AnyAsync(x => x.Id == f.Id))
                dst.Files.Add(f);
        }
        await dst.SaveChangesAsync();

        // 2) Sync SiteConfiguration (OwnerAccountId, Avatar Photo, CV Profile, Settings & Re-Protected Gemini Keys)
        var siteJsonPath = Path.Combine(localDataRoot, "site-private.json");
        if (File.Exists(siteJsonPath))
        {
            var localCfg = JsonSerializer.Deserialize<SiteConfiguration>(await File.ReadAllTextAsync(siteJsonPath)) ?? new();
            string plainGlobalKey = "";
            var plainUserKeys = new Dictionary<string, string>();
            var keysDir = new DirectoryInfo(Path.Combine(localDataRoot, "keys"));
            if (keysDir.Exists)
            {
                try
                {
                    var localDp = DataProtectionProvider.Create(keysDir, b => b.SetApplicationName("TuInbox"));
                    var localProtector = localDp.CreateProtector("TuSpace.GeminiKeys.v1");
                    if (!string.IsNullOrEmpty(localCfg.GeminiKeyEncrypted))
                        plainGlobalKey = localProtector.Unprotect(localCfg.GeminiKeyEncrypted);
                    foreach (var kv in localCfg.UserGeminiKeys)
                    {
                        if (!string.IsNullOrEmpty(kv.Value))
                            plainUserKeys[kv.Key] = localProtector.Unprotect(kv.Value);
                    }
                }
                catch { }
            }

            await dstSite.Update(d =>
            {
                d.OwnerAccountId = localCfg.OwnerAccountId;
                d.Profile = localCfg.Profile;
                d.Settings = localCfg.Settings;
                d.GeminiModel = localCfg.GeminiModel;
                d.UserGeminiModels = localCfg.UserGeminiModels;
                d.GeminiKeyEncrypted = "";
                d.UserGeminiKeys = new();
                return Task.CompletedTask;
            });

            if (!string.IsNullOrEmpty(plainGlobalKey))
                await dstSite.SetKey(plainGlobalKey, null);
            foreach (var kv in plainUserKeys)
                await dstSite.SetKey(kv.Value, kv.Key);
        }

        Console.WriteLine("Cloud PostgreSQL sync completed: owner account, avatar, CV profile and records persisted.");
    }
}
