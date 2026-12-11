<?php
function cmsServiceBarDefaults(){return ['enabled'=>false,'mobile'=>false,'text'=>'Hier kann ein kurzer Hinweis stehen','text_url'=>'','link_text'=>'','link_url'=>'','background'=>'#0f4c81','foreground'=>'#ffffff','gradient'=>false,'gradient_end'=>'#163d58','angle'=>90,'font_size'=>0,'padding'=>0];}
function cmsNormalizeServiceBar($input){
    if(!is_array($input))throw new InvalidArgumentException('Die Einstellungen der oberen Zeile sind ungültig.');$out=cmsServiceBarDefaults();
    foreach(['enabled','mobile','gradient'] as $key)$out[$key]=filter_var($input[$key]??$out[$key],FILTER_VALIDATE_BOOLEAN);
    foreach(['text'=>240,'link_text'=>180] as $key=>$max){$v=$input[$key]??$out[$key];if(!is_string($v)||mb_strlen($v)>$max)throw new InvalidArgumentException('Bitte kürzere Beschriftungen für die obere Zeile verwenden.');$out[$key]=trim($v);}
    foreach(['text_url','link_url'] as $key){$v=$input[$key]??$out[$key];if(!is_string($v)||($v!==''&&cmsSafeUrl($v)===''))throw new InvalidArgumentException('Bitte gültige Links für die obere Zeile angeben.');$out[$key]=$v===''?'':cmsSafeUrl($v);}
    foreach(['background','foreground','gradient_end'] as $key){$v=$input[$key]??$out[$key];if($v==='')$v=$out[$key];if(!is_string($v)||!preg_match('/^#[a-f0-9]{6}$/i',$v))throw new InvalidArgumentException('Bitte gültige Farben für die obere Zeile wählen.');$out[$key]=$v;}
    foreach(['angle'=>[0,360],'font_size'=>[0,28],'padding'=>[0,40]] as $key=>[$min,$max]){$v=$input[$key]??$out[$key];if(!is_scalar($v)||!is_numeric($v))throw new InvalidArgumentException('Bitte gültige Größen für die obere Zeile angeben.');$out[$key]=max($min,min($max,(int)$v));}
    return $out;
}
function cmsServiceBarCss($bar){
    $bg=$bar['gradient']?'linear-gradient('.$bar['angle'].'deg,'.$bar['background'].','.$bar['gradient_end'].')':$bar['background'];
    $css='body .service-bar{background:'.$bg.';color:'.$bar['foreground'].'}body .service-bar a{color:inherit}body .service-bar .service-inner{height:auto;min-height:40px;gap:12px 24px;flex-wrap:wrap;padding-block:'.($bar['padding']?:10).'px}body .service-inner>*{overflow-wrap:anywhere;max-width:100%}';
    if($bar['font_size'])$css.='body .service-bar .service-inner,body .service-bar .service-inner a{font-size:'.$bar['font_size'].'px}';
    $css.='@media(max-width:760px){body .service-bar{display:'.($bar['mobile']?'block':'none').'!important}body .service-bar .service-inner>*{max-width:100%}body .service-bar .service-inner{align-items:flex-start;flex-direction:column;gap:6px}body .service-bar .service-inner a{text-align:left}}';
    return $css;
}
function cmsRenderServiceBar(){
    $bar=cmsPublicDesign()['service_bar'];if(!$bar['enabled'])return;
    $item=static function($text,$url){if($text==='')return;if($url!=='')echo '<a href="'.cmsE($url).'">'.cmsE($text).'</a>';else echo '<span>'.cmsE($text).'</span>';};
    echo '<div class="service-bar"><div class="container service-inner">';$item($bar['text'],$bar['text_url']);$item($bar['link_text'],$bar['link_url']);echo '</div></div>';
}
