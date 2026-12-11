<?php
// Reusable controls. Values are bounded here, never interpreted as CSS or PHP.
function cmsSurfaceFields(){return [
 cmsField('enabled','Eigene Kartengestaltung verwenden','boolean'),
 cmsField('background','Flächenfarbe · leer = Vorlage','color'),cmsField('gradient','Flächenverlauf','gradient'),
 cmsField('radius','Rundung · px','number',['min'=>0,'max'=>80,'default'=>16]),
 cmsField('border_width','Rahmenbreite · px','number',['min'=>0,'max'=>12,'default'=>1]),
 cmsField('border_style','Rahmenart','select',['options'=>['solid'=>'Durchgezogen','dashed'=>'Gestrichelt','dotted'=>'Gepunktet']]),
 cmsField('border_color','Rahmenfarbe','color'),
 cmsField('shadow','Schatten anzeigen','boolean'),cmsField('shadow_color','Schattenfarbe','color'),
 cmsField('shadow_opacity','Schatten · Deckkraft %','number',['min'=>0,'max'=>80,'default'=>18]),
 cmsField('shadow_x','Schatten · horizontal px','number',['min'=>-40,'max'=>40,'default'=>0]),
 cmsField('shadow_y','Schatten · vertikal px','number',['min'=>-40,'max'=>60,'default'=>10]),
 cmsField('shadow_blur','Schatten · Weichzeichnung px','number',['min'=>0,'max'=>100,'default'=>30]),
 cmsField('shadow_spread','Schatten · Ausdehnung px','number',['min'=>-20,'max'=>30,'default'=>0]),
 cmsField('lift','Bei Mauszeiger leicht anheben','boolean')
 ];}
function cmsNormalizeSurface($raw,$site){
 if(!is_array($raw))throw new InvalidArgumentException('Bitte die Karten- und Rahmengestaltung prüfen.');
 if(!$raw)return [];
 return cmsNormalizeFields($raw,cmsSurfaceFields(),$site);
}
function cmsSurfaceStyle($s){
 if(empty($s['enabled']))return '';
 $border=$s['border_color']?:'#d8d1c8';$color=$s['shadow_color']?:'#0f2940';
 $rgb=implode(',',[hexdec(substr($color,1,2)),hexdec(substr($color,3,2)),hexdec(substr($color,5,2))]);
 $shadow=!empty($s['shadow'])?$s['shadow_x'].'px '.$s['shadow_y'].'px '.$s['shadow_blur'].'px '.$s['shadow_spread'].'px rgba('.$rgb.','.($s['shadow_opacity']/100).')':'none';
 $out=['--builder-radius:'.$s['radius'].'px','--builder-border:'.$s['border_width'].'px '.$s['border_style'].' '.$border,'--builder-shadow:'.$shadow,'--builder-lift:'.(!empty($s['lift'])?'-4px':'0px')];
 if($s['background'])$out[]='--builder-bg:'.$s['background'];
 if($g=cmsGradientCss($s['gradient']))$out[]='--builder-gradient:'.$g;
 return implode(';',$out);
}
function cmsButtonMotionFields(){return [
 cmsField('motion','Bewegung','select',['options'=>['none'=>'Keine','pulse'=>'Sanft pulsieren','float'=>'Schweben','bounce'=>'Leicht hüpfen','shine'=>'Glanzlicht']]),
 cmsField('motion_seconds','Animationsdurchlauf · Sekunden','number',['min'=>2,'max'=>12,'default'=>3]),
 cmsField('shadow','Buttonschatten','select',['options'=>['none'=>'Keiner','soft'=>'Weich','strong'=>'Deutlich']]),
 cmsField('icon','Icon im Button','icon')
 ];}
