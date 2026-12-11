<?php
// Eigene Seiten aus dem Webeditor (Liste in der Verwaltung: data/pages/eigene-seiten.json). Aufruf über die Seitenadresse oder seite.php?id=…
require_once __DIR__.'/inc/cms.php';
$cmsCustomId=$GLOBALS['cmsCustomPage']??(is_string($_GET['id']??null)?$_GET['id']:'');
$cmsCustomEntry=cmsPages()[$cmsCustomId]??null;
if($cmsCustomEntry&&!empty($cmsCustomEntry['custom'])){$GLOBALS['cmsActiveSeoId']=$cmsCustomId;if(cmsTryPage($cmsCustomId))return;}
http_response_code(404);header('X-Robots-Tag: noindex, nofollow');$page='info';$title='Seite nicht gefunden';require __DIR__.'/inc/header.php';pageIntro('Information','Diese Seite ist noch nicht veröffentlicht.','Bitte später noch einmal vorbeischauen.');require __DIR__.'/inc/footer.php';
