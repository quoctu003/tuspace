using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;

namespace TuInbox;

public static class SpaceHubEndpoints
{
    static readonly string[] PublicRooms = ["general", "ai-lab", "code-share", "chill"];
    static readonly string[] AllowedMoods = ["✨", "🚀", "💎", "🔥", "🌸", "🎯", "🧠", "⚡"];
    static readonly string[] AllowedAccents = ["gold", "cyan", "violet", "emerald", "rose"];
    static readonly string[] AllowedReactions = ["🔥", "❤️", "👍", "🚀", "🎉", "💡"];
    static readonly SemaphoreSlim DropGate = new(1, 1);

    public static void MapSpaceHub(this WebApplication app, string storageRoot)
    {
        var dropDir = Path.Combine(storageRoot, "drops");
        Directory.CreateDirectory(dropDir);

        async Task CleanupExpiredDropsAsync(InboxDb db)
        {
            var now = DateTime.UtcNow;
            var expired = await db.DropTransfers.Where(d => d.ExpiresAt <= now).ToListAsync();
            if (expired.Count == 0) return;
            foreach (var d in expired)
            {
                if (!string.IsNullOrEmpty(d.StorageFileName))
                {
                    await CloudBlobStore.DeleteAsync(db, "drop:" + d.StorageFileName);
                    var p = Path.Combine(dropDir, d.StorageFileName);
                    try { if (File.Exists(p)) File.Delete(p); } catch { }
                }
            }
            db.DropTransfers.RemoveRange(expired);
            await db.SaveChangesAsync();
        }

        static string Str(JsonElement body, string key, int max, bool required = true)
        {
            if (!body.TryGetProperty(key, out var v) || v.ValueKind != JsonValueKind.String)
            {
                if (!required) return "";
                throw new InboxFault("Thiếu thông tin: " + key);
            }
            var s = (v.GetString() ?? "").Trim();
            if (required && s.Length == 0) throw new InboxFault("Vui lòng nhập " + key + ".");
            if (s.Length > max) throw new InboxFault($"Trường {key} tối đa {max} ký tự.");
            return s;
        }

        // =========================================================================
        // 1. TÚ SPACE LOUNGE & REAL-TIME 1-1 DIRECT MESSAGING
        // =========================================================================
        app.MapGet("/api/lounge/bootstrap", async (Tenant t, InboxDb db, SiteStore site, PresenceTracker presence) =>
        {
            await t.Member();
            presence.Touch(t.UserId);
            var ownerId = site.Read().OwnerAccountId;
            var isOwner = site.IsOwner(t.UserId);

            var members = await db.Accounts.AsNoTracking()
                .Where(u => !u.Disabled)
                .OrderByDescending(u => u.Id == ownerId)
                .ThenBy(u => u.Name)
                .Select(u => new
                {
                    id = u.Id,
                    name = u.Name,
                    isSiteOwner = u.Id == ownerId,
                    online = presence.IsOnline(u.Id) || u.Id == t.UserId
                })
                .ToListAsync();

            var posts = await db.LoungePosts.AsNoTracking()
                .Where(p => !p.Room.StartsWith("dm:") || p.SenderId == t.UserId || p.RecipientId == t.UserId)
                .OrderByDescending(p => p.CreatedAt)
                .Take(260)
                .OrderBy(p => p.CreatedAt)
                .ToListAsync();

            object[] visitorThreads = [];
            if (isOwner)
            {
                var webChannelIds = await db.Channels.AsNoTracking()
                    .Where(c => c.Type == "website" && !c.IsDemo)
                    .Select(c => c.Id)
                    .ToArrayAsync();
                if (webChannelIds.Length > 0)
                {
                    var convs = await db.Conversations.AsNoTracking()
                        .Where(c => webChannelIds.Contains(c.ChannelId))
                        .OrderByDescending(c => c.LastAt)
                        .Take(40)
                        .ToListAsync();
                    var contactIds = convs.Select(c => c.ContactId).ToArray();
                    var convIds = convs.Select(c => c.Id).ToArray();
                    var contacts = await db.Contacts.AsNoTracking().Where(c => contactIds.Contains(c.Id)).ToDictionaryAsync(c => c.Id);
                    var msgs = await db.Messages.AsNoTracking()
                        .Where(m => convIds.Contains(m.ConversationId) && (m.Direction == "in" || m.Direction == "out"))
                        .OrderBy(m => m.CreatedAt)
                        .ToListAsync();
                    visitorThreads = convs.Select(c =>
                    {
                        contacts.TryGetValue(c.ContactId, out var ct);
                        return (object)new
                        {
                            id = c.Id,
                            visitorName = ct?.Name ?? "Khách ghé thăm",
                            visitorEmail = ct?.Email ?? "",
                            unread = c.Unread,
                            lastMessage = c.LastMessage,
                            lastAt = c.LastAt,
                            status = c.Status,
                            messages = msgs.Where(m => m.ConversationId == c.Id).Select(m => new
                            {
                                id = m.Id,
                                direction = m.Direction,
                                content = m.Content,
                                createdAt = m.CreatedAt
                            }).ToList()
                        };
                    }).ToArray();
                }
            }

            return Results.Ok(new
            {
                rooms = new object[]
                {
                    new { id = "general", name = "Sảnh chung Tú Space", icon = "💬", desc = "Trò chuyện, làm quen và chia sẻ cảm hứng mỗi ngày" },
                    new { id = "ai-lab", name = "Góc AI & Nghiên cứu", icon = "🧠", desc = "Thảo luận Deep Learning, Gemini AI, Prompt & thuật toán" },
                    new { id = "code-share", name = "Chia sẻ Code & Đồ án", icon = "💻", desc = "Gửi đoạn code, hỏi đáp kỹ thuật .NET, Web, Blockchain" },
                    new { id = "chill", name = "Góc Âm nhạc & Đời sống", icon = "🎧", desc = "Gợi ý nhạc Lofi, sách hay và chuyện phiếm bạn bè" }
                },
                members,
                messages = posts.Select(FormatLoungePost),
                visitorThreads
            });
        }).RequireAuthorization();

        app.MapPost("/api/lounge/messages", async (JsonElement input, Tenant t, InboxDb db, PresenceTracker presence, ChangeBus bus) =>
        {
            await t.Member();
            presence.Touch(t.UserId);
            var sender = await db.Accounts.AsNoTracking().SingleAsync(u => u.Id == t.UserId);
            var content = Str(input, "content", 4000);
            var kind = Str(input, "kind", 20, false);
            if (kind is not ("text" or "code")) kind = "text";

            var recipientId = Str(input, "recipientId", 80, false);
            string room;
            if (!string.IsNullOrEmpty(recipientId))
            {
                if (!await db.Accounts.AnyAsync(u => u.Id == recipientId && !u.Disabled))
                    throw new InboxFault("Không tìm thấy người nhận.", 404);
                var pair = new[] { t.UserId, recipientId }.OrderBy(x => x, StringComparer.Ordinal).ToArray();
                room = $"dm:{pair[0]}:{pair[1]}";
            }
            else
            {
                room = Str(input, "room", 40, false);
                if (string.IsNullOrEmpty(room)) room = "general";
                if (!PublicRooms.Contains(room)) throw new InboxFault("Phòng trò chuyện không hợp lệ.");
                recipientId = null;
            }

            var post = new LoungePost
            {
                Room = room,
                SenderId = t.UserId,
                SenderName = sender.Name,
                RecipientId = recipientId,
                Content = content,
                Kind = kind,
                ReactionsJson = "{}"
            };
            db.LoungePosts.Add(post);
            await db.SaveChangesAsync();
            bus.PublishAll();
            return Results.Ok(FormatLoungePost(post));
        }).RequireAuthorization().RequireRateLimiting("auth");

        app.MapPost("/api/lounge/messages/{id}/react", async (string id, JsonElement input, Tenant t, InboxDb db, ChangeBus bus) =>
        {
            await t.Member();
            var emoji = Str(input, "emoji", 16);
            if (!AllowedReactions.Contains(emoji)) throw new InboxFault("Biểu tượng cảm xúc không hợp lệ.");
            var post = await db.LoungePosts.SingleOrDefaultAsync(p => p.Id == id) ?? throw new InboxFault("Không tìm thấy tin nhắn.", 404);
            if (post.Room.StartsWith("dm:") && post.SenderId != t.UserId && post.RecipientId != t.UserId)
                throw new InboxFault("Bạn không có quyền truy cập tin nhắn riêng này.", 403);

            Dictionary<string, List<string>> map;
            try { map = JsonSerializer.Deserialize<Dictionary<string, List<string>>>(post.ReactionsJson) ?? new(); }
            catch { map = new(); }

            if (!map.TryGetValue(emoji, out var users)) { users = []; map[emoji] = users; }
            if (users.Contains(t.UserId)) users.Remove(t.UserId);
            else users.Add(t.UserId);
            if (users.Count == 0) map.Remove(emoji);

            post.ReactionsJson = JsonSerializer.Serialize(map);
            await db.SaveChangesAsync();
            bus.PublishAll();
            return Results.Ok(FormatLoungePost(post));
        }).RequireAuthorization();

        app.MapPost("/api/lounge/messages/{id}/pin", async (string id, Tenant t, InboxDb db, SiteStore site, ChangeBus bus) =>
        {
            if (!site.IsOwner(t.UserId)) throw new InboxFault("Chỉ Admin Tú Space được ghim thông báo ở phòng chung.", 403);
            var post = await db.LoungePosts.SingleOrDefaultAsync(p => p.Id == id) ?? throw new InboxFault("Không tìm thấy tin nhắn.", 404);
            post.Pinned = !post.Pinned;
            await db.SaveChangesAsync();
            bus.PublishAll();
            return Results.Ok(FormatLoungePost(post));
        }).RequireAuthorization();

        app.MapDelete("/api/lounge/messages/{id}", async (string id, Tenant t, InboxDb db, SiteStore site, ChangeBus bus) =>
        {
            await t.Member();
            var post = await db.LoungePosts.SingleOrDefaultAsync(p => p.Id == id) ?? throw new InboxFault("Không tìm thấy tin nhắn.", 404);
            if (post.SenderId != t.UserId && !site.IsOwner(t.UserId))
                throw new InboxFault("Bạn chỉ có thể xóa tin nhắn của chính mình.", 403);
            db.LoungePosts.Remove(post);
            await db.SaveChangesAsync();
            bus.PublishAll();
            return Results.Ok(new { ok = true });
        }).RequireAuthorization();

        app.MapPost("/api/lounge/visitor-reply", async (JsonElement input, Tenant t, InboxDb db, SiteStore site, ChangeBus bus) =>
        {
            if (!site.IsOwner(t.UserId)) throw new InboxFault("Chỉ chủ website được trả lời tin nhắn khách từ trang chủ.", 403);
            var convId = Str(input, "conversationId", 100);
            var content = Str(input, "content", 4000);
            var conv = await db.Conversations.SingleOrDefaultAsync(c => c.Id == convId) ?? throw new InboxFault("Không tìm thấy cuộc trò chuyện.", 404);
            var msg = new Message
            {
                ShopId = conv.ShopId,
                ConversationId = conv.Id,
                Direction = "out",
                Content = content,
                Status = "sent",
                SentById = t.UserId,
                ClientId = "owner-" + Ids.New(),
                ExternalId = "web-" + Ids.New()
            };
            db.Messages.Add(msg);
            conv.Status = "active";
            conv.LastMessage = content;
            conv.LastAt = DateTime.UtcNow;
            conv.Unread = 0;
            await db.SaveChangesAsync();
            bus.PublishAll();
            return Results.Ok(new { id = msg.Id, content = msg.Content, createdAt = msg.CreatedAt });
        }).RequireAuthorization();

        // =========================================================================
        // 2. AI LEARNING & CODE LAB (FLASHCARDS, QUIZ, CODE REVIEW, SMART WRITER)
        // =========================================================================
        app.MapPost("/api/ailab/generate", async (JsonElement input, Tenant t, GeminiService gemini) =>
        {
            await t.Member();
            var mode = Str(input, "mode", 30, false);
            if (string.IsNullOrEmpty(mode)) mode = "study";
            var content = Str(input, "content", 16000);
            var title = Str(input, "title", 160, false);

            if (mode == "study")
            {
                var prompt = $$"""
                Hãy phân tích tài liệu sau và trả về DUY NHẤT một chuỗi JSON hợp lệ (không bọc giải thích thừa bên ngoài) theo đúng cấu trúc:
                {
                  "title": "Tiêu đề ngắn gọn cho bộ học liệu",
                  "summary": "Tóm tắt cốt lõi dễ hiểu trong 3-5 câu",
                  "keyPoints": ["Ý chính 1", "Ý chính 2", "Ý chính 3", "Ý chính 4"],
                  "flashcards": [
                    {"front": "Câu hỏi / Thuật ngữ mặt trước", "back": "Giải thích súc tích mặt sau", "tag": "Khái niệm"}
                  ],
                  "quiz": [
                    {"question": "Câu hỏi trắc nghiệm kiểm tra hiểu bài?", "options": ["Đáp án A", "Đáp án B", "Đáp án C", "Đáp án D"], "answerIndex": 0, "explanation": "Giải thích ngắn gọn vì sao đáp án này đúng"}
                  ]
                }
                Yêu cầu tạo từ 5 đến 8 thẻ flashcards và 4 đến 5 câu hỏi quiz bằng tiếng Việt chuẩn xác, sát nội dung gốc.
                Tiêu đề gợi ý: {{(string.IsNullOrEmpty(title) ? "Tự động đặt tên" : title)}}
                Nội dung nguồn:
                {{content}}
                """;

                var reply = await gemini.AskResilient(t.UserId, prompt, null, "default");
                if (!reply.IsFallback && TryParseStudyPack(reply.Text, title, out var parsed))
                {
                    return Results.Ok(new { mode = "study", model = reply.Model, provider = reply.Provider, fallback = false, pack = parsed });
                }
                var localPack = BuildLocalStudyPack(title, content);
                return Results.Ok(new { mode = "study", model = reply.Model, provider = reply.IsFallback ? "Tú Space Study Core" : reply.Provider, fallback = reply.IsFallback, pack = localPack });
            }

            if (mode == "codereview")
            {
                var lang = Str(input, "language", 40, false);
                var prompt = $"Hãy đóng vai Giáo sư Kỹ thuật Phần mềm, phân tích chuyên sâu đoạn code {(string.IsNullOrEmpty(lang) ? "" : lang)} sau theo 4 mục rõ ràng bằng tiếng Việt:\n1. **Đánh giá Tổng quan & Độ phức tạp (Time / Space Big-O)**\n2. **Lỗi tiềm ẩn, Edge Cases & Bảo mật**\n3. **Điểm có thể tối ưu sạch hơn**\n4. **Bản Code Đã Tối Ưu Chuẩn Production**\n\nCode cần phân tích:\n```{lang}\n{content}\n```";
                var reply = await gemini.AskResilient(t.UserId, prompt, null, "code");
                var text = reply.IsFallback ? BuildLocalCodeReview(content, lang) : reply.Text;
                return Results.Ok(new { mode = "codereview", model = reply.Model, provider = reply.Provider, fallback = reply.IsFallback, result = text });
            }

            if (mode == "council")
            {
                var prompt = $$"""
                Bạn là **Hội Đồng AI Tối Cao (AI Council)** gồm 4 chuyên gia đầu ngành cùng phân tích vấn đề của người dùng và trả về DUY NHẤT một JSON hợp lệ theo cấu trúc:
                {
                  "topic": "Tóm tắt ngắn gọn bài toán / quyết định",
                  "advisors": [
                    {"role": "🧠 Kiến trúc sư Kỹ thuật & Hệ thống", "stance": "Khả thi / Cần chuẩn hóa", "analysis": "Phân tích dưới góc độ công nghệ, kiến trúc, khả năng mở rộng và thực thi."},
                    {"role": "💰 Chuyên gia Tài chính & Chiến lược", "stance": "Tối ưu ROI", "analysis": "Phân tích chi phí cơ hội, hiệu quả nguồn lực, thời gian hoàn vốn và lợi thế cạnh tranh."},
                    {"role": "⚖️ Người Phản biện Rủi ro (Devil's Advocate)", "stance": "Cảnh báo điểm mù", "analysis": "Chỉ thẳng các rủi ro ngầm, kịch bản thất bại và cách phòng vệ."},
                    {"role": "✨ Nhà Sáng tạo Đột phá", "stance": "Ý tưởng khác biệt", "analysis": "Đề xuất bước đi táo bạo, khác biệt 10x mà số đông chưa nghĩ tới."}
                  ],
                  "verdict": "Phán quyết tổng hợp cuối cùng của Chủ tịch Hội đồng AI",
                  "actionSteps": ["Bước hành động 1 ngay hôm nay", "Bước hành động 2 trong tuần này", "Bước kiểm chứng 3"]
                }
                Vấn đề cần Hội đồng phân tích:
                {{content}}
                """;
                var reply = await gemini.AskResilient(t.UserId, prompt, null, "plan");
                if (!reply.IsFallback && TryParseJsonObject(reply.Text, "advisors", out var councilJson))
                    return Results.Ok(new { mode = "council", model = reply.Model, provider = reply.Provider, fallback = false, council = councilJson });
                return Results.Ok(new { mode = "council", model = reply.Model, provider = "Tú Space Council Core", fallback = reply.IsFallback, council = BuildLocalCouncil(content) });
            }

            if (mode == "interview")
            {
                var track = Str(input, "track", 40, false);
                var step = Str(input, "step", 20, false);
                if (step == "question")
                {
                    var qPrompt = $"Hãy đóng vai Giám đốc Kỹ thuật phỏng vấn vị trí `{track}`. Đặt 1 câu hỏi phỏng vấn thực chiến sâu sắc (kèm tình huống thực tế) bằng tiếng Việt cho chủ đề/cấp độ: {content}. Trả về JSON: {{\"question\":\"...\",\"hint\":\"Gợi ý các ý cốt lõi cần trả lời\"}}";
                    var qReply = await gemini.AskResilient(t.UserId, qPrompt, null, "code");
                    if (!qReply.IsFallback && TryParseJsonObject(qReply.Text, "question", out var qJson))
                        return Results.Ok(new { mode = "interview", step = "question", data = qJson });
                    return Results.Ok(new { mode = "interview", step = "question", data = BuildLocalInterviewQuestion(track) });
                }
                var question = Str(input, "question", 2000, false);
                var evalPrompt = $$"""
                Hãy chấm điểm câu trả lời phỏng vấn vị trí `{{track}}` trên thang 100 và trả về DUY NHẤT JSON hợp lệ:
                {
                  "score": 85,
                  "grade": "Xuất sắc / Đạt yêu cầu cao",
                  "strengths": "Điểm mạnh trong câu trả lời của ứng viên",
                  "improvements": "Những chi tiết kỹ thuật chuyên sâu cần bổ sung",
                  "modelAnswer": "Câu trả lời mẫu chuẩn Senior/Lead ngắn gọn, sắc bén"
                }
                Câu hỏi: {{question}}
                Câu trả lời của ứng viên: {{content}}
                """;
                var evReply = await gemini.AskResilient(t.UserId, evalPrompt, null, "code");
                if (!evReply.IsFallback && TryParseJsonObject(evReply.Text, "score", out var evJson))
                    return Results.Ok(new { mode = "interview", step = "evaluate", data = evJson });
                return Results.Ok(new { mode = "interview", step = "evaluate", data = BuildLocalInterviewEval(content) });
            }

            if (mode == "planner")
            {
                var planPrompt = $"Hãy đóng vai Chuyên gia Hiệu suất Cá nhân (AI Daily Planner). Dựa trên danh sách công việc, lịch hẹn, thói quen và mục tiêu hôm nay dưới đây, hãy lập **Lịch trình Time-Blocking theo từng khung giờ cụ thể** (Sáng, Trưa, Chiều, Tối), chọn ra **Top 3 việc quan trọng nhất (MITs)** và lời khuyên giữ năng lượng đỉnh cao bằng Markdown súc tích:\n\n{content}";
                var planReply = await gemini.AskResilient(t.UserId, planPrompt, null, "plan");
                var planText = planReply.IsFallback ? BuildLocalDailyPlan(content) : planReply.Text;
                return Results.Ok(new { mode = "planner", model = planReply.Model, provider = planReply.Provider, result = planText });
            }

            if (mode == "brain")
            {
                var brainPrompt = $"Bạn là lõi phân tích của **Bộ Não Kỹ Thuật Số (Digital Brain)**. Dựa trên các nút kiến thức, ghi chú và nhãn liên kết dưới đây của người dùng, hãy chỉ ra:\n1. **3 Mối liên hệ chéo thú vị nhất** giữa các chủ đề.\n2. **Khoảng trống kiến thức** nên tìm hiểu tiếp theo.\n3. **1 Ý tưởng dự án / ứng dụng mới** kết hợp các mảnh ghép tri thức này.\n\nMạng lưới tri thức:\n{content}";
                var brainReply = await gemini.AskResilient(t.UserId, brainPrompt, null, "default");
                var brainText = brainReply.IsFallback ? BuildLocalBrainSynthesis(content) : brainReply.Text;
                return Results.Ok(new { mode = "brain", model = brainReply.Model, provider = brainReply.Provider, result = brainText });
            }

            var template = Str(input, "template", 40, false);
            var templateInstruction = template switch
            {
                "email" => "Hãy soạn một bức Email chuyên nghiệp, lịch sự, bố cục rõ ràng (có Tiêu đề Subject và Nội dung) dựa trên yêu cầu sau:",
                "cv" => "Hãy viết lại các gạch đầu dòng kinh nghiệm / dự án CV theo chuẩn STAR ấn tượng, nhấn mạnh con số và tác động kỹ thuật cho nội dung sau:",
                "explain" => "Hãy giải thích khái niệm / bài toán sau theo phong cách Feynman: từ ví dụ đời thực siêu dễ hiểu đến bản chất kỹ thuật chuyên sâu:",
                _ => "Hãy tối ưu hóa và hoàn thiện nội dung / Prompt sau một cách xuất sắc, rõ ràng và chuyên nghiệp nhất:"
            };
            var writerReply = await gemini.AskResilient(t.UserId, templateInstruction + "\n\n" + content, null, "write");
            var writerText = writerReply.IsFallback ? BuildLocalWriterOutput(template, content) : writerReply.Text;
            return Results.Ok(new { mode = "writer", model = writerReply.Model, provider = writerReply.Provider, fallback = writerReply.IsFallback, result = writerText });
        }).RequireAuthorization().RequireRateLimiting("assistant");

        // =========================================================================
        // 3. TÚ DROP — INSTANT 6-DIGIT PIN & QR FILE / PHOTO / CLIPBOARD SHARE
        // =========================================================================
        app.MapGet("/api/drop/mine", async (Tenant t, InboxDb db) =>
        {
            await t.Member();
            await CleanupExpiredDropsAsync(db);
            var rows = await db.DropTransfers.AsNoTracking()
                .Where(d => d.CreatorId == t.UserId && d.ExpiresAt > DateTime.UtcNow)
                .OrderByDescending(d => d.CreatedAt)
                .ToListAsync();
            return Results.Ok(rows.Select(FormatDropSummary));
        }).RequireAuthorization();

        app.MapPost("/api/drop", async (HttpRequest req, Tenant t, InboxDb db, ChangeBus bus) =>
        {
            await t.Member();
            var user = await db.Accounts.AsNoTracking().SingleAsync(u => u.Id == t.UserId);
            await CleanupExpiredDropsAsync(db);

            string title = "", textContent = "", password = "";
            int ttlMinutes = 60;
            bool burnAfterRead = false;
            IFormFile? upload = null;

            if (req.HasFormContentType)
            {
                var form = await req.ReadFormAsync();
                title = (form["title"].ToString() ?? "").Trim();
                textContent = (form["textContent"].ToString() ?? "").Trim();
                password = (form["password"].ToString() ?? "").Trim();
                if (int.TryParse(form["ttlMinutes"], out var ttl)) ttlMinutes = ttl;
                burnAfterRead = form["burnAfterRead"].ToString() is "true" or "1" or "on";
                upload = form.Files.GetFile("file");
            }
            else
            {
                using var doc = await JsonDocument.ParseAsync(req.Body);
                var root = doc.RootElement;
                title = Str(root, "title", 140, false);
                textContent = Str(root, "textContent", 60000, false);
                password = Str(root, "password", 100, false);
                if (root.TryGetProperty("ttlMinutes", out var ttlEl) && ttlEl.ValueKind == JsonValueKind.Number) ttlMinutes = ttlEl.GetInt32();
                if (root.TryGetProperty("burnAfterRead", out var burnEl) && burnEl.ValueKind is JsonValueKind.True or JsonValueKind.False) burnAfterRead = burnEl.GetBoolean();
            }

            if (upload == null && string.IsNullOrWhiteSpace(textContent))
                throw new InboxFault("Hãy chọn tệp/ảnh cần truyền hoặc dán nội dung văn bản / code.");
            if (textContent.Length > 60000)
                throw new InboxFault("Nội dung văn bản tối đa 60.000 ký tự.");
            if (upload != null && (upload.Length <= 0 || upload.Length > 11 * 1024 * 1024))
                throw new InboxFault("Tệp truyền nhanh cần nhỏ hơn 11 MB và không rỗng.");

            ttlMinutes = Math.Clamp(ttlMinutes, 5, 1440);

            await DropGate.WaitAsync();
            try
            {
                string pin = "";
                for (var attempt = 0; attempt < 25; attempt++)
                {
                    var candidate = RandomNumberGenerator.GetInt32(100000, 1000000).ToString();
                    if (!await db.DropTransfers.AnyAsync(d => d.Pin == candidate && d.ExpiresAt > DateTime.UtcNow))
                    {
                        pin = candidate;
                        break;
                    }
                }
                if (string.IsNullOrEmpty(pin)) throw new InboxFault("Đang bận cấp mã PIN, vui lòng thử lại.");

                var drop = new DropTransfer
                {
                    Pin = pin,
                    CreatorId = user.Id,
                    CreatorName = user.Name,
                    Title = title.Length > 0 ? title[..Math.Min(140, title.Length)] : (upload != null ? Path.GetFileName(upload.FileName) : "Clipboard nhanh"),
                    TextContent = textContent,
                    PasswordHash = password.Length > 0 ? Passwords.Hash(password) : "",
                    BurnAfterRead = burnAfterRead,
                    ExpiresAt = DateTime.UtcNow.AddMinutes(ttlMinutes)
                };

                if (upload != null)
                {
                    var safeName = Path.GetFileName(upload.FileName.Replace('\\', '/'));
                    if (string.IsNullOrWhiteSpace(safeName)) safeName = "tep-chia-se.bin";
                    var rawType = string.IsNullOrWhiteSpace(upload.ContentType) ? "application/octet-stream" : upload.ContentType.Trim();
                    drop.FileName = safeName[..Math.Min(safeName.Length, 180)];
                    drop.FileType = rawType[..Math.Min(100, rawType.Length)];
                    drop.FileSize = upload.Length;
                    drop.StorageFileName = drop.Id + ".bin";
                    var diskPath = Path.Combine(dropDir, drop.StorageFileName);
                    await using (var fs = File.Create(diskPath))
                    {
                        await upload.CopyToAsync(fs);
                    }
                    if (PostgresConfig.IsPostgres(db))
                        await CloudBlobStore.SaveAsync(db, "drop:" + drop.StorageFileName, await File.ReadAllBytesAsync(diskPath));
                }

                db.DropTransfers.Add(drop);
                await db.SaveChangesAsync();
                bus.Publish(t.ShopId);
                return Results.Ok(FormatDropSummary(drop));
            }
            finally
            {
                DropGate.Release();
            }
        }).RequireAuthorization().RequireRateLimiting("upload");

        app.MapPost("/api/drop/claim", async (HttpContext ctx, JsonElement input, InboxDb db, IDataProtectionProvider protection, ChangeBus bus, SecurityShield shield) =>
        {
            await CleanupExpiredDropsAsync(db);
            var rawPin = Regex.Replace(Str(input, "pin", 20), @"\D", "");
            if (rawPin.Length != 6) throw new InboxFault("Mã PIN Tú Drop gồm đúng 6 chữ số.");
            var ip = ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown";
            shield.EnsureDropPinAllowed(rawPin, ip);
            var password = Str(input, "password", 100, false);

            var drop = await db.DropTransfers.FirstOrDefaultAsync(d => d.Pin == rawPin && d.ExpiresAt > DateTime.UtcNow);
            if (drop == null)
            {
                shield.RecordDropFailure(rawPin, ip, false);
                throw new InboxFault("Mã PIN không tồn tại hoặc gói chia sẻ đã hết hạn / tự hủy.", 404);
            }

            if (!string.IsNullOrEmpty(drop.PasswordHash))
            {
                if (string.IsNullOrEmpty(password))
                    return Results.Ok(new { requiresPassword = true, pin = drop.Pin, title = drop.Title, creatorName = drop.CreatorName });
                if (!Passwords.Verify(password, drop.PasswordHash))
                {
                    var fails = shield.RecordDropFailure(rawPin, ip, true);
                    if (drop.BurnAfterRead && fails >= 5)
                    {
                        if (!string.IsNullOrEmpty(drop.StorageFileName))
                        {
                            await CloudBlobStore.DeleteAsync(db, "drop:" + drop.StorageFileName);
                            var dp = Path.Combine(dropDir, drop.StorageFileName);
                            try { if (File.Exists(dp)) File.Delete(dp); } catch { }
                        }
                        db.DropTransfers.Remove(drop);
                        await db.SaveChangesAsync();
                        bus.PublishAll();
                    }
                    throw new InboxFault("Mật khẩu bảo vệ chưa đúng.", 401);
                }
            }

            string? downloadUrl = null;
            if (!string.IsNullOrEmpty(drop.StorageFileName))
            {
                var protector = protection.CreateProtector("TuSpace.DropDownload.v1").ToTimeLimitedDataProtector();
                var ticket = protector.Protect(drop.Id, TimeSpan.FromMinutes(15));
                downloadUrl = $"/api/drop/file/{drop.Id}?token={Uri.EscapeDataString(ticket)}";
            }
            else
            {
                drop.DownloadCount++;
                if (drop.BurnAfterRead) db.DropTransfers.Remove(drop);
                await db.SaveChangesAsync();
                bus.PublishAll();
            }

            return Results.Ok(new
            {
                requiresPassword = false,
                id = drop.Id,
                pin = drop.Pin,
                title = drop.Title,
                creatorName = drop.CreatorName,
                textContent = drop.TextContent,
                fileName = drop.FileName,
                fileSize = drop.FileSize,
                fileType = drop.FileType,
                burnAfterRead = drop.BurnAfterRead,
                expiresAt = drop.ExpiresAt,
                downloadUrl
            });
        }).RequireRateLimiting("contact");

        app.MapGet("/api/drop/file/{id}", async (string id, HttpRequest req, InboxDb db, IDataProtectionProvider protection, ChangeBus bus) =>
        {
            var token = req.Query["token"].ToString();
            if (string.IsNullOrEmpty(token)) return Results.Unauthorized();
            var protector = protection.CreateProtector("TuSpace.DropDownload.v1").ToTimeLimitedDataProtector();
            string unlockedId;
            try { unlockedId = protector.Unprotect(token, out _); }
            catch { return Results.StatusCode(403); }
            if (unlockedId != id) return Results.StatusCode(403);

            var drop = await db.DropTransfers.SingleOrDefaultAsync(d => d.Id == id && d.ExpiresAt > DateTime.UtcNow);
            if (drop == null || string.IsNullOrEmpty(drop.StorageFileName)) return Results.NotFound();
            var diskPath = Path.Combine(dropDir, drop.StorageFileName);
            if (!File.Exists(diskPath) && PostgresConfig.IsPostgres(db))
            {
                var blob = await CloudBlobStore.LoadAsync(db, "drop:" + drop.StorageFileName);
                if (blob != null) await File.WriteAllBytesAsync(diskPath, blob);
            }
            if (!File.Exists(diskPath)) return Results.NotFound();

            var fileName = drop.FileName;
            var contentType = SafeDownloadMime.Resolve(drop.FileType);

            drop.DownloadCount++;
            if (drop.BurnAfterRead)
            {
                var bytes = await File.ReadAllBytesAsync(diskPath);
                db.DropTransfers.Remove(drop);
                await CloudBlobStore.DeleteAsync(db, "drop:" + drop.StorageFileName);
                try { File.Delete(diskPath); } catch { }
                await db.SaveChangesAsync();
                bus.PublishAll();
                return Results.File(bytes, contentType, fileName);
            }

            await db.SaveChangesAsync();
            bus.PublishAll();
            return Results.File(diskPath, contentType, fileName);
        }).RequireRateLimiting("contact-read");

        app.MapDelete("/api/drop/{id}", async (string id, Tenant t, InboxDb db, SiteStore site, ChangeBus bus) =>
        {
            await t.Member();
            var drop = await db.DropTransfers.SingleOrDefaultAsync(d => d.Id == id) ?? throw new InboxFault("Không tìm thấy gói Tú Drop.", 404);
            if (drop.CreatorId != t.UserId && !site.IsOwner(t.UserId))
                throw new InboxFault("Bạn không có quyền thu hồi gói chia sẻ này.", 403);
            if (!string.IsNullOrEmpty(drop.StorageFileName))
            {
                await CloudBlobStore.DeleteAsync(db, "drop:" + drop.StorageFileName);
                var diskPath = Path.Combine(dropDir, drop.StorageFileName);
                try { if (File.Exists(diskPath)) File.Delete(diskPath); } catch { }
            }
            db.DropTransfers.Remove(drop);
            await db.SaveChangesAsync();
            bus.PublishAll();
            return Results.Ok(new { ok = true });
        }).RequireAuthorization();

        // =========================================================================
        // 4. INTERACTIVE DIGITAL GUESTBOOK & SMART BOOKING PORTAL
        // =========================================================================
        app.MapGet("/api/public/hub", async (HttpContext ctx, InboxDb db, SiteStore site, IAntiforgery csrf) =>
        {
            var isOwner = site.IsOwner(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier));
            var entries = await db.GuestbookEntries.AsNoTracking()
                .Where(g => g.Approved || isOwner)
                .OrderByDescending(g => g.Pinned)
                .ThenByDescending(g => g.CreatedAt)
                .Take(60)
                .ToListAsync();

            var now = DateTime.UtcNow.AddHours(-1);
            var busySlots = await db.BookingSlots.AsNoTracking()
                .Where(b => b.Status == "approved" && b.SlotStart >= now)
                .OrderBy(b => b.SlotStart)
                .Take(50)
                .Select(b => new { slotStart = b.SlotStart, durationMinutes = b.DurationMinutes })
                .ToListAsync();

            return Results.Ok(new
            {
                csrf = csrf.GetAndStoreTokens(ctx).RequestToken,
                ownerName = site.Read().Profile.Name,
                guestbook = entries.Select(g => new
                {
                    id = g.Id,
                    authorId = g.AuthorId,
                    authorName = g.AuthorName,
                    badge = g.Badge,
                    mood = g.Mood,
                    message = g.Message,
                    signature = g.Signature,
                    accent = g.Accent,
                    pinned = g.Pinned,
                    approved = g.Approved,
                    likes = g.Likes,
                    createdAt = g.CreatedAt
                }),
                busySlots
            });
        }).RequireRateLimiting("contact-read");

