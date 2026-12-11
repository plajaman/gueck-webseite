<?php
function cmsIconNames(){static $names=null;if($names===null){$raw=@file_get_contents(dirname(__DIR__).'/assets/vendor/lucide/catalog.json');$data=$raw!==false?json_decode($raw,true):[];$names=array_fill_keys(array_column($data['icons']??[],'name'),true);}return $names;}
function cmsIcon($name,$size=24,$gradient=[],$gradientId=''){if(!$name||!isset(cmsIconNames()[$name]))return;?><svg class="cms-local-icon" width="<?= (int)$size ?>" height="<?= (int)$size ?>" viewBox="0 0 24 24" fill="none" stroke="<?= $gradient&&$gradientId?'url(#'.cmsE($gradientId).')':'currentColor' ?>" stroke-width="var(--icon-stroke,2)" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><?php if($gradient&&$gradientId):
 $r=deg2rad($gradient['angle']);$x=sin($r)*50;$y=-cos($r)*50;
 ?><defs><linearGradient id="<?= cmsE($gradientId) ?>" x1="<?= round(50-$x,2) ?>%" y1="<?= round(50-$y,2) ?>%" x2="<?= round(50+$x,2) ?>%" y2="<?= round(50+$y,2) ?>%"><stop offset="0%" stop-color="<?= cmsE($gradient['from']) ?>"></stop><stop offset="100%" stop-color="<?= cmsE($gradient['to']) ?>"></stop></linearGradient></defs><?php endif; ?><use href="assets/vendor/lucide/sprite.svg?v=20#<?= cmsE($name) ?>"></use></svg><?php }
