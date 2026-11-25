using System.Text.Json;
using TuSpace.Web.Models;

namespace TuSpace.Web.Services;

public sealed class SpaceStore
{
    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web) { WriteIndented = true };
    private readonly SemaphoreSlim gate = new(1, 1);
    public string Root { get; }
    private string PathName => Path.Combine(Root, "space.json");
    public SpaceStore(IWebHostEnvironment env, IConfiguration config)
    {
        Root = Path.GetFullPath(config["Storage:Path"] ?? Path.Combine(env.ContentRootPath, "App_Data"));
        Directory.CreateDirectory(Root);
        Directory.CreateDirectory(Path.Combine(Root, "uploads"));
    }
    private async Task<SpaceData> Load() => File.Exists(PathName)
        ? JsonSerializer.Deserialize<SpaceData>(await File.ReadAllTextAsync(PathName), Json) ?? throw new InvalidDataException("Không đọc được dữ liệu.")
        : new();
    public async Task<SpaceData> Read()
    {
        await gate.WaitAsync();
        try { return await Load(); } finally { gate.Release(); }
    }
    public async Task<T> Update<T>(Func<SpaceData, T> change)
    {
        await gate.WaitAsync();
        try
        {
            var data = await Load();
            var result = change(data);
            var temporary = PathName + ".tmp";
            await File.WriteAllTextAsync(temporary, JsonSerializer.Serialize(data, Json));
            File.Move(temporary, PathName, true);
            return result;
        }
        finally { gate.Release(); }
    }
}
