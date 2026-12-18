import {applySiteSettings} from './site-appearance.js';
import {startMotion} from './portfolio-motion.js?v=3d71';
import {applyEventTheme} from './event-themes.js?v=3d71';
import {startFx} from './portfolio-fx.js?v=3d71';
import {initRoyalDeck} from './royal-deck.js?v=3d71';
import {initPublicAiWidget} from './public-ai-widget.js?v=3d71';
import {initVisitorToolkit} from './visitor-toolkit.js?v=3d71';
import {initCommandPalette,setCommandPaletteAdmin,downloadCreatorVCard} from './command-palette.js?v=3d71';
import {createSiteObservatory} from './site-observatory.js?v=3d71';
import {createProjectLab} from './project-lab.js?v=3d71';
let latestProfile={};
let observatory=null,projectLab=null;
// Start before any profile/settings request: slow or unavailable APIs cannot hold the scene still.
try{if(!startMotion())document.body.classList.add('motion-paused');}catch{document.body.classList.add('motion-paused');}
try{startFx();}catch{}
try{initRoyalDeck();}catch{}
try{initPublicAiWidget();}catch{}
try{initVisitorToolkit();}catch{}
try{initCommandPalette(()=>latestProfile);}catch{}
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const put=(selector,text)=>all(selector).forEach(el=>el.textContent=text||'');
const node=(tag,text,cls)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el;};
function safeLink(value,local=false){try{if(typeof value!=='string'||!value)return null;const url=new URL(value,location.href);if(url.username||url.password)return null;if(url.protocol==='https:'||local&&url.origin===location.origin&&value.startsWith('/')&&!value.startsWith('//')&&!value.includes('\\'))return url.href;}catch{}return null;}
function link(selector,value,local=false,fallback=''){all(selector).forEach(el=>{const url=safeLink(value,local)||(fallback?safeLink(fallback,false):null);el.hidden=!url;if(url)el.href=url;});}
async function request(path,options){const response=await fetch(path,{headers:{Accept:'application/json',...(options?.headers||{})},...options});let result;try{result=await response.json();}catch{throw new Error('Website chưa kết nối được máy chủ. Hãy tải lại hoặc thử sau.');}if(!response.ok)throw new Error(result.error||'Chưa xử lý được yêu cầu.');return result;}

