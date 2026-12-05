using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
namespace TuInbox;
public class KnowledgeService {
 readonly JsonElement knowledge;
 public KnowledgeService(IWebHostEnvironment env){var deployed=Path.Combine(env.ContentRootPath,"App_Content","knowledge.json");var path=File.Exists(deployed)?deployed:Path.GetFullPath("../chatbot/knowledge.json",env.ContentRootPath);using var json=JsonDocument.Parse(File.ReadAllText(path));knowledge=json.RootElement.Clone();}
 public JsonElement Data()=>knowledge;
 public object Answer(string prompt){if(string.IsNullOrWhiteSpace(prompt)||prompt.Length>2000)throw new InboxFault("Câu hỏi cần từ 1 đến 2.000 ký tự.");var q=Normalize(prompt);var stop=new HashSet<string>("toi minh ban cho giup hay voi co la cua nay thi va nao nhung duoc muon can tim xem khong mot lam sao the nao".Split(' '));var tokens=q.Split(' ',StringSplitOptions.RemoveEmptyEntries).Where(x=>x.Length>1&&!stop.Contains(x)).ToHashSet();
  var ranked=knowledge.GetProperty("articles").EnumerateArray().Select(a=>{var title=a.GetProperty("title").ToString();var questions=a.GetProperty("questions").EnumerateArray().Select(x=>Normalize(x.ToString())).ToArray();var keywords=a.GetProperty("keywords").EnumerateArray().Select(x=>Normalize(x.ToString())).ToArray();var text=Normalize(title+" "+string.Join(' ',questions)+" "+string.Join(' ',keywords));var words=text.Split(' ').ToHashSet();var exact=questions.Contains(q);var phrase=keywords.Where(k=>k.Length>=4&&(" "+q+" ").Contains(" "+k+" ")).Sum(k=>k.Split(' ').Length*.35);var overlap=tokens.Count==0?0:(double)tokens.Count(words.Contains)/Math.Sqrt(tokens.Count*Math.Max(1,words.Count));return new{a,score=(exact?100:0)+phrase+overlap};}).Where(x=>x.score>.3).OrderByDescending(x=>x.score).ToList();
  if(ranked.Count==0)return new{answer="Mình chưa tìm thấy hướng dẫn phù hợp trong kiến thức Tú Space. Bạn có thể hỏi về Personal OS, Hội đồng AI, Bộ Não Số, Két AES-256, Life Git, Tú Drop, Phòng Chat, CV, Gemini, nhạc hoặc công việc. Chọn chế độ Gemini nếu muốn hỏi nội dung ngoài tài liệu ứng dụng.",sources=Array.Empty<object>(),mode="knowledge",protocolVersion=3};var best=ranked[0].a;return new{answer=best.GetProperty("content").ToString(),sources=new[]{new{title=best.GetProperty("title").ToString(),url=best.GetProperty("url").ToString()}},mode="knowledge",protocolVersion=3};
 }
 static string Normalize(string text){var chars=text.ToLowerInvariant().Normalize(NormalizationForm.FormD).Where(c=>CharUnicodeInfo.GetUnicodeCategory(c)!=UnicodeCategory.NonSpacingMark).ToArray();return Regex.Replace(new string(chars).Replace('đ','d'),"[^a-z0-9]+"," ").Trim();}
}
