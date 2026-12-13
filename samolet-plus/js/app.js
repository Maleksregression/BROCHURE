/**
 * Самолет ПЛЮС · Семейный путеводитель.
 * Единый источник контента — js/content.js (window.GUIDE_CONTENT).
 * HTML и PDF-версия формируются из одних и тех же данных.
 */
(function () {
  'use strict';

  var CONTENT = window.GUIDE_CONTENT;
  var SECTIONS = CONTENT.sections;
  var STORAGE_KEY = 'samolet_plus_guide_done';
  var app = document.getElementById('app');

  /* ===== Прогресс (localStorage) ===== */
  function getDone() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
    catch (e) { return []; }
  }
  function setDone(list) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch (e) {}
  }
  function isDone(id) { return getDone().indexOf(id) !== -1; }
  function markDone(id) {
    var list = getDone();
    if (list.indexOf(id) === -1) { list.push(id); setDone(list); }
  }

  /* ===== Аналитика (заглушка под Яндекс Метрику) ===== */
  function track(name, params) {
    // Подключение Метрики:ym(id), затем: window[ymId].reachName / hit
    try {
      if (window.ym && typeof window.ym === 'function' && window.__ymId) {
        window.__ymId; // reachName вызывается после инициализации счётчика
      }
      console.debug('[analytics]', name, params || {});
    } catch (e) {}
  }

  /* ===== Хелперы ===== */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function placeholder(label) {
    return '<div class="img-placeholder">📷 Место для изображения<br><small>' + esc(label) + '</small></div>';
  }

  /* ===== Верхняя панель ===== */
  function topbar() {
    return (
      '<header class="topbar"><div class="topbar__inner">' +
      '<a class="logo" href="#/" data-nav><span class="logo__mark">СП</span>Самолет ПЛЮС</a>' +
      '<span class="topbar__city">Старый Оскол</span>' +
      '<span class="topbar__spacer"></span>' +
      '<button class="btn btn--ghost" data-pdf>⬇ Скачать PDF-гайд</button>' +
      '</div></header>'
    );
  }

  /* ===== Главная страница ===== */
  function renderMain() {
    var done = getDone();
    var total = SECTIONS.length;
    var doneCount = SECTIONS.filter(function (s) { return done.indexOf(s.id) !== -1; }).length;
    var pct = total ? Math.round(doneCount / total * 100) : 0;

    var cards = SECTIONS.map(function (s, i) {
      var isDoneCard = done.indexOf(s.id) !== -1;
      return (
        '<button class="card' + (isDoneCard ? ' card--done' : '') + '" data-open="' + s.id + '" style="animation-delay:' + (i * 60) + 'ms">' +
        placeholder('Фото: ' + s.title) +
        (isDoneCard ? '<span class="card__check">✓</span>' : '') +
        '<span class="card__body">' +
        '<span class="card__num">Раздел ' + (i + 1) + ' из ' + total + '</span>' +
        '<span class="card__title">' + esc(s.title) + '</span>' +
        '<span class="card__short">' + esc(s.short) + '</span>' +
        '<span class="card__meta"><span>⏱ ' + esc(s.readingTime) + '</span>' +
        '<span class="card__go">Открыть →</span></span>' +
        '</span></button>'
      );
    }).join('');

    return (
      topbar() +
      '<main>' +
      '<section class="hero"><div class="hero__inner">' +
      '<div>' +
      '<h1>' + esc(CONTENT.meta.title) + '</h1>' +
      '<p>' + esc(CONTENT.meta.subtitle) + '</p>' +
      '<div class="hero__cta">' +
      '<a class="btn btn--primary" href="#topics">Изучить путеводитель</a>' +
      '<button class="btn btn--light" data-pdf>Скачать PDF</button>' +
      '</div></div>' +
      placeholder('Большое фото: счастливая семья с ребёнком') +
      '</div></section>' +

      '<div class="section-head" id="topics">' +
      '<h2>Выберите тему</h2>' +
      '<p>Изучайте разделы в удобном порядке. Сохраняйте прогресс и возвращайтесь к полезной информации в любое время.</p>' +
      '</div>' +

      '<div class="progress"><div class="progress__inner">' +
      '<div class="progress__label"><span>Ваш прогресс: ' + doneCount + ' из ' + total + ' изучено</span><span>' + pct + '%</span></div>' +
      '<div class="progress__bar"><div class="progress__fill" style="width:' + pct + '%"></div></div>' +
      '</div></div>' +

      '<div class="cards">' + cards + '</div>' +

      contactsBlock() +
      '</main>' +
      footerHtml()
    );
  }
  /* ===== Блок контента (используется и в HTML, и в PDF) ===== */
  function blocksHtml(section) {
    return section.blocks.map(function (b) {
      switch (b.type) {
        case 'h2': return '<h2>' + esc(b.text) + '</h2>';
        case 'h3': return '<h3>' + esc(b.text) + '</h3>';
        case 'p': return '<p>' + esc(b.text) + '</p>';
        case 'ul': return '<ul>' + b.items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>';
        case 'ol': return '<ol>' + b.items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ol>';
        case 'note': return '<div class="callout callout--note">⚠️ <b>Важно:</b> ' + esc(b.text) + '</div>';
        case 'example': return '<div class="callout callout--example">💡 <b>Пример:</b> ' + esc(b.text) + '</div>';
        case 'steps': return '<ol class="steps">' + b.items.map(function (i) {
          return '<li><b>' + esc(i.title) + '</b><span>' + esc(i.text) + '</span></li>';
        }).join('') + '</ol>';
        case 'links': return '<ul>' + CONTENT.meta.links.map(function (l) {
          return '<li><a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.name) + '</a></li>';
        }).join('') + '</ul>';
        default: return '';
      }
    }).join('');
  }

  function contactsBlock() {
    var c = CONTENT.meta.contacts;
    return (
      '<section class="contacts" id="contacts"><div style="max-width:1160px">' +
      '<h2>Остались вопросы? Мы рядом</h2>' +
      '<p>' + esc(c.company) + ' · ' + esc(c.city) + ' · ' + esc(c.address) + '</p>' +
      '<div class="contacts__phones">' +
      c.phones.map(function (p) { return '<a href="tel:' + esc(p.tel) + '" data-contact="tel">📞 ' + esc(p.display) + '</a>'; }).join('') +
      '</div></div></section>'
    );
  }

  function footerHtml() {
    return '<footer class="footer">© ' + new Date().getFullYear() + ' ' + esc(CONTENT.meta.company) + ' · ' + esc(CONTENT.meta.city) +
      '<br>' + esc(CONTENT.meta.актуальность) + '</footer>';
  }
  /* ===== Внутренняя страница раздела ===== */
  function renderSection(id) {
    var idx = SECTIONS.findIndex(function (s) { return s.id === id; });
    if (idx === -1) { location.hash = '#/'; return ''; }
    var s = SECTIONS[idx];
    var total = SECTIONS.length;
    var done = isDone(id);
    var next = idx + 1 < total ? SECTIONS[idx + 1] : null;

    return (
      topbar() +
      '<main class="page">' +
      '<div class="page__top">' +
      '<a class="btn btn--ghost" href="#/">← Назад к разделам</a>' +
      '<span class="page__counter">Раздел ' + (idx + 1) + ' из ' + total + '</span>' +
      '</div>' +

      '<div class="page-hero">' +
      placeholder('Большое тематическое фото: ' + s.title) +
      '<div class="page-hero__overlay">' +
      '<span class="page-hero__num">Раздел ' + (idx + 1) + ' · ⏱ ' + esc(s.readingTime) + '</span>' +
      '<h1 class="page-hero__title">' + esc(s.title) + '</h1>' +
      '<p class="page-hero__short">' + esc(s.short) + '</p>' +
      '</div></div>' +

      '<div class="page__layout">' +
      '<article class="panel">' + blocksHtml(s) + '</article>' +
      '<aside class="panel aside-card">' +
      '<h3>Главное по теме</h3>' +
      '<ul>' + s.highlights.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ul>' +
      '<button class="btn ' + (done ? 'btn--done' : 'btn--primary') + '" data-mark="' + s.id + '">' +
      (done ? '✓ Изучено' : 'Отметить как изученное') + '</button>' +
      '<button class="btn btn--ghost" data-pdf>⬇ Скачать PDF-гайд</button>' +
      '</aside>' +
      '</div>' +

      '<div class="page-nav">' +
      '<a class="btn btn--ghost" href="#/">Вернуться к содержанию</a>' +
      (next
        ? '<button class="btn btn--primary" data-next="' + next.id + '">Изучено · Следующая тема →</button>'
        : '<button class="btn btn--primary" data-mark-next="' + s.id + '">✓ Завершить путеводитель</button>') +
      '</div>' +

      contactsBlock() +
      '</main>' +
      footerHtml()
    );
  }

  /* ===== PDF: печать из того же источника контента ===== */
  function buildPrintView() {
    var view = document.getElementById('print-view');
    var m = CONTENT.meta;
    var html =
      '<section class="print-cover">' +
      '<div class="print-cover__logo">Самолет ПЛЮС</div>' +
      '<h1>' + esc(m.title) + '</h1>' +
      '<p>' + esc(m.subtitle) + '</p>' +
      '<p class="print-cover__city">' + esc(m.city) + '</p>' +
      '<div class="img-placeholder print-img">📷 Место для изображения: обложка</div>' +
      '<h2>Введение</h2><p>' + esc(m.subtitle) + '</p>' +
      '<p>' + esc(m.актуальность) + '</p>' +
      '</section>';

    SECTIONS.forEach(function (s, i) {
      html +=
        '<section class="print-section">' +
        '<span class="print-section__num">Раздел ' + (i + 1) + ' из ' + SECTIONS.length + '</span>' +
        '<h1>' + esc(s.title) + '</h1>' +
        '<div class="img-placeholder print-img">📷 Место для изображения: ' + esc(s.title) + '</div>' +
        blocksHtml(s) +
        '</section>';
    });

    html +=
      '<section class="print-section">' +
      '<h1>Полезные ссылки</h1><ul>' +
      m.links.map(function (l) { return '<li>' + esc(l.name) + ' — ' + esc(l.url) + '</li>'; }).join('') +
      '</ul>' +
      '<h1>Контакты</h1>' +
      '<p>' + esc(m.contacts.company) + ', ' + esc(m.contacts.city) + ', ' + esc(m.contacts.address) + '</p>' +
      m.contacts.phones.map(function (p) { return '<p>' + esc(p.display) + '</p>'; }).join('') +
      '</section>';

    view.innerHTML = html;
  }

  function downloadPdf() {
    buildPrintView();
    track('pdf_download');
    document.body.classList.add('printing');
    window.print();
    document.body.classList.remove('printing');
  }

  /* ===== Роутер ===== */
  function route() {
    var hash = location.hash || '#/';
    var m = hash.match(/^#\/section\/([\w-]+)$/);
    if (m) {
      app.innerHTML = renderSection(m[1]);
      track('section_open', { id: m[1] });
    } else {
      app.innerHTML = renderMain();
      track('page_view');
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  /* ===== События (делегирование) ===== */
  document.addEventListener('click', function (e) {
    var open = e.target.closest('[data-open]');
    if (open) { location.hash = '#/section/' + open.getAttribute('data-open'); return; }

    var pdf = e.target.closest('[data-pdf]');
    if (pdf) { downloadPdf(); return; }

    var mark = e.target.closest('[data-mark]');
    if (mark) {
      markDone(mark.getAttribute('data-mark'));
      track('section_done', { id: mark.getAttribute('data-mark') });
      route();
      return;
    }

    var next = e.target.closest('[data-next]');
    if (next) {
      var current = location.hash.replace('#/section/', '');
      markDone(current);
      location.hash = '#/section/' + next.getAttribute('data-next');
      return;
    }

    var markNext = e.target.closest('[data-mark-next]');
    if (markNext) {
      markDone(markNext.getAttribute('data-mark-next'));
      location.hash = '#/';
      return;
    }

    var tel = e.target.closest('[data-contact="tel"]');
    if (tel) { track('contact_click', { type: 'tel' }); }
  });

  window.addEventListener('hashchange', route);
  window.addEventListener('beforeprint', buildPrintView);
  route();
})();