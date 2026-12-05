import {state,api,refresh,esc,icon,badge,channelNames,date,time,toast} from './core.js';
let ui;
const platforms={
 website:{
  name:'Trang chủ & Hồ sơ 3D',
  short:'Trang chủ',
  tagline:'Kết nối trực tiếp qua TikTok, Instagram, Facebook & Hồ sơ CV 3D',
  description:'Trang chủ 3D hiển thị đầy đủ CV, dự án mở rộng ngang và các nút TikTok, Instagram, Facebook dẫn thẳng tới trang cá nhân của bạn.',
  url:'/'
 },
 facebook:{
  name:'Facebook Fanpage',
  short:'Facebook',
  tagline:'Đăng nhập OAuth hoặc dán User/Page Token · Tự tìm Fanpage & kéo hội thoại',
  description:'Hỗ trợ cả đăng nhập OAuth 1 chạm lẫn dán trực tiếp User/Page Token (tự động liệt kê các Fanpage bạn quản lý và kéo 20 hội thoại gần nhất).',
  url:'https://developers.facebook.com/tools/explorer/'
 },
 instagram:{
  name:'Instagram Professional',
  short:'Instagram',
  tagline:'Đăng nhập 1 chạm hoặc dán Token · Tự gia hạn quyền & đồng bộ Direct',
  description:'Kết nối tài khoản Instagram Business hoặc Creator để nhận, đồng bộ lịch sử và phản hồi tin nhắn Direct ngay trong một màn hình.',
  url:'https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login'
 },
 telegram:{
  name:'Telegram Bot',
  short:'Telegram',
  tagline:'Dán tin nhắn @BotFather · Chạy ngay cả trên Localhost không cần HTTPS!',
  description:'Chỉ cần dán mã (hoặc cả đoạn tin nhắn từ @BotFather) — hệ thống tự lọc Token, tự lấy tên Bot, nhận & trả lời tin ngay cả khi chưa có tên miền HTTPS.',
  url:'https://t.me/BotFather'
 },
 zalo:{
  name:'Zalo Official Account',
  short:'Zalo OA',
  tagline:'Thiết lập 1 bước · Cấp sẵn Webhook & xác thực chữ ký chuẩn Zalo OA',
  description:'Nhập OA ID, Access Token và OA Secret Key trong 1 hộp thoại duy nhất, kiểm tra định dạng tức thì kèm nút sao chép nhanh Webhook.',
  url:'https://developers.zalo.me/docs/official-account'
 },
 tiktok:{
  name:'TikTok Business',
  short:'TikTok',
  tagline:'Thiết lập 1 bước · Gom tin nhắn TikTok Business về hộp thư chung',
  description:'Điền Business ID (open_id), Access Token và App Secret trong 1 lần kèm đường dẫn Webhook tạo sẵn để đồng bộ luồng tin nhắn TikTok.',
  url:'https://business-api.tiktok.com/portal/docs/business-messaging-api-get-started/v1.3'
 }
};

const btn=(action,label,extra='',cls='outline small')=>`<button type="button" class="btn ${cls}" data-action="${action}" ${extra}>${label}</button>`;
const meta=type=>type==='facebook'||type==='instagram';
const ready=type=>state.socialStatus?.providers?.some(p=>p.provider===type&&p.ready);
const publicOrigin=()=>state.socialStatus?.origin||state.socialApps?.origin||(typeof location!=='undefined'?location.origin:'');