const I18N={
 vi:{
  navHome:'Trang chủ',navAbout:'Giới thiệu',navSkills:'Kỹ năng',navProjects:'Dự án',navJourney:'Hành trình',navContact:'Mạng xã hội',navToolkit:'Tiện ích',navResume:'CV',navLogin:'Đăng nhập',navRegister:'Đăng ký',navLogout:'Đăng xuất',navMySpace:'Không gian của tôi',navInbox:'Phòng Chat & Tiện ích',
  heroHi:'Xin chào, mình là',heroBtnProjects:'Khám phá dự án',heroBtnCv:'CV ↗',heroBtnSocial:'Kết nối mạng xã hội',heroBtnWorkspace:'Đăng nhập không gian',heroBtnWorkspaceOpen:'Không gian làm việc',wsGateLocked:'🔒 Đăng nhập',wsGateOpen:'✓ Đã mở',
  deckKicker:'07 · SẢNH GIẢI TRÍ 3D',deckTitle:'Bộ Bài Bí Ẩn & Xúc Xắc 3D',deckSub:'Lật một lá bài bất kỳ hoặc chạm tung viên xúc xắc 3D để mở thử thách bí mật.',
  deckPlayBtn:'♠ Mở Bàn Bài',deckFlipBtn:'↺ Lật Bộ Bài',diceReady:'Chạm xúc xắc để tung lên!',diceRollBtn:'🎲 Tung Xúc Xắc',
   cardMystery1:'Ẩn Số I',cardMystery2:'Ẩn Số II',cardMystery3:'Ẩn Số III',cardMystery4:'Ẩn Số IV',cardMystery5:'Ẩn Số V',cardMystery6:'Ẩn Số VI',cardRevealBtn:'Mở lá bài',
   cardBadge1:'LÁ BÀI · I',cardBadge2:'LÁ BÀI · II',cardBadge3:'LÁ BÀI · III',cardBadge4:'LÁ BÀI · IV',cardBadge5:'LÁ BÀI · V',cardBadge6:'LÁ BÀI · VI',
   aboutKicker:'01 · HỒ SƠ CÁ NHÂN',aboutTitle:'Giới thiệu & Định hướng',aboutSub:'Một góc nhìn trọn vẹn về con người, định hướng công nghệ và những giá trị mình theo đuổi.',
   val1Title:'Tư duy Sản phẩm Thực tế',val1Desc:'Ưu tiên giải pháp giải quyết nhu cầu thật, vận hành ổn định mỗi ngày.',
   val2Title:'Thẩm mỹ 3D & Tốc độ',val2Desc:'Giao diện sống động, sắc nét nhưng tối ưu nhẹ mượt trên mọi thiết bị.',
   statProjects:'Dự án tiêu biểu',statSkills:'Kỹ năng & công nghệ',statMilestones:'Dấu mốc hành trình',
   factName:'Họ tên',factHeadline:'Định hướng',factLocation:'Địa điểm',factLang:'Ngôn ngữ',factStatus:'Trạng thái',factStatusVal:'Sẵn sàng kết nối & hợp tác',btnFullCv:'CV ↗',btnSaveVcard:'Lưu danh bạ',btnDigitalTwin:'✦ Hỏi AI Tú (VI/EN)',
   skillsKicker:'02 · NĂNG LỰC CỐT LÕI',skillsTitle:'Kỹ năng & Công nghệ',skillsSub:'Những ngôn ngữ, nền tảng và công cụ mình sử dụng để tạo ra sản phẩm thực tế.',
   projectsKicker:'03 · SẢN PHẨM TIÊU BIỂU',projectsTitle:'Dự án nổi bật',projectsSub:'Chạm vào dự án để chạy thử trực tiếp, xem kiến trúc hệ thống, luồng dữ liệu & kết quả thực tế.',
   obsKicker:'04 · VẬN HÀNH & PHÁT HÀNH',obsTitle:'Trạng Thái Dự Án & Nhật Ký Cập Nhật',obsSub:'Kiểm tra tình trạng hoạt động thực tế của từng dự án, mở phòng chạy thử trực tiếp và theo dõi lịch sử nâng cấp website.',
   journeyKicker:'05 · HÀNH TRÌNH & KINH NGHIỆM',journeyTitle:'Dấu ấn phát triển',journeySub:'Các cột mốc học tập, nghiên cứu và xây dựng sản phẩm đáng nhớ.',eduTitle:'Học vấn',expTitle:'Kinh nghiệm',
   wsKicker:'06 · KHÔNG GIAN CÁ NHÂN',wsTitle:'Tiện ích & Không gian làm việc',wsSub:'Đăng nhập để dùng trọn bộ công cụ học tập, công việc và bảo mật cá nhân.',
   wsLoungeTitle:'Phòng chat',wsLoungeDesc:'Trò chuyện chung, nhắn riêng 1-1 và gửi đoạn code nhanh.',
   wsAiLabTitle:'AI Lab',wsAiLabDesc:'Tạo Flashcard 3D, phản biện 4 góc nhìn, luyện phỏng vấn & soát code.',
   wsBrainTitle:'Bộ não số',wsBrainDesc:'Liên kết ghi chú thành sơ đồ trực quan và tổng hợp ý chính.',
   wsLifeOsTitle:'Life OS',wsLifeOsDesc:'Theo dõi cột mốc phát triển, cấp độ RPG và dự phóng tài chính.',
   wsVaultTitle:'Két mật AES-256',wsVaultDesc:'Mã hóa đầu-cuối nhật ký và thông tin nhạy cảm bằng mật khẩu riêng.',
   wsDropTitle:'Tú Drop',wsDropDesc:'Chuyển ảnh gốc, tệp và văn bản giữa các thiết bị qua PIN 6 số.',
   wsStudioTitle:'Bảng trắng & Code',wsStudioDesc:'Vẽ sơ đồ xuất ảnh PNG và thử giao diện HTML/CSS trực tiếp.',
   wsConnectTitle:'Lịch hẹn & Lưu bút',wsConnectDesc:'Đặt hẹn xuất tệp lịch .ICS và viết lời nhắn kỷ niệm.',
   wsToolsTitle:'Công cụ nhanh',wsToolsDesc:'VietQR ngân hàng, đóng dấu ảnh bảo vệ, đổi tiền tệ, mật khẩu & Dev Studio.',
   contactKicker:'08 · KẾT NỐI',contactTitle:'Mạng xã hội cá nhân',
   footerTop:'↑ Lên đầu trang',footerCv:'CV',footerWs:'Không gian làm việc',modalOpen:'Mở dự án',modalSource:'Mã nguồn',modalCopyLink:'Sao chép link',modalCopied:'✓ Đã chép link',allCat:'Tất cả',viewDetail:'▶ Chạy thử & Kiến trúc ↗'
  },
  en:{
   navHome:'Home',navAbout:'About',navSkills:'Expertise',navProjects:'Projects',navJourney:'Journey',navContact:'Connect',navToolkit:'Quick Tools',navResume:'CV',navLogin:'Sign In',navRegister:'Sign Up',navLogout:'Sign Out',navMySpace:'My Workspace',navInbox:'Lounge & Hub',
   heroHi:'Hello, I am',heroBtnProjects:'Explore Projects',heroBtnCv:'CV ↗',heroBtnSocial:'Connect',heroBtnWorkspace:'Sign In to Workspace',heroBtnWorkspaceOpen:'Workspace',wsGateLocked:'🔒 Sign in',wsGateOpen:'✓ Unlocked',
   deckKicker:'07 · 3D ROYAL ARCADE',deckTitle:'Mystery Royal Deck & 3D Destiny Dice',deckSub:'Flip any collector card or toss the 3D die to unlock a hidden mini-game.',
   deckPlayBtn:'♠ Royal Cards',deckFlipBtn:'↺ Flip Deck',diceReady:'Tap the die to toss!',diceRollBtn:'🎲 Toss 3D Die',
   cardMystery1:'Arcana I',cardMystery2:'Arcana II',cardMystery3:'Arcana III',cardMystery4:'Arcana IV',cardMystery5:'Arcana V',cardMystery6:'Arcana VI',cardRevealBtn:'Reveal Card',
   cardBadge1:'CARD · I',cardBadge2:'CARD · II',cardBadge3:'CARD · III',cardBadge4:'CARD · IV',cardBadge5:'CARD · V',cardBadge6:'CARD · VI',
   aboutKicker:'01 · PERSONAL PROFILE',aboutTitle:'About & Vision',aboutSub:'A complete view of who I am, what I build, and the engineering standards I care about.',
   val1Title:'Product-First Mindset',val1Desc:'Crafting practical software built for real daily workflows and reliability.',
   val2Title:'3D Aesthetics & Speed',val2Desc:'Immersive spatial visuals engineered to run silky-smooth on every device.',
   statProjects:'Featured Projects',statSkills:'Skills & Tech',statMilestones:'Milestones',
   factName:'Full Name',factHeadline:'Focus',factLocation:'Location',factLang:'Languages',factStatus:'Availability',factStatusVal:'Open to connect & collaborate',btnFullCv:'CV ↗',btnSaveVcard:'Save Contact',btnDigitalTwin:'✦ Ask AI Twin (VI/EN)',
   skillsKicker:'02 · CORE EXPERTISE',skillsTitle:'Skills & Technologies',skillsSub:'Languages, frameworks, and tools powering real-world applications.',
   projectsKicker:'03 · SELECTED WORK',projectsTitle:'Featured Projects',projectsSub:'Click any project to run its live sandbox, explore system architecture, data flow & real benchmarks.',
   obsKicker:'04 · LIVE STATUS & RELEASES',obsTitle:'Project Health & Website Changelog',obsSub:'Track live operational health of every project, launch interactive sandboxes, and browse the release changelog.',
   journeyKicker:'05 · TIMELINE & EXPERIENCE',journeyTitle:'Journey & Milestones',journeySub:'Key learning, research, and product-building milestones along the way.',eduTitle:'Education',expTitle:'Experience',
   wsKicker:'06 · WORKSPACE',wsTitle:'Personal Workspace & Tools',wsSub:'Sign in to access study tools, personal productivity, and encrypted notes.',
   wsLoungeTitle:'Live Lounge',wsLoungeDesc:'Community channels, 1-on-1 direct chat, and quick code sharing.',
   wsAiLabTitle:'AI Lab',wsAiLabDesc:'3D flashcards, 4-angle analysis, mock interviews & code review.',
   wsBrainTitle:'Digital Brain',wsBrainDesc:'Visual note graph with automatic topic links and summaries.',
   wsLifeOsTitle:'Life OS',wsLifeOsDesc:'Milestone commits, RPG progress, and 10-year financial projection.',
   wsVaultTitle:'AES-256 Vault',wsVaultDesc:'Client-side encrypted diary and private notes protected by passphrase.',
   wsDropTitle:'Tú Drop',wsDropDesc:'Send original photos, files, and snippets across devices via 6-digit PIN.',
   wsStudioTitle:'Whiteboard & Code',wsStudioDesc:'Draw diagrams with PNG export and preview HTML/CSS live.',
   wsConnectTitle:'Booking & Guestbook',wsConnectDesc:'Book meetings with .ICS export and leave a guestbook card.',
   wsToolsTitle:'Quick Tools',wsToolsDesc:'Bank VietQR, ID photo watermark, currency/world clock, passwords & Dev Studio.',
   contactKicker:'08 · CONNECT',contactTitle:'Personal Socials',
   footerTop:'↑ Back to Top',footerCv:'CV',footerWs:'Workspace',modalOpen:'Open Project',modalSource:'Source Code',modalCopyLink:'Copy Link',modalCopied:'✓ Link Copied',allCat:'All',viewDetail:'▶ Live Demo & Architecture ↗'
  }
 };
