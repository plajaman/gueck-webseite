<?php
require_once __DIR__.'/inc/cms.php';
if(cmsTryHome())return;
cmsRenderPageDocument(cmsSeedDocument('home',__DIR__));
