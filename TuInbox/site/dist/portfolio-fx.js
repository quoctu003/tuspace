// Lớp tương tác 3D nâng cao cho trang chủ (Zero-Reflow Scroll Pipeline — 60/120Hz Smooth):
// - Hiện dần theo chiều sâu 3D khi cuộn + tự động chạy thanh kỹ năng & đếm số thống kê
// - Thẻ kính nghiêng 3D mượt bằng nội suy lò xo + đèn rọi specular theo con trỏ (chỉ trên chuột máy tính)
// - Thanh điều hướng tự đánh dấu mục đang xem bằng vị trí đệm sẵn (0 lần gọi getBoundingClientRect khi cuộn)
// - Tự cuộn ngang thanh menu trên điện thoại để không bao giờ khuất chữ "Hành trình" / "Mạng xã hội"
export function startFx(){
 if(typeof window==='undefined'||!document.body)return false;
 const root=document.documentElement,body=document.body;
 const mq=q=>typeof window.matchMedia==='function'?window.matchMedia(q):{matches:false};
 const rafFn=cb=>typeof window.requestAnimationFrame==='function'?window.requestAnimationFrame(cb):0;
 const fine=mq('(pointer: fine)').matches;
 const paused=()=>body.classList.contains('motion-paused');
 const reduced=()=>paused();
 const cardSel='.stats .glass,.pillar-card,.facts,.sk,.proj,.workspace-links a,.education-block,.timeline article,.project-prose,.social-logo-dock';

 // 1) Đếm số mượt khi khu vực Giới thiệu đi vào khung nhìn.
 function animateCounters(section){
  section.querySelectorAll('.stats b').forEach(el=>{
   const target=parseInt(el.textContent,10);
   if(!Number.isFinite(target)||target<=0)return;
   const start=performance.now(),dur=850;
   const step=now=>{
    const p=Math.min(1,(now-start)/dur),ease=1-Math.pow(1-p,3);
    el.textContent=String(Math.round(target*ease));
    if(p<1)requestAnimationFrame(step);else el.textContent=String(target);
   };
   requestAnimationFrame(step);
  });
 }

 // 2) Hiện dần theo chiều sâu 3D bằng IntersectionObserver (không quét getBoundingClientRect mỗi nhịp cuộn).
 if(typeof IntersectionObserver==='function'&&!reduced()){
  root.classList.add('fx-reveal');
  const rvList=[...document.querySelectorAll('.rv')];
  const revealSection=section=>{
   if(section.classList.contains('in'))return;
   section.querySelectorAll(cardSel+',.filters button,.skill-chips span,.tech-pill').forEach((el,i)=>{
    el.classList.add('fx-item');
    el.style.setProperty('--d',Math.min(i,8)*42+'ms');
   });
   section.querySelectorAll('.track i').forEach(bar=>{
    const target=bar.style.width;bar.style.width='0';void bar.offsetWidth;
    rafFn(()=>{bar.style.width=target;});
   });
   if(section.id==='gioi-thieu')animateCounters(section);
   section.classList.add('in');
  };
  const io=new IntersectionObserver(entries=>{
   for(const entry of entries){
    if(!entry.isIntersecting)continue;
    io.unobserve(entry.target);
    revealSection(entry.target);
   }
  },{threshold:.01,rootMargin:'0px 0px -20px 0px'});
  rvList.forEach(el=>io.observe(el));

  // Tạm dừng animation 3D nặng (#bo-bai, vòng quỹ đạo ảnh đại diện) khi khuất khỏi màn hình để cuộn mượt tuyệt đối.
  const stageIo=new IntersectionObserver(entries=>{
   for(const e of entries)e.target.classList.toggle('is-offscreen',!e.isIntersecting);
  },{rootMargin:'120px 0px 120px 0px'});
  document.querySelectorAll('#bo-bai,.id-portrait-stage').forEach(el=>stageIo.observe(el));

  const revealInitial=()=>{
   const vh=window.innerHeight||800;
   for(const s of rvList){
    if(!s.hidden&&!s.classList.contains('in')&&s.getBoundingClientRect().top<vh*.96){io.unobserve(s);revealSection(s);}
   }
  };
  window.addEventListener('beforeprint',()=>rvList.forEach(revealSection));
  rafFn(revealInitial);
  setTimeout(revealInitial,450);
 }

 // 3) Tương tác chuột độ chính xác cao (chỉ bật trên thiết bị có chuột pointer:fine).
 const isUltraLow=()=>body.classList.contains('motion-ultra-low');
 if(fine){
  let active=null,activeRect=null,activeMag=null,magRect=null,crx=0,cry=0,trx=0,try_=0,tiltRaf=null;
  const tickTilt=()=>{
   tiltRaf=null;
   if(!active)return;
   crx+=(trx-crx)*.24;cry+=(try_-cry)*.24;
   active.style.setProperty('--rx',crx.toFixed(2)+'deg');
   active.style.setProperty('--ry',cry.toFixed(2)+'deg');
   if(Math.abs(trx-crx)+Math.abs(try_-cry)>.04)tiltRaf=requestAnimationFrame(tickTilt);
  };
  const releaseCard=()=>{
   if(!active)return;
   active.style.setProperty('--rx','0deg');
   active.style.setProperty('--ry','0deg');
   active.classList.remove('fx-hover');
   active=null;activeRect=null;crx=0;cry=0;trx=0;try_=0;
  };
  const releaseMag=()=>{
   if(!activeMag)return;
   activeMag.classList.remove('fx-mag');
   activeMag.style.removeProperty('--bx');
   activeMag.style.removeProperty('--by');
   activeMag=null;magRect=null;
  };

  document.addEventListener('pointermove',e=>{
   if(isUltraLow()||reduced()||paused()){if(active)releaseCard();if(activeMag)releaseMag();return;}
   const rawCard=e.target.closest?.(cardSel);
   const card=rawCard&&!rawCard.closest('.jduel-overlay,#visitor-toolkit-modal,#modal')?rawCard:null;
   if(active&&active!==card)releaseCard();
   if(card&&!(card.classList.contains('proj')&&card.parentElement?.classList.contains('is-accordion')&&!card.classList.contains('active'))){
    if(card!==active||!activeRect){active=card;activeRect=card.getBoundingClientRect();card.classList.add('fx-tilt','fx-hover');}
    const r=activeRect,px=(e.clientX-r.left)/Math.max(1,r.width),py=(e.clientY-r.top)/Math.max(1,r.height);
    card.style.setProperty('--mx',(px*100).toFixed(1)+'%');
    card.style.setProperty('--my',(py*100).toFixed(1)+'%');
    const k=card.classList.contains('proj')?5:(card.closest('.workspace-links')?8:6.5);
    try_=((px-.5)*k);trx=(-(py-.5)*k);
    if(tiltRaf===null)tiltRaf=requestAnimationFrame(tickTilt);
   }

   const rawBtn=e.target.closest?.('.btn,.social-logo-btn');
   const btn=rawBtn&&!rawBtn.closest('.jduel-overlay,#visitor-toolkit-modal,#modal')?rawBtn:null;
   if(activeMag&&activeMag!==btn)releaseMag();
   if(btn){
    if(btn!==activeMag||!magRect){activeMag=btn;magRect=btn.getBoundingClientRect();btn.classList.add('fx-mag');}
    btn.style.setProperty('--bx',((e.clientX-magRect.left-magRect.width/2)*.2).toFixed(1)+'px');
    btn.style.setProperty('--by',((e.clientY-magRect.top-magRect.height/2)*.25).toFixed(1)+'px');
   }
  },{passive:true});
  document.addEventListener('pointerleave',()=>{releaseCard();releaseMag();});
  // Xóa cache khung khi cuộn mà không gọi getBoundingClientRect đồng bộ gây giật.
  window.addEventListener('scroll',()=>{activeRect=null;magRect=null;},{passive:true});
 }

 // 4) Đánh dấu mục đang xem (Zero-Reflow: đệm sẵn offsetTop, không đọc DOM layout khi cuộn).
 const navEl=document.querySelector('nav');
 const navUl=navEl?.querySelector('ul');
 const backTop=document.querySelector('#back-top');
 const links=[...document.querySelectorAll('nav ul a[href^="#"]')];
 if(links.length){
  let targets=[],vh=window.innerHeight||800,ticking=false,lastActive=null;
  const measure=()=>{
   vh=window.innerHeight||800;
   const sy=window.scrollY||0;
   targets=[];
   for(const a of links){
    const s=document.querySelector(a.getAttribute('href'));
    if(s&&!s.hidden)targets.push({a,top:s.getBoundingClientRect().top+sy});
   }
  };
  const spy=()=>{
   ticking=false;
   const sy=window.scrollY||0;
   const line=sy+vh*.4;
   let current=targets[0]?.a||null;
   for(const item of targets){
    if(item.top<=line)current=item.a;
   }
   if(current!==lastActive){
    lastActive=current;
    links.forEach(a=>a.classList.toggle('on',a===current));
    if(current&&navUl&&navUl.scrollWidth>navUl.clientWidth+4){
     const targetScroll=Math.max(0,current.offsetLeft-(navUl.clientWidth-current.offsetWidth)/2);
     navUl.scrollTo({left:targetScroll,behavior:'smooth'});
    }
   }
   navEl?.classList.toggle('scrolled',sy>24);
   backTop?.classList.toggle('show',sy>460);
  };
  measure();
  spy();
  window.addEventListener('scroll',()=>{if(!ticking){ticking=true;rafFn(spy);}},{passive:true});
  window.addEventListener('resize',()=>{measure();spy();},{passive:true});
  if(typeof ResizeObserver==='function'){
   let roTimer=0;
   const ro=new ResizeObserver(()=>{clearTimeout(roTimer);roTimer=setTimeout(()=>{measure();spy();},120);});
   ro.observe(body);
  }
 }
 return true;
}
