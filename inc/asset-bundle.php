<?php
// v19: Fasst die gemeinsamen CSS-Dateien zu einer Datei zusammen (gleiche Reihenfolge = gleiches Aussehen).
// Die Einzeldateien bleiben die Quelle: Ändert sich eine davon, wird das Paket beim nächsten Aufruf neu erzeugt.
// Kann das Paket nicht geschrieben werden, werden wie bisher die Einzeldateien geladen.
function assetCssBundle($name,array $files){
 $root=dirname(__DIR__);$bundle='assets/bundle-'.$name.'.css';$target=$root.'/'.$bundle;
 $newest=0;foreach($files as $f){$m=@filemtime($root.'/'.$f);if($m===false){$newest=-1;break;}$newest=max($newest,$m);}
 $current=@filemtime($target);$listHash=substr(md5(implode('|',$files)),0,8);
 $marker='/* bundle '.$listHash.' */';
 $fresh=$newest>0&&$current!==false&&$current>=$newest&&strpos((string)@file_get_contents($target,false,null,0,64),$marker)===0;
 if(!$fresh&&$newest>0){
  $css=$marker."\n";
  foreach($files as $f){$css.='/* '.$f." */\n".file_get_contents($root.'/'.$f)."\n";}
  $tmp=$target.'.'.bin2hex(random_bytes(4)).'.tmp';
  if(@file_put_contents($tmp,$css,LOCK_EX)!==false&&@rename($tmp,$target)){$fresh=true;$current=@filemtime($target);}else{@unlink($tmp);}
 }
 if($fresh){echo '<link rel="stylesheet" href="'.h($bundle).'?v='.(int)$current.'">';return;}
 foreach($files as $f)echo '<link rel="stylesheet" href="'.h($f).'?v='.(int)@filemtime($root.'/'.$f).'">';
}
