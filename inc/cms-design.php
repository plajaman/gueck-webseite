<?php
require_once __DIR__.'/cms-store.php';require_once __DIR__.'/cms-servicebar.php';require_once __DIR__.'/cms-reviews.php';require_once __DIR__.'/cms-footer.php';
function cmsDesignDefault(){
    $item=function($id,$label,$url,$children=[]){return ['id'=>$id,'label'=>$label,'url'=>$url,'enabled'=>true,'children'=>$children];};
    return ['navigation'=>[$item('start','Startseite','index.php')],'typography'=>['body_font'=>'inherit','heading_font'=>'inherit','body_size'=>0,'mobile_size'=>0,'heading_color'=>'','text_color'=>'','h1'=>0,'h2'=>0,'h3'=>0,'h4'=>0,'h5'=>0,'h6'=>0],
    'heading_styles'=>['global'=>[],'pages'=>[]],
    'buttons'=>['radius'=>-1,'primary_bg'=>'','primary_fg'=>'','hover_bg'=>''],'media'=>['compress'=>true,'long_edge'=>1920,'quality'=>82],'reviews'=>cmsReviewDefaults(),'footer'=>cmsFooterDefaults(),'service_bar'=>cmsServiceBarDefaults()];
}
function cmsDesignNormalize($input){
    if(!is_array($input))throw new InvalidArgumentException('Die Website-Einstellungen sind ungültig.');$defaults=cmsDesignDefault();foreach(['typography','buttons','media'] as $group)if(isset($input[$group])&&!is_array($input[$group]))throw new InvalidArgumentException('Die Gestaltungseinstellungen sind ungültig.');$out=$defaults;$nav=$input['navigation']??$defaults['navigation'];$seen=[];
    // Leaves must not recurse beyond the supported single child level.
    $walk=function($items,$depth)use(&$walk,&$seen){if(!is_array($items)||count($items)>30||($depth>1&&count($items)))throw new InvalidArgumentException('Die Navigation unterstützt Hauptpunkte und eine Untermenü-Ebene.');$result=[];foreach($items as $i){if(!is_array($i))throw new InvalidArgumentException('Ein Menüpunkt ist ungültig.');$id=$i['id']??'';$label=$i['label']??'';$url=$i['url']??'';if(!is_string($id)||!preg_match('/^[a-z0-9_-]{2,80}$/i',$id)||isset($seen[$id])||!is_string($label)||trim($label)===''||mb_strlen($label)>90||!is_string($url)||cmsSafeUrl($url)===''||preg_match('/^(?:mailto|tel):/i',$url))throw new InvalidArgumentException('Bitte eindeutige Menüpunkte mit Beschriftung und gültigem Seitenlink angeben.');$seen[$id]=true;$result[]=['id'=>$id,'label'=>trim($label),'url'=>cmsSafeUrl($url),'enabled'=>!isset($i['enabled'])||$i['enabled']!==false,'children'=>$walk($i['children']??[],$depth+1)];}return $result;};
    $out['navigation']=$walk($nav,0);
    $target='reiseinfos.php';
    $path=static fn($item)=>basename((string)parse_url($item['url'],PHP_URL_PATH));
    $hasTop=(bool)array_filter($out['navigation'],static fn($item)=>$path($item)===$target);
    if(false&&!$hasTop&&count($out['navigation'])<30){
        $tip=null;
        foreach($out['navigation'] as &$item){
            foreach($item['children'] as $child)if($path($child)===$target)$tip=$child;
            $item['children']=array_values(array_filter($item['children'],static fn($child)=>$path($child)!==$target));
        }
        unset($item);
        $defaultTip=end($defaults['navigation']);
        if(!$tip){
            $ids=[];
            foreach($out['navigation'] as $item){
                $ids[]=$item['id'];
                array_push($ids,...array_column($item['children'],'id'));
            }
            if(!in_array($defaultTip['id'],$ids,true)){
                $defaultTip['children']=array_values(array_filter($defaultTip['children'],static fn($child)=>!in_array($child['id'],$ids,true)));
                $tip=$defaultTip;
            }
        }
        if($tip&&$tip['enabled'])$out['navigation'][]=$tip;
    }
    $out['travel_tips_navigation_v20']=true;if(!array_filter($out['navigation'],fn($x)=>$x['enabled']))throw new InvalidArgumentException('Mindestens ein Hauptmenüpunkt muss sichtbar bleiben.');
    foreach(['body_font','heading_font'] as $key){$v=$input['typography'][$key]??$defaults['typography'][$key];if(!is_string($v)||!isset(cmsFontChoices()[$v]))throw new InvalidArgumentException('Bitte eine angebotene Schrift wählen.');$out['typography'][$key]=$v;}
    foreach(['body_size'=>[0,30],'mobile_size'=>[0,26],'h1'=>[0,100],'h2'=>[0,80],'h3'=>[0,60],'h4'=>[0,50],'h5'=>[0,40],'h6'=>[0,36]] as $key=>[$min,$max]){$v=$input['typography'][$key]??0;if(!is_scalar($v)||!is_numeric($v))throw new InvalidArgumentException('Bitte gültige Schriftgrößen eingeben.');$out['typography'][$key]=max($min,min($max,(int)$v));}
    foreach(['typography'=>['heading_color','text_color'],'buttons'=>['primary_bg','primary_fg','hover_bg']] as $group=>$keys)foreach($keys as $key){$v=$input[$group][$key]??'';if(!is_string($v)||($v!==''&&!preg_match('/^#[a-f0-9]{6}$/i',$v)))throw new InvalidArgumentException('Bitte gültige Farben wählen.');$out[$group][$key]=$v;}
    $headingStyles=$input['heading_styles']??[];
    if(!is_array($headingStyles)||!is_array($headingStyles['pages']??[]))throw new InvalidArgumentException('Bitte die Überschriften-Einstellungen prüfen.');
    $out['heading_styles']['global']=cmsHeadingStylesNormalize($headingStyles['global']??[]);
    foreach(cmsPages() as $id=>$entry){
        $pageStyles=cmsHeadingStylesNormalize($headingStyles['pages'][$id]??[]);
        if($pageStyles)$out['heading_styles']['pages'][$id]=$pageStyles;
    }
    $radius=$input['buttons']['radius']??-1;if(!is_numeric($radius))throw new InvalidArgumentException('Der Button-Radius ist ungültig.');$out['buttons']['radius']=max(-1,min(40,(int)$radius));
    $out['service_bar']=cmsNormalizeServiceBar($input['service_bar']??cmsServiceBarDefaults());
    $out['footer']=cmsNormalizeFooter($input['footer']??cmsFooterDefaults(),dirname(__DIR__));
    $out['reviews']=cmsNormalizeReviews($input['reviews']??cmsReviewDefaults());
    $out['media']=['compress'=>filter_var($input['media']['compress']??true,FILTER_VALIDATE_BOOLEAN),'long_edge'=>max(800,min(3200,(int)($input['media']['long_edge']??1920))),'quality'=>max(55,min(95,(int)($input['media']['quality']??82)))];return $out;
}
class CmsDesignStore{
    private $base;private $orRoot;function __construct($orRoot){$this->orRoot=$orRoot;$this->base=rtrim($orRoot,'/\\').'/data/pages/site-design';}
    private function read($name){$raw=@file_get_contents($this->base.'/'.$name);if($raw===false){if(is_file($this->base.'/'.$name))throw new RuntimeException('Die gespeicherten Einstellungen sind nicht lesbar.');return null;}$r=json_decode($raw,true);if(!is_array($r)||!isset($r['doc']))throw new RuntimeException('Die gespeicherten Website-Einstellungen sind nicht lesbar.');return $r;}
    public function draft(){return $this->read('draft.json')??['revision'=>0,'doc'=>cmsDesignDefault()];}
    public function published(){return $this->read('published.json');}
    public function versions(){$items=[];foreach(glob($this->base.'/history/*.json')?:[] as $path){$r=$this->read('history/'.basename($path));if($r)$items[]=['id'=>basename($path,'.json'),'revision'=>$r['revision']??0,'time'=>$r['updated_at']??'Ausgangseinstellungen'];}return array_reverse($items);}
    public function restore($id,$revision){if(!is_string($id)||!preg_match('/^[0-9]{14}-[a-f0-9]{10}$/',$id))throw new InvalidArgumentException('Die Version ist ungültig.');$r=$this->read('history/'.$id.'.json');if(!$r)throw new InvalidArgumentException('Die Version wurde nicht gefunden.');return $this->save($r['doc'],$revision);}

