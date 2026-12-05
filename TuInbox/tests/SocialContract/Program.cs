// Contract tests use an injected HTTP handler. They never contact a social platform.
using System.Net;
using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.DependencyInjection;
using TuInbox;

var directory=Path.GetFullPath(Path.Combine(AppContext.BaseDirectory,"../../../../.qa","social-contract-"+Guid.NewGuid().ToString("N")));
Directory.CreateDirectory(directory);int count=0;
void Check(bool condition,string label){if(!condition)throw new Exception(label);count++;Console.WriteLine("PASS "+label);}
void Reject(Action action,string label){try{action();}catch(InboxFault){Check(true,label);return;}throw new Exception(label);}
var configuration=new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string,string?>{{"Storage:Path",directory},{"PublicOrigin","https://tuspace.example"}}).Build();
var environment=new TestEnvironment{ContentRootPath=directory};var protection=new EphemeralDataProtectionProvider();
var handler=new PlatformHandler();var factory=new TestClients(handler);var connector=new Connector(factory,protection,configuration,environment);
var site=new SiteStore(configuration,environment,protection);using var tickets=new SocialTickets();
await site.Update(d=>{foreach(var p in SocialLogin.Providers)d.SocialApps[p]=new(){ClientId="123456",SecretEncrypted=connector.Protect("test-client-secret"),VerifyEncrypted=connector.Protect("test-verify-value"),ApiVersion="v27.0"};return Task.CompletedTask;});
var login=new SocialLogin(factory,site,connector,configuration,tickets);
var options=new DbContextOptionsBuilder<InboxDb>().UseSqlite("Data Source="+Path.Combine(directory,"inbox.db")).Options;
await using var db=new InboxDb(options);await DatabaseMigrator.EnsureMigratedAsync(db);
var user=new Account{Name="Test",Email="contract@example.test"};var shop=new Shop{Name="Contract"};db.Accounts.Add(user);db.Shops.Add(shop);db.Members.Add(new(){ShopId=shop.Id,UserId=user.Id,Role="owner"});await db.SaveChangesAsync();
await db.Database.ExecuteSqlRawAsync("ALTER TABLE Channels DROP COLUMN TokenExpiresAt;");await db.Database.ExecuteSqlRawAsync("ALTER TABLE Channels DROP COLUMN LastHistorySyncAt;");await db.Database.ExecuteSqlRawAsync("DELETE FROM SchemaMigrations WHERE Id='005_channel_authorization';");db.ChangeTracker.Clear();await DatabaseMigrator.EnsureMigratedAsync(db);
Check(await db.Accounts.CountAsync()==1&&!await db.Channels.AnyAsync(),"older channel schema upgrades without replacing accounts or history");
DefaultHttpContext Context(string cookie="") {var c=new DefaultHttpContext();c.User=new ClaimsPrincipal(new ClaimsIdentity(new[]{new Claim(ClaimTypes.NameIdentifier,user.Id),new Claim("shop",shop.Id),new Claim("stamp",user.Stamp)},"test"));if(cookie!="")c.Request.Headers.Cookie=cookie;return c;}
var context=Context();var accessor=new HttpContextAccessor{HttpContext=context};var tenant=new Tenant(db,accessor);
var url=login.Begin("facebook",tenant,context);var query=QueryHelpers.ParseQuery(new Uri(url).Query);var state=query["state"].ToString();
Check(new Uri(url).Host=="www.facebook.com"&&query["scope"].ToString().Contains("pages_messaging"),"Facebook login uses the official host and messaging permissions");
Check(!url.Contains("test-client-secret")&&!url.Contains("access_token="),"authorization URL contains no client secret or access token");
var cookie=context.Response.Headers.SetCookie.ToString();Check(cookie.Contains("secure",StringComparison.OrdinalIgnoreCase)&&cookie.Contains("httponly",StringComparison.OrdinalIgnoreCase)&&cookie.Contains("samesite=lax",StringComparison.OrdinalIgnoreCase),"correlation cookie is Secure HttpOnly and Lax");
Reject(()=>login.Consume("facebook",state,tenant,context),"callback without correlation cookie is rejected");
var callback=Context(cookie.Split(';')[0]);Reject(()=>login.Consume("instagram",state,tenant,callback),"callback cannot switch provider");
login.Consume("facebook",state,tenant,callback);Check(true,"correct callback identity and cookie accepted");Reject(()=>login.Consume("facebook",state,tenant,callback),"authorization state is consumed once");
var changed=Context();changed.User=new ClaimsPrincipal(new ClaimsIdentity(new[]{new Claim(ClaimTypes.NameIdentifier,user.Id),new Claim("shop","other"),new Claim("stamp",user.Stamp)},"test"));accessor.HttpContext=changed;Reject(()=>login.Consume("facebook",state,tenant,changed),"authorization cannot move to another workspace");accessor.HttpContext=context;
var facebook=await login.Exchange("facebook","test-code");Check(facebook.Count==2&&facebook[0].Token=="page-token","Facebook user grant resolves to selectable Page tokens");
Check(handler.SawLongLivedFacebook,"Page tokens are obtained from a long-lived Facebook grant");
var instagram=await login.Exchange("instagram","test-code");Check(instagram.Count==1&&instagram[0].Id=="ig-1"&&instagram[0].Token=="long-token"&&instagram[0].ExpiresAt>DateTime.UtcNow.AddDays(50),"Instagram exchanges code and long-lived token then verifies identity");
Check(handler.SawInstagramCodeForm,"Instagram code is exchanged in a server-side form");
var channel=new TuInbox.Channel{ShopId=shop.Id,Name="Page",Type="facebook",ExternalId="page-1",ApiVersion="v27.0",TokenEncrypted=connector.Protect("page-token"),Status="configured"};db.Channels.Add(channel);await db.SaveChangesAsync();
await login.Subscribe(channel);Check(handler.SawSubscription,"Meta subscription uses the account token and messages field");
var history=new ChannelHistory(login,connector);var batch=await history.Fetch(channel);Check(batch.Messages.Count==2&&batch.Messages[0].Direction=="in"&&batch.Messages[1].Direction=="out","latest history maps inbound/outbound messages in original order");
Check(handler.AllRequestsOfficial,"network requests stay on allowlisted official hosts");
Check(await ChannelHistory.Import(db,channel,batch.Messages)==2,"history is saved into the linked channel");
Check(await ChannelHistory.Import(db,channel,batch.Messages)==0&&await db.Messages.CountAsync()==2,"repeating history sync does not duplicate messages");
var conversation=await db.Conversations.SingleAsync();Check(conversation.LastMessage=="Outgoing"&&conversation.LastAt<DateTime.UtcNow.AddMinutes(-30),"history retains original timestamps and latest preview");
conversation.Status="resolved";conversation.Unread=0;await db.SaveChangesAsync();
await ChannelHistory.Import(db,channel,[new("visitor","Visitor","old-message","Older",DateTime.UtcNow.AddDays(-1),"in")]);Check(conversation.Status=="resolved"&&conversation.Unread==0&&conversation.LastMessage=="Outgoing","older history cannot reopen or reorder a resolved conversation");
var ingestion=new Ingestion(db,new ChangeBus());await ingestion.Accept(channel,[new("visitor","Visitor","incoming-id","Incoming")]);Check(await db.Messages.CountAsync()==3&&conversation.Unread==0,"webhook delivery of an imported message remains idempotent");
await ingestion.Accept(channel,[new("visitor","Visitor","fresh-id","New message")]);Check(conversation.Status=="pending"&&conversation.Unread==1&&conversation.LastMessage=="New message","fresh webhook reopens conversation and increments unread");
channel.Status="disabled";channel.TokenEncrypted="";await db.SaveChangesAsync();try{await ChannelHistory.Import(db,channel,batch.Messages);throw new Exception("Disconnected history accepted");}catch(InboxFault){Check(true,"disconnected account cannot import after remote fetch");}
Check(tickets.Claim("test-sync",TimeSpan.FromMinutes(1))&&!tickets.Claim("test-sync",TimeSpan.FromMinutes(1)),"concurrent repeated sync claims are throttled");
var renewable=new TuInbox.Channel{ShopId=shop.Id,Name="IG",Type="instagram",ExternalId="ig-1",ApiVersion="v27.0",Status="configured",TokenEncrypted=connector.Protect("old-long-token"),TokenExpiresAt=DateTime.UtcNow.AddDays(5)};
var expired=new TuInbox.Channel{ShopId=shop.Id,Name="Expired",Type="instagram",ExternalId="ig-expired",Status="configured",TokenEncrypted=connector.Protect("expired-token"),TokenExpiresAt=DateTime.UtcNow.AddDays(-1)};db.Channels.AddRange(renewable,expired);await db.SaveChangesAsync();
var services=new ServiceCollection();services.AddSingleton<IConfiguration>(configuration);services.AddSingleton<IWebHostEnvironment>(environment);services.AddSingleton<IDataProtectionProvider>(protection);services.AddSingleton<IHttpClientFactory>(factory);services.AddSingleton(site);services.AddSingleton(tickets);services.AddSingleton<ChangeBus>();services.AddScoped<Connector>();services.AddScoped<SocialLogin>();services.AddDbContext<InboxDb>(o=>o.UseSqlite("Data Source="+Path.Combine(directory,"inbox.db")));
using var serviceProvider=services.BuildServiceProvider();var refresh=new SocialTokenRefresh(serviceProvider.GetRequiredService<IServiceScopeFactory>());await refresh.RefreshDue(CancellationToken.None);await db.Entry(renewable).ReloadAsync();await db.Entry(expired).ReloadAsync();
Check(connector.Secret(renewable.TokenEncrypted)=="renewed-token"&&renewable.TokenExpiresAt>DateTime.UtcNow.AddDays(50),"valid Instagram grant renews automatically before expiry");
Check(handler.RefreshCalls==1&&connector.Secret(expired.TokenEncrypted)=="expired-token","expired grants are not silently refreshed");
renewable.TokenExpiresAt=DateTime.UtcNow.AddDays(3);await db.SaveChangesAsync();handler.BeforeRefresh=async()=>{await using var concurrent=new InboxDb(options);await concurrent.Channels.Where(c=>c.Id==renewable.Id).ExecuteUpdateAsync(set=>set.SetProperty(c=>c.Status,"disabled").SetProperty(c=>c.TokenEncrypted,""));};
await refresh.RefreshDue(CancellationToken.None);await db.Entry(renewable).ReloadAsync();Check(renewable.Status=="disabled"&&renewable.TokenEncrypted=="","concurrent disconnect cannot be undone by token renewal");
Console.WriteLine($"{count} social service contract checks passed; all remote calls were simulated.");

