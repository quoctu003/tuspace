namespace TuInbox;
public static class ProfileValidation
{
 public static void Validate(PublicProfile profile)
 {
  profile.MotionEnabled=true; // Background motion is automatic; the owner only chooses the palette.
  static void Text(string? text,int max){if(text==null||text.Length>max)throw new InboxFault("Nội dung hồ sơ thiếu hoặc quá dài.");}
  Text(profile.Roles,1000);Text(profile.Languages,300);
  if(string.IsNullOrWhiteSpace(profile.EventTheme))profile.EventTheme="default";
  if(!new[]{"default","noel","tet","trungthu","halloween","auto"}.Contains(profile.EventTheme))throw new InboxFault("Giao diện sự kiện không hợp lệ.");
  if(!new[]{"xuan","ha","thu","dong"}.Contains(profile.DefaultSeason))throw new InboxFault("Mùa mặc định không hợp lệ.");
  if(profile.FeaturedProjects==null||profile.SkillGroups==null||profile.Milestones==null||profile.FeaturedProjects.Count>30||profile.SkillGroups.Count>12||profile.Milestones.Count>40)throw new InboxFault("Số mục hồ sơ vượt giới hạn.");
  foreach(var p in profile.FeaturedProjects){if(p==null)throw new InboxFault("Dự án không hợp lệ.");Text(p.Title,150);Text(p.Category,60);Text(p.Description,4000);Text(p.Tags,500);if(string.IsNullOrWhiteSpace(p.Title))throw new InboxFault("Dự án cần tiêu đề.");Link(p.Url,true);Link(p.SourceUrl,false);}
  foreach(var group in profile.SkillGroups){if(group==null||group.Items==null||group.Items.Count>30)throw new InboxFault("Nhóm kỹ năng không hợp lệ.");Text(group.Title,100);foreach(var skill in group.Items){if(skill==null)throw new InboxFault("Kỹ năng không hợp lệ.");Text(skill.Name,100);if(skill.Level is <0 or >100)throw new InboxFault("Mức kỹ năng phải từ 0 đến 100.");}}
  foreach(var item in profile.Milestones){if(item==null)throw new InboxFault("Mốc hành trình không hợp lệ.");Text(item.Period,80);Text(item.Title,150);Text(item.Description,4000);}
 }
 static void Link(string? value,bool local){if(value==null||value.Length>2000)throw new InboxFault("Liên kết quá dài.");if(value=="")return;if(local&&value.StartsWith('/')&&!value.StartsWith("//")&&!value.Contains('\\')&&!value.Any(char.IsControl))return;if(!Uri.TryCreate(value,UriKind.Absolute,out var url)||url.Scheme!="https"||url.UserInfo!="")throw new InboxFault("Liên kết cần dùng HTTPS hoặc đường dẫn nội bộ hợp lệ.");}
}
