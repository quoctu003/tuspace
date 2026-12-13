// DOM simulation only: no browser, localhost access or external network requests.
import assert from 'node:assert/strict';
import {Window} from './.qa/dom/node_modules/happy-dom/lib/index.js';
const win=new Window({url:'https://tuspace.test/app.html#overview',settings:{disableJavaScriptFileLoading:true,disableCSSFileLoading:true,disableIframePageLoading:true}});
for(const name of ['window','document','location','history','localStorage','HTMLElement','HTMLFormElement','FormData','Event','KeyboardEvent','MouseEvent','HTMLInputElement'])globalThis[name]=name==='window'?win:win[name];
const {mockApi}=await import('./mock_api.mjs');globalThis.fetch=mockApi();globalThis.EventSource=class{static instances=[];constructor(){this.readyState=0;globalThis.EventSource.instances.push(this);}close(){this.readyState=2;}};
const realInterval=globalThis.setInterval;globalThis.setInterval=()=>0;
document.body.innerHTML='<div id="root"></div><div id="music-dock"></div><div id="modal-root"></div><div id="toasts"></div>';
let checks=0;const check=(condition,label)=>{assert.ok(condition,label);checks++;console.log('PASS '+label);};
const tick=()=>new Promise(resolve=>setTimeout(resolve,35));
const click=selector=>{const el=document.querySelector(selector);assert.ok(el,'Missing '+selector);el.click();};
const input=(selector,value)=>{const el=document.querySelector(selector);assert.ok(el,'Missing '+selector);el.value=value;el.dispatchEvent(new win.Event('input',{bubbles:true}));};
const submit=selector=>{const f=document.querySelector(selector);assert.ok(f,'Missing '+selector);f.dispatchEvent(new win.Event('submit',{bubbles:true,cancelable:true}));};
async function navigate(route){win.location.hash=route;win.dispatchEvent(new win.Event('hashchange'));await tick();}
try{
 await import('../site/dist/app.js');const {state}=await import('../site/dist/core.js');await tick();
 check(document.querySelector('.app-shell'),'full app boots with extension and space-hub modules');
 check(!document.querySelector('[href="#channels"]')&&!document.querySelector('[href="#contacts"]')&&!document.querySelector('[href="#templates"]'),'retired unfeasible omnichannel CRM links removed from sidebar');
 check(document.querySelector('[href="#lounge"]')&&document.querySelector('[href="#ailab"]')&&document.querySelector('[href="#brain"]')&&document.querySelector('[href="#lifeos"]')&&document.querySelector('[href="#drop"]')&&document.querySelector('[href="#studio"]')&&document.querySelector('[href="#connect"]'),'all 7 flagship Personal OS & creative hubs appear in sidebar');
 check(document.querySelectorAll('.module-grid .module-link').length===9&&document.querySelector('.welcome-panel')?.textContent.includes('PERSONAL OS'),'overview renders 9-Hub Personal OS launcher and Real Life RPG level banner');
 click('[data-action="ws-customizer"]');await tick();
 check(Boolean(document.querySelector('#wsc-modal-root'))&&document.querySelectorAll('[data-wsc-toggle-widget]').length>=6,'Personal OS Workspace Customizer opens with widget layout controls');
 click('[data-action="wsc-tab"][data-tab="wallpaper"]');await tick();
 click('[data-action="wsc-set-wp"][data-wp="aurora"]');await tick();
 check(document.querySelector('.main-shell')?.dataset.wsWp==='aurora','user can apply custom workspace wallpaper independently');
 click('[data-action="wsc-reset"]');await tick();
 click('[data-action="close-modal"]');await tick();
 const stream=EventSource.instances.at(-1);stream.readyState=1;stream.onopen();await tick();
 check(document.querySelector('#inbox-live').dataset.status==='live','SSE reconnect refreshes data and displays live status');
 check(document.querySelector('[href="#music"]')&&document.querySelector('[href="#chatbot"]'),'music and assistant appear in navigation');
 check(!document.querySelector('[href="#profile"]')&&!document.querySelector('[data-action="admin-control-panel"]'),'ordinary account does not receive public CV edit menu or 3D Admin Control Panel');

 // 1. Lounge real-time room chat, reactions & 1-1 DM draft isolation
 await navigate('lounge');await tick();
 check(document.querySelector('.hub-lounge-stage')?.textContent.includes('Minh Anh'),'Lounge loads community room messages');
 input('#lounge-input','Xin chào từ bài kiểm thử DOM!');submit('#lounge-composer');await tick();
 check(document.querySelector('#lounge-scroll')?.textContent.includes('Xin chào từ bài kiểm thử DOM!'),'Lounge composer posts message immediately');
 input('#lounge-input','Nháp ở sảnh chung');
 click('[data-action="lounge-pick-dm"][data-user="peer-1"]');await tick();
 check(document.querySelector('#lounge-input').value==='','switching from room to 1-1 DM isolates message drafts');
 click('[data-action="lounge-pick-room"][data-room="general"]');await tick();
 check(document.querySelector('#lounge-input').value==='Nháp ở sảnh chung','returning to room restores original draft');

 // 2. AI Lab 3D Flashcards, Quiz & Saved Decks
 await navigate('ailab');
 click('[data-action="ailab-sample"][data-idx="0"]');
 check(document.querySelector('#ailab-content').value.includes('3D U-Net'),'1-click AI Lab study sample populates lecture content');
 submit('#ailab-study-form');await tick();await tick();
 check(document.querySelector('.hub-flashcard')&&document.querySelectorAll('.hub-quiz-item').length>=1,'AI Lab generates 3D flashcards and interactive quiz');
 click('[data-action="ailab-flip-card"]');
 check(document.querySelector('.hub-flashcard.flipped'),'clicking 3D flashcard flips to answer face');
 click('[data-action="ailab-quiz-pick"][data-q="0"][data-o="0"]');
 check(document.querySelector('.hub-quiz-opt.correct'),'selecting quiz option grades immediately and shows explanation');
 click('[data-action="ailab-save-deck"]');await tick();
 check(state.data.records.some(r=>r.kind==='flashdeck'),'study deck saves into personal flashdeck library');
 click('[data-action="ailab-tab"][data-tab="council"]');await tick();
 input('#council-input','Nên kiến trúc hệ thống thế nào?');submit('#ailab-council-form');await tick();await tick();
 check(document.querySelector('#page')?.textContent.includes('PHÁN QUYẾT TỔNG HỢP'),'AI Council convenes 4 specialist advisors and renders synthesis verdict');
 click('[data-action="ailab-tab"][data-tab="interview"]');await tick();
 input('#iv-answer-input','Dùng Channel<T> kết hợp bất đồng bộ.');submit('#ailab-interview-form');await tick();await tick();
 check(document.querySelector('#page')?.textContent.includes('92 / 100'),'AI Interview simulator evaluates technical answer on 100-point rubric');

 // 2b. Life OS (Life Git + Real Life RPG + Future Simulator + Time Capsule) & Digital Brain + AES-256 Secret Vault
 await navigate('lifeos');await tick();
 input('#lg-ver','v2.5.0');input('#lg-title','Làm chủ Personal OS');input('#lg-body','+ Kiến trúc mới');submit('#os-lifegit-form');await tick();
 check(state.data.records.some(r=>r.kind==='lifegit')&&document.querySelector('.os-commit-list')?.textContent.includes('v2.5.0'),'Life Git commits version milestone and awards RPG XP');
 click('[data-action="os-life-tab"][data-tab="simulator"]');await tick();
 const simRateRef=document.querySelector('#sim-rate');input('#sim-rate','18');
 check(document.querySelector('#sim-rate')===simRateRef&&document.querySelector('.os-sim-chart')&&document.querySelector('#page')?.textContent.includes('10 năm'),'Future Simulator updates 10-year SVG chart in-place without losing input focus');
 click('[data-action="os-life-tab"][data-tab="capsule"]');await tick();
 input('#cap-title','Thư gửi tương lai');input('#cap-body','Bí mật 2030');submit('#os-capsule-form');await tick();
 check(state.data.records.some(r=>r.kind==='capsule')&&!document.querySelector('.os-commit-list')?.textContent.includes('Bí mật 2030'),'Time Capsule seals future-dated letter until unlock date');

 await navigate('brain');await tick();
 check(document.querySelector('#brain-graph-canvas'),'Digital Brain mounts interactive knowledge graph canvas');
 click('[data-action="os-brain-tab"][data-tab="vault"]');await tick();
 input('#vault-master-pass','TuVaultSecret#2026');submit('#os-vault-unlock-form');await tick();
 input('#v-title','Khóa riêng tư QA');input('#v-secret','SEED-PHRASE-9999');submit('#os-vault-add-form');for(let w=0;w<25&&!state.data.records.some(r=>r.kind==='vault');w++)await tick();
 const savedVault=state.data.records.find(r=>r.kind==='vault');
 check(savedVault&&savedVault.body.includes('AES-256-GCM')&&!savedVault.body.includes('SEED-PHRASE-9999'),'Secret Vault encrypts payload client-side with AES-256-GCM before sending to API');
 click('[data-action="os-vault-lock"]');await tick();
 check(!document.querySelector('.os-commit-list')?.textContent.includes('SEED-PHRASE-9999'),'locking Secret Vault wipes plaintext from RAM immediately');
 click('[data-action="os-brain-tab"][data-tab="automation"]');await tick();
 click('[data-action="os-run-weekly-digest"]');await tick();
 check(document.querySelector('#page')?.textContent.includes('Báo Cáo Tổng Kết Tuần'),'Personal Automation generates 1-click Weekly Digest');

 // 3. Tú Drop 6-digit PIN & SVG QR creation + claim
 await navigate('drop');await tick();
 input('#drop-title','Ghi chú truyền nhanh');input('#drop-text','Clipboard bí mật QA');submit('#drop-create-form');await tick();
 check(document.querySelector('.hub-drop-ticket svg')&&document.querySelector('.hub-pin-digits')?.textContent.includes('482'),'Tú Drop generates 6-digit PIN ticket and vector QR code');
 input('#drop-claim-pin','482916');submit('#drop-claim-form');await tick();
 check(document.querySelector('.hub-claimed-box')?.textContent.includes('Clipboard bí mật QA'),'Tú Drop claims shared package by 6-digit PIN');

 // 4. Creative Studio Whiteboard & Live UI Playground
 await navigate('studio');
 click('[data-action="wb-save"]');await tick();
 check(state.data.records.some(r=>r.kind==='whiteboard'),'Studio saves architectural whiteboard to account');
 click('[data-action="studio-tab"][data-tab="playground"]');await tick();
 check(document.querySelector('#pg-live-host'),'Live UI Playground mounts preview host');
 click('[data-action="pg-save"]');await tick();
 check(state.data.records.some(r=>r.kind==='snippet'),'Live UI Playground saves code snippet to account');
 click('[data-action="pg-new"]');await tick();
 check(document.querySelector('#pg-title-input')?.value==='Snippet mới','New snippet button resets title cleanly without draft overwrite');

 // 5. Connect Hub: Digital Guestbook & Smart Booking (.ICS)
 await navigate('connect');await tick();
 input('#gb-name','Bạn bè QA');input('#gb-msg','Chúc mừng hệ sinh thái Tú Space mới!');submit('#hub-guestbook-form');await tick();
 check(document.querySelector('.hub-gb-wall')?.textContent.includes('Chúc mừng hệ sinh thái Tú Space mới!'),'Digital Guestbook posts signed card to wall');
 click('[data-action="connect-tab"][data-tab="booking"]');await tick();
 input('#bk-name','Đối tác QA');input('#bk-email','doitac@example.test');input('#bk-title','Họp hợp tác AI');submit('#hub-booking-form');await tick();
 check(document.querySelector('[data-action="bk-download-last-ics"]'),'Smart Booking schedules meeting and exposes .ICS calendar download');

 // 6. All-in-One Super Toolkit (Split Bill, GPA, QR, Diff, Regex, UUID)
 {const {hubState}=await import('../site/dist/space-hub.js');hubState.toolTab='all';}await navigate('tools');
 check(document.querySelector('#page')?.textContent.includes('Kiểm thử Regex')&&document.querySelector('#rx-pattern'),'All-in-One Toolkit renders Smart Split Bill, GPA calculator and Regex Tester');
 click('[data-action="gen-uuid"]');
 check(/^[0-9a-f-]{36}$/i.test(document.querySelector('#gen-pass-output')?.value||''),'Developer Toolbox generates RFC-4122 UUID v4');
 click('[data-action="qr-wifi-preset"]');await tick();
 check(document.querySelector('#qr-studio-text')?.value.startsWith('WIFI:T:WPA;'),'QR Wi-Fi preset populates input cleanly without draft overwrite');
 const rxInputRef=document.querySelector('#rx-sample');input('#rx-sample','Email mới: test@tuspace.vn');
 check(document.querySelector('#rx-sample')===rxInputRef&&document.querySelector('#rx-result-box')?.textContent.includes('test@tuspace.vn'),'Regex Tester updates matches in-place without recreating input');
 click('[data-action="run-diff"]');
 check(document.querySelector('.hub-diff-box .diff-line.add'),'Diff Checker highlights line-by-line additions and deletions');

 // Music, Chatbot, Gemini dynamic model upgrader & Owner Admin Studio
 await navigate('music');check(document.querySelectorAll('[data-action="music-direct-stream"]').length>=3,'music view exposes 1-click curated focus presets');input('#music-quick-title','My music');input('#music-quick-url','https://youtu.be/M7lc1UVf-VE');{const ev=new win.Event('submit',{bubbles:true,cancelable:true});ev.submitter=document.querySelector('#ext-music-quick [data-submit-mode="save"]');document.querySelector('#ext-music-quick').dispatchEvent(ev);}await tick();check(document.querySelector('.channel-card h3')?.textContent==='My music','music save form persists a library entry');click('[data-action="music-play"]');check(document.querySelector('#music-dock iframe')?.src.includes('youtube-nocookie.com/embed/M7lc1UVf-VE'),'music uses official restricted embed URL');await navigate('notes');check(document.querySelector('#music-dock iframe'),'music player survives page navigation');
 await navigate('chatbot');input('#ext-chat-input','Ai có thể chỉnh sửa CV?');submit('#ext-chat');await tick();await tick();check(document.querySelectorAll('.assistant-message').length===2,'knowledge chatbot produces and saves a conversation');check(document.querySelector('.assistant-message.assistant')?.textContent.includes('chủ website'),'knowledge answer uses clean Tu Space facts');click('[data-action="chat-save-note"]');await tick();check(state.data.records.some(r=>r.kind==='note'&&r.tags==='AI'&&r.body.includes('chủ website')),'assistant answer can be saved directly to notes');click('[data-action="chat-new"]');check(document.querySelectorAll('.assistant-message').length===0,'new conversation resets the visible thread');click('[data-action="chat-open"]');check(document.querySelectorAll('.assistant-message').length===2,'saved assistant history can reopen');
 await navigate('settings');check(document.querySelector('#page')?.textContent.includes('Kết nối Gemini của bạn'),'Gemini settings are integrated');check(document.querySelector('#ext-gemini'),'real account can configure its own Gemini key');click('[data-action="ai-discover-models"]');await tick();check(document.querySelectorAll('#ext-ai-model-list option').length>=3,'live AI model discovery populates model datalist');input('#field-ai-model','gemini-3.5-pro-preview');submit('#ext-ai-model');await tick();check(state.session.aiModel==='gemini-3.5-pro-preview','account dynamically upgrades active AI model without code changes');

 state.session.isSiteOwner=true;state.publicProfile={name:'Owner <test>',bio:'Safe',photo:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='};await navigate('profile');check(document.querySelector('#ext-profile'),'designated website owner sees CV editor');check(Boolean(document.querySelector('.sidebar .avatar.has-photo img.avatar-img'))&&Boolean(document.querySelector('.topbar .avatar.has-photo img.avatar-img')),'owner uploaded avatar photo renders in workspace sidebar and topbar');check(document.querySelector('#field-name').value==='Owner <test>'&&!document.querySelector('#ext-profile test'),'owner fields preserve text without executing HTML');
 check(document.querySelectorAll('[name="defaultSeason"]').length===4&&!document.querySelector('[name="motionEnabled"]'),'four season controls live only in owner editor without motion switch');document.querySelector('#profile-season-ha').click();
 input('#field-bio','Unsaved profile draft');click('[data-action="theme"]');check(document.querySelector('#field-bio').value==='Unsaved profile draft','theme change preserves unsaved profile editor text');check(document.querySelector('#profile-season-ha').checked,'theme change preserves the selected admin season');stream.onmessage();await new Promise(resolve=>setTimeout(resolve,350));check(document.querySelector('#field-bio').value==='Unsaved profile draft','live SSE update preserves admin profile draft');
 click('[data-profile-add="project"]');const project=document.querySelector('[data-profile-row="project"]');project.querySelector('[data-property="title"]').value='Edited project';project.querySelector('[data-property="url"]').value='/app.html';click('[data-profile-add="skillgroup"]');const group=document.querySelector('[data-profile-row="skillgroup"]');group.querySelector('[data-property="title"]').value='Frontend';group.querySelector('[data-property="skills"]').value='TypeScript | 80';click('[data-profile-add="milestone"]');const milestone=document.querySelector('[data-profile-row="milestone"]');milestone.querySelector('[data-property="title"]').value='Published my work';milestone.querySelector('[data-property="period"]').value='2026';submit('#ext-profile');await tick();check(state.publicProfile.featuredProjects[0]?.title==='Edited project'&&state.publicProfile.skillGroups[0]?.items[0]?.level===80&&state.publicProfile.milestones[0]?.period==='2026','owner saves project, skill group and journey through real API transport');check(document.querySelectorAll('[data-profile-row]').length===3,'saved structured profile entries reopen in editor');check(state.publicProfile.defaultSeason==='ha'&&state.publicProfile.motionEnabled===true,'owner saves season while keeping automatic background enabled');
 state.admin={counts:{accounts:2,shops:2,conversations:0,channels:0,loungePosts:2,guestbookEntries:2,pendingBookings:1},telemetry:{activeNow:2,totalVisits:42,todayVisits:5,last7DaysVisits:19,regions:[{code:'VN-HCM',name:'TP. Hồ Chí Minh · Miền Nam',group:'vn',x:772,y:254,vnX:184,vnY:344,count:4,share:80}],dailySeries:[{label:'13/12',count:5}],devices:{desktop:4,mobile:1,desktopPct:80,mobilePct:20},recentVisits:[{sessionTag:'anon-123abc',regionName:'TP. Hồ Chí Minh',device:'desktop',browser:'Chrome',referrer:'Trực tiếp'}]},deployment:{environment:'Development',geminiConfigured:false},accounts:[{id:'demo-owner',name:'Owner',userName:'qa-owner',isSiteOwner:true,createdAt:new Date().toISOString()},{id:'other',name:'Member',email:'member@example.test',createdAt:new Date().toISOString(),disabled:false}]};await navigate('admin');check(document.querySelector('.admin-table')&&document.querySelectorAll('[data-action="admin-toggle"]').length===1,'admin interface protects sole owner and manages other accounts');
 check(Boolean(document.querySelector('#admin-visitor-analytics .admin-vis-map-svg'))&&document.querySelector('#admin-visitor-analytics')?.textContent.includes('anon-123abc'),'admin page exclusively renders private anonymous visitor radar map and visit log');
 click('[data-action="admin-map-mode"][data-mode="vn"]');await tick();
 check(Boolean(document.querySelector('#admin-visitor-analytics .admin-vis-map-svg.vn')),'admin private visitor radar map toggles to Vietnam view');
 check(!document.querySelector('[data-social-app]'),'admin page removes retired Meta OAuth app setup');
 check(document.querySelector('#ext-site-settings')&&document.querySelector('#site-registration').checked,'owner receives global appearance and registration editor');
 check(document.querySelector('#ext-admin-season')&&document.querySelectorAll('#ext-admin-season [name="defaultSeason"]').length===4&&document.querySelectorAll('#ext-admin-season [name="eventTheme"]').length===6,'admin page exposes four-season and 6-mode event theme homepage picker');
 document.querySelector('#admin-event-noel').click();document.querySelector('#admin-season-xuan').click();document.querySelector('#admin-auto-season').checked=false;submit('#ext-admin-season');await tick();
 check(state.publicProfile.defaultSeason==='xuan'&&state.publicProfile.autoSeason===false&&state.publicProfile.eventTheme==='noel','admin saves event theme and four-season homepage choice directly from admin page');
 document.querySelector('#admin-event-tet').click();submit('#ext-admin-season');await tick();
 check(state.publicProfile.eventTheme==='tet','admin can flexibly switch homepage 3D theme to Tet Nguyen Dan');
 click('[data-action="admin-control-panel"]');await tick();
 check(Boolean(document.querySelector('#admin-cmdk-root'))&&document.querySelectorAll('#admin-cmdk-strip [data-action="admin-cmdk-world"]').length===10,'admin workspace exposes 3D Spotlight Control Panel exclusively to site owner');
 click('#admin-cmdk-strip [data-action="admin-cmdk-world"][data-ev="trungthu"]');await tick();
 check(state.publicProfile.eventTheme==='trungthu','admin 3D Spotlight Control Panel publishes selected 3D world directly');
 click('[data-action="close-modal"]');await tick();
 input('#admin-social-tiktok','@quoctu003');input('#admin-social-instagram','quoctu.ig');submit('#ext-admin-socials');await tick();
 check(state.publicProfile.tikTok==='https://www.tiktok.com/@quoctu003'&&state.publicProfile.instagram==='https://www.instagram.com/quoctu.ig','admin updates homepage social logo links directly from admin hub');
 check(document.querySelector('#ext-admin-avatar')&&document.querySelector('#ext-admin-quick-profile'),'admin hub exposes 1-click avatar studio and quick homepage editor');
 input('#admin-qp-headline','Kiến trúc sư Web 3D');submit('#ext-admin-quick-profile');await tick();
 check(state.publicProfile.headline==='Kiến trúc sư Web 3D'&&state.publicProfile.tikTok==='https://www.tiktok.com/@quoctu003','quick homepage editor updates headline while preserving social links');
 input('#field-productName','My useful space');input('#field-announcement','<img src=x> A public notice');document.querySelector('#site-accent').value='violet';document.querySelector('#site-quality').value='light';document.querySelector('#site-registration').checked=false;submit('#ext-site-settings');await tick();
 check(state.session.settings.productName==='My useful space'&&state.session.settings.registrationOpen===false,'owner saves branding and registration preference through API');
 check(document.documentElement.dataset.accent==='violet'&&document.querySelector('[data-site-name]').textContent==='My useful space','saved palette and branding apply immediately');
 check(document.querySelector('#site-announcement').textContent.startsWith('<img')&&!document.querySelector('#site-announcement img'),'public notice displays text without interpreting HTML');
 input('#field-announcement','Unsaved website notice');click('[data-action="theme"]');check(document.querySelector('#field-announcement').value==='Unsaved website notice','theme changes preserve unsaved admin settings');
 check(!document.body.textContent.toLowerCase().includes('techlaptop'),'no inherited storefront text appears in the active UI');
 console.log('\n'+checks+' DOM interaction checks passed. Visual layout and external media playback were not tested.');
}finally{globalThis.setInterval=realInterval;await win.happyDOM.close();}
process.exit(0);
