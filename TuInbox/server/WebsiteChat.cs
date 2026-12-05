using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;

namespace TuInbox;
public static class WebsiteChat
{
 const string CookieName="TuSpace.Visitor";
 static readonly SemaphoreSlim Gate=new(1,1);
 static string Visitor(HttpContext ctx,IDataProtectionProvider protection,bool create)
 {
  var protector=protection.CreateProtector("TuSpace.WebsiteVisitor.v1").ToTimeLimitedDataProtector();
  if(ctx.Request.Cookies.TryGetValue(CookieName,out var value))try{var id=protector.Unprotect(value,out _);if(System.Text.RegularExpressions.Regex.IsMatch(id,"^[a-f0-9]{32}$"))return id;}catch(System.Security.Cryptography.CryptographicException){}
  if(!create)return "";
  var visitor=Ids.New();ctx.Response.Cookies.Append(CookieName,protector.Protect(visitor,TimeSpan.FromDays(30)),new CookieOptions{HttpOnly=true,Secure=ctx.Request.IsHttps||!ctx.RequestServices.GetRequiredService<IWebHostEnvironment>().IsDevelopment(),SameSite=SameSiteMode.Lax,MaxAge=TimeSpan.FromDays(30),Path="/api/public/chat"});return visitor;
 }
 public static void MapWebsiteChat(this WebApplication app)
 {
  app.MapGet("/api/public/chat",async(HttpContext ctx,SiteStore site,InboxDb db,IAntiforgery csrf,IDataProtectionProvider protection)=>{
   var visitor=Visitor(ctx,protection,true);var owner=site.Read().OwnerAccountId;
   var channels=db.Channels.Where(c=>c.Type=="website"&&c.ExternalId==owner&&!c.IsDemo&&c.Status!="disabled").Select(c=>c.Id);
   var contact=await db.Contacts.FirstOrDefaultAsync(c=>channels.Contains(c.ChannelId)&&c.ExternalId==visitor);
   var conv=contact==null?null:await db.Conversations.SingleOrDefaultAsync(c=>c.ContactId==contact.Id);
   var messages=conv==null?[]:await db.Messages.Where(m=>m.ConversationId==conv.Id&&(m.Direction=="in"||m.Direction=="out"&&m.Status=="sent")).OrderByDescending(m=>m.CreatedAt).Take(80).OrderBy(m=>m.CreatedAt).Select(m=>new{m.Id,m.Content,m.Direction,m.CreatedAt}).ToListAsync();
   return Results.Ok(new{csrf=csrf.GetAndStoreTokens(ctx).RequestToken,enabled=owner!=null&&site.Read().Profile.ContactEnabled,messages});
  }).RequireRateLimiting("contact-read");
  app.MapPost("/api/public/chat",async(HttpContext ctx,JsonElement input,SiteStore site,InboxDb db,IDataProtectionProvider protection,Ingestion ingestion,ChangeBus bus)=>{
   var owner=site.Read().OwnerAccountId;if(owner==null||!site.Read().Profile.ContactEnabled)throw new InboxFault("Hộp thư website đang tạm đóng.",503);
   var visitor=Visitor(ctx,protection,false);if(visitor=="")throw new InboxFault("Phiên liên hệ đã hết hạn. Tải lại trang để tiếp tục.",401);
   static string Field(JsonElement body,string key,int max){if(!body.TryGetProperty(key,out var v)||v.ValueKind!=JsonValueKind.String)throw new InboxFault("Thiếu nội dung liên hệ.");var s=v.GetString()?.Trim()??"";if(s.Length<1||s.Length>max)throw new InboxFault("Nội dung liên hệ chưa hợp lệ.");return s;}
   var name=Field(input,"name",100);var email=Field(input,"email",200);var content=Field(input,"content",4000);var clientId=Field(input,"clientId",100);
   if(!System.Net.Mail.MailAddress.TryCreate(email,out var address)||address.Address!=email)throw new InboxFault("Email liên hệ chưa hợp lệ.");
   if(input.TryGetProperty("website",out var trap)&&!string.IsNullOrEmpty(trap.GetString()))throw new InboxFault("Không thể gửi nội dung này.");
   Channel channel;
   await Gate.WaitAsync();try{
    var shopId=await (from member in db.Members join shop in db.Shops on member.ShopId equals shop.Id where member.UserId==owner&&member.Role=="owner"&&member.Active orderby shop.CreatedAt select member.ShopId).FirstOrDefaultAsync()??throw new InboxFault("Chủ website chưa mở hộp thư.",503);
    channel=await db.Channels.SingleOrDefaultAsync(c=>c.Type=="website"&&c.ExternalId==owner)??new Channel{Type="website",Name="Website cá nhân",ShopId=shopId,ExternalId=owner,Status="active"};
    if(channel.Status=="disabled")throw new InboxFault("Hộp thư website đang tạm đóng.",503);
    if(db.Entry(channel).State==EntityState.Detached){db.Channels.Add(channel);await db.SaveChangesAsync();}
   }finally{Gate.Release();}
   await ingestion.Accept(channel,[new Incoming(visitor,name,visitor+":"+clientId,content)]);
   var contact=await db.Contacts.SingleAsync(c=>c.ChannelId==channel.Id&&c.ExternalId==visitor);contact.Name=name;contact.Email=email;await db.SaveChangesAsync();bus.Publish(channel.ShopId);
   return Results.Ok(new{ok=true});
  }).RequireRateLimiting("contact");
 }
}
