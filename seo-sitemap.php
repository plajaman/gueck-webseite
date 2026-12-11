<?php
require_once __DIR__.'/inc/cms.php';header('Content-Type: application/xml; charset=UTF-8');echo cmsSeoSitemap($isPublished,$websiteBase);
