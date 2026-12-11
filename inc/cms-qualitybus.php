<?php

function cmsRenderQualityBus($content, $compact = false) {
    // Snapshot of the public QualityBus widget, checked on 03.11.2026.
    ?>
    <div class="qualitybus-widget<?= $compact ? ' qualitybus-widget--compact' : '' ?>" data-qualitybus-widget aria-label="Bewertungen auf QualityBus">
        <span class="qualitybus-brand">QualityBus</span>
        <strong class="qualitybus-score">4,19 <small>von 5</small></strong>
        <span>67 Bewertungen · 84 % Weiterempfehlung</span>
        <small>Anton Götten GmbH · Stand 03.11.2026</small>
        <a class="inline-link" href="https://www.qualitybus.de/anton-goetten-gmbh/" target="_blank"
           rel="noopener noreferrer"><?= cmsE(($content['link_label'] ?? '') ?: 'Bewertungen auf QualityBus lesen') ?></a>
    </div>
    <?php
}
