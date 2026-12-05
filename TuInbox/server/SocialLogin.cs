using System.Security.Claims;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace TuInbox;

public record SocialAttempt(string Provider,string UserId,string ShopId,string Stamp,string CookieHash);
public record SocialAccount(string Id,string Name,string Token,DateTime? ExpiresAt);
public record SocialGrant(string Provider,string UserId,string ShopId,string Stamp,string ClientId,List<SocialAccount> Accounts);

// Opaque, short-lived, single-use tickets. No credentials enter redirect URLs or browser storage.
public sealed class SocialTickets : IDisposable
{
 readonly MemoryCache cache=new(new MemoryCacheOptions{SizeLimit=1024});
 readonly object gate=new();
 public void Put<T>(string key,T value){lock(gate)cache.Set(key,value,new MemoryCacheEntryOptions{AbsoluteExpirationRelativeToNow=TimeSpan.FromMinutes(10),Size=1});}
 public T? Get<T>(string key){lock(gate)return cache.TryGetValue(key,out T? value)?value:default;}
 public bool Take<T>(string key,T expected){lock(gate){if(!cache.TryGetValue(key,out T? value)||!Equals(value,expected))return false;cache.Remove(key);return true;}}
 public bool Claim(string key,TimeSpan duration){lock(gate){if(cache.TryGetValue(key,out _))return false;cache.Set(key,true,new MemoryCacheEntryOptions{AbsoluteExpirationRelativeToNow=duration,Size=1});return true;}}
 public void Dispose()=>cache.Dispose();
}

