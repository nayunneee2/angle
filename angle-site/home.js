// Home: the Issue board (November 2026 issues and yearly issues), issue brief, and the scroll reveal of the archive bridge.
(() => {
  'use strict';
  // November issues (monthly.js) have their own section; the yearly board shows the yearly issues only.
  const topics = window.ANGLE_TOPICS.filter(t => !t.monthly);
  const briefs = window.ANGLE_BRIEFS;

  // The latest context sentence shown under each issue brief.
  const currentContexts = [
    {text: '현재는 고령층과 면역저하자 등 중증 위험이 높은 사람을 중심으로 최신 접종 권고와 개인별 접종 이력을 함께 확인하는 단계입니다.', source: 'WHO 백신 Q&A · 2026.09.15', url: 'https://www.who.int/news-room/questions-and-answers/item/coronavirus-disease-(covid-19)-vaccines'},
    {text: '방역패스 중단 이후에는 시설별 일괄 증명보다 고위험군 보호, 환기와 개인위생, 유행 상황에 따른 자율 방역이 관리의 중심이 됐습니다.', source: '보건복지부 · 2022.03.02', url: 'https://www.korea.kr/news/policyNewsView.do?newsId=148899495'},
    {text: '현재는 2026년 12월 법 시행을 앞두고 초진 허용 범위, 처방 제한, 플랫폼 책임과 환자 안전 기준을 구체화하는 후속 제도 정비가 핵심입니다.', source: '보건복지부 · 2026', url: 'https://www.mohw.go.kr/gallery.es?act=view&bid=0003&list_no=380034&mid=a10607030000'},
    {text: '매장별 사용 방식이 달라진 만큼 플라스틱 감량 효과, 대체재 비용과 사용성, 재질별 환경 부담을 함께 측정하는 일이 남아 있습니다.', source: '환경부 일회용품 관리방안', url: 'https://www.me.go.kr/home/web/board/read.do?boardId=1635310&boardMasterId=1&menuId=286'},
    {text: '현재 과제는 중성화·급식소 운영 자료를 공개하고 주민 민원, 위생과 생태 영향을 함께 확인하는 지역별 협의 구조를 만드는 것입니다.', source: '농림축산식품부 · 2025–2029', url: 'https://www.mafra.go.kr/bbs/home/792/585810/download.do'},
    {text: '판매 확대와 함께 충전 인프라, 배터리 안전 정보, 지역별 보조금과 중고차 가치까지 소비자가 비교할 수 있는 시장 기반이 중요해졌습니다.', source: 'IEA · Global EV Outlook 2026', url: 'https://www.iea.org/reports/global-ev-outlook-2026/executive-summary'}
  ];

  // Headline bar colors and stances, by article position (찬성 → 중립 → 반대).
  const colors = ['#b6f4c4', '#e0f8df', '#e0f8df', '#ffffff', '#ffffff', '#ffffff', '#ffffd9', '#ffffd9', '#ffffa9', '#ffffa9'];
  const perspectives = ['찬성', '찬성', '찬성', '중립', '중립', '중립', '반대', '반대', '반대', '반대'];

  const tabs = document.querySelector('.tabs');
  const headlines = document.querySelector('.headlines');
  let active = 0;

  function strength(i) {
    if (topics[active].monthly) {
      const n = Math.abs((topics[active].intensity || [])[i] || 0);
      return n >= 3 ? ' · 강한 의견' : n >= 1 ? ' · 완만한 의견' : '';
    }
    if (i >= 10) {
      const n = Math.abs((topics[active].intensity || [])[i] || 0);
      return n >= 3 ? ' · 강한 의견' : n >= 1 ? ' · 완만한 의견' : '';
    }
    if (i === 0 || i >= 8) return ' · 강한 의견';
    if (i < 3 || i >= 6) return ' · 완만한 의견';
    return '';
  }
  // Added reports (10–12 찬성, 13–15 반대) take their bar colour and label from their stance and strength.
  function toneOf(i) {
    if (topics[active].monthly) {
      // November issues: 0–2 찬성, 3–6 사실, 7–9 반대, shaded by strength.
      const n = (topics[active].intensity || [])[i] || 0;
      if (i < 3) return {color: n >= 2 ? '#b6f4c4' : '#e0f8df', label: '찬성'};
      if (i < 7) return {color: '#ffffff', label: '사실'};
      return {color: n <= -2 ? '#ffffa9' : '#ffffd9', label: '반대'};
    }
    if (i < 10) return {color: colors[i], label: perspectives[i]};
    const n = (topics[active].intensity || [])[i] || 0;
    return i < 13
      ? {color: n >= 3 ? '#b6f4c4' : '#e0f8df', label: '찬성'}
      : {color: n <= -3 ? '#ffffa9' : '#ffffd9', label: '반대'};
  }

  function renderBrief() {
    const brief = briefs[active];
    document.querySelector('.detail h3').textContent = brief.title;
    document.querySelector('.detail .eyebrow').textContent = 'ISSUE BRIEF / ' + topics[active].year;
    document.querySelector('.detail-copy').replaceChildren(...[...brief.rows, currentContexts[active]].map((item, index) => {
      const link = document.createElement('a');
      link.className = 'source-sentence';
      link.href = item.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.title = item.source + ' · 원문 보기 (새 탭)';
      link.setAttribute('aria-label', item.text + ' 출처: ' + item.source + ' (새 탭)');
      const number = document.createElement('sup');
      number.textContent = '[' + (index + 1) + ']';
      const source = document.createElement('span');
      source.className = 'brief-source';
      source.textContent = item.source + ' ↗';
      link.append(document.createTextNode(item.text), number, source);
      return link;
    }));
  }

  function render() {
    const topic = topics[active];
    tabs.innerHTML = topics.map((t, i) =>
      `<button role="tab" aria-selected="${i === active}" tabindex="${i === active ? 0 : -1}" data-topic="${i}"${t.monthly ? ' class="is-monthly"' : ''}><span class="tab-year">${t.monthly ? t.month : t.year}</span>${t.name}</button>`
    ).join('');

    // The home board shows only the original ten reports per issue (the added 5:1:5 reports live on the article and issue pages).
    const boardHeadlines = topic.headlines.slice(0, 10);
    const longest = Math.max(...boardHeadlines.map(h => [...h].length));
    headlines.innerHTML = boardHeadlines
      .map((h, i) => ({h, i}))
      .sort((a, b) => topic.sources[a.i].date.localeCompare(topic.sources[b.i].date) || a.i - b.i)
      .map(({h, i}) => {
        const width = Math.max(38, Math.round([...h].length / longest * 100));
        const date = topic.sources[i].date;
        const tone = toneOf(i);
        return `<button class="headline" style="--tone:${tone.color};--width:${width}%" aria-pressed="false" data-headline="${i}" data-perspective="${tone.label}" title="${tone.label}${strength(i)} · ${h}"><span class="headline-title">${h}</span><time class="headline-date" datetime="${date.replaceAll('.', '-')}">${date}</time></button>`;
      }).join('');
    headlines.setAttribute('aria-label', `${topic.name} 기사 선택. 작성 날짜순`);
    renderBrief();
  }

  function select(index) {
    active = (index + topics.length) % topics.length;
    render();
  }

  tabs.addEventListener('click', e => {
    const b = e.target.closest('[data-topic]');
    if (b) select(Number(b.dataset.topic));
  });
  tabs.addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    if (e.key === 'Home') select(0);
    else if (e.key === 'End') select(topics.length - 1);
    else select(active + (e.key === 'ArrowRight' ? 1 : -1));
    tabs.children[active].focus();
  });
  headlines.addEventListener('click', e => {
    const b = e.target.closest('[data-headline]');
    if (b) location.href = `article.html?topic=${active}&article=${b.dataset.headline}`;
  });
  document.querySelector('.prev').addEventListener('click', () => select(active - 1));
  document.querySelector('.next').addEventListener('click', () => select(active + 1));
  render();

  // Reveal the bridge between the hero and the issue board once it scrolls into view.
  const bridge = document.querySelector('.archive-bridge');
  if (bridge && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('has-scroll-reveal');
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, {threshold: .2, rootMargin: '0px 0px -8%'});
    observer.observe(bridge);
  } else if (bridge) {
    bridge.classList.add('is-visible');
  }
})();

