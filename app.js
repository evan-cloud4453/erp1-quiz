'use strict';
/* 퀴즈 목록. 새 퀴즈는 data/quizN.js를 만들고 index.html에 script 한 줄을 더하면 열린다. */
const QUIZZES = [
  { id: 'q1', name: 'Quiz 1', scope: '1과 관사와 명사, 2과 형용사와 부사' },
  { id: 'q2', name: 'Quiz 2', scope: '4과 주어와 동사의 수 일치, 5과 문장의 형식' },
  { id: 'q3', name: 'Quiz 3', scope: '6과 동사의 시제, 7과 동명사와 분사' },
  { id: 'q4', name: 'Quiz 4', scope: '8과 부정사와 대명사, 9과 수동태와 비교' },
];
const BANK = { art: ['a', 'an', 'the', '×'], qty: ['many', 'much', 'few', 'little'], prep: ['to', 'for', 'of'], verb: ['to', 'with', 'about', '×'] };
const GROUPS = [['숙제', '숙제 (Actual Test)'], ['수업', '수업 시간 문제'], ['연습', '연습 문제'], ['어휘', '어휘']];
const CIRC = '①②③④⑤⑥⑦⑧';
const $ = s => document.querySelector(s);
const app = $('#app'), top_ = $('#top'), bar = $('#bar'), tabs = $('#tabs');

/* ---------- 도구 ---------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
const paras = (s, cls) => s.split('\n').map(x => `<p class="${cls}">${md(x)}</p>`).join('');
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const same = (a, b) => a.toLowerCase() === b.toLowerCase();
const clean = s => s.toLowerCase().replace(/[‘’]/g, "'").replace(/[.,!?]/g, '').replace(/\s+/g, ' ').trim();
const cap = s => s[0].toUpperCase() + s.slice(1);
const ICON = {
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/></svg>',
  learn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.500C10 5 7 4.500 4 5v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500v13"/></svg>',
  quiz: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h16M6 15.500L16 5.500l2.500 2.500-10 10H6z"/></svg>',
  note: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.500h12v17H6zM9.500 9l5 5M14.500 9l-5 5"/></svg>',
};

/* ---------- 기록 (이 기기에만 저장) ---------- */
// 쓰던 기록이 이어지려면 KEY와 문제 번호(q2.h4.5 같은 id)를 바꾸지 않아야 한다. 새 문제는 새 번호로만 더한다.
const KEY = 'erp1-quiz', fresh = () => ({ wrong: {}, star: {}, last: {}, shuffle: false, session: null });
let db = fresh(), raw = null;
const load = () => { try { raw = localStorage.getItem(KEY); db = Object.assign(fresh(), JSON.parse(raw || '{}')); } catch (e) { /* 저장소를 못 쓰면 이번 방문에만 기록 */ } };
const save = () => { try { const s = JSON.stringify(db); localStorage.setItem(KEY, s); raw = s; } catch (e) { /* 무시 */ } };
load();

/* ---------- 문제 불러오기 ---------- */
const DATA = window.ERP1 || {}, ITEMS = {}, DECKS = {};
for (const z of QUIZZES) {
  const d = DATA[z.id]; if (!d) continue;
  const all = d.vocab.flatMap(v => v.words.map(([en, pos, ko]) => ({ en, pos: pos || 'n', ko })));
  const pick = w => { // 뜻 고르기 보기: 같은 품사를 먼저 쓴다
    const rest = shuffle(all.filter(x => x.en !== w.en)), near = rest.filter(x => x.pos === w.pos);
    return shuffle([w, ...[...near, ...rest.filter(x => x.pos !== w.pos)].slice(0, 3)]).map(x => x.ko);
  };
  d.decks = d.decks.filter(k => k.group !== '어휘').concat([
    { id: 'v1', group: '어휘', title: '뜻 고르기', desc: '영어 단어를 보고 뜻 고르기', items: all.map((w, i) => { const o = pick(w); return { n: i + 1, type: 'mc', word: w.en, options: o, answer: o.indexOf(w.ko), ko: `${w.en}: ${w.ko}` }; }) },
    { id: 'v2', group: '어휘', title: '철자 쓰기', desc: '뜻을 보고 영어로 쓰기', items: all.map((w, i) => ({ n: i + 1, type: 'word', word: w.ko, answer: w.en, hint: true, ko: `${w.en}: ${w.ko}` })) },
  ]);
  d.byId = {};
  for (const k of d.decks) {
    k.ids = k.items.map(x => { const id = `${z.id}.${k.id}.${x.n}`; ITEMS[id] = Object.assign(x, { id, quiz: z.id, src: `${k.group} · ${k.title} ${x.n}번` }); return id; });
    d.byId[k.id] = k;
  }
  const hot = d.hot.map(x => `${z.id}.${x}`);
  d.byId.hot = { id: 'hot', group: '연습', title: '헷갈리기 쉬운 문제 모음', desc: '수업, 숙제, 예상 문제에서 고른 문제', ids: hot };
  DECKS[z.id] = [...d.decks.filter(k => k.group !== '어휘'), d.byId.hot, ...d.decks.filter(k => k.group === '어휘')];
}
// 문제 파일을 못 불러온 날에도 기록은 지우지 않는다. 없는 문제는 화면에서만 뺀다.
const live = () => db.session && db.session.ids.every(id => ITEMS[id]) ? db.session : null;
const mine = (o, q) => Object.keys(o).filter(id => ITEMS[id] && ITEMS[id].quiz === q);

