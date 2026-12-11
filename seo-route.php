<?php
require_once __DIR__.'/inc/cms.php';
// Only published CMS aliases. Incoming paths are never used as filenames.
$standalone=function_exists('builderPrivate');$prefix=$standalone?rtrim(parse_url(builderBase(),PHP_URL_PATH)?:'','/'):$sitePrefix;
$path=parse_url($_SERVER['REQUEST_URI']??'',PHP_URL_PATH)?:'';$match=null;
try{if(strpos($path,$prefix.'/')!==0||strpos($path,'%')!==false)throw new InvalidArgumentException();$relative=trim(substr($path,strlen($prefix)),'/');cmsSeoSlug($relative);$match=cmsSeoRouteResolve($relative,cmsSeoRoot());}catch(Throwable$e){}
if(!$match){http_response_code(404);header('Content-Type: text/html; charset=UTF-8');header('X-Robots-Tag: noindex, nofollow');echo '<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Seite nicht gefunden</title><main><h1>Diese Seite wurde nicht gefunden.</h1><p><a href="'.cmsE($prefix.'/').'">Zur Startseite</a></p></main></html>';exit;}
$id=$match['page'];$doc=cmsSeoDocument($id);$entry=cmsPage($id);$target=$prefix.'/'.cmsSeoPagePath($id,$doc['seo']??[]);
if($match['redirect']){if(rtrim($target,'/')===rtrim($path,'/')){http_response_code(404);exit('Weiterleitungsziel bitte prüfen.');}$query=$_SERVER['QUERY_STRING']??'';if(strlen($query)<=4096&&!preg_match('/[\r\n]/',$query)&&$query!=='')$target.='?'.$query;header('Location: '.$target,true,301);exit;}
define('CMS_SEO_ALIAS_BASE',$prefix.'/');
// With a site-root base, fragment links must still point at this document.
$documentPath=$path;ob_start(function($html)use($documentPath){return preg_replace_callback('~\bhref=(["\x27])(#[^"\x27]*)\1~i',fn($m)=>'href='.$m[1].cmsE($documentPath).$m[2].$m[1],$html);});
if($standalone){builderHeaders();cmsRenderPageDocument($doc);exit;}
if(!empty($entry['custom']))$GLOBALS['cmsCustomPage']=$id;$_SERVER['SCRIPT_NAME']=$prefix.'/'.$entry['file'];$_SERVER['SCRIPT_FILENAME']=__DIR__.'/'.$entry['file'];$GLOBALS['scriptFile']=$entry['file'];$pageIndexable=$isPublished&&!defined('CMS_FORCE_PREVIEW')&&empty($doc['seo']['noindex']);if($pageIndexable)header_remove('X-Robots-Tag');else header('X-Robots-Tag: noindex, nofollow');require __DIR__.'/'.$entry['file'];
