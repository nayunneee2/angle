// Today's Angle reader: one story per ?story= key, with reading tools and comments.
(() => {
  'use strict';
  const stories = {
    worldcup: {
      meta: 'SPORTS · SBS 뉴스 · 2026.06.28', year: '2026 월드컵',
      title: '한국, 8년 만에 월드컵 조별리그 탈락',
      deck: '조 3위 팀 간 경쟁에서 32강 진출 마지노선 밖으로 밀리며 한국 대표팀의 도전이 조별리그에서 끝났습니다.',
      deckNote: '경기일 · 2026.06.28',
      paragraphs: [
        '한국 축구대표팀은 2026 북중미 월드컵 조별리그에서 1승 2패로 조 3위에 머물렀습니다. 확대된 대회 방식에서는 각 조 3위 가운데 성적이 좋은 8개 팀까지 32강에 오를 수 있었지만, 다른 조의 경기 결과가 이어지며 한국의 순위는 진출권 밖으로 밀려났습니다.',
        '이번 탈락으로 한국은 2018년 러시아 대회 이후 8년 만에 월드컵 조별리그를 통과하지 못했습니다. 원정 대회 2회 연속 16강 진출을 목표로 했던 대표팀의 도전도 멈췄습니다.',
        '경기 결과만큼 대표팀 운영과 다음 세대를 향한 준비를 어떻게 평가할 것인지도 중요한 질문으로 남았습니다.'
      ],
      source: '사흘 간의 희망 고문…한국, 8년 만에 조별리그 탈락',
      url: 'https://news.sbs.co.kr/news/endPage.do?news_id=N1008630913'
    },
    odyssey: {
      meta: 'CULTURE · 세계일보 · 2026.09.13', year: '2026 영화',
      title: '‘오디세이’가 불붙인 특별관 스크린쿼터 논쟁',
      deck: '천만 관객을 모은 아이맥스 영화의 상영 기회와 한국영화 보호 제도가 특별관에서 충돌했습니다.',
      paragraphs: [
        '영화 ‘오디세이’는 아이맥스 화면비로 제작돼 특별관 관람 수요가 높지만, 개별 스크린마다 한국영화 의무상영일을 채워야 하는 현행 제도 때문에 상영 일정이 제한될 수 있다는 지적이 나왔습니다.',
        '논쟁의 한쪽에는 관객 선택권과 변화한 상영 환경이 있고, 다른 한쪽에는 한국영화가 관객과 만날 기회를 지켜야 한다는 제도의 취지가 있습니다.',
        '특별관만 예외로 둘지, 의무상영일을 극장 단위로 계산할지 등 다양한 개선안이 함께 논의되고 있습니다.'
      ],
      source: '“천만인데 용아맥서 못 본다고?”…‘오디세이’가 불붙인 스크린쿼터 논쟁',
      url: 'https://v.daum.net/v/20260913141332236'
    },
    bus: {
      meta: 'SOCIETY · HGM · 2026.09.16', year: '2026 교통',
      title: '서울 시내버스 노사 협상 타결, 파업 철회',
      deck: '막판 조정 끝에 임금협상이 타결되면서 예고됐던 파업이 철회되고 첫차부터 정상 운행했습니다.',
      paragraphs: [
        '서울 시내버스 노사는 정기상여금의 통상임금 반영과 임금 산정 기준을 두고 협상을 이어갔습니다. 결렬될 경우 첫차부터 전면 파업이 예고돼 출근길 혼잡 우려가 커졌습니다.',
        '노사는 서울지방노동위원회에서 진행된 막판 조정에서 합의에 도달했습니다. 파업은 철회됐고 서울 시내버스 전 노선은 첫차부터 정상 운행했습니다.',
        '이번 협상은 노동자의 임금 권리, 버스업체의 비용 부담, 시민의 이동권이 함께 걸린 문제라는 점을 보여줬습니다.'
      ],
      source: '서울 시내버스 노사 임금협상 타결…파업 철회·첫차부터 정상운행',
      url: 'https://www.hgm.kr/news/1809'
    }
  };
  // Paragraph classification: 사실 → 찬성(개인) → 반대(단체).
  const paragraphTypes = ['fact', 'positive personal', 'negative organization'];

  const $ = s => document.querySelector(s);
  const id = new URLSearchParams(location.search).get('story');
  const key = stories[id] ? id : 'worldcup';
  const story = stories[key];
  const notesKey = 'angle_today_notes_' + key;
  const bookmarkKey = 'angle_today_bookmark_' + key;

  let statusTimer;
  function status(message) {
    $('#today-status').textContent = message;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => { $('#today-status').textContent = ''; }, 3000);
  }

  // ---- Story ----
  document.title = story.title + ' — Angle';
  $('.today-sidebar-meta').textContent = story.year;
  $('.today-sidebar-deck').textContent = story.deck + (story.deckNote ? '\n' + story.deckNote : '');
  $('.today-meta').textContent = story.meta;
  $('.today-article h1').textContent = story.title;
  $('.today-article .today-deck').textContent = story.deck;
  const body = $('.today-body');
  body.replaceChildren(...story.paragraphs.map((text, i) => {
    const p = document.createElement('p');
    const mark = document.createElement('mark');
    mark.className = paragraphTypes[i];
    mark.textContent = text;
    p.append(mark);
    return p;
  }));
  const source = $('.today-source a');
  source.textContent = story.source + ' ↗';
  source.href = story.url;

  $('.today-cross-list').replaceChildren(...Object.entries(stories).filter(([k]) => k !== key).map(([k, item], index) => {
    const a = document.createElement('a');
    a.href = `today.html?story=${k}`;
    a.innerHTML = `<span>0${index + 1}</span><div><b></b><p></p></div>`;
    a.querySelector('b').textContent = item.title;
    a.querySelector('p').textContent = item.deck;
    return a;
  }));

  // ---- Tools ----
  document.querySelectorAll('[data-today-view]').forEach(button => button.addEventListener('click', () => {
    const on = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(on));
    document.body.classList.toggle('today-hide-' + button.dataset.todayView, !on);
  }));

  const bookmark = $('#today-bookmark');
  try { bookmark.setAttribute('aria-pressed', String(localStorage.getItem(bookmarkKey) === 'true')); } catch {}
  bookmark.addEventListener('click', () => {
    const on = bookmark.getAttribute('aria-pressed') !== 'true';
    bookmark.setAttribute('aria-pressed', String(on));
    try { localStorage.setItem(bookmarkKey, String(on)); } catch {}
    status(on ? '북마크에 저장했습니다.' : '북마크를 해제했습니다.');
  });

  $('#today-share').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(location.href); status('기사 주소를 복사했습니다.'); } catch {}
  });

  let size = 16;
  const setSize = delta => { size = Math.min(21, Math.max(13, size + delta)); body.style.fontSize = size + 'px'; };
  $('#today-font-up').addEventListener('click', () => setSize(1));
  $('#today-font-down').addEventListener('click', () => setSize(-1));

  const listen = $('#today-listen');
  listen.addEventListener('click', () => {
    if (!('speechSynthesis' in window)) return;
    if (speechSynthesis.speaking) { speechSynthesis.cancel(); listen.setAttribute('aria-pressed', 'false'); return; }
    const utterance = new SpeechSynthesisUtterance(story.title + '. ' + story.paragraphs.join(' '));
    utterance.lang = 'ko-KR';
    utterance.onend = () => listen.setAttribute('aria-pressed', 'false');
    speechSynthesis.speak(utterance);
    listen.setAttribute('aria-pressed', 'true');
  });

  // ---- Comments ----
  const examples = [
    {name: '초록시선', stance: 'positive', time: '2026. 09. 23. 오전 09:14', text: '경기 결과뿐 아니라 다음 세대를 위한 준비도 함께 살펴볼 필요가 있어요.',
      reply: {name: '느린뉴스', stance: 'fact', time: '2026. 09. 23. 오전 09:31', text: '대표팀 운영에 대한 여러 관점을 같이 볼 수 있어서 좋았습니다.'}},
    {name: '노란시선', stance: 'negative', time: '2026. 09. 23. 오전 10:02', text: '조별리그 탈락 과정과 책임에 대해서도 충분한 평가가 필요하다고 생각합니다.',
      reply: {name: '모서리', stance: 'positive', time: '2026. 09. 23. 오전 10:18', text: '맞아요. 두 관점을 함께 볼 수 있어서 좋았습니다.'}}
  ];
  const readNotes = () => { try { const v = JSON.parse(localStorage.getItem(notesKey) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

  function paintComments() {
    const all = [...examples, ...readNotes().map(n => ({name: 'ANGLE', time: '저장된 댓글', ...n}))];
    $('.today-notes').innerHTML = all.map(n => `
      <article class="view-note">
        <div class="comment-author">
          <span class="comment-avatar">${esc((n.name || 'A').slice(0, 1))}</span>
          <div class="comment-identity">
            <div class="comment-name-line"><b>${esc(n.name)}</b><span class="comment-stance">${n.stance === 'positive' ? '찬성 의견' : '반대 의견'}</span></div>
            <time>${esc(n.time || '저장된 댓글')}</time>
          </div>
          <button class="comment-report" type="button">신고하기</button>
        </div>
        <div class="comment-body ${n.stance}"><p>${esc(n.text)}</p></div>
        ${n.reply ? `<div class="comment-reply ${n.reply.stance || n.stance}"><div class="reply-meta"><span class="comment-avatar small">${esc(n.reply.name.slice(0, 1))}</span><small>↳ ${esc(n.reply.name)}</small><time>${esc(n.reply.time)}</time></div><p>${esc(n.reply.text)}</p></div>` : ''}
      </article>`).join('');
  }
  paintComments();

  const form = $('#today-view-form');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const text = form.querySelector('textarea').value.trim();
    const stance = new FormData(form).get('stance');
    if (!text || !stance) return;
    try { localStorage.setItem(notesKey, JSON.stringify([...readNotes(), {text, stance}])); } catch {}
    form.reset();
    paintComments();
    status('댓글을 이 브라우저에 저장했습니다.');
  });
  // Clicking a selected stance again clears it.
  form.querySelectorAll('label').forEach(label => {
    const radio = label.querySelector('input');
    label.addEventListener('pointerdown', () => { label.dataset.wasChecked = String(radio.checked); });
    label.addEventListener('click', e => {
      if (label.dataset.wasChecked === 'true') { e.preventDefault(); setTimeout(() => { radio.checked = false; }, 0); }
    });
  });
})();
