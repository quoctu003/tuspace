using System.Collections.Concurrent;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;

namespace TuInbox;

public record ConnectionCheck(bool TokenAccepted,string AccountName,string AccountId,string WebhookState,string Detail,DateTime CheckedAt);
public record DiscoveredPage(string Id,string Name,string AccessToken);

public partial class Connector
{
 static readonly ConcurrentDictionary<string,long> TelegramOffsets=new();

 public static string CleanToken(string type,string? raw)
 {
  var s=(raw??"").Trim().Trim('"','\'','`');
  if(s.StartsWith("Bearer ",StringComparison.OrdinalIgnoreCase))s=s[7..].Trim();
  if(type=="telegram")
  {
   // Extract exact BotFather token even if user pasted the whole @BotFather chat message or https://api.telegram.org/bot<TOKEN>/... URL!
   var m=Regex.Match(s,@"(?:https?://api\.telegram\.org/bot|\bbot)?(\d{6,16}:[A-Za-z0-9_-]{15,})",RegexOptions.IgnoreCase);
   if(m.Success)return m.Groups[1].Value;
  }
  else if(s.Contains("access_token=",StringComparison.OrdinalIgnoreCase))
  {
   var m=Regex.Match(s,@"[?#&]access_token=([^&\s""']+)",RegexOptions.IgnoreCase);
   if(m.Success)return Uri.UnescapeDataString(m.Groups[1].Value);
  }
  return Regex.Replace(s,@"\s+","");
 }

 public static string ExplainPlatformError(string type,int statusCode,JsonElement body)
 {
  if(type=="telegram")
  {
   if(statusCode is 401 or 404)return "Mã Bot Token chưa đúng hoặc đã bị thu hồi. Hãy mở @BotFather trên Telegram, gửi /token để lấy mã mới.";
   var desc=body.TryGetProperty("description",out var d)?d.ToString():"";
   return desc.Length>0?$"Telegram từ chối yêu cầu: {desc}":"Telegram chưa chấp nhận kết nối. Kiểm tra lại Bot Token.";
  }
  if(body.TryGetProperty("error",out var err)&&err.ValueKind==JsonValueKind.Object)
  {
   var code=err.TryGetProperty("code",out var c)&&c.ValueKind==JsonValueKind.Number?c.GetInt32():0;
   var msg=err.TryGetProperty("message",out var m)?m.ToString():"";
   if(code==190)return "Access Token đã hết hạn hoặc dán thiếu ký tự. Hãy tạo mã mới từ Meta Developers / Graph API Explorer.";
   if(code is 10 or 200)return type=="facebook"
    ?"Token thiếu quyền nhắn tin Fanpage. Hãy tích chọn quyền pages_show_list, pages_manage_metadata và pages_messaging khi lấy mã."
    :"Token thiếu quyền Instagram Messaging (instagram_business_basic, instagram_business_manage_messages).";
   if(code==100)return "ID tài khoản hoặc phiên bản Graph API không khớp với loại Token này (nếu dùng User Token, hệ thống sẽ tự tìm Fanpage quản lý).";
   if(msg.Length>0)return $"Nền tảng trả lỗi (#{code}): {msg[..Math.Min(msg.Length,180)]}";
  }
  return "Nền tảng chưa chấp nhận token hoặc quyền đọc tài khoản. Kiểm tra lại mã Token, ID và quyền ứng dụng.";
 }

 public async Task<(string Token,bool Upgraded)> TryUpgradeFacebookToken(string token,string? appId,string? appSecret,string apiVersion)
 {
  var id=(appId??"").Trim();
  var secret=(appSecret??"").Trim();
  if(!Regex.IsMatch(id,@"^\d{3,50}$")||secret.Length<6)return (token,false);
  try
  {
   var url=$"https://graph.facebook.com/{apiVersion}/oauth/access_token?grant_type=fb_exchange_token&client_id={Uri.EscapeDataString(id)}&client_secret={Uri.EscapeDataString(secret)}&fb_exchange_token={Uri.EscapeDataString(token)}";
   using var res=await factory.CreateClient("platform").GetAsync(url);
   if(!res.IsSuccessStatusCode)return (token,false);
   using var doc=JsonDocument.Parse(await res.Content.ReadAsStringAsync());
   var longToken=SocialLogin.Value(doc.RootElement,"access_token");
   if(longToken.Length>15)return (longToken,true);
  }
  catch{}
  return (token,false);
 }

