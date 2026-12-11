/* GoettenMar page editor. All libraries and media are hosted locally. */
(() => {
 'use strict';
 const bootstrapNode=document.getElementById('pages-bootstrap');if(!bootstrapNode)return;
 const boot=JSON.parse(bootstrapNode.textContent), schemas=boot.schemas;const pageId=boot.page_id||boot.draft.doc.id||'home',pageLabel=boot.page_entry?.label||'Startseite',apiBase='pages_api.php?page='+encodeURIComponent(pageId);
 const state={doc:boot.draft.doc,revision:boot.draft.revision,dirty:false,generation:0,selected:boot.draft.doc.blocks[0]?.id,media:[],videos:[],mediaKind:'image',mediaBusy:false,mediaChecked:new Set(),folders:[],mediaFolder:'*',mediaLoaded:false,mediaSelected:null,mediaChoose:null,conflict:false};
 const $=id=>document.getElementById(id), clone=value=>JSON.parse(JSON.stringify(value));
 let editorTab='content',editorRenderedId=null,sidebarSelectionId=null,editorLocationId=null,editorArea='Inhalt',editorAnchors=[],editorScrollFrame=0,editorFocusHold=0;
 let timer,inflight=null,toastTimer,richEditor=null,richContext=null,richLoading=false;const inlineEditors=[];
 function el(tag,attrs={},children=[]){const n=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(k==='class')n.className=v;else if(k==='text')n.textContent=v;else if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else if(v!==null&&v!==undefined)n.setAttribute(k,String(v));}for(const child of [].concat(children))if(child)n.append(typeof child==='string'?document.createTextNode(child):child);return n;}
 function button(label,fn,primary=false){return el('button',{type:'button',class:'button compact'+(primary?' primary':''),text:label,onclick:fn});}
 function status(message){$('status-label').textContent=message;}
 function toast(message,error=false){const n=$('toast');n.textContent=message;n.classList.toggle('error',error);n.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.hidden=true,error?12000:5500);}
 function openDialog(id){const d=$(id);if(!d.open)d.showModal();}
 function closeDialog(id){$(id).close();}
 function fail(error){status(state.dirty?'Entwurf noch nicht gesichert':'Aktion nicht abgeschlossen');toast(error.message||'Die Aktion konnte nicht abgeschlossen werden.',true);}
 async function api(action,payload=null){const response=await fetch(apiBase+(payload?'':'&action='+encodeURIComponent(action)),payload?{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({...payload,action,csrf_token:boot.csrf})}:{credentials:'same-origin',cache:'no-store'});let data;try{data=await response.json();}catch{throw new Error('Bitte die Anmeldung prüfen. Diese Ansicht konnte nicht gelesen werden. Ungesicherte Änderungen bleiben hier erhalten.');}if(!response.ok||!data.ok){if(response.status===409){state.conflict=true;clearTimeout(timer);}throw new Error(data.error||'Die Aktion konnte nicht abgeschlossen werden.');}return data;}
 function changed(){window.dispatchEvent(new CustomEvent('goetten-editor-change'));state.dirty=true;state.generation++;renderList();status('Ungesicherte Änderungen');clearTimeout(timer);if(!state.conflict)timer=setTimeout(()=>save(true).catch(fail),1800);}
 const previewFrame=$('page-preview');
 const previewMode=$('preview-edit-mode');
 let directPreview=true;
 let previewScroll=null;
 function previewUrl(){return 'pages_preview.php?page='+encodeURIComponent(pageId)+'&view=draft&v='+state.revision;}
 function refreshPreview(effectBlockId=null){
  try{previewScroll=[previewFrame.contentWindow.scrollX,previewFrame.contentWindow.scrollY];}catch{previewScroll=null;}
  const url=previewUrl();
  const effect=effectBlockId?'&effect_block='+encodeURIComponent(effectBlockId):'';
  previewFrame.src=url+effect+'&t='+Date.now();
  $('preview-new-tab').href=url;
 }
 function previewSelect(id,scrollToEditor=false,revealPreview=false){
  if(!state.doc.blocks.some(block=>block.id===id))return;
  if(state.selected!==id){window.GoettenDecorationEditor?.stopArranging();state.selected=id;render();$('selection-header').closest('.editor-workspace').scrollTop=0;const row=$('section-list').querySelector('.section-item.selected'),sidebar=row?.closest('.section-sidebar');if(row&&sidebar){const r=row.getBoundingClientRect(),p=sidebar.getBoundingClientRect();if(r.top<p.top||r.bottom>p.bottom)sidebar.scrollTop+=r.top-p.top-16;}}
  if(scrollToEditor)$('selection-header').scrollIntoView({block:'nearest'});
  const doc=previewFrame.contentDocument;
  if(doc){
   doc.querySelector('[data-cms-preview-selected]')?.removeAttribute('data-cms-preview-selected');
   const node=doc.querySelector('[data-cms-editor-block="'+CSS.escape(id)+'"]')||doc.getElementById('cms-'+id);
   node?.setAttribute('data-cms-preview-selected','');
   if(revealPreview&&node){
    const frameWindow=previewFrame.contentWindow;
    const offset=parseFloat(frameWindow.getComputedStyle(node).scrollMarginTop)||0;
    frameWindow.scrollTo({top:Math.max(0,frameWindow.scrollY+node.getBoundingClientRect().top-offset)});
   }
  }
 }
 function bindPreview(){
  const doc=previewFrame.contentDocument;
  if(!doc?.body||doc.body.dataset.cmsDirectEditing)return;
  doc.body.dataset.cmsDirectEditing='1';
  const style=doc.createElement('style');
  style.textContent='[data-cms-preview-selected]{outline:3px solid #0f4c81;outline-offset:-3px}.cms-direct-preview [data-cms-edit-path]{cursor:pointer}.cms-direct-preview [data-cms-edit-path]:hover{outline:2px dashed #e97451;outline-offset:2px}.cms-direct-preview .cms-decoration{pointer-events:auto;cursor:pointer}.cms-direct-preview [data-cms-editor-block],.cms-direct-preview [id^="cms-"]{cursor:pointer}';
  doc.head.append(style);
  doc.body.classList.toggle('cms-direct-preview',directPreview);
  doc.addEventListener('click',event=>{
   if(!directPreview||event.button!==0||event.target.closest('[data-cms-decoration-tools],[data-cms-layout-tools]')||doc.getSelection()?.toString())return;
   const decoration=event.target.closest('[data-decoration-id]');
   let id=decoration?.dataset.cmsBlockId||'';for(let node=event.target;!id&&node&&node!==doc.body;node=node.parentElement){const candidate=node.dataset?.cmsEditorBlock||(node.id?.startsWith('cms-')?node.id.slice(4):'');if(candidate&&state.doc.blocks.some(item=>item.id===candidate))id=candidate;}
   if(!id||!state.doc.blocks.some(item=>item.id===id)){if(event.target.closest('header,footer,nav')&&event.target.closest('a,button,summary')){event.preventDefault();event.stopPropagation();toast('Navigation und Footer bearbeiten Sie über „Navigation, Footer & Website-Design“. Zum Bedienen der Vorschau „Direkt bearbeiten“ ausschalten.');}return;}
   if(event.target.closest('[data-popup-open],.cms-popup-dismiss')){previewSelect(id,false);return;}
   event.preventDefault();event.stopPropagation();
   previewSelect(id,false);
   if(decoration){window.GoettenDecorationEditor?.selectInPreview(decoration);const quick=$('block-editor').querySelector('.deco-quick-edit');if(quick)revealEditorNode(quick,'Freies Element · '+(decoration.textContent.trim()||'Icon'));return;}
   const field=event.target.closest('[data-cms-edit-path]');
   if(field)editPreviewField(field.dataset.cmsEditPath,field.dataset.cmsEditKind);
   else if(selected()?.type==='hero'&&!event.target.closest('a,button,form,input,select'))editPreviewField('content/image','image');
   else {setEditorTab('content');const first=editorAnchors.find(a=>a.node.closest('[data-editor-zone]')?.dataset.editorZone==='content');if(first)revealEditorNode(first.node,first.label);}
  },true);
  if(previewScroll){previewFrame.contentWindow.scrollTo(...previewScroll);previewScroll=null;}
  if(state.selected)previewSelect(state.selected);
  const frameWindow=previewFrame.contentWindow;
  const effectBlockId=new URLSearchParams(frameWindow.location.search).get('effect_block');
  if(!effectBlockId)return;
  const node=doc.querySelector('[data-cms-editor-block="'+CSS.escape(effectBlockId)+'"]')||doc.getElementById('cms-'+effectBlockId);
  if(!node){toast('Der Abschnitt wird in der Vorschau nicht angezeigt.',true);return;}
  const effects=frameWindow.GoettenPageEffects;
  if(!effects){toast('Die Animationsdatei der Website fehlt. Bitte das Website-Update prüfen.',true);return;}
  const result=effects.replay(node);
  if(result==='reduced')toast('Im Browser oder Betriebssystem ist „Bewegung reduzieren“ aktiv.');
  if(result==='disabled')toast('Die Animation ist für diese Vorschaugröße deaktiviert.');
  if(result==='empty')toast('Für diesen Abschnitt ist keine Animation eingestellt.');
 }
 previewFrame.addEventListener('load',bindPreview);
 previewMode.addEventListener('click',()=>{
  directPreview=!directPreview;
  previewMode.setAttribute('aria-pressed',String(directPreview));
  previewFrame.contentDocument?.body?.classList.toggle('cms-direct-preview',directPreview);
  $('preview-editor-note').textContent=directPreview?'Text, Bild oder Button anklicken und direkt bearbeiten. Zum Ausprobieren „Direkt bearbeiten“ ausschalten.':'Vorschau bedienen. Links und aufklappbare Inhalte reagieren wie auf der Website.';
  if(!directPreview)window.GoettenDecorationEditor?.stopArranging();
 });
 bindPreview();
 async function save(autosave=false){clearTimeout(timer);if(inflight){await inflight;if(state.dirty)return save(autosave);return;}if(!state.dirty){if(!autosave)toast('Der Entwurf ist bereits gesichert.');return;}if(state.conflict)throw new Error('Ein anderer Seitenstand wurde gespeichert. Bitte Ihre Fassung über „Entwurf als Datei sichern“ lokal sichern und den aktuellen Stand neu laden.');
  const generation=state.generation,doc=clone(state.doc);status('Entwurf wird gesichert …');
  inflight=api('save',{doc,revision:state.revision,autosave}).then(data=>{state.revision=data.draft.revision;window.dispatchEvent(new CustomEvent('goetten-draft-status',{detail:{draftRevision:state.revision}}));if(state.generation===generation){state.dirty=false;status('Entwurf gesichert · '+new Date().toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}));$('preview-new-tab').href=previewUrl();}else status('Weitere Änderungen werden gesichert …');if(!autosave)toast('Entwurf gespeichert. Die öffentliche Ansicht bleibt unverändert.');}).finally(()=>{inflight=null;});
  await inflight;if(state.dirty&&!state.conflict){clearTimeout(timer);timer=setTimeout(()=>save(true).catch(fail),1200);}
 }
 async function flush(){do{await save(true);}while(state.dirty||inflight);}
 function confirmAction(title,message,label='Bestätigen'){return new Promise(resolve=>{const d=$('confirm-dialog');$('confirm-title').textContent=title;$('confirm-message').textContent=message;$('confirm-accept').textContent=label;const finish=value=>{d.close();$('confirm-accept').onclick=null;$('confirm-cancel').onclick=null;d.removeEventListener('cancel',cancel);resolve(value);};const cancel=event=>{event.preventDefault();finish(false);};$('confirm-accept').onclick=()=>finish(true);$('confirm-cancel').onclick=()=>finish(false);d.addEventListener('cancel',cancel);d.showModal();});}
 function selected(){return state.doc.blocks.find(b=>b.id===state.selected);}
 function headingLevels(block){const tags=new Set();if(block.type==='original'){for(const f of block.content.fields||[])if(/^h[1-4]$/.test(f.tag)){const t=f.appearance?.heading_tag;tags.add((!t||t==='auto'?f.tag:t).toUpperCase());}}else if(block.content.heading){const t=block.settings?.heading_tag;tags.add((!t||t==='auto'?(block.type==='hero'?'h1':'h2'):t).toUpperCase());}if(block.content.section_heading)tags.add('H2');for(const m of (block.content.body||'').matchAll(/<h([1-4])\b/gi))tags.add('H'+m[1]);return tags.size?' · '+[...tags].join(', '):'';}
 function blockName(block){return block.content.label||block.content.heading||block.content.section_heading||schemas[block.type].label;}
 function textOnly(html){const doc=new DOMParser().parseFromString(DOMPurify.sanitize(html||''),'text/html');return doc.body.textContent.trim();}
 function imageUrl(src){return boot.site_url+'/'+src;}
 function newId(){return 'block-'+crypto.getRandomValues(new Uint32Array(3)).join('-');}
 function iconFieldPreview(name){if(!name||!/^[a-z0-9-]+$/.test(name))return[];const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('width','32');svg.setAttribute('height','32');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','2');svg.setAttribute('aria-label','Vorschau des gewählten Symbols');const use=document.createElementNS('http://www.w3.org/2000/svg','use');use.setAttribute('href',boot.site_url.replace(/\/$/,'')+'/assets/vendor/lucide/sprite.svg#'+name);svg.append(use);return[svg];}
 function defaultFields(fields){const value={};for(const f of fields)value[f.key]=f.type==='list'?[]:['hero_options','item_design','button_design','surface_design','gradient'].includes(f.type)?{}:f.type==='image'?{src:'',alt:'',title:'',caption:''}:f.type==='boolean'?(f.default??false):f.type==='number'?(f.default??f.min??0):f.type==='select'?Object.keys(f.options)[0]:'';return value;}
 function newBlock(type){const content=Object.assign(defaultFields(schemas[type].fields),clone(boot.module_presets?.[type]||{}));if('heading' in content)content.heading=type==='hero'?'Ihre neue Hauptüberschrift':'Neue Überschrift';if(type==='search'){content.heading='Finden Sie Ihre Auszeit am Meer';content.button_label='Reise planen';}if(type==='family'){content.heading='Gemeinsam ans Meer';content.button_label='Familienpreise ansehen';}return{id:newId(),type,enabled:true,settings:{theme:'plain',padding_top:66,padding_bottom:66,width:'standard',background:'',text_color:''},content};}
 function moveBlock(id,delta){const i=state.doc.blocks.findIndex(b=>b.id===id),j=i+delta;if(i<0||j<0||j>=state.doc.blocks.length)return;[state.doc.blocks[i],state.doc.blocks[j]]=[state.doc.blocks[j],state.doc.blocks[i]];changed();render();}
 function contextName(block){return String(blockName(block)).replace(/\s+/g,' ').trim();}
 function updateEditorLocation(){
  const bar=$('editor-location'),block=selected();if(!bar)return;if(!block){bar.hidden=true;return;}bar.hidden=false;
  const top='-'+(parseFloat(getComputedStyle(bar.closest('.editor-workspace')).paddingTop)||0)+'px';if(bar.style.top!==top)bar.style.top=top;
  const index=state.doc.blocks.indexOf(block);if(editorLocationId!==block.id){editorLocationId=block.id;editorArea='Inhalt';editorTab='content';}
  const name=(index+1)+'. '+contextName(block),meta=pageLabel+' · Abschnitt '+(index+1)+' von '+state.doc.blocks.length+' · '+schemas[block.type].label+headingLevels(block);
  if($('editor-location-name').textContent!==name)$('editor-location-name').textContent=name;$('editor-location-name').title=name;
  if($('editor-location-meta').textContent!==meta)$('editor-location-meta').textContent=meta;
  $('editor-location-state').textContent=block.enabled?'Sichtbar':'Ausgeblendet';$('editor-location-state').classList.toggle('is-hidden',!block.enabled);
  $('editor-location-path').textContent=editorArea;$('editor-location-path').title=editorArea;
  const prev=bar.querySelector('[data-action="previous-section"]'),next=bar.querySelector('[data-action="next-section"]');prev.disabled=index===0;next.disabled=index===state.doc.blocks.length-1;const pane=bar.closest('.editor-workspace'),clearance=(Math.ceil(bar.getBoundingClientRect().height)+16)+'px';if(pane.style.scrollPaddingTop!==clearance)pane.style.scrollPaddingTop=clearance;
 }
 function editorNodeLabel(node){
  if(node.dataset.editorLabel)return node.dataset.editorLabel;
  if(node.tagName==='DETAILS')return node.querySelector('summary')?.textContent.trim()||'';
  if(node.tagName==='LABEL'){const span=[...node.children].find(n=>n.tagName==='SPAN'&&!n.classList.contains('portal-field-help'));return(span?.textContent||'').trim();}
  if(node.classList.contains('rich-field'))return node.querySelector('.rich-field-head strong')?.textContent.trim()||'';
  const heading=[...node.children].find(n=>['H2','H3','STRONG'].includes(n.tagName));return heading?.textContent.trim()||'';
 }
 function setEditorTab(tab,explicit=true){
  editorTab=['content','design','extras','all'].includes(tab)?tab:'content';
  if(explicit&&document.body.classList.contains('design-mode')){document.body.classList.add('design-details-open');$('design-details-toggle')?.setAttribute('aria-pressed','true');}
  $('block-editor').dataset.editorView=editorTab;
  document.querySelectorAll('[data-editor-view][role="tab"]').forEach(button=>{const active=button.dataset.editorView===editorTab;button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1;});
 }
 document.querySelectorAll('[data-editor-view][role="tab"]').forEach(button=>button.addEventListener('click',()=>{setEditorTab(button.dataset.editorView);editorArea={content:'Inhalt',design:'Gestaltung',extras:'Buttons, Aufkleber & Icons',all:'Alle Einstellungen'}[editorTab];updateEditorLocation();}));
 document.querySelectorAll('[data-editor-view][role="tab"]').forEach(button=>button.addEventListener('keydown',event=>{const tabs=[...document.querySelectorAll('[data-editor-view][role="tab"]')],index=tabs.indexOf(button);let next;if(event.key==='ArrowRight')next=(index+1)%tabs.length;else if(event.key==='ArrowLeft')next=(index+tabs.length-1)%tabs.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=tabs.length-1;else return;event.preventDefault();tabs[next].click();tabs[next].focus();}));
 function editorBreadcrumb(node){const parts=[];for(let n=node;n&&n!==$('block-editor');n=n.parentElement){let label='';if(n.dataset.editorLabel)label=n.dataset.editorLabel;else if(n.tagName==='DETAILS')label=n.querySelector('summary')?.textContent||'';else if(n.tagName==='LABEL')label=editorNodeLabel(n);if(label){label=label.replace(/\s+/g,' ').trim();if(parts[0]!==label&&!parts[0]?.startsWith(label+' ·'))parts.unshift(label.length>56?label.slice(0,53)+'…':label);}}return parts.filter((v,i,a)=>i===0||v!==a[i-1]).join(' › ')||'Inhalt';}
 function revealEditorNode(node,label){
  if(!node)return;const zone=node.closest('[data-editor-zone]')?.dataset.editorZone;if(zone&&editorTab!=='all')setEditorTab(zone);
  for(let n=node;n&&n!==$('block-editor');n=n.parentElement)if(n.tagName==='DETAILS')n.open=true;
  const pane=$('block-editor').closest('.editor-workspace'),bar=$('editor-location');editorArea=label||editorNodeLabel(node)||'Inhalt';editorFocusHold=performance.now()+500;updateEditorLocation();
  pane.scrollTo({top:Math.max(0,pane.scrollTop+node.getBoundingClientRect().top-pane.getBoundingClientRect().top-bar.getBoundingClientRect().height-18)});
  $('block-editor').querySelectorAll('.editor-area-flash').forEach(n=>n.classList.remove('editor-area-flash'));node.classList.add('editor-area-flash');
 }
 function editPreviewField(path,kind,openRich=true){
  window.GoettenDecorationEditor?.stopArranging();
  const root=$('block-editor'),node=[...root.querySelectorAll('[data-editor-path]')].find(n=>n.dataset.editorPath===path)||[...root.querySelectorAll('[data-editor-detail]')].find(n=>n.dataset.editorDetail===path);if(!node){toast('Für diesen Inhalt gibt es kein einzelnes Eingabefeld. Die Abschnittseinstellungen sind geöffnet.');return;}
  const nativeSearch=node.closest('.native-fields')?.querySelector('input[type="search"]');if(nativeSearch){nativeSearch.value='';node.closest('.native-field')?.removeAttribute('hidden');}
  if(node.tagName==='DETAILS')node.open=true;
  revealEditorNode(node,editorBreadcrumb(node));
  window.dispatchEvent(new CustomEvent('goetten-editor-field',{detail:{blockId:state.selected,path,kind}}));
  const rich=node.querySelector('.rich-field-head button');if(openRich&&kind==='html'&&rich){rich.click();return;}
  const input=node.querySelector('input:not([type="hidden"]):not([type="file"]),textarea,select,button');if(input)input.focus({preventScroll:true});
 }
 function editorDetailKeys(root){const seen=new Map();for(const detail of root.querySelectorAll('details')){if(detail.dataset.editorDetail)continue;const key=(detail.closest('[data-editor-path]')?.dataset.editorPath||'section')+'|'+(detail.querySelector('summary')?.textContent||'');const count=(seen.get(key)||0)+1;seen.set(key,count);detail.dataset.editorDetail=key+'|'+count;}}
 function rebuildEditorAreas(){
  const root=$('block-editor'),jump=$('editor-area-jump');if(!jump)return;
  editorAnchors=[];for(const child of root.children){
   if(child.tagName==='SECTION'){for(const field of child.children){const label=editorNodeLabel(field);if(label)editorAnchors.push({node:field,label});if(field.dataset.editorKind==='native_fields')for(const native of field.querySelectorAll('.native-field'))editorAnchors.push({node:native,label:editorNodeLabel(native)});}}
   else{const label=editorNodeLabel(child);if(label)editorAnchors.push({node:child,label});}
  }
  jump.replaceChildren(el('option',{value:'',text:'Bereich wählen …'}));editorAnchors.forEach((a,i)=>jump.append(el('option',{value:String(i),text:a.label})));
  updateEditorLocation();
 }
 function jumpEditorArea(index){const a=editorAnchors[index];if(!a)return;revealEditorNode(a.node,a.label);$('editor-area-jump').value='';}
 function navigateEditorSection(delta){const index=state.doc.blocks.findIndex(b=>b.id===state.selected),block=state.doc.blocks[index+delta];if(block)previewSelect(block.id,false,true);}
 $('editor-area-jump').addEventListener('change',event=>{if(event.target.value!=='')jumpEditorArea(Number(event.target.value));});
 const middlePane=$('block-editor').closest('.editor-workspace');
 middlePane.addEventListener('focusin',event=>{
  if(!event.target.closest('#block-editor'))return;
  const area=[...editorAnchors].reverse().find(a=>a.node.contains(event.target));
  const label=event.target.closest('label'),field=label?editorNodeLabel(label):'';
  editorArea=editorBreadcrumb(event.target);editorFocusHold=performance.now()+350;updateEditorLocation();
 });
 middlePane.addEventListener('scroll',()=>{if(editorScrollFrame)return;editorScrollFrame=requestAnimationFrame(()=>{
  editorScrollFrame=0;if(performance.now()<editorFocusHold)return;
  const bar=$('editor-location'),top=bar.getBoundingClientRect().bottom+14,bottom=middlePane.getBoundingClientRect().bottom;
  const visible=[...$('block-editor').querySelectorAll('[data-editor-path],details.repeater-item')].filter(node=>{const rect=node.getBoundingClientRect();return rect.height>0&&rect.bottom>top&&rect.top<bottom;});const before=visible.filter(node=>node.getBoundingClientRect().top<=top+24),node=before[before.length-1]||visible[0];if(node){editorArea=editorBreadcrumb(node);updateEditorLocation();}
 });},{passive:true});
 function renderList(){const list=$('section-list');const priorScroll=list.closest('.section-sidebar').scrollTop;list.replaceChildren();state.doc.blocks.forEach((block,index)=>{const row=el('div',{class:'section-item'+(state.selected===block.id?' selected':'')+(!block.enabled?' disabled':''),draggable:'true'});row.append(el('span',{class:'drag-handle',text:'⋮⋮','aria-hidden':'true'}),el('button',{type:'button','aria-current':state.selected===block.id?'true':null,onclick:()=>previewSelect(block.id,false,true)},[el('strong',{text:blockName(block)}),el('small',{text:(index+1)+'. '+schemas[block.type].label+headingLevels(block)+(!block.enabled?' · ausgeblendet':'')})]));row.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain',block.id);e.dataTransfer.effectAllowed='move';});row.addEventListener('dragover',e=>{e.preventDefault();row.classList.add('drag-over');});row.addEventListener('dragleave',()=>row.classList.remove('drag-over'));row.addEventListener('drop',e=>{e.preventDefault();const id=e.dataTransfer.getData('text/plain'),from=state.doc.blocks.findIndex(b=>b.id===id),to=state.doc.blocks.findIndex(b=>b.id===block.id);if(from<0||from===to)return;const [moving]=state.doc.blocks.splice(from,1);state.doc.blocks.splice(to,0,moving);changed();render();});list.append(row);});list.closest('.section-sidebar').scrollTop=priorScroll;if(sidebarSelectionId!==state.selected){sidebarSelectionId=state.selected;const row=list.querySelector('.section-item.selected'),sidebar=list.closest('.section-sidebar');if(row){const r=row.getBoundingClientRect(),p=sidebar.getBoundingClientRect();if(r.top<p.top||r.bottom>p.bottom)sidebar.scrollTop+=r.top-p.top-16;}}updateEditorLocation();window.dispatchEvent(new CustomEvent('goetten-editor-list'));}
 function simpleField(label,type,value,onchange,options={}){const wrapper=el('label',{class:type==='checkbox'?'checkbox-field':'field'}),input=el(type==='textarea'?'textarea':type==='select'?'select':'input',{type:type==='checkbox'?'checkbox':type==='number'?'number':type==='color'?'color':type==='date'?'date':type==='textarea'||type==='select'?null:'text'});if(type==='select'){for(const [v,text] of Object.entries(options.options||{}))input.append(el('option',{value:v,text}));input.value=String(value??'');}else if(type==='checkbox')input.checked=!!value;else input.value=value??'';if(options.min!==undefined)input.min=options.min;if(options.max!==undefined)input.max=options.max;if(options.maxlength)input.maxLength=options.maxlength;
  if(type==='color'){
   const row=el('div',{class:'editor-color-row'}),hex=el('input',{type:'text',value:input.value,pattern:'#[0-9a-fA-F]{6}',maxlength:7,'aria-label':label+' als HEX'});
   input.setAttribute('aria-label',label+' auswählen');
   const apply=()=>{hex.value=input.value;onchange(input.value);};
   input.addEventListener('input',apply);
   hex.addEventListener('input',()=>{if(/^#[0-9a-f]{6}$/i.test(hex.value)){input.value=hex.value;onchange(input.value);}});
   wrapper.append(el('span',{text:label}),row);row.append(input,hex);
   return wrapper;
  }
  input.addEventListener(type==='select'||type==='checkbox'||type==='color'?'change':'input',()=>onchange(type==='checkbox'?input.checked:type==='number'?Number(input.value):input.value));if(type==='checkbox')wrapper.append(input,el('span',{text:label}));else wrapper.append(el('span',{text:label}),input);if(options.help)wrapper.append(el('small',{class:'field-help',text:options.help}));if(type==='url'||/Linkziel|Linkadresse|Weiterführender Link/.test(label))window.GoettenLinkPicker?.attach(wrapper,input,onchange);return wrapper;}
 function textAlignmentUI(path,label){
  const block=selected();if(!block)return document.createDocumentFragment();
  const box=el('div',{class:'editor-text-alignment',role:'group','aria-label':label+' · Textausrichtung'});
  box.append(el('span',{text:'Ausrichtung'}));
  const active=()=>block.settings.text_alignments?.[path]||'inherit';
  for(const [value,title]of Object.entries({inherit:'Wie Abschnitt',left:'Links',center:'Mitte',right:'Rechts'})){
   const b=button(title,()=>{block.settings.text_alignments??={};if(value==='inherit')delete block.settings.text_alignments[path];else block.settings.text_alignments[path]=value;
    for(const n of box.querySelectorAll('button'))n.setAttribute('aria-pressed',String(n.dataset.align===active()));
    changed();applyTextAlignmentPreview(block,path,value);
   });b.dataset.align=value;b.setAttribute('aria-pressed',String(value===active()));box.append(b);
  }return box;
 }
 function applyTextAlignmentPreview(block,path,value){
  const doc=previewFrame.contentDocument;if(!doc)return;
  const root=[...doc.querySelectorAll('[data-cms-editor-block]')].find(n=>n.dataset.cmsEditorBlock===block.id)||doc.getElementById('cms-'+block.id)?.closest('.cms-section');if(!root)return;
  const native=path.replace(/(content\/fields\/[^/]+)\/value$/,'$1');
  const target=[...root.querySelectorAll('[data-cms-edit-path]')].find(n=>n.dataset.cmsEditPath===path||n.dataset.cmsEditPath===native);if(!target)return;
  const reset=value==='inherit';if(reset)target.style.removeProperty('text-align');else target.style.setProperty('text-align',value,'important');
  for(const child of target.children)if(/^(P|H[1-6]|DIV|BLOCKQUOTE)$/.test(child.tagName)){if(reset)child.style.removeProperty('text-align');else child.style.setProperty('text-align',value,'important');}
  if(target.tagName==='SPAN'&&!target.classList.contains('btn')){for(const prop of ['display','width','max-width','margin-inline'])target.style.removeProperty(prop);if(!reset){target.style.display='block';target.style.width='fit-content';target.style.maxWidth='100%';target.style.marginInline=value==='center'?'auto':value==='right'?'auto 0':'0 auto';}}
 }
 function fieldsUI(fields,object,block=null,basePath='content'){const fragment=document.createDocumentFragment();for(const f of fields){const start=fragment.childNodes.length,path=basePath+'/'+f.key;const update=value=>{object[f.key]=value;if(f.key==='preset'&&['family22','singleChild','family21','couple','solo'].includes(value)){const pair={family22:[2,2],singleChild:[1,1],family21:[2,1],couple:[2,0],solo:[1,0]}[value];object.adults=pair[0];object.children=pair[1];object.babies=0;object.seats=Math.min(Number(object.seats)||0,pair[0]+pair[1]);object.room='';changed();renderEditor();return;}changed();};if(f.type==='hero_options'){if(!object[f.key]||Array.isArray(object[f.key]))object[f.key]={};const settings=el('details',{class:'editor-panel'},[el('summary',{text:f.label})]);settings.append(fieldsUI(boot.hero_options_fields||[],object[f.key],null,path));settings.append(el('p',{class:'field-help',text:'Beim Handybild dasselbe Motiv in einem passenden Ausschnitt verwenden. Der Alternativtext des Hauptbildes beschreibt beide Ansichten. „Bild über dem Text“ zeigt das Motiv ohne den hohen Textbereich als Beschnittfläche.'}));fragment.append(settings);}
   else if(f.type==='icon'){const card=el('div',{class:'field'},[el('strong',{text:f.label}),el('p',{text:object[f.key]?'Ausgewähltes Symbol':'Kein Symbol gewählt'}),...iconFieldPreview(object[f.key]),button('Icon aus Bibliothek wählen',()=>window.GoettenIconPicker.open(name=>{object[f.key]=name;changed();renderEditor();})),button('Icon entfernen',()=>{object[f.key]='';changed();renderEditor();})]);fragment.append(card);}
   else if(f.type==='readonly'){fragment.append(el('p',{class:'connected-note',text:f.label+': '+(object[f.key]||'')}));}
   else if(f.type==='gradient'){fragment.append(gradientUI(f.label,object,f.key));}
   else if(f.type==='button_design'){if(!object[f.key]||Array.isArray(object[f.key])||typeof object[f.key]!=='object')object[f.key]={};const box=el('details',{class:'editor-panel'});box.append(el('summary',{text:f.label}),fieldsUI(schemas.hero.fields.find(x=>x.key==='buttons').fields.filter(x=>!['label','url'].includes(x.key)),object[f.key],null,path));fragment.append(box);}
   else if(f.type==='surface_design'){fragment.append(surfaceDesignUI(ensureDesignObject(object,f.key),f.label,path));}
   else if(f.type==='csv_data'){const box=el('div',{class:'editor-panel'}),field=simpleField(f.label,'textarea',object[f.key]||'',update,{maxlength:150000}),file=el('input',{type:'file',accept:'.csv,.tsv,text/csv,text/tab-separated-values',hidden:true});field.querySelector('textarea').rows=12;box.append(field,button('CSV-Datei importieren',()=>file.click()),el('p',{class:'field-help',text:'Erste Zeile = Spaltennamen. Bis 200 Datenzeilen und zwölf Spalten. Der Inhalt bleibt reiner Text; es werden keine Formeln ausgeführt.'}),file);file.onchange=async()=>{const picked=file.files[0];if(!picked)return;try{if(picked.size>150000)throw Error('Bitte eine CSV-Datei bis 150 KB wählen.');const bytes=await picked.arrayBuffer();let text;try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{text=new TextDecoder('windows-1252').decode(bytes);}if(text.length>150000)throw Error('Die CSV-Datei ist zu groß.');object[f.key]=text;changed();renderEditor();}catch(e){toast(e.message,true);}finally{file.value='';}};fragment.append(box);}
   else if(f.type==='html_source'){fragment.append(simpleField(f.label,'textarea',object[f.key]||'',update,{maxlength:120000}),el('p',{class:'field-help',text:'HTML wird beim Speichern bereinigt. Scripts, Formulare, PHP und fremde Einbettungen werden nicht ausgeführt. Für PHP einen registrierten Baustein wählen.'}));}
   else if(f.type==='item_design'){if(!object[f.key]||Array.isArray(object[f.key])||typeof object[f.key]!=='object')object[f.key]={};fragment.append(itemDesignUI(object[f.key],path));}
   else if(f.type==='file'){fragment.append(assetField(f,object));}
   else if(f.type==='native_fields'){fragment.append(nativeFieldsUI(object[f.key]||[],path));}
   else if(f.type==='html'){const card=el('div',{class:'rich-field'}),snippet=el('p',{class:'rich-snippet'+(!object[f.key]?' rich-empty':''),text:textOnly(object[f.key])||'Noch kein Text. Text, Bilder oder eine Tabelle hinzufügen.'});card.append(el('div',{class:'rich-field-head'},[el('strong',{text:f.label}),button('Groß bearbeiten',()=>openRich(object,f.key,f.label,snippet),true)]),snippet);if(document.body.classList.contains('simple-mode')&&window.Jodit)inlineRich(card,snippet,object,f.key);fragment.append(card);}
   else if(f.type==='image'){object[f.key]??={src:'',alt:'',title:'',caption:''};const value=object[f.key],card=el('div',{class:'image-field'});card.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('application/x-gm-media')){e.preventDefault();card.classList.add('drop-ready');}});card.addEventListener('dragleave',()=>card.classList.remove('drop-ready'));card.addEventListener('drop',e=>{const data=e.dataTransfer.getData('application/x-gm-media');if(!data)return;e.preventDefault();e.stopPropagation();const item=JSON.parse(data);object[f.key]={src:item.src,alt:item.alt||'',title:item.title||'',caption:item.caption||''};changed();renderEditor();});card.append(el('h3',{text:f.label}));if(value.src)card.append(el('img',{src:imageUrl(value.src),alt:value.alt||''}));card.append(el('div',{class:'actions'},[button(value.src?'Bild ersetzen':'Bild auswählen',()=>openMedia(item=>{object[f.key]={src:item.src,alt:item.alt||'',title:item.title||'',caption:item.caption||''};changed();renderEditor();}),true),value.src?button('Bild entfernen',()=>{object[f.key]={src:'',alt:'',title:'',caption:''};changed();renderEditor();}):null]));if(value.src){card.append(el('p',{class:'image-path',text:value.src}));for(const [key,label] of [['alt','Alternativtext · Bildbeschreibung'],['title','Bildtitel'],['caption','Bildunterschrift']])if(key!=='caption'||f.showCaption!==false)card.append(simpleField(label,'text',value[key],v=>{value[key]=v;changed();},{maxlength:300,help:key==='alt'?'Beschreibe den Bildinhalt für Menschen, die das Bild nicht sehen.':null}));}fragment.append(card);}
   else if(f.type==='list'){const values=object[f.key]??=[];const box=el('div',{class:'repeater'});box.append(el('h3',{text:f.label+' ('+values.length+')'}));values.forEach((value,i)=>{const details=el('details',{class:'repeater-item'});details.dataset.editorDetail=path+'/'+i;details.append(el('summary',{text:(i+1)+'. '+(value.heading||value.question||value.label||value.offer_key||value.body&&textOnly(value.body).slice(0,65)||value.image?.alt||'Eintrag')}));const body=el('div',{class:'repeater-body'});body.append(fieldsUI(f.fields,value,null,path+'/'+i),el('div',{class:'repeater-item-actions'},[button('Nach oben',()=>{if(i){[values[i-1],values[i]]=[values[i],values[i-1]];changed();renderEditor();}}),button('Nach unten',()=>{if(i<values.length-1){[values[i+1],values[i]]=[values[i],values[i+1]];changed();renderEditor();}}),f.no_remove?null:button('Eintrag entfernen',async()=>{if(await confirmAction('Eintrag entfernen?', 'Der Eintrag wird aus dem Entwurf entfernt. Gespeicherte Versionen bleiben erhalten.','Entfernen')){values.splice(i,1);changed();renderEditor();}})]));if(!f.fields.some(x=>x.key==='kind')&&f.fields.some(x=>x.key==='label')&&f.fields.some(x=>x.key==='url')&&f.fields.some(x=>x.key==='style')){const advanced=el('details',{class:'editor-button-look','data-editor-detail':path+'/'+i+'/appearance'},[el('summary',{text:'Farben, Größe & Effekte des Buttons'})]);for(const field of [...body.children])if(field.dataset.editorPath&&!['label','url','style','new_tab'].includes(field.dataset.editorPath.split('/').pop()))advanced.append(field);body.insertBefore(advanced,body.lastElementChild);}details.append(body);box.append(details);});if(f.key==='items'&&block?.type==='auto_gallery')box.append(button('Mehrere Bibliotheksbilder hinzufügen',()=>window.GoettenBuilderEditing?.chooseMany(f.max-values.length,items=>{for(const item of items)values.push({image:{src:item.src,alt:item.alt||'',title:item.title||'',caption:item.caption||''},url:''});changed();renderEditor();}),true));const add=button('Eintrag hinzufügen',()=>{if(values.length>=(f.max||30))return;values.push(defaultFields(f.fields));changed();renderEditor();const last=$('block-editor').querySelectorAll('.repeater-item');if(last.length)last[last.length-1].open=true;});add.disabled=values.length>=(f.max||30);if(!f.no_add)box.append(add);fragment.append(box);}
   else {
    const title=block&&['eyebrow','heading'].includes(f.key);
    const isHeading=title&&f.key==='heading';
    const fixedTag={hero:'h1',search:'',benefits:'',review_hint:''}[block?.type];
    const defaultTag=fixedTag??'h2';
    const tag=block?.settings?.heading_tag;
    const level=isHeading?(defaultTag&&tag&&tag!=='auto'?tag:defaultTag):'';
    const label=title?(isHeading?(level?f.label+' · '+level.toUpperCase():f.label+' · Text'):'Vorspann'):f.label;
    fragment.append(simpleField(label,f.type==='boolean'?'checkbox':f.type,object[f.key],update,f));
    if(title)fragment.append(titleLookUI(block.settings,f.key+'_look',label));
   }
   const added=[...fragment.childNodes].slice(start),group=el('div',{class:'editor-field-group','data-editor-path':path,'data-editor-kind':f.type,'data-editor-label':f.label});group.append(...added);if(['text','textarea','html'].includes(f.type)&&basePath.startsWith('content'))group.append(textAlignmentUI(path,f.label));fragment.append(group);
  }return fragment;}
 function nativeFieldsUI(fields,basePath='content/fields'){const root=el('div',{class:'native-fields'}),search=el('input',{type:'search',placeholder:'Texte, Bilder und Buttons in diesem Abschnitt suchen','aria-label':'Inhaltsfelder suchen'}),items=[];root.append(el('p',{class:'connected-note',text:'Die vorhandene Gestaltung bleibt erhalten. Texte und Bilder lassen sich hier ändern. Preisangaben, Navigation, Karten und Links mit Reisedaten bleiben mit ihren Funktionen verbunden.'}),search);
 for(const f of fields){const box=el('details',{class:'native-field','data-editor-path':basePath+'/'+f.slot,'data-editor-kind':f.kind,'data-editor-label':f.label,'data-editor-detail':basePath+'/'+f.slot}),body=el('div',{class:'native-field-body'});const label=el('summary',{text:f.label});box.append(label);const refreshHeading=()=>{if(/^h[1-6]$/.test(f.tag)){const tag=f.appearance?.heading_tag;label.textContent=(!tag||tag==='auto'?f.tag:tag).toUpperCase()+' · '+f.label.replace(/^H[1-6]\s*·\s*/,'');}};box.addEventListener('change',refreshHeading);refreshHeading();if(f.tag==='h1')box.open=true;
 if(f.kind==='html'){if(/^h[1-6]$/.test(f.tag)){if(!f.appearance||Array.isArray(f.appearance))f.appearance={};body.append(appearanceUI(f.appearance,true));}const level=f.appearance?.heading_tag&&f.appearance.heading_tag!=='auto'?f.appearance.heading_tag:f.tag;
 body.append(fieldsUI([{key:'value',label:/^h[1-6]$/.test(level)?'Überschrift · '+level.toUpperCase():f.tag==='span'?'Vorspann':f.label,type:'html'}],f,null,basePath+'/'+f.slot));
 if(/^h[1-6]$/.test(f.tag)||f.tag==='span')body.append(titleLookUI(f,'look',f.tag==='span'?'Vorspann':'Überschrift'));}
 else if(f.kind==='image'){body.append(fieldsUI([{key:'value',label:'Bild & Beschreibung',type:'image',showCaption:!!f.gallery}],f,null,basePath+'/'+f.slot));if(f.hero)body.append(fieldsUI([{key:'image_options',label:'Bildausschnitt & Handydarstellung',type:'hero_options'}],f,null,basePath+'/'+f.slot));}
 else{if(!f.button||Array.isArray(f.button))f.button={};body.append(simpleField('Beschriftung','text',f.value.label,value=>{f.value.label=value;changed();}));if(f.locked)body.append(el('p',{class:'field-help',text:'Das Linkziel übernimmt Unterkunft und Reisedaten automatisch.'}));else body.append(simpleField('Linkziel','text',f.value.url,value=>{f.value.url=value;changed();}));const look=el('details',{class:'editor-button-look'},[el('summary',{text:'Farben, Größe & Darstellung des Buttons'})]);look.append(fieldsUI(schemas.hero.fields.find(x=>x.key==='buttons').fields.filter(x=>!['label','url'].includes(x.key)),f.button,null,basePath+'/'+f.slot+'/button'));body.append(look);}

 box.append(body);items.push({box,key:(f.label+' '+(f.kind==='html'?textOnly(f.value):JSON.stringify(f.value))).toLocaleLowerCase('de')});root.append(box);}
 search.addEventListener('input',()=>{const q=search.value.trim().toLocaleLowerCase('de');items.forEach(item=>item.box.hidden=!!q&&!item.key.includes(q));});if(!fields.length)root.append(el('p',{text:'Dieser Bereich wird automatisch erzeugt. Seine Inhalte werden an der zuständigen Stelle in der Verwaltung gepflegt.'}));return root;}
 function ensureDesignObject(owner,key){if(!owner[key]||Array.isArray(owner[key])||typeof owner[key]!=='object')owner[key]={};return owner[key];}
 function surfaceDesignUI(value,label,basePath='settings/card_design'){
  const box=el('details',{class:'editor-panel builder-surface-editor'},[el('summary',{text:label})]);
  const blockId=state.selected,example=el('div',{class:'builder-style-example',text:'Ihre Karte · direkte Gestaltungsvorschau'});box.append(example);
  const fields=boot.surface_fields||[];
  for(const f of fields){if(f.type!=='number'){box.append(fieldsUI([f],value));continue;}
   const row=el('div',{class:'surface-range-row'}),slider=el('input',{type:'range',min:f.min,max:f.max,value:value[f.key]??f.default??f.min??0,'aria-label':f.label+' ziehen'});
   const control=simpleField(f.label,'number',value[f.key]??f.default??f.min??0,v=>{value[f.key]=Math.max(f.min,Math.min(f.max,v));slider.value=value[f.key];changed();paint(true);},f);
   const number=control.querySelector('input');slider.addEventListener('input',()=>{value[f.key]=Number(slider.value);number.value=slider.value;changed();paint(true);});row.append(control,slider);box.append(row);
  }
  box.addEventListener('focusin',()=>paint(true));box.addEventListener('input',()=>paint(true));box.addEventListener('change',()=>paint(true));
  function paint(show=false){const n=(k,d)=>Number.isFinite(Number(value[k]))?Number(value[k]):d;const appearance={borderRadius:n('radius',16)+'px',border:n('border_width',1)+'px '+(value.border_style||'solid')+' '+(value.border_color||'#d8d1c8'),background:value.gradient?.enabled?'linear-gradient('+value.gradient.angle+'deg,'+value.gradient.from+','+value.gradient.to+')':value.background||'#fff',boxShadow:value.shadow?n('shadow_x',0)+'px '+n('shadow_y',10)+'px '+n('shadow_blur',30)+'px '+n('shadow_spread',0)+'px '+(value.shadow_color||'#0f2940')+Math.round(n('shadow_opacity',18)*2.55).toString(16).padStart(2,'0'):'none'};Object.assign(example.style,appearance);if(show)window.GoettenBuilderEditing?.surface({value,label,blockId,path:basePath,appearance});}
  paint();box.append(button('Gestaltung auf weitere Karten übertragen',()=>{const dialog=el('dialog',{class:'confirm-dialog','aria-label':'Kartengestaltung übertragen'}),scope=el('select',{'aria-label':'Zielbereich'},[el('option',{value:'section',text:'Alle Karten / Spalten dieses Abschnitts'}),el('option',{value:'page',text:'Alle Karten / Spalten dieser Seite'})]);dialog.append(el('h2',{text:'Rahmen, Rundung und Schatten übertragen'}),el('p',{text:'Texte, Bilder, Links und Schriftgestaltung bleiben erhalten. Bestehende eigene Rahmen der gewählten Karten werden ersetzt. Rückgängig über den Editor möglich; öffentlich erst nach Veröffentlichen.'}),scope,button('Abbrechen',()=>dialog.close()),button('Jetzt übertragen',()=>{const clone=()=>JSON.parse(JSON.stringify({...value,enabled:true})),blocks=scope.value==='page'?state.doc.blocks:[state.doc.blocks.find(b=>b.id===state.selected)];for(const b of blocks){b.settings.card_design=clone();const walk=v=>{if(!v||typeof v!=='object')return;for(const [k,x]of Object.entries(v)){if(k==='design'&&x&&typeof x==='object'&&!Array.isArray(x))x.surface=clone();else if(k!=='image'&&k!=='buttons'&&k!=='button'&&k!=='link')walk(x);}};walk(b.content);}changed();renderEditor();dialog.close();toast('Kartengestaltung im Entwurf übertragen. Bitte Vorschau prüfen.');},true));document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();}));box.append(el('p',{class:'field-help',text:'Zahlen eingeben oder Regler ziehen. Beim Bearbeiten erscheint die Rahmenvorschau auch rechts über der Seitenansicht. „Eigene Kartengestaltung verwenden“ aktiviert die Darstellung.'}));return box;
 }

 function itemDesignUI(value,basePath='content/design'){const d=el('details',{class:'editor-panel'});d.append(el('summary',{text:'Spalte / Karte separat gestalten'}));const f=[{key:'heading_tag',label:'Überschriftenebene',type:'select',options:{auto:'Wie Vorlage',h2:'H2',h3:'H3',h4:'H4',h5:'H5',h6:'H6'}},{key:'heading_size',label:'Überschrift · Desktop px (0 = Standard)',type:'number',min:0,max:100},{key:'heading_mobile_size',label:'Überschrift · Handy px (0 = Standard)',type:'number',min:0,max:70},{key:'text_size',label:'Textgröße · px (0 = Standard)',type:'number',min:0,max:36},{key:'heading_color',label:'Überschriftenfarbe',type:'color'},{key:'body_color',label:'Textfarbe',type:'color'},{key:'heading_font',label:'Überschriftenschrift',type:'select',options:boot.fonts||{inherit:'Wie Website'}},{key:'body_font',label:'Textschrift',type:'select',options:boot.fonts||{inherit:'Wie Website'}},{key:'text_align',label:'Textausrichtung',type:'select',options:{inherit:'Wie Vorlage',left:'Links',center:'Zentriert',right:'Rechts'}},{key:'background',label:'Hintergrundfarbe',type:'color'},{key:'border_color',label:'Rahmenfarbe',type:'color'},{key:'padding',label:'Innenabstand · px (-1 = Standard)',type:'number',min:-1,max:100,default:-1},{key:'radius',label:'Eckenradius · px (-1 = Standard)',type:'number',min:-1,max:60,default:-1}];d.append(surfaceDesignUI(ensureDesignObject(value,'surface'), 'Rahmen, Rundung & Schatten',basePath+'/surface'),fieldsUI(f,value),button('Eigene Spaltengestaltung zurücksetzen',()=>{for(const k of Object.keys(value))delete value[k];changed();renderEditor();}));d.append(gradientUI('Hintergrundverlauf',value,'background_gradient'));return d;}
 async function chooseAsset(extensions,choose){if(extensions.some(x=>['mp4','webm','ogv'].includes(x)))return openMedia(item=>choose(item.src),'video');let dialog=$('asset-dialog');if(!dialog){dialog=el('dialog',{id:'asset-dialog',class:'wide-dialog'});dialog.append(el('div',{class:'dialog-heading'},[el('h2',{text:'Datei auswählen'}),button('Schließen',()=>dialog.close())]),el('div',{id:'asset-list'}));document.body.append(dialog);}dialog.showModal();const list=$('asset-list');list.replaceChildren(el('p',{text:'Dateien werden geladen …'}));try{const result=await api('files');list.replaceChildren();const files=result.items.filter(x=>extensions.includes(x.src.split('.').pop().toLowerCase()));for(const item of files)list.append(button(item.name+' · '+Math.round(item.bytes/1024)+' KB',()=>{choose(item.src);dialog.close();}));if(!files.length)list.append(el('p',{text:'Noch keine passende Datei hochgeladen.'}));}catch(e){list.replaceChildren(el('p',{text:e.message}));}}
 function assetField(field,object){const card=el('div',{class:'editor-panel'}),input=el('input',{type:'file',accept:field.extensions.map(x=>'.'+x).join(','),hidden:true});card.append(el('h3',{text:field.label}),el('p',{class:'image-path',text:object[field.key]||'Noch keine Datei ausgewählt'}));card.append(el('div',{class:'actions'},[button('Datei hochladen',()=>input.click(),true),button('Vorhandene Datei wählen',()=>chooseAsset(field.extensions,path=>{object[field.key]=path;changed();renderEditor();})),button('Datei entfernen',()=>{object[field.key]='';changed();renderEditor();})]),el('p',{class:'field-help',text:'Lokale Dateien · PDF / MP4 / WebM / Ogg-Video bis 64 MB, sofern das Serverlimit dies zulässt.'}),input);input.addEventListener('change',async()=>{const file=input.files[0];if(!file)return;try{if(file.size>64*1024*1024)throw Error('Bitte eine Datei bis 64 MB wählen.');const form=new FormData();form.append('csrf_token',boot.csrf);form.append('action','asset_upload');if(field.extensions.some(x=>['mp4','webm','ogv'].includes(x)))form.append('media_kind','video');form.append('file',file);const result=await fetch(apiBase,{method:'POST',credentials:'same-origin',body:form});let data;try{data=await result.json();}catch{throw Error('Der Upload ist fehlgeschlagen. Bitte das Server-Uploadlimit prüfen.');}if(!result.ok||!data.ok)throw Error(data.error||'Datei konnte nicht gespeichert werden.');object[field.key]=data.item.src;changed();renderEditor();}catch(e){fail(e);}finally{input.value='';}});return card;}

 function renderEditor(){const block=selected(),root=$('block-editor'),head=$('selection-header'),pane=root.closest('.editor-workspace'),sameSection=editorRenderedId===block?.id,scroll=sameSection?pane.scrollTop:0,opened=sameSection?[...root.querySelectorAll('details[open]')].map(n=>n.dataset.editorDetail).filter(Boolean):[];editorRenderedId=block?.id||null;destroyInline();root.replaceChildren();head.replaceChildren();if(!block){root.append(el('div',{class:'empty-panel'},[el('h2',{text:'Gestalten Sie Ihre Startseite'}),button('Ersten Abschnitt hinzufügen',openBlocks,true)]));return;}
  const i=state.doc.blocks.indexOf(block);head.append(el('div',{},[el('span',{class:'eyebrow',text:'Abschnitt '+(i+1)+' von '+state.doc.blocks.length}),el('h2',{text:schemas[block.type].label})]),el('div',{class:'block-tools'},[button('Nach oben',()=>moveBlock(block.id,-1)),button('Nach unten',()=>moveBlock(block.id,1)),block.type!=='original'?button('Als Vorlage speichern',()=>{$('template-name').value=String(blockName(block)).slice(0,100);openDialog('template-dialog');}):null,block.type==='original'?null:button('Duplizieren',()=>{if(block.type==='original'){toast('Vorhandene Abschnitte lassen sich verschieben oder ausblenden. Zusätzliche Inhalte bitte als neuen Abschnitt anlegen.');return;}if(state.doc.blocks.length>=60){toast('Es sind höchstens 60 Abschnitte möglich.',true);return;}const copy=clone(block);copy.id=newId();state.doc.blocks.splice(i+1,0,copy);state.selected=copy.id;changed();render();}),button('Entfernen',async()=>{if(await confirmAction('Abschnitt entfernen?','Der Abschnitt wird aus dem Entwurf entfernt. Gespeicherte Versionen bleiben erhalten.','Entfernen')){state.doc.blocks.splice(i,1);state.selected=state.doc.blocks[Math.max(0,i-1)]?.id;changed();render();}})]));
  const actions=head.querySelector('.block-tools');if(actions){const menu=el('details',{class:'editor-section-actions'},[el('summary',{text:'Abschnitt verschieben, duplizieren oder entfernen'}),actions]);head.replaceChildren(menu);}
  const panel=el('section',{class:'editor-panel','data-editor-zone':'content'});if(window.GoettenDecorationEditor)window.GoettenDecorationEditor.quickEdit(block,root);panel.append(simpleField('Abschnitt auf der Seite anzeigen','checkbox',block.enabled,v=>{block.enabled=v;changed();renderList();}));if(['search','promotions','family'].includes(block.type))panel.append(el('p',{class:'connected-note',text:'Mit der Verwaltung verbunden: Reisetermine, Ermäßigungen und berechnete Familienpreise werden aus der Verwaltung übernommen. Hier bearbeiten Sie Darstellung und Texte.'}));if(block.type==='promotions')panel.append(el('p',{class:'connected-note'},[el('span',{text:'Die Rabattregeln und Termine dieser Karten werden zentral in der Verwaltung gepflegt. '}),el('a',{href:'promotions.php',target:'_blank',rel:'noopener',class:'button compact',text:'Sparangebote in der Verwaltung bearbeiten'})]));if(block.type==='story_teaser')panel.append(el('p',{class:'connected-note',text:'Dieser Einstieg erscheint, sobald „Mehr als Urlaub“ veröffentlicht ist. Texte, Leitsatz und Button hier bearbeiten; die ausführliche Unterseite hat ihren eigenen Entwurf.'}));if(block.type==='guest_voices')panel.append(el('div',{class:'connected-note'},[el('p',{text:'Das Formular gehört zu diesem Abschnitt. Unter Inhalt „Gäste können Beiträge einreichen“ aktivieren und die Seite veröffentlichen. In der Vorschau ist das Formular sichtbar, aber nicht absendbar. Beiträge und Fotos bleiben bis zur Freigabe privat.'}),el('a',{href:'pages_guests.php',target:'_blank',rel:'noopener',class:'button compact',text:'Gästestimmen & Fotos prüfen'})]));panel.append(fieldsUI(schemas[block.type].fields,block.content,block));root.append(panel);
  const settings=block.settings;root.append(appearanceUI(settings,false,block.type!=='original'));const details=el('details',{class:'editor-panel design-settings'},[el('summary',{text:'Farben, Breite & Abstände'})]);details.append(simpleField('Hintergrund','select',settings.theme,v=>{settings.theme=v;changed();},{options:{plain:'Standard',white:'Weiß',sand:'Sand',blue:'Meerblau',custom:'Eigene Farbe'}}),simpleField('Inhaltsbreite','select',settings.width,v=>{settings.width=v;changed();},{options:{standard:'Standard',wide:'Breit',narrow:'Schmal'}}));const row=el('div',{class:'field-row'});for(const [key,label] of [['padding_top','Abstand oben · Pixel'],['padding_bottom','Abstand unten · Pixel']])row.append(simpleField(label,'number',settings[key],v=>{settings[key]=Math.max(0,Math.min(160,v));changed();},{min:0,max:160}));if(block.type==='original'){row.hidden=settings.keep_spacing!==false;details.append(simpleField('Abstände der Vorlage beibehalten','checkbox',settings.keep_spacing!==false,v=>{settings.keep_spacing=v;row.hidden=v;changed();}));}details.append(row);details.append(simpleField('Abschnitt nach und nach darstellen (Lazy Load)','checkbox',(settings.lazy_render??(state.doc.blocks.filter(item=>item.enabled!==false).indexOf(block)>=2&&!['hero','search','popup','price_table'].includes(block.type))),v=>{settings.lazy_render=v;changed();},{help:'Für Abschnitte weiter unten auf der Seite. Der Browser stellt den Abschnitt in Bildschirmnähe dar. Titelbereiche, Formulare, Karten, Scrolltabellen und Abschnitte mit frei platzierten Elementen werden sofort dargestellt.'}));details.append(simpleField('Automatische Silbentrennung','checkbox',!!settings.hyphenation,v=>{settings.hyphenation=v;changed();},{help:'Verwendet die Sprache der Seite. Nur im Fließtext; Überschriften bleiben unverändert.'}));details.append(simpleField('Abstand Einleitung zu Karten / Bildern · px','number',settings.intro_gap??32,v=>{settings.intro_gap=Math.max(0,Math.min(160,v));changed();window.GoettenBuilderEditing?.spacing(block.id,settings.intro_gap);},{min:0,max:160,help:'Der freie Platz nach Einleitung und Überschrift. Unabhängig vom Abstand des gesamten Abschnitts.'}));for(const [key,label,initial] of [['background','Eigene Hintergrundfarbe','#fbf9f5'],['text_color','Eigene Textfarbe','#243c4c']]){const group=el('div',{class:'actions'});group.append(simpleField(label,'color',settings[key]||initial,v=>{settings[key]=v;changed();}),button('Standard wiederherstellen',()=>{settings[key]='';changed();renderEditor();}));details.append(group);}details.append(el('p',{class:'field-help',text:'Eigene Farben bitte mit gutem Kontrast wählen. Auf dem Handy werden große Abstände automatisch begrenzt.'}));details.append(gradientUI('Hintergrundverlauf',settings,'background_gradient'));root.append(details,sectionBackdropUI(settings),surfaceDesignUI(ensureDesignObject(settings,'card_design'), 'Alle Karten dieses Abschnitts gestalten'));const bm=el('details',{class:'editor-panel'},[el('summary',{text:'Buttons im gesamten Abschnitt · Bewegung & Schatten'})]);ensureDesignObject(settings,'button_motion');bm.append(fieldsUI(schemas.hero.fields.find(f=>f.key==='buttons').fields.filter(f=>['motion','motion_seconds','shadow'].includes(f.key)),settings.button_motion));root.append(bm);const priorDecorations=root.children.length;if(window.GoettenDecorationEditor)window.GoettenDecorationEditor.render(block,root);[...root.children].forEach((node,index)=>{if(!node.dataset.editorZone)node.dataset.editorZone=index>=priorDecorations||node.classList.contains('deco-quick-edit')?'extras':'design';});editorDetailKeys(root);for(const detail of root.querySelectorAll('details'))if(opened.includes(detail.dataset.editorDetail))detail.open=true;if(document.body.classList.contains('design-mode')&&!document.body.classList.contains('design-details-open'))editorTab='extras';setEditorTab(editorTab,false);rebuildEditorAreas();pane.scrollTop=scroll;window.dispatchEvent(new CustomEvent('goetten-editor-render'));
 }
 function render(){renderList();renderEditor();}
 const descriptions={link_block:'Einheitliche Links als Button, Text, Icon oder verlinktes Bild. Interne Seiten und Abschnitte per Auswahl.',accordion:'Formatierten Text, Bilder und Links in aufklappbare Einträge setzen.',text_panorama:'Text über einer großzügigen Bildfläche; ruhige, schwebende oder eingeblendete Darstellung.',text_slider:'Texttafeln mit manueller Navigation und optionaler Automatik; zehn Vorlagen.',text_spotlight:'Wechselnde Texttafeln mit Pause und zehn Gestaltungsvorlagen.',facts:'Kennzahlen und Vektor-Symbole; Animation nur beim Erscheinen.',facts_panorama:'Zahlen und Erläuterungen vor einem dezenten Hintergrundbild.',marginal_text:'Langer Text mit Randnotiz oder Randbild. Auf dem Handy unter dem Text.',price_table:'Lebende OR-Preise mit Saisonansicht, vollständiger Tabelle und Apartment-Lightbox.',image_legend:'Bild und Beschreibung mit frei wählbarem Verhältnis. Auf dem Handy aufklappbar.',tile_matrix:'Mehrere Kacheln, jede mit einem eigenen Bildwechsler und Text.',auto_gallery:'Mehrere Bibliotheksbilder auf einmal auswählen; Formate automatisch anordnen.',panorama:'Ein breites Motiv per Schieberegler oder beim Scrollen erkunden.',sticky_story:'Ein Bild bleibt neben mehreren Textstationen sichtbar.',image_hotspots:'Beschriftete Infopunkte auf einem eigenen Foto platzieren.',contents_nav:'Automatische Sprunglinks zu H2- oder H2-/H3-Überschriften.',csv_table:'CSV-Datei importieren, Spalten sortieren und Tabellen durchsuchen.',date_card:'Ein Datum oder einen Zeitraum als gestaltbare Kalenderkachel hervorheben.',site_search:'Besucher durchsuchen veröffentlichte Seiten. Gespeicherte Entwürfe bleiben privat.',cutout:'Transparente PNG-/WebP-Motive mit Größe, Drehung, Deckkraft und Einflugeffekt.',ticker:'Laufschrift mit Tempo, Richtung und einem sichtbaren Pause-Knopf.',quiz:'Eigene Fragen, Antworten und Erklärungen. Zehn Costa-Brava-Fragen sind vorbereitet.',memory:'Drei bis zwölf Motivpaare mit eigenen Fotos oder lokalen Icons.',puzzle:'Eigenes Bild in 3 × 3 oder 4 × 4 Kacheln spielerisch zusammensetzen.',treasure_hunt:'Suchmotive über einem eigenen Bild platzieren; Positionen als Prozentwerte einstellen.',code_block:'Bereinigtes HTML oder einen im Hosting registrierten PHP-Baustein verwenden.',popup:'Anpassbarer Hinweis oder Angebot. Im Vorschaufenster per Button öffnen. Die automatische Anzeige gilt erst auf der veröffentlichten Seite.',review_hint:'Ein klar benannter Portalwert aus den zentral gepflegten Bewertungsdaten; mit Standangabe und Link.',tabs:'Inhalte in gut bedienbaren Reitern.',slider:'Mehrere Bilder mit Beschriftung und Wischbedienung.',infobox:'Hinweis, Angebot oder Inklusivleistung hervorheben.',timeline:'Stationen und Reiseabläufe übersichtlich erzählen.',comparison:'Eigene Vergleichstabelle mit fixierter Kopfzeile.',quote:'Zitat mit Urheber und Quellenangabe.',overlay_image:'Bild, Text und Buttons mit eigener Handydarstellung.',downloads:'Lokale PDF-Dokumente zum Herunterladen.',video:'Eigene Videodateien ohne Drittanbieter-Einbettung.',offer_cards:'Mehrere Reisebeispiele mit live aus der Verwaltung berechnetem Preis.',guest_voices:'Gäste reichen Beiträge ein; Veröffentlichung nach deiner Freigabe.',social:'Lokale Social-Media-Icons mit Profil- und Teilen-Links.',content_columns:'Jede Spalte mit eigenen Bildern, Texten, Buttons und Gestaltung.',story_teaser:'Bearbeitbarer Startseiten-Einstieg mit Text, Leitsatz und Button zu Mehr als Urlaub.',hero:'Titelbild, Hauptüberschrift und gut sichtbare Aktionen.',search:'Reisedaten aus der Verwaltung auswählen und an die Reiseplanung übergeben.',benefits:'Die wichtigsten Reisevorteile auf einen Blick.',operator:'Veranstalter mit Logo und Beschreibung vorstellen.',cards:'Bilder, Texte und Buttons in zwei bis vier Spalten.',feature:'Bild und Text nebeneinander, optional mit Rahmen und Aufzählung.',promotions:'Aktuelle Spartermine aus den Reisedaten anzeigen.',family:'Ein berechnetes Angebot mit aktuellem Preis aus der Verwaltung.',faq:'Aufklappbare Fragen und ausführliche Antworten.',richtext:'Freier Inhalt mit Tabellen, Bildern und Formatierung.',gallery:'Mehrere Bilder mit großer Bildansicht.',spacer:'Bewusster Abstand oder eine feine Trennlinie.'};
 function openBlocks(){
  const insert=type=>{if(state.doc.blocks.length>=60){toast('Es sind höchstens 60 Abschnitte möglich.',true);return;}const b=newBlock(type),index=state.doc.blocks.findIndex(x=>x.id===state.selected);state.doc.blocks.splice(index+1,0,b);state.selected=b.id;changed();render();closeDialog('block-dialog');};
  window.GoettenBlockLibrary.open({root:$('block-library'),schemas,descriptions,onInsert:insert,afterLabel:selected()?contextName(selected()):'dem letzten Abschnitt'});openDialog('block-dialog');
 }

 function cleanRich(value,forDisplay=false){const d=new DOMParser().parseFromString(DOMPurify.sanitize(value,{FORBID_TAGS:['iframe','form','input','button','style','script','svg','math','video','audio','object','embed'],FORBID_ATTR:['srcset']}),'text/html');d.querySelectorAll('img').forEach(img=>{let src=img.getAttribute('src')||'';if(src.startsWith(boot.site_url+'/'))src=src.slice(boot.site_url.length+1);src=src.replace(/^\/(?:2027\/)?(?=assets\/)/,'');if(!/^assets\/(images|uploads)\/[a-zA-Z0-9_./ -]+\.(jpe?g|png|webp|gif)$/i.test(src)||src.includes('..'))img.remove();else img.setAttribute('src',forDisplay?imageUrl(src):src);});return d.body.innerHTML;}
 function storeRich(){if(richLoading||!richContext||!richEditor)return;const html=cleanRich(richEditor.value),value=richContext.initialEditorValue!==null&&html===richContext.initialEditorValue?richContext.originalValue:html;if(richContext.object[richContext.key]!==value){richContext.object[richContext.key]=value;richContext.snippet.textContent=textOnly(value)||'Noch kein Text.';changed();}}
 function inlineRich(card,snippet,object,key){try{const area=el('textarea');snippet.replaceWith(area);card.classList.add('rich-inline');const original=object[key]||'';let initial=null;const editor=Jodit.make(area,{language:'de',height:260,minHeight:160,toolbarAdaptive:false,toolbarSticky:false,showCharsCounter:false,showWordsCounter:false,showXPathInStatusbar:false,saveModeInStorage:false,asyncStorage:{defaultProvider:'memory'},askBeforePasteHTML:false,askBeforePasteFromWord:false,defaultActionOnPaste:'insert_clear_html',uploader:{insertImageAsBase64URI:false},buttons:['bold','italic','underline','|','paragraph','ul','ol','|','link','align','|','undo','redo','eraser'],events:{change:()=>{if(initial===null)return;const html=cleanRich(editor.value),value=html===initial?original:html;if(object[key]!==value){object[key]=value;changed();}}}});editor.value=cleanRich(original,true);initial=cleanRich(editor.value);inlineEditors.push(editor);}catch(e){}}
 function destroyInline(){for(const e of inlineEditors.splice(0))try{e.destruct();}catch{}}
 function openRich(object,key,label,snippet){richContext={object,key,snippet,originalValue:object[key]||'',initialEditorValue:null};$('rich-title').textContent=label;const block=selected();if($('rich-context'))$('rich-context').textContent=block?pageLabel+' · '+(state.doc.blocks.indexOf(block)+1)+'. '+contextName(block):'Großer Texteditor';openDialog('rich-dialog');richLoading=true;
  try{if(!richEditor){richEditor=Jodit.make('#rich-textarea',{language:'de',height:Math.max(400,window.innerHeight-200),minHeight:350,toolbarAdaptive:false,toolbarSticky:false,saveModeInStorage:false,asyncStorage:{defaultProvider:'memory'},askBeforePasteHTML:true,askBeforePasteFromWord:true,defaultActionOnPaste:'insert_clear_html',uploader:{insertImageAsBase64URI:false},buttons:['source','|','undo','redo','|','bold','italic','underline','strikethrough','|','ul','ol','outdent','indent','|','font','fontsize','brush','paragraph','|','align','link','table','hr','|','eraser','copyformat','symbol','fullsize','print','selectall'],events:{change:storeRich}});}richEditor.value=cleanRich(object[key]||'',true);richContext.initialEditorValue=cleanRich(richEditor.value);}catch(error){fail(new Error('Der Texteditor konnte nicht geladen werden. Bitte das vollständige OR-Paket einschließlich pages_assets hochladen.'));}finally{richLoading=false;}
 }
 $('rich-done').onclick=()=>{storeRich();closeDialog('rich-dialog');richContext=null;renderEditor();};$('rich-dialog').addEventListener('cancel',()=>{storeRich();richContext=null;setTimeout(renderEditor,0);});
 $('rich-media').onclick=()=>{if(!richEditor)return;richEditor.selection.save();openMedia(item=>{const img=document.createElement('img');img.src=imageUrl(item.src);img.alt=item.alt||'';if(item.title)img.title=item.title;richEditor.selection.restore();richEditor.selection.insertHTML(img.outerHTML);storeRich();});};
 async function openMedia(choose=null,kind='image'){
  state.mediaChoose=choose;state.mediaKind=kind;state.mediaSelected=null;state.mediaChecked.clear();openDialog('media-dialog');
  if(!state.mediaLoaded){$('media-grid').replaceChildren(el('p',{class:'loading',text:'Medien werden geladen …'}));try{const response=await api('media');state.media=response.items;state.videos=response.videos||[];state.folders=response.folders||[];state.mediaLoaded=true;renderFolderFilter();}catch(e){fail(e);return;}}
  renderMedia();renderMediaDetails();
 }
 function mediaKind(kind){if(state.mediaBusy)return;state.mediaChecked.clear();state.mediaKind=kind;state.mediaSelected=null;renderMedia();renderMediaDetails();}
 $('media-images').onclick=()=>mediaKind('image');$('media-videos').onclick=()=>mediaKind('video');
 function renderMedia(){
  const video=state.mediaKind==='video',query=$('media-search').value.trim().toLocaleLowerCase('de'),grid=$('media-grid');grid.replaceChildren();
  for(const kind of ['image','video']){const tab=$(kind==='image'?'media-images':'media-videos');tab.setAttribute('aria-pressed',String((kind==='video')===video));tab.disabled=state.mediaBusy||(!!state.mediaChoose&&kind!==state.mediaKind);}
  for(const id of ['media-upload','media-zip','zip-folders','media-compress','media-long-edge','media-quality'])$(id).closest('label').hidden=video;
  $('media-video-upload-label').hidden=!video;$('media-video-help').hidden=!video;$('media-image-help').hidden=video;$('media-image-options').hidden=video;
  const items=(video?state.videos:state.media).filter(x=>(state.mediaFolder==='*'||(x.folder||'')===state.mediaFolder)&&[x.name,x.alt,x.title,x.caption,x.src].join(' ').toLocaleLowerCase('de').includes(query));
  if(!items.length)grid.append(el('p',{text:video?'Keine passenden Videos gefunden. Laden Sie ein Video hoch oder wählen Sie einen anderen Ordner.':'Keine passenden Bilder gefunden.'}));
  state.mediaVisible=items; $('media-batch').hidden=!!state.mediaChoose;
  $('media-selection-count').textContent=state.mediaChecked.size+' markiert';$('media-move-selection').disabled=!state.mediaChecked.size||state.mediaBusy;
  for(const item of items){
   const tile=el('button',{type:'button',class:'media-tile'+(state.mediaSelected?.src===item.src?' selected':''),onclick:()=>{state.mediaSelected=item;renderMedia();renderMediaDetails();}},[
    video?el('span',{class:'media-video-tile','aria-hidden':'true',text:'▶ '+item.src.split('.').pop().toUpperCase()}):el('span',{class:'media-thumb'},[el('img',{src:imageUrl(item.src),alt:item.alt||item.name,loading:'lazy'})]),
    el('span',{text:item.title||item.name}),el('small',{text:video?(item.bytes/1048576).toLocaleString('de-DE',{maximumFractionDigits:1})+' MB':(item.height>item.width?'Hochformat':item.height<item.width?'Querformat':'Quadratisch')+' · '+item.width+' × '+item.height})]);
   const entry=el('div',{class:'media-entry'},[tile]);
   if(!state.mediaChoose){const mark=el('input',{type:'checkbox',class:'media-mark','aria-label':item.name+' markieren'});mark.checked=state.mediaChecked.has(item.src);mark.disabled=state.mediaBusy;mark.addEventListener('change',()=>{if(mark.checked){if(state.mediaChecked.size>=100){mark.checked=false;toast('Bitte höchstens 100 Medien auf einmal auswählen.',true);return;}state.mediaChecked.add(item.src);}else state.mediaChecked.delete(item.src);$('media-selection-count').textContent=state.mediaChecked.size+' markiert';$('media-move-selection').disabled=!state.mediaChecked.size;});entry.append(mark);}
   grid.append(entry);
  }

 }
 function renderVideoDetails(item,root){
  const player=el('video',{src:imageUrl(item.src)+'?v='+item.updated,controls:true,playsinline:true,preload:'metadata','aria-label':item.title||item.name});
  root.append(player,el('p',{class:'media-dimensions',text:(item.bytes/1048576).toLocaleString('de-DE',{maximumFractionDigits:1})+' MB · '+item.type}));
  const draft=clone(item);root.append(simpleField('Medienordner','select',draft.folder||'',v=>draft.folder=v,{options:folderOptions(false)}));
  for(const [key,label]of [['name','Name in der Bibliothek'],['title','Videotitel'],['caption','Videounterschrift']])root.append(simpleField(label,'text',draft[key]||'',v=>draft[key]=v,{maxlength:300}));
  root.append(button('Videoinformationen speichern',async()=>{try{const data=await api('video_update',{item:draft});Object.assign(item,data.item);renderMedia();toast('Videoinformationen gespeichert. Bereits eingesetzte Abschnitte behalten ihre eigenen Texte.');}catch(e){fail(e);}}));
  if(state.mediaChoose)root.append(button('Dieses Video verwenden',()=>{state.mediaChoose({...draft});closeDialog('media-dialog');state.mediaChoose=null;},true));
  else root.append(button('Als Videoabschnitt einfügen',()=>{const b=newBlock('video');b.content.file=item.src;b.content.heading=draft.title||draft.name.replace(/\.[^.]+$/,'');b.content.caption=draft.caption||'';const index=state.doc.blocks.findIndex(x=>x.id===state.selected);state.doc.blocks.splice(index+1,0,b);state.selected=b.id;changed();render();closeDialog('media-dialog');toast('Videoabschnitt im Entwurf eingefügt. Vorschaubild und Layout können Sie im Abschnitt wählen.');},true));
  root.append(el('p',{class:'image-path',text:item.src}));
 }
 function renderMediaDetails(){const item=state.mediaSelected,root=$('media-details');root.replaceChildren();root.scrollTop=0;if(!item){root.append(el('p',{text:state.mediaKind==='video'?'Wähle ein Video aus.':'Wähle ein Bild aus.'}));return;}if(state.mediaKind==='video'){renderVideoDetails(item,root);return;}root.append(el('img',{src:imageUrl(item.src),alt:item.alt||''}),el('p',{class:'media-dimensions',text:(item.width||'?')+' × '+(item.height||'?')+' Pixel · '+Math.round((item.bytes||0)/1024)+' KB'}));const draft=clone(item);root.append(simpleField('Medienordner','select',draft.folder||'',v=>draft.folder=v,{options:folderOptions(false)}));for(const [key,label] of [['name','Name in der Bibliothek'],['alt','Alternativtext'],['title','Bildtitel'],['caption','Bildunterschrift']])root.append(simpleField(label,'text',draft[key]||'',value=>draft[key]=value,{maxlength:300}));root.append(el('div',{class:'actions'},[button('Bildinformationen speichern',async()=>{try{const data=await api('media_update',{item:draft});Object.assign(item,data.item);renderMedia();toast('Bildinformationen gespeichert. Bereits eingesetzte Bilder werden dadurch nicht überschrieben.');}catch(e){fail(e);}}),button('Bild bearbeiten',()=>startCrop(item)),button('Optimierte Kopie erstellen',async()=>{try{const response=await fetch(imageUrl(item.src),{credentials:'same-origin'});if(!response.ok)throw new Error('Das Bild konnte nicht geladen werden.');const file=new File([await response.blob()],item.name||'bild.jpg',{type:response.headers.get('Content-Type')||'image/jpeg'});await upload(await optimizeImage(file));toast('Optimierte Kopie gespeichert. Das eingesetzte Original bleibt erhalten.');}catch(e){fail(e);}})]));if(state.mediaChoose)root.append(button('Dieses Bild verwenden',()=>{state.mediaChoose({...draft});closeDialog('media-dialog');state.mediaChoose=null;},true));root.append(el('p',{class:'image-path',text:item.src}));}
 $('media-video-upload').addEventListener('change',async event=>{
  const input=event.target,files=[...input.files],progress=$('media-import-progress');input.disabled=true;state.mediaBusy=true;renderMedia();progress.hidden=false;let done=0;
  try{for(const file of files){progress.textContent='Video '+(done+1)+' von '+files.length+' wird hochgeladen: '+file.name;if(file.size>64*1024*1024)throw new Error('Bitte Videos mit höchstens 64 MB wählen.');if(!/\.(mp4|webm|ogv)$/i.test(file.name))throw new Error('Bitte MP4, WebM oder Ogg-Video wählen.');
   const form=new FormData();form.append('csrf_token',boot.csrf);form.append('action','asset_upload');form.append('media_kind','video');form.append('folder',state.mediaFolder==='*'?'':state.mediaFolder);form.append('file',file);
   const response=await fetch(apiBase,{method:'POST',credentials:'same-origin',body:form});let data;try{data=await response.json();}catch{throw new Error('Video-Upload fehlgeschlagen. Bitte Anmeldung und Server-Uploadlimit prüfen.');}if(!response.ok||!data.ok)throw new Error(data.error||'Video konnte nicht gespeichert werden.');
   const item={...data.item,kind:'video',updated:Date.now()};state.videos.unshift(item);state.mediaSelected=item;done++;renderMedia();renderMediaDetails();
  }progress.textContent=done+' Video(s) hochgeladen. Wählen Sie das Video aus, um es als Abschnitt einzufügen.';toast(done+' Video(s) hochgeladen.');
  }catch(e){progress.textContent=done+' von '+files.length+' Video(s) hochgeladen. '+e.message;fail(e);}finally{state.mediaBusy=false;input.disabled=false;input.value='';renderMedia();}
 });
 $('media-mark-visible').onclick=()=>{state.mediaChecked=new Set((state.mediaVisible||[]).slice(0,100).map(x=>x.src));renderMedia();};
 $('media-clear-selection').onclick=()=>{state.mediaChecked.clear();renderMedia();};
 $('media-move-selection').onclick=async()=>{if(!state.mediaChecked.size||state.mediaBusy)return;state.mediaBusy=true;renderMedia();try{const response=await api('media_move',{sources:[...state.mediaChecked],folder:$('media-batch-target').value});for(const change of response.items)for(const item of [...state.media,...state.videos])if(item.src===change.src)item.folder=change.folder;state.mediaChecked.clear();renderMediaDetails();toast(response.items.length+' Medien verschoben. Bestehende Bildadressen bleiben erhalten.');}catch(e){fail(e);}finally{state.mediaBusy=false;renderMedia();}};
 $('media-manage-folders').onclick=()=>{
  const root=$('media-folder-fields');root.replaceChildren();openDialog('media-folders-dialog');
  const choices={...folderOptions(false)};delete choices[''];if(!Object.keys(choices).length){root.append(el('p',{text:'Legen Sie zunächst über „Ordner erstellen“ einen Medienordner an.'}));return;}
  const fields=el('div'),first=choices[state.mediaFolder]?state.mediaFolder:Object.keys(choices)[0];
  root.append(simpleField('Ordner auswählen','select',first,renderFields,{options:choices}),fields,el('p',{class:'field-help',text:'Ordner können umbenannt und in andere Ordner eingeordnet werden. Eingesetzte Bilder, Dateinamen und Bildadressen bleiben erhalten.'}));renderFields(first);
  function renderFields(id){const folder=state.folders.find(x=>x.id===id);if(!folder)return;fields.replaceChildren();const draft={...folder},parents=folderOptions(false);const forbidden=new Set([id]);let found=true;while(found){found=false;for(const f of state.folders)if(forbidden.has(f.parent)&&!forbidden.has(f.id)){forbidden.add(f.id);found=true;}}for(const key of forbidden)delete parents[key];
   fields.append(simpleField('Ordnername','text',draft.name,v=>draft.name=v,{maxlength:80}),simpleField('Übergeordneter Ordner','select',draft.parent,v=>draft.parent=v,{options:parents}),button('Ordneränderung speichern',async()=>{try{const result=await api('folder_update',{id,name:draft.name,parent:draft.parent});state.folders=result.folders;renderFolderFilter();renderMedia();renderMediaDetails();closeDialog('media-folders-dialog');toast('Ordnerorganisation gespeichert.');}catch(e){fail(e);}},true));
  }
 };
 $('media-search').addEventListener('input',renderMedia);
 async function upload(file,targetFolder=null){const form=new FormData();form.append('csrf_token',boot.csrf);form.append('file',file,file.name||'bild.webp');form.append('folder',targetFolder===null?(state.mediaFolder==='*'?'':state.mediaFolder):targetFolder);const response=await fetch(apiBase,{method:'POST',body:form,credentials:'same-origin'});let data;try{data=await response.json();}catch{throw new Error('Der Upload konnte nicht gelesen werden. Bitte Anmeldung und Upload-Limit prüfen.');}if(!response.ok||!data.ok)throw new Error(data.error||'Das Bild konnte nicht hochgeladen werden.');state.media.unshift(data.item);state.mediaLoaded=true;state.mediaSelected=data.item;renderMedia();renderMediaDetails();return data.item;}
 $('media-upload').addEventListener('change',async event=>{const input=event.target;input.disabled=true;state.mediaBusy=true;renderMedia();try{for(const file of input.files){if(file.size>25*1024*1024)throw new Error('Bitte Fotos mit höchstens 25 MB wählen.');const optimized=$('media-compress').checked?await optimizeImage(file):file;if(optimized.size>8*1024*1024)throw new Error('Das Bild überschreitet nach der Verarbeitung noch 8 MB. Bitte die Bildkante oder Qualität reduzieren.');await upload(optimized);}toast('Bilder hochgeladen. Bitte Alternativtext ergänzen.');}catch(e){fail(e);}finally{state.mediaBusy=false;input.disabled=false;input.value='';renderMedia();}});
 const geometry = window.GoettenImageGeometry;
 const imageTone = window.GoettenImageTone;
 const cropDialog = $('crop-dialog');
 const cropCanvas = $('crop-canvas');
 const cropViewport = cropCanvas.closest('.crop-canvas-wrap');
 const cropFields = ['x', 'y', 'w', 'h'];
 const cropSettings = ['ratio', 'preset', 'format', 'output-edge', 'output-quality'];
 const identity = [1, 0, 0, 1];
 let crop = null;
 let cropFrame = 0;

 async function startCrop(item) {
   try {
     const image = new Image();
     image.src = imageUrl(item.src);
     await image.decode();
     if (image.naturalWidth * image.naturalHeight > 25000000) {
       throw new Error('Bitte zum Bearbeiten ein Bild mit höchstens 25 Megapixeln wählen.');
     }
     crop = {item, original:image, orientation:identity, work:image, tone:imageTone.defaults(),
       selection:geometry.fitRatio(image.naturalWidth, image.naturalHeight, 0),
       ratio:0, compare:false, drag:null, history:[], step:-1};
     $('crop-filename').textContent = item.name || '';
     $('crop-ratio').value = '0';
     $('crop-preset').value = 'manual';
     $('crop-format').value = 'webp';
     $('crop-zoom').value = '1';
     $('crop-output-edge').value = Math.max(100, Math.min(1920, Math.max(image.naturalWidth, image.naturalHeight)));
     $('crop-output-quality').value = '85';
     $('crop-error').hidden = true;
     setCropCompare(false);
     syncCropInputs();
     recordCropStep();
     openDialog('crop-dialog');
     cropViewport.scrollTo(0, 0);
     drawCrop();
   } catch (error) {
     fail(error);
   }
 }

 function cropSnapshot() {
   return {orientation:crop.orientation, selection:{...crop.selection}, tone:{...crop.tone},
     values:cropSettings.map(key => $('crop-'+key).value)};
 }

 function recordCropStep() {
   const next = JSON.stringify(cropSnapshot());
   if (next === crop.history[crop.step]) return;
   crop.history.splice(crop.step + 1, Infinity, next);
   if (crop.history.length > 40) crop.history.splice(1, 1);
   crop.step = crop.history.length - 1;
   updateCropHistoryButtons();
 }

 function updateCropHistoryButtons() {
   $('crop-undo').disabled = crop.step <= 0;
   $('crop-redo').disabled = crop.step >= crop.history.length - 1;
 }

 function restoreCropStep(index) {
   if (index < 0 || index >= crop.history.length) return;
   const snapshot = JSON.parse(crop.history[index]);
   crop.step = index;
   setCropOrientation(snapshot.orientation);
   crop.selection = snapshot.selection;
   crop.tone = snapshot.tone;
   cropSettings.forEach((key, i) => { $('crop-'+key).value = snapshot.values[i]; });
   crop.ratio = readCropRatio();
   setCropCompare(false);
   syncCropInputs();
   updateCropHistoryButtons();
   drawCrop();
 }

 function setCropOrientation(orientation) {
   if (crop.orientation.join() === orientation.join()) return;
   crop.orientation = orientation;
   if (orientation.join() === identity.join()) {
     crop.work = crop.original;
     return;
   }
   const [a, b, c, d] = orientation;
   const {naturalWidth:w, naturalHeight:h} = crop.original;
   const xs = [0, a*w, c*h, a*w+c*h];
   const ys = [0, b*w, d*h, b*w+d*h];
   const minX = Math.min(...xs), minY = Math.min(...ys);
   const work = document.createElement('canvas');
   work.width = Math.max(...xs) - minX;
   work.height = Math.max(...ys) - minY;
   const ctx = work.getContext('2d');
   ctx.setTransform(a,b,c,d,-minX,-minY);
   ctx.drawImage(crop.original,0,0);
   crop.work = work;
 }

 const workSize = () => ({width:crop.work.width, height:crop.work.height});
 const readCropRatio = () => $('crop-ratio').value === 'original'
   ? crop.original.naturalWidth / crop.original.naturalHeight : Number($('crop-ratio').value);
 const clampCrop = (value,min,max) => Math.max(min,Math.min(value,max));

 function syncCropInputs() {
   for (const key of cropFields) $('crop-'+key).value = Math.round(crop.selection[key]);
   $('crop-h').readOnly = crop.ratio > 0;
   $('crop-output-quality').disabled = $('crop-format').value === 'png';
   syncToneControls();
 }

 function drawCrop() {
   if (!cropDialog.open || !crop || cropFrame) return;
   cropFrame = requestAnimationFrame(() => {
     cropFrame = 0;
     if (!cropDialog.open || !crop) return;
     const source = crop.compare ? crop.original : crop.work;
     const zoom = Number($('crop-zoom').value);
     const fit = Math.min((cropViewport.clientWidth-24)/source.width, (cropViewport.clientHeight-24)/source.height);
     const width = Math.max(1, source.width*fit*zoom);
     const height = Math.max(1, source.height*fit*zoom);
     const density = Math.min(window.devicePixelRatio || 1, 1700/Math.max(width,height));
     cropCanvas.style.width = width+'px';
     cropCanvas.style.height = height+'px';
     cropCanvas.width = Math.max(1, Math.round(width*density));
     cropCanvas.height = Math.max(1, Math.round(height*density));
     const ctx = cropCanvas.getContext('2d', {willReadFrequently:true});
     ctx.drawImage(source, 0, 0, cropCanvas.width, cropCanvas.height);
     if (!crop.compare) {
       imageTone.apply(cropCanvas, crop.tone);
       paintCropSelection(ctx, width, height);
     }
     const {w,h} = crop.selection;
     const size = geometry.outputSize(w, h, Number($('crop-output-edge').value) || 1920);
     const format = $('crop-format').value.replace('jpeg','jpg').toUpperCase();
     const summary = `${size.width} × ${size.height} px · ${format}`;
     if ($('crop-size').textContent !== summary) $('crop-size').textContent = summary;
   });
 }

 function paintCropSelection(ctx, width, height) {
   const work = workSize(), s = crop.selection;
   const sx = cropCanvas.width/work.width, sy = cropCanvas.height/work.height;
   const x = s.x*sx, y = s.y*sy, w = s.w*sx, h = s.h*sy;
   ctx.fillStyle = '#0008';
   ctx.beginPath();
   ctx.rect(0,0,cropCanvas.width,cropCanvas.height);
   ctx.rect(x,y,w,h);
   ctx.fill('evenodd');
   ctx.strokeStyle = '#fff';
   ctx.lineWidth = Math.max(1, 2*cropCanvas.width/width);
   ctx.strokeRect(x,y,w,h);
   ctx.fillStyle = '#fff';
   ctx.strokeStyle = '#0f4c81';
   const rx = 6*cropCanvas.width/width, ry = 6*cropCanvas.height/height;
   for (const [cx,cy] of [[x,y],[x+w,y],[x+w,y+h],[x,y+h]]) {
     ctx.fillRect(cx-rx,cy-ry,2*rx,2*ry);
     ctx.strokeRect(cx-rx,cy-ry,2*rx,2*ry);
   }
 }

 function cropPoint(event) {
   const rect = cropCanvas.getBoundingClientRect(), {width,height} = workSize();
   return {x:clampCrop((event.clientX-rect.left)/rect.width*width,0,width),
     y:clampCrop((event.clientY-rect.top)/rect.height*height,0,height)};
 }

 cropCanvas.addEventListener('pointerdown', event => {
   if (!crop || crop.compare || crop.saving || !event.isPrimary || event.button !== 0) return;
   event.preventDefault();
   cropCanvas.setPointerCapture(event.pointerId);
   const point = cropPoint(event), s = crop.selection, {width,height} = workSize();
   const corners = [[s.x,s.y],[s.x+s.w,s.y],[s.x+s.w,s.y+s.h],[s.x,s.y+s.h]];
   const threshold = 13*width/cropCanvas.getBoundingClientRect().width;
   const handle = corners.findIndex(corner => Math.hypot(corner[0]-point.x,corner[1]-point.y) <= threshold);
   if (handle >= 0) {
     const [x,y] = corners[(handle+2)%4];
     crop.drag = {anchor:{x,y}};
   } else if ((s.w < width || s.h < height) && point.x>s.x && point.x<s.x+s.w && point.y>s.y && point.y<s.y+s.h) {
     crop.drag = {start:point, selection:{...s}};
   } else {
     crop.drag = {anchor:point};
   }
 });
 cropCanvas.addEventListener('pointermove', event => {
   if (!crop?.drag || !event.isPrimary) return;
   const point = cropPoint(event), {width,height} = workSize(), drag = crop.drag;
   if (drag.anchor) {
     const next = geometry.dragRect(drag.anchor,point,width,height,crop.ratio);
     if (next.w < 1 || next.h < 1) return;
     crop.selection = next;
   } else {
     const s = drag.selection;
     crop.selection = {...s, x:clampCrop(s.x+point.x-drag.start.x,0,width-s.w),
       y:clampCrop(s.y+point.y-drag.start.y,0,height-s.h)};
   }
   drawCrop();
 });
 for (const name of ['pointerup','pointercancel','lostpointercapture']) cropCanvas.addEventListener(name, () => {
   if (!crop?.drag) return;
   crop.drag = null;
   syncCropInputs();
   recordCropStep();
 });

 function setCropCompare(value) {
   crop.compare = value;
   cropViewport.toggleAttribute('data-original', value);
   $('crop-compare').setAttribute('aria-pressed', String(value));
   $('crop-compare').textContent = value ? 'Bearbeitung anzeigen' : 'Original anzeigen';
   drawCrop();
 }

 function setCropSelection() {
   const {width,height} = workSize();
   crop.ratio = readCropRatio();
   crop.selection = geometry.fitRatio(width,height,crop.ratio);
   setCropCompare(false);
   syncCropInputs();
   recordCropStep();
 }

 function setCropField(field) {
   const input = $('crop-'+field), value = input.valueAsNumber;
   if (!Number.isFinite(value)) { syncCropInputs(); return; }
   const {width,height} = workSize(), s = crop.selection;
   if (field === 'x') s.x = clampCrop(value,0,width-s.w);
   if (field === 'y') s.y = clampCrop(value,0,height-s.h);
   if (field === 'w') {
     const maxWidth = crop.ratio ? Math.min(width-s.x,(height-s.y)*crop.ratio) : width-s.x;
     const minWidth = Math.min(maxWidth, Math.max(1,crop.ratio));
     s.w = clampCrop(value,minWidth,maxWidth);
     if (crop.ratio) s.h = s.w/crop.ratio;
   }
   if (field === 'h' && !crop.ratio) s.h = clampCrop(value,1,height-s.y);
   setCropCompare(false);
   syncCropInputs();
   recordCropStep();
 }

 for (const field of cropFields) $('crop-'+field).onchange = () => setCropField(field);
 const orientations = {
   'crop-rotate': ([a,b,c,d]) => [-b,a,-d,c],
   'crop-rotate-left': ([a,b,c,d]) => [b,-a,d,-c],
   'crop-flip': ([a,b,c,d]) => [-a,b,-c,d],
   'crop-flip-vertical': ([a,b,c,d]) => [a,-b,c,-d],
 };
 for (const [id,transform] of Object.entries(orientations)) $(id).onclick = () => {
   setCropOrientation(transform(crop.orientation));
   setCropSelection();
 };
 $('crop-full').onclick = () => { $('crop-ratio').value = '0'; setCropSelection(); };
 $('crop-undo').onclick = () => restoreCropStep(crop.step-1);
 $('crop-redo').onclick = () => restoreCropStep(crop.step+1);
 $('crop-reset').onclick = () => restoreCropStep(0);
 $('crop-compare').onclick = () => setCropCompare(!crop.compare);
 $('crop-zoom').onchange = drawCrop;
 $('crop-ratio').onchange = setCropSelection;
 for (const key of ['format','output-edge','output-quality']) $('crop-'+key).onchange = () => {
   syncCropInputs();
   recordCropStep();
   drawCrop();
 };
 new ResizeObserver(drawCrop).observe(cropViewport);

 cropDialog.addEventListener('cancel', event => { if (crop?.saving) event.preventDefault(); });
 cropDialog.addEventListener('close', () => { crop = null; });
 $('crop-save').onclick = async () => {
   if (!crop || crop.saving) return;
   const saveButton = $('crop-save'), closeButton = $('crop-close'), errorLine = $('crop-error');
   crop.saving = true;
   saveButton.disabled = closeButton.disabled = true;
   errorLine.hidden = true;
   try {
     const edge = $('crop-output-edge').valueAsNumber, quality = $('crop-output-quality').valueAsNumber;
     const format = $('crop-format').value, source = crop.item;
     if (!Number.isInteger(edge) || edge<100 || edge>6000 ||
         (format!=='png' && (!Number.isInteger(quality) || quality<50 || quality>95))) {
       throw new Error('Bitte eine Bildkante von 100 bis 6000 Pixeln und eine Qualität von 50 bis 95 % wählen.');
     }
     const s = crop.selection, size = geometry.outputSize(s.w,s.h,edge), out = document.createElement('canvas');
     out.width = size.width;
     out.height = size.height;
     const ctx = out.getContext('2d',{willReadFrequently:true});
     if (format === 'jpeg') {
       ctx.fillStyle = '#fff';
       ctx.fillRect(0,0,out.width,out.height);
     }
     ctx.imageSmoothingQuality = 'high';
     ctx.drawImage(crop.work,s.x,s.y,s.w,s.h,0,0,out.width,out.height);
     imageTone.apply(out,crop.tone);
     const mime = 'image/'+format;
     const blob = await new Promise(resolve => out.toBlob(resolve,mime,quality/100));
     if (blob?.type !== mime) throw new Error('Der Browser konnte dieses Dateiformat nicht erstellen.');
     if (blob.size>8*1024*1024) throw new Error('Die Kopie ist größer als 8 MB. Bitte Bildkante oder Qualität reduzieren.');
     const ext = format==='jpeg' ? 'jpg' : format;
     const name = (source.name || 'bild').replace(/\.[^.]+$/,'')+'-bearbeitet.'+ext;
     const item = await upload(new File([blob],name,{type:mime}),source.folder||'');
     const metadata = {...item,alt:source.alt||'',title:source.title||'',caption:source.caption||''};
     try {
       const data = await api('media_update',{item:metadata});
       Object.assign(item,data.item);
     } catch (error) {
       toast('Bildkopie gespeichert. Die Bildinformationen bitte in der Medienbibliothek prüfen.');
       closeDialog('crop-dialog');
       return;
     }
     closeDialog('crop-dialog');
     renderMedia();
     renderMediaDetails();
     toast('Bearbeitete Kopie gespeichert.');
   } catch (error) {
     errorLine.textContent = error.message;
     errorLine.hidden = false;
   } finally {
     if (crop) crop.saving = false;
     saveButton.disabled = closeButton.disabled = false;
   }
 };
 function openSeo(){
  const seo=state.doc.seo,root=$('seo-fields');root.replaceChildren();
  const snippet=el('div',{class:'seo-search-preview'}),snTitle=el('strong'),snPath=el('small'),snDesc=el('p');snippet.append(el('span',{class:'eyebrow',text:'Vorschau · tatsächliche Darstellung kann abweichen'}),snPath,snTitle,snDesc);root.append(snippet);
  function paint(){snTitle.textContent=seo.title||pageLabel;snDesc.textContent=seo.description||'Bitte eine hilfreiche Beschreibung ergänzen.';snPath.textContent=(boot.site_url||'')+'/'+(seo.slug||boot.page_entry?.file||'');}
  for(const [key,label,max,help] of [['title','Seitentitel',180,'Das wichtigste Thema zuerst. Empfehlung: ungefähr 50–60 Zeichen.'],['description','Beschreibung im Suchergebnis',500,'Kurz und konkret. Empfehlung: ungefähr 140–160 Zeichen.']]){const count=el('small',{class:'field-help',text:(seo[key]||'').length+' Zeichen'}),field=simpleField(label,key==='description'?'textarea':'text',seo[key]||'',value=>{seo[key]=value;changed();count.textContent=value.length+' Zeichen';paint();},{maxlength:max,help});field.append(count);root.append(field);}
  root.append(simpleField('Diese Seite zusätzlich von Suchmaschinen ausschließen','checkbox',seo.noindex,value=>{seo.noindex=value;changed();}));
  const addresses=el('details',{class:'editor-panel',open:true},[el('summary',{text:'Seitenadresse & Sprache'})]);
  addresses.append(simpleField('Lesbare Seitenadresse · optional','text',seo.slug||'',v=>{seo.slug=v;changed();paint();},{maxlength:120,help:'Zum Beispiel urlaub-am-meer oder entdecken/buchten, ohne Domain. Leer = bisherige PHP-Adresse. Änderungen gelten nach dem Veröffentlichen; alte lesbare Adressen werden weitergeleitet.'}));
  addresses.append(simpleField('Canonical-Adresse · optional','text',seo.canonical||'',v=>{seo.canonical=v;changed();},{maxlength:2000,help:'Leer lassen = automatisch die richtige Adresse ohne Reiseparameter. Nur für gezielte Ausnahmen eine vollständige HTTPS-Adresse eingeben.'}));
  addresses.append(simpleField('Sprache dieser Seite · optional','text',seo.language||'',v=>{seo.language=v;changed();},{maxlength:24,help:'Leer = Website-Vorgabe. Zum Beispiel de, de-DE, es, ca oder en. Übersetzt keine Inhalte.'}));
  addresses.append(simpleField('Optionale Keywords','text',seo.keywords||'',v=>{seo.keywords=v;changed();},{maxlength:500,help:'Kommagetrennte Themen. Leer = Website-Vorgabe. Kein Versprechen besserer Suchpositionen.'}));root.append(addresses);
  const social=el('details',{class:'editor-panel'},[el('summary',{text:'Vorschau beim Teilen'})]);for(const [key,label,max]of [['social_title','Eigener Social-Titel',180],['social_description','Eigene Social-Beschreibung',500],['image_alt','Beschreibung des Social-Bildes',300]])social.append(simpleField(label,key==='social_description'?'textarea':'text',seo[key]||'',v=>{seo[key]=v;changed();},{maxlength:max,help:'Leer = passende SEO-Angabe dieser Seite.'}));
  if(seo.image)social.append(el('img',{src:imageUrl(seo.image),alt:seo.image_alt||'Aktuelles Social-Vorschaubild',class:'seo-social-image'}));social.append(button('Vorschaubild auswählen',()=>openMedia(item=>{seo.image=item.src;if(!seo.image_alt)seo.image_alt=item.alt||item.title||'';changed();openSeo();})));if(seo.image)social.append(button('Vorschaubild entfernen',()=>{seo.image='';changed();openSeo();}));root.append(social);
  root.append(el('p',{class:'notice',text:'„Fertig“ schließt diese Einstellungen. Mit „Veröffentlichen“ übernehmen Sie den gespeicherten Entwurf auf der Website. Die globale Noindex-Sperre bleibt dabei erhalten.'}),el('a',{href:'pages_seo.php',target:'_blank',rel:'noopener',text:'SEO-Grundeinstellungen, robots.txt, Sitemap & Weiterleitungen'}));paint();openDialog('seo-dialog');
 }
 async function openVersions(){openDialog('versions-dialog');const root=$('versions-list');root.replaceChildren(el('p',{text:'Versionen werden geladen …'}));try{await flush();const {versions}=await api('versions');root.replaceChildren();if(!versions.length){root.append(el('p',{text:'Nach dem ersten Speichern erscheinen hier frühere Fassungen.'}));return;}const table=el('table',{class:'version-table'}),tbody=el('tbody');table.append(el('thead',{},[el('tr',{},['Zeitpunkt','Stand','Abschnitte','Aktion'].map(text=>el('th',{text,scope:'col'})))]),tbody);for(const v of versions)tbody.append(el('tr',{},[el('td',{text:v.time?new Date(v.time).toLocaleString('de-DE'):'Ursprüngliche Vorlage'}),el('td',{text:v.kind+' · Revision '+v.revision}),el('td',{text:v.blocks}),el('td',{},[button('Als Entwurf wiederherstellen',async()=>{if(!await confirmAction('Version wiederherstellen?','Diese Fassung wird als neuer Entwurf geladen. Die sichtbare Website bleibt unverändert.','Wiederherstellen'))return;try{await flush();const data=await api('restore',{revision:state.revision,version:v.id});state.doc=data.draft.doc;state.revision=data.draft.revision;state.dirty=false;state.selected=state.doc.blocks[0]?.id;render();refreshPreview();closeDialog('versions-dialog');status('Version als Entwurf geladen');toast('Version wiederhergestellt. Bitte in der Vorschau prüfen.');}catch(e){fail(e);}})])]));root.append(table);}catch(e){root.replaceChildren(el('p',{class:'notice error',text:e.message}));}}
 $('original-button').onclick=async()=>{if(!await confirmAction('Originalansicht verwenden?',boot.page_entry?.new?'Die Seite wird ausgeblendet. Ihr Entwurf bleibt gespeichert.':'Diese Seite verwendet wieder ihre ursprüngliche Website-Fassung. Ihr bearbeiteter Entwurf bleibt gespeichert.','Originalansicht aktivieren'))return;try{await flush();await api('original',{revision:state.revision});toast('Die ursprüngliche Website-Fassung ist aktiv. Ihr Entwurf bleibt erhalten.');closeDialog('versions-dialog');}catch(e){fail(e);}};
 $('save-button').onclick=()=>save(false).catch(fail);
 $('publish-button').onclick=async()=>{if(!await confirmAction(pageLabel+' veröffentlichen?','Der gespeicherte Entwurf wird auf der Testwebsite sichtbar. Die Suchmaschinensperre bleibt aktiv.','Jetzt übernehmen'))return;const b=$('publish-button');b.disabled=true;try{await flush();await api('publish',{revision:state.revision});window.dispatchEvent(new CustomEvent('goetten-draft-status',{detail:{draftRevision:state.revision,publishedRevision:state.revision}}));status('Dieser Entwurf ist veröffentlicht');toast(pageLabel+' übernommen. Die globale Suchmaschinensperre bleibt unverändert.');}catch(e){fail(e);}finally{b.disabled=false;}};
 document.addEventListener('click',event=>{const close=event.target.closest('[data-close]');if(close)closeDialog(close.dataset.close);const a=event.target.closest('[data-action]');if(!a)return;switch(a.dataset.action){case'previous-section':navigateEditorSection(-1);break;case'next-section':navigateEditorSection(1);break;case'show-selected-section':{document.body.classList.add('preview-open');const doc=previewFrame.contentDocument,id=state.selected,node=doc?.querySelector('[data-cms-editor-block="'+CSS.escape(id)+'"]')||doc?.getElementById('cms-'+id);if(node)previewSelect(id,false,true);else toast(selected()?.enabled?'Dieser Abschnitt ist in der Vorschau noch nicht enthalten. Bitte „Vorschau aktualisieren“ anklicken.':'Dieser Abschnitt ist ausgeblendet und wird deshalb nicht in der Vorschau angezeigt.',true);sizePreview();break;}case'add-block':openBlocks();break;case'open-gallery-block':{
     const gallery=state.doc.blocks.find(b=>b.type==='gallery'||b.type==='auto_gallery'||b.type==='slideshow'||(b.type==='original'&&/bilder|galerie/i.test(blockName(b))));
     if(gallery)previewSelect(gallery.id,false,true);
     else {openMedia();toast('Diese Seite hat noch keinen Galerieabschnitt. Unter „Abschnitt hinzufügen“ können Sie eine Bildergalerie auswählen.');}
     break;
   }case'open-media':openMedia().catch(fail);break;case'open-seo':openSeo();break;case'open-versions':openVersions();break;case'toggle-sections':document.body.classList.toggle('sections-hidden');break;case'toggle-preview':document.body.classList.toggle('preview-open');break;case'refresh-preview':flush().then(()=>refreshPreview()).catch(fail);break;case'replay-preview':{const id=state.selected;if(!id)return;flush().then(()=>{document.body.classList.add('preview-open');refreshPreview(id);}).catch(fail);break;}}});
 const designToggle=$('design-mode-toggle');
 const detailsToggle=$('design-details-toggle');
 const zoomControl=$('preview-zoom');
 designToggle?.addEventListener('click',()=>{
  const enabled=document.body.classList.toggle('design-mode');
  document.body.classList.add('preview-open');
  designToggle.setAttribute('aria-pressed',String(enabled));
  designToggle.textContent=enabled?'Seitenstruktur zeigen':'Vorschau vergrößern';
  if(document.body.classList.contains('workbench-mode')){document.body.classList.toggle('workbench-focus',enabled);document.body.classList.add('design-details-open');}
  if(!enabled){
   document.body.classList.remove('design-details-open');
   detailsToggle.setAttribute('aria-pressed','false');
  }
  if(enabled&&!directPreview)previewMode.click();
  if(document.body.classList.contains('workbench-mode'))window.GoettenDecorationEditor?.reposition();else window.GoettenDecorationEditor?.setDesignMode(enabled);
  sizePreview();
 });
 detailsToggle?.addEventListener('click',()=>{
  const open=document.body.classList.toggle('design-details-open');
  detailsToggle.setAttribute('aria-pressed',String(open));
 });
 zoomControl?.addEventListener('change',()=>{
  sizePreview();
  const node=window.GoettenDecorationEditor?.selectedPreviewNode();
  if(!node||!previewScrollPane)return;
  const frame=$('preview-frame'),rect=node.getBoundingClientRect();
  const left=frame.getBoundingClientRect().left-previewScrollPane.getBoundingClientRect().left+previewScrollPane.scrollLeft;
  const scale=Number(previewFrame.dataset.previewScale)||1;
  previewScrollPane.scrollLeft=left+(rect.left+rect.width/2)*scale-previewScrollPane.clientWidth/2;
 });
 let previewSize='desktop';
 const previewScrollPane=document.querySelector('.preview-scroll');
 let previewResizeFrame=0,previewGeometry='';
 function queuePreviewSize(){if(previewResizeFrame)return;previewResizeFrame=requestAnimationFrame(()=>{previewResizeFrame=0;sizePreview();});}
 function sizePreview(){
  const frame=$('preview-frame'),iframe=$('page-preview'),pane=previewScrollPane;
  if(!pane?.clientWidth)return;
  const width=previewSize==='phone'?390:previewSize==='tablet'?768:1440;
  const padding=getComputedStyle(pane);
  const availableWidth=Math.max(1,Math.floor(pane.clientWidth-parseFloat(padding.paddingLeft)-parseFloat(padding.paddingRight))-1);
  const zoom=zoomControl?.value;
  const scale=zoom&&zoom!=='fit'?Number(zoom)/100:Math.min(1,availableWidth/width);
  const availableHeight=Math.max(1,Math.floor(pane.clientHeight-parseFloat(padding.paddingTop)-parseFloat(padding.paddingBottom))-1);
  const fixed=document.body.classList.contains('workbench-mode')||document.body.classList.contains('design-mode')||matchMedia('(min-width:1101px)').matches;
  const height=fixed?Math.max(1,Math.floor(availableHeight/scale)):1100;
  const frameWidth=Math.ceil(width*scale),frameHeight=Math.ceil(height*scale);
  const geometry=[width,height,scale,frameWidth,frameHeight].join('|');
  if(geometry===previewGeometry)return;
  previewGeometry=geometry;
  frame.classList.toggle('preview-oversized',frameWidth>availableWidth);
  iframe.dataset.previewScale=String(scale);
  frame.style.width=frameWidth+'px';
  frame.style.height=frameHeight+'px';
  frame.style.minHeight='0';
  iframe.style.width=width+'px';
  iframe.style.height=height+'px';
  iframe.style.minHeight='0';
  iframe.style.transform='scale('+scale+')';
  window.GoettenDecorationEditor?.reposition();
  window.GoettenLayoutEditor?.reposition();
 }
 if(previewScrollPane&&typeof ResizeObserver!=='undefined')new ResizeObserver(queuePreviewSize).observe(previewScrollPane);
 document.querySelectorAll('[data-preview-size]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-preview-size]').forEach(n=>n.setAttribute('aria-pressed',String(n===b)));previewSize=b.dataset.previewSize;$('page-preview').className=previewSize==='desktop'?'':'preview-'+previewSize;sizePreview();if(document.body.classList.contains('design-mode'))renderEditor();}));
 // Export the current unsaved in-memory draft, including conflict recovery.
 document.querySelector('[data-draft-export]').addEventListener('click',event=>{event.preventDefault();storeRich();const blob=new Blob([JSON.stringify(state.doc,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='seite-'+pageId+'-entwurf.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
 const importButton=button('Entwurf importieren',()=>$('draft-import').click());document.querySelector('.sidebar-footer').append(importButton);
 $('draft-import').addEventListener('change',async event=>{const file=event.target.files[0];event.target.value='';if(!file)return;try{if(file.size>2000000)throw new Error('Diese Entwurfsdatei ist zu groß.');const doc=JSON.parse(await file.text());if(doc.id!==pageId||!Array.isArray(doc.blocks))throw new Error('Bitte einen exportierten Entwurf dieser Seite auswählen.');if(!await confirmAction('Entwurf importieren?','Die Datei wird nach Prüfung als neuer Entwurf gespeichert. Die veröffentlichte Website bleibt unverändert.','Importieren'))return;await flush();const data=await api('save',{doc,revision:state.revision,autosave:false});state.doc=data.draft.doc;state.revision=data.draft.revision;state.dirty=false;state.selected=state.doc.blocks[0]?.id;render();refreshPreview();status('Importierter Entwurf gesichert');toast('Entwurf importiert. Bitte die Vorschau prüfen.');}catch(e){fail(e);}});
 const pageSelect=$('page-select');if(pageSelect)pageSelect.addEventListener('change',async()=>{const target=pageSelect.value;pageSelect.disabled=true;try{await flush();window.location.href='pages.php?page='+encodeURIComponent(target);}catch(e){pageSelect.value=pageId;pageSelect.disabled=false;fail(e);}});
 window.addEventListener('beforeunload',event=>{storeRich();if(state.dirty){event.preventDefault();event.returnValue='';}});

 function gradientUI(label,owner,key,onUpdate=null){
  const gradient={enabled:false,from:'#0f4c81',to:'#e97451',angle:90,...owner[key]};
  const box=el('details',{class:'editor-panel editor-gradient'},[el('summary',{text:label})]);
  box.open=gradient.enabled;
  const controls=el('div',{class:'field-row'});
  const preview=el('div',{class:'editor-gradient-swatch','aria-hidden':'true'});
  const update=()=>{
   controls.hidden=!gradient.enabled;
   preview.hidden=!gradient.enabled;
   preview.style.background='linear-gradient('+gradient.angle+'deg,'+gradient.from+','+gradient.to+')';
  };
  const set=(field,value)=>{gradient[field]=value;owner[key]=gradient;update();onUpdate?.(gradient);changed();};
  box.append(simpleField('Verlauf verwenden','checkbox',gradient.enabled,v=>set('enabled',v)),preview,controls);
  controls.append(simpleField('Startfarbe','color',gradient.from,v=>set('from',v)),simpleField('Endfarbe','color',gradient.to,v=>set('to',v)),simpleField('Winkel · Grad','number',gradient.angle,v=>set('angle',Math.max(0,Math.min(360,v))),{min:0,max:360}));
  update();
  return box;
 }
 function sectionBackdropUI(settings){
  const panel=el('details',{class:'editor-panel'},[el('summary',{text:'Hintergrundbild & Verblassung'})]);
  const image=el('img',{class:'section-backdrop-thumbnail',alt:'',loading:'lazy'});
  const empty=el('p',{class:'field-help',text:'Kein Hintergrundbild ausgewählt.'});
  const fadeLabel=el('span');
  const fade=el('input',{type:'range',min:0,max:100,value:settings.background_fade??0});
  const fadeField=el('label',{class:'field'},[fadeLabel,fade]);
  const remove=button('Hintergrundbild entfernen',()=>{delete settings.background_image;delete settings.background_fade;fade.value=0;sync();changed();});
  function sync(){
   const path=settings.background_image;
   image.hidden=!path;
   if(path)image.src=imageUrl(path);
   else image.removeAttribute('src');
   empty.hidden=Boolean(path);
   fadeField.hidden=!path;
   remove.hidden=!path;
   fadeLabel.textContent='Verblassung · '+fade.value+' %';
  }
  fade.addEventListener('input',()=>{settings.background_fade=Number(fade.value);fadeLabel.textContent='Verblassung · '+fade.value+' %';changed();});
  panel.append(image,empty,el('div',{class:'actions'},[button('Hintergrundbild aus Medienbibliothek wählen',()=>openMedia(item=>{settings.background_image=item.src;sync();changed();}).catch(fail)),remove]),fadeField,
    el('p',{class:'field-help',text:'0 % zeigt das Bild kräftig, 100 % blendet es vollständig aus. Text und Buttons bleiben klar. Mit „Vorschau aktualisieren“ sehen Sie den Entwurf.'}));
  sync();
  return panel;
 }
 function titleLookUI(owner,key,label){
  const panel=el('details',{class:'editor-panel title-look-settings'},[el('summary',{text:label+' gestalten'})]);
  const look=owner[key]&&!Array.isArray(owner[key])?owner[key]:{};
  const set=(name,value)=>{look[name]=value;owner[key]=look;changed();};
  const row=el('div',{class:'field-row'});
  for(const [name,text,max,initial] of [['heading_size','Desktop · px',100,0],['heading_mobile_size','Handy · px',70,0],['strength','Effektstärke',12,3],['duration','Dauer · ms',1600,550],['delay','Verzögerung · ms',1200,0]])row.append(simpleField(text,'number',look[name]??initial,v=>set(name,v),{min:0,max}));
  panel.append(row);
  const colors=el('div',{class:'field-row'});
  colors.append(simpleField('Schriftfarbe','color',look.heading_color||'#0f4c81',v=>set('heading_color',v)),simpleField('Effektfarbe','color',look.accent||'#e97451',v=>set('accent',v)));
  panel.append(colors,simpleField('Wort oder Wortgruppe hervorheben','text',look.accent_word||'',v=>set('accent_word',v),{maxlength:90}));
  const effects=el('div',{class:'field-row'});
  for(const [name,text] of [['shadow','Schatten'],['outline','Kontur'],['glow','Leuchten'],['gradient','Farbverlauf'],['underline','Unterstreichung'],['highlight','Farbfläche']])effects.append(simpleField(text,'checkbox',Boolean(look[name]),v=>set(name,v)));
  panel.append(effects,simpleField('Animation beim Sichtbarwerden','select',look.animation||'none',v=>set('animation',v),{options:{none:'Keine',fade:'Einblenden',slide:'Von unten einschieben','slide-side':'Seitlich einschieben',zoom:'Leichter Zoom',reveal:'Von links aufdecken'}}));
  for(const [name,text] of [['animate_desktop','Animation auf Desktop und Tablet'],['animate_mobile','Animation auf dem Handy']])panel.append(simpleField(text,'checkbox',look[name]!==false,v=>set(name,v)));
  panel.append(el('p',{class:'field-help',text:'Schriftgröße 0 verwendet die Vorlage. Effekte lassen sich kombinieren. Mit „Animation testen“ lässt sich der Effekt in der Vorschau wiederholen. Auf der Website läuft er einmal beim Sichtbarwerden.'}),button('Gestaltung zurücksetzen',()=>{delete owner[key];changed();renderEditor();}));
  return panel;
 }
 function appearanceUI(settings,individual=false,allowTag=true){
  const panel=el('details',{class:'editor-panel appearance-settings'},[el('summary',{text:individual?'Überschriftenebene, Farbe & Größe':'Typografie, Sichtbarkeit & Effekte'})]);
  const tags={auto:'Vorlage beibehalten',h1:'H1 · Hauptüberschrift',h2:'H2 · Abschnitt',h3:'H3 · Unterabschnitt',h4:'H4',h5:'H5',h6:'H6'};
  if(allowTag)panel.append(simpleField('Überschriftenebene','select',settings.heading_tag||'auto',v=>{settings.heading_tag=v;changed();renderEditor();},{options:tags}));
  const row=el('div',{class:'field-row'});for(const [key,label,max] of [['heading_size','Überschrift · Desktop px (0 = Vorlage)',100],['heading_mobile_size','Überschrift · Handy px (0 = Vorlage)',70],['text_size','Fließtext px (0 = Vorlage)',36]])row.append(simpleField(label,'number',settings[key]||0,v=>{settings[key]=Math.max(0,Math.min(max,v));changed();},{min:0,max}));panel.append(row);
  for(const [key,label] of [['heading_color','Überschriftenfarbe'],['body_color','Fließtextfarbe']])panel.append(el('div',{class:'actions'},[simpleField(label,'color',settings[key]||'#0f4c81',v=>{settings[key]=v;changed();}),button('Vorlagenfarbe',()=>{settings[key]='';changed();renderEditor();})]));
  const fonts={inherit:'Wie Website',manrope:'Manrope · lokal',arial:'Arial',georgia:'Georgia',system:'Systemschrift'};panel.append(simpleField('Überschriftenschrift','select',settings.heading_font||'inherit',v=>{settings.heading_font=v;changed();},{options:fonts}),simpleField('Textausrichtung','select',settings.text_align||'inherit',v=>{settings.text_align=v;changed();},{options:{inherit:'Wie Vorlage',left:'Linksbündig',center:'Zentriert',right:'Rechtsbündig'}}));
  if(!individual){panel.append(simpleField('Fließtextschrift','select',settings.body_font||'inherit',v=>{settings.body_font=v;changed();},{options:fonts}));for(const [key,label] of [['show_desktop','Auf Desktop anzeigen'],['show_tablet','Auf Tablet anzeigen'],['show_mobile','Auf Handy anzeigen']])panel.append(simpleField(label,'checkbox',settings[key]!==false,v=>{settings[key]=v;changed();}));panel.append(simpleField('Einblendeffekt','select',settings.effect||'none',v=>{settings.effect=v;changed();},{options:{none:'Kein Effekt',fade:'Sanft einblenden',slide:'Leicht von unten',zoom:'Dezent vergrößern'}}),simpleField('Effektdauer · Millisekunden','number',settings.effect_duration||500,v=>{settings.effect_duration=v;changed();},{min:200,max:1200}),simpleField('Effektverzögerung · Millisekunden','number',settings.effect_delay||0,v=>{settings.effect_delay=v;changed();},{min:0,max:800}));}
  panel.append(el('p',{class:'field-help',text:'Die Überschriftenebene beschreibt die Struktur für Leser und Suchmaschinen. Jede Bildschirmansicht benötigt genau eine H1. Die Schriftgröße ist unabhängig davon einstellbar.'}));return panel;
 }
 function folderOptions(all=true){const options={};if(all)options['*']='Alle Medien';options['']='Ohne Ordner';const walk=(parent,depth)=>{for(const f of state.folders.filter(x=>x.parent===parent)){options[f.id]='— '.repeat(depth)+f.name;walk(f.id,depth+1);}};walk('',0);return options;}
 function renderFolderFilter(){const select=$('media-folder-filter');select.replaceChildren();for(const [value,label] of Object.entries(folderOptions()))select.append(el('option',{value,text:label}));select.value=state.mediaFolder;const target=$('media-batch-target'),chosen=target.value;target.replaceChildren();for(const[value,label]of Object.entries(folderOptions(false)))target.append(el('option',{value,text:label}));target.value=chosen||'';}
 $('media-folder-filter').addEventListener('change',e=>{state.mediaFolder=e.target.value;renderMedia();});
 $('media-create-folder').addEventListener('click',async()=>{try{const name=$('media-new-folder').value.trim();if(!name)throw new Error('Bitte einen Ordnernamen eingeben.');const result=await api('folder_create',{name,parent:state.mediaFolder==='*'?'':state.mediaFolder});state.folders=result.folders;state.mediaFolder=result.folder.id;$('media-new-folder').value='';renderFolderFilter();renderMedia();renderMediaDetails();toast('Medienordner erstellt. Vorhandene Bildadressen bleiben erhalten.');}catch(e){fail(e);}});
 const mediaOptions=boot.media_options||{};$('media-compress').checked=mediaOptions.compress!==false;$('media-long-edge').value=mediaOptions.long_edge||1920;$('media-quality').value=mediaOptions.quality||82;
 async function optimizeImage(file){
  if(file.type==='image/gif')return file;if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Bitte JPG, PNG, WebP oder GIF wählen.');
  let bitmap,url;try{if(typeof createImageBitmap==='function')bitmap=await createImageBitmap(file,{imageOrientation:'from-image'});else{url=URL.createObjectURL(file);bitmap=new Image();bitmap.src=url;await bitmap.decode();}
   const width=bitmap.width||bitmap.naturalWidth,height=bitmap.height||bitmap.naturalHeight;if(!width||!height||width*height>50000000)throw new Error('Bitte ein Foto bis 50 Megapixel wählen.');const edge=Math.max(800,Math.min(3200,Number($('media-long-edge').value)||1920)),scale=Math.min(1,edge/Math.max(width,height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Die Bildoptimierung ist in diesem Browser nicht verfügbar.');ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);const quality=Math.max(55,Math.min(95,Number($('media-quality').value)||82))/100;let blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));if(!blob)throw new Error('Das optimierte Bild konnte nicht erstellt werden.');if(scale===1&&blob.size>=file.size)return file;const ext=blob.type==='image/webp'?'webp':blob.type==='image/png'?'png':'jpg';return new File([blob],file.name.replace(/\.[^.]+$/,'')+'-optimiert.'+ext,{type:blob.type});
  }finally{if(bitmap&&typeof bitmap.close==='function')bitmap.close();if(url)URL.revokeObjectURL(url);}
 }
 $('template-save').onclick=async()=>{try{const block=selected();if(!block||block.type==='original')throw new Error('Bitte einen frei bearbeitbaren Abschnitt wählen.');await api('template_save',{name:$('template-name').value,block:clone(block)});closeDialog('template-dialog');toast('Abschnittsvorlage gespeichert.');}catch(e){fail(e);}};
 $('load-templates').onclick=async()=>{try{const data=await api('templates'),root=$('template-library');root.replaceChildren();if(!data.items.length)root.append(el('p',{text:'Noch keine eigenen Vorlagen. Einen Abschnitt auswählen und „Als Vorlage speichern“ verwenden.'}));for(const item of data.items)root.append(button(item.name,()=>{if(state.doc.blocks.length>=60)return;const b=clone(item.block);b.id=newId();const index=state.doc.blocks.findIndex(x=>x.id===state.selected);state.doc.blocks.splice(index+1,0,b);state.selected=b.id;changed();render();closeDialog('block-dialog');},true));}catch(e){fail(e);}};


 const cropPresets = {
   manual:{},
   natural:{brightness:105,contrast:104,saturation:108},
   shadows:{brightness:119,contrast:94,saturation:104},
   warm:{brightness:102,warmth:22},
   bw:{contrast:108,monochrome:100},
 };
 function syncToneControls() {
   for (const [key,value] of Object.entries(crop.tone)) {
     $('tone-'+key).value = value;
     $('tone-value-'+key).textContent = String(value);
   }
 }
 for (const [key,label,min,max] of [['brightness','Helligkeit',50,150],['contrast','Kontrast',50,150],
     ['saturation','Sättigung',0,200],['warmth','Farbtemperatur',-50,50],['monochrome','Schwarz-Weiß',0,100]]) {
   const input = el('input',{type:'range',id:'tone-'+key,min,max,value:imageTone.defaults()[key]});
   const output = el('output',{id:'tone-value-'+key,text:String(input.value)});
   input.addEventListener('input', () => {
     crop.tone[key] = Number(input.value);
     $('crop-preset').value = 'manual';
     output.textContent = input.value;
     setCropCompare(false);
   });
   input.addEventListener('change',recordCropStep);
   $('image-tone-controls').append(el('label',{class:'field'},[el('span',{text:label}),input,output]));
 }
 $('crop-preset').onchange = () => {
   crop.tone = {...imageTone.defaults(),...cropPresets[$('crop-preset').value]};
   syncToneControls();
   setCropCompare(false);
   recordCropStep();
 };
 $('image-tone-reset').onclick = () => {
   $('crop-preset').value = 'manual';
   $('crop-preset').onchange();
 };
 async function zipFolder(parent,path){let id=parent;for(const rawName of path.filter(x=>x&&x!=='.')){const name=rawName.trim().slice(0,80);let folder=state.folders.find(f=>f.parent===id&&f.name.toLocaleLowerCase('de')===name.toLocaleLowerCase('de'));if(!folder){const result=await api('folder_create',{name:name.slice(0,80),parent:id});state.folders=result.folders;folder=result.folder;}id=folder.id;}return id;}
 $('media-zip').addEventListener('change',async event=>{const input=event.target,file=input.files[0],progress=$('media-import-progress');if(!file)return;input.disabled=true;$('media-upload').disabled=true;let importId='',done=0;const errors=[];progress.hidden=false;progress.textContent='ZIP wird geprüft …';
  try{if(file.size>50*1024*1024)throw new Error('Die ZIP darf höchstens 50 MB groß sein.');const data=new FormData();data.append('csrf_token',boot.csrf);data.append('action','zip_prepare');data.append('file',file,file.name);const response=await fetch(apiBase,{method:'POST',credentials:'same-origin',body:data});let prepared;try{prepared=await response.json();}catch{throw new Error('Die ZIP konnte nicht hochgeladen werden. Bitte das Upload-Limit des Servers prüfen.');}if(!response.ok||!prepared.ok)throw new Error(prepared.error||'Die ZIP konnte nicht gelesen werden.');importId=prepared.id;
   if(!state.mediaLoaded){const media=await api('media');state.media=media.items;state.folders=media.folders||[];state.mediaLoaded=true;}
   const parent=state.mediaFolder==='*'?'':state.mediaFolder;
   for(const [i,entry] of prepared.files.entries()){progress.textContent='Bild '+(i+1)+' von '+prepared.files.length+' · '+entry.name;try{const r=await fetch(apiBase+'&action=zip_image&import='+encodeURIComponent(importId)+'&index='+entry.index,{credentials:'same-origin',cache:'no-store'});if(!r.ok)throw new Error('Bild nicht lesbar');const blob=await r.blob(),parts=entry.name.replace(/\\/g,'/').split('/'),name=parts.pop(),folder=$('zip-folders').checked?await zipFolder(parent,parts):parent;let image=new File([blob],name,{type:blob.type});if($('media-compress').checked)image=await optimizeImage(image);if(image.size>8*1024*1024)throw new Error('Bild nach Verarbeitung größer als 8 MB');await upload(image,folder);done++;}catch(e){errors.push(entry.name+': '+e.message);}}
   renderFolderFilter();renderMedia();progress.textContent=done+' Bilder importiert.'+(errors.length?' '+errors.length+' nicht importiert: '+errors.join(' · '):' Bitte Bildbeschreibungen ergänzen.');toast(done+' Bilder aus der ZIP übernommen.',!!errors.length);
  }catch(e){progress.textContent=e.message;fail(e);}finally{if(importId)try{await api('zip_finish',{import:importId});}catch{}input.disabled=false;$('media-upload').disabled=false;input.value='';}
 });

 window.GoettenPageEditor={state,selected,changed,renderList,renderEditor,refreshPreview,previewSelect,editPreviewField,setEditorTab,sizePreview,moveBlock,flush,confirmAction,el,button,simpleField,gradientUI,openMedia,apiBase,boot};render();if(new URLSearchParams(location.search).get('view')==='media')openMedia();status(boot.draft.updated_at?'Gespeicherter Entwurf geladen':'Originalvorlage · noch nicht verändert');
})();