/* ---------- 채점 ---------- */
function grade(x, v) {
  if (v == null) return false;
  if (x.type === 'mc') return v === x.answer;
  if (x.type === 'tap') return x.answers.every((a, i) => v[i] != null && same(a, v[i]));
  if (x.type === 'word') return [x.answer, ...(x.accept || [])].some(a => clean(v) === clean(a));
  const k = Object.keys(x.insert); return k.length === Object.keys(v).length && k.every(i => v[i] === x.insert[i]);
}

/* ---------- 문장 그리기 ---------- */
const starts = before => /(^|[.?!]\s+|[.?!]?\s*[‘“])$/.test(before);
function sentence(x, v, done, cur) {
  const p = x.text.split('{}'), many = p.length > 2; let out = '', before = '';
  p.forEach((t, i) => {
    out += md(t); before += t; if (i === p.length - 1) return;
    const up = s => starts(before) && s !== '×' ? cap(s) : s, no = many ? `<sup>${CIRC[i]}</sup>` : '';
    if (x.type === 'tap') {
      const a = x.answers[i], g = v && v[i];
      if (done) { const ok = g != null && same(g, a); out += `<span class="slot ${ok ? 'ok' : 'no'}">${no}${!ok && g ? `<s>${esc(g)}</s>` : ''}${up(a)}</span>`; }
      else out += `<button class="slot${cur === i ? ' on' : ''}" data-slot="${i}" aria-label="${i + 1}번 빈칸${g ? ', ' + g : ''}">${no}${g ? up(g) : '&nbsp;'}</button>`;
    } else {
      const a = x.type === 'mc' ? x.options[x.answer] : x.answer, ok = done && grade(x, v);
      const mine = done && !ok && v != null && v !== '' ? `<s>${esc(x.type === 'mc' ? x.options[v] : v)}</s>` : '';
      out += done ? `<span class="slot ${ok ? 'ok' : 'no'}">${mine}${esc(a)}</span>` : '<span class="slot" aria-label="빈칸">&nbsp;</span>';
    }
    before += 'x';
  });
  return out;
}
function fixView(x, v, done, cur) {
  v = v || {};
  return x.words.map((w, i) => {
    const a = x.insert[i], g = v[i]; let ins = '';
    const up = s => i === 0 ? cap(s) : s;
    if (done) ins = a ? `<span class="ins ${a === g ? 'ok' : 'no'}">${g && a !== g ? `<s>${g}</s>` : ''}${up(a)}</span>` : g ? `<span class="ins no"><s>${g}</s></span>` : '';
    else if (g) ins = `<span class="ins">${up(g)}</span>`;
    return done ? `${ins}<span class="w">${esc(w)}</span>` : `${ins}<button class="w${cur === i ? ' on' : ''}" data-word="${i}">${esc(w)}</button>`;
  }).join('');
}
function letter(x, solved) {
  const L = DATA[x.quiz].passages[x.passage], ev = solved && x.ev || [], ko = solved && L.ko;
  const txt = t => {
    for (const e of ev) t = t.replace(e, () => `\u0001${e}\u0002`);
    return md(t).replace(/\[\[(\d+)\]\]/g, (_, n) => `<span class="slot${+n === x.n ? ' on' : ''}${+n === x.n && solved ? ' ok' : ''}">${n}</span>`).replace(/\u0001/g, '<mark>').replace(/\u0002/g, '</mark>');
  };
  const line = t => { // '# ' 글 제목, '- ' 목록, '@이름|시각|말' 채팅
    if (t[0] === '@') { const [who, at, say] = t.slice(1).split('|'); return `<p class="who"><b>${esc(who)}</b><span>${esc(at)}</span></p><p>${txt(say)}</p>`; }
    return t.startsWith('# ') ? `<h3>${txt(t.slice(2))}</h3>` : t.startsWith('- ') ? `<p class="li">${txt(t.slice(2))}</p>` : `<p>${txt(t)}</p>`;
  };
  return `<div class="letter" tabindex="0" aria-label="지문" data-p="${x.quiz}.${x.passage}">${L.lines.map((t, i) => line(t) + (ko && ko[i] ? `<p class="tr">${esc(ko[i])}</p>` : '')).join('')}</div>${ko ? `<p class="below"><span>근거 ${ev.length > 1 ? ev.length + '곳' : '문장'}에 표시했습니다</span><button class="link" data-act="tr">해석 보기</button></p>` : ''}`;
}
const aim = box => { const on = box && box.querySelector('mark, .on'); if (on) box.scrollTop += on.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight / 3; };
const answerText = x => x.type === 'mc' ? (x.word ? '' : `(${'ABCDE'[x.answer]}) `) + x.options[x.answer]
  : x.type === 'word' ? x.answer
  : x.type === 'tap' ? (x.answers.length > 1 ? x.answers.map((a, i) => `${CIRC[i]} ${a}`).join('  ') : x.answers[0])
  : x.words.map((w, i) => (x.insert[i] ? `${i ? x.insert[i] : cap(x.insert[i])} ` : '') + w).join(' ');
