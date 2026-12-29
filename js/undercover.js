// ======================================================================
// Undercover : tout le monde a le même mot, sauf les infiltrés.
// Phases : deal (on découvre son mot) → clue (un indice chacun, à tour de rôle)
//  → vote → reveal (éliminé) → [guess → miss : Mr White tente le mot] → clue… → over → b (classement)
// Chaque étape a un numéro (sid) : une réponse envoyée pour une étape passée est ignorée.
// ======================================================================
import { h, icon, toast } from './ui.js';
import { now } from './room.js';
import { norm } from './bac.js';
import { FAMILIES } from './ucwords.js';

export const UC = { n: 3, under: 1, white: 1, mode: 'ecrit', sec: 60, talk: 120 };
export const UC_MIN = 3;
const ROLE = { c: 'Civil', u: 'Undercover', w: 'Mr White' };
const PTS = { c: 2, u: 10, w: 6 };
const T_DEAL = 40000, T_REVEAL = 6500, T_GUESS = 45000, T_MISS = 4000, T_OVER = 45000, T_BOARD = 4200;

// Nombre d'infiltrés possible : les civils restent toujours majoritaires
export const maxInf = (n) => Math.max(1, Math.floor((n - 1) / 2));
export function fit(cfg, n) {
  const c = { ...UC, ...cfg }; const max = maxInf(n);
  let under = Math.min(c.under, max); const white = Math.min(c.white, max - under);
  if (!under && !white) under = 1;
  return { ...c, under, white };
}
export const mix = (n, c) => [`${n - c.under - c.white} civils`, c.under ? `${c.under} undercover${c.under > 1 ? 's' : ''}` : '', c.white ? `${c.white} Mr White` : ''].filter(Boolean).join(', ');

const rnd = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- mots : chaque téléphone retient les familles déjà jouées, pour ne pas les revoir
const SEEN = 'blourr-uc-vus';
const seen = () => { try { return JSON.parse(localStorage.getItem(SEEN)) || []; } catch { return []; } };
function remember(id) { try { const l = seen().filter((x) => x !== id); l.push(id); localStorage.setItem(SEEN, JSON.stringify(l.slice(-(FAMILIES.length - 60)))); } catch { /* rien */ } }
const flat = (w) => norm(w).cut;
export function drawPair() {
  const old = new Set(seen()); const pool = FAMILIES.filter((f) => !old.has(f[0]));
  const f = (pool.length ? pool : FAMILIES)[rnd(pool.length || FAMILIES.length)];
  for (let k = 0; k < 20; k++) {
    const [a, b] = shuffle([...f]);
    if (!flat(a).includes(flat(b)) && !flat(b).includes(flat(a))) return { fam: f[0], word: [a, b] };
  }
  return { fam: f[0], word: [f[0], f[1]] };
}
// le mot proposé par Mr White : on tolère accents, article, pluriel et une petite faute
function lev(a, b) {
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
  return p[b.length];
}
export function sameWord(x, y) {
  const a = flat(x).replace(/[sx]$/, ''); const b = flat(y).replace(/[sx]$/, '');
  return !!a && (a === b || (Math.min(a.length, b.length) >= 5 && lev(a, b) <= 1));
}