const EN_PROFILE_COPY={
 bio:'I focus on engineering high-impact software with real technical depth — from 3D Deep Learning models for brain MRI segmentation and decentralized Blockchain smart contracts to an AI-powered spatial Personal OS.',
 roles:['Full-Stack Software, AI & Web3 Developer','3D Deep Learning (3D U-Net) & Generative AI','ASP.NET Core 10 Systems & 3D Web Graphics','Solidity Smart Contracts & Web3 DApps'],
 education:'Major in Data Science, Artificial Intelligence & Software Engineering\nCore focus: 3D Medical Computer Vision (Deep Learning MRI), Blockchain & Smart Contracts (EVM/Solidity), and Modern Full-Stack Architecture (.NET 10 / FastAPI / React).',
 experience:'• Full-Stack & Real-Time Systems: Architecting web platforms with ASP.NET Core 10, FastAPI, React/TypeScript, hardened cookie/CSRF auth, real-time SSE, and Webhook/OAuth integrations.\n• Applied AI & 3D Deep Learning: Training, optimizing and shipping 3D U-Net inference pipelines (PyTorch/MONAI, Mean Dice 0.8937) for NIfTI brain MRI and integrating LLMs (Google Gemini API) into daily workflows.\n• Blockchain & Web3 Engineering: Designing, testing and gas-optimizing 17+ Solidity smart contracts (ERC-20, Multisig, Staking, Access Control) connected with MetaMask via Hardhat & Ethers.js.',
 skillGroupTitles:{
  'AI, Deep Learning & Thị giác 3D':'AI, Deep Learning & 3D Vision',
  'Frontend, Đồ họa 3D & Vận hành':'Frontend, 3D Graphics & DevOps'
 },
 projects:[
  {match:/BrainTumor AI/i,title:'BrainTumor AI · 3D MRI Tumor Segmentation',desc:'Medical imaging AI platform segmenting multi-modal brain MRI tumors (T1n, T1c, T2w, FLAIR) using a 3D U-Net architecture (Mean Dice 0.8937). Integrates NiiVue 3D viewer and automated 24-slice A4 Vector PDF diagnostic reports.'},
  {match:/Tú Space/i,title:'Tú Space · 3D Universe & Personal OS',desc:'Unified 3D portfolio and Personal OS built on ASP.NET Core 10: 60 FPS seasonal 3D card & dice universe, 4-expert AI Council, Digital Brain graph, zero-knowledge AES-256-GCM Vault, Life Git RPG, 6-digit PIN Tú Drop & real-time Lounge.'},
  {match:/ERC-20 Campus/i,title:'ERC-20 Campus Rewards · Web3 Token Ecosystem',desc:'Decentralized university rewards platform issuing a capped ERC-20 token (1,000,000 CRT) and on-chain redemption store — engineered end-to-end from gas-optimized Solidity contracts to MetaMask DApp UI.'},
  {match:/On-Chain Room/i,title:'On-Chain Room Access · EVM Access Control DApp',desc:'Decentralized identity and lab access control DApp powered by immutable EVM smart contracts (Solidity 0.8.34), enabling real-time wallet-based permission grants, revocation and 0-gas verification without central servers.'},
  {match:/Solidity Protocol/i,title:'Solidity Protocol Suite · 15 DeFi & DAO Contracts',desc:'Curated suite of 15 core DeFi & governance smart contracts — Staking Rewards, Multisig Wallet, English Auction, TimeLock, Escrow, Crowdfunding, NFTs & DAO Voting — passing 100% automated tests.'},
  {match:/Thương mại Điện tử/i,title:'Full-Stack E-Commerce & Live Advisory Platform',desc:'End-to-end e-commerce web application built with ASP.NET, C# and SQL Server (T-SQL), featuring product catalog management, shopping cart, order admin dashboard and real-time customer chat.'}
 ],
 milestones:[
  {match:/Tú Space/i,period:'2026 — Present',title:'Architect & Creator of Tú Space 3D · Personal OS',desc:'Designed and engineered an all-in-one personal platform on ASP.NET Core 10 combining a 4-season 3D Royal Deck portfolio, AI Council, Digital Brain, AES-256 Vault, Life Git RPG and live Gemini AI model switching.'},
  {match:/Blockchain/i,period:'11/2026 — 12/2026',title:'Blockchain & Smart Contracts Ecosystem (Web3)',desc:'Built a suite of decentralized EVM applications: ERC-20 Campus Rewards (1,000,000 CRT), On-Chain Lab Room Access DApp and 15 Solidity smart contracts covering DeFi, Multisig, Staking & DAO.'},
  {match:/BrainTumor/i,period:'11/2026',title:'Research & Deployment of BrainTumor AI (3D U-Net MRI)',desc:'Trained a 3D U-Net deep learning model in PyTorch/MONAI achieving 0.8937 Mean Dice on multi-modal brain MRI segmentation; integrated FastAPI, React, NiiVue 3D viewer and automated A4 PDF reporting.'},
  {match:/Thương mại/i,period:'05/2026',title:'Full-Stack E-Commerce Platform Engineering',desc:'Developed a complete e-commerce web system using ASP.NET, C# and SQL Server (T-SQL) with cart workflows, order management and live customer support chat.'}
 ]
};
function localizeProfileForLang(raw,lang){
 if(lang!=='en'||!raw)return raw;
 const isDefaultBio=/triết lý xây dựng những sản phẩm công nghệ/i.test(raw.bio||'');
 const isDefaultEdu=/Khoa học Dữ liệu/i.test(raw.education||'');
 const isDefaultExp=/Phát triển Full-Stack|pipeline suy luận/i.test(raw.experience||'');
 const locLocation=/Đà Nẵng/i.test(raw.location||'')?'Da Nang, Vietnam':/Việt Nam/i.test(raw.location||'')?'Vietnam':raw.location;
 return {
  ...raw,
  bio:isDefaultBio?EN_PROFILE_COPY.bio:raw.bio,
  location:locLocation,
  languages:/Tiếng Việt/i.test(raw.languages||'')?'Vietnamese · English':raw.languages,
  roles:/Ứng dụng Deep Learning/i.test(raw.roles||'')?EN_PROFILE_COPY.roles.join('\n'):raw.roles,
  education:isDefaultEdu?EN_PROFILE_COPY.education:raw.education,
  experience:isDefaultExp?EN_PROFILE_COPY.experience:raw.experience,
  skillGroups:(raw.skillGroups||[]).map(g=>({...g,title:EN_PROFILE_COPY.skillGroupTitles[g.title]||g.title})),
  featuredProjects:(raw.featuredProjects||[]).map(pr=>{
   const hit=EN_PROFILE_COPY.projects.find(e=>e.match.test(pr.title||''));
   return hit?{...pr,title:hit.title,description:hit.desc}:pr;
  }),
  milestones:(raw.milestones||[]).map(ms=>{
   const hit=EN_PROFILE_COPY.milestones.find(e=>e.match.test(ms.title||''));
   return hit?{...ms,period:hit.period,title:hit.title,description:hit.desc}:ms;
  })
 };
}
let rawProfileCache=null;
let currentLang='vi',signedInUser=false,sessionCsrf='',cachedSettings=null,typeTimer=null;
try{if(localStorage.getItem('tuspace-home-lang')==='en')currentLang='en';}catch{}
function applyLang(lang){
 currentLang=lang==='en'?'en':'vi';
 document.documentElement.lang=currentLang;
 const dict=I18N[currentLang];
 all('[data-i18n]').forEach(el=>{
  const k=el.dataset.i18n;
  if(k==='navLogin'&&signedInUser){el.textContent=dict.navMySpace;return;}
  if(k==='heroBtnWorkspace'&&signedInUser){el.textContent=dict.heroBtnWorkspaceOpen;return;}
  if(k==='wsGateLocked'){el.textContent=signedInUser?dict.wsGateOpen:dict.wsGateLocked;el.classList.toggle('open',signedInUser);return;}
  if(dict[k])el.textContent=dict[k];
 });
 all('#lang-toggle [data-lang]').forEach(el=>el.classList.toggle('on',el.dataset.lang===currentLang));
 const allBtn=$('#filters button[data-is-all="1"]');if(allBtn)allBtn.textContent=dict.allCat;
 all('.proj-cta-label').forEach(el=>el.textContent=dict.viewDetail);
 const openBtn=$('#project-open');
 if(openBtn&&!openBtn.hidden){const isGh=/^https:\/\/(www\.)?github\.com\//i.test(openBtn.href||'');openBtn.textContent=isGh?(currentLang==='en'?'View on GitHub ↗':'Xem trên GitHub ↗'):dict.modalOpen;}
 try{window.dispatchEvent(new Event('tuspace:lang-changed'));}catch{}
}
function syncAuthNav(session){
 signedInUser=Boolean(session?.user);
 sessionCsrf=session?.csrf||'';
 setCommandPaletteAdmin(Boolean(session?.isSiteOwner),sessionCsrf);
 const loginBtn=$('[data-login-link]'),regBtn=$('[data-registration-link]'),logoutBtn=$('[data-logout-btn]'),wsCta=$('[data-workspace-cta]');
 if(loginBtn)loginBtn.href=signedInUser?'app.html':'app.html?auth=login';
 if(wsCta)wsCta.href=signedInUser?'app.html':'app.html?auth=login';
 if(regBtn)regBtn.hidden=signedInUser||cachedSettings?.registrationOpen===false;
 if(logoutBtn)logoutBtn.hidden=!signedInUser;
 applyLang(currentLang);
}
$('[data-logout-btn]')?.addEventListener('click',async e=>{
 const btn=e.currentTarget;btn.disabled=true;
 try{await fetch('/api/logout',{method:'POST',headers:{'X-CSRF-TOKEN':sessionCsrf}});}catch{}
 let fresh=null;try{fresh=await request('/api/session');}catch{}
 btn.disabled=false;
 syncAuthNav(fresh);
 try{window.dispatchEvent(new CustomEvent('tuspace:auth-changed'));}catch{}
});
$('#lang-toggle')?.addEventListener('click',()=>{
 const next=currentLang==='vi'?'en':'vi';
 try{localStorage.setItem('tuspace-home-lang',next);}catch{}
 currentLang=next;
 document.documentElement.lang=next;
 if(rawProfileCache)renderProfile(rawProfileCache);
 else applyLang(next);
});

const SKILL_ICONS=[
 ['M8 9l-4 3 4 3','M16 9l4 3-4 3','M13.5 6l-3 12'],
 ['M12 2l9 5v10l-9 5-9-5V7z','M12 22V12','M21 7l-9 5-9-5'],
 ['M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z','M19 4v3','M17.5 5.5h3'],
 ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z','M9 12l2 2 4-4']
];
function makeSvgIcon(paths){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
 for(const d of paths){const p=document.createElementNS(ns,'path');p.setAttribute('d',d);svg.append(p);}
 return svg;
}

const PROJECT_PALETTES=[
 ['#6ee7ff','#9b7bff','linear-gradient(135deg,#0c2338 0%,#1d133b 55%,#070919 100%)'],
 ['#ff9f43','#6ee7ff','linear-gradient(135deg,#2b1810 0%,#0f1a2c 55%,#070b18 100%)'],
 ['#5effa8','#3ad0ff','linear-gradient(135deg,#0b2b24 0%,#0e1e38 55%,#060a16 100%)'],
 ['#ff7ad9','#9b7bff','linear-gradient(135deg,#2e122c 0%,#18143a 55%,#080818 100%)'],
 ['#ffd84d','#ff7a59','linear-gradient(135deg,#2c220e 0%,#29131d 55%,#090916 100%)'],
 ['#38bdf8','#34d399','linear-gradient(135deg,#092434 0%,#0c2c24 55%,#060b16 100%)']
];

// Bespoke 3D Isometric Architectural Holograms inside .proj .thumb (pure inline <svg>, zero <img> tags!)
const PROJECT_HOLO_SVGS=[
 // 0: Spatial 3D OS & AI Orbital Cube
 `<svg class="proj-holo-svg" viewBox="0 0 160 120" aria-hidden="true"><ellipse cx="80" cy="66" rx="58" ry="20" fill="none" stroke="currentColor" stroke-opacity=".34" stroke-dasharray="4 4"/><polygon points="80,18 122,40 80,62 38,40" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-width="1.4"/><polygon points="38,40 80,62 80,104 38,82" fill="currentColor" fill-opacity=".08" stroke="currentColor" stroke-width="1.3"/><polygon points="122,40 80,62 80,104 122,82" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="1.3"/><circle cx="80" cy="61" r="6" fill="currentColor"/></svg>`,
 // 1: 3D Deep Learning Volumetric MRI Voxel Mesh
 `<svg class="proj-holo-svg" viewBox="0 0 160 120" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.3"><ellipse cx="80" cy="60" rx="48" ry="34" stroke-opacity=".4"/><ellipse cx="80" cy="60" rx="22" ry="44" stroke-opacity=".45"/><path d="M36 48 Q80 22 124 48 M36 72 Q80 98 124 72" stroke-opacity=".55"/></g><g fill="currentColor"><circle cx="80" cy="26" r="3.5"/><circle cx="52" cy="48" r="3.5"/><circle cx="108" cy="48" r="3.5"/><circle cx="80" cy="60" r="5"/><circle cx="56" cy="76" r="3.5"/><circle cx="104" cy="76" r="3.5"/></g></svg>`,
 // 2: Web3 Blockchain Decentralized Hex-Chain Nodes
 `<svg class="proj-holo-svg" viewBox="0 0 160 120" aria-hidden="true"><g fill="currentColor" fill-opacity=".12" stroke="currentColor" stroke-width="1.4"><polygon points="80,16 102,28 102,52 80,64 58,52 58,28"/><polygon points="48,56 70,68 70,92 48,104 26,92 26,68"/><polygon points="112,56 134,68 134,92 112,104 90,92 90,68"/><line x1="68" y1="58" x2="56" y2="64"/><line x1="92" y1="58" x2="104" y2="64"/><line x1="70" y1="80" x2="90" y2="80"/></g></svg>`,
 // 3: Multi-Agent Neural Graph & Knowledge Matrix
 `<svg class="proj-holo-svg" viewBox="0 0 160 120" aria-hidden="true"><g stroke="currentColor" stroke-width="1.2" stroke-opacity=".48"><line x1="80" y1="60" x2="40" y2="30"/><line x1="80" y1="60" x2="120" y2="30"/><line x1="80" y1="60" x2="34" y2="84"/><line x1="80" y1="60" x2="126" y2="84"/><line x1="40" y1="30" x2="120" y2="30"/><line x1="34" y1="84" x2="126" y2="84"/></g><circle cx="80" cy="60" r="14" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.5"/><g fill="currentColor"><circle cx="80" cy="60" r="4.5"/><circle cx="40" cy="30" r="4"/><circle cx="120" cy="30" r="4"/><circle cx="34" cy="84" r="4"/><circle cx="126" cy="84" r="4"/></g></svg>`,
 // 4: Layered Cloud & High-Throughput Pipeline Stack
 `<svg class="proj-holo-svg" viewBox="0 0 160 120" aria-hidden="true"><g fill="currentColor" fill-opacity=".12" stroke="currentColor" stroke-width="1.4"><polygon points="80,20 130,42 80,64 30,42"/><polygon points="80,38 130,60 80,82 30,60"/><polygon points="80,56 130,78 80,100 30,78"/></g></svg>`,
 // 5: Zero-Trust AES-256 Cryptographic Shield
 `<svg class="proj-holo-svg" viewBox="0 0 160 120" aria-hidden="true"><path d="M80 16 L122 32 V62 C122 86 102 102 80 108 C58 102 38 86 38 62 V32 Z" fill="currentColor" fill-opacity=".13" stroke="currentColor" stroke-width="1.5"/><rect x="68" y="54" width="24" height="20" rx="4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M73 54 V47 A7 7 0 0 1 87 47 V54" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`
];

let projectRows=[],lastFocus=null;
function fixMojibake(s){if(typeof s!=='string'||!/[\u2500-\u257f]/.test(s))return s;const cp437={'\u00c7':128,'\u00fc':129,'\u00e9':130,'\u00e2':131,'\u00e4':132,'\u00e0':133,'\u00e5':134,'\u00e7':135,'\u00ea':136,'\u00eb':137,'\u00e8':138,'\u00ef':139,'\u00ee':140,'\u00ec':141,'\u00c4':142,'\u00c5':143,'\u00c9':144,'\u00e6':145,'\u00c6':146,'\u00f4':147,'\u00f6':148,'\u00f2':149,'\u00fb':150,'\u00f9':151,'\u00ff':152,'\u00d6':153,'\u00dc':154,'\u00a2':155,'\u00a3':156,'\u00a5':157,'\u20a7':158,'\u0192':159,'\u00e1':160,'\u00ed':161,'\u00f3':162,'\u00fa':163,'\u00f1':164,'\u00d1':165,'\u00aa':166,'\u00ba':167,'\u00bf':168,'\u2310':169,'\u00ac':170,'\u00bd':171,'\u00bc':172,'\u00a1':173,'\u00ab':174,'\u00bb':175,'\u2591':176,'\u2592':177,'\u2593':178,'\u2502':179,'\u2524':180,'\u2561':181,'\u2562':182,'\u2556':183,'\u2555':184,'\u2563':185,'\u2551':186,'\u2557':187,'\u255d':188,'\u255c':189,'\u255b':190,'\u2510':191,'\u2514':192,'\u2534':193,'\u252c':194,'\u251c':195,'\u2500':196,'\u253c':197,'\u255e':198,'\u255f':199,'\u255a':200,'\u2554':201,'\u2569':202,'\u2566':203,'\u2560':204,'\u2550':205,'\u256c':206,'\u2567':207,'\u2568':208,'\u2564':209,'\u2565':210,'\u2559':211,'\u2558':212,'\u2552':213,'\u2553':214,'\u256b':215,'\u256a':216,'\u2518':217,'\u250c':218,'\u2588':219,'\u2584':220,'\u258c':221,'\u2590':222,'\u2580':223,'\u03b1':224,'\u00df':225,'\u0393':226,'\u03c0':227,'\u03a3':228,'\u03c3':229,'\u00b5':230,'\u03c4':231,'\u03a6':232,'\u0398':233,'\u03a9':234,'\u03b4':235,'\u221e':236,'\u03c6':237,'\u03b5':238,'\u2229':239,'\u2261':240,'\u00b1':241,'\u2265':242,'\u2264':243,'\u2320':244,'\u2321':245,'\u00f7':246,'\u2248':247,'\u00b0':248,'\u2219':249,'\u00b7':250,'\u221a':251,'\u207f':252,'\u00b2':253,'\u25a0':254,'\u00a0':255};try{const bytes=new Uint8Array([...s].map(ch=>{const code=ch.charCodeAt(0);if(code<128)return code;if(cp437[ch]!==undefined)return cp437[ch];throw 0;}));return new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{return s;}}

export function renderProfile(rawProfile){
 rawProfileCache=rawProfile;
 const cleanRaw={...rawProfile,name:fixMojibake(rawProfile.name),headline:fixMojibake(rawProfile.headline),bio:fixMojibake(rawProfile.bio)};
 const p=localizeProfileForLang(cleanRaw,currentLang);
 latestProfile=p;
 put('[data-profile-name],[data-profile-name-all]',p.name);put('[data-profile-bio],[data-profile-bio-all]',p.bio);put('[data-profile-headline]',p.headline);document.title=p.name+' | Tú Space';
 for(const key of ['headline','location','languages']){const row=$('[data-fact="'+key+'"]');if(row){row.hidden=!p[key];put('[data-fact-value="'+key+'"]',p[key]);}}
 const validPhoto=/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(p.photo||'');
 const photo=$('[data-profile-photo]');if(photo){photo.hidden=!validPhoto;if(validPhoto){photo.src=p.photo;photo.alt='Ảnh đại diện '+p.name;}else photo.removeAttribute('src');}
 const heroWrap=$('[data-hero-avatar-wrap]'),heroImg=$('[data-profile-photo-hero]');if(heroWrap&&heroImg){heroWrap.hidden=!validPhoto;if(validPhoto){heroImg.src=p.photo;heroImg.alt='Ảnh đại diện '+p.name;}else heroImg.removeAttribute('src');}
 const cardImg=$('[data-profile-photo-card]'),aceSym=$('[data-ace-crest-sym]');if(cardImg){cardImg.hidden=!validPhoto;if(aceSym)aceSym.hidden=validPhoto;if(validPhoto){cardImg.src=p.photo;cardImg.alt='Ảnh đại diện '+p.name;}else cardImg.removeAttribute('src');}
 put('[data-profile-initials]',(p.name||'QT').trim().split(/\s+/).slice(-2).map(x=>x[0]||'').join('').toUpperCase()||'QT');
 all('[data-profile-email],[data-profile-email-btn]').forEach(el=>{el.hidden=!p.email;if(p.email)el.href='mailto:'+p.email;});
 link('[data-profile-github],[data-profile-github-btn],[data-profile-github-showcase]',p.github);
 if(p.github){const ghLabel=p.github.replace(/^https?:\/\/(www\.)?/i,'').replace(/\/+$/,'');put('[data-github-handle]',ghLabel+' ↗');}
 link('[data-profile-linkedin],[data-profile-linkedin-btn]',p.linkedIn);
 link('[data-profile-tiktok]',p.tikTok,false,'https://www.tiktok.com');
 link('[data-profile-instagram]',p.instagram,false,'https://www.instagram.com');
 link('[data-profile-facebook]',p.facebook,false,'https://www.facebook.com');

 // 1) Bento Skills & Technologies Grid.
 const groups=p.skillGroups||[],plain=(p.skills||'').split(/[\n,;]+/).map(x=>x.trim()).filter(Boolean),skillRoot=$('#skills');skillRoot.replaceChildren();
 groups.forEach((group,gIdx)=>{
  const section=node('article',null,'sk glass bento-card');
  const head=node('div',null,'sk-head'),badgeEl=node('span',null,'sk-icon');
  badgeEl.append(makeSvgIcon(SKILL_ICONS[gIdx%SKILL_ICONS.length]));
  head.append(badgeEl,node('h3',group.title));
  section.append(head);
  const items=group.items||[],hasLevels=items.some(it=>Number.isInteger(it.level));
  if(hasLevels){
   for(const item of items){
    const row=node('div',null,'row'),title=node('p',item.name);
    if(Number.isInteger(item.level)){
     title.append(node('span',item.level+'%'));
     const track=node('div',null,'track'),bar=node('i');
     bar.style.width=Math.max(0,Math.min(100,item.level))+'%';track.append(bar);row.append(title,track);
    }else row.append(title);
    section.append(row);
   }
  }else{
   const pillWrap=node('div',null,'bento-pills');
   for(const item of items){if(item?.name)pillWrap.append(node('span',item.name,'tech-pill'));}
   section.append(pillWrap);
  }
  skillRoot.append(section);
 });
 if(!groups.length&&plain.length){
  const card=node('div',null,'sk glass skill-chips bento-card');
  plain.forEach(s=>card.append(node('span',s,'tech-pill')));
  skillRoot.append(card);
 }
 $('#ky-nang').hidden=!skillRoot.childElementCount;
 const skills=[...new Set(groups.length?groups.flatMap(g=>(g.items||[]).map(s=>s.name)):plain)];
 put('[data-skill-count]',String(skills.length));
 const navSkillLi=$('nav ul a[href="#ky-nang"]')?.parentElement;if(navSkillLi)navSkillLi.hidden=!skillRoot.childElementCount;

 // 2) Featured Projects — Interactive Horizontal Expanding Accordion Showcase.
 projectRows=Array.isArray(p.featuredProjects)?p.featuredProjects:[];
 const projectRoot=$('#projects'),filters=$('#filters');projectRoot.replaceChildren();filters.replaceChildren();
 projectRoot.classList.toggle('is-accordion',projectRows.length>=2);

 function activateCard(target){
  all('#projects .proj').forEach(x=>x.classList.toggle('active',x===target));
 }

 const categories=[I18N[currentLang].allCat,...new Set(projectRows.map(pr=>pr.category||'Dự án'))];
 categories.forEach((category,index)=>{
  const b=node('button',category,index?'':'on');b.type='button';
  if(index===0)b.dataset.isAll='1';
  b.dataset.category=category;
  b.addEventListener('click',()=>{
   all('#filters button').forEach(x=>x.classList.toggle('on',x===b));
   const isAll=index===0;
   const visible=[];
   all('#projects .proj').forEach(x=>{
    const show=isAll||x.dataset.category===category;
    x.hidden=!show;if(show)visible.push(x);
   });
   projectRoot.classList.toggle('is-accordion',visible.length>=2);
   if(visible.length&&!visible.some(x=>x.classList.contains('active')))activateCard(visible[0]);
  });
  filters.append(b);
 });

 projectRows.forEach((proj,index)=>{
  const pal=PROJECT_PALETTES[index%PROJECT_PALETTES.length];
  const card=node('button',null,'proj glass'+(index===0?' active':''));
  card.type='button';card.dataset.category=proj.category||'Dự án';
  card.style.setProperty('--c1',pal[0]);
  card.style.setProperty('--c2',pal[1]);
  card.style.setProperty('--pbg',pal[2]);

  const num=String(index+1).padStart(2,'0');
  const thumb=node('div',null,'thumb');
  thumb.style.setProperty('--c1',pal[0]+'66');
  thumb.style.setProperty('--c2',pal[1]+'55');
  const orb=node('i',null,'proj-orb');orb.setAttribute('aria-hidden','true');
  const holoWrap=node('span',null,'proj-holo-wrap');holoWrap.setAttribute('aria-hidden','true');
  const catLower=(proj.category||proj.title||'').toLowerCase();
  const holoIdx=/mri|3d|deep|vision/.test(catLower)?1:/web3|block|chain|smart/.test(catLower)?2:/ai|agent|llm|brain/.test(catLower)?3:/vault|sec|aes|auth/.test(catLower)?5:(index%PROJECT_HOLO_SVGS.length);
  holoWrap.innerHTML=PROJECT_HOLO_SVGS[holoIdx];
  thumb.append(orb,holoWrap);
  const idxBadge=node('span',num,'proj-num');
  const catBadge=node('span',proj.category||'Web','proj-cat');

  const spine=node('div',null,'proj-spine');
  spine.append(node('b',num),node('span',proj.title));

  const body=node('div',null,'body');
  body.append(node('h3',proj.title),node('p',proj.description));
  const tags=node('div',null,'tags');
  (proj.tags||'').split(/[,;\n]/).map(x=>x.trim()).filter(Boolean).forEach(t=>tags.append(node('span',t)));
  const cta=node('div',null,'proj-cta');
  const cleanUrl=u=>u?u.replace(/^https?:\/\/(www\.)?/i,'').replace(/^\//,'tuspace/').replace(/\/+$/,''):'';
  const primaryLabel=cleanUrl(proj.url),srcLabel=proj.sourceUrl&&proj.sourceUrl!==proj.url?cleanUrl(proj.sourceUrl):'';
  const urlLabel=[primaryLabel,srcLabel].filter(Boolean).join(' · ');
  if(urlLabel)cta.append(node('code',urlLabel,'proj-domain'));
  cta.append(node('span',I18N[currentLang].viewDetail,'proj-cta-label'));
  body.append(tags,cta);

  card.append(thumb,idxBadge,catBadge,spine,body);
  card.addEventListener('pointerenter',()=>{if((window.innerWidth||1024)>860)activateCard(card);});
  card.addEventListener('focus',()=>activateCard(card));
  card.addEventListener('click',()=>{
   if((window.innerWidth||1024)>860&&projectRoot.classList.contains('is-accordion')&&!card.classList.contains('active')){
    activateCard(card);return;
   }
   openProject(proj);
  });
  projectRoot.append(card);
 });

 put('[data-project-count]',String(projectRows.length));
 const notes=$('[data-profile-project-notes]');notes.hidden=projectRows.length>0||!p.projects;notes.textContent=p.projects||'';
 $('#du-an').hidden=!projectRows.length&&!p.projects;

 // 3) Journey Timeline & Education/Experience.
 const timeline=$('#timeline');timeline.replaceChildren();
 for(const item of p.milestones||[]){
  const article=node('article',null,'glass timeline-card');
  article.tabIndex=0;
  article.append(node('time',item.period),node('h3',item.title),node('p',item.description));
  article.addEventListener('click',()=>article.classList.toggle('is-expanded'));
  article.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();article.classList.toggle('is-expanded');}});
  timeline.append(article);
 }
 put('[data-milestone-count]',String((p.milestones||[]).length));
 for(const key of ['education','experience']){
  const section=$('[data-profile-section="'+key+'"]');
  if(section){
   section.hidden=!p[key];
   put('[data-profile-value="'+key+'"]',p[key]?.trim());
   if(!section.dataset.bound){
    section.dataset.bound='1';section.tabIndex=0;
    section.addEventListener('click',()=>section.classList.toggle('is-expanded'));
    section.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();section.classList.toggle('is-expanded');}});
   }
  }
 }
 const hasJourney=Boolean(timeline.childElementCount||p.education||p.experience);
 $('#hanh-trinh').hidden=!hasJourney;
 const navJourneyLi=$('nav ul a[href="#hanh-trinh"]')?.parentElement;if(navJourneyLi)navJourneyLi.hidden=!hasJourney;

 // 4) Dynamic Continuous Horizontal Tech Marquee.
 const marquee=$('#mq'),baseWords=(skills.length?skills:['TÚ SPACE','FULL-STACK .NET 10','DEEP LEARNING 3D','WEB3 & AI','PERSONAL OS']).map(s=>s.trim()).filter(Boolean);
 const half=baseWords.length<8?[...baseWords,...baseWords]:baseWords;
 marquee.replaceChildren();[...half,...half].forEach(w=>marquee.append(node('span',w)));

 all('[data-current-year]').forEach(el=>el.textContent=String(new Date().getFullYear()));
 if(typeTimer)window.clearTimeout(typeTimer);
 const roles=(p.roles||p.headline||'').split('\n').map(x=>x.trim()).filter(Boolean);if(roles.length)put('#typed',roles[0]);
 if(roles.length>1){let index=0,pos=roles[0].length,back=true;const type=()=>{if(document.hidden||document.body.classList.contains('motion-paused')){put('#typed',roles[index]);typeTimer=window.setTimeout(type,1000);return;}const word=roles[index];put('#typed',word.slice(0,pos));if(!back&&pos===word.length){back=true;typeTimer=window.setTimeout(type,1800);return;}if(back&&pos===0){back=false;index=(index+1)%roles.length;}pos+=back?-1:1;typeTimer=window.setTimeout(type,back?35:70);};typeTimer=window.setTimeout(type,2200);}
 applyLang(currentLang);
 try{window.dispatchEvent(new Event('resize'));}catch{}
 return p;
}

