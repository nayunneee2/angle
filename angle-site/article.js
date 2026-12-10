// Article reader: classified article body, reading tools, comparison rail and comments.
(() => {
  'use strict';
  const {topics, esc, href, bounded, stanceOf, intensityOf, titleTone, buildArticleSegments, spectrumSegments, segmentSignals, read, write} = window.Angle;
  const $ = s => document.querySelector(s);

  const params = new URLSearchParams(location.search);
  const t = bounded(params.get('topic'), topics.length);
  const topic = topics[t];
  const a = bounded(params.get('article'), topic.headlines.length, 2);
  const title = topic.headlines[a];
  const key = `angle:${t}:${a}`;
  const segments = buildArticleSegments(t, a);

  let statusTimer;
  function status(message) {
    $('#status-message').textContent = message;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => { $('#status-message').textContent = ''; }, 4200);
  }
  function save(k, value) {
    if (write(k, value)) return true;
    status('브라우저 저장 공간을 사용할 수 없습니다.');
    return false;
  }

  const paragraphs = (list, plainTag, plainClass, wrap) => list.map(s => s.type === 'plain'
    ? `<${plainTag} class="${plainClass}">${esc(s.text)}</${plainTag}>`
    : `<${wrap}><mark class="${s.type}">${esc(s.text)}</mark></${wrap}>`).join('');

  // ---- Article ----
  document.title = title + ' — Angle';
  const heading = $('.article-heading h1');
  heading.textContent = title;
  heading.classList.add('title-' + titleTone(t, a));
  const backLink = $('#back-link');
  backLink.replaceChildren();
  const backYear = document.createElement('span');
  backYear.className = 'back-year';
  const issueLabel = topic.monthly ? `${topic.month} Issue` : `${topic.year} Issue`;
  if (topic.monthly) {
    // November issues: "2026.11 Issue" sits a step smaller than the yearly labels, number and word alike.
    const num = document.createElement('span');
    num.className = 'back-num';
    // The dot gets a little room on each side.
    topic.month.split('.').forEach((part, i) => {
      if (i) { const dot = document.createElement('span'); dot.className = 'back-dot'; dot.textContent = '.'; num.append(dot); }
      num.append(part);
    });
    num.append(' Issue');
    backYear.append(num);
  } else backYear.textContent = issueLabel;
  const backTopic = document.createElement('span');
  backTopic.className = 'back-topic';
  backTopic.textContent = topic.name;
  backLink.append(backYear, backTopic);
  backLink.setAttribute('aria-label', `${issueLabel}, ${topic.name} 이슈 목록으로`);
  // November issues have their own archive page; yearly issues live on the issue page.
  const monthHref = topic.monthly ? `november.html?month=${topic.month}#issue-${t}` : '';
  $('#back-link').href = topic.monthly ? monthHref : `issues.html?topic=${t}#year-${topic.year}`;
  // The rail's bottom link returns to this article's year on the issue page.
  const issueLink = $('.home-link');
  if (issueLink && topic.monthly) {
    const mNum = Number(topic.month.split('.')[1]);
    const mName = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][mNum - 1];
    issueLink.href = monthHref; issueLink.textContent = `← ${mName} Issue`; issueLink.setAttribute('aria-label', `${mNum}월 이슈로`);
  }
  else if (issueLink) { issueLink.href = `issues.html?topic=${t}#year-${topic.year}`; issueLink.setAttribute('aria-label', `${topic.year} ${topic.name} 이슈 페이지로`); }
  $('.sidebar-description').textContent = topic.intro;
  const source = topic.sources && topic.sources[a];
  $('.article-meta').textContent = source ? `${source.publisher} · 작성일 ${source.date}` : '';
  $('#article-body').innerHTML = paragraphs(segments, 'p', 'plain-copy', 'p');
  if (location.hash === '#comments') requestAnimationFrame(() => $('#comments').scrollIntoView());

  // ---- Layer toggles (찬성 / 반대 / 사실 / 인터뷰) ----
  const hasType = (list, type) => list.some(s => s.type.split(' ').includes(type));
  // One rule for interviews everywhere. A segment's type lists its tags; 개인 인터뷰 (○) and 단체 인터뷰 (□)
  // are recognised by any of their spellings, and only segments with actual text count.
  const interviewTags = {
    personal: ['personal', 'individual', 'person', '개인', '개인인터뷰'],
    organization: ['organization', 'organisation', 'group', '단체', '단체인터뷰']
  };
  const interviewKinds = ['organization', 'personal'];
  const hasInterviewKind = (list, kind) => (list || []).some(seg =>
    seg && seg.text && String(seg.text).trim() &&
    String(seg.type).toLowerCase().replace(/인터뷰/g, '인터뷰 ').split(/[\s_-]+/).some(tag => interviewTags[kind].includes(tag.replace(/\s/g, ''))));
  const hasIndividualInterview = list => hasInterviewKind(list, 'personal');
  const hasGroupInterview = list => hasInterviewKind(list, 'organization');
  const kindTest = {personal: hasIndividualInterview, organization: hasGroupInterview};
  let interviewSource = null; // segments of the 선택 기사, or null when nothing is selected
  document.querySelectorAll('.reading-tools [data-view]').forEach(button => {
    const view = button.dataset.view;
    const present = kindTest[view] ? kindTest[view](segments) : hasType(segments, view);
    if (!present) {
      button.disabled = true;
      button.setAttribute('aria-pressed', 'false');
      button.title = '이 기사에는 해당 요소가 없습니다.';
    }
    button.addEventListener('click', () => {
      const on = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed', String(on));
      document.body.classList.toggle('hide-' + button.dataset.view, !on);
      // Turning an interview layer on brings that kind of interview into view: the 선택 기사's first,
      // otherwise the main article's (○ → 개인 인터뷰 marks, □ → 단체 인터뷰 marks).
      const kind = button.dataset.view;
      if (on && kindTest[kind]) {
        const fromSelected = interviewSource && kindTest[kind](interviewSource);
        const mark = document.querySelector(fromSelected ? `.map-detail mark.${kind}` : `#article-body mark.${kind}`);
        if (mark) {
          mark.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center'});
          mark.animate([{outline: '2px solid transparent', outlineOffset: '2px'}, {outline: '2px solid #3d3d37', outlineOffset: '2px'}, {outline: '2px solid transparent', outlineOffset: '2px'}], {duration: 1200});
        }
      }
    });
  });

  // Interview buttons light up when the main article OR the 선택 기사 has that kind of interview;
  // with nothing selected, only the main article counts.
  function syncInterviewButtons(selectedSegments) {
    interviewSource = selectedSegments;
    interviewKinds.forEach(kind => {
      const button = $(`.reading-tools [data-view="${kind}"]`);
      if (!button) return;
      const label = kind === 'personal' ? '개인 인터뷰' : '단체 인터뷰';
      const active = kindTest[kind](segments) || (selectedSegments ? kindTest[kind](selectedSegments) : false);
      if (active) {
        const wasUnavailable = button.disabled;
        button.disabled = false;
        button.removeAttribute('title');
        if (wasUnavailable) {
          button.setAttribute('aria-pressed', 'true');
          document.body.classList.remove('hide-' + kind);
        }
      } else {
        button.disabled = true;
        button.setAttribute('aria-pressed', 'false');
        button.title = selectedSegments ? `현재 기사와 선택한 기사에 ${label}가 없습니다.` : `이 기사에는 ${label}가 없습니다.`;
        document.body.classList.remove('hide-' + kind);
      }
    });
  }

  // ---- Comparison rail: 찬성 5 · 현재 기사 · 반대 5 ----
  // The article being read is always the centre row; the selected article's detail opens directly beneath the selected row. Above, five
  // 찬성 reports run from the strongest view down to the closest; below, five 반대 reports run from the
  // closest down to the strongest. Clicking any row makes it the selected article and re-centres the map.
  const horizontal = $('.horizontal-map');
  const detail = $('.comparison-caption');
  const stanceNameOf = i => ({positive: '찬성', negative: '반대', fact: '사실'})[stanceOf(i)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function pickFive(list, keep) {
    const picked = [...list];
    // With six candidates, drop one from the middle of the run, preferring a repeated publisher;
    // the article being read (keep) is never the one dropped.
    while (picked.length > 5) {
      const mid = Math.floor(picked.length / 2);
      // Reports with a 개인 인터뷰 are rare, so they are kept too, so the ○ layer can always be compared.
      const personalOf = k => hasIndividualInterview(picked[k] === a ? segments : buildArticleSegments(t, picked[k]));
      let order = picked.map((_, k) => k).filter(k => picked[k] !== keep)
        .sort((x, y) => Math.abs(x - mid) - Math.abs(y - mid));
      if (order.some(k => !personalOf(k))) order = order.filter(k => !personalOf(k));
      const pub = k => (topic.sources[picked[k]] || {}).publisher;
      const dup = order.find(k => picked.some((o, m) => m !== k && pub(m) === pub(k)));
      picked.splice(dup !== undefined ? dup : order[0], 1);
    }
    return picked;
  }
  function layoutFor(sel) {
    const others = topic.headlines.map((_, i) => i).filter(i => i !== sel);
    const pro = pickFive(others.filter(i => stanceOf(i) === 'positive')
      .sort((x, y) => intensityOf(t, y) - intensityOf(t, x) || x - y), a);
    const con = pickFive(others.filter(i => stanceOf(i) === 'negative')
      .sort((x, y) => Math.abs(intensityOf(t, x)) - Math.abs(intensityOf(t, y)) || x - y), a);
    return {pro, con};
  }
  // One button per article, built once and re-ordered on each selection (so rows can glide to place).
  const rows = new Map();
  const rowFor = i => {
    if (!rows.has(i)) {
      const b = document.createElement('button');
      b.className = 'map-row';
      b.dataset.compare = i;
      b.dataset.current = String(i === a);
      b.innerHTML = `<span class="signal-line" aria-hidden="true">${segmentSignals(spectrumSegments(t, i, i === a ? segments : buildArticleSegments(t, i)))}</span><span class="map-frame" aria-hidden="true"></span>`;
      rows.set(i, b);
    }
    return rows.get(i);
  };
  const proLabel = document.createElement('p');
  proLabel.className = 'map-side-label';
  proLabel.dataset.side = 'positive';
  proLabel.setAttribute('aria-hidden', 'true');
  proLabel.innerHTML = '<b>찬성 5</b><span>위로 갈수록 강한 찬성</span>';
  const conLabel = proLabel.cloneNode();
  conLabel.dataset.side = 'negative';
  conLabel.innerHTML = '<b>반대 5</b><span>아래로 갈수록 강한 반대</span>';
  detail.classList.add('map-detail');
  // '기사 선택 나가기': closes the detail and clears the selection, back to the plain comparison view
  // centred on the article being read.
  const exitButton = document.createElement('button');
  exitButton.type = 'button';
  exitButton.className = 'map-exit';
  exitButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg><span aria-hidden="true">접기</span>';
  exitButton.setAttribute('aria-label', '기사 선택 나가기');
  exitButton.title = '기사 선택 나가기';
  exitButton.addEventListener('click', () => exitSelection());
  detail.prepend(exitButton);

  function fillDetail(i) {
    const caption = detail.querySelector('h3');
    caption.textContent = topic.headlines[i];
    caption.className = 'title-' + titleTone(t, i);
    const compareSegments = i === a ? segments : buildArticleSegments(t, i);
    detail.querySelector('p').innerHTML = paragraphs(compareSegments, 'span', 'comparison-plain', 'span');
    syncInterviewButtons(compareSegments);
    $('#comparison-link').href = href(t, i);
  }

  // Re-order the map around a centre article: 찬성 5, centre row, detail, 반대 5.
  // FLIP: remember where each row was, re-order, then let rows glide from old to new positions.
  function arrange(centre, animate) {
    const {pro, con} = layoutFor(centre);
    const before = new Map([...rows].map(([k, el]) => [k, el.isConnected ? el.getBoundingClientRect().top : null]));
    const order = [proLabel, ...pro.map(rowFor), rowFor(centre), detail, ...con.map(rowFor), conLabel];
    order.forEach(el => horizontal.append(el));
    [...horizontal.children].forEach(el => { if (!order.includes(el)) el.remove(); });
    pro.forEach((k, n) => { const b = rowFor(k); b.dataset.side = 'positive'; b.setAttribute('aria-label', `찬성 ${n + 1}${k === a ? ' · 읽고 있는 기사' : ''}: ${topic.headlines[k]}`); });
    con.forEach((k, n) => { const b = rowFor(k); b.dataset.side = 'negative'; b.setAttribute('aria-label', `반대 ${n + 1}${k === a ? ' · 읽고 있는 기사' : ''}: ${topic.headlines[k]}`); });
    const c = rowFor(centre);
    c.dataset.side = 'current';
    c.setAttribute('aria-label', `가운데 기준 기사(${stanceNameOf(centre)})${centre === a ? ' · 읽고 있는 기사' : ''}: ${topic.headlines[centre]}`);
    if (!animate || reduceMotion) return;
    order.forEach(el => {
      if (!el.dataset || el.dataset.compare === undefined) return;
      const was = before.get(Number(el.dataset.compare));
      const now = el.getBoundingClientRect().top;
      if (was === null || was === undefined) { el.animate([{opacity: 0}, {opacity: 1}], {duration: 260, easing: 'ease-out'}); return; }
      if (Math.abs(was - now) < 1) return;
      const z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
      el.animate([{transform: `translateY(${(was - now) / z}px)`}, {transform: 'none'}], {duration: 380, easing: 'cubic-bezier(.22,.72,.2,1)'});
    });
  }
  function markSelected(i) {
    rows.forEach((b, k) => {
      const on = k === i;
      b.setAttribute('aria-pressed', String(on));
      b.dataset.selected = String(on);
    });
  }

  // The article being read always stays in the centre row. Clicking a row marks it as the 선택 기사
  // and opens the detail directly beneath that row (the previous detail closes first).
  let selected = null, swapTimer;
  function openUnder(i) {
    const row = rowFor(i);
    if (row.nextSibling !== detail) horizontal.insertBefore(detail, row.nextSibling);
    fillDetail(i);
    detail.hidden = false;
    detail.classList.remove('is-closing', 'is-swapping');
    if (reduceMotion) return;
    const h = detail.scrollHeight;
    detail.animate([{height: '0px', opacity: 0, overflow: 'hidden'}, {height: h + 'px', opacity: 1, overflow: 'hidden'}],
      {duration: 320, easing: 'cubic-bezier(.22,.72,.2,1)'});
  }
  function select(i, first = false) {
    if (i === selected) {
      // Same 선택 기사 clicked again: an open detail folds away (same as '접기'); a closed one reopens.
      if (detail.hidden || detail.classList.contains('is-closing')) { clearTimeout(swapTimer); openUnder(i); }
      else exitSelection();
      return;
    }
    const wasOpen = selected !== null;
    selected = i;
    if (first) arrange(a, false);
    markSelected(i);
    setGuide(false);
    syncInterviewButtons(i === a ? segments : buildArticleSegments(t, i));
    clearTimeout(swapTimer);
    if (first || !wasOpen || reduceMotion) { openUnder(i); if (first) detail.getAnimations().forEach(x => x.finish()); return; }
    // Close the open detail with a short fade, then open it under the newly selected row.
    detail.classList.add('is-closing');
    swapTimer = setTimeout(() => openUnder(i), 160);
  }
  function exitSelection() {
    if (selected === null) return;
    selected = null;
    clearTimeout(swapTimer);
    syncInterviewButtons(null);
    const done = () => {
      detail.hidden = true;
      detail.classList.remove('is-closing', 'is-swapping');
      markSelected(null);
      horizontal.insertBefore(detail, rowFor(a).nextSibling);
      setGuide(true);
      rowFor(a).focus({preventScroll: true});
    };
    if (reduceMotion) return done();
    detail.classList.add('is-closing');
    swapTimer = setTimeout(done, 240);
  }
  // Start with nothing selected: the map shows 찬성 5 · 현재 기사 · 반대 5 and the guide above it;
  // the first click on a row starts the comparison.
  const guide = $('.compare-guide');
  const setGuide = on => { if (guide) guide.classList.toggle('is-compact', !on); document.body.classList.toggle('compare-idle', on); };
  arrange(a, false);
  markSelected(null);
  detail.hidden = true;
  setGuide(true);
  horizontal.addEventListener('click', e => {
    const b = e.target.closest('[data-compare]');
    if (b) select(Number(b.dataset.compare));
  });
  horizontal.addEventListener('keydown', e => { if (e.key === 'Escape') exitSelection(); });

  // Other Angles: the filter lists the other years' issues; the chosen issue shows three random
  // articles from it — one 찬성, one 반대, one 사실 where possible (cards keep their stance colour).
  const stanceNames = {positive: '찬성', negative: '반대', fact: '사실'};
  const otherTopics = topics.map((_, i) => i).filter(i => i !== t && !topics[i].monthly);
  let relatedTopic = otherTopics[0];
  const filterBox = $('.angle-filter');
  filterBox.setAttribute('aria-label', '연도별 이슈로 보기');
  filterBox.innerHTML = otherTopics.map(ot =>
    `<button type="button" data-topic="${ot}" aria-pressed="false"><b>${topics[ot].year}</b><span>${esc(topics[ot].name)}</span></button>`).join('');
  function pickRelated() {
    const shuffled = topics[relatedTopic].headlines.map((_, i) => i).sort(() => Math.random() - .5);
    const picked = [];
    ['positive', 'fact', 'negative'].forEach(stance => {
      const i = shuffled.find(j => stanceOf(j) === stance && !picked.includes(j));
      if (i !== undefined) picked.push(i);
    });
    for (const i of shuffled) { if (picked.length >= 3) break; if (!picked.includes(i)) picked.push(i); }
    // Cards read 찬성 → 사실 → 반대, so the 사실 card sits in the middle.
    const rank = {positive: 0, fact: 1, negative: 2};
    return picked.slice(0, 3).sort((x, y) => rank[stanceOf(x)] - rank[stanceOf(y)]).map(i => ({stance: stanceOf(i), ot: relatedTopic, i}));
  }
  function cardHtml({stance, ot, i}) {
    const other = topics[ot];
    const source = other.sources && other.sources[i];
    const preview = (other.summaries && other.summaries[i]) || other.intro;
    return `<a class="angle-card" data-stance="${stance}" href="${href(ot, i)}" aria-label="${stanceNames[stance]} 관점 · ${esc(other.headlines[i])}">
        <span class="angle-card-topic">${other.year} · ${esc(other.name)}</span>
        <span class="angle-card-title">${esc(other.headlines[i])}</span>
        <span class="angle-card-preview">${esc(preview)}</span>
        ${source ? `<span class="angle-card-source">${esc(source.publisher)} · ${esc(source.date)}</span>` : ''}
      </a>`;
  }
  function renderRelated() {
    $('.cross-list').innerHTML = pickRelated().map(cardHtml).join('');
    filterBox.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.topic) === relatedTopic)));
  }
  filterBox.addEventListener('click', e => {
    const b = e.target.closest('[data-topic]');
    if (b) { relatedTopic = Number(b.dataset.topic); renderRelated(); }
  });
  $('.cross-shuffle').addEventListener('click', renderRelated);
  renderRelated();

  // ---- Tools ----
  const bookmark = $('#bookmark');
  let saved = read(key + ':bookmark', false) === true;
  function paintBookmark() {
    bookmark.setAttribute('aria-pressed', String(saved));
    bookmark.querySelector('span').textContent = saved ? '저장됨' : '북마크';
  }
  paintBookmark();
  bookmark.addEventListener('click', () => {
    if (!save(key + ':bookmark', !saved)) return;
    saved = !saved;
    paintBookmark();
    status(saved ? '이 브라우저에 기사를 저장했습니다.' : '북마크를 해제했습니다.');
  });

  // 기사 신고: saved per article in this browser; pressing again cancels it.
  const report = $('#report');
  let reported = read(key + ':reported', false) === true;
  function paintReport() {
    report.setAttribute('aria-pressed', String(reported));
    report.querySelector('span').textContent = reported ? '신고됨' : '신고하기';
  }
  paintReport();
  report.addEventListener('click', () => {
    if (!save(key + ':reported', !reported)) return;
    reported = !reported;
    paintReport();
    status(reported ? '이 기사를 신고했습니다. 다시 누르면 취소됩니다.' : '기사 신고를 취소했습니다.');
  });

  $('#share').addEventListener('click', async () => {
    try {
      if (navigator.share) { await navigator.share({title, url: location.href}); return; }
      await navigator.clipboard.writeText(location.href);
      status('기사 링크를 복사했습니다.');
    } catch (e) {
      if (e.name !== 'AbortError') status('링크 복사가 지원되지 않습니다. 주소창의 링크를 복사해주세요.');
    }
  });

  // Text size: start from the size the body text is drawn at, step by 2px, and apply it to the
  // article body (and its paragraphs) through --article-font while body.font-scaled is set.
  const bodyCopy = () => document.querySelector('#article-body p') || $('#article-body');
  let fontSize = Math.round(parseFloat(getComputedStyle(bodyCopy()).fontSize)) || 18;
  const baseFont = fontSize;
  function font(delta) {
    fontSize = Math.min(baseFont + 8, Math.max(baseFont - 4, fontSize + delta));
    document.documentElement.style.setProperty('--article-font', fontSize + 'px');
    document.body.classList.toggle('font-scaled', fontSize !== baseFont);
    $('#font-up').disabled = fontSize === baseFont + 8;
    $('#font-down').disabled = fontSize === baseFont - 4;
    status('글자 크기 ' + fontSize + 'px');
  }
  $('#font-up').addEventListener('click', () => font(2));
  $('#font-down').addEventListener('click', () => font(-2));

  const listen = $('#listen');
  let speaking = false;
  function speechState(value) {
    speaking = value;
    listen.setAttribute('aria-pressed', String(value));
    listen.querySelector('span').textContent = value ? '듣기 중지' : '음성 듣기';
  }
  if (!('speechSynthesis' in window)) {
    listen.disabled = true;
    listen.title = '이 브라우저는 음성 읽기를 지원하지 않습니다.';
  } else {
    listen.addEventListener('click', () => {
      if (speaking) { speechSynthesis.cancel(); speechState(false); return; }
      const utterance = new SpeechSynthesisUtterance(title + '. ' + segments.map(s => s.text).join(' '));
      utterance.lang = 'ko-KR';
      utterance.rate = .95;
      utterance.onend = () => speechState(false);
      utterance.onerror = () => { speechState(false); status('음성 재생을 완료하지 못했습니다. 브라우저의 음성 지원을 확인해주세요.'); };
      speechSynthesis.cancel();
      speechSynthesis.speak(utterance);
      speechState(true);
    });
    window.addEventListener('pagehide', () => speechSynthesis.cancel());
  }

  // ---- Comments ----
  const exampleNotes = [
    {nickname: '초록시선', stance: 'positive', createdAt: '2026-09-23T09:14:00+09:00', text: '빠른 개발이 일상 회복의 가능성을 보여줬다는 점이 인상적이에요.',
      replies: [{nickname: '느린뉴스', stance: 'neutral', createdAt: '2026-09-23T09:31:00+09:00', text: '기대와 함께 안전성 정보도 계속 확인해야 할 것 같아요.'}]},
    {nickname: '느린뉴스', stance: 'negative', createdAt: '2026-09-23T10:02:00+09:00', text: '효과만큼 안전성과 부작용 정보도 충분히 확인해야 한다고 생각합니다.',
      replies: [
        {nickname: '모서리', stance: 'positive', createdAt: '2026-09-23T10:18:00+09:00', text: '맞아요. 두 관점을 함께 볼 수 있어서 좋았습니다.'},
        {nickname: '노란시선', stance: 'negative', createdAt: '2026-09-23T10:27:00+09:00', text: '편의성과 함께 적용 대상이 겪는 제한도 더 살펴보고 싶어요.'}
      ]},
    {nickname: '모서리', stance: 'positive', createdAt: '2026-09-23T11:06:00+09:00', text: '서로 다른 관점을 같은 화면에서 비교할 수 있어 이해하기 쉬웠어요.'}
  ];
  let notes = read(key + ':notes', []);
  if (!Array.isArray(notes)) notes = [];
  notes = notes.filter(n => n && typeof n.text === 'string' && ['positive', 'negative'].includes(n.stance));

  const timeFormat = new Intl.DateTimeFormat('ko-KR', {year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'});
  const formatTime = value => {
    const date = new Date(value || '');
    return Number.isNaN(date.getTime()) ? '저장된 댓글' : timeFormat.format(date);
  };
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function avatar(name, small = false) {
    const node = el('span', 'comment-avatar' + (small ? ' small' : ''), (name || 'A').trim().slice(0, 1).toUpperCase());
    node.setAttribute('aria-hidden', 'true');
    return node;
  }
  function timeEl(value) {
    const node = el('time', '', formatTime(value));
    node.dateTime = value || '';
    return node;
  }
  function reportButton(id) {
    const reportKey = key + ':reported:' + id;
    const button = el('button', 'comment-report');
    button.type = 'button';
    const paint = () => {
      const reported = read(reportKey, false) === true;
      button.textContent = reported ? '신고 취소' : '신고하기';
      button.setAttribute('aria-pressed', String(reported));
    };
    paint();
    button.addEventListener('click', () => {
      const next = read(reportKey, false) !== true;
      if (save(reportKey, next)) { paint(); status(next ? '신고가 접수되었습니다.' : '신고를 취소했습니다.'); }
    });
    return button;
  }

  function paintNotes() {
    const all = [
      ...exampleNotes.map((n, i) => ({...n, commentId: 'example-' + i})),
      ...notes.map((n, i) => ({...n, userIndex: i, commentId: 'user-' + i}))
    ];
    $('.my-views').replaceChildren(...all.map(note => {
      const card = el('article', 'view-note');
      const header = el('header', 'comment-author');
      const nameLine = el('div', 'comment-name-line');
      nameLine.append(el('b', '', note.nickname || 'ANGLE'), el('span', 'comment-stance', note.stance === 'positive' ? '찬성 의견' : '반대 의견'));
      const identity = el('div', 'comment-identity');
      identity.append(nameLine, timeEl(note.createdAt));
      const actions = el('div', 'comment-actions');
      actions.append(reportButton(note.commentId));
      header.append(avatar(note.nickname), identity, actions);
      const body = el('div', 'comment-body ' + note.stance);
      body.append(el('p', '', note.text));
      card.append(header, body);

      (note.replies || []).forEach((item, replyIndex) => {
        const reply = el('div', 'comment-reply ' + (item.stance || 'positive'));
        const meta = el('div', 'reply-meta');
        meta.append(avatar(item.nickname, true), el('small', '', '↳ ' + (item.nickname || '답글')), timeEl(item.createdAt), reportButton(note.commentId + '-reply-' + replyIndex));
        reply.append(meta, el('p', '', item.text));
        card.append(reply);
      });

      if (Number.isInteger(note.userIndex)) {
        const remove = el('button', 'comment-remove', '삭제');
        remove.type = 'button';
        remove.setAttribute('aria-label', `${note.userIndex + 1}번째 댓글 삭제`);
        remove.addEventListener('click', () => {
          const next = notes.filter((_, j) => j !== note.userIndex);
          if (save(key + ':notes', next)) { notes = next; paintNotes(); status('댓글을 삭제했습니다.'); }
        });
        actions.append(remove);
      }
      return card;
    }));
  }
  paintNotes();

  const form = $('#view-form');
  const input = $('#view-text');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) { input.setCustomValidity('댓글을 입력해주세요.'); input.reportValidity(); return; }
    input.setCustomValidity('');
    const next = [...notes, {text, stance: new FormData(form).get('stance'), nickname: 'ANGLE', createdAt: new Date().toISOString()}];
    if (save(key + ':notes', next)) {
      notes = next;
      paintNotes();
      form.reset();
      status('댓글을 이 브라우저에 저장했습니다.');
    }
  });
  input.addEventListener('input', () => input.setCustomValidity(''));

  // Clicking a selected stance again clears it.
  form.querySelectorAll('fieldset label').forEach(label => {
    const radio = label.querySelector('input[type="radio"]');
    label.addEventListener('pointerdown', () => { label.dataset.wasChecked = String(radio.checked); });
    label.addEventListener('click', e => {
      if (label.dataset.wasChecked === 'true') {
        e.preventDefault();
        setTimeout(() => {
          radio.checked = false;
          radio.dispatchEvent(new Event('change', {bubbles: true}));
          radio.focus();
          label.dataset.wasChecked = 'false';
        }, 0);
      } else {
        label.dataset.wasChecked = String(radio.checked);
      }
    });
  });
})();
