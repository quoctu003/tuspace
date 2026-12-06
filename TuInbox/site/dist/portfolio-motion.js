// High-performance 3D Cosmic & Four-Season Scene Engine (Zero-GC render loop, automatic 3-tier FPS & GPU budget).
// Renders: 3D perspective horizon, warp starfield, shooting meteors, seasonal 3D particles (Sakura petals,
// Summer fireflies & sun-rays, Autumn maple leaves, Winter crystal snowflakes), nested Octahedron + Icosahedron
// holographic core inside a Fibonacci particle planet, dual counter-rotating Saturn rings, moons, and shockwaves.
const palettes={
 xuan:['#ff9ecb','#8be3a8','#ffd6eb','#090512'],
 ha:['#ffd84d','#3ad0ff','#ff9452','#030d18'],
 thu:['#ff9a3c','#ff5d7a','#ffe07d','#0f0705'],
 dong:['#7ce8ff','#8ea8ff','#f2f7ff','#040816']
},order=['dong','xuan','ha','thu'];
const scenes=new WeakMap();

// Precomputed Golden-ratio Icosahedron (12 vertices, 30 edges) & Inner Octahedron (6 vertices, 12 edges).
const PHI=(1+Math.sqrt(5))/2,IL=Math.hypot(1,PHI);
const ICO_V=[[0,1,PHI],[0,-1,PHI],[0,1,-PHI],[0,-1,-PHI],[1,PHI,0],[-1,PHI,0],[1,-PHI,0],[-1,-PHI,0],[PHI,0,1],[-PHI,0,1],[PHI,0,-1],[-PHI,0,-1]].map(v=>v.map(c=>c/IL));
const ICO_E=[];for(let i=0;i<12;i++)for(let j=i+1;j<12;j++){if(Math.hypot(ICO_V[i][0]-ICO_V[j][0],ICO_V[i][1]-ICO_V[j][1],ICO_V[i][2]-ICO_V[j][2])<1.15)ICO_E.push([i,j]);}
const OCT_V=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const OCT_E=[[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]];

