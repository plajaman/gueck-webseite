(()=>{'use strict';
 const groups=Array.from(document.querySelectorAll('[data-nav-group]'));
 const set=(g,open)=>{const b=g.querySelector('.nav-sub-toggle'),p=g.querySelector('.nav-dropdown');b.setAttribute('aria-expanded',String(open));p.hidden=!open;};
 groups.forEach(g=>{const b=g.querySelector('.nav-sub-toggle');b.addEventListener('click',()=>{const open=b.getAttribute('aria-expanded')!=='true';groups.filter(x=>x!==g).forEach(x=>set(x,false));set(g,open);});g.addEventListener('mouseenter',()=>{if(matchMedia('(min-width:1260px) and (hover:hover)').matches)set(g,true);});g.addEventListener('mouseleave',()=>{if(matchMedia('(min-width:1260px)').matches&&!g.contains(document.activeElement))set(g,false);});g.addEventListener('focusout',e=>{if(!g.contains(e.relatedTarget))set(g,false);});g.querySelector('.nav-parent>a').addEventListener('focus',()=>{if(matchMedia('(min-width:1260px)').matches)set(g,true);});});
 document.addEventListener('click',e=>{if(!groups.some(g=>g.contains(e.target)))groups.forEach(g=>set(g,false));});document.addEventListener('keydown',e=>{if(e.key==='Escape')groups.forEach(g=>{if(g.querySelector('.nav-sub-toggle').getAttribute('aria-expanded')==='true'){set(g,false);g.querySelector('.nav-sub-toggle').focus();}});});
})();
(()=>{
 'use strict';
 const selector='.cms-effect-fade,.cms-effect-slide,.cms-effect-zoom,.cms-effect-reveal,.cms-effect-slide-side';
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const active='cms-effect-active';
 function enabled(node){
  const disabled=matchMedia('(max-width:760px)').matches?'cms-title-no-animation-mobile':'cms-title-no-animation-desktop';
  return !node.classList.contains(disabled)&&node.getClientRects().length>0;
 }
 function afterPaint(callback){requestAnimationFrame(()=>requestAnimationFrame(callback));}
 const replaying=new WeakSet();
 let observer;
 function play(node){
  if(motion.matches||!enabled(node))return;
  observer?.unobserve(node);
  node.classList.add(active);
  node.classList.remove('cms-effect-wait');
 }
 window.GoettenPageEffects={
  replay(section){
   if(motion.matches)return 'reduced';
   const candidates=[...section.querySelectorAll(selector)];
   if(section.matches(selector))candidates.unshift(section);
   if(!candidates.length)return 'empty';
   const nodes=candidates.filter(enabled);
   if(!nodes.length)return 'disabled';
   for(const node of nodes){
    replaying.add(node);
    observer?.unobserve(node);
    node.classList.remove(active);
   }
   const first=nodes[0];
   const stickyOffset=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--site-scroll-offset'))||0;
   window.scrollTo({top:Math.max(0,window.scrollY+first.getBoundingClientRect().top-stickyOffset-16),behavior:'instant'});
   afterPaint(()=>{
    for(const node of nodes){
     replaying.delete(node);
     const rect=node.getBoundingClientRect();
     if(rect.bottom>0&&rect.top<window.innerHeight)play(node);
     else observer?.observe(node);
    }
   });
   return 'playing';
  }
 };
 if(motion.matches)return;
 const nodes=document.querySelectorAll(selector);
 if(typeof IntersectionObserver==='undefined'){
  afterPaint(()=>nodes.forEach(play));
  return;
 }
 observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
   if(!entry.isIntersecting)continue;
   observer.unobserve(entry.target);
   afterPaint(()=>{if(!replaying.has(entry.target))play(entry.target);});
  }
 },{threshold:0.01,rootMargin:'0px 0px -40px 0px'});
 nodes.forEach(node=>{if(enabled(node)&&node.getBoundingClientRect().top>=window.innerHeight)node.classList.add('cms-effect-wait');observer.observe(node);});
})();
