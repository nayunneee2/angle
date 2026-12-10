// Home · 지금 읽는 쟁점: one representative issue per month (September → October → November), in the original card design.
(() => {
  'use strict';
  const box = document.querySelector('#new .cards');
  if (!box) return;
  const all = window.ANGLE_TOPICS;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const MONTHS = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
  // Same stance order as the article pages: 0–2 찬성, 3–6 사실, 7–9 반대; intensity separates a clear stance from a fact-led lean.
  const stanceOf = a => a < 3 ? 'positive' : a < 7 ? 'fact' : 'negative';
  const catOf = (topic, a) => {
    const s = stanceOf(a), n = Math.abs((topic.intensity && topic.intensity[a]) || 0);
    return s === 'fact' ? 'fact' : n >= 2 ? s : 'fact-' + s;
  };
  const CATS = ['positive', 'fact-positive', 'fact', 'fact-negative', 'negative'];
  const LABEL = {positive: '찬성', 'fact-positive': '사실+찬성', fact: '사실', 'fact-negative': '사실+반대', negative: '반대'};
  const SVG_FILL = {positive: '#c2f7cb', negative: '#ffffc8', fact: '#fff', 'fact-positive': 'url(#mf-fp)', 'fact-negative': 'url(#mf-fn)'};
  const CSS_FILL = {positive: '#c2f7cb', negative: '#ffffc8', fact: '#fff',
    'fact-positive': 'linear-gradient(135deg,#fff 0 49.5%,#c2f7cb 50.5% 100%)',
    'fact-negative': 'linear-gradient(135deg,#fff 0 49.5%,#ffffc8 50.5% 100%)'};
  const defs = '<defs><linearGradient id="mf-fp" x1="0" y1="0" x2="1" y2="1"><stop offset=".5" stop-color="#fff"/><stop offset=".5" stop-color="#c2f7cb"/></linearGradient><linearGradient id="mf-fn" x1="0" y1="0" x2="1" y2="1"><stop offset=".5" stop-color="#fff"/><stop offset=".5" stop-color="#ffffc8"/></linearGradient></defs>';

  // One representative issue per month: the featured one if marked, otherwise the first issue of that month.
  const byMonth = {};
  all.forEach((topic, t) => {
    if (!topic.monthly) return;
    const cur = byMonth[topic.month];
    if (!cur || (topic.featured && !all[cur].featured)) byMonth[topic.month] = t;
  });
  const months = Object.keys(byMonth).sort().slice(-3);
  if (!months.length) return;

  // Original card design, one card per month (September → October → November), each showing a random report.
  const stanceOfA = a => a < 3 ? 'positive' : a < 7 ? 'fact' : 'negative';
  box.innerHTML = months.map(month => {
    const t = byMonth[month], topic = all[t];
    const a = Math.floor(Math.random() * topic.headlines.length);
    const s = topic.sources[a];
    return `<a class="news-card" href="article.html?topic=${t}&amp;article=${a}" data-stance="${stanceOfA(a)}">
          <div class="color-rail"></div>
          <div class="card-copy">
            <span class="card-topic">${month.split('.')[1]} · ${esc(topic.name)}</span>
            <span class="card-meta">${esc(topic.category)} · ${esc(s.publisher)} · ${esc(s.date)}</span>
            <h3>${esc(topic.headlines[a])}</h3>
            <div class="card-body"><p>${esc(topic.summaries[a])}</p>
            <p>${esc(topic.details[a])}</p>
            </div>
            <span class="read">기사 비교하기 ↗</span>
          </div>
        </a>`;
  }).join('\n');
})();
