/**
 * Самолет ПЛЮС · Семейный путеводитель.
 * Роутер, состояние, рендер, анимации, подарок и форма заявки.
 * Контент — assets/js/content.js, настройки — assets/js/config.js.
 */
(function () {
  'use strict';

  var CFG = window.GUIDE_CONFIG || {};
  var CONTENT = window.GUIDE_CONTENT || { meta: {}, sections: [] };
  var SECTIONS = CONTENT.sections || [];
  var META = CONTENT.meta || {};
  var GIFT = META.gift || {};
  var STORAGE_KEY = CFG.storageKey || 'sp_guide_v1';
  var TOTAL = SECTIONS.length;

  var app = document.getElementById('app');
  var curtain = document.getElementById('curtain');
  var toastEl = document.getElementById('toast');
  var confettiCanvas = document.getElementById('confetti');
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ===== SVG-иконки ===== */
  function svg(paths, extra) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || '') + '>' + paths + '</svg>';
  }
  var ICON = {
    arrowRight: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    arrowLeft: svg('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
    clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    lock: svg('<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
    check: svg('<path d="M20 6 9 17l-5-5"/>'),
    pin: svg('<path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>'),
    phone: svg('<path d="M6.5 3h3l1.5 4.5-2 1.5a12 12 0 0 0 5.5 5.5l1.5-2L20.5 14v3a2 2 0 0 1-2.2 2A16 16 0 0 1 4.5 5.2 2 2 0 0 1 6.5 3z"/>'),
    gift: svg('<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8M12 8v13"/><path d="M12 8c-2-4-6-3-6-.5S9 8 12 8zM12 8c2-4 6-3 6-.5S15 8 12 8z"/>'),
    sparkle: svg('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>')
  };

  /* ===== Состояние (localStorage) ===== */
  function defaultState() {
    return { done: [], lead: null, giftRevealed: false };
  }
  function loadState() {
    var s = defaultState();
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return s;
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        if (Array.isArray(parsed.done)) s.done = parsed.done.filter(function (id) { return indexOfSection(id) !== -1; });
        if (parsed.lead && typeof parsed.lead === 'object') s.lead = parsed.lead;
        s.giftRevealed = !!parsed.giftRevealed;
      }
    } catch (e) {}
    return s;
  }
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }
  var state = loadState();

  function indexOfSection(id) {
    for (var i = 0; i < SECTIONS.length; i++) {
      if (SECTIONS[i].id === id) return i;
    }
    return -1;
  }
  function isDone(id) { return state.done.indexOf(id) !== -1; }
  function markDone(id) {
    if (!isDone(id)) { state.done.push(id); saveState(); }
  }
  function doneCount() {
    return SECTIONS.filter(function (s) { return isDone(s.id); }).length;
  }
  function allDone() {
    return TOTAL > 0 && doneCount() === TOTAL;
  }
  function firstAvailableIndex() {
    for (var i = 0; i < SECTIONS.length; i++) {
      if (!isDone(SECTIONS[i].id)) return i;
    }
    return -1;
  }
  function sectionStatus(idx) {
    var id = SECTIONS[idx].id;
    if (isDone(id)) return 'done';
    if (idx === 0 || isDone(SECTIONS[idx - 1].id)) return 'available';
    return 'locked';
  }

  /* ===== Аналитика (заглушка под Яндекс.Метрику) ===== */
  function track(name, params) {
    try {
      console.debug('[analytics]', name, params || {});
      if (CFG.metrikaId && typeof window.ym === 'function') {
        window.ym(CFG.metrikaId, 'reachGoal', name, params || {});
      }
    } catch (e) {}
  }
  function initMetrika() {
    if (!CFG.metrikaId) return;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://mc.yandex.ru/metrika/tag.js';
    s.onload = function () {
      if (typeof window.ym === 'function') {
        window.ym(CFG.metrikaId, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true });
      }
    };
    document.head.appendChild(s);
  }

  /* ===== Хелперы ===== */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function dotsHtml() {
    var html = '';
    for (var i = 0; i < TOTAL; i++) {
      html += '<i' + (i < doneCount() ? ' class="is-done"' : '') + '></i>';
    }
    return '<span class="dots">' + html + '</span>';
  }
  function phoneLink(p) {
    return '<a class="contacts__phone" href="tel:' + esc(p.tel) + '" data-contact="tel">' + ICON.phone + esc(p.display) + '</a>';
  }

  /* ===== Общие блоки ===== */
  function topbarHtml() {
    return (
      '<header class="topbar"><div class="topbar__inner">' +
      '<a class="topbar__brand" href="#/" aria-label="' + esc(META.company || 'Самолет ПЛЮС') + ' — на главную">' +
      '<img class="topbar__logo" src="assets/img/logo.png" alt="' + esc(META.company || 'Самолет ПЛЮС') + '">' +
      '</a>' +
      '<span class="topbar__spacer"></span>' +
      '<span class="topbar__city">' + ICON.pin + esc(META.city || '') + '</span>' +
      '</div></header>'
    );
  }

  function contactsHtml() {
    var c = META.contacts || { phones: [] };
    return (
      '<section class="contacts">' +
      '<h2>Остались вопросы? Мы рядом</h2>' +
      '<p class="contacts__sub">' + esc(c.company || META.company || '') + ' · ' + esc(c.city || META.city || '') + '</p>' +
      '<div class="contacts__phones">' +
      (c.phones || []).map(phoneLink).join('') +
      '</div>' +
      (c.address ? '<p class="contacts__address">' + ICON.pin + '<span>' + esc(c.address) + '</span></p>' : '') +
      '</section>'
    );
  }

  function footerHtml() {
    return (
      '<footer class="footer">' +
      '<img class="footer__logo" src="assets/img/logo.png" alt="' + esc(META.company || 'Самолет ПЛЮС') + '" loading="lazy">' +
      '<br>' + esc(META.актуальность || '') +
      '</footer>'
    );
  }

  function heroTitleHtml() {
    var t = META.title || '';
    var hl = META.titleHighlight;
    if (hl && t.indexOf(hl) !== -1 && t.lastIndexOf(hl) >= t.length - hl.length) {
      var i = t.lastIndexOf(hl);
      return esc(t.slice(0, i)) + '<em>' + esc(t.slice(i)) + '</em>';
    }
    return esc(t);
  }

  /* ===== Главная ===== */
  function giftTeaserHtml() {
    var unlocked = allDone();
    var art = unlocked ? 'assets/img/final.webp' : 'assets/img/gift-locked.svg';
    return (
      '<a class="gift-teaser" href="#/gift" data-gift-teaser aria-label="' + esc(GIFT.teaserTitle || 'Подарок') + '">' +
      '<span class="gift-teaser__body">' +
      '<span class="pill pill--gold">' + ICON.gift + ' Подарок</span>' +
      '<h2>' + esc(GIFT.teaserTitle || 'Изучите все разделы и получите подарок') + '</h2>' +
      '<p>' + esc(GIFT.teaserText || '') + '</p>' +
      '<span class="gift-teaser__progress">' + dotsHtml() + ' ' + doneCount() + ' из ' + TOTAL + '</span>' +
      '<span class="gift-teaser__cta">' + (unlocked ? 'Открыть подарок' : 'Заглянуть') + ' ' + ICON.arrowRight + '</span>' +
      '</span>' +
      '<span class="gift-teaser__art"><img src="' + art + '" alt="" loading="lazy"></span>' +
      '</a>'
    );
  }

  function journeyHtml() {
    var items = SECTIONS.map(function (s, i) {
      var st = sectionStatus(i);
      var nodeInner = st === 'done' ? ICON.check : (st === 'locked' ? ICON.lock : String(i + 1));
      var stateIcon = st === 'done' ? ICON.check : (st === 'locked' ? ICON.lock : ICON.arrowRight);
      var kicker = st === 'locked' ? 'Раздел ' + (i + 1) + ' · закрыт' : 'Раздел ' + (i + 1);
      return (
        '<li class="station station--' + st + '">' +
        '<button class="station__card" data-open="' + esc(s.id) + '"' + (st === 'locked' ? ' data-locked="true" aria-label="' + esc(s.title) + ' — раздел закрыт. Сначала изучите предыдущий раздел"' : '') + '>' +
        '<span class="station__node">' + nodeInner + '</span>' +
        '<span class="station__thumb"><img src="' + esc(s.thumb || s.img) + '" alt="" loading="lazy"></span>' +
        '<span class="station__info">' +
        '<span class="station__kicker">' + kicker + '</span>' +
        '<span class="station__title">' + esc(s.title) + '</span>' +
        '<span class="station__meta">' + ICON.clock + esc(s.readingTime || '') + '</span>' +
        '</span>' +
        '<span class="station__state">' + stateIcon + '</span>' +
        '</button></li>'
      );
    }).join('');

    return '<ol class="journey">' + items + '</ol>';
  }

  function renderHome() {
    var anyDone = doneCount() > 0;
    var unlocked = allDone();
    var startLabel, startIcon;
    if (unlocked) { startLabel = 'Открыть подарок'; startIcon = ICON.gift; }
    else if (anyDone) { startLabel = 'Продолжить изучение'; startIcon = ICON.arrowRight; }
    else { startLabel = 'Начать изучение'; startIcon = ICON.arrowRight; }

    return (
      topbarHtml() +
      '<main>' +
      '<section class="hero"><div class="hero__inner">' +
      '<div>' +
      '<span class="hero__eyebrow"><i></i> Бесплатный путеводитель</span>' +
      '<h1>' + heroTitleHtml() + '</h1>' +
      '<p class="hero__lead">' + esc(META.subtitle || '') + '</p>' +
      '<div class="hero__cta">' +
      '<button class="btn btn--hero btn--wide" data-start>' + esc(startLabel) + ' ' + startIcon + '</button>' +
      '</div>' +
      '<div class="hero__hint" style="margin-top:14px">' +
      '<span>' + ICON.clock + '≈ 25 минут</span>' +
      '<span>' + ICON.gift + 'Подарок в финале</span>' +
      '</div>' +
      '</div>' +
      '<div class="hero__media"><img src="assets/img/hero.webp" alt="Семья с ребёнком у собственного дома" fetchpriority="high"></div>' +
      '</div></section>' +

      '<div class="wrap">' +
      giftTeaserHtml() +
      '<div class="section-head">' +
      '<span class="section-head__kicker">Маршрут</span>' +
      '<h2>Ваш путь к ключам</h2>' +
      '<p>Четыре раздела, которые помогут разобраться в покупке жилья. Разделы открываются по порядку — шаг за шагом, как небольшое путешествие.</p>' +
      '</div>' +
      journeyHtml() +
      contactsHtml() +
      '</div>' +
      '</main>' +
      footerHtml()
    );
  }

  /* ===== Блоки статьи ===== */
  function blocksHtml(section) {
    var links = META.links || [];
    return (section.blocks || []).map(function (b, i) {
      var style = ' style="animation-delay:' + Math.min(i * 35, 420) + 'ms"';
      switch (b.type) {
        case 'h2': return '<h2' + style + '>' + esc(b.text) + '</h2>';
        case 'h3': return '<h3' + style + '>' + esc(b.text) + '</h3>';
        case 'p': return '<p' + style + '>' + esc(b.text) + '</p>';
        case 'ul': return '<ul' + style + '>' + (b.items || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
        case 'ol': return '<ol' + style + '>' + (b.items || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
        case 'note': return '<div class="callout callout--note"' + style + '><b>Важно:</b> ' + esc(b.text) + '</div>';
        case 'example': return '<div class="callout callout--example"' + style + '><b>Пример:</b> ' + esc(b.text) + '</div>';
        case 'tip': return '<div class="callout callout--tip"' + style + '><b>Совет:</b> ' + esc(b.text) + '</div>';
        case 'steps':
          return '<ol class="steps"' + style + '>' + (b.items || []).map(function (x) {
            return '<li><b>' + esc(x.title) + '</b><span>' + esc(x.text) + '</span></li>';
          }).join('') + '</ol>';
        case 'faq':
          return '<div class="faq"' + style + '>' + (b.items || []).map(function (x) {
            return '<details class="faq__item"><summary>' + esc(x.q) + '</summary><div class="faq__answer">' + esc(x.a) + '</div></details>';
          }).join('') + '</div>';
        case 'stats':
          return '<div class="stats"' + style + '>' + (b.items || []).map(function (x) {
            return '<div class="stat"><div class="stat__value">' + esc(x.value) + '</div><div class="stat__label">' + esc(x.label) + '</div></div>';
          }).join('') + '</div>';
        case 'quote':
          return '<blockquote class="quote"' + style + '><p>' + esc(b.text) + '</p>' +
            (b.author ? '<span class="quote__author">' + esc(b.author) + '</span>' : '') + '</blockquote>';
        case 'checklist':
          return '<ul class="checklist"' + style + '>' + (b.items || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
        case 'image':
          return '<figure class="figure"' + style + '>' +
            '<img src="' + esc(b.src) + '" alt="' + esc(b.alt || '') + '" loading="lazy">' +
            (b.caption ? '<figcaption>' + esc(b.caption) + '</figcaption>' : '') +
            '</figure>';
        case 'links':
          return '<ul' + style + '>' + links.map(function (l) {
            return '<li><a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.name) + '</a></li>';
          }).join('') + '</ul>';
        default: return '';
      }
    }).join('');
  }

  /* ===== Страница раздела ===== */
  function renderSection(idx) {
    var s = SECTIONS[idx];
    var done = isDone(s.id);
    var isLast = idx === TOTAL - 1;
    var nextLabel = isLast ? 'К подарку' : 'Далее';
    var nextIcon = isLast ? ICON.gift : ICON.arrowRight;

    var highlights = (s.highlights || []).length
      ? '<aside class="highlights"><h3>' + ICON.sparkle + 'Главное по теме</h3><ul>' +
        s.highlights.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') +
        '</ul></aside>'
      : '';

    return (
      '<main class="page">' +
      '<section class="section-hero">' +
      '<img class="section-hero__img" src="' + esc(s.img) + '" alt="">' +
      '<div class="section-hero__content">' +
      '<a class="backlink" href="#/" data-back>' + ICON.arrowLeft + 'К маршруту</a>' +
      '<span class="pill pill--light">Раздел ' + (idx + 1) + ' из ' + TOTAL + ' · ' + ICON.clock + ' ' + esc(s.readingTime || '') + '</span>' +
      '<h1 class="section-hero__title">' + esc(s.title) + '</h1>' +
      '<p class="section-hero__short">' + esc(s.short || '') + '</p>' +
      '</div>' +
      '</section>' +
      '<div class="page__layout">' +
      '<article class="article">' + blocksHtml(s) + '</article>' +
      highlights +
      '</div>' +
      contactsHtml() +
      '<div class="dock"><div class="dock__inner">' +
      '<a class="dock__back" href="#/" aria-label="К маршруту" data-back>' + ICON.arrowLeft + '</a>' +
      '<button class="btn btn--primary" data-next="' + esc(s.id) + '">' +
      (done ? nextLabel : 'Изучено · ' + nextLabel) + ' ' + nextIcon +
      '</button>' +
      '</div></div>' +
      '</main>' +
      footerHtml()
    );
  }
  /* ===== Экран подарка ===== */
  function giftTopHtml() {
    return (
      '<div class="gift__top">' +
      '<a class="gift__back" href="#/">' + ICON.arrowLeft + 'На главную</a>' +
      '<span class="gift__city">' + esc(META.city || '') + '</span>' +
      '</div>'
    );
  }

  function renderGiftLocked() {
    var dc = doneCount();
    var pct = TOTAL ? Math.round(dc / TOTAL * 100) : 0;
    var chips = SECTIONS.map(function (s) {
      var done = isDone(s.id);
      return '<span class="gift__chip' + (done ? ' is-done' : '') + '">' + (done ? ICON.check : ICON.lock) + esc(s.title) + '</span>';
    }).join('');

    return (
      '<div class="gift">' +
      '<div class="gift__inner">' +
      giftTopHtml() +
      '<div class="gift__hero gift__hero--locked">' +
      '<img src="assets/img/gift-locked.svg" alt="Подарок спрятан под замком">' +
      '<span class="gift__lock-badge">' + ICON.lock + '</span>' +
      '</div>' +
      '<div class="gift__head">' +
      '<h1>' + esc(GIFT.lockedTitle || 'Подарок ещё заперт') + '</h1>' +
      '<p>' + esc(GIFT.lockedText || '') + '</p>' +
      '</div>' +
      '<div class="gift__progress">' +
      '<div class="gift__progress-label"><span>Пройдено разделов</span><span>' + dc + ' из ' + TOTAL + '</span></div>' +
      '<div class="gift__progress-bar"><div class="gift__progress-fill" style="width:' + pct + '%"></div></div>' +
      '</div>' +
      '<div class="gift__chips">' + chips + '</div>' +
      '<div class="gift__cta">' +
      '<button class="btn btn--gold btn--wide" data-continue>Продолжить путешествие ' + ICON.arrowRight + '</button>' +
      '<a class="btn btn--ghost btn--wide" href="#/">На главную</a>' +
      '</div>' +
      '</div>' +
      '</div>'
    );
  }

  function renderGiftForm() {
    return (
      '<form class="gift__form-card" id="giftForm" novalidate>' +
      '<h2>' + esc(GIFT.formTitle || 'Как получить подарок') + '</h2>' +
      '<p>' + esc(GIFT.formText || '') + '</p>' +
      '<div class="field" data-field="name">' +
      '<label for="leadName">Имя</label>' +
      '<input id="leadName" name="name" type="text" autocomplete="name" placeholder="Как к вам обращаться" maxlength="60">' +
      '<span class="field__error">Пожалуйста, укажите имя</span>' +
      '</div>' +
      '<div class="field" data-field="phone">' +
      '<label for="leadPhone">Телефон</label>' +
      '<input id="leadPhone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+7 (___) ___-__-__" maxlength="18">' +
      '<span class="field__error">Укажите телефон полностью</span>' +
      '</div>' +
      '<button class="btn btn--gold btn--wide" type="submit">Получить подарок ' + ICON.gift + '</button>' +
      '<p class="gift__form-note">Позвоним только по вопросу подарка — без спама и лишних звонков.</p>' +
      '</form>'
    );
  }

  function renderGiftSuccess() {
    var c = META.contacts || { phones: [] };
    var lead = state.lead || {};
    return (
      '<div class="gift__success">' +
      '<div class="gift__success-icon">' + ICON.check + '</div>' +
      '<h2>Спасибо' + (lead.name ? ', ' + esc(lead.name) : '') + '!</h2>' +
      '<p>Мы получили вашу заявку и позвоним в ближайшее время, чтобы рассказать, как воспользоваться подарком.</p>' +
      '<div class="gift__success-phones">' + (c.phones || []).map(phoneLink).join('') + '</div>' +
      '</div>'
    );
  }

  function renderGiftUnlocked() {
    return (
      '<div class="gift">' +
      '<div class="gift__inner">' +
      giftTopHtml() +
      '<div class="gift__hero gift__hero--unlocked">' +
      '<img src="assets/img/final.webp" alt="Подарок открыт">' +
      '</div>' +
      '<div class="gift__head">' +
      '<h1>' + esc(GIFT.unlockedTitle || 'Поздравляем! Подарок ваш') + '</h1>' +
      '<p>' + esc(GIFT.unlockedText || '') + '</p>' +
      '</div>' +
      '<div class="gift__offer">' +
      '<div class="gift__offer-amount">' + esc(GIFT.offerAmount || '−10 000 ₽') + '</div>' +
      '<div class="gift__offer-text">' + esc(GIFT.offerText || '') + '</div>' +
      (GIFT.offerNote ? '<div class="gift__offer-note">' + esc(GIFT.offerNote) + '</div>' : '') +
      '</div>' +
      (state.lead ? renderGiftSuccess() : renderGiftForm()) +
      '</div>' +
      '</div>'
    );
  }

  function renderGift() {
    return allDone() ? renderGiftUnlocked() : renderGiftLocked();
  }

  /* ===== Тост ===== */
  var toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-visible'); }, 2600);
  }

  /* ===== Переход со шторкой ===== */
  var navigating = false;
  function navigate(hash) {
    if (navigating) return;
    if (location.hash === hash) { route(); return; }
    if (reduceMotion) { location.hash = hash; return; }
    navigating = true;
    curtain.classList.add('is-active');
    setTimeout(function () {
      location.hash = hash;
      setTimeout(function () {
        curtain.classList.remove('is-active');
        navigating = false;
      }, 80);
    }, 280);
  }

  /* ===== Конфетти ===== */
  function launchConfetti(amount) {
    if (reduceMotion) return;
    var canvas = confettiCanvas;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var W = canvas.width = window.innerWidth;
    var H = canvas.height = window.innerHeight;
    var colors = ['#FFD36B', '#F5A623', '#0878E8', '#5FB6FF', '#FFFFFF', '#2ECF88'];
    var parts = [];
    var n = amount || 120;
    for (var i = 0; i < n; i++) {
      parts.push({
        x: Math.random() * W,
        y: -20 - Math.random() * H * 0.35,
        w: 6 + Math.random() * 6,
        h: 8 + Math.random() * 8,
        vx: (Math.random() - 0.5) * 2.4,
        vy: 2.4 + Math.random() * 3.6,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.26,
        color: colors[i % colors.length],
        circle: Math.random() < 0.3
      });
    }
    var start = performance.now();
    var duration = 3200;
    function frame(now) {
      var t = now - start;
      ctx.clearRect(0, 0, W, H);
      var fade = t > duration * 0.62 ? Math.max(0, 1 - (t - duration * 0.62) / (duration * 0.38)) : 1;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.035;
        p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = fade;
        ctx.fillStyle = p.color;
        if (p.circle) {
          ctx.beginPath();
          ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
      }
      if (t < duration) {
        requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, W, H);
      }
    }
    requestAnimationFrame(frame);
  }

  /* ===== Маска телефона ===== */
  function maskPhone(value) {
    var d = String(value || '').replace(/\D/g, '');
    if (!d) return '';
    if (d[0] === '8') d = '7' + d.slice(1);
    if (d[0] !== '7') d = '7' + d;
    d = d.slice(0, 11);
    var out = '+7';
    if (d.length > 1) out += ' (' + d.slice(1, 4);
    if (d.length >= 5) out += ') ' + d.slice(4, 7);
    if (d.length >= 8) out += '-' + d.slice(7, 9);
    if (d.length >= 10) out += '-' + d.slice(9, 11);
    return out;
  }

  /* ===== Форма заявки ===== */
  function handleLeadSubmit(form) {
    var nameInput = form.querySelector('#leadName');
    var phoneInput = form.querySelector('#leadPhone');
    var nameField = form.querySelector('[data-field="name"]');
    var phoneField = form.querySelector('[data-field="phone"]');
    if (!nameInput || !phoneInput) return;

    var name = nameInput.value.replace(/\s+/g, ' ').trim();
    var digits = phoneInput.value.replace(/\D/g, '');
    var ok = true;

    if (name.length < 2) { nameField.classList.add('is-error'); ok = false; } else { nameField.classList.remove('is-error'); }
    if (digits.length !== 11) { phoneField.classList.add('is-error'); ok = false; } else { phoneField.classList.remove('is-error'); }
    if (!ok) {
      track('gift_form_error');
      if (name.length < 2) nameInput.focus(); else phoneInput.focus();
      return;
    }

    var btn = form.querySelector('button[type="submit"]');
    var original = btn.innerHTML;
    btn.disabled = true;
    btn.textContent = 'Отправляем…';

    var ts = new Date().toISOString();
    var payload = { name: name, phone: phoneInput.value, source: 'samolet_plus_guide_gift', ts: ts };

    var finish = function () {
      state.lead = { name: name, phone: phoneInput.value, ts: ts };
      saveState();
      track('gift_form_submit');
      app.innerHTML = renderGift();
      window.scrollTo(0, 0);
      launchConfetti(90);
    };

    if (CFG.leadEndpoint) {
      fetch(CFG.leadEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function (res) {
        if (!res.ok) throw new Error('status ' + res.status);
        finish();
      }).catch(function () {
        btn.disabled = false;
        btn.innerHTML = original;
        track('gift_form_fail');
        showToast('Не удалось отправить. Попробуйте ещё раз или позвоните нам.');
      });
    } else {
      setTimeout(finish, 350);
    }
  }

  /* ===== Роутер ===== */
  function parseHash() {
    var h = location.hash || '#/';
    if (h === '#' || h === '#/') return { name: 'home' };
    var m = h.match(/^#\/section\/([\w-]+)$/);
    if (m) return { name: 'section', id: m[1] };
    if (/^#\/gift\/?$/.test(h)) return { name: 'gift' };
    return { name: 'home' };
  }

  function renderRoute() {
    var r = parseHash();

    if (r.name === 'section') {
      var idx = indexOfSection(r.id);
      if (idx === -1) { location.hash = '#/'; return; }
      if (sectionStatus(idx) === 'locked') {
        var first = firstAvailableIndex();
        if (first !== -1) {
          showToast('Сначала изучите раздел ' + (first + 1) + ' — «' + SECTIONS[first].title + '»');
          location.hash = '#/section/' + SECTIONS[first].id;
          return;
        }
        location.hash = '#/';
        return;
      }
      app.innerHTML = renderSection(idx);
      track('section_open', { id: r.id, index: idx });
    } else if (r.name === 'gift') {
      app.innerHTML = renderGift();
      if (allDone()) {
        track('gift_unlocked');
        if (!state.lead) track('gift_form_open');
        if (!state.giftRevealed) {
          state.giftRevealed = true;
          saveState();
          setTimeout(function () { launchConfetti(170); }, 420);
        }
      } else {
        track('gift_locked_view');
      }
    } else {
      app.innerHTML = renderHome();
      track('page_view');
    }

    window.scrollTo(0, 0);
  }

  function route() {
    renderRoute();
  }

  /* ===== События ===== */
  document.addEventListener('click', function (e) {
    var target = e.target;
    if (!target || !target.closest) return;

    var start = target.closest('[data-start]');
    if (start) {
      track('start_click');
      if (allDone()) { navigate('#/gift'); return; }
      var first = firstAvailableIndex();
      navigate('#/section/' + SECTIONS[first === -1 ? 0 : first].id);
      return;
    }

    var open = target.closest('[data-open]');
    if (open) {
      var id = open.getAttribute('data-open');
      var idx = indexOfSection(id);
      if (idx === -1) return;
      if (sectionStatus(idx) === 'locked') {
        var li = open.closest('.station');
        if (li) {
          li.classList.remove('is-shaking');
          void li.offsetWidth;
          li.classList.add('is-shaking');
          setTimeout(function () { li.classList.remove('is-shaking'); }, 500);
        }
        var fa = firstAvailableIndex();
        if (fa !== -1) showToast('Сначала изучите раздел ' + (fa + 1) + ' — «' + SECTIONS[fa].title + '»');
        track('section_locked_click', { id: id });
        return;
      }
      navigate('#/section/' + id);
      return;
    }

    var next = target.closest('[data-next]');
    if (next) {
      var nextId = next.getAttribute('data-next');
      var nIdx = indexOfSection(nextId);
      if (nIdx === -1) return;
      var wasDone = isDone(nextId);
      markDone(nextId);
      if (!wasDone) track('section_done', { id: nextId, index: nIdx });
      next.classList.add('is-done');
      next.innerHTML = ICON.check + ' Изучено';
      var targetHash = nIdx + 1 < TOTAL ? '#/section/' + SECTIONS[nIdx + 1].id : '#/gift';
      setTimeout(function () { navigate(targetHash); }, reduceMotion ? 0 : 520);
      return;
    }

    var cont = target.closest('[data-continue]');
    if (cont) {
      var fi = firstAvailableIndex();
      if (fi !== -1) navigate('#/section/' + SECTIONS[fi].id);
      else navigate('#/');
      return;
    }

    var teaser = target.closest('[data-gift-teaser]');
    if (teaser) {
      track('gift_teaser_open', { unlocked: allDone() });
      return;
    }

    var tel = target.closest('[data-contact="tel"]');
    if (tel) {
      track('contact_click', { phone: tel.getAttribute('href') });
    }
  });

  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'leadPhone') {
      var masked = maskPhone(e.target.value);
      e.target.value = masked;
      var field = e.target.closest('.field');
      if (field && field.classList.contains('is-error') && masked.replace(/\D/g, '').length === 11) {
        field.classList.remove('is-error');
      }
    }
    if (e.target && e.target.id === 'leadName') {
      var f = e.target.closest('.field');
      if (f && f.classList.contains('is-error') && e.target.value.trim().length >= 2) f.classList.remove('is-error');
    }
  });

  document.addEventListener('submit', function (e) {
    if (e.target && e.target.id === 'giftForm') {
      e.preventDefault();
      handleLeadSubmit(e.target);
    }
  });

  window.addEventListener('hashchange', route);

  /* ===== Старт ===== */
  initMetrika();
  route();
})();






