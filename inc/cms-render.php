<?php
require_once __DIR__.'/cms-model.php';require_once __DIR__.'/price-tabs.php';require_once __DIR__.'/goettenmar-story.php';
function cmsButtons($buttons,$wrapperClass='action-group action-group--stack'){if(!$buttons)return;?><div class="<?=cmsE($wrapperClass)?>"><?php foreach($buttons as$b)cmsLinkAnchor($b);?></div><?php }
function cmsHeading($c,$tag='h2'){if(!empty($c['eyebrow']))cmsEyebrow($c['eyebrow']);if(!empty($c['heading']))cmsStyledHeading($c['heading'],$tag);if(!empty($c['body']))echo '<div class="cms-richtext">'.$c['body'].'</div>';}
function cmsImageSize($src){static $cache=[];if(isset($cache[$src]))return $cache[$src];$size=null;if(is_string($src)&&!preg_match('~^(?:[a-z]+:)?//|^data:|\.\.~i',$src)){$file=dirname(__DIR__).'/'.ltrim(strtok($src,'?#'),'/');if(is_file($file)&&!preg_match('/\.svg$/i',$file)){$info=@getimagesize($file);if($info&&$info[0]>0&&$info[1]>0)$size=[$info[0],$info[1]];}}return $cache[$src]=$size;}
function cmsImage($image,$class='',$eager=false){if(empty($image['src']))return;$imageSize=cmsImageSize($image['src']);?><img src="<?= cmsE($image['src']) ?>" alt="<?= cmsE($image['alt']) ?>" <?= $imageSize?'width="'.$imageSize[0].'" height="'.$imageSize[1].'" ':'' ?><?= $image['title']?'title="'.cmsE($image['title']).'"':'' ?> class="<?= cmsE($class) ?>" <?= $eager?'fetchpriority="high"':'loading="lazy"' ?>><?php }
function cmsSectionStyle($settings,$padding=true){$style=[];if(!empty($settings['hyphenation']))$style[]='--cms-hyphens:auto';if(isset($settings['intro_gap']))$style[]='--cms-intro-gap:'.(int)$settings['intro_gap'].'px';if($padding){$style[]='--cms-pad-top:'.$settings['padding_top'].'px';$style[]='--cms-pad-bottom:'.$settings['padding_bottom'].'px';$style[]='padding-top:var(--cms-pad-top)';$style[]='padding-bottom:var(--cms-pad-bottom)';}if($settings['theme']==='custom'&&$settings['background'])$style[]='background-color:'.$settings['background'];if($settings['text_color'])$style[]='--cms-ink:'.$settings['text_color'];if($g=cmsGradientCss($settings['background_gradient']??[]))$style[]='background-image:'.$g;$extra=cmsAppearanceStyle($settings);if($extra)$style[]=$extra;return implode(';',$style);}
function cmsRenderBlock($block){if(($block['type']??'')==='guest_voices'&&!empty($block['content']['hide_empty'])&&!defined('CMS_FORCE_PREVIEW')){require_once __DIR__.'/cms-guests.php';global $orRoot;if(!$orRoot||!(new CmsGuestStore($orRoot))->approved(1))return;}$level=ob_get_level();ob_start();try{cmsRenderBlockContent($block);$html=cmsApplyTextAlignmentsHtml(ob_get_clean(),$block);if(($block['id']??'')==='reiseinfos-wetter'){require_once __DIR__.'/weather.php';$w=weatherPlayaHtml();if($w!==''){$pos=strpos($html,'<div class="action-group');$html=$pos!==false?substr_replace($html,$w,$pos,0):preg_replace('~(</div>\s*</section>\s*)$~',$w.'$1',$html,1);}}if(defined('CMS_FORCE_PREVIEW')){require_once __DIR__.'/cms-editor-preview.php';$html=cmsPreviewAnnotate($html,$block);}echo cmsApplyBlockExtrasHtml($html,$block);}catch(Throwable $e){while(ob_get_level()>$level)ob_end_clean();throw $e;}}
function cmsRenderBlockContent($block){
    global $catalog,$outbound,$returns;if(!$block['enabled'])return;$GLOBALS['cmsBlockSettings']=$block['settings'];$c=$block['content'];$s=$block['settings'];if(!empty($c['hyphenation']))$s['hyphenation']=true;$block['settings']=$s;$id='cms-'.$block['id'];$class='cms-section'.cmsAppearanceClass($s).cmsLazySectionClass($s).' cms-theme-'.$s['theme'].' cms-width-'.$s['width'];
    if($block['type']==='feature'&&$block['id']==='home-feature-9')foreach($c['items'] as &$fact){if(preg_match('/^First-Class-Schlummersitze auf Wunsch: [0-9.,]+\s*€ für Hin- und Rückreise$/u',$fact['body']))$fact['body']='First-Class-Schlummersitze auf Wunsch: '.euros($catalog['sleeper']).' für Hin- und Rückreise';}unset($fact);
    if($block['type']==='review_hint'){cmsRenderReviewHint($block,$id,$class);return;}
    if(cmsRenderTextModule($block,$id,$class))return;if(cmsRenderModule($block,$id,$class))return;
    if($block['type']==='story_teaser'){
        if(!goettenmarStoryPublished())return;
        ?><section id="<?= cmsE($id) ?>" class="home-story-teaser <?= cmsE($class) ?>" style="<?= cmsE(cmsSectionStyle($s)) ?>"><div class="container home-story-grid <?= empty($c['quote'])?'home-story-no-quote':'' ?>"><div><?php cmsHeading($c);cmsButtons($c['buttons']); ?></div><?php if(!empty($c['quote'])): ?><blockquote class="home-story-quote"><?= $c['quote'] ?></blockquote><?php endif; ?></div></section><?php return;
    }
    if($block['type']==='faq'&&($c['layout']??'full')==='compact'){cmsRenderCompactFaq($block,$id,$class);return;}
    if($block['type']==='hero'):
        $wave = ($GLOBALS['cmsContentPage'] ?? '') === 'home'
            && ($c['image']['src'] ?? '') === 'assets/uploads/2026/11/beautiful-beach-sea-optimiert-dd8f7ab3e491.webp'
            && !defined('CMS_FORCE_PREVIEW');
        ?>
<section id="<?= cmsE($id) ?>" class="hero <?= cmsE($class.cmsHeroClass($c['image_options']??[])) ?>" style="<?= cmsE(cmsSectionStyle($s,false).';'.cmsHeroStyle($c['image_options']??[])) ?>"><?php if ($wave): ?><div class="hero-wave-frame"><?php endif; ?>
<?php cmsHeroImage($c['image'],$c['image_options']??[]); ?>
<?php if ($wave): ?>
<video class="hero-image hero-wave-video" data-hero-wave="assets/images/startseite-meerbewegung-desktop.mp4" data-hero-wave-mobile="assets/images/startseite-meerbewegung-mobil.mp4" muted playsinline preload="none" aria-hidden="true"></video>
</div><?php endif; ?>
<div class="hero-shade"></div><div class="container hero-content" style="<?= cmsE(cmsSectionStyle($s)) ?>"><?php cmsEyebrow($c['eyebrow'],'hero-tag'); ?><?php cmsStyledHeading($c['heading'],'h1'); ?><div class="cms-richtext"><?= $c['body'] ?></div><?php cmsButtons($c['buttons']); ?></div></section>
<?php return;endif;
    if($block['type']==='search'): ?>
<div id="<?= cmsE($id) ?>" class="container trip-search cms-search <?= cmsE($class) ?>" style="<?= cmsE(cmsSectionStyle($s)) ?>"><div class="search-title"><span class="search-icon" aria-hidden="true">⌕</span><div><strong<?= cmsTitleAttributes($s['heading_look']??[]) ?>><?= cmsTitleText($c['heading'],$s['heading_look']??[]) ?></strong><small><?= cmsE($c['body']) ?></small></div></div><form method="get" action="reiseplanen.php"><label>Hinreise ab Deutschland<select name="hinfahrt" required><option value="">Termin wählen</option><?php foreach($outbound as $date): ?><option value="<?= cmsE($date) ?>"><?= cmsE(dateWithWeekday($date)) ?></option><?php endforeach; ?></select></label><label>Rückkunft in Deutschland<select name="rueckkunft" required><option value="">Termin wählen</option><?php foreach($returns as $date): ?><option value="<?= cmsE($date) ?>"><?= cmsE(dateWithWeekday($date)) ?></option><?php endforeach; ?></select></label><?php require_once __DIR__.'/travelers-field.php';renderTravelersField(); ?><button class="btn btn-primary" type="submit"><?= cmsE($c['button_label']) ?></button><?php /* v19: Zustiegsort, Schlummersitze und Verpflegung werden erst auf „Reise planen“ abgefragt. */ ?></form></div>
<?php return;endif;
    if($block['type']==='benefits'): ?>
<section id="<?= cmsE($id) ?>" class="container benefits <?= cmsE($class.(($c['layout']??'strip')==='panel'?' cms-benefits-panel':'')) ?>" style="<?= cmsE(cmsSectionStyle($s)) ?>" aria-label="Ihre Reise im Überblick"><?php foreach($c['items'] as $item): ?><div><span aria-hidden="true"><?php cmsBenefitIcon($item['icon']??'check'); ?></span><strong><?= cmsE($item['heading']) ?></strong><small><?= cmsE($item['body']) ?></small></div><?php endforeach; ?></section>
<?php return;endif;
    if($block['type']==='operator'): ?>
<section id="<?= cmsE($id) ?>" class="container operator-brand <?= cmsE($class) ?>" style="<?= cmsE(cmsSectionStyle($s)) ?>"><div><?php cmsHeading($c); ?></div><?php if($c['url']): ?><a href="<?= cmsE($c['url']) ?>" rel="noopener"><?php cmsImage($c['image']); ?></a><?php else:cmsImage($c['image']);endif; ?></section>
<?php return;endif;
    if($block['type']==='spacer'): ?><div id="<?= cmsE($id) ?>" class="container cms-spacer" style="height:<?= (int)$c['height'] ?>px"><?php if($c['line']): ?><hr><?php endif; ?></div><?php return;endif;
    ?><section id="<?= cmsE($id) ?>" class="<?= cmsE($class) ?>" style="<?= cmsE(cmsSectionStyle($s)) ?>"><div class="container cms-inner"><?php
    switch($block['type']){
    case 'cards':
        ?><div class="section-heading"><div><?php cmsHeading($c); ?></div></div><div class="travel-grid cms-card-grid" style="--cms-columns:<?= (int)$c['columns'] ?>"><?php foreach($c['items'] as $item): ?><article class="travel-card cms-item-scope" style="<?= cmsE(cmsItemStyle($item['design']??[])) ?>"><?php cmsImage($item['image']); ?><div class="travel-card-body"><span class="tag"><?= cmsE($item['eyebrow']) ?></span><?php cmsItemHeading($item['heading'],$item['design']??[]); ?><div class="cms-richtext"><?= $item['body'] ?></div><?php if(trim((string)$item['button_label'])===''&&trim((string)$item['url'])===''):elseif($item['button']):cmsButtons([array_merge(['label'=>$item['button_label'],'url'=>$item['url']?:'#','style'=>'outline','new_tab'=>false],$item['button'])]);else: ?><a class="card-link" href="<?= cmsE($item['url']?:'#') ?>"><?= cmsE($item['button_label']) ?></a><?php endif; ?></div></article><?php endforeach; ?></div><?php if($c['note']): ?><div class="fine cms-richtext"><?= $c['note'] ?></div><?php endif;break;
    case 'feature':
        if($c['section_heading']||$c['section_label']): ?><div class="section-heading"><div><?php if($c['section_label']): ?><span class="kicker"><?= cmsE($c['section_label']) ?></span><?php endif; ?><h2><?= cmsE($c['section_heading']) ?></h2><div class="cms-richtext"><?= $c['section_intro'] ?></div></div></div><?php endif;
        ?><div class="<?= $c['framed']?'accommodation-feature':'split-story' ?> cms-feature cms-image-<?= cmsE($c['image_side']) ?> <?= empty($c['image']['src'])?'cms-feature-text-only':'' ?>"><?php if(($GLOBALS['cmsContentPage']??'')==='warum-goettenmar')goettenmarStoryFigure($c['image']);elseif(!empty($c['image']['caption'])){?><figure class="cms-feature-photo"><?php cmsImage($c['image']); ?><figcaption><?= cmsE($c['image']['caption']) ?></figcaption></figure><?php }else cmsImage($c['image']); ?><div><?php cmsEyebrow($c['eyebrow'],$c['framed']?'tag':'kicker'); ?><?php cmsStyledHeading($c['heading']); ?><div class="cms-richtext"><?= $c['body'] ?></div><?php if($c['items']): ?><ul class="checks"><?php foreach($c['items'] as $item): ?><li><?= cmsE($item['body']) ?></li><?php endforeach; ?></ul><?php endif;cmsButtons($c['buttons']); ?></div></div><?php break;
    case 'promotions':
        $offers=array_column($catalog['promotions'],null,'name');
        ?><div class="section-heading"><div><?php cmsHeading($c); ?></div><a class="btn btn-outline" href="angebote.php"><?= cmsE($c['overview_button']) ?></a></div><div class="deal-grid"><?php foreach($c['cards'] as $card):$offer=$offers[$card['offer_key']]??null;if(!$offer||$card['hidden'])continue;$design=$card['design']; ?><article class="deal-card cms-item-scope" style="<?= cmsE(cmsItemStyle($design)) ?>"><?php cmsImage($card['image']); ?><span class="tag">BUSREISE & APARTMENT</span><div class="deal-number"><?php cmsItemHeading($card['heading']?:$offer['name'],$design); ?></div><p class="deal-description"><?= cmsE($offer['booked']) ?> Nächte bleiben.<br><?= cmsE($offer['paid']) ?> Nächte bezahlen.</p><div class="cms-richtext"><?= $card['body'] ?></div><div class="dates"><?php dateBadges($offer['dates']); ?></div><?php $label=$card['button_label']?:$c['button_label'];if($card['button']):cmsButtons([array_merge(['label'=>$label,'url'=>'angebote.php','style'=>'outline','new_tab'=>false],$card['button'])]);else: ?><a class="link-arrow" href="angebote.php"><?= cmsE($label) ?></a><?php endif; ?></article><?php endforeach; ?></div><div class="family-banner"><div><span class="tag">Familienangebote 2027</span><h3><?= cmsE($c['family_heading']) ?></h3><div class="cms-richtext"><?= $c['family_body'] ?></div></div><a class="btn btn-white" href="angebote.php#kinder"><?= cmsE($c['family_button']) ?></a></div><?php break;
    case 'family':
        require_once __DIR__.'/family-offers.php';$seasons=familyOfferSeasons();$selected=null;foreach($seasons as $season)if($season['id']===$c['season'])$selected=$season;$selected=$selected??$seasons[1];$occupancies=familyOfferOccupancies();$occupancy=$occupancies[(int)$c['occupancy']]??$occupancies[0];$offer=familyOffer($selected,$occupancy);$quote=$offer['result'];
        ?><div class="family-teaser"><div><?php cmsEyebrow($c['eyebrow'],'tag'); ?><?php cmsStyledHeading($c['heading']); ?><div class="cms-richtext"><?= $c['body'] ?></div><a class="btn btn-yellow" href="familienangebote.php"><?= cmsE($c['button_label']) ?></a></div><div class="family-teaser-example"><span><?= cmsE($selected['name'].' · '.$occupancy['title']) ?></span><?php if($quote): ?><strong>ab <?= cmsE(euros($quote['public_total'],2)) ?></strong><small>Gesamtpreis · <?= cmsE($occupancy['type']) ?> · <?= cmsE($quote['details']['nights']) ?> Nächte<br>Busreise <?= cmsE(dateWithWeekday($selected['arrival'])) ?>–<?= cmsE(dateWithWeekday($selected['return'])) ?></small><?php if(!empty($quote['details']['is_fruehbucher'])): ?><small>Mit Frühbucher-Kinderermäßigung bei Buchung bis <?= cmsE(dateDE($quote['details']['fruehbucher_deadline']??'')) ?></small><?php endif; ?><?php else: ?><strong>Ihr Preis am Meer.</strong><small>Aktuelle Reisebeispiele auf unserer Familienangebotsseite.</small><?php endif; ?></div></div><?php break;
    case 'faq':
        $homeFacilities = $block['id'] === 'home-apartment-freedom-v33';
        $facilityHighlight = '';
        $questions = $c['items'];
        if ($homeFacilities) {
            $extraQuestions = [
                'Kann ich Frühstück oder Halbpension dazubuchen?' => '<p>Ja. Sie können Frühstück oder Halbpension im Bistro ChiaraMar für Ihren gesamten Aufenthalt zur Reise hinzufügen. Bezahlt wird vor Ort.</p>',
                'Gibt es ein Kinderbett?' => '<p>Kinderbetten werden kostenlos bereitgestellt. Geben Sie Ihren Wunsch bitte bei der Reiseanfrage an.</p>',
                'Was kann ich bei GoettenMar mit Kindern unternehmen?' => '<p>Bei GoettenMar gibt es eine Minigolfanlage. Der Hauptstrand von Playa de Aro liegt nur wenige Gehminuten von der Anlage entfernt.</p>',
            ];
            $existingQuestions = array_column($questions, 'question');
            foreach ($extraQuestions as $question => $answer) {
                if (!in_array($question, $existingQuestions, true)) $questions[] = ['question' => $question, 'answer' => $answer];
            }
        }
        ?><div class="faq-layout<?= $homeFacilities ? ' home-facilities-layout' : '' ?>"><div><?php cmsHeading($c);cmsButtons($c['buttons']); ?><?php if (!$homeFacilities): ?></div><?php endif; ?><div class="faq">
        <?php foreach ($questions as $item):
            $answer = $item['answer'];
            $photo = '';
            if (in_array($block['id'], ['home-apartment-freedom-v33', 'goettenmar-facilities-v33'], true) && str_contains($answer, '<figure')) {
                $fragment = cmsParseDocument('<div id="facility-answer">'.$answer.'</div>');
                $content = $fragment->getElementById('facility-answer');
                $figure = (new DOMXPath($fragment))->query('.//figure[.//img[contains(@src,"goettenmar-hallenbad.webp") or contains(@src,"goettenmar-minigolf.webp")]]', $content)->item(0);
                if ($figure) {
                    $figure->getElementsByTagName('img')->item(0)->setAttribute('loading', 'lazy');
                    $photo = $fragment->saveHTML($figure);
                    $figure->parentNode->removeChild($figure);
                    $answer = cmsInnerHtml($content);
                }
            }
            if ($homeFacilities && $photo !== '' && str_contains($photo, 'goettenmar-hallenbad.webp')) {
                $facilityHighlight = $photo.'<div class="cms-richtext">'.$answer.'</div>';
                continue;
            }
            $answerClass = str_contains($answer, 'Ihre Wohnungsschlüssel') ? ' travel-practical-note' : '';
            ?><?php if ($photo !== ''): ?><div class="faq-photo-entry"><?= $photo ?><?php endif; ?><details><summary><?= cmsE($item['question']) ?></summary><div class="cms-richtext<?= $answerClass ?>"><?= $answer ?></div></details><?php if ($photo !== ''): ?></div><?php endif; ?><?php
        endforeach;
        ?></div><?php if ($homeFacilities): ?></div><?php if ($facilityHighlight !== ''): ?><div class="faq-photo-entry home-facility-highlight"><?= $facilityHighlight ?></div><?php endif; ?><?php endif; ?></div><?php break;
    case 'gallery':
        cmsHeading($c);?><div class="photo-gallery cms-card-grid" style="--cms-columns:<?= (int)$c['columns'] ?>"><?php foreach($c['items'] as $i=>$item):$img=$item['image'];if(!$img['src'])continue; ?><a href="<?= cmsE($img['src']) ?>" data-gallery="<?= cmsE($id) ?>" data-caption="<?= cmsE($img['caption']?:$img['alt']) ?>"><?php cmsImage($img); ?><span><?= cmsE($img['caption']?:'Bild '.($i+1).' vergrößern') ?></span></a><?php endforeach; ?></div><?php break;
    default:cmsHeading($c);cmsButtons($c['buttons']??[]);break;
    }
    ?></div></section><?php
}
function cmsRenderContent($doc){
    $prior=$GLOBALS['cmsContentPage']??null;$GLOBALS['cmsContentPage']=$doc['id'];
    try{echo '<div class="cms-page" data-cms-page="'.cmsE($doc['id']).'">';$stayChoice=$doc['id']==='home'&&!defined('CMS_FORCE_PREVIEW');foreach($doc['blocks'] as $block){if($doc['id']==='home'&&!defined('CMS_FORCE_PREVIEW')&&($block['type']??'')==='search')continue;$mealSwap=$doc['id']==='home'&&!defined('CMS_FORCE_PREVIEW')&&($block['id']??'')==='home-feature-6';if($mealSwap)ob_start();cmsRenderBlock($block);if($mealSwap)echo str_replace('Bistro ChiaraMar direkt im Ferienzentrum','Bistro ChiaraMar: Frühstück oder Halbpension zubuchbar',ob_get_clean());if($stayChoice&&($block['type']??'')==='hero'){$stayChoice=false;require_once __DIR__.'/hotel.php';stayModeSwitch('');}if($doc['id']==='home'&&!defined('CMS_FORCE_PREVIEW')&&($block['id']??'')==='home-feature-6'){require_once __DIR__.'/hotel.php';echo '<div class="container home-aparthotel-hint">';aparthotelTeaser('Lieber mit Frühstück oder Halbpension?','Im Aparthotel BarbaraMar wohnen Sie im Doppel- oder Einzelzimmer, mit Frühstück oder Halbpension und täglichem Zimmerservice. Busreise inklusive.');echo '</div>';}}echo '</div>';}finally{$GLOBALS['cmsContentPage']=$prior;}
}
function cmsRenderPageDocument($doc){
    global $page,$title,$description,$pageIndexable,$catalog,$orConfig,$orRoot,$outbound,$returns,$sitePrefix,$websiteBase,$canonicalUrl,$isPublished,$siteMode,$scriptFile,$orHas2027;$doc=cmsNormalizeDocument($doc,dirname(__DIR__));$entry=cmsPage($doc['id']);if($entry['kind']==='native'){cmsRenderNativeDocument($doc);return;}$page=$entry['nav'];$title=$doc['seo']['title'];$description=$doc['seo']['description'];$cmsSocialImage=$doc['seo']['image'];$GLOBALS['cmsActiveSeo']=$doc['seo'];$GLOBALS['cmsActiveSeoId']=$doc['id'];
    if(!empty($doc['seo']['noindex'])||defined('CMS_FORCE_PREVIEW')){$pageIndexable=false;header('X-Robots-Tag: noindex, nofollow');}
    if(defined('CMS_PREVIEW_BASE'))$cmsPreviewBase=CMS_PREVIEW_BASE;
    require __DIR__.'/header.php';cmsRenderContent($doc);require __DIR__.'/footer.php';
}

function cmsRenderHomeDocument($doc){cmsRenderPageDocument($doc);}
