// ======================================================================
// Petit bac : une lettre, des catégories, « Stop ! », puis on vérifie ensemble
// Phases : w (on écrit) → v (vérification, une catégorie à la fois) → b (classement)
// ======================================================================
import { h, icon } from './ui.js';
import { now } from './room.js';
import { botPlan } from './bacbot.js';

export const BOT = 'bot';

export const CATS = ['Prénom', 'Pays', 'Ville', 'Animal', 'Fruit ou légume', 'Métier', 'Objet', 'Plat', 'Film ou série', 'Célébrité', 'Marque', 'Sport', 'Couleur', 'Vêtement'];
export const BAC = { n: 5, sec: 120, bot: '', cats: ['Prénom', 'Pays', 'Animal', 'Fruit ou légume', 'Métier', 'Objet'] };
export const MIN_CATS = 3; export const MAX_CATS = 8;

const LETTERS = 'ABCDEFGHIJLMNOPRSTV'; // sans K, Q, U, W, X, Y, Z : trop frustrant
const T_LETTER = 2000; // la lettre s'affiche avant de pouvoir écrire
const T_STOP = 5000; // il reste 5 s aux autres après un « Stop ! »
const T_SEND = 700; // temps laissé aux derniers mots pour arriver
const T_VOTE = 45000; // par catégorie, sauf si tout le monde est prêt avant
const T_BOARD = 4200;

export function drawLetters(n, avoid) {
  let pool = [...LETTERS].filter((l) => !avoid.has(l));
  if (pool.length < n) { avoid.clear(); pool = [...LETTERS]; }
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const out = pool.slice(0, n); out.forEach((l) => avoid.add(l));
  return out;
}

