(()=>{'use strict';
 document.querySelectorAll('[data-cms-tabs]').forEach(root=>{const tabs=[...root.querySelectorAll('[role=tab]')],panels=[...root.querySelectorAll('[role=tabpanel]')];if(!tabs.length)return;const activate=i=>{tabs.forEach((tab,j)=>{tab.setAttribute('aria-selected',String(i===j));tab.tabIndex=i===j?0:-1;});panels.forEach((p,j)=>p.hidden=i!==j);};tabs.forEach((tab,i)=>{tab.addEventListener('click',()=>activate(i));tab.addEventListener('keydown',event=>{let next=i;if(event.key==='ArrowRight')next=(i+1)%tabs.length;else if(event.key==='ArrowLeft')next=(i-1+tabs.length)%tabs.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=tabs.length-1;else return;event.preventDefault();activate(next);tabs[next].focus();});});activate(0);});
 document.querySelectorAll('[data-cms-slider]').forEach(root=>{
  const slides=[...root.querySelectorAll('[data-slide]')],controls=root.querySelector('.cms-slider-controls');
  const prev=root.querySelector('[data-slide-prev]'),next=root.querySelector('[data-slide-next]'),play=root.querySelector('[data-slide-play]'),count=root.querySelector('[data-slide-count]'),status=root.querySelector('[data-slide-status]');
  if(!slides.length||!controls||!prev||!next||!play||!count)return;
  const motion=matchMedia('(prefers-reduced-motion: reduce)'),wide=matchMedia('(min-width: 901px)'),stories=[...root.querySelectorAll('.cms-slide-story')],interval=Math.max(4,Math.min(30,Number(root.dataset.interval)||7))*1000;
  let index=0,timer=null,playing=root.dataset.autoplay==='true'&&!motion.matches,visible=false,hover=false,focusPaused=false,start=null,request=0;
  const stop=()=>{clearTimeout(timer);timer=null;};
  const reading=()=>false;
  const update=()=>{
   play.setAttribute('aria-pressed',String(playing));play.textContent=playing?'Bildwechsel pausieren':'Bildwechsel starten';
   if(status)status.textContent=reading()?'Bildwechsel pausiert, solange Sie die Geschichte lesen.':playing?'Automatischer Bildwechsel · auf dem Handy auch wischen':motion.matches?'Automatik ist wegen „Bewegung reduzieren“ ausgeschaltet. Bei Bedarf Bildwechsel starten.':'Bilder in Ruhe ansehen · auf dem Handy auch wischen';
  };
  const preload=()=>{
   if(!visible||slides.length<2)return;
   const image=slides[(index+1)%slides.length].querySelector('img');if(image)image.loading='eager';
  };
  const schedule=()=>{
   stop();if(playing&&visible&&!hover&&!focusPaused&&!reading()&&!document.hidden&&slides.length>1)timer=setTimeout(()=>show(index+1,false),interval);
  };
  const show=async(i,manual)=>{
   stop();const ticket=++request,target=(i+slides.length)%slides.length,image=slides[target].querySelector('img');
   if(image){image.loading='eager';if(image.decode)try{await image.decode();}catch(_){/* Keep navigation usable when a photograph fails to load. */}}
   if(ticket!==request||(!manual&&(reading()||hover||focusPaused||document.hidden||!visible||!playing)))return;index=target;
   slides.forEach((slide,j)=>{slide.hidden=j!==index;slide.setAttribute('aria-label',(j+1)+' von '+slides.length);});
   count.setAttribute('aria-live',manual?'polite':'off');count.textContent=(index+1)+' / '+slides.length;
   update();preload();schedule();
  };
  const navigate=delta=>{update();show(index+delta,true);};
  prev.addEventListener('click',()=>navigate(-1));next.addEventListener('click',()=>navigate(1));
  play.addEventListener('click',()=>{playing=!playing;hover=false;focusPaused=false;update();schedule();});
  root.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=true;stop();}});
  root.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){hover=false;schedule();}});
  root.addEventListener('focusin',()=>{focusPaused=true;stop();});
  root.addEventListener('focusout',e=>{if(!root.contains(e.relatedTarget)){focusPaused=false;schedule();}});
  root.addEventListener('keydown',e=>{if(e.target!==root)return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();navigate(e.key==='ArrowRight'?1:-1);}});
  root.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){start={x:e.clientX,y:e.clientY};stop();}});
  root.addEventListener('pointerup',e=>{if(!start)return;const dx=e.clientX-start.x,dy=e.clientY-start.y;start=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5)navigate(dx<0?1:-1);else schedule();});
  root.addEventListener('pointercancel',()=>{start=null;schedule();});
  document.addEventListener('visibilitychange',schedule);
  motion.addEventListener('change',()=>{if(motion.matches){playing=false;update();stop();}});
  const storyLayout=()=>{stories.forEach(story=>{story.open=true;story.querySelector('summary').tabIndex=-1;});update();schedule();};
  stories.forEach(story=>story.addEventListener('toggle',()=>{if(!story.open)story.open=true;}));
  wide.addEventListener('change',storyLayout);storyLayout();
  if('IntersectionObserver'in window){new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)preload();schedule();},{threshold:.15}).observe(root);}
  else{visible=true;preload();schedule();}
  controls.hidden=slides.length<2;slides.forEach((slide,j)=>slide.hidden=j!==0);count.textContent='1 / '+slides.length;update();
 });
})();
