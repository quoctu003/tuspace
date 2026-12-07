import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
globalThis.document={body:{classList:{contains:()=>false}},addEventListener:()=>{}};
const {state}=await import('../site/dist/core.js');
const {musicEmbed,extraViews,configureExtensions,aiSettings}=await import('../site/dist/extensions.js');
const {shell}=await import('../site/dist/views.js');
state.data=JSON.parse(readFileSync(new URL('./fixtures/inbox.json',import.meta.url),'utf8'));
state.session={user:{id:'demo-owner',name:'Đỗ Quốc Tú'},shopId:'demo-shop',shops:[{id:'demo-shop',name:'Tú Studio'}],isSiteOwner:false};state.demo=false;
configureExtensions({field:(n)=>'<label>'+n+'</label>',textarea:n=>'<label>'+n+'</label>'});
let checks=0;
for(const [url,provider] of [['https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M','Spotify'],['https://open.spotify.com/intl-vi/track/0123456789','Spotify'],['https://youtu.be/M7lc1UVf-VE','YouTube'],['https://www.youtube.com/watch?v=M7lc1UVf-VE','YouTube'],['https://www.youtube.com/playlist?list=PLtest123','YouTube Playlist']]){const embed=musicEmbed(url);assert.equal(embed?.provider,provider);assert.ok(embed.src.startsWith(provider==='Spotify'?'https://open.spotify.com/embed/':'https://www.youtube-nocookie.com/embed/'));checks++;}
for(const url of ['javascript:alert(1)','https://open.spotify.com.evil.test/track/abc','https://www.youtube.com.evil.test/watch?v=M7lc1UVf-VE','http://youtu.be/M7lc1UVf-VE','https://youtube.com/invalid?v=M7lc1UVf-VE','https://open.spotify.com/track/abc/extra','https://youtube.com/watch?v=bad']){const e=musicEmbed(url);assert.ok(e===null||e.kind==='external'||(e.kind==='iframe'&&/^https:\/\/(open\.spotify\.com\/embed\/|www\.youtube-nocookie\.com\/embed\/)/.test(e.src)));checks++;}
for(const [route,view]of Object.entries(extraViews)){state.route=route;const html=shell(view());assert.ok(!html.includes('undefined'));assert.ok(!html.includes('TechLaptop'));checks++;}
assert.ok(extraViews.profile().includes('không có quyền'));checks++;
state.session.isSiteOwner=true;state.publicProfile={name:'Test owner',bio:'CV'};assert.ok(extraViews.profile().includes('id="ext-profile"'));checks++;
assert.ok(aiSettings().includes('id="ext-gemini"'));checks++;
state.data.records.push({id:'music-qa',kind:'music',title:'<img onerror=alert(1)>',body:'https://youtu.be/M7lc1UVf-VE',createdAt:new Date().toISOString()});assert.ok(extraViews.music().includes('&lt;img'));checks++;
const knowledge=JSON.parse(readFileSync(new URL('../site/dist/chatbot-knowledge.json',import.meta.url)));assert.equal(knowledge.site,'Tú Space');assert.ok(!('products' in knowledge));assert.ok(!JSON.stringify(knowledge).toLowerCase().includes('techlaptop'));checks++;
const css=readFileSync(new URL('../site/dist/styles.css',import.meta.url),'utf8');assert.ok(css.includes('.assistant-mobile-history{display:none}'));checks++;
console.log(checks+' music URL, assistant, owner UI and clean knowledge checks passed.');
