(()=>{'use strict';const header=document.querySelector('.header'),navigation=document.querySelector('.nav-wrap');if(!header||!navigation)return;
 const update=()=>{const compact=window.matchMedia('(max-width:1400px)').matches,head=compact?Math.ceil(header.getBoundingClientRect().height):0,nav=Math.ceil(navigation.getBoundingClientRect().height);document.documentElement.style.setProperty('--sticky-header-height',head+'px');document.documentElement.style.setProperty('--site-scroll-offset',(head+nav+18)+'px');};
 if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(update);observer.observe(header);observer.observe(navigation);}window.addEventListener('resize',update,{passive:true});update();
})();