public class SocialLogin(IHttpClientFactory factory,SiteStore site,Connector connector,IConfiguration config,SocialTickets tickets)
{
 public static readonly string[] Providers=["facebook","instagram"];
 public static string NormalizeOrigin(string? raw){var value=(raw??"").Trim().TrimEnd('/');if(!Uri.TryCreate(value,UriKind.Absolute,out var uri)||uri.Scheme!="https"||uri.UserInfo!=""||uri.AbsolutePath!="/"||uri.Query!=""||uri.Fragment!="")return "";return uri.GetLeftPart(UriPartial.Authority);}
 public string Origin(){var configured=NormalizeOrigin(config["PublicOrigin"]);return configured!=""?configured:NormalizeOrigin(site.Read().PublicOrigin);}
 public SocialAppConfiguration App(string provider)=>Providers.Contains(provider)?site.Read().SocialApps.GetValueOrDefault(provider)??new():throw new InboxFault("Nền tảng này dùng cấu hình kết nối riêng.");
 public bool Ready(string provider){var app=App(provider);return Origin()!=""&&app.ClientId!=""&&app.SecretEncrypted!=""&&app.VerifyEncrypted!="";}
 public object[] Availability()=>Providers.Select(p=>(object)new{provider=p,ready=Ready(p)}).ToArray();
 public static string GrantKey(Tenant tenant)=>"grant:"+tenant.UserId+":"+tenant.ShopId;
 public string Begin(string provider,Tenant tenant,HttpContext context)
 {
  if(!Ready(provider))throw new InboxFault("Chưa thiết lập ứng dụng đăng nhập hoặc tên miền HTTPS. Quản trị website cần hoàn tất Cấp quyền mạng xã hội trong Quản trị.",503);
  var app=App(provider);var state=Convert.ToHexStringLower(RandomNumberGenerator.GetBytes(32));var cookie=Convert.ToHexStringLower(RandomNumberGenerator.GetBytes(32));
  tickets.Put("state:"+state,new SocialAttempt(provider,tenant.UserId,tenant.ShopId,context.User.FindFirstValue("stamp")??"",Passwords.TokenHash(cookie)));
  context.Response.Cookies.Append("TuSpace.Link."+state[..16],cookie,new CookieOptions{HttpOnly=true,Secure=true,SameSite=SameSiteMode.Lax,Path="/oauth/",MaxAge=TimeSpan.FromMinutes(10),IsEssential=true});
  var values=new Dictionary<string,string?>{{"client_id",app.ClientId},{"redirect_uri",Origin()+"/oauth/"+provider+"/callback"},{"response_type","code"},{"state",state}};
  if(provider=="facebook"){
   if(app.ConfigId!="")values["config_id"]=app.ConfigId;
   else values["scope"]="pages_show_list,pages_manage_metadata,pages_messaging";
  }else{values["scope"]="instagram_business_basic,instagram_business_manage_messages";values["force_reauth"]="true";}
  return QueryHelpers.AddQueryString(provider=="facebook"?$"https://www.facebook.com/{app.ApiVersion}/dialog/oauth":"https://www.instagram.com/oauth/authorize",values);
 }
 public SocialAttempt Consume(string provider,string state,Tenant tenant,HttpContext context)
 {
  if(!Regex.IsMatch(state,"^[a-f0-9]{64}$"))throw new InboxFault("Phiên liên kết không hợp lệ. Bắt đầu lại từ Kênh kết nối.");
  var attempt=tickets.Get<SocialAttempt>("state:"+state);var cookieName="TuSpace.Link."+state[..16];var cookie=context.Request.Cookies[cookieName]??"";
  if(attempt==null||attempt.Provider!=provider||attempt.UserId!=tenant.UserId||attempt.ShopId!=tenant.ShopId||attempt.Stamp!=context.User.FindFirstValue("stamp")||!Passwords.Equal(attempt.CookieHash,Passwords.TokenHash(cookie)))throw new InboxFault("Phiên liên kết hết hạn hoặc thuộc tài khoản/không gian khác. Bắt đầu lại từ Kênh kết nối.",400);
  if(!tickets.Take("state:"+state,attempt))throw new InboxFault("Phiên liên kết đã được dùng.",409);
  context.Response.Cookies.Delete(cookieName,new CookieOptions{Path="/oauth/",Secure=true,SameSite=SameSiteMode.Lax});return attempt;
 }
 public async Task<JsonElement> Json(HttpRequestMessage request)
 {
  try{
   using(request)using(var response=await factory.CreateClient("platform").SendAsync(request)){
    using var doc=JsonDocument.Parse(await response.Content.ReadAsStringAsync());
    if(!response.IsSuccessStatusCode||doc.RootElement.TryGetProperty("error",out _))throw new InboxFault("Nền tảng chưa chấp nhận yêu cầu. Kiểm tra quyền ứng dụng, callback URL hoặc liên kết lại tài khoản.",502);
    return doc.RootElement.Clone();
   }
  }catch(InboxFault){throw;}catch{throw new InboxFault("Không kết nối được nền tảng. Chưa xác nhận hoàn tất thao tác.",502);}
 }
 public Task<JsonElement> Get(string url,string token="") {var request=new HttpRequestMessage(HttpMethod.Get,url);if(token!="")request.Headers.Authorization=new("Bearer",token);return Json(request);}
 public static string Value(JsonElement e,string key)=>e.TryGetProperty(key,out var value)?value.ToString():"";
 public async Task<List<SocialAccount>> Exchange(string provider,string code)
 {
  var app=App(provider);var secret=connector.Secret(app.SecretEncrypted);var callback=Origin()+"/oauth/"+provider+"/callback";
  if(provider=="facebook"){
   var response=await Get(QueryHelpers.AddQueryString($"https://graph.facebook.com/{app.ApiVersion}/oauth/access_token",new Dictionary<string,string?>{{"client_id",app.ClientId},{"client_secret",secret},{"redirect_uri",callback},{"code",code}}));
   var facebookShort=Value(response,"access_token");if(facebookShort=="")throw new InboxFault("Facebook chưa trả access token.",502);
   var facebookLong=await Get(QueryHelpers.AddQueryString($"https://graph.facebook.com/{app.ApiVersion}/oauth/access_token",new Dictionary<string,string?>{{"grant_type","fb_exchange_token"},{"client_id",app.ClientId},{"client_secret",secret},{"fb_exchange_token",facebookShort}}));
   var token=Value(facebookLong,"access_token");if(token=="")throw new InboxFault("Chưa lấy được quyền Facebook dài hạn.",502);
   var accounts=await Get($"https://graph.facebook.com/{app.ApiVersion}/me/accounts?fields=id,name,access_token&limit=100",token);
   return accounts.GetProperty("data").EnumerateArray().Where(p=>Value(p,"access_token")!="").Take(100).Select(p=>new SocialAccount(Value(p,"id"),Value(p,"name"),Value(p,"access_token"),null)).ToList();
  }
  var request=new HttpRequestMessage(HttpMethod.Post,"https://api.instagram.com/oauth/access_token"){Content=new FormUrlEncodedContent(new Dictionary<string,string>{{"client_id",app.ClientId},{"client_secret",secret},{"grant_type","authorization_code"},{"redirect_uri",callback},{"code",code}})};
  var shortResponse=await Json(request);var tokenBody=shortResponse.TryGetProperty("data",out var data)&&data.ValueKind==JsonValueKind.Array&&data.GetArrayLength()>0?data[0]:shortResponse;
  var shortToken=Value(tokenBody,"access_token");if(shortToken=="")throw new InboxFault("Instagram chưa trả access token.",502);
  var longResponse=await Get(QueryHelpers.AddQueryString("https://graph.instagram.com/access_token",new Dictionary<string,string?>{{"grant_type","ig_exchange_token"},{"client_secret",secret},{"access_token",shortToken}}));
  var longToken=Value(longResponse,"access_token");if(longToken=="")throw new InboxFault("Chưa lấy được quyền Instagram dài hạn.",502);
  var identity=await Get($"https://graph.instagram.com/{app.ApiVersion}/me?fields=user_id,username",longToken);
  var id=Value(identity,"user_id");if(id=="")id=Value(identity,"id");if(id=="")throw new InboxFault("Instagram chưa xác nhận danh tính tài khoản.",502);
  var seconds=longResponse.TryGetProperty("expires_in",out var expiry)?expiry.GetInt32():5184000;
  return [new(id,Value(identity,"username"),longToken,DateTime.UtcNow.AddSeconds(Math.Clamp(seconds,60,5184000)))];
 }
 public async Task Subscribe(Channel channel)
 {
  if(channel.Type is not ("facebook" or "instagram"))throw new InboxFault("Kênh này đăng ký nhận tin bằng cấu hình nền tảng riêng.");
  var host=channel.Type=="facebook"?"graph.facebook.com":"graph.instagram.com";
  var request=new HttpRequestMessage(HttpMethod.Post,$"https://{host}/{channel.ApiVersion}/{Uri.EscapeDataString(channel.ExternalId)}/subscribed_apps"){Content=new FormUrlEncodedContent(new Dictionary<string,string>{{"subscribed_fields","messages"}})};
  request.Headers.Authorization=new("Bearer",connector.Secret(channel.TokenEncrypted));var result=await Json(request);
  if(!result.TryGetProperty("success",out var success)||success.ValueKind!=JsonValueKind.True)throw new InboxFault("Nền tảng chưa xác nhận đăng ký nhận tin.",502);
 }
}

