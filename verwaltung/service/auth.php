<?php
// Webbaukasten: Anmeldung für die Verwaltung. Das Passwort legt der Betreiber beim ersten Aufruf selbst fest
// (gespeichert nur als Prüfsumme in verwaltung/data/zugang.json, Ordner per .htaccess gesperrt).
function wbLocalRequest(){$h=strtolower(preg_replace('/:\d+$/','',$_SERVER['HTTP_HOST']??''));return in_array($h,['localhost','127.0.0.1','[::1]'],true);}
if(PHP_SAPI!=='cli'&&!in_array($_SERVER['HTTPS']??'',['on','1'],true)&&($_SERVER['HTTP_X_FORWARDED_PROTO']??'')!=='https'&&!wbLocalRequest()){
    http_response_code(403);header('Cache-Control: no-store');
    exit('Bitte die Verwaltung über https:// öffnen (SSL im Hosting-Konto einschalten).');
}
if(session_status()===PHP_SESSION_NONE){
    session_name('wbverwaltung');
    session_set_cookie_params(['lifetime'=>0,'path'=>'/','secure'=>!wbLocalRequest(),'httponly'=>true,'samesite'=>'Lax']);
    session_start();
}
function wbAccessFile(){return dirname(__DIR__).'/data/zugang.json';}
function wbAccessRead(){$raw=@file_get_contents(wbAccessFile());$v=$raw!==false?json_decode($raw,true):null;return is_array($v)&&is_string($v['hash']??null)?$v:null;}
function wbAccessWrite($password){
    $dir=dirname(wbAccessFile());if(!is_dir($dir)&&!@mkdir($dir,0750,true))throw new RuntimeException('Der Ordner verwaltung/data ist nicht beschreibbar.');
    if(!is_file($dir.'/.htaccess'))file_put_contents($dir.'/.htaccess',"Require all denied\nDeny from all\n");
    $data=['hash'=>password_hash($password,PASSWORD_DEFAULT),'changed'=>gmdate('c')];
    if(file_put_contents(wbAccessFile(),json_encode($data,JSON_PRETTY_PRINT),LOCK_EX)===false)throw new RuntimeException('Das Passwort konnte nicht gespeichert werden.');@chmod(wbAccessFile(),0600);
}
function isAdminLoggedIn(){return ($_SESSION['admin_logged_in']??false)===true;}
function requireAdminAuth(){if(!isAdminLoggedIn()){header('Location: login.php');exit;}}
function generateCSRFToken(){if(!isset($_SESSION['csrf_token']))$_SESSION['csrf_token']=bin2hex(random_bytes(32));return $_SESSION['csrf_token'];}
function getCSRFToken(){return $_SESSION['csrf_token']??'';}
function verifyCSRFToken($token){return isset($_SESSION['csrf_token'])&&is_string($token)&&hash_equals($_SESSION['csrf_token'],$token);}
function requireValidCSRFToken(){if(($_SERVER['REQUEST_METHOD']??'GET')==='POST'&&!verifyCSRFToken($_POST['csrf_token']??''))die('Die Sitzung ist abgelaufen. Bitte neu laden.');}
