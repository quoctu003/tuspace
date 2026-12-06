using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace TuInbox;

/// <summary>
/// Production cybersecurity shield:
/// 1) Per-account & per-IP brute-force lockout (defeats rotating-IP botnets on Login, Recovery & 6-digit Tú Drop PINs)
/// 2) Honeypot, control-character & link-spam firewall for anonymous public endpoints
/// 3) Strict non-executing MIME allowlist for file downloads (blocks Stored XSS via HTML/SVG uploads)
/// 4) 24/7 self-healing background worker (cleans expired drops, orphaned files & checkpoints SQLite WAL)
/// </summary>
public sealed class SecurityShield : IDisposable
{
    readonly MemoryCache cache = new(new MemoryCacheOptions { SizeLimit = 16384 });
    readonly object sync = new();

    record CounterState(int Count, DateTime WindowEnd, DateTime? LockedUntil);

    public void EnsureLoginAllowed(string identifier, string ip)
    {
        var acctKey = "bf:acct:" + identifier.Trim().ToLowerInvariant();
        var ipKey = "bf:ip:" + ip;
        lock (sync)
        {
            if (cache.TryGetValue(acctKey, out CounterState? a) && a?.LockedUntil is { } lu && lu > DateTime.UtcNow)
                throw new InboxFault("Tài khoản tạm khóa bảo vệ 5 phút do nhập sai mật khẩu quá nhiều lần. Vui lòng thử lại sau.", 429);
            if (cache.TryGetValue(ipKey, out CounterState? b) && b?.LockedUntil is { } ilu && ilu > DateTime.UtcNow)
                throw new InboxFault("Quá nhiều lần đăng nhập thất bại từ mạng này. Vui lòng đợi ít phút.", 429);
        }
    }

    public void RecordLoginFailure(string identifier, string ip)
    {
        Bump("bf:acct:" + identifier.Trim().ToLowerInvariant(), maxFailures: 8, window: TimeSpan.FromMinutes(10), lockout: TimeSpan.FromMinutes(5));
        Bump("bf:ip:" + ip, maxFailures: 15, window: TimeSpan.FromMinutes(10), lockout: TimeSpan.FromMinutes(5));
    }

    public void ResetLoginFailures(string identifier)
    {
        lock (sync)
        {
            cache.Remove("bf:acct:" + identifier.Trim().ToLowerInvariant());
        }
    }

    public void EnsureDropPinAllowed(string pin, string ip)
    {
        lock (sync)
        {
            if (cache.TryGetValue("drop:ip:" + ip, out CounterState? ipState) && ipState?.LockedUntil is { } ilu && ilu > DateTime.UtcNow)
                throw new InboxFault("Bạn đã nhập sai mã PIN quá nhiều lần. Vui lòng thử lại sau 5 phút.", 429);
            if (cache.TryGetValue("drop:pin:" + pin, out CounterState? pinState) && pinState?.LockedUntil is { } plu && plu > DateTime.UtcNow)
                throw new InboxFault("Gói chia sẻ này đang tạm khóa bảo vệ do nhập sai mật khẩu nhiều lần.", 429);
        }
    }

    public int RecordDropFailure(string pin, string ip, bool wrongPassword = false)
    {
        Bump("drop:ip:" + ip, maxFailures: 8, window: TimeSpan.FromMinutes(5), lockout: TimeSpan.FromMinutes(5));
        if (wrongPassword)
            return Bump("drop:pin:" + pin, maxFailures: 6, window: TimeSpan.FromMinutes(10), lockout: TimeSpan.FromMinutes(10));
        return 1;
    }

    public void EnsureRegistrationAllowed(string ip)
    {
        lock (sync)
        {
            if (cache.TryGetValue("reg:ip:" + ip, out CounterState? st) && st?.LockedUntil is { } lu && lu > DateTime.UtcNow)
                throw new InboxFault("Mạng này vừa tạo quá nhiều tài khoản liên tiếp. Vui lòng thử lại sau 30 phút.", 429);
        }
    }

    public void RecordRegistration(string ip) =>
        Bump("reg:ip:" + ip, maxFailures: 5, window: TimeSpan.FromMinutes(30), lockout: TimeSpan.FromMinutes(30));

    public bool ClaimOnce(string key, TimeSpan ttl)
    {
        lock (sync)
        {
            if (cache.TryGetValue("once:" + key, out _)) return false;
            cache.Set("once:" + key, true, new MemoryCacheEntryOptions
            {
                AbsoluteExpirationRelativeToNow = ttl,
                Size = 1
            });
            return true;
        }
    }

    int Bump(string key, int maxFailures, TimeSpan window, TimeSpan lockout)
    {
        lock (sync)
        {
            var now = DateTime.UtcNow;
            cache.TryGetValue(key, out CounterState? cur);
            var count = (cur == null || cur.WindowEnd <= now) ? 1 : cur.Count + 1;
            var winEnd = (cur == null || cur.WindowEnd <= now) ? now.Add(window) : cur.WindowEnd;
            DateTime? locked = count >= maxFailures ? now.Add(lockout) : cur?.LockedUntil;
            var exp = locked is { } l && l > winEnd ? l : winEnd;
            cache.Set(key, new CounterState(count, winEnd, locked), new MemoryCacheEntryOptions
            {
                AbsoluteExpiration = exp,
                Size = 1
            });
            return count;
        }
    }

