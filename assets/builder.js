(() => {
 'use strict';
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
 const button=(text,fn,cls='btn btn-outline')=>{const e=node('button',text,cls);e.type='button';e.addEventListener('click',fn);return e;};
 const shuffle=items=>{const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
 const symbol=(name)=>{const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),use=document.createElementNS(ns,'use');svg.classList.add('cms-local-icon');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('width','32');svg.setAttribute('height','32');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','2');svg.setAttribute('aria-hidden','true');if(/^[a-z0-9-]+$/.test(name))use.setAttribute('href','assets/vendor/lucide/sprite.svg?v=20#'+name);svg.append(use);return svg;};
 document.querySelectorAll('[data-builder-ticker]').forEach(root=>{const b=root.querySelector('[data-ticker-toggle]');if(!b)return;root.dataset.paused=String(motion.matches);const update=()=>{b.setAttribute('aria-pressed',root.dataset.paused);b.textContent=root.dataset.paused==='true'?'Laufschrift starten':'Laufschrift pausieren';};update();b.onclick=()=>{root.dataset.paused=String(root.dataset.paused!=='true');update();};motion.addEventListener('change',()=>{if(motion.matches)root.dataset.paused='true';update();});});
 const entrants=[...document.querySelectorAll('[data-builder-entrance]:not([data-builder-entrance=none])')];
 if('IntersectionObserver'in window){const io=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){if(!motion.matches)entry.target.classList.add('builder-entering');entry.target.classList.remove('builder-wait');io.unobserve(entry.target);}}),{threshold:.1,rootMargin:'0px 0px -40px 0px'});entrants.forEach(e=>{if(!motion.matches&&e.getBoundingClientRect().top>=innerHeight)e.classList.add('builder-wait');io.observe(e);});}
 document.querySelectorAll('[data-builder-game]').forEach(root=>{
  let config;try{config=JSON.parse(root.querySelector('[data-game-config]').textContent);}catch{return;}
  const type=root.dataset.builderGame,stage=root.querySelector('.builder-game-stage'),status=root.querySelector('.builder-game-status'),start=root.querySelector('[data-game-start]'),scoresHost=root.querySelector('.builder-game-scores');
  if(!stage||!status||!start||!scoresHost)return;
  let round=0,started=0,finished=false,timers=[],records=[],remember=false;
  const fingerprint=JSON.stringify(config);let hash=2166136261;for(let i=0;i<fingerprint.length;i++)hash=Math.imul(hash^fingerprint.charCodeAt(i),16777619);
  const storageKey='goetten-game-v1:'+root.dataset.gameId+':'+(hash>>>0).toString(16);
  const validRecords=v=>Array.isArray(v)?v.filter(x=>x&&Number.isFinite(x.score)&&x.score>=0&&x.score<=100000&&Number.isFinite(x.seconds)&&x.seconds>=0&&x.seconds<=86400&&typeof x.date==='string').slice(0,10):[];
  // Storage is optional. No browser identifier, cookie or server request is used.
  try{const raw=localStorage.getItem(storageKey);if(raw){records=validRecords(JSON.parse(raw));remember=true;}}catch{}
  const drawScores=()=>{
   scoresHost.replaceChildren();if(!config.best_list)return;
   const details=node('details'),summary=node('summary','Bestenliste auf diesem Gerät');details.append(summary);
   details.append(node('p','Freizeitspiel: Diese Ergebnisse sind nicht gegen Manipulation geschützt. Es gibt keine öffentliche Online-Rangliste.'));
   const list=node('ol');records.forEach(r=>list.append(node('li',r.score+' Punkte · '+r.seconds+' Sekunden · '+r.date)));if(!records.length)details.append(node('p','Noch kein abgeschlossenes Spiel.'));else details.append(list);
   const label=node('label'),check=node('input');check.type='checkbox';check.checked=remember;label.append(check,node('span','Ergebnisse auf diesem Gerät merken (lokaler Browserspeicher). Ohne Häkchen bleiben neue Ergebnisse nur bis zum Neuladen erhalten.'));
   check.onchange=()=>{remember=check.checked;try{if(remember)localStorage.setItem(storageKey,JSON.stringify(records));else localStorage.removeItem(storageKey);}catch{remember=false;check.checked=false;status.textContent='Der Browser erlaubt das Merken der Ergebnisse nicht.';}};
   details.append(label,button('Bestenliste zurücksetzen',()=>{records=[];try{localStorage.removeItem(storageKey);}catch{}remember=false;drawScores();}));scoresHost.append(details);
  };
  const finish=(score,message)=>{if(finished)return;finished=true;const seconds=Math.max(0,Math.round((performance.now()-started)/1000));status.textContent=message+' · '+seconds+' Sekunden.';if(config.best_list){records.push({score:Math.max(0,Math.round(score)),seconds,date:new Date().toLocaleDateString('de-DE')});records.sort((a,b)=>b.score-a.score||a.seconds-b.seconds);records=records.slice(0,10);if(remember)try{localStorage.setItem(storageKey,JSON.stringify(records));}catch{}drawScores();}};
  const later=(fn,ms)=>{const ticket=round;timers.push(setTimeout(()=>{if(ticket===round)fn();},ms));};
  function quiz(){
   const questions=config.random?shuffle(config.items||[]):[...(config.items||[])];let index=0,correct=0;if(!questions.length){stage.append(node('p','Bitte im Editor Quizfragen ergänzen.'));return;}
   function show(){status.textContent='';stage.replaceChildren();const q=questions[index];stage.append(node('p','Frage '+(index+1)+' von '+questions.length,'builder-game-progress'),node('h3',q.question));const answers=node('div',undefined,'builder-quiz-answers');stage.append(answers);
    for(const key of ['a','b','c']){const b=button(q[key],()=>{answers.querySelectorAll('button').forEach(x=>x.disabled=true);b.dataset.correct=String(key===q.correct);if(key===q.correct)correct++;status.textContent=(key===q.correct?'Richtig! ':'Richtige Antwort: '+q[q.correct]+'. ')+(q.explanation||'');const next=button(index+1===questions.length?'Ergebnis ansehen':'Nächste Frage',()=>{next.disabled=true;index++;if(index===questions.length){stage.replaceChildren(node('h3',correct+' von '+questions.length+' richtig'));finish(Math.round(correct/questions.length*1000),'Quiz beendet');}else show();});stage.append(next);},'');answers.append(b);}
   }show();
  }
  function memory(){
   const motifs=(config.items||[]).filter(x=>x.label&&(x.icon||x.image?.src)),pairs=Math.min(Number(config.pairs)||6,motifs.length);if(pairs<3){stage.append(node('p','Bitte mindestens drei Motive im Editor anlegen.'));return;}
   const chosen=shuffle(motifs).slice(0,pairs),grid=node('div',undefined,'builder-memory-grid');stage.append(grid);let opened=[],matched=0,moves=0,busy=false;
   const tiles=shuffle(chosen.flatMap((m,i)=>[{m,pair:i},{m,pair:i}]));
   function reveal(b,t){b.replaceChildren();b.dataset.open='true';b.setAttribute('aria-label',t.m.label);if(t.m.image?.src){const img=node('img');img.src=t.m.image.src;img.alt=t.m.label;b.append(img);}else b.append(symbol(t.m.icon));}
   function conceal(b){b.replaceChildren(node('span','?'));b.dataset.open='false';b.setAttribute('aria-label','Verdeckte Karte');}
   tiles.forEach(t=>{const b=button('?',()=>{if(busy||b.dataset.open==='true'||finished)return;reveal(b,t);opened.push({b,t});if(opened.length<2)return;moves++;status.textContent=moves+(moves===1?' Versuch · ':' Versuche · ')+matched+' von '+pairs+' Paaren';if(opened[0].t.pair===opened[1].t.pair){opened.forEach(x=>{x.b.dataset.matched='true';x.b.disabled=true;});opened=[];matched++;status.textContent=moves+(moves===1?' Versuch · ':' Versuche · ')+matched+' von '+pairs+' Paaren';if(matched===pairs)finish(Math.max(10,1000-(moves-pairs)*25),'Alle '+pairs+' Paare in '+moves+' Versuchen gefunden');}else{busy=true;later(()=>{opened.forEach(x=>conceal(x.b));opened=[];busy=false;},1000);}},'builder-memory-tile');conceal(b);grid.append(b);});
  }
  function puzzle(){
   const n=config.grid==='4'?4:3,total=n*n;if(!config.image?.src){stage.append(node('p','Bitte ein Puzzlebild wählen.'));return;}
   const reference=node('img');reference.src=config.image.src;reference.alt='Vorlage: '+(config.image.alt||'Puzzlebild');reference.className='builder-puzzle-reference';stage.append(node('p','Zwei Kacheln nacheinander anklicken oder antippen, um sie zu tauschen. Zahlen zeigen ihre richtige Position.'),reference);
   let pieces=shuffle(Array.from({length:total},(_,i)=>i));if(pieces.every((v,i)=>v===i))[pieces[0],pieces[1]]=[pieces[1],pieces[0]];
   const grid=node('div',undefined,'builder-puzzle');grid.style.setProperty('--puzzle-grid',n);stage.append(grid);let selected=-1,moves=0;
   function draw(){grid.replaceChildren();pieces.forEach((v,i)=>{const b=button('',()=>{if(finished)return;if(selected<0){selected=i;b.dataset.selected='true';b.setAttribute('aria-pressed','true');return;}if(selected===i){selected=-1;draw();return;}[pieces[selected],pieces[i]]=[pieces[i],pieces[selected]];selected=-1;moves++;draw();status.textContent=moves+' Tauschzüge';if(pieces.every((value,index)=>value===index))finish(Math.max(10,1000-moves*10),'Puzzle gelöst');},'');b.setAttribute('aria-label','Feld '+(i+1)+', Bildteil '+(v+1));b.style.backgroundImage='url('+JSON.stringify(config.image.src)+')';b.style.backgroundSize=(n*100)+'% '+(n*100)+'%';b.style.backgroundPosition=(v%n/(n-1)*100)+'% '+(Math.floor(v/n)/(n-1)*100)+'%';b.append(node('span',v+1));grid.append(b);});}draw();
  }
  function hunt(){
   const items=config.items||[];if(!items.length||!config.image?.src){stage.append(node('p','Bitte Bild und Suchmotive im Editor anlegen.'));return;}
   stage.append(node('p','Finden und berühren Sie: '+items.map(x=>x.label).join(', ')));const scene=node('div',undefined,'builder-hunt'),img=node('img');img.src=config.image.src;img.alt=config.image.alt||'Suchbild';scene.append(img);stage.append(scene);let found=0;
   for(const item of items){const b=button('',()=>{if(b.dataset.found==='true')return;b.dataset.found='true';b.disabled=true;found++;status.textContent=item.label+' gefunden · '+found+' von '+items.length;if(found===items.length)finish(Math.max(10,1000-Math.floor((performance.now()-started)/1000)*2),'Alle Motive gefunden');},'');b.style.left=item.x+'%';b.style.top=item.y+'%';b.setAttribute('aria-label','Motiv: '+item.label);b.append(symbol(item.icon||'sun'));scene.append(b);}
  }
  start.addEventListener('click',()=>{timers.forEach(clearTimeout);timers=[];round++;finished=false;started=performance.now();status.textContent='';stage.replaceChildren();({quiz,memory,puzzle,treasure_hunt:hunt}[type]||(()=>{}))();});
  stage.append(node('p','Mit „'+(config.restart_label||'Spiel starten / neu starten')+'“ beginnen.'));drawScores();
 });
})();
