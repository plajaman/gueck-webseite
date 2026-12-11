/* Editor-only workbench. No visitor scripts, records or publication are changed. */
(()=>{'use strict';
 const api=window.GoettenPageEditor,frame=document.getElementById('page-preview');if(!api||!frame)return;
 const $=id=>document.getElementById(id),body=document.body,root=$('block-editor'),sidebar=document.querySelector('.section-sidebar'),pane=document.querySelector('.editor-workspace');
 const opened=new Set(),selection={id:'',path:''};let queued=false,dragId='',lastRendered='',pending=false;
 const plain=value=>String(value||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
 const name=b=>plain(b.content?.label||b.content?.heading||b.content?.section_heading||api.boot.schemas[b.type]?.label||'Abschnitt');
 const previewRoot=id=>frame.contentDocument?.querySelector('[data-cms-editor-block="'+CSS.escape(id)+'"]')||frame.contentDocument?.getElementById('cms-'+id);
 body.classList.add('workbench-mode','preview-open');
 const tools=api.el('details',{class:'workbench-menu'}),menu=api.el('div',{class:'workbench-menu-content'});
 tools.append(api.el('summary',{text:'Werkzeuge & Website'}),menu);
 const switchBar=document.querySelector('.page-switch-bar'),toolbar=document.querySelector('.app-toolbar'),pageLabel=$('page-select').closest('label');
 const controls=api.el('div',{class:'workbench-controls','aria-label':'Arbeitsfläche'});
 const treeToggle=api.button('Seitenstruktur',()=>{body.classList.toggle('workbench-tree-open');body.classList.remove('sections-hidden');api.sizePreview();});treeToggle.setAttribute('aria-expanded','true');
 const propertyToggle=api.button('Eigenschaften',()=>{body.classList.toggle('workbench-properties-hidden');propertyToggle.setAttribute('aria-expanded',String(!body.classList.contains('workbench-properties-hidden')));api.sizePreview();});propertyToggle.setAttribute('aria-expanded','true');
 controls.append(pageLabel,treeToggle,propertyToggle,tools);
 menu.append(document.querySelector('.toolbar-actions'));for(const child of [...switchBar.children])if(child.tagName==='A')menu.append(child);
 switchBar.hidden=true;toolbar.hidden=true;document.querySelector('.app-header').after(controls);
 document.querySelector('.app-heading h1').textContent='Webseiten gestalten';
 const status=$('status-label');document.querySelector('.header-actions').prepend(status);
 const previewToolbar=document.querySelector('.preview-toolbar');previewToolbar.querySelector('strong').textContent='Arbeitsfläche';$('design-mode-toggle').textContent='Vorschau vergrößern';
 const heading=document.querySelector('.design-panel-heading');heading.querySelector('strong').textContent='Eigenschaften';
 $('design-details-toggle').textContent='Abschnittseinstellungen';
 const inspector=api.el('div',{class:'workbench-inspector','aria-label':'Gewähltes Element'}),crumb=api.el('strong'),back=api.button('Alle Abschnittseinstellungen',()=>clearField());
 inspector.append(api.el('span',{class:'workbench-inspector-label',text:'Ausgewählt'}),crumb,back);$('editor-location').after(inspector);
 const hint=api.el('p',{class:'workbench-preview-hint',role:'status'});document.querySelector('.preview-context').after(hint);
 const tree=api.el('div',{class:'workbench-tree','aria-label':'Seitenstruktur'}),search=api.el('input',{type:'search','aria-label':'Seitenstruktur durchsuchen',placeholder:'Abschnitt oder Element suchen …'}),list=api.el('div');tree.append(search,list);$('section-list').before(tree);
 sidebar.querySelector('h2').textContent='Seitenstruktur';
 function dirtyPreview(){pending=true;hint.textContent='Struktur oder Gestaltung geändert. Für den vollständigen Stand „Vorschau aktualisieren“ wählen.';hint.hidden=false;}
 function clearField(){selection.id='';selection.path='';root.classList.remove('workbench-field-focus');root.querySelectorAll('.wb-focus-branch,.wb-active-field').forEach(n=>n.classList.remove('wb-focus-branch','wb-active-field'));inspector.hidden=true;api.setEditorTab('content',false);queue();}
 function focusField(path,kind,id=api.state.selected){
  if(api.state.selected!==id)api.previewSelect(id,false,true);
  selection.id=id;selection.path=path;lastRendered=id;
  const nodes=[...root.querySelectorAll('[data-editor-path]')],chosen=nodes.find(n=>n.dataset.editorPath===path)||[...root.querySelectorAll('[data-editor-detail]')].find(n=>n.dataset.editorDetail===path);if(!chosen){clearField();return;}
  root.querySelectorAll('.wb-focus-branch,.wb-active-field').forEach(n=>n.classList.remove('wb-focus-branch','wb-active-field'));
  chosen.classList.add('wb-active-field');for(let n=chosen.parentElement;n&&n!==root;n=n.parentElement)n.classList.add('wb-focus-branch');root.classList.add('workbench-field-focus');
  crumb.textContent=name(api.selected())+' › '+(chosen.dataset.editorLabel||chosen.querySelector(':scope>summary')?.textContent||(kind==='list-item'?'Eintrag':kind)||'Element');inspector.hidden=false;body.classList.remove('workbench-properties-hidden');propertyToggle.setAttribute('aria-expanded','true');
  pane.scrollTop=0;queue();
 }
 function chooseField(b,path,kind){api.previewSelect(b.id,false,true);api.editPreviewField(path,kind,false);focusField(path,kind,b.id);}
 function entries(fields,object,prefix='content',depth=0){
  if(depth>5||!object)return [];
  const nodes=[];
  for(const f of fields||[]){const value=object[f.key],path=prefix+'/'+f.key;
   if(f.type==='native_fields'){
    for(const n of value||[])nodes.push({label:plain(n.label),path:path+'/'+n.slot,kind:n.kind});
   }else if(f.type==='list'&&Array.isArray(value)){
    const children=value.map((row,i)=>({label:(i+1)+'. '+plain(row.heading||row.question||row.label||row.image?.alt||row.offer_key||'Eintrag'),path:path+'/'+i,kind:'list-item',children:entries(f.fields,row,path+'/'+i,depth+1)}));
    if(children.length)nodes.push({label:f.label,kind:'group',path,children});
   }else if(['text','textarea','html','image','url','file','icon','select','boolean','checkbox','number','date','color','range'].includes(f.type)){
    nodes.push({label:f.label,path,kind:f.type});
   }
  }return nodes;
 }
 function reorder(id,targetId,after){
  const blocks=api.state.doc.blocks,from=blocks.findIndex(b=>b.id===id),to=blocks.findIndex(b=>b.id===targetId);if(from<0||to<0||id===targetId)return;
  const [b]=blocks.splice(from,1),at=blocks.findIndex(b=>b.id===targetId)+(after?1:0);blocks.splice(at,0,b);api.state.selected=id;
  const node=previewRoot(id),target=previewRoot(targetId);if(node&&target&&node.parentNode===target.parentNode){if(after)target.after(node);else target.before(node);}else dirtyPreview();
  api.changed();api.renderList();api.renderEditor();api.previewSelect(id);window.GoettenBuilderEditing?.reinstall();queue();
 }
 function renderTree(){
  const scroll=sidebar.scrollTop,q=search.value.toLocaleLowerCase('de');list.replaceChildren();
  function matches(n){return n.label.toLocaleLowerCase('de').includes(q)||n.children?.some(matches);}
  function childRow(n,b,depth){
   if(q&&!matches(n))return null;const group=api.el('div',{class:'workbench-tree-node'}),row=api.el('div',{class:'workbench-tree-row'});row.style.setProperty('--tree-depth',depth);
   const key=b.id+'|'+n.path,expanded=!!q||opened.has(key),has=!!n.children?.length;
   const toggle=api.button(has?(expanded?'▾':'▸'):'·',()=>{if(opened.has(key))opened.delete(key);else opened.add(key);renderTree();});toggle.classList.add('workbench-tree-toggle');toggle.disabled=!has;toggle.setAttribute('aria-label',n.label+' '+(expanded?'einklappen':'aufklappen'));if(has)toggle.setAttribute('aria-expanded',String(expanded));
   const select=api.button(n.label,()=>{if(n.kind==='group'){if(opened.has(key))opened.delete(key);else opened.add(key);api.previewSelect(b.id,false,true);clearField();renderTree();}else chooseField(b,n.path,n.kind);});select.title=n.label;select.classList.add('workbench-tree-label');if(selection.id===b.id&&selection.path===n.path)select.setAttribute('aria-current','true');row.append(toggle,select);group.append(row);
   if(has&&expanded){const children=api.el('div',{class:'workbench-tree-children'});for(const c of n.children){const r=childRow(c,b,depth+1);if(r)children.append(r);}group.append(children);}return group;
  }
  for(const [index,b]of api.state.doc.blocks.entries()){
   const children=entries(api.boot.schemas[b.type]?.fields,b.content);for(const d of b.decorations||[])children.push({label:'Deko · '+plain(d.label||d.icon),kind:'decoration',path:'decorations/'+d.id});
   const item={label:name(b),children},active=api.state.selected===b.id;if(q&&!matches(item))continue;
   const section=api.el('div',{class:'workbench-tree-section'+(active?' is-selected':'')+(!b.enabled?' is-disabled':'')}),row=api.el('div',{class:'workbench-tree-row workbench-section-row',draggable:true});row.dataset.sectionId=b.id;
   const expanded=!!q||opened.has(b.id),toggle=api.button(expanded?'▾':'▸',()=>{if(opened.has(b.id))opened.delete(b.id);else opened.add(b.id);renderTree();});toggle.classList.add('workbench-tree-toggle');toggle.setAttribute('aria-label',name(b)+' Elemente');toggle.setAttribute('aria-expanded',String(expanded));
   const label=api.button((index+1)+'. '+name(b),()=>{clearField();api.previewSelect(b.id,false,true);body.classList.remove('workbench-properties-hidden');queue();});label.classList.add('workbench-tree-label');label.title=name(b);if(active)label.setAttribute('aria-current','true');
   const visibility=api.button(b.enabled?'◉':'○',()=>{b.enabled=!b.enabled;api.changed();api.renderEditor();dirtyPreview();});visibility.classList.add('workbench-tree-visibility');visibility.title=b.enabled?'Abschnitt ausblenden':'Abschnitt einblenden';visibility.setAttribute('aria-label',visibility.title+' · '+name(b));
   row.append(toggle,label,visibility);section.append(row);
   row.addEventListener('dragstart',e=>{dragId=b.id;e.dataTransfer.setData('text/plain',b.id);e.dataTransfer.effectAllowed='move';});row.addEventListener('dragover',e=>{if(!dragId||dragId===b.id)return;e.preventDefault();row.classList.toggle('drop-after',e.clientY>row.getBoundingClientRect().top+row.getBoundingClientRect().height/2);row.classList.add('drop-target');});row.addEventListener('dragleave',()=>row.classList.remove('drop-target','drop-after'));row.addEventListener('drop',e=>{if(!dragId)return;e.preventDefault();const id=dragId;dragId='';reorder(id,b.id,e.clientY>row.getBoundingClientRect().top+row.getBoundingClientRect().height/2);});row.addEventListener('dragend',()=>{dragId='';list.querySelectorAll('.drop-target').forEach(n=>n.classList.remove('drop-target','drop-after'));});
   if(expanded){const container=api.el('div',{class:'workbench-tree-children'});for(const c of children){if(c.kind==='decoration'){const btn=api.button(c.label,()=>{clearField();api.previewSelect(b.id,false,true);const node=frame.contentDocument?.querySelector('[data-decoration-id="'+CSS.escape(c.path.slice(12))+'"]');if(node){window.GoettenDecorationEditor?.selectInPreview(node);api.setEditorTab('extras',false);}});btn.classList.add('workbench-tree-decoration');container.append(btn);}else{const r=childRow(c,b,1);if(r)container.append(r);}}section.append(container);}
   list.append(section);
  }if(!list.children.length)list.append(api.el('p',{text:'Keine passenden Elemente.'}));sidebar.scrollTop=scroll;
 }
 function queue(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;if(lastRendered!==api.state.selected){lastRendered=api.state.selected;selection.id='';selection.path='';root.classList.remove('workbench-field-focus');inspector.hidden=true;}renderTree();treeToggle.setAttribute('aria-expanded',String(body.classList.contains('workbench-tree-open')&&!body.classList.contains('workbench-focus')));});}
 search.addEventListener('input',renderTree);
 window.addEventListener('goetten-editor-list',queue);window.addEventListener('goetten-editor-change',()=>{dirtyPreview();queue();});
 window.addEventListener('goetten-editor-render',()=>{queue();if(selection.id===api.state.selected&&selection.path)focusField(selection.path,'');});
 window.addEventListener('goetten-editor-decoration',()=>{selection.id='';selection.path='';root.classList.remove('workbench-field-focus');inspector.hidden=true;});
 window.addEventListener('goetten-editor-field',e=>focusField(e.detail.path,e.detail.kind,e.detail.blockId));
 document.querySelectorAll('[data-editor-view],#design-details-toggle').forEach(b=>b.addEventListener('click',()=>{selection.id='';selection.path='';root.classList.remove('workbench-field-focus');inspector.hidden=true;queue();}));
 $('design-mode-toggle').addEventListener('click',queue);
 // Live-update simple text fields only. OR price components and HTML never pass through this path.
 root.addEventListener('input',e=>{const group=e.target.closest('[data-editor-path]');if(!group||!['text','textarea'].includes(group.dataset.editorKind)||!['INPUT','TEXTAREA'].includes(e.target.tagName))return;const b=api.selected(),section=b&&previewRoot(b.id),path=group.dataset.editorPath;if(!section)return;const target=[...section.querySelectorAll('[data-cms-edit-path]')].find(n=>n.dataset.cmsEditPath===path&&n.dataset.cmsEditKind==='text');if(!target||target.closest('form,svg,table,[data-decoration-id]')||target.querySelector('input,select,button'))return;target.textContent=e.target.value;if(group.dataset.editorKind==='textarea')target.style.whiteSpace='pre-line';});
 frame.addEventListener('load',()=>{pending=false;hint.hidden=true;queue();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')){tools.open=false;if(selection.path){clearField();e.preventDefault();}}});
 document.addEventListener('click',e=>{if(tools.open&&!tools.contains(e.target))tools.open=false;});
 if(matchMedia('(min-width:1250px)').matches)body.classList.add('workbench-tree-open');
 inspector.hidden=true;hint.hidden=true;queue();api.sizePreview();
 window.GoettenWorkbench={entries,reorder,clearField,focusField};
})();
