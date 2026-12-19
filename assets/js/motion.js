/*
 * Safety For You — scroll choreography (GSAP 3.13 + ScrollTrigger + SplitText).
 * Everything is decoration on top of a complete page: without these files, or with
 * "reduce motion" switched on, all content is simply there.
 */
(function () {
  'use strict';
  var root = document.documentElement;
  if (!window.gsap || !window.ScrollTrigger) { root.classList.remove('motion'); return; }
  gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(SplitText);
  gsap.defaults({ ease: 'power3.out', duration: 0.9 });
  ScrollTrigger.config({ ignoreMobileResize: true });
  window.s4uMotion = true;

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return gsap.utils.toArray((c || document).querySelectorAll(s)); };
  /* height of the sticky bar that stays on screen */
  var barHeight = function () { var n = $('.navbar'); return n ? n.offsetHeight : 0; };
  var fromTop = function (extra) { return function () { return 'top top+=' + (barHeight() + (extra || 0)); }; };

  /* wrap each word in a span without changing the text */
  var wrapWords = function (el) {
    if (el.s4uWords) return el.s4uWords;
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [], words = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      if (!node.nodeValue.trim()) return;
      var frag = document.createDocumentFragment();
      node.nodeValue.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (!part.trim()) { frag.appendChild(document.createTextNode(part)); return; }
        var s = document.createElement('span');
        s.className = 'w'; s.textContent = part;
        frag.appendChild(s); words.push(s);
      });
      node.parentNode.replaceChild(frag, node);
    });
    el.s4uWords = words;
    return words;
  };

  var mm = gsap.matchMedia();
  mm.add({
    motion: '(prefers-reduced-motion: no-preference)',
    reduce: '(prefers-reduced-motion: reduce)',
    wide: '(min-width: 1001px)',
    tall: '(min-height: 690px)'
  }, function (ctx) {
    var c = ctx.conditions;
    if (!c.motion) { root.classList.remove('motion'); return; }
    root.classList.add('motion');
    var stage = c.wide && c.tall; /* enough room to pin and stack */
    var cleanups = [];
    var listen = function (el, ev, fn) { el.addEventListener(ev, fn); cleanups.push(function () { el.removeEventListener(ev, fn); }); };
    var live = function (el, name) { el.classList.add(name); cleanups.push(function () { el.classList.remove(name); }); };

    /* ---------- reading progress ---------- */
    gsap.fromTo('.progress', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });

    /* ---------- heroes: depth while leaving ---------- */
    $$('.hero, .phero').forEach(function (hero) {
      var media = $('.hero__media, .phero__img', hero);
      var radar = $('.radar', hero);
      var st = { trigger: hero, start: fromTop(), end: 'bottom top+=80', scrub: true, invalidateOnRefresh: true };
      if (media) gsap.fromTo(media,{ yPercent: 0, scale: 1 }, { yPercent: 16, scale: 1.08, ease: 'none', scrollTrigger: st });
      if (radar) gsap.to(radar, { yPercent: 28, rotation: 50, ease: 'none', scrollTrigger: st });
      if (c.wide) {
        var copy = $('.hero__copy, .phero__inner', hero), side = $('.dispatch', hero);
        if (copy) gsap.to(copy, { y: -50, autoAlpha: 0.2, ease: 'none', scrollTrigger: st });
        if (side) gsap.to(side, { y: -130, ease: 'none', scrollTrigger: st });
      }
    });

    /* ---------- home: services rail ---------- */
    var rail = $('[data-rail]');
    if (rail && stage) {
      live(rail, 'is-rail');
      var view = $('.rail__viewport', rail), track = $('[data-rail-track]', rail), bar = $('.rail__progress span', rail);
      var distance = function () { return Math.max(0, track.scrollWidth - view.clientWidth); };
      var run = gsap.to(track, {
        x: function () { return -distance(); }, ease: 'none',
        scrollTrigger: {
          trigger: $('.rail__stage', rail), start: fromTop(), end: function () { return '+=' + distance(); },
          pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1,
          onUpdate: function (self) { gsap.set(bar, { scaleX: self.progress }); }
        }
      });
      $$('.svc', track).forEach(function (card) {
        gsap.fromTo($('.svc__media img', card), { xPercent: -6, scale: 1.14 }, {
          xPercent: 6, scale: 1.14, ease: 'none',
          scrollTrigger: { trigger: card, containerAnimation: run, start: 'left right', end: 'right left', scrub: true }
        });
        gsap.from($('.svc__body', card), {
          y: 46, autoAlpha: 0.15,
          scrollTrigger: { trigger: card, containerAnimation: run, start: 'left 92%', toggleActions: 'play none none reverse' }
        });
      });
      /* keyboard users: bring the focused card on screen */
      listen(track, 'focusin', function (e) {
        var card = e.target.closest('.svc'), st = run.scrollTrigger;
        if (!card || !st) return;
        var x = Math.min(distance(), Math.max(0, card.offsetLeft - (view.clientWidth - card.offsetWidth) / 2));
        view.scrollLeft = 0;
        window.scrollTo({ top: st.start + x, behavior: 'instant' });
      });
      cleanups.push(function () { gsap.set(track, { clearProps: 'transform' }); });
    }

    /* ---------- home: offers rise out of the dark panel ---------- */
    var panel = $('.offers__panel');
    if (panel) {
      gsap.fromTo(panel, { scale: c.wide ? 0.9 : 0.96, borderRadius: 72 }, { scale: 1, borderRadius: 32, ease: 'none',
        scrollTrigger: { trigger: panel, start: 'top bottom', end: 'top 25%', scrub: 0.4 } });
      gsap.fromTo('.offers__bg', { yPercent: -12, scale: 1.25 }, { yPercent: 12, scale: 1.25, ease: 'none',
        scrollTrigger: { trigger: panel, start: 'top bottom', end: 'bottom top', scrub: true } });
      var plans = $$('.plan', panel);
      if (c.wide) {
        gsap.from(plans, {
          y: 170, rotation: function (i) { return (i - 1) * 7; }, autoAlpha: 0, stagger: 0.12, ease: 'power2.out',
          scrollTrigger: { trigger: $('.plans', panel), start: 'top 95%', end: 'top 38%', scrub: 0.5 },
          clearProps: 'rotate,translate,scale'
        });
      } else {
        plans.forEach(function (p) {
          gsap.from(p, { y: 60, autoAlpha: 0, scrollTrigger: { trigger: p, start: 'top 90%', once: true } });
        });
      }
    }

    /* ---------- home: the site plan follows the patrol ---------- */
    var perimeter = $('[data-perimeter]');
    if (perimeter) {
      var band = perimeter.closest('.section'), route = $('.plan__route', perimeter), trail = $('.plan__trail', perimeter);
      var guard = $('.plan__guard', perimeter), items = $$('[data-mission]', perimeter);
      var length = route.getTotalLength();
      /* watch point n sits at (n - 0.5) / 5 of the route: the guard reaches it mid-mission */
      var walk = function (progress) {
        var pt = route.getPointAtLength((progress % 1) * length);
        guard.setAttribute('transform', 'translate(' + pt.x + ' ' + pt.y + ')');
        trail.style.strokeDashoffset = length * (1 - progress);
      };
      trail.style.strokeDasharray = length;
      walk(0);
      cleanups.push(function () { trail.style.strokeDasharray = ''; trail.style.strokeDashoffset = ''; });
      if (stage) {
        live(band, 'is-pinned');
        var last = -1;
        ScrollTrigger.create({
          trigger: band, start: fromTop(), end: function () { return '+=' + Math.round(window.innerHeight * 1.8); },
          pin: true, scrub: true, invalidateOnRefresh: true, anticipatePin: 1,
          onUpdate: function (self) {
            walk(self.progress);
            var i = Math.min(items.length - 1, Math.floor(self.progress * items.length));
            if (i !== last && window.s4uPlan) { last = i; window.s4uPlan.activate(i); }
          }
        });
      } else {
        ScrollTrigger.create({ trigger: band, start: 'top 75%', end: 'bottom 40%', scrub: true,
          onUpdate: function (self) { walk(self.progress); } });
        items.forEach(function (li, i) {
          ScrollTrigger.create({ trigger: li, start: 'top 68%', end: 'bottom 68%',
            onToggle: function (self) { if (self.isActive && window.s4uPlan) window.s4uPlan.activate(i); } });
        });
      }
      gsap.from($$('.plan__trees circle, .plan__build, .plan__gate', perimeter), {
        scale: 0, transformOrigin: '50% 50%', stagger: 0.06, ease: 'back.out(1.6)',
        scrollTrigger: { trigger: band, start: 'top 70%', once: true }
      });
    }

    /* ---------- home: photo chapters ---------- */
    var chapters = $('[data-chapters]');
    if (chapters && c.wide) {
      live(chapters, 'is-live');
      var shots = $$('.chapters__stage figure', chapters), parts = $$('.chapter', chapters), fill = $('.chapters__bar span', chapters);
      var show = function (n) {
        shots.forEach(function (f, i) { f.classList.toggle('is-on', i === n); f.classList.toggle('is-past', i < n); });
        parts.forEach(function (p, i) { p.classList.toggle('is-on', i === n); });
      };
      show(0);
      parts.forEach(function (part, i) {
        ScrollTrigger.create({ trigger: part, start: 'top 55%', end: 'bottom 55%',
          onToggle: function (self) { if (self.isActive) show(i); } });
      });
      gsap.fromTo(fill, { scaleX: 0 }, { scaleX: 1, ease: 'none',
        scrollTrigger: { trigger: $('.chapters__list', chapters), start: 'top 55%', end: 'bottom 55%', scrub: true } });
      cleanups.push(function () { shots.concat(parts).forEach(function (e) { e.classList.remove('is-on', 'is-past'); }); });
    }

    /* ---------- long copy as a marked route ---------- */
    $$('[data-steps]').forEach(function (list) {
      gsap.fromTo($('.steps__line span', list), { scaleY: 0 }, { scaleY: 1, ease: 'none',
        scrollTrigger: { trigger: list, start: 'top 62%', end: 'bottom 62%', scrub: 0.3 } });
      $$('.step', list).forEach(function (step) {
        ScrollTrigger.create({ trigger: step, start: 'top 62%',
          onEnter: function () { step.classList.add('is-reached'); },
          onLeaveBack: function () { step.classList.remove('is-reached'); } });
      });
    });

    /* ---------- statements that light up as they are read ---------- */
    $$('[data-words]').forEach(function (el) {
      var words = wrapWords(el);
      gsap.fromTo(words, { opacity: 0.16 }, { opacity: 1, ease: 'none', stagger: 0.1,
        scrollTrigger: { trigger: el, start: 'top 85%', end: 'bottom 62%', scrub: 0.4 } });
    });

    /* ---------- values: the icons draw themselves ---------- */
    $$('.values').forEach(function (list) {
      var tl = gsap.timeline({ scrollTrigger: { trigger: list, start: 'top 82%', once: true } });
      tl.from($$('.value__art', list), { scale: 0.2, rotation: -90, stagger: 0.12, duration: 1, ease: 'back.out(1.5)' }, 0.15);
      $$('.value__art svg', list).forEach(function (svg, i) {
        $$('path, circle, rect, ellipse', svg).forEach(function (shape) {
          var len = shape.getTotalLength ? shape.getTotalLength() : 0;
          if (len < 2) return;
          tl.fromTo(shape, { strokeDasharray: len, strokeDashoffset: len },
            { strokeDashoffset: 0, duration: 1.3, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset' }, 0.35 + i * 0.12);
        });
      });
    });

    /* ---------- figures: gauges fill, numbers count up to the exact original ---------- */
    $$('.stat').forEach(function (stat) {
      var number = $('[data-count]', stat), arc = $('.stat__arc', stat);
      var trigger = { trigger: stat, start: 'top 85%', once: true };
      var m = number.textContent.trim().match(/^(\D*)(\d+)(\D*)$/);
      if (arc && !stat.classList.contains('stat--dial')) {
        gsap.fromTo(arc, { strokeDashoffset: 100 }, { strokeDashoffset: 100 - +m[2], duration: 1.8, ease: 'power2.out', scrollTrigger: trigger });
      } else if (arc) {
        gsap.from($('.stat__ring', stat), { rotation: -270, transformOrigin: '50% 50%', duration: 1.8, scrollTrigger: trigger });
      }
      if (!m) return;
      var done = number.textContent, v = { n: 0 };
      number.setAttribute('aria-label', done);
      gsap.to(v, { n: +m[2], duration: 1.8, ease: 'power2.out', scrollTrigger: trigger,
        onStart: function () { number.textContent = m[1] + '0' + m[3]; },
        onUpdate: function () { number.textContent = m[1] + Math.round(v.n) + m[3]; },
        onComplete: function () { number.textContent = done; } });
      cleanups.push(function () { number.textContent = done; });
    });

    /* ---------- testimonials ---------- */
    var quotes = $$('.quote:not([data-carousel] .quote)'); /* the carousel scrolls sideways: no parallax */
    if (quotes.length && c.wide) {
      quotes.forEach(function (q, i) {
        gsap.fromTo(q, { y: [90, 190, 130][i % 3] }, { y: [0, -30, 0][i % 3], ease: 'none',
          scrollTrigger: { trigger: '.quotes', start: 'top bottom', end: 'center 45%', scrub: 0.6 } });
      });
    }

    /* ---------- raison d'être ---------- */
    var reason = $('.reason__panel');
    if (reason) {
      gsap.fromTo($('.reason__bg', reason), { yPercent: -10, scale: 1.24 }, { yPercent: 10, scale: 1.08, ease: 'none',
        scrollTrigger: { trigger: reason, start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.from($('h2', reason), { xPercent: -18, autoAlpha: 0, duration: 1.1, scrollTrigger: { trigger: reason, start: 'top 70%', once: true } });
    }

    /* ---------- logo strips: two directions, faster while scrolling ---------- */
    $$('[data-marquee]').forEach(function (strip) {
      live(strip, 'is-driven');
      var tweens = $$('.marquee__track', strip).map(function (t, i) {
        return gsap.fromTo(t, { xPercent: i ? -50 : 0 }, { xPercent: i ? 0 : -50, duration: 48, ease: 'none', repeat: -1 });
      });
      var held = false, speed = function (v) { tweens.forEach(function (t) { t.timeScale(v); }); };
      var settle = gsap.delayedCall(0.2, function () { if (!held) gsap.to(tweens, { timeScale: 1, duration: 0.9, overwrite: true }); }).pause();
      ScrollTrigger.create({ trigger: strip, start: 'top bottom', end: 'bottom top',
        onUpdate: function (self) {
          if (held) return;
          gsap.killTweensOf(tweens, 'timeScale');
          speed(1 + Math.min(Math.abs(self.getVelocity()) / 260, 6));
          settle.restart(true);
        },
        onToggle: function (self) { tweens.forEach(function (t) { t.paused(!self.isActive || held); }); } });
      var hold = function (on) { held = on; tweens.forEach(function (t) { t.paused(on); }); };
      listen(strip, 'mouseenter', function () { hold(true); });
      listen(strip, 'mouseleave', function () { hold(strip.classList.contains('is-paused')); });
      listen(strip, 'click', function () { hold(strip.classList.contains('is-paused')); });
    });

    /* ---------- strengths: stacked cards ---------- */
    var stack = $('[data-stack]');
    if (stack && stage) {
      live(stack, 'is-live');
      var cards = $$('.atout', stack);
      cards.forEach(function (card, i) {
        card.style.setProperty('--i', i);
        var next = cards[i + 1];
        if (!next) return;
        gsap.fromTo(card, { scale: 1, filter: 'brightness(1)' }, { scale: 1 - (cards.length - i - 1) * 0.012 - 0.02, filter: 'brightness(0.93)', transformOrigin: '50% 0%', ease: 'none',
          scrollTrigger: { trigger: next, start: 'top bottom', end: function () { return 'top top+=' + (barHeight() + 18 + (i + 1) * 14); }, scrub: true, invalidateOnRefresh: true } });
      });
      cleanups.push(function () { gsap.set(cards, { clearProps: 'transform,filter' }); });
    }

    /* ---------- photographs drift inside their frames ---------- */
    $$('.frame:not(.frame--cutout) .frame__img img, .tile img').forEach(function (img) {
      gsap.fromTo(img, { yPercent: -6, scale: 1.16 }, { yPercent: 6, scale: 1.16, ease: 'none',
        scrollTrigger: { trigger: img.closest('.frame, .tile'), start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    $$('.intro__b').forEach(function (el) {
      gsap.fromTo(el, { y: 90 }, { y: -50, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
    });

    /* ---------- footer signature slides across ---------- */
    gsap.fromTo('.footer__mark', { xPercent: 28 }, { xPercent: 0, ease: 'none',
      scrollTrigger: { trigger: '.site-footer', start: 'top bottom', end: 'bottom bottom', scrub: 0.5 } });

    /* ---------- general entrances ---------- */
    var pending = $$('[data-reveal]:not(.is-in)');
    if (pending.length) gsap.set(pending, { y: 38 });
    ScrollTrigger.batch(pending, {
      start: 'top 92%', once: true,
      onEnter: function (els) {
        gsap.to(els, { opacity: 1, y: 0, stagger: 0.09, overwrite: 'auto',
          onComplete: function () {
            els.forEach(function (el) { el.classList.add('is-in'); });
            /* hand transforms back to CSS so hover effects keep working */
            gsap.set(els, { clearProps: 'opacity,transform,translate,rotate,scale' });
          } });
      }
    });

    /* ---------- headlines rise line by line ---------- */
    var alive = true;
    cleanups.push(function () { alive = false; });
    var fonts = document.fonts ? document.fonts.ready : Promise.resolve();
    fonts.then(function () {
      if (!alive) return;
      if (window.SplitText) {
        ctx.add(function () {
          $$('.head__title, .split__body > h2, .metier__text h2, .closing h2').forEach(function (title) {
            var split = new SplitText(title, { type: 'lines', mask: 'lines', linesClass: 'ln' });
            gsap.from(split.lines, { yPercent: 108, duration: 1, stagger: 0.12, ease: 'power4.out',
              scrollTrigger: { trigger: title, start: 'top 92%', once: true },
              onComplete: function () { split.revert(); } });
          });
        });
      }
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    });

    ScrollTrigger.sort();
    return function () { cleanups.forEach(function (fn) { fn(); }); };
  });

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  /* opened FAQ answers and similar change the page height */
  document.addEventListener('toggle', function () { ScrollTrigger.refresh(); }, true);
})();
