(() => {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) return;
  const ease = (node, waitClass, runClass) => {
    node.classList.add(runClass);
    requestAnimationFrame(() => requestAnimationFrame(() => node.classList.remove(waitClass)));
    let timer;
    const done = event => {
      if (event && event.target !== node) return;
      clearTimeout(timer);
      node.classList.remove(runClass);
      node.removeEventListener('transitionend', done);
    };
    node.addEventListener('transitionend', done);
    timer = setTimeout(done, 1400);
  };

  // Bilder, die erst beim Scrollen geladen werden, weich einblenden.
  const softImage = img => {
    if (img.complete || img.classList.contains('img-soft-wait')) return;
    img.classList.add('img-soft-wait');
    const show = () => ease(img, 'img-soft-wait', 'img-soft-run');
    img.addEventListener('load', show, {once: true});
    img.addEventListener('error', () => img.classList.remove('img-soft-wait'), {once: true});
  };
  document.querySelectorAll('img[loading="lazy"]').forEach(softImage);

  const main = document.querySelector('main#inhalt');
  if (!main || !('IntersectionObserver' in window)) return;

  const customEntrance = '[data-builder-entrance]:not([data-builder-entrance="none"]), [class*="cms-effect-"]';
  const sections = [...main.querySelectorAll(':scope > section, :scope > .cms-section, :scope > .cms-page > :is(section, .cms-section)')];
  const targets = new Set();
  for (const section of sections) {
    if (section.matches('.hero, .page-intro, .page-heading, ' + customEntrance) || section.querySelector('h1, form')) continue;
    const groups = section.querySelectorAll(':scope .trip-detail > :not(aside) > :is(img, h2, h3, p, ul, ol), :scope .trip-detail > aside, :scope .trip-detail ~ section');
    if (groups.length) groups.forEach(group => targets.add(group));
    else targets.add(section);
  }
  const show = (target, animate) => {
    observer.unobserve(target);
    if (!target.classList.contains('section-reveal-wait')) return;
    if (animate && !motion.matches) ease(target, 'section-reveal-wait', 'section-reveal-run');
    else target.classList.remove('section-reveal-wait');
  };
  const observer = new IntersectionObserver(entries => {
    for (const { isIntersecting, target, boundingClientRect } of entries) {
      if (isIntersecting) show(target, boundingClientRect.bottom > 0);
    }
  }, {rootMargin: '0px 0px -40px 0px'});

  for (const target of targets) {
    const bounds = target.getBoundingClientRect();
    if (bounds.height > 0 && bounds.top >= window.innerHeight && !target.matches(customEntrance)) {
      target.classList.add('section-reveal-wait');
      observer.observe(target);
    }
  }
  // Sprung per Link, Tastatur oder Drucken: sofort alles zeigen.
  const showAll = () => targets.forEach(target => show(target, false));
  window.addEventListener('beforeprint', showAll);
  window.addEventListener('hashchange', () => { const t = document.querySelector(':target'); targets.forEach(x => { if (x.contains(t)) show(x, false); }); });
  main.addEventListener('focusin', event => targets.forEach(x => { if (x.contains(event.target)) show(x, false); }));
  motion.addEventListener?.('change', () => { if (motion.matches) showAll(); });
})();
