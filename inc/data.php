<?php
// Webbaukasten: Grundeinstellungen der Website (ohne Preise, Kataloge oder Zugangsdaten).
date_default_timezone_set('Europe/Berlin');
$siteMode=require __DIR__.'/site-mode.php';$isPublished=!empty($siteMode['published']);
$scriptFile=basename($_SERVER['SCRIPT_NAME']??'index.php');
header_remove('Set-Cookie');
header('Referrer-Policy: strict-origin-when-cross-origin');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
function h($v){return htmlspecialchars((string)$v,ENT_QUOTES,'UTF-8');}
function euros($v,$decimals=0){return is_numeric($v)&&$v>=0?number_format((float)$v,$decimals,',','.').' €':'–';}
function dateDE($v,$year=true){$d=DateTimeImmutable::createFromFormat('!Y-m-d',(string)$v);return $d&&$d->format('Y-m-d')===$v?$d->format($year?'d.m.Y':'d.m.'):'';}
function dateWithWeekday($value,$year=true){$d=DateTimeImmutable::createFromFormat('!Y-m-d',(string)$value);if(!$d||$d->format('Y-m-d')!==$value)return '';$week=['Mo','Di','Mi','Do','Fr','Sa','So'];return $week[(int)$d->format('N')-1].', '.$d->format($year?'d.m.Y':'d.m.');}
function csvRows($file){$f=@fopen($file,'r');if(!$f)return [];$head=fgetcsv($f);if(!$head){fclose($f);return [];}$head[0]=preg_replace('/^\xEF\xBB\xBF/','',$head[0]);$rows=[];while(($r=fgetcsv($f))!==false){if(count($r)===count($head))$rows[]=array_combine($head,$r);}fclose($f);return $rows;}
function priceValue($value){return is_numeric($value)&&(float)$value>0?euros($value):'–';}
function dateBadges($dates){foreach($dates as $date)echo '<span class="date-badge">'.h(dateDE($date)).'</span>';}
function pageIntro($label,$heading,$text){echo '<section class="page-heading"><div class="container"><div class="breadcrumb"><a href="index.php">Startseite</a><span>/</span><span>'.h($label).'</span></div><h1>'.h($heading).'</h1><p>'.h($text).'</p></div></section>';}
// Keine Kataloge: leere Werte, damit vorhandene Bausteine nichts anzeigen.
$catalog=['prices'=>[],'bus'=>[],'promotions'=>[],'solo'=>[],'departures'=>[],'rooms'=>[],'seasons'=>[],'meals'=>[]];
$priceRows=[];$busRows=[];$usesOrPrices=false;$orHas2027=false;$activePromotions=[];$activeSolo=[];$matrix=[];$outbound=[];$returns=[];
// Verwaltung (Seiteneditor und gespeicherte Inhalte) liegt im Ordner verwaltung/ neben der Website.
$orRoot=null;$orConfig=[];
foreach([dirname(__DIR__).'/verwaltung'] as $candidate)if(is_dir($candidate.'/data')){$orRoot=$candidate;break;}
require_once __DIR__.'/cms-website.php';
$siteMode=cmsWebsiteRead($orRoot,$siteMode)['settings'];$isPublished=!empty($siteMode['published']);
$pageIndexable=$isPublished&&!defined('CMS_FORCE_PREVIEW')&&!in_array($scriptFile,['seo-robots.php','seo-sitemap.php'],true);
if(!$pageIndexable)header('X-Robots-Tag: noindex, nofollow');else header_remove('X-Robots-Tag');
$sitePrefix=rtrim(str_replace('\\','/',dirname($_SERVER['SCRIPT_NAME']??'/index.php')),'/');
$requestHost=$_SERVER['HTTP_HOST']??'localhost';if(!preg_match('/^[a-zA-Z0-9.-]+(?::[0-9]{1,5})?$/',$requestHost))$requestHost='localhost';
$previewBase=(!empty($_SERVER['HTTPS'])&&$_SERVER['HTTPS']!=='off'?'https':'http').'://'.$requestHost.$sitePrefix;
$websiteBase=$isPublished?rtrim($siteMode['public_base'],'/'):$previewBase;
$canonicalUrl=$websiteBase.($scriptFile==='index.php'?'/':'/'.$scriptFile);