    public void Dispose() => cache.Dispose();
}

public static class PublicSpamGuard
{
    static readonly Regex UrlPattern = new(@"https?://|www\.", RegexOptions.IgnoreCase | RegexOptions.Compiled);

    public static void ValidatePublicSubmission(System.Text.Json.JsonElement body, string textContent, bool isAuthenticated, int maxUrlsForAnon = 1)
    {
        if (body.TryGetProperty("website", out var hp) && hp.ValueKind == System.Text.Json.JsonValueKind.String && !string.IsNullOrEmpty(hp.GetString()))
            throw new InboxFault("Không thể gửi nội dung này.");
        if (body.TryGetProperty("hp", out var hp2) && hp2.ValueKind == System.Text.Json.JsonValueKind.String && !string.IsNullOrEmpty(hp2.GetString()))
            throw new InboxFault("Không thể gửi nội dung này.");

        foreach (var ch in textContent)
        {
            if (char.IsControl(ch) && ch is not ('\r' or '\n' or '\t'))
                throw new InboxFault("Nội dung chứa ký tự điều khiển không hợp lệ.");
        }

        if (!isAuthenticated && UrlPattern.Matches(textContent).Count > maxUrlsForAnon)
            throw new InboxFault("Để chống thư rác, khách chưa đăng nhập chỉ đính kèm tối đa 1 liên kết.");
    }
}

public static class SafeDownloadMime
{
    static readonly HashSet<string> AllowedTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "image/png",
        "image/jpeg",
        "image/webp",
        "image/gif",
        "application/pdf",
        "text/plain",
        "text/csv",
        "application/json",
        "application/zip",
        "audio/mpeg",
        "audio/wav",
        "video/mp4"
    };

    public static string Resolve(string? rawType)
    {
        if (string.IsNullOrWhiteSpace(rawType)) return "application/octet-stream";
        var baseType = rawType.Split(';', 2)[0].Trim();
        return AllowedTypes.Contains(baseType) ? baseType : "application/octet-stream";
    }
}

public static class SafeWebhookReader
{
    public static async Task<string?> ReadBoundedUtf8Async(HttpRequest request, int maxBytes = 262144)
    {
        if (request.ContentLength is { } len && len > maxBytes) return null;
        using var ms = new MemoryStream(Math.Min((int)(request.ContentLength ?? 4096), maxBytes));
        var buffer = new byte[8192];
        var total = 0;
        while (true)
        {
            var read = await request.Body.ReadAsync(buffer.AsMemory(0, buffer.Length), request.HttpContext.RequestAborted);
            if (read == 0) break;
            total += read;
            if (total > maxBytes) return null;
            ms.Write(buffer, 0, read);
        }
        return System.Text.Encoding.UTF8.GetString(ms.GetBuffer(), 0, total);
    }
}

public sealed class SpaceMaintenanceWorker(IServiceScopeFactory scopes, ILogger<SpaceMaintenanceWorker> logger, string storageRoot) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var dropDir = Path.Combine(storageRoot, "drops");
        Directory.CreateDirectory(dropDir);

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await Task.Delay(TimeSpan.FromMinutes(15), stoppingToken);
                using var scope = scopes.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<InboxDb>();
                var now = DateTime.UtcNow;

                // 1) Purge expired Tú Drop packages & disk blobs
                var expiredDrops = await db.DropTransfers.Where(d => d.ExpiresAt <= now).ToListAsync(stoppingToken);
                foreach (var d in expiredDrops)
                {
                    if (!string.IsNullOrEmpty(d.StorageFileName))
                    {
                        var p = Path.Combine(dropDir, d.StorageFileName);
                        try { if (File.Exists(p)) File.Delete(p); } catch { }
                        await CloudBlobStore.DeleteAsync(db, "drop:" + d.StorageFileName, stoppingToken);
                    }
                }
                if (expiredDrops.Count > 0)
                {
                    db.DropTransfers.RemoveRange(expiredDrops);
                    await db.SaveChangesAsync(stoppingToken);
                }

                // 2) Purge stale workspace invitations (> 7 days past expiry)
                var cutoff = now.AddDays(-7);
                await db.Invitations.Where(i => i.ExpiresAt < cutoff).ExecuteDeleteAsync(stoppingToken);

                // 3) Passive SQLite WAL checkpoint when running on local SQLite
                if (!PostgresConfig.IsPostgres(db))
                    await db.Database.ExecuteSqlRawAsync("PRAGMA wal_checkpoint(PASSIVE);", stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                logger.LogWarning("Maintenance cycle skipped: {Type}", ex.GetType().Name);
            }
        }
    }
}