    private function lock(){if(!is_dir($this->base.'/history')&&!@mkdir($this->base.'/history',0750,true))throw new RuntimeException('Die Website-Einstellungen sind nicht beschreibbar.');$h=fopen($this->base.'/store.lock','c+');if(!$h||!flock($h,LOCK_EX))throw new RuntimeException('Die Website-Einstellungen sind gerade belegt.');return $h;}
    private function write($name,$data){$tmp=$this->base.'/.tmp-'.bin2hex(random_bytes(8));file_put_contents($tmp,json_encode($data,JSON_UNESCAPED_UNICODE|JSON_PRETTY_PRINT|JSON_THROW_ON_ERROR),LOCK_EX);@chmod($tmp,0640);if(!rename($tmp,$this->base.'/'.$name))throw new RuntimeException('Die Einstellungen konnten nicht gespeichert werden.');}
    public function save($doc,$revision){$doc=cmsDesignNormalize($doc);$h=$this->lock();try{$old=$this->draft();if((int)$revision!==(int)$old['revision'])throw new CmsConflict('Die Website-Einstellungen wurden zwischenzeitlich geändert. Bitte neu laden.');$this->write('history/'.gmdate('YmdHis').'-'.bin2hex(random_bytes(5)).'.json',$old);$r=['revision'=>$old['revision']+1,'doc'=>$doc,'updated_at'=>gmdate('c')];$this->write('draft.json',$r);$files=glob($this->base.'/history/*.json')?:[];sort($files);while(count($files)>120)@unlink(array_shift($files));return $r;}finally{flock($h,LOCK_UN);fclose($h);}}
    public function publish($revision){$h=$this->lock();try{$r=$this->draft();if((int)$revision!==(int)$r['revision'])throw new CmsConflict('Bitte die aktuellen Website-Einstellungen neu laden.');$r['doc']=cmsDesignNormalize($r['doc']);$before=$this->published();$r['published_at']=gmdate('c');$this->write('published.json',$r);cmsReviewRecordPublication($this->orRoot,$before,$r);return $r;}finally{flock($h,LOCK_UN);fclose($h);}}
}
function cmsPublicDesign(){global $orRoot;try{$store=$orRoot?new CmsDesignStore($orRoot):null;$r=$store?(defined('CMS_DESIGN_PREVIEW')?$store->draft():$store->published()):null;return $r?cmsDesignNormalize($r['doc']):cmsDesignDefault();}catch(Throwable $e){return cmsDesignDefault();}}
function cmsNavigationVisible($item){if(!$item['enabled'])return false;$file=basename((string)parse_url($item['url'],PHP_URL_PATH));foreach(cmsPages() as $id=>$entry)if(!empty($entry['new'])&&$entry['file']===$file){global $orRoot;if(!$orRoot)return false;try{$s=new CmsStore($orRoot,dirname(__DIR__),$id);$r=$s->published();if(!$r)return false;cmsValidatePublication(cmsNormalizeDocument($r['doc'],dirname(__DIR__)));}catch(Throwable $e){return false;}}return true;}
function cmsNavigationUrl($url){$url=cmsSafeUrl($url);return !parse_url($url,PHP_URL_SCHEME)&&preg_match('/\.php(?:#.*)?$/',$url)?journeyContextUrl($url):$url;}
function cmsRenderNavigation(){global $page,$scriptFile;$design=cmsPublicDesign();foreach($design['navigation'] as $i=>$item){if(!cmsNavigationVisible($item))continue;$children=array_values(array_filter($item['children'],'cmsNavigationVisible'));$active=basename((string)parse_url($item['url'],PHP_URL_PATH))===$scriptFile;$groupActive=$active;foreach($children as $child)if(basename((string)parse_url($child['url'],PHP_URL_PATH))===$scriptFile)$groupActive=true;
        if(!$children){?><a href="<?= cmsE(cmsNavigationUrl($item['url'])) ?>" <?= $active?'aria-current="page"':'' ?>><?= cmsE($item['label']) ?></a><?php continue;}
        ?><div class="nav-group" data-nav-group><div class="nav-parent" <?= $groupActive?'data-active="true"':'' ?>><a href="<?= cmsE(cmsNavigationUrl($item['url'])) ?>" <?= $active?'aria-current="page"':'' ?>><?= cmsE($item['label']) ?></a><button type="button" class="nav-sub-toggle" aria-expanded="false" aria-label="<?= cmsE($item['label'].' – Untermenü öffnen') ?>" aria-controls="nav-sub-<?= $i ?>">⌄</button></div><div class="nav-dropdown" id="nav-sub-<?= $i ?>" hidden><?php
        $parentUrl=cmsNavigationUrl($item['url']);
        foreach(array_merge([$item],array_filter($children,fn($child)=>cmsNavigationUrl($child['url'])!==$parentUrl)) as $child): ?><a href="<?= cmsE(cmsNavigationUrl($child['url'])) ?>" <?= basename((string)parse_url($child['url'],PHP_URL_PATH))===$scriptFile?'aria-current="page"':'' ?>><?= cmsE($child['label']) ?></a><?php endforeach; ?></div></div><?php
    }}
