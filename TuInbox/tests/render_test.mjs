import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {state,renderRichText} from '../site/dist/core.js';
import {views,shell} from '../site/dist/views.js';
import {hubState} from '../site/dist/space-hub.js';
import {renderQrSvg} from '../site/dist/qr-svg.js';
globalThis.document={body:{classList:{contains:()=>false}}};
const fixture=JSON.parse(readFileSync(new URL('./fixtures/inbox.json',import.meta.url),'utf8'));
state.data=fixture;state.session={user:{id:'demo-owner',name:'Đỗ Quốc Tú',email:'tu@example.test'},shopId:'demo-shop',shops:[{id:'demo-shop',name:'Tú Studio'}],aiEnabled:false};state.demo=false;
let checks=0;
for(const route of Object.keys(views)) {state.route=route;const html=shell(views[route]());assert.ok(html.includes('Tú')||html.includes('tú'));assert.ok(!html.includes('undefined'),'undefined output in '+route);checks++;}
const text='<img src=x onerror=alert(1)>';
hubState.messages=[{id:'m-xss',room:'general',senderId:'u1',senderName:text,content:text,kind:'text',pinned:false,reactions:{},createdAt:'2026-01-01T00:00:00Z'}];
const loungeHtml=views.lounge();
assert.ok(loungeHtml.includes('&lt;img')&&!loungeHtml.includes(text),'Lounge safely escapes untrusted HTML');checks++;
const rich=renderRichText('**Xin chào** `<script>`\n- Mục 1\n<img src=x onerror=alert(1)>');assert.ok(rich.includes('<strong>Xin chào</strong>')&&rich.includes('<code>&lt;script&gt;</code>')&&rich.includes('<li>Mục 1</li>')&&rich.includes('&lt;img'));assert.ok(!rich.includes('<img'));checks++;
const qrSvg=renderQrSvg('https://tuspace.local/drop?pin=482916');
assert.ok(qrSvg.startsWith('<svg')&&qrSvg.includes('<path d="M'),'Pure SVG QR generator produces valid vector modules');checks++;
state.data.records.push({id:'overdue-qa',kind:'task',title:'Việc quá hạn',body:'',status:'todo',date:'2020-01-01T00:00:00Z',tags:'QA',amount:0,createdAt:'2020-01-01T00:00:00Z',updatedAt:'2020-01-01T00:00:00Z'});assert.ok(views.tasks().includes('Quá hạn'));assert.ok(views.finance().includes('Chi tiêu theo danh mục'));assert.ok(views.files().includes('Dung lượng không gian đã dùng'));checks++;
assert.ok(!views.inbox&&!views.channels&&!views.contacts&&!views.templates&&!views.reports,'retired unfeasible CRM views removed from active workspace');checks++;
state.data={...fixture,contacts:[],conversations:[],messages:[],records:[],files:[],templates:[],audits:[],channels:[]};
for(const route of Object.keys(views)){state.route=route;assert.ok(shell(views[route]()).length>100);checks++;}
console.log(checks+' rendering, QR vector and XSS escaping checks passed. Browser layout was not verified.');
