using System.Text.Json;

namespace TuInbox;

// Public appearance and access preferences. Credentials never belong in this object.
public class WebsiteSettings
{
    public string ProductName { get; set; } = "Tú Space";
    public bool RegistrationOpen { get; set; } = true;
    public string AccentTheme { get; set; } = "cyan";
    public string MotionQuality { get; set; } = "auto";
    public string Announcement { get; set; } = "";

    public static WebsiteSettings Parse(JsonElement input)
    {
        if (input.ValueKind != JsonValueKind.Object) throw new InboxFault("Cài đặt không hợp lệ.");
        string Text(string key, int min, int max)
        {
            if (!input.TryGetProperty(key, out var v) || v.ValueKind != JsonValueKind.String)
                throw new InboxFault("Thiếu cài đặt: " + key);
            var value = v.GetString()!.Trim();
            if (value.Length < min || value.Length > max || value.Any(char.IsControl))
                throw new InboxFault($"{key} cần từ {min} đến {max} ký tự, không chứa ký tự điều khiển.");
            return value;
        }
        if (!input.TryGetProperty("registrationOpen", out var open) || open.ValueKind is not (JsonValueKind.True or JsonValueKind.False))
            throw new InboxFault("Chọn trạng thái đăng ký.");
        var settings = new WebsiteSettings
        {
            ProductName = Text("productName", 1, 60),
            RegistrationOpen = open.GetBoolean(),
            AccentTheme = Text("accentTheme", 1, 20),
            MotionQuality = Text("motionQuality", 1, 20),
            Announcement = Text("announcement", 0, 300)
        };
        if (!new[] { "cyan", "violet", "emerald" }.Contains(settings.AccentTheme)) throw new InboxFault("Màu giao diện không được hỗ trợ.");
        if (!new[] { "auto", "light" }.Contains(settings.MotionQuality)) throw new InboxFault("Chất lượng hiệu ứng không hợp lệ.");
        return settings;
    }
}
