<?php
// Eigene Seiten im Webeditor: anlegen, umbenennen, aus der Liste nehmen. Liste: data/pages/eigene-seiten.json.
// Beim Entfernen bleiben Entwurf und Versionen im Ordner data/pages/<id>/ erhalten (es wird nichts gelöscht).
function cmsAdminCustomSlug($label){
    $text=strtr(mb_strtolower(trim((string)$label)),['ä'=>'ae','ö'=>'oe','ü'=>'ue','ß'=>'ss','à'=>'a','á'=>'a','è'=>'e','é'=>'e','ì'=>'i','í'=>'i','ò'=>'o','ó'=>'o','ù'=>'u','ú'=>'u','ñ'=>'n','ç'=>'c']);
    $text=iconv('UTF-8','ASCII//TRANSLIT//IGNORE',$text)?:$text;$slug=trim(preg_replace('/[^a-z0-9]+/','-',$text),'-');return substr($slug,0,50);
}
function cmsAdminCustomUpdate(callable $change){
    $folder=dirname(__DIR__).'/data/pages';if(!is_dir($folder)&&!@mkdir($folder,0750,true)&&!is_dir($folder))throw new RuntimeException('Der Seitenordner ist nicht beschreibbar.');
    if(!is_file($folder.'/.htaccess'))@file_put_contents($folder.'/.htaccess',"Require all denied\n",LOCK_EX);
    $lock=fopen($folder.'/eigene-seiten.lock','c+');if(!$lock||!flock($lock,LOCK_EX))throw new RuntimeException('Die Seitenliste ist gerade belegt. Bitte erneut versuchen.');
    try{$list=cmsCustomPagesRead(dirname(__DIR__));$result=$change($list);$tmp=$folder.'/.eigene-seiten-'.bin2hex(random_bytes(8));file_put_contents($tmp,json_encode($list,JSON_UNESCAPED_UNICODE|JSON_PRETTY_PRINT|JSON_THROW_ON_ERROR),LOCK_EX);@chmod($tmp,0640);if(!rename($tmp,$folder.'/eigene-seiten.json'))throw new RuntimeException('Die Seitenliste konnte nicht gespeichert werden.');return $result;}
    finally{flock($lock,LOCK_UN);fclose($lock);}
}
function cmsAdminCustomLabel($label){$label=trim(preg_replace('/\s+/u',' ',(string)$label));if($label===''||mb_strlen($label)>80)throw new InvalidArgumentException('Bitte einen Seitennamen mit höchstens 80 Zeichen eingeben.');return $label;}
function cmsAdminCustomCreate($label){
    $label=cmsAdminCustomLabel($label);$base=cmsAdminCustomSlug($label);if(strlen($base)<2)$base='seite';
    $taken=array_keys(cmsPages());foreach(cmsPages() as $p)$taken[]=preg_replace('/\.php$/','',(string)$p['file']);
    return cmsAdminCustomUpdate(function(&$list)use($label,$base,$taken){
        $taken=array_merge($taken,array_keys($list));$id=$base;$n=2;while(in_array($id,$taken,true)||is_dir(dirname(__DIR__).'/data/pages/'.$id)&&!isset($list[$id])){$id=substr($base,0,46).'-'.$n++;}
        if(count($list)>=200)throw new InvalidArgumentException('Es sind höchstens 200 eigene Seiten möglich.');
        $list[$id]=['label'=>$label,'created'=>date('c')];return ['id'=>$id,'label'=>$label];
    });
}
function cmsAdminCustomRename($id,$label){$label=cmsAdminCustomLabel($label);return cmsAdminCustomUpdate(function(&$list)use($id,$label){if(!is_string($id)||!isset($list[$id]))throw new InvalidArgumentException('Nur eigene Seiten lassen sich umbenennen.');$list[$id]['label']=$label;return ['id'=>$id,'label'=>$label];});}
function cmsAdminCustomRemove($id){return cmsAdminCustomUpdate(function(&$list)use($id){if(!is_string($id)||!isset($list[$id]))throw new InvalidArgumentException('Nur eigene Seiten lassen sich entfernen.');unset($list[$id]);return ['id'=>$id];});}