 public async Task<List<DiscoveredPage>> DiscoverFacebookPages(string token,string apiVersion)
 {
  var list=new List<DiscoveredPage>();
  try
  {
   using var req=new HttpRequestMessage(HttpMethod.Get,$"https://graph.facebook.com/{apiVersion}/me/accounts?fields=id,name,access_token&limit=50");
   req.Headers.Authorization=new("Bearer",token);
   using var res=await factory.CreateClient("platform").SendAsync(req);
   if(!res.IsSuccessStatusCode)return list;
   using var doc=JsonDocument.Parse(await res.Content.ReadAsStringAsync());
   if(doc.RootElement.TryGetProperty("data",out var data)&&data.ValueKind==JsonValueKind.Array)
   {
    foreach(var item in data.EnumerateArray())
    {
     var id=SocialLogin.Value(item,"id");
     var name=SocialLogin.Value(item,"name");
     var pageToken=SocialLogin.Value(item,"access_token");
     if(id!=""&&pageToken!="")list.Add(new(id,name!=""?name:id,pageToken));
    }
   }
  }
  catch{}
  return list;
 }

 public async Task<ConnectionCheck> CheckConnection(Channel channel,string origin)
 {
  if(channel.Type=="website")return new(true,"Website cá nhân",channel.ExternalId,"internal","Tin liên hệ được lưu và trả lời ngay trên website.",DateTime.UtcNow);
  if(channel.IsDemo||channel.Type=="simulator"||channel.Status=="disabled")throw new InboxFault("Kênh đang tắt hoặc không phải tài khoản thật.");
  if(channel.TokenEncrypted.Length==0)throw new InboxFault("Chưa lưu access token. Mở cấu hình để liên kết tài khoản.");
  var token=Secret(channel.TokenEncrypted);string endpoint;
  var ver=Regex.IsMatch(channel.ApiVersion??"",@"^v\d{1,3}\.0$")?channel.ApiVersion:"v27.0";
  if(channel.Type=="telegram")endpoint=$"https://api.telegram.org/bot{token}/getMe";
  else if(channel.Type=="facebook")endpoint=$"https://graph.facebook.com/{ver}/me?fields=id,name";
  else if(channel.Type=="instagram")endpoint=$"https://graph.instagram.com/{ver}/me?fields=user_id,username";
  else return new(false,"",channel.ExternalId,"unverified","Cấu hình đã lưu. Kênh này cần hoàn tất quyền ứng dụng và nhận một webhook có chữ ký để xác nhận hoạt động; chưa xác minh token qua API.",DateTime.UtcNow);
  try{
   using var request=new HttpRequestMessage(HttpMethod.Get,endpoint);if(channel.Type!="telegram")request.Headers.Authorization=new("Bearer",token);
   using var response=await factory.CreateClient("platform").SendAsync(request);using var doc=JsonDocument.Parse(await response.Content.ReadAsStringAsync());var body=doc.RootElement;
   if(!response.IsSuccessStatusCode||body.TryGetProperty("error",out _)||body.TryGetProperty("ok",out var ok)&&ok.ValueKind==JsonValueKind.False)
    throw new InboxFault(ExplainPlatformError(channel.Type,(int)response.StatusCode,body),502);
   var account=channel.Type=="telegram"?body.GetProperty("result"):body;
   var id=account.TryGetProperty("user_id",out var uid)?uid.ToString():account.TryGetProperty("id",out var aid)?aid.ToString():"";
   var name=account.TryGetProperty("first_name",out var first)&&channel.Type=="telegram"
    ?(first.ToString()+(account.TryGetProperty("username",out var un)&&un.ToString()!=""?$" (@{un})":""))
    :account.TryGetProperty("username",out var user)?user.ToString():account.TryGetProperty("name",out var n)?n.ToString():id;
   if(id.Length==0)throw new InboxFault("Phản hồi chưa có mã tài khoản. Chưa xác nhận kết nối.",502);
   if(channel.ExternalId!=""&&channel.ExternalId!=id)throw new InboxFault("Token thuộc tài khoản khác với ID bạn đã lưu. Hãy kiểm tra lại cấu hình.");
   var webhook="unverified";var detail="Đã xác minh tài khoản. Hoàn tất đăng ký webhook và gửi tin thật đến tài khoản để kiểm tra nhận tin.";
   if(channel.Type=="telegram"){
    using var hookResponse=await factory.CreateClient("platform").GetAsync($"https://api.telegram.org/bot{token}/getWebhookInfo");using var hookDoc=JsonDocument.Parse(await hookResponse.Content.ReadAsStringAsync());
    if(hookResponse.IsSuccessStatusCode&&hookDoc.RootElement.TryGetProperty("result",out var result)){
     var actual=result.TryGetProperty("url",out var u)?u.ToString():"";var expected=origin.TrimEnd('/')+"/webhooks/"+channel.Id;
     if(origin==""){webhook="polling";detail="Đã xác minh Bot "+name+"! Đang chạy chế độ Localhost thông minh (nhận & gửi tin trực tiếp không cần HTTPS).";}
     else{webhook=actual.Length==0?"missing":actual==expected?"registered":"different";detail=webhook=="registered"?"Đã xác minh Bot và URL webhook. Gửi một tin đến Bot để xác nhận nhận/trả lời đầu cuối.":webhook=="different"?"Bot đang dùng webhook ở ứng dụng khác. Bấm Kích hoạt Webhook để chuyển nơi nhận tin về website này.":"Bot chưa gắn webhook. Bấm Kích hoạt Webhook sau khi tên miền HTTPS đã hoạt động.";}
    }
   }
   return new(true,name[..Math.Min(name.Length,200)],id,webhook,detail,DateTime.UtcNow);
  }catch(InboxFault){throw;}catch{throw new InboxFault("Không kết nối được tới máy chủ nền tảng. Hãy kiểm tra kết nối mạng Internet của thiết bị rồi thử lại.",502);}
 }

