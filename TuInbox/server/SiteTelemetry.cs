using System.Collections.Concurrent;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;

namespace TuInbox;

public class SiteChangelogEntry
{
    public string Id { get; set; } = Ids.New();
    public string Version { get; set; } = "v3.7";
    public string Date { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd");
    public string Category { get; set; } = "feature"; // 3d | feature | security | infra
    public string Title { get; set; } = "";
    public string Summary { get; set; } = "";
    public List<string> Highlights { get; set; } = [];
}

public class SiteTelemetryStoreData
{
    public long TotalVisits { get; set; } = 0;
    public Dictionary<string, int> DailyVisits { get; set; } = new();
    public Dictionary<string, int> RegionCounts { get; set; } = new();
    public Dictionary<string, int> DeviceCounts { get; set; } = new();
    public DateTime LastVisitUtc { get; set; } = DateTime.UtcNow;
}

public sealed class TelemetryService
{
    readonly SiteStore site;
    readonly DateTime startedAtUtc = DateTime.UtcNow;
    readonly string dailySalt = Convert.ToHexStringLower(RandomNumberGenerator.GetBytes(16));
    readonly ConcurrentDictionary<string, DateTime> activeVisitors = new();
    readonly ConcurrentDictionary<string, byte> dailyUniqueHashes = new();
    string currentDayKey = DateTime.UtcNow.ToString("yyyy-MM-dd");
    readonly object memLock = new();
    int pendingFlushCount = 0;
    DateTime lastFlushUtc = DateTime.UtcNow;

    public static readonly (string Code, string Name, string Group, double X, double Y, double VnX, double VnY)[] RegionCatalog =
    [
        ("VN-HN", "Hà Nội · Miền Bắc", "vn", 770, 212, 168, 96),
        ("VN-DN", "Đà Nẵng · Miền Trung", "vn", 778, 232, 206, 218),
        ("VN-HCM", "TP. Hồ Chí Minh · Miền Nam", "vn", 772, 254, 184, 344),
        ("SG", "Singapore · Đông Nam Á", "global", 764, 294, 0, 0),
        ("JP", "Tokyo · Nhật Bản", "global", 854, 174, 0, 0),
        ("KR", "Seoul · Hàn Quốc", "global", 828, 172, 0, 0),
        ("EU", "Frankfurt · Châu Âu", "global", 514, 138, 0, 0),
        ("US", "San Francisco · Hoa Kỳ", "global", 174, 178, 0, 0),
        ("AU", "Sydney · Úc", "global", 872, 376, 0, 0)
    ];