export function ucGame(ctx) {
  const { room, stage, face, nameOf, makeTimer, drawCrowd, timers } = ctx;
  const S = () => room.S; const me = () => room.me; const U = () => S().u;
  const act = (id) => { const d = S().act?.[id]; return d && d.sid === S().sid ? d : {}; };
  const put = (d) => { room.put('act', { sid: S().sid, ...act(me()), ...d }); live?.refresh?.(); drawCrowd(); };
  const here = (id) => !!room.online()[id];
  const wordOf = (id) => ({ c: U().word[0], u: U().word[1] }[U().roles[id]] || null);
  let live = null; let gone = 0; let okAt = 0; let shown = false; let sidSeen = 0;

  // ---------- déroulé (l'hôte décide, tout le monde affiche)
  const next = (patch) => room.update({ sid: (S().sid || 0) + 1, at: now(), ...patch });
  function newGame(c, avoid, ids) {
    const f = fit(c, ids.length);
    return { g: { game: 'uc', n: f.n, sec: f.sec, talk: f.talk, mode: f.mode, under: f.under, white: f.white }, pts: {}, act: {}, w: {}, vt: {}, sid: (S().sid || 0) + 1, phase: 'deal', u: deal(f, ids) };
  }
  function deal(c, ids) {
    const f = fit(c, ids.length); const mixd = shuffle([...ids]); const roles = {};
    mixd.forEach((id, i) => { roles[id] = i < f.under ? 'u' : i < f.under + f.white ? 'w' : 'c'; });
    const { fam, word } = drawPair();
    const order = shuffle([...ids]);
    // Mr White ne commence jamais : il n'aurait rien entendu
    while (roles[order[0]] === 'w') order.push(order.shift());
    return { fam, word, roles, order, alive: [...order], out: [], clues: [], tour: 0, i: 0, line: [], tie: null, last: null };
  }
  // un joueur parti pendant la partie est retiré au tour suivant
  function toTour() {
    let u = U(); const left = u.tour ? u.alive.filter((id) => !here(id)) : [];
    if (left.length) u = { ...u, alive: u.alive.filter((id) => !left.includes(id)), out: [...u.out, ...left] };
    const w = winner(u); if (w) return toOver(w, u);
    const first = u.order.findIndex((id, k) => u.alive.includes(id) && k >= (u.tour % u.order.length));
    const k0 = Math.max(0, first); const line = [...u.order.slice(k0), ...u.order.slice(0, k0)].filter((id) => u.alive.includes(id));
    next({ phase: 'clue', end: now() + S().g.sec * 1000, u: { ...u, tour: u.tour + 1, i: 0, line, tie: null, last: null } });
  }
  function winner(u) {
    const inf = u.alive.filter((id) => u.roles[id] !== 'c').length; const civ = u.alive.length - inf;
    return !inf ? 'c' : civ <= 1 ? 'i' : null;
  }
  function toVote(tie = null) { next({ phase: 'vote', end: now() + (tie ? 30000 : S().g.talk * 1000), u: { ...U(), tie, last: null } }); }
  function count() {
    const u = U(); const v = {}; const by = {};
    for (const id of u.alive) { const t = act(id).v; if (t && t !== id && (u.tie || u.alive).includes(t)) { v[id] = t; by[t] = (by[t] || 0) + 1; } }
    const top = Math.max(0, ...Object.values(by)); const best = Object.keys(by).filter((id) => by[id] === top);
    return { v, best };
  }
  function toReveal() {
    const u = U(); const { v, best } = count();
    const out = best.length === 1 ? best[0] : null;
    const again = best.length > 1 && !u.tie ? best : null; // une seule revanche entre ex æquo
    next({ phase: 'reveal', u: { ...u, last: { v, out, again }, alive: u.alive.filter((id) => id !== out), out: out ? [...u.out, out] : u.out } });
  }
  function toOver(win, u = U(), guess = u.guess) {
    // civils : tous gagnent, même éliminés ; infiltrés : ceux encore en jeu ; Mr White : s'il trouve le mot
    const won = u.order.filter((id) => (win === 'c' ? u.roles[id] === 'c' : win === 'w' ? id === guess.id : u.roles[id] !== 'c' && u.alive.includes(id)));
    const pts = { ...S().pts };
    for (const id of u.order) { const l = [...(pts[id] || [])]; for (let i = 0; i < S().r; i++) l[i] = l[i] || 0; l[S().r] = won.includes(id) ? PTS[u.roles[id]] : 0; pts[id] = l; }
    next({ phase: 'over', end: now() + T_OVER, pts, u: { ...u, win, won, guess } });
  }
  function step(t, late) {
    const s = S(); const u = s.u; const el = t - s.at;
    if (s.sid !== sidSeen) { sidSeen = s.sid; gone = 0; okAt = 0; }
    // tous ceux qui doivent répondre l'ont fait (et on laisse un petit temps pour changer d'avis)
    const all = (ids, wait) => {
      const l = ids.filter(here); const ok = l.length > 0 && l.every((id) => act(id).ok);
      if (!ok) okAt = 0; else if (!okAt) okAt = t;
      return ok && t > okAt + wait + late;
    };
    if (s.phase === 'deal') { if (all(u.order, 200) || el > T_DEAL + late) toTour(); return; }
    if (s.phase === 'clue') {
      const id = u.line[u.i]; const a = act(id);
      if (here(id)) gone = 0; else if (!gone) gone = t;
      if ((a.ok && t > s.at + late) || t > s.end + 500 + late || (gone && t > gone + 3000 + late)) {
        const clues = [...u.clues, { id, tour: u.tour, t: a.ok ? a.t || '' : null }];
        if (u.i + 1 < u.line.length) next({ end: now() + s.g.sec * 1000, u: { ...u, clues, i: u.i + 1 } });
        else { s.u = { ...u, clues }; toVote(); }
      }
      return;
    }
    if (s.phase === 'vote') { if (all(u.alive, 700) || t > s.end + 500 + late) toReveal(); return; }
    if (s.phase === 'reveal') {
      const l = u.last;
      if (el < (l.out ? T_REVEAL : 4200) + late) return;
      if (l.again) toVote(l.again);
      else if (l.out && u.roles[l.out] === 'w' && here(l.out)) next({ phase: 'guess', end: now() + T_GUESS });
      else toTour();
      return;
    }
    if (s.phase === 'guess') {
      const id = u.last.out; const a = act(id);
      if (a.ok || t > s.end + 500 + late || !here(id)) {
        const guess = { id, t: a.ok ? a.t : '' };
        if (sameWord(guess.t, u.word[0])) toOver('w', { ...u, guess }, guess);
        else next({ phase: 'miss', u: { ...u, guess } });
      }
      return;
    }
    if (s.phase === 'miss') { if (el > T_MISS + late) toTour(); return; }
    if (s.phase === 'over') { if (all(room.order(), 200) || t > s.end + late) next({ phase: 'b', next: now() + T_BOARD }); return; }
    if (s.phase === 'b' && t > s.next + late) {
      const ids = room.order();
      if (s.r + 1 >= s.g.n || ids.length < UC_MIN) next({ status: 'end', g: { ...s.g, n: s.r + 1 } });
      else next({ phase: 'deal', r: s.r + 1, act: {}, u: deal(s.cfg.uc || s.g, ids) });
    }
  }

  // ---------- morceaux d'écran
  const head = (title, timer) => h('div', { class: 'uc-head' }, h('div', { class: 'grow' }, h('h2', {}, title), timer?.el), peek());
  function timed() { const s = S(); const t = makeTimer(); t.set(s.at, s.end); return t; }
  // revoir son mot sans le montrer à toute la pièce : il se recache tout seul
  function peek() {
    const u = U(); const r = u.roles[me()]; if (!r) return null;
    const lab = h('span', {}, 'Mon mot'); let to = null;
    const b = h('button', { class: 'uc-peek', onclick: () => {
      const on = b.classList.toggle('on'); lab.textContent = on ? wordOf(me()) || 'Mr White' : 'Mon mot';
      clearTimeout(to); if (on) { to = setTimeout(() => { b.classList.remove('on'); lab.textContent = 'Mon mot'; }, 3000); timers.push(to); }
    } }, icon('eye'), lab);
    return b;
  }
  const cluesOf = (id) => U().clues.filter((c) => c.id === id);
  const chips = (id) => { const l = cluesOf(id); return S().g.mode === 'oral' ? null : h('div', { class: 'uc-clues' }, l.map((c) => h('span', { class: c.t ? '' : 'no' }, c.t || 'rien dit'))); };
  const isOut = () => !U().alive.includes(me());
  const say = (msg) => h('div', { class: 'mg-hold' }, msg);

  function draw() {
    live = null; const p = S().phase;
    if (p === 'deal') drawDeal(); else if (p === 'clue') drawClue(); else if (p === 'vote') drawVote(); else if (p === 'reveal') drawReveal();
    else if (p === 'guess') drawGuess(); else if (p === 'miss') drawMiss(); else if (p === 'over') drawOver(); else ctx.drawBoard();
  }

  function drawDeal() {
    const s = S(); const u = U(); const r = u.roles[me()]; shown = false; remember(u.fam);
    const info = `${u.order.length} joueurs : ${mix(u.order.length, { under: Object.values(u.roles).filter((x) => x === 'u').length, white: Object.values(u.roles).filter((x) => x === 'w').length })}`;
    if (!r) { stage.replaceChildren(h('div', { class: 'mg-count' }, h('h2', {}, 'Partie en cours'), h('p', { class: 'muted' }, 'Tu joueras à la prochaine. En attendant, regarde qui ment.'))); return; }
    const card = h('button', { class: 'uc-card', 'aria-label': 'Voir ou cacher mon mot', onclick: () => { shown = true; card.classList.toggle('on'); live.refresh(); } },
      h('div', { class: 'uc-face back' }, icon('eye'), h('span', {}, 'Touche pour voir ton mot'), h('small', {}, 'Cache bien ton écran')),
      h('div', { class: 'uc-face front' + (r === 'w' ? ' white' : '') }, r === 'w'
        ? [h('b', {}, 'Mr White'), h('small', {}, 'Tu n\'as pas de mot. Écoute les indices, fais semblant, et devine le mot des autres.')]
        : [h('small', {}, 'Ton mot'), h('b', { class: wordOf(me()).length > 13 ? 'long' : '' }, wordOf(me())), h('small', {}, 'Tu ne sais pas si tu es civil ou undercover.')]));
    const cta = h('button', { class: 'btn primary block', onclick: () => { card.classList.remove('on'); put({ ok: true }); } });
    stage.replaceChildren(h('div', { class: 'uc uc-deal' }, h('div', { class: 'uc-top' }, h('h2', {}, s.g.n > 1 ? `Partie ${s.r + 1} sur ${s.g.n}` : 'Undercover'), h('p', { class: 'muted small' }, info)),
      h('div', { class: 'uc-cardbox' }, card), h('div', { class: 'mg-cta' }, cta)));
    live = { refresh() { const ok = !!act(me()).ok; cta.disabled = !shown || ok; cta.textContent = ok ? 'En attente des autres…' : shown ? 'C\'est retenu' : 'Regarde ton mot'; } };
    live.refresh();
  }

  function drawClue() {
    const s = S(); const u = U(); const id = u.line[u.i]; const mine = id === me(); const oral = s.g.mode === 'oral';
    const rows = [...u.line, ...u.order.filter((x) => !u.line.includes(x))].map((x) => {
      const k = u.line.indexOf(x);
      return h('div', { class: 'uc-row' + (x === id ? ' cur' : '') + (k < 0 ? ' dead' : '') }, face(x), h('div', { class: 'grow' }, h('b', {}, nameOf(x)), k < 0 ? h('small', {}, u.last?.out === x ? '' : ROLE[u.roles[x]]) : null, chips(x)),
        k >= 0 && k < u.i ? icon('check') : x === id ? h('span', { class: 'uc-dots' }, h('i'), h('i'), h('i')) : null);
    });
    let foot;
    if (mine && oral) foot = h('button', { class: 'btn primary block', onclick: (e) => { e.currentTarget.disabled = true; put({ ok: true }); } }, 'J\'ai dit mon indice');
    else if (mine) {
      const inp = h('input', { class: 'input', type: 'text', maxlength: '30', placeholder: 'Un mot ou deux', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'send', 'aria-label': 'Ton indice' });
      const go = () => {
        const v = inp.value.trim(); if (!v) return inp.focus();
        const w = wordOf(me()); const f = flat(v);
        if (w && (f === flat(w) || (flat(w).length > 3 && f.includes(flat(w))))) return toast('Tu ne peux pas dire ton mot !');
        if (u.clues.some((c) => c.t && flat(c.t) === f)) return toast('Cet indice a déjà été donné');
        inp.disabled = true; inp.blur(); put({ t: v, ok: true });
      };
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      foot = h('div', { class: 'uc-send' }, inp, h('button', { class: 'btn primary', onclick: go }, 'Envoyer'));
      if (matchMedia('(hover: hover) and (pointer: fine)').matches) setTimeout(() => inp.focus(), 50);
    } else foot = say(isOut() ? 'Tu regardes la partie' : oral ? `${nameOf(id)} donne son indice` : `${nameOf(id)} écrit son indice`);
    if (mine) navigator.vibrate?.(40);
    const list = h('div', { class: 'mg-scroll grow uc-rows' }, rows);
    stage.replaceChildren(h('div', { class: 'uc' }, head(mine ? 'À toi !' : `Tour ${u.tour}`, timed()),
      mine ? h('p', { class: 'muted small uc-tip' }, u.roles[me()] === 'w' ? 'Donne un indice crédible, sans te faire repérer.' : 'Un indice sur ton mot, ni trop clair, ni trop vague.') : h('p', { class: 'muted small uc-tip' }, 'Compare les indices avec ton mot.'),
      list, h('div', { class: 'mg-cta' }, foot)));
    list.querySelector('.cur')?.scrollIntoView({ block: 'nearest' });
  }

  function drawVote() {
    const u = U(); const can = !isOut() && !!u.roles[me()]; const list = u.tie || u.alive; const cards = {};
    const cta = h('button', { class: 'btn primary block', onclick: () => put({ ok: true }) });
    const grid = h('div', { class: 'uc-grid' }, list.map((id) => (cards[id] = h('button', { class: 'uc-v', disabled: !can || id === me(), onclick: () => put({ v: id, ok: false }) }, face(id, 'lg'), h('b', {}, nameOf(id)), chips(id)))));
    stage.replaceChildren(h('div', { class: 'uc' }, head(u.tie ? 'Égalité, on revote' : 'Qui est l\'intrus ?', timed()),
      h('p', { class: 'muted small uc-tip' }, u.tie ? 'Choisis entre les joueurs à égalité.' : 'Discutez, puis votez. Les votes restent secrets jusqu\'au résultat.'),
      h('div', { class: 'mg-scroll grow' }, grid), h('div', { class: 'mg-cta' }, can ? cta : say('Tu ne votes plus, regarde'))));
    live = { refresh() {
      const a = act(me()); for (const [id, c] of Object.entries(cards)) c.classList.toggle('sel', a.v === id);
      cta.disabled = !a.v || a.ok; cta.textContent = a.ok ? 'Vote envoyé' : a.v ? `Voter contre ${nameOf(a.v)}` : 'Choisis quelqu\'un';
    } };
    live.refresh();
  }

  function drawReveal() {
    const u = U(); const { v, out, again } = u.last; const by = {};
    for (const [a, b] of Object.entries(v)) (by[b] ||= []).push(a);
    const votes = h('div', { class: 'uc-tally' }, Object.entries(by).sort((a, b) => b[1].length - a[1].length).map(([id, l]) => h('div', { class: 'uc-row' }, face(id), h('div', { class: 'grow' }, h('b', {}, nameOf(id))), h('div', { class: 'mg-who' }, l.map((x) => face(x))), h('b', { class: 'uc-n' }, String(l.length)))));
    const r = out && u.roles[out];
    stage.replaceChildren(h('div', { class: 'uc uc-rev' }, out
      ? h('div', { class: 'uc-out' }, face(out, 'xl'), h('h2', {}, out === me() ? 'On t\'élimine' : `On élimine ${nameOf(out)}`), h('div', { class: `uc-role ${r}` }, ROLE[r]))
      : h('div', { class: 'uc-out' }, h('h2', {}, again ? 'Égalité' : Object.keys(v).length ? 'Encore égalité' : 'Personne n\'a voté'), h('p', { class: 'muted' }, again ? 'On revote entre eux.' : 'Personne n\'est éliminé, on refait un tour.')),
    votes));
  }

  function drawGuess() {
    const u = U(); const id = u.last.out; const mine = id === me();
    const inp = h('input', { class: 'input', type: 'text', maxlength: '40', placeholder: 'Le mot des civils', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'send' });
    const go = () => { const t = inp.value.trim(); if (!t) return inp.focus(); inp.disabled = true; inp.blur(); put({ t, ok: true }); };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    stage.replaceChildren(h('div', { class: 'uc' }, head('Dernière chance', timed()),
      h('div', { class: 'uc-out grow' }, face(id, 'xl'), h('h2', {}, mine ? 'Quel est le mot des civils ?' : `${nameOf(id)} cherche le mot`), h('p', { class: 'muted' }, mine ? 'Si tu trouves, tu gagnes la partie. Un seul essai.' : 'Une bonne réponse et Mr White gagne la partie. Ne dites rien !')),
      mine ? h('div', { class: 'mg-scroll uc-hints' }, h('div', { class: 'uc-clues' }, u.clues.filter((c) => c.t && c.id !== me()).map((c) => h('span', {}, c.t)))) : null,
      h('div', { class: 'mg-cta' }, mine ? h('div', { class: 'uc-send' }, inp, h('button', { class: 'btn primary', onclick: go }, 'Proposer')) : say('Suspense…'))));
  }
  function drawMiss() {
    const g = U().guess;
    stage.replaceChildren(h('div', { class: 'uc uc-rev' }, h('div', { class: 'uc-out' }, face(g.id, 'xl'), h('h2', {}, g.t ? `« ${g.t} »` : 'Pas de réponse'), h('div', { class: 'uc-role bad' }, 'Raté'), h('p', { class: 'muted' }, 'La partie continue.'))));
  }

  function drawOver() {
    const s = S(); const u = U(); const last = s.r + 1 >= s.g.n;
    const inf = u.won.map((id) => u.roles[id]);
    const title = u.win === 'c' ? 'Les civils gagnent' : u.win === 'w' ? 'Mr White a trouvé !' : inf.length > 1 ? 'Les infiltrés gagnent' : inf[0] === 'w' ? 'Mr White gagne' : 'L\'undercover gagne';
    const cta = h('button', { class: 'btn primary block', onclick: () => put({ ok: true }) });
    stage.replaceChildren(h('div', { class: 'uc' }, h('div', { class: 'uc-top' }, h('h2', {}, title)),
      h('div', { class: 'uc-words' }, h('div', {}, h('small', {}, 'Mot des civils'), h('b', {}, u.word[0])), Object.values(u.roles).includes('u') ? h('div', { class: 'u' }, h('small', {}, 'Mot de l\'undercover'), h('b', {}, u.word[1])) : null),
      h('div', { class: 'mg-scroll grow uc-rows' }, [...u.order].sort((a, b) => u.won.includes(b) - u.won.includes(a)).map((id) => h('div', { class: 'uc-row' + (id === me() ? ' cur' : '') + (u.won.includes(id) ? '' : ' lost') }, face(id), h('div', { class: 'grow' }, h('b', {}, nameOf(id)), chips(id)), h('span', { class: 'uc-tag ' + u.roles[id] }, ROLE[u.roles[id]]), h('b', { class: 'uc-n' }, u.won.includes(id) ? '+' + PTS[u.roles[id]] : '0')))),
      h('div', { class: 'mg-cta' }, cta)));
    live = { refresh() { const ok = !!act(me()).ok; cta.disabled = ok; cta.textContent = ok ? 'En attente des autres…' : last ? 'Voir le podium' : 'Partie suivante'; } };
    live.refresh();
  }

  function rank(r) {
    const s = S();
    const rows = ctx.inGame().map((id) => {
      let q = 0, win = 0; const l = s.pts?.[id] || [];
      for (let i = 0; i <= r; i++) { q += l[i] || 0; if (l[i]) win++; }
      const last = l[r] || 0;
      return { id, q, win, txt: String(q), many: q > 1, dl: '+' + last, sg: last };
    });
    rows.sort((a, b) => b.q - a.q || b.win - a.win || (a.id < b.id ? -1 : 1));
    rows.forEach((x, i) => { x.rank = i; });
    return rows;
  }
  return {
    newGame, step, draw, rank, start: 0,
    view: () => { const s = S(); return s.phase === 'b' ? 'board' : s.phase + s.sid; },
    refresh: () => live?.refresh(),
    done: (id) => { const s = S(); return s.phase === 'clue' ? s.u.line.indexOf(id) >= 0 && s.u.line.indexOf(id) < s.u.i : ['deal', 'vote', 'over'].includes(s.phase) && !!act(id).ok; },
    dead: (id) => { const u = S().u; return !!u && u.out.includes(id); },
    meLine: (x) => `Toi : ${x.win} partie${x.win > 1 ? 's' : ''} gagnée${x.win > 1 ? 's' : ''} sur ${S().g.n}`,
  };
}