let activeModalShareUrl='';
projectLab=createProjectLab($('#project-lab-host'));
observatory=createSiteObservatory($('#site-observatory-root'),(proj,tab)=>openProject(proj,tab));
function openProject(project,initialTab='sandbox'){
 lastFocus=document.activeElement;put('#mt',project.title);put('#md',project.description);
 const tags=$('#mg');tags.replaceChildren();(project.tags||'').split(/[,;\n]/).filter(Boolean).forEach(t=>tags.append(node('span',t.trim())));
 try{projectLab?.open(project,initialTab);}catch{}
 link('#project-open',project.url,true);
 const isGh=/^https:\/\/(www\.)?github\.com\//i.test(project.url||'');
 const openBtn=$('#project-open');
 if(openBtn)openBtn.textContent=isGh?(currentLang==='en'?'View on GitHub ↗':'Xem trên GitHub ↗'):I18N[currentLang].modalOpen;
 link('#project-source',project.sourceUrl&&project.sourceUrl!==project.url?project.sourceUrl:'');
 activeModalShareUrl=(openBtn&&!openBtn.hidden?openBtn.href:'')||($('#project-source')&&!$('#project-source').hidden?$('#project-source').href:'');
 const copyBtn=$('#project-copy-link');
 if(copyBtn){copyBtn.hidden=!activeModalShareUrl;copyBtn.textContent=I18N[currentLang].modalCopyLink;}
 $('#modal').classList.add('open');$('#mc').focus();
}
$('#project-copy-link')?.addEventListener('click',async()=>{
 if(!activeModalShareUrl)return;
 try{await navigator.clipboard.writeText(activeModalShareUrl);}catch{}
 const copyBtn=$('#project-copy-link');
 if(copyBtn){copyBtn.textContent=I18N[currentLang].modalCopied;setTimeout(()=>{copyBtn.textContent=I18N[currentLang].modalCopyLink;},1600);}
});
$('[data-download-vcard]')?.addEventListener('click',()=>downloadCreatorVCard(latestProfile));
function closeProject(){try{projectLab?.stop();}catch{}$('#modal').classList.remove('open');lastFocus?.focus();}
$('#mc').addEventListener('click',closeProject);$('#modal').addEventListener('click',e=>{if(e.target.id==='modal')closeProject();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeProject();if(e.key==='Tab'&&$('#modal').classList.contains('open')){const list=[...$('#modal').querySelectorAll('button,a[href]')].filter(x=>!x.hidden);const first=list[0],last=list.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
applyLang(currentLang);
const SNAP_KEY='tuspace-home-snap-v1';
const previewParam=new URLSearchParams(location.search).get('previewTheme');
const resolveEffectiveEvent=p=>['default','noel','tet','trungthu','halloween','auto'].includes(previewParam)?previewParam:(p?.eventTheme||'default');
try{
 const rawSnap=localStorage.getItem(SNAP_KEY);
 if(rawSnap){
  const snap=JSON.parse(rawSnap);
  if(snap?.settings)cachedSettings=applySiteSettings(snap.settings);
  if(snap?.profile){
   const sp=renderProfile(snap.profile);
   const sev=resolveEffectiveEvent(sp);
   try{applyEventTheme(sev);}catch{}
   try{startMotion({...sp,eventTheme:sev,motionQuality:snap.settings?.motionQuality});}catch{}
  }
 }
}catch{}
try{
 const sessionTask=request('/api/session').then(s=>{syncAuthNav(s);return s;}).catch(()=>null);
 const [publicProfile,settings]=await Promise.all([request('/api/public/profile'),request('/api/public/settings').catch(()=>({}))]);
 cachedSettings=applySiteSettings(settings);
 const profile=renderProfile(publicProfile);
 try{observatory?.update(settings?.telemetry,profile.featuredProjects);}catch{}
 const effectiveEvent=resolveEffectiveEvent(profile);
 try{applyEventTheme(effectiveEvent);}catch{}
 try{if(!startMotion({...profile,eventTheme:effectiveEvent,motionQuality:settings.motionQuality}))throw new Error('Motion unavailable');}catch{document.body.classList.remove('motion-ready');document.body.classList.add('motion-paused');}
 try{localStorage.setItem(SNAP_KEY,JSON.stringify({profile:{...publicProfile,photo:(publicProfile.photo&&publicProfile.photo.length<120000)?publicProfile.photo:''},settings}));}catch{}
 await sessionTask;
}
catch(error){const status=$('#profile-status');if(status){status.hidden=false;status.textContent=error.message;}}
if(typeof navigator!=='undefined'&&'serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){
 try{navigator.serviceWorker.register('/sw.js').catch(()=>{});}catch{}
}
