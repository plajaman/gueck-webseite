(() => {'use strict';
 // A cloned visual header follows page scrolling; the original semantic table remains intact.
 document.querySelectorAll('.bus-table').forEach(table=>{
  const view=table.closest('.table-scroll'),head=table.tHead;if(!view||!head)return;view.classList.add('bus-schedule-scroll');
  const overlay=document.createElement('div');overlay.className='bus-sticky-head';overlay.hidden=true;overlay.setAttribute('aria-hidden','true');overlay.inert=true;const copy=table.cloneNode(false);copy.removeAttribute('id');copy.append(head.cloneNode(true));copy.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));overlay.append(copy);document.body.append(overlay);let scheduled=false;
  function update(){scheduled=false;const rect=table.getBoundingClientRect(),vr=view.getBoundingClientRect();let top=0;
   for(const node of document.querySelectorAll('.nav-wrap,.header')){const r=node.getBoundingClientRect(),style=getComputedStyle(node);if(['sticky','fixed'].includes(style.position)&&r.top<=1&&r.bottom>0)top=Math.max(top,r.bottom);}
   const hh=head.getBoundingClientRect().height;overlay.hidden=!(rect.top<top&&rect.bottom>top+hh&&vr.right>0&&vr.left<innerWidth);if(overlay.hidden)return;
   const left=Math.max(0,vr.left),right=Math.min(innerWidth,vr.right);Object.assign(overlay.style,{top:top+'px',left:left+'px',width:Math.max(0,right-left)+'px',height:hh+'px'});copy.style.width=rect.width+'px';copy.style.transform='translateX('+(rect.left-left)+'px)';
   [...head.rows[0].cells].forEach((cell,i)=>{const target=copy.tHead.rows[0].cells[i];target.style.width=cell.getBoundingClientRect().width+'px';if(i===0)target.style.left=(left-rect.left)+'px';});
  }
  const schedule=()=>{if(!scheduled){scheduled=true;requestAnimationFrame(update);}};addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);view.addEventListener('scroll',schedule,{passive:true});if(typeof ResizeObserver!=='undefined')new ResizeObserver(schedule).observe(table);schedule();
 });
})();
