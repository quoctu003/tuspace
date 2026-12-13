using Microsoft.EntityFrameworkCore;
using System.Text.Json;

namespace TuInbox;
public static class AdminEndpoints
{
    public static void MapAdmin(this WebApplication app)
    {
        app.MapGet("/api/public/settings", (SiteStore site) => Results.Ok(site.Read().Settings));
        app.MapGet("/api/public/telemetry", async (HttpContext ctx, TelemetryService telemetry, InboxDb db) =>
        {
            var tz = ctx.Request.Query["tz"].FirstOrDefault();
            var dev = ctx.Request.Query["dev"].FirstOrDefault();
            telemetry.RecordVisit(ctx, tz, dev);
            var sw = System.Diagnostics.Stopwatch.StartNew();
            var dbOk = false;
            try { dbOk = await db.Database.CanConnectAsync(); } catch { }
            sw.Stop();
            return Results.Ok(new
            {
                dbOk,
                latencyMs = Math.Max(1, sw.ElapsedMilliseconds),
                telemetry = telemetry.BuildPublicSnapshot(db)
            });
        }).RequireRateLimiting("contact-read");
        app.MapGet("/api/admin/telemetry", async (Tenant tenant, SiteStore site, TelemetryService telemetry, InboxDb db) =>
        {
            if (!site.IsOwner(tenant.UserId)) throw new InboxFault("Chỉ chủ website được xem thống kê khách truy cập ẩn danh.", 403);
            var sw = System.Diagnostics.Stopwatch.StartNew();
            var dbOk = false;
            try { dbOk = await db.Database.CanConnectAsync(); } catch { }
            sw.Stop();
            return Results.Ok(new
            {
                dbOk,
                latencyMs = Math.Max(1, sw.ElapsedMilliseconds),
                telemetry = telemetry.BuildAdminSnapshot(db)
            });
        }).RequireAuthorization();
        app.MapPost("/api/admin/changelog", async (JsonElement input, Tenant tenant, SiteStore site) =>
        {
            if (!site.IsOwner(tenant.UserId)) throw new InboxFault("Chỉ chủ website được đăng nhật ký cập nhật.", 403);
            var version = input.TryGetProperty("version", out var v) && v.ValueKind == JsonValueKind.String ? v.GetString()?.Trim() ?? "" : "";
            var category = input.TryGetProperty("category", out var c) && c.ValueKind == JsonValueKind.String ? c.GetString()?.Trim() ?? "feature" : "feature";
            var title = input.TryGetProperty("title", out var t) && t.ValueKind == JsonValueKind.String ? t.GetString()?.Trim() ?? "" : "";
            var summary = input.TryGetProperty("summary", out var sm) && sm.ValueKind == JsonValueKind.String ? sm.GetString()?.Trim() ?? "" : "";
            var rawHighlights = input.TryGetProperty("highlights", out var hl) && hl.ValueKind == JsonValueKind.String ? hl.GetString() ?? "" : "";
            if (version.Length is < 2 or > 24 || title.Length is < 2 or > 140 || summary.Length is < 2 or > 600)
                throw new InboxFault("Hãy nhập phiên bản, tiêu đề và mô tả cập nhật hợp lệ.");
            if (!new[] { "3d", "feature", "security", "infra" }.Contains(category)) category = "feature";
            var highlights = rawHighlights.Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries).Take(6).ToList();
            var entry = new SiteChangelogEntry
            {
                Id = Ids.New(),
                Version = version,
                Date = DateTime.UtcNow.ToString("yyyy-MM-dd"),
                Category = category,
                Title = title,
                Summary = summary,
                Highlights = highlights
            };
            await site.Update(data =>
            {
                if (data.Changelog.Count == 0) data.Changelog = TelemetryService.DefaultChangelog();
                data.Changelog.Insert(0, entry);
                if (data.Changelog.Count > 25) data.Changelog = data.Changelog.Take(25).ToList();
                return Task.CompletedTask;
            });
            return Results.Ok(entry);
        }).RequireAuthorization();
        app.MapDelete("/api/admin/changelog/{id}", async (string id, Tenant tenant, SiteStore site) =>
        {
            if (!site.IsOwner(tenant.UserId)) throw new InboxFault("Chỉ chủ website được xóa nhật ký cập nhật.", 403);
            await site.Update(data =>
            {
                if (data.Changelog.Count == 0) data.Changelog = TelemetryService.DefaultChangelog();
                data.Changelog.RemoveAll(x => x.Id == id);
                return Task.CompletedTask;
            });
            return Results.Ok(new { ok = true });
        }).RequireAuthorization();
        app.MapPut("/api/admin/project-status", async (JsonElement input, Tenant tenant, SiteStore site) =>
        {
            if (!site.IsOwner(tenant.UserId)) throw new InboxFault("Chỉ chủ website được cập nhật trạng thái dự án.", 403);
            var title = input.TryGetProperty("title", out var t) && t.ValueKind == JsonValueKind.String ? t.GetString()?.Trim() ?? "" : "";
            var status = input.TryGetProperty("status", out var s) && s.ValueKind == JsonValueKind.String ? s.GetString()?.Trim() ?? "" : "";
            if (title.Length is < 1 or > 200 || !new[] { "operational", "demo", "maintenance", "beta" }.Contains(status))
                throw new InboxFault("Trạng thái dự án không hợp lệ.");
            await site.Update(data =>
            {
                data.ProjectStatusOverrides ??= new Dictionary<string, string>();
                data.ProjectStatusOverrides[title] = status;
                return Task.CompletedTask;
            });
            return Results.Ok(new { ok = true, title, status });
        }).RequireAuthorization();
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
        app.MapGet("/api/admin/overview", async (Tenant tenant, SiteStore site, InboxDb db, IConfiguration config, TelemetryService telemetry) =>
        {
            if (!site.IsOwner(tenant.UserId)) throw new InboxFault("Chỉ quản trị website được truy cập.", 403);
            var snap = site.Read();
            return Results.Ok(new
            {
                settings = snap.Settings,
                changelog = snap.Changelog is { Count: > 0 } ? snap.Changelog : TelemetryService.DefaultChangelog(),
                projectStatusOverrides = snap.ProjectStatusOverrides ?? new Dictionary<string, string>(),
                telemetry = telemetry.BuildSnapshot(db),
                counts = new { accounts = await db.Accounts.CountAsync(), shops = await db.Shops.CountAsync(), conversations = await db.Conversations.CountAsync(c => db.Channels.Any(ch => ch.Id == c.ChannelId && !ch.IsDemo && ch.Type != "simulator")), channels = await db.Channels.CountAsync(c => !c.IsDemo && c.Type != "simulator"), loungePosts = await db.LoungePosts.CountAsync(), activeDrops = await db.DropTransfers.CountAsync(d => d.ExpiresAt > DateTime.UtcNow), guestbookEntries = await db.GuestbookEntries.CountAsync(), pendingBookings = await db.BookingSlots.CountAsync(b => b.Status == "pending") },
                accounts = await db.Accounts.OrderByDescending(u => u.CreatedAt).Select(u => new { u.Id, u.Name, u.UserName, email = u.UserName == null ? u.Email : "", u.CreatedAt, u.Disabled, isSiteOwner = u.Id == snap.OwnerAccountId }).ToListAsync(),
                deployment = new { environment = app.Environment.EnvironmentName, publicOrigin = SocialLogin.NormalizeOrigin(config["PublicOrigin"]) is { Length: > 0 } envOrigin ? envOrigin : snap.PublicOrigin, database = PostgresConfig.IsPostgres(db) ? "PostgreSQL (Cloud)" : "SQLite", storageLimitBytes = config.GetValue<long?>("Storage:MaxShopBytes") ?? 104857600L, geminiConfigured = site.HasKey(tenant.UserId), aiModel = site.ModelFor(tenant.UserId), httpsRequired = !app.Environment.IsDevelopment() }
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