        app.MapPost("/api/guestbook", async (HttpContext ctx, JsonElement input, InboxDb db, ChangeBus bus) =>
        {
            var userId = ctx.User.FindFirstValue(ClaimTypes.NameIdentifier);
            var authorName = Str(input, "authorName", 80);
            var message = Str(input, "message", 600);
            PublicSpamGuard.ValidatePublicSubmission(input, authorName + "\n" + message, !string.IsNullOrEmpty(userId), maxUrlsForAnon: 1);
            var badge = Str(input, "badge", 40, false);
            if (string.IsNullOrEmpty(badge)) badge = "Bạn ghé thăm";
            var mood = Str(input, "mood", 12, false);
            if (!AllowedMoods.Contains(mood)) mood = "✨";
            var accent = Str(input, "accent", 20, false);
            if (!AllowedAccents.Contains(accent)) accent = "gold";
            var signature = Str(input, "signature", 60, false);

            var totalCount = await db.GuestbookEntries.CountAsync();
            if (totalCount >= 500)
            {
                var oldest = await db.GuestbookEntries.Where(g => !g.Pinned).OrderBy(g => g.CreatedAt).Take(totalCount - 499).ToListAsync();
                if (oldest.Count > 0) db.GuestbookEntries.RemoveRange(oldest);
            }

            var entry = new GuestbookEntry
            {
                AuthorId = userId,
                AuthorName = authorName,
                Badge = badge,
                Mood = mood,
                Message = message,
                Signature = signature,
                Accent = accent,
                Approved = true
            };
            db.GuestbookEntries.Add(entry);
            await db.SaveChangesAsync();
            bus.PublishAll();
            return Results.Ok(entry);
        }).RequireRateLimiting("contact");

