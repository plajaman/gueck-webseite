<?php
require_once __DIR__.'/auth.php';requireAdminAuth();if(!defined('CMS_OR_ROOT'))define('CMS_OR_ROOT',dirname(__DIR__));require_once __DIR__.'/pages_media.php';require_once __DIR__.'/pages_zip.php';require_once __DIR__.'/pages_files.php';
header('X-Robots-Tag: noindex, nofollow');header('Cache-Control: private, no-store');header('X-Content-Type-Options: nosniff');
function cmsAdminSite(){
    static $result=null;if($result)return $result;$config=is_file(__DIR__.'/pages_config.php')?require __DIR__.'/pages_config.php':['site_root'=>'','url_path'=>''];$domain=dirname(__DIR__,2);$candidates=[$config['site_root']??'',$domain.'/2027',$domain,dirname(__DIR__).'/2027'];
    foreach($candidates as $candidate){if(!$candidate)continue;$real=realpath($candidate);if($real&&is_file($real.'/inc/cms-store.php')&&is_file($real.'/inc/cms-registry.php')){$result=$real;return $result;}}
    throw new RuntimeException('Bitte zuerst das Website-Update V9 für den Seiteneditor in /2027 installieren.');
}
function cmsAdminUrl(){
    $config=is_file(__DIR__.'/pages_config.php')?require __DIR__.'/pages_config.php':['site_root'=>'','url_path'=>''];$path=$config['url_path']??'';
    if($path===''){$site=str_replace('\\','/',cmsAdminSite());$document=realpath($_SERVER['DOCUMENT_ROOT']??'');$document=$document?str_replace('\\','/',$document):'';if($document&&($site===$document||strpos($site,$document.'/')===0))$path=substr($site,strlen($document));else $path=basename($site)==='2027'?'/2027':'';}
    $host=$_SERVER['HTTP_HOST']??'localhost';if(!preg_match('/^[a-zA-Z0-9.-]+(?::[0-9]{1,5})?$/',$host))throw new RuntimeException('Die Website-Adresse ist ungültig.');return (!empty($_SERVER['HTTPS'])&&$_SERVER['HTTPS']!=='off'?'https':'http').'://'.$host.'/'.trim($path,'/');
}
function cmsAdminPageId(){require_once cmsAdminSite().'/inc/cms-registry.php';$id=$_GET['page']??'home';cmsPage($id);return $id;}
function cmsAdminStore($id=null){
    static $stores=[];require_once cmsAdminSite().'/inc/cms-store.php';$id=$id??cmsAdminPageId();cmsPage($id);
    if(!isset($stores[$id])){
        $store=new CmsStore(dirname(__DIR__),cmsAdminSite(),$id);$path=cmsAdminSite().'/inc/cms-bundled-drafts.json';
        if(is_file($path)){$updates=json_decode(file_get_contents($path),true,32,JSON_THROW_ON_ERROR);if(isset($updates[$id]))$GLOBALS['cmsBundledDraftInstalled'][$id]=$store->installBundledDraft($updates[$id]['version']??'',cmsSeedDocument($id,cmsAdminSite()));}
        if($id==='home')$GLOBALS['cmsHomeMarketingPrepared']=$store->prepareHomeMarketingDraft();
        $stores[$id]=$store;
    }return $stores[$id];
}
function cmsAdminCsrf($token){if(!is_string($token)||!verifyCSRFToken($token))throw new DomainException('Die Sitzung ist abgelaufen. Bitte die Seite neu laden und erneut anmelden.');}
function cmsAdminJson($data,$status=200){http_response_code($status);header('Content-Type: application/json; charset=utf-8');echo json_encode($data,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_HEX_TAG|JSON_THROW_ON_ERROR);exit;}
function cmsAdminMediaMetadata(){ $defaults=json_decode(@file_get_contents(cmsAdminSite().'/inc/media-defaults-v17.json')?:'[]',true)?:[];$file=dirname(__DIR__).'/data/pages/media.json';$raw=@file_get_contents($file);return array_replace($defaults,$raw!==false?(json_decode($raw,true)?:[]):[]);}
function cmsAdminWriteMedia($update){cmsAdminWriteMediaUpdates([$update]);}
function cmsAdminWriteMediaUpdates($updates){$folder=dirname(__DIR__).'/data/pages';if(!is_dir($folder)&&!@mkdir($folder,0750,true)&&!is_dir($folder))throw new RuntimeException('Die Medieninformationen konnten nicht gespeichert werden.');if(!is_file($folder.'/.htaccess'))file_put_contents($folder.'/.htaccess',"Require all denied\n");$lock=fopen($folder.'/media.lock','c+');if(!$lock||!flock($lock,LOCK_EX))throw new RuntimeException('Die Medienbibliothek ist gerade belegt.');try{$all=cmsAdminMediaMetadata();foreach($updates as$update)$all[$update['src']]=array_replace($all[$update['src']]??[],$update);$tmp=$folder.'/.media-'.bin2hex(random_bytes(8));file_put_contents($tmp,json_encode($all,JSON_UNESCAPED_UNICODE|JSON_PRETTY_PRINT|JSON_THROW_ON_ERROR),LOCK_EX);@chmod($tmp,0640);if(!rename($tmp,$folder.'/media.json'))throw new RuntimeException('Die Medieninformationen konnten nicht übernommen werden.');}finally{flock($lock,LOCK_UN);fclose($lock);}}
function cmsAdminMedia(){
    $site=cmsAdminSite();$meta=cmsAdminMediaMetadata();$items=[];
    foreach(['assets/images','assets/uploads'] as $relative){$folder=$site.'/'.$relative;if(!is_dir($folder))continue;$it=new RecursiveIteratorIterator(new RecursiveDirectoryIterator($folder,FilesystemIterator::SKIP_DOTS));
        foreach($it as $file){if(!$file->isFile()||!preg_match('/\.(jpe?g|png|webp|gif)$/i',$file->getFilename()))continue;$src=str_replace('\\','/',substr($file->getPathname(),strlen($site)+1));if(!cmsImagePath($src,$site))continue;$size=@getimagesize($file->getPathname());if(!$size)continue;$items[]=['src'=>$src,'name'=>$meta[$src]['name']??$file->getFilename(),'alt'=>$meta[$src]['alt']??'','title'=>$meta[$src]['title']??'','caption'=>$meta[$src]['caption']??'','width'=>$size[0],'height'=>$size[1],'bytes'=>$file->getSize(),'folder'=>$meta[$src]['folder']??'','updated'=>$file->getMTime()];if(count($items)>=1200)break;}
    }usort($items,fn($a,$b)=>$b['updated']<=>$a['updated']);return $items;
}
function cmsAdminUpload(){
    $file=$_FILES['file']??null;if(!$file||($file['error']??UPLOAD_ERR_NO_FILE)!==UPLOAD_ERR_OK)throw new InvalidArgumentException('Bitte eine Bilddatei bis 8 MB wählen.');
    if(($file['size']??0)>8*1024*1024||!is_uploaded_file($file['tmp_name']))throw new InvalidArgumentException('Die Bilddatei ist zu groß oder ungültig.');
    $targetFolder=cmsAdminFolderValid($_POST['folder']??'');$mime=(new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);$types=['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp','image/gif'=>'gif'];$size=@getimagesize($file['tmp_name']);if(!isset($types[$mime])||!$size||$size[0]*$size[1]>25000000||($size['mime']??'')!==$mime)throw new InvalidArgumentException('Bitte ein gültiges JPG-, PNG-, WebP- oder GIF-Bild bis 25 Megapixel wählen.');
    $site=cmsAdminSite();$relative='assets/uploads/'.date('Y/m');$folder=$site.'/'.$relative;if(!is_dir($folder)&&!@mkdir($folder,0755,true)&&!is_dir($folder))throw new RuntimeException('Der Bildordner ist nicht beschreibbar.');
    $real=realpath($folder);$base=realpath($site.'/assets/uploads');if(!$real||!$base||strpos(str_replace('\\','/',$real).'/',str_replace('\\','/',$base).'/')!==0)throw new RuntimeException('Der Bildordner konnte nicht geprüft werden.');
    $name=pathinfo(basename($file['name']),PATHINFO_FILENAME);$name=iconv('UTF-8','ASCII//TRANSLIT//IGNORE',$name)?:'bild';$name=trim(preg_replace('/[^a-z0-9]+/','-',strtolower($name)),'-');$name=substr($name?:'bild',0,55).'-'.bin2hex(random_bytes(6)).'.'.$types[$mime];$src=$relative.'/'.$name;
    if(!move_uploaded_file($file['tmp_name'],$site.'/'.$src))throw new RuntimeException('Das Bild konnte nicht gespeichert werden.');@chmod($site.'/'.$src,0644);
    $item=['src'=>$src,'name'=>$name,'alt'=>'','title'=>'','caption'=>'','folder'=>$targetFolder];cmsAdminWriteMedia($item);return $item+['width'=>$size[0],'height'=>$size[1],'bytes'=>$file['size'],'updated'=>time()];
}

require_once cmsAdminSite().'/inc/cms-guests.php';cmsGuestEnsureKey(dirname(__DIR__));
