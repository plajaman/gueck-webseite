<?php
function cmsFontChoices(){return ['inherit'=>'Wie Website','manrope'=>'Manrope · lokal','arial'=>'Arial','georgia'=>'Georgia','system'=>'Systemschrift'];}
function cmsFontCss($key){return ['manrope'=>'Manrope,Arial,sans-serif','arial'=>'Arial,sans-serif','georgia'=>'Georgia,serif','system'=>'system-ui,sans-serif'][$key]??'';}
function cmsNormalizeAppearance($input){
    if(!is_array($input))throw new InvalidArgumentException('Bitte die Gestaltungseinstellungen prüfen.');$out=[];
    foreach(['heading_size'=>[0,100],'heading_mobile_size'=>[0,70],'text_size'=>[0,36],'effect_duration'=>[200,1200],'effect_delay'=>[0,800]] as $key=>[$min,$max])if(array_key_exists($key,$input)){
        if(!is_scalar($input[$key])||!is_numeric($input[$key]))throw new InvalidArgumentException('Bitte gültige Schriftgrößen und Effektzeiten angeben.');$out[$key]=max($min,min($max,(int)$input[$key]));
    }
    foreach(['heading_color','body_color'] as $key)if(array_key_exists($key,$input)){$v=$input[$key];if(!is_string($v)||($v!==''&&!preg_match('/^#[a-f0-9]{6}$/i',$v)))throw new InvalidArgumentException('Bitte eine gültige Schriftfarbe wählen.');$out[$key]=$v;}
    foreach(['heading_font','body_font'] as $key)if(isset($input[$key])){if(!is_string($input[$key])||!isset(cmsFontChoices()[$input[$key]]))throw new InvalidArgumentException('Bitte eine angebotene Schrift wählen.');$out[$key]=$input[$key];}
    foreach(['heading_tag'=>['auto','h1','h2','h3','h4','h5','h6'],'text_align'=>['inherit','left','center','right'],'effect'=>['none','fade','slide','zoom']] as $key=>$allowed)if(isset($input[$key])){if(!is_string($input[$key])||!in_array($input[$key],$allowed,true))throw new InvalidArgumentException('Bitte eine gültige Darstellung wählen.');$out[$key]=$input[$key];}
    foreach(['show_desktop','show_tablet','show_mobile'] as $key)if(array_key_exists($key,$input))$out[$key]=filter_var($input[$key],FILTER_VALIDATE_BOOLEAN);
    return $out;
}
function cmsAppearanceStyle($s){
    $v=[];foreach(['heading_size'=>'--cms-heading-size','heading_mobile_size'=>'--cms-heading-mobile','text_size'=>'--cms-text-size'] as $key=>$css)if(!empty($s[$key]))$v[]=$css.':'.(int)$s[$key].'px';
    foreach(['heading_color'=>'--cms-heading-color','body_color'=>'--cms-body-color'] as $key=>$css)if(!empty($s[$key]))$v[]=$css.':'.$s[$key];
    foreach(['heading_font'=>'--cms-heading-font','body_font'=>'--cms-body-font'] as $key=>$css)if($font=cmsFontCss($s[$key]??''))$v[]=$css.':'.$font;
    if(!empty($s['text_align'])&&$s['text_align']!=='inherit')$v[]='--cms-text-align:'.$s['text_align'];
    if(($s['effect']??'none')!=='none'){$v[]='--cms-effect-duration:'.($s['effect_duration']??500).'ms';$v[]='--cms-effect-delay:'.($s['effect_delay']??0).'ms';}
    return implode(';',$v);
}
function cmsAppearanceClass($s){$out='';foreach(['desktop','tablet','mobile'] as $device)if(isset($s['show_'.$device])&&!$s['show_'.$device])$out.=' cms-hide-'.$device;if(($s['effect']??'none')!=='none')$out.=' cms-effect-'.$s['effect'];return $out;}
function cmsLazySectionClass(array $settings): string
{
    $siteSettings=$GLOBALS['siteMode']??$GLOBALS['config']??[];
    return !defined('CMS_FORCE_PREVIEW') && ($siteSettings['lazy_sections']??true) && !empty($settings['lazy_render'])
        ? ' cms-lazy-section'
        : '';
}
function cmsHeadingTag($default='h2'){$tag=$GLOBALS['cmsBlockSettings']['heading_tag']??'auto';return $tag==='auto'?$default:$tag;}
function cmsStyledHeading($text,$default='h2'){if(trim($text)==='')return;$tag=cmsHeadingTag($default);$look=$GLOBALS['cmsBlockSettings']['heading_look']??[];echo '<'.$tag.cmsTitleAttributes($look).'>'.nl2br(cmsTitleText($text,$look)).'</'.$tag.'>';}
function cmsButtonStyle($b){$v=[];if($g=cmsGradientCss($b['gradient']??[]))$v[]='--cms-btn-gradient:'.$g;if($g=cmsGradientCss($b['hover_gradient']??[]))$v[]='--cms-btn-hover-gradient:'.$g;foreach(['bg'=>'--cms-btn-bg','fg'=>'--cms-btn-fg','border_color'=>'--cms-btn-border','hover_bg'=>'--cms-btn-hover'] as $key=>$css)if(!empty($b[$key]))$v[]=$css.':'.$b[$key];if(isset($b['radius'])&&$b['radius']>=0)$v[]='--cms-btn-radius:'.(int)$b['radius'].'px';return implode(';',$v);}

