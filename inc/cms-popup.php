<?php

function cmsPopupSchema($intro, $image, $buttons) {
    return [
        'label' => 'Popup · Hinweis oder Angebot',
        'fields' => array_merge($intro, [
            cmsField('brand_image', 'Logo über dem Text', 'image'),
            $image,
            cmsField('image_fit', 'Bilddarstellung', 'select', ['options'=>['cover'=>'Bildfläche ausfüllen', 'contain'=>'Foto vollständig zeigen']]),
            cmsField('image_position', 'Bildposition am Desktop', 'select', [
                'options' => ['top'=>'Oben', 'left'=>'Links', 'right'=>'Rechts'],
            ]),
            cmsField('design', 'Farben, Schrift, Abstände und Ecken', 'item_design'),
            cmsField('width_px', 'Maximale Breite in Pixeln', 'number', ['min'=>320, 'max'=>1000, 'default'=>640]),
            cmsField('position', 'Position auf dem Bildschirm', 'select', [
                'options' => ['center'=>'Mitte', 'bottom'=>'Unten'],
            ]),
            cmsField('animation','Öffnungsanimation','select',['options'=>['none'=>'Keine','fade'=>'Sanft erscheinen','left'=>'Von links einfliegen','right'=>'Von rechts einfliegen','up'=>'Von unten einfliegen','down'=>'Von oben einfliegen','zoom'=>'Einzoomen']]),
            cmsField('animation_ms','Animationsdauer · Millisekunden','number',['min'=>200,'max'=>4000,'default'=>650]),
            cmsField('animation_distance','Flugstrecke · px','number',['min'=>20,'max'=>300,'default'=>80]),
            cmsField('animation_easing','Bewegungsverlauf','select',['options'=>['ease-out'=>'Weich auslaufen','ease-in-out'=>'Sanft beginnen und enden','linear'=>'Gleichmäßig']]),
            cmsField('backdrop_color','Farbe hinter dem Popup','color'),
            cmsField('backdrop_blur','Hintergrund weichzeichnen · px','number',['min'=>0,'max'=>16,'default'=>0]),
            cmsField('backdrop', 'Hintergrund abdunkeln · Prozent', 'number', ['min'=>0, 'max'=>85, 'default'=>48]),
            cmsField('trigger', 'Wann öffnet sich das Popup?', 'select', [
                'options' => ['manual'=>'Nach Klick auf den Öffnen-Button', 'auto'=>'Automatisch nach der Wartezeit'],
            ]),
            cmsField('delay_seconds', 'Wartezeit bei automatischer Anzeige · Sekunden', 'number', ['min'=>0, 'max'=>90, 'default'=>6]),
            cmsField('show_trigger', 'Bei automatischer Anzeige zusätzlich einen Öffnen-Button anbieten', 'boolean'),
            cmsField('trigger_label', 'Text des Öffnen-Buttons'),
            cmsField('close_label', 'Text des Schließen-Buttons'),
            cmsField('valid_from', 'Anzeigen ab (optional)', 'date'),
            cmsField('valid_to', 'Anzeigen bis einschließlich (optional)', 'date'),
            $buttons,
        ]),
    ];
}

