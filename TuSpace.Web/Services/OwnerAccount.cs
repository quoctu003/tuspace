using System.Security.Cryptography;
using System.Text.Json;

namespace TuSpace.Web.Services;

public sealed record OwnerCredential(string Username, string Salt, string Hash, string Stamp);
public sealed class OwnerAccount(SpaceStore store)
{
    private string FileName => Path.Combine(store.Root, "owner.json");
    public bool Exists => File.Exists(FileName);
    public OwnerCredential? Read() => Exists ? JsonSerializer.Deserialize<OwnerCredential>(File.ReadAllText(FileName)) : null;
    public bool Verify(string username, string password)
    {
        var c = Read();
        if (c == null || password.Length > 1024) return false;
        var hash = Rfc2898DeriveBytes.Pbkdf2(password, Convert.FromBase64String(c.Salt), 210000, HashAlgorithmName.SHA512, 64);
        return CryptographicOperations.FixedTimeEquals(hash, Convert.FromBase64String(c.Hash)) && string.Equals(c.Username, username, StringComparison.Ordinal);
    }
    public void Save(string username, string password)
    {
        if (username.Length is < 3 or > 60 || password.Length is < 12 or > 1024) throw new ArgumentException("Tên đăng nhập 3–60 ký tự, mật khẩu từ 12 ký tự.");
        var salt = RandomNumberGenerator.GetBytes(32);
        var hash = Rfc2898DeriveBytes.Pbkdf2(password, salt, 210000, HashAlgorithmName.SHA512, 64);
        var c = new OwnerCredential(username, Convert.ToBase64String(salt), Convert.ToBase64String(hash), Guid.NewGuid().ToString("N"));
        File.WriteAllText(FileName + ".tmp", JsonSerializer.Serialize(c));
        File.Move(FileName + ".tmp", FileName, true);
    }
    public void Setup()
    {
        Console.WriteLine("TU SPACE — Thiết lập tài khoản chủ sở hữu");
        if (Exists) { Console.Write("Gõ RESET để đặt lại tài khoản (phiên đăng nhập cũ sẽ bị hủy): "); if (Console.ReadLine() != "RESET") return; }
        Console.Write("Tên đăng nhập (3–60 ký tự): "); var user = Console.ReadLine()?.Trim() ?? "";
        Console.Write("Mật khẩu (tối thiểu 12 ký tự): "); var password = Secret();
        Console.Write("Nhập lại mật khẩu: "); var confirm = Secret();
        if (password != confirm) throw new ArgumentException("Hai mật khẩu không khớp.");
        Save(user, password);
        Console.WriteLine("Đã tạo tài khoản. Chạy ứng dụng và vào /Login.");
    }
    private static string Secret()
    {
        if (Console.IsInputRedirected) return Console.ReadLine() ?? "";
        var value = "";
        while (true) { var k = Console.ReadKey(true); if (k.Key == ConsoleKey.Enter) break; if (k.Key == ConsoleKey.Backspace) { if(value.Length > 0) value = value[..^1]; } else if (!char.IsControl(k.KeyChar)) value += k.KeyChar; }
        Console.WriteLine(); return value;
    }
}
