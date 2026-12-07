// Canvas lifecycle/performance budgets simulated without browser access or network calls.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from './.qa/dom/node_modules/happy-dom/lib/index.js';
import {startMotion} from '../site/dist/portfolio-motion.js';
let checks=0;const check=(value,label)=>{assert.ok(value,label);checks++;console.log('PASS '+label);};
for(const mode of ['desktop','mobile','light']){
 const mobile=mode==='mobile',light=mode==='light';
 Object.defineProperty(globalThis,'navigator',{value:{hardwareConcurrency:8},configurable:true});
 const win=new Window({url:'https://tuspace.test',settings:{disableJavaScriptFileLoading:true,disableCSSFileLoading:true}});
 for(const name of ['window','document','localStorage','Event'])globalThis[name]=name==='window'?win:win[name];
 document.write(readFileSync(new URL('../site/dist/index.html',import.meta.url),'utf8'));
 globalThis.innerWidth=mobile?390:3840;globalThis.innerHeight=mobile?844:2160;globalThis.devicePixelRatio=3;globalThis.scrollY=0;
 globalThis.addEventListener=win.addEventListener.bind(win);
 const callbacks=new Map();let next=0,frames=0,reduced=false,onReduced;
 globalThis.requestAnimationFrame=fn=>{callbacks.set(++next,fn);return next;};globalThis.cancelAnimationFrame=id=>callbacks.delete(id);
 globalThis.matchMedia=q=>q.includes('reduced')?{get matches(){return reduced;},addEventListener(_,fn){onReduced=fn;}}:{matches:!mobile};
 let hidden=false;Object.defineProperty(document,'hidden',{get:()=>hidden,configurable:true});
 const ctx={setTransform(){},clearRect(){frames++;},beginPath(){},arc(){},fill(){},moveTo(){},lineTo(){},stroke(){}};
 document.querySelector('#magic').getContext=()=>ctx;
 localStorage.setItem('tuspace-motion-paused','1');localStorage.setItem('tuspace-portfolio-season','dong');
 check(startMotion({defaultSeason:'thu',autoSeason:false,motionEnabled:false,motionQuality:light?'light':'auto'}),'scene initializes automatically '+(mobile?'mobile':'desktop'));
 check(!document.querySelector('#seasons,#motion-toggle')&&document.querySelectorAll('canvas').length===1,'homepage has no season/toggle controls and uses one canvas');
 check(document.documentElement.dataset.season==='thu'&&!document.body.classList.contains('motion-paused'),'owner season overrides old visitor settings and motion is enabled');
 const canvas=document.querySelector('#magic');check(canvas.width*canvas.height<=1500000,'canvas respects pixel budget on high-DPI screen');
 check(document.querySelectorAll('.game-object').length===(mobile||light?5:10),'scene object count is bounded by device class');
 function tick(time){const jobs=[...callbacks.values()];callbacks.clear();for(const fn of jobs)fn(time);}
 tick(100);tick(116);check(frames===1&&callbacks.size===1,'rendering is throttled with a single active animation loop');
 const beforeDrift=document.querySelector('#game-world').style.getPropertyValue('--px');
 tick(150);check(frames===2,'automatic scene advances without user input');
 check(document.querySelector('#game-world').style.getPropertyValue('--px')!==beforeDrift,'3D world drifts automatically without pointer events');
 const portal=document.querySelector('.portal'),initialObjects=[...document.querySelectorAll('.game-object')];
 check(startMotion({defaultSeason:'ha',motionQuality:'light',autoSeason:false})&&callbacks.size===1,'late admin settings reuse the existing animation loop');
 check(document.documentElement.dataset.season==='ha'&&document.querySelectorAll('.game-object').length===5&&document.querySelector('.portal')===portal,'late settings apply season and lightweight quality without replacing the scene');
 check(document.querySelector('.game-object')===initialObjects[0],'applying admin settings preserves existing 3D objects');
 for(const ev of ['noel','tet','trungthu','halloween']){
  const fBefore=frames;
  startMotion({eventTheme:ev,motionQuality:'light',autoSeason:false});
  tick(180+fBefore*25);
  check(frames===fBefore+1&&document.documentElement.dataset.eventTheme===ev&&document.querySelector('.game-object')===initialObjects[0]&&Boolean(document.querySelector('.ev-card-'+ev))&&Boolean(document.querySelector('.ev-cube-'+ev)),ev+' 3D sculpture renders frame and morphs floating 3D world artifacts');
 }
 startMotion({eventTheme:'default',defaultSeason:'ha',motionQuality:'light',autoSeason:false});
 check(document.documentElement.dataset.eventTheme==='default'&&!document.querySelector('.ev-card-noel'),'restoring default theme restores classic 3D playing cards and dice');
 hidden=true;document.dispatchEvent(new Event('visibilitychange'));check(callbacks.size===0&&document.body.classList.contains('scene-idle'),'hidden tab cancels rendering and pauses CSS motion');
 hidden=false;document.dispatchEvent(new Event('visibilitychange'));check(callbacks.size===1,'returning to page resumes exactly one loop');
 reduced=true;onReduced();tick(200);check(callbacks.size===0,'device reduced-motion preference avoids continuous drawing');
 const reducedFrames=frames;startMotion({defaultSeason:'xuan'});tick(250);check(frames===reducedFrames+1&&callbacks.size===0&&document.documentElement.dataset.season==='xuan','late preferences redraw once without continuous animation in reduced-motion mode');
 await win.happyDOM.close();
}
console.log(checks+' motion lifecycle and budget checks passed. Actual frame rate was not measured.');
