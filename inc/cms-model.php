<?php
require_once __DIR__.'/cms-registry.php';require_once __DIR__.'/cms-seo.php';require_once __DIR__.'/cms-text-modules.php';require_once __DIR__.'/cms-text-alignment.php';require_once __DIR__.'/cms-layout.php';require_once __DIR__.'/cms-discovery.php';require_once __DIR__.'/cms-builder.php';require_once __DIR__.'/cms-appearance.php';require_once __DIR__.'/cms-hero.php';require_once __DIR__.'/cms-home-story.php';require_once __DIR__.'/cms-decorations.php';require_once __DIR__.'/cms-modules.php';require_once __DIR__.'/cms-item-design.php';require_once __DIR__.'/cms-home-marketing.php';require_once __DIR__.'/cms-offers.php';require_once __DIR__.'/cms-refinements.php';
// Shared content schema. No sessions, mail settings or browser storage are used here.
function cmsE($value){return htmlspecialchars((string)$value,ENT_QUOTES,'UTF-8');}
function cmsField($key,$label,$type='text',$extra=[]){return ['key'=>$key,'label'=>$label,'type'=>$type]+$extra;}
function cmsSchemas__original(){
    $button=[cmsField('label','Beschriftung'),cmsField('url','Linkziel','url'),cmsField('style','Darstellung','select',['options'=>['primary'=>'Hauptaktion · Koralle','outline'=>'Nebenaktion · Rahmen','white'=>'Weiß']]),cmsField('new_tab','In neuem Tab öffnen','boolean'),cmsField('size','Buttongröße','select',['options'=>['normal'=>'Normal','small'=>'Kompakt','large'=>'Groß']]),cmsField('bg','Eigene Hintergrundfarbe','color'),cmsField('gradient','Hintergrundverlauf','gradient'),cmsField('fg','Eigene Schriftfarbe','color'),cmsField('border_color','Rahmenfarbe','color'),cmsField('hover_bg','Hintergrund bei Mauszeiger','color'),cmsField('hover_gradient','Verlauf bei Mauszeiger','gradient'),cmsField('radius','Eckenradius · -1 = Website','number',['min'=>-1,'max'=>40,'default'=>-1]),cmsField('nofollow','Suchmaschinenlink als nofollow','boolean')];
    $button=array_merge($button,cmsButtonMotionFields(),cmsLinkFields());$image=cmsField('image','Bild','image');$buttons=cmsField('buttons','Links & Buttons','list',['fields'=>$button,'max'=>4]);
    $intro=[cmsField('eyebrow','Kleine Überschrift'),cmsField('heading','Überschrift'),cmsField('body','Text','html'),cmsField('hyphenation','Automatische Silbentrennung','boolean')];
    $schemas=[
        'original'=>['label'=>'Vorhandener Seitenabschnitt','internal'=>true,'fields'=>[cmsField('label','Name des Abschnitts'),cmsField('fields','Inhalte','native_fields')]],
        'hero'=>['label'=>'Großes Titelbild','fields'=>[cmsField('eyebrow','Kleine Überschrift'),cmsField('heading','Hauptüberschrift','textarea'),cmsField('body','Einleitung','html'),$image,cmsField('image_options','Bilddarstellung für Desktop & Handy','hero_options'),$buttons]],
        'review_hint'=>['label'=>'Bewertungs-Hinweis · einzelnes Portal','fields'=>[cmsField('portal','Bewertungsportal','select',['options'=>['holidaycheck'=>'HolidayCheck','google'=>'Google','booking'=>'Booking.com','tripadvisor'=>'Tripadvisor']]),cmsField('label','Kurzer Einleitungstext'),cmsField('link_label','Buttonbeschriftung'),cmsField('show_count','Anzahl anzeigen','boolean',['default'=>true]),cmsField('show_date','Erfassten Stand anzeigen','boolean',['default'=>true])]],
        'search'=>['label'=>'OR · Reisesuche','fields'=>[cmsField('heading','Überschrift'),cmsField('body','Unterzeile'),cmsField('button_label','Buttontext'),cmsField('seat_description','Schlummersitze · Zusatzbeschreibung (leer = Standard)','textarea')]],
        'benefits'=>['label'=>'Vorteile im Überblick','fields'=>[cmsField('layout','Anordnung','select',['options'=>['strip'=>'Kompakte Reihe','panel'=>'Vorteilskasten · zwei Spalten']]),cmsField('items','Vorteile','list',['max'=>8,'fields'=>[cmsField('heading','Titel'),cmsField('body','Beschreibung'),cmsField('icon','Symbol','select',['options'=>['check'=>'Haken','seat'=>'Reisesitz','route'=>'Route','wallet'=>'Geldbörse','people'=>'Gemeinschaft','luggage'=>'Gepäck','sun'=>'Sonne']])]])]],
        'operator'=>['label'=>'Veranstalter & Logo','fields'=>array_merge($intro,[$image,cmsField('url','Linkziel','url')])],
        'cards'=>['label'=>'Karten & Spalten','fields'=>array_merge($intro,[cmsField('columns','Spalten am großen Bildschirm','select',['options'=>['2'=>'Zwei','3'=>'Drei','4'=>'Vier']]),cmsField('items','Karten','list',['max'=>12,'fields'=>[cmsField('eyebrow','Kennzeichnung'),cmsField('heading','Überschrift'),cmsField('body','Text','html'),$image,cmsField('button_label','Buttontext'),cmsField('url','Linkziel','url'),cmsField('design','Karte separat gestalten','item_design'),cmsField('button','Button dieser Karte gestalten','button_design')]]),cmsField('note','Hinweis','html')])],
        'feature'=>['label'=>'Bild mit Text','fields'=>array_merge([cmsField('section_label','Abschnitt · kleine Überschrift'),cmsField('section_heading','Abschnitt · Überschrift'),cmsField('section_intro','Abschnitt · Einleitung','html')],$intro,[$image,cmsField('framed','Als eingerahmte Bildkarte darstellen','boolean'),cmsField('image_side','Bildposition','select',['options'=>['left'=>'Links','right'=>'Rechts']]),cmsField('items','Aufzählung','list',['max'=>12,'fields'=>[cmsField('body','Text')]]),$buttons])],
        'story_teaser'=>['label'=>'Warum Gäste wiederkommen','fields'=>array_merge($intro,[cmsField('quote','Hervorgehobener Leitsatz','html'),$buttons])],
        'promotions'=>['label'=>'OR · Sparangebote','fields'=>array_merge($intro,[cmsField('overview_button','Button · alle Angebote'),cmsField('button_label','Button je Angebot'),cmsField('family_heading','Familienhinweis · Überschrift'),cmsField('family_body','Familienhinweis · Text','html'),cmsField('family_button','Familienhinweis · Button'),cmsPromotionCardSchema($image,$buttons)])],
        'family'=>['label'=>'OR · aktueller Familienpreis','fields'=>array_merge($intro,[cmsField('button_label','Buttontext'),cmsField('season','Reisezeit für das Beispiel','select',['options'=>['sommer'=>'Sommerferien','vorsaison'=>'Vorsaison','nachsaison'=>'Nachsaison','herbst'=>'Herbstferien']]),cmsField('occupancy','Familienbelegung','select',['options'=>['0'=>'2 Erwachsene + 2 Kinder','1'=>'1 Erwachsener + 1 Kind','2'=>'2 Erwachsene + 1 Kind','3'=>'1 Erwachsener + 2 Kinder']])])],
        'faq'=>['label'=>'Fragen & Antworten','fields'=>array_merge($intro,[cmsField('layout','Darstellung','select',['options'=>['full'=>'Vollständige Fragenliste','compact'=>'Kompakter Hinweis mit Link']]),$buttons,cmsField('items','Fragen','list',['max'=>30,'fields'=>[cmsField('question','Frage'),cmsField('answer','Antwort','html')]])])],
        'richtext'=>['label'=>'Freier Text, HTML & Tabellen','fields'=>array_merge($intro,[$buttons])],
        'gallery'=>['label'=>'Bildergalerie','fields'=>array_merge($intro,[cmsField('columns','Spalten','select',['options'=>['2'=>'Zwei','3'=>'Drei','4'=>'Vier']]),cmsField('items','Bilder','list',['max'=>30,'fields'=>[$image]])])],
        'spacer'=>['label'=>'Abstand / Trennlinie','fields'=>[cmsField('height','Höhe in Pixel','number',['min'=>0,'max'=>160]),cmsField('line','Trennlinie anzeigen','boolean')]]
    ];return $schemas+cmsLayoutSchemas($intro,$image,$buttons)+cmsModuleSchemas($intro,$image,$buttons)+cmsOfferSchemas($intro,$image,$buttons)+cmsBuilderSchemas($intro,$image,$buttons)+cmsDiscoverySchemas($intro,$image,$buttons)+cmsTextModuleSchemas($intro,$image,$buttons);
}
function cmsSafeUrl($value){
    $value=trim((string)$value);if($value==='')return '';
    // A pasted www address is external, including common trailing smart quotes.
    $web=preg_replace('/[“”„‘’]+$/u','',$value);
    if(preg_match('~^www\.[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}(?:[/?#]|$)~i',$web))$value='https://'.$web;
    if(strlen($value)>1800||preg_match('/[\x00-\x20<>"\\\\]/',$value)||strpos($value,'//')===0)return '';
    $scheme=strtolower((string)parse_url($value,PHP_URL_SCHEME));if($scheme&&!in_array($scheme,['http','https','mailto','tel'],true))return '';
    if(!$scheme&&preg_match('~(?:^|/)\.\.(?:/|$)~',(string)parse_url($value,PHP_URL_PATH)))return '';
    return $value;
}
function cmsImagePath($value,$siteRoot){
    if(!is_scalar($value))return '';$value=trim((string)$value);$value=preg_replace('~^/(?:2027/)?(?=assets/)~','',$value);
    if(!preg_match('~^assets/(?:images|uploads)/[a-zA-Z0-9_./ -]+\.(?:jpe?g|png|webp|gif)$~i',$value)||strpos($value,'..')!==false)return '';
    $file=realpath($siteRoot.'/'.$value);$base=realpath($siteRoot.'/assets');if(!$file||!$base||!is_file($file)||strpos(str_replace('\\','/',$file),str_replace('\\','/',$base).'/')!==0)return '';
    return str_replace('\\','/',$value);
}
function cmsSafeStyle($style){
    $allowed=['color','background-color','font-size','font-family','font-weight','font-style','text-decoration','text-align','line-height','letter-spacing','vertical-align','width','height','max-width','border','border-width','border-color','border-style','border-collapse','border-radius','padding','padding-top','padding-right','padding-bottom','padding-left','margin','margin-top','margin-right','margin-bottom','margin-left','list-style-type','float','display'];$result=[];
    foreach(explode(';',(string)$style) as $piece){$pair=explode(':',$piece,2);if(count($pair)!==2)continue;$key=strtolower(trim($pair[0]));$v=trim($pair[1]);if(!in_array($key,$allowed,true)||strlen($v)>160||preg_match('/(?:url|expression|javascript|import|behavior|binding)/i',$v)||!preg_match('/^[a-zA-Z0-9\s#.,()%+\-\'"!]+$/',$v))continue;$result[]=$key.':'.$v;}
    return implode(';',$result);
}
function cmsSanitizeHtml($html,$siteRoot){
    if(!is_string($html)||strlen($html)>120000)throw new InvalidArgumentException('Ein Text ist zu lang. Bitte auf mehrere Abschnitte verteilen.');
    if(trim($html)==='')return '';
    if(!class_exists('DOMDocument'))throw new RuntimeException('Für den Editor wird die PHP-DOM-Erweiterung benötigt.');
    $dom=new DOMDocument();$prior=libxml_use_internal_errors(true);$dom->loadHTML('<?xml encoding="utf-8"?><html><body>'.$html.'</body></html>',LIBXML_NONET|LIBXML_NOERROR|LIBXML_NOWARNING);libxml_clear_errors();libxml_use_internal_errors($prior);
    $allowed=['p','br','hr','div','span','section','article','h1','h2','h3','h4','h5','h6','strong','b','em','i','u','s','strike','sub','sup','blockquote','pre','code','ul','ol','li','a','img','figure','figcaption','table','caption','thead','tbody','tfoot','tr','th','td','colgroup','col'];
    $drop=['script','style','iframe','object','embed','svg','math','form','input','button','textarea','select','meta','link','base','audio','video'];
    $walk=function($node)use(&$walk,$allowed,$drop,$siteRoot){
        foreach(iterator_to_array($node->childNodes) as $child){
            if($child instanceof DOMComment){$node->removeChild($child);continue;}
            if(!($child instanceof DOMElement))continue;$tag=strtolower($child->tagName);
            if(in_array($tag,$drop,true)){$node->removeChild($child);continue;}
            $walk($child);
            if(!in_array($tag,$allowed,true)){while($child->firstChild)$node->insertBefore($child->firstChild,$child);$node->removeChild($child);continue;}
            foreach(iterator_to_array($child->attributes) as $attr){$key=strtolower($attr->name);$v=$attr->value;
                if($key==='style'){$v=cmsSafeStyle($v);if($v!=='')$child->setAttribute('style',$v);else $child->removeAttribute($key);}
                elseif($tag==='a'&&$key==='href'){$url=cmsSafeUrl($v);if($url!=='')$child->setAttribute('href',$url);else $child->removeAttribute($key);}
                elseif($tag==='img'&&$key==='src'){$path=cmsImagePath($v,$siteRoot);if($path)$child->setAttribute('src',$path);else $child->removeAttribute($key);}
                elseif(in_array($key,['alt','title'],true))$child->setAttribute($key,mb_substr($v,0,300));
                elseif($key==='class'&&preg_match('/^[a-zA-Z0-9_ -]{0,200}$/',$v)){}
                elseif(in_array($key,['colspan','rowspan','width','height'],true)&&preg_match('/^[0-9]{1,4}%?$/',$v)){}
                elseif($key==='scope'&&in_array($v,['row','col','rowgroup','colgroup'],true)){}
                elseif($tag==='a'&&$key==='target'&&$v==='_blank')$child->setAttribute('rel','noopener');
                else $child->removeAttribute($key);
            }
            if($tag==='a'&&$child->getAttribute('target')==='_blank')$child->setAttribute('rel','noopener');
            if($tag==='img'){if(!$child->hasAttribute('src')){$node->removeChild($child);continue;}$child->setAttribute('loading','lazy');if(!$child->hasAttribute('alt'))$child->setAttribute('alt','');}
        }
    };
    $body=$dom->getElementsByTagName('body')->item(0);$walk($body);$result='';foreach($body->childNodes as $child)$result.=$dom->saveHTML($child);return $result;
}
function cmsNormalizeFields($input,$fields,$siteRoot){
    if(!is_array($input))$input=[];$out=[];
    foreach($fields as $field){$key=$field['key'];$value=$input[$key]??null;$type=$field['type'];
        if($type==='list'){$out[$key]=[];if($value!==null&&!is_array($value))throw new InvalidArgumentException('Bitte die Einträge des Abschnitts prüfen.');if(count($value??[])>($field['max']??30))throw new InvalidArgumentException('Dieser Abschnitt hat zu viele Einträge.');foreach($value??[] as $item)$out[$key][]=cmsNormalizeFields($item,$field['fields'],$siteRoot);}
        elseif($type==='hero_options'){$out[$key]=cmsNormalizeHeroOptions($value??[],$siteRoot);}
        elseif($type==='icon'){$v=$value??'';if(!is_string($v)||($v!==''&&!isset(cmsIconNames()[$v])))throw new InvalidArgumentException('Bitte ein Icon aus der Bibliothek wählen.');$out[$key]=$v;}
        elseif($type==='file'){$v=$value??'';$path=cmsAssetPath($v,$siteRoot,$field['extensions']);if($v!==''&&!$path)throw new InvalidArgumentException('Bitte eine gültige lokale PDF- oder Videodatei wählen.');$out[$key]=$path;}
        elseif($type==='gradient'){$out[$key]=cmsNormalizeGradient($value);}
        elseif($type==='button_design'){$out[$key]=cmsNormalizeButtonDesign($value??[],$siteRoot);}
        elseif($type==='surface_design'){$out[$key]=cmsNormalizeSurface($value??[],$siteRoot);}
        elseif($type==='csv_data'){if($value!==null&&!is_string($value))throw new InvalidArgumentException('Bitte gültigen CSV-Text eingeben.');if(strlen($value??'')>150000)throw new InvalidArgumentException('Bitte eine CSV-Datei bis 150 KB verwenden.');$out[$key]=$value??'';}
        elseif($type==='html_source'){if($value!==null&&!is_string($value))throw new InvalidArgumentException('Bitte gültigen HTML-Text eingeben.');$out[$key]=cmsSanitizeHtml($value??'',$siteRoot);}
        elseif($type==='item_design'){$out[$key]=cmsNormalizeItemDesign($value??[]);}
        elseif($type==='image'){$value=is_array($value)?$value:[];$raw=$value['src']??'';$src=cmsImagePath(is_scalar($raw)?$raw:'',$siteRoot);if($raw!==''&&!$src)throw new InvalidArgumentException('Bitte ein gültiges Bild aus der Medienbibliothek wählen.');$out[$key]=['src'=>$src];foreach(['alt','title','caption'] as $k)$out[$key][$k]=mb_substr(is_scalar($value[$k]??'')?(string)($value[$k]??''):'',0,300);}
        elseif($type==='boolean')$out[$key]=filter_var($value??($field['default']??false),FILTER_VALIDATE_BOOLEAN);
        elseif($type==='color'){if($value===null)$value='';if(!is_string($value)||($value!==''&&!preg_match('/^#[a-f0-9]{6}$/i',$value)))throw new InvalidArgumentException('Bitte eine gültige Farbe wählen.');$out[$key]=$value;}
        elseif($type==='date'){$v=$value??'';if(!is_string($v))throw new InvalidArgumentException('Bitte ein gültiges Datum wählen.');if($v!==''){$d=DateTimeImmutable::createFromFormat('!Y-m-d',$v);if(!$d||$d->format('Y-m-d')!==$v)throw new InvalidArgumentException('Bitte ein gültiges Datum im Format JJJJ-MM-TT wählen.');}$out[$key]=$v;}
        elseif($type==='number'){if($value===null)$value=$field['default']??0;if($value!==null&&!is_numeric($value))throw new InvalidArgumentException('Bitte einen gültigen Zahlenwert angeben.');$out[$key]=max($field['min']??0,min($field['max']??160,(int)$value));}
        elseif($type==='select'){$keys=array_keys($field['options']);$out[$key]=in_array((string)$value,array_map('strval',$keys),true)?(string)$value:(string)$keys[0];}
        else{if($value!==null&&!is_scalar($value))throw new InvalidArgumentException('Bitte die Textfelder prüfen.');$value=(string)($value??'');if($type==='html')$out[$key]=cmsSanitizeHtml($value,$siteRoot);elseif($type==='url'){$url=cmsSafeUrl($value);if($value!==''&&$url==='')throw new InvalidArgumentException('Ein Linkziel ist ungültig.');$out[$key]=$url;}else{$max=$type==='textarea'?5000:2000;if(mb_strlen($value)>$max)throw new InvalidArgumentException('Ein Textfeld ist zu lang.');$out[$key]=$value;}}
    }return $out;
}
function cmsNormalizeDocument($doc,$siteRoot){
    if(!is_array($doc)||!isset($doc['blocks'])||!is_array($doc['blocks'])||count($doc['blocks'])>60)throw new InvalidArgumentException('Die Seite konnte nicht gelesen werden.');
    $doc=cmsRefinePlayaGuide(cmsRefineV20(cmsRefineV17($doc,$siteRoot)),$siteRoot);$doc=cmsRefineBusVideoV29($doc,$siteRoot);$doc=cmsEnsureHomeStoryBlock($doc,$siteRoot);if(count($doc['blocks'])>60)throw new InvalidArgumentException('Die Startseite benötigt Platz für den neuen Textabschnitt; höchstens 60 Abschnitte sind möglich.');
    $pageId=$doc['id']??'home';$entry=cmsPage($pageId);$seo=is_array($doc['seo']??null)?$doc['seo']:[];$out=['schema'=>1,'id'=>$pageId,'title'=>$entry['label'],'seo'=>[],'blocks'=>[]];$out['seo']=cmsSeoNormalize($seo);$out['seo']['image']=cmsImagePath($seo['image']??'assets/images/strand.jpg',$siteRoot);
    if($pageId==='home'){$out['home_story_managed']=true;if(!empty($doc['home_marketing_v15']))$out['home_marketing_v15']=true;}
    if($pageId==='playa-de-aro'){$out['playa_guide_v21']=true;$out['playa_guide_v23']=true;}
    if($pageId==='busreise'&&!empty($doc['bus_video_v29']))$out['bus_video_v29']=true;
    $out['refinements_v17']=true;$out['refinements_v20']=true;$schemas=cmsSchemas();$ids=[];$nativeSources=[];$visibleBlocks=0;
    foreach($doc['blocks'] as $block){if(!is_array($block))throw new InvalidArgumentException('Ein Abschnitt ist ungültig.');$type=$block['type']??'';$id=$block['id']??'';if(!is_string($type)||!isset($schemas[$type])||!is_string($id)||!preg_match('/^[a-zA-Z0-9_-]{4,80}$/',$id)||isset($ids[$id]))throw new InvalidArgumentException('Ein Abschnitt hat eine ungültige Kennung.');$ids[$id]=true;$s=is_array($block['settings']??null)?$block['settings']:[];
        $settings=['theme'=>in_array($s['theme']??'', ['plain','white','sand','blue','custom'],true)?$s['theme']:'plain','padding_top'=>max(0,min(160,(int)($s['padding_top']??66))),'padding_bottom'=>max(0,min(160,(int)($s['padding_bottom']??66))),'width'=>in_array($s['width']??'',['standard','wide','narrow'],true)?$s['width']:'standard'];
        if($type==='original')$settings['keep_spacing']=!isset($s['keep_spacing'])||$s['keep_spacing']!==false;
        foreach(['background','text_color'] as $key){$v=$s[$key]??'';if(!is_string($v)||($v!==''&&!preg_match('/^#[a-fA-F0-9]{6}$/',$v)))throw new InvalidArgumentException('Bitte eine gültige Farbe wählen.');$settings[$key]=$v;}
        $settings=array_merge($settings,cmsNormalizeAppearance($s));$settings['hyphenation']=filter_var($s['hyphenation']??false,FILTER_VALIDATE_BOOLEAN);
        $enabled = !isset($block['enabled']) || $block['enabled'] !== false;
        if (array_key_exists('lazy_render', $s)) {
            $settings['lazy_render'] = filter_var($s['lazy_render'], FILTER_VALIDATE_BOOLEAN);
        } elseif ($enabled && $visibleBlocks >= 2 && !in_array($type, ['hero', 'search', 'popup', 'price_table'], true)) {
            $settings['lazy_render'] = true;
        }
        if ($enabled) $visibleBlocks++;
        if(isset($s['intro_gap'])){if(!is_numeric($s['intro_gap'])||!is_finite((float)$s['intro_gap']))throw new InvalidArgumentException('Bitte einen gültigen Abstand zur Karten- oder Bildergruppe wählen.');$settings['intro_gap']=max(0,min(160,(int)$s['intro_gap']));}
        if(isset($s['card_design']))$settings['card_design']=cmsNormalizeSurface($s['card_design'],$siteRoot);
        if(isset($s['button_motion']))$settings['button_motion']=cmsNormalizeFields($s['button_motion'],cmsButtonMotionFields(),$siteRoot);
        if(isset($s['background_gradient']))$settings['background_gradient']=cmsNormalizeGradient($s['background_gradient']);
        $backgroundImage=cmsImagePath($s['background_image']??'',$siteRoot);
        if($backgroundImage!==''){
            $settings['background_image']=$backgroundImage;
            $fade=$s['background_fade']??0;
            $settings['background_fade']=is_numeric($fade)?max(0,min(100,(int)$fade)):0;
        }
        foreach(['heading_look','eyebrow_look'] as $key)if(isset($s[$key]))$settings[$key]=cmsNormalizeTitleLook($s[$key]);
        if($type==='promotions'){$block['content']['cards']=cmsEnsurePromotionCards($block['content']['cards']??[]);}
        $content=$type==='original'?cmsNormalizeNativeContent($block['content']??null,$pageId,$siteRoot):cmsNormalizeFields($block['content']??[],$schemas[$type]['fields'],$siteRoot);if($type==='original'){if(isset($nativeSources[$content['source']]))throw new InvalidArgumentException('Ein vorhandener Seitenabschnitt darf nur einmal verwendet werden.');$nativeSources[$content['source']]=true;}
        if(isset($s['text_alignments']))$settings['text_alignments']=cmsNormalizeTextAlignments($s['text_alignments'],$schemas[$type]['fields'],$content);
        $out['blocks'][]=['id'=>$id,'type'=>$type,'enabled'=>!isset($block['enabled'])||$block['enabled']!==false,'settings'=>$settings,'content'=>$content,'decorations'=>cmsNormalizeDecorations($block['decorations']??[],$siteRoot)];
    }return $out;
}
function cmsValidatePublication($doc){cmsValidateQuickOffers($doc);cmsValidateBuilderPublication($doc);cmsValidateDiscovery($doc);
    foreach ($doc['blocks'] as $block) {
        if (!$block['enabled'] || $block['type'] !== 'popup') continue;
        $popup = $block['content'];
        if (trim($popup['heading']) === '') {
            throw new InvalidArgumentException('Bitte eine Überschrift für das Popup eingeben.');
        }
        if ($popup['valid_from'] && $popup['valid_to'] && $popup['valid_to'] < $popup['valid_from']) {
            throw new InvalidArgumentException('Das Popup-Enddatum muss am oder nach dem Startdatum liegen.');
        }
    }
    if(($doc['id']??'')==='warum-goettenmar')foreach($doc['blocks'] as $block)if($block['enabled']&&in_array($block['type'],['hero','feature'],true)&&!empty($block['content']['image']['src'])){
        if(trim($block['content']['image']['alt'])==='')throw new InvalidArgumentException('Bitte das neue GoettenMar-Bild mit einem passenden Alternativtext beschreiben.');
        if($block['type']==='feature'&&trim($block['content']['image']['caption'])==='')throw new InvalidArgumentException('Bitte für das neue GoettenMar-Foto eine passende Bildunterschrift ergänzen.');
    }
    foreach($doc['blocks'] as $b)if($b['enabled']&&$b['type']==='slider')foreach($b['content']['items'] as $item)if($item['image']['src']!==''&&trim($item['image']['caption'])==='')throw new InvalidArgumentException('Bitte für jedes Sliderbild eine passende Bildunterschrift ergänzen.');
    foreach($doc['blocks'] as $b)if($b['enabled']){if($b['type']==='tabs')foreach($b['content']['items'] as $item)if(trim($item['label'])==='')throw new InvalidArgumentException('Bitte jeden Reiter beschriften.');if($b['type']==='social')foreach($b['content']['items'] as $item)if($item['url']!==''&&trim($item['label'])==='')throw new InvalidArgumentException('Bitte jeden Social-Media-Link beschriften.');if($b['type']==='downloads')foreach($b['content']['items'] as $item)if($item['file']!==''&&trim($item['label'])==='')throw new InvalidArgumentException('Bitte jeden Download beschriften.');}
    if(trim($doc['seo']['title'])===''||trim($doc['seo']['description'])==='')throw new InvalidArgumentException('Bitte Seitentitel und Beschreibung unter SEO ergänzen.');
    foreach(['desktop'=>'Desktop','tablet'=>'Tablet','mobile'=>'Handy'] as $device=>$label){$active=0;$h1=0;
        foreach($doc['blocks'] as $b){if(!$b['enabled']||isset($b['settings']['show_'.$device])&&!$b['settings']['show_'.$device])continue;$active++;
            if($b['type']==='original'){foreach($b['content']['fields'] as $f){$tag=$f['appearance']['heading_tag']??'auto';if(($tag==='auto'?$f['tag']:$tag)==='h1'){if(trim(strip_tags($f['value']))==='')throw new InvalidArgumentException('Bitte die Hauptüberschrift ergänzen.');$h1++;}if($f['kind']==='image'&&!empty($f['gallery'])&&$f['value']['src']!==''&&trim($f['value']['caption'])==='')throw new InvalidArgumentException('Bitte passende Bildunterschriften ergänzen.');}}
            elseif(isset($b['content']['heading'])&&trim($b['content']['heading'])!==''&&in_array($b['type'],['hero','feature','richtext','cards','operator','promotions','family','faq','story_teaser','tabs','slider','infobox','timeline','comparison','quote','overlay_image','downloads','video','offer_cards','guest_voices','social','content_columns','layout_columns','quick_offers','offer_carousel','cutout','ticker','quiz','memory','puzzle','treasure_hunt','code_block','image_legend','tile_matrix','auto_gallery','panorama','sticky_story','image_hotspots','contents_nav','csv_table','date_card','site_search','link_block','accordion','text_panorama','text_slider','text_spotlight','facts','facts_panorama','marginal_text','price_table'],true)){$tag=$b['settings']['heading_tag']??'auto';if(($tag==='auto'?($b['type']==='hero'?'h1':'h2'):$tag)==='h1')$h1++;}
            $walk=function($v)use(&$walk,&$h1){if(is_array($v))foreach($v as $x)$walk($x);elseif(is_string($v))$h1+=preg_match_all('/<h1(?:\s|>)/i',$v);};$walk($b['content']);
        }
        if(!$active||$h1!==1)throw new InvalidArgumentException($label.'-Ansicht: Bitte genau eine Hauptüberschrift H1 verwenden. Die übrigen Überschriften können H2 bis H6 sein.');
    }
}

require_once __DIR__.'/cms-native.php';

function cmsSchemas(){return array_diff_key(cmsSchemas__original(),array_flip(cmsBaukastenAusgeblendet()));}
function cmsBaukastenAusgeblendet(){return ['original','search','promotions','family','story_teaser','operator','offer_cards','offer_carousel','quick_offers','price_table','qualitybus'];}