sealed class TestEnvironment:IWebHostEnvironment {
 public string ApplicationName{get;set;}="Contract";public string EnvironmentName{get;set;}=Environments.Development;public string ContentRootPath{get;set;}="";public IFileProvider ContentRootFileProvider{get;set;}=new NullFileProvider();public string WebRootPath{get;set;}="";public IFileProvider WebRootFileProvider{get;set;}=new NullFileProvider();
}
sealed class TestClients(HttpMessageHandler handler):IHttpClientFactory {public HttpClient CreateClient(string name)=>new(handler,false);}
sealed class PlatformHandler:HttpMessageHandler {
 public bool SawInstagramCodeForm,SawSubscription,SawLongLivedFacebook,AllRequestsOfficial=true;public int RefreshCalls;public Func<Task>? BeforeRefresh;
 protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request,CancellationToken cancellationToken){
  var uri=request.RequestUri!;AllRequestsOfficial&=new[]{"graph.facebook.com","graph.instagram.com","api.instagram.com"}.Contains(uri.Host);
  object payload;
  if(uri.Host=="api.instagram.com"){var form=await request.Content!.ReadAsStringAsync(cancellationToken);SawInstagramCodeForm=form.Contains("grant_type=authorization_code")&&form.Contains("client_secret=test-client-secret");payload=new{access_token="short-token",user_id="ig-1"};}
  else if(uri.AbsolutePath.EndsWith("/oauth/access_token")){var longGrant=uri.Query.Contains("fb_exchange_token");SawLongLivedFacebook|=longGrant;payload=new{access_token=longGrant?"long-user-token":"user-token"};}
  else if(uri.AbsolutePath=="/access_token")payload=new{access_token="long-token",expires_in=5184000};
  else if(uri.AbsolutePath.EndsWith("/accounts")){if(request.Headers.Authorization?.Parameter!="long-user-token")throw new Exception("Page grant is not long-lived");payload=new{data=new[]{new{id="page-1",name="Page one",access_token="page-token"},new{id="page-2",name="Page two",access_token="other-token"}}};}
  else if(uri.AbsolutePath=="/refresh_access_token"){RefreshCalls++;if(BeforeRefresh!=null)await BeforeRefresh();payload=new{access_token="renewed-token",expires_in=5184000};}
  else if(uri.AbsolutePath.EndsWith("/me"))payload=new{user_id="ig-1",username="testuser"};
  else if(uri.AbsolutePath.EndsWith("/subscribed_apps")){SawSubscription=request.Headers.Authorization?.Parameter=="page-token"&&(await request.Content!.ReadAsStringAsync(cancellationToken)).Contains("subscribed_fields=messages");payload=new{success=true};}
  else if(uri.AbsolutePath.EndsWith("/conversations"))payload=new{data=new[]{new{id="thread-1",participants=new{data=new[]{new{id="visitor",name="Visitor"},new{id="page-1",name="Page"}}}}}};
  else if(uri.AbsolutePath.EndsWith("/thread-1"))payload=new{messages=new{data=new object[]{new{id="outgoing-id",message="Outgoing",created_time=DateTime.UtcNow.AddMinutes(-40).ToString("O"),from=new{id="page-1"},to=new{data=new[]{new{id="visitor"}}}},new{id="incoming-id",message="Incoming",created_time=DateTime.UtcNow.AddHours(-1).ToString("O"),from=new{id="visitor",name="Visitor"},to=new{data=new[]{new{id="page-1"}}}}}}};
  else throw new Exception("Unexpected official API operation in contract test");
  return new(HttpStatusCode.OK){Content=new StringContent(JsonSerializer.Serialize(payload),System.Text.Encoding.UTF8,"application/json")};
 }
}
