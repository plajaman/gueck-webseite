<?php
function cmsReviewDefaults(){return ['enabled'=>false,'show_trend'=>false,'auto_enabled'=>false,'title'=>'Gästebewertungen','subtitle'=>'Unsere Bewertungen im Überblick','as_of'=>'','items'=>[
 'booking'=>['enabled'=>false,'score'=>0,'count'=>0],
 'google'=>['enabled'=>false,'score'=>0,'count'=>0],
 'tripadvisor'=>['enabled'=>false,'score'=>0,'count'=>0],
 'holidaycheck'=>['enabled'=>false,'score'=>0,'count'=>0,'recommendation'=>0]
 ]];}
function cmsReviewPortals(){return [
 'booking'=>['name'=>'Booking.com','max'=>10,'url'=>'https://www.booking.com/'],
 'google'=>['name'=>'Google Rezensionen','max'=>5,'url'=>'https://www.google.de/maps'],
 'tripadvisor'=>['name'=>'Tripadvisor','max'=>5,'url'=>'https://www.tripadvisor.de/'],
 'holidaycheck'=>['name'=>'HolidayCheck','max'=>6,'url'=>'https://www.holidaycheck.de/']
 ];}
function cmsNormalizeReviews($raw){
 if(!is_array($raw))throw new InvalidArgumentException('Bitte die Bewertungsübersicht prüfen.');$out=cmsReviewDefaults();
 foreach(['title'=>120,'subtitle'=>240,'as_of'=>40] as $key=>$max)if(isset($raw[$key])){if(!is_string($raw[$key])||mb_strlen($raw[$key])>$max)throw new InvalidArgumentException('Bitte die Beschriftung der Bewertungen prüfen.');$out[$key]=trim($raw[$key]);}
 foreach(['enabled','show_trend','auto_enabled'] as $key)if(isset($raw[$key]))$out[$key]=filter_var($raw[$key],FILTER_VALIDATE_BOOLEAN);
 if(isset($raw['items'])&&!is_array($raw['items']))throw new InvalidArgumentException('Die Portalwerte sind ungültig.');
 foreach(cmsReviewPortals() as $key=>$portal){$item=$raw['items'][$key]??$out['items'][$key];if(!is_array($item))throw new InvalidArgumentException('Bitte die Portalwerte prüfen.');
  foreach(['score'=>[0,$portal['max']],'count'=>[0,1000000]] as $field=>[$min,$max])if(isset($item[$field])){if(!is_numeric($item[$field])||$item[$field]<$min||$item[$field]>$max)throw new InvalidArgumentException('Bitte einen gültigen Bewertungswert angeben.');$out['items'][$key][$field]=$field==='score'?round((float)$item[$field],2):(int)$item[$field];}
  if(isset($item['enabled']))$out['items'][$key]['enabled']=filter_var($item['enabled'],FILTER_VALIDATE_BOOLEAN);
  if($key==='holidaycheck'&&isset($item['recommendation'])){if(!is_numeric($item['recommendation'])||$item['recommendation']<0||$item['recommendation']>100)throw new InvalidArgumentException('Bitte eine Weiterempfehlung zwischen 0 und 100 angeben.');$out['items'][$key]['recommendation']=(int)$item['recommendation'];}
 }return $out;
}
function cmsReviewAverage($settings){$total=0;$count=0;foreach(cmsReviewPortals() as $key=>$portal){$item=$settings['items'][$key];if(!$item['enabled'])continue;$total+=$item['score']/$portal['max']*5;$count++;}return $count?$total/$count:null;}
require_once __DIR__.'/cms-review-state.php';
function cmsRenderReviewWidget($compact=true){
 global $orRoot;$settings=cmsReviewEffective(cmsPublicDesign()['reviews'],$orRoot);if(!$settings['enabled'])return;$average=cmsReviewAverage($settings);if($average===null)return;$format=fn($n)=>number_format($n,1,',','.');$trend=cmsReviewTrend($settings,$orRoot);
 ?><section class="total-review-widget review-compact" aria-labelledby="review-widget-title"><h3 id="review-widget-title"><?= cmsE($settings['title']) ?></h3><div class="review-score-box"><strong class="review-big-number"><?= $format($average) ?></strong><div><span class="review-stars" aria-hidden="true"><span style="width:<?= round($average/5*100,2) ?>%">★★★★★</span>★★★★★</span><span class="review-score-label">von 5 Punkten</span></div></div>
 <?php if($settings['show_trend']&&$trend['state']!=='unknown'): ?><p class="review-trend review-trend-<?= cmsE($trend['state']) ?>" title="<?= cmsE($trend['detail']) ?>"><span aria-hidden="true"><?= $trend['symbol'] ?></span> Tendenz: <?= cmsE($trend['label']) ?><span class="sr-only"> · <?= cmsE($trend['detail']) ?></span></p><?php endif; ?>
 <details class="review-details"><summary>Bewertungen ansehen</summary><p class="review-subtitle"><?= cmsE($settings['subtitle']) ?></p><div class="review-portal-list"><?php foreach(cmsReviewPortals() as $key=>$portal):$item=$settings['items'][$key];if(!$item['enabled'])continue; ?><div class="review-portal-row"><div><a href="<?= cmsE($portal['url']) ?>" target="_blank" rel="noopener noreferrer"><?= cmsE($portal['name']) ?></a><?php if($item['count']): ?><small><?= (int)$item['count'] ?> Bewertungen</small><?php endif; ?><?php if($key==='holidaycheck'): ?><small><?= (int)$item['recommendation'] ?> % Weiterempfehlung</small><?php endif; ?><small><?= isset($settings['sources'][$key])?'Automatisch aktualisiert':'Manuell erfasster Portalstand' ?></small></div><span class="review-portal-score"><?= $format($item['score']) ?> / <?= (int)$portal['max'] ?></span></div><?php endforeach; ?></div>
 <details class="review-method"><summary>So entsteht die Punktzahl</summary><div><p>Jeder eingeblendete Portalwert wird auf fünf Punkte umgerechnet. Daraus bilden wir den einfachen Durchschnitt der Portale; die Anzahl der Bewertungen wird dabei nicht gewichtet.</p><ul><?php foreach(cmsReviewPortals() as $key=>$portal):$item=$settings['items'][$key];if(!$item['enabled'])continue; ?><li><?= cmsE($portal['name']) ?>: <?= $format($item['score']) ?> ÷ <?= (int)$portal['max'] ?> × 5 = <?= number_format($item['score']/$portal['max']*5,2,',','.') ?> Punkte</li><?php endforeach; ?></ul><?php if($trend['state']!=='unknown'): ?><p><?= cmsE($trend['detail']) ?> Verglichen werden nur Stände mit denselben eingeblendeten Portalen.</p><?php endif; ?><p>Gästebewertungen sind keine offizielle Hotelklassifizierung. Die Einzelportale können inzwischen andere Werte zeigen.</p></div></details>
 <p class="review-date"><?= $settings['observed_at']?'Datenquelle vom':'Zusammenstellung vom' ?> <?= cmsE($settings['as_of']) ?></p></details></section><?php
}
