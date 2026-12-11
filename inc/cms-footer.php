<?php
require_once __DIR__.'/cms-qualitybus.php';
function cmsFooterDefaults(){
 $link=fn($label,$url)=>['label'=>$label,'url'=>$url,'enabled'=>true,'new_tab'=>false,'icon'=>''];
 return ['enabled'=>true,'mobile_accordion'=>true,'qualitybus_enabled'=>false,'desktop_columns'=>3,
 'brand'=>['enabled'=>true,'mode'=>'anton','image'=>['src'=>'','alt'=>'','title'=>'','caption'=>''],'link'=>'index.php','width'=>220,'body'=>'<p>Ein kurzer Satz über Ihre Website.</p>'],
 'columns'=>[
  ['id'=>'seiten','title'=>'Seiten','enabled'=>true,'body'=>'','links'=>[$link('Startseite','index.php')]],
  ['id'=>'kontakt','title'=>'Kontakt','enabled'=>true,'body'=>'<p>Ihr Name<br>Straße und Hausnummer<br>PLZ Ort</p>','links'=>[]]
 ],
 'bottom'=>['enabled'=>true,'copyright'=>'© {year} Meine Website','links'=>[]],
 'advice'=>['enabled'=>false,'eyebrow'=>'','heading'=>'Haben Sie Fragen?','body'=>'<p>Schreiben Sie uns gerne.</p>','buttons'=>[]],
 'style'=>['background'=>'#f3efe8','text'=>'#354b5e','heading'=>'#0f4c81','link'=>'#0f4c81','hover'=>'#ad4321','font'=>'inherit','text_size'=>16,'heading_size'=>19,'gap'=>32,'padding_top'=>56,'padding_bottom'=>28,'advice_background'=>'#0f4c81','advice_text'=>'#ffffff','review_background'=>'#ffffff','review_box_background'=>'#f5f7f3','review_accent'=>'#2d5a27','review_heading_size'=>15,'review_score_size'=>29,'review_padding'=>15]];
}
function cmsFooterText($value,$max,$label){if(!is_string($value)||mb_strlen($value)>$max)throw new InvalidArgumentException('Bitte '.$label.' prüfen.');return trim($value);}
function cmsFooterLinks($raw){
 if(!is_array($raw)||count($raw)>30)throw new InvalidArgumentException('Bitte höchstens 30 Links je Footer-Bereich verwenden.');$out=[];
 foreach($raw as $item){if(!is_array($item))throw new InvalidArgumentException('Ein Footer-Link ist ungültig.');$url=cmsFooterText($item['url']??'',1800,'das Linkziel');$safe=cmsSafeUrl($url);$enabled=filter_var($item['enabled']??true,FILTER_VALIDATE_BOOLEAN);$label=cmsFooterText($item['label']??'',150,'die Linkbeschriftung');if(($url!==''&&$safe==='')||($enabled&&($safe===''||$label==='')))throw new InvalidArgumentException('Angezeigte Footer-Links benötigen eine Beschriftung und ein gültiges Linkziel.');$icon=$item['icon']??'';if(!is_string($icon)||($icon!==''&&!isset(cmsIconNames()[$icon])))throw new InvalidArgumentException('Bitte ein gültiges Footer-Icon wählen.');$out[]=['icon'=>$icon,'label'=>$label,'url'=>$safe,'enabled'=>$enabled,'new_tab'=>filter_var($item['new_tab']??false,FILTER_VALIDATE_BOOLEAN)];}return $out;
}
function cmsNormalizeFooter($raw,$site){
 if(!is_array($raw))throw new InvalidArgumentException('Bitte die Footer-Einstellungen prüfen.');$d=cmsFooterDefaults();$out=$d;
 foreach(['brand','bottom','advice','style'] as $key)if(isset($raw[$key])&&!is_array($raw[$key]))throw new InvalidArgumentException('Ein Footer-Bereich ist ungültig.');
 foreach(['background_gradient','advice_gradient'] as $key)if(isset($raw[$key]))$out[$key]=cmsNormalizeGradient($raw[$key]);
 foreach(['enabled','mobile_accordion','qualitybus_enabled'] as $key)if(isset($raw[$key]))$out[$key]=filter_var($raw[$key],FILTER_VALIDATE_BOOLEAN);
 if(isset($raw['desktop_columns'])){if(!is_numeric($raw['desktop_columns']))throw new InvalidArgumentException('Bitte die Spaltenzahl prüfen.');$out['desktop_columns']=max(1,min(6,(int)$raw['desktop_columns']));}
 foreach(['brand','bottom','advice'] as $key)if(isset($raw[$key]['enabled']))$out[$key]['enabled']=filter_var($raw[$key]['enabled'],FILTER_VALIDATE_BOOLEAN);
 $brand=$raw['brand']??[];if(isset($brand['mode'])){if(!in_array($brand['mode'],['context','anton','goettenmar','custom'],true))throw new InvalidArgumentException('Bitte ein gültiges Footer-Logo wählen.');$out['brand']['mode']=$brand['mode'];}
 if(in_array($out['brand']['mode'],['context','goettenmar'],true))$out['brand']['mode']='anton';
 if(isset($brand['image']))$out['brand']['image']=cmsNormalizeFields(['image'=>$brand['image']],[cmsField('image','Footer-Logo','image')],$site)['image'];
 if(isset($brand['link'])){$url=cmsFooterText($brand['link'],1800,'den Logo-Link');if($url!==''&&!cmsSafeUrl($url))throw new InvalidArgumentException('Der Logo-Link ist ungültig.');$out['brand']['link']=cmsSafeUrl($url);}
 if(isset($brand['width'])){if(!is_numeric($brand['width']))throw new InvalidArgumentException('Bitte die Logobreite prüfen.');$out['brand']['width']=max(80,min(440,(int)$brand['width']));}
 if(isset($brand['body']))$out['brand']['body']=cmsSanitizeHtml($brand['body'],$site);
 if($out['brand']['mode']==='custom'&&stripos($out['brand']['image']['src'],'goettenmar')!==false)$out['brand']['mode']='anton';
 if($out['brand']['enabled']&&$out['brand']['mode']==='custom'&&empty($out['brand']['image']['src']))throw new InvalidArgumentException('Bitte das eigene Footer-Logo aus der Medienbibliothek wählen.');
 if(isset($raw['columns'])){if(!is_array($raw['columns'])||count($raw['columns'])>8)throw new InvalidArgumentException('Bitte höchstens acht Footer-Spalten anlegen.');$out['columns']=[];$ids=[];foreach($raw['columns'] as $i=>$column){if(!is_array($column))throw new InvalidArgumentException('Eine Footer-Spalte ist ungültig.');$id=$column['id']??'column-'.$i;if(!is_string($id)||!preg_match('/^[a-z0-9_-]{2,80}$/i',$id)||isset($ids[$id]))throw new InvalidArgumentException('Die Footer-Spalten benötigen eindeutige Kennungen.');$ids[$id]=true;$title=cmsFooterText($column['title']??'',120,'die Spaltenüberschrift');$enabled=filter_var($column['enabled']??true,FILTER_VALIDATE_BOOLEAN);if($enabled&&$title==='')throw new InvalidArgumentException('Eine angezeigte Footer-Spalte benötigt eine Überschrift.');$out['columns'][]=['id'=>$id,'title'=>$title,'enabled'=>$enabled,'body'=>cmsSanitizeHtml($column['body']??'',$site),'links'=>cmsFooterLinks($column['links']??[])];}}
 if(isset($raw['bottom']['copyright']))$out['bottom']['copyright']=cmsFooterText($raw['bottom']['copyright'],240,'den Copyright-Text');
 if(isset($raw['bottom']['links']))$out['bottom']['links']=cmsFooterLinks($raw['bottom']['links']);
 foreach(['eyebrow'=>160,'heading'=>240] as $key=>$max)if(isset($raw['advice'][$key]))$out['advice'][$key]=cmsFooterText($raw['advice'][$key],$max,'den Beratungstext');
 if(isset($raw['advice']['body']))$out['advice']['body']=cmsSanitizeHtml($raw['advice']['body'],$site);
 if(isset($raw['advice']['buttons'])){$fields=cmsSchemas()['hero']['fields'];$field=end($fields);$out['advice']['buttons']=cmsNormalizeFields(['buttons'=>$raw['advice']['buttons']],[$field],$site)['buttons'];}
 foreach(['background','text','heading','link','hover','advice_background','advice_text','review_background','review_box_background','review_accent'] as $key)if(isset($raw['style'][$key])){$color=$raw['style'][$key];if(!is_string($color)||!preg_match('/^#[a-f0-9]{6}$/i',$color))throw new InvalidArgumentException('Bitte gültige Footer-Farben wählen.');$out['style'][$key]=$color;}
 if(isset($raw['style']['font'])){if(!is_string($raw['style']['font'])||!isset(cmsFontChoices()[$raw['style']['font']]))throw new InvalidArgumentException('Bitte eine gültige Footer-Schrift wählen.');$out['style']['font']=$raw['style']['font'];}
 foreach(['text_size'=>[13,26],'heading_size'=>[15,32],'gap'=>[12,80],'padding_top'=>[0,140],'padding_bottom'=>[0,100],'review_heading_size'=>[13,22],'review_score_size'=>[22,40],'review_padding'=>[0,30]] as $key=>[$min,$max])if(isset($raw['style'][$key])){if(!is_numeric($raw['style'][$key]))throw new InvalidArgumentException('Bitte die Footer-Größen prüfen.');$out['style'][$key]=max($min,min($max,(int)$raw['style'][$key]));}
 foreach(array_merge([$out['brand']['body'],$out['advice']['body']],array_column($out['columns'],'body')) as $html)if(preg_match('/<h1(?:\s|>)/i',$html))throw new InvalidArgumentException('Im Footer bitte Überschriften ab H2 verwenden; H1 gehört zum Hauptinhalt.');
 return $out;
}
function cmsFooterLink($item){if(rtrim($item['url'],'/')==='https://www.goetten.net/agb')$item['url']='reisebedingungen.php';if(!$item['enabled']||!cmsNavigationVisible($item))return;?><a href="<?= cmsE(cmsNavigationUrl($item['url'])) ?>" <?= $item['new_tab']?'target="_blank" rel="noopener noreferrer"':'' ?>><?php if(!empty($item['icon']))cmsIcon($item['icon'],19); ?><span><?= cmsE($item['label']) ?></span></a><?php }
// v19 (29.11.): Symbole für Beratung & Buchung, wenn im Editor keins gewählt ist.
function cmsFooterAutoIcon($item){if(!empty($item['icon']))return $item;$u=strtolower($item['url']);$map=['tel:'=>'phone','mailto:'=>'mail','kontakt'=>'message-circle','fragen'=>'message-circle-more','reiseinfos'=>'info','anfrage'=>'send','reiseplanen'=>'calculator','anton-goetten'=>'bus','http'=>'globe'];foreach($map as $k=>$icon)if(strpos($u,$k)!==false){$item['icon']=$icon;break;}return $item;}
function cmsRenderFooter(){
 global $siteBrand,$scriptFile;$design=cmsPublicDesign();$f=$design['footer'];$s=$f['style'];$advice=$f['advice'];if($advice['eyebrow']==='Gemeinsam den passenden Urlaub finden')$advice['eyebrow']='Persönlich für Sie da';if($advice['heading']==='Wir sind gerne für Sie da.')$advice['heading']='Wir beraten Sie persönlich.';
 $adviceButtons=[];
 foreach($advice['buttons'] as $button){
    if(ltrim($button['url'],'./')==='anfrage.php'){
        if(in_array($scriptFile??'',['reiseberechnen.php','anfrage.php'],true))continue;
        $button['url']='reiseplanen.php';
        $button['label']='Reise planen & Preis berechnen';
    }
    $adviceButtons[]=$button;
 }
 if($advice['enabled']): ?><section class="advice footer-advice" style="background:<?= cmsE(cmsGradientCss($f['advice_gradient']??[])?:$s['advice_background']) ?>;--advice-ink:<?= $s['advice_text'] ?>"><div class="container advice-inner"><div><span class="kicker"><?= cmsE($advice['eyebrow']) ?></span><h2><?= cmsE($advice['heading']) ?></h2><div class="cms-richtext"><?= $advice['body'] ?></div></div><?php cmsButtons($adviceButtons,'advice-actions action-group action-group--stack'); ?></div></section><?php endif;
 if(!$f['enabled'])return;$columns=array_values(array_filter($f['columns'],fn($c)=>$c['enabled']));$brand=$f['brand'];$qualityBus=false&&($scriptFile??'')!=='anton-goetten-reisen.php';$showFirst=$brand['enabled']||$design['reviews']['enabled']||$qualityBus;$count=min($f['desktop_columns'],max(1,count($columns)+($showFirst?1:0)));
 $style='--footer-bg:'.(cmsGradientCss($f['background_gradient']??[])?:$s['background']).';--footer-text:'.$s['text'].';--footer-heading:'.$s['heading'].';--footer-link:'.$s['link'].';--footer-hover:'.$s['hover'].';--footer-text-size:'.$s['text_size'].'px;--footer-heading-size:'.$s['heading_size'].'px;--footer-gap:'.$s['gap'].'px;--footer-top:'.$s['padding_top'].'px;--footer-bottom:'.$s['padding_bottom'].'px;--footer-columns:'.$count.';--footer-logo-width:'.$brand['width'].'px';$style.=';--review-bg:'.$s['review_background'].';--review-box-bg:'.$s['review_box_background'].';--review-accent:'.$s['review_accent'].';--review-heading-size:'.$s['review_heading_size'].'px;--review-score-size:'.$s['review_score_size'].'px;--review-padding:'.$s['review_padding'].'px';if($font=cmsFontCss($s['font']))$style.=';--footer-font:'.$font;
 ?><footer class="site-footer" style="<?= cmsE($style) ?>"><div class="container footer-grid"><?php if($showFirst): ?><div class="footer-brand-column"><?php if($brand['enabled']):
 $logo=$siteBrand;if($brand['mode']==='anton')$logo=$siteBrand;elseif($brand['mode']==='goettenmar')$logo=$siteBrand;elseif($brand['mode']==='custom')$logo=['src'=>$brand['image']['src'],'name'=>$brand['image']['alt'],'class'=>'footer-custom-logo'];
 $tag=$brand['link']?'a':'span';?><<?= $tag ?> class="logo" <?= $brand['link']?'href="'.cmsE(cmsNavigationUrl($brand['link'])).'"':'' ?>><img class="<?= cmsE($logo['class']) ?>" src="<?= cmsE($logo['src']) ?>" alt="<?= cmsE($logo['name']) ?>" <?php $size=@getimagesize(dirname(__DIR__).'/'.$logo['src']);if($size)echo 'width="'.(int)$size[0].'" height="'.(int)$size[1].'" '; ?>loading="lazy"></<?= $tag ?>><div class="cms-richtext footer-brand-copy"><?= $brand['body'] ?></div><?php endif;cmsRenderReviewWidget(true); if($qualityBus)cmsRenderQualityBus([],true); ?></div><?php endif; ?>
 <?php foreach($columns as $i=>$column): ?><div class="footer-column footer-column--<?= cmsE($column['id']) ?>" data-footer-column><h3><button class="footer-toggle" type="button" disabled aria-controls="footer-links-<?= $i ?>"><?= cmsE($column['title']) ?><span aria-hidden="true">+</span></button></h3><div class="footer-links" id="footer-links-<?= $i ?>"><?php foreach($column['links'] as $link)cmsFooterLink($column['id']==='beratung'?cmsFooterAutoIcon($link):$link); ?><div class="cms-richtext"><?= $column['body'] ?></div><?php if(false): ?><p class="footer-hours"><?php cmsIcon('clock',19); ?><span>Telefonisch erreichbar<br><strong>Mo–Fr 9–18 Uhr</strong></span></p><?php endif; ?></div></div><?php endforeach; ?></div>
 <?php if(function_exists('shareFooterBar'))shareFooterBar(true); ?><?php if($f['bottom']['enabled']): ?><div class="container footer-bottom"><span><?= cmsE(str_replace('{year}',date('Y'),$f['bottom']['copyright'])) ?></span><div><?php foreach($f['bottom']['links'] as $link)cmsFooterLink($link); ?></div></div><?php endif; ?></footer><?php
}
