<?php
ini_set('display_errors','0');require __DIR__.'/pages_bootstrap.php';
try{
    $method=$_SERVER['REQUEST_METHOD']??'GET';
    if($method==='GET'&&($_GET['action']??'')==='link_targets'){require_once cmsAdminSite().'/inc/cms-store.php';require_once __DIR__.'/pages_links.php';cmsAdminJson(['ok'=>true,'items'=>cmsEditorLinkTargets(dirname(__DIR__),cmsAdminSite())]);}
    $store=cmsAdminStore();
    if($method==='GET'){
        $action=$_GET['action']??'bootstrap';
        if($action==='bootstrap')cmsAdminJson(['ok'=>true,'draft'=>$store->draft(),'status'=>$store->status(),'schemas'=>cmsSchemas(),'site_url'=>rtrim(cmsAdminUrl(),'/')]);
        if($action==='versions')cmsAdminJson(['ok'=>true,'versions'=>$store->versions()]);
        if($action==='files')cmsAdminJson(['ok'=>true,'items'=>cmsAdminFiles()]);
        if($action==='media')cmsAdminJson(['ok'=>true,'items'=>cmsAdminMedia(),'videos'=>array_values(array_filter(cmsAdminFiles(),fn($x)=>$x['kind']==='video')),'folders'=>cmsAdminCollectionRead('media-folders')]);
        if($action==='zip_image')cmsZipImage($_GET['import']??'',$_GET['index']??null);
        if($action==='templates')cmsAdminJson(['ok'=>true,'items'=>cmsAdminCollectionRead('block-templates')]);
        if($action==='export'){header('Content-Type: application/json; charset=utf-8');header('Content-Disposition: attachment; filename="seite-'.cmsAdminPageId().'-entwurf.json"');echo json_encode($store->draft()['doc'],JSON_UNESCAPED_UNICODE|JSON_PRETTY_PRINT|JSON_THROW_ON_ERROR);exit;}
        throw new InvalidArgumentException('Dieser Aufruf ist ungültig.');
    }
    if($method!=='POST')cmsAdminJson(['ok'=>false,'error'=>'Bitte die vorgesehenen Schaltflächen verwenden.'],405);
    if(strpos($_SERVER['CONTENT_TYPE']??'','multipart/form-data')===0){cmsAdminCsrf($_POST['csrf_token']??'');if(($_POST['action']??'')==='asset_upload')cmsAdminJson(['ok'=>true,'item'=>cmsAdminAssetUpload()]);if(($_POST['action']??'')==='zip_prepare')cmsAdminJson(['ok'=>true]+cmsZipPrepare());cmsAdminJson(['ok'=>true,'item'=>cmsAdminUpload()]);}
    if((int)($_SERVER['CONTENT_LENGTH']??0)>2200000)throw new InvalidArgumentException('Der Seitenentwurf ist zu groß.');
    $body=json_decode(file_get_contents('php://input'),true,64,JSON_THROW_ON_ERROR);if(!is_array($body))throw new InvalidArgumentException('Die Eingaben konnten nicht gelesen werden.');cmsAdminCsrf($body['csrf_token']??'');$action=$body['action']??'';
    if(in_array($action,['page_create','page_rename','page_remove'],true)){require_once __DIR__.'/pages_custom.php';if($action==='page_create')cmsAdminJson(['ok'=>true,'page'=>cmsAdminCustomCreate($body['label']??'')]);if($action==='page_rename')cmsAdminJson(['ok'=>true,'page'=>cmsAdminCustomRename($body['id']??'',$body['label']??'')]);cmsAdminJson(['ok'=>true,'page'=>cmsAdminCustomRemove($body['id']??'')]);}
    if($action==='zip_finish'){cmsZipFinish($body['import']??'');cmsAdminJson(['ok'=>true]);}
    if($action==='folder_create')cmsAdminJson(['ok'=>true]+cmsAdminFolderCreate($body['name']??'',$body['parent']??''));
    if($action==='folder_update')cmsAdminJson(['ok'=>true,'folders'=>cmsAdminFolderUpdate($body['id']??'',$body['name']??'',$body['parent']??'')]);
    if($action==='media_move')cmsAdminJson(['ok'=>true,'items'=>cmsAdminMediaMove($body['sources']??null,$body['folder']??'')]);
    if($action==='template_save')cmsAdminJson(['ok'=>true,'item'=>cmsAdminTemplateSave($body['name']??'',$body['block']??null)]);
    if($action==='video_update')cmsAdminJson(['ok'=>true,'item'=>cmsAdminVideoUpdate($body['item']??null)]);
    if($action==='media_update'){$src=cmsImagePath($body['item']['src']??'',cmsAdminSite());if(!$src)throw new InvalidArgumentException('Das Bild wurde nicht gefunden.');$item=['src'=>$src];foreach(['name','alt','title','caption'] as $key){$v=$body['item'][$key]??'';if(!is_scalar($v))throw new InvalidArgumentException('Bitte die Bildinformationen prüfen.');$item[$key]=mb_substr((string)$v,0,300);}if(array_key_exists('folder',$body['item']))$item['folder']=cmsAdminFolderValid($body['item']['folder']);cmsAdminWriteMedia($item);cmsAdminJson(['ok'=>true,'item'=>$item]);}
    $expected=$body['revision']??null;if(filter_var($expected,FILTER_VALIDATE_INT)===false||is_array($expected)||(int)$expected<0)throw new InvalidArgumentException('Bitte den aktuellen Seitenstand neu laden.');
    if($action==='save'){$draft=$store->save($body['doc']??null,(int)$expected,!empty($body['autosave']));cmsAdminJson(['ok'=>true,'draft'=>$draft,'status'=>$store->status()]);}
    if($action==='publish'){$published=$store->publish((int)$expected);cmsAdminJson(['ok'=>true,'published_at'=>$published['published_at'],'status'=>$store->status()]);}
    if($action==='restore'){$draft=$store->restore($body['version']??'',(int)$expected);cmsAdminJson(['ok'=>true,'draft'=>$draft,'status'=>$store->status()]);}
    if($action==='original'){$store->original((int)$expected);cmsAdminJson(['ok'=>true,'status'=>$store->status()]);}
    throw new InvalidArgumentException('Diese Aktion ist ungültig.');
}catch(CmsConflict $e){cmsAdminJson(['ok'=>false,'error'=>$e->getMessage()],409);}catch(DomainException $e){cmsAdminJson(['ok'=>false,'error'=>$e->getMessage()],403);}catch(InvalidArgumentException|JsonException $e){cmsAdminJson(['ok'=>false,'error'=>$e instanceof JsonException?'Die Eingaben konnten nicht gelesen werden.':$e->getMessage()],400);}catch(Throwable $e){error_log('Goetten pages API: '.get_class($e));cmsAdminJson(['ok'=>false,'error'=>'Der Seiteneditor konnte die Aktion nicht abschließen. Bitte die Einrichtung und Schreibrechte prüfen.'],500);}
