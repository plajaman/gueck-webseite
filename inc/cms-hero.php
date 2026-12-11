<?php
function cmsHeroOptionFields(){return [cmsField('mobile_image','Eigenes Handybild (optional)','image'),cmsField('mobile_layout','Handydarstellung','select',['options'=>['overlay'=>'Bild hinter dem Text','stack'=>'Bild über dem Text']]),cmsField('fit','Bildfüllung','select',['options'=>['cover'=>'Fläche füllen · Beschnitt möglich','contain'=>'Ganzes Motiv sichtbar']]),cmsField('x','Bildausschnitt links/rechts · %','number',['min'=>0,'max'=>100,'default'=>50]),cmsField('y','Bildausschnitt oben/unten · %','number',['min'=>0,'max'=>100,'default'=>47]),cmsField('mobile_x','Handy-Ausschnitt links/rechts · %','number',['min'=>0,'max'=>100,'default'=>50]),cmsField('mobile_y','Handy-Ausschnitt oben/unten · %','number',['min'=>0,'max'=>100,'default'=>47])];}
function cmsNormalizeHeroOptions($raw,$site){if(!is_array($raw))throw new InvalidArgumentException('Bitte die Bilddarstellung prüfen.');$all=cmsNormalizeFields($raw,cmsHeroOptionFields(),$site);return array_intersect_key($all,$raw);}
function cmsHeroClass($o){return ($o['mobile_layout']??'overlay')==='stack'?' cms-mobile-stack':'';}
function cmsHeroStyle($o){$v=[];foreach(['x'=>'--hero-x','y'=>'--hero-y','mobile_x'=>'--hero-mobile-x','mobile_y'=>'--hero-mobile-y'] as $key=>$css)if(isset($o[$key]))$v[]=$css.':'.(int)$o[$key].'%';if(isset($o['fit']))$v[]='--hero-fit:'.$o['fit'];return implode(';',$v);}
function cmsHeroImage($image,$options){if(empty($image['src']))return;if(!empty($options['mobile_image']['src'])){?><picture class="cms-hero-picture"><source media="(max-width:760px)" srcset="<?= cmsE($options['mobile_image']['src']) ?>"><?php cmsImage($image,'hero-image',true); ?></picture><?php }else cmsImage($image,'hero-image',true);}
function cmsBenefitIcon($key){
    if($key==='check'){echo '✓';return;}$icons=[
    'seat'=>'M5 11V6a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v5M4 10a2 2 0 0 1 2 2v3h12v-3a2 2 0 1 1 4 0v6H2v-6a2 2 0 0 1 2-2ZM5 18v3m14-3v3',
    'route'=>'M8 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm14 14a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM5 8v4a4 4 0 0 0 4 4h6m4-4V8a4 4 0 0 0-4-4h-3',
    'wallet'=>'M20 7V4H5a3 3 0 0 0 0 6h17v11H5a3 3 0 0 1-3-3V7m20 7h-6v4h6',
    'people'=>'M9 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm12 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM1 21v-3a5 5 0 0 1 10 0v3m2 0v-3a5 5 0 0 1 10 0v3',
    'luggage'=>'M8 5V2h8v3M6 5h12v15H6ZM9 5v15m6-15v15M8 20v2m8-2v2',
    'sun'=>'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2'];
    if(!isset($icons[$key])){echo '✓';return;}?><svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="<?= $icons[$key] ?>"></path></svg><?php
}
