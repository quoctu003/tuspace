using System.Globalization;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;

namespace TuInbox;
public record HistoryMessage(string ContactId,string Name,string MessageId,string Content,DateTime CreatedAt,string Direction);
public record HistoryBatch(List<HistoryMessage> Messages,int Conversations,bool HasMore);
public class ChannelHistory(SocialLogin social,Connector connector)
{
 public async Task<HistoryBatch> Fetch(Channel channel,bool deep=false)
 {
  if(channel.Type is not ("facebook" or "instagram"))throw new InboxFault("Kênh này nhận tin mới qua webhook; API hiện không đồng bộ lịch sử từ đây.");
  if(channel.Status=="disabled"||channel.TokenEncrypted==""||channel.ExternalId==""||channel.ApiVersion=="")throw new InboxFault("Cần liên kết và cấp quyền tài khoản trước.");
  var host=channel.Type=="facebook"?"graph.facebook.com":"graph.instagram.com";var basis=$"https://{host}/{channel.ApiVersion}/";var token=connector.Secret(channel.TokenEncrypted);
  var pageSize=deep?25:20;
  var msgLimit=deep?50:20;
  var maxPages=deep?4:1;
  var platform=channel.Type=="facebook"?"messenger":"instagram";
  var allThreads=new List<JsonElement>();
  var afterCursor="";
  var more=false;

  for(var pageIdx=0;pageIdx<maxPages;pageIdx++){
   var convUrl=basis+Uri.EscapeDataString(channel.ExternalId)+$"/conversations?fields=id,participants,updated_time&platform={platform}&limit={pageSize}"+(afterCursor!=""?"&after="+Uri.EscapeDataString(afterCursor):"");
   var list=await social.Get(convUrl,token);
   if(list.TryGetProperty("data",out var arr)&&arr.ValueKind==JsonValueKind.Array){
    foreach(var t in arr.EnumerateArray().Take(pageSize))allThreads.Add(t.Clone());
   }
   more=list.TryGetProperty("paging",out var paging)&&paging.TryGetProperty("next",out _);
   afterCursor="";
   if(deep&&more&&list.TryGetProperty("paging",out var pg)&&pg.TryGetProperty("cursors",out var cur)&&cur.TryGetProperty("after",out var aft)&&aft.ValueKind==JsonValueKind.String){
    afterCursor=aft.GetString()??"";
   }
   if(afterCursor=="")break;
  }

  var messages=new List<HistoryMessage>();
  foreach(var thread in allThreads){
   var id=SocialLogin.Value(thread,"id");if(id=="")continue;
   // Construct every URL locally; provider pagination URLs are never followed with credentials.
   var fieldsSpec=deep?$"messages.limit({msgLimit}){{id,message,created_time,from,to,attachments}}":"messages.limit(20){id,message,created_time,from,to}";
   var details=await social.Get(basis+Uri.EscapeDataString(id)+"?fields="+Uri.EscapeDataString(fieldsSpec),token);
   if(!details.TryGetProperty("messages",out var collection)||!collection.TryGetProperty("data",out var data))continue;
   var names=new Dictionary<string,string>();
   if(thread.TryGetProperty("participants",out var ps)&&ps.TryGetProperty("data",out var participants))foreach(var p in participants.EnumerateArray()){var pid=SocialLogin.Value(p,"id");if(pid!="")names[pid]=SocialLogin.Value(p,"name") is {Length:>0} name?name:SocialLogin.Value(p,"username");}
   foreach(var message in data.EnumerateArray().Take(msgLimit)){
    var mid=SocialLogin.Value(message,"id");if(mid.Length is <1 or >300||!message.TryGetProperty("from",out var from))continue;
    if(!DateTimeOffset.TryParse(SocialLogin.Value(message,"created_time"),CultureInfo.InvariantCulture,DateTimeStyles.None,out var stamp)||stamp.UtcDateTime<DateTime.UnixEpoch||stamp.UtcDateTime>DateTime.UtcNow.AddMinutes(5))continue;
    var sender=SocialLogin.Value(from,"id");var outgoing=sender==channel.ExternalId;var other=sender;
    if(outgoing){other="";if(message.TryGetProperty("to",out var to)&&to.TryGetProperty("data",out var recipients))other=recipients.EnumerateArray().Select(p=>SocialLogin.Value(p,"id")).FirstOrDefault(p=>p!=""&&p!=channel.ExternalId)??"";}
    if(other.Length is <1 or >200)continue;
    var text=SocialLogin.Value(message,"message");
    if(text==""){
     if(message.TryGetProperty("attachments",out var atts)&&atts.TryGetProperty("data",out var attArr)&&attArr.ValueKind==JsonValueKind.Array&&attArr.GetArrayLength()>0){
      var mime=SocialLogin.Value(attArr[0],"mime_type").ToLowerInvariant();
      text=mime.StartsWith("image/")?"[Ảnh đính kèm — xem trên kênh gốc]":mime.StartsWith("video/")?"[Video đính kèm — xem trên kênh gốc]":"[Tệp đính kèm — xem trên kênh gốc]";
     }else text="[Tin đính kèm — xem trên kênh gốc]";
    }
    var display=names.GetValueOrDefault(other);if(string.IsNullOrWhiteSpace(display)&&!outgoing)display=SocialLogin.Value(from,"name");if(string.IsNullOrWhiteSpace(display))display="Khách "+other[^Math.Min(4,other.Length)..];
    messages.Add(new(other,display[..Math.Min(display.Length,100)],mid,text[..Math.Min(text.Length,4000)],stamp.UtcDateTime,outgoing?"out":"in"));
   }
  }
  return new(messages.OrderBy(m=>m.CreatedAt).ToList(),allThreads.Count,more);
 }
 public static async Task<int> Import(InboxDb db,Channel channel,IEnumerable<HistoryMessage> messages)
 {
  var imported=0;await Ingestion.Gate.WaitAsync();
  try{
   // Recheck after the remote request, so a disconnected account cannot reimport data.
   await db.Entry(channel).ReloadAsync();if(channel.Status=="disabled"||channel.TokenEncrypted=="")throw new InboxFault("Tài khoản đã bị ngắt kết nối.",409);
   await using var tx=await db.Database.BeginTransactionAsync();
   foreach(var item in messages.OrderBy(m=>m.CreatedAt)){
    var key=channel.Id+":"+item.MessageId;if(await db.Messages.AnyAsync(m=>m.DedupKey==key))continue;
    var contact=await db.Contacts.FirstOrDefaultAsync(p=>p.ChannelId==channel.Id&&p.ExternalId==item.ContactId);
    if(contact==null){contact=new(){ShopId=channel.ShopId,ChannelId=channel.Id,ExternalId=item.ContactId,Name=item.Name};db.Contacts.Add(contact);}
    var conversation=await db.Conversations.FirstOrDefaultAsync(c=>c.ShopId==channel.ShopId&&c.ContactId==contact.Id);
    if(conversation==null){conversation=new(){ShopId=channel.ShopId,ChannelId=channel.Id,ContactId=contact.Id,CreatedAt=item.CreatedAt,LastAt=DateTime.UnixEpoch,Unread=0};db.Conversations.Add(conversation);}
    if(await db.Messages.AnyAsync(m=>m.ConversationId==conversation.Id&&m.ExternalId==item.MessageId))continue;
    db.Messages.Add(new(){ShopId=channel.ShopId,ConversationId=conversation.Id,ExternalId=item.MessageId,DedupKey=key,Content=item.Content,CreatedAt=item.CreatedAt,Direction=item.Direction,Status=item.Direction=="in"?"received":"sent"});
    if(item.CreatedAt>conversation.LastAt){conversation.LastAt=item.CreatedAt;conversation.LastMessage=item.Content;if(item.Direction=="in"){conversation.Unread++;conversation.Status="pending";conversation.ResolvedAt=null;}else if(conversation.Status!="resolved")conversation.Status="active";}
    if(item.CreatedAt<conversation.CreatedAt)conversation.CreatedAt=item.CreatedAt;
    imported++;await db.SaveChangesAsync();
   }
   channel.LastHistorySyncAt=DateTime.UtcNow;channel.LastError="";await db.SaveChangesAsync();await tx.CommitAsync();
  }finally{Ingestion.Gate.Release();}
  return imported;
 }
}
public static class ChannelHistoryEndpoints
{
 public static void MapChannelHistory(this WebApplication app)
 {
  app.MapPost("/api/channels/{id}/sync",async(string id,HttpRequest req,Tenant tenant,InboxDb db,ChannelHistory history,SocialTickets tickets,ChangeBus bus)=>{
   await tenant.Owner();var channel=await db.Channels.SingleOrDefaultAsync(c=>c.Id==id&&c.ShopId==tenant.ShopId)??throw new InboxFault("Không tìm thấy kênh.",404);
   if(channel.Type is not ("facebook" or "instagram")||channel.IsDemo)throw new InboxFault("Kênh này nhận tin mới qua webhook.");
   var deep=req.Query["deep"]=="true";
   if(req.ContentLength is >0 and <4096){try{using var doc=await JsonDocument.ParseAsync(req.Body);if(doc.RootElement.TryGetProperty("deep",out var dp)&&dp.ValueKind==JsonValueKind.True)deep=true;}catch{}}
   if(!tickets.Claim("sync:"+id,TimeSpan.FromSeconds(8)))throw new InboxFault("Kênh vừa đồng bộ. Chờ vài giây trước khi thử lại.",429);
   try{var batch=await history.Fetch(channel,deep);var imported=await ChannelHistory.Import(db,channel,batch.Messages);bus.Publish(tenant.ShopId);return Results.Ok(new{imported,conversations=batch.Conversations,batch.HasMore,deep,limit=deep?"Đã quét sâu tối đa 100 hội thoại × 50 tin nhắn mỗi hội thoại.":"Tối đa 20 hội thoại gần nhất, 20 tin mỗi hội thoại."});}
   catch(InboxFault e){channel.LastError=e.Message;await db.SaveChangesAsync();throw;}
  }).RequireAuthorization().RequireRateLimiting("auth");
 }
}
// Instagram long-lived tokens can be refreshed while still valid; expired/revoked grants require login.
public class SocialTokenRefresh(IServiceScopeFactory scopes) : BackgroundService
{
 protected override async Task ExecuteAsync(CancellationToken stoppingToken)
 {
  using var timer=new PeriodicTimer(TimeSpan.FromHours(6));
  do{try{await RefreshDue(stoppingToken);}catch(OperationCanceledException)when(stoppingToken.IsCancellationRequested){break;}catch{/* Retry next cycle without logging credentials or HTTP bodies. */}}
  while(await timer.WaitForNextTickAsync(stoppingToken));
 }
 public async Task RefreshDue(CancellationToken cancellationToken)
 {
  using var scope=scopes.CreateScope();var db=scope.ServiceProvider.GetRequiredService<InboxDb>();var social=scope.ServiceProvider.GetRequiredService<SocialLogin>();var connector=scope.ServiceProvider.GetRequiredService<Connector>();var bus=scope.ServiceProvider.GetRequiredService<ChangeBus>();var now=DateTime.UtcNow;var before=now.AddDays(14);
  var channels=await db.Channels.AsNoTracking().Where(c=>c.Type=="instagram"&&c.Status!="disabled"&&c.TokenEncrypted!=""&&c.TokenExpiresAt>now&&c.TokenExpiresAt<before).ToListAsync(cancellationToken);
  foreach(var c in channels){
   if(cancellationToken.IsCancellationRequested)break;
   try{var result=await social.Get("https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token="+Uri.EscapeDataString(connector.Secret(c.TokenEncrypted)));var token=SocialLogin.Value(result,"access_token");if(token=="")continue;var seconds=result.TryGetProperty("expires_in",out var secondsValue)?secondsValue.GetInt32():5184000;var expires=DateTime.UtcNow.AddSeconds(Math.Clamp(seconds,60,5184000));var encrypted=connector.Protect(token);
    await db.Channels.Where(x=>x.Id==c.Id&&x.TokenEncrypted==c.TokenEncrypted&&x.Status!="disabled").ExecuteUpdateAsync(set=>set.SetProperty(x=>x.TokenEncrypted,encrypted).SetProperty(x=>x.TokenExpiresAt,expires).SetProperty(x=>x.LastError,""),cancellationToken);
   }catch(InboxFault){await db.Channels.Where(x=>x.Id==c.Id&&x.TokenEncrypted==c.TokenEncrypted&&x.Status!="disabled").ExecuteUpdateAsync(set=>set.SetProperty(x=>x.LastError,"Chưa gia hạn được quyền Instagram. Kiểm tra hoặc liên kết lại trước khi hết hạn."),cancellationToken);}
   bus.Publish(c.ShopId);
  }
 }
}