        app.MapPost("/api/guestbook/{id}/like", async (string id, HttpContext ctx, InboxDb db, ChangeBus bus, SecurityShield shield) =>
        {
            var entry = await db.GuestbookEntries.SingleOrDefaultAsync(g => g.Id == id && g.Approved) ?? throw new InboxFault("Không tìm thấy lưu bút.", 404);
            var ip = ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown";
            if (shield.ClaimOnce($"gblike:{id}:{ip}", TimeSpan.FromHours(12)))
            {
                entry.Likes = Math.Min(99999, entry.Likes + 1);
                await db.SaveChangesAsync();
                bus.PublishAll();
            }
            return Results.Ok(new { id = entry.Id, likes = entry.Likes });
        }).RequireRateLimiting("contact");

        app.MapPatch("/api/guestbook/{id}", async (string id, JsonElement input, Tenant t, InboxDb db, SiteStore site, ChangeBus bus) =>
        {
            if (!site.IsOwner(t.UserId)) throw new InboxFault("Chỉ Admin Tú Space được ghim hoặc ẩn lưu bút.", 403);
            var entry = await db.GuestbookEntries.SingleOrDefaultAsync(g => g.Id == id) ?? throw new InboxFault("Không tìm thấy lưu bút.", 404);
            if (input.TryGetProperty("pinned", out var p) && p.ValueKind is JsonValueKind.True or JsonValueKind.False) entry.Pinned = p.GetBoolean();
            if (input.TryGetProperty("approved", out var a) && a.ValueKind is JsonValueKind.True or JsonValueKind.False) entry.Approved = a.GetBoolean();
            await db.SaveChangesAsync();
            bus.PublishAll();
            return Results.Ok(entry);
        }).RequireAuthorization();

