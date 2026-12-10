// My Page archive: bookmarks, saved Insight analyses, notes, and a tucked-away profile.
(() => {
  'use strict';
  const topics = window.ANGLE_TOPICS;
  const savedList = document.querySelector('#saved-articles');
  const notesList = document.querySelector('#saved-notes');
  let storageOk = true;
  let bookmarks = 0;
  let noteCount = 0;

  function read(key, fallback) {
    try { const value = JSON.parse(localStorage.getItem(key)); return value === null ? fallback : value; }
    catch { storageOk = false; return fallback; }
  }
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function link(t, a) {
    const node = el('a', 'ar-title', topics[t].headlines[a]);
    node.href = `article.html?topic=${t}&article=${a}`;
    return node;
  }
  const GREEN = '#c2f7cb', YELLOW = '#ffffc8';
  const FILL = {positive: GREEN, negative: YELLOW, fact: '#fff',
    'fact-positive': `linear-gradient(135deg,#fff 0 49.5%,${GREEN} 50.5% 100%)`,
    'fact-negative': `linear-gradient(135deg,#fff 0 49.5%,${YELLOW} 50.5% 100%)`};
  const LABEL = {positive: '찬성', 'fact-positive': '사실+찬성', fact: '사실', 'fact-negative': '사실+반대', negative: '반대'};
  const swatch = key => { const s = el('span', 'ar-sw'); s.style.setProperty('--f', FILL[key] || 'transparent'); return s; };
  function row(list, sw, body, end) {
    const li = el('li', 'ar-row');
    const mid = el('div');
    body.forEach(n => mid.append(n));
    li.append(sw, mid, end || el('span'));
    list.append(li);
    return li;
  }

  topics.forEach((topic, t) => topic.headlines.forEach((_, a) => {
    const key = `angle:${t}:${a}`;
    const src = topic.sources && topic.sources[a];
    const metaText = `${topic.month || topic.year} · ${topic.name}${src ? ` · ${src.publisher}` : ''}`;
    if (read(key + ':bookmark', false) === true) {
      const sw = el('span', 'ar-sw bm');
      sw.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>';
      const go = el('a', 'ar-go', '기사 읽기 ↗'); go.href = `article.html?topic=${t}&article=${a}`;
      row(savedList, sw, [el('span', 'ar-meta', metaText), link(t, a)], go);
      bookmarks++;
    }
    const notes = read(key + ':notes', []);
    if (!Array.isArray(notes)) return;
    notes.filter(n => n && typeof n.text === 'string').forEach(note => {
      const stance = note.stance === 'negative' ? 'negative' : 'positive';
      row(notesList, swatch(stance), [el('span', 'ar-meta', `${topic.month || topic.year} · ${stance === 'negative' ? '반대' : '찬성'}`), link(t, a), el('p', 'ar-note', note.text)]);
      noteCount++;
    });
  }));

  // MY INSIGHTS: analyses saved from insight.html.
  const insightList = document.querySelector('#saved-insights');
  let insights = read('angle:insights', []);
  if (!Array.isArray(insights)) insights = [];
  function paintInsights() {
    insightList.textContent = '';
    insights.forEach(rec => {
      if (!rec || !rec.id || !Array.isArray(rec.sentences)) return;
      const info = rec.info || {};
      const key = rec.result && rec.result.key;
      const meta = [info.press, info.date ? `보도 ${info.date}` : '', `분석 ${rec.analyzedAt || rec.savedAt || ''}`].filter(Boolean).join(' · ');
      const first = (rec.sentences[0] && rec.sentences[0].text) || '';
      const title = info.title
        ? el('span', 'ar-title', info.title)
        : el('span', 'ar-title muted', `“${first.length > 60 ? first.slice(0, 60) + '…' : first}”`);
      const tag = el('span', 'ar-tag', `결과 · ${LABEL[key] || '-'}`);
      const end = el('span', 'ar-actions');
      const again = el('a', 'ar-go', '다시 보기 →'); again.href = `insight.html?saved=${encodeURIComponent(rec.id)}`;
      const del = el('button', 'ar-del', '삭제'); del.type = 'button';
      del.addEventListener('click', () => {
        insights = insights.filter(x => x.id !== rec.id);
        try { localStorage.setItem('angle:insights', JSON.stringify(insights)); } catch {}
        paintInsights();
      });
      end.append(again, del);
      row(insightList, swatch(key), [el('span', 'ar-meta', meta), title, tag], end);
    });
    document.querySelector('#insight-count').textContent = insightList.children.length;
    if (!insightList.children.length) {
      const p = el('p', 'ar-empty');
      p.innerHTML = '아직 저장한 분석이 없습니다. <a href="insight.html">Insight</a>에서 기사를 분석하고 저장해보세요.';
      insightList.append(p);
    }
  }
  paintInsights();

  document.querySelector('#bookmark-count').textContent = bookmarks;
  document.querySelector('#note-count').textContent = noteCount;
  for (const [list, count, message] of [
    [savedList, bookmarks, '저장한 기사가 없습니다. 기사 상세 화면에서 북마크를 눌러보세요.'],
    [notesList, noteCount, '아직 남긴 관점이 없습니다. 기사를 읽고 나의 생각을 기록해보세요.']
  ]) {
    if (!count) list.append(el('p', 'ar-empty', storageOk ? message : '브라우저 저장소를 사용할 수 없습니다. 저장소 설정을 확인해주세요.'));
  }

  // "로그아웃" clears everything Angle saved in this browser.
  document.querySelector('#logout').addEventListener('click', () => {
    try {
      for (const key of Object.keys(localStorage)) if (key.startsWith('angle')) localStorage.removeItem(key);
    } catch {}
    location.href = 'index.html';
  });

  // Profile
  const nameInput = document.querySelector('#profile-name');
  const photo = document.querySelector('#profile-photo');
  const imageInput = document.querySelector('#profile-image');
  const saveButton = document.querySelector('#profile-save');
  function paintProfile() {
    const name = read('angle:profile:name', 'ANGLE') || 'ANGLE';
    const image = read('angle:profile:image', '');
    nameInput.value = name;
    photo.textContent = image ? '' : name.trim().charAt(0).toUpperCase() || 'A';
    photo.style.backgroundImage = image ? `url('${image}')` : '';
  }
  paintProfile();
  saveButton.addEventListener('click', () => {
    try {
      localStorage.setItem('angle:profile:name', JSON.stringify(nameInput.value.trim() || 'ANGLE'));
      paintProfile();
      saveButton.textContent = '저장됨';
      setTimeout(() => { saveButton.textContent = '저장'; }, 1400);
    } catch {}
  });
  imageInput.addEventListener('change', () => {
    const file = imageInput.files && imageInput.files[0];
    if (!file || !file.type.startsWith('image/')) return;
    if (file.size > 2 * 1024 * 1024) { alert('2MB 이하의 이미지를 선택해주세요.'); imageInput.value = ''; return; }
    const reader = new FileReader();
    reader.onload = () => {
      try { localStorage.setItem('angle:profile:image', JSON.stringify(reader.result)); paintProfile(); }
      catch { alert('프로필 이미지를 저장할 수 없습니다.'); }
    };
    reader.readAsDataURL(file);
  });
})();
