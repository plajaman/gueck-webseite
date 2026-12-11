(()=>{'use strict';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 document.querySelectorAll('[data-price-tabs]').forEach(root=>{
  const season = root.querySelector('[data-price-season]');
  const room = root.querySelector('[data-price-room]');
  const reset = root.querySelector('[data-price-all]');
  const table = root.querySelector('.ext-wide-price-table');
  const scroller = table.parentElement;
  const cells = table.querySelectorAll('[data-price-season-column]');
  const rows = table.querySelectorAll('[data-price-type]');
  const groups = [...table.querySelectorAll('colgroup')].slice(1);
  const update = () => {
   const selected = season.value;
   cells.forEach(cell => cell.hidden = selected !== '' && cell.dataset.priceSeasonColumn !== selected);
   groups.forEach((group, index) => group.hidden = selected !== '' && String(index) !== selected);
   rows.forEach(row => row.hidden = !!room?.value && row.dataset.priceType !== room.value);
   table.classList.toggle('is-filtered', selected !== '');
   reset.hidden = selected === '' && !room?.value;
   scroller.scrollLeft = 0;
   scroller.scrollTop = 0;
  };
  season.addEventListener('change', update);
  room?.addEventListener('change', update);
  reset.addEventListener('click', () => {
   season.value = '';
   if (room) room.value = '';
   update();
   season.focus({preventScroll: true});
  });
  root.querySelector('[data-price-controls]').hidden = false;
  update();
  let rooms=[];try{rooms=JSON.parse(root.querySelector('[data-price-rooms]').textContent);}catch{}const create=(tag,text)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el;};
  root.addEventListener('click',e=>{const a=e.target.closest('[data-room-type]');if(!a||typeof HTMLDialogElement==='undefined')return;const matches=rooms.filter(r=>r.type===a.dataset.roomType);if(!matches.length)return;e.preventDefault();const dialog=create('dialog');dialog.className='ext-room-dialog';dialog.setAttribute('aria-label','Apartmentbilder und Ausstattung');const heading=create('h2'),header=create('header'),close=create('button','Schließen ×');close.type='button';header.append(heading,close);dialog.append(header);const chooser=create('select');chooser.setAttribute('aria-label','Apartment und Haus');matches.forEach((r,i)=>{const o=create('option',r.title);o.value=i;chooser.append(o);});dialog.append(chooser);const grid=create('div'),gallery=create('div'),copy=create('div'),image=create('img'),nav=create('div'),prev=create('button','‹'),next=create('button','›'),counter=create('span');grid.className='ext-room-grid';nav.className='ext-room-gallery-nav';prev.type=next.type='button';prev.setAttribute('aria-label','Vorheriges Bild');next.setAttribute('aria-label','Nächstes Bild');nav.append(prev,counter,next);gallery.append(image,nav);grid.append(gallery,copy);dialog.append(grid);document.body.append(dialog);let active=matches[0],n=0;const picture=()=>{const src=active.images?.[n];if(!/^assets\/images\/[a-zA-Z0-9_./ -]+\.(jpg|jpeg|png|webp)$/i.test(src||'')){image.hidden=true;counter.textContent='';return;}image.hidden=false;image.src=new URL(src,document.baseURI).href;image.alt=active.media?.[src]?.alt||active.title+' · Einrichtungsbeispiel '+(n+1);counter.textContent=(n+1)+' / '+active.images.length;counter.title=active.media?.[src]?.caption||image.alt;};const draw=()=>{heading.textContent=active.title;copy.replaceChildren(create('p',active.capacity),create('p',active.text));const features=create('ul');features.className='ext-room-features';(active.features||[]).forEach(f=>features.append(create('li',f)));const detail=create('a','Apartment im Detail ansehen');detail.href=new URL(active.slug+'.php',document.baseURI).href;copy.append(features,create('p','Einrichtungsbeispiele. Hauszuteilung und Verfügbarkeit werden bei Ihrer Anfrage bestätigt.'),detail);n=0;picture();};chooser.onchange=()=>{active=matches[Number(chooser.value)];draw();};prev.onclick=()=>{n=(n+active.images.length-1)%active.images.length;picture();};next.onclick=()=>{n=(n+1)%active.images.length;picture();};close.onclick=()=>dialog.close();dialog.addEventListener('close',()=>{dialog.remove();a.focus({preventScroll:true});},{once:true});dialog.addEventListener('click',ev=>{if(ev.target===dialog){const r=dialog.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)dialog.close();}});draw();dialog.showModal();close.focus();});
 });
 document.querySelectorAll('[data-accordion-single]').forEach(root=>root.addEventListener('toggle',e=>{if(e.target.tagName==='DETAILS'&&e.target.open)root.querySelectorAll(':scope > details').forEach(d=>{if(d!==e.target)d.open=false;});},true));
 document.querySelectorAll('[data-text-slider]').forEach(root=>{const slides=[...root.querySelectorAll('[data-text-slide]')],controls=root.querySelector('.ext-slider-controls'),status=root.querySelector('[data-text-status]'),pause=root.querySelector('[data-text-pause]');if(slides.length<2)return;let current=0,paused=false,hover=false,focused=false,timer;controls.hidden=false;const show=()=>{slides.forEach((s,i)=>s.hidden=i!==current);status.textContent=(current+1)+' / '+slides.length;};const stop=()=>{clearTimeout(timer);timer=null;};const schedule=()=>{stop();if(root.dataset.auto!=='1'||paused||hover||focused||reduced.matches||document.hidden)return;timer=setTimeout(()=>{current=(current+1)%slides.length;show();schedule();},Math.max(4,Number(root.dataset.seconds)||8)*1000);};root.querySelector('[data-text-prev]').onclick=()=>{current=(current+slides.length-1)%slides.length;show();schedule();};root.querySelector('[data-text-next]').onclick=()=>{current=(current+1)%slides.length;show();schedule();};if(pause)pause.onclick=()=>{paused=!paused;pause.textContent=paused?'Automatik starten':'Automatik pausieren';pause.setAttribute('aria-pressed',String(paused));schedule();};root.onmouseenter=()=>{hover=true;schedule();};root.onmouseleave=()=>{hover=false;schedule();};root.addEventListener('focusin',()=>{focused=true;schedule();});root.addEventListener('focusout',()=>{setTimeout(()=>{focused=root.contains(document.activeElement);schedule();},0);});document.addEventListener('visibilitychange',schedule);reduced.addEventListener('change',schedule);show();schedule();});
 if(!reduced.matches&&'IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>{entries.forEach(({isIntersecting,target})=>{if(!isIntersecting)return;observer.unobserve(target);const end=Number(target.dataset.factNumber);let start;const frame=time=>{start??=time;const p=Math.min(1,(time-start)/1000);target.textContent=new Intl.NumberFormat('de-DE').format(Math.round(end*(1-Math.pow(1-p,3))));if(p<1&&!reduced.matches)requestAnimationFrame(frame);else target.textContent=new Intl.NumberFormat('de-DE').format(end);};requestAnimationFrame(frame);});},{threshold:.25});document.querySelectorAll('[data-fact-number]').forEach(n=>observer.observe(n));}
})();