 public async Task<int> PollTelegramUpdates(Channel channel,Ingestion ingestion)
 {
  if(channel.Type!="telegram"||channel.IsDemo||channel.Status=="disabled"||channel.TokenEncrypted=="")return 0;
  var token=Secret(channel.TokenEncrypted);
  var client=factory.CreateClient("platform");
  // Ensure webhook is cleared once when operating in local pull mode so getUpdates is permitted by Telegram.
  if(!TelegramOffsets.ContainsKey(channel.Id))
  {
   try{await client.PostAsJsonAsync($"https://api.telegram.org/bot{token}/deleteWebhook",new{drop_pending_updates=false});}catch{}
   TelegramOffsets[channel.Id]=0;
  }
  var offset=TelegramOffsets.GetValueOrDefault(channel.Id,0);
  var url=$"https://api.telegram.org/bot{token}/getUpdates?timeout=0&limit=40&allowed_updates=%5B%22message%22%5D"+(offset>0?$"&offset={offset}":"");
  using var response=await client.GetAsync(url);
  using var doc=JsonDocument.Parse(await response.Content.ReadAsStringAsync());
  var root=doc.RootElement;
  if(!response.IsSuccessStatusCode||!root.TryGetProperty("ok",out var ok)||!ok.GetBoolean())
   throw new InboxFault(ExplainPlatformError("telegram",(int)response.StatusCode,root),502);
  if(!root.TryGetProperty("result",out var updates)||updates.ValueKind!=JsonValueKind.Array)return 0;
  var batch=new List<Incoming>();
  long maxUpdate=offset-1;
  foreach(var u in updates.EnumerateArray())
  {
   if(u.TryGetProperty("update_id",out var uid)&&uid.TryGetInt64(out var num)&&num>maxUpdate)maxUpdate=num;
   batch.AddRange(IncomingParser.Parse(channel,u));
  }
  if(maxUpdate>=offset)TelegramOffsets[channel.Id]=maxUpdate+1;
  if(batch.Count>0)await ingestion.Accept(channel,batch);
  return batch.Count;
 }
}

