<?php
// Individual text alignment is stored separately from content and never accepts arbitrary CSS.
function cmsTextAlignmentPaths($fields,$content,$prefix='content'){
    $paths=[];
    foreach($fields as$f){$path=$prefix.'/'.$f['key'];$value=$content[$f['key']]??null;
        if(in_array($f['type'],['text','textarea','html'],true))$paths[]=$path;
        elseif($f['type']==='image')$paths[]=$path.'/caption';
        elseif($f['type']==='list'&&is_array($value))foreach($value as$i=>$item)if(is_array($item))$paths=array_merge($paths,cmsTextAlignmentPaths($f['fields'],$item,$path.'/'.$i));
        elseif($f['type']==='native_fields'&&is_array($value))foreach($value as$item)if(($item['kind']??'')==='html')$paths[]=$path.'/'.$item['slot'].'/value';
    }return $paths;
}
function cmsNormalizeTextAlignments($input,$fields,$content){
    if(!is_array($input)||count($input)>1200)throw new InvalidArgumentException('Bitte die Textausrichtung prüfen.');
    $known=array_flip(cmsTextAlignmentPaths($fields,$content));$out=[];
    foreach($input as$path=>$align){if(!is_string($path)||!is_string($align)||!in_array($align,['inherit','left','center','right'],true))throw new InvalidArgumentException('Bitte eine angebotene Textausrichtung wählen.');
        // Removed list items may leave obsolete paths; discard them when saving.
        if(isset($known[$path])&&$align!=='inherit')$out[$path]=$align;
    }return $out;
}
function cmsAlignTextNode($node,$align){
    if(!($node instanceof DOMElement)||!in_array($align,['left','center','right'],true))return;
    $node->setAttribute('style',$node->getAttribute('style').';text-align:'.$align.'!important');
    if(strtolower($node->tagName)==='span'&&!preg_match('/\b(btn|cms-button)\b/',$node->getAttribute('class'))){
        $margin=$align==='center'?'auto':($align==='right'?'auto 0':'0 auto');
        $node->setAttribute('style',$node->getAttribute('style').';display:block;width:fit-content;max-width:100%;margin-inline:'.$margin);
    }
    foreach($node->childNodes as$child)if($child instanceof DOMElement&&in_array(strtolower($child->tagName),['p','h1','h2','h3','h4','h5','h6','div','blockquote'],true))$child->setAttribute('style',$child->getAttribute('style').';text-align:'.$align.'!important');
}
function cmsApplyTextAlignmentsHtml($html,$block){
    $alignments=$block['settings']['text_alignments']??[];if(!$alignments||trim($html)==='')return $html;
    require_once __DIR__.'/cms-editor-preview.php';$annotated=cmsPreviewAnnotate($html,$block,true);
    $dom=cmsParseDocument('<div id="cms-alignment-fragment">'.$annotated.'</div>');$root=$dom->getElementById('cms-alignment-fragment');if(!$root)return $html;
    foreach(iterator_to_array($root->getElementsByTagName('*'))as$node){$path=$node->getAttribute('data-cms-edit-path');if(isset($alignments[$path]))cmsAlignTextNode($node,$alignments[$path]);
        if(!defined('CMS_FORCE_PREVIEW')){$node->removeAttribute('data-cms-edit-path');$node->removeAttribute('data-cms-edit-kind');$node->removeAttribute('data-layout-card');}
    }return cmsInnerHtml($root);
}