function cmsButtonMotionStyle($b){
 $names=['pulse'=>'builderPulse','float'=>'builderFloat','bounce'=>'builderBounce','shine'=>'builderShine'];$s=[];
 if(isset($names[$b['motion']??'']))$s[]='--builder-button-animation:'.$names[$b['motion']].' '.max(2,min(12,(int)($b['motion_seconds']??3))).'s ease-in-out infinite';
 if(isset($b['shadow']))$s[]='--builder-button-shadow:'.(['none'=>'none','soft'=>'0 5px 16px #0f294026','strong'=>'0 10px 28px #0f29404d'][$b['shadow']]??'none');
 return implode(';',$s);
}
// Only explicitly registered, reviewed server functions can run as PHP blocks.
// Extend this catalog through hosting; content fields are never eval/include paths.
function cmsPhpBlockCatalog(){return ['current_year'=>['label'=>'Aktuelles Jahr','render'=>function(){echo '<p>© '.date('Y').'</p>'; }]];}
function cmsBuilderSchemas($intro,$image,$buttons){
 $gameFields=[cmsField('best_list','Bestenliste auf diesem Gerät anbieten','boolean',['default'=>true]),cmsField('restart_label','Beschriftung · neu starten')];
 $question=[cmsField('question','Frage'),cmsField('a','Antwort 1'),cmsField('b','Antwort 2'),cmsField('c','Antwort 3'),cmsField('correct','Richtige Antwort','select',['options'=>['a'=>'Antwort 1','b'=>'Antwort 2','c'=>'Antwort 3']]),cmsField('explanation','Erklärung nach der Antwort')];
 return [
 'cutout'=>['label'=>'Freigestelltes Bild / Motiv mit Text','fields'=>array_merge($intro,[$image,cmsField('side','Bildseite','select',['options'=>['left'=>'Links','right'=>'Rechts']]),cmsField('image_width','Motivbreite · px','number',['min'=>80,'max'=>800,'default'=>360]),cmsField('image_opacity','Motiv · Deckkraft %','number',['min'=>0,'max'=>100,'default'=>100]),cmsField('image_rotation','Motiv · Drehung °','number',['min'=>-180,'max'=>180,'default'=>0]),cmsField('entrance','Einblenden','select',['options'=>['none'=>'Keine Bewegung','left'=>'Von links','right'=>'Von rechts','up'=>'Von unten','zoom'=>'Einzoomen','fade'=>'Sanft erscheinen']]),$buttons])],
 'ticker'=>['label'=>'Laufschrift / Hinweisband','fields'=>[cmsField('heading','Überschrift'),cmsField('message','Lauftext','textarea'),cmsField('url','Optionales Linkziel','url'),cmsField('seconds','Durchlauf · Sekunden','number',['min'=>10,'max'=>90,'default'=>25]),cmsField('direction','Richtung','select',['options'=>['left'=>'Nach links','right'=>'Nach rechts']]),$buttons]],
 'quiz'=>['label'=>'Urlaubsquiz · eigene Fragen','fields'=>array_merge($intro,[cmsField('items','Fragen','list',['max'=>40,'fields'=>$question]),cmsField('random','Fragen mischen','boolean',['default'=>true])],$gameFields,[$buttons])],
 'memory'=>['label'=>'Memory · finde die Paare','fields'=>array_merge($intro,[cmsField('items','Motive','list',['max'=>12,'fields'=>[cmsField('label','Motivname'),cmsField('icon','Motiv als Icon','icon'),$image]]),cmsField('pairs','Anzahl Paare','number',['min'=>3,'max'=>12,'default'=>6])],$gameFields,[$buttons])],
 'puzzle'=>['label'=>'Bilderpuzzle · verschiebbare Kacheln','fields'=>array_merge($intro,[$image,cmsField('grid','Schwierigkeitsgrad','select',['options'=>['3'=>'3 × 3 Felder','4'=>'4 × 4 Felder']])],$gameFields,[$buttons])],
 'treasure_hunt'=>['label'=>'Motivsuche im Bild','fields'=>array_merge($intro,[$image,cmsField('items','Versteckte Motive','list',['max'=>12,'fields'=>[cmsField('label','Name des Fundstücks'),cmsField('icon','Symbol','icon'),cmsField('x','Position links / rechts · %','number',['min'=>3,'max'=>97,'default'=>50]),cmsField('y','Position oben / unten · %','number',['min'=>3,'max'=>97,'default'=>50])]])],$gameFields,[$buttons])],
 'code_block'=>['label'=>'HTML / registrierter PHP-Baustein','fields'=>array_merge($intro,[cmsField('mode','Inhaltstyp','select',['options'=>['html'=>'HTML · ohne ausführbaren Code','php'=>'Registrierter PHP-Baustein']]),cmsField('source','HTML-Quelltext','html_source'),cmsField('snippet','PHP-Baustein','select',['options'=>array_map(fn($v)=>$v['label'],cmsPhpBlockCatalog())]),$buttons])]
 ];
}
function cmsBuilderPresets(){
 $questions=json_decode(file_get_contents(__DIR__.'/cms-quiz-questions.json'),true);
 return [
 'ticker'=>['message'=>'Ihre Auszeit an der Costa Brava · Busreise und Apartment individuell planen','seconds'=>25],
 'cutout'=>['body'=>'<p>Wählen Sie ein freigestelltes PNG- oder WebP-Motiv aus der Medienbibliothek. Transparente Flächen bleiben durchsichtig.</p>'],
 'quiz'=>['items'=>$questions,'random'=>true,'best_list'=>true,'restart_label'=>'Noch einmal spielen'],
 'memory'=>['items'=>array_map(fn($x)=>['label'=>$x[0],'icon'=>$x[1],'image'=>['src'=>'','alt'=>'','title'=>'','caption'=>'']],[['Sonne','sun'],['Strand','umbrella'],['Reisebus','bus'],['Wandern','footprints'],['Meer','waves-horizontal'],['Koffer','luggage']]),'pairs'=>6,'best_list'=>true],
 'puzzle'=>['image'=>['src'=>'assets/images/strand.jpg','alt'=>'Strand von Playa de Aro','title'=>'','caption'=>''],'grid'=>'3','best_list'=>true],
 'treasure_hunt'=>['image'=>['src'=>'assets/images/strand.jpg','alt'=>'Strandmotiv für die Suche','title'=>'','caption'=>''],'items'=>[['label'=>'Sonne','icon'=>'sun','x'=>75,'y'=>18],['label'=>'Muschel','icon'=>'shell','x'=>24,'y'=>79],['label'=>'Sonnenschirm','icon'=>'umbrella','x'=>56,'y'=>60]],'best_list'=>true]
 ];
}
function cmsValidateBuilderPublication($doc){
 foreach($doc['blocks'] as $block){if(!$block['enabled'])continue;$c=$block['content'];$type=$block['type'];
  if(in_array($type,['cutout','puzzle','treasure_hunt'],true)&&empty($c['image']['src']))throw new InvalidArgumentException('Bitte für das Bildmotiv oder Spiel ein Bild auswählen.');
  if($type==='quiz'){
   if(count($c['items'])<1)throw new InvalidArgumentException('Bitte mindestens eine Quizfrage anlegen.');
   foreach($c['items'] as $q)foreach(['question','a','b','c'] as $key)if(trim($q[$key])==='')throw new InvalidArgumentException('Jede Quizfrage benötigt einen Fragetext und drei Antworten.');
  }
  if($type==='memory'){
   $keys=[];foreach($c['items'] as $m)if(trim($m['label'])!==''&&($m['icon']||$m['image']['src']))$keys[]=($m['image']['src']?:$m['icon']);
   if(count($keys)<3||count($keys)!==count(array_unique($keys)))throw new InvalidArgumentException('Memory benötigt mindestens drei unterschiedliche Motive mit Namen.');
   if(count($keys)<$c['pairs'])throw new InvalidArgumentException('Bitte genügend Memory-Motive anlegen oder die Paaranzahl verkleinern.');
  }
  if($type==='treasure_hunt'&&!$c['items'])throw new InvalidArgumentException('Bitte mindestens ein Suchmotiv anlegen.');
  if($type==='ticker'&&trim($c['message'])==='')throw new InvalidArgumentException('Bitte einen Text für die Laufschrift angeben.');
 }
}
function cmsRenderBuilderModule($block,$id,$class){
 $type=$block['type'];if(!isset(cmsBuilderSchemas([],cmsField('image','Bild','image'),cmsField('buttons','Buttons','list'))[$type]))return false;
 $c=$block['content'];$s=$block['settings'];
 ?><section id="<?= cmsE($id) ?>" class="<?= cmsE($class) ?> cms-builder-module" style="<?= cmsE(cmsSectionStyle($s)) ?>"><div class="container cms-inner"><?php cmsHeading($c);
 if($type==='ticker'): ?><div class="builder-ticker" data-builder-ticker style="--ticker-seconds:<?= (int)$c['seconds'] ?>s;--ticker-direction:<?= $c['direction']==='right'?'reverse':'normal' ?>"><div class="builder-ticker-window"><div class="builder-ticker-track"><?php if($c['url']): ?><a href="<?= cmsE($c['url']) ?>"><?= cmsE($c['message']) ?></a><?php else: ?><span><?= cmsE($c['message']) ?></span><?php endif; ?></div></div><button type="button" class="btn btn-outline" data-ticker-toggle aria-pressed="false">Laufschrift pausieren</button></div>
 <?php elseif($type==='cutout'): ?><figure class="builder-cutout builder-cutout-<?= cmsE($c['side']) ?>" data-builder-entrance="<?= cmsE($c['entrance']) ?>" style="--cutout-width:<?= (int)$c['image_width'] ?>px;--cutout-opacity:<?= $c['image_opacity']/100 ?>;--cutout-rotation:<?= (int)$c['image_rotation'] ?>deg"><?php cmsImage($c['image']);if($c['image']['caption']): ?><figcaption><?= cmsE($c['image']['caption']) ?></figcaption><?php endif; ?></figure>
 <?php elseif($type==='code_block'):
  if($c['mode']==='html')echo '<div class="cms-richtext">'.$c['source'].'</div>';
  else{$catalog=cmsPhpBlockCatalog();$snippet=$catalog[$c['snippet']]??null;if($snippet){$level=ob_get_level();ob_start();try{($snippet['render'])();echo ob_get_clean();}catch(Throwable $e){while(ob_get_level()>$level)ob_end_clean();echo '<p>Dieser Inhalt ist zurzeit nicht verfügbar.</p>';}}}
 else:
  $config=$c;unset($config['body'],$config['buttons']);
  ?><div class="builder-game" data-builder-game="<?= cmsE($type) ?>" data-game-id="<?= cmsE($block['id']) ?>"><script type="application/json" data-game-config><?= json_encode($config,JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_QUOT|JSON_HEX_APOS|JSON_UNESCAPED_UNICODE) ?></script><div class="builder-game-stage"></div><p class="builder-game-status" role="status" aria-live="polite"></p><button type="button" class="btn btn-outline" data-game-start><?= cmsE($c['restart_label']?:'Spiel starten / neu starten') ?></button><div class="builder-game-scores"></div><noscript>Für dieses Spiel bitte JavaScript aktivieren.</noscript></div>
 <?php endif;cmsButtons($c['buttons']??[]); ?></div></section><?php return true;
}
