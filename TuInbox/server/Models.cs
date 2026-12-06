using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using System.Security.Cryptography;
using System.Text;

namespace TuInbox;

public static class Ids { public static string New() => Guid.NewGuid().ToString("N"); }
public class Account {
 public string Id {get;set;} = Ids.New(); public string Name {get;set;} = ""; public string Email {get;set;} = "";
 public string? UserName {get;set;} public bool Disabled {get;set;}
 public string PasswordHash {get;set;} = ""; public string Stamp {get;set;} = Ids.New(); public DateTime CreatedAt {get;set;} = DateTime.UtcNow;
}
public class Shop { public string Id {get;set;} = Ids.New(); public string Name {get;set;} = ""; public int SlaMinutes {get;set;} = 15; public DateTime CreatedAt {get;set;} = DateTime.UtcNow; }
public class Member { public string Id {get;set;} = Ids.New(); public string ShopId {get;set;} = ""; public string UserId {get;set;} = ""; public string Role {get;set;} = "agent"; public bool Active {get;set;} = true; }
public class Channel {
 public string Id {get;set;} = Ids.New(); public string ShopId {get;set;} = ""; public string Type {get;set;} = "simulator"; public string Name {get;set;} = "";
 public string ExternalId {get;set;} = ""; public string Status {get;set;} = "unconfigured"; public string TokenEncrypted {get;set;} = "";
 public string AppSecretEncrypted {get;set;} = ""; public string VerifyTokenEncrypted {get;set;} = ""; public string ApiVersion {get;set;} = "";
 public string LastError {get;set;} = ""; public DateTime? LastSyncAt {get;set;}
 public DateTime? TokenExpiresAt {get;set;} public DateTime? LastHistorySyncAt {get;set;}
 public bool IsDemo {get;set;}
}
public class Contact {
 public string Id {get;set;} = Ids.New(); public string ShopId {get;set;} = ""; public string ChannelId {get;set;} = ""; public string ExternalId {get;set;} = "";
 public string Name {get;set;} = ""; public string Email {get;set;} = ""; public string Phone {get;set;} = ""; public string Company {get;set;} = ""; public string Tags {get;set;} = "";
 public DateTime CreatedAt {get;set;} = DateTime.UtcNow;
}
public class Conversation {
 public string Id {get;set;} = Ids.New(); public string ShopId {get;set;} = ""; public string ContactId {get;set;} = ""; public string ChannelId {get;set;} = "";
 public string Status {get;set;} = "pending"; public string Priority {get;set;} = "normal"; public string? AssigneeId {get;set;}
 public int Unread {get;set;} = 1; public DateTime LastAt {get;set;} = DateTime.UtcNow; public string LastMessage {get;set;} = "";
 public DateTime? ReminderAt {get;set;} public DateTime CreatedAt {get;set;} = DateTime.UtcNow; public DateTime? ResolvedAt {get;set;}
}
public class Message {
 public string Id {get;set;} = Ids.New(); public string ShopId {get;set;} = ""; public string ConversationId {get;set;} = "";
 public string Direction {get;set;} = "in"; public string Content {get;set;} = ""; public string Status {get;set;} = "received";
 public string Error {get;set;} = ""; public string? ExternalId {get;set;} public string? DedupKey {get;set;} public string? ClientId {get;set;}
 public DateTime CreatedAt {get;set;} = DateTime.UtcNow; public string? SentById {get;set;}
}
public class ReplyTemplate { public string Id {get;set;} = Ids.New(); public string ShopId {get;set;} = ""; public string Title {get;set;} = ""; public string Content {get;set;} = ""; public string Shortcut {get;set;} = ""; }
public class Invitation { public string Id {get;set;} = Ids.New(); public string ShopId {get;set;} = ""; public string Email {get;set;} = ""; public string TokenHash {get;set;} = ""; public DateTime ExpiresAt {get;set;} = DateTime.UtcNow.AddDays(2); public bool Used {get;set;} }
public class Audit { public string Id {get;set;} = Ids.New(); public string ShopId {get;set;} = ""; public string Actor {get;set;} = ""; public string Action {get;set;} = ""; public string Detail {get;set;} = ""; public DateTime CreatedAt {get;set;} = DateTime.UtcNow; }
public class WorkspaceRecord {
 public string Id {get;set;} = Ids.New(); public string ShopId {get;set;} = ""; public string UserId {get;set;} = ""; public string Kind {get;set;} = "task";
 public string Title {get;set;} = ""; public string Body {get;set;} = ""; public string Status {get;set;} = "todo"; public string Tags {get;set;} = "";
 public DateTime? Date {get;set;} public decimal Amount {get;set;} public DateTime CreatedAt {get;set;} = DateTime.UtcNow; public DateTime UpdatedAt {get;set;} = DateTime.UtcNow;
}
public class PrivateFile { public string Id {get;set;} = Ids.New(); public string ShopId {get;set;} = ""; public string UserId {get;set;} = ""; public string Name {get;set;} = ""; public long Size {get;set;} public DateTime CreatedAt {get;set;} = DateTime.UtcNow; }
public class LoungePost {
 public string Id {get;set;} = Ids.New(); public string Room {get;set;} = "general"; public string SenderId {get;set;} = ""; public string SenderName {get;set;} = "";
 public string? RecipientId {get;set;} public string Content {get;set;} = ""; public string Kind {get;set;} = "text"; public string ReactionsJson {get;set;} = "{}";
 public bool Pinned {get;set;} public DateTime CreatedAt {get;set;} = DateTime.UtcNow;
}
public class DropTransfer {
 public string Id {get;set;} = Ids.New(); public string Pin {get;set;} = ""; public string? CreatorId {get;set;} public string CreatorName {get;set;} = "";
 public string Title {get;set;} = ""; public string TextContent {get;set;} = ""; public string FileName {get;set;} = ""; public string FileType {get;set;} = "";
 public long FileSize {get;set;} public string StorageFileName {get;set;} = ""; public string PasswordHash {get;set;} = "";
 public bool BurnAfterRead {get;set;} public int DownloadCount {get;set;} public DateTime ExpiresAt {get;set;} = DateTime.UtcNow.AddHours(1); public DateTime CreatedAt {get;set;} = DateTime.UtcNow;
}
public class GuestbookEntry {
 public string Id {get;set;} = Ids.New(); public string? AuthorId {get;set;} public string AuthorName {get;set;} = ""; public string Badge {get;set;} = "Bạn bè";
 public string Mood {get;set;} = "✨"; public string Message {get;set;} = ""; public string Signature {get;set;} = ""; public string Accent {get;set;} = "gold";
 public bool Pinned {get;set;} public bool Approved {get;set;} = true; public int Likes {get;set;} public DateTime CreatedAt {get;set;} = DateTime.UtcNow;
}
public class BookingSlot {
 public string Id {get;set;} = Ids.New(); public string? RequesterId {get;set;} public string GuestName {get;set;} = ""; public string GuestEmail {get;set;} = "";
 public string Topic {get;set;} = "project"; public string Title {get;set;} = ""; public string Note {get;set;} = ""; public DateTime SlotStart {get;set;} = DateTime.UtcNow;
 public int DurationMinutes {get;set;} = 30; public string MeetMode {get;set;} = "online"; public string Status {get;set;} = "pending";
 public string OwnerReply {get;set;} = ""; public string? CalendarRecordId {get;set;} public DateTime CreatedAt {get;set;} = DateTime.UtcNow;
}
public class CloudBlob {
 public string Key {get;set;} = ""; public byte[] Data {get;set;} = []; public DateTime UpdatedAt {get;set;} = DateTime.UtcNow;
}
public class InboxDb(DbContextOptions<InboxDb> options) : DbContext(options), IDataProtectionKeyContext {
 public DbSet<Account> Accounts => Set<Account>(); public DbSet<Shop> Shops => Set<Shop>(); public DbSet<Member> Members => Set<Member>();
 public DbSet<Channel> Channels => Set<Channel>(); public DbSet<Contact> Contacts => Set<Contact>(); public DbSet<Conversation> Conversations => Set<Conversation>();
 public DbSet<Message> Messages => Set<Message>(); public DbSet<ReplyTemplate> Templates => Set<ReplyTemplate>(); public DbSet<Invitation> Invitations => Set<Invitation>(); public DbSet<Audit> Audits => Set<Audit>();
 public DbSet<WorkspaceRecord> Records => Set<WorkspaceRecord>(); public DbSet<PrivateFile> Files => Set<PrivateFile>();
 public DbSet<RecoveryCode> RecoveryCodes => Set<RecoveryCode>(); public DbSet<SchemaMigration> SchemaMigrations => Set<SchemaMigration>();
 public DbSet<LoungePost> LoungePosts => Set<LoungePost>(); public DbSet<DropTransfer> DropTransfers => Set<DropTransfer>();
 public DbSet<GuestbookEntry> GuestbookEntries => Set<GuestbookEntry>(); public DbSet<BookingSlot> BookingSlots => Set<BookingSlot>();
 public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>(); public DbSet<CloudBlob> CloudBlobs => Set<CloudBlob>();
 protected override void OnModelCreating(ModelBuilder b) {
  var isPg = Database.ProviderName?.Contains("Npgsql", StringComparison.OrdinalIgnoreCase) == true;
  b.Entity<CloudBlob>().HasKey(x=>x.Key);
  b.Entity<Account>().HasIndex(x=>x.Email).IsUnique(); b.Entity<Member>().HasIndex(x=>new{x.ShopId,x.UserId}).IsUnique();
  b.Entity<Account>().HasIndex(x=>x.UserName).IsUnique().HasFilter("\"UserName\" IS NOT NULL");
  b.Entity<Contact>().HasIndex(x=>new{x.ChannelId,x.ExternalId}).IsUnique(); b.Entity<Conversation>().HasIndex(x=>new{x.ShopId,x.ContactId}).IsUnique();
  b.Entity<Message>().HasIndex(x=>x.DedupKey).IsUnique(); b.Entity<Message>().HasIndex(x=>new{x.ShopId,x.ClientId}).IsUnique();
  b.Entity<Message>().HasIndex(x=>new{x.ShopId,x.ConversationId}); b.Entity<Invitation>().HasIndex(x=>x.TokenHash).IsUnique();
  b.Entity<WorkspaceRecord>().HasIndex(x=>new{x.ShopId,x.UserId,x.Kind});
  b.Entity<Channel>().HasIndex(x=>new{x.Type,x.ExternalId}).IsUnique().HasFilter(isPg ? "\"IsDemo\" = FALSE AND \"ExternalId\" <> '' AND \"Type\" <> 'simulator'" : "\"IsDemo\" = 0 AND \"ExternalId\" <> '' AND \"Type\" <> 'simulator'");
  b.Entity<Member>().HasOne<Shop>().WithMany().HasForeignKey(x=>x.ShopId).OnDelete(DeleteBehavior.Cascade);
  b.Entity<Member>().HasOne<Account>().WithMany().HasForeignKey(x=>x.UserId).OnDelete(DeleteBehavior.Cascade);
  b.Entity<Channel>().HasOne<Shop>().WithMany().HasForeignKey(x=>x.ShopId).OnDelete(DeleteBehavior.Cascade);
  b.Entity<Contact>().HasOne<Channel>().WithMany().HasForeignKey(x=>x.ChannelId).OnDelete(DeleteBehavior.Restrict);
  b.Entity<Conversation>().HasOne<Contact>().WithMany().HasForeignKey(x=>x.ContactId).OnDelete(DeleteBehavior.Restrict);
  b.Entity<Message>().HasOne<Conversation>().WithMany().HasForeignKey(x=>x.ConversationId).OnDelete(DeleteBehavior.Cascade);
  b.Entity<RecoveryCode>().HasIndex(x=>x.CodeHash).IsUnique(); b.Entity<RecoveryCode>().HasIndex(x=>x.UserId);
  b.Entity<RecoveryCode>().HasOne<Account>().WithMany().HasForeignKey(x=>x.UserId).OnDelete(DeleteBehavior.Cascade);
  b.Entity<LoungePost>().HasIndex(x=>new{x.Room,x.CreatedAt});
  b.Entity<LoungePost>().HasIndex(x=>new{x.RecipientId,x.CreatedAt});
  b.Entity<DropTransfer>().HasIndex(x=>x.Pin);
  b.Entity<DropTransfer>().HasIndex(x=>x.ExpiresAt);
  b.Entity<GuestbookEntry>().HasIndex(x=>new{x.Pinned,x.CreatedAt});
  b.Entity<BookingSlot>().HasIndex(x=>new{x.Status,x.SlotStart});
 }
}
public static class Passwords {
 public static string Hash(string value) { var salt=RandomNumberGenerator.GetBytes(16); var hash=Rfc2898DeriveBytes.Pbkdf2(value,salt,210000,HashAlgorithmName.SHA256,32); return Convert.ToBase64String(salt)+":"+Convert.ToBase64String(hash); }
 public static bool Verify(string value,string stored) { try { var parts=stored.Split(':'); var test=Rfc2898DeriveBytes.Pbkdf2(value,Convert.FromBase64String(parts[0]),210000,HashAlgorithmName.SHA256,32); return CryptographicOperations.FixedTimeEquals(test,Convert.FromBase64String(parts[1])); } catch { return false; } }
 public static string TokenHash(string s) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(s)));
 public static bool Equal(string a,string b) => CryptographicOperations.FixedTimeEquals(SHA256.HashData(Encoding.UTF8.GetBytes(a)),SHA256.HashData(Encoding.UTF8.GetBytes(b)));
}