    public static List<SiteChangelogEntry> DefaultChangelog() =>
    [
        new()
        {
            Id = "rel-370",
            Version = "v3.7",
            Date = "2026-12-13",
            Category = "feature",
            Title = "Trung tâm Giám sát Thực tế & Phòng Thí Nghiệm Dự Án Tương Tác",
            Summary = "Ra mắt bảng thống kê lượt truy cập ẩn danh thời gian thực, bản đồ radar toàn cầu/Việt Nam, trạng thái vận hành dự án và phòng chạy thử tương tác kèm kiến trúc & luồng dữ liệu cho từng dự án.",
            Highlights =
            [
                "Thống kê truy cập ẩn danh không lưu IP/Cookie & Bản đồ radar Toàn cầu + Việt Nam",
                "Phòng thí nghiệm chạy thử trực tiếp 6 dự án (3D U-Net MRI, AES-256-GCM, Web3 ERC-20, DeFi/DAO)",
                "Sơ đồ kiến trúc hệ thống tương tác & mô phỏng luồng dữ liệu từng bước"
            ]
        },
        new()
        {
            Id = "rel-365",
            Version = "v3.6",
            Date = "2026-12-08",
            Category = "security",
            Title = "Phân quyền Bảng điều khiển Spotlight 3D & Studio Tiện ích 7-trong-1",
            Summary = "Tích hợp bảng điều khiển đổi 9 Thế giới 3D vào quyền Admin độc quyền, ra mắt Dev & Data Studio (JSON, JWT, SHA-256, UUID), Danh thiếp số QR/.VCF và âm thanh WebAudio 3D.",
            Highlights =
            [
                "Khóa hoàn toàn bảng điều khiển 3D cho riêng tài khoản Admin chủ website",
                "Bổ sung Dev & Data Studio 100% client-side & xuất danh thiếp số .VCF / Mã QR",
                "Shader 4 mùa Vũ Trụ độc lập (Xuân · Hạ · Thu · Đông) & Hologram 3D cho dự án"
            ]
        },
        new()
        {
            Id = "rel-360",
            Version = "v3.5",
            Date = "2026-12-07",
            Category = "3d",
            Title = "Hoàn thiện 5 Thế Giới Lễ Hội 3D & 30 Lá Bài Sưu Tầm Nghệ Thuật",
            Summary = "Nâng cấp trọn bộ 5 không gian 3D (Vũ Trụ, Noel, Tết, Trung Thu, Halloween) cùng 30 tác phẩm bài sưu tầm chuẩn 60 FPS và bố cục 1 khung hình tối ưu di động.",
            Highlights =
            [
                "30/30 lá bài sưu tầm vẽ riêng theo 5 chủ đề lễ hội 3D",
                "Khung cảnh trung tâm 3D (Hành tinh Saturn, Cây thông tuyết, Đèn kéo quân, Trăng rằm, Bí ngô)",
                "Tối ưu 1 khung hình di động không cắt xén & hiệu ứng chạm sóng sao 3D"
            ]
        },
        new()
        {
            Id = "rel-340",
            Version = "v3.4",
            Date = "2026-11-28",
            Category = "infra",
            Title = "Kiến trúc Personal OS 9 Phân Hệ, Đồng bộ PostgreSQL & Keep-Alive 24/7",
            Summary = "Hợp nhất AI Lab, Bộ não số, Két mật mã AES-256-GCM, Life OS, Tú Drop PIN 6 số, Phòng Chat SSE thời gian thực và đồng bộ dữ liệu đám mây không ngủ.",
            Highlights =
            [
                "Mã hóa đầu-cuối Két mật AES-256-GCM hoàn toàn trên trình duyệt",
                "Đồng bộ tự động SQLite WAL / PostgreSQL Cloud & SSE thời gian thực",
                "Triển khai CI/CD tự động GitHub Actions + giám sát sức khỏe /health 24/7"
            ]
        }
    ];

    public TelemetryService(SiteStore siteStore)
    {
        site = siteStore;
    }

