/* Safety For You — progressive enhancement. The site stays fully usable without this file. */
(function () {
  'use strict';
  window.s4uReady = true;
  var doc = document, body = doc.body;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var drawer = window.matchMedia('(max-width: 1199px)');

  /* header shadow */
  var header = $('[data-header]');
  if (header) {
    var onScroll = function () { header.classList.toggle('is-stuck', window.scrollY > 48); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* current page in the menu */
  var path = function (u) { return new URL(u, location.href).pathname.replace(/index\.html$/, '').replace(/\/?$/, '/'); };
  $$('.menu a').forEach(function (a) {
    if (new URL(a.href, location.href).origin !== location.origin || path(a.href) !== path(location.href)) return;
    a.setAttribute('aria-current', 'page');
    var li = a.closest('li');
    li.classList.add('current-menu-item');
    var parent = li.parentElement.closest('li');
    if (parent) parent.classList.add('current-menu-ancestor');
  });

  /* mobile drawer */
  var burger = $('[data-burger]'), nav = $('#s4u-nav');
  var setNav = function (open) {
    nav.classList.toggle('is-open', open);
    body.classList.toggle('nav-open', open);
    burger.setAttribute('aria-expanded', String(open));
    $$('main, .site-footer, .topbar, .brand').forEach(function (el) { el.inert = open; });
    if (open) setTimeout(function () { var f = $('a', nav); if (f) f.focus(); }, 80);
  };
  if (burger && nav) {
    burger.addEventListener('click', function () { setNav(burger.getAttribute('aria-expanded') !== 'true'); });
    header.addEventListener('click', function (e) {
      /* the dimmed backdrop is a pseudo element of the header */
      if (e.target === header && nav.classList.contains('is-open')) setNav(false);
    });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setNav(false); });
    drawer.addEventListener('change', function () { setNav(false); });
  }

  /* sub menus */
  var closeSubs = function (except) {
    $$('.menu li.is-open').forEach(function (li) {
      if (li === except) return;
      li.classList.remove('is-open');
      var b = $('.sub-toggle', li);
      if (b) b.setAttribute('aria-expanded', 'false');
    });
  };
  $$('.menu .menu-item-has-children').forEach(function (li) {
    var b = $('.sub-toggle', li);
    if (!b) { /* menus managed in wp-admin come without a toggle button */
      b = doc.createElement('button');
      b.type = 'button'; b.className = 'sub-toggle'; b.innerHTML = '<span></span>';
      b.setAttribute('aria-label', 'Sous-menu ' + $('a', li).textContent.trim());
      b.setAttribute('aria-expanded', 'false');
      li.insertBefore(b, $('.sub-menu', li));
    }
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = !li.classList.contains('is-open');
      closeSubs(li);
      li.classList.toggle('is-open', open);
      li.classList.toggle('is-closed', !open);
      b.setAttribute('aria-expanded', String(open));
    });
    li.addEventListener('mouseleave', function () { li.classList.remove('is-closed'); });
  });
  doc.addEventListener('click', function (e) { if (!e.target.closest('.menu')) closeSubs(); });
  doc.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var open = $('.menu li.is-open, .menu li:focus-within.menu-item-has-children');
    if (nav && nav.classList.contains('is-open')) { setNav(false); burger.focus(); return; }
    if (open) { open.classList.remove('is-open'); open.classList.add('is-closed'); var b = $('.sub-toggle', open); b.setAttribute('aria-expanded', 'false'); b.focus(); }
  });

  /* hero video: only when motion and data budget allow it */
  var video = $('[data-hero-video]'), toggle = $('[data-video-toggle]');
  var saveData = navigator.connection && navigator.connection.saveData;
  if (video && toggle && !reduced.matches && !saveData) {
    var start = function () {
      video.src = window.innerWidth < 760 ? video.dataset.srcSmall : video.dataset.src;
      video.addEventListener('playing', function () { video.classList.add('is-playing'); toggle.hidden = false; }, { once: true });
      var p = video.play();
      if (p) p.catch(function () { /* autoplay refused: the poster stays */ });
    };
    if (doc.readyState === 'complete') start(); else window.addEventListener('load', start);
    toggle.addEventListener('click', function () {
      var pause = !video.paused;
      if (pause) video.pause(); else video.play();
      toggle.setAttribute('aria-pressed', String(pause));
      toggle.setAttribute('aria-label', pause ? 'Lire la vidéo' : 'Mettre la vidéo en pause');
    });
  }

  /* site plan: missions and watch points light up together (scroll control lives in motion.js) */
  var perimeter = $('[data-perimeter]');
  if (perimeter) {
    var list = $$('[data-mission]', perimeter), points = $$('[data-point]', perimeter);
    var activate = function (i) {
      list.forEach(function (li, n) { li.classList.toggle('is-active', n === i); });
      points.forEach(function (g) { g.classList.toggle('is-active', +g.dataset.point === i + 1); });
    };
    list.forEach(function (li, i) {
      ['mouseenter', 'focus', 'click'].forEach(function (ev) { li.addEventListener(ev, function () { activate(i); }); });
    });
    activate(0);
    window.s4uPlan = { activate: activate };
  }

  /* small screens: bring the current service into view in the switcher */
  var here = $('.switch a[aria-current]');
  if (here) { var strip = here.closest('ul'); strip.scrollLeft = here.parentElement.offsetLeft - (strip.clientWidth - here.offsetWidth) / 2 - strip.offsetLeft; }

  /* logo strip: tap to pause */
  $$('[data-marquee]').forEach(function (m) { m.addEventListener('click', function () { m.classList.toggle('is-paused'); }); });

  /* testimonials carousel: arrows, auto-advance (paused on hover, focus or reduced motion) */
  $$('[data-carousel]').forEach(function (c) {
    var track = $('.carousel__track', c), prev = $('[data-prev]', c), next = $('[data-next]', c);
    if (!track) return;
    var step = function () { var card = track.firstElementChild; return card ? card.offsetWidth + parseFloat(getComputedStyle(track).columnGap || 0) : track.clientWidth; };
    var atEnd = function () { return track.scrollLeft + track.clientWidth >= track.scrollWidth - 4; };
    var update = function () { prev.disabled = track.scrollLeft <= 4; next.disabled = atEnd(); };
    prev.addEventListener('click', function () { track.scrollBy({ left: -step() }); });
    next.addEventListener('click', function () { track.scrollBy({ left: step() }); });
    track.addEventListener('scroll', function () { window.requestAnimationFrame(update); }, { passive: true });
    window.addEventListener('resize', update);
    update();
    var hold = false;
    ['mouseenter', 'focusin', 'touchstart'].forEach(function (e) { c.addEventListener(e, function () { hold = true; }, { passive: true }); });
    ['mouseleave', 'focusout'].forEach(function (e) { c.addEventListener(e, function () { hold = false; }); });
    setInterval(function () {
      if (hold || reduced.matches || doc.hidden) return;
      var r = track.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      track.scrollTo({ left: atEnd() ? 0 : track.scrollLeft + step() });
    }, 5000);
  });

  /* Google Analytics events: calls, WhatsApp, e-mail, quote / appointment buttons, reviews, forms.
     Works with GA4 (gtag) or Tag Manager (dataLayer); does nothing when neither is installed. */
  var track = function (name, params) {
    params = params || {};
    params.page_path = location.pathname;
    if (typeof window.gtag === 'function') window.gtag('event', name, Object.assign({ transport_type: 'beacon' }, params));
    else if (Array.isArray(window.dataLayer)) window.dataLayer.push(Object.assign({ event: name }, params));
  };
  var zone = function (a) {
    if (a.closest('.dock')) return 'barre_mobile';
    if (a.closest('.topbar, .nav__foot')) return 'en_tete';
    if (a.closest('.site-header')) return 'menu';
    if (a.closest('.site-footer')) return 'pied_de_page';
    return 'contenu';
  };
  doc.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href'), where = zone(a);
    if (a.dataset.track) track(a.dataset.track, { link_zone: where });
    else if (/^tel:/i.test(href)) track('clic_telephone', { phone_number: href.slice(4), link_zone: where });
    else if (/wa\.me|whatsapp/i.test(href)) track('clic_whatsapp', { link_zone: where });
    else if (/^mailto:/i.test(href)) track('clic_email', { link_zone: where });
    else if (/writereview/.test(href)) track('avis_google_laisser', { link_zone: where });
    else if (/\/devis\/?$/.test(href)) track('clic_devis', { link_zone: where });
    else if (/\/rdv\/?$/.test(href)) track('clic_rendez_vous', { link_zone: where });
  });
  doc.addEventListener('submit', function (e) {
    var f = e.target, kind = (f.querySelector('[name="s4u_form"], [name="form"]') || {}).value || f.getAttribute('data-form') || 'formulaire';
    track('envoi_formulaire', { form_name: kind });
  });
})();
