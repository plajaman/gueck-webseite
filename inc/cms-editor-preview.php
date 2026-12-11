<?php
// Editing hints exist only in authenticated CMS previews, never on public pages.
function cmsPreviewText($value){return preg_replace('/\s+/u',' ',trim(html_entity_decode(strip_tags((string)$value),ENT_QUOTES|ENT_HTML5,'UTF-8')));}
function cmsPreviewDescriptors($fields,$content,$prefix='content'){
 $out=[];foreach($fields as$f){$key=$f['key'];$value=$content[$key]??null;$path=$prefix.'/'.$key;
  if($f['type']==='list'&&is_array($value)){foreach($value as$i=>$item)if(is_array($item)&&empty($item['hidden']))$out=array_merge($out,cmsPreviewDescriptors($f['fields'],$item,$path.'/'.$i));}
  elseif($f['type']==='file'&&is_string($value)&&$value!=='')$out[]=['path'=>$path,'kind'=>'file','value'=>$value,'key'=>$key];
  elseif($f['type']==='image'&&!empty($value['src']))$out[]=['path'=>$path,'kind'=>'image','value'=>$value['src'],'key'=>$key];
  elseif(in_array($f['type'],['text','textarea','html'],true)&&is_string($value)&&cmsPreviewText($value)!=='')$out[]=['path'=>$path,'kind'=>$f['type']==='html'?'html':'text','value'=>cmsPreviewText($value),'key'=>$key];
  if($f['type']==='image'&&!empty($value['caption']))$out[]=['path'=>$path.'/caption','kind'=>'text','value'=>cmsPreviewText($value['caption']),'key'=>'caption'];
 }return$out;
}
function cmsPreviewAnnotate($html,$block,$forAlignment=false){
 if((!defined('CMS_FORCE_PREVIEW')&&!$forAlignment)||trim($html)===''||!$block['enabled'])return$html;
 $schema=cmsSchemas()[$block['type']]??null;if(!$schema)return$html;
 $dom=cmsParseDocument('<div id="cms-preview-fragment">'.$html.'</div>');$root=$dom->getElementById('cms-preview-fragment');if(!$root)return$html;
 $nodes=iterator_to_array($root->getElementsByTagName('*'));
 if(in_array($block['type'],['cards','content_columns'],true)){$idx=0;foreach($nodes as$node)if(strpos(' '.$node->getAttribute('class').' ',' cms-item-scope ')!==false){$node->setAttribute('data-layout-card',(string)$idx++);}}
 foreach(cmsPreviewDescriptors($schema['fields'],$block['content'])as$f){
  $matches=[];foreach($nodes as$node){if($node->hasAttribute('data-cms-edit-path'))continue;$tag=strtolower($node->tagName);$class=' '.$node->getAttribute('class').' ';
   for($p=$node;$p instanceof DOMElement&&$p!==$root;$p=$p->parentNode)if(in_array(strtolower($p->tagName),['form','svg','script','style'],true)||$p->hasAttribute('data-decoration-id'))continue 2;
   if($f['kind']==='file'){if($tag==='video'){foreach($node->getElementsByTagName('source')as$source)if(explode('?',$source->getAttribute('src'))[0]===$f['value']){$matches[]=$node;break;}}elseif($tag==='a'&&explode('?',$node->getAttribute('href'))[0]===$f['value'])$matches[]=$node;continue;}
   if($f['kind']==='image'){if($tag==='img'&&$node->getAttribute('src')===$f['value'])$matches[]=$node;continue;}
   if($tag==='img'||cmsPreviewText($node->textContent)!==$f['value'])continue;
   if($f['kind']==='html'){if(strpos($class,' cms-richtext ')!==false||in_array($tag,['p','blockquote','li','figcaption'],true))$matches[]=$node;}
   elseif(strpos($f['key'],'heading')!==false){if(preg_match('/^h[1-6]$/',$tag)||in_array($tag,['strong','summary'],true))$matches[]=$node;}
   elseif($f['key']==='eyebrow'||$f['key']==='section_label'){if($tag==='span')$matches[]=$node;}
   elseif($f['key']==='label'||strpos($f['key'],'button')!==false||$f['key']==='link_label'){if(in_array($tag,['a','button'],true))$matches[]=$node;}
   elseif(in_array($tag,['p','small','strong','span','summary','li','figcaption'],true))$matches[]=$node;
  }
  if(!$matches)continue;$node=$matches[0];$node->setAttribute('data-cms-edit-path',$f['path']);$node->setAttribute('data-cms-edit-kind',$f['kind']);
 }
 return cmsInnerHtml($root);
}
