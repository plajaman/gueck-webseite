/* Einfache Ansicht des Seiteneditors: Seiten links, Blöcke als Kacheln, Formular rechts, Bilderablage unten, Vorschau als eigener Modus. Nur Bedienung, keine Daten- oder Websiteänderung. */
(()=>{'use strict';
 const api=window.GoettenPageEditor;if(!api)return;
 const $=id=>document.getElementById(id),body=document.body,el=api.el,button=api.button,state=api.state,schemas=api.boot.schemas;
 const KEY='gm-editor-ansicht',MEDIA='application/x-gm-media';
 const workspace=document.querySelector('.workspace'),header=document.querySelector('.header-actions');if(!workspace||!header)return;
 const plain=v=>String(v||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
 const imageExt=/\.(jpe?g|png|webp|gif|avif)$/i;
 const url=src=>/^https?:/i.test(src)?src:api.boot.site_url+'/'+String(src).replace(/^\/+/,'');

 /* ---------- Umschalten einfache Ansicht / Profi-Ansicht ---------- */
 const previewButton=button('Vorschau ansehen',()=>openPreview(),true);previewButton.classList.add('sm-preview-button');
 const viewButton=button('',()=>setSimple(!body.classList.contains('simple-mode')));viewButton.classList.add('sm-view-button');
 header.prepend(previewButton);header.append(viewButton);

 /* ---------- Spalte 1: Seiten ---------- */
 const pages=el('nav',{class:'sm-col sm-pages','aria-label':'Seiten'});
 const pageSelect=$('page-select');
 function renderPages(){
  const list=el('div',{class:'sm-page-list'});
  const groups=new Map();
  if(pageSelect)for(const group of pageSelect.querySelectorAll('optgroup')){
   let g=groups.get(group.label);if(!g){g=el('div',{class:'sm-page-group'},[el('span',{class:'sm-page-group-name',text:group.label})]);groups.set(group.label,g);list.append(g);}
   for(const option of group.querySelectorAll('option')){
    const current=option.value===pageSelect.value;
    const b=el('button',{type:'button',class:'sm-page'+(current?' current':''),'aria-current':current?'page':null,text:option.textContent,onclick:()=>{if(current)return;pageSelect.value=option.value;pageSelect.dispatchEvent(new Event('change'));}});if(option.dataset.custom)b.classList.add('custom');b.addEventListener('contextmenu',e=>pageMenu(e,option,current));g.append(b);
   }
  }
  pages.replaceChildren(el('h2',{class:'sm-title',text:'Seiten'}),list,el('div',{class:'sm-page-tools'},[button('+ Neue Seite',()=>newPage(),true)]));
  requestAnimationFrame(()=>list.querySelector('.sm-page.current')?.scrollIntoView({block:'nearest'}));
 }

 /* ---------- Spalte 2: Blöcke ---------- */
 const blocks=el('section',{class:'sm-col sm-blocks','aria-label':'Blöcke dieser Seite'});
 const tiles=el('div',{class:'sm-tiles'});
 const tools=el('div',{class:'sm-block-tools'});
 const addButton=button('+ Neuer Block',()=>document.querySelector('[data-action="add-block"]')?.click(),true);
 const copyButton=button('Kopieren',()=>headerTool('Duplizieren'));
 const upButton=button('↑',()=>{if(state.selected)api.moveBlock(state.selected,-1);});upButton.title='Block nach oben';upButton.setAttribute('aria-label','Block nach oben');
 const downButton=button('↓',()=>{if(state.selected)api.moveBlock(state.selected,1);});downButton.title='Block nach unten';downButton.setAttribute('aria-label','Block nach unten');
 const deleteButton=button('Löschen',()=>headerTool('Entfernen'));deleteButton.classList.add('sm-danger');
 tools.append(addButton,copyButton,upButton,downButton,deleteButton);
 blocks.append(el('h2',{class:'sm-title',text:'Blöcke dieser Seite'}),tiles,el('p',{class:'sm-tip',text:'Tipp: rechte Maustaste für weitere Befehle.'}),tools);
 function headerTool(label){
  const found=[...document.querySelectorAll('#selection-header button')].find(b=>b.textContent.trim()===label||b.textContent.trim().startsWith(label));
  if(found)found.click();else api.boot&&toast(label==='Duplizieren'?'Dieser Block lässt sich nicht kopieren.':'Dieser Block lässt sich hier nicht löschen.');
 }
 function toast(text){const n=$('toast');if(!n)return;n.textContent=text;n.classList.remove('error');n.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>n.hidden=true,4500);}
 function firstImage(value,depth=0){
  if(depth>6||value==null)return '';
  if(typeof value==='string')return imageExt.test(value.trim())&&!/\s/.test(value.trim())?value.trim():'';
  if(Array.isArray(value)){for(const v of value){const f=firstImage(v,depth+1);if(f)return f;}return '';}
  if(typeof value==='object'){if(typeof value.src==='string'&&imageExt.test(value.src))return value.src;for(const [k,v] of Object.entries(value)){if(/design|style|icon|logo/i.test(k))continue;const f=firstImage(v,depth+1);if(f)return f;}}
  return '';
 }
 function snippet(block){const c=block.content||{};for(const k of ['text','body','intro','lead','subheading','description','kicker']){const t=plain(c[k]);if(t)return t.slice(0,90);}return '';}
 function title(block){const c=block.content||{};return plain(c.label||c.heading||c.section_heading||c.title)||schemas[block.type]?.label||'Block';}
 function mainImageField(block){return (schemas[block.type]?.fields||[]).find(f=>f.type==='image');}
 let dragBlock='';
 function renderTiles(){
  const keep=tiles.scrollTop;tiles.replaceChildren();
  state.doc.blocks.forEach((block,i)=>{
   const img=firstImage(block.content),selected=block.id===state.selected;
   const thumb=el('span',{class:'sm-thumb'+(img?'':' empty'),'aria-hidden':'true'});
   if(img)thumb.append(el('img',{src:url(img),alt:'',loading:'lazy'}));else thumb.textContent=(schemas[block.type]?.label||'Block').slice(0,1);
   const text=el('span',{class:'sm-tile-text'},[el('strong',{text:title(block)}),el('small',{text:(schemas[block.type]?.label||'Block')+(block.enabled?'':' · ausgeblendet')})]);
   const sn=snippet(block);if(sn)text.append(el('em',{text:sn}));
   const tile=el('button',{type:'button',class:'sm-tile'+(selected?' selected':'')+(block.enabled?'':' hidden-block'),draggable:'true','aria-current':selected?'true':null,title:'Klicken zum Bearbeiten · Ziehen zum Verschieben',onclick:()=>{api.previewSelect(block.id,false,false);}},[el('span',{class:'sm-num',text:String(i+1)}),thumb,text]);
   tile.addEventListener('contextmenu',e=>blockMenu(e,block));
   tile.addEventListener('dragstart',e=>{dragBlock=block.id;e.dataTransfer.setData('text/plain',block.id);e.dataTransfer.effectAllowed='move';});
   tile.addEventListener('dragend',()=>{dragBlock='';tiles.querySelectorAll('.drop').forEach(n=>n.classList.remove('drop'));});
   tile.addEventListener('dragover',e=>{if(dragBlock||e.dataTransfer.types.includes(MEDIA)){e.preventDefault();tile.classList.add('drop');}});
   tile.addEventListener('dragleave',()=>tile.classList.remove('drop'));
   tile.addEventListener('drop',e=>{e.preventDefault();tile.classList.remove('drop');
    const media=e.dataTransfer.getData(MEDIA);
    if(media){dropImageOnBlock(block,JSON.parse(media));return;}
    const from=state.doc.blocks.findIndex(b=>b.id===dragBlock),to=state.doc.blocks.findIndex(b=>b.id===block.id);dragBlock='';
    if(from<0||from===to)return;const [moving]=state.doc.blocks.splice(from,1);state.doc.blocks.splice(to,0,moving);api.changed();api.renderList();api.renderEditor();});
   tiles.append(tile);
  });
  tiles.scrollTop=keep;
  const index=state.doc.blocks.findIndex(b=>b.id===state.selected);
  upButton.disabled=index<=0;downButton.disabled=index<0||index>=state.doc.blocks.length-1;copyButton.disabled=deleteButton.disabled=index<0;
  const current=tiles.querySelector('.sm-tile.selected');if(current){const r=current.getBoundingClientRect(),p=tiles.getBoundingClientRect();if(r.top<p.top||r.bottom>p.bottom)current.scrollIntoView({block:'nearest'});}
 }
 function dropImageOnBlock(block,item){
  const field=mainImageField(block);
  if(!field){api.previewSelect(block.id,false,false);toast('Dieser Block hat kein Hauptbild. Bitte das Bild rechts auf das gewünschte Bildfeld ziehen.');return;}
  block.content[field.key]={src:item.src,alt:item.alt||'',title:item.title||'',caption:item.caption||''};
  if(state.selected!==block.id)api.previewSelect(block.id,false,false);
  api.changed();api.renderEditor();toast('Bild übernommen: '+(item.name||item.src));
 }

 /* ---------- Bilderablage ---------- */
 const shelf=el('section',{class:'sm-shelf','aria-label':'Bilderablage'});
 const shelfFolders=el('div',{class:'sm-shelf-folders'}),shelfGrid=el('div',{class:'sm-shelf-grid'}),shelfSearch=el('input',{type:'search',placeholder:'Bild suchen …','aria-label':'Bild suchen'});
 const shelfToggle=button('Bilderablage',()=>{body.classList.toggle('sm-shelf-closed');localStorage.setItem(KEY+'-ablage',body.classList.contains('sm-shelf-closed')?'zu':'auf');shelfToggle.setAttribute('aria-expanded',String(!body.classList.contains('sm-shelf-closed')));});
 shelfToggle.classList.add('sm-shelf-toggle');
 const upload=button('Bilder hochladen & verwalten',()=>api.openMedia());
 shelf.append(el('div',{class:'sm-shelf-head'},[shelfToggle,shelfSearch,el('span',{class:'sm-shelf-hint',text:'Bild auf einen Block oder ein Bildfeld ziehen.'}),upload]),el('div',{class:'sm-shelf-body'},[shelfFolders,shelfGrid]));
 const media={items:[],folders:[],folder:'*',loaded:false,loading:false};
 async function loadMedia(force=false){
  if(media.loading||(media.loaded&&!force))return;media.loading=true;
  if(!media.loaded)shelfGrid.replaceChildren(el('p',{class:'sm-muted',text:'Bilder werden geladen …'}));
  try{
   if(state.mediaLoaded&&!force){media.items=state.media;media.folders=state.folders;}
   else{const r=await fetch(api.apiBase+'&action=media',{credentials:'same-origin',cache:'no-store'});const d=await r.json();if(!r.ok||!d.ok)throw new Error(d.error||'Bilder konnten nicht geladen werden.');media.items=d.items||[];media.folders=d.folders||[];}
   media.loaded=true;renderShelf();
  }catch(e){shelfGrid.replaceChildren(el('p',{class:'sm-muted',text:e.message||'Bilder konnten nicht geladen werden.'}));}
  finally{media.loading=false;}
 }
 function renderShelf(){
  const counts={};for(const x of media.items)counts[x.folder||'']=(counts[x.folder||'']||0)+1;
  const entries=[['*','Alle Bilder',media.items.length,0]];
  const walk=(parent,depth)=>{for(const f of media.folders.filter(x=>(x.parent||'')===parent)){entries.push([f.id,f.name,counts[f.id]||0,depth]);walk(f.id,depth+1);}};walk('',0);
  if(counts['']&&media.folders.length)entries.push(['','Ohne Ordner',counts[''],0]);
  shelfFolders.replaceChildren(...entries.map(([id,name,count,depth])=>el('button',{type:'button',class:'sm-folder'+(media.folder===id?' current':''),style:'padding-left:'+(10+depth*14)+'px',onclick:()=>{media.folder=id;renderShelf();}},[el('span',{text:name}),el('small',{text:String(count)})])));
  const q=shelfSearch.value.trim().toLocaleLowerCase('de');
  const items=media.items.filter(x=>(media.folder==='*'||(x.folder||'')===media.folder)&&(!q||[x.name,x.alt,x.title,x.src].join(' ').toLocaleLowerCase('de').includes(q)));
  shelfGrid.replaceChildren();
  for(const item of items.slice(0,240)){
   const card=el('figure',{class:'sm-shelf-item',draggable:'true',title:(item.name||item.src)+(item.width?' · '+item.width+' × '+item.height+' Pixel':'')},[el('img',{src:url(item.src),alt:item.alt||'',loading:'lazy'}),el('figcaption',{text:item.name||item.src.split('/').pop()})]);
   card.addEventListener('dragstart',e=>{e.dataTransfer.setData(MEDIA,JSON.stringify({src:item.src,alt:item.alt||'',title:item.title||'',caption:item.caption||'',name:item.name||''}));e.dataTransfer.setData('text/plain',item.src);e.dataTransfer.effectAllowed='copy';body.classList.add('sm-dragging-image');});
   card.addEventListener('dragend',()=>body.classList.remove('sm-dragging-image'));
   shelfGrid.append(card);
  }
  if(!items.length)shelfGrid.append(el('p',{class:'sm-muted',text:'Keine Bilder in diesem Ordner.'}));
  else if(items.length>240)shelfGrid.append(el('p',{class:'sm-muted',text:'Weitere '+(items.length-240)+' Bilder: bitte suchen oder einen Ordner wählen.'}));
 }
 shelfSearch.addEventListener('input',()=>renderShelf());
 $('media-dialog')?.addEventListener('close',()=>{if(state.mediaLoaded){media.items=state.media;media.folders=state.folders;media.loaded=true;renderShelf();}});

 /* ---------- Vorschau als eigener Modus ---------- */
 const previewBar=el('div',{class:'sm-preview-bar'},[el('strong',{text:'Vorschau'}),el('span',{class:'sm-muted',text:'So sieht die Seite mit Ihrem Entwurf aus.'}),button('Zurück zum Bearbeiten',()=>closePreview(),true)]);
 document.querySelector('.preview-pane')?.prepend(previewBar);
 function openPreview(){
  body.classList.add('sm-preview-open');api.refreshPreview();
  const frame=$('page-preview'),id=state.selected;
  frame?.addEventListener('load',()=>{api.sizePreview();if(id)setTimeout(()=>api.previewSelect(id,false,true),150);},{once:true});
  requestAnimationFrame(()=>api.sizePreview());
 }
 function closePreview(){body.classList.remove('sm-preview-open');requestAnimationFrame(()=>api.sizePreview());}
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&body.classList.contains('sm-preview-open')&&!document.querySelector('dialog[open]'))closePreview();});



 /* ---------- Formular rechts: nur das Wichtigste ---------- */
 const editorRoot=$('block-editor'),editorPane=document.querySelector('.editor-workspace');
 const formHead=el('div',{class:'sm-form-head'}),formTitle=el('strong'),formType=el('small');
 const moreButton=button('Weitere Einstellungen',()=>setAdvanced(!advanced));moreButton.classList.add('sm-more');
 const okButton=button('OK',async()=>{try{await api.flush();toast('Gespeichert.');}catch(e){toast(e.message||'Nicht gespeichert.');}},true);okButton.title='Änderungen sichern';
 const lookButton=button('Vorschau',()=>openPreview());lookButton.title='Seite in der Vorschau ansehen';
 const headSlot=el('div',{class:'sm-head-slot'}),layoutSlot=el('div',{class:'sm-layout-slot'});
 formHead.append(el('div',{class:'sm-head-row'},[el('div',{class:'sm-form-title'},[formType,formTitle]),el('div',{class:'sm-head-actions'},[okButton,lookButton,moreButton])]),headSlot,layoutSlot);
 editorPane?.prepend(formHead);
 let advanced=false,markQueued=false;
 const BASIC_KINDS=['html','image','list','textarea'],BASIC_KEYS=['heading','section_heading','title','question','answer','label','url','text','caption','button_label','button_url','link_label','link_url','name','quote','author'];
 function markBasic(){
  markQueued=false;if(!editorRoot)return;
  const block=state.doc.blocks.find(b=>b.id===state.selected);
  formTitle.textContent=block?title(block):'';formType.textContent=block?(schemas[block.type]?.label||'')+(block.enabled?'':' · ausgeblendet'):'';
  const hasMain=!!editorRoot.querySelector(':scope > [data-editor-zone="content"] > .editor-field-group[data-editor-path="content/heading"]');
  let count=0;const LAYOUT_KEYS=['image_side','side','columns','variant'];
  for(const g of editorRoot.querySelectorAll('.editor-field-group')){
   const path=g.dataset.editorPath||'',parts=path.split('/'),key=parts[parts.length-1],kind=g.dataset.editorKind||'';
   const inDesign=parts.some(x=>/options|design|look|gradient|style/.test(x));
   const ok=!inDesign&&!(hasMain&&parts.length===2&&/^section_/.test(key))&&(kind==='html'||kind==='list'||(kind==='image'&&!/mobile/.test(key))||((kind==='text'||kind==='textarea'||kind==='url')&&BASIC_KEYS.includes(key)));
   g.toggleAttribute('data-sm-basic',ok||(kind==='select'&&parts.length===2&&LAYOUT_KEYS.includes(key)));if(ok&&parts.length===2)count++;
  }
  editorRoot.classList.toggle('sm-basic-empty',count===0);
  // Überschrift und Aufteilung nach oben in den Kopf, Bild links neben den Text
  const top=[...editorRoot.querySelectorAll(':scope > [data-editor-zone="content"] > .editor-field-group')];
  const heading=!advanced&&count?['heading','title','section_heading'].map(k=>top.find(g=>g.dataset.editorPath==='content/'+k)).find(Boolean):null;
  const layouts=!advanced&&count?top.filter(g=>g.dataset.editorKind==='select'&&LAYOUT_KEYS.includes(g.dataset.editorPath.split('/')[1])):[];
  headSlot.replaceChildren(...(heading?[heading]:[]));layoutSlot.replaceChildren(...layouts);
  for(const g of layouts){const span=g.querySelector('label > span');if(span)span.textContent='Aufteilung · '+span.textContent;}
  const panel=editorRoot.querySelector(':scope > [data-editor-zone="content"]');
  if(panel)panel.classList.toggle('sm-has-image',top.some(g=>g.dataset.editorKind==='image'&&g.hasAttribute('data-sm-basic')));
 }
 function queueMark(){if(!markQueued){markQueued=true;requestAnimationFrame(markBasic);}}
 if(editorRoot)new MutationObserver(queueMark).observe(editorRoot,{childList:true});
 function setAdvanced(on){
  advanced=on;body.classList.toggle('sm-advanced',on);moreButton.textContent=on?'Zurück zur einfachen Ansicht':'Weitere Einstellungen';
  if(!on)tab('content');else tab('all');api.renderEditor();queueMark();
 }

 /* ---------- Rechtsklick-Menü ---------- */
 let openMenu=null;
 function closeMenu(){openMenu?.remove();openMenu=null;}
 function showMenu(e,entries){
  e.preventDefault();closeMenu();
  const box=el('div',{class:'sm-menu',role:'menu'});
  for(const entry of entries){
   if(entry==='-'){box.append(el('hr'));continue;}
   const b=el('button',{type:'button',role:'menuitem',class:entry.danger?'sm-danger':'',text:entry.label,onclick:()=>{closeMenu();entry.run();}});if(entry.disabled)b.disabled=true;box.append(b);
  }
  document.body.append(box);openMenu=box;
  const r=box.getBoundingClientRect();box.style.left=Math.min(e.clientX,innerWidth-r.width-8)+'px';box.style.top=Math.min(e.clientY,innerHeight-r.height-8)+'px';
  box.querySelector('button:not([disabled])')?.focus();
 }
 document.addEventListener('mousedown',e=>{if(openMenu&&!openMenu.contains(e.target))closeMenu();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu();});
 window.addEventListener('blur',closeMenu);window.addEventListener('resize',closeMenu);
 function tab(view){document.querySelector('[data-editor-view="'+view+'"][role="tab"]')?.click();}
 function blockMenu(e,block){
  if(state.selected!==block.id)api.previewSelect(block.id,false,false);
  const i=state.doc.blocks.indexOf(block),original=block.type==='original';
  showMenu(e,[
   {label:'Bearbeiten',run:()=>setAdvanced(false)},
   {label:'Eigenschaften (Gestaltung)',run:()=>{setAdvanced(true);tab('design');}},
   {label:'Alle Einstellungen',run:()=>setAdvanced(true)},
   '-',
   {label:'Neuer Block darunter …',run:()=>document.querySelector('[data-action="add-block"]')?.click()},
   {label:'Kopieren',disabled:original,run:()=>headerTool('Duplizieren')},
   {label:block.enabled?'Ausblenden':'Wieder anzeigen',run:()=>{block.enabled=!block.enabled;api.changed();api.renderEditor();toast(block.enabled?'Block wird wieder angezeigt.':'Block ist ausgeblendet. Er bleibt gespeichert.');}},
   {label:'Nach oben',disabled:i<=0,run:()=>api.moveBlock(block.id,-1)},
   {label:'Nach unten',disabled:i>=state.doc.blocks.length-1,run:()=>api.moveBlock(block.id,1)},
   '-',
   {label:'In der Vorschau ansehen',run:()=>openPreview()},
   {label:'Löschen',danger:true,disabled:original,run:()=>headerTool('Entfernen')}
  ]);
 }
 function pageMenu(e,option,current){
  const open=()=>{if(!current){pageSelect.value=option.value;pageSelect.dispatchEvent(new Event('change'));}};
  const custom=!!option.dataset.custom;
  const entries=current?[
   {label:'Vorschau ansehen',run:()=>openPreview()},
   {label:'Eigenschaften (Titel, Adresse & Suchmaschine)',run:()=>document.querySelector('[data-action="open-seo"]')?.click()},
   {label:'Versionen & Wiederherstellen',run:()=>document.querySelector('[data-action="open-versions"]')?.click()},
   '-',
   {label:'Neuer Block …',run:()=>document.querySelector('[data-action="add-block"]')?.click()}
  ]:[{label:'Öffnen',run:open}];
  entries.push('-',{label:'Neue Seite …',run:()=>newPage()});
  if(custom)entries.push({label:'Umbenennen …',run:()=>renamePage(option)},{label:'Aus der Liste nehmen',danger:true,run:()=>removePage(option,current)});
  showMenu(e,entries);
 }


 /* ---------- Eigene Seiten ---------- */
 async function post(action,data){const r=await fetch(api.apiBase,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({...data,action,csrf_token:api.boot.csrf})});let d;try{d=await r.json();}catch{throw new Error('Bitte die Anmeldung prüfen.');}if(!r.ok||!d.ok)throw new Error(d.error||'Die Aktion konnte nicht abgeschlossen werden.');return d;}
 function askName(heading,help,value,ok){
  const input=el('input',{type:'text',maxlength:'80',value:value||'',placeholder:'z. B. Wanderwochen im Frühling'}),error=el('p',{class:'sm-error',role:'alert',hidden:true});
  const dialog=el('dialog',{class:'sm-dialog'});
  const submit=async()=>{error.hidden=true;try{await ok(input.value.trim());dialog.close();}catch(e){error.textContent=e.message;error.hidden=false;}};
  input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();submit();}});
  dialog.append(el('h2',{text:heading}),el('p',{class:'sm-muted',text:help}),el('label',{class:'field'},[el('span',{text:'Name der Seite'}),input]),error,el('div',{class:'actions'},[button('Abbrechen',()=>dialog.close()),button('OK',submit,true)]));
  dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);dialog.showModal();input.focus();input.select();
 }
 async function go(id){try{await api.flush();}catch{}location.href='pages.php?page='+encodeURIComponent(id);}
 function newPage(){askName('Neue Seite anlegen','Die Seite startet mit Titelbild und Textblock. Sie bleibt unsichtbar, bis Sie sie veröffentlichen. Vorher unter Rechtsklick → Eigenschaften eine kurze Beschreibung für Google eintragen. Ins Menü nehmen Sie sie unter „Navigation & Website-Design“ in der Verwaltung.','',async name=>{const d=await post('page_create',{label:name});go(d.page.id);});}
 function renamePage(option){askName('Seite umbenennen','Der Name gilt im Webeditor. Titel und Adresse für Google ändern Sie unter Eigenschaften.',option.textContent,async name=>{await post('page_rename',{id:option.value,label:name});option.textContent=name;renderPages();toast('Seite umbenannt.');});}
 async function removePage(option,current){
  if(!await api.confirmAction('Seite aus der Liste nehmen?','„'+option.textContent+'“ verschwindet aus dem Webeditor und von der Website. Entwurf und Versionen bleiben in der Verwaltung gesichert.','Aus der Liste nehmen'))return;
  try{await post('page_remove',{id:option.value});if(current)go('home');else{option.remove();renderPages();toast('Seite aus der Liste genommen.');}}catch(e){toast(e.message);}
 }

 /* ---------- Einbau ---------- */
 workspace.prepend(pages,blocks);workspace.append(shelf);
 function setSimple(on){
  body.classList.toggle('simple-mode',on);localStorage.setItem(KEY,on?'einfach':'profi');
  viewButton.textContent=on?'Profi-Ansicht':'Einfache Ansicht';
  viewButton.title=on?'Bisherige Ansicht mit Vorschau daneben':'Seiten, Blöcke und Formular nebeneinander, Vorschau per Knopf';
  const tools=document.querySelector('.workbench-menu'),controls=document.querySelector('.workbench-controls');
  if(tools&&controls){if(on)header.insertBefore(tools,viewButton);else controls.append(tools);}
  const images=document.querySelector('a.button[href="pages_images.php"]'),menuBox=tools?.querySelector('.workbench-menu-content');
  if(images&&menuBox){if(on)menuBox.prepend(images);else header.insertBefore(images,$('save-button'));}
  if(on){setAdvanced(false);renderPages();renderTiles();loadMedia();}
  else closePreview();
  api.renderEditor();
  requestAnimationFrame(()=>api.sizePreview());
 }
 window.addEventListener('goetten-editor-list',()=>{if(body.classList.contains('simple-mode')){renderTiles();queueMark();}});
 if(localStorage.getItem(KEY+'-ablage')==='zu')body.classList.add('sm-shelf-closed');
 shelfToggle.setAttribute('aria-expanded',String(!body.classList.contains('sm-shelf-closed')));
 setSimple(localStorage.getItem(KEY)!=='profi');
})();
