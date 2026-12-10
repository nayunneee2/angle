// ANGLE page guide — taught on the real page.
// Each step spotlights a real element on screen (its real colours, rows, icons and buttons),
// dims the rest lightly, and pins a small note beside it with a thin connecting line.
// Some steps ask the reader to click the real element; the page reacts as it always does and the
// guide moves on. Closing the guide never resets the page: whatever was opened stays open.
(() => {
  'use strict';
  const body = document.body;
  const page = body.classList.contains('article-page') ? 'article'
    : body.classList.contains('november-page') ? 'november'
    : body.classList.contains('archive-page') ? 'issues'
    : document.querySelector('.hero .hero-logo') ? 'home' : null;
  if (!page) return;


  const $ = s => document.querySelector(s);
  const visible = el => !!el && !el.hidden && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';

  // The same fills the article rows use (articles.js → segmentSignals), so the note shows identical colours.
  const FILL = {
    positive: '#c2f7cb',
    factPositive: 'linear-gradient(135deg,#fff 0 49.5%,#c2f7cb 50.5% 100%)',
    fact: '#fff',
    factNegative: 'linear-gradient(135deg,#fff 0 49.5%,#ffffc8 50.5% 100%)',
    negative: '#ffffc8'
  };
  // …and the fills the article text itself uses (pages.css → .article-body mark), for the detail steps.
  const BODY = {
    fact: '#fff', positive: '#c0efc1', negative: '#ffffc7',
    factPositive: 'linear-gradient(to bottom,#fff 0 44%,#c0efc1 44% 100%)',
    factNegative: 'linear-gradient(to bottom,#fff 0 44%,#ffffc7 44% 100%)'
  };
  const textKey = (k, name) => `<li><i class="ag-sw" style="background:${BODY[k]}"></i><b>${name}</b></li>`;
  const key = (k, name) => `<li><i class="ag-sw" style="background:${FILL[k]}"></i><b>${name}</b></li>`;
  const colorKey = `<ul class="ag-key">${key('positive', '찬성')}${key('factPositive', '사실 + 찬성')}${key('fact', '사실')}${key('factNegative', '사실 + 반대')}${key('negative', '반대')}</ul>`;
  const circle = '<svg class="ag-shape" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/></svg>';
  const square = '<svg class="ag-shape" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16"/></svg>';

  // Article page state, read from the real DOM -------------------------------------------
  const detailOpen = () => { const d = $('.comparison-caption'); return visible(d) && !d.classList.contains('is-closing'); };
  const selectedRow = () => $('.map-row[data-selected="true"]');
  const detailMarks = () => detailOpen() ? [...document.querySelectorAll('.comparison-caption mark')] : [];
  const interviewState = kind => { const b = $(`.layer-tools [data-view="${kind}"]`); return b && !b.disabled ? '지금 활성' : '지금 비활성'; };

  const GUIDES = {
    article: [
      {
        target: () => [$('.horizontal-map')], tag: '기사 컬러 바', side: 'left',
        title: '컬러로 기사의 관점을 확인해보세요.',
        html: () => `${colorKey}<p class="ag-note">컬러는 기사의 옳고 그름이 아니라 기사 안에 드러난 관점과 정보의 성격을 나타냅니다.</p>`
      },
      {
        target: () => [$('.horizontal-map')], tag: '기사 선택', side: 'left', mode: 'click',
        title: '비교하고 싶은 기사를 선택해보세요.',
        html: () => `<p>컬러 바를 클릭하면 선택한 기사가 <b>현재 기사</b>와 비교할 수 있는 위치에 열립니다.</p>`,
        done: () => detailOpen() && !!selectedRow()
      },
      {
        target: () => [$('.map-row[data-current="true"]'), selectedRow()],
        tag: '현재 기사 · 선택 기사', side: 'left',
        title: '선택한 기사는 여기에서 현재 기사와 나란히 비교할 수 있습니다.',
        html: () => `<p><b>현재 기사</b> 표시는 지금 읽고 있는 기사, <b>선택 기사</b> 표시는 방금 고른 기사예요. 선택 기사 줄 바로 아래에 기사 상세 내용이 펼쳐졌습니다.</p><p>같은 컬러 바를 다시 누르면 상세 내용이 접히고, 한 번 더 누르면 다시 열려요.</p>`
      },
      {
        target: () => [$('.comparison-caption h3'), $('.comparison-caption .comparison-plain')],
        tag: '기사 상세 · 기본 정보', side: 'left',
        title: '선택한 기사의 기본 정보와 내용을 확인할 수 있습니다.',
        html: () => `<p>제목 아래 첫 문단에서 <b>언론사</b>와 <b>작성 날짜</b>, 원문 기사 제목을 확인하고, 이어지는 문단에서 기사 내용을 읽을 수 있어요. 맨 아래 <b>이 기사 읽기 ↗</b>를 누르면 이 기사의 페이지로 이동합니다.</p>`
      },
      {
        target: () => { const m = detailMarks(); const f = m.find(x => x.classList.contains('fact') && !x.classList.contains('fact-backed')); const o = m.find(x => !x.classList.contains('fact') && (x.classList.contains('positive') || x.classList.contains('negative'))); return [f || m[0], o].filter(Boolean); },
        tag: '사실 · 의견', side: 'left',
        title: '기사 안의 사실과 의견을 구분해서 살펴볼 수 있습니다.',
        html: () => `<ul class="ag-key">${textKey('fact', '흰 배경 — 확인된 사실')}${textKey('positive', '초록 배경 — 찬성 의견')}${textKey('negative', '노랑 배경 — 반대 의견')}</ul><p>문장마다 배경색이 칠해져 있어 어디까지가 사실이고 어디부터가 해석인지 바로 보여요. 위쪽 <b>관점 표시</b>에서 사실 · 찬성 · 반대를 끄고 켜서 하나씩 볼 수도 있어요.</p>`
      },
      {
        target: () => { const m = detailMarks(); const b = m.find(x => x.classList.contains('fact-backed')); return [b || m[0]].filter(Boolean); },
        tag: '관점 · 근거', side: 'left',
        title: '기사에 나타난 관점과 그 근거를 확인해보세요.',
        html: () => `<ul class="ag-key">${textKey('factPositive', '사실 + 찬성 — 사실을 근거로 한 찬성')}${textKey('factNegative', '사실 + 반대 — 사실을 근거로 한 반대')}</ul><p>윗부분은 흰색, 아랫부분에 색이 칠해진 문장은 사실을 근거로 찬성하거나 반대하는 문장이에요. 네모 테두리 문장은 단체 인터뷰, 둥근 점선 테두리 문장은 개인 인터뷰에서 나온 목소리입니다.</p>`
      },
      {
        target: () => { const r = selectedRow(); return [r && r.querySelector('.signal-line')]; },
        tag: '선택 기사 컬러 바', side: 'left',
        title: '컬러 바는 기사 문장의 흐름을 그린 그래프예요.',
        html: () => `<p>선택 기사의 컬러 바는 방금 읽은 상세 내용을 처음부터 끝까지 순서대로 나눈 것입니다. 칸의 색은 그 부분의 관점, 반으로 나뉜 칸은 사실을 근거로 한 해석, <b>○ □</b> 칸은 인터뷰가 나온 위치를 나타내요.</p>`
      },
      {
        target: () => [$('.layer-tools [data-view="organization"]'), $('.layer-tools [data-view="personal"]')],
        tag: '인터뷰 아이콘', side: 'bottom',
        title: '기사와 연결된 인터뷰가 있을 때 아이콘이 활성화됩니다.',
        html: () => `<ul class="ag-voices"><li>${circle}<b>개인의 목소리</b><span>개인 인터뷰 · ${interviewState('personal')}</span></li><li>${square}<b>단체의 목소리</b><span>단체 인터뷰 · ${interviewState('organization')}</span></li></ul>
          <p>활성화된 아이콘을 누르면 기사와 관련된 인터뷰를 확인할 수 있습니다. 현재 기사와 선택 기사 중 인터뷰가 있는 쪽을 기준으로 켜져요.</p>`
      },
      {
        target: () => detailOpen() ? [$('.map-exit')] : [$('.horizontal-map')],
        tag: () => detailOpen() ? '기사 선택 나가기' : '', side: 'left', mode: 'finish',
        clickable: () => detailOpen(),
        title: () => detailOpen() ? '비교를 끝내고 싶다면 기사 선택 나가기를 눌러주세요.' : '이제 여러 기사를 직접 비교해보세요.',
        html: () => detailOpen()
          ? `<p><b>^ 접기</b>를 누르면 상세 내용이 닫히고 선택이 해제되어 기본 비교 화면으로 돌아갑니다. 계속 비교하려면 그대로 시작해도 돼요.</p><p class="ag-note">이제 여러 기사를 직접 비교해보세요.</p>`
          : `<p>컬러 바를 눌러 언제든 다시 비교를 시작할 수 있습니다.</p>`
      }
    ],
    home: [
      {
        target: () => [$('#new .cards')], tag: '지금 읽는 쟁점', side: 'top', align: 'end',
        title: '월별 이슈도 비교해보세요.',
        html: () => `<p>왼쪽부터 9월·10월·11월의 대표 이슈예요. 카드 위쪽에 이슈 이름이 있고, 들어올 때마다 그 이슈의 기사 중 하나가 무작위로 보입니다. 카드를 누르면 기사 페이지에서 찬성·사실·반대 보도를 나란히 비교할 수 있습니다.</p>`
      },
      {
        target: () => [$('#issues .issue-board')], tag: '다시 보는 쟁점', side: 'top', align: 'end', mode: 'finish',
        title: '연도별 이슈를 컬러로 훑어보세요.',
        html: () => `<p>제목 바의 색이 기사의 관점이에요. 초록은 찬성, 흰색은 사실, 노랑은 반대입니다.</p><p>위쪽 탭에서 연도를 고르고, 기사 제목을 누르면 기사 페이지로 이동합니다. 위쪽 메뉴의 Articles를 누르면 이슈 페이지로 바로 이동합니다.</p>`
      }
    ],
    issues: [
      {
        target: () => [$('.archive-nav-years')], tag: '연도', side: 'bottom',
        title: '연도를 눌러 그 해의 이슈로 이동하세요.',
        html: () => `<p>지금 보고 있는 연도에는 밑줄이 생깁니다.</p>`
      },
      {
        target: () => [$('.archive-nav-stance')], tag: '관점', side: 'bottom',
        title: '관점으로 기사를 걸러볼 수 있어요.',
        html: () => `<p>전체 · 찬성 · 사실 · 반대를 누르면 모든 연도의 기사가 한 번에 걸러집니다.</p>`
      },
      {
        target: () => [$('.archive-item .signal-line')], tag: '컬러 줄', side: 'bottom',
        title: '제목 위 컬러 줄이 기사의 관점입니다.',
        html: () => `${colorKey}<p>○ 개인 · □ 단체 인터뷰가 있는 부분도 함께 표시돼요. 제목을 누르면 기사 페이지로 이동합니다.</p>`
      },
      {
        target: () => [$('.archive-item .article-actions')], tag: '기사 도구', side: 'right', mode: 'finish', clickable: () => true,
        title: '⋮ 를 눌러보세요.',
        html: () => `<p>북마크 · 공유 · 기사 제외 도구가 열립니다.</p><p class="ag-note">이제 이슈를 직접 둘러보세요.</p>`
      }
    ]
  };
  // The November page is the same archive, with issues in place of years.
  GUIDES.november = [{
    target: () => [$('.archive-nav-years')], tag: '월별 이슈', side: 'bottom',
    title: '이슈를 눌러 해당 이슈로 이동하세요.',
    html: () => `<p>이 달에 크게 다뤄진 이슈예요. 지금 보고 있는 이슈에는 밑줄이 생깁니다.</p>`
  }, ...GUIDES.issues.slice(1)];
  const steps = GUIDES[page];
  const zoom = () => parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
  const val = (v, ...a) => typeof v === 'function' ? v(...a) : v;

  // 사용법 button --------------------------------------------------------------------------
  const help = document.createElement('button');
  help.type = 'button';
  help.className = 'ag-help';
  help.setAttribute('aria-label', '이 페이지 사용법 보기');
  help.innerHTML = '<span aria-hidden="true">?</span>사용법';
  body.appendChild(help);
  help.addEventListener('click', () => open());
  // Always in the bottom-right corner, on every page.
  help.classList.add('is-corner');

  // Guide layer ------------------------------------------------------------------------------
  let layer = null, box, spot, link, blocks, cover, step = 0, loop = 0, lastHtml = '', waitTimer = 0;
  // Move focus into the note only for keyboard users, so mouse clicks don't leave a focus ring.
  let usingKeys = false;
  addEventListener('keydown', () => { usingKeys = true; }, true);
  addEventListener('pointerdown', () => { usingKeys = false; }, true);
  const els = () => (val(steps[step].target) || []).filter(visible);

  function unionRect(list) {
    const z = zoom();
    const rs = list.map(e => e.getBoundingClientRect()).filter(r => r.width || r.height);
    if (!rs.length) return null;
    const l = Math.min(...rs.map(r => r.left)) / z, t = Math.min(...rs.map(r => r.top)) / z;
    const r = Math.max(...rs.map(r => r.right)) / z, b = Math.max(...rs.map(r => r.bottom)) / z;
    return {left: l, top: t, right: r, bottom: b, width: r - l, height: b - t};
  }

  function frame() {
    loop = requestAnimationFrame(frame);
    if (!layer) return;
    const s = steps[step];
    const z = zoom(), vw = (document.documentElement.clientWidth || innerWidth) / z, vh = (document.documentElement.clientHeight || innerHeight) / z;
    const r = unionRect(els());
    const pad = 6;
    const hole = r && {l: r.left - pad, t: r.top - pad, r: r.right + pad, b: r.bottom + pad};
    layer.classList.toggle('has-spot', !!hole);
    if (hole) {
      Object.assign(spot.style, {left: hole.l + 'px', top: hole.t + 'px', width: hole.r - hole.l + 'px', height: hole.b - hole.t + 'px'});
      // Blockers around the hole keep the page from being clicked by mistake.
      const [bt, bb, bl, br] = blocks;
      Object.assign(bt.style, {left: 0, top: 0, width: '100%', height: Math.max(0, hole.t) + 'px'});
      Object.assign(bb.style, {left: 0, top: hole.b + 'px', width: '100%', height: Math.max(0, vh - hole.b) + 'px'});
      Object.assign(bl.style, {left: 0, top: hole.t + 'px', width: Math.max(0, hole.l) + 'px', height: hole.b - hole.t + 'px'});
      Object.assign(br.style, {left: hole.r + 'px', top: hole.t + 'px', width: Math.max(0, vw - hole.r) + 'px', height: hole.b - hole.t + 'px'});
      const open = s.mode === 'click' || !!val(s.clickable);
      Object.assign(cover.style, open ? {display: 'none'} : {display: 'block', left: hole.l + 'px', top: hole.t + 'px', width: hole.r - hole.l + 'px', height: hole.b - hole.t + 'px'});
      const em = spot.querySelector('em');
      em.textContent = val(s.tag) || '';
      // Keep the name tag on screen: hang it from the right corner when the element sits at the right edge.
      const flip = hole.l + em.offsetWidth > vw - 8;
      em.style.left = flip ? 'auto' : '-1px';
      em.style.right = flip ? '-1px' : 'auto';
    } else {
      Object.assign(blocks[0].style, {left: 0, top: 0, width: '100%', height: '100%'});
      blocks.slice(1).forEach(b => { b.style.height = '0'; });
      cover.style.display = 'none';
    }
    place(hole, vw, vh);
  }

  // Put the note on the roomiest side of the real element, joined to it by a thin line.
  function place(hole, vw, vh) {
    const s = steps[step], m = vw <= 700 ? 12 : 20, gap = 34;
    const w = box.offsetWidth, h = box.offsetHeight;
    let x = (vw - w) / 2, y = (vh - h) / 2, side = null;
    if (hole) {
      const visTop = Math.max(hole.t, m), visBot = Math.min(hole.b, vh - m);
      const midY = (visTop + visBot) / 2, midX = (hole.l + hole.r) / 2;
      const room = {left: hole.l - m, right: vw - hole.r - m, top: hole.t - m, bottom: vh - hole.b - m};
      const fits = k => (k === 'left' || k === 'right') ? room[k] >= w + gap : room[k] >= h + gap;
      const order = [s.side, ...Object.keys(room).sort((p, q) => room[q] - room[p])].filter(Boolean);
      side = order.find(fits) || null;
      const clampY = v => Math.min(Math.max(m, v), vh - h - m), clampX = v => Math.min(Math.max(m, v), vw - w - m);
      if (side === 'left') { x = hole.l - gap - w; y = clampY(midY - h / 2); }
      else if (side === 'right') { x = hole.r + gap; y = clampY(midY - h / 2); }
      else if (side === 'top') { y = hole.t - gap - h; x = clampX(midX - w / 2); }
      else if (side === 'bottom') { y = hole.b + gap; x = clampX(midX - w / 2); }
      else { y = (hole.b - hole.t > vh * .8 || midY < vh / 2) ? vh - h - m : m; x = clampX(midX - w / 2); }  // no room: dock to the far edge (bottom for very tall elements, whose top matters most)
      // Connector: from the note's edge to the element's edge, where both overlap.
      if (side) {
        const L = link.style;
        link.dataset.side = side;
        if (side === 'left' || side === 'right') {
          const ly = Math.min(Math.max(midY, Math.max(y, visTop) + 14), Math.min(y + h, visBot) - 14);
          const x1 = side === 'left' ? x + w : hole.r, x2 = side === 'left' ? hole.l : x;
          Object.assign(L, {display: 'block', left: x1 + 'px', top: ly + 'px', width: Math.max(0, x2 - x1) + 'px', height: '1px'});
        } else {
          const lx = Math.min(Math.max(midX, Math.max(x, hole.l) + 14), Math.min(x + w, hole.r) - 14);
          const y1 = side === 'top' ? y + h : hole.b, y2 = side === 'top' ? hole.t : y;
          Object.assign(L, {display: 'block', left: lx + 'px', top: y1 + 'px', width: '1px', height: Math.max(0, y2 - y1) + 'px'});
        }
      } else link.style.display = 'none';
    } else link.style.display = 'none';
    box.style.left = Math.round(x) + 'px';
    box.style.top = Math.round(y) + 'px';
  }

  function render() {
    const s = steps[step], n = steps.length;
    const finish = s.mode === 'finish', click = s.mode === 'click';
    const html = `<div class="ag-head"><span class="ag-brand">ANGLE GUIDE</span><span class="ag-count">${step + 1} / ${n}</span><button type="button" class="ag-close" aria-label="사용법 닫기">×</button></div>
      <div class="ag-strip" aria-hidden="true"></div>
      <div class="ag-text"><p class="ag-title" role="heading" aria-level="2">${val(s.title)}</p>${val(s.html)}</div>
      <div class="ag-foot">
        <span class="ag-dots" aria-hidden="true">${steps.map((_, i) => `<i class="${i < step ? 'done' : i === step ? 'on' : ''}"></i>`).join('')}</span>
        <span class="ag-buttons">
          ${step > 0 ? '<button type="button" class="ag-prev">이전</button>' : ''}
          ${click ? '<span class="ag-try"><i></i>직접 눌러보세요</span>' : finish ? '<button type="button" class="ag-next is-start">ANGLE 시작하기</button>' : '<button type="button" class="ag-next">다음 →</button>'}
        </span>
      </div>`;
    if (html !== lastHtml) { box.innerHTML = html; lastHtml = html; }
  }

  function go(i) {
    step = Math.max(0, Math.min(steps.length - 1, i));
    lastHtml = '';
    render();
    bringIntoView();
    const f = box.querySelector('.ag-next, .ag-prev, .ag-close');
    if (f && usingKeys) f.focus({preventScroll: true});
  }

  // Scroll the real element into view smoothly when it is off screen.
  function bringIntoView() {
    const list = els();
    const r = unionRect(list);
    if (!r) return;
    const z = zoom(), vh = (document.documentElement.clientHeight || innerHeight) / z, m = 60;
    const s = steps[step];
    if (s.align === 'end') {
      // Leave room above the element for the note.
      const dy = (r.bottom - (vh - 24)) * z;
      if (Math.abs(dy) > 4) scrollBy({top: dy, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
      return;
    }
    if (r.top >= 96 && r.bottom <= vh - m) return;
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    // Taller than the screen: bring its top just under the header; otherwise centre it.
    if (r.height > vh - 2 * m) scrollBy({top: (r.top - 96) * z, behavior});
    else list[0].scrollIntoView({behavior, block: 'center'});
  }

  // Real clicks inside the spotlight: the page handles them as usual; the guide just follows along.
  function onPageClick(e) {
    if (!layer || box.contains(e.target)) return;
    const s = steps[step];
    if (!els().some(el => el.contains(e.target))) return;
    clearTimeout(waitTimer);
    if (s.mode === 'click') {
      waitTimer = setTimeout(function check(tries = 0) {
        if (!layer || steps[step] !== s) return;
        if (!s.done || s.done()) go(step + 1);
        else if (tries < 8) waitTimer = setTimeout(() => check(tries + 1), 120);
      }, 380);
    } else if (val(s.clickable)) {
      waitTimer = setTimeout(() => { if (layer) { lastHtml = ''; render(); } }, 320);
    }
  }

  function open() {
    if (layer) return;
    step = 0; lastHtml = '';
    layer = document.createElement('div');
    layer.className = 'ag-layer';
    layer.innerHTML = '<div class="ag-spot" aria-hidden="true"><em></em></div><div class="ag-block"></div><div class="ag-block"></div><div class="ag-block"></div><div class="ag-block"></div><div class="ag-cover"></div><div class="ag-link" aria-hidden="true"></div><div class="ag-box" role="dialog" aria-modal="false" aria-label="ANGLE 사용법"></div>';
    body.appendChild(layer);
    spot = layer.querySelector('.ag-spot');
    blocks = [...layer.querySelectorAll('.ag-block')];
    cover = layer.querySelector('.ag-cover');
    link = layer.querySelector('.ag-link');
    box = layer.querySelector('.ag-box');
    box.addEventListener('click', e => {
      e.stopPropagation();  // the note's own clicks never reach the page's handlers
      if (e.target.closest('.ag-close')) return close();
      if (e.target.closest('.ag-prev')) return go(step - 1);
      if (e.target.closest('.ag-next')) return step === steps.length - 1 ? close() : go(step + 1);
    });
    document.addEventListener('click', onPageClick, true);
    document.addEventListener('keydown', onKey, true);
    render();
    bringIntoView();
    frame();
    requestAnimationFrame(() => requestAnimationFrame(() => layer && layer.classList.add('is-open')));
    const f = box.querySelector('.ag-next');
    if (f && usingKeys) f.focus({preventScroll: true});
  }

  // Ending the guide only removes the layer; the page stays exactly as the reader left it.
  function close() {
    if (!layer) return;
    const el = layer;
    layer = null;
    cancelAnimationFrame(loop);
    clearTimeout(waitTimer);
    document.removeEventListener('click', onPageClick, true);
    document.removeEventListener('keydown', onKey, true);
    el.classList.remove('is-open');
    el.classList.add('is-closing');
    setTimeout(() => el.remove(), 220);
  }

  function onKey(e) {
    if (!layer) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return close(); }
    const s = steps[step];
    if (s.mode === 'click') return;
    if (e.key === 'ArrowRight' && step < steps.length - 1) { e.stopPropagation(); go(step + 1); }
    else if (e.key === 'ArrowLeft' && step > 0) { e.stopPropagation(); go(step - 1); }
  }

  // The guide opens only when the reader clicks 사용법; it never opens on its own.
})();
