<?php
// Structured, bounded layouts. No executable code, external media or recursive containers.
function cmsLayoutSchemas($intro,$image,$buttons){
 $element=[cmsField('kind','Inhaltstyp','select',['options'=>['heading'=>'Überschrift','text'=>'Text','image'=>'Bild','button'=>'Link / Button','icon'=>'Icon']]),cmsField('heading','Überschrift'),cmsField('heading_level','Überschriftsebene','select',['options'=>['h3'=>'H3','h2'=>'H2','h4'=>'H4']]),cmsField('body','Text','html'),$image,cmsField('label','Buttontext / Iconbeschreibung'),cmsField('url','Linkziel','url'),cmsField('style','Buttondarstellung','select',['options'=>['primary'=>'Koralle','outline'=>'Rahmen','white'=>'Weiß']]),cmsField('new_tab','Link in neuem Tab öffnen','boolean'),cmsField('icon','Icon','icon'),cmsField('align','Ausrichtung','select',['options'=>['left'=>'Links','center'=>'Mitte','right'=>'Rechts']]),cmsField('design','Element gestalten','item_design'),cmsField('link','Link gestalten · Button, Text, Symbol oder Bild','button_design')];
 $column=[cmsField('heading','Spaltenname · nur im Editor'),cmsField('weight','Breitengewicht · Desktop','number',['min'=>5,'max'=>100,'default'=>50]),cmsField('tablet_order','Reihenfolge Tablet · 0 = wie Desktop','number',['min'=>0,'max'=>4,'default'=>0]),cmsField('mobile_order','Reihenfolge Handy · 0 = wie Desktop','number',['min'=>0,'max'=>4,'default'=>0]),cmsField('hide_tablet','Auf dem Tablet ausblenden','boolean'),cmsField('hide_mobile','Auf dem Handy ausblenden','boolean'),cmsField('design','Spalte gestalten','item_design'),cmsField('elements','Inhalte dieser Spalte','list',['max'=>20,'fields'=>$element])];
 return ['layout_columns'=>['label'=>'Flexibles Spaltenlayout · direkt anordnen','fields'=>array_merge($intro,[cmsField('gap','Abstand zwischen Spalten · px','number',['min'=>0,'max'=>80,'default'=>24]),cmsField('element_gap','Abstand zwischen Inhalten · px','number',['min'=>0,'max'=>80,'default'=>20]),cmsField('tablet_columns','Spalten nebeneinander auf dem Tablet','select',['options'=>['2'=>'Zwei','1'=>'Eine','3'=>'Drei','4'=>'Vier']]),cmsField('mobile_columns','Spalten nebeneinander auf dem Handy','select',['options'=>['1'=>'Eine','2'=>'Zwei']]),cmsField('items','Spalten','list',['max'=>4,'fields'=>$column]),$buttons])]];
}
function cmsLayoutPresets(){
 $text=fn($kind,$value)=>['kind'=>$kind,'heading'=>$kind==='heading'?$value:'','body'=>$kind==='text'?'<p>'.$value.'</p>':''];
 return ['layout_columns'=>['heading'=>'Ihr neuer Abschnitt','gap'=>24,'element_gap'=>20,'tablet_columns'=>'2','mobile_columns'=>'1','items'=>[
 ['heading'=>'Erste Spalte','weight'=>50,'elements'=>[$text('heading','Platz für Ihre Ideen'),$text('text','Texte, Bilder und Buttons lassen sich in der Vorschau einzeln anordnen.')]],
 ['heading'=>'Zweite Spalte','weight'=>50,'elements'=>[$text('heading','Passend für jedes Gerät'),$text('text','Auf dem Handy stehen Ihre Spalten übersichtlich untereinander.')]]]]];
}
function cmsLayoutPreviewAttributes($path,$kind=''){
 if(!defined('CMS_FORCE_PREVIEW'))return '';
 return $kind?' data-cms-edit-path="'.cmsE($path).'" data-cms-edit-kind="'.cmsE($kind).'"':'';
}
function cmsRenderLayoutModule($block,$id,$class){
 if($block['type']!=='layout_columns')return false;
 $c=$block['content'];$weights=implode(' ',array_map(fn($v)=>'minmax(0,'.max(5,min(100,(int)$v['weight'])).'fr)',$c['items']));
 ?><section id="<?= cmsE($id) ?>" class="<?= cmsE($class) ?> cms-flex-layout" style="<?= cmsE(cmsSectionStyle($block['settings'])) ?>"><div class="container cms-inner"><?php cmsHeading($c); ?>
 <div class="cms-layout-grid" style="--layout-desktop:<?= cmsE($weights?:'minmax(0,1fr)') ?>;--layout-tablet:<?= (int)$c['tablet_columns'] ?>;--layout-mobile:<?= (int)$c['mobile_columns'] ?>;--layout-gap:<?= (int)$c['gap'] ?>px;--layout-element-gap:<?= (int)$c['element_gap'] ?>px">
 <?php foreach($c['items']as$i=>$column):$p='content/items/'.$i; ?>
 <div class="cms-layout-column cms-column-box cms-item-scope<?= cmsE(cmsAppearanceClass($column['design'])) ?><?= $column['hide_tablet']?' layout-hide-tablet':'' ?><?= $column['hide_mobile']?' layout-hide-mobile':'' ?>" style="<?= cmsE(cmsItemStyle($column['design'])) ?>;--layout-tablet-order:<?= (int)($column['tablet_order']?:$i+1) ?>;--layout-mobile-order:<?= (int)($column['mobile_order']?:$i+1) ?>" <?= defined('CMS_FORCE_PREVIEW')?'data-layout-column="'.$i.'"':'' ?>>
 <?php foreach($column['elements']as$j=>$e):$path=$p.'/elements/'.$j;$kind=$e['kind']; ?>
 <div class="cms-layout-element cms-item-scope layout-align-<?= cmsE($e['align']) ?><?= cmsE(cmsAppearanceClass($e['design'])) ?>" style="<?= cmsE(cmsItemStyle($e['design'])) ?>" <?= defined('CMS_FORCE_PREVIEW')?'data-layout-element="'.$j.'"':'' ?>>
 <?php if($kind==='heading'): $tag=in_array($e['heading_level'],['h2','h3','h4'],true)?$e['heading_level']:'h3'; ?><<?= $tag ?><?= cmsLayoutPreviewAttributes($path.'/heading','text') ?>><?= cmsE($e['heading']) ?></<?= $tag ?>>
 <?php elseif($kind==='text'): ?><div class="cms-richtext"<?= cmsLayoutPreviewAttributes($path.'/body','html') ?>><?= $e['body'] ?></div>
 <?php elseif($kind==='image'): ob_start();cmsImage($e['image']);$html=ob_get_clean();if(defined('CMS_FORCE_PREVIEW')){if($html)$html=preg_replace('/<img /','<img '.cmsLayoutPreviewAttributes($path.'/image','image').' ',$html,1);else $html='<button type="button" class="cms-layout-image-placeholder"'.cmsLayoutPreviewAttributes($path.'/image','image').'>Bild auswählen</button>';}echo $html;
 elseif($kind==='button'): cmsButtons([array_merge(['label'=>$e['label'],'url'=>$e['url'],'style'=>$e['style'],'new_tab'=>$e['new_tab'],'icon'=>$e['icon']],$e['link']??[])]); ?>
 <?php elseif($kind==='icon'): ?><span class="cms-layout-icon"<?= $e['label']?' role="img" aria-label="'.cmsE($e['label']).'"':' aria-hidden="true"' ?><?= cmsLayoutPreviewAttributes($path.'/icon','icon') ?>><?php cmsIcon($e['icon']?:'star',48); ?></span><?php endif; ?>
 </div><?php endforeach; ?></div><?php endforeach; ?></div><?php cmsButtons($c['buttons']); ?></div></section><?php return true;
}