// Smart client-side token & origin cleaner: prevents 99% of copy-paste human errors!
export function cleanClientToken(type,raw){
 let s=String(raw||'').trim().replace(/^["'`]+|["'`]+$/g,'');
 if(/^bearer\s+/i.test(s))s=s.replace(/^bearer\s+/i,'').trim();
 if(type==='telegram'){
  const m=s.match(/(?:https?:\/\/api\.telegram\.org\/bot|\bbot)?(\d{6,16}:[A-Za-z0-9_-]{15,})/i);
  if(m)return {token:m[1],extracted:m[1]!==raw.trim(),botId:m[1].split(':')[0]};
 }else if(/access_token=/i.test(s)){
  const m=s.match(/[?#&]access_token=([^&\s"'`]+)/i);
  if(m){try{const dec=decodeURIComponent(m[1]);return {token:dec,extracted:true};}catch{return {token:m[1],extracted:true};}}
 }
 const compact=s.replace(/\s+/g,'');
 return {token:compact,extracted:compact!==String(raw||'')&&compact.length>0};
}

function cleanOriginUrl(raw){
 let s=String(raw||'').trim();
 if(!s)return '';
 if(!/^https?:\/\//i.test(s)&&/^[a-z0-9.-]+\.[a-z]{2,}/i.test(s))s='https://'+s;
 try{const u=new URL(s);if(u.protocol==='https:'&&!u.username&&!u.password)return u.origin;}catch{}
 return s.replace(/\/+$/,'');
}

function secretInput(label,name,placeholder,required=true,extra=''){
 return `<div class="field"><div class="secret-label-row"><label>${label}</label><div class="secret-tools"><button type="button" class="secret-tool-btn" data-action="social-paste" data-target="${esc(name)}">📋 Dán nhanh</button><button type="button" class="secret-tool-btn" data-action="social-reveal" data-target="${esc(name)}">👁 Hiện</button></div></div><input name="${esc(name)}" type="password" ${required?'required':''} maxlength="4000" autocomplete="new-password" placeholder="${esc(placeholder)}" ${extra}><small class="token-live-hint" data-hint-for="${esc(name)}" hidden></small></div>`;
}

// Compact 1-click social linking bar rendered right inside the Inbox header & Empty Inbox!
export function socialQuickBar(compact=false){
 if(state.data?.role!=='owner')return '';
 const channels=state.data?.channels||[];
 const order=state.session?.isSiteOwner?['website','facebook','instagram','zalo','telegram','tiktok']:['facebook','instagram','zalo','telegram','tiktok'];
 const pills=order.map(type=>{
  const p=platforms[type];
  const linked=channels.filter(c=>c.type===type&&c.status!=='disabled'&&(type==='website'||c.configured));
  const isConnected=type==='website'?channels.some(c=>c.type==='website'&&c.status!=='disabled')||true:linked.length>0;
  if(type==='website'){
   return `<a class="social-pill connected" href="#admin" title="Mở Quản trị Trang chủ, Bốn mùa & Liên kết mạng xã hội">${badge('website')}<span><b>Trang chủ 3D</b><small>Quản trị Admin</small></span><i class="pill-dot on"></i></a>`;
  }
  const action=meta(type)&&ready(type)&&!linked.length?'social-start':'social-connect';
  const label=isConnected?`${linked.length} đã nối · +Thêm`:(meta(type)&&ready(type)?'Kéo liên kết':'Liên kết ngay');
  return `<button type="button" class="social-pill ${isConnected?'connected':''}" data-action="${action}" data-type="${type}" title="${esc(p.tagline)}">${badge(type)}<span><b>${p.short}</b><small>${label}</small></span><i class="pill-dot ${isConnected?'on':''}"></i></button>`;
 }).join('');
 return `<div class="social-quick-bar ${compact?'compact':''}"><div class="social-quick-head"><span><b>Liên kết nhanh 1 chạm:</b> Nhấn vào mạng xã hội bất kỳ để kéo tài khoản hoặc thiết lập về chung hộp thư</span><a href="#channels" class="small-text" style="color:var(--green);font-weight:650;white-space:nowrap">Quản lý tất cả kênh →</a></div><div class="social-pill-row">${pills}</div></div>`;
}

export function channelPage({heading,empty}){
 const data=state.data,statuses={active:['green','Đang nhận tin'],configured:['blue','Đã liên kết'],unconfigured:['orange','Chưa hoàn tất'],error:['red','Cần kiểm tra'],disabled:['','Đã ngắt']};
 const httpsOk=!!state.socialStatus?.httpsReady;
 const origin=publicOrigin();

 // 1. 6 Platform Hub Cards — every social network has a prominent primary 1-click button!
 const hubCards=['website','facebook','instagram','telegram','zalo','tiktok'].map(type=>{
  const p=platforms[type];
  const linked=data.channels.filter(c=>c.type===type&&c.status!=='disabled');
  const activeCount=linked.filter(c=>c.type==='website'||c.configured).length;
  if(type==='website'){
   const webCh=data.channels.find(c=>c.type==='website');
   const convCount=webCh?data.conversations.filter(x=>x.channelId===webCh.id).length:0;
   const title=state.session.isSiteOwner?p.name:'Kênh trò chuyện trực tuyến';
   const tag=state.session.isSiteOwner?p.tagline:'Lưu trữ và theo dõi các cuộc trò chuyện trực tuyến của không gian';
   const desc=state.session.isSiteOwner?p.description:'Tự động tiếp nhận và lưu lịch sử tin nhắn trực tuyến về hộp thư chung của bạn.';
   return `<article class="social-hub-card connected"><div class="hub-card-top"><div class="hub-logo">${badge('website')}</div><div class="hub-meta"><h3>${title}</h3><span class="tag green">Đang hoạt động</span></div></div><p class="hub-tagline">${tag}</p><p class="small-text muted">${desc}</p><div class="hub-footer"><span class="small-text muted">${convCount} hội thoại lưu trữ</span><div class="connection-actions">${state.session.isSiteOwner?'<a class="btn outline small" href="/" target="_blank" rel="noopener noreferrer">Xem trang chủ ↗</a><a class="btn primary small" href="#admin">Quản trị Trang chủ</a>':'<a class="btn outline small" href="#inbox">Mở hộp thư</a>'}</div></div></article>`;
  }
  const oauthReady=meta(type)&&ready(type);
  const statusBadge=activeCount
   ?`<span class="tag green">Đã nối ${activeCount} tài khoản</span>`
   :(oauthReady?'<span class="tag blue">Sẵn sàng kéo 1 chạm</span>':(type==='telegram'?'<span class="tag blue">Chạy ngay trên Localhost</span>':'<span class="tag orange">Chưa liên kết</span>'));
  const primaryBtn=oauthReady
   ?btn('social-start',`${icon('link')}${activeCount?'Kéo thêm tài khoản':'Đăng nhập & Kéo tài khoản'}`,`data-type="${type}"`,'primary small')
   :btn('social-connect',`${icon('bolt')}${meta(type)?'Liên kết ngay (1 chạm)':'Thiết lập 1 chạm'}`,`data-type="${type}"`,'primary small');
  const secondaryBtn=meta(type)
   ?(oauthReady?btn('social-connect','Dán Token nhanh',`data-type="${type}"`):btn('social-setup','Bật OAuth 1 chạm',`data-type="${type}"`))
   :`<a class="btn plain small" href="${p.url}" target="_blank" rel="noopener noreferrer">Lấy mã ở đâu?</a>`;
  return `<article class="social-hub-card ${activeCount?'connected':''}"><div class="hub-card-top"><div class="hub-logo">${badge(type)}</div><div class="hub-meta"><h3>${p.name}</h3>${statusBadge}</div></div><p class="hub-tagline">${p.tagline}</p><p class="small-text muted">${p.description}</p><div class="hub-footer"><div class="connection-actions" style="width:100%;justify-content:space-between">${primaryBtn}${secondaryBtn}</div></div></article>`;
 }).join('');

 // 2. HTTPS Origin Banner
 const httpsBanner=`<div class="https-banner ${httpsOk?'ok':'warn'}"><div><b>${httpsOk?'✓ Địa chỉ HTTPS nhận tin tự động đã sẵn sàng: '+esc(origin):'⚡ Chế độ hiện tại: Localhost thông minh (Website & Telegram chạy trực tiếp · Facebook/IG kéo lịch sử & gửi tin ngay)'}</b><p class="small-text muted" style="margin:4px 0 0">${httpsOk?'Mọi Webhook của Facebook, Instagram, Zalo, Telegram, TikTok tự động tạo theo địa chỉ này.':'Khi muốn Facebook, Instagram, Zalo, TikTok tự đẩy tin nhắn mới 24/7 qua Webhook, bạn chỉ cần gắn link Cloudflare Tunnel / ngrok hoặc tên miền HTTPS.'}</p></div>${state.session.isSiteOwner?btn('social-origin-modal',httpsOk?'Đổi tên miền HTTPS':'Gắn tên miền HTTPS 1 chạm','','outline small'):''}</div>`;

 // 3. Connected Accounts Management List
 const linkedCards=data.channels.map(c=>{
  const status=statuses[c.status]||statuses.unconfigured,enabled=c.status!=='disabled';
  const hookUrl=origin.replace(/\/$/,'')+c.webhookPath;
  const isTgPoll=c.type==='telegram'&&c.apiVersion==='poll';
  return `<article class="channel-card"><div class="channel-card-top"><div class="channel-logo">${badge(c.type)}</div><div><h3>${esc(c.name)}</h3><p>${channelNames[c.type]}${isTgPoll?' · Tự động kéo tin (Localhost)':(meta(c.type)&&!httpsOk?' · Tự động kéo tin mỗi 20s':'')}</p></div><span class="tag ${isTgPoll&&enabled?'green':status[0]}">${isTgPoll&&enabled?'Đang nhận tin (Local)':status[1]}</span></div><div class="channel-card-body"><p>${c.type==='website'?'Tin liên hệ trang chủ và phản hồi trực tiếp trong cùng phiên trò chuyện.':platforms[c.type]?.description||''}</p><p class="small-text muted">${c.externalId&&c.type!=='website'?'ID tài khoản: <code>'+esc(c.externalId)+'</code><br>':''}${c.lastSyncAt?'Tin đến gần nhất: '+date(c.lastSyncAt)+' '+time(c.lastSyncAt):'Đang sẵn sàng chờ tin nhắn mới.'}${c.lastHistorySyncAt?'<br>Đồng bộ lịch sử: '+date(c.lastHistorySyncAt)+' '+time(c.lastHistorySyncAt):''}${c.tokenExpiresAt?'<br>Hạn quyền truy cập: '+date(c.tokenExpiresAt):''}</p>${c.type!=='website'&&!isTgPoll?`<div class="webhook-copy-row"><input readonly value="${esc(hookUrl)}" aria-label="Webhook URL">${btn('social-copy',icon('copy')+'Copy Webhook',`data-copy="${esc(hookUrl)}"`)}</div>`:''}${c.lastError?`<p class="error-text" style="margin-top:8px">${esc(c.lastError)}</p>`:''}</div><div class="channel-card-footer"><span>${data.conversations.filter(x=>x.channelId===c.id).length} hội thoại</span><div class="connection-actions">${c.type==='website'?btn('channel-info','Thông tin',`data-id="${c.id}"`):btn('channel-edit','Cấu hình chi tiết',`data-id="${c.id}"`)+btn('channel-check','Kiểm tra',`data-id="${c.id}"`)}</div></div>${c.type!=='website'?`<div class="connection-actions" style="padding:0 22px 18px;flex-wrap:wrap;gap:8px">${meta(c.type)&&enabled&&c.configured?btn('social-sync','Đồng bộ tin gần nhất',`data-id="${c.id}"`)+btn('social-sync-deep','📥 Kéo toàn bộ lịch sử',`data-id="${c.id}"`,'primary small')+(httpsOk?btn('social-subscribe','Kích hoạt nhận tin',`data-id="${c.id}"`):''):''}${c.type==='telegram'&&enabled&&c.configured?btn('social-tg-poll','Lấy tin mới ngay',`data-id="${c.id}"`,'primary small')+(httpsOk?btn('telegram-webhook','Chuyển sang Webhook HTTPS',`data-id="${c.id}"`):''):''}${meta(c.type)?btn('social-connect','Cập nhật Token',`data-type="${c.type}"`):''}${enabled?btn('channel-disconnect','Ngắt liên kết',`data-id="${c.id}"`):''}</div>`:''}</article>`;
 }).join('');

 return `<div class="page-content">${heading('Trung tâm liên kết đa kênh 1 chạm','Nhấn vào từng mạng xã hội bên dưới để kéo tài khoản hoặc thiết lập tự động về chung một Hộp thư.',`<div style="display:flex;gap:8px;flex-wrap:wrap">${data.channels.some(c=>(meta(c.type)||c.type==='telegram')&&c.status!=='disabled'&&c.configured)?btn('social-sync-all',icon('refresh')+'Đồng bộ tất cả','','outline'):''}<a class="btn primary" href="#inbox">${icon('inbox')}Mở hộp thư chung</a></div>`)}${httpsBanner}<section style="margin-bottom:30px"><div class="panel-head" style="margin-bottom:14px"><h3>Chọn mạng xã hội để liên kết ngay</h3><span class="small-text muted">Tất cả tin nhắn tự động gom về 1 hộp thư duy nhất</span></div><div class="social-hub-grid">${hubCards}</div></section><section><div class="panel-head" style="margin-bottom:14px"><h3>Các tài khoản đang gắn với hộp thư (${data.channels.length})</h3>${state.session.isSiteOwner?'<a class="btn outline small" href="#admin">Cấu hình OAuth nâng cao</a>':''}</div><div class="channel-grid">${linkedCards}</div>${!data.channels.length?empty('Chưa có tài khoản nào được gắn','Nhấn nút Liên kết trên bất kỳ mạng xã hội nào ở trên để bắt đầu ngay.','globe'):''}</section></div>`;
}

export async function loadSocial(){
 state.socialStatus=null;state.socialApps=null;
 if(state.session?.user&&state.data?.role==='owner'){try{state.socialStatus=await api('social/status');}catch{}}
 if(state.session?.isSiteOwner){try{state.socialApps=await api('admin/social-apps');}catch{}}
}

export function socialAdminPanel(){
 if(!state.session?.isSiteOwner)return '';
 const config=state.socialApps;
 if(!config)return '<section class="panel"><h3>Cấp quyền mạng xã hội</h3><p>Tải lại thông tin quản trị để cấu hình ứng dụng.</p></section>';
 return `<section class="panel social-admin"><h3>Cấp quyền mạng xã hội & Tên miền HTTPS</h3><p class="small-text muted">Thiết lập tên miền HTTPS và ứng dụng Meta một lần để bật nút <b>Đăng nhập & Kéo tài khoản 1 chạm</b> cho Facebook Fanpage và Instagram. App Secret luôn được mã hóa an toàn trên máy chủ.</p><form data-social-origin autocomplete="off" style="margin:18px 0 24px;padding:18px;border:1px solid var(--line);border-radius:12px;background:var(--bg)"><div class="field" style="margin-bottom:10px"><label>Địa chỉ HTTPS công khai của máy chủ (PublicOrigin)<input name="publicOrigin" type="url" placeholder="https://tuspace.vn hoặc https://ten-tunnel.trycloudflare.com" value="${esc(config.origin||config.storedOrigin||'')}"></label><small>Dùng để Facebook, Instagram, Telegram, Zalo, TikTok gửi tin nhắn mới về hộp thư qua Webhook.${config.envOrigin?' (Đang ưu tiên biến môi trường: '+esc(config.envOrigin)+')':''}</small></div><p class="error-text" data-origin-error role="alert"></p><button class="btn primary small" type="submit">Lưu địa chỉ HTTPS</button></form><div class="grid-two">${config.providers.map(p=>`<form data-social-app="${p.provider}" autocomplete="off"><h4>${platforms[p.provider].name}</h4><div class="field"><label>App ID<input name="clientId" required value="${esc(p.clientId)}" inputmode="numeric" maxlength="50"></label></div><div class="field"><label>App Secret ${p.hasSecret?'(đã lưu; bỏ trống để giữ)':''}<input name="secret" type="password" ${!p.hasSecret?'required':''} maxlength="1000" autocomplete="new-password"></label></div><div class="field"><label>Graph API<input name="apiVersion" required value="${esc(p.apiVersion)}" pattern="v[0-9]{1,3}\\.0"></label></div>${p.provider==='facebook'?`<div class="field"><label>Facebook Login for Business Config ID (tùy chọn)<input name="configId" value="${esc(p.configId)}" maxlength="80" inputmode="numeric"></label></div>`:''}<div class="field"><label>OAuth Callback URL (sao chép vào Meta)<div class="webhook-copy-row"><input readonly value="${esc(p.callbackUrl)}">${btn('social-copy','Copy',`data-copy="${esc(p.callbackUrl)}"`)}</div></label></div><div class="field"><label>Webhook URL chung Meta<div class="webhook-copy-row"><input readonly value="${esc(config.webhookUrl)}">${btn('social-copy','Copy',`data-copy="${esc(config.webhookUrl)}"`)}</div></label></div><div class="field"><label>Webhook Verify Token<div class="webhook-copy-row"><input readonly value="${esc(p.verifyToken||'Được tạo tự động sau khi lưu')}" autocomplete="off">${p.verifyToken?btn('social-copy','Copy',`data-copy="${esc(p.verifyToken)}"`):''}</div></label></div><p class="error-text" data-social-error role="alert"></p><button class="btn primary" type="submit">Lưu ứng dụng ${p.provider==='facebook'?'Facebook':'Instagram'}</button></form>`).join('')}</div></section>`;
}

// Inline 1-Click OAuth Setup Wizard (saves HTTPS origin + App ID + App Secret and immediately starts OAuth!)
function openOAuthSetupWizard(type){
 const p=platforms[type];
 if(!state.session.isSiteOwner){
  openQuickConnectModal(type);return;
 }
 const existing=state.socialApps?.providers?.find(x=>x.provider===type)||{apiVersion:'v27.0',clientId:'',configId:'',hasSecret:false};
 const curOrigin=publicOrigin().startsWith('https://')?publicOrigin():'';
 const previewOrigin=curOrigin||'https://ten-mien-cua-ban.vn';
 ui.modal('Bật kéo tài khoản OAuth 1 chạm · '+p.name,`<div class="connect-mode-tabs"><button type="button" class="connect-mode-tab" data-action="social-connect" data-type="${esc(type)}">🔑 Cách 1: Dán Token nhanh (Không cần tạo App)</button><button type="button" class="connect-mode-tab active">⚡ Cách 2: Đăng nhập OAuth 1 chạm</button></div><form data-quick-oauth="${esc(type)}" autocomplete="off"><div class="wizard-env-bar warn"><span><b>Lưu ý chuyên gia:</b> Đăng nhập OAuth của Meta yêu cầu máy chủ có địa chỉ <code>https://</code> công khai (tên miền riêng hoặc Cloudflare Tunnel) và App ID trên Meta Developers. Nếu đang chạy thử trên máy cá nhân, bạn hãy chọn <b>Cách 1: Dán Token nhanh</b> ở tab bên cạnh để chạy ngay!</span></div><div class="field"><label>Địa chỉ HTTPS công khai của máy chủ<input name="publicOrigin" type="url" required placeholder="https://tuspace.vn hoặc https://xxx.trycloudflare.com" value="${esc(curOrigin)}"></label><small>Dán Callback URL này vào Meta App: <code data-oauth-cb-preview>${esc(previewOrigin)}/oauth/${esc(type)}/callback</code></small></div><div class="two-fields"><div class="field"><label>Meta App ID<input name="clientId" required inputmode="numeric" maxlength="50" value="${esc(existing.clientId||'')}" placeholder="Ví dụ: 123456789012345"></label></div><div class="field"><label>Phiên bản Graph API<input name="apiVersion" required value="${esc(existing.apiVersion||'v27.0')}" pattern="v[0-9]{1,3}\\.0"></label></div></div>${secretInput('Meta App Secret '+(existing.hasSecret?'(đã lưu — bỏ trống để giữ)':''),'secret','Nhập App Secret từ Meta Developers',!existing.hasSecret)}${type==='facebook'?`<div class="field"><label>Login for Business Config ID (tùy chọn — bỏ trống nếu dùng quyền chuẩn)<input name="configId" inputmode="numeric" maxlength="80" value="${esc(existing.configId||'')}"></label></div>`:''}<p class="error-text" data-wizard-error role="alert"></p><div class="modal-footer"><button type="button" class="btn outline" data-action="close-modal">Hủy</button><button type="submit" class="btn primary">${icon('bolt')}Lưu & Mở đăng nhập ${p.short}</button></div></form>`,true);
}

// Master-Class Fault-Tolerant Quick Connect Dialog!
function openQuickConnectModal(type){
 const p=platforms[type]||platforms.telegram;
 const isMeta=meta(type);
 const httpsOk=!!state.socialStatus?.httpsReady;
 const oauthAvailable=isMeta&&ready(type);
 const origin=publicOrigin();

 let modeTabs='',envBanner='',guide='',fields='';

 if(isMeta){
  const existingMeta=state.socialApps?.providers?.find(x=>x.provider===type)||{};
  modeTabs=`<div class="connect-mode-tabs"><button type="button" class="connect-mode-tab active">🔑 Cách 1: Dán mã 1 lần · Dùng vĩnh viễn (Khuyên dùng)</button><button type="button" class="connect-mode-tab" data-action="${oauthAvailable?'social-start':'social-setup'}" data-type="${esc(type)}">⚡ Cách 2: ${oauthAvailable?'Đăng nhập cửa sổ '+p.short+' ngay':'Thiết lập OAuth 1 chạm'}</button></div>`;
  envBanner=`<div class="wizard-env-bar ${httpsOk?'ok':'info'}"><span>${httpsOk?`🟢 <b>HTTPS đã sẵn sàng (${esc(origin)}):</b> Hệ thống tự động đổi sang <b>Page Token vĩnh viễn</b>, kéo tới 100 hội thoại và nhận tin mới tức thời!`:`🔵 <b>Chế độ Tự động Localhost (An toàn 100% — Không khóa Checkpoint):</b> Hệ thống tự động kéo lịch sử tin nhắn (tới 100 hội thoại), <b>tự kiểm tra tin mới mỗi 20 giây</b> và cho phép <b>trả lời trực tiếp</b> ngay tại <code>localhost:5188</code> mà không cần nhập mật khẩu cá nhân!`}</span></div>`;
  guide=`<details class="wizard-guide" open><summary>📖 Hướng dẫn 4 bước tạo App & lấy mã lần đầu (60 giây — khắc phục lỗi "Không có ứng dụng")</summary><ol class="wizard-step-items"><li><b>Bước 1 (Nếu hiện bảng "Register as a Facebook developer"):</b> Bấm nút xanh <b>Register</b> trên <a href="${p.url}" target="_blank" rel="noopener noreferrer">Meta Developers ↗</a> → xác nhận Email → bấm hoàn tất đăng ký.</li><li><b>Bước 2 (Tạo 1 App cá nhân duy nhất):</b> Mở <a href="https://developers.facebook.com/apps/create/" target="_blank" rel="noopener noreferrer">Tạo Ứng dụng Meta ↗</a> → chọn <b>Other (Khác)</b> → bấm Next → chọn <b>Business (Doanh nghiệp)</b> → đặt tên bất kỳ (VD: <code>TuSpace</code>) → bấm <b>Create App</b>. <i>(Lưu ý: Facebook chỉ cấp API cho <b>Fanpage / Trang cá nhân chuyên nghiệp</b> — nếu chưa có Trang, tạo miễn phí 10 giây tại <a href="https://www.facebook.com/pages/create" target="_blank" rel="noopener noreferrer">facebook.com/pages/create ↗</a>).</i></li><li><b>Bước 3 (Lấy mã Token):</b> Quay lại <a href="${p.url}" target="_blank" rel="noopener noreferrer">Graph API Explorer ↗</a> → ở ô <b>Ứng dụng trên Meta</b> chọn <code>TuSpace</code> vừa tạo → ở mục <b>Permissions (Quyền)</b> thêm <code>pages_show_list</code>, <code>pages_manage_metadata</code>, <code>pages_messaging</code>${type==='instagram'?', <code>instagram_basic</code>, <code>instagram_manage_messages</code>':''} → bấm nút xanh <b>Generate Access Token</b> → tích chọn Trang của bạn.</li><li><b>Bước 4 (Biến thành Vĩnh viễn — không bao giờ phải làm lại):</b> Dán mã <code>EAA...</code> vào ô dưới. Nếu muốn mã <b>không bao giờ hết hạn sau 1 giờ</b>, mở <a href="https://developers.facebook.com/apps/" target="_blank" rel="noopener noreferrer">App Settings → Basic ↗</a> copy thêm <b>App ID</b> & <b>App Secret</b> điền vào khung bên dưới — máy chủ Tú Space sẽ tự nâng cấp lên <b>Page Token Vĩnh Viễn</b>!</li></ol></details>`;
  fields=`${secretInput(type==='facebook'?'Facebook User Token hoặc Page Access Token (mã EAA...)':'Instagram Access Token (mã EAA...)','token','Dán mã EAA... vào đây (hệ thống tự lọc sạch khoảng trắng)',true,'data-token-type="'+esc(type)+'"')}<div id="precheck-pages-slot"></div><details class="wizard-advanced" open><summary>♾️ Tùy chọn Nâng cấp Token Vĩnh Viễn (Điền 1 lần — Không bao giờ hết hạn)</summary><div class="two-fields" style="margin-top:12px"><div class="field"><label>Meta App ID (tự đổi sang Page Token vĩnh viễn)<input name="appId" inputmode="numeric" maxlength="50" value="${esc(existingMeta.clientId||'')}" placeholder="VD: 123456789012345 (tùy chọn)"></label></div><div class="field"><label>Phiên bản Graph API<input name="apiVersion" value="${esc(existingMeta.apiVersion||'v27.0')}" required pattern="v[0-9]{1,3}\\.0"></label></div></div>${secretInput('Meta App Secret (điền kèm App ID để đổi Token 1 giờ → Vĩnh viễn)','appSecret','Dán App Secret từ App Settings → Basic (tùy chọn)',false)}<div class="field"><label>Tên hiển thị tùy chỉnh (bỏ trống tự lấy tên Trang ${p.short})<input name="name" maxlength="100" placeholder="Tự động lấy tên chuẩn từ ${p.short}"></label></div></details>`;
 }else if(type==='telegram'){
  envBanner=`<div class="wizard-env-bar ok"><span>🟢 <b>${httpsOk?'Chế độ Webhook HTTPS tức thời':'Chế độ Localhost thông minh'}:</b> ${httpsOk?'Tự động đăng ký Webhook bảo mật lên máy chủ Telegram ngay khi bấm Liên kết!':'Tự động nhận & trả lời tin nhắn Telegram trực tiếp từ máy tính của bạn mà <b>không cần tên miền HTTPS hay mở cổng mạng</b>!'}</span></div>`;
  guide=`<div class="wizard-steps"><b>3 bước lấy mã cực dễ (30 giây):</b><ol class="wizard-step-items"><li>Mở ứng dụng Telegram tìm <a href="https://t.me/BotFather" target="_blank" rel="noopener noreferrer"><b>@BotFather ↗</b></a> → bấm <b>Start</b>.</li><li>Gửi lệnh <code>/newbot</code> (tạo mới) hoặc <code>/token</code> (lấy mã bot có sẵn).</li><li><b>Mẹo thông minh:</b> Bạn có thể sao chép <b>nguyên cả tin nhắn của @BotFather</b> dán thẳng vào ô dưới — hệ thống sẽ tự động tách đúng mã Token cho bạn!</li></ol></div>`;
  fields=`${secretInput('Mã Telegram Bot Token (hoặc dán nguyên tin nhắn từ @BotFather)','token','Ví dụ: 7123456789:AAH_xyz...',true,'data-token-type="telegram"')}<div class="field"><label>Tên hiển thị trong hộp thư (tùy chọn — để trống tự lấy tên & @username của Bot)<input name="name" maxlength="100" placeholder="Tự động lấy từ Telegram"></label></div>`;
 }else if(type==='zalo'){
  envBanner=`<div class="wizard-env-bar ${httpsOk?'ok':'warn'}"><span>${httpsOk?`🟢 <b>HTTPS sẵn sàng (${esc(origin)}):</b> Ngay sau khi lưu, bạn chỉ cần sao chép link Webhook cấp sẵn dán vào Zalo OA!`:`⚡ <b>Lưu ý mạng Web:</b> Bạn có thể lưu cấu hình Zalo OA ngay bây giờ. Để máy chủ Zalo gửi được tin nhắn về máy bạn, hãy gắn thêm tên miền HTTPS (Cloudflare Tunnel / ngrok).`}</span>${!httpsOk&&state.session.isSiteOwner?`<button type="button" class="btn outline small" data-action="social-origin-modal">Gắn HTTPS</button>`:''}</div>`;
  guide=`<details class="wizard-guide" open><summary>📖 Hướng dẫn lấy 3 thông số chuẩn từ Zalo Developers</summary><ol class="wizard-step-items"><li>Truy cập <a href="${p.url}" target="_blank" rel="noopener noreferrer">Zalo For Developers ↗</a> → chọn ứng dụng gắn với Official Account của bạn.</li><li>Lấy <b>OA ID</b>, <b>OA Access Token</b> và <b>OA Secret Key</b> (dùng để xác thực chữ ký <code>X-ZEvent-Signature</code> chống giả mạo).</li><li>Bấm <b>Liên kết vào hộp thư ngay</b> để nhận đường dẫn Webhook riêng cho kênh này.</li></ol></details>`;
  fields=`<div class="two-fields"><div class="field"><label>Zalo OA ID<input name="externalId" required maxlength="100" placeholder="Ví dụ: 1234567890123456789"></label></div><div class="field"><label>Tên hiển thị (tùy chọn)<input name="name" maxlength="100" placeholder="Ví dụ: Zalo OA Cửa hàng"></label></div></div>${secretInput('Zalo OA Access Token','token','Dán OA Access Token...',true,'data-token-type="zalo"')}${secretInput('Zalo OA Secret Key (xác thực chữ ký tin đến)','appSecret','Dán OA Secret Key của ứng dụng Zalo...',true)}`;
 }else if(type==='tiktok'){
  const tkHook=origin.replace(/\/$/,'')+'/webhooks/tiktok';
  envBanner=`<div class="wizard-env-bar ${httpsOk?'ok':'warn'}"><span>${httpsOk?`🟢 <b>Webhook TikTok sẵn sàng:</b> <code>${esc(tkHook)}</code>`:`⚡ <b>Lưu ý mạng Web:</b> TikTok Business Messaging yêu cầu Callback Webhook chạy <code>https://</code>. Bạn vẫn có thể lưu cấu hình trước ngay bên dưới.`}</span>${!httpsOk&&state.session.isSiteOwner?`<button type="button" class="btn outline small" data-action="social-origin-modal">Gắn HTTPS</button>`:''}</div>`;
  guide=`<div class="wizard-steps"><b>Địa chỉ Webhook TikTok cố định của bạn:</b><div class="webhook-copy-row"><input readonly value="${esc(tkHook)}">${btn('social-copy',icon('copy')+'Copy Webhook',`data-copy="${esc(tkHook)}"`)}</div></div>`;
  fields=`<div class="two-fields"><div class="field"><label>TikTok Business ID (open_id)<input name="externalId" required maxlength="100" placeholder="Nhập Business ID / open_id"></label></div><div class="field"><label>Tên hiển thị (tùy chọn)<input name="name" maxlength="100" placeholder="Ví dụ: TikTok Shop của tôi"></label></div></div>${secretInput('TikTok Access Token','token','Dán Access Token từ TikTok Business...',true,'data-token-type="tiktok"')}${secretInput('TikTok App / Client Secret','appSecret','Dán Client Secret để xác thực TikTok-Signature...',true)}`;
 }

 ui.modal('Liên kết thông minh · '+p.name,`${modeTabs}<form data-quick-connect="${esc(type)}" autocomplete="off"><input type="hidden" name="type" value="${esc(type)}">${envBanner}${guide}${fields}<div class="precheck-banner" data-precheck-result hidden role="status"></div><p class="error-text" data-quick-error role="alert"></p><div class="modal-footer" style="justify-content:space-between;flex-wrap:wrap"><button type="button" class="btn outline" data-action="social-precheck">🔍 Kiểm tra mã trước</button><div style="display:flex;gap:8px"><button type="button" class="btn plain" data-action="close-modal">Đóng</button><button type="submit" class="btn primary">${icon('check')}Liên kết vào hộp thư ngay</button></div></div></form>`,true);
}

function renderDiscoveredPages(form,pages,detail){
 const slot=form.querySelector('#precheck-pages-slot');
 if(!slot)return;
 slot.innerHTML=`<div class="discovered-pages-box"><b>✓ ${esc(detail||'Chọn các Fanpage muốn gom về hộp thư:')}</b><div class="discovered-pages-list">${pages.map(pg=>`<label class="discovered-page-item"><input type="checkbox" name="pageIdChoice" value="${esc(pg.id)}" checked><span><b>${esc(pg.name)}</b><small>Page ID: ${esc(pg.id)}</small></span></label>`).join('')}</div></div>`;
}

function openOriginModal(){
 const cur=publicOrigin().startsWith('https://')?publicOrigin():'';
 ui.modal('Gắn địa chỉ HTTPS nhận tin tự động 24/7',`<form data-social-origin-modal autocomplete="off"><div class="wizard-steps"><b>Khi nào cần địa chỉ HTTPS?</b><br>• <b>Website & Telegram:</b> Chạy trực tiếp ngay trên máy tính của bạn mà không cần HTTPS.<br>• <b>Facebook, Instagram, Zalo OA, TikTok:</b> Để máy chủ các hãng tự đẩy tin nhắn mới 24/7 vào hộp thư, hãy chạy <code>cloudflared tunnel --url http://localhost:5188</code> (miễn phí) hoặc trỏ tên miền VPS rồi dán địa chỉ <code>https://...</code> vào bên dưới.</div><div class="field"><label>Địa chỉ HTTPS công khai<input name="publicOrigin" type="url" placeholder="https://tuspace.vn hoặc https://ten-tunnel.trycloudflare.com" value="${esc(cur)}"></label><small>Hệ thống tự động cắt bỏ phần đường dẫn thừa nếu bạn lỡ dán kèm.</small></div><p class="error-text" data-origin-error role="alert"></p><div class="modal-footer"><button type="button" class="btn outline" data-action="close-modal">Đóng</button><button type="submit" class="btn primary">Lưu địa chỉ HTTPS</button></div></form>`);
}

export async function finishSocialLogin(){
 if(!state.session?.user)return;
 const params=new URLSearchParams(location.search),result=params.get('connection');if(!result)return;
 params.delete('connection');history.replaceState(null,'',location.pathname+(params.size?'?'+params:'')+location.hash);
 if(result!=='select'){const message={cancelled:'Bạn đã hủy cấp quyền.',empty:'Chưa tìm thấy Fanpage/tài khoản đủ quyền. Hãy kiểm tra quyền quản trị viên và thử lại.',failed:'Chưa hoàn tất cấp quyền. Kiểm tra cấu hình ứng dụng, Callback URL và thử lại.'}[result];if(message)toast(message,result!=='cancelled');return;}
 const pending=await api('social/pending');
 if(!pending.accounts?.length){toast('Phiên chọn tài khoản đã hết hạn. Hãy nhấn liên kết lại.',true);return;}
 ui.modal('Kéo tài khoản vào hộp thư chung',`<form data-social-multi autocomplete="off"><p class="modal-body-text">Tìm thấy <b>${pending.accounts.length} tài khoản</b> bạn vừa cấp quyền. Nhấn trực tiếp vào 1 tài khoản, hoặc tích chọn nhiều tài khoản để gom tất cả về hộp thư trong 1 lần!</p><div class="social-account-choices" style="display:grid;gap:10px;margin:16px 0">${pending.accounts.map(a=>`<div class="list-row" style="padding:12px 14px;border:1px solid var(--line);border-radius:10px;gap:12px"><input type="checkbox" name="accountId" value="${esc(a.id)}" checked style="width:18px;height:18px;accent-color:var(--green)"><div style="flex:1"><b>${esc(a.name||a.id)}</b><small>ID: ${esc(a.id)}</small></div><button type="button" class="btn outline small" data-action="social-complete" data-id="${esc(a.id)}">Chọn riêng</button></div>`).join('')}</div><div class="modal-footer"><button type="button" class="btn outline" data-action="close-modal">Đóng</button><button type="submit" class="btn primary">${icon('bolt')}Kéo tất cả tài khoản đã chọn (${pending.accounts.length})</button></div></form>`,true);
}

async function copyText(val){
 try{await navigator.clipboard.writeText(val);toast('Đã sao chép vào bộ nhớ tạm!');}
 catch{ui.modal('Sao chép địa chỉ',`<div class="field"><label>Chọn và sao chép<input readonly value="${esc(val)}"></label></div>`);}
}

function applyLiveTokenClean(inputEl){
 if(!inputEl||inputEl.name!=='token')return;
 const form=inputEl.closest('form');if(!form)return;
 const type=inputEl.dataset.tokenType||form.dataset.quickConnect||'';
 const hint=form.querySelector('[data-hint-for="token"]');
 const raw=inputEl.value;
 if(!raw.trim()){if(hint)hint.hidden=true;return;}
 const cleaned=cleanClientToken(type,raw);
 if(cleaned.extracted&&cleaned.token){
  inputEl.value=cleaned.token;
 }
 if(hint){
  if(type==='telegram'&&/^\d{6,16}:[A-Za-z0-9_-]{15,}$/.test(inputEl.value)){
   hint.hidden=false;hint.className='token-live-hint ok';
   hint.textContent=`✓ Đã nhận diện chuẩn định dạng Bot Token (Bot ID: ${inputEl.value.split(':')[0]})!`;
  }else if(type==='telegram'&&inputEl.value.length>4){
   hint.hidden=false;hint.className='token-live-hint warn';
   hint.textContent='Gợi ý: Bot Token chuẩn của @BotFather có dạng 123456789:AAH...';
  }else if(cleaned.extracted){
   hint.hidden=false;hint.className='token-live-hint ok';
   hint.textContent='✓ Đã tự động lọc sạch khoảng trắng / ký tự thừa khỏi mã Token!';
  }else{
   hint.hidden=true;
  }
 }
}

let tgPollBusy=false;
export function configureSocial(callbacks){
 ui=callbacks;

 // Auto-clean pasted tokens & live-update OAuth callback preview
 document.addEventListener('input',event=>{
  const el=event.target;
  if(el?.name==='token'&&el.closest('[data-quick-connect]'))applyLiveTokenClean(el);
  if(el?.name==='publicOrigin'&&el.closest('[data-quick-oauth]')){
   const prev=el.closest('[data-quick-oauth]').querySelector('[data-oauth-cb-preview]');
   const type=el.closest('[data-quick-oauth]').dataset.quickOauth;
   if(prev)prev.textContent=(cleanOriginUrl(el.value)||'https://ten-mien-cua-ban.vn')+'/oauth/'+type+'/callback';
  }
 });

 // Unified Localhost Omnichannel Auto-Sync Loop (Telegram every 7s + Facebook/Instagram every 21s when HTTPS webhook is absent)
 let autoSyncTick=0;
 if(typeof window!=='undefined'&&typeof window.setInterval==='function'){
  window.setInterval(async()=>{
   if(tgPollBusy||document.hidden||!state.session?.user||state.data?.role!=='owner')return;
   autoSyncTick++;
   const allCh=state.data?.channels||[];
   const tgChannels=allCh.filter(c=>c.type==='telegram'&&c.status!=='disabled'&&c.configured&&c.apiVersion==='poll');
   const metaChannels=(autoSyncTick%3===0&&!state.socialStatus?.httpsReady)?allCh.filter(c=>meta(c.type)&&c.status!=='disabled'&&c.configured):[];
   if(!tgChannels.length&&!metaChannels.length)return;
   tgPollBusy=true;
   try{
    let total=0;
    for(const ch of tgChannels){try{const r=await api('channels/'+ch.id+'/telegram-poll','POST',{});total+=r?.imported||0;}catch{}}
    for(const ch of metaChannels){try{const r=await api('channels/'+ch.id+'/sync','POST',{silent:true});total+=r?.imported||0;}catch{}}
    if(total>0){await refresh();ui.render();toast(`Có ${total} tin nhắn mới vừa tự động kéo về hộp thư!`);}
   }finally{tgPollBusy=false;}
  },7000);
 }

 document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-action^="social-"]');if(!button)return;
  const action=button.dataset.action,id=button.dataset.id,type=button.dataset.type;
  if(action==='social-copy'){await copyText(button.dataset.copy||'');return;}
  if(action==='social-origin-modal'){openOriginModal();return;}
  if(action==='social-connect'){openQuickConnectModal(type);return;}
  if(action==='social-setup'){openOAuthSetupWizard(type);return;}
  if(action==='social-reveal'){
   const form=button.closest('form'),inp=form?.elements?.[button.dataset.target];
   if(inp){const next=inp.type==='password'?'text':'password';inp.type=next;button.textContent=next==='password'?'👁 Hiện':'🙈 Ẩn';}
   return;
  }
  if(action==='social-paste'){
   const form=button.closest('form'),inp=form?.elements?.[button.dataset.target];
   if(!inp)return;
   try{
    const clip=await navigator.clipboard.readText();
    if(clip){inp.value=clip;applyLiveTokenClean(inp);inp.focus();}
   }catch{inp.focus();toast('Hãy nhấn Ctrl + V để dán mã vào ô đang chọn.');}
   return;
  }
  if(action==='social-precheck'){
   const form=button.closest('[data-quick-connect]');if(!form)return;
   const banner=form.querySelector('[data-precheck-result]'),errEl=form.querySelector('[data-quick-error]');
   if(errEl)errEl.textContent='';
   applyLiveTokenClean(form.elements.token);
   button.disabled=true;const origText=button.textContent;button.textContent='Đang kiểm tra…';
   try{
    const payload=Object.fromEntries(new FormData(form));
    const res=await api('channels/precheck','POST',payload);
    if(res.pages?.length){
     renderDiscoveredPages(form,res.pages,res.detail);
     if(banner)banner.hidden=true;
    }else if(banner){
     banner.hidden=false;banner.className='precheck-banner ok';
     banner.textContent=res.detail||(`✓ Đã xác minh tài khoản: ${res.accountName||res.accountId}`);
    }
   }catch(e){
    if(banner){banner.hidden=false;banner.className='precheck-banner err';banner.textContent='✕ '+e.message;}
   }finally{button.disabled=false;button.textContent=origText;}
   return;
  }

  button.disabled=true;
  try{
   if(action==='social-start'){
    if(!ready(type)){openOAuthSetupWizard(type);return;}
    const response=await api('social/'+type+'/start','POST',{});
    location.assign(response.url);return;
   }
   if(action==='social-complete'){
    const result=await api('social/complete','POST',{accountId:id});
    await refresh();await loadSocial();ui.closeModal();ui.render();
    toast(result.detail,!result.subscribed);
    try{const sync=await api('channels/'+result.id+'/sync','POST',{});await refresh();ui.render();toast('Đã kéo '+sync.imported+' tin nhắn gần nhất vào hộp thư!');}catch(e){toast('Tài khoản đã lưu. '+e.message,true);}
    return;
   }
   if(action==='social-tg-poll'){
    const res=await api('channels/'+id+'/telegram-poll','POST',{});
    await refresh();ui.render();
    toast(res.imported>0?`Đã nhận ${res.imported} tin nhắn Telegram mới vào hộp thư!`:'Chưa có tin nhắn Telegram mới nào.');
    return;
   }
   if(action==='social-sync'){
    toast('Đang lấy tin gần nhất từ nền tảng…');
    const result=await api('channels/'+id+'/sync','POST',{});
    await refresh();ui.render();
    toast('Đã thêm '+result.imported+' tin từ '+result.conversations+' hội thoại.');return;
   }
   if(action==='social-sync-deep'){
    toast('Đang quét sâu toàn bộ lịch sử tin nhắn (tối đa 100 hội thoại)…');
    const result=await api('channels/'+id+'/sync','POST',{deep:true});
    await refresh();ui.render();
    toast(`Đã quét sâu ${result.conversations} hội thoại · kéo thêm ${result.imported} tin nhắn vào hộp thư!`);return;
   }
   if(action==='social-sync-all'){
    const targets=(state.data?.channels||[]).filter(c=>(meta(c.type)||c.type==='telegram')&&c.status!=='disabled'&&c.configured);
    let total=0;
    for(const ch of targets){
     try{
      const r=ch.type==='telegram'?await api('channels/'+ch.id+'/telegram-poll','POST',{}):await api('channels/'+ch.id+'/sync','POST',{deep:true});
      total+=r.imported||0;
     }catch{}
    }
    await refresh();ui.render();
    toast(`Đã đồng bộ toàn bộ ${targets.length} kênh · thêm ${total} tin mới vào hộp thư.`);return;
   }
   if(action==='social-subscribe'){
    await api('channels/'+id+'/subscribe','POST',{});
    toast('Đã đăng ký nhận tin tự động thành công!');return;
   }
  }catch(error){toast(error.message,true);}finally{button.disabled=false;}
 });

 document.addEventListener('submit',async event=>{
  const form=event.target;
  // 1) Admin OAuth App config form
  if(form.matches('[data-social-app]')){
   event.preventDefault();const button=form.querySelector('button[type="submit"]'),error=form.querySelector('[data-social-error]');button.disabled=true;error.textContent='';
   try{await api('admin/social-apps/'+form.dataset.socialApp,'PUT',Object.fromEntries(new FormData(form)));form.elements.secret.value='';await loadSocial();ui.render();toast('Đã lưu ứng dụng. Bạn có thể nhấn kéo tài khoản ngay trong Kênh kết nối!');}catch(e){error.textContent=e.message;}finally{button.disabled=false;}
   return;
  }
  // 2) Public HTTPS Origin form (Admin page or Modal)
  if(form.matches('[data-social-origin],[data-social-origin-modal]')){
   event.preventDefault();const button=form.querySelector('button[type="submit"]'),error=form.querySelector('[data-origin-error]');button.disabled=true;if(error)error.textContent='';
   try{
    const raw=form.elements.publicOrigin?.value||'';
    const cleaned=cleanOriginUrl(raw);
    if(form.elements.publicOrigin)form.elements.publicOrigin.value=cleaned;
    await api('admin/social-origin','PUT',{publicOrigin:cleaned});
    await loadSocial();if(form.hasAttribute('data-social-origin-modal'))ui.closeModal();ui.render();toast('Đã lưu địa chỉ HTTPS công khai!');
   }catch(e){if(error)error.textContent=e.message;else toast(e.message,true);}finally{button.disabled=false;}
   return;
  }
  // 3) Inline OAuth Setup + Immediate Launch Wizard
  if(form.matches('[data-quick-oauth]')){
   event.preventDefault();const provider=form.dataset.quickOauth,button=form.querySelector('button[type="submit"]'),error=form.querySelector('[data-wizard-error]');button.disabled=true;error.textContent='';
   try{
    const data=Object.fromEntries(new FormData(form));
    data.publicOrigin=cleanOriginUrl(data.publicOrigin);
    await api('admin/social-origin','PUT',{publicOrigin:data.publicOrigin});
    await api('admin/social-apps/'+provider,'PUT',data);
    await loadSocial();ui.render();
    const start=await api('social/'+provider+'/start','POST',{});
    location.assign(start.url);
   }catch(e){error.textContent=e.message;}finally{button.disabled=false;}
   return;
  }
  // 4) 1-Step Fault-Tolerant Quick Connect Wizard (Telegram / Meta User or Page Token / Zalo / TikTok)
  if(form.matches('[data-quick-connect]')){
   event.preventDefault();const button=form.querySelector('button[type="submit"]'),error=form.querySelector('[data-quick-error]');button.disabled=true;error.textContent='';
   applyLiveTokenClean(form.elements.token);
   try{
    const payload=Object.fromEntries(new FormData(form));
    delete payload.pageIdChoice;
    const chosenPages=[...form.querySelectorAll('input[name="pageIdChoice"]:checked')].map(x=>x.value);
    if(chosenPages.length)payload.pageIds=chosenPages;
    const res=await api('channels/quick-connect','POST',payload);
    if(res.choosePages&&res.pages?.length){
     renderDiscoveredPages(form,res.pages,res.detail);
     return;
    }
    await refresh();await loadSocial();ui.render();
    if(['zalo','tiktok'].includes(payload.type)||(!res.webhookSubscribed&&payload.type!=='telegram'&&state.socialStatus?.httpsReady)){
     ui.modal('Đã liên kết '+esc(res.name)+' thành công!',`<p class="modal-body-text">${esc(res.detail)}</p><div class="field" style="margin-top:14px"><label>Địa chỉ Webhook của kênh (bấm Sao chép để dán lên nền tảng)<div class="webhook-copy-row"><input readonly value="${esc(res.webhookUrl)}">${btn('social-copy',icon('copy')+'Sao chép Webhook',`data-copy="${esc(res.webhookUrl)}"`,'primary small')}</div></label></div>${res.verifyToken?`<div class="field"><label>Verify Token<div class="webhook-copy-row"><input readonly value="${esc(res.verifyToken)}">${btn('social-copy',icon('copy')+'Sao chép Verify Token',`data-copy="${esc(res.verifyToken)}"`)}</div></label></div>`:''}<div class="modal-footer"><a class="btn outline" href="#inbox" data-action="close-modal">Mở Hộp thư chung</a><button type="button" class="btn primary" data-action="close-modal">Hoàn tất</button></div>`);
    }else{
     ui.closeModal();toast(res.detail);
    }
   }catch(e){error.textContent=e.message;}finally{button.disabled=false;}
   return;
  }
  // 5) Multi-account OAuth Complete
  if(form.matches('[data-social-multi]')){
   event.preventDefault();const button=form.querySelector('button[type="submit"]');button.disabled=true;
   try{
    const ids=[...form.querySelectorAll('input[name="accountId"]:checked')].map(x=>x.value);
    const result=await api('social/complete','POST',{accountIds:ids});
    let synced=0;
    for(const cid of result.ids||[result.id]){try{const s=await api('channels/'+cid+'/sync','POST',{});synced+=s.imported||0;}catch{}}
    await refresh();await loadSocial();ui.closeModal();ui.render();
    toast(result.detail+(synced?` Đã kéo ${synced} tin nhắn vào hộp thư!`:''),!result.subscribed);
   }catch(e){toast(e.message,true);}finally{button.disabled=false;}
  }
 });
}
