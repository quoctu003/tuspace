import {applySiteSettings} from './site-appearance.js';
import {initPublicAiWidget} from './public-ai-widget.js?v=3d70';
import {resolveEventTheme} from './portfolio-motion.js?v=3d70';
import {renderQrSvg} from './qr-svg.js';
try{initPublicAiWidget();}catch{}
fetch('/api/public/settings').then(r=>r.ok?r.json():{}).then(applySiteSettings).catch(()=>{});
fetch('/api/session',{headers:{Accept:'application/json'}}).then(r=>r.ok?r.json():null).then(s=>{
 if(!s?.user)return;
 const loginLink=document.querySelector('[data-cv-login]'),logoutBtn=document.querySelector('[data-cv-logout]');
 if(loginLink){loginLink.textContent='Không gian';loginLink.href='app.html';}
 if(logoutBtn){logoutBtn.hidden=false;logoutBtn.addEventListener('click',async()=>{logoutBtn.disabled=true;try{await fetch('/api/logout',{method:'POST',headers:{'X-CSRF-TOKEN':s.csrf||''}});}catch{}logoutBtn.hidden=true;if(loginLink){loginLink.textContent='Đăng nhập';loginLink.href='app.html?auth=login';}logoutBtn.disabled=false;try{window.dispatchEvent(new CustomEvent('tuspace:auth-changed'));}catch{}});}
}).catch(()=>{});
const defaultProfile={name:'Đỗ Quốc Tú',headline:'Một góc nhỏ. Những ý tưởng không giới hạn.',bio:'Đây là nơi mình lưu lại những điều đang học, những ý tưởng đang xây và chia sẻ các công cụ giúp mỗi ngày nhẹ nhàng hơn.',location:'',email:'',github:'',linkedIn:'',photo:'',education:'',experience:'',skills:'',projects:''};
const applyTheme=()=>{let dark=true;try{dark=localStorage.getItem('tuspace-theme')!=='light';}catch{}document.body.classList.toggle('dark',dark);document.body.classList.toggle('light',!dark);const btn=document.querySelector('[data-theme-toggle]');if(btn)btn.textContent=dark?'☀':'☾';};
applyTheme();
document.querySelector('[data-theme-toggle]')?.addEventListener('click',()=>{const next=!document.body.classList.contains('dark');try{localStorage.setItem('tuspace-theme',next?'dark':'light');}catch{}applyTheme();});
let resolvedProfile=null;
const node=(tag,text,cls)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el;};
const put=(selector,value)=>{const el=document.querySelector(selector);if(el)el.textContent=value||'';};
function safeHref(url,allowLocal=false){if(typeof url!=='string'||!url)return '';try{if(url.startsWith('mailto:'))return url;const u=new URL(url,location.href);if(u.username||u.password)return '';if(u.protocol==='https:'||(allowLocal&&u.origin===location.origin&&url.startsWith('/')&&!url.startsWith('//')&&!url.includes('\\')))return u.href;}catch{}return '';}
function link(selector,url){const el=document.querySelector(selector);if(!el)return;const href=safeHref(url,false);el.hidden=!href;if(href)el.href=href;}
const fixCp437=s=>{if(typeof s!=='string'||!/[\u2500-\u257f]/.test(s))return s;const m={'\u00c9':144,'\u00e6':145,'\u00f9':151,'\u2557':187,'\u251c':195,'\u2500':196,'\u2551':186,'\u00df':225,'\u2563':185,'\u255a':200,'\u2554':201,'\u2569':202,'\u2566':203,'\u2560':204,'\u2550':205,'\u256c':206,'\u255d':188,'\u2510':191,'\u2514':192,'\u2534':193,'\u252c':194,'\u2502':179,'\u2524':180,'\u2518':217,'\u250c':218};try{const b=new Uint8Array([...s].map(c=>{const k=c.charCodeAt(0);if(k<128)return k;if(m[c]!==undefined)return m[c];throw 0;}));return new TextDecoder('utf-8',{fatal:true}).decode(b);}catch{return s;}};
try{
 const response=await fetch('/api/public/profile');
 const profile=response.ok&&response.headers.get('content-type')?.includes('application/json')?await response.json():null;
 if(!profile)throw new Error('Không tải được hồ sơ từ máy chủ.');
 const p={...defaultProfile,...profile,name:fixCp437(profile.name||defaultProfile.name),headline:fixCp437(profile.headline||defaultProfile.headline),bio:fixCp437(profile.bio||defaultProfile.bio)};
 resolvedProfile=p;
 document.documentElement.dataset.eventTheme=resolveEventTheme(p.eventTheme);
 if(p.defaultSeason)document.documentElement.dataset.season=p.defaultSeason;
 put('[data-profile-name]',p.name);put('[data-profile-headline]',p.headline);put('[data-profile-bio]',p.bio);put('[data-profile-location]',p.location);
 document.title=p.name+' · Hồ sơ CV';
 document.querySelectorAll('[data-profile-name-all]').forEach(el=>el.textContent=p.name);
 for(const key of ['education','experience','skills','projects']){
  const section=document.querySelector('[data-profile-section="'+key+'"]'),valEl=document.querySelector('[data-profile-value="'+key+'"]');
  if(valEl){valEl.textContent=p[key]||'';valEl.hidden=!p[key];}
  if(section)section.hidden=!p[key];
 }
 const photo=document.querySelector('[data-profile-photo]');
 if(photo&&/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(p.photo)){photo.src=p.photo;photo.hidden=false;}
 link('[data-profile-email]',p.email?'mailto:'+p.email:'');link('[data-profile-github]',p.github);link('[data-profile-linkedin]',p.linkedIn);
 link('[data-profile-tiktok]',p.tikTok);link('[data-profile-instagram]',p.instagram);link('[data-profile-facebook]',p.facebook);
}catch{ /* Public pages remain readable if the profile service is temporarily unavailable. */ }
document.querySelector('[data-print-cv]')?.addEventListener('click',()=>window.print());
const name=document.querySelector('[data-profile-name]')?.textContent||'Đỗ Quốc Tú';
document.querySelectorAll('[data-profile-initials]').forEach(el=>el.textContent=name.trim().split(/\s+/).slice(-2).map(x=>x[0]).join('').toUpperCase());
document.querySelectorAll('[data-current-year]').forEach(el=>el.textContent=String(new Date().getFullYear()));

