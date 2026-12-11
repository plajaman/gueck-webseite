(()=>{'use strict';
 const media=matchMedia('all'); // v19 (29.11.): Footer auf allen Bildschirmgrößen zum Aufklappen
 const sections=Array.from(document.querySelectorAll('[data-footer-column]')).map(section=>({button:section.querySelector('.footer-toggle'),panel:section.querySelector('.footer-links'),open:false}));
 function render(item){item.button.disabled=!media.matches;item.panel.hidden=media.matches&&!item.open;if(media.matches)item.button.setAttribute('aria-expanded',String(item.open));else item.button.removeAttribute('aria-expanded');}
 sections.forEach(item=>{item.button.addEventListener('click',()=>{if(!media.matches)return;item.open=!item.open;render(item);});render(item);});
 const update=()=>sections.forEach(render);if(media.addEventListener)media.addEventListener('change',update);else media.addListener(update);
})();
