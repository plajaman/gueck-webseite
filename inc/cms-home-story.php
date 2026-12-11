<?php
// Turn the formerly injected home teaser into a normal, persisted editor block.
function cmsHomeStoryBlock($site){
    $source=cmsSeedDocument('warum-goettenmar',$site);global $orRoot;
    if($orRoot){$raw=@file_get_contents(rtrim($orRoot,'/\\').'/data/pages/warum-goettenmar/published.json');$record=$raw!==false?json_decode($raw,true):null;if(is_array($record['doc']??null)&&($record['doc']['id']??'')==='warum-goettenmar')$source=$record['doc'];}
    $content=null;foreach($source['blocks']??[] as $b)if(($b['id']??'')==='goettenmar-wiederkommen'&&($b['type']??'')==='richtext'&&!empty($b['enabled'])){$content=$b['content'];break;}
    if(!$content){$seed=cmsSeedDocument('warum-goettenmar',$site);foreach($seed['blocks'] as $b)if($b['id']==='goettenmar-wiederkommen'){$content=$b['content'];break;}}
    $body=$content['body']??'';$quote='';if(preg_match('~<blockquote\b[^>]*>([\s\S]*?)</blockquote>~i',$body,$m)){$quote=$m[1];$body=str_replace($m[0],'',$body);}
    return ['id'=>'goettenmar-home-story','type'=>'story_teaser','enabled'=>true,'settings'=>['theme'=>'sand','padding_top'=>76,'padding_bottom'=>76,'width'=>'standard','background'=>'','text_color'=>''],
        'content'=>['eyebrow'=>$content['eyebrow']??'Das besondere Gefühl von GoettenMar','heading'=>$content['heading']??'Warum Gäste seit Jahrzehnten wiederkommen','body'=>$body,'quote'=>$quote,'buttons'=>[['label'=>'Mehr als Urlaub entdecken','url'=>'warum-goettenmar.php','style'=>'primary','new_tab'=>false]]]];
}
function cmsEnsureHomeStoryBlock($doc,$site){if(($doc['id']??'')==='home')$doc['home_story_managed']=true;return $doc;}
