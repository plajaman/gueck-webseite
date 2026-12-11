<?php
require_once __DIR__.'/auth.php';header('X-Robots-Tag: noindex, nofollow');header('Cache-Control: no-store');
function lE($v){return htmlspecialchars((string)$v,ENT_QUOTES,'UTF-8');}
$access=wbAccessRead();$first=$access===null;$error='';
if(isAdminLoggedIn()){header('Location: index.php');exit;}
if(($_SERVER['REQUEST_METHOD']??'GET')==='POST'){
    if(!verifyCSRFToken($_POST['csrf_token']??''))$error='Die Sitzung ist abgelaufen. Bitte erneut versuchen.';
    else{
        $pw=(string)($_POST['passwort']??'');
        if($first){
            if(mb_strlen($pw)<10)$error='Bitte ein Passwort mit mindestens 10 Zeichen wählen.';
            elseif($pw!==(string)($_POST['passwort2']??''))$error='Die beiden Passwörter stimmen nicht überein.';
            else{try{wbAccessWrite($pw);session_regenerate_id(true);$_SESSION['admin_logged_in']=true;header('Location: index.php');exit;}catch(Throwable $e){$error=$e->getMessage();}}
        }else{
            $wait=(int)($_SESSION['login_wait']??0);if($wait>time())$error='Bitte kurz warten und erneut versuchen.';
            elseif(password_verify($pw,$access['hash'])){session_regenerate_id(true);$_SESSION['admin_logged_in']=true;unset($_SESSION['login_fail'],$_SESSION['login_wait']);header('Location: index.php');exit;}
            else{$n=(int)($_SESSION['login_fail']??0)+1;$_SESSION['login_fail']=$n;if($n>=5)$_SESSION['login_wait']=time()+60;sleep(1);$error='Das Passwort ist nicht richtig.';}
        }
    }
}
?><!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Anmelden – Webbaukasten</title><link rel="stylesheet" href="pages_assets/admin.css"></head><body class="setup-body"><main class="setup-card"><span class="eyebrow">Webbaukasten · Verwaltung</span>
<?php if($first): ?><h1>Passwort festlegen</h1><p>Willkommen! Legen Sie jetzt das Passwort für die Verwaltung fest (mindestens 10 Zeichen). Gut aufheben – es wird nur verschlüsselt gespeichert.</p><?php else: ?><h1>Anmelden</h1><?php endif; ?>
<?php if($error): ?><p class="notice error"><?= lE($error) ?></p><?php endif; ?>
<form method="post"><input type="hidden" name="csrf_token" value="<?= lE(generateCSRFToken()) ?>"><p><label>Passwort<br><input type="password" name="passwort" required autocomplete="<?= $first?'new-password':'current-password' ?>" style="width:100%;padding:10px"></label></p><?php if($first): ?><p><label>Passwort wiederholen<br><input type="password" name="passwort2" required autocomplete="new-password" style="width:100%;padding:10px"></label></p><?php endif; ?><button class="button primary"><?= $first?'Passwort speichern':'Anmelden' ?></button></form></main></body></html>