        app.MapDelete("/api/guestbook/{id}", async (string id, Tenant t, InboxDb db, SiteStore site, ChangeBus bus) =>
        {
            await t.Member();
            var entry = await db.GuestbookEntries.SingleOrDefaultAsync(g => g.Id == id) ?? throw new InboxFault("Không tìm thấy lưu bút.", 404);
            if (!site.IsOwner(t.UserId) && (entry.AuthorId == null || entry.AuthorId != t.UserId))
                throw new InboxFault("Bạn không có quyền xóa lưu bút này.", 403);
            db.GuestbookEntries.Remove(entry);
            await db.SaveChangesAsync();
            bus.PublishAll();
            return Results.Ok(new { ok = true });
        }).RequireAuthorization();

        app.MapPost("/api/bookings", async (HttpContext ctx, JsonElement input, InboxDb db, SiteStore site, ChangeBus bus) =>
        {
            var userId = ctx.User.FindFirstValue(ClaimTypes.NameIdentifier);
            var guestName = Str(input, "guestName", 100);
            var guestEmail = Str(input, "guestEmail", 200).ToLowerInvariant();
            if (!System.Net.Mail.MailAddress.TryCreate(guestEmail, out var addr) || addr.Address != guestEmail)
                throw new InboxFault("Email liên hệ chưa hợp lệ.");
            var topic = Str(input, "topic", 30, false);
            if (topic is not ("project" or "tech" or "study" or "career")) topic = "project";
            var title = Str(input, "title", 160);
            var note = Str(input, "note", 1000, false);
            PublicSpamGuard.ValidatePublicSubmission(input, title + "\n" + note, !string.IsNullOrEmpty(userId), maxUrlsForAnon: 2);
            var meetMode = Str(input, "meetMode", 20, false);
            if (meetMode is not ("online" or "coffee")) meetMode = "online";
            var duration = input.TryGetProperty("durationMinutes", out var dEl) && dEl.ValueKind == JsonValueKind.Number ? dEl.GetInt32() : 30;
            if (duration is not (15 or 30 or 45 or 60 or 90)) duration = 30;
            if (!input.TryGetProperty("slotStart", out var sEl) || sEl.ValueKind != JsonValueKind.String || !DateTimeOffset.TryParse(sEl.GetString(), out var parsedDto))
                throw new InboxFault("Thời gian hẹn chưa hợp lệ.");
            var slotStart = parsedDto.UtcDateTime;
            if (slotStart < DateTime.UtcNow.AddMinutes(-10))
                throw new InboxFault("Vui lòng chọn thời gian hẹn ở hiện tại hoặc tương lai.");

            if (string.IsNullOrEmpty(userId))
            {
                var emailPending = await db.BookingSlots.CountAsync(b => b.Status == "pending" && b.GuestEmail == guestEmail);
                if (emailPending >= 3) throw new InboxFault("Bạn đang có 3 lịch hẹn chờ duyệt. Vui lòng đợi phản hồi trước khi đặt thêm.", 429);
                var globalPending = await db.BookingSlots.CountAsync(b => b.Status == "pending");
                if (globalPending >= 80) throw new InboxFault("Hàng đợi lịch hẹn đang đầy, vui lòng thử lại sau.", 429);
            }

            var slotEnd = slotStart.AddMinutes(duration);
            var windowFloor = slotStart.AddHours(-4);
            var nearbyApproved = await db.BookingSlots.AsNoTracking()
                .Where(b => b.Status == "approved" && b.SlotStart < slotEnd && b.SlotStart > windowFloor)
                .Select(b => new { b.SlotStart, b.DurationMinutes })
                .ToListAsync();
            var conflict = nearbyApproved.Any(b => b.SlotStart.AddMinutes(b.DurationMinutes) > slotStart);
            if (conflict) throw new InboxFault("Khung giờ này đã có lịch hẹn được xác nhận. Vui lòng chọn giờ khác!", 409);

            var booking = new BookingSlot
            {
                RequesterId = userId,
                GuestName = guestName,
                GuestEmail = guestEmail,
                Topic = topic,
                Title = title,
                Note = note,
                SlotStart = slotStart,
                DurationMinutes = duration,
                MeetMode = meetMode,
                Status = "pending"
            };
            db.BookingSlots.Add(booking);
            await db.SaveChangesAsync();
            bus.PublishAll();
            return Results.Ok(new
            {
                booking,
                ics = BuildIcs(booking, site.Read().Profile.Name)
            });
        }).RequireRateLimiting("contact");