export function startMotion(profile={}){
 const canvas=document.querySelector('#magic'),world=document.querySelector('#game-world'),ctx=canvas?.getContext?.('2d');
 if(!ctx||!world)return false;
 const existing=scenes.get(canvas);if(existing){existing.update(profile);return true;}
 const media=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null,fine=typeof matchMedia==='function'&&matchMedia('(pointer: fine)').matches;
 const deviceLow=()=>innerWidth<820||(navigator.hardwareConcurrency||4)<=4||(navigator.deviceMemory||8)<=4;
 // Start animated by default even on Windows PCs where OS window-minimize animations are off;
 // still honor live runtime reduced-motion toggles via media.addEventListener('change').
 let adaptiveLow=false,ultraLow=false,reduced=false,low=profile.motionQuality==='light'||deviceLow(),w=1,h=1,raf=null,last=0,t=0,seasonTime=0,cost=0,slowFrames=0;
 let x=innerWidth/2,y=innerHeight/2,rx=x,ry=y,pointerAt=-10000,progress=0,dirty=true,gx=x,gy=y,maxScroll=1;
 let stars=[],sphere=[],orbit=[],orbit2=[],flora=[],meteors=[],ripples=[],tiltX=0,tiltY=0,warp=0,lastScroll=0;
 // Pre-allocated ring buffer for comet trail (zero array shift/allocation per frame).
 const TRAIL_LEN=22,trailX=new Float32Array(TRAIL_LEN),trailY=new Float32Array(TRAIL_LEN);let trailHead=0,trailCount=0;
 // Pre-allocated projection scratch buffers for 12 icosahedron & 6 octahedron vertices.
 const icoProj=Array.from({length:12},()=>[0,0,0,1]),octProj=Array.from({length:6},()=>[0,0,0,1]);

 let season=palettes[profile.defaultSeason]?profile.defaultSeason:'dong';
 const ring=document.querySelector('#ring'),cursor=document.querySelector('#cur'),bar=document.querySelector('#bar');
 function setSeason(id){season=id;['--a','--b','--c','--bg'].forEach((key,i)=>document.documentElement.style.setProperty(key,palettes[id][i]));document.documentElement.dataset.season=id;}
 // Only the owner's settings apply. Old visitor season/pause preferences are ignored.
 setSeason(season);document.body.classList.add('motion-ready');document.body.classList.remove('motion-paused');document.body.classList.toggle('motion-low',low);

 // 3D depth-layered luxury Obsidian-Gold & Crimson Cyber-Foil cards + Neon Studio Dice
 const SUIT_SVG={
  '♠':'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.8C8.7 6.2 3.8 10 3.8 14.3c0 2.6 2 4.5 4.4 4.5 1.3 0 2.4-.6 3.1-1.6-.2 1.8-.9 3.4-2.3 4.8h6c-1.4-1.4-2.1-3-2.3-4.8.7 1 1.8 1.6 3.1 1.6 2.4 0 4.4-1.9 4.4-4.5C20.2 10 15.3 6.2 12 1.8zm0 5.4l1.9 3.6-1.9 1.3-1.9-1.3L12 7.2z"/></svg>',
  '♥':'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21.4C10.1 19.7 3.4 14.2 3.4 8.5 3.4 5.3 5.9 2.9 9 2.9c1.8 0 3.2.9 3 2.2.2-1.3 1.2-2.2 3-2.2 3.1 0 5.6 2.4 5.6 5.6 0 5.7-6.7 11.2-8.6 12.9zm0-12.1l-2 2.4 2 2.4 2-2.4-2-2.4z"/></svg>',
  '♦':'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.8c2.2 4.3 5.3 7.7 8.6 10.2-3.3 2.5-6.4 5.9-8.6 10.2-2.2-4.3-5.3-7.7-8.6-10.2C6.7 9.5 9.8 6.1 12 1.8zm0 6.4L9.2 12l2.8 3.8L14.8 12 12 8.2z"/></svg>',
  '♣':'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.8a4 4 0 0 0-4 4c0 1.3.6 2.5 1.6 3.2a4 4 0 1 0-2.2 7.3c1.3 0 2.5-.6 3.2-1.6-.2 1.9-.9 3.6-2.4 5.3h7.6c-1.5-1.7-2.2-3.4-2.4-5.3.7 1 1.9 1.6 3.2 1.6a4 4 0 1 0-2.2-7.3c1-.7 1.6-1.9 1.6-3.2a4 4 0 0 0-4-4z"/></svg>',
  '★':'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 18.5h18V21H3v-2.5zm-.4-1.7L5.2 7.4l4.8 4L12 3.2l2 8.2 4.8-4 2.6 9.4H2.6zM5 4.8a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm14 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM12 .8a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z"/></svg>'
 };
 const CARD_TITLES={'A':'ACE','K':'KING','Q':'QUEEN','J':'JACK','★':'JOKER'};
 const objects=[
  [75,32,166,.97,-14,22,-1,'♠','A',110],
  [88,44,150,.92,16,25,-4,'♥','K',60],
  [65,55,130,.88,-23,28,-7,'★','★',-15],
  [82,71,106,.95,14,19,-3,null,null,130],
  [92,18,70,.8,16,18,-5,null,null,-40],
  [60,20,66,.68,-19,24,-2,'♦','Q',-75],
  [93,85,74,.72,21,26,-8,'♣','J',35],
  [13,82,78,.46,-16,30,-6,'♥','A',-65],
  [33,14,48,.42,9,22,-2,null,null,-95],
  [52,85,58,.52,-11,21,-7,null,null,-50]
 ];
 const pips=[[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]];
 const elements=[];
 function syncObjects(){
  const count=low?5:10;while(elements.length>count)elements.pop().remove();
  for(let i=elements.length;i<count;i++){
   const o=objects[i],el=document.createElement('div');el.className='game-object';
   const dscale=Math.max(.82,Math.min(1.15,1+(o[9]||0)/920)).toFixed(3);
   Object.entries({x:o[0]+'%',y:o[1]+'%',size:o[2]+'px',opacity:o[3],tilt:o[4]+'deg',spin:o[5]+'s',delay:o[6]+'s',float:(6.4+(i%5)*1.1)+'s',dscale}).forEach(([key,v])=>el.style.setProperty('--'+key,v));
   let html;
   if(o[7]){
    const red=['♥','♦','★'].includes(o[7]),isJoker=o[8]==='★',svg=SUIT_SVG[o[7]],pipSvg=isJoker?SUIT_SVG['♦']:svg,corner='<span class="card-corner"><b>'+o[8]+'</b><small>'+pipSvg+'</small></span>',tag=o[2]>=110?'<em class="card-royal-tag">'+(CARD_TITLES[o[8]]||'ROYAL')+'</em>':'';
    html='<div class="game-spin playing-card'+(isJoker?' joker-card':'')+'"><div class="card-face card-front'+(red?' red':'')+'"><i class="card-filigree"></i>'+corner+'<span class="card-medallion"></span><span class="card-symbol">'+svg+'</span>'+tag+corner.replace('card-corner','card-corner bottom')+'<i class="card-holo"></i></div><div class="card-edge"></div><div class="card-face card-back"><i class="card-back-frame"></i><span><i>✦</i></span></div></div>';
   }else{
    html='<div class="game-spin die">'+pips.map(face=>'<div class="die-face">'+face.map(p=>'<i class="die-pip" style="grid-area:'+Math.ceil(p/3)+'/'+((p-1)%3+1)+'"></i>').join('')+'</div>').join('')+'</div>';
   }
   el.innerHTML='<div class="game-float">'+html+'</div>';world.append(el);elements.push(el);
  }
 }
 syncObjects();
 function updateQuality(){
  const next=adaptiveLow||profile.motionQuality==='light'||deviceLow();
  if(next!==low){low=next;document.body.classList.toggle('motion-low',low);syncObjects();}
  document.body.classList.toggle('motion-ultra-low',ultraLow);
 }
 function resize(){
  w=Math.max(1,innerWidth);h=Math.max(1,innerHeight);
  // Strict pixel budget prevents integrated/mobile GPUs (e.g. Intel HD Graphics) from choking.
  const maxPixels=ultraLow?450000:(low?680000:1300000);
  const ratio=Math.min(devicePixelRatio||1,low?1:1.2,Math.sqrt(maxPixels/(w*h)));
  canvas.width=Math.max(1,Math.floor(w*ratio));canvas.height=Math.max(1,Math.floor(h*ratio));ctx.setTransform(ratio,0,0,ratio,0,0);
  stars=Array.from({length:ultraLow?28:(low?46:110)},(_,i)=>({x:Math.random()*2-1,y:Math.random()*2-1,z:Math.random(),p:Math.random()*6.28,tint:i%3}));
  // Seasonal 3D atmospheric particles (petals / fireflies / autumn leaves / snowflakes).
  flora=Array.from({length:ultraLow?8:(low?12:24)},(_,i)=>({
   x:Math.random()*w,y:Math.random()*h,z:.45+Math.random()*.75,
   r:2.2+Math.random()*3.2,a:Math.random()*6.28,va:(Math.random()-.5)*1.8,
   vx:(Math.random()-.5)*18,vy:14+Math.random()*24,p:Math.random()*6.28,alt:i%2===0
  }));
  const n=ultraLow?60:(low?92:195),golden=Math.PI*(3-Math.sqrt(5));
  sphere=Array.from({length:n},(_,i)=>{const yy=1-(i/(n-1))*2,r=Math.sqrt(Math.max(0,1-yy*yy)),th=golden*i;return [Math.cos(th)*r,yy,Math.sin(th)*r,i%8===0,i%19===0];});
  const m=ultraLow?34:(low?50:115);orbit=Array.from({length:m},(_,i)=>{const a=i/m*Math.PI*2,rr=1.42+Math.random()*.38;return [Math.cos(a)*rr,(Math.random()-.5)*.05,Math.sin(a)*rr,Math.random()*6.28];});
  const m2=ultraLow?18:(low?28:72);orbit2=Array.from({length:m2},(_,i)=>{const a=i/m2*Math.PI*2,rr=1.95+Math.random()*.22;return [Math.cos(a)*rr,(Math.random()-.5)*.04,Math.sin(a)*rr,Math.random()*6.28];});
  maxScroll=Math.max(1,(document.documentElement?.scrollHeight||document.body.scrollHeight||h)-h);
  dirty=true;
 }

 // Fast zero-allocation perspective projection using precomputed trig cosines/sines.
 let cY=1,sY=0,cX=1,sX=0;
 function setAngles(ax,ay){cY=Math.cos(ay);sY=Math.sin(ay);cX=Math.cos(ax);sX=Math.sin(ax);}
 function projInto(px,py,pz,cx,cy,scale,out){
  const x1=px*cY+pz*sY,z1=-px*sY+pz*cY,y1=py*cX-z1*sX,z2=py*sX+z1*cX,f=3.3/(3.3+z2);
  out[0]=cx+x1*scale*f;out[1]=cy+y1*scale*f;out[2]=z2;out[3]=f;return out;
 }
 const pTmp=[0,0,0,1];

 function scroll(){const sy=scrollY||0;warp=Math.min(7,warp+Math.abs(sy-lastScroll)*.022);lastScroll=sy;progress=Math.min(Math.max(0,sy/maxScroll),1);dirty=true;document.body.classList.toggle('past-hero',sy>h*1.15);if(reduced&&bar)bar.style.transform='scaleX('+progress.toFixed(4)+')';}
 function pointer(e){if(!fine||reduced)return;x=e.clientX;y=e.clientY;pointerAt=performance.now();if(cursor)cursor.style.transform='translate3d('+x+'px,'+y+'px,0)';ring?.classList.toggle('big',!!e.target.closest?.('a,button,input,textarea'));}
 function clickWave(e){if(reduced||ultraLow||typeof e.clientX!=='number')return;ripples.push({x:e.clientX,y:e.clientY,r:6,life:1});if(ripples.length>4)ripples.shift();}

 // Draw seasonal 3D motif using only basic canvas primitives (compatible with every browser & headless test).
 function drawSeasonParticles(dt,c,near){
  for(const f of flora){
   if(season==='ha'){
    // Summer: rising golden/cyan bioluminescent fireflies floating upward.
    f.y-=f.vy*.55*dt*f.z;f.x+=Math.sin(t*1.1+f.p)*22*dt;
    if(f.y<-12){f.y=h+12;f.x=Math.random()*w;}
   }else{
    // Spring sakura petals, Autumn maple leaves, Winter snowflakes drifting downward with 3D breeze.
    const sway=season==='thu'?34:(season==='xuan'?26:16);
    f.y+=f.vy*(season==='dong'?.68:.85)*dt*f.z;
    f.x+=(f.vx+Math.sin(t*.85+f.p)*sway)*dt;
    f.a+=f.va*dt;
    if(f.y>h+16){f.y=-14;f.x=Math.random()*w;}
   }
   if(f.x<-16)f.x=w+16;if(f.x>w+16)f.x=-16;
   if(near&&!low){
    const dx=f.x-x,dy=f.y-y,d2=dx*dx+dy*dy;
    if(d2>1&&d2<14400){const inv=1/Math.sqrt(d2);f.x+=dx*inv*35*dt;f.y+=dy*inv*35*dt;}
   }
   const sz=f.r*f.z,spin3d=.35+.65*Math.abs(Math.cos(t*1.4+f.p));
   ctx.strokeStyle=f.alt?c[0]:c[2];ctx.fillStyle=f.alt?c[0]:c[2];
   if(season==='dong'){
    // 6-ray 3D crystal snowflake.
    ctx.globalAlpha=.28+.42*(.5+.5*Math.sin(t*1.8+f.p));ctx.lineWidth=1.1;
    ctx.beginPath();
    for(let k=0;k<3;k++){const ang=f.a+k*1.0472,ca=Math.cos(ang)*sz*1.35,sa=Math.sin(ang)*sz*1.35*spin3d;ctx.moveTo(f.x-ca,f.y-sa);ctx.lineTo(f.x+ca,f.y+sa);}
    ctx.stroke();
   }else if(season==='xuan'){
    // Tumbling 3D sakura blossom petal (diamond-heart silhouette via polygon).
    const ca=Math.cos(f.a),sa=Math.sin(f.a),w1=sz*1.35,h1=sz*.85*spin3d;
    ctx.globalAlpha=.34+.38*spin3d;
    ctx.beginPath();
    ctx.moveTo(f.x+ca*w1,f.y+sa*w1);
    ctx.lineTo(f.x-sa*h1,f.y+ca*h1);
    ctx.lineTo(f.x-ca*w1*.7,f.y-sa*w1*.7);
    ctx.lineTo(f.x+sa*h1,f.y-ca*h1);
    ctx.lineTo(f.x+ca*w1,f.y+sa*w1);ctx.fill();
   }else if(season==='thu'){
    // Tumbling 3D autumn amber leaf + central vein.
    const ca=Math.cos(f.a),sa=Math.sin(f.a),w1=sz*1.65,h1=sz*.95*spin3d;
    ctx.fillStyle=f.alt?c[0]:c[1];ctx.globalAlpha=.36+.4*spin3d;
    ctx.beginPath();
    ctx.moveTo(f.x+ca*w1,f.y+sa*w1);
    ctx.lineTo(f.x+ca*w1*.15-sa*h1,f.y+sa*w1*.15+ca*h1);
    ctx.lineTo(f.x-ca*w1,f.y-sa*w1);
    ctx.lineTo(f.x+ca*w1*.15+sa*h1,f.y+sa*w1*.15-ca*h1);
    ctx.lineTo(f.x+ca*w1,f.y+sa*w1);ctx.fill();
   }else{
    // Summer glowing firefly orb + soft corona.
    const pulse=.5+.5*Math.sin(t*3.1+f.p);
    ctx.fillStyle=f.alt?c[0]:c[1];ctx.globalAlpha=.14*pulse;
    ctx.beginPath();ctx.arc(f.x,f.y,sz*2.6,0,6.283);ctx.fill();
    ctx.fillStyle=c[2];ctx.globalAlpha=.45+.48*pulse;
    ctx.beginPath();ctx.arc(f.x,f.y,sz*.72,0,6.283);ctx.fill();
   }
  }
 }

 function draw(dt,now){
  const c=palettes[season];ctx.clearRect(0,0,w,h);
  const mobile=w<820,near=fine&&now-pointerAt<2200;
  // Camera tilt follows the pointer (or drifts smoothly) for 3D parallax depth.
  const tx=near?(y/h-.5)*.55:Math.sin(t*.21)*.14,ty=near?(x/w-.5)*.78:Math.cos(t*.17)*.2;
  tiltX+=(tx-tiltX)*Math.min(1,dt*2.8);tiltY+=(ty-tiltY)*Math.min(1,dt*2.8);warp+=(0-warp)*Math.min(1,dt*1.9);

  // 1) Perspective 3D floor grid horizon at bottom for spatial grounding.
  if(!mobile&&!ultraLow){
   const gy0=h*.84+tiltX*18,vx=w*.5-tiltY*w*.16;
   ctx.strokeStyle=c[1];ctx.lineWidth=1;
   for(let i=-6;i<=6;i++){ctx.globalAlpha=.048*(1-Math.abs(i)/7);ctx.beginPath();ctx.moveTo(vx+i*28,gy0);ctx.lineTo(vx+i*220,h+10);ctx.stroke();}
   for(let row=0;row<4;row++){const p=((t*.18+row*.25)%1),yy=gy0+p*p*(h-gy0+10);ctx.globalAlpha=.058*p*(1-p*.4);ctx.beginPath();ctx.moveTo(0,yy);ctx.lineTo(w,yy);ctx.stroke();}
  }

  // 2) Deep-space warp starfield batched by color tint (3 draw calls instead of 160!).
  const fx=w/2-tiltY*w*.2,fy=h/2-tiltX*h*.2,speed=.038+warp*.095;
  for(let tint=0;tint<3;tint++){
   ctx.fillStyle=c[tint];ctx.globalAlpha=tint===2?.78:.56;ctx.beginPath();
   for(let i=tint;i<stars.length;i+=3){
    const s=stars[i];s.z-=speed*dt;if(s.z<=.02){s.z=1;s.x=Math.random()*2-1;s.y=Math.random()*2-1;}
    const k=1/s.z,px=fx+s.x*w*.52*k*.35,py=fy+s.y*h*.52*k*.35;
    if(px<-24||px>w+24||py<-24||py>h+24){s.z=1;continue;}
    const size=Math.min(2.5,(1-s.z)*2.2+.25)*(.72+.28*Math.sin(t*2.2+s.p));
    ctx.moveTo(px+size,py);ctx.arc(px,py,size,0,6.283);
   }
   ctx.fill();
  }
  if(warp>.5&&!low){
   ctx.strokeStyle=c[2];ctx.globalAlpha=Math.min(.45,warp*.08);ctx.lineWidth=1.1;ctx.beginPath();
   const stretch=.92-Math.min(.14,warp*.02);
   for(let i=0;i<stars.length;i+=2){
    const s=stars[i],k=1/s.z,px=fx+s.x*w*.52*k*.35,py=fy+s.y*h*.52*k*.35;
    if(px>=0&&px<=w&&py>=0&&py<=h){ctx.moveTo(px,py);ctx.lineTo(fx+(px-fx)*stretch,fy+(py-fy)*stretch);}
   }
   ctx.stroke();
  }

  // 3) Shooting meteors across the cosmos.
  if(!ultraLow&&!reduced&&dt>0&&meteors.length<(low?1:2)&&Math.random()<dt*(low?.28:.45)){
   const sx=Math.random()*w*.85+w*.1,sy=Math.random()*h*.42,ang=2.45+Math.random()*.35,spd=540+Math.random()*320;
   meteors.push({x:sx,y:sy,vx:Math.cos(ang)*spd,vy:Math.sin(ang)*spd*-1+spd*.65,life:1});
  }
  for(let i=meteors.length-1;i>=0;i--){
   const m=meteors[i];m.x+=m.vx*dt;m.y+=m.vy*dt;m.life-=dt*1.15;
   if(m.life<=0||m.x<-80||m.y>h+80){meteors.splice(i,1);continue;}
   for(let seg=0;seg<4;seg++){const f0=seg/4,f1=(seg+1)/4;ctx.strokeStyle=seg===0?c[2]:c[0];ctx.globalAlpha=m.life*(1-f0)*.58;ctx.lineWidth=(1-f0)*2.5+.4;ctx.beginPath();ctx.moveTo(m.x-m.vx*.09*f0,m.y-m.vy*.09*f0);ctx.lineTo(m.x-m.vx*.09*f1,m.y-m.vy*.09*f1);ctx.stroke();}
   ctx.fillStyle=c[2];ctx.globalAlpha=m.life*.92;ctx.beginPath();ctx.arc(m.x,m.y,2.1,0,6.283);ctx.fill();
  }

  // 4) Flowing volumetric aurora ribbons.
  const ribbonCount=ultraLow?1:(low?2:3);
  for(let ribbon=0;ribbon<ribbonCount;ribbon++){
   ctx.beginPath();
   for(let xx=0;xx<=w+44;xx+=44){const yy=h*(.26+ribbon*.22)+Math.sin(xx*.0038+t*(.26+ribbon*.05)+ribbon*2.1)*h*.075+Math.cos(xx*.0019-t*.15)*h*.03;if(xx===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy);}
   ctx.strokeStyle=c[ribbon%3];ctx.globalAlpha=ribbon===2?.08:.14;ctx.lineWidth=low?2:(ribbon===1?4.5:3);ctx.stroke();
  }

  // 5) Central 3D Planet + Dual Nested Sacred Polyhedra (Octahedron + Icosahedron) + Rings + Moons.
  const scrollY0=(typeof scrollY==='number'?scrollY:0);
  const cx=w*(mobile?.7:.77)+tiltY*36,cy=h*(mobile?.31:.47)-Math.min(scrollY0,h*2.2)*.42+tiltX*24;
  const R=Math.min(w,h)*(mobile?.23:.28)*(1+Math.sin(t*.85)*.018),ax=-.4+tiltX,ay=t*.24+tiltY;
  if(cy>-R*2.4&&cy<h+R*2.2){
   const planetAlpha=mobile?.66:1;
   // Atmospheric halo & inner core energy pulse.
   for(let k=4;k>=1;k--){ctx.fillStyle=k%2?c[1]:c[0];ctx.globalAlpha=.036*planetAlpha;ctx.beginPath();ctx.arc(cx,cy,R*(1+k*.16),0,6.283);ctx.fill();}
   for(let k=3;k>=1;k--){ctx.fillStyle=k===1?c[2]:c[0];ctx.globalAlpha=(k===1?.2:.08)*planetAlpha;ctx.beginPath();ctx.arc(cx,cy,R*(.11*k),0,6.283);ctx.fill();}

   // Innermost fast-spinning diamond Octahedron crystal.
   if(!ultraLow){
    setAngles(-t*.68+tiltX,t*.82-tiltY);
    const oR=R*.25;
    for(let i=0;i<6;i++)projInto(OCT_V[i][0],OCT_V[i][1],OCT_V[i][2],cx,cy,oR,octProj[i]);
    ctx.strokeStyle=c[2];ctx.globalAlpha=.62*planetAlpha;ctx.lineWidth=1.2;ctx.beginPath();
    for(const [a,b] of OCT_E){ctx.moveTo(octProj[a][0],octProj[a][1]);ctx.lineTo(octProj[b][0],octProj[b][1]);}
    ctx.stroke();
   }

   // Counter-rotating holographic Icosahedron cage (batched front/back paths).
   setAngles(t*.42-tiltX*1.3,-t*.55+tiltY*1.3);
   const cR=R*.48;
   for(let i=0;i<12;i++)projInto(ICO_V[i][0],ICO_V[i][1],ICO_V[i][2],cx,cy,cR,icoProj[i]);
   for(const front of [false,true]){
    ctx.beginPath();
    for(const [a,b] of ICO_E){const pa=icoProj[a],pb=icoProj[b];if((pa[2]<0&&pb[2]<0)===front){ctx.moveTo(pa[0],pa[1]);ctx.lineTo(pb[0],pb[1]);}}
    ctx.strokeStyle=front?c[2]:c[0];ctx.globalAlpha=(front?.56:.18)*planetAlpha;ctx.lineWidth=front?1.45:.85;ctx.stroke();
   }
   ctx.fillStyle=c[2];ctx.globalAlpha=.85*planetAlpha;ctx.beginPath();
   for(const p of icoProj){if(p[2]<0){const rr=2.4*p[3];ctx.moveTo(p[0]+rr,p[1]);ctx.arc(p[0],p[1],rr,0,6.283);}}
   ctx.fill();

   // Wireframe latitude/longitude: back hemisphere faint, front hemisphere crisp.
   setAngles(ax,ay);
   const segs=low?24:34;
   for(const front of [false,true]){
    ctx.beginPath();
    for(let lat=-2;lat<=2;lat++){const yy=lat/3,rr=Math.sqrt(1-yy*yy);let pen=false;for(let i=0;i<=segs;i++){const a=i/segs*6.283,p=projInto(Math.cos(a)*rr,yy,Math.sin(a)*rr,cx,cy,R,pTmp);if((p[2]<0)===front){if(pen)ctx.lineTo(p[0],p[1]);else{ctx.moveTo(p[0],p[1]);pen=true;}}else pen=false;}}
    for(let mer=0;mer<6;mer++){const b=mer/6*Math.PI;let pen=false;for(let i=0;i<=segs;i++){const a=i/segs*Math.PI,p=projInto(Math.cos(b)*Math.sin(a),Math.cos(a),Math.sin(b)*Math.sin(a),cx,cy,R,pTmp);if((p[2]<0)===front){if(pen)ctx.lineTo(p[0],p[1]);else{ctx.moveTo(p[0],p[1]);pen=true;}}else pen=false;}}
    ctx.strokeStyle=front?c[0]:c[1];ctx.globalAlpha=(front?.38:.11)*planetAlpha;ctx.lineWidth=front?1.25:.85;ctx.stroke();
   }

   // Fibonacci sphere surface particles batched into 3 depth/highlight passes for ultra-smooth FPS!
   const scaleMul=mobile?.9:1.18;
   ctx.fillStyle=c[1];ctx.globalAlpha=.32*planetAlpha;ctx.beginPath();
   for(const s of sphere){if(!s[3]&&!s[4]){const p=projInto(s[0],s[1],s[2],cx,cy,R,pTmp);if(p[2]>=0){const rad=1.25*p[3]*scaleMul;ctx.moveTo(p[0]+rad,p[1]);ctx.arc(p[0],p[1],rad,0,6.283);}}}
   ctx.fill();
   ctx.fillStyle=c[0];ctx.globalAlpha=.82*planetAlpha;ctx.beginPath();
   for(const s of sphere){if(!s[4]){const p=projInto(s[0],s[1],s[2],cx,cy,R,pTmp);if(p[2]<0||s[3]){const rad=(s[3]?2.15:1.4)*p[3]*scaleMul;ctx.moveTo(p[0]+rad,p[1]);ctx.arc(p[0],p[1],rad,0,6.283);}}}
   ctx.fill();
   ctx.fillStyle=c[2];ctx.globalAlpha=.96*planetAlpha;ctx.beginPath();
   for(const s of sphere){if(s[4]){const p=projInto(s[0],s[1],s[2],cx,cy,R,pTmp),rad=2.95*p[3]*scaleMul;ctx.moveTo(p[0]+rad,p[1]);ctx.arc(p[0],p[1],rad,0,6.283);}}
   ctx.fill();

   // Inner tilted orbit ring (batched).
   setAngles(ax+.96,-t*.38+tiltY);
   ctx.fillStyle=c[0];ctx.globalAlpha=.68*planetAlpha;ctx.beginPath();
   for(const o of orbit){
    const p=projInto(o[0],o[1],o[2],cx,cy,R,pTmp);
    if(p[2]>0&&(p[0]-cx)*(p[0]-cx)+(p[1]-cy)*(p[1]-cy)<R*R*.96)continue;
    const rad=(o[3]>3.8?1.85:1.35)*p[3];ctx.moveTo(p[0]+rad,p[1]);ctx.arc(p[0],p[1],rad,0,6.283);
   }
   ctx.fill();

   // Outer counter-tilted secondary ring (batched).
   setAngles(ax-.62,t*.26+tiltY);
   ctx.fillStyle=c[1];ctx.globalAlpha=.48*planetAlpha;ctx.beginPath();
   for(const o of orbit2){
    const p=projInto(o[0],o[1],o[2],cx,cy,R,pTmp);
    if(p[2]>0&&(p[0]-cx)*(p[0]-cx)+(p[1]-cy)*(p[1]-cy)<R*R*.96)continue;
    const rad=1.2*p[3];ctx.moveTo(p[0]+rad,p[1]);ctx.arc(p[0],p[1],rad,0,6.283);
   }
   ctx.fill();

   // Two orbiting moons with glowing halos.
   setAngles(ax,ay*.2);
   for(const [spd,rad,yAmp,sz,col] of [[.62,2.22,.36,4.8,2],[-.41,1.72,-.48,3.2,0]]){
    const mp=projInto(Math.cos(t*spd)*rad,Math.sin(t*spd)*yAmp,Math.sin(t*spd)*rad,cx,cy,R,pTmp);
    if(mp[2]>0&&(mp[0]-cx)*(mp[0]-cx)+(mp[1]-cy)*(mp[1]-cy)<R*R)continue;
    ctx.fillStyle=c[col];ctx.globalAlpha=.22*planetAlpha;ctx.beginPath();ctx.arc(mp[0],mp[1],sz*2.6*mp[3],0,6.283);ctx.fill();
    ctx.fillStyle=c[2];ctx.globalAlpha=.95*planetAlpha;ctx.beginPath();ctx.arc(mp[0],mp[1],sz*mp[3],0,6.283);ctx.fill();
   }
  }

  // 6) Four-Season 3D Atmospheric Particles (Sakura / Fireflies / Maple Leaves / Snowflakes).
  drawSeasonParticles(dt,c,near);

  // 7) Click shockwave ripples.
  for(let i=ripples.length-1;i>=0;i--){
   const rp=ripples[i];rp.r+=dt*270;rp.life-=dt*1.35;
   if(rp.life<=0){ripples.splice(i,1);continue;}
   ctx.strokeStyle=c[0];ctx.globalAlpha=rp.life*.48;ctx.lineWidth=2*rp.life;
   ctx.beginPath();ctx.arc(rp.x,rp.y,rp.r,0,6.283);ctx.stroke();
  }

  // 8) Zero-allocation pointer comet ribbon.
  if(!low&&!reduced){
   const tx2=near?x:w*(.58+.28*Math.sin(t*.23)),ty2=near?y:h*(.5+.25*Math.sin(t*.37));
   gx+=(tx2-gx)*Math.min(1,dt*4.5);gy+=(ty2-gy)*Math.min(1,dt*4.5);
   trailX[trailHead]=gx;trailY[trailHead]=gy;trailHead=(trailHead+1)%TRAIL_LEN;if(trailCount<TRAIL_LEN)trailCount++;
   for(let i=1;i<trailCount;i++){
    const a=(trailHead-trailCount+i-1+TRAIL_LEN)%TRAIL_LEN,b=(trailHead-trailCount+i+TRAIL_LEN)%TRAIL_LEN;
    ctx.beginPath();ctx.moveTo(trailX[a],trailY[a]);ctx.lineTo(trailX[b],trailY[b]);
    ctx.globalAlpha=i/trailCount*.52;ctx.strokeStyle=c[i%2];ctx.lineWidth=1+i/trailCount*2.5;ctx.stroke();
   }
  }
  ctx.globalAlpha=1;
 }

 function frame(now){
  raf=null;if(document.hidden)return;
  // Silky 60 FPS frame pacing (16.38ms skips >60Hz duplicate ticks while hitting full 60Hz on 4-thread laptops).
  const minGap=ultraLow?24:16.38;
  if(!last||now-last>=minGap){
   const begin=performance.now(),dt=last?Math.min((now-last)/1000,.08):0;last=now;
   if(dirty){if(bar)bar.style.transform='scaleX('+progress.toFixed(4)+')';dirty=false;}
   if(!reduced){
    t+=dt;seasonTime+=dt;
    if(profile.autoSeason!==false&&seasonTime>=30){seasonTime=0;setSeason(order[(order.indexOf(season)+1)%4]);}
    if(fine){
     if(!low){rx+=(x-rx)*.22;ry+=(y-ry)*.22;if(ring)ring.style.transform='translate3d('+rx+'px,'+ry+'px,0)';}
     const near=now-pointerAt<2200;
     const pxVal=near?(x/w-.5)*22:Math.sin(t*.32)*(low?4:10);
     const pyVal=near?(y/h-.5)*16:Math.cos(t*.27)*(low?3:7);
     world.style.setProperty('--px',pxVal.toFixed(2)+'px');
     world.style.setProperty('--py',pyVal.toFixed(2)+'px');
    }
   }
   draw(reduced?0:dt,now);
   // Real-time frame budget monitor: smoothly steps down detail only under sustained heavy load.
   const elapsed=performance.now()-begin;
   cost=cost*.9+elapsed*.1;
   if(!low&&cost>11){adaptiveLow=true;cost=0;updateQuality();resize();}
   else if(low&&!ultraLow&&cost>18){slowFrames++;if(slowFrames>14){ultraLow=true;updateQuality();resize();}}
  }
  // Device accessibility settings apply automatically; the site has no on/off button.
  if(!reduced)raf=requestAnimationFrame(frame);
 }
 function resume(){document.body.classList.toggle('scene-idle',document.hidden);if(raf!==null){cancelAnimationFrame(raf);raf=null;}last=0;if(!document.hidden)raf=requestAnimationFrame(frame);}
 let resizeTimer;addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{updateQuality();resize();scroll();resume();},150);},{passive:true});
 if(typeof ResizeObserver==='function'){const ro=new ResizeObserver(()=>{maxScroll=Math.max(1,(document.documentElement?.scrollHeight||h)-h);dirty=true;});ro.observe(document.body);}
 addEventListener('scroll',scroll,{passive:true});addEventListener('pointermove',pointer,{passive:true});addEventListener('pointerdown',clickWave,{passive:true});document.addEventListener('visibilitychange',resume);
 media?.addEventListener?.('change',()=>{reduced=media.matches;resume();});
 addEventListener('pagehide',()=>{if(raf!==null)cancelAnimationFrame(raf);raf=null;document.body.classList.add('scene-idle');});addEventListener('pageshow',resume);
 scenes.set(canvas,{update(next){profile={...profile,...next};if(palettes[next.defaultSeason]){setSeason(next.defaultSeason);seasonTime=0;}updateQuality();resize();if(reduced)resume();}});
 resize();lastScroll=scrollY||0;scroll();warp=0;resume();return true;
}
