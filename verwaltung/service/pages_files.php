<?php
function cmsAdminAssetUpload(){
 $file=$_FILES['file']??null;if(!$file||($file['error']??UPLOAD_ERR_NO_FILE)!==UPLOAD_ERR_OK||!is_uploaded_file($file['tmp_name'])||$file['size']>64*1024*1024)throw new InvalidArgumentException('Bitte eine PDF- oder Videodatei bis 64 MB wählen. Das Server-Uploadlimit kann darunter liegen.');$mime=(new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);$allowed=['application/pdf'=>'pdf','video/mp4'=>'mp4','video/webm'=>'webm','video/ogg'=>'ogv','application/ogg'=>'ogv'];if(!isset($allowed[$mime]))throw new InvalidArgumentException('Unterstützt werden PDF, MP4, WebM und Ogg-Video.');$ext=$allowed[$mime];if(($_POST['media_kind']??'')==='video'&&$ext==='pdf')throw new InvalidArgumentException('Bitte eine echte Videodatei wählen.');$folder=cmsAdminFolderValid($_POST['folder']??'');$site=cmsAdminSite();$rel='assets/uploads/files/'.gmdate('Y/m');$dir=$site.'/'.$rel;if(!is_dir($dir)&&!@mkdir($dir,0755,true)&&!is_dir($dir))throw new RuntimeException('Der Dateiordner ist nicht beschreibbar.');$real=realpath($dir);$base=realpath($site.'/assets/uploads');if(!$base||!$real||strpos(str_replace('\\','/',$real).'/',str_replace('\\','/',$base).'/')!==0)throw new RuntimeException('Der Dateiordner ist ungültig.');$name=pathinfo(basename($file['name']),PATHINFO_FILENAME);$name=iconv('UTF-8','ASCII//TRANSLIT//IGNORE',$name)?:'datei';$name=substr(trim(preg_replace('/[^a-z0-9]+/','-',strtolower($name)),'-'),0,60)?:'datei';$src=$rel.'/'.$name.'-'.bin2hex(random_bytes(6)).'.'.$ext;if(!move_uploaded_file($file['tmp_name'],$site.'/'.$src))throw new RuntimeException('Die Datei konnte nicht gespeichert werden.');$item=['src'=>$src,'name'=>mb_substr(basename($file['name']),0,180),'type'=>$mime,'bytes'=>$file['size'],'folder'=>$folder];cmsAdminCollectionUpdate('files',function($all)use($item){if(count($all)>=2000)throw new RuntimeException('Die Dateibibliothek ist voll.');$all[]=$item;return $all;});return $item;
}

// Only public local assets inside this website can enter the media library.
function cmsAdminFiles(){
 $site=cmsAdminSite();$meta=cmsAdminMediaMetadata();$items=[];$candidates=cmsAdminCollectionRead('files');
 $dir=$site.'/assets/videos';if(is_dir($dir))foreach(new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dir,FilesystemIterator::SKIP_DOTS))as$file)if($file->isFile()&&!$file->isLink())$candidates[]=['src'=>str_replace('\\','/',substr($file->getPathname(),strlen($site)+1))];
 $base=realpath($site.'/assets');if(!$base)return[];$base=str_replace('\\','/',$base).'/';$finfo=new finfo(FILEINFO_MIME_TYPE);
 foreach($candidates as$item){$src=$item['src']??'';if(!is_string($src)||!preg_match('~^assets/(?:uploads/files|videos)/[a-zA-Z0-9_./-]+\.(pdf|mp4|webm|ogv)$~D',$src,$m)||strpos($src,'..')!==false)continue;
  $path=realpath($site.'/'.$src);if(!$path||!is_file($path)||strpos(str_replace('\\','/',$path),$base)!==0)continue;
  $mime=$finfo->file($path);$allowed=['pdf'=>['application/pdf'],'mp4'=>['video/mp4'],'webm'=>['video/webm'],'ogv'=>['video/ogg','application/ogg']];if(!in_array($mime,$allowed[$m[1]],true))continue;
  $data=$meta[$src]??[];$items[$src]=['src'=>$src,'name'=>$data['name']??$item['name']??basename($src),'title'=>$data['title']??'','caption'=>$data['caption']??'','folder'=>$data['folder']??$item['folder']??'','type'=>$mime,'kind'=>$m[1]==='pdf'?'document':'video','bytes'=>filesize($path),'updated'=>filemtime($path)];if(count($items)>=2000)break;
 }$items=array_values($items);usort($items,fn($a,$b)=>$b['updated']<=>$a['updated']);return$items;
}
function cmsAdminVideoUpdate($input){
 if(!is_array($input)||!is_string($input['src']??null))throw new InvalidArgumentException('Bitte ein Video aus der Medienbibliothek wählen.');
 $found=null;foreach(cmsAdminFiles()as$file)if($file['src']===$input['src']&&$file['kind']==='video'){$found=$file;break;}if(!$found)throw new InvalidArgumentException('Dieses Video wurde nicht gefunden.');
 $item=['src'=>$found['src']];foreach(['name','title','caption']as$key){$v=$input[$key]??'';if(!is_string($v)||!mb_check_encoding($v,'UTF-8'))throw new InvalidArgumentException('Bitte die Videoinformationen prüfen.');$item[$key]=mb_substr($v,0,300);}
 $item['folder']=cmsAdminFolderValid($input['folder']??'');cmsAdminWriteMedia($item);return array_replace($found,$item);
}
