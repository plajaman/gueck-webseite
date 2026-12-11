<?php
// Bilder der Unterkünfte aus dem Webeditor (OR: data/pages/website-bilder.json, Pflegeseite service/pages_images.php).
// Nur gespeicherte Bereiche ersetzen die Vorlagen; ohne Datei gelten inc/accommodations.json und inc/accommodation-images.json.
function editorImagesFile($orRoot=null){$orRoot=$orRoot??($GLOBALS['orRoot']??null);return $orRoot?rtrim($orRoot,'/\\').'/data/pages/website-bilder.json':'';}
function editorImagesRead($orRoot=null){static $cache=[];$file=editorImagesFile($orRoot);if($file==='')return [];if(isset($cache[$file]))return $cache[$file];$raw=@file_get_contents($file);$data=$raw!==false?json_decode($raw,true):null;return $cache[$file]=is_array($data)?$data:[];}
function editorImageValid($src,$siteRoot=null){$siteRoot=$siteRoot??dirname(__DIR__);return is_string($src)&&preg_match('~^assets/(?:images|uploads)/[a-zA-Z0-9_./ -]+\.(?:jpe?g|png|webp|gif)$~i',$src)&&strpos($src,'..')===false&&is_file($siteRoot.'/'.$src);}
function editorImageList($group){$out=[];foreach(($group['images']??[]) as $row){$src=is_array($row)?($row['src']??''):$row;if(editorImageValid($src)&&!in_array($src,$out,true))$out[]=$src;}return $out;}
function editorImagesApply($acc,$orRoot=null){
    $groups=editorImagesRead($orRoot)['groups']??[];if(!is_array($groups)||!$groups||!is_array($acc))return $acc;
    foreach($acc['rooms']??[] as $i=>$room){$g=$groups['room:'.($room['slug']??'')]??null;if(!is_array($g))continue;$list=editorImageList($g);if(!$list)continue;$hero=(int)($g['hero']??0);$acc['rooms'][$i]['images']=$list;$acc['rooms'][$i]['hero']=isset($list[$hero])?$hero:0;}
    foreach($acc['houses']??[] as $i=>$house){$g=$groups['house:'.($house['slug']??'')]??null;if(!is_array($g))continue;$list=editorImageList($g);if($list)$acc['houses'][$i]['image']=$list[0];}
    foreach(['overview','hotel_slider','hotel','bistro'] as $key){$g=$groups[$key]??null;if(!is_array($g))continue;$list=editorImageList($g);if($list)$acc[$key]=$list;}
    return $acc;
}
function editorImagesMeta($meta,$orRoot=null){
    $meta=is_array($meta)?$meta:[];
    foreach((editorImagesRead($orRoot)['meta']??[]) as $src=>$m){if(!is_string($src)||!is_array($m))continue;$row=$meta[$src]??['gallery'=>true];
        foreach(['caption','alt'] as $k)if(is_string($m[$k]??null)&&trim($m[$k])!=='')$row[$k]=trim($m[$k]);
        if(!isset($row['alt'])&&isset($row['caption']))$row['alt']=$row['caption'];if(!isset($row['caption'])&&isset($row['alt']))$row['caption']=$row['alt'];
        if(array_key_exists('gallery',$m))$row['gallery']=(bool)$m['gallery'];$meta[$src]=$row;}
    return $meta;
}
