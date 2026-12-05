// Lớp tương tác 3D nâng cao cho trang chủ:
// - Hiện dần theo chiều sâu 3D khi cuộn + tự động chạy thanh kỹ năng & đếm số thống kê
// - Thẻ kính nghiêng 3D mượt bằng nội suy lò xo + đèn rọi specular theo con trỏ
// - Nút bấm hút từ tính + con trỏ vòng năng lượng phản hồi
// - Sân khấu Hero nghiêng đa lớp chiều sâu Z
// - Thanh điều hướng kính nổi tự đánh dấu mục đang xem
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
   const start=performance.now(),dur=900;
   const step=now=>{
    const p=Math.min(1,(now-start)/dur),ease=1-Math.pow(1-p,3);
    el.textContent=String(Math.round(target*ease));
    if(p<1)requestAnimationFrame(step);else el.textContent=String(target);
   };
   requestAnimationFrame(step);
  });
 }

 // 2) Hiện dần theo chiều sâu 3D (chỉ bật khi có IntersectionObserver và không giảm chuyển động).
 if(typeof IntersectionObserver==='function'&&!reduced()){
  root.classList.add('fx-reveal');
  const revealSection=section=>{
   if(section.classList.contains('in'))return;
   section.querySelectorAll(cardSel+',.filters button,.skill-chips span,.tech-pill').forEach((el,i)=>{
    el.classList.add('fx-item');
    el.style.setProperty('--d',Math.min(i,10)*55+'ms');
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
  },{threshold:.01,rootMargin:'0px 0px -24px 0px'});
  const rvList=[...document.querySelectorAll('.rv')];
  rvList.forEach(el=>io.observe(el));
  const checkVisible=()=>{
   const vh=window.innerHeight||800;
   for(const s of rvList){
    if(!s.hidden&&!s.classList.contains('in')&&s.getBoundingClientRect().top<vh*.94){io.unobserve(s);revealSection(s);}
   }
  };
  window.addEventListener('scroll',checkVisible,{passive:true});
  window.addEventListener('resize',checkVisible,{passive:true});
  window.addEventListener('beforeprint',()=>rvList.forEach(revealSection));
  rafFn(checkVisible);
 }

 // 3) Tương tác chuột độ chính xác cao (chỉ tắt trên chế độ siêu tiết kiệm motion-ultra-low).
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
   const card=e.target.closest?.(cardSel);
   if(active&&active!==card)releaseCard();
   if(card&&!(card.classList.contains('proj')&&card.parentElement?.classList.contains('is-accordion')&&!card.classList.contains('active'))){
    if(card!==active){active=card;activeRect=card.getBoundingClientRect();card.classList.add('fx-tilt','fx-hover');}
    const r=activeRect,px=(e.clientX-r.left)/Math.max(1,r.width),py=(e.clientY-r.top)/Math.max(1,r.height);
    card.style.setProperty('--mx',(px*100).toFixed(1)+'%');
    card.style.setProperty('--my',(py*100).toFixed(1)+'%');
    const k=card.classList.contains('proj')?5.5:(card.closest('.workspace-links')?9:7.5);
    try_=((px-.5)*k);trx=(-(py-.5)*k);
    if(tiltRaf===null)tiltRaf=requestAnimationFrame(tickTilt);
   }

   const btn=e.target.closest?.('.btn,.social-logo-btn');
   if(activeMag&&activeMag!==btn)releaseMag();
   if(btn){
    if(btn!==activeMag){activeMag=btn;magRect=btn.getBoundingClientRect();btn.classList.add('fx-mag');}
    btn.style.setProperty('--bx',((e.clientX-magRect.left-magRect.width/2)*.22).toFixed(1)+'px');
    btn.style.setProperty('--by',((e.clientY-magRect.top-magRect.height/2)*.28).toFixed(1)+'px');
   }
  },{passive:true});
  document.addEventListener('pointerleave',()=>{releaseCard();releaseMag();});
  window.addEventListener('scroll',()=>{activeRect=active?active.getBoundingClientRect():null;magRect=null;},{passive:true});
 }

 // 4) Đánh dấu mục đang xem trên thanh điều hướng kính nổi.
 const links=[...document.querySelectorAll('nav ul a[href^="#"]')];
 if(links.length){
  let ticking=false;
  const spy=()=>{
   ticking=false;let current=null;
   for(const a of links){
    const s=document.querySelector(a.getAttribute('href'));
    if(s&&!s.hidden&&s.getBoundingClientRect().top<(window.innerHeight||800)*.42)current=a;
   }
   links.forEach(a=>a.classList.toggle('on',a===current));
   const sy=window.scrollY||0;
   document.querySelector('nav')?.classList.toggle('scrolled',sy>24);
   document.querySelector('#back-top')?.classList.toggle('show',sy>460);
  };
  window.addEventListener('scroll',()=>{if(!ticking){ticking=true;rafFn(spy);}},{passive:true});
  spy();
 }
 return true;
}
