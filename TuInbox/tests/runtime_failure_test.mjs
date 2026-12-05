import assert from 'node:assert/strict';
import {Window} from './.qa/dom/node_modules/happy-dom/lib/index.js';
const win=new Window({url:'https://tuspace.test/app.html?demo=1',settings:{disableJavaScriptFileLoading:true,disableCSSFileLoading:true,disableIframePageLoading:true}});
for(const name of ['window','document','location','history','localStorage','HTMLElement','HTMLFormElement','FormData','Event','KeyboardEvent','MouseEvent','HTMLInputElement'])globalThis[name]=name==='window'?win:win[name];
globalThis.fetch=async()=>new Response('',{status:404});globalThis.setInterval=()=>0;
document.body.innerHTML='<div id="root"></div><div id="modal-root"></div><div id="toasts"></div>';
try{await import('../site/dist/app.js');assert.ok(document.body.textContent.includes('Không kết nối được máy chủ'));assert.ok(!document.querySelector('.app-shell'));assert.ok(!document.querySelector('#auth-form'));assert.ok(!localStorage.getItem('tuspace-workspace-demo-v1'));console.log('4 server-unavailable/no-demo checks passed.');}finally{await win.happyDOM.close();}