function cmsHeadingStyleLimits(){
    return ['eyebrow'=>40,'h1'=>100,'h2'=>80,'h3'=>60,'h4'=>50,'h5'=>40,'h6'=>36];
}
function cmsHeadingStylesNormalize($styles){
    if(!is_array($styles))throw new InvalidArgumentException('Bitte die Überschriften-Einstellungen prüfen.');
    $out=[];
    foreach(cmsHeadingStyleLimits() as $name=>$max){
        $entry=$styles[$name]??[];
        if(!is_array($entry))throw new InvalidArgumentException('Bitte die Überschrift prüfen.');
        $size=$entry['size']??0;
        $color=$entry['color']??'';
        if(!is_numeric($size)||!is_finite((float)$size)||(int)$size<0||(int)$size>$max)throw new InvalidArgumentException('Bitte eine Schriftgröße innerhalb des angegebenen Bereichs wählen.');
        if(!is_string($color)||($color!==''&&!preg_match('/^#[a-f0-9]{6}$/iD',$color)))throw new InvalidArgumentException('Bitte eine gültige Überschriftenfarbe wählen.');
        if((int)$size||$color!=='')$out[$name]=['size'=>(int)$size,'color'=>$color];
    }
    return $out;
}
function cmsDesignCss($pageId=null){
    $d=cmsPublicDesign();$t=$d['typography'];$rules=[];$body=[];
    if($font=cmsFontCss($t['body_font']))$body[]='font-family:'.$font;if($t['body_size'])$body[]='font-size:'.$t['body_size'].'px';if($t['text_color'])$body[]='color:'.$t['text_color'];if($body)$rules[]='body{'.implode(';',$body).'}';
    if($font=cmsFontCss($t['heading_font']))$rules[]='body :is(h1,h2,h3,h4,h5,h6){font-family:'.$font.'!important}';
    $globalStyles=$d['heading_styles']['global'];
    $pageStyles=$d['heading_styles']['pages'][$pageId]??[];
    foreach(cmsHeadingStyleLimits() as $name=>$max){
        $global=$globalStyles[$name]??[];
        $page=$pageStyles[$name]??[];
        if($name==='eyebrow'){
            $selector=':is(.kicker,.hero-tag,.cms-eyebrow)';
            $size=($global['size']??0)?:18;
            $color=$global['color']??'';
        }else{
            $selector=$name;
            $size=($global['size']??0)?:$t[$name];
            $color=($global['color']??'')?:$t['heading_color'];
        }
        $pageSize=$page['size']??0;
        $pageColor=$page['color']??'';
        $globalSelector='body '.$selector;
        $pageSelector='body main '.$selector;
        $localSize=':not([style*="--title-size:"],[style*="--title-mobile-size:"])';
        $localColor=':not([style*="--title-color:"],.cms-title-gradient)';
        if($size)$rules[]=$globalSelector.$localSize.'{font-size:clamp('.max(1,round($size*($name==='eyebrow'?.78:.62))).'px,'.($name==='eyebrow'?'1.7vw':'5vw').','.$size.'px)!important}';
        if($color)$rules[]=$globalSelector.$localColor.'{color:'.$color.'!important}';
        if($pageSize)$rules[]=$pageSelector.$localSize.'{font-size:clamp('.max(1,round($pageSize*($name==='eyebrow'?.78:.62))).'px,'.($name==='eyebrow'?'1.7vw':'5vw').','.$pageSize.'px)!important}';
        if($pageColor)$rules[]=$pageSelector.$localColor.'{color:'.$pageColor.'!important}';
    }
    if($t['mobile_size'])$rules[]='@media(max-width:760px){body{font-size:'.$t['mobile_size'].'px}}';
    $b=$d['buttons'];if($b['radius']>=0)$rules[]='body .btn,body .link-arrow{border-radius:'.$b['radius'].'px}';if($b['primary_bg'])$rules[]='body .btn-primary{background:'.$b['primary_bg'].';border-color:'.$b['primary_bg'].'}';if($b['primary_fg'])$rules[]='body .btn-primary{color:'.$b['primary_fg'].'}';if($b['hover_bg'])$rules[]='body .btn-primary:hover{background:'.$b['hover_bg'].';border-color:'.$b['hover_bg'].'}';$rules[]=cmsServiceBarCss($d['service_bar']);return implode("\n",$rules);
}