// « L'Éléphant » → « elephant » : on ignore accents, majuscules et article
export function norm(w) {
  const s = (w || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/gi, 'oe').replace(/æ/gi, 'ae').toLowerCase().replace(/[’`]/g, '\'').trim();
  const cut = s.replace(/^(l'|d'|les |le |la |une |un |des |du )\s*/, '');
  return { full: s.replace(/[^a-z0-9]/g, ''), cut: (cut || s).replace(/[^a-z0-9]/g, '') };
}
export function startsWith(w, letter) {
  const l = letter.toLowerCase(); const n = norm(w);
  return n.cut.length > 1 && (n.cut[0] === l || n.full[0] === l);
}
const same = (w) => norm(w).cut.replace(/[sx]$/, '');

export function bacGame(ctx) {
  const { room, stage, face, nameOf, makeTimer, drawCrowd, timers } = ctx;
  const S = () => room.S; const me = () => room.me;
  const dataOf = (k, id) => { const d = S()[k]?.[id]; return d && d.r === S().r ? d : null; };
  // le robot n'a que les mots qu'il a eu le temps d'écrire avant la fin
  const botWords = (spent) => S().g.bot[S().r].map((x) => (x && x[1] <= spent ? x[0] : ''));
  const words = (id) => (id === BOT ? (S().g.bot ? botWords(S().phase === 'w' ? Math.min(now(), S().end) - S().at : S().spent) : []) : dataOf('w', id)?.l || []);
  const solo = () => room.order().length < 2;
  let live = null; // écran affiché : { kind, refresh }
  let readyAt = 0;

  // ---------- points
  function judge(ci) {
    const s = S(); const letter = s.g.letters[s.r]; const ids = ctx.inGame(); const on = room.order();
    const list = ids.map((id) => {
      const w = (words(id)[ci] || '').trim();
      const no = on.filter((v) => dataOf('vt', v)?.l.includes(`${ci}:${id}`));
      const jury = on.filter((v) => v !== id).length;
      const good = !!w && startsWith(w, letter);
      // demi-point : voté par les autres, ou reconnu par le joueur lui-même. Un refus compte aussi comme « pas 10 ».
      const half = on.filter((v) => dataOf('vt', v)?.l.includes(`h${ci}:${id}`));
      const cut = half.includes(id) || (half.length > 0 && half.length + no.length > jury / 2);
      return { id, w, no, half, cut, good, need: Math.floor(jury / 2) + 1, ok: good && !no.includes(id) && !(jury && no.length > jury / 2) };
    });
    const count = {}; for (const x of list) if (x.ok) count[same(x.w)] = (count[same(x.w)] || 0) + 1;
    for (const x of list) { x.dup = x.ok && count[same(x.w)] > 1; x.pts = !x.ok ? 0 : x.dup || x.cut ? 5 : 10; }
    return list;
  }
  function scoreRound() {
    const s = S(); const out = { ...(s.pts || {}) };
    for (const id of ctx.inGame()) { out[id] = [...(out[id] || [])]; for (let i = 0; i <= s.r; i++) out[id][i] ||= [0, 0]; out[id][s.r] = [0, 0]; }
    s.g.cats.forEach((_, ci) => judge(ci).forEach((x) => { out[x.id][s.r][0] += x.pts; if (x.pts === 10) out[x.id][s.r][1]++; }));
    return out;
  }
  function rank(r) {
    const s = S();
    const rows = ctx.inGame().map((id) => {
      let q = 0, uniq = 0; const l = s.pts?.[id] || [];
      for (let i = 0; i <= r; i++) { q += l[i]?.[0] || 0; uniq += l[i]?.[1] || 0; }
      const last = l[r]?.[0] || 0;
      return { id, q, uniq, txt: String(q), many: q > 1, dl: '+' + last, sg: last };
    });
    rows.sort((a, b) => b.q - a.q || b.uniq - a.uniq || (a.id < b.id ? -1 : 1));
    rows.forEach((x, i) => { x.rank = i; });
    return rows;
  }

  // ---------- déroulé
  const newGame = (c, avoid) => {
    const letters = drawLetters(c.n, avoid);
    return base({ game: 'bac', n: c.n, sec: c.sec, cats: c.cats, letters, bot: botPlan(c.bot, letters, c.cats) });
  };
  const base = (g) => ({ g, w: {}, vt: {}, pts: {}, phase: 'w', stop: null });
  const nextCat = (from) => { for (let c = from; c < S().g.cats.length; c++) if (ctx.inGame().some((id) => (words(id)[c] || '').trim())) return c; return -1; };
  function toCat(from) {
    const t = now();
    if (S().phase === 'w') S().spent = S().end - S().at; // temps d'écriture réel (« Stop ! » compris)
    const c = nextCat(from);
    if (c >= 0) room.update({ phase: 'v', ci: c, at: t, end: t + T_VOTE });
    else room.update({ phase: 'b', at: t, next: t + T_BOARD, pts: scoreRound() });
  }
  function step(t, late) {
    const s = S();
    if (s.phase === 'b') {
      if (t < s.next) return;
      if (s.r + 1 >= s.g.n) { s.status = 'end'; return; }
      s.r++; s.phase = 'w'; s.stop = null; s.at = s.next + T_LETTER; s.end = s.at + s.g.sec * 1000;
    } else if (s.phase === 'w') {
      if (t > s.end + T_SEND + late) { toCat(0); return; }
      // le robot a tout rempli : lui aussi peut dire stop
      const b = s.g.bot?.[s.r];
      if (b && !s.stop && b.every(Boolean)) {
        const at = s.at + Math.max(...b.map((x) => x[1])) + 2500;
        if (t > at + late && t < s.end - T_STOP) room.update({ stop: BOT, end: t + T_STOP });
      }
    } else {
      const ids = room.order(); const all = ids.length && ids.every((id) => (dataOf('vt', id)?.ok ?? -1) >= s.ci);
      if (!all) readyAt = 0; else if (!readyAt) readyAt = t;
      if (t > s.end + late || (all && t > readyAt + 150 + late)) { readyAt = 0; toCat(s.ci + 1); }
    }
  }
  function view(t) {
    const s = S();
    if (s.phase === 'w') return t < s.at - T_LETTER ? 'cd' : t < s.at ? 'let' : t < s.end ? 'write' : 'sent';
    return s.phase === 'v' ? 'vote' + s.ci : 'board';
  }

  // ---------- écrans
  function draw(v) {
    live = null;
    if (v === 'cd') stage.replaceChildren(h('div', { class: 'mg-count' }, h('p', { class: 'muted' }, `Petit bac, ${S().g.n} lettres`), h('b', {}, 'Prêts ?')));
    else if (v === 'let') drawLetter();
    else if (v === 'write') drawWrite();
    else if (v === 'sent') stage.replaceChildren(h('div', { class: 'mg-count' }, h('b', { class: 'bac-stop' }, 'Stop !'), h('p', { class: 'muted' }, S().stop ? `${nameOf(S().stop)} a tout rempli` : 'Temps écoulé')));
    else if (v.startsWith('vote')) drawVote();
    else ctx.drawBoard();
  }
  function drawLetter() {
    const s = S(); const L = s.g.letters[s.r]; const b = h('b', { class: 'bac-big' }, L);
    stage.replaceChildren(h('div', { class: 'mg-count' }, h('p', { class: 'muted' }, `Manche ${s.r + 1} sur ${s.g.n}`), b));
    const until = s.at - T_LETTER + 800;
    const roll = setInterval(() => {
      if (now() < until && b.isConnected) { b.textContent = LETTERS[Math.floor(Math.random() * LETTERS.length)]; return; }
      clearInterval(roll); b.textContent = L; b.classList.add('land');
    }, 65);
    timers.push(roll);
  }

  function drawWrite() {
    const s = S(); const r = s.r; const L = s.g.letters[r]; const gid = s.g.id;
    const saved = words(me()); let sendT = null; let sentAt = 0;
    const inputs = s.g.cats.map((c, i) => h('input', { type: 'text', value: saved[i] || '', maxlength: '40', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', autocapitalize: 'words',
      enterkeyhint: i < s.g.cats.length - 1 ? 'next' : 'done', placeholder: L + '…', 'aria-label': c }));
    const flush = () => {
      clearTimeout(sendT); sendT = null; sentAt = Date.now();
      const st = S(); if (st?.g?.id !== gid || st.r !== r) return;
      room.put('w', { r, l: inputs.map((x) => x.value.trim().slice(0, 40)) });
    };
    const stop = () => {
      const st = S();
      if (!full() || st.phase !== 'w' || st.r !== r || st.stop || now() > st.end - T_STOP) return;
      flush(); navigator.vibrate?.(30);
      room.update({ stop: me(), end: now() + T_STOP });
    };
    const full = () => inputs.every((x) => startsWith(x.value, L));
    const btn = h('button', { class: 'btn primary bac-btn', onclick: stop });
    const timer = makeTimer();
    const note = h('div', { class: 'bac-note', role: 'status' });
    const upd = () => {
      inputs.forEach((x) => { const v = x.value.trim(); x.parentElement.classList.toggle('ok', startsWith(v, L)); x.parentElement.classList.toggle('ko', !!v && norm(v).cut.length > 1 && !startsWith(v, L)); });
      const n = inputs.filter((x) => startsWith(x.value, L)).length;
      const f = n === inputs.length; const st = S();
      btn.disabled = !f || !!st.stop || now() > st.end - T_STOP;
      btn.textContent = f ? 'Stop !' : `${n} / ${inputs.length}`;
    };
    const list = h('div', { class: 'bac-list' }, s.g.cats.map((c, i) => h('label', { class: 'bac-in' }, h('span', {}, c), inputs[i], icon('check'))));
    inputs.forEach((x, i) => {
      x.addEventListener('input', () => { upd(); if (!sendT) sendT = setTimeout(flush, Math.max(250, 1500 - (Date.now() - sentAt))); });
      x.addEventListener('blur', flush);
      x.addEventListener('focus', () => setTimeout(() => x.isConnected && x.parentElement.scrollIntoView({ block: 'center', behavior: 'smooth' }), 260));
      x.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        const nx = [...inputs.slice(i + 1), ...inputs.slice(0, i)].find((y) => !y.value.trim());
        if (nx) nx.focus(); else x.blur();
      });
    });
    stage.replaceChildren(h('div', { class: 'bac' },
      h('div', { class: 'bac-head' }, h('div', { class: 'bac-letter' }, L),
        h('div', { class: 'grow' }, h('div', { class: 'bac-r' }, `Manche ${r + 1} sur ${s.g.n}`), timer.el), btn),
      note, list));
    upd();
    let seenEnd = 0;
    const refresh = () => {
      const st = S(); if (st.end === seenEnd) return; seenEnd = st.end;
      timer.set(st.stop ? st.end - T_STOP : st.at, st.end);
      note.textContent = st.stop ? (st.stop === me() ? 'Stop ! Les autres ont 5 secondes.' : `${nameOf(st.stop)} a dit stop ! Finis vite.`) : '';
      note.classList.toggle('on', !!st.stop); upd();
    };
    refresh();
    // les derniers mots partent juste avant la fin
    const last = setInterval(() => {
      if (!list.isConnected) { clearInterval(last); return; }
      if (now() > S().end - 150) { clearInterval(last); flush(); }
    }, 60);
    timers.push(last);
    live = { refresh };
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) inputs.find((x) => !x.value)?.focus();
  }

  function drawVote() {
    const s = S(); const ci = s.ci; const L = s.g.letters[s.r];
    const mine = () => dataOf('vt', me()) || { l: [], ok: -1 };
    const timer = makeTimer(); timer.set(s.at, s.end);
    const cards = {}; const list = h('div', { class: 'bac-votes' });
    const cta = h('button', { class: 'btn primary block', onclick: () => {
      const m = mine(); if (S().phase !== 'v' || S().ci !== ci) return;
      room.put('vt', { r: s.r, l: m.l, ok: ci }); refresh(); drawCrowd();
    } });
    // un seul avis par mot : refusé ou demi-point, un second appui l'annule
    const toggle = (id, pre = '') => {
      if (S().phase !== 'v' || S().ci !== ci) return;
      const m = mine(); const k = `${pre}${ci}:${id}`;
      const l = m.l.filter((x) => x !== `${ci}:${id}` && x !== `h${ci}:${id}`);
      room.put('vt', { r: s.r, ok: m.ok, l: m.l.includes(k) ? l : [...l, k] });
      navigator.vibrate?.(10); refresh();
    };
    function refresh() {
      if (S().phase !== 'v' || S().ci !== ci) return;
      const res = judge(ci);
      for (const x of res) {
        let c = cards[x.id];
        if (!c || c.w !== x.w) {
          const pt = h('b', { class: 'bac-pt' }); const why = h('small');
          const no = x.w && x.good && (x.id !== me() || solo()) ? h('button', { class: 'bac-no', 'aria-label': `Refuser « ${x.w} »`, onclick: () => toggle(x.id) }, icon('x')) : null;
          const hf = x.w && x.good && ctx.inGame().length > 1 ? h('button', { class: 'bac-no half', 'aria-label': `Demi-point pour « ${x.w} »`, onclick: () => toggle(x.id, 'h') }, '½') : null;
          const el = h('div', { class: 'bac-card' }, face(x.id), h('div', { class: 'grow' }, h('span', { class: 'bac-who' }, nameOf(x.id)), h('div', { class: 'bac-w' }, x.w || 'Rien'), why), hf, no, pt);
          if (c) c.el.replaceWith(el); else list.append(el);
          c = cards[x.id] = { el, pt, why, no, hf, w: x.w };
        }
        c.pt.textContent = x.pts ? '+' + x.pts : '0';
        c.el.className = 'bac-card' + (x.pts === 10 ? ' p10' : x.pts === 5 ? ' p5' : ' p0') + (!x.w ? ' none' : '');
        const votes = [x.half.length && !x.cut && !x.dup ? `½ : ${x.half.length} sur ${x.need}` : '', x.no.length ? `Refus : ${x.no.length} sur ${x.need}` : ''].filter(Boolean).join(', ');
        c.why.textContent = !x.w ? '' : !x.good ? `Ne commence pas par ${L}` : !x.ok ? 'Refusé' : votes || (x.dup ? 'Même réponse' : x.cut ? 'Demi-point' : '');
        c.hf?.classList.toggle('on', x.half.includes(me()));
        c.hf?.setAttribute('aria-pressed', x.half.includes(me()));
        c.hf?.classList.toggle('hidden', x.dup && !x.half.includes(me())); // déjà à 5
        c.no?.classList.toggle('on', x.no.includes(me()));
        c.no?.setAttribute('aria-pressed', x.no.includes(me()));
      }
      const ok = mine().ok >= ci; cta.disabled = ok; cta.textContent = ok ? 'En attente des autres…' : 'C\'est bon';
    }
    const others = ctx.inGame().length > 1;
    stage.replaceChildren(h('div', { class: 'bac' },
      h('div', { class: 'bac-head' }, h('div', { class: 'bac-letter' }, L), h('div', { class: 'grow' }, h('div', { class: 'bac-r' }, `${ci + 1} / ${s.g.cats.length}`), timer.el)),
      h('h2', { class: 'bac-cat' }, s.g.cats[ci]),
      h('p', { class: 'muted small bac-tip' }, others ? '✕ refuse un mot faux. ½ donne 5 points, par exemple pour le même mot mal écrit.' : 'Vérifie tes réponses.'),
      h('div', { class: 'mg-scroll grow' }, list), h('div', { class: 'mg-cta' }, cta)));
    refresh();
    live = { refresh };
  }

  return {
    newGame, step, view, draw, rank, start: 1800 + T_LETTER,
    refresh: () => live?.refresh(),
    done: (id) => { const s = S(); return s.phase === 'v' ? id === BOT || (dataOf('vt', id)?.ok ?? -1) >= s.ci : s.phase === 'w' && now() >= s.at && s.g.cats.every((_, i) => startsWith(words(id)[i], s.g.letters[s.r])); },
    meLine: (x) => `Toi : ${x.uniq} réponse${x.uniq > 1 ? 's' : ''} que personne d'autre n'a trouvée${x.uniq > 1 ? 's' : ''}`,
  };
}
