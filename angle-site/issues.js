// Issue archive: one section per year with stance filters and per-article tools.
(() => {
  'use strict';
  const {topics, esc, href, bounded, row, read, write, stanceOf} = window.Angle;
  const archive = document.querySelector('#archive');
  const params = new URLSearchParams(location.search);
  const requested = bounded(params.get('topic'), topics.length);
  const byDate = topic => (a, b) => topic.sources[a].date.localeCompare(topic.sources[b].date) || a - b;
  const filterStance = stanceOf;
  // The same archive serves two pages: the yearly Issue page, and the November issue page (november.html).
  const monthlyPage = document.body.classList.contains('november-page');
  // The monthly page shows one month (?month=2026.09), or every month with ?month=all; November by default.
  const monthParam = params.get('month') || '2026.11';
  const shown = topics.map((_, t) => t)
    .filter(t => monthlyPage ? !!topics[t].monthly && (monthParam === 'all' || topics[t].month === monthParam) : !topics[t].monthly)
    .sort((a, b) => monthlyPage ? topics[a].month.localeCompare(topics[b].month) || a - b : a - b);
  if (monthlyPage) {
    const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const m = Number(monthParam.split('.')[1]);
    document.title = monthParam === 'all' ? 'Monthly Issues — 앵글 월별 이슈' : `${MONTHS[m - 1]} Issue — 앵글 ${m}월 이슈`;
  }
  const sectionId = t => monthlyPage ? `issue-${t}` : `year-${topics[t].year}`;

  archive.innerHTML = shown.map(t => [topics[t], t]).map(([topic, t]) => `
    <section class="archive-section" id="${sectionId(t)}" data-topic="${t}">
      <h1 class="archive-title">${monthlyPage ? esc(topic.name) : `${topic.year} Issue`}</h1>
      <div class="archive-filters">
        <span class="archive-topic-tag">${monthlyPage ? `${topic.month} · ${esc(topic.category)}` : esc(topic.name)}</span>
      </div>
      <p class="archive-intro">${esc(topic.intro)}</p>
      <div class="archive-list">${topic.headlines.map((_, i) => i).sort(byDate(topic)).map(i => row(t, i)).join('')}</div>
      <p class="archive-note">초록은 찬성, 노랑은 반대, 흰색은 사실 · 작성 날짜순(오래된 기사부터)</p>
    </section>`).join('');

  function closeActions(except) {
    archive.querySelectorAll('.action-toggle[aria-expanded="true"]').forEach(button => {
      if (button === except) return;
      button.setAttribute('aria-expanded', 'false');
      button.nextElementSibling.hidden = true;
    });
  }

  function restoreBookmarks(scope = archive) {
    scope.querySelectorAll('.archive-item').forEach(item => {
      // Stance tone for the row block (same colours as the home issue board).
      const [, ai] = item.dataset.articleKey.split(':').map(Number);
      item.dataset.stance = stanceOf(ai);
      item.dataset.strong = String(Math.abs(window.Angle.intensityOf(Number(item.dataset.articleKey.split(':')[0]), ai)) >= 2);
      const button = item.querySelector('[data-action="bookmark"]');
      if (button) button.setAttribute('aria-pressed', String(read('angle:' + item.dataset.articleKey + ':bookmark', false) === true));
    });
  }
  restoreBookmarks();

  const target = location.hash ? document.getElementById(location.hash.slice(1))
    : params.has('topic') && shown.includes(requested) ? document.getElementById(sectionId(requested)) : null;
  if (target) requestAnimationFrame(() => target.scrollIntoView());

  archive.addEventListener('click', async e => {
    // The opened strip's own ⋮ (drawn on the strip itself) folds it back in.
    const strip = e.target.closest('.action-panel');
    if (strip && !e.target.closest('button')) { closeActions(); return; }
    const toggle = e.target.closest('.action-toggle');
    if (toggle) {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      closeActions(toggle);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.nextElementSibling.hidden = !open;
      return;
    }

    const action = e.target.closest('[data-action]');
    if (action) {
      const item = action.closest('.archive-item');
      const key = item.dataset.articleKey;
      if (action.dataset.action === 'bookmark') {
        const saved = action.getAttribute('aria-pressed') !== 'true';
        action.setAttribute('aria-pressed', String(saved));
        write('angle:' + key + ':bookmark', saved);
      } else if (action.dataset.action === 'exclude') {
        const excluded = !item.classList.contains('is-excluded');
        item.classList.toggle('is-excluded', excluded);
        action.setAttribute('aria-pressed', String(excluded));
        action.setAttribute('aria-label', excluded ? '기사 제외 취소' : '기사 제외');
      } else if (action.dataset.action === 'share') {
        const [t, i] = key.split(':').map(Number);
        const url = new URL(href(t, i), location.href).href;
        try {
          if (navigator.share) await navigator.share({title: topics[t].headlines[i], url});
          else await navigator.clipboard.writeText(url);
        } catch {}
      }
      return;
    }

  });

  // Show one stance (or all) in a year's list; driven by the stance filter in the top navigation.
  function applyFilter(section, filter) {
    const t = Number(section.dataset.topic);
    section.querySelector('.archive-list').innerHTML = topics[t].headlines
      .map((_, i) => i)
      .filter(i => filter === 'all' || filterStance(i) === filter)
      .sort(byDate(topics[t]))
      .map(i => row(t, i)).join('');
    restoreBookmarks(section);
  }

  document.addEventListener('click', e => { if (!e.target.closest('.article-actions')) closeActions(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeActions(); });

  // Top navigation: jump to a year's issue, and filter every year by stance at once.
  const nav = document.querySelector('.archive-nav');
  if (nav) {
    // Keep the boxed year tabs exactly as wide as the article board below them.
    const fitNav = () => {
      const list = archive.querySelector('.archive-list');
      if (!list || innerWidth <= 700) { nav.style.removeProperty('width'); return; }
      const z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
      nav.style.setProperty('width', `${list.getBoundingClientRect().width / z}px`, 'important');
    };
    fitNav();
    addEventListener('resize', fitNav);
    const years = nav.querySelector('.archive-nav-years');
    years.innerHTML = shown.map(t => [topics[t], t]).map(([topic, t]) =>
      `<a role="listitem" href="#${sectionId(t)}" data-topic="${t}"><b>${monthlyPage ? esc(topic.category) : topic.year}</b><span>${esc(topic.name)}</span></a>`).join('');
    years.addEventListener('click', e => {
      const a = e.target.closest('a[data-topic]');
      if (!a) return;
      e.preventDefault();
      const target = document.getElementById(sectionId(Number(a.dataset.topic)));
      target.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
      try { history.replaceState(null, '', '#' + target.id); } catch {}
    });
    nav.querySelector('.archive-nav-stance').addEventListener('click', e => {
      const b = e.target.closest('[data-stance]');
      if (!b) return;
      const stance = b.dataset.stance;
      nav.querySelectorAll('.archive-nav-stance button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      archive.querySelectorAll('.archive-section').forEach(section => {
        applyFilter(section, stance);
      });
    });
    // Mark the year currently on screen.
    // The year whose section has reached the line just under the sticky nav is underlined;
    // the first year at the top of the page, the last one once the page bottom is reached.
    {
      const links = [...years.querySelectorAll('a')];
      const sections = [...archive.querySelectorAll('.archive-section')];
      let lock = null, raf = 0;
      const mark = t => links.forEach(l => l.setAttribute('aria-current', String(l.dataset.topic === String(t))));
      const update = () => {
        raf = 0;
        if (lock !== null) return;
        const line = Math.max(nav.getBoundingClientRect().bottom + 100, innerHeight * 0.4);
        let cur = sections[0] ? sections[0].dataset.topic : '0';
        sections.forEach(s => { if (s.getBoundingClientRect().top <= line) cur = s.dataset.topic; });
        const se = document.scrollingElement || document.documentElement;
        if (sections.length && se.scrollTop + innerHeight >= se.scrollHeight - 4) cur = sections[sections.length - 1].dataset.topic;
        mark(cur);
      };
      const queue = () => { if (!raf) raf = requestAnimationFrame(update); };
      addEventListener('scroll', queue, {passive: true});
      addEventListener('resize', queue);
      years.addEventListener('click', e => {
        const a = e.target.closest('a[data-topic]');
        if (!a) return;
        mark(a.dataset.topic);
        lock = a.dataset.topic;
        clearTimeout(years._t);
        years._t = setTimeout(() => { lock = null; queue(); }, 900);
      });
      update();
    }
  }
})();