if(resolvedProfile){
 const p=resolvedProfile;
 // 1. Structured CV Bento Skill Groups
 const sgWrap=document.querySelector('[data-cv-skill-groups]');
 if(sgWrap){
  sgWrap.replaceChildren();
  for(const g of p.skillGroups||[]){
   const card=node('article',null,'cv-bento-card');
   card.append(node('h3',g.title));
   const pills=node('div',null,'cv-pills');
   for(const it of g.items||[]){if(it?.name)pills.append(node('span',it.name+(it.level!=null?' · '+it.level+'%':''),'cv-pill'));}
   card.append(pills);sgWrap.append(card);
  }
  const sec=document.querySelector('[data-profile-section="skills"]');
  if(sec)sec.hidden=!p.skills&&!sgWrap.childElementCount;
 }
 // 2. Structured CV Featured Projects
 const prWrap=document.querySelector('[data-cv-projects]');
 if(prWrap){
  prWrap.replaceChildren();
  for(const pr of p.featuredProjects||[]){
   const card=node('article',null,'cv-proj-card');
   const head=node('div',null,'cv-proj-head');
   head.append(node('h3',pr.title));
   if(pr.category)head.append(node('span',pr.category,'cv-badge'));
   card.append(head);
   if(pr.description)card.append(node('p',pr.description));
   const tags=node('div',null,'cv-pills');
   (pr.tags||'').split(/[,;\n]/).map(s=>s.trim()).filter(Boolean).forEach(t=>tags.append(node('span',t,'cv-pill')));
   if(tags.childElementCount)card.append(tags);
   const href=safeHref(pr.url,true),srcHref=pr.sourceUrl&&pr.sourceUrl!==pr.url?safeHref(pr.sourceUrl,false):'';
   if(href||srcHref){
    const links=node('div',null,'cv-proj-links');
    if(href){const a=node('a',pr.url.replace(/^https?:\/\/(www\.)?/i,'').replace(/^\//,'tuspace/').replace(/\/+$/,'')+' ↗','cv-proj-link');a.href=href;a.target='_blank';a.rel='noopener noreferrer';links.append(a);}
    if(srcHref){const s=node('a',pr.sourceUrl.replace(/^https?:\/\/(www\.)?/i,'').replace(/\/+$/,'')+' ↗','cv-proj-link');s.href=srcHref;s.target='_blank';s.rel='noopener noreferrer';links.append(s);}
    card.append(links);
   }
   prWrap.append(card);
  }
  const sec=document.querySelector('[data-profile-section="projects"]');
  if(sec)sec.hidden=!p.projects&&!prWrap.childElementCount;
 }
 // 3. Structured CV Milestones
 const msWrap=document.querySelector('[data-cv-milestones]');
 if(msWrap){
  msWrap.replaceChildren();
  for(const ms of p.milestones||[]){
   const row=node('article',null,'cv-ms-row');
   if(ms.period)row.append(node('time',ms.period,'cv-ms-time'));
   const body=node('div',null,'cv-ms-body');
   body.append(node('h3',ms.title));
   if(ms.description)body.append(node('p',ms.description));
   row.append(body);msWrap.append(row);
  }
  const sec=document.querySelector('[data-profile-section="experience"]');
  if(sec)sec.hidden=!p.experience&&!msWrap.childElementCount;
 }
}

// 4. Executive CV 1-Click vCard (.VCF) Contact Download & Vector QR Digital Business Card Modal
document.querySelector('[data-cv-vcard]')?.addEventListener('click',()=>{
 const p=resolvedProfile||defaultProfile;
 const fullName=(p.name||document.querySelector('[data-profile-name]')?.textContent||'Đỗ Quốc Tú').trim();
 const headline=(p.headline||document.querySelector('[data-profile-headline]')?.textContent||'Full-Stack Software, AI & Web3 Developer').trim();
 const siteUrl=location.origin.startsWith('http')?location.origin+'/':'https://tuspace.onrender.com/';
 const lines=['BEGIN:VCARD','VERSION:3.0','FN:'+fullName,'N:'+fullName+';;;;','TITLE:'+headline,'ORG:Tú Space','URL:'+siteUrl];
 if(p.email)lines.push('EMAIL;TYPE=INTERNET:'+p.email);
 if(p.github)lines.push('X-SOCIALPROFILE;TYPE=github:'+p.github);
 lines.push('END:VCARD');
 const u=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/vcard;charset=utf-8'}));
 const a=document.createElement('a');a.href=u;a.download='Do-Quoc-Tu-CV.vcf';document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(u),1500);
});

document.querySelector('[data-cv-qr]')?.addEventListener('click',()=>{
 let dlg=document.getElementById('cv-qr-modal');
 const shareUrl=location.href.startsWith('http')?location.href:'https://tuspace.onrender.com/cv.html';
 const p=resolvedProfile||defaultProfile;
 if(!dlg){
  dlg=document.createElement('div');
  dlg.id='cv-qr-modal';
  dlg.className='cv-qr-overlay';
  dlg.setAttribute('role','dialog');
  dlg.setAttribute('aria-modal','true');
  dlg.setAttribute('aria-label','Mã QR Hồ sơ CV');
  document.body.append(dlg);
  dlg.addEventListener('click',e=>{
   if(e.target===dlg||e.target.closest('[data-cv-qr-close]'))dlg.hidden=true;
   const cp=e.target.closest('[data-cv-qr-copy]');
   if(cp){
    navigator.clipboard?.writeText(shareUrl).catch(()=>{});
    cp.textContent='✓ Đã chép link CV';
    setTimeout(()=>{cp.textContent='Sao chép link CV';},1500);
   }
  });
 }
 const escCv=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 dlg.innerHTML=`<div class="cv-qr-card">
  <button type="button" class="cv-qr-close" data-cv-qr-close aria-label="Đóng">×</button>
  <span class="eyebrow">DANH THIẾP SỐ · TÚ SPACE</span>
  <h3>${escCv(p.name||'Đỗ Quốc Tú')}</h3>
  <p>${escCv(p.headline||'Full-Stack Software, AI & Web3 Developer')}</p>
  <div class="cv-qr-frame">${renderQrSvg(shareUrl,{fg:'#0b132b',bg:'#ffffff',quiet:3})}</div>
  <small>Quét mã bằng Camera điện thoại để mở trực tiếp Hồ sơ CV</small>
  <div class="cv-qr-actions">
   <button type="button" class="btn primary small" data-cv-qr-copy>Sao chép link CV</button>
   <button type="button" class="btn outline small" data-cv-qr-close>Đóng</button>
  </div>
 </div>`;
 dlg.hidden=false;
});
