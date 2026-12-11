<?php
// Webbaukasten: Platzhalter. Im GoettenMar-Original steht hier Reise-/Buchungslogik, die der leere Baukasten nicht braucht.
function journeyKeys(){return [];}
function journeyState($input){return [];}
function journeyUrl($page,$state,$overrides=[],$anchor=''){return $page.($anchor!==''?'#'.$anchor:'');}
function journeyRoom($slug){return null;}
function journeySelectedRoom($state){return null;}
function journeyContextUrl($url){return $url;}
