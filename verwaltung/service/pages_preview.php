<?php
require __DIR__.'/pages_bootstrap.php';$site=cmsAdminSite();$base=rtrim(cmsAdminUrl(),'/');$id=cmsAdminPageId();$entry=cmsPage($id);
if(($_GET['design']??'')==='1')define('CMS_DESIGN_PREVIEW',true);define('CMS_FORCE_PREVIEW',true);define('CMS_PREVIEW_BASE',$base);$_SERVER['SCRIPT_NAME']=(parse_url($base,PHP_URL_PATH)?:'').'/'.$entry['file'];
require_once $site.'/inc/cms.php';
if(($_GET['view']??'draft')==='original'){define('CMS_BYPASS',true);echo cmsCaptureOriginal($id);exit;}
$store=cmsAdminStore();$record=($_GET['view']??'draft')==='published'?$store->published():$store->draft();
if(!$record){define('CMS_BYPASS',true);echo cmsCaptureOriginal($id);exit;}
cmsRenderPageDocument($record['doc']);
