<?php
// An editor-only draft upgrade: retain custom content and the public version.
function cmsHomeMarketingDraft($doc,$site){return $doc;}
function cmsRenderReviewHint($block,$id,$class){
 global $orRoot;require_once __DIR__.'/cms-reviews.php';$manual=cmsPublicDesign()['reviews'];$settings=cmsReviewEffective($manual,$orRoot);$c=$block['content'];$key=$c['portal'];$portal=cmsReviewPortals()[$key];$item=$settings['items'][$key];if(!$settings['enabled']||!$item['enabled'])return;
 $automatic=isset($settings['sources'][$key]);$asOf=$automatic?$settings['as_of']:$manual['as_of'];
 ?><section id="<?= cmsE($id) ?>" class="cms-review-hint <?= cmsE($class) ?>" style="<?= cmsE(cmsSectionStyle($block['settings'])) ?>"><div class="container review-hint-inner"><div><?php cmsIcon('star',23); ?><span><?= cmsE($c['label']?:'Von Gästen bewertet') ?></span><strong><?= cmsE($portal['name']) ?>: <?= cmsE(number_format($item['score'],1,',','.')) ?> von <?= (int)$portal['max'] ?></strong><?php if($c['show_count']&&$item['count']): ?><span><?= (int)$item['count'] ?> Bewertungen</span><?php endif;if($c['show_date']&&$asOf!==''): ?><small><?= $automatic?'Datenquelle vom':'Erfasster Stand' ?> <?= cmsE($asOf) ?></small><?php endif; ?></div><a class="btn btn-outline" href="<?= cmsE($portal['url']) ?>" target="_blank" rel="noopener noreferrer"><?= cmsE($c['link_label']?:'Bewertungen ansehen') ?></a></div></section><?php
}
