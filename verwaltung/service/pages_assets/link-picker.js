(()=>{'use strict';let cached=null;
 window.GoettenLinkPicker={attach(wrapper,input,apply){
  if(wrapper.dataset.linkPicker)return;wrapper.dataset.linkPicker='1';
  const choose=document.createElement('button');choose.type='button';choose.className='button compact link-target-button';choose.textContent='Seite / Absatz auswählen';choose.addEventListener('click',async e=>{
   e.preventDefault();e.stopPropagation();const api=window.GoettenPageEditor;if(!api)return;
   const d=api.el('dialog',{class:'link-target-dialog','aria-label':'Linkziel auswählen'}),page=api.el('select',{'aria-label':'Zielseite'}),section=api.el('select',{'aria-label':'Zielabsatz'}),message=api.el('p',{class:'field-help'}),target=api.el('output',{class:'link-target-path'}),accept=api.button('Linkziel übernehmen',()=>{input.value=target.textContent;apply(input.value);d.close();},true);
   d.append(api.el('div',{class:'dialog-heading'},[api.el('h2',{text:'Seite → Absatz'}),api.button('Schließen',()=>d.close())]),api.el('label',{class:'field'},[api.el('span',{text:'Seite'}),page]),api.el('label',{class:'field'},[api.el('span',{text:'Absatz / Abschnitt'}),section]),message,target,accept);document.body.append(d);d.addEventListener('close',()=>{d.remove();choose.focus();},{once:true});d.showModal();accept.disabled=true;message.textContent='Seiten werden geladen …';
   try{if(!cached){const r=await fetch(api.apiBase+'&action=link_targets',{credentials:'same-origin',cache:'no-store'}),data=await r.json();if(!r.ok||!data.ok)throw Error(data.error||'Bitte die Anmeldung prüfen.');cached=data.items;}
    const currentId=api.boot.page_id||api.state.doc.id,pages=cached.map(p=>({...p,sections:[...p.sections]})),current=pages.find(p=>p.id===currentId);
    if(current)current.sections=api.state.doc.blocks.filter(b=>b.enabled&&!['popup','guest_voices'].includes(b.type)).map((b,i)=>({id:b.id,anchor:'cms-'+b.id,label:(b.content?.heading||b.content?.title||'Abschnitt '+(i+1)).replace(/<[^>]*>/g,'').slice(0,110)}));
    for(const p of pages)page.append(api.el('option',{value:p.id,text:p.label}));
    const path=input.value.split('#')[0].split('?')[0],found=pages.find(p=>p.file===path);page.value=found?.id||(input.value.startsWith('#')?currentId:pages[0]?.id);
    const show=()=>{const p=pages.find(p=>p.id===page.value);section.replaceChildren(api.el('option',{value:'',text:'Seitenanfang'}));for(const s of p?.sections||[])section.append(api.el('option',{value:s.anchor,text:s.label}));message.textContent=p?.id===currentId?'Abschnitte des aktuellen Entwurfs. Neue Abschnitte müssen vor Nutzung des Links veröffentlicht werden.':'Abschnitte des veröffentlichten Seitenstands.';update();};
    const update=()=>{const p=pages.find(p=>p.id===page.value);target.textContent=(p?.file||'')+(section.value?'#'+section.value:'');accept.disabled=!p;};
    page.onchange=show;section.onchange=update;show();const anchor=input.value.split('#')[1];if(anchor&&[...section.options].some(o=>o.value===anchor)){section.value=anchor;update();}
   }catch(error){message.textContent=error.message;}
  });wrapper.append(choose);
 }};
})();