        app.MapGet("/api/bookings", async (Tenant t, InboxDb db, SiteStore site) =>
        {
            await t.Member();
            var isOwner = site.IsOwner(t.UserId);
            var rows = await db.BookingSlots.AsNoTracking()
                .Where(b => isOwner || (b.RequesterId != null && b.RequesterId == t.UserId))
                .OrderByDescending(b => b.SlotStart)
                .Take(100)
                .ToListAsync();
            var ownerName = site.Read().Profile.Name;
            return Results.Ok(rows.Select(b => new
            {
                b.Id,
                b.RequesterId,
                b.GuestName,
                b.GuestEmail,
                b.Topic,
                b.Title,
                b.Note,
                b.SlotStart,
                b.DurationMinutes,
                b.MeetMode,
                b.Status,
                b.OwnerReply,
                b.CreatedAt,
                ics = BuildIcs(b, ownerName)
            }));
        }).RequireAuthorization();

        app.MapPatch("/api/bookings/{id}", async (string id, JsonElement input, Tenant t, InboxDb db, SiteStore site, ChangeBus bus) =>
        {
            if (!site.IsOwner(t.UserId)) throw new InboxFault("Chỉ Admin Tú Space được duyệt hoặc phản hồi lịch hẹn.", 403);
            var booking = await db.BookingSlots.SingleOrDefaultAsync(b => b.Id == id) ?? throw new InboxFault("Không tìm thấy lịch hẹn.", 404);
            var status = Str(input, "status", 20, false);
            if (status is "pending" or "approved" or "declined") booking.Status = status;
            if (input.TryGetProperty("ownerReply", out var rep) && rep.ValueKind == JsonValueKind.String)
                booking.OwnerReply = (rep.GetString() ?? "").Trim()[..Math.Min(500, (rep.GetString() ?? "").Trim().Length)];

            if (booking.Status == "approved")
            {
                var ownerShopId = await db.Members.Where(m => m.UserId == t.UserId && m.Active).Select(m => m.ShopId).FirstOrDefaultAsync() ?? t.ShopId;
                WorkspaceRecord? calRec = booking.CalendarRecordId == null ? null : await db.Records.SingleOrDefaultAsync(r => r.Id == booking.CalendarRecordId);
                if (calRec == null)
                {
                    calRec = new WorkspaceRecord
                    {
                        ShopId = ownerShopId,
                        UserId = t.UserId,
                        Kind = "event",
                        Status = "todo",
                        Tags = "Đặt lịch hẹn"
                    };
                    db.Records.Add(calRec);
                    booking.CalendarRecordId = calRec.Id;
                }
                calRec.Title = $"🤝 {booking.Title} ({booking.GuestName})";
                calRec.Body = $"Khách hẹn: {booking.GuestName} ({booking.GuestEmail}) · Hình thức: {(booking.MeetMode == "coffee" ? "Gặp trực tiếp" : "Online")} · Thời lượng: {booking.DurationMinutes} phút.\n{booking.Note}";
                calRec.Date = booking.SlotStart;
                calRec.UpdatedAt = DateTime.UtcNow;
            }
            await db.SaveChangesAsync();
            bus.PublishAll();
            return Results.Ok(booking);
        }).RequireAuthorization();

