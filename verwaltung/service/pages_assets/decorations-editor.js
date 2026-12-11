(()=>{'use strict';const api=window.GoettenPageEditor;if(!api)return;const {el,button,simpleField}=api,frame=document.getElementById('page-preview');let arranging=false,active='';
 const overlays=new WeakMap();
 let activeControls=null;
 const history=[];
 const geometryFields=['x','y','width','height','mobile_x','mobile_y','mobile_width','mobile_height','rotation','anchor','mobile_anchor','offset_x','offset_y','mobile_offset_x','mobile_offset_y'];
 const limit=(value,min,max)=>Math.max(min,Math.min(max,value));
 const round=value=>Math.round(value*10)/10;
 function isRound(item){return item.kind==='icon'||item.shape==='circle';}
 const minHeight=item=>item.url?44:24;
 function dimensions(item,mobile){
  const prefix=mobile?'mobile_':'';
  const fields=[[prefix+'x','Links · %',0,100],[prefix+'y','Oben · %',0,100],[prefix+'width','Breite · px',mobile?28:32,mobile?320:600]];
  if(!isRound(item))fields.push([prefix+'height','Höhe · px (0 = automatisch)',0,mobile?240:320]);
  fields.push(['rotation','Drehung · °',-180,180]);
  return fields;
 }
 function savePoint(item){
  const previous=geometryFields.map(key=>item[key]);
  return ()=>{
   if(geometryFields.every((key,index)=>item[key]===previous[index]))return false;
   history.push({id:item.id,previous});
   if(history.length>30)history.shift();
   return true;
  };
 }
 function undo(){
  const block=api.selected(),item=block?.decorations?.find(entry=>entry.id===active);
  if(!item)return;
  const index=history.findLastIndex(entry=>entry.id===item.id);
  if(index<0)return;
  const [{previous}]=history.splice(index,1);
  geometryFields.forEach((key,i)=>{
   if(previous[i]===undefined)delete item[key];else item[key]=previous[i];
  });
  const node=findNode(item);
  if(node)paintGeometry(node,item);
  installFrame();
  api.changed();
  api.renderEditor();
 }
 function keyboardUndo(event){
  if(!arranging||event.defaultPrevented||!(event.ctrlKey||event.metaKey)||event.shiftKey||event.key.toLowerCase()!=='z')return;
  if(event.target.closest('input,select,textarea,[contenteditable],dialog[open]'))return;
  event.preventDefault();
  undo();
 }
 document.addEventListener('keydown',keyboardUndo);
 const newid=()=> 'dec-'+crypto.getRandomValues(new Uint32Array(3)).join('-');
 const fresh=kind=>({id:newid(),kind,label:kind==='button'?'Mehr erfahren':kind==='icon'?'Symbol':'Unser Tipp',url:kind==='button'?'#':'',icon:kind==='icon'?'star':'',bg:'#e97451',fg:'#0f4c81',border:'#e97451',shape:'pill',x:75,y:15,mobile_x:70,mobile_y:15,width:kind==='icon'?64:160,mobile_width:kind==='icon'?48:140,font_size:18,mobile_font_size:16,radius:8,rotation:0,opacity:100,background_layer:false,z:8,stroke:2,new_tab:false});
 function render(block,root){if(!Array.isArray(block.decorations))block.decorations=[];const panel=el('details',{class:'editor-panel decorations-panel'});panel.open=arranging;panel.append(el('summary',{text:'Freie Buttons, Aufkleber, Bilder & Icons ('+block.decorations.length+')'}),el('p',{class:'field-help',text:'Element in der Vorschau auswählen und ziehen. An den Seiten Breite und Höhe ziehen, an den Ecken skalieren. Mit Alt das Einrasten vorübergehend lösen. Mit Tab zum Griff wechseln und mit den Pfeiltasten fein einstellen. Die Deckkraft bestimmt, wie stark die Deko verblasst.'}));
  const tools=el('div',{class:'actions'});for(const [kind,label] of [['button','Button hinzufügen'],['badge','Aufkleber hinzufügen'],['icon','Icon hinzufügen']]){const b=button(label,()=>{if(block.decorations.length>=20)return;const d=fresh(kind);block.decorations.push(d);active=d.id;api.changed();api.renderEditor();});b.disabled=block.decorations.length>=20;tools.append(b);}tools.append(button('Freigestelltes Bild hinzufügen',()=>{if(block.decorations.length>=20)return;api.openMedia(media=>{const d=fresh('image');d.image=media.src;d.label=media.alt||media.title||'Bildmotiv';d.icon='';d.shape='box';d.width=240;d.mobile_width=140;d.entrance='none';block.decorations.push(d);active=d.id;api.changed();api.renderEditor();}).catch(console.error);}));tools.append(button(arranging?'Anordnen beenden':'In der Vorschau anordnen',async()=>{arranging=!arranging;if(arranging&&!frame.contentDocument?.querySelector('[data-decoration-id]')){await api.flush();api.refreshPreview();}installFrame();api.renderEditor();}));panel.append(tools);
  for(const item of block.decorations){const d=el('details',{class:'repeater-item'});d.open=item.id===active;d.append(el('summary',{text:(item.kind==='icon'?'Icon':item.kind==='button'?'Button':item.kind==='image'?'Bildmotiv':'Aufkleber')+' · '+(item.label||item.icon)}));const body=el('div',{class:'repeater-body'});const update=(k,v)=>{item[k]=v;active=item.id;paintOpacity(item);const node=findNode(item);if(node)paintGeometry(node,item);api.changed();};body.append(simpleField(item.kind==='icon'?'Beschreibung des Icons':'Beschriftung','text',item.label,v=>update('label',v),{maxlength:150}),button('Reise- und Strandmotive / Icons wählen',()=>window.GoettenIconPicker.open(name=>{item.icon=name;active=item.id;api.changed();api.renderEditor();},'Urlaub & Reise')));if(item.icon)body.append(el('p',{text:'Icon: '+item.icon}),button('Icon entfernen',()=>{if(item.kind==='icon')block.decorations=block.decorations.filter(x=>x.id!==item.id);else item.icon='';api.changed();api.renderEditor();}));if(item.kind==='button'||item.kind==='icon')body.append(simpleField('Linkziel · bei Icons optional','text',item.url,v=>update('url',v)),simpleField('In neuem Tab öffnen','checkbox',item.new_tab,v=>update('new_tab',v)));
   if(!['icon','image'].includes(item.kind))body.append(simpleField('Form','select',item.shape,v=>update('shape',v),{options:{pill:'Abgerundet',box:'Rechteck',circle:'Kreis',ribbon:'Band'}}));
   if(item.kind==='image')body.append(button('Bildmotiv ersetzen',()=>api.openMedia(media=>{item.image=media.src;api.changed();api.renderEditor();}).catch(console.error)),simpleField('Motiv einblenden','select',item.entrance||'none',v=>update('entrance',v),{options:{none:'Keine Bewegung',fade:'Sanft erscheinen',left:'Von links',right:'Von rechts',up:'Von unten',zoom:'Einzoomen'}}),el('p',{class:'field-help',text:'Transparente PNG-/WebP-Motive behalten ihre Freistellung. Wie andere Deko frei ziehen, skalieren, drehen und verblassen.'}));
   body.append(anchorFields(item,update,false),anchorFields(item,update,true));
   const colors=el('div',{class:'field-row'});for(const [key,label] of (item.kind==='icon'?[['fg','Iconfarbe']]:[['bg','Hintergrundfarbe'],['fg','Schrift-/Iconfarbe'],['border','Rahmenfarbe']]))colors.append(simpleField(label,'color',item[key],v=>update(key,v)));if(item.kind!=='image')body.append(colors);
   for(const [title,fields] of [['Desktop',[['x','Links/rechts · %',0,100],['y','Oben/unten · %',0,100],['width','Breite · px',32,600],['height','Höhe · px (0 = automatisch)',0,320],['font_size','Schriftgröße · px',12,48]]],['Handy',[['mobile_x','Links/rechts · %',0,100],['mobile_y','Oben/unten · %',0,100],['mobile_width','Breite · px',28,320],['mobile_height','Höhe · px (0 = automatisch)',0,240],['mobile_font_size','Schriftgröße · px',12,32]]],['Weitere Einstellungen',[['rotation','Drehung · Grad',-180,180],['opacity','Deckkraft · %',0,100],['radius','Eckenradius · px',0,100],['z','Reihenfolge im Vordergrund',1,30],['stroke','Icon-Strichstärke',.5,5]]]]){const g=el('fieldset',{},[el('legend',{text:title})]),row=el('div',{class:'field-row'});for(const [key,label,min,max] of fields){if((item.kind==='icon'&&key.includes('font'))||(isRound(item)&&key.includes('height')))continue;if(item.kind!=='icon'&&key==='stroke'&&!item.icon)continue;row.append(simpleField(label,'number',item[key]??(key==='opacity'?100:0),v=>update(key,v),{min,max,step:key==='stroke'?.1:1}));}g.append(row);body.append(g);}
   if(!['icon','image'].includes(item.kind))body.append(api.gradientUI('Hintergrundverlauf',item,'background_gradient',g=>{
    const node=frame.contentDocument?.querySelector('[data-decoration-id="'+CSS.escape(item.id)+'"]');
    if(node){if(g.enabled)node.style.setProperty('--deco-gradient','linear-gradient('+g.angle+'deg,'+g.from+','+g.to+')');else node.style.removeProperty('--deco-gradient');}
   }));
   if(item.kind!=='image')body.append(api.gradientUI(item.kind==='icon'?'Icon-Farbverlauf':'Verlauf für Schrift und Icon',item,'foreground_gradient'));
   body.append(simpleField('Hinter dem Abschnittstext platzieren','checkbox',Boolean(item.background_layer),v=>update('background_layer',v)));
   body.append(el('div',{class:'actions'},[button('Duplizieren',()=>{if(block.decorations.length>=20)return;const copy=JSON.parse(JSON.stringify(item));copy.id=newid();copy.x=Math.min(95,copy.x+5);copy.y=Math.min(95,copy.y+5);copy.mobile_x=Math.min(95,copy.mobile_x+5);copy.mobile_y=Math.min(95,copy.mobile_y+5);block.decorations.push(copy);active=copy.id;api.changed();api.renderEditor();}),button('Element entfernen',()=>{block.decorations=block.decorations.filter(x=>x.id!==item.id);api.changed();api.renderEditor();})]));d.append(body);panel.append(d);
  }root.append(panel);
 }
 function current(node){const block=api.state.doc.blocks.find(b=>b.id===node.dataset.cmsBlockId);return{block,item:block?.decorations?.find(d=>d.id===node.dataset.decorationId)};}
 function coords(doc){return doc.defaultView.matchMedia('(max-width:760px)').matches?['mobile_x','mobile_y']:['x','y'];}
 function findNode(item){return frame.contentDocument?.querySelector('[data-decoration-id="'+CSS.escape(item.id)+'"]');}
 function paintGeometry(node,item){
  for(const key of geometryFields.filter(key=>!key.includes('anchor')&&!key.includes('offset'))){
   const unit=key==='rotation'?'deg':/^[xy]$/.test(key.split('_').at(-1))?'%':'px';
   const property='--deco-'+key.replace('_','-');
   if(item[key]===undefined||key.endsWith('height')&&!item[key])node.style.removeProperty(property);
   else node.style.setProperty(property,item[key]+unit);
  }
  paintAnchors(node,item);
 }
 function anchorFields(item,update,mobile){const prefix=mobile?'mobile_':'';const box=el('div',{class:'deco-anchor-fields'});box.append(simpleField('Bezug der Position','select',item.anchor_target||'section',v=>{item.anchor_target=v;const node=findNode(item),root=node?.closest('[data-cms-editor-block]')||frame.contentDocument?.getElementById('cms-'+api.selected().id);if(node&&root){const host=v==='card'?root.querySelector('.cms-feature,.travel-card,.cms-column-box,.discovery-matrix-card')||root:root;host.classList.add('cms-decoration-host');host.append(node);}update('anchor_target',v);},{options:{section:'Gesamter Abschnitt',card:'Erste Karte / Bild-Text-Fläche'}}),simpleField(mobile?'Handy-Anker':'Desktop-Anker','select',item[prefix+'anchor']||'free',v=>update(prefix+'anchor',v),{options:{free:'Frei verschiebbar','top-left':'Oben links','top-right':'Oben rechts','bottom-left':'Unten links','bottom-right':'Unten rechts',center:'Mitte'}}));const row=el('div',{class:'deco-dimensions'});for(const[k,label]of [['offset_x','Randabstand waagerecht · px'],['offset_y','Randabstand senkrecht · px']])row.append(simpleField(label,'number',item[prefix+k]??20,v=>update(prefix+k,limit(Number(v),0,240)),{min:0,max:240}));box.append(row,simpleField('Deko gegen versehentliches Verschieben sperren','checkbox',Boolean(item.locked),v=>{item.locked=v;update('locked',v);}),simpleField('Auf dem Handy ausblenden','checkbox',Boolean(item.hide_mobile),v=>update('hide_mobile',v)));return box;}
 function paintAnchors(node,item){for(const prefix of ['','mobile_']){const css=prefix?'--deco-mobile-':'--deco-',a=item[prefix+'anchor']||'free',x=Number(item[prefix+'offset_x']??20),y=Number(item[prefix+'offset_y']??20);let left,top,tx,ty;if(a==='free'){left='clamp(calc(min(var(--active-deco-width),95%)/2),var(--active-deco-x),calc(100% - min(var(--active-deco-width),95%)/2))';top='var(--active-deco-y)';tx=ty='-50%';}else if(a==='center'){left=top='50%';tx=ty='-50%';}else{const right=a.endsWith('right'),bottom=a.startsWith('bottom');left=right?'calc(100% - '+x+'px)':x+'px';top=bottom?'calc(100% - '+y+'px)':y+'px';tx=right?'-100%':'0%';ty=bottom?'-100%':'0%';}for(const[k,v]of Object.entries({left,top,tx,ty}))node.style.setProperty(css+k,v);}node.classList.toggle('cms-decoration-hide-mobile',Boolean(item.hide_mobile));}
 function releaseAnchor(node,item){const mobile=coords(node.ownerDocument)[0]==='mobile_x',prefix=mobile?'mobile_':'',host=node.closest('.cms-decoration-host');if(!host||!(item[prefix+'anchor']&&item[prefix+'anchor']!=='free'))return;const r=node.getBoundingClientRect(),h=host.getBoundingClientRect();item[prefix+'x']=limit((r.left+r.width/2-h.left)/h.width*100,0,100);item[prefix+'y']=limit((r.top+r.height/2-h.top)/h.height*100,0,100);item[prefix+'anchor']='free';paintGeometry(node,item);}
 function paintOpacity(item){
  const node=findNode(item);
  if(node){node.style.setProperty('--deco-opacity',String((item.opacity??100)/100));node.classList.toggle('deco-is-transparent',Number(item.opacity)===0);}
 }
 function opacityField(item,doc=document){
  const wrap=doc.createElement('label'),slider=doc.createElement('input'),number=doc.createElement('output');
  wrap.className='deco-opacity-control';wrap.append('Deckkraft ');
  slider.type='range';slider.min='0';slider.max='100';slider.value=item.opacity??100;
  slider.setAttribute('aria-label','Deckkraft der Dekoration');
  number.textContent=slider.value+' %';
  slider.addEventListener('input',()=>{item.opacity=Number(slider.value);number.textContent=slider.value+' %';paintOpacity(item);api.changed();});
  wrap.append(slider,number);
  return wrap;
 }
 function alignTools(item){const tools=el('div',{class:'deco-align-tools','aria-label':'Freies Element ausrichten'});
  for(const [action,label]of [['left','Links'],['center','Mitte'],['right','Rechts'],['top','Oben'],['middle','Vertikal mittig'],['bottom','Unten'],['front','Nach vorne'],['back','Nach hinten']])tools.append(button(label,()=>{const node=findNode(item),host=node?.offsetParent;if(!node||!host)return;const before=savePoint(item),mobile=frame.contentWindow.matchMedia('(max-width:760px)').matches,prefix=mobile?'mobile_':'',rect=node.getBoundingClientRect(),h=host.getBoundingClientRect();if(action==='front'||action==='back'){item.background_layer=action==='back';item.z=action==='front'?30:1;node.style.setProperty('--deco-z',item.z);node.classList.toggle('cms-decoration-background',item.background_layer);}else{releaseAnchor(node,item);const x=prefix+'x',y=prefix+'y';const edgeX=Math.min(50,rect.width/h.width*50),edgeY=Math.min(50,rect.height/h.height*50);if(['left','center','right'].includes(action))item[x]=action==='left'?edgeX:action==='right'?100-edgeX:50;else item[y]=action==='top'?edgeY:action==='bottom'?100-edgeY:50;before();paintGeometry(node,item);}api.changed();installFrame();}));return tools;}
 function quickEdit(block,root){
  const item=block.decorations?.find(d=>d.id===active);
  if(!item){
   if(document.body.classList.contains('design-mode'))root.append(el('p',{class:'deco-quick-edit',text:'Klicke auf einen Button, Aufkleber oder ein Icon in der Vorschau. Neue Elemente findest du unter „Alle Einstellungen“.'}));
   return;
  }
  const quick=el('div',{class:'editor-panel deco-quick-edit'},[el('strong',{text:item.label||item.icon||'Dekoration'}),opacityField(item),alignTools(item)]);
  if(document.body.classList.contains('design-mode')){
   const mobile=frame.contentDocument?.defaultView?.matchMedia('(max-width:760px)').matches??false;
   const grid=el('div',{class:'deco-dimensions'});
   for(const [key,label,min,max] of dimensions(item,mobile))grid.append(simpleField(label,'number',item[key]??0,value=>{
    const remember=savePoint(item);
    item[key]=limit(value,key.endsWith('height')&&value>0?minHeight(item):min,max);
    if(!remember())return;
    const node=findNode(item);
    if(node)paintGeometry(node,item);
    installFrame();
    api.changed();
   },{min,max}));
   const update=(key,value)=>{item[key]=value;const node=findNode(item);if(node)paintGeometry(node,item);api.changed();installFrame();};
   quick.append(grid,anchorFields(item,update,mobile),button('Letzte Bewegung rückgängig',undo));
  }
  quick.append(button('Alle Einstellungen dieses Elements',()=>{
   if(document.body.classList.contains('design-mode')&&!document.body.classList.contains('design-details-open'))document.getElementById('design-details-toggle').click();
   root.querySelector('.decorations-panel .repeater-item[open]')?.scrollIntoView({block:'nearest'});
  }));
  root.append(quick);
 }
 function selectInPreview(node){
  const {block,item}=current(node);
  if(!block||!item)return;
  active=item.id;
  window.dispatchEvent(new CustomEvent('goetten-editor-decoration'));
  api.state.selected=block.id;
  arranging=true;
  api.renderEditor();
  installFrame();
 }
 function decorationControls(doc){
  if(overlays.has(doc))return overlays.get(doc);
  activeControls?.dispose();
  const overlay=document.createElement('div');
  overlay.hidden=true;
  overlay.setAttribute('data-cms-decoration-tools','');
  overlay.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:2147483647;';
  const guideX=document.createElement('div'),guideY=document.createElement('div');
  guideX.hidden=guideY.hidden=true;
  guideX.style.cssText='position:absolute;border-left:2px dashed #0088ca;';
  guideY.style.cssText='position:absolute;border-top:2px dashed #0088ca;';
  const measure=document.createElement('output');measure.style.cssText='position:absolute;padding:5px 9px;background:#0f4c81;color:white;border-radius:5px;font:600 12px/1.4 Arial;white-space:nowrap;pointer-events:none';overlay.append(guideX,guideY,measure);
  let selectedNode=null;
  let gesture=null, cancelGesture=null;
  const previewScale=()=>frame.getBoundingClientRect().width/(frame.offsetWidth||1)||1;
  const toParent=rect=>{const f=frame.getBoundingClientRect(),scale=previewScale();return {left:f.left+rect.left*scale,top:f.top+rect.top*scale,width:rect.width*scale,height:rect.height*scale};};
  const grips=[];
  const modes=[
   [-1,-1,'Oben links skalieren'],[1,-1,'Oben rechts skalieren'],
   [-1,1,'Unten links skalieren'],[1,1,'Unten rechts skalieren'],
   [1,0,'Breite ziehen'],[0,1,'Höhe ziehen'],[0,-1,'Drehen',true]
  ];
  function axes(item){
   const angle=item.rotation*Math.PI/180;
   return {c:Math.cos(angle),s:Math.sin(angle)};
  }
  function place(){
   const item=selectedNode&&current(selectedNode).item;
   if(!arranging||!selectedNode?.isConnected||!item||item.locked){overlay.hidden=true;return;}
   const rect=toParent(selectedNode.getBoundingClientRect()),f=frame.getBoundingClientRect(),vw=document.documentElement.clientWidth,vh=document.documentElement.clientHeight;
   rect.right=rect.left+rect.width;rect.bottom=rect.top+rect.height;
   overlay.hidden=rect.bottom<Math.max(0,f.top)||rect.top>Math.min(vh,f.bottom)||rect.right<Math.max(0,f.left)||rect.left>Math.min(vw,f.right);
   if(overlay.hidden)return;
   measure.textContent=selectedNode.offsetWidth+' × '+selectedNode.offsetHeight+' px · '+(item.rotation||0)+'°';measure.style.left=limit(rect.left,4,vw-220)+'px';measure.style.top=limit(rect.bottom+52,4,vh-30)+'px';
   const scale=previewScale();
   const size=32;
   const {c,s}=axes(item);
   const centerX=rect.left+rect.width/2,centerY=rect.top+rect.height/2;
   const halfWidth=Math.max(selectedNode.offsetWidth*scale/2+size*.55,size*1.5);
   const halfHeight=Math.max(selectedNode.offsetHeight*scale/2+size*.55,size*1.5);
   const positions=[];
   for(const {handle,x,y,rotate} of grips){
    const hidden=isRound(item)&&!rotate&&(x===0||y===0);
    handle.style.display=hidden?'none':'grid';
    if(hidden)continue;
    const hx=x*halfWidth,hy=y*(halfHeight+(rotate?size*1.15:0));
    positions.push({handle,rotate,left:centerX+hx*c-hy*s-size/2,top:centerY+hx*s+hy*c-size/2});
   }
   // Shift the set as a whole at viewport edges, so grips keep their spacing.
   const correction=(key,extent)=>{
    const low=Math.min(...positions.map(pos=>pos[key]));
    const high=Math.max(...positions.map(pos=>pos[key]))+size;
    return high-low>extent-4?0:limit(0,2-low,extent-2-high);
   };
   const dx=correction('left',vw),dy=correction('top',vh);
   for(const {handle,rotate,left,top} of positions){
    handle.style.width=handle.style.height=size+'px';
    handle.style.fontSize=(rotate?size*.58:size*.46)+'px';
    handle.style.left=left+dx+'px';
    handle.style.top=top+dy+'px';
   }
  }
  function resize(item,node,mobile,x,y,dx,dy,initial){
   const width=mobile?'mobile_width':'width',height=mobile?'mobile_height':'height';
   const {c,s}=axes(item);
   const localX=dx*c+dy*s,localY=-dx*s+dy*c;
   if(isRound(item)){
    const change=(localX*x+localY*y)/2;
    item[width]=limit(Math.round(initial.width+change*2),mobile?28:32,mobile?320:600);
   }else{
    if(x)item[width]=limit(Math.round(initial.width+x*localX*2),mobile?28:32,mobile?320:600);
    if(y)item[height]=limit(Math.round(initial.height+y*localY*2),minHeight(item),mobile?240:320);
   }
   paintGeometry(node,item);place();
  }
  function commit(remember){if(remember())api.changed();api.renderEditor();}
  for(const [x,y,label,rotate] of modes){
   const handle=document.createElement('button');
   handle.type='button';handle.textContent=rotate?'↻':x===0?'↕':y===0?'↔':x===y?'⤡':'⤢';
   handle.dataset.cmsGrip=rotate?'rotate':'resize';
   handle.title=label;handle.setAttribute('aria-label',label);
   handle.style.cssText='position:absolute;pointer-events:auto;box-sizing:border-box;display:grid;place-items:center;padding:0;border:2px solid #0f4c81;border-radius:6px;background:white;color:#0f4c81;font-family:Arial;font-weight:bold;line-height:1;box-shadow:0 1px 5px #00263e6b;touch-action:none;';
   handle.style.cursor=rotate?'grab':x===0?'ns-resize':y===0?'ew-resize':x===y?'nwse-resize':'nesw-resize';
   overlay.append(handle);
   grips.push({handle,x,y,rotate});
   handle.addEventListener('keydown',event=>{
    const delta={ArrowRight:1,ArrowUp:-1,ArrowLeft:-1,ArrowDown:1}[event.key];
    const node=selectedNode,item=node&&current(node).item;
    if(!delta||!item)return;
    event.preventDefault();
    const remember=savePoint(item),mobile=coords(doc)[0]==='mobile_x',step=delta*(event.shiftKey?10:2);
    if(rotate){item.rotation=limit(item.rotation+step,-180,180);paintGeometry(node,item);place();}
    else{
     const width=mobile?'mobile_width':'width',height=mobile?'mobile_height':'height';
     const vertical=event.key==='ArrowUp'||event.key==='ArrowDown';
     if(isRound(item)||(x&&(!vertical||!y)))item[width]=limit(node.offsetWidth+step,mobile?28:32,mobile?320:600);
     else if(y)item[height]=limit(node.offsetHeight+step,minHeight(item),mobile?240:320);
     paintGeometry(node,item);place();
    }
    commit(remember);
   });
   handle.addEventListener('pointerdown',event=>{
    const node=selectedNode,item=node&&current(node).item;
    if(!item||item.locked||event.button!==0||gesture)return;
    event.preventDefault();event.stopPropagation();handle.focus({preventScroll:true});
    const remember=savePoint(item),rect=toParent(node.getBoundingClientRect());
    const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
    const angle=(e)=>Math.atan2(e.clientY-cy,e.clientX-cx)*180/Math.PI;
    const initial={width:node.offsetWidth,height:node.offsetHeight,rotation:item.rotation,angle:angle(event)};
    const mobile=coords(doc)[0]==='mobile_x';
    const move=e=>{
     if(e.pointerId!==event.pointerId)return;
     if(rotate){item.rotation=round(((initial.rotation+angle(e)-initial.angle+540)%360)-180);paintGeometry(node,item);place();}
     else resize(item,node,mobile,x,y,(e.clientX-event.clientX)/previewScale(),(e.clientY-event.clientY)/previewScale(),initial);
    };
    const finish=e=>{
     if(e.pointerId!==event.pointerId)return;
     if(!gesture)return;
     gesture=null;cancelGesture=null;overlay.style.pointerEvents='none';
     document.removeEventListener('pointermove',move,true);
     document.removeEventListener('pointerup',finish,true);
     document.removeEventListener('pointercancel',finish,true);
     handle.removeEventListener('lostpointercapture',finish);
     window.removeEventListener('blur',cancel);
     try{if(handle.hasPointerCapture(event.pointerId))handle.releasePointerCapture(event.pointerId);}catch{}
     commit(remember);
    };
    const cancel=()=>finish({pointerId:event.pointerId});
    gesture=handle;cancelGesture=cancel;overlay.style.pointerEvents='auto';
    document.addEventListener('pointermove',move,true);
    document.addEventListener('pointerup',finish,true);
    document.addEventListener('pointercancel',finish,true);
    handle.addEventListener('lostpointercapture',finish);
    window.addEventListener('blur',cancel);
    try{handle.setPointerCapture(event.pointerId);}catch{}
   });
  }
  const select=node=>{selectedNode=node;place();};
  select.guides=(rect,x,y)=>{
   guideX.hidden=x===null;guideY.hidden=y===null;
   if(rect)rect=toParent(rect);
   if(x!==null)Object.assign(guideX.style,{left:rect.left+rect.width*x/100+'px',top:rect.top+'px',height:rect.height+'px'});
   if(y!==null)Object.assign(guideY.style,{top:rect.top+rect.height*y/100+'px',left:rect.left+'px',width:rect.width+'px'});
  };
  document.body.append(overlay);
  document.addEventListener('scroll',place,{capture:true,passive:true});
  window.addEventListener('resize',place);
  doc.addEventListener('scroll',place,{capture:true,passive:true});
  doc.addEventListener('keydown',keyboardUndo);
  doc.defaultView.addEventListener('resize',place);
  select.dispose=()=>{cancelGesture?.();overlay.remove();document.removeEventListener('scroll',place,true);window.removeEventListener('resize',place);doc.removeEventListener('scroll',place,true);doc.removeEventListener('keydown',keyboardUndo);doc.defaultView?.removeEventListener('resize',place);};
  activeControls=select;
  overlays.set(doc,select);
  return select;
 }
 function installFrame(){
  let doc;
  try{doc=frame.contentDocument;}catch{return;}
  if(!doc?.body)return;
  doc.body.classList.toggle('cms-decoration-editing',arranging);
  const nodes=[...doc.querySelectorAll('[data-decoration-id]')],select=decorationControls(doc);
  select(arranging?nodes.find(node=>node.dataset.decorationId===active):null);
  for(const node of nodes){
   node.classList.toggle('deco-is-transparent',Number(current(node).item?.opacity)===0);
   node.tabIndex=arranging?0:(node.tagName==='A'?0:-1);
   if(node.dataset.dragInstalled)continue;
   node.dataset.dragInstalled='true';
   node.addEventListener('focus',()=>{
    if(!arranging)return;
    const {block,item}=current(node);
    if(item){api.state.selected=block.id;active=item.id;select(node);api.renderEditor();}
   });
   node.addEventListener('click',e=>{if(arranging){e.preventDefault();e.stopPropagation();}});
   node.addEventListener('keydown',e=>{
    if(!arranging||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    const {block,item}=current(node);
    if(!item||item.locked)return;
    e.preventDefault();
    const remember=savePoint(item);releaseAnchor(node,item);const keys=coords(doc),step=e.shiftKey?5:1;
    const key=e.key==='ArrowLeft'||e.key==='ArrowRight'?keys[0]:keys[1],delta=e.key==='ArrowLeft'||e.key==='ArrowUp'?-step:step;
    item[key]=limit(item[key]+delta,0,100);
    paintGeometry(node,item);
    api.state.selected=block.id;active=item.id;select(node);
    if(remember())api.changed();
   });
   node.addEventListener('keyup',e=>{if(arranging&&e.key.startsWith('Arrow'))api.renderEditor();});
   node.addEventListener('pointerdown',e=>{
    if(!arranging||e.button!==0)return;
    const {block,item}=current(node),host=node.closest('.cms-decoration-host');
    if(!item||item.locked||!host)return;
    e.preventDefault();e.stopPropagation();
    const remember=savePoint(item);releaseAnchor(node,item);const initial=node.getBoundingClientRect(),keys=coords(doc);
    const dx=e.clientX-(initial.left+initial.width/2),dy=e.clientY-(initial.top+initial.height/2);
    const snap=(value,event)=>event.altKey?null:[0,50,100].find(point=>Math.abs(point-value)<=2)??null;
    api.state.selected=block.id;active=item.id;select(node);
    try{node.setPointerCapture(e.pointerId);}catch{}
    const move=event=>{
     if(event.pointerId!==e.pointerId)return;
     const rect=host.getBoundingClientRect();
     const x=limit((event.clientX-dx-rect.left)/rect.width*100,0,100);
     const y=limit((event.clientY-dy-rect.top)/rect.height*100,0,100);
     const snappedX=snap(x,event),snappedY=snap(y,event);
     item[keys[0]]=snappedX??round(x);item[keys[1]]=snappedY??round(y);
     paintGeometry(node,item);select(node);select.guides(rect,snappedX,snappedY);
    };
    const end=event=>{
     if(event.pointerId!==e.pointerId)return;
     node.removeEventListener('pointermove',move);
     node.removeEventListener('pointerup',end);
     node.removeEventListener('pointercancel',end);
     node.removeEventListener('lostpointercapture',end);
     select.guides(null,null,null);
     if(remember())api.changed();
     api.renderEditor();
    };
    node.addEventListener('pointermove',move);
    node.addEventListener('pointerup',end);
    node.addEventListener('pointercancel',end);
    node.addEventListener('lostpointercapture',end);
   });
  }
 }
 frame.addEventListener('load',installFrame);window.GoettenDecorationEditor={
  render,quickEdit,selectInPreview,reposition:installFrame,
  selectedPreviewNode(){return arranging&&active?findNode({id:active}):null;},
  setDesignMode(enabled){
   if(enabled){arranging=true;active=api.selected()?.decorations?.find(item=>item.id===active)?.id||api.selected()?.decorations?.[0]?.id||'';}
   installFrame();
   api.renderEditor();
  },
  stopArranging(){arranging=false;installFrame();}
 };installFrame();api.renderEditor();
})();
