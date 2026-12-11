<?php
require_once __DIR__.'/auth.php';requireAdminAuth();header('X-Robots-Tag: noindex, nofollow');header('Cache-Control: no-store');
?><!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Verwaltung – Webbaukasten</title><link rel="stylesheet" href="pages_assets/admin.css"><style>.wb-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;margin-top:20px}.wb-grid a{display:block;padding:20px;border:1px solid #d8e0e8;border-radius:14px;background:#fff;text-decoration:none;color:#0f2940}.wb-grid strong{display:block;font-size:1.1rem;margin-bottom:6px}</style></head><body class="setup-body"><main class="setup-card" style="max-width:900px"><span class="eyebrow">Webbaukasten · Verwaltung</span><h1>Was möchten Sie tun?</h1>
<div class="wb-grid">
<a href="pages.php"><strong>Seiten bearbeiten</strong>Texte, Bilder und Abschnitte ändern, neue Seiten anlegen.</a>
<a href="pages_design.php"><strong>Navigation &amp; Design</strong>Menü, Farben, Schriften, Fußzeile und Logo.</a>
<a href="pages_seo.php"><strong>Google &amp; Adressen</strong>Suchmaschinen-Angaben und Weiterleitungen.</a>
<a href="pages_website.php"><strong>Website-Einstellungen</strong>Adresse eintragen und Website für Google freigeben.</a>
<a href="pages_guests.php"><strong>Gästestimmen</strong>Eingesandte Stimmen prüfen und freigeben.</a>
<a href="../../" target="_blank" rel="noopener"><strong>Website ansehen</strong>Öffnet die Website in einem neuen Fenster.</a>
<a href="logout.php"><strong>Abmelden</strong>Verwaltung schließen.</a>
</div></main></body></html>