function cmsRenderPopup($block, $id) {
    $content = $block['content'];
    $preview = defined('CMS_FORCE_PREVIEW');
    $today = (new DateTimeImmutable('now', new DateTimeZone('Europe/Berlin')))->format('Y-m-d');
    $scheduled = (!$content['valid_from'] || $today >= $content['valid_from'])
        && (!$content['valid_to'] || $today <= $content['valid_to']);
    if (!$preview && !$scheduled) {
        return;
    }

    $automatic = $content['trigger'] === 'auto';
    $showTrigger = $preview || !$automatic || $content['show_trigger'];
    $heading = trim($content['heading']) ?: 'Hinweis';
    $style = cmsItemStyle($content['design'])
        . ';--popup-width:'.(int)$content['width_px'].'px'
        . ';--popup-backdrop:'.((int)$content['backdrop'] / 100);
    $backdrop=$content['backdrop_color']?:'#071828';
    $style.=';--popup-duration:'.(int)$content['animation_ms'].'ms;--popup-distance:'.(int)$content['animation_distance'].'px;--popup-easing:'.$content['animation_easing'].';--popup-backdrop-blur:'.(int)$content['backdrop_blur'].'px;--popup-backdrop-rgb:'.implode(',',[hexdec(substr($backdrop,1,2)),hexdec(substr($backdrop,3,2)),hexdec(substr($backdrop,5,2))]);
    $devices = array_intersect_key($block['settings'], array_flip(['show_desktop','show_tablet','show_mobile']));
    $layout = $content['image']['src'] ? $content['image_position'] : 'text';
    ?>
    <div id="<?= cmsE($id) ?>" class="cms-popup<?= cmsE(cmsAppearanceClass($devices)) ?>" data-cms-popup>
        <?php if ($showTrigger): ?>
            <div class="container cms-popup-trigger">
                <button type="button" class="btn btn-outline" data-popup-open aria-haspopup="dialog"
                        aria-controls="<?= cmsE($id) ?>-dialog" hidden>
                    <?= cmsE($preview ? 'Popup in der Vorschau öffnen' : (trim($content['trigger_label']) ?: 'Hinweis ansehen')) ?>
                </button>
                <?php if ($preview && !$scheduled): ?>
                    <p class="fine">Dieses Popup liegt derzeit außerhalb seines Anzeigezeitraums.</p>
                <?php endif; ?>
            </div>
        <?php endif; ?>
        <dialog id="<?= cmsE($id) ?>-dialog"
                class="cms-popup-dialog cms-item-scope cms-popup-<?= cmsE($content['position']) ?>"
                data-popup-animation="<?= cmsE($content['animation']) ?>" aria-labelledby="<?= cmsE($id) ?>-title" style="<?= cmsE($style) ?>"
                <?php if (!$preview && $automatic): ?> data-popup-preference="<?= cmsE(($GLOBALS['cmsContentPage'] ?? 'page').':'.$id) ?>"<?php endif; ?>
                <?php if (!$preview && $automatic): ?> data-popup-delay="<?= (int)$content['delay_seconds'] ?>"<?php endif; ?>>
            <div class="cms-popup-inner cms-popup-layout-<?= cmsE($layout) ?><?= ($content['image_fit']??'cover')==='contain'?' cms-popup-photo-contain':'' ?>">
                <?php if ($content['image']['src']): ?>
                    <figure class="cms-popup-image">
                        <?php cmsImage($content['image']); ?>
                        <?php if ($content['image']['caption']): ?>
                            <figcaption><?= cmsE($content['image']['caption']) ?></figcaption>
                        <?php endif; ?>
                    </figure>
                <?php endif; ?>
                <div class="cms-popup-content">
                    <form method="dialog" class="cms-popup-dismiss">
                        <button type="submit" class="btn btn-outline" autofocus><?= cmsE(trim($content['close_label']) ?: 'Schließen') ?></button>
                    </form>
                    <?php if(!empty($content['brand_image']['src']))cmsImage($content['brand_image'],'cms-popup-logo'); ?>
                    <?php if ($content['eyebrow']): ?><span class="kicker"><?= cmsE($content['eyebrow']) ?></span><?php endif; ?>
                    <h2 id="<?= cmsE($id) ?>-title"><?= cmsE($heading) ?></h2>
                    <div class="cms-richtext"><?= $content['body'] ?></div>
                    <?php cmsButtons($content['buttons']); ?>
                    <?php if ($automatic || $preview): ?>
                        <label class="cms-popup-preference"><input type="checkbox" data-popup-remember>
                            <span>Nicht mehr anzeigen</span>
                        </label>
                    <?php endif; ?>
                </div>
            </div>
        </dialog>
    </div>
    <?php
}