function feedback(x, v, ok) {
  const head = v == null && !ok ? '정답을 확인하세요' : ok ? '맞았어요' : '틀렸어요';
  const list = x.whys ? `<ol>${x.whys.map((w, i) => { const good = v && v[i] != null && same(v[i], x.answers[i]); return `<li><strong class="${good ? 'o' : 'x'}">${CIRC[i]} ${x.answers[i]}${x.answers[i] === '×' ? ' (관사 없음)' : ''}</strong>${!good && v && v[i] != null ? `<span class="mine">내 답 ${esc(v[i])}</span> ` : ''}${md(w)}</li>`; }).join('')}</ol>` : '';
  return `<section class="fb${ok ? ' good' : ''}" role="status"><h2>${head}</h2>${x.whys || x.word && x.type === 'mc' && ok ? '' : `<p class="a">정답: ${esc(answerText(x))}</p>`}
    <p class="ko">${esc(x.ko)}</p>${x.why ? paras(x.why, 'why') : ''}${list}</section>`;
}

/* ---------- 화면 틀 ---------- */
let route = {};
const go = h => { if (location.hash === h) render(); else location.hash = h; };
const readyData = q => DATA[q];
function frame(tab, title, back) {
  const q = route.q;
  top_.hidden = false; bar.hidden = true; tabs.hidden = false; app.className = '';
  top_.innerHTML = title
    ? `<div class="back"><button data-go="${back}" aria-label="뒤로">${ICON.back}</button><h1 tabindex="-1">${esc(title)}</h1></div>`
    : `<h1 class="brand" tabindex="-1">ERP1 퀴즈 대비</h1><div class="chips">${QUIZZES.map(z => `<button data-go="#/${z.id}/${tab}" aria-pressed="${z.id === q}">${z.name}</button>`).join('')}</div>`;
  tabs.innerHTML = `<div>${[['learn', '개념'], ['quiz', '문제'], ['note', '오답']].map(([k, n]) => `<button data-go="#/${q}/${k}"${k === tab ? ' aria-current="page"' : ''}>${ICON[k]}<i>${n}</i></button>`).join('')}</div>`;
}
const row = (attr, t, d, n = '') => `<button class="row" ${attr}><span><strong>${esc(t)}</strong><small>${esc(d)}</small></span><span class="n">${n}</span></button>`;

