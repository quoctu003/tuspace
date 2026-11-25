namespace TuSpace.Web.Models;

public sealed class SpaceData
{
    public int SchemaVersion { get; set; } = 1;
    public Profile Profile { get; set; } = new();
    public List<SpaceItem> Items { get; set; } = [];
}

public sealed class Profile
{
    public string Name { get; set; } = "Đỗ Quốc Tú";
    public string Headline { get; set; } = "Học AI. Hiểu dữ liệu. Khám phá chính mình.";
    public string Bio { get; set; } = "Tôi đang học về trí tuệ nhân tạo và khoa học dữ liệu. Đây là nơi tôi ghi lại những điều mình khám phá, những sản phẩm đang xây dựng và những góc nhìn đang dần thành hình.";
    public string Location { get; set; } = "Việt Nam";
    public string Email { get; set; } = "";
    public string Github { get; set; } = "https://github.com/quoctu003/Tu";
    public string AvatarUrl { get; set; } = "/art/avatar-tu-3d.jpg";
    public string AvatarRing { get; set; } = "dual";
    public string Social { get; set; } = "";
}

public sealed class SpaceItem
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string Kind { get; set; } = "task";
    public string Title { get; set; } = "";
    public string Text { get; set; } = "";
    public string Category { get; set; } = "";
    public string Status { get; set; } = "todo";
    public string Priority { get; set; } = "normal";
    public string Date { get; set; } = "";
    public string Time { get; set; } = "";
    public string EndTime { get; set; } = "";
    public string ProjectId { get; set; } = "";
    public string Url { get; set; } = "";
    public decimal Amount { get; set; }
    public string Direction { get; set; } = "expense";
    public int Progress { get; set; }
    public int Mood { get; set; } = 3;
    public decimal Water { get; set; }
    public decimal Sleep { get; set; }
    public int Steps { get; set; }
    public List<string> Checks { get; set; } = [];
    public bool Published { get; set; }
    public string FileId { get; set; } = "";
    public string FileName { get; set; } = "";
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public static class Rules
{
    public static readonly string[] Kinds = ["task", "schedule", "project", "goal", "note", "link", "document", "habit", "journal", "health", "finance", "budget"];
    public static bool SafeUrl(string? value) => string.IsNullOrEmpty(value) ||
        (Uri.TryCreate(value, UriKind.Absolute, out var u) && u.Scheme is "https" or "http" && string.IsNullOrEmpty(u.UserInfo));
    public static string? Validate(SpaceItem? i)
    {
        if (i is null || !Kinds.Contains(i.Kind)) return "Loại dữ liệu không hợp lệ.";
        if (string.IsNullOrWhiteSpace(i.Title) || i.Title.Length > 180) return "Tiêu đề cần từ 1–180 ký tự.";
        if (i.Text is null || i.Text.Length > 40000 || i.Category is null || i.Category.Length > 100) return "Nội dung quá dài hoặc thiếu trường dữ liệu.";
        if (!SafeUrl(i.Url)) return "Liên kết phải bắt đầu bằng https:// hoặc http://.";
        if (i.Date is null || (i.Date != "" && !DateOnly.TryParseExact(i.Date, "yyyy-MM-dd", out _))) return "Ngày không hợp lệ.";
        if (i.Kind is "schedule" or "finance" or "journal" or "health" or "budget" && i.Date == "") return "Vui lòng chọn ngày.";
        if (i.Time is null || i.EndTime is null || (i.Time != "" && !TimeOnly.TryParseExact(i.Time, "HH:mm", out _)) || (i.EndTime != "" && !TimeOnly.TryParseExact(i.EndTime, "HH:mm", out _))) return "Giờ không hợp lệ.";
        if (i.Kind == "schedule" && i.EndTime != "" && (i.Time == "" || string.CompareOrdinal(i.EndTime, i.Time) <= 0)) return "Giờ kết thúc phải sau giờ bắt đầu.";
        if (i.Amount < 0 || i.Amount > 1000000000000m || (i.Kind is "finance" or "budget" && i.Amount <= 0)) return "Số tiền phải lớn hơn 0 và không vượt 1.000 tỷ đồng.";
        if (i.Direction is not ("income" or "expense") || i.Status is not ("todo" or "doing" or "done") || i.Priority is not ("normal" or "high")) return "Trạng thái không hợp lệ.";
        if (i.Progress is < 0 or > 100 || i.Mood is < 1 or > 5 || i.Water is < 0 or > 20 || i.Sleep is < 0 or > 24 || i.Steps is < 0 or > 200000) return "Chỉ số nằm ngoài phạm vi cho phép.";
        if (i.Checks is null || i.Checks.Count > 5000 || i.Checks.Any(x => !DateOnly.TryParseExact(x, "yyyy-MM-dd", out _))) return "Dữ liệu thói quen không hợp lệ.";
        if (i.ProjectId is null || i.ProjectId.Length > 40) return "Dự án liên kết không hợp lệ.";
        return null;
    }
    public static string? Validate(Profile? p)
    {
        if (p is null || string.IsNullOrWhiteSpace(p.Name) || p.Name.Length > 80 || string.IsNullOrWhiteSpace(p.Headline) || p.Headline.Length > 180 || p.Bio is null || p.Bio.Length > 4000 || p.Location is null || p.Location.Length > 100) return "Kiểm tra tên, dòng giới thiệu và nội dung hồ sơ.";
        if (p.Email is null || p.Email.Length > 200 || (p.Email != "" && !System.Net.Mail.MailAddress.TryCreate(p.Email, out _))) return "Email không hợp lệ.";
        if (!SafeUrl(p.Github) || !SafeUrl(p.Social)) return "Đường dẫn hồ sơ cần bắt đầu bằng http:// hoặc https://.";
        if (p.AvatarUrl is not null && p.AvatarUrl.Length > 600000) return "Ảnh đại diện quá lớn.";
        return null;
    }
}
