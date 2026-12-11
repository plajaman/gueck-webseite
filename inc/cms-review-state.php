<?php
// Only server-side/admin update paths write here. Public requests read snapshots.
function cmsReviewStateDir($orRoot){return rtrim($orRoot,'/\\').'/data/pages/review-sync';}
function cmsReviewReadState($orRoot,$name){$path=cmsReviewStateDir($orRoot).'/'.$name.'.json';$raw=@file_get_contents($path);if($raw===false)return [];$value=json_decode($raw,true);return is_array($value)?$value:[];}
function cmsReviewWriteState($orRoot,$name,$record){$dir=cmsReviewStateDir($orRoot);if(!is_dir($dir)&&!@mkdir($dir,0700,true)&&!is_dir($dir))throw new RuntimeException('Die Bewertungsdaten sind nicht beschreibbar.');if(!is_file($dir.'/.htaccess'))file_put_contents($dir.'/.htaccess',"Require all denied\n");$tmp=$dir.'/.tmp-'.bin2hex(random_bytes(8));if(file_put_contents($tmp,json_encode($record,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE|JSON_PRETTY_PRINT),LOCK_EX)===false)throw new RuntimeException('Die Bewertungsdaten konnten nicht gespeichert werden.');@chmod($tmp,0600);$renamed=false;for($attempt=0;$attempt<(PHP_OS_FAMILY==='Windows'?5:1);$attempt++){if(@rename($tmp,$dir.'/'.$name.'.json')){$renamed=true;break;}if(PHP_OS_FAMILY==='Windows')usleep(20000);}if(!$renamed){@unlink($tmp);throw new RuntimeException('Die Bewertungsdaten konnten nicht übernommen werden.');}}
function cmsReviewSignature($s){$items=[];foreach(cmsReviewPortals() as $id=>$portal)if($s['items'][$id]['enabled'])$items[$id]=['score'=>$s['items'][$id]['score'],'count'=>$s['items'][$id]['count'],'recommendation'=>$s['items'][$id]['recommendation']??null];return hash('sha256',json_encode($items));}
function cmsReviewBasket($s){$keys=[];foreach(cmsReviewPortals() as $id=>$p)if($s['items'][$id]['enabled'])$keys[]=$id;return implode('|',$keys);}
function cmsReviewEffective($settings,$orRoot){
 $s=cmsNormalizeReviews($settings);$s['sources']=[];$s['observed_at']='';if(!$orRoot||empty($s['auto_enabled']))return $s;$connection=cmsReviewReadState($orRoot,'connection');if(empty($connection['url'])||empty($connection['id']))return $s;$cache=cmsReviewReadState($orRoot,'cache');
 if(($cache['connection_id']??'')!==$connection['id'])return $s;
 if(($cache['property_id']??'')!=='goettenmar-platja-daro'||empty($cache['ratings']))return $s;
 if(!is_array($cache['ratings'])||!is_string($cache['as_of']??null)||strtotime($cache['as_of'])===false)return $s;$candidate=$s;foreach($cache['ratings'] as $id=>$item){if(!isset($candidate['items'][$id])||!is_array($item))return $s;$candidate['items'][$id]=array_replace($candidate['items'][$id],$item);}try{cmsNormalizeReviews($candidate);}catch(Throwable $e){return $s;}
 foreach($cache['ratings'] as $id=>$item){if(!isset($s['items'][$id]))continue;$s['items'][$id]=array_replace($s['items'][$id],$item);$s['sources'][$id]='auto';}$s['observed_at']=$cache['as_of'];$s['as_of']=date('d.m.Y',strtotime($cache['as_of']));return $s;
}
function cmsReviewHistoryRecord($orRoot,$s,$source='manual',$at=null){
 if(!$orRoot||cmsReviewAverage($s)===null)return;$dir=cmsReviewStateDir($orRoot);if(!is_dir($dir)&&!@mkdir($dir,0700,true)&&!is_dir($dir))throw new RuntimeException('Der Bewertungsverlauf ist nicht beschreibbar.');$lock=fopen($dir.'/history.lock','c+');if(!$lock||!flock($lock,LOCK_EX))throw new RuntimeException('Der Bewertungsverlauf ist belegt.');
 try{$history=cmsReviewReadState($orRoot,'history')['items']??[];$signature=cmsReviewSignature($s);$last=$history?end($history):null;$at=$at?:gmdate('c');$same=$last&&$last['signature']===$signature;
  if($same&&($source!=='auto'||substr($last['at'],0,10)===substr($at,0,10)))return;
  $history[]=['at'=>$at,'signature'=>$signature,'basket'=>cmsReviewBasket($s),'average'=>cmsReviewAverage($s),'source'=>$source];cmsReviewWriteState($orRoot,'history',['items'=>array_slice($history,-730)]);
 }finally{flock($lock,LOCK_UN);fclose($lock);}
}
function cmsReviewRecordPublication($orRoot,$before,$after){
 try{if($before&&isset($before['doc']['reviews']))cmsReviewHistoryRecord($orRoot,cmsReviewEffective($before['doc']['reviews'],$orRoot),'manual',$before['published_at']??null);cmsReviewHistoryRecord($orRoot,cmsReviewEffective($after['doc']['reviews'],$orRoot),'manual',$after['published_at']);}
 catch(Throwable $e){error_log('Goetten reviews: publication succeeded; trend history unavailable.');}
}
function cmsReviewTrend($s,$orRoot){
 $unknown=['state'=>'unknown','label'=>'Vergleich folgt','symbol'=>'–','detail'=>'Die Tendenz erscheint nach einem weiteren vergleichbaren Bewertungsstand.'];if(!$orRoot)return $unknown;$history=cmsReviewReadState($orRoot,'history')['items']??[];if(count($history)<2)return $unknown;$last=$history[count($history)-1];$prev=$history[count($history)-2];
 if($last['signature']!==cmsReviewSignature($s)||$last['basket']!==$prev['basket'])return $unknown;$delta=round($last['average']-$prev['average'],4);$state=abs($delta)<0.005?'stable':($delta>0?'up':'down');
 return ['state'=>$state,'label'=>['stable'=>'Stabil','up'=>'Steigend','down'=>'Rückläufig'][$state],'symbol'=>['stable'=>'↔','up'=>'↗','down'=>'↘'][$state],'detail'=>'Gegenüber dem erfassten Stand vom '.(new DateTimeImmutable($prev['at']))->setTimezone(new DateTimeZone('Europe/Berlin'))->format('d.m.Y H:i').' Uhr: '.($delta>0?'+':'').number_format($delta,2,',','.').' Punkte.'];
}
