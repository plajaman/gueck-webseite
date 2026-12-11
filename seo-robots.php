<?php
require_once __DIR__.'/inc/cms.php';header('Content-Type: text/plain; charset=UTF-8');echo cmsSeoRobots($isPublished,$sitePrefix,$websiteBase,'/verwaltung');
