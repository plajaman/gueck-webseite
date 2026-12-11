<?php
// Called only behind pages_api.php's existing administrator authentication.
function cmsEditorLinkTargets($orRoot,$site){
    $result=[];
    foreach(cmsPages() as $id=>$page){
        if(!preg_match('/^[a-z0-9_-]+\.php$/i',$page['file']??''))continue;
        $record=(new CmsStore($orRoot,$site,$id))->published();
        $doc=$record['doc']??cmsSeedDocument($id,$site);$sections=[];
        foreach($doc['blocks']??[] as $block){
            if((!$record&&($block['type']??'')==='original')||empty($block['enabled'])||in_array($block['type']??'',['popup','guest_voices'],true))continue;
            $key=$block['id']??'';if(!is_string($key)||!preg_match('/^[a-zA-Z0-9_-]{3,100}$/',$key))continue;
            $content=$block['content']??[];$title=$content['heading']??$content['title']??'';
            if(!$title&&($block['type']??'')==='original')foreach($content['fields']??[] as $field)if(in_array($field['kind']??'',['text','html'],true)&&is_string($field['value']??null)&&trim(strip_tags($field['value']))!==''){$title=$field['value'];break;}
            $title=html_entity_decode(strip_tags(is_string($title)?$title:''),ENT_QUOTES|ENT_HTML5,'UTF-8');
            $sections[]=['id'=>$key,'label'=>mb_substr(preg_replace('/\s+/u',' ',trim($title)),0,110)?:'Abschnitt '.(count($sections)+1),'anchor'=>'cms-'.$key];
        }
        $result[]=['id'=>$id,'label'=>$page['label'],'file'=>$page['file'],'sections'=>$sections];
    }
    return $result;
}
