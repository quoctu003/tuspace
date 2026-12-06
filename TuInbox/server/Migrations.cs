using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Storage;

namespace TuInbox;

public class SchemaMigration
{
    public string Id { get; set; } = "";
    public string AppliedAt { get; set; } = "";
}

public class RecoveryCode
{
    public string Id { get; set; } = Ids.New();
    public string UserId { get; set; } = "";
    public string CodeHash { get; set; } = "";
    public bool Used { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public static class DatabaseMigrator
{
    public static async Task EnsureMigratedAsync(InboxDb db)
    {
        if (PostgresConfig.IsPostgres(db))
        {
            await db.Database.OpenConnectionAsync();
            bool hasAccounts;
            await using (var cmd = db.Database.GetDbConnection().CreateCommand())
            {
                cmd.CommandText = "SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'Accounts');";
                hasAccounts = (bool)(await cmd.ExecuteScalarAsync() ?? false);
            }
            if (!hasAccounts)
            {
                await db.Database.ExecuteSqlRawAsync("""DROP TABLE IF EXISTS "DataProtectionKeys", "CloudBlobs";""");
                var creator = db.Database.GetService<IRelationalDatabaseCreator>();
                await creator.CreateTablesAsync();
            }
            await db.Database.ExecuteSqlRawAsync(
                """CREATE TABLE IF NOT EXISTS "DataProtectionKeys" ("Id" SERIAL PRIMARY KEY, "FriendlyName" TEXT NULL, "Xml" TEXT NULL);""");
            await db.Database.ExecuteSqlRawAsync(
                """CREATE TABLE IF NOT EXISTS "CloudBlobs" ("Key" TEXT PRIMARY KEY, "Data" BYTEA NOT NULL, "UpdatedAt" TIMESTAMPTZ NOT NULL);""");
            await db.Database.ExecuteSqlRawAsync(
                """
                DO $$
                DECLARE
                    r RECORD;
                BEGIN
                    REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC;
                    REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC;
                    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
                        EXECUTE 'REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon';
                        EXECUTE 'REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon';
                    END IF;
                    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
                        EXECUTE 'REVOKE ALL ON ALL TABLES IN SCHEMA public FROM authenticated';
                        EXECUTE 'REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM authenticated';
                    END IF;
                    FOR r IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
                        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', r.tablename);
                    END LOOP;
                END $$;
                """);
            return;
        }

        await db.Database.EnsureCreatedAsync();
        await db.Database.ExecuteSqlRawAsync("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;");
        await db.Database.ExecuteSqlRawAsync(
            """CREATE TABLE IF NOT EXISTS "DataProtectionKeys" ("Id" INTEGER NOT NULL CONSTRAINT "PK_DataProtectionKeys" PRIMARY KEY AUTOINCREMENT, "FriendlyName" TEXT NULL, "Xml" TEXT NULL);""");
        await db.Database.ExecuteSqlRawAsync(
            """CREATE TABLE IF NOT EXISTS "CloudBlobs" ("Key" TEXT NOT NULL CONSTRAINT "PK_CloudBlobs" PRIMARY KEY, "Data" BLOB NOT NULL, "UpdatedAt" TEXT NOT NULL);""");
        await db.Database.ExecuteSqlRawAsync(
            """CREATE TABLE IF NOT EXISTS "SchemaMigrations" ("Id" TEXT NOT NULL CONSTRAINT "PK_SchemaMigrations" PRIMARY KEY, "AppliedAt" TEXT NOT NULL);""");

        var applied = (await db.SchemaMigrations.AsNoTracking().Select(x => x.Id).ToListAsync()).ToHashSet(StringComparer.Ordinal);
        async Task ApplyAsync(string id, params string[] statements)
        {
            if (applied.Contains(id)) return;
            await using var tx = await db.Database.BeginTransactionAsync();
            foreach (var sql in statements)
                await db.Database.ExecuteSqlRawAsync(sql);
            db.SchemaMigrations.Add(new SchemaMigration { Id = id, AppliedAt = DateTime.UtcNow.ToString("O") });
            await db.SaveChangesAsync();
            await tx.CommitAsync();
            applied.Add(id);
        }

        await ApplyAsync("001_initial_baseline");
        await ApplyAsync(
            "002_recovery_codes",
            """CREATE TABLE IF NOT EXISTS "RecoveryCodes" ("Id" TEXT NOT NULL CONSTRAINT "PK_RecoveryCodes" PRIMARY KEY, "UserId" TEXT NOT NULL, "CodeHash" TEXT NOT NULL, "Used" INTEGER NOT NULL, "CreatedAt" TEXT NOT NULL, CONSTRAINT "FK_RecoveryCodes_Accounts_UserId" FOREIGN KEY ("UserId") REFERENCES "Accounts" ("Id") ON DELETE CASCADE);""",
            """CREATE UNIQUE INDEX IF NOT EXISTS "IX_RecoveryCodes_CodeHash" ON "RecoveryCodes" ("CodeHash");""",
            """CREATE INDEX IF NOT EXISTS "IX_RecoveryCodes_UserId" ON "RecoveryCodes" ("UserId");"""
        );
        await ApplyAsync(
            "003_inbox_indexes",
            """CREATE INDEX IF NOT EXISTS "IX_Conversations_ShopId_LastAt" ON "Conversations" ("ShopId", "LastAt");""",
            """CREATE INDEX IF NOT EXISTS "IX_Messages_ShopId_CreatedAt" ON "Messages" ("ShopId", "CreatedAt");""",
            """CREATE INDEX IF NOT EXISTS "IX_Audits_ShopId_CreatedAt" ON "Audits" ("ShopId", "CreatedAt");""",
            """CREATE INDEX IF NOT EXISTS "IX_Files_ShopId" ON "Files" ("ShopId");"""
        );
        if (!applied.Contains("004_account_login"))
        {
            // A fresh EnsureCreated database already contains the new columns.
            var columns = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            await db.Database.OpenConnectionAsync();
            using (var command = db.Database.GetDbConnection().CreateCommand())
            {
                command.CommandText = "PRAGMA table_info('Accounts')";
                using var reader = await command.ExecuteReaderAsync();
                while (await reader.ReadAsync()) columns.Add(reader.GetString(1));
            }
            var statements = new List<string>();
            if (!columns.Contains("UserName")) statements.Add("ALTER TABLE \"Accounts\" ADD COLUMN \"UserName\" TEXT NULL;");
            if (!columns.Contains("Disabled")) statements.Add("ALTER TABLE \"Accounts\" ADD COLUMN \"Disabled\" INTEGER NOT NULL DEFAULT 0;");
            statements.Add("CREATE UNIQUE INDEX IF NOT EXISTS \"IX_Accounts_UserName\" ON \"Accounts\" (\"UserName\") WHERE \"UserName\" IS NOT NULL;");
            await ApplyAsync("004_account_login", statements.ToArray());
        }
        if (!applied.Contains("005_channel_authorization"))
        {
            var columns = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            await db.Database.OpenConnectionAsync();
            using (var command = db.Database.GetDbConnection().CreateCommand())
            {
                command.CommandText = "PRAGMA table_info('Channels')";
                using var reader = await command.ExecuteReaderAsync();
                while (await reader.ReadAsync()) columns.Add(reader.GetString(1));
            }
            var statements = new List<string>();
            foreach (var name in new[] { "TokenExpiresAt", "LastHistorySyncAt" })
                if (!columns.Contains(name)) statements.Add($"ALTER TABLE \"Channels\" ADD COLUMN \"{name}\" TEXT NULL;");
            await ApplyAsync("005_channel_authorization", statements.ToArray());
        }
        await ApplyAsync(
            "006_space_hub",
            """CREATE TABLE IF NOT EXISTS "LoungePosts" ("Id" TEXT NOT NULL CONSTRAINT "PK_LoungePosts" PRIMARY KEY, "Room" TEXT NOT NULL, "SenderId" TEXT NOT NULL, "SenderName" TEXT NOT NULL, "RecipientId" TEXT NULL, "Content" TEXT NOT NULL, "Kind" TEXT NOT NULL, "ReactionsJson" TEXT NOT NULL, "Pinned" INTEGER NOT NULL DEFAULT 0, "CreatedAt" TEXT NOT NULL);""",
            """CREATE INDEX IF NOT EXISTS "IX_LoungePosts_Room_CreatedAt" ON "LoungePosts" ("Room", "CreatedAt");""",
            """CREATE INDEX IF NOT EXISTS "IX_LoungePosts_RecipientId_CreatedAt" ON "LoungePosts" ("RecipientId", "CreatedAt");""",
            """CREATE TABLE IF NOT EXISTS "DropTransfers" ("Id" TEXT NOT NULL CONSTRAINT "PK_DropTransfers" PRIMARY KEY, "Pin" TEXT NOT NULL, "CreatorId" TEXT NULL, "CreatorName" TEXT NOT NULL, "Title" TEXT NOT NULL, "TextContent" TEXT NOT NULL, "FileName" TEXT NOT NULL, "FileType" TEXT NOT NULL, "FileSize" INTEGER NOT NULL, "StorageFileName" TEXT NOT NULL, "PasswordHash" TEXT NOT NULL, "BurnAfterRead" INTEGER NOT NULL DEFAULT 0, "DownloadCount" INTEGER NOT NULL DEFAULT 0, "ExpiresAt" TEXT NOT NULL, "CreatedAt" TEXT NOT NULL);""",
            """CREATE INDEX IF NOT EXISTS "IX_DropTransfers_Pin" ON "DropTransfers" ("Pin");""",
            """CREATE INDEX IF NOT EXISTS "IX_DropTransfers_ExpiresAt" ON "DropTransfers" ("ExpiresAt");""",
            """CREATE TABLE IF NOT EXISTS "GuestbookEntries" ("Id" TEXT NOT NULL CONSTRAINT "PK_GuestbookEntries" PRIMARY KEY, "AuthorId" TEXT NULL, "AuthorName" TEXT NOT NULL, "Badge" TEXT NOT NULL, "Mood" TEXT NOT NULL, "Message" TEXT NOT NULL, "Signature" TEXT NOT NULL, "Accent" TEXT NOT NULL, "Pinned" INTEGER NOT NULL DEFAULT 0, "Approved" INTEGER NOT NULL DEFAULT 1, "Likes" INTEGER NOT NULL DEFAULT 0, "CreatedAt" TEXT NOT NULL);""",
            """CREATE INDEX IF NOT EXISTS "IX_GuestbookEntries_Pinned_CreatedAt" ON "GuestbookEntries" ("Pinned", "CreatedAt");""",
            """CREATE TABLE IF NOT EXISTS "BookingSlots" ("Id" TEXT NOT NULL CONSTRAINT "PK_BookingSlots" PRIMARY KEY, "RequesterId" TEXT NULL, "GuestName" TEXT NOT NULL, "GuestEmail" TEXT NOT NULL, "Topic" TEXT NOT NULL, "Title" TEXT NOT NULL, "Note" TEXT NOT NULL, "SlotStart" TEXT NOT NULL, "DurationMinutes" INTEGER NOT NULL, "MeetMode" TEXT NOT NULL, "Status" TEXT NOT NULL, "OwnerReply" TEXT NOT NULL, "CalendarRecordId" TEXT NULL, "CreatedAt" TEXT NOT NULL);""",
            """CREATE INDEX IF NOT EXISTS "IX_BookingSlots_Status_SlotStart" ON "BookingSlots" ("Status", "SlotStart");"""
        );
    }
}
