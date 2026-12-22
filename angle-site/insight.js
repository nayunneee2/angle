// Insight: import an article (URL or pasted text), confirm what was found, and read each sentence's angle
// with ANGLE's five colours. The analysis is a transparent, rule-based reading of wording and sentence
// structure — it describes viewpoints that appear in the text and never judges the article.
(() => {
  'use strict';
  const A = window.Angle;
  const {topics, esc, read, write, stanceOf, segmentSignals, href} = A;
  const $ = s => document.querySelector(s);
  const STORE = 'angle:insights';

  // ---------- Five categories (same palette as the rest of ANGLE) ----------
  const CATS = {
    'positive':      {label: '찬성',      type: 'positive',                  order: 0, phrase: '찬성 관점'},
    'fact-positive': {label: '사실+찬성', type: 'fact positive fact-backed', order: 1, phrase: '사실을 바탕으로 한 찬성 관점'},
    'fact':          {label: '사실',      type: 'fact',                      order: 2, phrase: '사실 중심의 서술'},
    'fact-negative': {label: '사실+반대', type: 'fact negative fact-backed', order: 3, phrase: '사실을 바탕으로 한 반대 관점'},
    'negative':      {label: '반대',      type: 'negative',                  order: 4, phrase: '반대 관점'}
  };
  const CAT_KEYS = Object.keys(CATS);
  const GREEN = '#c2f7cb', YELLOW = '#ffffc8';
  const fillOf = key => ({
    'positive': GREEN, 'negative': YELLOW, 'fact': '#fff',
    'fact-positive': `linear-gradient(135deg,#fff 0 49.5%,${GREEN} 50.5% 100%)`,
    'fact-negative': `linear-gradient(135deg,#fff 0 49.5%,${YELLOW} 50.5% 100%)`
  })[key];
  // SVG fill for a category (split cells use a pattern defined once per SVG).
  const svgFill = key => ({positive: GREEN, negative: YELLOW, fact: '#fff', 'fact-positive': 'url(#in-fp)', 'fact-negative': 'url(#in-fn)'})[key];
  const svgDefs = '<defs><linearGradient id="in-fp" x1="0" y1="0" x2="1" y2="1"><stop offset=".5" stop-color="#fff"/><stop offset=".5" stop-color="#c2f7cb"/></linearGradient><linearGradient id="in-fn" x1="0" y1="0" x2="1" y2="1"><stop offset=".5" stop-color="#fff"/><stop offset=".5" stop-color="#ffffc8"/></linearGradient></defs>';

  // ---------- Cue lexicons ----------
  const FACT_CUES = [
    [/\d[\d,.]*\s*(%|퍼센트|원|명|건|개|곳|년|월|일|시|분|배|억|조|만|천|kg|km|t|위)/, '수치·단위 표현'],
    [/발표(했|됐|한|에\s따르면)/, '발표했다'], [/밝혔다|밝힌/, '밝혔다'], [/따르면/, '~에 따르면'],
    [/집계(됐|했|한|에)/, '집계'], [/조사(됐|했|한|에서|결과)/, '조사 결과'], [/확인(됐|했|된)/, '확인됐다'],
    [/기록(했|됐|한)/, '기록했다'], [/공개(했|됐|한)/, '공개했다'], [/시행(한다|된다|했|됐|에\s들어)/, '시행'],
    [/부과(했|됐|한다|하기로)/, '부과했다'], [/결정(했|됐|한)/, '결정했다'], [/(열렸|열린다|개최)/, '개최'],
    [/전년\s?(대비|동기)|대비\s/, '비교 수치'], [/보도(했|됐)/, '보도했다'], [/(로|으로)\s?나타났다/, '~로 나타났다'],
    [/(계획이다|예정이다|방침이다)/, '계획·예정 서술']
  ];
  const OPINION_CUES = [
    [/해야\s?(한다|할|하며|합니다)/, '~해야 한다'], [/필요(하다|가\s있|성이|합니다)/, '필요하다'],
    [/바람직/, '바람직'], [/마땅/, '마땅하다'], [/(것으로|것처럼)\s?보인다/, '~로 보인다'], [/전망/, '전망'],
    [/평가(된다|한다|받)/, '평가'], [/주장(했|한다|하는|이)/, '주장'], [/지적(했|한다|이)/, '지적'],
    [/(할|될)\s?것(이다|입니다)/, '~할 것이다'], [/(듯하다|듯\s|듯이)/, '~듯하다'], [/불가피/, '불가피'],
    [/시급/, '시급하다'], [/(반드시|결코|당연히|분명히)/, '단정적 부사'], [/(문제는|관건은|핵심은)/, '쟁점 제시 구문'],
    [/(아닐까|않을까|일까)/, '물음 형식의 판단'], [/(강조했|촉구했)/, '강조·촉구']
  ];
  const POS = ['기대', '환영', '개선', '성과', '효과', '도움', '성장', '회복', '강화', '혜택', '기회', '지지', '안정', '편리', '편의',
    '보호', '혁신', '진전', '활성화', '긍정', '해소', '절감', '향상', '확대', '경쟁력', '투명', '공정', '바로잡', '정상화', '호평', '반겼'];
  const NEG = ['우려', '반발', '비판', '문제', '위험', '부담', '피해', '반대', '위축', '축소', '논란', '갈등', '악화', '손실', '부작용',
    '역차별', '반박', '불안', '혼란', '침해', '불만', '부족', '실패', '과도', '졸속', '규제 폭탄', '폭탄', '타격', '희생', '불공정', '후퇴', '지연', '반쪽', '꼼수'];
  const ORG = /(정부|당국|부처|[가-힣]+부\s|[가-힣]+부는|[가-힣]+청|위원회|공정위|협회|연합회|연합|공단|공사|기업|회사|업계|노조|단체|정당|[가-힣]+당|[가-힣]+시는|구청|재단|연구원|기관|대변인|관계자|측은|측이)/;
  const QUOTE = /["“”'‘’「」]/;
  const SAYING = /(말했다|밝혔다|강조했다|설명했다|전했다|주장했다|지적했다|덧붙였다|촉구했다|반박했다|토로했다)/;

  const findCues = (s, list) => list.filter(([re]) => re.test(s)).map(([, label]) => label);
  // Proper names and neutral nouns that only look evaluative (공정거래위원회, 개선안 …) are masked first.
  const NEUTRAL = /(공정거래위원회|공정위|공정거래법|개선안|개선책|문제점을?\s?(조사|점검)|보호법|안정성\s?평가)/g;
  const findWords = (s, list) => { const t = s.replace(NEUTRAL, ' '); return list.filter(w => t.includes(w)); };

  // ---------- Sentence splitting ----------
  // withPara: also return which original paragraph each sentence came from (for the article view).
  function splitSentences(text, withPara) {
    const out = [];
    text.replace(/\r/g, '').split(/\n+/).map(p => p.trim()).filter(Boolean).forEach((p, pi) => {
      const parts = p.match(/[^.!?。…]+(?:[.!?。…]+["”’']?|$)/g) || [p];
      parts.map(s => s.trim()).filter(Boolean).forEach(s => {
        if (out.length && (s.length < 8 || /^["”’']/.test(s))) out[out.length - 1].t += ' ' + s;
        else out.push({t: s, p: pi});
      });
    });
    const kept = out.filter(s => s.t.replace(/\s/g, '').length > 1);
    return withPara ? kept : kept.map(s => s.t);
  }

  // ---------- Classify one sentence and write its reason ----------
  function classify(text) {
    const facts = findCues(text, FACT_CUES);
    const opinions = findCues(text, OPINION_CUES);
    const pos = findWords(text, POS);
    const neg = findWords(text, NEG);
    const quoted = QUOTE.test(text) && SAYING.test(text);
    const voice = quoted ? (ORG.test(text) ? 'organization' : 'personal') : '';
    const hasFact = facts.length > 0;
    let pol = pos.length > neg.length ? 'positive' : neg.length > pos.length ? 'negative' : '';
    let cat;
    if (pol) cat = hasFact ? 'fact-' + pol : pol;
    else cat = 'fact';
    const opinion = !!pol || opinions.length > 0;

    const q = list => list.slice(0, 3).map(w => `‘${w}’`).join(', ');
    const reason = [];
    if (hasFact) reason.push(`${q(facts)}처럼 확인할 수 있는 정보를 전달하는 표현이 쓰였습니다.`);
    if (pos.length) reason.push(`${q(pos)}처럼 긍정적인 평가를 담은 단어가 사용되었습니다.`);
    if (neg.length) reason.push(`${q(neg)}처럼 우려나 비판을 담은 단어가 사용되었습니다.`);
    if (pos.length && neg.length) reason.push(pol ? '긍정과 부정의 표현이 함께 있지만 한쪽 표현이 더 많이 쓰였습니다.' : '긍정과 부정의 표현이 비슷한 비중으로 함께 쓰였습니다.');
    if (opinions.length) reason.push(`${q(opinions)}처럼 판단이나 해석을 드러내는 문장 구조가 보입니다.`);
    if (voice) reason.push(`따옴표로 옮긴 발언 문장으로, ${voice === 'organization' ? '기관·단체(□)' : '개인(○)'}의 목소리로 읽힙니다.`);
    let conclusion;
    if (cat === 'fact') conclusion = opinions.length
      ? '판단을 나타내는 구조는 있지만 뚜렷한 찬성·반대 방향의 단어는 확인되지 않아, 사실 중심 문장으로 표시했습니다.'
      : hasFact ? '찬성·반대 방향의 표현 없이 정보를 전달하는 문장으로, 사실 중심의 서술이 나타납니다.'
      : '찬성·반대 방향의 표현이 확인되지 않아 사실 중심 문장으로 표시했습니다.';
    else conclusion = `그래서 이 문장에서는 ${CATS[cat].phrase}이 나타납니다.`;
    reason.push(conclusion);
    return {text, cat, voice, opinion, reason, cues: [...facts, ...pos, ...neg, ...opinions]};
  }

  // ---------- Whole-article reading ----------
  function overall(sentences) {
    const n = sentences.length || 1;
    const counts = Object.fromEntries(CAT_KEYS.map(k => [k, 0]));
    sentences.forEach(s => counts[s.cat]++);
    const posW = counts.positive + counts['fact-positive'] * 0.6;
    const negW = counts.negative + counts['fact-negative'] * 0.6;
    const lean = (posW - negW) / n;                          // -1 … 1
    const factish = (counts.fact + counts['fact-positive'] + counts['fact-negative']) / n;
    const viewShare = (n - counts.fact) / n;
    let key;
    if (Math.abs(lean) < 0.08 || viewShare < 0.2) key = 'fact';
    else if (lean > 0) key = factish >= 0.5 ? 'fact-positive' : 'positive';
    else key = factish >= 0.5 ? 'fact-negative' : 'negative';
    let line;
    if (key === 'fact') line = viewShare >= 0.2 && counts.positive + counts['fact-positive'] && counts.negative + counts['fact-negative']
      ? '찬성과 반대 관점이 비슷한 비중으로 함께 나타나며, 전체적으로는 사실 중심의 서술이 이어집니다.'
      : '이 기사에서는 사실 중심의 서술이 주로 나타납니다.';
    else line = `이 기사에서는 ${CATS[key].phrase}이 주로 나타납니다.`;
    const top = CAT_KEYS.slice().sort((a, b) => counts[b] - counts[a] || CATS[a].order - CATS[b].order)[0];
    return {key, line, lean: Math.max(-1, Math.min(1, lean * 1.6)), counts, top,
      opinionCount: sentences.filter(s => s.opinion).length, factCount: counts.fact, total: sentences.length};
  }

  // ---------- Related ANGLE articles (only real keyword matches) ----------
  const KEYWORDS = {
    0: ['백신', '코로나', '접종'], 1: ['방역패스', '백신패스', '접종증명'], 2: ['비대면 진료', '비대면진료', '원격의료', '원격진료'],
    3: ['종이빨대', '플라스틱 빨대', '일회용 빨대'], 4: ['캣맘', '길고양이', '고양이'], 5: ['전기차', '충전소', '배터리 화재'],
    6: ['배달앱', '배달의민족', '쿠팡이츠', '배달 수수료'], 7: ['국고채', '담합'], 8: ['구글', '지도 반출', '정밀지도', '고정밀 지도'],
    9: ['주거안정플랜', '공공임대', '공적주택', '보편형'], 10: ['초광역특구', '52시간', '메가특구', '노동특례']
  };
  function related(text, key) {
    const scored = topics.map((topic, t) => {
      const words = KEYWORDS[t] || topic.name.split(/\s+/);
      const hits = words.filter(w => text.includes(w));
      const primary = (text.split(words[0]).length - 1);
      return {t, ok: hits.length >= 2 || primary >= 2, score: hits.length + primary};
    }).filter(x => x.ok).sort((a, b) => b.score - a.score);
    if (!scored.length) return [];
    const t = scored[0].t;
    const want = key.includes('positive') ? ['negative'] : key.includes('negative') ? ['positive'] : ['positive', 'negative'];
    const picks = [];
    want.forEach(stance => {
      topics[t].headlines.map((_, i) => i).filter(i => stanceOf(i) === stance).slice(0, want.length > 1 ? 1 : 3).forEach(i => picks.push({t, i, stance}));
    });
    return picks;
  }

  // ---------- URL import ----------
  async function importUrl(raw) {
    let url;
    try { url = new URL(raw.trim()); if (!/^https?:$/.test(url.protocol)) throw 0; } catch { return {error: 'invalid'}; }
    let html;
    try {
      const res = await fetch(url.href, {mode: 'cors', credentials: 'omit'});
      if (!res.ok) throw new Error(res.status);
      html = await res.text();
    } catch { return {error: 'blocked', url: url.href}; }
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const meta = (...names) => {
      for (const n of names) {
        const el = doc.querySelector(`meta[property="${n}"],meta[name="${n}"],meta[itemprop="${n}"]`);
        if (el && el.content && el.content.trim()) return el.content.trim();
      }
      return '';
    };
    const title = meta('og:title', 'twitter:title') || (doc.querySelector('h1') ? doc.querySelector('h1').textContent.trim() : '') || (doc.title || '').trim();
    const press = meta('og:site_name', 'article:publisher', 'publisher');
    let date = meta('article:published_time', 'datePublished', 'pubdate', 'date');
    if (date) { const d = new Date(date); if (!isNaN(d)) date = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`; }
    const root = doc.querySelector('[itemprop="articleBody"], article, #articleBody, #article-view-content-div, .article_body, #newsct_article, main') || doc.body;
    root.querySelectorAll('script,style,noscript,figure,figcaption,aside,nav,header,footer,form,iframe').forEach(n => n.remove());
    let paras = [...root.querySelectorAll('p')].map(p => p.textContent.replace(/\s+/g, ' ').trim()).filter(t => t.length > 30);
    if (!paras.length) paras = (root.textContent || '').split(/\n+/).map(t => t.replace(/\s+/g, ' ').trim()).filter(t => t.length > 40);
    const body = paras.join('\n');
    if (body.length < 80) return {error: 'empty', url: url.href, title, press, date};
    return {url: url.href, title, press, date, body};
  }

  // ---------- Stage control ----------
  const stages = {input: $('#stage-input'), confirm: $('#stage-confirm'), result: $('#stage-result'), compare: $('#stage-compare')};
  function show(name) {
    Object.entries(stages).forEach(([k, el]) => { el.hidden = k !== name; });
    window.scrollTo({top: 0, behavior: 'auto'});
  }
  let pending = null;    // {url,title,press,date,body}
  let current = null;    // analysed record

  const infoRows = info => [['제목', info.title], ['언론사', info.press], ['날짜', info.date], ['URL', info.url]].filter(([, v]) => v);
  const infoHtml = info => infoRows(info).map(([k, v]) => `<div><dt>${k}</dt><dd>${k === 'URL' ? `<a href="${esc(v)}" target="_blank" rel="noopener">${esc(v)}</a>` : esc(v)}</dd></div>`).join('');

  function toConfirm(info) {
    pending = info;
    const rows = infoHtml(info);
    $('#confirm-info').innerHTML = rows || '<div><dt>정보</dt><dd class="muted">제목·언론사·날짜 정보가 없습니다. 본문만으로 분석합니다.</dd></div>';
    const sentences = splitSentences(info.body);
    $('#confirm-count').textContent = `· ${sentences.length}개 문장`;
    $('#confirm-body').innerHTML = info.body.split(/\n+/).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('');
    show('confirm');
  }

  $('#url-form').addEventListener('submit', async e => {
    e.preventDefault();
    const status = $('#url-status');
    const raw = $('#article-url').value;
    if (!raw.trim()) { status.textContent = '기사 URL을 입력해주세요.'; return; }
    status.textContent = '기사를 가져오는 중입니다…';
    const r = await importUrl(raw);
    if (r.error === 'invalid') { status.textContent = 'http:// 또는 https://로 시작하는 기사 주소를 입력해주세요.'; return; }
    if (r.error) {
      status.innerHTML = '이 언론사 페이지는 브라우저에서 직접 가져올 수 없습니다.<br>기사 본문을 복사해 아래 <b>ARTICLE TEXT</b>에 붙여넣어 주세요. 입력한 URL은 함께 기록됩니다.';
      pasteUrl = r.url;
      if (r.title) $('#opt-title').value = r.title;
      if (r.press) $('#opt-press').value = r.press;
      if (r.date) $('#opt-date').value = r.date;
      $('#article-text').focus();
      return;
    }
    status.textContent = '';
    toConfirm(r);
  });

  let pasteUrl = '';
  $('#text-form').addEventListener('submit', e => {
    e.preventDefault();
    const body = $('#article-text').value.trim();
    const status = $('#text-status');
    if (splitSentences(body).length < 2 || body.length < 40) { status.textContent = '두 문장 이상의 기사 본문을 붙여넣어 주세요.'; return; }
    status.textContent = '';
    const urlField = $('#article-url').value.trim();
    toConfirm({
      title: $('#opt-title').value.trim(), press: $('#opt-press').value.trim(), date: $('#opt-date').value.trim(),
      url: pasteUrl || (/^https?:\/\//.test(urlField) ? urlField : ''), body
    });
  });
  $('#back-input').addEventListener('click', () => show('input'));
  let seq = 0;
  function analyze(info) {
    const sentences = splitSentences(info.body, true).map(({t, p}) => ({...classify(t), p}));
    return {id: 'in' + Date.now().toString(36) + (seq++).toString(36), info: {title: info.title || '', press: info.press || '', date: info.date || '', url: info.url || ''},
      analyzedAt: today(), sentences, result: overall(sentences)};
  }
  $('#run-analysis').addEventListener('click', () => {
    if (!pending) return;
    compareSet = null;
    current = analyze(pending);
    render(current, false);
  });
  const today = () => { const d = new Date(); return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`; };

  // ---------- Graphics ----------
  // Position ruler: five cells from 찬성 to 반대, a triangle marks where the article sits.
  function ruler(res) {
    const w = 500, cell = 100;
    const x = CATS[res.key].order * cell + cell / 2;
    const cells = CAT_KEYS.map((k, i) => `<rect x="${i * cell + .5}" y=".5" width="${cell - 1}" height="40" fill="${svgFill(k)}" stroke="#3d3d37" stroke-width="1" ${k === res.key ? '' : 'stroke-opacity=".35"'}/>` +
      `<text x="${i * cell + cell / 2}" y="66" text-anchor="middle" class="${k === res.key ? 'on' : ''}">${CATS[k].label}</text>`).join('');
    return `<svg class="in-ruler" viewBox="-10 -24 520 98" role="img" aria-label="전체 관점 위치: ${CATS[res.key].label}">${svgDefs}${cells}<path d="M${x - 8} -20H${x + 8}L${x} -4Z" fill="#3d3d37"/></svg>`;
  }
  // Fan: one wedge per category, its width proportional to how many sentences fall in it.
  function fan(res) {
    const total = res.total || 1, cx = 300, cy = 236, L = 40, R = 560;
    let x = L;
    const wedges = CAT_KEYS.filter(k => res.counts[k]).map(k => {
      const w = (R - L) * res.counts[k] / total;
      const p = `<path d="M${cx} ${cy}L${x.toFixed(1)} 8L${(x + w).toFixed(1)} 8Z" fill="${svgFill(k)}" stroke="#3d3d37" stroke-width=".7"/>`;
      const mid = x + w / 2;
      const lbl = w > 34 ? `<text x="${mid.toFixed(1)}" y="30" text-anchor="middle">${res.counts[k]}</text>` : '';
      x += w;
      return p + lbl;
    }).join('');
    return `<svg class="in-fan" viewBox="0 0 600 248" role="img" aria-label="관점별 문장 분포">${svgDefs}${wedges}<path d="M${L} 8H${R}" stroke="#3d3d37"/><path d="M0 ${cy}H600" stroke="#3d3d37" stroke-width=".6"/><circle cx="${cx}" cy="${cy}" r="5" fill="#3d3d37"/></svg>`;
  }
  // Sequence: every sentence as one square in reading order, ○/□ for quoted voices.
  const sequence = sentences => `<div class="in-seq" aria-hidden="true">${sentences.map((s, i) =>
    `<button type="button" class="in-seq-cell ${s.voice}" data-jump="${i}" style="--f:${fillOf(s.cat)}" title="${i + 1}. ${CATS[s.cat].label}"></button>`).join('')}</div>`;

  const shapeIcon = {
    square: k => `<svg viewBox="0 0 40 40" aria-hidden="true">${svgDefs}<rect x=".5" y=".5" width="39" height="39" fill="${svgFill(k)}" stroke="#3d3d37"/></svg>`,
    triangle: k => `<svg viewBox="0 0 40 40" aria-hidden="true">${svgDefs}<path d="M20 2L38 38H2Z" fill="${svgFill(k)}" stroke="#3d3d37"/></svg>`,
    circles: n => `<span class="in-dots">${Array.from({length: Math.min(n, 24)}, () => '<i></i>').join('')}${n > 24 ? '<em>…</em>' : ''}</span>`,
    squares: n => `<span class="in-dots sq">${Array.from({length: Math.min(n, 24)}, () => '<i></i>').join('')}${n > 24 ? '<em>…</em>' : ''}</span>`
  };

  // 03 · one bar for the whole article: 20 cells by text length, each cell takes the sentence it falls on.
  function signalBar(sentences) {
    const lens = sentences.map(x => Math.max(1, x.text.length)); const total = lens.reduce((a, b) => a + b, 0) || 1;
    const ends = []; lens.reduce((acc, l) => { ends.push(acc + l); return acc + l; }, 0);
    const fill = t => t.includes('fact-backed') ? `linear-gradient(to bottom right,#fff 0 calc(50% - .6px),${t.includes('positive') ? '#c2f7cb' : '#ffffc8'} calc(50% + .6px) 100%)` : t.includes('positive') ? '#c2f7cb' : t.includes('negative') ? '#ffffc8' : '#fff';
    let out = '';
    for (let k = 0; k < 20; k++) {
      const pos = (k + 0.5) / 20 * total; const i = Math.max(0, ends.findIndex(e => e >= pos));
      const s = sentences[i]; const type = CATS[s.cat].type;
      const shape = s.voice === 'personal' ? 'circle' : s.voice === 'organization' ? 'square' : '';
      const tone = shape ? (type.includes('negative') ? 'negative-interview' : type.includes('positive') ? 'positive-interview' : '') : '';
      out += `<span class="signal-cell ${shape} ${tone}" data-jump="${i}" title="${i + 1}번 문장 · ${CATS[s.cat].label}" style="--cell:5%;--signal:${fill(type)}"></span>`;
    }
    return out;
  }

  // ---------- Article view (same marks and layer buttons as the article page) ----------
  const layerButtons = () => [
    ['organization', '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M5 21c.8-5 3-7 7-7s6.2 2 7 7"/></svg>', '단체 인터뷰'],
    ['personal', '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M5 21c.8-5 3-7 7-7s6.2 2 7 7"/></svg>', '개인 인터뷰'],
    ['positive', '<svg class="positive-check" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16"/><path d="m7 12 3 3 7-7"/></svg>', '찬성'],
    ['negative', '<svg class="negative-check" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16"/><path d="m7 12 3 3 7-7"/></svg>', '반대'],
    ['fact', '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16"/><path d="m7 12 3 3 7-7"/></svg>', '사실']
  ].map(([v, icon, label]) => `<button type="button" data-view="${v}" aria-pressed="${!document.body.classList.contains('hide-' + v)}">${icon}<span>${label}</span></button>`).join('');
  const markClass = s => CATS[s.cat].type + (s.voice ? ' ' + s.voice : '');
  function articleBody(sentences, pre) {
    pre = pre || 's-';
    return sentences.map((s, i) => {
      const gap = i > 0 && s.p != null && sentences[i - 1].p != null && s.p !== sentences[i - 1].p ? ' class="in-para"' : '';
      return `<p${gap}><mark class="${markClass(s)}" data-i="${i}" id="${pre}${i}" tabindex="0" role="button" aria-label="${i + 1}번 문장 · ${CATS[s.cat].label}">${esc(s.text)}</mark></p>`;
    }).join('');
  }
  function showWhy(i, rec, markEl, box, tag) {
    rec = rec || current;
    const s = rec && rec.sentences[i]; if (!s) return;
    document.querySelectorAll('.in-article-body mark.is-picked').forEach(m => m.classList.remove('is-picked'));
    const m = markEl || document.getElementById('s-' + i); if (m) m.classList.add('is-picked');
    const voice = s.voice ? `<i class="${s.voice === 'organization' ? 's' : 'o'}"></i>${s.voice === 'organization' ? '단체 인터뷰' : '개인 인터뷰'} · ` : '';
    (box || $('#result .in-why')).innerHTML = `
      <p class="in-why-head">${tag ? `<span class="in-slot-letter">${tag}</span>` : ''}<span class="in-num">${String(i + 1).padStart(2, '0')}</span><span class="in-why-tag"><i style="--f:${fillOf(s.cat)}"></i>${voice}${CATS[s.cat].label}</span></p>
      <p class="in-why-text">${esc(s.text)}</p>
      <p class="in-reason-q">왜 이렇게 분석되었나요?</p>
      <ul class="in-why-list">${s.reason.map(r => `<li>${esc(r)}</li>`).join('')}</ul>`;
  }

  // ---------- Render result ----------
  function render(rec, fromSaved) {
    const res = rec.result;
    const info = rec.info;
    const text = rec.sentences.map(s => s.text).join(' ');
    const rel = related([info.title || '', text].join(' '), res.key);
    const saved = (read(STORE, []) || []).some(x => x.id === rec.id);
    const legend = CAT_KEYS.map(k => `<li><i style="--f:${fillOf(k)}"></i>${CATS[k].label}</li>`).join('') + '<li><i class="o"></i>개인 발언</li><li><i class="s"></i>기관·단체 발언</li>';
    const rows = infoRows(info);

    const backBtn = compareSet && compareSet.includes(rec) ? `<button class="in-back" type="button" id="back-compare">← 비교 결과로 돌아가기 <span>${LETTERS[compareSet.indexOf(rec)]} 기사</span></button>` : '';
    $('#result').innerHTML = backBtn + `
      <section class="in-sec">
        <p class="in-sec-label"><span>01</span>ARTICLE</p>
        <dl class="in-info">${rows.length ? infoHtml(info) : '<div><dt>정보</dt><dd class="muted">붙여넣은 본문 · 기사 정보 없음</dd></div>'}<div><dt>분석일</dt><dd>${esc(rec.analyzedAt)}</dd></div></dl>
      </section>

      <section class="in-sec in-overall">
        <p class="in-sec-label"><span>02</span>OVERALL VIEW</p>
        <div class="in-overall-grid">
          <div><p class="in-overall-key"><i style="--f:${fillOf(res.key)}"></i>${CATS[res.key].label}</p><p class="in-overall-line">${esc(res.line)}</p>
          <p class="in-note">문장에 쓰인 단어와 구조를 바탕으로 기사에 나타난 관점을 보여줍니다. 기사의 옳고 그름을 판단하지 않습니다.</p></div>
          ${ruler(res)}
        </div>
      </section>

      <section class="in-sec">
        <p class="in-sec-label"><span>03</span>COLOR PATTERN</p>
        <div class="signal-line in-signal in-signal-bar" role="img" aria-label="기사 전체의 관점 흐름">${signalBar(rec.sentences)}</div>
        <div class="in-bar-scale" aria-hidden="true"><span>기사 시작</span><span>기사 끝</span></div>
        <div class="in-bar-guide">
          <p class="in-bar-copy">이 한 줄이 기사 전체입니다. 왼쪽부터 오른쪽으로 기사 처음부터 끝까지를 글자 분량에 따라 20칸으로 나누고, 각 칸에 그 부분 문장의 관점을 색과 조형으로 표시했습니다. 기사 목록의 컬러 바와 같은 방식이에요. 따옴표로 옮긴 발언은 칸 가운데에 네모(단체)나 동그라미(개인)로 표시되고, 도형의 색은 그 발언의 찬반을 따릅니다. 칸을 누르면 04에서 해당 문장으로 이동합니다.</p>
          <ul class="in-bar-legend">
            <li><i style="--f:#c2f7cb"></i><b>찬성</b>긍정적인 평가가 담긴 문장</li>
            <li><i style="--f:#ffffc8"></i><b>반대</b>우려나 비판이 담긴 문장</li>
            <li><i style="--f:#fff"></i><b>사실</b>찬반 없이 정보를 전하는 문장</li>
            <li><i style="--f:linear-gradient(135deg,#fff 0 49.5%,#c2f7cb 50.5% 100%)"></i><i style="--f:linear-gradient(135deg,#fff 0 49.5%,#ffffc8 50.5% 100%)"></i><b>사선 칸</b>사실을 바탕으로 한 찬성·반대</li>
            <li><i class="s"></i><b>네모</b>기관·단체의 발언(단체 인터뷰)</li>
            <li><i class="o"></i><b>동그라미</b>개인의 발언(개인 인터뷰)</li>
          </ul>
        </div>
      </section>

      <section class="in-sec">
        <p class="in-sec-label"><span>04</span>SENTENCE BY SENTENCE</p>
        <p class="in-small">기사 페이지처럼 문장 위에 관점 색과 조형이 표시됩니다. 아래 버튼으로 켜고 끌 수 있고, 문장을 누르면 분석 이유를 볼 수 있습니다.</p>
        <div class="in-reader">
          <div class="layer-panel in-layer">
            <p class="layer-title">관점 표시 <span>버튼으로 색과 조형 켜고 끄기</span></p>
            <div class="reading-tools layer-tools" aria-label="관점 표시 켜고 끄기">${layerButtons()}</div>
          </div>
          <div class="in-read-grid">
            <div class="in-article"><div class="article-body in-article-body">${articleBody(rec.sentences)}</div></div>
            <aside class="in-why" aria-live="polite"><p class="in-why-empty">문장을 누르면<br>“왜 이렇게 분석되었나요?”가 여기에 표시됩니다.</p></aside>
          </div>
        </div>
      </section>

      <section class="in-sec">
        <p class="in-sec-label"><span>05</span>SUMMARY</p>
        <div class="in-summary">
          <div>${shapeIcon.square(res.top)}<p class="in-small">가장 많이 나타난 요소</p><p class="in-big">${CATS[res.top].label}</p><p class="in-small">${res.counts[res.top]} / ${res.total}문장</p></div>
          <div>${shapeIcon.triangle(res.key)}<p class="in-small">전체적인 방향</p><p class="in-big">${CATS[res.key].phrase}</p></div>
          <div>${shapeIcon.circles(res.opinionCount)}<p class="in-small">의견이 포함된 문장</p><p class="in-big">${res.opinionCount}개</p></div>
          <div>${shapeIcon.squares(res.factCount)}<p class="in-small">사실 중심 문장</p><p class="in-big">${res.factCount}개</p></div>
        </div>
      </section>

      ${rel.length ? `<section class="in-sec">
        <p class="in-sec-label"><span>06</span>OTHER ANGLES</p>
        <h3 class="in-sec-title">다른 각도의 기사도 찾아볼까요?</h3>
        <p class="in-small">앵글에 모아둔 같은 주제(${esc(topics[rel[0].t].name)})의 기사 중 ${res.key === 'fact' ? '찬성과 반대' : res.key.includes('positive') ? '반대' : '찬성'} 관점의 보도입니다.</p>
        <div class="in-related">${rel.map(({t, i, stance}) => {
          const src = topics[t].sources && topics[t].sources[i];
          return `<a href="${href(t, i)}" class="in-rel"><i style="--f:${fillOf(stance)}"></i><span class="in-rel-meta">${stance === 'positive' ? '찬성' : '반대'}${src ? ` · ${esc(src.publisher)} · ${esc(src.date)}` : ''}</span><span class="in-rel-title">${esc(topics[t].headlines[i])}</span><span class="in-rel-go">기사 읽기 ↗</span></a>`;
        }).join('')}</div>
      </section>` : ''}

      <div class="in-actions in-final">
        <button class="in-button ghost" type="button" id="new-analysis">다른 기사 분석하기</button>
        <button class="in-button" type="button" id="save-insight" ${saved ? 'disabled' : ''}>${saved ? 'My Page에 저장됨' : 'My Page에 저장'}</button>
        <a class="in-link" id="go-mypage" href="mypage.html#my-insights" ${saved ? '' : 'hidden'}>My Page에서 보기 →</a>
      </div>`;
    show('result');
    if (fromSaved) $('#result-title').textContent = '이 기사는 어떤 각도로 쓰였을까요?';
  }

  // Result interactions
  $('#result').addEventListener('click', e => {
    const layer = e.target.closest('.in-layer [data-view]');
    if (layer) {
      const on = layer.getAttribute('aria-pressed') !== 'true';
      layer.setAttribute('aria-pressed', String(on));
      document.body.classList.toggle('hide-' + layer.dataset.view, !on);
      return;
    }
    const mk = e.target.closest('.in-article-body mark[data-i]');
    if (mk) { showWhy(Number(mk.dataset.i)); return; }
    const jump = e.target.closest('[data-jump]');
    if (jump) {
      const i = Number(jump.dataset.jump);
      showWhy(i);
      const m = document.getElementById('s-' + i);
      if (m) m.scrollIntoView({behavior: 'smooth', block: 'center'});
      return;
    }
    if (e.target.closest('#back-compare')) { show('compare'); return; }
    if (e.target.id === 'new-analysis') {
      pending = null; current = null; pasteUrl = ''; compareSet = null;
      ['#article-url', '#article-text', '#opt-title', '#opt-press', '#opt-date'].forEach(s => { $(s).value = ''; });
      $('#url-status').textContent = '';
      try { history.replaceState(null, '', 'insight.html'); } catch {}
      show('input');
      return;
    }
    if (e.target.id === 'save-insight' && current) {
      const list = read(STORE, []);
      const arr = Array.isArray(list) ? list : [];
      if (!arr.some(x => x.id === current.id)) arr.unshift({...current, savedAt: today()});
      if (write(STORE, arr)) {
        e.target.textContent = 'My Page에 저장됨';
        e.target.disabled = true;
        $('#go-mypage').hidden = false;
      } else {
        e.target.textContent = '저장할 수 없습니다 (브라우저 저장소 확인)';
      }
    }
  });

  $('#compare').addEventListener('keydown', e => {
    const mk = e.target.closest && e.target.closest('.in-cmp-article mark[data-i]');
    if (mk && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); mk.click(); }
  });
  $('#result').addEventListener('keydown', e => {
    const mk = e.target.closest && e.target.closest('.in-article-body mark[data-i]');
    if (mk && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); showWhy(Number(mk.dataset.i)); }
  });

  // ---------- Several articles at once ----------
  const LETTERS = ['A', 'B', 'C', 'D', 'E'];
  let compareSet = null;
  document.querySelector('.in-mode').addEventListener('click', e => {
    const b = e.target.closest('[data-mode]'); if (!b) return;
    const multi = b.dataset.mode === 'multi';
    document.querySelectorAll('.in-mode [data-mode]').forEach(x => x.setAttribute('aria-selected', String(x === b)));
    $('#single-import').hidden = multi; $('#multi-form').hidden = !multi;
  });
  let slots = [{}, {}];
  const readSlots = () => [...document.querySelectorAll('#multi-slots .in-slot')].map(el => ({
    title: el.querySelector('[name=title]').value, press: el.querySelector('[name=press]').value, body: el.querySelector('textarea').value}));
  function paintSlots() {
    $('#multi-slots').innerHTML = slots.map((v, k) => `
      <div class="in-slot">
        <div class="in-slot-head">
          <span class="in-slot-letter">${LETTERS[k]}</span>
          <input name="title" type="text" maxlength="200" placeholder="제목 (선택)" value="${esc(v.title || '')}">
          <input name="press" type="text" maxlength="60" placeholder="언론사 (선택)" value="${esc(v.press || '')}">
          ${slots.length > 2 ? `<button type="button" class="in-slot-remove" data-remove="${k}" aria-label="${LETTERS[k]} 기사 빼기">×</button>` : ''}
        </div>
        <textarea rows="7" placeholder="${LETTERS[k]} 기사 본문을 붙여넣어 주세요.">${esc(v.body || '')}</textarea>
      </div>`).join('');
    $('#add-slot').hidden = slots.length >= 5;
  }
  paintSlots();
  $('#add-slot').addEventListener('click', () => { slots = readSlots(); if (slots.length < 5) slots.push({}); paintSlots(); });
  $('#multi-slots').addEventListener('click', e => {
    const r = e.target.closest('[data-remove]'); if (!r) return;
    slots = readSlots(); slots.splice(Number(r.dataset.remove), 1); paintSlots();
  });
  $('#multi-form').addEventListener('submit', e => {
    e.preventDefault();
    slots = readSlots();
    const filled = slots.filter(v => v.body.trim().length >= 40 && splitSentences(v.body).length >= 2);
    if (filled.length < 2) { $('#multi-status').textContent = '두 문장 이상의 본문이 있는 기사를 2개 이상 넣어주세요.'; return; }
    $('#multi-status').textContent = '';
    compareSet = filled.map(v => analyze({title: v.title.trim(), press: v.press.trim(), body: v.body.trim()}));
    renderCompare(compareSet);
  });

  const nameOf = rec => rec.info.title || (() => { const t = rec.sentences[0] ? rec.sentences[0].text : ''; return '“' + (t.length > 34 ? t.slice(0, 34) + '…' : t) + '”'; })();
  const statsOf = rec => {
    const c = rec.result.counts, n = rec.result.total || 1;
    const pos = c.positive + c['fact-positive'], neg = c.negative + c['fact-negative'];
    const org = rec.sentences.filter(s => s.voice === 'organization').length, per = rec.sentences.filter(s => s.voice === 'personal').length;
    return {pos, neg, fact: c.fact, n, factShare: (c.fact + c['fact-positive'] + c['fact-negative']) / n, lean: rec.result.lean, org, per, opinion: rec.result.opinionCount};
  };
  function compareRuler(recs) {
    const w = 500, cell = 100, byKey = {};
    recs.forEach((r, i) => (byKey[r.result.key] = byKey[r.result.key] || []).push(i));
    const cells = CAT_KEYS.map((k, i) => `<rect x="${i * cell + .5}" y="40.5" width="${cell - 1}" height="40" fill="${svgFill(k)}" stroke="#3d3d37" stroke-width="1" ${byKey[k] ? '' : 'stroke-opacity=".35"'}/><text x="${i * cell + cell / 2}" y="104" text-anchor="middle" class="${byKey[k] ? 'on' : ''}">${CATS[k].label}</text>`).join('');
    const marks = Object.entries(byKey).map(([k, list]) => list.map((ri, j) => {
      const cx = CATS[k].order * cell + cell / 2 + (j - (list.length - 1) / 2) * 24;
      return `<path d="M${cx - 10} 6H${cx + 10}V26H${cx + 4}L${cx} 34L${cx - 4} 26H${cx - 10}Z" fill="#3d3d37"/><text x="${cx}" y="21" text-anchor="middle" class="mk">${LETTERS[ri]}</text>`;
    }).join('')).join('');
    return `<svg class="in-ruler in-cmp-ruler" viewBox="-10 0 520 112" role="img" aria-label="기사별 전체 관점 위치">${svgDefs}${cells}${marks}</svg>`;
  }
  function renderCompare(recs) {
    const st = recs.map(statsOf);
    const pick = (fn, better) => { let b = 0; st.forEach((x, i) => { if (better(fn(x), fn(st[b]))) b = i; }); return b; };
    const most = (fn) => pick(fn, (a, b) => a > b), least = (fn) => pick(fn, (a, b) => a < b);
    const notes = [];
    const allSame = recs.every(r => r.result.key === recs[0].result.key);
    if (allSame) notes.push(`${recs.length}개 기사 모두 ${CATS[recs[0].result.key].phrase}이 주로 나타납니다. 아래 컬러 바에서 문장 배치의 차이를 살펴보세요.`);
    const ip = most(x => x.lean), ineg = least(x => x.lean);
    if (st[ip].lean > 0.05) notes.push(`<b>${LETTERS[ip]} 기사</b>에서 찬성 관점이 가장 두드러지게 나타납니다.`);
    if (st[ineg].lean < -0.05 && ineg !== ip) notes.push(`<b>${LETTERS[ineg]} 기사</b>에서 반대 관점이 가장 두드러지게 나타납니다.`);
    const ifact = most(x => x.factShare);
    notes.push(`사실을 전하는 문장의 비중은 <b>${LETTERS[ifact]} 기사</b>가 가장 높습니다(${Math.round(st[ifact].factShare * 100)}%).`);
    const iv = most(x => x.org + x.per);
    if (st[iv].org + st[iv].per > 0) notes.push(`따옴표로 옮긴 발언은 <b>${LETTERS[iv]} 기사</b>에 가장 많이 담겨 있습니다(단체 □ ${st[iv].org} · 개인 ○ ${st[iv].per}).`);
    const dots = (n, cls) => !n ? "" : `<span class="in-dots ${cls || ''}">${Array.from({length: Math.min(n, 18)}, () => '<i></i>').join('')}${n > 18 ? '<em>…</em>' : ''}</span>`;
    const row = (label, fn) => `<tr><th scope="row">${label}</th>${recs.map((r, i) => `<td><span class="in-cmp-cell">${fn(r, st[i])}</span></td>`).join('')}</tr>`;
    $('#compare').innerHTML = `
      <section class="in-sec">
        <p class="in-sec-label"><span>01</span>ARTICLES</p>
        <ol class="in-cmp-list">${recs.map((r, i) => `<li><span class="in-slot-letter">${LETTERS[i]}</span><span class="in-cmp-name">${esc(nameOf(r))}</span><span class="in-cmp-meta">${[r.info.press, r.result.total + '개 문장'].filter(Boolean).map(esc).join(' · ')}</span></li>`).join('')}</ol>
      </section>
      <section class="in-sec">
        <p class="in-sec-label"><span>02</span>ANGLE MAP</p>
        <p class="in-small">각 기사의 전체 관점이 앵글의 다섯 칸 중 어디에 놓이는지 보여줍니다.</p>
        ${compareRuler(recs)}
      </section>
      <section class="in-sec">
        <p class="in-sec-label"><span>03</span>COLOR PATTERN</p>
        <p class="in-small">기사마다 처음부터 끝까지를 한 줄 20칸으로 나눈 컬러 바입니다. 줄을 누르면 그 기사의 자세한 분석으로 이동합니다.</p>
        <div class="in-cmp-bars">${recs.map((r, i) => `
          <button type="button" class="in-cmp-bar" data-open="${i}">
            <span class="in-slot-letter">${LETTERS[i]}</span>
            <span class="signal-line in-signal in-signal-bar in-signal-sm">${signalBar(r.sentences).replace(/ data-jump="\d+"/g, '')}</span>
            <span class="in-cmp-key"><i style="--f:${fillOf(r.result.key)}"></i>${CATS[r.result.key].label}<em>자세히 →</em></span>
          </button>`).join('')}</div>
        <div class="in-bar-scale in-cmp-scale" aria-hidden="true"><span>기사 시작</span><span>기사 끝</span></div>
      </section>
      <section class="in-sec">
        <p class="in-sec-label"><span>04</span>ARTICLES SIDE BY SIDE</p>
        <p class="in-small">${recs.length === 2 ? '두 기사를 왼쪽(A)과 오른쪽(B)에 나란히 놓았습니다.' : '기사 페이지처럼 왼쪽에 A 기사를, 오른쪽 COMPARE에 나머지 기사를 놓았습니다. 오른쪽 위의 기사를 누르면 그 아래에 전체 기사가 펼쳐집니다.'} 문장 위의 색과 조형은 아래 버튼으로 켜고 끌 수 있고, 문장을 누르면 분석 이유가 표시됩니다.</p>
        <div class="in-reader">
          <div class="layer-panel in-layer">
            <p class="layer-title">관점 표시 <span>버튼으로 색과 조형 켜고 끄기</span></p>
            <div class="reading-tools layer-tools" aria-label="관점 표시 켜고 끄기">${layerButtons()}</div>
          </div>
          <div id="cmp-view"></div>
          <div class="in-why in-cmp-why" aria-live="polite"><p class="in-why-empty">문장을 누르면 “왜 이렇게 분석되었나요?”가 여기에 표시됩니다.</p></div>
        </div>
      </section>
      <section class="in-sec">
        <p class="in-sec-label"><span>05</span>NUMBERS</p>
        <div class="in-cmp-table-wrap"><table class="in-cmp-table">
          <thead><tr><th></th>${recs.map((r, i) => `<th scope="col"><span class="in-slot-letter">${LETTERS[i]}</span></th>`).join('')}</tr></thead>
          <tbody>
            ${row('전체 방향', r => `<span class="in-cmp-key"><i style="--f:${fillOf(r.result.key)}"></i>${CATS[r.result.key].label}</span>`)}
            ${row('가장 많이 나타난 요소', r => `${CATS[r.result.top].label} <small>${r.result.counts[r.result.top]}/${r.result.total}</small>`)}
            ${row('찬성이 담긴 문장', (r, x) => `${dots(x.pos, 'pos')}<b>${x.pos}</b>`)}
            ${row('반대가 담긴 문장', (r, x) => `${dots(x.neg, 'neg')}<b>${x.neg}</b>`)}
            ${row('사실 중심 문장', (r, x) => `${dots(x.fact, 'sq')}<b>${x.fact}</b>`)}
            ${row('의견이 포함된 문장', (r, x) => `${dots(x.opinion)}<b>${x.opinion}</b>`)}
            ${row('발언 인용', (r, x) => `□ ${x.org} · ○ ${x.per}`)}
          </tbody>
        </table></div>
      </section>
      <section class="in-sec">
        <p class="in-sec-label"><span>06</span>READING</p>
        <ul class="in-cmp-notes">${notes.map(n => `<li>${n}</li>`).join('')}</ul>
        <p class="in-note">문장에 쓰인 단어와 구조를 기준으로 기사에 나타난 관점을 비교한 결과입니다. 어떤 기사가 옳거나 틀렸다고 판단하지 않습니다.</p>
      </section>
      <div class="in-actions in-final">
        <button class="in-button ghost" type="button" id="cmp-again">기사 다시 넣기</button>
        <button class="in-button" type="button" id="cmp-save">모두 My Page에 저장</button>
        <a class="in-link" id="cmp-go" href="mypage.html#my-insights" hidden>My Page에서 보기 →</a>
      </div>`;
    cmpMain = 0; cmpOpen = 1;
    paintCmpView();
    show('compare');
  }
  let cmpMain = 0, cmpOpen = 1;
  const cmpHead = (r, i) => `<p class="in-cmp-head"><span class="in-slot-letter">${LETTERS[i]}</span><span class="in-cmp-name">${esc(nameOf(r))}</span><span class="in-cmp-key"><i style="--f:${fillOf(r.result.key)}"></i>${CATS[r.result.key].label}</span></p>`;
  const cmpArticle = (r, i) => `<article class="in-article in-cmp-article" data-rec="${i}">${cmpHead(r, i)}<div class="article-body in-article-body">${articleBody(r.sentences, 'c' + i + '-')}</div></article>`;
  function paintCmpView() {
    const recs = compareSet, view = $('#cmp-view');
    if (recs.length === 2) { view.className = 'in-cmp-view two'; view.innerHTML = recs.map(cmpArticle).join(''); return; }
    view.className = 'in-cmp-view many';
    if (cmpOpen === cmpMain || cmpOpen >= recs.length) cmpOpen = recs.findIndex((_, i) => i !== cmpMain);
    view.innerHTML = cmpArticle(recs[cmpMain], cmpMain) + `<aside class="in-cmp-rail" aria-label="비교할 기사">
      <p class="in-cmp-rail-label">COMPARE <span>기사를 누르면 아래에 전체 기사가 펼쳐집니다</span></p>
      <div class="in-cmp-rows">${recs.map((r, i) => i === cmpMain ? '' : `
        <button type="button" class="in-cmp-row" data-pick="${i}" aria-pressed="${i === cmpOpen}">
          <span class="in-slot-letter">${LETTERS[i]}</span>
          <span class="in-cmp-row-main">
            <span class="in-cmp-row-title">${esc(nameOf(r))}</span>
            <span class="signal-line in-signal in-signal-bar in-signal-xs">${signalBar(r.sentences).replace(/ data-jump="\d+"/g, '')}</span>
          </span>
        </button>`).join('')}</div>
      ${cmpArticle(recs[cmpOpen], cmpOpen).replace('in-cmp-article"', 'in-cmp-article in-cmp-side"')}
    </aside>`;
  }
  $('#compare').addEventListener('click', e => {
    const layer = e.target.closest('.in-layer [data-view]');
    if (layer) {
      const on = layer.getAttribute('aria-pressed') !== 'true';
      layer.setAttribute('aria-pressed', String(on));
      document.body.classList.toggle('hide-' + layer.dataset.view, !on);
      return;
    }
    const mn = e.target.closest('[data-pick]');
    if (mn) { cmpOpen = Number(mn.dataset.pick); paintCmpView(); $('#compare .in-cmp-why').innerHTML = '<p class="in-why-empty">문장을 누르면 “왜 이렇게 분석되었나요?”가 여기에 표시됩니다.</p>'; return; }
    const mk = e.target.closest('.in-cmp-article mark[data-i]');
    if (mk) { const ri = Number(mk.closest('[data-rec]').dataset.rec); showWhy(Number(mk.dataset.i), compareSet[ri], mk, $('#compare .in-cmp-why'), LETTERS[ri]); return; }
    const o = e.target.closest('[data-open]');
    if (o && compareSet) { current = compareSet[Number(o.dataset.open)]; render(current, false); return; }
    if (e.target.id === 'cmp-again') { show('input'); return; }
    if (e.target.id === 'cmp-save' && compareSet) {
      const list = read(STORE, []); const arr = Array.isArray(list) ? list : [];
      compareSet.slice().reverse().forEach(r => { if (!arr.some(x => x.id === r.id)) arr.unshift({...r, savedAt: today()}); });
      if (write(STORE, arr)) { e.target.textContent = `${compareSet.length}개 기사 저장됨`; e.target.disabled = true; $('#cmp-go').hidden = false; }
      else e.target.textContent = '저장할 수 없습니다 (브라우저 저장소 확인)';
    }
  });

  // Reopen a saved analysis: insight.html?saved=<id>
  const savedId = new URLSearchParams(location.search).get('saved');
  if (savedId) {
    const list = read(STORE, []);
    const rec = Array.isArray(list) && list.find(x => x.id === savedId);
    if (rec) { current = rec; render(rec, true); }
  }
})();
