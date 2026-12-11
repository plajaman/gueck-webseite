<?php
// Guest uploads stay outside the public document tree and are always re-encoded.
function cmsGuestPhotoId($id){return is_string($id)&&preg_match('/^photo-[a-f0-9]{24}$/D',$id);}
function cmsGuestPhotoPath($root,$id){if(!cmsGuestPhotoId($id))throw new InvalidArgumentException('Das Foto ist ungültig.');return cmsGuestDir($root).'/photos/'.$id.'.webp';}
function cmsGuestStayOptions(){return [];}
function cmsGuestStayValues($input){$out=[];foreach(cmsGuestStayOptions()as$key=>$values){$v=$input[$key]??'';if(!is_string($v)||($v!==''&&!isset($values[$v])))throw new InvalidArgumentException('Bitte Haus und Apartmenttyp aus der Liste wählen.');$out[$key]=$v;}return $out;}
function cmsGuestStayLabel($entry){$options=cmsGuestStayOptions();$parts=[];foreach($options as$key=>$values){$v=$entry[$key]??'';if(isset($values[$v]))$parts[]=$values[$v];}return implode(' · ',$parts);}
function cmsGuestPhotoEncode($source,$destination,$rotation=0,$uploaded=false){
 if($uploaded&&!is_uploaded_file($source))throw new InvalidArgumentException('Bitte die Fotos erneut auswählen.');
 $info=@getimagesize($source);if(!$info||!in_array($info[2],[IMAGETYPE_JPEG,IMAGETYPE_PNG,IMAGETYPE_WEBP],true)||$info[0]<40||$info[1]<40||$info[0]>16000||$info[1]>16000||$info[0]*$info[1]>20000000)throw new InvalidArgumentException('Bitte JPEG-, PNG- oder WebP-Fotos bis 20 Megapixel verwenden.');
 $bytes=@file_get_contents($source);$image=$bytes!==false?@imagecreatefromstring($bytes):false;unset($bytes);if(!$image)throw new InvalidArgumentException('Ein Foto konnte nicht gelesen werden.');
 try{
  if($info[2]===IMAGETYPE_JPEG&&function_exists('exif_read_data')){$exif=@exif_read_data($source);$orientation=(int)($exif['Orientation']??1);if(in_array($orientation,[2,4,5,7],true))imageflip($image,IMG_FLIP_HORIZONTAL);$angle=[3=>180,4=>180,5=>90,6=>270,7=>270,8=>90][$orientation]??0;if($angle){$turned=imagerotate($image,$angle,0);if(!$turned)throw new RuntimeException('Das Foto konnte nicht gedreht werden.');imagedestroy($image);$image=$turned;}}
  if($rotation){$turned=imagerotate($image,-$rotation,0);if(!$turned)throw new RuntimeException('Das Foto konnte nicht gedreht werden.');imagedestroy($image);$image=$turned;}
  $w=imagesx($image);$h=imagesy($image);$scale=min(1,1440/max($w,$h));$width=max(1,(int)round($w*$scale));$height=max(1,(int)round($h*$scale));$result=imagecreatetruecolor($width,$height);if(!$result)throw new RuntimeException('Das Foto konnte nicht verarbeitet werden.');
  try{imagefill($result,0,0,imagecolorallocate($result,255,255,255));imagecopyresampled($result,$image,0,0,0,0,$width,$height,$w,$h);if(!imagewebp($result,$destination,82))throw new RuntimeException('Das Foto konnte nicht gespeichert werden.');@chmod($destination,0600);}finally{imagedestroy($result);}
  return ['width'=>$width,'height'=>$height];
 }finally{imagedestroy($image);}
}
function cmsGuestPhotoUploads($root,$files,$consent){
 if(!$files)return [];if(!is_array($files['error']??null))throw new InvalidArgumentException('Bitte die Fotos erneut auswählen.');$count=count($files['error']);if($count>3)throw new InvalidArgumentException('Pro Gästestimme sind höchstens drei Fotos möglich.');
 $selected=array_filter($files['error'],fn($error)=>$error!==UPLOAD_ERR_NO_FILE);if(!$selected)return [];if($consent!=='1')throw new InvalidArgumentException('Bitte die Bildrechte und die Veröffentlichung Ihrer Fotos bestätigen.');
 $dir=cmsGuestDir($root).'/photos';if(!is_dir($dir)&&!@mkdir($dir,0700)&&!is_dir($dir))throw new RuntimeException('Die Fotos können zurzeit nicht gespeichert werden.');$photos=[];
 try{for($i=0;$i<$count;$i++){
   if($files['error'][$i]===UPLOAD_ERR_NO_FILE)continue;if($files['error'][$i]!==UPLOAD_ERR_OK)throw new InvalidArgumentException('Ein Foto wurde nicht vollständig hochgeladen. Bitte erneut versuchen.');
   $size=$files['size'][$i]??0;$tmp=$files['tmp_name'][$i]??'';if(!is_int($size)||$size<1||$size>8*1024*1024||!is_string($tmp)||!is_uploaded_file($tmp))throw new InvalidArgumentException('Jedes Foto darf höchstens 8 MB groß sein.');
   $id='photo-'.bin2hex(random_bytes(12));$path=cmsGuestPhotoPath($root,$id);try{$dimensions=cmsGuestPhotoEncode($tmp,$path,0,true);}catch(Throwable$e){@unlink($path);throw$e;}
   $photos[]=['id'=>$id,'caption'=>'','alt'=>'Urlaubsfoto zur Gästestimme','consented_at'=>gmdate('c')]+$dimensions;
  }return $photos;
 }catch(Throwable$e){foreach($photos as$p)@unlink(cmsGuestPhotoPath($root,$p['id']));throw$e;}
}
function cmsGuestPhotoUrl($entry,$photo,$admin=false){return ($admin?'pages_guest_photo.php':'gaestefoto.php').'?beitrag='.rawurlencode($entry['id']).'&foto='.rawurlencode($photo['id']);}
function cmsGuestSendPhoto($root,$id,$photoId,$private=false){
 header('Cache-Control: private, no-store');header('X-Content-Type-Options: nosniff');header('X-Robots-Tag: noindex, nofollow');header("Content-Security-Policy: default-src 'none'; sandbox");
 $entry=null;if(is_string($id)&&preg_match('/^voice-[a-f0-9]{24}$/D',$id)&&cmsGuestPhotoId($photoId))foreach((new CmsGuestStore($root))->all()as$r)if($r['id']===$id){$entry=$r;break;}
 $photo=null;foreach($entry['photos']??[]as$p)if(($p['id']??'')===$photoId){$photo=$p;break;}
 if(!$entry||(!$private&&($entry['status']??'')!=='approved')||!$photo||!is_file(cmsGuestPhotoPath($root,$photoId))){http_response_code(404);exit('Foto nicht verfügbar.');}
 header('Content-Type: image/webp');header('Content-Disposition: inline; filename="urlaubsfoto.webp"');header('Content-Length: '.filesize(cmsGuestPhotoPath($root,$photoId)));readfile(cmsGuestPhotoPath($root,$photoId));exit;
}
