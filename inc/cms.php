<?php
require_once __DIR__.'/data.php';require_once __DIR__.'/cms-store.php';require_once __DIR__.'/cms-render.php';
function cmsTryPage($id){
 global $orRoot;if(defined('CMS_BYPASS')||!empty($GLOBALS['cmsCaptureDepth'])||!$orRoot)return false;
 $level=ob_get_level();try{$store=new CmsStore($orRoot,dirname(__DIR__),$id);$published=$store->published();if(!$published||empty($published['doc']))return false;ob_start();cmsRenderPageDocument($published['doc']);ob_end_flush();return true;}
 catch(Throwable $e){while(ob_get_level()>$level)ob_end_clean();error_log('Goetten CMS: page unavailable; original layout retained.');return false;}
}
function cmsTryHome(){return cmsTryPage('home');}
