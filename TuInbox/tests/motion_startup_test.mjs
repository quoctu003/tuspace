// Regression: the 3D scene starts before profile/settings APIs settle.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from './.qa/dom/node_modules/happy-dom/lib/index.js';
let checks=0;const check=(ok,label)=>{assert.ok(ok,label);checks++;console.log('PASS '+label);};
for(const mode of ['slow','unavailable']){
 const win=new Window({url:'https://tuspace.test',settings:{disableJavaScriptFileLoading:true,disableCSSFileLoading:true,disableIframePageLoading:true}});
 for(const name of ['window','document','location','localStorage','FormData','Event'])globalThis[name]=name==='window'?win:win[name];
 Object.defineProperty(globalThis,'navigator',{value:{hardwareConcurrency:8},configurable:true});
 Object.assign(globalThis,{innerWidth:1440,innerHeight:900,devicePixelRatio:2,scrollY:0});
 globalThis.addEventListener=win.addEventListener.bind(win);
 globalThis.matchMedia=()=>({matches:false,addEventListener(){}});
 const callbacks=new Map();let next=0,frames=0;
 globalThis.requestAnimationFrame=fn=>{callbacks.set(++next,fn);return next;};globalThis.cancelAnimationFrame=id=>callbacks.delete(id);
 document.write(readFileSync(new URL('../site/dist/index.html',import.meta.url),'utf8'));
 const styles=document.createElement('style');styles.textContent=readFileSync(new URL('../site/dist/portfolio.css',import.meta.url),'utf8');document.head.append(styles);
 document.querySelector('#magic').getContext=()=>({setTransform(){},clearRect(){frames++;},beginPath(){},arc(){},fill(){},moveTo(){},lineTo(){},stroke(){}});
 const pending=new Map();globalThis.fetch=path=>{
  if(path==='/api/public/profile'||path==='/api/public/settings')return new Promise(resolve=>pending.set(path,resolve));
  if(path==='/api/session')return Promise.resolve(Response.json({user:null,isSiteOwner:false}));
  throw new Error('Unexpected request '+path);
 };
 win.setInterval=()=>0;
 try{
  const loading=import('../site/dist/portfolio.js?startup='+mode);
  for(let i=0;i<100&&!pending.has('/api/public/profile');i++)await new Promise(resolve=>setTimeout(resolve,10));
  check(pending.size===2,'profile and settings are still pending: '+mode);
  check(document.querySelectorAll('.game-object').length===10&&document.body.classList.contains('motion-ready'),'3D objects exist before the first API response: '+mode);
  check(win.getComputedStyle(document.querySelector('.playing-card')).animation.includes('card-spin')&&win.getComputedStyle(document.querySelector('.die')).animation.includes('die-spin'),'cards and dice have automatic CSS rotation: '+mode);
  const tick=time=>{const jobs=[...callbacks.values()];callbacks.clear();jobs.forEach(fn=>fn(time));};
  tick(100);const x=document.querySelector('#game-world').style.getPropertyValue('--px');tick(150);
  check(frames===2&&document.querySelector('#game-world').style.getPropertyValue('--px')!==x,'scene moves while network requests are pending: '+mode);
  const first=document.querySelector('.game-object');
  pending.get('/api/public/settings')(Response.json({motionQuality:'light'}));
  pending.get('/api/public/profile')(mode==='slow'?Response.json({name:'Owner',headline:'My work',bio:'Real profile',defaultSeason:'thu',autoSeason:false,contactEnabled:false,featuredProjects:[],skillGroups:[],milestones:[]}):Response.json({error:'Offline'},{status:503}));
  await loading;
  check(callbacks.size===1&&document.querySelector('.game-object')===first,'API completion preserves one running scene: '+mode);
  if(mode==='slow')check(document.documentElement.dataset.season==='thu'&&document.querySelectorAll('.game-object').length===5,'loaded admin preferences update the active scene');
  else check(!document.body.classList.contains('motion-paused')&&!document.querySelector('#profile-status').hidden,'API error keeps motion running and reports the profile error');
 }finally{await win.happyDOM.close();}
}
console.log(checks+' immediate 3D startup checks passed. Browser pixels and frame rate were not measured.');
process.exit(0);