function cmsNormalizeTitleLook($input){
    if(!is_array($input))throw new InvalidArgumentException('Bitte die Überschriftengestaltung prüfen.');
    $out=[];
    foreach(['heading_color','accent'] as $key){
        $value=$input[$key]??'';
        if(!is_string($value)||($value!==''&&!preg_match('/^#[0-9a-f]{6}$/i',$value)))throw new InvalidArgumentException('Bitte eine gültige Effektfarbe wählen.');
        if($value!=='')$out[$key]=$value;
    }
    foreach(['heading_size'=>[100,0],'heading_mobile_size'=>[70,0],'strength'=>[12,3],'duration'=>[1600,550],'delay'=>[1200,0]] as $key=>[$max,$default]){
        $value=$input[$key]??$default;
        if(!is_numeric($value)||!is_finite((float)$value))throw new InvalidArgumentException('Bitte eine gültige Effektstärke, Größe oder Zeit wählen.');
        if((int)$value!==$default)$out[$key]=max(0,min($max,(int)$value));
    }
    $word=$input['accent_word']??'';
    if(!is_string($word)||mb_strlen($word)>90)throw new InvalidArgumentException('Bitte ein kürzeres Wort oder einen kurzen Text zum Markieren eingeben.');
    if(trim($word)!=='')$out['accent_word']=trim($word);
    $animation=$input['animation']??'none';
    if(!in_array($animation,['none','fade','slide','zoom','reveal','slide-side'],true))throw new InvalidArgumentException('Bitte eine angebotene Animation wählen.');
    if($animation!=='none')$out['animation']=$animation;
    foreach(['shadow','outline','glow','gradient','underline','highlight'] as $key)if(filter_var($input[$key]??false,FILTER_VALIDATE_BOOLEAN))$out[$key]=true;
    foreach(['animate_desktop','animate_mobile'] as $key)if(isset($input[$key])&&!filter_var($input[$key],FILTER_VALIDATE_BOOLEAN))$out[$key]=false;
    return $out;
}
function cmsTitlePresentation($s){
    if(!$s)return ['', ''];
    $classes=['cms-title-look'];$style=[];
    foreach(['heading_color'=>'--title-color','accent'=>'--title-accent'] as $key=>$prop)if(!empty($s[$key]))$style[]=$prop.':'.$s[$key];
    foreach(['heading_size'=>'--title-size','heading_mobile_size'=>'--title-mobile-size'] as $key=>$prop)if(!empty($s[$key]))$style[]=$prop.':'.$s[$key].'px';
    $style[]='--title-effect-strength:'.($s['strength']??3).'px';
    foreach(['shadow','outline','glow','gradient','underline','highlight'] as $key)if(!empty($s[$key]))$classes[]='cms-title-'.$key;
    if(!empty($s['animation'])){
        $classes[]='cms-effect-'.$s['animation'];
        foreach(['desktop','mobile'] as $device)if(($s['animate_'.$device]??true)===false)$classes[]='cms-title-no-animation-'.$device;
        $style[]='--cms-effect-duration:'.max(180,$s['duration']??550).'ms';
        $style[]='--cms-effect-delay:'.($s['delay']??0).'ms';
    }
    return [implode(' ',$classes),implode(';',$style)];
}
function cmsTitleAttributes($look,$base=''){
    [$class,$style]=cmsTitlePresentation($look);
    $class=trim($base.' '.$class);
    return ($class!==''?' class="'.cmsE($class).'"':'').($style!==''?' style="'.cmsE($style).'"':'');
}
function cmsTitleParts($text,$look){
    if(empty($look['accent_word']))return [$text];
    return preg_split('~('.preg_quote($look['accent_word'],'~').')~iu',$text,-1,PREG_SPLIT_DELIM_CAPTURE)?:[$text];
}
function cmsTitleText($text,$look){
    $html='';
    foreach(cmsTitleParts($text,$look) as $i=>$part)$html.=$i%2?'<mark class="cms-title-word">'.cmsE($part).'</mark>':cmsE($part);
    return $html;
}
function cmsEyebrow($text,$class='kicker'){
    $look=$GLOBALS['cmsBlockSettings']['eyebrow_look']??[];
    if(trim($text)!=='')echo '<span'.cmsTitleAttributes($look,$class.' cms-eyebrow').'>'.cmsTitleText($text,$look).'</span>';
}

function cmsNormalizeGradient($value){
    if($value===null||$value===[])return [];
    if(!is_array($value))throw new InvalidArgumentException('Bitte einen gültigen Farbverlauf wählen.');
    if(!filter_var($value['enabled']??false,FILTER_VALIDATE_BOOLEAN))return [];
    $from=$value['from']??'#0f4c81';$to=$value['to']??'#e97451';$angle=$value['angle']??90;
    if(!is_string($from)||!is_string($to)||!preg_match('/^#[0-9a-f]{6}$/i',$from)||!preg_match('/^#[0-9a-f]{6}$/i',$to)||!is_numeric($angle)||!is_finite((float)$angle)){
        throw new InvalidArgumentException('Bitte zwei gültige Farben und einen Winkel für den Verlauf wählen.');
    }
    return ['enabled'=>true,'from'=>$from,'to'=>$to,'angle'=>max(0,min(360,(int)$angle))];
}
function cmsGradientCss($value){
    return !empty($value['enabled'])?'linear-gradient('.(int)$value['angle'].'deg,'.$value['from'].','.$value['to'].')':'';
}