function cmsNormalizeDecorations($raw,$siteRoot=null){
 if($raw===null)return [];if(!is_array($raw)||count($raw)>20)throw new InvalidArgumentException('Bitte höchstens 20 frei platzierte Elemente je Abschnitt verwenden.');$out=[];$ids=[];
 foreach($raw as $item){if(!is_array($item))throw new InvalidArgumentException('Ein freies Element ist ungültig.');$id=$item['id']??'';if(!is_string($id)||!preg_match('/^[a-zA-Z0-9_-]{4,80}$/',$id)||isset($ids[$id]))throw new InvalidArgumentException('Freie Elemente benötigen eindeutige Kennungen.');$ids[$id]=true;$kind=$item['kind']??'badge';if(!in_array($kind,['badge','button','icon','image'],true))throw new InvalidArgumentException('Bitte einen gültigen Elementtyp wählen.');$label=$item['label']??'';if(!is_string($label)||mb_strlen($label)>150)throw new InvalidArgumentException('Die Elementbeschriftung ist zu lang.');$value=['id'=>$id,'kind'=>$kind,'label'=>$label];if($kind==='image'){$path=cmsImagePath($item['image']??'',$siteRoot?:dirname(__DIR__));if(!$path)throw new InvalidArgumentException('Bitte ein Motiv aus der Medienbibliothek wählen.');$value['image']=$path;$value['entrance']=in_array($item['entrance']??'none',['none','left','right','up','zoom','fade'],true)?$item['entrance']:'none';}$rawUrl=$item['url']??'';if(!is_string($rawUrl))throw new InvalidArgumentException('Das Linkziel ist ungültig.');$value['url']=cmsSafeUrl($rawUrl);if(!is_string($item['url']??'')||(($item['url']??'')!==''&&$value['url']===''))throw new InvalidArgumentException('Das Linkziel des freien Elements ist ungültig.');if($kind==='button'&&($value['url']===''||trim($label)===''))throw new InvalidArgumentException('Freie Buttons benötigen Text und ein Linkziel.');
  $icon=$item['icon']??'';if(!is_string($icon)||($icon!==''&&!isset(cmsIconNames()[$icon])))throw new InvalidArgumentException('Bitte ein Symbol aus der lokalen Icon-Bibliothek wählen.');if($kind==='icon'&&$icon==='')throw new InvalidArgumentException('Bitte für das freie Icon ein Symbol auswählen.');$value['icon']=$icon;
  foreach(['bg'=>'#e97451','fg'=>'#0f4c81','border'=>'#e97451'] as $key=>$default){$v=$item[$key]??$default;if(!is_string($v)||!preg_match('/^#[a-f0-9]{6}$/i',$v))throw new InvalidArgumentException('Bitte gültige Elementfarben wählen.');$value[$key]=$v;}
  foreach(['x'=>[0,100,75],'y'=>[0,100,15],'mobile_x'=>[0,100,75],'mobile_y'=>[0,100,15],'width'=>[32,600,$kind==='icon'?64:160],'mobile_width'=>[28,320,$kind==='icon'?48:140],'font_size'=>[12,48,18],'mobile_font_size'=>[12,32,16],'radius'=>[0,100,8],'rotation'=>[-180,180,0],'opacity'=>[0,100,100],'z'=>[1,30,8],'stroke'=>[.5,5,2]] as $key=>[$min,$max,$default]){$v=$item[$key]??$default;if(!is_numeric($v)||!is_finite((float)$v))throw new InvalidArgumentException('Bitte gültige Größen und Positionen angeben.');$value[$key]=round(max($min,min($max,(float)$v)),2);}
  foreach(['anchor','mobile_anchor'] as $key){$v=$item[$key]??'free';if(!is_string($v)||!in_array($v,['free','top-left','top-right','bottom-left','bottom-right','center'],true))throw new InvalidArgumentException('Bitte einen gültigen Deko-Anker wählen.');$value[$key]=$v;}
  $value['anchor_target']=$item['anchor_target']??'section';if(!in_array($value['anchor_target'],['section','card'],true))throw new InvalidArgumentException('Bitte Abschnitt oder Karte als Deko-Bezug wählen.');
  foreach(['offset_x','offset_y','mobile_offset_x','mobile_offset_y'] as $key){$v=$item[$key]??20;if(!is_numeric($v)||!is_finite((float)$v))throw new InvalidArgumentException('Bitte einen gültigen Randabstand eingeben.');$value[$key]=round(max(0,min(240,(float)$v)),2);}
  $value['hide_mobile']=!empty($item['hide_mobile']);$value['locked']=!empty($item['locked']);
  if($kind!=='icon'){
   foreach(['height'=>320,'mobile_height'=>240] as $key=>$max){
    $height=$item[$key]??0;
    if(!is_numeric($height)||!is_finite((float)$height))throw new InvalidArgumentException('Bitte eine gültige Elementhöhe eingeben.');
    if($height>0)$value[$key]=round(max(24,min($max,(float)$height)));
   }
  }
  $shape=$item['shape']??'pill';if(!in_array($shape,['pill','box','circle','ribbon'],true))throw new InvalidArgumentException('Bitte eine gültige Aufkleberform wählen.');$value['shape']=$shape;foreach(['background_gradient','foreground_gradient'] as $key)if(isset($item[$key]))$value[$key]=cmsNormalizeGradient($item[$key]);$value['background_layer']=filter_var($item['background_layer']??false,FILTER_VALIDATE_BOOLEAN);$value['new_tab']=filter_var($item['new_tab']??false,FILTER_VALIDATE_BOOLEAN);$out[]=$value;
 }return $out;
}
function cmsDecorationPositionStyle($d){
 $vars=[];foreach(['','mobile_'] as $prefix){$css=$prefix?'--deco-mobile-':'--deco-';$anchor=$d[$prefix.'anchor']??'free';$x=(float)($d[$prefix.'offset_x']??20);$y=(float)($d[$prefix.'offset_y']??20);
  if($anchor==='free'){$left='clamp(calc(min(var(--active-deco-width),95%)/2),var(--active-deco-x),calc(100% - min(var(--active-deco-width),95%)/2))';$top='var(--active-deco-y)';$tx=$ty='-50%';}
  elseif($anchor==='center'){$left=$top='50%';$tx=$ty='-50%';}
  else{$right=strpos($anchor,'right')!==false;$bottom=strpos($anchor,'bottom')!==false;$left=$right?'calc(100% - '.$x.'px)':$x.'px';$top=$bottom?'calc(100% - '.$y.'px)':$y.'px';$tx=$right?'-100%':'0%';$ty=$bottom?'-100%':'0%';}
  foreach(['left'=>$left,'top'=>$top,'tx'=>$tx,'ty'=>$ty] as $k=>$v)$vars[]=$css.$k.':'.$v;
 }return implode(';',$vars);
}
function cmsDecorationMarkup($items,$blockId){
 ob_start();foreach($items as $d){$url=$d['url'];if($url&&function_exists('cmsNavigationUrl'))$url=cmsNavigationUrl($url);$tag=$url?'a':'span';$vars=[];foreach(['x'=>'--deco-x','y'=>'--deco-y','mobile_x'=>'--deco-mobile-x','mobile_y'=>'--deco-mobile-y'] as $key=>$css)$vars[]=$css.':'.$d[$key].'%';foreach(['width'=>'--deco-width','mobile_width'=>'--deco-mobile-width','font_size'=>'--deco-font','mobile_font_size'=>'--deco-mobile-font','radius'=>'--deco-radius'] as $key=>$css)$vars[]=$css.':'.$d[$key].'px';foreach(['height'=>'--deco-height','mobile_height'=>'--deco-mobile-height'] as $key=>$css)if(!empty($d[$key]))$vars[]=$css.':'.$d[$key].'px';$vars[]=cmsDecorationPositionStyle($d);$vars[]='--deco-rotation:'.$d['rotation'].'deg';$vars[]='--deco-z:'.$d['z'];$vars[]='--deco-opacity:'.(($d['opacity']??100)/100);if($g=cmsGradientCss($d['background_gradient']??[]))$vars[]='--deco-gradient:'.$g;if($g=cmsGradientCss($d['foreground_gradient']??[]))$vars[]='--deco-fg-gradient:'.$g;$vars[]='--icon-stroke:'.$d['stroke'];foreach(['bg'=>'--deco-bg','fg'=>'--deco-fg','border'=>'--deco-border'] as $key=>$css)$vars[]=$css.':'.$d[$key];
 ?><<?= $tag ?> class="cms-decoration cms-decoration-<?= cmsE($d['kind']) ?> cms-decoration-<?= cmsE($d['shape']) ?><?= !empty($d['background_layer'])?' cms-decoration-background':'' ?><?= !empty($d['hide_mobile'])?' cms-decoration-hide-mobile':'' ?>" data-cms-block-id="<?= cmsE($blockId) ?>" data-decoration-id="<?= cmsE($d['id']) ?>" style="<?= cmsE(implode(';',$vars)) ?>" <?= $url?'href="'.cmsE($url).'"':'' ?> <?= $d['new_tab']&&$url?'target="_blank" rel="noopener noreferrer"':'' ?> <?= $d['kind']==='icon'?'aria-label="'.cmsE($d['label']?:$d['icon']).'"'.(!$url?' role="img"':''):'' ?>><?php if($d['kind']==='image'): ?><img src="<?= cmsE($d['image']) ?>" alt="<?= cmsE($d['label']) ?>" loading="lazy" data-builder-entrance="<?= cmsE($d['entrance']??'none') ?>"><?php endif;if($d['icon'])cmsIcon($d['icon'],24,$d['foreground_gradient']??[],'dg-'.hash('sha256',$blockId.'|'.$d['id']));if(!in_array($d['kind'],['icon','image'],true)): ?><span class="cms-decoration-label"><?= cmsE($d['label']) ?></span><?php endif; ?></<?= $tag ?>><?php
 }return ob_get_clean();
}
function cmsAppendDecorationsNode($node,$items,$blockId){
 if(!$items)return;
 $xpath=new DOMXPath($node->ownerDocument);$card=$xpath->query('.//*[contains(concat(" ",normalize-space(@class)," ")," cms-feature ") or contains(concat(" ",normalize-space(@class)," ")," travel-card ") or contains(concat(" ",normalize-space(@class)," ")," cms-column-box ") or contains(concat(" ",normalize-space(@class)," ")," discovery-matrix-card ")]', $node)->item(0);
 foreach($items as $item){$host=($item['anchor_target']??'section')==='card'&&$card?$card:$node;
  $host->setAttribute('class',trim($host->getAttribute('class').' cms-decoration-host'));
  $host->setAttribute('style',$host->getAttribute('style').';--cms-decoration-stack:'.max(array_column($items,'z')));
  if(strpos(' '.$host->getAttribute('class').' ',' cms-spacer ')!==false)$host->setAttribute('style',$host->getAttribute('style').';min-height:120px');
  $fragment=cmsParseDocument('<div id="decoration-fragment">'.cmsDecorationMarkup([$item],$blockId).'</div>');$source=$fragment->getElementById('decoration-fragment');foreach(iterator_to_array($source->childNodes) as $child)$host->appendChild($host->ownerDocument->importNode($child,true));
 }
}
function cmsApplyBlockExtrasNode($node,$block){
    $host=$node->hasAttribute('data-cms-popup')?$node->getElementsByTagName('dialog')->item(0):$node;
    if(!$host)return;
    $settings=$block['settings'];
    $surface=cmsSurfaceStyle($settings['card_design']??[]);$motion=cmsButtonMotionStyle($settings['button_motion']??[]);
    if($surface||$motion){$host->setAttribute('class',trim($host->getAttribute('class').' cms-builder-scope'.($surface?' cms-surface-scope':'')));$host->setAttribute('style',$host->getAttribute('style').';'.$surface.';'.$motion);}
    if(!empty($settings['background_image'])&&($settings['background_fade']??0)<100){
        $image=$host->ownerDocument->createElement('span');
        $image->setAttribute('class','cms-section-backdrop');
        $image->setAttribute('aria-hidden','true');
        $image->setAttribute('style','background-image:url("'.$settings['background_image'].'");opacity:'.(1-($settings['background_fade']??0)/100));
        $host->setAttribute('class',trim($host->getAttribute('class').' cms-section-backdrop-host'));
        $host->insertBefore($image,$host->firstChild);
    }
    cmsAppendDecorationsNode($host,$block['decorations']??[],$block['id']);
}
function cmsApplyBlockExtrasHtml($html,$block){
    if((empty($block['decorations'])&&empty($block['settings']['background_image'])&&empty($block['settings']['card_design']['enabled'])&&empty($block['settings']['button_motion']))||trim($html)==='')return $html;
    $dom=cmsParseDocument('<div id="decoration-root">'.$html.'</div>');
    $root=$dom->getElementById('decoration-root');
    foreach($root->childNodes as $node)if($node instanceof DOMElement){
        cmsApplyBlockExtrasNode($node,$block);
        break;
    }
    return cmsInnerHtml($root);
}