public static class ChannelConnections
{
 public static void MapChannelConnections(this WebApplication app)
 {
  app.MapPost("/api/channels/{id}/check",async(string id,Tenant tenant,InboxDb db,Connector connector,SocialLogin login)=>{
   await tenant.Owner();var channel=await db.Channels.SingleOrDefaultAsync(c=>c.Id==id&&c.ShopId==tenant.ShopId)??throw new InboxFault("Không tìm thấy kênh.",404);
   try{var check=await connector.CheckConnection(channel,login.Origin());if(check.TokenAccepted&&channel.ExternalId.Length==0)channel.ExternalId=check.AccountId;channel.LastError="";await db.SaveChangesAsync();return Results.Ok(check);}
   catch(InboxFault e){channel.LastError=e.Message;await db.SaveChangesAsync();throw;}
  }).RequireAuthorization().RequireRateLimiting("auth");

  // Non-destructive Pre-Flight Connection Test right inside the modal before saving!
  app.MapPost("/api/channels/precheck",async(JsonElement input,Tenant tenant,Connector connector,SocialLogin login)=>{
   await tenant.Owner();
   var type=SocialLogin.Value(input,"type").Trim().ToLowerInvariant();
   if(!new[]{"telegram","facebook","instagram","zalo","tiktok"}.Contains(type))throw new InboxFault("Nền tảng không hợp lệ.");
   var token=Connector.CleanToken(type,SocialLogin.Value(input,"token"));
   var externalId=SocialLogin.Value(input,"externalId").Trim();
   var appSecret=Connector.CleanToken("secret",SocialLogin.Value(input,"appSecret"));
   var apiVersion=SocialLogin.Value(input,"apiVersion").Trim();
   if(apiVersion=="")apiVersion="v27.0";
   if(!Regex.IsMatch(apiVersion,@"^v\d{1,3}\.0$"))throw new InboxFault("Phiên bản Graph API cần có dạng v27.0.");
   if(token.Length<8||token.Length>4000)throw new InboxFault("Hãy dán mã Token hợp lệ trước khi kiểm tra.");

   if(type is "zalo" or "tiktok")
   {
    if(externalId.Length==0)throw new InboxFault(type=="zalo"?"Hãy nhập Zalo OA ID.":"Hãy nhập TikTok Business ID (open_id).");
    if(appSecret.Length<6)throw new InboxFault(type=="zalo"?"Hãy nhập Zalo OA Secret Key để xác thực chữ ký tin nhắn.":"Hãy nhập TikTok App / Client Secret.");
    return Results.Ok(new{ok=true,kind="webhook_only",accountId=externalId,accountName=(type=="zalo"?"Zalo OA · ":"TikTok · ")+externalId,pages=Array.Empty<object>(),detail=$"✓ Định dạng mã {type.ToUpperInvariant()} hợp lệ! Nhấn 'Liên kết vào hộp thư ngay' để lưu và nhận địa chỉ Webhook."});
   }

   if(type=="facebook")
   {
    var fbApp=login.App("facebook");
    var reqAppId=SocialLogin.Value(input,"appId").Trim();
    if(reqAppId=="")reqAppId=fbApp.ClientId;
    var reqSecret=appSecret!=""?appSecret:connector.Secret(fbApp.SecretEncrypted);
    var (effectiveToken,upgraded)=await connector.TryUpgradeFacebookToken(token,reqAppId,reqSecret,apiVersion);
    var pages=await connector.DiscoverFacebookPages(effectiveToken,apiVersion);
    if(pages.Count>0)
     return Results.Ok(new{ok=true,kind="user_token",permanent=upgraded,accountId=pages[0].Id,accountName=pages[0].Name,pages=pages.Select(p=>new{id=p.Id,name=p.Name}),detail=$"✓ Phát hiện {pages.Count} Fanpage từ mã của bạn"+(upgraded?" (Đã sẵn sàng cấp Page Token VĨNH VIỄN không hết hạn!)":"!")+" Chọn trang rồi nhấn Liên kết ngay."});
   }

   var probe=new Channel{ShopId=tenant.ShopId,Type=type,ExternalId=externalId,ApiVersion=apiVersion,TokenEncrypted=connector.Protect(token),Status="configured"};
   var check=await connector.CheckConnection(probe,login.Origin());
   return Results.Ok(new{ok=true,kind="direct",accountId=check.AccountId,accountName=check.AccountName,pages=Array.Empty<object>(),detail="✓ "+check.Detail});
  }).RequireAuthorization().RequireRateLimiting("auth");

  // Localhost / On-Demand Telegram Update Puller (works without HTTPS/ngrok!)
  app.MapPost("/api/channels/{id}/telegram-poll",async(string id,Tenant tenant,InboxDb db,Connector connector,Ingestion ingestion)=>{
   await tenant.Owner();
   var channel=await db.Channels.SingleOrDefaultAsync(c=>c.Id==id&&c.ShopId==tenant.ShopId)??throw new InboxFault("Không tìm thấy kênh.",404);
   if(channel.Type!="telegram")throw new InboxFault("Chỉ áp dụng cho kênh Telegram.");
   var imported=await connector.PollTelegramUpdates(channel,ingestion);
   return Results.Ok(new{ok=true,imported});
  }).RequireAuthorization();

  app.MapPost("/api/channels/quick-connect",async(JsonElement input,Tenant tenant,InboxDb db,Connector connector,SocialLogin login,ChannelHistory history,Ingestion ingestion,ChangeBus bus)=>{
   await tenant.Owner();
   var type=SocialLogin.Value(input,"type").Trim().ToLowerInvariant();
   if(!new[]{"telegram","facebook","instagram","zalo","tiktok"}.Contains(type))throw new InboxFault("Nền tảng không hợp lệ.");
   var customName=SocialLogin.Value(input,"name").Trim();
   var externalId=SocialLogin.Value(input,"externalId").Trim();
   var token=Connector.CleanToken(type,SocialLogin.Value(input,"token"));
   var appSecret=Connector.CleanToken("secret",SocialLogin.Value(input,"appSecret"));
   var apiVersion=SocialLogin.Value(input,"apiVersion").Trim();
   if(apiVersion=="")apiVersion="v27.0";
   if(!Regex.IsMatch(apiVersion,@"^v\d{1,3}\.0$"))throw new InboxFault("Phiên bản Graph API cần có dạng v27.0.");
   if(token.Length<8||token.Length>4000)throw new InboxFault("Hãy nhập Token hợp lệ được nền tảng cấp.");
   if(type is "zalo" or "tiktok" && externalId.Length==0)throw new InboxFault(type=="zalo"?"Hãy nhập Zalo OA ID.":"Hãy nhập TikTok Business ID (open_id).");
   if(type is "zalo" or "tiktok" && appSecret.Length==0)throw new InboxFault(type=="zalo"?"Hãy nhập Zalo OA Secret Key để xác thực chữ ký tin nhắn.":"Hãy nhập TikTok App / Client Secret để xác thực chữ ký tin nhắn.");
   if(appSecret.Length>1000||externalId.Length>100||customName.Length>100)throw new InboxFault("Thông tin vượt quá độ dài cho phép.");

   var rawVerify=SocialLogin.Value(input,"verifyToken").Trim();
   if(rawVerify!=""&&!Regex.IsMatch(rawVerify,@"^[A-Za-z0-9_-]{16,200}$"))throw new InboxFault("Verify token cần 16–200 ký tự chữ, số, gạch dưới hoặc gạch ngang.");
   if(rawVerify=="")rawVerify=Convert.ToHexStringLower(System.Security.Cryptography.RandomNumberGenerator.GetBytes(24));

   var origin=login.Origin();

   // Smart Facebook User-Token -> Multi-Fanpage + Permanent Page Token Auto-Resolver!
   if(type=="facebook")
   {
    var fbApp=login.App("facebook");
    var reqAppId=SocialLogin.Value(input,"appId").Trim();
    if(reqAppId=="")reqAppId=fbApp.ClientId;
    var rawSecret=appSecret!=""?appSecret:connector.Secret(fbApp.SecretEncrypted);
    var (effectiveToken,upgraded)=await connector.TryUpgradeFacebookToken(token,reqAppId,rawSecret,apiVersion);
    var pages=await connector.DiscoverFacebookPages(effectiveToken,apiVersion);
    if(pages.Count>0)
    {
     var requestedIds=input.TryGetProperty("pageIds",out var arr)&&arr.ValueKind==JsonValueKind.Array
      ?arr.EnumerateArray().Select(x=>x.ToString()).Where(x=>x!="").Distinct().ToList():[];
     if(requestedIds.Count==0&&pages.Count>1)
      return Results.Ok(new{choosePages=true,pages=pages.Select(p=>new{id=p.Id,name=p.Name}),detail=$"Tìm thấy {pages.Count} Fanpage từ mã Token của bạn. Hãy tích chọn các trang muốn gom về hộp thư!"});
     var targets=requestedIds.Count>0?pages.Where(p=>requestedIds.Contains(p.Id)).ToList():[pages[0]];
     if(targets.Count==0)throw new InboxFault("Hãy chọn ít nhất một Fanpage để liên kết.");
     var linkedIds=new List<string>();var totalImported=0;var totalSubscribed=0;Channel? firstChannel=null;
     var sharedSecret=appSecret!=""?connector.Protect(appSecret):fbApp.SecretEncrypted;
     var sharedVerify=fbApp.VerifyEncrypted!=""?fbApp.VerifyEncrypted:connector.Protect(rawVerify);
     await Ingestion.Gate.WaitAsync();
     try{
      foreach(var pg in targets)
       if(await db.Channels.AnyAsync(c=>c.Type=="facebook"&&c.ExternalId==pg.Id&&c.ShopId!=tenant.ShopId))
        throw new InboxFault($"Fanpage {pg.Name} đã được gắn với một không gian khác.",409);
      foreach(var pg in targets){
       var ch=await db.Channels.FirstOrDefaultAsync(c=>c.Type=="facebook"&&c.ExternalId==pg.Id&&c.ShopId==tenant.ShopId)??new Channel{ShopId=tenant.ShopId,Type="facebook"};
       ch.Name=(targets.Count==1&&customName!=""?customName:pg.Name)[..Math.Min((targets.Count==1&&customName!=""?customName:pg.Name).Length,100)];
       ch.ExternalId=pg.Id;ch.ApiVersion=apiVersion;ch.TokenEncrypted=connector.Protect(pg.AccessToken);
       if(sharedSecret!="")ch.AppSecretEncrypted=sharedSecret;
       if(ch.VerifyTokenEncrypted=="")ch.VerifyTokenEncrypted=sharedVerify;
       ch.TokenExpiresAt=null;ch.Status="configured";ch.LastError="";
       if(db.Entry(ch).State==EntityState.Detached)db.Channels.Add(ch);
       tenant.Log("Liên kết nhanh Fanpage",ch.Name);
       firstChannel??=ch;linkedIds.Add(ch.Id);
      }
      await db.SaveChangesAsync();
     }finally{Ingestion.Gate.Release();}
     foreach(var cid in linkedIds){
      var ch=await db.Channels.SingleAsync(c=>c.Id==cid);
      try{await login.Subscribe(ch);totalSubscribed++;}catch{}
      try{var batch=await history.Fetch(ch,true);totalImported+=await ChannelHistory.Import(db,ch,batch.Messages);}catch{}
     }
     bus.Publish(tenant.ShopId);
     var hookBase=(origin!=""?origin:$"{app.Urls.FirstOrDefault()??""}").TrimEnd('/');
     var permNote=upgraded?" (Page Token VĨNH VIỄN — không cần đăng nhập lại)":"";
     return Results.Ok(new{id=firstChannel!.Id,ids=linkedIds,name=targets.Count==1?firstChannel.Name:$"{targets.Count} Fanpage Facebook",externalId=firstChannel.ExternalId,permanent=upgraded,webhookSubscribed=totalSubscribed==targets.Count&&origin!="",imported=totalImported,webhookUrl=hookBase+"/webhooks/"+firstChannel.Id,verifyToken=connector.Secret(firstChannel.VerifyTokenEncrypted),detail=$"Đã liên kết {targets.Count} Fanpage{permNote}"+(totalImported>0?$" và kéo {totalImported} tin nhắn vào hộp thư!":" — hệ thống sẽ tự động kéo tin mới liên tục!")});
    }
   }

   var probe=new Channel{
    ShopId=tenant.ShopId,Type=type,Name=customName,ExternalId=externalId,ApiVersion=type=="telegram"&&(origin=="")?"poll":apiVersion,
    TokenEncrypted=connector.Protect(token),
    AppSecretEncrypted=appSecret!=""?connector.Protect(appSecret):(type is "facebook" or "instagram"?login.App(type).SecretEncrypted:""),
    VerifyTokenEncrypted=(type is "facebook" or "instagram")&&login.App(type).VerifyEncrypted!=""?login.App(type).VerifyEncrypted:connector.Protect(rawVerify),
    Status="configured"
   };

   string resolvedName=customName,resolvedId=externalId,statusNote="Đã lưu liên kết tài khoản.";
   if(type is "telegram" or "facebook" or "instagram"){
    var check=await connector.CheckConnection(probe,origin);
    if(check.AccountId!="")resolvedId=check.AccountId;
    if(resolvedName=="")resolvedName=check.AccountName!=""?check.AccountName:(type=="telegram"?"Telegram Bot":"Tài khoản "+type);
   }else if(resolvedName==""){
    resolvedName=(type=="zalo"?"Zalo OA · ":"TikTok · ")+resolvedId;
   }
   if(type is "facebook" or "instagram" && resolvedId=="")throw new InboxFault("Không xác định được ID tài khoản từ token. Hãy kiểm tra lại quyền token.");

   Channel channel;
   await Ingestion.Gate.WaitAsync();
   try{
    if(resolvedId!=""&&await db.Channels.AnyAsync(c=>c.Type==type&&c.ExternalId==resolvedId&&c.ShopId!=tenant.ShopId))
     throw new InboxFault("Tài khoản này đã được gắn với một không gian khác.",409);
    channel=resolvedId!=""?await db.Channels.FirstOrDefaultAsync(c=>c.Type==type&&c.ExternalId==resolvedId&&c.ShopId==tenant.ShopId)??new Channel{ShopId=tenant.ShopId,Type=type}:new Channel{ShopId=tenant.ShopId,Type=type};
    channel.Name=resolvedName[..Math.Min(resolvedName.Length,100)];
    channel.ExternalId=resolvedId;
    channel.ApiVersion=type=="telegram"&&(origin=="")?"poll":apiVersion;
    channel.TokenEncrypted=probe.TokenEncrypted;
    if(probe.AppSecretEncrypted!="")channel.AppSecretEncrypted=probe.AppSecretEncrypted;
    if(channel.VerifyTokenEncrypted=="")channel.VerifyTokenEncrypted=probe.VerifyTokenEncrypted;
    channel.TokenExpiresAt=null;
    channel.Status="configured";
    channel.LastError="";
    if(db.Entry(channel).State==EntityState.Detached)db.Channels.Add(channel);
    tenant.Log("Liên kết nhanh kênh",channel.Type+":"+channel.Name);
    await db.SaveChangesAsync();
   }finally{Ingestion.Gate.Release();}

   var webhookSubscribed=false;
   var imported=0;
   if(type=="telegram"&&origin!=""){
    try{await connector.RegisterTelegram(channel,origin);channel.ApiVersion="";await db.SaveChangesAsync();webhookSubscribed=true;statusNote=$"Đã xác minh {channel.Name} và tự động kích hoạt Webhook nhận tin tức thời!";}
    catch(InboxFault e){channel.ApiVersion="poll";await db.SaveChangesAsync();statusNote=$"Đã xác minh {channel.Name}! Chuyển sang chế độ tự kéo tin trực tiếp ({e.Message}).";}
   }else if(type=="telegram"){
    try{imported=await connector.PollTelegramUpdates(channel,ingestion);}catch{}
    webhookSubscribed=true;
    statusNote=$"Đã kết nối {channel.Name} ở chế độ Localhost thông minh!"+(imported>0?$" Đã kéo ngay {imported} tin nhắn mới vào hộp thư!":" Bạn có thể nhắn thử vào Bot trên điện thoại ngay bây giờ!");
   }else if(type is "facebook" or "instagram"){
    if(origin!=""){try{await login.Subscribe(channel);webhookSubscribed=true;}catch{}}
    try{var batch=await history.Fetch(channel);imported=await ChannelHistory.Import(db,channel,batch.Messages);}catch{}
    statusNote=$"Đã liên kết {channel.Name}"+(imported>0?$" và kéo {imported} tin nhắn gần nhất về hộp thư!":".")+(origin==""?" (Đang chạy Localhost: bạn có thể gửi tin và bấm 'Đồng bộ tin gần nhất' bất cứ lúc nào).":"");
   }else{
    statusNote=$"Đã lưu cấu hình {channel.Name}. Sao chép địa chỉ Webhook bên dưới dán vào trang quản trị {(type=="zalo"?"Zalo OA":"TikTok")} để bắt đầu nhận tin.";
   }
   bus.Publish(tenant.ShopId);
   var webhookUrl=(origin!=""?origin:$"{app.Urls.FirstOrDefault()??""}").TrimEnd('/')+(type=="tiktok"?"/webhooks/tiktok":"/webhooks/"+channel.Id);
   return Results.Ok(new{id=channel.Id,name=channel.Name,externalId=channel.ExternalId,webhookSubscribed,localPoll=channel.ApiVersion=="poll",imported,webhookUrl,verifyToken=type is "facebook" or "instagram"?connector.Secret(channel.VerifyTokenEncrypted):"",detail=statusNote});
  }).RequireAuthorization().RequireRateLimiting("auth");

  app.MapPost("/api/channels/{id}/disconnect",async(string id,Tenant tenant,InboxDb db,ChangeBus bus)=>{
   await tenant.Owner();var channel=await db.Channels.SingleOrDefaultAsync(c=>c.Id==id&&c.ShopId==tenant.ShopId)??throw new InboxFault("Không tìm thấy kênh.",404);
   if(channel.Type=="website")throw new InboxFault("Tắt liên hệ website trong phần Trang cá nhân & CV.");
   await Ingestion.Gate.WaitAsync();
   try{channel.Status="disabled";channel.TokenEncrypted="";channel.AppSecretEncrypted="";channel.VerifyTokenEncrypted="";channel.TokenExpiresAt=null;channel.LastError="";tenant.Log("Ngắt kết nối kênh",channel.Name);await db.SaveChangesAsync();}
   finally{Ingestion.Gate.Release();}
   bus.Publish(tenant.ShopId);return Results.Ok(new{ok=true});
  }).RequireAuthorization();
 }
}
