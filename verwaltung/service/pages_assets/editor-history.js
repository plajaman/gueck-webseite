(()=>{'use strict';
 function createHistory(initial){
  let current=JSON.stringify(initial),past=[],future=[],lastKey='',lastTime=0;
  const trim=()=>{while(past.length>40||past.reduce((n,v)=>n+v.length,0)>6000000)past.shift();};
  return {
   track(doc,key='',now=Date.now()){const next=JSON.stringify(doc);if(next===current)return;if(!key||key!==lastKey||now-lastTime>700)past.push(current);current=next;future=[];lastKey=key;lastTime=now;trim();},
   undo(doc){if(!past.length)return null;future.push(JSON.stringify(doc));current=past.pop();lastKey='';return JSON.parse(current);},
   redo(doc){if(!future.length)return null;past.push(JSON.stringify(doc));current=future.pop();lastKey='';trim();return JSON.parse(current);},
   status(){return {undo:past.length,redo:future.length};}
  };
 }
 const api=window.GoettenPageEditor;if(!api)return;
 const history=createHistory(api.state.doc);let restoring=false,busy=false;
 const undo=api.button('↶ Rückgängig',()=>restore(false)),redo=api.button('↷ Wiederholen',()=>restore(true));undo.title='Letzte Änderung am Entwurf rückgängig machen';redo.title='Rückgängig gemachte Änderung wiederholen';
 undo.classList.add('editor-history-button');redo.classList.add('editor-history-button');document.querySelector('.preview-toolbar').append(undo,redo);
 const update=()=>{const s=history.status();undo.disabled=busy||!s.undo;redo.disabled=busy||!s.redo;};
 window.addEventListener('goetten-editor-change',()=>{if(restoring)return;const active=document.activeElement,key=active?.closest('[data-editor-path]')?.dataset.editorPath||(active?.closest('#rich-dialog')?'rich-text':'');history.track(api.state.doc,key);update();});
 async function restore(forward){
  if(busy)return;const doc=forward?history.redo(api.state.doc):history.undo(api.state.doc);if(!doc)return;
  busy=true;restoring=true;window.GoettenDecorationEditor?.stopArranging();
  api.state.doc=doc;if(!doc.blocks.some(b=>b.id===api.state.selected))api.state.selected=doc.blocks[0]?.id;
  api.changed();api.renderList();api.renderEditor();restoring=false;update();
  try{await api.flush();api.refreshPreview();}catch(error){document.getElementById('status-label').textContent='Änderung im Entwurf – Vorschau bitte nach erfolgreichem Speichern aktualisieren.';}finally{busy=false;update();}
 }
 document.addEventListener('keydown',e=>{if(e.defaultPrevented||!(e.ctrlKey||e.metaKey)||e.altKey||e.target.closest('input,textarea,select,[contenteditable],dialog[open]'))return;const key=e.key.toLowerCase();if(key==='z'||key==='y'){e.preventDefault();restore(key==='y'||e.shiftKey);}});
 update();window.GoettenEditorHistory={createHistory};
})();
