using System.Text.Json;
namespace TuInbox;
public static class Seed {
 public static async Task Load(InboxDb db,Tenant t,string root) {
  using var data=JsonDocument.Parse(await File.ReadAllTextAsync(Path.Combine(root,"demo.json")));var json=data.RootElement;var channels=new Dictionary<string,string>();var contacts=new Dictionary<string,string>();var conversations=new Dictionary<string,string>();var opts=new JsonSerializerOptions(JsonSerializerDefaults.Web);
  foreach(var item in json.GetProperty("channels").EnumerateArray()){var c=item.Deserialize<Channel>(opts)!;var old=c.Id;c.Id=Ids.New();c.ShopId=t.ShopId;c.IsDemo=true;c.Status="demo";c.TokenEncrypted="";c.AppSecretEncrypted="";c.VerifyTokenEncrypted="";channels[old]=c.Id;db.Channels.Add(c);}
  foreach(var item in json.GetProperty("contacts").EnumerateArray()){var c=item.Deserialize<Contact>(opts)!;var old=c.Id;c.Id=Ids.New();c.ShopId=t.ShopId;c.ChannelId=channels[c.ChannelId];contacts[old]=c.Id;db.Contacts.Add(c);}
  foreach(var item in json.GetProperty("conversations").EnumerateArray()){var c=item.Deserialize<Conversation>(opts)!;var old=c.Id;c.Id=Ids.New();c.ShopId=t.ShopId;c.ChannelId=channels[c.ChannelId];c.ContactId=contacts[c.ContactId];c.AssigneeId=null;conversations[old]=c.Id;db.Conversations.Add(c);}
  foreach(var item in json.GetProperty("messages").EnumerateArray()){var m=item.Deserialize<Message>(opts)!;m.Id=Ids.New();m.ShopId=t.ShopId;m.ConversationId=conversations[m.ConversationId];m.ClientId=null;m.DedupKey=null;db.Messages.Add(m);}
  t.Log("Nạp dữ liệu trải nghiệm","Các kênh được đánh dấu mô phỏng");
 }
}
