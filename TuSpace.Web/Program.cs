using System.Security.Claims;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.RateLimiting;
using TuSpace.Web.Models;
using TuSpace.Web.Services;

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.ConfigureKestrel(o => o.Limits.MaxRequestBodySize = 22 * 1024 * 1024);
builder.Services.AddSingleton<SpaceStore>();
builder.Services.AddSingleton<OwnerAccount>();
builder.Services.AddHttpClient<AiService>(c => c.Timeout = TimeSpan.FromSeconds(60));
var dataRoot = Path.GetFullPath(builder.Configuration["Storage:Path"] ?? Path.Combine(builder.Environment.ContentRootPath, "App_Data"));
Directory.CreateDirectory(dataRoot);
builder.Services.AddDataProtection().PersistKeysToFileSystem(new DirectoryInfo(Path.Combine(dataRoot, "keys"))).SetApplicationName("TuSpace");
builder.Services.AddAntiforgery(o => o.HeaderName = "X-CSRF-TOKEN");
builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme).AddCookie(o =>
{
    o.LoginPath = "/Login";
    o.Cookie.Name = "TuSpace.Session";
    o.Cookie.HttpOnly = true;
    o.Cookie.SameSite = SameSiteMode.Strict;
    o.Cookie.SecurePolicy = builder.Environment.IsDevelopment() ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
    o.ExpireTimeSpan = TimeSpan.FromHours(8);
    o.SlidingExpiration = true;
    o.Events.OnValidatePrincipal = async ctx =>
    {
        var owner = ctx.HttpContext.RequestServices.GetRequiredService<OwnerAccount>().Read();
        if (owner == null || ctx.Principal?.FindFirstValue("stamp") != owner.Stamp)
        { ctx.RejectPrincipal(); await ctx.HttpContext.SignOutAsync(); }
    };
    o.Events.OnRedirectToLogin = ctx =>
    {
        if (ctx.Request.Path.StartsWithSegments("/api")) ctx.Response.StatusCode = 401;
        else ctx.Response.Redirect(ctx.RedirectUri);
        return Task.CompletedTask;
    };
});
builder.Services.AddAuthorization();
builder.Services.AddRazorPages(o => o.Conventions.AuthorizePage("/Space"));
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = 429;
    o.AddPolicy("login", ctx => RateLimitPartition.GetFixedWindowLimiter(ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown", _ => new FixedWindowRateLimiterOptions { PermitLimit = 5, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
    o.AddPolicy("ai", _ => RateLimitPartition.GetFixedWindowLimiter("owner", _ => new FixedWindowRateLimiterOptions { PermitLimit = 12, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
});
var app = builder.Build();
if (args.Contains("--setup-owner"))
{
    try { app.Services.GetRequiredService<OwnerAccount>().Setup(); }
    catch (ArgumentException e) { Console.Error.WriteLine(e.Message); Environment.ExitCode = 1; }
    return;
}
if (!app.Environment.IsDevelopment()) { app.UseExceptionHandler("/Error"); app.UseHsts(); app.UseHttpsRedirection(); }
app.Use(async (ctx, next) =>
{
    ctx.Response.Headers["X-Content-Type-Options"] = "nosniff";
    ctx.Response.Headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
    ctx.Response.Headers["Content-Security-Policy"] = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'self'; object-src 'none'";
    ctx.Response.Headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()";
    if (ctx.Request.Path.StartsWithSegments("/api") || ctx.Request.Path.StartsWithSegments("/Space") || ctx.Request.Path.StartsWithSegments("/Login")) ctx.Response.Headers.CacheControl = "no-store";
    await next();
});
app.UseStaticFiles();
app.UseRouting();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapRazorPages();

var api = app.MapGroup("/api").RequireAuthorization();
api.AddEndpointFilter(async (context, next) =>
{
    if (context.HttpContext.Request.Method is not ("GET" or "HEAD"))
    {
        try { await context.HttpContext.RequestServices.GetRequiredService<IAntiforgery>().ValidateRequestAsync(context.HttpContext); }
        catch (AntiforgeryValidationException) { return Results.BadRequest(new { error = "Phiên làm việc đã đổi. Hãy tải lại trang." }); }
    }
    return await next(context);
});
api.MapGet("/data", async (SpaceStore store, AiService ai) => Results.Ok(new { data = await store.Read(), aiReady = ai.Ready }));
api.MapPost("/items", async (SpaceItem item, SpaceStore store) =>
{
    var error = Rules.Validate(item); if (error != null) return Results.BadRequest(new { error });
    if (item.Kind == "document") return Results.BadRequest(new { error = "Hãy tải tài liệu bằng nút Tải tệp." });
    item.Id = Guid.NewGuid().ToString("N"); item.CreatedAt = item.UpdatedAt = DateTimeOffset.UtcNow;
    item.FileId = item.FileName = ""; item.Published = item.Kind == "project" && item.Published;
    return await store.Update<IResult>(d =>
    {
        if (d.Items.Count >= 5000) return Results.BadRequest(new { error = "Đã đạt giới hạn 5.000 mục. Hãy xuất bản sao lưu và dọn dữ liệu." });
        if (item.ProjectId != "" && !d.Items.Any(x => x.Id == item.ProjectId && x.Kind == "project")) return Results.BadRequest(new { error = "Dự án liên kết không tồn tại." });
        if (item.Kind == "budget" && d.Items.Any(x => x.Kind == "budget" && x.Date[..7] == item.Date[..7])) return Results.BadRequest(new { error = "Tháng này đã có ngân sách. Hãy chỉnh mức đang có." });
        d.Items.Add(item); return Results.Ok(item);
    });
});
api.MapPut("/items/{id}", async (string id, SpaceItem item, SpaceStore store) =>
{
    var error = Rules.Validate(item); if(error != null) return Results.BadRequest(new { error });
    return await store.Update<IResult>(d =>
    {
        var old = d.Items.Find(x => x.Id == id); if (old == null) return Results.NotFound();
        if (old.Kind != item.Kind) return Results.BadRequest(new { error = "Không thể đổi loại dữ liệu." });
        if (item.ProjectId != "" && !d.Items.Any(x => x.Id == item.ProjectId && x.Kind == "project")) return Results.BadRequest(new { error = "Dự án liên kết không tồn tại." });
        if (item.Kind == "budget" && d.Items.Any(x => x.Id != id && x.Kind == "budget" && x.Date[..7] == item.Date[..7])) return Results.BadRequest(new { error = "Tháng này đã có ngân sách khác." });
        item.Id = id; item.CreatedAt = old.CreatedAt; item.UpdatedAt = DateTimeOffset.UtcNow;
        item.FileId = old.FileId; item.FileName = old.FileName; item.Published = item.Kind == "project" && item.Published;
        d.Items[d.Items.IndexOf(old)] = item; return Results.Ok(item);
    });
});
api.MapDelete("/items/{id}", async (string id, SpaceStore store) =>
{
    return await store.Update<IResult>(d =>
    {
        var item = d.Items.Find(x => x.Id == id); if (item == null) return Results.NotFound();
        if (item.FileId != "") File.Delete(Path.Combine(store.Root, "uploads", item.FileId));
        d.Items.Remove(item);
        if (item.Kind == "project") foreach (var related in d.Items.Where(x => x.ProjectId == id)) related.ProjectId = "";
        return Results.NoContent();
    });
});
api.MapPut("/profile", async (Profile profile, SpaceStore store) =>
{
    var error = Rules.Validate(profile); if(error != null) return Results.BadRequest(new { error });
    return await store.Update(d => { d.Profile = profile; return Results.Ok(profile); });
});
api.MapPost("/logout", async (HttpContext ctx) => { await ctx.SignOutAsync(); return Results.NoContent(); });
api.MapPost("/password", async (PasswordChange request, OwnerAccount owner, HttpContext ctx) =>
{
    var account = owner.Read();
    if (account == null || !owner.Verify(account.Username, request.Current ?? "")) return Results.BadRequest(new { error = "Mật khẩu hiện tại không đúng." });
    if (request.Next is null || request.Next.Length is < 12 or > 1024) return Results.BadRequest(new { error = "Mật khẩu mới cần từ 12–1024 ký tự." });
    owner.Save(account.Username, request.Next); await ctx.SignOutAsync(); return Results.Ok();
}).RequireRateLimiting("login");
api.MapGet("/export", async (SpaceStore store) =>
{
    var bytes = System.Text.Json.JsonSerializer.SerializeToUtf8Bytes(await store.Read(), SpaceStore.Json);
    return Results.File(bytes, "application/json", $"TuSpace-backup-{DateTime.UtcNow:yyyyMMdd}.json");
});
api.MapPost("/import", async (SpaceData data, SpaceStore store) =>
{
    if (data.SchemaVersion != 1 || data.Items == null || data.Items.Count > 5000 || Rules.Validate(data.Profile) != null) return Results.BadRequest(new { error = "Bản sao lưu không đúng định dạng." });
    var ids = new HashSet<string>();
    foreach (var item in data.Items)
    {
        if (item is null || Rules.Validate(item) != null || !Guid.TryParseExact(item.Id, "N", out _) || !ids.Add(item.Id) || item.Kind == "document")
            return Results.BadRequest(new { error = "Bản nhập có mục không hợp lệ hoặc có tài liệu đính kèm. Bản sao lưu toàn bộ cần khôi phục bằng thư mục App_Data." });
        item.FileId = item.FileName = ""; item.Published = item.Kind == "project" && item.Published;
    }
    if (data.Items.Any(i => i.ProjectId != "" && !data.Items.Any(p => p.Id == i.ProjectId && p.Kind == "project"))) return Results.BadRequest(new { error = "Có liên kết dự án không hợp lệ." });
    return await store.Update<IResult>(d =>
    {
        if (d.Items.Count != 0) return Results.BadRequest(new { error = "Chỉ nhập vào không gian trống để tránh ghi đè dữ liệu. Hãy sao lưu App_Data trước khi khôi phục." });
        d.Profile = data.Profile; d.Items = data.Items; return Results.Ok();
    });
});
api.MapPost("/upload", async (HttpRequest request, SpaceStore store) =>
{
    if (!request.HasFormContentType) return Results.BadRequest(new { error = "Hãy chọn một tệp." });
    var form = await request.ReadFormAsync(); var file = form.Files.FirstOrDefault();
    if (file == null || file.Length == 0 || file.Length > 20 * 1024 * 1024) return Results.BadRequest(new { error = "Tệp cần từ 1 byte đến 20 MB." });
    var name = Path.GetFileName(file.FileName.Replace('\\', '/'));
    if (string.IsNullOrWhiteSpace(name) || name.Length > 180) return Results.BadRequest(new { error = "Tên tệp cần từ 1–180 ký tự." });
    var item = new SpaceItem { Kind = "document", Title = name, FileName = name, FileId = Guid.NewGuid().ToString("N"), Category = "Tài liệu" };
    var path = Path.Combine(store.Root, "uploads", item.FileId);
    await using (var output = File.Create(path)) await file.CopyToAsync(output);
    try
    {
        var saved = await store.Update(d => { if (d.Items.Count >= 5000) return false; d.Items.Add(item); return true; });
        if (!saved) { File.Delete(path); return Results.BadRequest(new { error = "Đã đạt giới hạn 5.000 mục." }); }
        return Results.Ok(item);
    }
    catch { File.Delete(path); throw; }
});
api.MapGet("/files/{id}", async (string id, SpaceStore store) =>
{
    var item = (await store.Read()).Items.Find(x => x.Id == id && x.Kind == "document");
    if (item == null || !Guid.TryParseExact(item.FileId, "N", out _)) return Results.NotFound();
    var path = Path.Combine(store.Root, "uploads", item.FileId);
    return File.Exists(path) ? Results.File(path, "application/octet-stream", item.FileName) : Results.NotFound();
});
api.MapPost("/ai", async (AiQuestion q, AiService ai, HttpContext ctx) =>
{
    if (string.IsNullOrWhiteSpace(q.Prompt) || q.Prompt.Length > 12000) return Results.BadRequest(new { error = "Câu hỏi cần từ 1–12.000 ký tự." });
    if (!ai.Ready) return Results.BadRequest(new { error = "AI chưa được cấu hình. Xem hướng dẫn kết nối trong README." });
    try { return Results.Ok(new { answer = await ai.Ask(q.Prompt, q.Mode, ctx.RequestAborted) }); }
    catch (OperationCanceledException) { return Results.Json(new { error = "Yêu cầu hết thời gian hoặc đã hủy. Bạn có thể thử lại." }, statusCode: 504); }
    catch (HttpRequestException) { return Results.Json(new { error = "Không kết nối được dịch vụ AI. Kiểm tra API key, tên model và hạn mức." }, statusCode: 502); }
    catch (System.Text.Json.JsonException) { return Results.Json(new { error = "Dịch vụ AI trả về định dạng không hỗ trợ." }, statusCode: 502); }
}).RequireRateLimiting("ai");
app.Run();

public sealed record PasswordChange(string? Current, string? Next);
public sealed record AiQuestion(string Prompt, string Mode);