// Bridge animation: a looping five-step explanation of ANGLE, played only while it is on screen.
(() => {
  'use strict';
  const fan = document.querySelector('.angle-fan');
  const caption = document.querySelector('.angle-fan-caption');
  if (!fan || !caption || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const stepEl = caption.querySelector('.fan-caption-step');
  const textEl = caption.querySelector('.fan-caption-text');
  const steps = [
    {label: '01', text: '하나의 이슈에서 출발합니다.', ms: 2200},
    {label: '02', text: '같은 사건을 다룬 여러 언론의 보도를 모읍니다.', ms: 2600},
    {label: '03', text: '초록은 찬성의 시선입니다.', ms: 2000},
    {label: '04', text: '흰색은 확인된 사실입니다.', ms: 2000},
    {label: '05', text: '노랑은 반대의 시선입니다.', ms: 2000},
    {label: '06', text: '사각형은 단체 인터뷰, 기업이나 지역을 대표해 전하는 목소리입니다.', ms: 2800},
    {label: '07', text: '원형은 개인 인터뷰, 시민·전문가·기자가 직접 전하는 목소리입니다.', ms: 2800},
    {label: 'ANGLE', text: '읽기 전에 관점을 보고, 나란히 비교해 스스로 판단합니다.', ms: 3600}
  ];
  let index = 0, timer = null, running = false;

  function show(i) {
    index = i;
    fan.dataset.step = String(i);
    caption.classList.add('is-changing');
    setTimeout(() => {
      stepEl.textContent = steps[i].label;
      textEl.textContent = steps[i].text;
      caption.classList.remove('is-changing');
    }, 200);
    // Restart the reader sweep each time the last step comes round.
    if (i === steps.length - 1) { const r = fan.querySelector('.fan-reader'); r.style.animation = 'none'; r.getBoundingClientRect(); r.style.animation = ''; }
    timer = setTimeout(() => show((index + 1) % steps.length), steps[i].ms);
  }
  function start() { if (!running) { running = true; show(0); } }
  function stop() { running = false; clearTimeout(timer); }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => entries.forEach(e => e.isIntersecting ? start() : stop()), {threshold: .3}).observe(fan);
  } else {
    start();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return stop();
    const r = fan.getBoundingClientRect();
    if (r.bottom > 0 && r.top < innerHeight) start();
  });
})();

// Today's Angle: lock each card to its resting height so the hover photo pushes the body copy
// down inside the card (clipped) instead of making the card taller.
(() => {
  const cards = [...document.querySelectorAll('.new-issues .news-card')];
  if (!cards.length) return;
  const lock = () => {
    cards.forEach(c => c.style.removeProperty('--card-h'));
    // Measured heights are in screen pixels; divide by the page zoom (large screens) to get CSS pixels.
    const z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
    const hs = cards.map(c => c.getBoundingClientRect().height / z);
    cards.forEach((c, i) => c.style.setProperty('--card-h', Math.ceil(hs[i]) + 'px'));
  };
  let t;
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(lock, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(lock);
  addEventListener('load', lock);
  lock();
})();