/* ---------- 개념 ---------- */
function learn() {
  const d = readyData(route.q), z = QUIZZES.find(x => x.id === route.q);
  frame('learn');
  app.innerHTML = `<h2 class="sec">${esc(z.scope)}</h2><div class="list">${d.concepts.map(c => row(`data-go="#/${z.id}/learn/${c.id}"`, c.title, c.desc)).join('')}
    ${row(`data-go="#/${z.id}/learn/vocab"`, `어휘 ${d.vocab.reduce((s, v) => s + v.words.length, 0)}개`, '뜻을 가리고 외우기')}</div>`;
}
const VIEW = {
  p: v => `<p>${md(v)}</p>`, h: v => `<h2>${md(v)}</h2>`, sub: v => `<h3>${md(v)}</h3>`,
  ul: v => `<ul>${v.map(x => `<li>${md(x)}</li>`).join('')}</ul>`,
  dl: v => `<dl class="dl">${v.map(r => `<div><dt>${md(r[0])}</dt>${r.length > 2 ? `<dd class="how">${md(r[1])}</dd>` : ''}<dd class="ex">${md(r[r.length - 1])}</dd></div>`).join('')}</dl>`,
  rule: v => `<dl class="dl">${v.map(r => `<div><dt class="top"><span>${md(r[0])}</span><span class="tag">${md(r[1])}</span></dt><dd class="ex">${md(r[2])}</dd></div>`).join('')}</dl>`,
  cmp: (v, b) => `<div class="cmp">${v.map((c, i) => `<div><h3>${md(b.head[i])}</h3>${c.map(x => `<p>${md(x)}</p>`).join('')}</div>`).join('')}</div>`,
  words: v => `<div class="words">${v.map(w => `<div><span>${md(w[0])}</span><span>${md(w[1])}</span></div>`).join('')}</div>`,
  pairs: v => `<div class="words pair">${v.map(g => `<div>${g.map(w => `<p><span>${md(w[0])}</span><span>${md(w[1])}</span></p>`).join('')}</div>`).join('')}</div>`,
  table: (v, b) => `<table><thead><tr>${b.head.map(x => `<th>${md(x)}</th>`).join('')}</tr></thead><tbody>${v.map(r => `<tr>${r.map(x => `<td class="ex">${md(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`,
  steps: v => `<ul class="steps">${v.map(s => `<li><strong>${md(s[0])}</strong>${md(s[1])}</li>`).join('')}</ul>`,
};
function related(q, ids) {
  const d = readyData(q);
  return `<h2 class="sec">이 개념 문제 풀기</h2><div class="list">${ids.map(k => deckRow(q, d.byId[k])).join('')}</div>`;
}
function concept(id) {
  const d = readyData(route.q);
  if (id === 'vocab') {
    frame('learn', '어휘', `#/${route.q}/learn`);
    const on = !!concept.cover;
    app.innerHTML = `<button class="switch" role="switch" aria-checked="${on}" data-act="cover" style="margin-top:0">뜻 가리기<i></i></button><p class="note" style="margin:0 0 6px">가린 뜻은 누르면 보입니다.</p>
      <div class="doc${on ? ' cover' : ''}">${d.vocab.map(v => `<h2>${v.title}</h2><div class="words">${v.words.map(w => `<div><span>${w[0]}${w[1] ? `<small>${w[1]}</small>` : ''}</span><button data-act="peek">${w[2]}</button></div>`).join('')}</div>`).join('')}</div>${related(route.q, ['v1', 'v2'])}`;
    return;
  }
  const c = d.concepts.find(x => x.id === id); if (!c) return go(`#/${route.q}/learn`);
  frame('learn', c.title, `#/${route.q}/learn`);
  app.innerHTML = `<article class="doc">${c.blocks.map(b => VIEW[b.t](b.v, b)).join('')}</article>${related(route.q, c.decks)}`;
}

/* ---------- 문제 목록 ---------- */
function deckRow(q, k) {
  const ok = k.ids.filter(id => db.last[id] === 1).length, blanks = k.id === 'c21' ? '' : `${k.ids.length}문제`;
  const done = k.ids.some(id => id in db.last);
  return row(`data-deck="${q}.${k.id}"`, k.title, k.desc, `${blanks || `지문 ${k.ids.length}개`}${done ? `<br><b>${ok}개 맞힘</b>` : ''}`);
}
function quiz() {
  frame('quiz'); const q = route.q, s = live(), groups = GROUPS.map(([g, t]) => [t, DECKS[q].filter(k => k.group === g)]).filter(x => x[1].length);
  const n = s && !s.end && s.quiz === q ? s.res.length : -1;
  app.innerHTML = `${n >= 0 ? `<div class="hero"><h2>${esc(s.title)}</h2><p>${s.ids.length}문제 중 ${n}문제를 풀었습니다.</p><button class="btn" data-act="resume">이어서 풀기</button></div>` : ''}
    <div class="hero"><h2>섞어서 20문제</h2><p>숙제를 중심으로 수업 문제와 어휘를 섞어 냅니다.</p><button class="btn${n >= 0 ? ' line' : ''}" data-act="mix">시작하기</button></div>
    <button class="switch" role="switch" aria-checked="${db.shuffle}" data-act="shuffle">아래 문제도 순서 섞기<i></i></button>
    ${groups.map(([t, ks]) => `<h2 class="sec">${t}</h2><div class="list">${ks.map(k => deckRow(q, k)).join('')}</div>`).join('')}`;
}
function start(title, ids, from, mode) {
  db.session = { quiz: route.q, title, ids, res: [], from: from || `#/${route.q}/quiz`, mode: mode || '' }; save(); go(`#/${route.q}/play`);
}
function mix(q) {
  const take = (g, n) => shuffle(DECKS[q].filter(k => k.group === g && k.id !== 'hot').flatMap(k => k.ids)).slice(0, n);
  return shuffle([...take('숙제', 8), ...take('수업', 6), ...take('연습', 3), ...take('어휘', 3)]);
}

/* ---------- 풀이 ---------- */
let P = null; // 지금 문제의 상태 {x, v, cur, done}
function play() {
  const s = live(); if (!s || s.end) return go(`#/${route.q}/quiz`);
  if (s.res.length >= s.ids.length) { s.end = true; save(); return location.replace(`#/${route.q}/result`); }
  const x = ITEMS[s.ids[s.res.length]];
  P = { x, v: x.type === 'tap' ? [] : x.type === 'fix' ? {} : null, cur: x.type === 'tap' ? 0 : null, done: false };
  draw(); scrollTo(0, 0);
}
function bankHTML(names, off) { return `<div class="bank${off ? ' inline' : ''}"${names.length === 3 ? ' style="grid-template-columns:repeat(3,1fr)"' : ''}>${names.map(b => `<button data-bank="${b}">${b === '×' ? '× <small>없음</small>' : b}</button>`).join('')}</div>`; }
function draw() {
  const { x, v, cur, done } = P, s = db.session, i = s.res.length - (done ? 1 : 0), multi = x.type === 'fix' || x.type === 'tap' && x.answers.length > 1;
  top_.hidden = false; tabs.hidden = true; bar.hidden = false; app.className = 'play';
  top_.innerHTML = `<div class="head"><button data-act="quit" aria-label="그만하고 나가기">${ICON.close}</button><p>${i + 1} / ${s.ids.length}</p><button class="star" data-act="star" aria-pressed="${!!db.star[x.id]}" aria-label="별표">${ICON.star}</button></div><div class="prog"><i style="width:${(i + (done ? 1 : 0)) / s.ids.length * 100}%"></i></div>`;
  let h = `<p class="src" style="margin-top:18px">${esc(x.src)}</p>`;
  if (x.passage) h += letter(x, done);
  if (x.passage && !x.text) h += `<p class="tip"><b>${x.n}번</b> 빈칸에 알맞은 것을 고르세요.</p>`;
  else if (x.word) h += `<p class="q" style="font-size:26px;font-weight:750;line-height:1.4">${esc(x.word)}</p><p class="tip">${x.type === 'mc' ? '알맞은 뜻을 고르세요.' : `첫 글자는 <b>${x.answer[0]}</b>, 모두 ${x.answer.replace(/ /g, '').length}글자${x.answer.includes(' ') ? ', 두 단어' : ''}입니다.`}</p>`;
  else if (x.type === 'fix') h += `<p class="tip" style="margin:0 0 12px">관사가 빠진 문장입니다. ${done ? '' : '관사가 들어갈 자리 <b>바로 뒤 단어</b>를 누른 다음, 아래에서 관사를 고르세요.'}</p><div class="fix">${fixView(x, v, done, cur)}</div>`;
  else h += `<p class="q${x.text.length > 150 ? ' long' : ''}">${sentence(x, v, done, cur)}</p>`;
  if (x.ask) h += `<p class="tip">${esc(x.ask)}</p>`;
  if (x.cue && !done) h += `<p class="cue">${esc(x.cue)}</p>`;
  if (x.type === 'mc') h += `<div class="opts">${x.options.map((o, k) => `<button class="opt${done ? k === x.answer ? ' ok' : k === v ? ' no' : '' : ''}" data-opt="${k}"${done ? ' disabled' : ''}>${x.word ? '' : `<i>${'ABCDE'[k]}</i>`}<span>${esc(o)}</span>${done && k === x.answer ? '<em>정답</em>' : done && k === v ? '<em>내 답</em>' : ''}</button>`).join('')}</div>`;
  if (x.type === 'word' && !done) h += `<form data-form><input name="w" aria-label="답" placeholder="영어로 쓰세요" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="done" lang="en"><button class="btn">확인</button></form>${x.hint ? '' : `<p class="tip"><button class="link" data-act="hint">첫 글자 보기</button></p>`}`;
  if (x.type === 'tap' && !multi && !done) h += bankHTML(BANK[x.bank], true);
  if (done) h += feedback(x, P.skip ? null : v, P.ok);
  const old = $('.letter'), keep = old ? [old.dataset.p, old.scrollTop] : []; // 같은 지문이 이어지면 읽던 자리에서 시작
  app.innerHTML = h;
  if (done) bar.innerHTML = `<div><button class="btn" data-act="next">${s.res.length >= s.ids.length ? '결과 보기' : '다음 문제'}</button></div>`;
  else if (multi) {
    const names = x.type === 'fix' ? ['a', 'an', 'the', '지우기'] : BANK[x.bank], full = x.type === 'fix' ? Object.keys(v).length > 0 : x.answers.every((_, k) => v[k] != null);
    bar.innerHTML = `<div>${bankHTML(names)}<div class="two"><button class="quiet" data-act="skip">모르겠어요</button><button class="btn" data-act="check"${full ? '' : ' disabled'}>정답 확인</button></div></div>`;
    if (x.type === 'fix' && cur == null) bar.querySelectorAll('[data-bank]').forEach(b => b.disabled = true);
  } else bar.innerHTML = `<div style="text-align:center"><button class="quiet" data-act="skip">모르겠어요</button></div>`;
  app.style.paddingBottom = bar.offsetHeight + 28 + 'px';
  const box = $('.letter'); if (box) { if (box.dataset.p === keep[0]) box.scrollTop = keep[1]; aim(box); }
  if (done) { const f = $('.fb'), r = f.getBoundingClientRect(), room = innerHeight - bar.offsetHeight; if (r.top > room - 120 || r.bottom > room) scrollBy({ top: Math.min(r.top - top_.offsetHeight - 12, r.bottom - room + 20), behavior: 'smooth' }); }
}
function finish(skip) {
  const { x, v } = P, ok = !skip && grade(x, v), s = db.session;
  P.done = true; P.ok = ok; P.skip = skip; s.res.push(ok ? 1 : 0); db.last[x.id] = ok ? 1 : 0;
  if (ok) { if (s.mode === 'note') delete db.wrong[x.id]; } else db.wrong[x.id] = (db.wrong[x.id] || 0) + 1;
  save(); draw();
  if (!finish.asked && navigator.storage && navigator.storage.persist) { finish.asked = true; navigator.storage.persist().catch(() => {}); } // 브라우저가 저장 공간을 정리할 때 이 사이트는 남겨 달라는 요청
}

/* ---------- 결과, 오답 ---------- */
function card(id) {
  const x = ITEMS[id];
  const q = x.passage && !x.text ? `${x.n}번 빈칸` : x.word ? esc(x.word) : x.type === 'fix' ? esc(x.words.join(' ')) : md(x.text).split('{}').map((t, i, a) => i < a.length - 1 ? `${t}<b>${a.length > 2 ? CIRC[i] : ''}____</b>` : t).join('') + (x.cue ? ` (${esc(x.cue)})` : '');
  const o = x.type === 'mc' ? `<br><span class="o4">${x.options.map((t, i) => `${x.word ? '' : `(${'ABCDE'[i]}) `}${esc(t)}`).join(x.options.some(t => t.length > 20) ? '<br>' : ' &nbsp; ')}</span>` : '';
  return `<details><summary><small>${esc(x.src)}</small>${q}${o}</summary><div>${x.passage ? letter(x, !!x.text) + (x.text ? '' : '<br>') : ''}${feedback(x, null, false)}</div></details>`;
}
function result() {
  const s = live(); if (!s || !s.end) return go(`#/${route.q}/quiz`);
  frame('quiz', s.title, s.from);
  const n = s.ids.length, ok = s.res.reduce((a, b) => a + b, 0), bad = s.ids.filter((_, i) => !s.res[i]);
  app.innerHTML = `<div class="score"><p>${ok}<small> / ${n}</small></p><p>${bad.length ? `${bad.length}문제를 틀렸습니다. 오답에 모아 두었습니다.` : '모두 맞혔습니다.'}</p></div>
    ${bad.length ? `<button class="btn" data-act="rebad">틀린 ${bad.length}문제 다시 풀기</button>` : ''}<button class="btn line" data-go="${s.from}">목록으로</button>
    ${bad.length ? `<h2 class="sec">틀린 문제</h2>${bad.map(card).join('')}` : ''}`;
}
function note() {
  frame('note'); const q = route.q, w = mine(db.wrong, q), st = mine(db.star, q);
  const bad = w.sort((a, b) => db.wrong[b] - db.wrong[a]);
  app.innerHTML = !w.length && !st.length ? `<div class="empty"><strong>아직 오답이 없습니다</strong>문제를 풀다가 틀리면 여기에 모입니다.<br>별표한 문제도 여기서 볼 수 있습니다.</div><button class="btn" data-go="#/${q}/quiz">문제 풀러 가기</button>`
    : `${w.length ? `<div class="hero"><h2>틀린 문제 ${w.length}개</h2><p>다시 풀어서 맞히면 목록에서 빠집니다.</p><button class="btn" data-act="replay">오답 다시 풀기</button></div><h2 class="sec">많이 틀린 순서</h2>${bad.map(card).join('')}` : ''}
    ${st.length ? `<h2 class="sec">별표한 문제 ${st.length}개</h2><button class="btn line" data-act="restar" style="margin-bottom:10px">별표한 문제 풀기</button>${st.map(card).join('')}` : ''}`;
  app.innerHTML += `<p class="note">기록은 이 기기의 브라우저에만 저장됩니다.</p><p class="links"><button class="link" data-go="#/${q}/backup">기록 백업, 불러오기</button>${Object.keys(db.last).length ? '<button class="link" data-act="reset">기록 모두 지우기</button>' : ''}</p>`;
}

/* ---------- 기록 백업: q2.h4:o1,2;x5;w5*2;s3 (o 맞힘, x 틀림, w 오답과 횟수, s 별표) ---------- */
function pack() {
  const g = {}, put = (k, id, v = '') => { const c = id.lastIndexOf('.'), d = g[id.slice(0, c)] = g[id.slice(0, c)] || {}; (d[k] = d[k] || []).push(id.slice(c + 1) + v); };
  for (const id in db.last) put(db.last[id] ? 'o' : 'x', id);
  for (const id in db.wrong) put('w', id, db.wrong[id] > 1 ? '*' + db.wrong[id] : '');
  for (const id in db.star) put('s', id);
  return ['ERP1 기록', ...Object.keys(g).map(d => `${d}:${Object.keys(g[d]).map(k => k + g[d][k].join(',')).join(';')}`)].join(' ');
}
function unpack(t) { // 지금 있는 기록은 두고 없는 것만 더한다. 더한 문제 수를 돌려주고, 백업 글이 아니면 -1
  const had = new Set(Object.keys(db.last)); let n = -1;
  for (const [, d, body] of t.matchAll(/(q\d+\.\w+):([osxw][\w,;*]*)/g)) for (const p of body.split(';')) for (const v of p.slice(1).split(',')) {
    const [no, times] = v.split('*'), id = `${d}.${no}`; if (n < 0) n = 0; if (!no) continue;
    if (p[0] === 's') db.star[id] = 1;
    else if (had.has(id)) continue;
    else if (p[0] === 'w') db.wrong[id] = +times || 1;
    else { db.last[id] = p[0] === 'o' ? 1 : 0; n++; }
  }
  return n;
}
function backup() {
  frame('note', '기록 백업', `#/${route.q}/note`); const n = Object.keys(db.last).length;
  app.innerHTML = `<div class="doc"><p>기록은 이 기기, 이 브라우저에만 있습니다. 브라우저의 사이트 데이터를 지우거나 휴대폰을 바꾸면 이어지지 않으니, 필요하면 복사해 두세요.</p>
    <h2>백업하기</h2>${n ? `<p>푼 문제 ${n}개와 오답, 별표가 담긴 글입니다. 복사해서 메모장이나 나에게 보내는 채팅에 붙여 두세요.</p><textarea id="mycode" readonly aria-label="내 기록">${esc(pack())}</textarea><button class="btn" data-act="copy">복사하기</button>` : '<p>아직 푼 문제가 없습니다.</p>'}
    <h2>불러오기</h2><p>복사해 둔 글을 붙여 넣으세요. 지금 있는 기록은 그대로 두고 없는 기록만 더합니다.</p><textarea id="paste" aria-label="백업한 글" placeholder="여기에 붙여 넣기" autocapitalize="none" autocorrect="off" spellcheck="false"></textarea><button class="btn line" data-act="restore">불러오기</button><p class="note" role="status" id="said"></p></div>`;
}
function soon(tab) {
  const z = QUIZZES.find(x => x.id === route.q); frame(tab);
  const lost = $(`script[src*="quiz${z.id.slice(1)}.js"]`); // 파일은 있는데 못 받아 온 때
  app.innerHTML = lost ? `<div class="empty"><strong>문제를 불러오지 못했습니다</strong>푼 기록은 그대로 있습니다. 인터넷 연결을 확인하고 다시 열어 주세요.</div><button class="btn" data-act="reload">다시 열기</button>`
    : `<div class="empty"><strong>준비 중입니다</strong>${z.name}<br>${esc(z.scope)}</div><button class="btn line" data-go="#/${QUIZZES.filter(z => DATA[z.id]).pop().id}/${tab}">다른 퀴즈 보기</button>`;
}

/* ---------- 이동과 누르기 ---------- */
function render() {
  const [, q, page, sub] = location.hash.split('/');
  if (!QUIZZES.some(z => z.id === q)) return location.replace(`#/${DATA[db.at] ? db.at : QUIZZES.filter(z => DATA[z.id]).pop().id}/quiz`); // 마지막에 본 퀴즈, 처음이면 가장 새 퀴즈
  if (DATA[q] && db.at !== q) { db.at = q; save(); }
  route = { q, page, sub }; app.style.paddingBottom = '';
  if (!readyData(q)) soon(['learn', 'quiz', 'note'].includes(page) ? page : 'quiz');
  else if (page === 'learn') sub ? concept(sub) : learn();
  else if (page === 'play') return play();
  else if (page === 'result') result();
  else if (page === 'note') note();
  else if (page === 'backup') backup();
  else quiz();
  scrollTo(0, 0);
}
const ACT = {
  mix: () => start('섞어서 20문제', mix(route.q)),
  reload: () => location.reload(),
  resume: () => go(`#/${route.q}/play`),
  shuffle: b => { db.shuffle = !db.shuffle; save(); b.setAttribute('aria-checked', db.shuffle); },
  cover: b => { concept.cover = !concept.cover; b.setAttribute('aria-checked', concept.cover); $('.doc').classList.toggle('cover', concept.cover); document.querySelectorAll('.words .on').forEach(x => x.classList.remove('on')); },
  peek: b => b.classList.toggle('on'),
  quit: () => go(db.session ? db.session.from : `#/${route.q}/quiz`),
  star: b => { const id = P.x.id; if (db.star[id]) delete db.star[id]; else db.star[id] = 1; save(); b.setAttribute('aria-pressed', !!db.star[id]); },
  hint: b => { b.parentNode.innerHTML = `첫 글자는 <b>${P.x.answer[0]}</b>입니다.`; const i = $('input'); if (i) i.focus(); },
  check: () => finish(), skip: () => finish(true), next: () => play(),
  rebad: () => { const s = db.session; start(s.title, s.ids.filter((_, i) => !s.res[i]), s.from, 'note'); },
  replay: () => start('오답 다시 풀기', shuffle(mine(db.wrong, route.q)), `#/${route.q}/note`, 'note'),
  restar: () => start('별표한 문제', mine(db.star, route.q), `#/${route.q}/note`, 'note'),
  reset: () => { if (confirm('모든 퀴즈의 맞힌 기록, 오답, 별표를 지울까요? 되돌릴 수 없습니다.')) { db = Object.assign(fresh(), { shuffle: db.shuffle, at: db.at }); save(); render(); } },
  tr: b => { const box = b.closest('.below').previousElementSibling; b.textContent = box.classList.toggle('ko') ? '해석 숨기기' : '해석 보기'; aim(box); },
  copy: b => { const t = $('#mycode'), ok = () => { b.textContent = '복사했습니다'; }, hand = () => { t.select(); if (document.execCommand('copy')) ok(); }; if (navigator.clipboard) navigator.clipboard.writeText(t.value).then(ok, hand); else hand(); },
  restore: () => { const n = unpack($('#paste').value); if (n >= 0) { save(); backup(); } $('#said').textContent = n < 0 ? '백업한 글이 아닙니다. 처음부터 끝까지 복사했는지 확인하세요.' : n ? `${n}문제의 기록을 더했습니다.` : '새로 더할 기록이 없습니다. 이미 모두 있습니다.'; },
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.go) return go(d.go);
  if (d.act) return ACT[d.act](b);
  if (d.deck) { const [q, k] = d.deck.split('.'), t = readyData(q).byId[k]; return start(t.title, db.shuffle ? shuffle(t.ids) : [...t.ids], route.page === 'learn' ? location.hash : ''); }
  if (!P || P.done) return;
  if (d.opt) { P.v = +d.opt; return finish(); }
  if (d.slot) { P.cur = +d.slot; return draw(); }
  if (d.word) { P.cur = P.cur === +d.word ? null : +d.word; return draw(); }
  if (d.bank) {
    const { x, v } = P;
    if (x.type === 'fix') { if (d.bank === '지우기') delete v[P.cur]; else v[P.cur] = d.bank; P.cur = null; return draw(); }
    v[P.cur] = d.bank; if (x.answers.length === 1) return finish();
    const nx = x.answers.findIndex((_, i) => i > P.cur && v[i] == null), first = x.answers.findIndex((_, i) => v[i] == null);
    P.cur = nx >= 0 ? nx : first >= 0 ? first : P.cur; draw();
  }
});
document.addEventListener('submit', e => { e.preventDefault(); const i = $('input'); if (!P || P.done || !i || !i.value.trim()) return; P.v = i.value.trim(); i.blur(); finish(); });
addEventListener('hashchange', render);
document.addEventListener('toggle', e => { if (e.target.open) aim(e.target.querySelector('.letter')); }, true);
// 다른 탭에서 풀고 돌아왔을 때 옛 기록으로 덮어쓰지 않도록 저장된 기록을 다시 읽는다
const sync = () => { let now = null; try { now = localStorage.getItem(KEY); } catch (e) { /* 무시 */ } if (now && now !== raw) { load(); render(); } };
document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
addEventListener('pageshow', sync); addEventListener('focus', sync);
render();