public static class SocialLoginEndpoints
{
 public static void MapSocialLogin(this WebApplication app)
 {
  app.MapGet("/api/social/status",async(Tenant tenant,SocialLogin login)=>{await tenant.Owner();return Results.Ok(new{providers=login.Availability(),httpsReady=login.Origin()!="",origin=login.Origin()});}).RequireAuthorization();
  app.MapPut("/api/admin/social-origin",async(JsonElement input,Tenant tenant,SiteStore site,SocialLogin login)=>{
   if(!site.IsOwner(tenant.UserId))throw new InboxFault("Chỉ chủ website được cấu hình tên miền HTTPS.",403);
   var raw=SocialLogin.Value(input,"publicOrigin").Trim();
   var normalized=raw==""?"":SocialLogin.NormalizeOrigin(raw);
   if(raw!=""&&normalized=="")throw new InboxFault("Địa chỉ cần bắt đầu bằng https:// và chỉ gồm tên miền gốc (ví dụ: https://tuspace.vn hoặc https://ten-tunnel.trycloudflare.com).");
   await site.Update(d=>{d.PublicOrigin=normalized;return Task.CompletedTask;});
   return Results.Ok(new{ok=true,origin=login.Origin(),httpsReady=login.Origin()!=""});
  }).RequireAuthorization();
  app.MapGet("/api/admin/social-apps",(Tenant tenant,SiteStore site,SocialLogin login,Connector connector)=>{
   if(!site.IsOwner(tenant.UserId))throw new InboxFault("Chỉ chủ website được cấu hình ứng dụng.",403);
   return Results.Ok(new{origin=login.Origin(),storedOrigin=site.Read().PublicOrigin,envOrigin=SocialLogin.NormalizeOrigin(app.Configuration["PublicOrigin"]),webhookUrl=login.Origin()+"/webhooks/meta",providers=SocialLogin.Providers.Select(p=>{var a=login.App(p);return new{provider=p,a.ClientId,a.ApiVersion,a.ConfigId,hasSecret=a.SecretEncrypted!="",verifyToken=connector.Secret(a.VerifyEncrypted),ready=login.Ready(p),callbackUrl=login.Origin()+"/oauth/"+p+"/callback"};})});
  }).RequireAuthorization();
  app.MapPut("/api/admin/social-apps/{provider}",async(string provider,JsonElement input,Tenant tenant,SiteStore site,SocialLogin login,Connector connector)=>{
   if(!site.IsOwner(tenant.UserId))throw new InboxFault("Chỉ chủ website được cấu hình ứng dụng.",403);
   var current=login.App(provider);var client=SocialLogin.Value(input,"clientId").Trim();var secret=SocialLogin.Value(input,"secret").Trim();var version=SocialLogin.Value(input,"apiVersion").Trim();var configId=SocialLogin.Value(input,"configId").Trim();
   if(!Regex.IsMatch(client,"^[0-9]{3,50}$")||!Regex.IsMatch(version,@"^v\d{1,3}\.0$")||configId!=""&&!Regex.IsMatch(configId,"^[0-9]{3,80}$")||secret.Length>1000)throw new InboxFault("Kiểm tra App ID, Config ID và phiên bản API.");
   if(secret==""&&current.SecretEncrypted=="")throw new InboxFault("Cần App Secret ở lần thiết lập đầu tiên.");
   if(current.ClientId!=""&&current.ClientId!=client&&secret=="")throw new InboxFault("Đổi App ID cần nhập App Secret của ứng dụng mới.");
   await site.Update(d=>{d.SocialApps[provider]=new(){ClientId=client,SecretEncrypted=secret==""?current.SecretEncrypted:connector.Protect(secret),VerifyEncrypted=current.VerifyEncrypted==""?connector.Protect(Convert.ToHexStringLower(RandomNumberGenerator.GetBytes(24))):current.VerifyEncrypted,ApiVersion=version,ConfigId=provider=="facebook"?configId:""};return Task.CompletedTask;});return Results.Ok(new{ok=true});
  }).RequireAuthorization();
  app.MapPost("/api/social/{provider}/start",async(string provider,Tenant tenant,HttpContext context,SocialLogin login)=>{await tenant.Owner();return Results.Ok(new{url=login.Begin(provider,tenant,context)});}).RequireAuthorization().RequireRateLimiting("auth");
  app.MapGet("/oauth/{provider}/callback",async(string provider,Tenant tenant,HttpContext context,SocialLogin login,SocialTickets tickets)=>{
   context.Response.Headers.CacheControl="no-store";context.Response.Headers["Referrer-Policy"]="no-referrer";await tenant.Owner();
   login.Consume(provider,context.Request.Query["state"].ToString(),tenant,context);
   if(context.Request.Query.ContainsKey("error"))return Results.Redirect("/app.html?connection=cancelled#channels");
   var code=context.Request.Query["code"].ToString();if(code.Length is <1 or >4000)throw new InboxFault("Nền tảng chưa trả mã cấp quyền.");
   try{var accounts=await login.Exchange(provider,code);if(accounts.Count==0)return Results.Redirect("/app.html?connection=empty#channels");tickets.Put(SocialLogin.GrantKey(tenant),new SocialGrant(provider,tenant.UserId,tenant.ShopId,context.User.FindFirstValue("stamp")??"",login.App(provider).ClientId,accounts));return Results.Redirect("/app.html?connection=select#channels");}
   catch(InboxFault){return Results.Redirect("/app.html?connection=failed#channels");}
  }).RequireAuthorization().RequireRateLimiting("auth");
  app.MapGet("/api/social/pending",async(Tenant tenant,HttpContext ctx,SocialTickets tickets)=>{await tenant.Owner();var grant=tickets.Get<SocialGrant>(SocialLogin.GrantKey(tenant));return Results.Ok(new{provider=grant?.Provider,accounts=grant!=null&&grant.Stamp==ctx.User.FindFirstValue("stamp")?grant.Accounts.Select(a=>new{a.Id,a.Name,a.ExpiresAt}):[]});}).RequireAuthorization();
  app.MapPost("/api/social/complete",async(JsonElement input,Tenant tenant,HttpContext ctx,SocialTickets tickets,SocialLogin login,Connector connector,InboxDb db,ChangeBus bus)=>{
   await tenant.Owner();var key=SocialLogin.GrantKey(tenant);var grant=tickets.Get<SocialGrant>(key)??throw new InboxFault("Phiên chọn tài khoản đã hết hạn. Liên kết lại.");
   if(grant.Stamp!=ctx.User.FindFirstValue("stamp")||grant.ClientId!=login.App(grant.Provider).ClientId)throw new InboxFault("Phiên liên kết đã thay đổi. Bắt đầu lại.",409);
   var requestedIds=input.TryGetProperty("accountIds",out var arr)&&arr.ValueKind==JsonValueKind.Array
    ?arr.EnumerateArray().Select(x=>x.ToString()).Where(x=>x!="").Distinct().ToList()
    :SocialLogin.Value(input,"accountId") is {Length:>0} single?[single]:[];
   if(requestedIds.Count==0)throw new InboxFault("Hãy chọn ít nhất một tài khoản để đưa vào hộp thư.");
   var selectedAccounts=requestedIds.Select(id=>grant.Accounts.SingleOrDefault(a=>a.Id==id)??throw new InboxFault("Tài khoản không thuộc phiên cấp quyền.")).ToList();
   await Ingestion.Gate.WaitAsync();var linkedChannels=new List<Channel>();
   try{
    foreach(var account in selectedAccounts)
     if(await db.Channels.AnyAsync(c=>c.Type==grant.Provider&&c.ExternalId==account.Id&&c.ShopId!=tenant.ShopId))throw new InboxFault($"Tài khoản {account.Name} đã gắn với một không gian khác. Mở không gian đó để liên kết lại và giữ lịch sử hội thoại.",409);
    if(!tickets.Take(key,grant))throw new InboxFault("Phiên liên kết đã được dùng.",409);
    var a=login.App(grant.Provider);
    foreach(var account in selectedAccounts){
     var channel=await db.Channels.SingleOrDefaultAsync(c=>c.Type==grant.Provider&&c.ExternalId==account.Id&&c.ShopId==tenant.ShopId)??new Channel{ShopId=tenant.ShopId,Type=grant.Provider,ExternalId=account.Id};
     channel.Name=(account.Name.Length>0?account.Name:account.Id)[..Math.Min(account.Name.Length>0?account.Name.Length:account.Id.Length,100)];channel.ApiVersion=a.ApiVersion;channel.TokenEncrypted=connector.Protect(account.Token);channel.AppSecretEncrypted=a.SecretEncrypted;channel.VerifyTokenEncrypted=a.VerifyEncrypted;channel.TokenExpiresAt=account.ExpiresAt;channel.Status="configured";channel.LastError="";
     if(db.Entry(channel).State==EntityState.Detached)db.Channels.Add(channel);tenant.Log("Liên kết tài khoản",channel.Type+":"+channel.ExternalId);
     linkedChannels.Add(channel);
    }
    await db.SaveChangesAsync();
   }finally{Ingestion.Gate.Release();}
   var subscribedCount=0;
   foreach(var channel in linkedChannels){
    try{await login.Subscribe(channel);subscribedCount++;}catch(InboxFault e){channel.LastError=e.Message;await db.SaveChangesAsync();}
   }
   bus.Publish(tenant.ShopId);
   var allSubscribed=subscribedCount==linkedChannels.Count;
   return Results.Ok(new{id=linkedChannels[0].Id,ids=linkedChannels.Select(c=>c.Id).ToArray(),subscribed=allSubscribed,subscribedCount,detail=allSubscribed?$"Đã liên kết {linkedChannels.Count} tài khoản và đăng ký nhận tin tự động. Ứng dụng Meta cần bật trường messages ở dashboard.":$"Đã lưu {linkedChannels.Count} tài khoản. Cần hoàn tất đăng ký webhook trong Cấu hình."});
  }).RequireAuthorization().RequireRateLimiting("auth");
  app.MapPost("/api/channels/{id}/subscribe",async(string id,Tenant tenant,InboxDb db,SocialLogin login)=>{await tenant.Owner();var c=await db.Channels.SingleOrDefaultAsync(c=>c.Id==id&&c.ShopId==tenant.ShopId)??throw new InboxFault("Không tìm thấy kênh.",404);if(c.Status=="disabled"||c.TokenEncrypted=="")throw new InboxFault("Kênh chưa liên kết.");await login.Subscribe(c);c.LastError="";await db.SaveChangesAsync();return Results.Ok(new{ok=true});}).RequireAuthorization().RequireRateLimiting("auth");
  app.MapGet("/webhooks/meta",(HttpRequest request,SiteStore site,Connector connector)=>{
   var token=request.Query["hub.verify_token"].ToString();if(token.Length==0||request.Query["hub.mode"]!="subscribe")return Results.Unauthorized();
   var valid=site.Read().SocialApps.Values.Any(a=>a.VerifyEncrypted!=""&&Passwords.Equal(connector.Secret(a.VerifyEncrypted),token));return valid?Results.Text(request.Query["hub.challenge"].ToString(),"text/plain"):Results.Unauthorized();
  });
  app.MapPost("/webhooks/meta",async(HttpRequest request,InboxDb db,Connector connector,Ingestion ingestion)=>{
   if(request.ContentLength>262144)return Results.StatusCode(413);using var reader=new StreamReader(request.Body);var body=await reader.ReadToEndAsync();if(body.Length>262144)return Results.StatusCode(413);
   using var json=JsonDocument.Parse(body);var root=json.RootElement;if(!root.TryGetProperty("entry",out var entries)||entries.ValueKind!=JsonValueKind.Array)return Results.BadRequest();
   var type=SocialLogin.Value(root,"object")=="instagram"?"instagram":SocialLogin.Value(root,"object")=="page"?"facebook":"";if(type=="")return Results.BadRequest();
   var ids=entries.EnumerateArray().Select(e=>SocialLogin.Value(e,"id")).Distinct().ToArray();var channels=await db.Channels.Where(c=>c.Type==type&&ids.Contains(c.ExternalId)&&c.Status!="disabled"&&!c.IsDemo).ToListAsync();
   // A misconfigured account must not block other valid entries in the same delivery.
   var verified=channels.Where(c=>connector.Verify(c,request,body,root)).ToArray();
   if(channels.Count>0&&verified.Length==0)return Results.Unauthorized();
   foreach(var c in verified)await ingestion.Accept(c,IncomingParser.Parse(c,root));return Results.Ok(new{ok=true});
  });
 }
}
