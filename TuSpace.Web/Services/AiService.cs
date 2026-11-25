using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;

namespace TuSpace.Web.Services;

public sealed class AiService(HttpClient http, IConfiguration config)
{
    private string Key => config["AI:ApiKey"] ?? "";
    private string Model => config["AI:Model"] ?? "";
    private string Provider => config["AI:Provider"] ?? "Gemini";
    public bool Ready => !string.IsNullOrWhiteSpace(Key) && !string.IsNullOrWhiteSpace(Model) && Provider is "Gemini" or "OpenAI";
    public async Task<string> Ask(string prompt, string mode, CancellationToken ct)
    {
        var system = "Bạn là trợ lý học tập riêng của Tú, người đang học AI và khoa học dữ liệu. Trả lời bằng tiếng Việt rõ ràng. Khi giải bài: nêu dữ kiện, công thức, tính từng bước và kiểm tra kết quả. Không tự tạo dữ kiện. Nếu thiếu thông tin, hỏi lại. Không khẳng định đã đọc dữ liệu cá nhân khác vì bạn chỉ nhận câu hỏi hiện tại.";
        system += mode switch { "plan" => " Hãy đưa ra kế hoạch thực tế theo từng bước và mốc thời gian.", "quiz" => " Hãy tạo câu hỏi ôn tập kèm đáp án tách riêng.", "explain" => " Hãy giải thích dễ hiểu, có ví dụ cụ thể.", _ => "" };
        using var request = new HttpRequestMessage(HttpMethod.Post, Provider == "Gemini"
            ? $"https://generativelanguage.googleapis.com/v1beta/models/{Uri.EscapeDataString(Model)}:generateContent"
            : "https://api.openai.com/v1/chat/completions");
        object body;
        if (Provider == "Gemini")
        {
            request.Headers.Add("x-goog-api-key", Key);
            body = new { system_instruction = new { parts = new[] { new { text = system } } }, contents = new[] { new { role = "user", parts = new[] { new { text = prompt } } } } };
        }
        else
        {
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", Key);
            body = new { model = Model, messages = new[] { new { role = "system", content = system }, new { role = "user", content = prompt } } };
        }
        request.Content = new StringContent(JsonSerializer.Serialize(body), Encoding.UTF8, "application/json");
        using var response = await http.SendAsync(request, ct);
        response.EnsureSuccessStatusCode();
        using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync(ct));
        if (Provider == "Gemini")
        {
            if (!doc.RootElement.TryGetProperty("candidates", out var candidates) || candidates.GetArrayLength() == 0 || !candidates[0].TryGetProperty("content", out var content)) return "Dịch vụ chưa tạo được câu trả lời. Hãy thử diễn đạt lại câu hỏi.";
            return string.Join("\n", content.GetProperty("parts").EnumerateArray().Where(p => p.TryGetProperty("text", out _)).Select(p => p.GetProperty("text").GetString()));
        }
        return doc.RootElement.GetProperty("choices")[0].GetProperty("message").GetProperty("content").GetString() ?? "Chưa có câu trả lời.";
    }
}
