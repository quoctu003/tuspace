// High-performance 3D Multi-World Scene Engine (Zero-GC render loop, automatic 3-tier FPS & GPU budget).
// Each mode renders its own complete 3D mathematical sculpture, particle weather, horizon & 3D floating artifacts:
// - default:   3D Fibonacci Cosmic Planet + Nested Icosahedron/Octahedron + Dual Saturn Rings + 4-Season Particles
// - noel:      3D Rotating Spiral Pine & Crystal Christmas Tree + Glossy 3D Ornaments + Bethlehem Star + Dense 3-Layer Blizzard
// - tet:       3D Rotating Imperial Vietnamese "Đèn Kéo Quân" Palace Lantern + Silk Tassels + Ascending Multi-Ring 3D Fireworks + Đào/Mai Blossoms
// - trungthu:  3D Rotating Volumetric 5-Pointed "Đèn Ông Sao" Star Lantern + Sculpted Harvest Full Moon + River of Rising 3D Sky Lanterns
// - halloween: 3D Rotating Sculpted 12-Ribbed Jack-o'-Lantern + Curled Vine Stem + Counter-Rotating Alchemical Rune Rings + Flapping 3D Bats

const palettes={
 xuan:['#ff9ecb','#8be3a8','#ffd6eb','#090512'],
 ha:['#ffd84d','#3ad0ff','#ff9452','#030d18'],
 thu:['#ff9a3c','#ff5d7a','#ffe07d','#0f0705'],
 dong:['#7ce8ff','#8ea8ff','#f2f7ff','#040816']
},eventPalettes={
 noel:['#7ce8ff','#34d399','#fff6cc','#041022'],
 tet:['#ffd54f','#ff3b3b','#fff2bf','#1b0509'],
 trungthu:['#ffd166','#ff8c42','#fff8d6','#070e26'],
 halloween:['#ff8a2b','#b86bff','#ffe39e','#0c0517']
},order=['dong','xuan','ha','thu'];
const scenes=new WeakMap();

export function resolveEventTheme(rawTheme,now=new Date()){
 const k=typeof rawTheme==='string'?rawTheme.trim().toLowerCase():'default';
 if(eventPalettes[k])return k;
 if(k==='auto'){
  const m=now.getMonth()+1,d=now.getDate();
  if(m===12&&d<=27)return 'noel';
  if((m===12&&d>=28)||m===1||(m===2&&d<=22))return 'tet';
  if((m===9&&d>=10)||(m===10&&d<=8))return 'trungthu';
  if((m===10&&d>=24)||(m===11&&d===1))return 'halloween';
 }
 return 'default';
}

// Precomputed Golden-ratio Icosahedron (12 vertices, 30 edges) & Inner Octahedron (6 vertices, 12 edges).
const PHI=(1+Math.sqrt(5))/2,IL=Math.hypot(1,PHI);
const ICO_V=[[0,1,PHI],[0,-1,PHI],[0,1,-PHI],[0,-1,-PHI],[1,PHI,0],[-1,PHI,0],[1,-PHI,0],[-1,-PHI,0],[PHI,0,1],[-PHI,0,1],[PHI,0,-1],[-PHI,0,-1]].map(v=>v.map(c=>c/IL));
const ICO_E=[];for(let i=0;i<12;i++)for(let j=i+1;j<12;j++){if(Math.hypot(ICO_V[i][0]-ICO_V[j][0],ICO_V[i][1]-ICO_V[j][1],ICO_V[i][2]-ICO_V[j][2])<1.15)ICO_E.push([i,j]);}
const OCT_V=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const OCT_E=[[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]];

// Precomputed 3D Volumetric 5-Pointed Star Lantern (Đèn Ông Sao 3D: 10 star perimeter vertices + 2 raised 3D pyramid apexes)
const STAR3D_V=[];
for(let i=0;i<10;i++){
 const ang=-Math.PI/2+i*Math.PI/5,rad=i%2===0?1.16:.48;
 STAR3D_V.push([Math.cos(ang)*rad,Math.sin(ang)*rad,0]);
}
STAR3D_V.push([0,0,-.36],[0,0,.36]); // 10: front apex, 11: back apex

