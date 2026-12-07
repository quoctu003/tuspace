using Microsoft.EntityFrameworkCore;
using System.Text.Json;

namespace TuInbox;
public static class AdminEndpoints
{
    public static void MapAdmin(this WebApplication app)
    {
        app.MapGet("/api/public/settings", (SiteStore site) => Results.Ok(site.Read().Settings));
        app.MapPut("/api/admin/settings", async (JsonElement input, Tenant tenant, SiteStore site) =>
        {
            if (!site.IsOwner(tenant.UserId)) throw new InboxFault("Chỉ chủ website được chỉnh sửa cài đặt chung.", 403);
            var settings = WebsiteSettings.Parse(input);
            await site.Update(data => { data.Settings = settings; return Task.CompletedTask; });
            return Results.Ok(settings);
        }).RequireAuthorization();
        app.MapPut("/api/admin/season", async (JsonElement input, Tenant tenant, SiteStore site) =>
        {
            if (!site.IsOwner(tenant.UserId)) throw new InboxFault("Chỉ chủ website được chỉnh bốn mùa trang chủ.", 403);
            var season = input.TryGetProperty("defaultSeason", out var s) && s.ValueKind == JsonValueKind.String ? s.GetString() ?? "" : "";
            if (!new[] { "xuan", "ha", "thu", "dong" }.Contains(season)) throw new InboxFault("Mùa không hợp lệ.");
            if (!input.TryGetProperty("autoSeason", out var auto) || auto.ValueKind is not (JsonValueKind.True or JsonValueKind.False)) throw new InboxFault("Tùy chọn tự đổi mùa không hợp lệ.");
            string? eventTheme = null;
            if (input.TryGetProperty("eventTheme", out var et) && et.ValueKind == JsonValueKind.String)
            {
                eventTheme = string.IsNullOrWhiteSpace(et.GetString()) ? "default" : et.GetString()!.Trim();
                if (!new[] { "default", "noel", "tet", "trungthu", "halloween", "auto" }.Contains(eventTheme))
                    throw new InboxFault("Giao diện sự kiện không hợp lệ.");
            }
            PublicProfile? updated = null;
            await site.Update(data =>
            {
                data.Profile.DefaultSeason = season;
                data.Profile.AutoSeason = auto.GetBoolean();
                if (eventTheme != null) data.Profile.EventTheme = eventTheme;
                else if (string.IsNullOrWhiteSpace(data.Profile.EventTheme)) data.Profile.EventTheme = "default";
                data.Profile.MotionEnabled = true;
                updated = data.Profile;
                return Task.CompletedTask;
            });
            return Results.Ok(updated);
        }).RequireAuthorization();
        app.MapGet("/api/admin/overview", async (Tenant tenant, SiteStore site, InboxDb db, IConfiguration config) =>
        {
            if (!site.IsOwner(tenant.UserId)) throw new InboxFault("Chỉ quản trị website được truy cập.", 403);
            return Results.Ok(new
            {
                settings = site.Read().Settings,
                counts = new { accounts = await db.Accounts.CountAsync(), shops = await db.Shops.CountAsync(), conversations = await db.Conversations.CountAsync(c => db.Channels.Any(ch => ch.Id == c.ChannelId && !ch.IsDemo && ch.Type != "simulator")), channels = await db.Channels.CountAsync(c => !c.IsDemo && c.Type != "simulator"), loungePosts = await db.LoungePosts.CountAsync(), activeDrops = await db.DropTransfers.CountAsync(d => d.ExpiresAt > DateTime.UtcNow), guestbookEntries = await db.GuestbookEntries.CountAsync(), pendingBookings = await db.BookingSlots.CountAsync(b => b.Status == "pending") },
                accounts = await db.Accounts.OrderByDescending(u => u.CreatedAt).Select(u => new { u.Id, u.Name, u.UserName, email = u.UserName == null ? u.Email : "", u.CreatedAt, u.Disabled, isSiteOwner = u.Id == site.Read().OwnerAccountId }).ToListAsync(),
                deployment = new { environment = app.Environment.EnvironmentName, publicOrigin = SocialLogin.NormalizeOrigin(config["PublicOrigin"]) is { Length: > 0 } envOrigin ? envOrigin : site.Read().PublicOrigin, database = PostgresConfig.IsPostgres(db) ? "PostgreSQL (Cloud)" : "SQLite", storageLimitBytes = config.GetValue<long?>("Storage:MaxShopBytes") ?? 104857600L, geminiConfigured = site.HasKey(tenant.UserId), aiModel = site.ModelFor(tenant.UserId), httpsRequired = !app.Environment.IsDevelopment() }
            });
        }).RequireAuthorization();
        app.MapPatch("/api/admin/accounts/{id}", async (string id, JsonElement input, Tenant tenant, SiteStore site, InboxDb db) =>
        {
            if (!site.IsOwner(tenant.UserId)) throw new InboxFault("Chỉ quản trị website được truy cập.", 403);
            if (site.IsOwner(id)) throw new InboxFault("Không thể khóa tài khoản chủ website.", 400);
            if (!input.TryGetProperty("disabled", out var disabled) || disabled.ValueKind is not (JsonValueKind.True or JsonValueKind.False)) throw new InboxFault("Trạng thái tài khoản không hợp lệ.");
            var user = await db.Accounts.SingleOrDefaultAsync(u => u.Id == id) ?? throw new InboxFault("Không tìm thấy tài khoản.", 404);
            user.Disabled = disabled.GetBoolean(); user.Stamp = Ids.New();
            tenant.Log(user.Disabled ? "Khóa tài khoản" : "Mở tài khoản", user.Id);
            await db.SaveChangesAsync(); return Results.Ok(new { ok = true });
        }).RequireAuthorization();
    }
}
