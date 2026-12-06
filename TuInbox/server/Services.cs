using System.Collections.Concurrent;
using System.Threading.Channels;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;

namespace TuInbox;

public class InboxFault(string message,int status=400) : Exception(message) { public int Status {get;}=status; }
public class Tenant(InboxDb db, IHttpContextAccessor accessor) {
 public string UserId => accessor.HttpContext!.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "";
 public string ShopId => accessor.HttpContext!.User.FindFirstValue("shop") ?? "";
 public async Task<Member> Member() => await db.Members.FirstOrDefaultAsync(m=>m.UserId==UserId && m.ShopId==ShopId && m.Active) ?? throw new InboxFault("Bạn không có quyền truy cập shop này.",403);
 public async Task Owner() { if((await Member()).Role!="owner") throw new InboxFault("Chức năng này dành cho chủ shop.",403); }
 public async Task<Conversation> Conversation(string id) { var m=await Member(); return await db.Conversations.FirstOrDefaultAsync(c=>c.Id==id && c.ShopId==ShopId && (m.Role=="owner" || c.AssigneeId==null || c.AssigneeId==UserId)) ?? throw new InboxFault("Không tìm thấy hội thoại hoặc bạn chưa được phân công.",404); }
 public void Log(string action,string detail="") => db.Audits.Add(new Audit{ShopId=ShopId,Actor=UserId,Action=action,Detail=detail});
}
public class ChangeBus {
 readonly ConcurrentDictionary<string,ConcurrentDictionary<string,System.Threading.Channels.Channel<bool>>> listeners=new();
 public (string,System.Threading.Channels.Channel<bool>) Subscribe(string shop) {
  var key=Ids.New();
  var queue=System.Threading.Channels.Channel.CreateBounded<bool>(new BoundedChannelOptions(1){FullMode=BoundedChannelFullMode.DropOldest});
  var set=listeners.GetOrAdd(shop,_=>new());
  if(set.Count>=32&&set.Keys.FirstOrDefault() is {} oldest&&set.TryRemove(oldest,out var oldCh))oldCh.Writer.TryComplete();
  set[key]=queue;
  return(key,queue);
 }
 public void Remove(string shop,string id) { if(listeners.TryGetValue(shop,out var set)&&set.TryRemove(id,out var ch)) ch.Writer.TryComplete(); }
 public void Publish(string shop) { if(listeners.TryGetValue(shop,out var set)) foreach(var ch in set.Values) ch.Writer.TryWrite(true); }
 public void PublishAll() { foreach(var set in listeners.Values) foreach(var ch in set.Values) ch.Writer.TryWrite(true); }
}
public class PresenceTracker {
 readonly ConcurrentDictionary<string,DateTime> seen=new();
 public void Touch(string userId) { if(!string.IsNullOrEmpty(userId)) seen[userId]=DateTime.UtcNow; }
 public bool IsOnline(string userId) => seen.TryGetValue(userId,out var at) && (DateTime.UtcNow-at).TotalMinutes<6;
}
public partial class Connector(IHttpClientFactory factory,IDataProtectionProvider protection,IConfiguration config,IWebHostEnvironment env) {
 readonly IDataProtector protector=protection.CreateProtector("TuInbox.ChannelSecrets.v1");
 public string Protect(string text)=>protector.Protect(text);
 public string Secret(string encrypted)=>string.IsNullOrEmpty(encrypted)?"":protector.Unprotect(encrypted);
 public async Task<string> Send(Channel channel,string recipient,string content) {
  if(channel.Type=="website"&&channel.Status!="disabled")return "web-"+Ids.New();
  if(channel.Type=="simulator" || channel.IsDemo){if(env.IsDevelopment()&&config.GetValue<bool>("Testing:EnableFixtures"))return "fixture-"+Ids.New();throw new InboxFault("Internal test channel cannot send public messages.");}
  if(channel.Status=="disabled" || string.IsNullOrEmpty(channel.TokenEncrypted)) throw new InboxFault("Kênh chưa sẵn sàng. Hãy kiểm tra cấu hình kết nối.");
  var token=Secret(channel.TokenEncrypted);
  string endpoint; object payload;
  if(channel.Type=="telegram") { endpoint=$"https://api.telegram.org/bot{token}/sendMessage"; payload=new{chat_id=recipient,text=content}; }
  else if(channel.Type=="facebook" || channel.Type=="instagram") {
   var host=channel.Type=="instagram"?"graph.instagram.com":"graph.facebook.com";
   endpoint=$"https://{host}/{channel.ApiVersion}/{channel.ExternalId}/messages";
   payload=channel.Type=="facebook"?new{recipient=new{id=recipient},message=new{text=content},messaging_type="RESPONSE"}:(object)new{recipient=new{id=recipient},message=new{text=content}};
  } else if(channel.Type=="zalo") { endpoint="https://openapi.zalo.me/v3.0/oa/message/cs"; payload=new{recipient=new{user_id=recipient},message=new{text=content}}; }
  else if(channel.Type=="tiktok") { endpoint="https://business-api.tiktok.com/open_api/v1.3/business/message/send/";payload=new{business_id=channel.ExternalId,recipient_type="CONVERSATION",recipient,message_type="TEXT",text=new{body=content}}; }
  else throw new InboxFault("Loại kênh không được hỗ trợ.");
  var client=factory.CreateClient("platform");
  using var req=new HttpRequestMessage(HttpMethod.Post,endpoint){Content=JsonContent.Create(payload)};
  if(channel.Type=="facebook" || channel.Type=="instagram") {
   req.Headers.Authorization=new("Bearer",token);
  } else if(channel.Type=="zalo") { req.Headers.Add("access_token",token); }
  else if(channel.Type=="tiktok") { req.Headers.Add("Access-Token",token); }
  try {
   using var response=await client.SendAsync(req);
   using var json=JsonDocument.Parse(await response.Content.ReadAsStringAsync()); var root=json.RootElement;
   if(root.TryGetProperty("code",out var code)&&code.GetInt32()!=0)throw new InboxFault("TikTok từ chối gửi (mã "+code+"). Kiểm tra quyền Business Messaging, token, giới hạn và thời hạn trả lời.");
   if(!response.IsSuccessStatusCode || root.TryGetProperty("error",out var e) && e.ValueKind!=JsonValueKind.Null && (e.ValueKind!=JsonValueKind.Number || e.GetInt32()!=0) || root.TryGetProperty("ok",out var ok) && ok.ValueKind==JsonValueKind.False)
    throw new InboxFault($"Nền tảng từ chối gửi (HTTP {(int)response.StatusCode}). Kiểm tra token, quyền nhắn tin và thời hạn trả lời.");
   if(channel.Type=="telegram") return root.GetProperty("result").GetProperty("message_id").ToString();
   if(root.TryGetProperty("message_id",out var mid)) return mid.ToString();
   if(root.TryGetProperty("data",out var data)) {if(data.TryGetProperty("message_id",out var zid))return zid.ToString();if(data.TryGetProperty("message",out var detail)&&detail.TryGetProperty("message_id",out var tid))return tid.ToString();}
   throw new InboxFault("Phản hồi chưa xác nhận mã tin nhắn. Kiểm tra phía nền tảng trước khi gửi lại.");
  } catch(InboxFault){throw;} catch { throw new InboxFault("Không xác nhận được kết quả gửi. Kiểm tra phía nền tảng trước khi gửi lại để tránh trùng tin."); }
 }
 public async Task RegisterTelegram(Channel channel,string origin) {
  if(!Uri.TryCreate(origin,UriKind.Absolute,out var uri)||uri.Scheme!="https") throw new InboxFault("Cần cấu hình PublicOrigin là tên miền HTTPS của máy chủ .NET.");
  var token=Secret(channel.TokenEncrypted); var secret=Secret(channel.VerifyTokenEncrypted);
  try { using var response=await factory.CreateClient("platform").PostAsJsonAsync($"https://api.telegram.org/bot{token}/setWebhook",new{url=origin.TrimEnd('/')+"/webhooks/"+channel.Id,secret_token=secret,allowed_updates=new[]{"message"}}); using var json=JsonDocument.Parse(await response.Content.ReadAsStringAsync()); if(!response.IsSuccessStatusCode || !json.RootElement.GetProperty("ok").GetBoolean()) throw new InboxFault("Telegram chưa chấp nhận webhook. Kiểm tra token và tên miền HTTPS."); }
  catch(InboxFault){throw;} catch { throw new InboxFault("Không kết nối được Telegram."); }
 }
 public bool Verify(Channel c,HttpRequest request,string body,JsonElement json) {
  if(c.Type=="telegram") return Passwords.Equal(Secret(c.VerifyTokenEncrypted),request.Headers["X-Telegram-Bot-Api-Secret-Token"].ToString());
  if(c.Type=="facebook" || c.Type=="instagram") { var secret=Secret(c.AppSecretEncrypted); if(secret.Length==0)return false; var hash=Convert.ToHexStringLower(HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret),Encoding.UTF8.GetBytes(body))); return Passwords.Equal("sha256="+hash,request.Headers["X-Hub-Signature-256"].ToString()); }
  if(c.Type=="zalo") { if(!json.TryGetProperty("app_id",out var app)||!json.TryGetProperty("timestamp",out var ts))return false; var secret=Secret(c.AppSecretEncrypted); if(secret.Length==0)return false; var hash=Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(app.ToString()+body+ts.ToString()+secret))); return Passwords.Equal("mac="+hash,request.Headers["X-ZEvent-Signature"].ToString()); }
  if(c.Type=="tiktok") {
   var parts=request.Headers["TikTok-Signature"].ToString().Split(',').Select(x=>x.Trim().Split('=',2)).Where(x=>x.Length==2).ToArray();var ts=parts.FirstOrDefault(x=>x[0]=="t")?[1];var sig=parts.FirstOrDefault(x=>x[0]=="s")?[1];
   var secret=Secret(c.AppSecretEncrypted);if(secret.Length==0||!long.TryParse(ts,out var stamp)||sig==null||Math.Abs(DateTimeOffset.UtcNow.ToUnixTimeSeconds()-stamp)>300)return false;
   var expected=Convert.ToHexStringLower(HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret),Encoding.UTF8.GetBytes(ts+"."+body)));return Passwords.Equal(expected,sig);
  }
  return false;
 }
}
public record Incoming(string ExternalId,string Name,string MessageId,string Content);
public static class IncomingParser {
 public static IEnumerable<Incoming> Parse(Channel channel,JsonElement root) {
  if(channel.Type=="tiktok") {
   if(!root.TryGetProperty("event",out var ev)||ev.ToString()!="im_receive_msg")yield break;
   var business=root.TryGetProperty("to_user_id",out var to)?to.ToString():root.TryGetProperty("user_openid",out var openid)?openid.ToString():"";if(business!=channel.ExternalId)yield break;
   if(!root.TryGetProperty("content",out var rawContent))yield break;
   using var parsed=rawContent.ValueKind==JsonValueKind.String?JsonDocument.Parse(rawContent.GetString()??"{}"):JsonDocument.Parse(rawContent.GetRawText());var content=parsed.RootElement;
   var conversation=content.TryGetProperty("conversation_id",out var cid)?cid.ToString():content.TryGetProperty("conversation_short_id",out var shortid)?shortid.ToString():"";
   var message=content.TryGetProperty("message_id",out var mid)?mid.ToString():content.TryGetProperty("server_message_id",out var serverid)?serverid.ToString():"";
   if(conversation.Length==0||message.Length==0)yield break;
   var kindLabel=content.TryGetProperty("message_type",out var mt)?mt.ToString().ToUpperInvariant() switch{"IMAGE"=>"Ảnh","VIDEO"=>"Video","AUDIO"=>"Âm thanh","STICKER"=>"Nhãn dán",_=>"Tin nhắn đính kèm"}:"Tin nhắn đính kèm";
   var text=$"[{kindLabel} — xem trên TikTok]";if(content.TryGetProperty("text",out var t))text=t.ValueKind==JsonValueKind.Object&&t.TryGetProperty("body",out var b)?b.ToString():t.ValueKind==JsonValueKind.String?t.ToString():text;
   var name=root.TryGetProperty("from_user_id",out var from)?from.ToString():conversation;
   yield return new(conversation,"Khách TikTok "+name[^Math.Min(4,name.Length)..],message,text);yield break;
  }
  if(channel.Type=="telegram") {
   if(!root.TryGetProperty("message",out var m))yield break;
   var sender=m.GetProperty("chat").GetProperty("id").ToString(); var name=m.TryGetProperty("from",out var from)&&from.TryGetProperty("first_name",out var n)?n.GetString()??sender:sender;
   var fallback="[Tin nhắn đính kèm — xem trên Telegram]";
   if(m.TryGetProperty("photo",out _))fallback="[Ảnh — xem trên Telegram]";
   else if(m.TryGetProperty("video",out _))fallback="[Video — xem trên Telegram]";
   else if(m.TryGetProperty("document",out var doc))fallback=doc.TryGetProperty("file_name",out var fn)&&!string.IsNullOrWhiteSpace(fn.GetString())?$"[Tệp: {fn.GetString()} — xem trên Telegram]":"[Tệp đính kèm — xem trên Telegram]";
   else if(m.TryGetProperty("voice",out _)||m.TryGetProperty("audio",out _))fallback="[Âm thanh — xem trên Telegram]";
   else if(m.TryGetProperty("sticker",out _))fallback="[Nhãn dán — xem trên Telegram]";
   var content=m.TryGetProperty("text",out var t)?t.GetString():m.TryGetProperty("caption",out var cap)?cap.GetString():fallback;
   yield return new(sender,name,sender+":"+m.GetProperty("message_id"),content??""); yield break;
  }
  if(channel.Type=="zalo") {
   if(!root.TryGetProperty("event_name",out var ev)||!ev.ToString().StartsWith("user_send_"))yield break;
   if(!root.TryGetProperty("recipient",out var recipient)||recipient.GetProperty("id").ToString()!=channel.ExternalId)yield break;
   var sender=root.GetProperty("sender").GetProperty("id").ToString(); var msg=root.GetProperty("message");
   var zLabel=ev.ToString() switch{"user_send_image"=>"Ảnh","user_send_file"=>"Tệp đính kèm","user_send_audio"=>"Âm thanh","user_send_sticker"=>"Nhãn dán","user_send_video"=>"Video","user_send_gif"=>"GIF",_=>"Tin nhắn đính kèm"};
   yield return new(sender,"Khách Zalo "+sender[^Math.Min(4,sender.Length)..],msg.GetProperty("msg_id").ToString(),msg.TryGetProperty("text",out var z)?z.ToString():$"[{zLabel} — xem trên Zalo]"); yield break;
  }
  if(!root.TryGetProperty("entry",out var entries))yield break;
  foreach(var entry in entries.EnumerateArray()) {
   if(entry.GetProperty("id").ToString()!=channel.ExternalId || !entry.TryGetProperty("messaging",out var events))continue;
   foreach(var ev in events.EnumerateArray()) {
    if(!ev.TryGetProperty("message",out var m)||m.TryGetProperty("is_echo",out var echo)&&echo.ValueKind==JsonValueKind.True)continue;
    var sender=ev.GetProperty("sender").GetProperty("id").ToString();
    var mLabel="Tin nhắn đính kèm";
    if(m.TryGetProperty("attachments",out var atts)&&atts.ValueKind==JsonValueKind.Array&&atts.GetArrayLength()>0&&atts[0].TryGetProperty("type",out var atype))
     mLabel=atype.ToString() switch{"image"=>"Ảnh","video"=>"Video","audio"=>"Âm thanh","file"=>"Tệp đính kèm",_=>"Tin nhắn đính kèm"};
    yield return new(sender,"Khách "+sender[^Math.Min(4,sender.Length)..],m.GetProperty("mid").ToString(),m.TryGetProperty("text",out var t)?t.ToString():$"[{mLabel} — xem trên kênh gốc]");
   }
  }
 }
}
public class Ingestion(InboxDb db,ChangeBus bus) {
 // Process-wide serialization plus unique indexes ensure retried webhook events do not duplicate records.
 public static readonly SemaphoreSlim Gate=new(1,1);
 public async Task Accept(Channel channel,IEnumerable<Incoming> incoming) {
  await Gate.WaitAsync();
  try {
   await db.Entry(channel).ReloadAsync();
   if(channel.Status=="disabled")return;
   foreach(var item in incoming) {
    if(item.ExternalId.Length>200||item.MessageId.Length>300||string.IsNullOrWhiteSpace(item.Content))continue;
    var key=channel.Id+":"+item.MessageId;
    if(await db.Messages.AnyAsync(m=>m.DedupKey==key))continue;
    await using var transaction=await db.Database.BeginTransactionAsync();
    var contact=await db.Contacts.FirstOrDefaultAsync(c=>c.ChannelId==channel.Id && c.ExternalId==item.ExternalId);
    if(contact==null) { contact=new Contact{ShopId=channel.ShopId,ChannelId=channel.Id,ExternalId=item.ExternalId,Name=item.Name[..Math.Min(item.Name.Length,100)]}; db.Contacts.Add(contact); }
    var conv=await db.Conversations.FirstOrDefaultAsync(c=>c.ShopId==channel.ShopId&&c.ContactId==contact.Id);
    if(conv==null) { conv=new Conversation{ShopId=channel.ShopId,ContactId=contact.Id,ChannelId=channel.Id,Unread=0}; db.Conversations.Add(conv); }
    conv.Status="pending"; conv.ResolvedAt=null; conv.Unread++; conv.LastAt=DateTime.UtcNow; conv.LastMessage=item.Content[..Math.Min(item.Content.Length,4000)];
    db.Messages.Add(new Message{ShopId=channel.ShopId,ConversationId=conv.Id,Content=conv.LastMessage,ExternalId=item.MessageId,DedupKey=key});
    channel.LastSyncAt=DateTime.UtcNow; channel.LastError=""; channel.Status="active";
    await db.SaveChangesAsync(); await transaction.CommitAsync();
   }
  } finally { Gate.Release(); }
  bus.Publish(channel.ShopId);
 }
}