        app.MapDelete("/api/bookings/{id}", async (string id, Tenant t, InboxDb db, SiteStore site, ChangeBus bus) =>
        {
            await t.Member();
            var booking = await db.BookingSlots.SingleOrDefaultAsync(b => b.Id == id) ?? throw new InboxFault("Không tìm thấy lịch hẹn.", 404);
            if (!site.IsOwner(t.UserId) && (booking.RequesterId == null || booking.RequesterId != t.UserId))
                throw new InboxFault("Bạn không có quyền hủy lịch hẹn này.", 403);
            db.BookingSlots.Remove(booking);
            await db.SaveChangesAsync();
            bus.PublishAll();
            return Results.Ok(new { ok = true });
        }).RequireAuthorization();
    }

    static object FormatLoungePost(LoungePost p)
    {
        Dictionary<string, List<string>> reactions;
        try { reactions = JsonSerializer.Deserialize<Dictionary<string, List<string>>>(p.ReactionsJson) ?? new(); }
        catch { reactions = new(); }
        return new
        {
            id = p.Id,
            room = p.Room,
            senderId = p.SenderId,
            senderName = p.SenderName,
            recipientId = p.RecipientId,
            content = p.Content,
            kind = p.Kind,
            pinned = p.Pinned,
            reactions,
            createdAt = p.CreatedAt
        };
    }

    static object FormatDropSummary(DropTransfer d) => new
    {
        id = d.Id,
        pin = d.Pin,
        title = d.Title,
        creatorName = d.CreatorName,
        hasText = !string.IsNullOrEmpty(d.TextContent),
        textPreview = d.TextContent.Length > 100 ? d.TextContent[..100] + "…" : d.TextContent,
        hasFile = !string.IsNullOrEmpty(d.FileName),
        fileName = d.FileName,
        fileSize = d.FileSize,
        hasPassword = !string.IsNullOrEmpty(d.PasswordHash),
        burnAfterRead = d.BurnAfterRead,
        downloadCount = d.DownloadCount,
        expiresAt = d.ExpiresAt,
        createdAt = d.CreatedAt
    };

    static string BuildIcs(BookingSlot b, string hostName)
    {
        static string EscIcs(string s) => (s ?? "").Replace("\\", "\\\\").Replace(";", "\\;").Replace(",", "\\,").Replace("\r", "").Replace("\n", "\\n");
        var dtStart = b.SlotStart.ToUniversalTime().ToString("yyyyMMdd'T'HHmmss'Z'");
        var dtEnd = b.SlotStart.ToUniversalTime().AddMinutes(b.DurationMinutes).ToString("yyyyMMdd'T'HHmmss'Z'");
        var stamp = DateTime.UtcNow.ToString("yyyyMMdd'T'HHmmss'Z'");
        return string.Join("\r\n",
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "PRODID:-//TuSpace//SmartBooking//VI",
            "BEGIN:VEVENT",
            "UID:tuspace-" + b.Id + "@tuspace.local",
            "DTSTAMP:" + stamp,
            "DTSTART:" + dtStart,
            "DTEND:" + dtEnd,
            "SUMMARY:" + EscIcs($"{b.Title} · {hostName} x {b.GuestName}"),
            "DESCRIPTION:" + EscIcs($"Hình thức: {(b.MeetMode == "coffee" ? "Trực tiếp" : "Trực tuyến Online")}\nGhi chú: {b.Note}"),
            "END:VEVENT",
            "END:VCALENDAR");
    }

    static bool TryParseStudyPack(string raw, string fallbackTitle, out JsonElement pack)
    {
        pack = default;
        if (string.IsNullOrWhiteSpace(raw)) return false;
        var cleaned = raw.Trim();
        var fenceMatch = Regex.Match(cleaned, @"```(?:json)?\s*(\{[\s\S]*\})\s*```", RegexOptions.IgnoreCase);
        if (fenceMatch.Success) cleaned = fenceMatch.Groups[1].Value;
        else
        {
            var firstBrace = cleaned.IndexOf('{');
            var lastBrace = cleaned.LastIndexOf('}');
            if (firstBrace >= 0 && lastBrace > firstBrace) cleaned = cleaned[firstBrace..(lastBrace + 1)];
        }
        try
        {
            using var doc = JsonDocument.Parse(cleaned);
            var root = doc.RootElement;
            if (!root.TryGetProperty("flashcards", out var fc) || fc.ValueKind != JsonValueKind.Array || fc.GetArrayLength() == 0)
                return false;
            if (!root.TryGetProperty("quiz", out var qz) || qz.ValueKind != JsonValueKind.Array || qz.GetArrayLength() == 0)
                return false;
            pack = root.Clone();
            return true;
        }
        catch
        {
            return false;
        }
    }

    static object BuildLocalStudyPack(string title, string content)
    {
        var lines = content.Split(['\n', '\r', '.', '!', '?'], StringSplitOptions.RemoveEmptyEntries)
            .Select(s => s.Trim())
            .Where(s => s.Length >= 12)
            .Distinct()
            .Take(16)
            .ToList();
        if (lines.Count == 0)
            lines.Add(content.Trim());

        var packTitle = !string.IsNullOrWhiteSpace(title) ? title : (lines[0].Length > 56 ? lines[0][..56] + "…" : lines[0]);
        var summary = string.Join(". ", lines.Take(3)) + ".";
        var keyPoints = lines.Take(5).Select((l, i) => l.Length > 140 ? l[..140] + "…" : l).ToArray();

        var flashcards = lines.Take(6).Select((line, idx) =>
        {
            var colon = line.IndexOf(':');
            if (colon is > 2 and < 65 && colon < line.Length - 5)
            {
                return new { front = line[..colon].Trim(), back = line[(colon + 1)..].Trim(), tag = "Trọng tâm #" + (idx + 1) };
            }
            var words = line.Split(' ', StringSplitOptions.RemoveEmptyEntries);
            var lead = string.Join(" ", words.Take(Math.Min(5, words.Length)));
            return new { front = $"Ý nghĩa & nội dung chính của \"{lead}…\" là gì?", back = line, tag = " Ghi nhớ #" + (idx + 1) };
        }).ToArray();

        var distractors = new[]
        {
            "Một giả định phụ không nằm trong nội dung tài liệu gốc",
            "Phương án đối lập hoàn toàn với nguyên lý được nêu trong bài",
            "Thông tin ngoài lề không phản ánh trọng tâm của chủ đề"
        };

        var quiz = lines.Take(4).Select((line, idx) =>
        {
            var correct = line.Length > 110 ? line[..110] + "…" : line;
            var ansIdx = idx % 4;
            var opts = new List<string>(4);
            var dIdx = 0;
            for (var k = 0; k < 4; k++)
            {
                opts.Add(k == ansIdx ? correct : distractors[dIdx++ % distractors.Length]);
            }
            return new
            {
                question = $"Câu {idx + 1}: Đâu là nhận định chính xác được rút ra trực tiếp từ học liệu \"{packTitle}\"?",
                options = opts,
                answerIndex = ansIdx,
                explanation = "Đáp án khớp trực tiếp với luận điểm cốt lõi trong tài liệu gốc: " + correct
            };
        }).ToArray();

        return new { title = packTitle, summary, keyPoints, flashcards, quiz };
    }

    static string BuildLocalCodeReview(string code, string lang)
    {
        var lineCount = code.Split('\n').Length;
        var loops = Regex.Matches(code, @"\b(for|foreach|while)\b").Count;
        var asyncCount = Regex.Matches(code, @"\b(async|await|Promise|fetch)\b").Count;
        var complexity = loops >= 2 ? "O(n²) tiềm ẩn nếu các vòng lặp lồng nhau — nên cân nhắc dùng `HashMap / Set` để hạ xuống `O(n)`" : loops == 1 ? "O(n) tuyến tính theo kích thước đầu vào" : "O(1) hằng số";
        return $"### 1. Đánh giá Tổng quan & Độ phức tạp\n- **Ngôn ngữ / Khối lệnh:** `{(string.IsNullOrEmpty(lang) ? "Auto" : lang)}` · **{lineCount}** dòng lệnh.\n- **Ước lượng độ phức tạp:** {complexity}.\n- **Bất đồng bộ / I/O:** Phát hiện **{asyncCount}** điểm xử lý bất đồng bộ.\n\n### 2. Kiểm tra An toàn & Edge Cases\n- Kiểm tra kỹ giá trị `null / undefined / chuỗi rỗng` ở đầu hàm trước khi truy cập thuộc tính.\n- Bọc `try / catch` quanh các tác vụ mạng hoặc đọc/ghi dữ liệu để trả thông báo lỗi thân thiện.\n- Tránh nối chuỗi trực tiếp vào câu truy vấn hoặc `innerHTML` chưa qua hàm `esc()`.\n\n### 3. Gợi ý Tối ưu Clean Code\n- Tách các hằng số cấu hình ra đầu module, đặt tên biến thể hiện rõ mục đích nghiệp vụ.\n- Giữ mỗi hàm dưới 40 dòng để dễ viết Unit Test và bảo trì lâu dài.";
    }

    static string BuildLocalWriterOutput(string template, string content)
    {
        var clean = content.Trim();
        return template switch
        {
            "email" => $"**Tiêu đề (Subject):** Trao đổi & Phối hợp công việc — {clean[..Math.Min(48, clean.Length)]}\n\nChào anh/chị,\n\nMình gửi email này để trao đổi cụ thể về nội dung:\n\n> {clean}\n\nRất mong nhận được phản hồi và sắp xếp lịch trao đổi phù hợp từ phía anh/chị.\n\nTrân trọng,\n**Tú Space**",
            "cv" => $"### Gợi ý mô tả dự án / kinh nghiệm chuẩn STAR\n- **Thiết kế & Triển khai:** Xây dựng giải pháp xoay quanh *{clean[..Math.Min(90, clean.Length)]}* với kiến trúc rõ ràng, dễ mở rộng.\n- **Tối ưu Hiệu năng & Bảo mật:** Chuẩn hóa luồng xử lý dữ liệu, kiểm soát chặt chẽ đầu vào và nâng cao trải nghiệm phản hồi tức thời cho người dùng cuối.",
            _ => $"### Bản tổng hợp & Chuẩn hóa nội dung\n\n{clean}\n\n- **Điểm nhấn cốt lõi:** Trình bày mạch lạc, đi thẳng vào trọng tâm và dễ dàng áp dụng ngay vào thực tế."
        };
    }

    static bool TryParseJsonObject(string raw, string requiredProp, out JsonElement result)
    {
        result = default;
        if (string.IsNullOrWhiteSpace(raw)) return false;
        var cleaned = raw.Trim();
        var fence = Regex.Match(cleaned, @"```(?:json)?\s*(\{[\s\S]*\})\s*```", RegexOptions.IgnoreCase);
        if (fence.Success) cleaned = fence.Groups[1].Value;
        else
        {
            var a = cleaned.IndexOf('{');
            var b = cleaned.LastIndexOf('}');
            if (a >= 0 && b > a) cleaned = cleaned[a..(b + 1)];
        }
        try
        {
            using var doc = JsonDocument.Parse(cleaned);
            if (!doc.RootElement.TryGetProperty(requiredProp, out _)) return false;
            result = doc.RootElement.Clone();
            return true;
        }
        catch { return false; }
    }

    static object BuildLocalCouncil(string content)
    {
        var shortTopic = content.Length > 90 ? content[..90] + "…" : content;
        return new
        {
            topic = shortTopic,
            advisors = new object[]
            {
                new { role = "🧠 Kiến trúc sư Kỹ thuật & Hệ thống", stance = "Ưu tiên nền tảng mô-đun sạch", analysis = "Chia nhỏ mục tiêu thành phiên bản MVP chạy ổn định ngay trong 1–2 tuần đầu, đo lường hiệu năng thực tế trước khi mở rộng quy mô." },
                new { role = "💰 Chuyên gia Tài chính & Chiến lược", stance = "Tối ưu đòn bẩy thời gian", analysis = "Tập trung 80% nguồn lực vào tính năng cốt lõi tạo giá trị khác biệt rõ nhất, tránh dàn trải chi phí vận hành ban đầu." },
                new { role = "⚖️ Người Phản biện Rủi ro (Devil's Advocate)", stance = "Kiểm soát điểm nghẽn", analysis = "Rủi ro lớn nhất là cầu toàn quá mức hoặc phụ thuộc bên thứ ba. Hãy luôn thiết kế cơ chế tự chủ cục bộ và phương án dự phòng." },
                new { role = "✨ Nhà Sáng tạo Đột phá", stance = "Tạo dấu ấn độc bản 10x", analysis = "Kết hợp trải nghiệm tương tác trực quan 3D và tự động hóa thông minh để biến quy trình khô khan thành trải nghiệm đáng nhớ." }
            },
            verdict = $"Hội đồng thống nhất: Đề xuất \"{shortTopic}\" hoàn toàn khả thi nếu triển khai theo lộ trình tinh gọn, tự chủ dữ liệu và kiểm chứng nhanh qua từng cột mốc ngắn.",
            actionSteps = new[]
            {
                "Xác định 1 thước đo thành công cụ thể nhất trong 7 ngày tới",
                "Hoàn thiện nguyên mẫu cốt lõi và kiểm thử trực tiếp trên dữ liệu thật",
                "Ghi nhận kết quả vào Nhật ký Quyết định (Decision Journal) để đối chiếu sau 30 ngày"
            }
        };
    }

    static object BuildLocalInterviewQuestion(string track) => track switch
    {
        "ai-ml" => new { question = "Khi huấn luyện mô hình phân đoạn ảnh 3D (như 3D U-Net trên dữ liệu y khoa mất cân bằng lớp nặng), vì sao Cross-Entropy truyền thống dễ thất bại và bạn kết hợp Dice Loss / Focal Loss cùng kỹ thuật tiền xử lý nào để tối ưu?", hint = "Nêu rõ vấn đề Class Imbalance, công thức/ý nghĩa Dice Coefficient, Patch-based sampling và Mixed Precision." },
        "data-eng" => new { question = "Thiết kế một pipeline dữ liệu thời gian thực xử lý 50.000 sự kiện/giây mà vẫn đảm bảo tính Idempotent (không nhân bản bản ghi khi retry) — bạn tổ chức khóa chống trùng, phân vùng và lưu trữ như thế nào?", hint = "Đề cập Dedup Key, Upsert/Unique Index, Partitioning theo khóa nghiệp vụ và Dead-Letter Queue." },
        "fullstack" => new { question = "Làm thế nào để một ứng dụng Web nhiều hiệu ứng 3D và cập nhật thời gian thực đạt ổn định 60 FPS ngay cả trên laptop dùng GPU tích hợp, đồng thời chống triệt để XSS & CSRF?", hint = "Phân tích GPU Compositor (transform/opacity), tránh backdrop-filter lặp, CSP chặt chẽ, HttpOnly Cookie + Anti-forgery token." },
        _ => new { question = "Trong ASP.NET Core 10 kết hợp SQLite/PostgreSQL, làm thế nào để ngăn chặn Race Condition khi hai request đồng thời cùng cập nhật trạng thái một bản ghi quan trọng mà không gây nghẽn toàn cục?", hint = "Trình bày Optimistic Concurrency / Atomic ExecuteUpdate với điều kiện WHERE trạng thái, kết hợp WAL mode và giao dịch ngắn." }
    };

    static object BuildLocalInterviewEval(string answer)
    {
        var words = answer.Split([' ', '\n', '\t'], StringSplitOptions.RemoveEmptyEntries).Length;
        var score = Math.Clamp(62 + Math.Min(32, words / 3), 60, 94);
        return new
        {
            score,
            grade = score >= 85 ? "Xuất sắc · Tư duy Senior" : "Khá tốt · Nắm vững nền tảng",
            strengths = "Trình bày đi thẳng vào trọng tâm giải pháp, thể hiện tư duy thực tế và có cấu trúc logic rõ ràng.",
            improvements = "Nên bổ sung thêm các con số định lượng (độ trễ p95, độ phức tạp Big-O, hoặc kịch bản xử lý lỗi biên khi tải tăng đột biến).",
            modelAnswer = "Một câu trả lời điểm tối đa nên đi theo 3 lớp: (1) Bản chất kỹ thuật & nguyên nhân gốc, (2) Kiến trúc giải pháp kèm đánh đổi (Trade-offs) về bộ nhớ/CPU, và (3) Cơ chế giám sát, chống lỗi & kiểm thử tự động trong môi trường Production."
        };
    }

    static string BuildLocalDailyPlan(string content) =>
        $"### 🗓 Lịch Trình Time-Blocking Tối Ưu Hôm Nay\n\n" +
        $"- **08:00 – 10:30 · Khung Giờ Vàng Deep Work (Ưu tiên #1):** Tập trung xử lý trọn vẹn nhiệm vụ khó nhất không xao nhãng.\n" +
        $"- **10:45 – 12:00 · Thực thi & Kiểm chứng:** Hoàn tất các đầu việc kỹ thuật / học tập tiếp theo và ghi chú nhanh kết quả.\n" +
        $"- **14:00 – 16:00 · Sáng tạo & Mở rộng Tri thức:** Ôn tập bộ thẻ Flashcard 3D trong AI Lab và kết nối ý tưởng trong Bộ Não Số.\n" +
        $"- **16:15 – 17:30 · Vận hành & Tổng kết:** Rà soát lịch hẹn, cập nhật sổ Thu chi và đánh dấu hoàn thành Chuỗi thói quen hôm nay.\n\n" +
        $"**💡 Dữ liệu đầu vào đã đồng bộ:**\n{content}";

    static string BuildLocalBrainSynthesis(string content) =>
        $"### 🕸 Phân Tích Liên Kết Mạng Lưới Tri Thức\n\n" +
        $"1. **Hội tụ Liên ngành:** Các ghi chú, công việc và bộ học liệu của bạn đang hình thành trục liên kết mạnh giữa **Kỹ thuật Hệ thống (.NET / Web)**, **Trí tuệ Nhân tạo** và **Kỷ luật Phát triển Cá nhân**.\n" +
        $"2. **Khoảng trống Gợi mở:** Hãy gắn thêm các nhãn `#chung` giữa Ghi chú ý tưởng và Bộ thẻ AI Lab để tăng mật độ liên kết chéo cho các chủ đề đang nghiên cứu.\n" +
        $"3. **Đề xuất Hành động Tiếp theo:** Chọn cụm nút có nhiều liên kết nhất trên đồ thị để đúc kết thành một dự án thực tế hoặc một bản Commit mới trong **Life Git**!";
}