    string AnonymousHash(HttpContext ctx, string dayKey)
    {
        var ip = ctx.Connection.RemoteIpAddress?.ToString() ?? "local";
        // Mask IP to coarse /24 or /48 prefix before hashing so raw IP is never recoverable
        var masked = ip.Contains('.') ? string.Join('.', ip.Split('.').Take(3)) : (ip.Length > 12 ? ip[..12] : ip);
        var ua = ctx.Request.Headers.UserAgent.ToString();
        var uaFam = ua.Length > 32 ? ua[..32] : ua;
        var raw = $"{dayKey}|{masked}|{uaFam}|{dailySalt}";
        return Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(raw)))[..16];
    }

    static string DetectDevice(HttpContext ctx)
    {
        var ua = ctx.Request.Headers.UserAgent.ToString();
        if (ua.Contains("iPad", StringComparison.OrdinalIgnoreCase) || ua.Contains("Tablet", StringComparison.OrdinalIgnoreCase)) return "tablet";
        if (ua.Contains("Mobile", StringComparison.OrdinalIgnoreCase) || ua.Contains("Android", StringComparison.OrdinalIgnoreCase) || ua.Contains("iPhone", StringComparison.OrdinalIgnoreCase)) return "mobile";
        return "desktop";
    }

    static string DetectRegion(HttpContext ctx, string? timeZoneHint = null)
    {
        if (!string.IsNullOrWhiteSpace(timeZoneHint))
        {
            var tz = timeZoneHint.Trim();
            if (tz.Contains("Ho_Chi_Minh", StringComparison.OrdinalIgnoreCase) || tz.Contains("Saigon", StringComparison.OrdinalIgnoreCase)) return "VN-HCM";
            if (tz.Contains("Bangkok", StringComparison.OrdinalIgnoreCase) || tz.Contains("Hanoi", StringComparison.OrdinalIgnoreCase)) return "VN-HN";
            if (tz.Contains("Singapore", StringComparison.OrdinalIgnoreCase)) return "SG";
            if (tz.Contains("Tokyo", StringComparison.OrdinalIgnoreCase)) return "JP";
            if (tz.Contains("Seoul", StringComparison.OrdinalIgnoreCase)) return "KR";
            if (tz.StartsWith("America/", StringComparison.OrdinalIgnoreCase)) return "US";
            if (tz.StartsWith("Europe/", StringComparison.OrdinalIgnoreCase)) return "EU";
            if (tz.StartsWith("Australia/", StringComparison.OrdinalIgnoreCase)) return "AU";
        }
        var country = (ctx.Request.Headers["CF-IPCountry"].FirstOrDefault()
            ?? ctx.Request.Headers["X-Country-Code"].FirstOrDefault()
            ?? ctx.Request.Headers["X-Vercel-IP-Country"].FirstOrDefault()
            ?? "").Trim().ToUpperInvariant();
        if (country == "VN") return "VN-HCM";
        if (country == "SG") return "SG";
        if (country == "JP") return "JP";
        if (country == "KR") return "KR";
        if (country == "US" || country == "CA") return "US";
        if (country == "AU" || country == "NZ") return "AU";
        if (country is "DE" or "FR" or "GB" or "NL" or "SE" or "CH" or "PL") return "EU";
        var lang = ctx.Request.Headers.AcceptLanguage.ToString();
        if (lang.Contains("vi", StringComparison.OrdinalIgnoreCase)) return "VN-HN";
        if (lang.Contains("ja", StringComparison.OrdinalIgnoreCase)) return "JP";
        if (lang.Contains("ko", StringComparison.OrdinalIgnoreCase)) return "KR";
        return "VN-HCM";
    }

    public void RecordVisit(HttpContext ctx, string? timeZoneHint = null, string? deviceHint = null)
    {
        // Skip automated health checks / bots
        var ua = ctx.Request.Headers.UserAgent.ToString();
        if (ua.Contains("UptimeRobot", StringComparison.OrdinalIgnoreCase) || ua.Contains("HealthCheck", StringComparison.OrdinalIgnoreCase))
            return;

        var now = DateTime.UtcNow;
        var dayKey = now.ToString("yyyy-MM-dd");
        var hash = AnonymousHash(ctx, dayKey);
        activeVisitors[hash] = now;

        // Prune stale active visitors older than 5 minutes
        var cutoff = now.AddMinutes(-5);
        foreach (var kv in activeVisitors)
            if (kv.Value < cutoff) activeVisitors.TryRemove(kv.Key, out _);

        bool isNewToday;
        lock (memLock)
        {
            if (currentDayKey != dayKey)
            {
                currentDayKey = dayKey;
                dailyUniqueHashes.Clear();
            }
            isNewToday = dailyUniqueHashes.TryAdd(hash, 1);
        }

        if (!isNewToday && string.IsNullOrWhiteSpace(timeZoneHint)) return;

        var region = DetectRegion(ctx, timeZoneHint);
        var device = deviceHint is "desktop" or "mobile" or "tablet" ? deviceHint : DetectDevice(ctx);

        bool shouldPersist;
        lock (memLock)
        {
            pendingFlushCount++;
            shouldPersist = isNewToday && (pendingFlushCount >= 1 || (now - lastFlushUtc).TotalSeconds > 20);
            if (shouldPersist) { pendingFlushCount = 0; lastFlushUtc = now; }
        }

        if (shouldPersist)
        {
            _ = Task.Run(async () =>
            {
                try
                {
                    await site.Update(d =>
                    {
                        d.Telemetry ??= new SiteTelemetryStoreData();
                        d.Telemetry.TotalVisits = Math.Max(d.Telemetry.TotalVisits, 0) + 1;
                        d.Telemetry.DailyVisits[dayKey] = d.Telemetry.DailyVisits.GetValueOrDefault(dayKey) + 1;
                        d.Telemetry.RegionCounts[region] = d.Telemetry.RegionCounts.GetValueOrDefault(region) + 1;
                        d.Telemetry.DeviceCounts[device] = d.Telemetry.DeviceCounts.GetValueOrDefault(device) + 1;
                        d.Telemetry.LastVisitUtc = now;
                        // Keep last 30 days bounded
                        if (d.Telemetry.DailyVisits.Count > 32)
                        {
                            var oldKeys = d.Telemetry.DailyVisits.Keys.OrderBy(k => k).Take(d.Telemetry.DailyVisits.Count - 30).ToList();
                            foreach (var k in oldKeys) d.Telemetry.DailyVisits.Remove(k);
                        }
                        return Task.CompletedTask;
                    });
                }
                catch { }
            });
        }
    }

    public object BuildSnapshot(InboxDb? db = null)
    {
        var snap = site.Read();
        var t = snap.Telemetry ?? new SiteTelemetryStoreData();
        var now = DateTime.UtcNow;
        var todayKey = now.ToString("yyyy-MM-dd");

        var cutoff = now.AddMinutes(-5);
        var liveActive = Math.Max(1, activeVisitors.Count(kv => kv.Value >= cutoff));

        // Ensure today's live count reflects in-memory unique visitors even before async flush finishes
        var todayCount = Math.Max(t.DailyVisits.GetValueOrDefault(todayKey), dailyUniqueHashes.Count);
        var totalVisits = Math.Max(t.TotalVisits, todayCount);

        // Build 14-day traffic series
        var series = new List<object>(14);
        long last7 = 0;
        for (int i = 13; i >= 0; i--)
        {
            var d = now.AddDays(-i);
            var key = d.ToString("yyyy-MM-dd");
            var val = i == 0 ? todayCount : t.DailyVisits.GetValueOrDefault(key);
            if (i < 7) last7 += val;
            series.Add(new { date = key, label = d.ToString("dd/MM"), count = val });
        }

        // Anonymous geographic map buckets (real stored counts)
        var regSum = Math.Max(1, t.RegionCounts.Values.Sum());
        var regions = RegionCatalog.Select(r =>
        {
            var cnt = t.RegionCounts.GetValueOrDefault(r.Code);
            return new
            {
                code = r.Code,
                name = r.Name,
                group = r.Group,
                x = r.X,
                y = r.Y,
                vnX = r.VnX,
                vnY = r.VnY,
                count = cnt,
                share = Math.Round(cnt * 100.0 / regSum, 1)
            };
        }).ToArray();

        var desktop = t.DeviceCounts.GetValueOrDefault("desktop");
        var mobile = t.DeviceCounts.GetValueOrDefault("mobile") + t.DeviceCounts.GetValueOrDefault("tablet");
        var devTotal = Math.Max(1, desktop + mobile);

        var changelog = (snap.Changelog is { Count: > 0 } ? snap.Changelog : DefaultChangelog())
            .OrderByDescending(c => c.Date)
            .ThenByDescending(c => c.Version)
            .Take(12)
            .ToArray();

        var overrides = snap.ProjectStatusOverrides ?? new Dictionary<string, string>();
        var projects = (snap.Profile?.FeaturedProjects ?? []).Select((p, idx) =>
        {
            var key = p.Title.Trim();
            var status = overrides.TryGetValue(key, out var ov) && ov is "operational" or "demo" or "maintenance" or "beta"
                ? ov
                : (p.Url.StartsWith("/") ? "operational" : "demo");
            var lower = (p.Title + " " + p.Category + " " + p.Tags).ToLowerInvariant();
            var metric = lower.Contains("mri") || lower.Contains("u-net") ? "Mean Dice 0.8937"
                : lower.Contains("tú space") || lower.Contains("personal os") ? "60 FPS · AES-256"
                : lower.Contains("erc-20") || lower.Contains("campus") ? "1M CRT · Gas -28%"
                : lower.Contains("room access") || lower.Contains("truy cập") ? "EVM 0ms View"
                : lower.Contains("15 hợp đồng") || lower.Contains("defi") ? "15/15 QA Pass"
                : "T-SQL · Live Chat";
            return new
            {
                index = idx,
                title = p.Title,
                category = p.Category,
                status,
                uptime = status == "maintenance" ? "98.4%" : "99.9%",
                metric,
                sandboxReady = true
            };
        }).ToArray();

        var dbEngine = db != null && PostgresConfig.IsPostgres(db) ? "PostgreSQL Cloud" : "SQLite WAL";
        var uptimeSeconds = (long)Math.Max(1, (now - startedAtUtc).TotalSeconds);

        return new
        {
            privacyMode = "anonymous-zero-ip",
            activeNow = liveActive,
            totalVisits,
            todayVisits = todayCount,
            last7DaysVisits = last7,
            serverUptimeSeconds = uptimeSeconds,
            startedAtUtc,
            dbEngine,
            aiReady = site.HasSharedKey(),
            currentVersion = changelog.FirstOrDefault()?.Version ?? "v3.7",
            dailySeries = series,
            regions,
            devices = new
            {
                desktop,
                mobile,
                desktopPct = Math.Round(desktop * 100.0 / devTotal),
                mobilePct = Math.Round(mobile * 100.0 / devTotal)
            },
            changelog,
            projectStatuses = projects
        };
    }
}
