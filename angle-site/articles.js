// Shared article helpers for the issue archive and the article reader.
window.Angle = (() => {
  'use strict';
  const topics = window.ANGLE_TOPICS;

  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const href = (t, a) => `article.html?topic=${t}&article=${a}`;
  const bounded = (value, max, fallback = 0) =>
    value !== null && /^\d+$/.test(value) && Number(value) < max ? Number(value) : fallback;
  // Stance by article position: 0–2 찬성, 3–6 사실, 7–9 반대, plus the added reports 10–12 찬성, 13–15 반대.
  const stanceOf = a => a < 3 ? 'positive' : a < 7 ? 'fact' : a < 10 ? 'negative' : a < 13 ? 'positive' : 'negative';
  const intensityOf = (t, a) => (topics[t].intensity && topics[t].intensity[a]) || 0;

  // Headline tone per topic/article, classified independently from article order.
  const titleTones = [
    ['positive', 'fact', 'positive', 'fact', 'fact', 'fact', 'fact', 'negative', 'negative', 'fact'],
    ['fact', 'negative', 'negative', 'none', 'none', 'fact', 'negative', 'negative', 'negative', 'fact'],
    ['none', 'positive', 'negative', 'positive', 'fact', 'fact', 'negative', 'negative', 'negative', 'negative'],
    ['fact', 'positive', 'negative', 'negative', 'fact', 'positive', 'fact', 'negative', 'fact', 'negative'],
    ['positive', 'positive', 'negative', 'none', 'fact', 'fact', 'negative', 'negative', 'negative', 'none'],
    ['positive', 'fact', 'none', 'fact', 'fact', 'positive', 'negative', 'negative', 'fact', 'positive']
  ];
  const titleTone = (t, a) => {
    if (titleTones[t] && titleTones[t][a]) return titleTones[t][a];
    if (a < 10 && !topics[t].monthly) return 'none';
    const n = intensityOf(t, a);
    return Math.abs(n) >= 2 ? stanceOf(a) : 'fact';
  };

  // Article body as classified segments: hand-written bodies first, otherwise assembled from data.js.
  function buildArticleSegments(t, a) {
    const custom = window.ANGLE_ARTICLE_BODIES[`${t}:${a}`];
    if (custom) return custom.map(s => ({...s}));
    const topic = topics[t];
    const title = topic.headlines[a];
    const source = topic.sources && topic.sources[a];
    const summary = (topic.summaries && topic.summaries[a]) || topic.intro;
    const detail = (topic.details && topic.details[a]) || summary;
    const stance = stanceOf(a);
    const segments = [{type: 'plain', text: source
      ? `${source.publisher}는 ${source.date} ‘${title}’ 기사에서 다음 내용을 보도했습니다.`
      : `‘${title}’ 기사에서 확인한 핵심 내용입니다.`}];
    if (stance === 'positive') segments.push(
      {type: 'fact positive fact-backed', text: summary},
      {type: 'fact', text: detail},
      {type: 'positive organization', text: `이 보도는 ${topic.name}에 관한 변화의 가능성과 기대 효과에 주목합니다.`},
      {type: 'fact negative fact-backed', text: '기사에 제시된 성과와 기대를 판단할 때에는 적용 대상, 조사 범위, 현장 조건과 아직 확인되지 않은 부분도 함께 살펴볼 필요가 있습니다.'}
    );
    else if (stance === 'negative') segments.push(
      {type: 'fact negative fact-backed', text: summary},
      {type: 'fact', text: detail},
      {type: 'negative organization', text: `이 보도는 ${topic.name}에 관한 위험과 제도적 과제를 우선해서 제기합니다.`},
      {type: 'fact positive fact-backed', text: '기사에서 제기한 우려와 함께 정책이나 기술이 해결하려는 문제, 기대되는 효과와 보완 가능성도 같이 확인할 필요가 있습니다.'}
    );
    else segments.push(
      {type: 'fact', text: summary},
      {type: 'fact', text: detail},
      {type: 'fact positive fact-backed', text: `확인된 정보는 ${topic.name}이 가져올 수 있는 변화와 기대를 판단하는 근거가 됩니다.`},
      {type: 'fact negative fact-backed', text: '같은 정보가 적용 범위, 안전성, 비용과 현장 영향에 관한 신중한 검토의 근거가 될 수도 있습니다.'}
    );
    segments.push({type: 'plain', text: source
      ? '아래 원문 링크에서 보도 전문과 취재 시점의 추가 맥락을 확인할 수 있습니다.'
      : '기사의 취재 시점과 근거 자료를 함께 확인하면 쟁점을 더 정확히 이해할 수 있습니다.'});
    const insert = window.ANGLE_ARTICLE_INSERTS[`${t}:${a}`];
    if (insert) segments.splice(insert.at, 0, {...insert.segment});
    return segments;
  }

  // The headline counts as the first segment of an article's spectrum.
  const spectrumSegments = (t, a, body) =>
    [{type: titleTone(t, a) === 'none' ? 'plain' : titleTone(t, a), text: topics[t].headlines[a]}, ...body];

  // 20 cells split by text length: white = fact, green = 찬성, yellow = 반대, half = fact-backed view.
  function segmentSignals(items) {
    const usable = items.filter(item => item && item.text);
    const slots = 20;
    const base = Math.min(slots, usable.length);
    const total = usable.reduce((sum, item) => sum + item.text.length, 0) || 1;
    const raw = usable.map(item => (slots - base) * item.text.length / total);
    const counts = raw.map(value => 1 + Math.floor(value));
    const left = slots - counts.reduce((a, b) => a + b, 0);
    raw.map((value, index) => ({index, part: value - Math.floor(value)}))
      .sort((a, b) => b.part - a.part).slice(0, left).forEach(x => counts[x.index]++);
    const fill = type => {
      const parts = type.split(' ');
      if (type === 'plain') return 'transparent';
      if (parts.includes('fact-backed') && parts.includes('positive')) return 'linear-gradient(135deg,#fff 0 49.5%,#c2f7cb 50.5% 100%)';
      if (parts.includes('fact-backed') && parts.includes('negative')) return 'linear-gradient(135deg,#fff 0 49.5%,#ffffc8 50.5% 100%)';
      if (parts.includes('positive')) return '#c2f7cb';
      if (parts.includes('negative')) return '#ffffc8';
      if (parts.includes('fact')) return '#fff';
      return 'transparent';
    };
    return usable.map((item, index) => {
      const shape = item.type.includes('personal') ? 'circle' : item.type.includes('organization') ? 'square' : '';
      const tone = shape ? (item.type.includes('negative') ? 'negative-interview' : item.type.includes('positive') ? 'positive-interview' : '') : '';
      return Array.from({length: counts[index]}, () =>
        `<span class="signal-cell ${shape} ${tone}" style="--cell:5%;--signal:${fill(item.type)}"></span>`).join('');
    }).join('');
  }

  const icons = {
    dots: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>',
    bookmark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
    share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V2m-5 5 5-5 5 5M5 11v10h14V11"/></svg>',
    exclude: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M5.7 5.7l12.6 12.6"/></svg>'
  };

  // One archive row; compact rows (Cross Angle) have no action tools.
  function row(t, i, compact = false) {
    const topic = topics[t];
    const source = topic.sources && topic.sources[i];
    const preview = (topic.summaries && topic.summaries[i]) || topic.intro;
    const sourceLine = source ? `<span class="row-source">${esc(source.publisher)} · ${esc(source.date)}</span>` : '';
    const spectrum = segmentSignals(spectrumSegments(t, i, buildArticleSegments(t, i)));
    const article = `<a class="archive-row" href="${href(t, i)}"><div class="signal-line" aria-hidden="true">${spectrum}</div><h3>${esc(topic.headlines[i])}</h3><p class="row-preview">${esc(preview)}</p>${sourceLine}${compact ? '' : '<span class="row-category">기사 읽기 ↗</span>'}</a>`;
    if (compact) return `<div class="archive-item compact">${article}</div>`;
    return `<article class="archive-item" data-article-key="${t}:${i}"><div class="article-actions"><button class="action-toggle" type="button" aria-expanded="false" aria-label="기사 도구 열기">${icons.dots}</button><div class="action-panel" hidden><button type="button" data-action="bookmark" aria-pressed="false" aria-label="북마크">${icons.bookmark}</button><button type="button" data-action="share" aria-label="공유">${icons.share}</button><button type="button" data-action="exclude" aria-pressed="false" aria-label="기사 제외">${icons.exclude}</button></div></div>${article}</article>`;
  }

  // localStorage helpers that never throw.
  function read(key, fallback) {
    try { const v = JSON.parse(localStorage.getItem(key)); return v === null ? fallback : v; } catch { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
  }

  return {topics, esc, href, bounded, stanceOf, intensityOf, titleTone, buildArticleSegments, spectrumSegments, segmentSignals, row, read, write};
})();
