using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.AspNetCore.RateLimiting;
using TuSpace.Web.Services;
namespace TuSpace.Web.Pages;
[EnableRateLimiting("login")]
public sealed class LoginModel(OwnerAccount owner) : PageModel
{
    [BindProperty] public string Username { get; set; } = "";
    [BindProperty] public string Password { get; set; } = "";
    public bool HasOwner => owner.Exists;
    public IActionResult OnGet() => User.Identity?.IsAuthenticated == true ? RedirectToPage("/Space") : Page();
    public async Task<IActionResult> OnPostAsync(string? returnUrl)
    {
        if (!ModelState.IsValid || !owner.Verify(Username ?? "", Password ?? ""))
        { ModelState.Clear(); ModelState.AddModelError("", "Tên đăng nhập hoặc mật khẩu chưa đúng."); Password = ""; return Page(); }
        var credential = owner.Read()!;
        var identity = new ClaimsIdentity(new[] { new Claim(ClaimTypes.Name, credential.Username), new Claim("stamp", credential.Stamp) }, CookieAuthenticationDefaults.AuthenticationScheme);
        await HttpContext.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme, new ClaimsPrincipal(identity));
        return LocalRedirect(Url.IsLocalUrl(returnUrl) ? returnUrl! : "/Space");
    }
}
