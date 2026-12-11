<?php
require __DIR__.'/pages_bootstrap.php';require_once cmsAdminSite().'/inc/cms.php';require_once cmsAdminSite().'/inc/cms-guests.php';
cmsGuestSendPhoto(dirname(__DIR__),$_GET['beitrag']??'',$_GET['foto']??'',true);
