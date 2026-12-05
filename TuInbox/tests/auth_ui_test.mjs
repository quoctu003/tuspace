// Auth screens use the server session policy; no live browser or service is opened.
import assert from 'node:assert/strict';
import {Window} from './.qa/dom/node_modules/happy-dom/lib/index.js';
const win=new Window({url:'https://tuspace.test/app.html?auth=register',settings:{disableJavaScriptFileLoading:true,disableCSSFileLoading:true}});
for(const name of ['window','document','location','history','localStorage','HTMLElement','HTMLFormElement','FormData','Event','KeyboardEvent','MouseEvent','HTMLInputElement'])globalThis[name]=name==='window'?win:win[name];
globalThis.setInterval=()=>0;
const session={csrf:'test',user:null,isSiteOwner:false,canSetupOwner:false,settings:{productName:'My Space',registrationOpen:true}};
globalThis.fetch=async path=>{
 if(path==='/api/session')return Response.json(session);
 if(path==='/api/social/status')return Response.json({providers:[]});
 throw new Error('Unexpected request '+path);
};
document.body.innerHTML='<div id="root"></div><div id="modal-root"></div><div id="toasts"></div>';
let checks=0;const check=(ok,label)=>{assert.ok(ok,label);checks++;console.log('PASS '+label);};
try{
 await import('../site/dist/app.js');
 const {state}=await import('../site/dist/core.js');
 check(document.querySelector('#auth-form')?.dataset.mode==='register','public signup renders without site owner privileges');
 check(document.querySelector('[name="email"]')&&document.querySelector('[name="shopName"]')&&document.querySelector('[name="password"]').minLength===12,'signup collects real account and workspace credentials');
 document.querySelector('[data-action="toggle-auth-pass"]').click();
 check(document.querySelector('[name="password"]').type==='text','password visibility toggle works on signup form');
 document.querySelector('[data-action="toggle-auth-pass"]').click();
 check(!document.querySelector('[name="role"],a[href*="auth=owner"]'),'public signup cannot choose an administrator role');
 check(document.querySelector('[data-site-name]').textContent==='My Space','auth screen uses owner configured branding');
 state.session.settings.registrationOpen=false;window.dispatchEvent(new Event('hashchange'));
 check(!document.querySelector('#auth-form')&&document.body.textContent.includes('Đăng ký đang tạm đóng'),'closed signup shows an explicit message and no account form');
 history.replaceState({},'','/app.html?auth=login#ailab');window.dispatchEvent(new Event('hashchange'));
 check(document.querySelector('#auth-form')?.dataset.mode==='login'&&!document.querySelector('.app-shell')&&document.body.textContent.includes('AI Lab'),'internal feature routes strictly require login and preserve target destination');
 check(Boolean(document.querySelector('#auth-form [name="remember"]')),'login form exposes opt-in remember-me control');
 check(document.querySelector('[name="password"]').autocomplete==='current-password','login supports password managers');
 check(document.querySelector('a[href*="auth=register"]').parentElement.hidden,'closed registration is hidden on login screen');
 history.replaceState({},'','/app.html?auth=recover');window.dispatchEvent(new Event('hashchange'));
 check(document.querySelector('#auth-form')?.dataset.mode==='recover-password'&&document.querySelector('[name="code"]'),'password recovery remains accessible');
 console.log(checks+' auth interface checks passed.');
}finally{await win.happyDOM.close();}