export function startMotion(profile={}){
 const canvas=document.querySelector('#magic'),world=document.querySelector('#game-world'),ctx=canvas?.getContext?.('2d');
 if(!ctx||!world)return false;
 const existing=scenes.get(canvas);if(existing){existing.update(profile);return true;}
 const media=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null,fine=typeof matchMedia==='function'&&matchMedia('(pointer: fine)').matches;
 const deviceLow=()=>innerWidth<820||(navigator.hardwareConcurrency||4)<=4||(navigator.deviceMemory||8)<=4;
 let adaptiveLow=false,ultraLow=false,reduced=false,low=profile.motionQuality==='light'||deviceLow(),w=1,h=1,raf=null,last=0,t=0,seasonTime=0,cost=0,slowFrames=0;
 let x=innerWidth/2,y=innerHeight/2,rx=x,ry=y,pointerAt=-10000,progress=0,dirty=true,gx=x,gy=y,maxScroll=1;
 let stars=[],sphere=[],orbit=[],orbit2=[],flora=[],meteors=[],fireworks=[],ripples=[],treeFoliage=[],treeBaubles=[],treeSpiral=[];
 let tiltX=0,tiltY=0,warp=0,lastScroll=0,fwCooldown=.35;
 const TRAIL_LEN=22,trailX=new Float32Array(TRAIL_LEN),trailY=new Float32Array(TRAIL_LEN);let trailHead=0,trailCount=0;
 const icoProj=Array.from({length:12},()=>[0,0,0,1]),octProj=Array.from({length:6},()=>[0,0,0,1]),starProj=Array.from({length:12},()=>[0,0,0,1]);

 let season=palettes[profile.defaultSeason]?profile.defaultSeason:'dong';
 let eventTheme=resolveEventTheme(profile.eventTheme);
 const ring=document.querySelector('#ring'),cursor=document.querySelector('#cur'),bar=document.querySelector('#bar');
 const activePalette=()=>eventPalettes[eventTheme]||palettes[season];
 const hasGrad=typeof ctx.createRadialGradient==='function'&&typeof ctx.createLinearGradient==='function';
 let gradCache={};
 function buildGradients(cx,cy,R,c){
  if(!hasGrad){gradCache={};return;}
  const planet=ctx.createRadialGradient(cx-R*.38,cy-R*.40,R*.05,cx+R*.14,cy+R*.18,R*1.06);
  planet.addColorStop(0,'rgba(255,255,255,.54)');
  planet.addColorStop(.24,c[0]+'72');
  planet.addColorStop(.62,c[1]+'3c');
  planet.addColorStop(1,'rgba(3,7,20,.92)');
  const atmos=ctx.createRadialGradient(cx,cy,R*.74,cx,cy,R*1.52);
  atmos.addColorStop(0,'rgba(0,0,0,0)');
  atmos.addColorStop(.42,c[0]+'30');
  atmos.addColorStop(.72,c[1]+'18');
  atmos.addColorStop(1,'rgba(0,0,0,0)');
  const noelAura=ctx.createRadialGradient(cx,cy,R*.08,cx,cy,R*1.48);
  noelAura.addColorStop(0,'rgba(253,224,71,.26)');
  noelAura.addColorStop(.44,'rgba(16,185,129,.18)');
  noelAura.addColorStop(.78,'rgba(56,189,248,.09)');
  noelAura.addColorStop(1,'rgba(0,0,0,0)');
  const noelCyl=ctx.createLinearGradient(cx-R*1.12,cy,cx+R*1.12,cy);
  noelCyl.addColorStop(0,'rgba(186,230,253,.88)');
  noelCyl.addColorStop(.20,'rgba(52,211,153,.96)');
  noelCyl.addColorStop(.48,'rgba(5,150,105,.96)');
  noelCyl.addColorStop(.82,'rgba(2,44,34,.98)');
  noelCyl.addColorStop(1,'rgba(14,116,144,.84)');
  const noelSnowBase=ctx.createRadialGradient(cx,cy+R*1.08,R*.04,cx,cy+R*1.14,R*1.32);
  noelSnowBase.addColorStop(0,'rgba(254,243,199,.66)');
  noelSnowBase.addColorStop(.38,'rgba(240,249,255,.52)');
  noelSnowBase.addColorStop(.78,'rgba(125,211,252,.20)');
  noelSnowBase.addColorStop(1,'rgba(0,0,0,0)');
  const tetSilk=ctx.createRadialGradient(cx-R*.10,cy-R*.08,R*.04,cx,cy,R*.98);
  tetSilk.addColorStop(0,'rgba(255,253,235,.98)');
  tetSilk.addColorStop(.28,'rgba(251,191,36,.92)');
  tetSilk.addColorStop(.64,'rgba(220,38,38,.93)');
  tetSilk.addColorStop(.88,'rgba(127,29,29,.95)');
  tetSilk.addColorStop(1,'rgba(69,10,10,.90)');
  const mx=cx+R*.24,my=cy-R*.18;
  const moonSurf=ctx.createRadialGradient(mx-R*.22,my-R*.22,R*.04,mx,my,R*.82);
  moonSurf.addColorStop(0,'#ffffff');
  moonSurf.addColorStop(.42,'#fef9c3');
  moonSurf.addColorStop(.78,'#f59e0b');
  moonSurf.addColorStop(1,'rgba(180,83,9,.32)');
  const moonHalo=ctx.createRadialGradient(mx,my,R*.52,mx,my,R*1.62);
  moonHalo.addColorStop(0,'rgba(254,249,195,.42)');
  moonHalo.addColorStop(.44,'rgba(251,191,36,.18)');
  moonHalo.addColorStop(1,'rgba(0,0,0,0)');
  const hwx=cx+R*.30,hwy=cy-R*.26;
  const hwMoon=ctx.createRadialGradient(hwx,hwy,R*.05,hwx,hwy,R*.95);
  hwMoon.addColorStop(0,'rgba(254,243,199,.68)');
  hwMoon.addColorStop(.36,'rgba(249,115,22,.34)');
  hwMoon.addColorStop(.68,'rgba(147,51,234,.20)');
  hwMoon.addColorStop(1,'rgba(0,0,0,0)');
  const pumpkinBody=ctx.createRadialGradient(cx-R*.26,cy-R*.24,R*.06,cx,cy,R*.92);
  pumpkinBody.addColorStop(0,'rgba(255,237,213,.96)');
  pumpkinBody.addColorStop(.38,'rgba(234,88,12,.95)');
  pumpkinBody.addColorStop(.78,'rgba(124,45,18,.94)');
  pumpkinBody.addColorStop(1,'rgba(59,7,100,.72)');
  gradCache={cx,cy,R,key:eventTheme+':'+season,planet,atmos,noelAura,noelCyl,noelSnowBase,tetSilk,moonSurf,moonHalo,hwMoon,pumpkinBody};
 }

 // Bespoke SVG emblems for Default & 4 Holiday 3D Floating Artifacts
 const SUIT_SVG={
  '♠':'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.8C8.7 6.2 3.8 10 3.8 14.3c0 2.6 2 4.5 4.4 4.5 1.3 0 2.4-.6 3.1-1.6-.2 1.8-.9 3.4-2.3 4.8h6c-1.4-1.4-2.1-3-2.3-4.8.7 1 1.8 1.6 3.1 1.6 2.4 0 4.4-1.9 4.4-4.5C20.2 10 15.3 6.2 12 1.8zm0 5.4l1.9 3.6-1.9 1.3-1.9-1.3L12 7.2z"/></svg>',
  '♥':'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21.4C10.1 19.7 3.4 14.2 3.4 8.5 3.4 5.3 5.9 2.9 9 2.9c1.8 0 3.2.9 3 2.2.2-1.3 1.2-2.2 3-2.2 3.1 0 5.6 2.4 5.6 5.6 0 5.7-6.7 11.2-8.6 12.9zm0-12.1l-2 2.4 2 2.4 2-2.4-2-2.4z"/></svg>',
  '♦':'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.8c2.2 4.3 5.3 7.7 8.6 10.2-3.3 2.5-6.4 5.9-8.6 10.2-2.2-4.3-5.3-7.7-8.6-10.2C6.7 9.5 9.8 6.1 12 1.8zm0 6.4L9.2 12l2.8 3.8L14.8 12 12 8.2z"/></svg>',
  '♣':'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.8a4 4 0 0 0-4 4c0 1.3.6 2.5 1.6 3.2a4 4 0 1 0-2.2 7.3c1.3 0 2.5-.6 3.2-1.6-.2 1.9-.9 3.6-2.4 5.3h7.6c-1.5-1.7-2.2-3.4-2.4-5.3.7 1 1.9 1.6 3.2 1.6a4 4 0 1 0-2.2-7.3c1-.7 1.6-1.9 1.6-3.2a4 4 0 0 0-4-4z"/></svg>',
  '★':'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 18.5h18V21H3v-2.5zm-.4-1.7L5.2 7.4l4.8 4L12 3.2l2 8.2 4.8-4 2.6 9.4H2.6zM5 4.8a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm14 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM12 .8a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z"/></svg>'
 };
 const THEME_CARD_EMBLEMS={
  noel:[
   ['❄','NOEL','<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2 5.5 10h3.7L5 16h4.8L6.5 21h11L14.2 16H19l-4.2-6h3.7L12 2zm-1 19h2v2h-2z"/></svg>',false],
   ['★','STAR','<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17M12 5.5 9.5 3.5M12 5.5l2.5-2M12 18.5l-2.5 2M12 18.5l2.5 2"/></svg>',false],
   ['🔔','GIFT','<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3a6 6 0 0 0-6 6v4.2L4 16v1.5h16V16l-2-2.8V9a6 6 0 0 0-6-6zm0 18a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 21z"/></svg>',true]
  ],
  tet:[
   ['福','PHÚC','<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5.5" r="3.3" fill="currentColor"/><circle cx="18.2" cy="9.8" r="3.3" fill="currentColor"/><circle cx="15.8" cy="17.2" r="3.3" fill="currentColor"/><circle cx="8.2" cy="17.2" r="3.3" fill="currentColor"/><circle cx="5.8" cy="9.8" r="3.3" fill="currentColor"/><circle cx="12" cy="12" r="2.3" fill="#7f1d1d"/></svg>',true],
   ['祿','LỘC','<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M2 14c2-4 6-6 10-6s8 2 10 6c-2 4-6 6-10 6s-8-2-10-6zm6-4c1.5-2 6.5-2 8 0l-4 3-4-3z"/></svg>',true],
   ['春','TẾT','<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="12" rx="7.5" ry="6.5" fill="currentColor"/><rect x="9" y="3.5" width="6" height="2" rx="1" fill="currentColor"/><rect x="9.5" y="18.5" width="5" height="2" rx="1" fill="currentColor"/><path d="M10.5 20.5v3M13.5 20.5v3" stroke="currentColor" stroke-width="1.6"/></svg>',true]
  ],
  trungthu:[
   ['★','TRĂNG','<svg viewBox="0 0 24 24" aria-hidden="true"><polygon fill="currentColor" points="12,2 14.9,8.6 22,9.3 16.6,14 18.2,21 12,17.3 5.8,21 7.4,14 2,9.3 9.1,8.6"/></svg>',false],
   ['☾','RẰM','<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14.5 3a9 9 0 1 0 6.5 14.8A7.5 7.5 0 0 1 14.5 3z"/></svg>',false],
   ['❀','SEN','<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 4c2.2 3.5 2.5 6.8 0 10-2.5-3.2-2.2-6.5 0-10zm-5.5 3.5c3 1.5 4.8 4.2 4.5 7.5-3.2-.8-5.2-3.5-4.5-7.5zm11 0c.7 4-1.3 6.7-4.5 7.5-.3-3.3 1.5-6 4.5-7.5zM5 16h14c-1.8 2.8-4.4 4-7 4s-5.2-1.2-7-4z"/></svg>',true]
  ],
  halloween:[
   ['🎃','PUMPKIN','<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M11 2h2v3h-2zm1 3c-5.2 0-9 3.6-9 8.5S6.8 21 12 21s9-2.6 9-7.5S17.2 5 12 5zm-3.5 5.2 2 2.8H7l1.5-2.8zm7 0L17 13h-3.5l2-2.8zm-7.5 5.6c1.8 1.4 6.2 1.4 8 0l.8 1.5c-2.4 1.8-7.2 1.8-9.6 0l.8-1.5z"/></svg>',true],
   ['☾','ARCANA','<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M2 12c3-4 6-4 8-1l2-3 2 3c2-3 5-3 8 1-3.5.8-6 2.8-7.8 5.5L12 15l-2.2 2.5C8 14.8 5.5 12.8 2 12z"/></svg>',false],
   ['✦','MYSTIC','<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="11" r="7" fill="currentColor"/><path fill="currentColor" d="M7 19h10l-1.5 3h-7z"/></svg>',false]
  ]
 };
 const CARD_TITLES={'A':'ACE','K':'KING','Q':'QUEEN','J':'JACK','★':'JOKER'};
 const objects=[
  [55,16,76,.84,-14,24,-1,'♠','A',65],
  [93,17,70,.82,15,27,-4,'♥','K',40],
  [55,78,68,.76,-19,30,-7,'★','★',-15],
  [92,78,56,.82,14,22,-3,null,null,75],
  [74,88,46,.72,16,20,-5,null,null,-35],
  [74,11,48,.58,-18,26,-2,'♦','Q',-65],
  [95,48,50,.62,20,28,-8,'♣','J',25],
  [10,86,52,.36,-15,32,-6,'♥','A',-65],
  [28,12,38,.32,9,24,-2,null,null,-90],
  [40,88,42,.36,-11,23,-7,null,null,-50]
 ];
 const pips=[[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]];
 const elements=[];

 function renderArtifactHtml(o,i){
  if(eventTheme==='default'){
   if(o[7]){
    const red=['♥','♦','★'].includes(o[7]),isJoker=o[8]==='★',svg=SUIT_SVG[o[7]],pipSvg=isJoker?SUIT_SVG['♦']:svg,corner='<span class="card-corner"><b>'+o[8]+'</b><small>'+pipSvg+'</small></span>',tag=o[2]>=110?'<em class="card-royal-tag">'+(CARD_TITLES[o[8]]||'ROYAL')+'</em>':'';
    return '<div class="game-spin playing-card'+(isJoker?' joker-card':'')+'"><div class="card-face card-front'+(red?' red':'')+'"><i class="card-filigree"></i>'+corner+'<span class="card-medallion"></span><span class="card-symbol">'+svg+'</span>'+tag+corner.replace('card-corner','card-corner bottom')+'<i class="card-holo"></i></div><div class="card-edge"></div><div class="card-face card-back"><i class="card-back-frame"></i><span><i>✦</i></span></div></div>';
   }
   return '<div class="game-spin die">'+pips.map(face=>'<div class="die-face">'+face.map(p=>'<i class="die-pip" style="grid-area:'+Math.ceil(p/3)+'/'+((p-1)%3+1)+'"></i>').join('')+'</div>').join('')+'</div>';
  }
  const pack=THEME_CARD_EMBLEMS[eventTheme]||THEME_CARD_EMBLEMS.noel;
  if(o[7]){
   const [glyph,label,svg,isRed]=pack[i%pack.length];
   const corner='<span class="card-corner"><b>'+glyph+'</b></span>';
   const tag=o[2]>=110?'<em class="card-royal-tag">'+label+'</em>':'';
   const backGlyph=eventTheme==='noel'?'❄':eventTheme==='tet'?'福':eventTheme==='trungthu'?'★':'✦';
   return '<div class="game-spin playing-card ev-card-'+eventTheme+'"><div class="card-face card-front'+(isRed?' red':'')+'"><i class="card-filigree"></i>'+corner+'<span class="card-medallion"></span><span class="card-symbol">'+svg+'</span>'+tag+corner.replace('card-corner','card-corner bottom')+'<i class="card-holo"></i></div><div class="card-edge"></div><div class="card-face card-back"><i class="card-back-frame"></i><span><i>'+backGlyph+'</i></span></div></div>';
  }
  // 6-sided 3D Holiday Cube Artifact: Wrapped 3D Gift Box (Noel) / 3D Bamboo-tied Bánh Chưng (Tết) / 3D Glowing Silk Lantern Cube (Trung Thu) / 3D Carved Pumpkin Cube (Halloween)
  return '<div class="game-spin die ev-cube-'+eventTheme+'">'+pips.map((_,fi)=>'<div class="die-face ev-cube-face f'+(fi+1)+'"><i class="ev-ribbon-v"></i><i class="ev-ribbon-h"></i><i class="ev-cube-seal"></i></div>').join('')+'</div>';
 }

 function syncPaletteDom(){
  const pal=activePalette();
  ['--a','--b','--c','--bg'].forEach((key,i)=>document.documentElement.style.setProperty(key,pal[i]));
  document.documentElement.dataset.season=season;
  document.documentElement.dataset.eventTheme=eventTheme;
 }
 function setSeason(id){season=id;syncPaletteDom();}
 function setEventTheme(raw){
  const next=resolveEventTheme(raw);
  const changed=next!==eventTheme;
  eventTheme=next;
  syncPaletteDom();
  if(changed){fireworks=[];refreshObjectSkins();}
 }
 syncPaletteDom();document.body.classList.add('motion-ready');document.body.classList.remove('motion-paused');document.body.classList.toggle('motion-low',low);

 function syncObjects(){
  const count=low?5:10;while(elements.length>count)elements.pop().remove();
  for(let i=elements.length;i<count;i++){
   const o=objects[i],el=document.createElement('div');el.className='game-object';
   world.append(el);elements.push(el);
  }
  layoutAndSkinObjects();
 }
 let lastLayoutMobile=null;
 function layoutAndSkinObjects(){
  const isMob=innerWidth<820;
  lastLayoutMobile=isMob;
  // Separated peripheral coordinates: zero overlap with centerpiece 3D sculpture (76%,47% desktop / 78%,27% mobile) and zero clutter behind Hero text!
  const mobCoords=[
   [53,14,34,.52],[91,52,36,.56],[89,82,34,.50],[91,13,28,.54],[64,87,30,.48]
  ];
  const deskFestCoords=[
   [55,17,74],[93,18,68],[55,77,66],[92,78,54],[74,88,46],
   [74,11,48],[95,48,50],[10,86,50],[28,12,38],[40,88,42]
  ];
  const scaleMul=!isMob&&innerWidth<1120?.82:1;
  for(let i=0;i<elements.length;i++){
   const o=objects[i],el=elements[i];
   const mc=isMob?mobCoords[i%mobCoords.length]:null;
   const fc=!isMob&&eventTheme!=='default'?deskFestCoords[i]:null;
   const ox=mc?mc[0]:(fc?fc[0]:o[0]);
   const oy=mc?mc[1]:(fc?fc[1]:o[1]);
   const osz=Math.round((mc?mc[2]:(fc?fc[2]:o[2]))*scaleMul);
   const op=mc?mc[3]:o[3];
   const dscale=isMob?'1':Math.max(.86,Math.min(1.08,1+(o[9]||0)/1100)).toFixed(3);
   Object.entries({x:ox+'%',y:oy+'%',size:osz+'px',opacity:op,tilt:o[4]+'deg',spin:o[5]+'s',delay:o[6]+'s',float:(6.8+(i%5)*1.2)+'s',dscale}).forEach(([key,v])=>el.style.setProperty('--'+key,v));
   el.innerHTML='<div class="game-float">'+renderArtifactHtml(o,i)+'</div>';
  }
 }
 function refreshObjectSkins(){layoutAndSkinObjects();}
 syncObjects();

 function updateQuality(){
  const next=adaptiveLow||profile.motionQuality==='light'||deviceLow();
  if(next!==low){low=next;document.body.classList.toggle('motion-low',low);syncObjects();}
  else if(lastLayoutMobile!==(innerWidth<820)){layoutAndSkinObjects();}
  document.body.classList.toggle('motion-ultra-low',ultraLow);
 }

 function resize(){
  w=Math.max(1,innerWidth);h=Math.max(1,innerHeight);
  if(lastLayoutMobile!==(w<820))layoutAndSkinObjects();
  const maxPixels=ultraLow?380000:(low?500000:1250000);
  const ratio=Math.min(devicePixelRatio||1,low?1.05:1.2,Math.sqrt(maxPixels/(w*h)));
  canvas.width=Math.max(1,Math.floor(w*ratio));canvas.height=Math.max(1,Math.floor(h*ratio));ctx.setTransform(ratio,0,0,ratio,0,0);
  stars=Array.from({length:ultraLow?28:(low?48:115)},(_,i)=>({x:Math.random()*2-1,y:Math.random()*2-1,z:Math.random(),p:Math.random()*6.28,tint:i%3}));

  // Dense multi-depth 3D blizzard for Noel (up to 125 snowflakes!), abundant blossoms/sky-lanterns for festivals.
  const baseCount=eventTheme==='noel'?(ultraLow?34:(low?62:124)):eventTheme==='tet'?(ultraLow?18:(low?34:64)):eventTheme!=='default'?(ultraLow?16:(low?28:54)):(ultraLow?8:(low?12:24));
  flora=Array.from({length:baseCount},(_,i)=>({
   x:Math.random()*w,y:Math.random()*h,z:.35+Math.random()*.95,
   r:2.1+Math.random()*3.8,a:Math.random()*6.28,va:(Math.random()-.5)*1.9,
   vx:(Math.random()-.5)*22,vy:16+Math.random()*30,p:Math.random()*6.28,alt:i%2===0,kind:i%6
  }));

  const n=ultraLow?60:(low?92:195),golden=Math.PI*(3-Math.sqrt(5));
  sphere=Array.from({length:n},(_,i)=>{const yy=1-(i/(n-1))*2,r=Math.sqrt(Math.max(0,1-yy*yy)),th=golden*i;return [Math.cos(th)*r,yy,Math.sin(th)*r,i%8===0,i%19===0];});
  const m=ultraLow?34:(low?50:115);orbit=Array.from({length:m},(_,i)=>{const a=i/m*Math.PI*2,rr=1.42+Math.random()*.38;return [Math.cos(a)*rr,(Math.random()-.5)*.05,Math.sin(a)*rr,Math.random()*6.28];});
  const m2=ultraLow?18:(low?28:72);orbit2=Array.from({length:m2},(_,i)=>{const a=i/m2*Math.PI*2,rr=1.95+Math.random()*.22;return [Math.cos(a)*rr,(Math.random()-.5)*.04,Math.sin(a)*rr,Math.random()*6.28];});

  // Precompute 3D Volumetric Conical Pine Tree Foliage, Spiral Fairy-Light Garland & 3D Glass Ornaments for Noel!
  const fn=ultraLow?72:(low?130:230);
  treeFoliage=Array.from({length:fn},(_,i)=>{
   const u=i/(fn-1),tier=Math.floor(u*5),tu=(u*5)-tier;
   const py=-1.14+u*2.18;
   const coneR=(.12+u*.96)*(.72+.34*tu);
   const th=golden*i*1.7;
   const scallop=1+.13*Math.sin(th*7);
   const rr=coneR*scallop*(.84+(i%5)*.04);
   return [Math.cos(th)*rr,py,Math.sin(th)*rr,tu>.76,i%11===0];
  });
  const bn=ultraLow?10:(low?18:28);
  treeBaubles=Array.from({length:bn},(_,i)=>{
   const u=.14+(i/bn)*.82,py=-1.1+u*2.12,rr=(.18+u*.98)*1.04,th=i*2.39996;
   return [Math.cos(th)*rr,py,Math.sin(th)*rr,i%3];
  });
  const sn=ultraLow?28:(low?44:68);
  treeSpiral=Array.from({length:sn},(_,i)=>{
   const u=i/(sn-1),py=-1.12+u*2.16,rr=(.1+u*1.02)*1.05,th=u*Math.PI*2*4.5;
   return [Math.cos(th)*rr,py,Math.sin(th)*rr];
  });

  maxScroll=Math.max(1,(document.documentElement?.scrollHeight||document.body.scrollHeight||h)-h);
  dirty=true;
 }

 let cY=1,sY=0,cX=1,sX=0;
 function setAngles(ax,ay){cY=Math.cos(ay);sY=Math.sin(ay);cX=Math.cos(ax);sX=Math.sin(ax);}
 function projInto(px,py,pz,cx,cy,scale,out){
  const x1=px*cY+pz*sY,z1=-px*sY+pz*cY,y1=py*cX-z1*sX,z2=py*sX+z1*cX,f=3.3/(3.3+z2);
  out[0]=cx+x1*scale*f;out[1]=cy+y1*scale*f;out[2]=z2;out[3]=f;return out;
 }
 const pTmp=[0,0,0,1],pTmp2=[0,0,0,1];

 function scroll(){const sy=scrollY||0;warp=Math.min(7,warp+Math.abs(sy-lastScroll)*.022);lastScroll=sy;progress=Math.min(Math.max(0,sy/maxScroll),1);dirty=true;document.body.classList.toggle('past-hero',sy>h*1.15);if(reduced&&bar)bar.style.transform='scaleX('+progress.toFixed(4)+')';}
 function pointer(e){if(!fine||reduced)return;x=e.clientX;y=e.clientY;pointerAt=performance.now();if(cursor)cursor.style.transform='translate3d('+x+'px,'+y+'px,0)';ring?.classList.toggle('big',!!e.target.closest?.('a,button,input,textarea'));}
 function clickWave(e){
  if(reduced||ultraLow||typeof e.clientX!=='number')return;
  const sparks=[];
  const nSp=low?5:8;
  for(let i=0;i<nSp;i++){
   const a=(i/nSp)*6.2832+(Math.random()-.5)*.28,spd=68+Math.random()*84;
   sparks.push({x:e.clientX,y:e.clientY,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd,sz:1.6+Math.random()*1.4});
  }
  ripples.push({x:e.clientX,y:e.clientY,r:6,life:1,sparks});
  if(ripples.length>4)ripples.shift();
 }

 // Ascending Rocket + Dual-Ring Chrysanthemum & Willow 3D Fireworks for Tết Nguyên Đán
 function drawTetFireworks(dt){
  if(eventTheme!=='tet'||ultraLow)return;
  if(!reduced&&dt>0){
   fwCooldown-=dt;
   if(fwCooldown<=0&&fireworks.length<(low?2:4)){
    fwCooldown=.75+Math.random()*1.05;
    const bx=w*(.12+Math.random()*.76),ty=h*(.1+Math.random()*.28);
    fireworks.push({phase:'launch',x:bx,y:h*.72,ty,vy:-(360+Math.random()*180),life:1,sparks:[]});
   }
  }
  const cols=['#ffd54f','#ff3b3b','#ff8fab','#fff4c2'];
  for(let i=fireworks.length-1;i>=0;i--){
   const fw=fireworks[i];
   if(fw.phase==='launch'){
    const py0=fw.y;
    fw.y+=fw.vy*dt;
    ctx.strokeStyle='#fde047';ctx.globalAlpha=.85;ctx.lineWidth=2.1;
    ctx.beginPath();ctx.moveTo(fw.x,py0+16);ctx.lineTo(fw.x,fw.y);ctx.stroke();
    ctx.fillStyle='#ffffff';ctx.globalAlpha=.95;
    ctx.beginPath();ctx.arc(fw.x,fw.y,2.4,0,6.283);ctx.fill();
    if(fw.y<=fw.ty||dt===0){
     fw.phase='burst';fw.life=1;
     const nOuter=low?16:26,nInner=low?8:14;
     for(let k=0;k<nOuter;k++){
      const ang=(k/nOuter)*6.2832+(Math.random()-.5)*.1,spd=85+Math.random()*95;
      fw.sparks.push({x:fw.x,y:fw.y,px:fw.x,py:fw.y,vx:Math.cos(ang)*spd,vy:Math.sin(ang)*spd,col:cols[(k+i)%4],sz:1.8});
     }
     for(let k=0;k<nInner;k++){
      const ang=(k/nInner)*6.2832,spd=38+Math.random()*36;
      fw.sparks.push({x:fw.x,y:fw.y,px:fw.x,py:fw.y,vx:Math.cos(ang)*spd,vy:Math.sin(ang)*spd,col:'#fff3c4',sz:1.3});
     }
    }
    continue;
   }
   fw.life-=dt*.64;
   if(fw.life<=0){fireworks.splice(i,1);continue;}
   if(fw.life>.72){
    ctx.fillStyle='#fde047';ctx.globalAlpha=(fw.life-.72)*.95;
    ctx.beginPath();ctx.arc(fw.x,fw.y,(1.04-fw.life)*68,0,6.283);ctx.fill();
   }
   for(const sp of fw.sparks){
    sp.px=sp.x;sp.py=sp.y;
    sp.x+=sp.vx*dt;sp.y+=sp.vy*dt;
    sp.vx*=(1-dt*1.25);sp.vy=sp.vy*(1-dt*1.05)+52*dt;
    ctx.strokeStyle=sp.col;ctx.globalAlpha=fw.life*.82;ctx.lineWidth=sp.sz;
    ctx.beginPath();ctx.moveTo(sp.px,sp.py);ctx.lineTo(sp.x,sp.y);ctx.stroke();
    ctx.fillStyle='#ffffff';ctx.globalAlpha=fw.life*.94;
    ctx.beginPath();ctx.arc(sp.x,sp.y,sp.sz*fw.life+.35,0,6.283);ctx.fill();
   }
  }
 }

 // 1) NOEL 3D SCULPTURE: Volumetric Cylindrically-Lit 3D Alpine Spruce Tree + Plump Snow Pillows + 3D Snowbank Gifts
 function drawMiniGift3D(gx,gy,gz,s,colTop,colFront,colSide,ribCol,cx,cy,R,alpha){
  const v=[
   projInto(gx-s,gy-s,gz-s,cx,cy,R,[0,0,0,1]),projInto(gx+s,gy-s,gz-s,cx,cy,R,[0,0,0,1]),
   projInto(gx+s,gy-s,gz+s,cx,cy,R,[0,0,0,1]),projInto(gx-s,gy-s,gz+s,cx,cy,R,[0,0,0,1]),
   projInto(gx-s,gy+s,gz-s,cx,cy,R,[0,0,0,1]),projInto(gx+s,gy+s,gz-s,cx,cy,R,[0,0,0,1]),
   projInto(gx+s,gy+s,gz+s,cx,cy,R,[0,0,0,1]),projInto(gx-s,gy+s,gz+s,cx,cy,R,[0,0,0,1])
  ];
  // Front face (0-1-5-4)
  ctx.fillStyle=colFront;ctx.globalAlpha=.95*alpha;
  ctx.beginPath();ctx.moveTo(v[0][0],v[0][1]);ctx.lineTo(v[1][0],v[1][1]);ctx.lineTo(v[5][0],v[5][1]);ctx.lineTo(v[4][0],v[4][1]);ctx.lineTo(v[0][0],v[0][1]);ctx.fill();
  // Visible side face
  if(gx<0){
   ctx.fillStyle=colSide;ctx.beginPath();ctx.moveTo(v[1][0],v[1][1]);ctx.lineTo(v[2][0],v[2][1]);ctx.lineTo(v[6][0],v[6][1]);ctx.lineTo(v[5][0],v[5][1]);ctx.lineTo(v[1][0],v[1][1]);ctx.fill();
  }else{
   ctx.fillStyle=colSide;ctx.beginPath();ctx.moveTo(v[3][0],v[3][1]);ctx.lineTo(v[0][0],v[0][1]);ctx.lineTo(v[4][0],v[4][1]);ctx.lineTo(v[7][0],v[7][1]);ctx.lineTo(v[3][0],v[3][1]);ctx.fill();
  }
  // Top lid face (3-2-1-0)
  ctx.fillStyle=colTop;ctx.beginPath();ctx.moveTo(v[3][0],v[3][1]);ctx.lineTo(v[2][0],v[2][1]);ctx.lineTo(v[1][0],v[1][1]);ctx.lineTo(v[0][0],v[0][1]);ctx.lineTo(v[3][0],v[3][1]);ctx.fill();
  // Satin cross-ribbons & top bow knot
  ctx.strokeStyle=ribCol;ctx.globalAlpha=.96*alpha;ctx.lineWidth=Math.max(1.5,R*.02);ctx.beginPath();
  ctx.moveTo((v[0][0]+v[1][0])*.5,(v[0][1]+v[1][1])*.5);ctx.lineTo((v[4][0]+v[5][0])*.5,(v[4][1]+v[5][1])*.5);
  ctx.moveTo((v[0][0]+v[1][0])*.5,(v[0][1]+v[1][1])*.5);ctx.lineTo((v[3][0]+v[2][0])*.5,(v[3][1]+v[2][1])*.5);
  ctx.moveTo((v[0][0]+v[3][0])*.5,(v[0][1]+v[3][1])*.5);ctx.lineTo((v[1][0]+v[2][0])*.5,(v[1][1]+v[2][1])*.5);
  ctx.stroke();
  const bx=(v[0][0]+v[1][0]+v[2][0]+v[3][0])*.25,by=(v[0][1]+v[1][1]+v[2][1]+v[3][1])*.25;
  ctx.fillStyle='#fffbeb';ctx.beginPath();ctx.arc(bx,by-R*.015,Math.max(1.8,R*.024),0,6.283);ctx.fill();
 }

 function drawNoelTree3D(cx,cy,R,alpha){
  const tilt=-.16+tiltX*.5,rot=t*.52+tiltY;
  if(gradCache.noelAura){
   ctx.fillStyle=gradCache.noelAura;ctx.globalAlpha=alpha;
   ctx.beginPath();ctx.arc(cx,cy,R*1.46,0,6.283);ctx.fill();
  }else{
   for(let k=3;k>=1;k--){ctx.fillStyle=k===2?'#38bdf8':'#10b981';ctx.globalAlpha=.048*alpha;ctx.beginPath();ctx.arc(cx,cy,R*(.84+k*.22),0,6.283);ctx.fill();}
  }
  setAngles(tilt,rot);

  // Plush 3D Snowdrift Mound catching warm golden tree-light reflection
  ctx.fillStyle=gradCache.noelSnowBase||'#e0f2fe';ctx.globalAlpha=(gradCache.noelSnowBase?.95:.26)*alpha;
  ctx.beginPath();
  for(let i=0;i<=36;i++){
   const a=(i/36)*6.2832,bump=1+.06*Math.sin(a*3+1.1);
   const p=projInto(Math.cos(a)*1.34*bump,1.16-.03*Math.cos(a*2),Math.sin(a)*1.28*bump,cx,cy,R,pTmp);
   if(i===0)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1]);
  }
  ctx.fill();
  ctx.strokeStyle='#e0f2fe';ctx.globalAlpha=.56*alpha;ctx.lineWidth=1.6;ctx.stroke();

  // Shaded cedar trunk rooted in snowdrift
  const trTop=projInto(0,.86,0,cx,cy,R,pTmp),trBot=projInto(0,1.15,0,cx,cy,R,pTmp2);
  ctx.strokeStyle='#451a03';ctx.globalAlpha=.95*alpha;ctx.lineWidth=Math.max(7,R*.098);
  ctx.beginPath();ctx.moveTo(trTop[0],trTop[1]);ctx.lineTo(trBot[0],trBot[1]);ctx.stroke();
  ctx.strokeStyle='#b45309';ctx.globalAlpha=.62*alpha;ctx.lineWidth=Math.max(2.2,R*.032);
  ctx.beginPath();ctx.moveTo(trTop[0]-R*.022,trTop[1]);ctx.lineTo(trBot[0]-R*.022,trBot[1]);ctx.stroke();

  // 6 Lush Cylindrically-Shaded 3D Alpine Spruce Bough Tiers + Plump 3D Snow-Pillow Scallops
  const tiers=[
   [-1.22,-.76,.36],[-.93,-.42,.55],[-.62,-.06,.74],[-.30,.30,.92],[.04,.66,1.09],[.38,1.00,1.25]
  ];
  const segs=30,ribs=9;
  for(let ti=tiers.length-1;ti>=0;ti--){
   const [yTop,yBot,rBot]=tiers[ti];
   const pApex=projInto(0,yTop,0,cx,cy,R,pTmp2);

   // Deep spruce ambient-occlusion shadow cast onto the tier below
   if(ti<tiers.length-1){
    ctx.fillStyle='#011c15';ctx.globalAlpha=.62*alpha;ctx.beginPath();
    ctx.moveTo(pApex[0],pApex[1]+R*.045);
    for(let i=0;i<=18;i++){
     const camPhi=Math.PI+(i/18)*Math.PI,a=rot+camPhi,sc=rBot*1.04*(1+.09*Math.sin(a*ribs));
     const p=projInto(Math.cos(a)*sc,yBot+.06,Math.sin(a)*sc,cx,cy,R,pTmp);
     ctx.lineTo(p[0],p[1]);
    }
    ctx.lineTo(pApex[0],pApex[1]+R*.045);ctx.fill();
   }

   // Solid 3D conical evergreen body shaded with horizontal cylindrical normal lighting (noelCyl)
   ctx.fillStyle=gradCache.noelCyl||(ti%2===0?'#059669':'#047857');ctx.globalAlpha=.97*alpha;
   ctx.beginPath();
   ctx.moveTo(pApex[0],pApex[1]);
   for(let i=0;i<=segs;i++){
    const camPhi=Math.PI+(i/segs)*Math.PI,a=rot+camPhi;
    const sc=rBot*(1+.115*Math.sin(a*ribs)+.035*Math.cos(a*ribs*2));
    const p=projInto(Math.cos(a)*sc,yBot,Math.sin(a)*sc,cx,cy,R,pTmp);
    ctx.lineTo(p[0],p[1]);
   }
   ctx.lineTo(pApex[0],pApex[1]);ctx.fill();

   // Sunlit/moonlit pine-bough ridge ribs on front hemisphere
   ctx.strokeStyle='#a7f3d0';ctx.globalAlpha=.26*alpha;ctx.lineWidth=1.25;ctx.beginPath();
   for(let r=0;r<ribs;r++){
    const a=(r/ribs)*6.2832,sc=rBot*1.10;
    const pTip=projInto(Math.cos(a)*sc,yBot,Math.sin(a)*sc,cx,cy,R,pTmp);
    if(pTip[2]<-.14){
     ctx.moveTo(pApex[0]+(pTip[0]-pApex[0])*.24,pApex[1]+(pTip[1]-pApex[1])*.24);
     ctx.lineTo(pTip[0],pTip[1]);
    }
   }
   ctx.stroke();

   // Plump 3D Snow-Pillow Cushions resting thick on outward-protruding front bough tips
   ctx.fillStyle='#f8fafc';ctx.globalAlpha=.90*alpha;ctx.beginPath();
   for(let i=1;i<=segs-1;i++){
    const camPhi=Math.PI+(i/segs)*Math.PI,a=rot+camPhi;
    const sc=rBot*(1+.115*Math.sin(a*ribs)+.035*Math.cos(a*ribs*2));
    const p=projInto(Math.cos(a)*sc,yBot+.008,Math.sin(a)*sc,cx,cy,R,pTmp);
    if(i===1)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1]);
   }
   for(let i=segs-1;i>=1;i--){
    const camPhi=Math.PI+(i/segs)*Math.PI,a=rot+camPhi;
    const lobe=Math.max(0,Math.sin(a*ribs));
    const snowThick=.022+.036*lobe;
    const sc=rBot*(1+.115*Math.sin(a*ribs)+.035*Math.cos(a*ribs*2))*.96;
    const p=projInto(Math.cos(a)*sc,yBot-snowThick,Math.sin(a)*sc,cx,cy,R,pTmp);
    ctx.lineTo(p[0],p[1]);
   }
   ctx.fill();
  }

  // Two Miniature 3D Wrapped Christmas Gift Boxes nestled on the front snowdrift
  if(!ultraLow){
   setAngles(tilt,.28+tiltY*.35);
   drawMiniGift3D(-.58,1.06,-.46,.115,'#fb7185','#e11d48','#9f1239','#fde047',cx,cy,R,alpha);
   drawMiniGift3D(.54,1.08,-.42,.098,'#7dd3fc','#0284c7','#075985','#fef08a',cx,cy,R,alpha);
   setAngles(tilt,rot);
  }

  // Batched 3D emerald foliage & sparkling frost needles
  ctx.fillStyle='#a7f3d0';ctx.globalAlpha=.80*alpha;ctx.beginPath();
  for(const f of treeFoliage){
   if(f[3])continue;
   const p=projInto(f[0],f[1],f[2],cx,cy,R,pTmp);
   if(p[2]<0){const rad=2.1*p[3];ctx.moveTo(p[0]+rad,p[1]);ctx.arc(p[0],p[1],rad,0,6.283);}
  }
  ctx.fill();
  ctx.fillStyle='#ffffff';ctx.globalAlpha=.96*alpha;ctx.beginPath();
  for(const f of treeFoliage){
   if(!f[3])continue;
   const p=projInto(f[0],f[1],f[2],cx,cy,R,pTmp);
   if(p[2]<0){const rad=2.6*p[3];ctx.moveTo(p[0]+rad,p[1]);ctx.arc(p[0],p[1],rad,0,6.283);}
  }
  ctx.fill();

  // Warm 2700K Incandescent Fairy-Light Garland + Twinkling Filament Micro-Bulbs
  for(const front of [false,true]){
   ctx.beginPath();let pen=false;
   for(let i=0;i<treeSpiral.length;i++){
    const s=treeSpiral[i],p=projInto(s[0],s[1],s[2],cx,cy,R,pTmp);
    if((p[2]<0)===front){if(pen)ctx.lineTo(p[0],p[1]);else{ctx.moveTo(p[0],p[1]);pen=true;}}else pen=false;
   }
   ctx.strokeStyle=front?'#fef08a':'#d97706';ctx.globalAlpha=(front?.88:.24)*alpha;ctx.lineWidth=front?2.0:1.0;ctx.stroke();
  }
  ctx.fillStyle='#fde047';ctx.globalAlpha=.34*alpha;ctx.beginPath();
  for(let i=1;i<treeSpiral.length;i+=3){
   const s=treeSpiral[i],p=projInto(s[0],s[1],s[2],cx,cy,R,pTmp);
   if(p[2]<0){const br=4.4*p[3]*(.75+.25*Math.sin(t*3.8+i));ctx.moveTo(p[0]+br,p[1]);ctx.arc(p[0],p[1],br,0,6.283);}
  }
  ctx.fill();
  ctx.fillStyle='#fffef5';ctx.globalAlpha=.96*alpha;ctx.beginPath();
  for(let i=1;i<treeSpiral.length;i+=3){
   const s=treeSpiral[i],p=projInto(s[0],s[1],s[2],cx,cy,R,pTmp);
   if(p[2]<0){const br=1.7*p[3];ctx.moveTo(p[0]+br,p[1]);ctx.arc(p[0],p[1],br,0,6.283);}
  }
  ctx.fill();

  // 3D Hand-Blown Specular Glass Ornaments (crimson lacquer, 24K gold, ice sapphire)
  const bCols=['#e11d48','#f59e0b','#0284c7'],bHi=['#fda4af','#fef08a','#bae6fd'];
  for(let k=0;k<treeBaubles.length;k++){
   const b=treeBaubles[k],p=projInto(b[0],b[1],b[2],cx,cy,R,pTmp);
   const isFront=p[2]<0,rad=(isFront?5.4:3)*p[3];
   const pulse=.75+.25*Math.sin(t*2.8+k);
   if(isFront){
    ctx.fillStyle=bHi[b[3]];ctx.globalAlpha=.24*pulse*alpha;
    ctx.beginPath();ctx.arc(p[0],p[1],rad*2.25,0,6.283);ctx.fill();
   }
   ctx.fillStyle=bCols[b[3]];ctx.globalAlpha=(isFront?.98:.36)*alpha;
   ctx.beginPath();ctx.arc(p[0],p[1],rad,0,6.283);ctx.fill();
   if(isFront){
    ctx.fillStyle=bHi[b[3]];ctx.globalAlpha=.80*alpha;
    ctx.beginPath();ctx.arc(p[0]-rad*.2,p[1]-rad*.2,rad*.62,0,6.283);ctx.fill();
    ctx.fillStyle='#ffffff';ctx.globalAlpha=.98*alpha;
    ctx.beginPath();ctx.arc(p[0]-rad*.34,p[1]-rad*.34,rad*.28,0,6.283);ctx.fill();
   }
  }

  // Radiant 3D Bethlehem Star Topper with warm golden bloom & optical diffraction cross-flare
  const sp=projInto(0,-1.25,0,cx,cy,R,pTmp),sr=R*.166*(1+.06*Math.sin(t*3.2));
  ctx.fillStyle='#fbbf24';ctx.globalAlpha=.28*alpha;ctx.beginPath();ctx.arc(sp[0],sp[1],sr*2.45,0,6.283);ctx.fill();
  ctx.fillStyle='#fef08a';ctx.globalAlpha=.56*alpha;ctx.beginPath();ctx.arc(sp[0],sp[1],sr*1.18,0,6.283);ctx.fill();
  ctx.strokeStyle='#fffef0';ctx.globalAlpha=.72*alpha;ctx.lineWidth=1.4;ctx.beginPath();
  ctx.moveTo(sp[0]-sr*2.25,sp[1]);ctx.lineTo(sp[0]+sr*2.25,sp[1]);
  ctx.moveTo(sp[0],sp[1]-sr*1.85);ctx.lineTo(sp[0],sp[1]+sr*1.85);
  ctx.stroke();
  ctx.fillStyle='#fffef0';ctx.globalAlpha=1*alpha;ctx.beginPath();
  for(let i=0;i<=16;i++){
   const ang=t*.45+i*Math.PI/8,rr=i%2===0?sr:(sr*.36);
   const sx=sp[0]+Math.cos(ang)*rr,sy=sp[1]+Math.sin(ang)*rr;
   if(i===0)ctx.moveTo(sx,sy);else ctx.lineTo(sx,sy);
  }
  ctx.fill();
 }

 // 2) TẾT NGUYÊN ĐÁN 3D SCULPTURE: Imperial Subsurface-Lit Vermilion Silk "Đèn Kéo Quân" + Carved Pagoda Collars + Lucky Knot
 function drawTetLantern3D(cx,cy,R,alpha){
  const ax=-.2+tiltX*.55,ay=t*.45+tiltY;
  for(let k=3;k>=1;k--){
   ctx.fillStyle=k%2?'#dc2626':'#f59e0b';ctx.globalAlpha=.072*alpha;
   ctx.beginPath();ctx.arc(cx,cy,R*(.70+k*.26),0,6.283);ctx.fill();
  }
  setAngles(ax,ay);

  // Golden Hanging Cord + Imperial Jade Bead above Pagoda Crown
  const hTop=projInto(0,-1.28,0,cx,cy,R,pTmp),hCrown=projInto(0,-.96,0,cx,cy,R,pTmp2);
  ctx.strokeStyle='#fde047';ctx.globalAlpha=.92*alpha;ctx.lineWidth=2.4;
  ctx.beginPath();ctx.moveTo(hTop[0],hTop[1]);ctx.lineTo(hCrown[0],hCrown[1]);ctx.stroke();
  ctx.fillStyle='#10b981';ctx.globalAlpha=.96*alpha;
  ctx.beginPath();ctx.arc((hTop[0]+hCrown[0])*.5,(hTop[1]+hCrown[1])*.5,Math.max(3,R*.042),0,6.283);ctx.fill();

  // Subsurface-lit Translucent Vermilion Silk 3D Lantern Body (Candlelight diffusing through woven silk)
  ctx.fillStyle=gradCache.tetSilk||'#dc2626';ctx.globalAlpha=(gradCache.tetSilk?.96:.38)*alpha;ctx.beginPath();
  for(let s=0;s<=20;s++){
   const u=s/20,py=-.86+u*1.68,rad=.30+Math.sin(u*Math.PI)*.78,p=projInto(rad,py,0,cx,cy,R,pTmp);
   if(s===0)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1]);
  }
  for(let s=20;s>=0;s--){
   const u=s/20,py=-.86+u*1.68,rad=.30+Math.sin(u*Math.PI)*.78,p=projInto(-rad,py,0,cx,cy,R,pTmp);
   ctx.lineTo(p[0],p[1]);
  }
  ctx.fill();

  // Warm flickering inner candle flame core + teardrop flame
  const flick=.52+.12*Math.sin(t*5.2)+.04*Math.cos(t*8.7);
  ctx.fillStyle='#fef08a';ctx.globalAlpha=flick*alpha;
  ctx.beginPath();ctx.arc(cx,cy,R*.28,0,6.283);ctx.fill();
  ctx.fillStyle='#ffffff';ctx.globalAlpha=.86*alpha;
  ctx.beginPath();ctx.arc(cx,cy,R*.10,0,6.283);ctx.fill();

  // Inner counter-rotating "Kéo Quân" shadow-puppet carousel silhouettes
  setAngles(ax,-t*.86);
  ctx.fillStyle='#78350f';ctx.globalAlpha=.68*alpha;ctx.beginPath();
  for(let i=0;i<8;i++){
   const a=(i/8)*6.2832,p=projInto(Math.cos(a)*.46,Math.sin(t*1.8+i)*.09,Math.sin(a)*.46,cx,cy,R,pTmp);
   const rr=4.4*p[3];ctx.moveTo(p[0]+rr,p[1]);ctx.arc(p[0],p[1],rr,0,6.283);
  }
  ctx.fill();

  // Outer 12-ribbed Lacquered Bamboo & Gold-Leaf Silk Ribs
  setAngles(ax,ay);
  const ribs=12,steps=18;
  for(const front of [false,true]){
   ctx.beginPath();
   for(let r=0;r<ribs;r++){
    const lon=(r/ribs)*6.2832;let pen=false;
    for(let s=0;s<=steps;s++){
     const u=s/steps,py=-.86+u*1.68,rad=.30+Math.sin(u*Math.PI)*.78;
     const p=projInto(Math.cos(lon)*rad,py,Math.sin(lon)*rad,cx,cy,R,pTmp);
     if((p[2]<0)===front){if(pen)ctx.lineTo(p[0],p[1]);else{ctx.moveTo(p[0],p[1]);pen=true;}}else pen=false;
    }
   }
   ctx.strokeStyle=front?'#fde68a':'#7f1d1d';ctx.globalAlpha=(front?.88:.32)*alpha;ctx.lineWidth=front?2.0:1.1;ctx.stroke();
  }

  // Rotating 3D 24K Gold Imperial Diamond Crest on Front/Back Silk Belly
  for(const lon0 of [0,Math.PI]){
   const pc=projInto(Math.cos(lon0)*1.09,-.02,Math.sin(lon0)*1.09,cx,cy,R,pTmp);
   if(pc[2]<-.18){
    const pt=projInto(Math.cos(lon0)*1.06,-.24,Math.sin(lon0)*1.06,cx,cy,R,[0,0,0,1]);
    const pr=projInto(Math.cos(lon0+.22)*1.07,-.02,Math.sin(lon0+.22)*1.07,cx,cy,R,[0,0,0,1]);
    const pb=projInto(Math.cos(lon0)*1.06,.20,Math.sin(lon0)*1.06,cx,cy,R,[0,0,0,1]);
    const pl=projInto(Math.cos(lon0-.22)*1.07,-.02,Math.sin(lon0-.22)*1.07,cx,cy,R,[0,0,0,1]);
    ctx.fillStyle='#991b1b';ctx.globalAlpha=.92*alpha;
    ctx.beginPath();ctx.moveTo(pt[0],pt[1]);ctx.lineTo(pr[0],pr[1]);ctx.lineTo(pb[0],pb[1]);ctx.lineTo(pl[0],pl[1]);ctx.lineTo(pt[0],pt[1]);ctx.fill();
    ctx.strokeStyle='#fef08a';ctx.globalAlpha=.96*alpha;ctx.lineWidth=2.1;ctx.stroke();
    ctx.fillStyle='#fde047';ctx.beginPath();ctx.arc(pc[0],pc[1],Math.max(2.4,R*.038*pc[3]),0,6.283);ctx.fill();
   }
  }

  // Solid 3D Carved Rosewood & 24K Gold Pagoda Crown & Base Collars + Waist Filigree Hoops
  for(const [y0,y1,r0,r1] of [[-.96,-.84,.36,.48],[.80,.92,.48,.36]]){
   ctx.fillStyle='#450a0a';ctx.globalAlpha=.95*alpha;ctx.beginPath();
   for(let i=0;i<=24;i++){
    const a=(i/24)*6.2832,p=projInto(Math.cos(a)*r0,y0,Math.sin(a)*r0,cx,cy,R,pTmp);
    if(i===0)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1]);
   }
   for(let i=24;i>=0;i--){
    const a=(i/24)*6.2832,p=projInto(Math.cos(a)*r1,y1,Math.sin(a)*r1,cx,cy,R,pTmp);
    ctx.lineTo(p[0],p[1]);
   }
   ctx.fill();
   ctx.strokeStyle='#fde047';ctx.globalAlpha=.94*alpha;ctx.lineWidth=2.2;ctx.stroke();
  }
  for(const u of [.22,.5,.78]){
   const py=-.86+u*1.68,rad=.30+Math.sin(u*Math.PI)*.78;
   ctx.beginPath();
   for(let i=0;i<=32;i++){
    const a=(i/32)*6.2832,p=projInto(Math.cos(a)*rad,py,Math.sin(a)*rad,cx,cy,R,pTmp);
    if(i===0)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1]);
   }
   ctx.strokeStyle='#f59e0b';ctx.globalAlpha=.56*alpha;ctx.lineWidth=1.35;ctx.stroke();
  }

  // Sculpted Lucky Knot ("Nút Cát Tường") + 14 Flowing Crimson-Gold Silk Tassels
  const pKnot=projInto(0,1.02,0,cx,cy,R,pTmp);
  const kd=Math.max(4,R*.068);
  ctx.fillStyle='#dc2626';ctx.globalAlpha=.96*alpha;
  ctx.beginPath();ctx.moveTo(pKnot[0],pKnot[1]-kd);ctx.lineTo(pKnot[0]+kd,pKnot[1]);ctx.lineTo(pKnot[0],pKnot[1]+kd);ctx.lineTo(pKnot[0]-kd,pKnot[1]);ctx.lineTo(pKnot[0],pKnot[1]-kd);ctx.fill();
  ctx.strokeStyle='#fde047';ctx.lineWidth=1.8;ctx.stroke();

  ctx.strokeStyle='#ef4444';ctx.globalAlpha=.90*alpha;ctx.lineWidth=1.8;ctx.beginPath();
  for(let i=0;i<14;i++){
   const a=(i/14)*6.2832,sway=Math.sin(t*2.2+i)*.09;
   const pTop=projInto(Math.cos(a)*.34,.90,Math.sin(a)*.34,cx,cy,R,pTmp);
   const pBot=projInto(Math.cos(a)*.28+sway,1.52,Math.sin(a)*.28,cx,cy,R,pTmp2);
   ctx.moveTo(pTop[0],pTop[1]);ctx.lineTo(pBot[0],pBot[1]);
  }
  ctx.stroke();
  ctx.fillStyle='#fef08a';ctx.globalAlpha=.94*alpha;ctx.beginPath();
  for(let i=0;i<14;i++){
   const a=(i/14)*6.2832,pTop=projInto(Math.cos(a)*.34,.91,Math.sin(a)*.34,cx,cy,R,pTmp),kr=2.1*pTop[3];
   ctx.moveTo(pTop[0]+kr,pTop[1]);ctx.arc(pTop[0],pTop[1],kr,0,6.283);
  }
  ctx.fill();

  setAngles(ax+.72,-t*.34+tiltY);
  ctx.fillStyle='#fde047';ctx.globalAlpha=.84*alpha;ctx.beginPath();
  for(const o of orbit){
   const p=projInto(o[0],o[1],o[2],cx,cy,R,pTmp);
   const rad=(o[3]>4?2.3:1.45)*p[3];ctx.moveTo(p[0]+rad,p[1]);ctx.arc(p[0],p[1],rad,0,6.283);
  }
  ctx.fill();
 }

 // 3) TRUNG THU 3D SCULPTURE: Parallax Offset Harvest Full Moon + 5-Color Translucent Cellophane "Đèn Ông Sao"
 function drawTrungThuStarMoon3D(cx,cy,R,alpha){
  const mx=cx+R*.24,my=cy-R*.18,mR=R*.78;
  if(gradCache.moonHalo){
   ctx.fillStyle=gradCache.moonHalo;ctx.globalAlpha=alpha;
   ctx.beginPath();ctx.arc(mx,my,R*1.60,0,6.283);ctx.fill();
  }
  // Giant Cratered Harvest Full Moon in Parallax Background
  ctx.fillStyle=gradCache.moonSurf||'#fef3c7';ctx.globalAlpha=(gradCache.moonSurf?.92:.38)*alpha;
  ctx.beginPath();ctx.arc(mx,my,mR,0,6.283);ctx.fill();
  ctx.fillStyle='#b45309';ctx.globalAlpha=.13*alpha;
  ctx.beginPath();
  ctx.arc(mx-mR*.26,my-mR*.16,mR*.24,0,6.283);
  ctx.moveTo(mx+mR*.42,my+mR*.20);ctx.arc(mx+mR*.20,my+mR*.20,mR*.22,0,6.283);
  ctx.moveTo(mx+mR*.10,my-mR*.38);ctx.arc(mx-mR*.05,my-mR*.38,mR*.15,0,6.283);
  ctx.moveTo(mx-mR*.04,my+mR*.36);ctx.arc(mx-mR*.18,my+mR*.36,mR*.14,0,6.283);
  ctx.fill();

  // Drifting silver-gold moonlit cloud ribbons softly veiling the lower lunar limb
  const drift=Math.sin(t*.32)*R*.16;
  ctx.fillStyle='#fef9c3';ctx.globalAlpha=.18*alpha;
  for(const [ox,oy,rw,rh] of [[-R*.22+drift,R*.38,R*.64,R*.11],[R*.28-drift*.8,R*.48,R*.52,R*.09]]){
   ctx.beginPath();
   for(let i=0;i<=16;i++){
    const a=(i/16)*6.2832,wx=mx+ox+Math.cos(a)*rw,wy=my+oy+Math.sin(a)*rh*(1+.22*Math.sin(a*3));
    if(i===0)ctx.moveTo(wx,wy);else ctx.lineTo(wx,wy);
   }
   ctx.fill();
  }

  // Foreground Rotating 5-Color Translucent Cellophane Star Lantern ("Đèn Ông Sao")
  const sx0=cx-R*.06,sy0=cy+R*.07,sR=R*.96;
  setAngles(-.16+tiltX*.7,t*.5+tiltY);
  for(let i=0;i<12;i++)projInto(STAR3D_V[i][0],STAR3D_V[i][1],STAR3D_V[i][2],sx0,sy0,sR,starProj[i]);

  // Authentic 5-Color Jewel Cellophane Star Points glowing from internal candle
  const celloMain=['#dc2626','#f59e0b','#10b981','#2563eb','#e11d48'];
  const celloShade=['#991b1b','#b45309','#047857','#1d4ed8','#9f1239'];
  for(let k=0;k<10;k++){
   const ptIdx=Math.floor(((k+1)%10)/2)%5;
   const p1=starProj[k],p2=starProj[(k+1)%10],apex=starProj[10];
   ctx.fillStyle=k%2===0?celloMain[ptIdx]:celloShade[ptIdx];
   ctx.globalAlpha=(k%2===0?.62:.46)*alpha;
   ctx.beginPath();ctx.moveTo(apex[0],apex[1]);ctx.lineTo(p1[0],p1[1]);ctx.lineTo(p2[0],p2[1]);ctx.lineTo(apex[0],apex[1]);ctx.fill();
  }
  // Warm blazing inner wax candle core
  const cPulse=.58+.12*Math.sin(t*4.8);
  ctx.fillStyle='#fde047';ctx.globalAlpha=cPulse*.72*alpha;
  ctx.beginPath();ctx.arc(starProj[10][0],starProj[10][1],sR*.26,0,6.283);ctx.fill();
  ctx.fillStyle='#ffffff';ctx.globalAlpha=.94*alpha;
  ctx.beginPath();ctx.arc(starProj[10][0],starProj[10][1],sR*.09,0,6.283);ctx.fill();

  // Traditional bent-bamboo inner tension hoop + 3D bamboo spreader struts
  ctx.strokeStyle='#fef08a';ctx.globalAlpha=.78*alpha;ctx.lineWidth=1.9;ctx.beginPath();
  for(let i=0;i<=32;i++){
   const a=(i/32)*6.2832,p=projInto(Math.cos(a)*.56,Math.sin(a)*.56,0,sx0,sy0,sR,pTmp);
   if(i===0)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1]);
  }
  ctx.moveTo(starProj[10][0],starProj[10][1]);ctx.lineTo(starProj[11][0],starProj[11][1]);
  ctx.stroke();

  ctx.strokeStyle='#fb923c';ctx.globalAlpha=.46*alpha;ctx.lineWidth=1.25;ctx.beginPath();
  for(let i=0;i<10;i++){ctx.moveTo(starProj[11][0],starProj[11][1]);ctx.lineTo(starProj[i][0],starProj[i][1]);}
  ctx.stroke();

  ctx.strokeStyle='#fde047';ctx.globalAlpha=.98*alpha;ctx.lineWidth=2.7;ctx.beginPath();
  for(let i=0;i<=10;i++){const p=starProj[i%10];if(i===0)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1]);}
  ctx.stroke();

  ctx.strokeStyle='#fffbeb';ctx.globalAlpha=.92*alpha;ctx.lineWidth=1.85;ctx.beginPath();
  for(let i=0;i<10;i++){ctx.moveTo(starProj[10][0],starProj[10][1]);ctx.lineTo(starProj[i][0],starProj[i][1]);}
  ctx.stroke();

  // Fluttering gold & crimson foil tassels at all 5 star tips
  ctx.strokeStyle='#ef4444';ctx.globalAlpha=.86*alpha;ctx.lineWidth=1.6;ctx.beginPath();
  for(let i=0;i<10;i+=2){
   const p=starProj[i],w1=Math.sin(t*3.2+i)*R*.055,w2=Math.cos(t*2.6+i)*R*.04;
   ctx.moveTo(p[0],p[1]);ctx.lineTo(p[0]+w1,p[1]+R*.13);
   ctx.moveTo(p[0],p[1]);ctx.lineTo(p[0]-w2,p[1]+R*.11);
  }
  ctx.stroke();
  ctx.fillStyle='#fffbeb';ctx.globalAlpha=.98*alpha;ctx.beginPath();
  for(let i=0;i<10;i+=2){const p=starProj[i],rr=3.8*p[3];ctx.moveTo(p[0]+rr,p[1]);ctx.arc(p[0],p[1],rr,0,6.283);}
  ctx.fill();
 }

 // 4) HALLOWEEN 3D SCULPTURE: Mystic Blood-Moon Backdrop + Deep-Ribbed 3D Carved Jack-o'-Lantern + Will-o'-the-Wisps
 function drawHalloweenPumpkin3D(cx,cy,R,alpha){
  const ax=-.22+tiltX*.6,ay=t*.44+tiltY;
  // Parallax Mystic Violet-Amber Full Moon behind the Pumpkin
  if(gradCache.hwMoon){
   ctx.fillStyle=gradCache.hwMoon;ctx.globalAlpha=alpha;
   ctx.beginPath();ctx.arc(cx+R*.30,cy-R*.26,R*.95,0,6.283);ctx.fill();
   ctx.fillStyle='#fed7aa';ctx.globalAlpha=.42*alpha;
   ctx.beginPath();ctx.arc(cx+R*.30,cy-R*.26,R*.34,0,6.283);ctx.fill();
  }else{
   for(let k=3;k>=1;k--){
    ctx.fillStyle=k===2?'#9333ea':'#ea580c';ctx.globalAlpha=.062*alpha;
    ctx.beginPath();ctx.arc(cx,cy,R*(.72+k*.24),0,6.283);ctx.fill();
   }
  }
  // Plump 3D Carved Pumpkin Gourd Body + Inner Molten Candle Glow
  ctx.fillStyle=gradCache.pumpkinBody||'#ea580c';ctx.globalAlpha=(gradCache.pumpkinBody?.97:.36)*alpha;
  ctx.beginPath();ctx.arc(cx,cy,R*.85,0,6.283);ctx.fill();
  const cFlick=.42+.14*Math.sin(t*5.4);
  ctx.fillStyle='#fef08a';ctx.globalAlpha=cFlick*alpha;
  ctx.beginPath();ctx.arc(cx,cy,R*.32,0,6.283);ctx.fill();

  setAngles(ax,ay);
  const lobes=12,steps=20;
  // Deeply recessed dark gourd rib valleys + warm specular lobe ridges
  for(const front of [false,true]){
   ctx.beginPath();
   for(let l=0;l<lobes;l++){
    const lon=(l/lobes)*6.2832,lobeR=1+.1*Math.cos(l*Math.PI);let pen=false;
    for(let s=0;s<=steps;s++){
     const u=s/steps,lat=u*Math.PI;
     const py=-Math.cos(lat)*.76*(1-.14*Math.pow(Math.cos(lat),4));
     const rr=Math.sin(lat)*.96*lobeR;
     const p=projInto(Math.cos(lon)*rr,py,Math.sin(lon)*rr,cx,cy,R,pTmp);
     if((p[2]<0)===front){if(pen)ctx.lineTo(p[0],p[1]);else{ctx.moveTo(p[0],p[1]);pen=true;}}else pen=false;
    }
   }
   if(front){
    ctx.strokeStyle='#431407';ctx.globalAlpha=.56*alpha;ctx.lineWidth=4.2;ctx.stroke();
    ctx.strokeStyle='#fdba74';ctx.globalAlpha=.86*alpha;ctx.lineWidth=1.9;ctx.stroke();
   }else{
    ctx.strokeStyle='#581c87';ctx.globalAlpha=.32*alpha;ctx.lineWidth=1.1;ctx.stroke();
   }
  }

  // Beveled 3D Carved Glowing Eyes, Nose & Jagged Grin with 3D Rind Wall Thickness + Candle Rays
  for(const ex of [-.32,.32]){
   const e1=projInto(ex-.14,-.11,-.89,cx,cy,R,pTmp);
   if(e1[2]<0){
    const e2=projInto(ex,-.31,-.89,cx,cy,R,[0,0,0,1]);
    const e3=projInto(ex+.14,-.11,-.89,cx,cy,R,[0,0,0,1]);
    const i1=projInto(ex-.10,-.13,-.78,cx,cy,R,[0,0,0,1]);
    const i2=projInto(ex,-.26,-.78,cx,cy,R,[0,0,0,1]);
    const i3=projInto(ex+.10,-.13,-.78,cx,cy,R,[0,0,0,1]);
    // Outer carved orange rind thickness
    ctx.fillStyle='#9a3412';ctx.globalAlpha=.95*alpha;
    ctx.beginPath();ctx.moveTo(e1[0],e1[1]);ctx.lineTo(e2[0],e2[1]);ctx.lineTo(e3[0],e3[1]);ctx.lineTo(e1[0],e1[1]);ctx.fill();
    ctx.strokeStyle='#fb923c';ctx.lineWidth=2.2;ctx.stroke();
    // Blazing inner candlelit chamber
    ctx.fillStyle='#fffef0';ctx.globalAlpha=.98*alpha;
    ctx.beginPath();ctx.moveTo(i1[0],i1[1]);ctx.lineTo(i2[0],i2[1]);ctx.lineTo(i3[0],i3[1]);ctx.lineTo(i1[0],i1[1]);ctx.fill();
   }
  }
  const nC=projInto(0,.02,-.91,cx,cy,R,pTmp);
  if(nC[2]<0){
   const n1=projInto(-.07,.06,-.90,cx,cy,R,[0,0,0,1]),n2=projInto(0,-.06,-.90,cx,cy,R,[0,0,0,1]),n3=projInto(.07,.06,-.90,cx,cy,R,[0,0,0,1]);
   ctx.fillStyle='#fef08a';ctx.globalAlpha=.96*alpha;
   ctx.beginPath();ctx.moveTo(n1[0],n1[1]);ctx.lineTo(n2[0],n2[1]);ctx.lineTo(n3[0],n3[1]);ctx.lineTo(n1[0],n1[1]);ctx.fill();
  }
  const mCenter=projInto(0,.26,-.92,cx,cy,R,pTmp);
  if(mCenter[2]<0){
   const smile=[[-.44,.15],[-.28,.31],[-.14,.19],[0,.34],[.14,.19],[.28,.31],[.44,.15]];
   ctx.beginPath();
   smile.forEach(([sx,sy],si)=>{
    const sp=projInto(sx,sy,-.89,cx,cy,R,pTmp2);
    if(si===0)ctx.moveTo(sp[0],sp[1]);else ctx.lineTo(sp[0],sp[1]);
   });
   ctx.strokeStyle='#9a3412';ctx.globalAlpha=.88*alpha;ctx.lineWidth=7.5;ctx.stroke();
   ctx.strokeStyle='#fb923c';ctx.globalAlpha=.92*alpha;ctx.lineWidth=5.0;ctx.stroke();
   ctx.strokeStyle='#fffef0';ctx.globalAlpha=.98*alpha;ctx.lineWidth=2.8;ctx.stroke();
  }

  // Gnarled twisted woody stem + curling moss-green vine tendrils
  ctx.strokeStyle='#365314';ctx.globalAlpha=.96*alpha;ctx.lineWidth=5.2;ctx.beginPath();
  for(let i=0;i<=10;i++){
   const u=i/10,p=projInto(Math.sin(u*2.4)*u*.24,-.66-u*.40,Math.cos(u*2.4)*u*.18,cx,cy,R,pTmp);
   if(i===0)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1]);
  }
  ctx.stroke();
  ctx.strokeStyle='#84cc16';ctx.globalAlpha=.86*alpha;ctx.lineWidth=1.8;ctx.beginPath();
  for(let i=0;i<=14;i++){
   const u=i/14,p=projInto(.06+u*.36+Math.sin(u*9.5)*.06,-.72+u*.16,Math.cos(u*9.5)*.08,cx,cy,R,pTmp);
   if(i===0)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1]);
  }
  ctx.stroke();

  // Orbiting 3D Will-o'-the-Wisp Soul Flames ("Ma Trơi 3D") + Arcane Dust Ring
  setAngles(ax+.86,-t*.42+tiltY);
  ctx.fillStyle='#d8b4fe';ctx.globalAlpha=.82*alpha;ctx.beginPath();
  for(const o of orbit){
   const p=projInto(o[0],o[1],o[2],cx,cy,R,pTmp);
   const rad=1.8*p[3];ctx.moveTo(p[0]+rad,p[1]);ctx.arc(p[0],p[1],rad,0,6.283);
  }
  ctx.fill();
  for(let wIdx=0;wIdx<3;wIdx++){
   const wa=t*1.15+wIdx*2.094,wr=1.32+.12*Math.sin(t*1.7+wIdx);
   const wp=projInto(Math.cos(wa)*wr,Math.sin(t*1.9+wIdx)*.22,Math.sin(wa)*wr,cx,cy,R,pTmp);
   if(wp[2]>0&&(wp[0]-cx)*(wp[0]-cx)+(wp[1]-cy)*(wp[1]-cy)<R*R*.72)continue;
   const wrad=5.2*wp[3];
   ctx.fillStyle=wIdx%2===0?'#c084fc':'#fb923c';ctx.globalAlpha=.26*alpha;
   ctx.beginPath();ctx.arc(wp[0],wp[1],wrad*2.4,0,6.283);ctx.fill();
   ctx.fillStyle='#fffef0';ctx.globalAlpha=.96*alpha;
   ctx.beginPath();ctx.arc(wp[0],wp[1],wrad*.65,0,6.283);ctx.fill();
  }
 }

 // Draw seasonal & festival 3D atmospheric weather using only basic canvas primitives.
 function drawSeasonParticles(dt,c,near){
  for(const f of flora){
   const rising=eventTheme==='trungthu'||(eventTheme==='tet'&&f.kind===5)||(eventTheme==='halloween'&&f.kind>=3)||(eventTheme==='default'&&season==='ha');
   if(rising){
    const spdMul=eventTheme==='trungthu'?.48:.56;
    f.y-=f.vy*spdMul*dt*f.z;f.x+=Math.sin(t*1.05+f.p)*22*dt;
    f.a+=f.va*.5*dt;
    if(f.y<-26){f.y=h+24;f.x=Math.random()*w;}
   }else if(eventTheme==='halloween'&&f.kind<3){
    f.x+=(f.alt?46:-46)*dt*f.z;f.y+=Math.sin(t*2.2+f.p)*20*dt;
    if(f.x<-28)f.x=w+28;if(f.x>w+28)f.x=-28;
   }else{
    const wind=eventTheme==='noel'?(24+10*Math.sin(t*.42)):eventTheme==='tet'?28:(season==='thu'?34:(season==='xuan'?26:16));
    const fallMul=eventTheme==='noel'?.92:(season==='dong'?.68:.85);
    f.y+=f.vy*fallMul*dt*f.z;
    f.x+=(f.vx+Math.sin(t*.9+f.p)*wind)*dt;
    f.a+=f.va*dt;
    if(f.y>h+20){f.y=-18;f.x=Math.random()*w;}
   }
   if(f.x<-28)f.x=w+28;if(f.x>w+28)f.x=-28;
   if(near&&!low){
    const dx=f.x-x,dy=f.y-y,d2=dx*dx+dy*dy;
    if(d2>1&&d2<14400){const inv=1/Math.sqrt(d2);f.x+=dx*inv*38*dt;f.y+=dy*inv*38*dt;}
   }
   const sz=f.r*f.z,spin3d=.35+.65*Math.abs(Math.cos(t*1.4+f.p));
   if(eventTheme==='noel'){
    if(f.kind===0){
     // Near foreground soft snow bokeh puff
     ctx.fillStyle='#ffffff';ctx.globalAlpha=.16+.18*(.5+.5*Math.sin(t*2+f.p));
     ctx.beginPath();ctx.arc(f.x,f.y,sz*1.9,0,6.283);ctx.fill();
    }else if(f.kind===1){
     // Fine blizzard powder flake
     ctx.fillStyle=f.alt?'#ffffff':'#bae6fd';ctx.globalAlpha=.55+.35*spin3d;
     ctx.beginPath();ctx.arc(f.x,f.y,sz*.62,0,6.283);ctx.fill();
    }else{
     // 6-ray Dendritic Crystal Snowflake with crystalline side-branches!
     ctx.strokeStyle=f.kind===2?'#bae6fd':'#ffffff';
     ctx.globalAlpha=.44+.46*(.5+.5*Math.sin(t*1.9+f.p));ctx.lineWidth=1.15;
     ctx.beginPath();
     for(let k=0;k<3;k++){
      const ang=f.a+k*1.0472,ca=Math.cos(ang)*sz*1.65,sa=Math.sin(ang)*sz*1.65*spin3d;
      ctx.moveTo(f.x-ca,f.y-sa);ctx.lineTo(f.x+ca,f.y+sa);
      if(!low&&sz>2.3){
       const bx=ca*.58,by=sa*.58,px=-sa*.28,py=ca*.28;
       ctx.moveTo(f.x+bx,f.y+by);ctx.lineTo(f.x+bx*.78+px,f.y+by*.78+py);
       ctx.moveTo(f.x-bx,f.y-by);ctx.lineTo(f.x-bx*.78-px,f.y-by*.78-py);
      }
     }
     ctx.stroke();
    }
   }else if(eventTheme==='tet'){
    if(f.kind===5){
     const pulse=.5+.5*Math.sin(t*3.2+f.p);
     ctx.fillStyle='#ffd54f';ctx.globalAlpha=.2*pulse;
     ctx.beginPath();ctx.arc(f.x,f.y,sz*2.6,0,6.283);ctx.fill();
     ctx.fillStyle='#fff4c2';ctx.globalAlpha=.65+.32*pulse;
     ctx.beginPath();ctx.arc(f.x,f.y,sz*.78,0,6.283);ctx.fill();
    }else if(f.kind===0&&!low){
     // Full 5-petal spinning Hoa Mai / Hoa Đào blossom!
     ctx.fillStyle=f.alt?'#ffd54f':'#ff8fab';ctx.globalAlpha=.58+.32*spin3d;
     ctx.beginPath();
     for(let k=0;k<5;k++){
      const ang=f.a+k*1.2566,px=f.x+Math.cos(ang)*sz*.95,py=f.y+Math.sin(ang)*sz*.95*spin3d;
      ctx.moveTo(px+sz*.52,py);ctx.arc(px,py,sz*.52,0,6.283);
     }
     ctx.fill();
    }else{
     const ca=Math.cos(f.a),sa=Math.sin(f.a),w1=sz*1.5,h1=sz*.94*spin3d;
     ctx.fillStyle=f.alt?'#ff8fab':'#ffd54f';ctx.globalAlpha=.46+.44*spin3d;
     ctx.beginPath();
     ctx.moveTo(f.x+ca*w1,f.y+sa*w1);
     ctx.lineTo(f.x-sa*h1,f.y+ca*h1);
     ctx.lineTo(f.x-ca*w1*.72,f.y-sa*w1*.72);
     ctx.lineTo(f.x+sa*h1,f.y-ca*h1);
     ctx.lineTo(f.x+ca*w1,f.y+sa*w1);ctx.fill();
    }
   }else if(eventTheme==='trungthu'){
    if(f.kind<4){
     const flick=.65+.35*Math.sin(t*4.2+f.p),lw=sz*1.6,lh=sz*2.15;
     ctx.fillStyle='#ff9f1c';ctx.globalAlpha=.18*flick;
     ctx.beginPath();ctx.arc(f.x,f.y,lh*1.75,0,6.283);ctx.fill();
     ctx.fillStyle=f.alt?'#ff5e3a':'#ffb703';ctx.globalAlpha=.74+.2*flick;
     ctx.beginPath();
     ctx.moveTo(f.x-lw,f.y-lh*.7);ctx.lineTo(f.x+lw,f.y-lh*.7);
     ctx.lineTo(f.x+lw*.72,f.y+lh*.75);ctx.lineTo(f.x-lw*.72,f.y+lh*.75);
     ctx.lineTo(f.x-lw,f.y-lh*.7);ctx.fill();
     ctx.fillStyle='#fffbeb';ctx.globalAlpha=.95;
     ctx.beginPath();ctx.arc(f.x,f.y+lh*.45,sz*.56,0,6.283);ctx.fill();
    }else{
     ctx.fillStyle='#fde047';ctx.globalAlpha=.5+.36*spin3d;
     ctx.beginPath();ctx.arc(f.x,f.y,sz*.76,0,6.283);ctx.fill();
    }
   }else if(eventTheme==='halloween'){
    if(f.kind<3){
     const flap=Math.sin(t*7.4+f.p)*sz*1.15,bw=sz*2.25;
     ctx.fillStyle=f.alt?'#c084fc':'#fb923c';ctx.globalAlpha=f.alt?.55:.62;
     ctx.beginPath();
     ctx.moveTo(f.x,f.y);
     ctx.lineTo(f.x-bw,f.y-sz*.85+flap);ctx.lineTo(f.x-bw*.55,f.y+sz*.48);
     ctx.lineTo(f.x,f.y+sz*.22);
     ctx.lineTo(f.x+bw*.55,f.y+sz*.48);ctx.lineTo(f.x+bw,f.y-sz*.85+flap);
     ctx.lineTo(f.x,f.y);ctx.fill();
    }else{
     const pulse=.5+.5*Math.sin(t*3.4+f.p);
     ctx.fillStyle=f.alt?'#ff8a2b':'#c084fc';ctx.globalAlpha=.2*pulse;
     ctx.beginPath();ctx.arc(f.x,f.y,sz*2.7,0,6.283);ctx.fill();
     ctx.fillStyle='#fde68a';ctx.globalAlpha=.6+.38*pulse;
     ctx.beginPath();ctx.arc(f.x,f.y,sz*.74,0,6.283);ctx.fill();
    }
   }else{
    ctx.strokeStyle=f.alt?c[0]:c[2];ctx.fillStyle=f.alt?c[0]:c[2];
    if(season==='dong'){
     ctx.globalAlpha=.28+.42*(.5+.5*Math.sin(t*1.8+f.p));ctx.lineWidth=1.1;
     ctx.beginPath();
     for(let k=0;k<3;k++){const ang=f.a+k*1.0472,ca=Math.cos(ang)*sz*1.35,sa=Math.sin(ang)*sz*1.35*spin3d;ctx.moveTo(f.x-ca,f.y-sa);ctx.lineTo(f.x+ca,f.y+sa);}
     ctx.stroke();
    }else if(season==='xuan'){
     const ca=Math.cos(f.a),sa=Math.sin(f.a),w1=sz*1.35,h1=sz*.85*spin3d;
     ctx.globalAlpha=.34+.38*spin3d;
     ctx.beginPath();
     ctx.moveTo(f.x+ca*w1,f.y+sa*w1);
     ctx.lineTo(f.x-sa*h1,f.y+ca*h1);
     ctx.lineTo(f.x-ca*w1*.7,f.y-sa*w1*.7);
     ctx.lineTo(f.x+sa*h1,f.y-ca*h1);
     ctx.lineTo(f.x+ca*w1,f.y+sa*w1);ctx.fill();
    }else if(season==='thu'){
     const ca=Math.cos(f.a),sa=Math.sin(f.a),w1=sz*1.65,h1=sz*.95*spin3d;
     ctx.fillStyle=f.alt?c[0]:c[1];ctx.globalAlpha=.36+.4*spin3d;
     ctx.beginPath();
     ctx.moveTo(f.x+ca*w1,f.y+sa*w1);
     ctx.lineTo(f.x+ca*w1*.15-sa*h1,f.y+sa*w1*.15+ca*h1);
     ctx.lineTo(f.x-ca*w1,f.y-sa*w1);
     ctx.lineTo(f.x+ca*w1*.15+sa*h1,f.y+sa*w1*.15-ca*h1);
     ctx.lineTo(f.x+ca*w1,f.y+sa*w1);ctx.fill();
    }else{
     const pulse=.5+.5*Math.sin(t*3.1+f.p);
     ctx.fillStyle=f.alt?c[0]:c[1];ctx.globalAlpha=.14*pulse;
     ctx.beginPath();ctx.arc(f.x,f.y,sz*2.6,0,6.283);ctx.fill();
     ctx.fillStyle=c[2];ctx.globalAlpha=.45+.48*pulse;
     ctx.beginPath();ctx.arc(f.x,f.y,sz*.72,0,6.283);ctx.fill();
    }
   }
  }
 }

 function draw(dt,now){
  const c=activePalette();ctx.clearRect(0,0,w,h);
  const mobile=w<820,near=fine&&now-pointerAt<2200;
  const tx=near?(y/h-.5)*.55:Math.sin(t*.21)*.14,ty=near?(x/w-.5)*.78:Math.cos(t*.17)*.2;
  tiltX+=(tx-tiltX)*Math.min(1,dt*2.8);tiltY+=(ty-tiltY)*Math.min(1,dt*2.8);warp+=(0-warp)*Math.min(1,dt*1.9);

  // 1) World-Specific 3D Horizon: Rolling Snowhills (Noel) / Shimmering Moonlit River (Trung Thu) / Mystic Mist (Halloween) / Cosmic Grid
  if(!ultraLow){
   const gy0=h*.84+tiltX*18,vx=w*.5-tiltY*w*.16;
   if(eventTheme==='noel'){
    for(let row=0;row<(mobile?2:3);row++){
     ctx.fillStyle=row===0?'#7dd3fc':'#e0f2fe';ctx.globalAlpha=.045-row*.012;
     ctx.beginPath();ctx.moveTo(0,h+4);
     for(let xx=0;xx<=w+40;xx+=40){
      const yy=h*(.855+row*.045)+Math.sin(xx*.0045+row*1.9+tiltY)*16;
      ctx.lineTo(xx,yy);
     }
     ctx.lineTo(w+40,h+4);ctx.lineTo(0,h+4);ctx.fill();
     ctx.strokeStyle=row===0?'#bae6fd':'#ffffff';ctx.globalAlpha=.15-row*.035;ctx.lineWidth=1.8;
     ctx.beginPath();
     for(let xx=0;xx<=w+40;xx+=40){
      const yy=h*(.855+row*.045)+Math.sin(xx*.0045+row*1.9+tiltY)*16;
      if(xx===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy);
     }
     ctx.stroke();
    }
   }else if(eventTheme==='trungthu'){
    // Shimmering Golden Harvest-Moon Water Reflections on Midnight River
    const mxRef=w*(mobile?.84:.80)+tiltY*26;
    const rows=mobile?8:14;
    for(let r=0;r<rows;r++){
     const u=r/rows,yy=h*(.84+u*.145);
     const spread=(mobile?38:68)*(1+u*2.4);
     const wave=Math.sin(t*2.1+r*1.35)*(12+u*24);
     ctx.strokeStyle=r%3===0?'#fffbeb':'#fde047';
     ctx.globalAlpha=(.26-u*.14)*(.72+.28*Math.sin(t*2.8+r));
     ctx.lineWidth=1.4+u*1.8;
     ctx.beginPath();
     ctx.moveTo(mxRef-spread*.5+wave,yy);ctx.lineTo(mxRef+spread*.5+wave,yy);
     if(!mobile){
      ctx.moveTo(mxRef-spread*.95-wave*.6,yy+2);ctx.lineTo(mxRef-spread*.62-wave*.6,yy+2);
      ctx.moveTo(mxRef+spread*.62-wave*.5,yy+2);ctx.lineTo(mxRef+spread*.95-wave*.5,yy+2);
     }
     ctx.stroke();
    }
   }else if(eventTheme==='halloween'){
    // Drifting Amethyst & Amber Ground Mist Ribbons
    for(let row=0;row<(mobile?2:3);row++){
     ctx.strokeStyle=row%2===0?'#c084fc':'#fb923c';ctx.globalAlpha=.11-row*.025;ctx.lineWidth=mobile?2.4:3.6;
     ctx.beginPath();
     for(let xx=0;xx<=w+40;xx+=40){
      const yy=h*(.86+row*.042)+Math.sin(xx*.005+t*(.45+row*.12)+row*2.1)*14;
      if(xx===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy);
     }
     ctx.stroke();
    }
   }else if(!mobile){
    ctx.strokeStyle=c[1];ctx.lineWidth=1;
    for(let i=-6;i<=6;i++){ctx.globalAlpha=.048*(1-Math.abs(i)/7);ctx.beginPath();ctx.moveTo(vx+i*28,gy0);ctx.lineTo(vx+i*220,h+10);ctx.stroke();}
    for(let row=0;row<4;row++){const p=((t*.18+row*.25)%1),yy=gy0+p*p*(h-gy0+10);ctx.globalAlpha=.058*p*(1-p*.4);ctx.beginPath();ctx.moveTo(0,yy);ctx.lineTo(w,yy);ctx.stroke();}
   }
  }

  // 2) Deep-space starfield batched into 3 draw calls + crisp anamorphic diffraction cross-flares on brightest foreground stars
  const fx=w/2-tiltY*w*.2,fy=h/2-tiltX*h*.2,speed=.038+warp*.095;
  for(let tint=0;tint<3;tint++){
   ctx.fillStyle=c[tint];ctx.globalAlpha=tint===2?.82:.58;ctx.beginPath();
   for(let i=tint;i<stars.length;i+=3){
    const s=stars[i];s.z-=speed*dt;if(s.z<=.02){s.z=1;s.x=Math.random()*2-1;s.y=Math.random()*2-1;}
    const k=1/s.z,px=fx+s.x*w*.52*k*.35,py=fy+s.y*h*.52*k*.35;
    if(px<-24||px>w+24||py<-24||py>h+24){s.z=1;continue;}
    const size=Math.min(2.6,(1-s.z)*2.25+.25)*(.72+.28*Math.sin(t*2.2+s.p));
    ctx.moveTo(px+size,py);ctx.arc(px,py,size,0,6.283);
   }
   ctx.fill();
  }
  if(!ultraLow){
   ctx.strokeStyle=c[2];ctx.globalAlpha=.38;ctx.lineWidth=.95;ctx.beginPath();
   for(let i=2;i<stars.length;i+=9){
    const s=stars[i];if(s.z>.34)continue;
    const k=1/s.z,px=fx+s.x*w*.52*k*.35,py=fy+s.y*h*.52*k*.35;
    if(px<0||px>w||py<0||py>h)continue;
    const arm=(1-s.z)*7.5*(.65+.35*Math.sin(t*2.6+s.p));
    ctx.moveTo(px-arm,py);ctx.lineTo(px+arm,py);
    ctx.moveTo(px,py-arm*.82);ctx.lineTo(px,py+arm*.82);
   }
   ctx.stroke();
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

  // 3) Shooting meteors (Default / Trung Thu / Noel wishing stars)
  if(eventTheme!=='tet'&&!ultraLow&&!reduced&&dt>0&&meteors.length<(low?1:2)&&Math.random()<dt*(low?.25:.4)){
   const sx=Math.random()*w*.85+w*.1,sy=Math.random()*h*.42,ang=2.45+Math.random()*.35,spd=540+Math.random()*320;
   meteors.push({x:sx,y:sy,vx:Math.cos(ang)*spd,vy:Math.sin(ang)*spd*-1+spd*.65,life:1});
  }
  for(let i=meteors.length-1;i>=0;i--){
   const m=meteors[i];m.x+=m.vx*dt;m.y+=m.vy*dt;m.life-=dt*1.15;
   if(m.life<=0||m.x<-80||m.y>h+80){meteors.splice(i,1);continue;}
   for(let seg=0;seg<4;seg++){const f0=seg/4,f1=(seg+1)/4;ctx.strokeStyle=seg===0?c[2]:c[0];ctx.globalAlpha=m.life*(1-f0)*.58;ctx.lineWidth=(1-f0)*2.5+.4;ctx.beginPath();ctx.moveTo(m.x-m.vx*.09*f0,m.y-m.vy*.09*f0);ctx.lineTo(m.x-m.vx*.09*f1,m.y-m.vy*.09*f1);ctx.stroke();}
   ctx.fillStyle=c[2];ctx.globalAlpha=m.life*.92;ctx.beginPath();ctx.arc(m.x,m.y,2.1,0,6.283);ctx.fill();
  }

  // 4) Flowing volumetric aurora / silk / twilight mist ribbons
  const ribbonCount=ultraLow?1:(low?2:3);
  for(let ribbon=0;ribbon<ribbonCount;ribbon++){
   ctx.beginPath();
   for(let xx=0;xx<=w+44;xx+=44){const yy=h*(.24+ribbon*.22)+Math.sin(xx*.0038+t*(.28+ribbon*.06)+ribbon*2.1)*h*.075+Math.cos(xx*.0019-t*.15)*h*.03;if(xx===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy);}
   ctx.strokeStyle=c[ribbon%3];ctx.globalAlpha=eventTheme==='noel'?(ribbon===1?.22:.16):(ribbon===2?.08:.14);ctx.lineWidth=low?2:(ribbon===1?5:3.2);ctx.stroke();
  }

  // 5) BESPOKE 3D CENTERPIECE SCULPTURE PER WORLD!
  const scrollY0=(typeof scrollY==='number'?scrollY:0);
  const cx=w*(mobile?.81:.76)+tiltY*(mobile?12:32),cy=h*(mobile?.24:.46)-Math.min(scrollY0,h*2.2)*.38+tiltX*(mobile?8:22);
  const R=Math.min(w,h)*(mobile?.156:.255)*(1+Math.sin(t*.85)*.015),ax=-.4+tiltX,ay=t*.24+tiltY;
  if(cy>-R*2.5&&cy<h+R*2.4){
   const gKey=eventTheme+':'+season;
   if(hasGrad&&(gradCache.key!==gKey||Math.abs((gradCache.cx||0)-cx)>4||Math.abs((gradCache.cy||0)-cy)>4||Math.abs((gradCache.R||0)-R)>3)){
    buildGradients(cx,cy,R,c);
   }
   const planetAlpha=mobile?.78:1;
   if(eventTheme==='noel'){
    drawNoelTree3D(cx,cy,R,planetAlpha);
   }else if(eventTheme==='tet'){
    drawTetLantern3D(cx,cy,R,planetAlpha);
   }else if(eventTheme==='trungthu'){
    drawTrungThuStarMoon3D(cx,cy,R,planetAlpha);
   }else if(eventTheme==='halloween'){
    drawHalloweenPumpkin3D(cx,cy,R,planetAlpha);
   }else{
    const ayRing=-t*.38+tiltY,ringSegs=low?18:28;
    const drawCrystalRingHalf=(front)=>{
     setAngles(ax+.96,ayRing);
     const phi0=front?Math.PI:0,phi1=front?Math.PI*2:Math.PI;
     for(const [rIn,rOut,colIdx,op] of [[1.28,1.52,0,front?.24:.14],[1.58,1.80,1,front?.16:.09]]){
      ctx.fillStyle=c[colIdx];ctx.globalAlpha=op*planetAlpha;ctx.beginPath();
      for(let i=0;i<=ringSegs;i++){
       const a=ayRing+phi0+(i/ringSegs)*(phi1-phi0);
       const p=projInto(Math.cos(a)*rOut,0,Math.sin(a)*rOut,cx,cy,R,pTmp);
       if(i===0)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1]);
      }
      for(let i=ringSegs;i>=0;i--){
       const a=ayRing+phi0+(i/ringSegs)*(phi1-phi0);
       const p=projInto(Math.cos(a)*rIn,0,Math.sin(a)*rIn,cx,cy,R,pTmp);
       ctx.lineTo(p[0],p[1]);
      }
      ctx.fill();
     }
     ctx.strokeStyle=c[2];ctx.globalAlpha=(front?.46:.20)*planetAlpha;ctx.lineWidth=front?1.35:.9;ctx.beginPath();
     for(let i=0;i<=ringSegs;i++){
      const a=ayRing+phi0+(i/ringSegs)*(phi1-phi0);
      const p=projInto(Math.cos(a)*1.52,0,Math.sin(a)*1.52,cx,cy,R,pTmp);
      if(i===0)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1]);
     }
     ctx.stroke();
    };

    // 1. Rear half of 3D Saturnian Crystal Rings (physically occluded behind the planet sphere)
    if(!ultraLow)drawCrystalRingHalf(false);

    // 2. Volumetric 3D Crystal Planet Sphere + Atmospheric Rayleigh Corona
    if(gradCache.atmos&&gradCache.planet){
     ctx.fillStyle=gradCache.atmos;ctx.globalAlpha=planetAlpha;ctx.beginPath();ctx.arc(cx,cy,R*1.50,0,6.283);ctx.fill();
     ctx.fillStyle='#030714';ctx.globalAlpha=.86*planetAlpha;ctx.beginPath();ctx.arc(cx,cy,R*.995,0,6.283);ctx.fill();
     ctx.fillStyle=gradCache.planet;ctx.globalAlpha=.96*planetAlpha;ctx.beginPath();ctx.arc(cx,cy,R,0,6.283);ctx.fill();
     // Crisp sunlit upper-left atmospheric crescent limb
     ctx.strokeStyle=c[2];ctx.globalAlpha=.44*planetAlpha;ctx.lineWidth=2.0;
     ctx.beginPath();ctx.arc(cx,cy,R*.995,2.72,4.88);ctx.stroke();
    }else{
     for(let k=4;k>=1;k--){ctx.fillStyle=k%2?c[1]:c[0];ctx.globalAlpha=.036*planetAlpha;ctx.beginPath();ctx.arc(cx,cy,R*(1+k*.16),0,6.283);ctx.fill();}
    }
    for(let k=3;k>=1;k--){ctx.fillStyle=k===1?c[2]:c[0];ctx.globalAlpha=(k===1?.26:.09)*planetAlpha;ctx.beginPath();ctx.arc(cx,cy,R*(.11*k),0,6.283);ctx.fill();}
    if(!ultraLow){
     setAngles(-t*.68+tiltX,t*.82-tiltY);
     const oR=R*.25;
     for(let i=0;i<6;i++)projInto(OCT_V[i][0],OCT_V[i][1],OCT_V[i][2],cx,cy,oR,octProj[i]);
     ctx.strokeStyle=c[2];ctx.globalAlpha=.66*planetAlpha;ctx.lineWidth=1.25;ctx.beginPath();
     for(const [a,b] of OCT_E){ctx.moveTo(octProj[a][0],octProj[a][1]);ctx.lineTo(octProj[b][0],octProj[b][1]);}
     ctx.stroke();
    }
    setAngles(t*.42-tiltX*1.3,-t*.55+tiltY*1.3);
    const cR=R*.48;
    for(let i=0;i<12;i++)projInto(ICO_V[i][0],ICO_V[i][1],ICO_V[i][2],cx,cy,cR,icoProj[i]);
    for(const front of [false,true]){
     ctx.beginPath();
     for(const [a,b] of ICO_E){const pa=icoProj[a],pb=icoProj[b];if((pa[2]<0&&pb[2]<0)===front){ctx.moveTo(pa[0],pa[1]);ctx.lineTo(pb[0],pb[1]);}}
     ctx.strokeStyle=front?c[2]:c[0];ctx.globalAlpha=(front?.60:.18)*planetAlpha;ctx.lineWidth=front?1.5:.85;ctx.stroke();
    }
    ctx.fillStyle=c[2];ctx.globalAlpha=.88*planetAlpha;ctx.beginPath();
    for(const p of icoProj){if(p[2]<0){const rr=2.45*p[3];ctx.moveTo(p[0]+rr,p[1]);ctx.arc(p[0],p[1],rr,0,6.283);}}
    ctx.fill();
    setAngles(ax,ay);
    const segs=low?24:34;
    for(const front of [false,true]){
     ctx.beginPath();
     for(let lat=-2;lat<=2;lat++){const yy=lat/3,rr=Math.sqrt(1-yy*yy);let pen=false;for(let i=0;i<=segs;i++){const a=i/segs*6.283,p=projInto(Math.cos(a)*rr,yy,Math.sin(a)*rr,cx,cy,R,pTmp);if((p[2]<0)===front){if(pen)ctx.lineTo(p[0],p[1]);else{ctx.moveTo(p[0],p[1]);pen=true;}}else pen=false;}}
     for(let mer=0;mer<6;mer++){const b=mer/6*Math.PI;let pen=false;for(let i=0;i<=segs;i++){const a=i/segs*Math.PI,p=projInto(Math.cos(b)*Math.sin(a),Math.cos(a),Math.sin(b)*Math.sin(a),cx,cy,R,pTmp);if((p[2]<0)===front){if(pen)ctx.lineTo(p[0],p[1]);else{ctx.moveTo(p[0],p[1]);pen=true;}}else pen=false;}}
     ctx.strokeStyle=front?c[0]:c[1];ctx.globalAlpha=(front?.38:.11)*planetAlpha;ctx.lineWidth=front?1.25:.85;ctx.stroke();
    }
    const scaleMul=mobile?.9:1.18;
    ctx.fillStyle=c[1];ctx.globalAlpha=.32*planetAlpha;ctx.beginPath();
    for(const s of sphere){if(!s[3]&&!s[4]){const p=projInto(s[0],s[1],s[2],cx,cy,R,pTmp);if(p[2]>=0){const rad=1.25*p[3]*scaleMul;ctx.moveTo(p[0]+rad,p[1]);ctx.arc(p[0],p[1],rad,0,6.283);}}}
    ctx.fill();
    ctx.fillStyle=c[0];ctx.globalAlpha=.84*planetAlpha;ctx.beginPath();
    for(const s of sphere){if(!s[4]){const p=projInto(s[0],s[1],s[2],cx,cy,R,pTmp);if(p[2]<0||s[3]){const rad=(s[3]?2.15:1.4)*p[3]*scaleMul;ctx.moveTo(p[0]+rad,p[1]);ctx.arc(p[0],p[1],rad,0,6.283);}}}
    ctx.fill();
    ctx.fillStyle=c[2];ctx.globalAlpha=.98*planetAlpha;ctx.beginPath();
    for(const s of sphere){if(s[4]){const p=projInto(s[0],s[1],s[2],cx,cy,R,pTmp),rad=2.95*p[3]*scaleMul;ctx.moveTo(p[0]+rad,p[1]);ctx.arc(p[0],p[1],rad,0,6.283);}}
    ctx.fill();

    // 3. Front half of 3D Saturnian Crystal Rings sweeping cleanly in front of the sunlit planet
    if(!ultraLow)drawCrystalRingHalf(true);

    setAngles(ax+.96,ayRing);
    ctx.fillStyle=c[0];ctx.globalAlpha=.72*planetAlpha;ctx.beginPath();
    for(const o of orbit){
     const p=projInto(o[0],o[1],o[2],cx,cy,R,pTmp);
     if(p[2]>0&&(p[0]-cx)*(p[0]-cx)+(p[1]-cy)*(p[1]-cy)<R*R*.96)continue;
     const rad=(o[3]>3.8?1.95:1.4)*p[3];ctx.moveTo(p[0]+rad,p[1]);ctx.arc(p[0],p[1],rad,0,6.283);
    }
    ctx.fill();
    setAngles(ax-.62,t*.26+tiltY);
    ctx.fillStyle=c[1];ctx.globalAlpha=.50*planetAlpha;ctx.beginPath();
    for(const o of orbit2){
     const p=projInto(o[0],o[1],o[2],cx,cy,R,pTmp);
     if(p[2]>0&&(p[0]-cx)*(p[0]-cx)+(p[1]-cy)*(p[1]-cy)<R*R*.96)continue;
     const rad=1.25*p[3];ctx.moveTo(p[0]+rad,p[1]);ctx.arc(p[0],p[1],rad,0,6.283);
    }
    ctx.fill();
    setAngles(ax,ay*.2);
    for(const [spd,rad,yAmp,sz,col] of [[.62,2.22,.36,4.8,2],[-.41,1.72,-.48,3.2,0]]){
     const mp=projInto(Math.cos(t*spd)*rad,Math.sin(t*spd)*yAmp,Math.sin(t*spd)*rad,cx,cy,R,pTmp);
     if(mp[2]>0&&(mp[0]-cx)*(mp[0]-cx)+(mp[1]-cy)*(mp[1]-cy)<R*R)continue;
     ctx.fillStyle=c[col];ctx.globalAlpha=.24*planetAlpha;ctx.beginPath();ctx.arc(mp[0],mp[1],sz*2.6*mp[3],0,6.283);ctx.fill();
     ctx.fillStyle=c[2];ctx.globalAlpha=.96*planetAlpha;ctx.beginPath();ctx.arc(mp[0],mp[1],sz*mp[3],0,6.283);ctx.fill();
    }
   }
  }

  // 6) Atmospheric 3D Weather + Lunar New Year 3D Fireworks
  drawTetFireworks(dt);
  drawSeasonParticles(dt,c,near);

  // 7) Click shockwave ripples + World-Specific 3D Starlight Micro-Bursts
  for(let i=ripples.length-1;i>=0;i--){
   const rp=ripples[i];rp.r+=dt*270;rp.life-=dt*1.35;
   if(rp.life<=0){ripples.splice(i,1);continue;}
   ctx.strokeStyle=c[0];ctx.globalAlpha=rp.life*.52;ctx.lineWidth=2.1*rp.life;
   ctx.beginPath();ctx.arc(rp.x,rp.y,rp.r,0,6.283);ctx.stroke();
   ctx.strokeStyle=c[2];ctx.globalAlpha=rp.life*.32;ctx.lineWidth=1.1*rp.life;
   ctx.beginPath();ctx.arc(rp.x,rp.y,rp.r*.62,0,6.283);ctx.stroke();
   if(rp.sparks){
    for(let k=0;k<rp.sparks.length;k++){
     const sp=rp.sparks[k];
     const px0=sp.x,py0=sp.y;
     sp.x+=sp.vx*dt;sp.y+=sp.vy*dt;
     sp.vx*=(1-dt*2.1);sp.vy=sp.vy*(1-dt*2.1)+28*dt;
     ctx.strokeStyle=k%2===0?c[2]:c[0];ctx.globalAlpha=rp.life*.78;ctx.lineWidth=sp.sz*rp.life;
     ctx.beginPath();ctx.moveTo(px0,py0);ctx.lineTo(sp.x,sp.y);ctx.stroke();
     ctx.fillStyle='#ffffff';ctx.globalAlpha=rp.life*.92;
     ctx.beginPath();ctx.arc(sp.x,sp.y,sp.sz*rp.life*.72+.3,0,6.283);ctx.fill();
    }
   }
  }

  // 8) Zero-allocation pointer comet ribbon (only active when user moves pointer — keeps 3D sky clean & natural)
  if(!low&&!reduced&&near){
   gx+=(x-gx)*Math.min(1,dt*6.5);gy+=(y-gy)*Math.min(1,dt*6.5);
   trailX[trailHead]=gx;trailY[trailHead]=gy;trailHead=(trailHead+1)%TRAIL_LEN;if(trailCount<TRAIL_LEN)trailCount++;
   for(let i=1;i<trailCount;i++){
    const a=(trailHead-trailCount+i-1+TRAIL_LEN)%TRAIL_LEN,b=(trailHead-trailCount+i+TRAIL_LEN)%TRAIL_LEN;
    ctx.beginPath();ctx.moveTo(trailX[a],trailY[a]);ctx.lineTo(trailX[b],trailY[b]);
    ctx.globalAlpha=i/trailCount*.42;ctx.strokeStyle=c[i%2];ctx.lineWidth=1+i/trailCount*2.1;ctx.stroke();
   }
  }else if(trailCount>0){
   trailCount=Math.max(0,trailCount-2);
  }
  ctx.globalAlpha=1;
 }

 function frame(now){
  raf=null;if(document.hidden)return;
  const minGap=ultraLow?26:16.04;
  if(!last||now-last>=minGap){
   const begin=performance.now(),dt=last?Math.min((now-last)/1000,.065):0;last=now;
   if(dirty){if(bar)bar.style.transform='scaleX('+progress.toFixed(4)+')';dirty=false;}
   if(!reduced){
    t+=dt;seasonTime+=dt;
    if(eventTheme==='default'&&profile.autoSeason!==false&&seasonTime>=30){seasonTime=0;setSeason(order[(order.indexOf(season)+1)%4]);}
    if(fine&&!low){rx+=(x-rx)*.24;ry+=(y-ry)*.24;if(ring)ring.style.transform='translate3d('+rx+'px,'+ry+'px,0)';}
    const nearW=fine&&now-pointerAt<2200;
    const pxVal=nearW?(x/w-.5)*20:Math.sin(t*.3)*(low?3.5:8.5);
    const pyVal=nearW?(y/h-.5)*14:Math.cos(t*.25)*(low?2.5:6);
    world.style.setProperty('--px',pxVal.toFixed(2)+'px');
    world.style.setProperty('--py',pyVal.toFixed(2)+'px');
   }
   draw(reduced?0:dt,now);
   const elapsed=performance.now()-begin;
   cost=cost*.9+elapsed*.1;
   if(!low&&cost>10.5){adaptiveLow=true;cost=0;updateQuality();resize();}
   else if(low&&!ultraLow&&cost>17){slowFrames++;if(slowFrames>12){ultraLow=true;updateQuality();resize();}}
  }
  if(!reduced)raf=requestAnimationFrame(frame);
 }
 function resume(){if(!canvas.isConnected||canvas.ownerDocument!==document)return;document.body.classList.toggle('scene-idle',document.hidden);if(raf!==null){cancelAnimationFrame(raf);raf=null;}last=0;if(!document.hidden)raf=requestAnimationFrame(frame);}
 let resizeTimer;addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{updateQuality();resize();scroll();resume();},150);},{passive:true});
 if(typeof ResizeObserver==='function'){const ro=new ResizeObserver(()=>{maxScroll=Math.max(1,(document.documentElement?.scrollHeight||h)-h);dirty=true;});ro.observe(document.body);}
 addEventListener('scroll',scroll,{passive:true});addEventListener('pointermove',pointer,{passive:true});addEventListener('pointerdown',clickWave,{passive:true});document.addEventListener('visibilitychange',resume);
 media?.addEventListener?.('change',()=>{reduced=media.matches;resume();});
 addEventListener('pagehide',()=>{if(raf!==null)cancelAnimationFrame(raf);raf=null;document.body.classList.add('scene-idle');});addEventListener('pageshow',resume);
 scenes.set(canvas,{update(next){profile={...profile,...next};if(palettes[next.defaultSeason]){season=next.defaultSeason;seasonTime=0;}if('eventTheme' in next)setEventTheme(next.eventTheme);else syncPaletteDom();updateQuality();resize();if(reduced)resume();}});
 resize();lastScroll=scrollY||0;scroll();warp=0;resume();return true;
}
