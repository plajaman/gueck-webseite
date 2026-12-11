const menu=document.querySelector('.menu-toggle');const nav=document.querySelector('#main-nav');
menu?.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')==='true';menu.setAttribute('aria-expanded',String(!open));menu.setAttribute('aria-label',open?'Menü öffnen':'Menü schließen');nav?.classList.toggle('is-open',!open);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu?.getAttribute('aria-expanded')==='true'){menu.setAttribute('aria-expanded','false');nav?.classList.remove('is-open');menu.focus();}});
document.querySelector('#season-filter')?.addEventListener('change',e=>{document.querySelector('.price-table')?.classList.toggle('is-filtered',e.target.value!=='all');document.querySelectorAll('[data-season]').forEach(el=>{el.hidden=e.target.value!=='all'&&el.dataset.season!==e.target.value;});});
document.querySelector('#room-filter')?.addEventListener('change',e=>{document.querySelectorAll('[data-room]').forEach(el=>{el.hidden=e.target.value!=='all'&&el.dataset.room!==e.target.value;});});
const outbound=document.querySelector('#quote-outbound');const inbound=document.querySelector('#quote-return');
function filterReturns(){if(!outbound||!inbound)return;for(const option of inbound.options){if(!option.value)continue;const valid=!outbound.value||option.value>outbound.value;option.disabled=!valid;option.hidden=!valid;}if(inbound.selectedOptions[0]?.disabled)inbound.value='';}
outbound?.addEventListener('change',filterReturns);filterReturns();
