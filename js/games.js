// ======================================================================
// Mini-jeux en famille : un salon, un code, tout le monde joue en direct
// ======================================================================
import { h, icon, avatar, toast, errToast, confirmBox, promptBox, clock } from './ui.js';
import { state } from './api.js';
import { go } from './router.js';
import { openRoom, now, newCode } from './room.js';
import { ucGame, fit as ucFit, mix, maxInf, UC, UC_MIN } from './undercover.js';
import { LEVELS } from './bacbot.js';
import { bacGame, BOT, BAC, CATS, MIN_CATS, MAX_CATS } from './bac.js';
import { QUIZ, THEMES, BANK, drawQuiz, rememberQuestions } from './quiz.js';
import { NAMES, flagUrl, drawQuestions } from './flags.js';

// Pour ajouter un jeu plus tard : une entrée ici, choisie par l'hôte dans le salon
const GAMES = [
  { id: 'flags', name: 'Drapeaux', desc: 'Un drapeau, quatre pays, un chrono.', ic: 'flag' },
  { id: 'bac', name: 'Petit bac', desc: 'Une lettre, des mots, stop !', ic: 'edit' },
  { id: 'uc', name: 'Undercover', desc: 'Un intrus parmi vous. Trouvez-le.', ic: 'spy' },
  { id: 'quiz', name: 'Culture G', desc: 'Des questions, quatre réponses.', ic: 'bulb' },
];
const CFG = { game: 'flags', n: 10, sec: 12, level: 'connus' };
const EMOJIS = ['😂', '🔥', '❤️', '😱', '👏', '😭', '🤡', '😎'];

const START = 3800; // compte à rebours avant la 1re manche
const T_ANS = 1700; // bonne réponse affichée
const T_BOARD = 3300; // classement affiché
const T_LAST = 3000; // tout le monde a répondu : dernières secondes pour changer d'avis
const GRACE = 350; // laisse arriver les réponses de la dernière seconde

const pts = (q) => (q / 4).toLocaleString('fr-FR', { maximumFractionDigits: 2 }).replace('-', '−');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

export function gamesCard() {
  return h('a', { class: 'mg-entry', href: '#/jeux' },
    h('div', { class: 'mg-entry-ic' }, icon('gamepad')),
    h('div', { class: 'grow' }, h('b', {}, 'Mini-jeux'), h('div', { class: 'small' }, 'Ouvre un salon et jouez ensemble en direct')),
    icon('next'));
}

export function gamesView(code) { return /^\d{4}$/.test(code || '') ? roomView(code) : hubView(); }

const CREATED = 'blourr-salon';
function createRoom() {
  const code = newCode();
  try { sessionStorage.setItem(CREATED, code); } catch { /* rien */ }
  go('#/jeux/' + code);
}

// ---------------------------------------------------------------- accueil
function hubView() {
  const cells = [0, 1, 2, 3].map(() => h('i'));
  const inp = h('input', { inputmode: 'numeric', pattern: '[0-9]*', maxlength: '4', autocomplete: 'off', 'aria-label': 'Code du salon à 4 chiffres' });
  const draw = () => cells.forEach((c, i) => {
    c.textContent = inp.value[i] || '';
    c.classList.toggle('cur', document.activeElement === inp && i === Math.min(3, inp.value.length));
  });
  inp.addEventListener('input', () => {
    inp.value = inp.value.replace(/\D/g, '').slice(0, 4); draw();
    if (inp.value.length === 4) { inp.blur(); go('#/jeux/' + inp.value); }
  });
  inp.addEventListener('focus', draw); inp.addEventListener('blur', draw);
  return h('div', { class: 'view mg-hub' },
    h('div', { class: 'topbar' },
      h('button', { class: 'icon-btn plain', 'aria-label': 'Retour', onclick: () => go('#/famille') }, icon('back')),
      h('h1', {}, 'Mini-jeux')),
    h('div', { class: 'mg-hub-in' },
      h('section', { class: 'mg-card' },
        h('h2', {}, 'Rejoindre un salon'),
        h('p', { class: 'muted' }, 'Entre le code affiché chez l\'hôte.'),
        h('label', { class: 'mg-code-in' }, inp, cells)),
      h('section', { class: 'mg-card' },
        h('h2', {}, 'Créer un salon'),
        h('p', { class: 'muted' }, 'Tu choisis le jeu, la famille te rejoint avec le code.'),
        h('button', { class: 'btn primary block', onclick: createRoom }, icon('plus'), 'Créer un salon'))));
}

// ---------------------------------------------------------------- salon
function roomView(code) {
  let created = false;
  try { created = sessionStorage.getItem(CREATED) === code; } catch { /* rien */ }

  const stage = h('div', { class: 'mg-stage' });
  const crowd = h('div', { class: 'mg-crowd' });
  const fly = h('div', { class: 'mg-fly', 'aria-hidden': 'true' });
  const top = h('div', { class: 'mg-top' },
    h('button', { class: 'icon-btn plain', 'aria-label': 'Quitter le salon', onclick: quit }, icon('x')),
    crowd,
    h('div', { class: 'mg-tag' }, code));
  const bar = h('div', { class: 'mg-emo' }, EMOJIS.map((e, i) => emojiBtn(e, i)));
  const root = h('div', { class: 'mg-room' }, top, stage, bar, fly);
  document.body.classList.add('in-room');
  stage.append(h('div', { class: 'mg-wait' }, h('div', { class: 'spinner' }), h('p', { class: 'muted' }, created ? 'Ouverture du salon…' : 'Connexion au salon…')));

  const used = new Set(); // drapeaux déjà sortis dans ce salon
  let flags = {}; let flagsFor = null; let key = null; let pick = null; let lastAll = 0; let closed = false; let lock = null;
  const timers = [];

  const room = openRoom(code, {
    create: created,
    initial: { status: 'lobby', cfg: { ...CFG, bac: BAC }, g: null },
    onState: () => { preload(); tick(true); mod()?.refresh(); },
    onAnswers: () => { drawCrowd(); mod()?.refresh(); tick(); },
    onEmoji: (id, l) => { if (Array.isArray(l)) burst(l.slice(0, 12), id); },
    onPlayers: () => { drawCrowd(); if (room?.S?.status === 'lobby' || room?.S?.status === 'end') tick(true); },
    onFail: (why) => {
      if (closed) return;
      stage.replaceChildren(h('div', { class: 'mg-wait' },
        h('h2', {}, why === 'reseau' ? 'Connexion impossible' : 'Salon introuvable'),
        h('p', { class: 'muted' }, why === 'reseau' ? 'Vérifie ta connexion internet puis réessaie.' : `Personne n'est dans le salon ${code}. Vérifie le code avec l'hôte.`),
        h('button', { class: 'btn primary', onclick: () => go('#/jeux', true) }, 'Entrer un autre code')));
    },
  });

  room.people[BOT] = { n: 'Robot', c: '#3a3a48', k: null };

  // ------------ calculs partagés par tous les téléphones
  const me = () => room.me;
  const S = () => room.S;
  const isBac = () => room.S?.g?.game === 'bac';
  const mod = () => ({ bac, uc })[room.S?.g?.game]; // moteur du jeu en cours (les drapeaux sont gérés ici)
  const inGame = () => { const s = S(); return [...new Set([...room.order(), ...(s.g?.bot ? [BOT] : []), ...Object.keys(s.ans || {}), ...Object.keys(s.pts || {}), ...Object.keys(s.w || {})])].filter((id) => room.people[id]); };
  // bonus de vitesse de la manche i, parmi les bonnes réponses : +0,5 au plus rapide, +0,25 au 2e dès 3 réponses
  function bonus(i) {
    const s = S(); const all = Object.entries(s.ans).filter(([, l]) => l[i]);
    if (all.length < 2) return {};
    const good = all.filter(([, l]) => l[i][0] === s.g.qs[i].c);
    return Object.fromEntries(good.map(([id, l]) => {
      const before = good.filter(([, m]) => m[i][1] < l[i][1]).length;
      return [id, before === 0 ? 2 : before === 1 && all.length > 2 ? 1 : 0];
    }));
  }
  // classement après la manche r (points en quarts : +4 juste, bonus de vitesse, −1 faux ; égalité : le plus rapide)
  function ranking(r) {
    if (mod()) return mod().rank(r);
    const s = S();
    const fast = Array.from({ length: r + 1 }, (_, i) => bonus(i));
    const rows = inGame().map((id) => {
      let q = 0, ms = 0, ok = 0, bad = 0, last = null;
      for (let i = 0; i <= r; i++) {
        const a = s.ans[id]?.[i]; let d = 0;
        if (a) { if (a[0] === s.g.qs[i].c) { d = 4 + (fast[i][id] || 0); ok++; ms += a[1]; } else { d = -1; bad++; } }
        q += d; if (i === r) last = d;
      }
      return { id, q, ms, ok, bad, last };
    });
    rows.sort((a, b) => b.q - a.q || b.ok - a.ok || a.ms - b.ms || (a.id < b.id ? -1 : 1));
    rows.forEach((x, i) => { x.rank = i; x.txt = pts(x.q); x.many = Math.abs(x.q) >= 8; x.sg = x.last; x.dl = x.last > 0 ? '+' + pts(x.last) : x.last < 0 ? '−0,25' : '0'; });
    return rows;
  }

  // ------------ déroulé
  const bac = bacGame({ room, stage, timers, inGame, face, nameOf: (id) => (id === me() ? 'Toi' : room.people[id]?.n || 'Joueur'), makeTimer, drawCrowd: () => drawCrowd(), drawBoard: () => drawBoard() });
  const uc = ucGame({ room, stage, timers, inGame, face, nameOf: (id) => (id === me() ? 'Toi' : room.people[id]?.n || 'Joueur'), makeTimer, drawCrowd: () => drawCrowd(), drawBoard: () => drawBoard() });
  const usedL = new Set(); // lettres déjà sorties
  const bacCfg = () => ({ ...BAC, ...S().cfg.bac });
  function start() {
    const c = S().cfg;
    if (c.game === 'uc') {
      if (room.order().length < UC_MIN) return toast(`Il faut au moins ${UC_MIN} joueurs`);
      const p = uc.newGame(c.uc || UC, null, room.order());
      room.update({ status: 'play', ans: {}, r: 0, ...p, g: { ...p.g, id: Math.random().toString(36).slice(2, 10) }, at: now() });
      return;
    }
    if (c.game === 'quiz') {
      const z = { ...QUIZ, ...c.quiz }; const qs = drawQuiz(z);
      room.update({ status: 'play', ans: {}, w: {}, vt: {}, pts: {}, act: {}, r: 0, phase: 'q', at: now() + START, g: { id: Math.random().toString(36).slice(2, 10), game: 'quiz', n: qs.length, sec: z.sec, qs } });
      return;
    }
    if (c.game === 'bac') {
      const b = bacCfg(); const p = bac.newGame(b, usedL); const at = now() + bac.start;
      room.update({ status: 'play', ans: {}, r: 0, ...p, g: { ...p.g, id: Math.random().toString(36).slice(2, 10) }, at, end: at + b.sec * 1000 });
      return;
    }
    room.update({
      status: 'play', ans: {}, w: {}, vt: {}, pts: {}, r: 0, phase: 'q', at: now() + START,
      g: { id: Math.random().toString(36).slice(2, 10), n: c.n, sec: c.sec, qs: drawQuestions(c.n, c.level, used) },
    });
  }
  // fin de la manche : au chrono, ou 3 s après que tout le monde a répondu
  const roundEnd = () => { const s = S(); const e = s.at + s.g.sec * 1000; return lastAll ? Math.min(e, lastAll + T_LAST) : e; };
  function reveal() {
    const t = now();
    room.update({ phase: 'rev', at: t, next: t + T_ANS + T_BOARD });
  }
  function preload() {
    const g = S()?.g;
    if (!g?.qs || flagsFor === g.id) return;
    flagsFor = g.id; flags = {}; pick = null;
    if (g.game === 'quiz') { rememberQuestions(g.qs.map((q) => q.t)); return; }
    for (const q of g.qs) { const i = new Image(); i.src = flagUrl(q.c); i.decode?.().catch(() => {}); i.alt = 'Drapeau à deviner'; i.draggable = false; flags[q.c] = i; }
  }

  function tick(force) {
    const s = room?.S; if (!s || closed) return;
    const t = now();
    if (s.status === 'play' && mod()) {
      const sq = s.seq;
      mod().step(t, room.isLeader() ? 0 : 2000 + room.order().indexOf(me()) * 600);
      if (room.S.seq !== sq) return; // l'état vient de changer, l'écran est déjà à jour
    } else if (s.status === 'play') {
      // chacun enchaîne tout seul à l'heure prévue, sans attendre de message
      if (s.phase === 'rev' && t >= s.next) {
        if (s.r + 1 >= s.g.n) s.status = 'end';
        else { s.r++; s.phase = 'q'; s.at = s.next; }
      } else if (s.phase === 'q' && t >= s.at) {
        const present = room.order();
        const all = present.length > 0 && present.every((id) => s.ans[id]?.[s.r]);
        if (!all) lastAll = 0; else if (!lastAll) { lastAll = t; stage.hurry?.(); }
        const over = roundEnd() + GRACE;
        // l'hôte clôt la manche ; s'il ne répond plus, un autre prend le relais
        const late = room.isLeader() ? 0 : 1800 + present.indexOf(me()) * 600;
        if (t > over + late) { lastAll = 0; reveal(); return; }
      }
    }
    let k = s.status;
    if (s.status === 'play') {
      const sub = mod() ? mod().view(t) : s.phase === 'q' ? (t < s.at ? 'cd' + Math.ceil((s.at - t) / 1000) : 'q') : t < s.at + T_ANS ? 'ans' : 'board';
      k = `${s.g.id}:${s.r}:${sub}`;
    } else if (s.status === 'end') k = s.g.id + ':end';
    if (k === key && !(force && (s.status === 'lobby' || s.status === 'end'))) return;
    const same = k === key; key = k;
    root.dataset.phase = s.status === 'play' ? k.split(':')[2].replace(/\d/g, '') : s.status;
    if (s.status === 'lobby') drawLobby();
    else if (s.status === 'end') { if (same) drawEndActions(); else drawPodium(); }
    else if (mod()) mod().draw(k.split(':')[2]);
    else if (k.includes(':cd')) drawCountdown(Math.ceil((s.at - t) / 1000));
    else if (k.endsWith(':q')) drawQuestion();
    else if (k.endsWith(':ans')) drawAnswer();
    else drawBoard();
    drawCrowd(); wake(s.status === 'play');
  }
  timers.push(setInterval(tick, 50));

  // ------------ joueurs en haut de l'écran
  const chips = {};
  function drawCrowd() {
    const s = room?.S; if (!s) return;
    const playing = s.status === 'play' && s.phase === 'q' && now() >= s.at;
    const ids = [...room.order(), ...(isBac() && s.g.bot ? [BOT] : [])];
    for (const id of Object.keys(chips)) if (!ids.includes(id)) { chips[id].remove(); delete chips[id]; }
    ids.forEach((id) => {
      if (!chips[id]) { chips[id] = h('div', { class: 'mg-chip', title: room.people[id]?.n }, face(id), h('i', {}, icon('check'))); crowd.append(chips[id]); }
      chips[id].classList.toggle('done', mod() ? s.status === 'play' && mod().done(id) : !!(playing && s.ans[id]?.[s.r]));
      chips[id].classList.toggle('dead', s.status === 'play' && !!mod()?.dead?.(id));
    });
  }
  // barre de temps + secondes ; set(début, fin) la recale à tout moment
  function makeTimer(hot = 5) {
    const fill = h('i'); const num = h('b'); const el = h('div', { class: 'mg-timer' }, h('div', { class: 'mg-track' }, fill), num);
    let end = 0; let anim = null; let t = null;
    const upd = () => {
      const left = Math.max(0, Math.ceil((end - now()) / 1000)); num.textContent = left >= 60 ? clock(left) : left; el.classList.toggle('hot', left <= hot);
    };
    return { el, set(from, to) {
      end = to; anim?.cancel();
      anim = fill.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: to - from, fill: 'forwards' });
      anim.currentTime = Math.max(0, now() - from); upd();
      if (!t) { t = setInterval(() => { if (el.isConnected) upd(); else if (now() > end) clearInterval(t); }, 200); timers.push(t); }
    } };
  }
  function face(id, cls = '') { if (id === BOT) return h('div', { class: 'avatar bot ' + cls }, icon('bot')); const p = room.people[id] || {}; return avatar({ display_name: p.n, color: p.c, avatar_key: p.k }, cls); }
  const nameOf = (id) => (room.people[id]?.n || 'Joueur') + (id === me() ? ' (toi)' : '');

  // ------------ salon d'attente
  function drawLobby() {
    const s = S(); const boss = room.isLeader(); const c = s.cfg; const ids = room.order();
    const scroll = stage.querySelector('.mg-lobby')?.scrollTop || 0;
    const isB = c.game === 'bac'; const b = bacCfg(); const setB = (patch) => set({ bac: { ...bacCfg(), ...patch } });
    const set = (patch) => { if (boss) room.update({ cfg: { ...S().cfg, ...patch } }); };
    const opt = (label, k, list, from = c, save = set) => h('div', { class: 'mg-opt' }, h('span', {}, label),
      h('div', { class: 'seg' }, list.map(([v, t]) => h('button', { class: from[k] === v ? 'active' : '', disabled: !boss, onclick: () => save({ [k]: v }) }, t))));
    stage.replaceChildren(h('div', { class: 'mg-lobby' },
      h('div', { class: 'mg-codebox' },
        h('span', { class: 'muted small' }, 'Code du salon'),
        h('div', { class: 'mg-code' }, code),
        h('button', { class: 'btn sm', onclick: invite }, icon('share'), 'Inviter')),
      h('div', { class: 'mg-people' }, ids.map((id) => h('div', { class: 'mg-person' },
        h('div', { class: 'av-wrap' }, face(id, 'lg'), id === room.leader() ? h('i', { class: 'mg-crown', title: 'Hôte' }, icon('crown')) : null),
        h('span', {}, id === me() ? 'Toi' : room.people[id]?.n))),
        isB && LEVELS[b.bot] ? h('div', { class: 'mg-person' }, h('div', { class: 'av-wrap' }, face(BOT, 'lg')), h('span', {}, 'Robot')) : null),
      h('div', { class: 'mg-games' }, GAMES.map((g) => h('button', { class: 'mg-game' + (c.game === g.id ? ' on' : ''), disabled: !boss, onclick: () => set({ game: g.id }) },
        h('span', { class: 'mg-entry-ic' }, icon(g.ic)), h('span', { class: 'grow' }, h('b', {}, g.name), h('small', {}, g.desc)), c.game === g.id ? icon('check') : null))),
      c.game === 'quiz' ? quizOptions(boss, set, opt) : c.game === 'uc' ? ucOptions(boss, ids.length, set, opt) : isB ? [
        opt('Manches', 'n', [[3, '3'], [5, '5'], [8, '8']], b, setB),
        opt('Minutes', 'sec', [[60, '1'], [120, '2'], [180, '3'], [300, '5'], [600, '10']], b, setB),
        opt('Robot', 'bot', [['', 'Sans'], ...Object.entries(LEVELS).map(([k, l]) => [k, l.name])], b, setB),
        h('div', { class: 'bac-cats' }, h('div', { class: 'row' }, h('span', { class: 'grow' }, 'Catégories'), h('small', {}, `${b.cats.length} sur ${MAX_CATS} max`)),
          h('div', { class: 'bac-chips' }, [...new Set([...CATS, ...b.cats])].map((x) => h('button', { class: b.cats.includes(x) ? 'on' : '', disabled: !boss, onclick: () => toggleCat(x) }, x)),
            boss ? h('button', { class: 'add', onclick: addCat }, icon('plus'), 'Autre') : null)),
        h('p', { class: 'muted small mg-rule' }, 'Mot trouvé par toi seul : 10. Même mot qu\'un autre ou demi-point : 5. Faux ou vide : 0. Le premier qui a tout rempli peut dire stop.' + (LEVELS[b.bot] && b.cats.some((x) => !CATS.includes(x)) ? ' Le robot laisse vides les catégories que tu as ajoutées.' : '')),
      ] : [
        opt('Manches', 'n', [[5, '5'], [10, '10'], [20, '20']]),
        opt('Chrono', 'sec', [[8, '8 s'], [12, '12 s'], [20, '20 s']]),
        opt('Pays', 'level', [['connus', 'Connus'], ['tous', 'Les 195']]),
        h('p', { class: 'muted small mg-rule' }, 'Bonne réponse : +1, avec +0,5 pour le plus rapide et +0,25 pour le 2e (à partir de 3 joueurs). Erreur : −0,25. Tu peux changer de réponse tant qu\'il reste du temps, c\'est la dernière qui compte.'),
      ],
      h('div', { class: 'mg-cta' }, boss
        ? h('button', { class: 'btn primary block', disabled: c.game === 'uc' && ids.length < UC_MIN, onclick: start }, icon('play'), c.game === 'uc' && ids.length < UC_MIN ? `Encore ${UC_MIN - ids.length} joueur${UC_MIN - ids.length > 1 ? 's' : ''}` : ids.length > 1 ? `Lancer à ${ids.length}` + (isB && LEVELS[b.bot] ? ' + le robot' : '') : isB && LEVELS[b.bot] ? 'Jouer contre le robot' : 'Lancer en solo')
        : h('div', { class: 'mg-hold' }, `${room.people[room.leader()]?.n || 'L\'hôte'} va lancer la partie`))));
    stage.firstElementChild.scrollTop = scroll;
  }
  function quizOptions(boss, set, opt) {
    const z = { ...QUIZ, ...S().cfg.quiz }; const save = (patch) => set({ quiz: { ...z, ...patch } });
    const on = (t) => z.themes.includes(t);
    const pick1 = (t) => { const l = on(t) ? z.themes.filter((x) => x !== t) : [...z.themes, t]; save({ themes: l.length === THEMES.length ? [] : l }); };
    const count = BANK.filter((q) => (!z.themes.length || on(q.k)) && (!z.level || q.l === z.level)).length;
    return [
      opt('Questions', 'n', [[5, '5'], [10, '10'], [20, '20'], [30, '30']], z, save),
      opt('Chrono', 'sec', [[10, '10 s'], [15, '15 s'], [20, '20 s'], [30, '30 s']], z, save),
      opt('Niveau', 'level', [[0, 'Mixte'], [1, 'Facile'], [2, 'Moyen'], [3, 'Dur']], z, save),
      h('div', { class: 'bac-cats' }, h('div', { class: 'row' }, h('span', { class: 'grow' }, 'Thèmes'), h('small', {}, `${count} questions`)),
        h('div', { class: 'bac-chips' }, h('button', { class: z.themes.length ? '' : 'on', disabled: !boss, onclick: () => save({ themes: [] }) }, 'Tous'),
          THEMES.map((t) => h('button', { class: on(t) ? 'on' : '', disabled: !boss, onclick: () => pick1(t) }, t)))),
      h('p', { class: 'muted small mg-rule' }, (count < z.n ? `Il n'y a que ${count} questions dans ce choix. ` : '') + 'Bonne réponse : +1, avec +0,5 pour le plus rapide et +0,25 pour le 2e (à partir de 3 joueurs). Erreur : −0,25. Tu peux changer de réponse tant qu\'il reste du temps, c\'est la dernière qui compte.'),
    ];
  }
  function ucOptions(boss, n, set, opt) {
    const u = ucFit(c0().uc, Math.max(n, UC_MIN)); const max = maxInf(Math.max(n, UC_MIN));
    const save = (patch) => set({ uc: { ...u, ...patch } });
    const stepper = (label, k) => {
      const can = (d) => boss && u[k] + d >= 0 && u.under + u.white + d <= max && u.under + u.white + d >= 1;
      return h('div', { class: 'mg-opt' }, h('span', {}, label), h('div', { class: 'mg-step' },
        h('button', { 'aria-label': `Moins de ${label}`, disabled: !can(-1), onclick: () => save({ [k]: u[k] - 1 }) }, '−'), h('b', {}, String(u[k])),
        h('button', { 'aria-label': `Plus de ${label}`, disabled: !can(1), onclick: () => save({ [k]: u[k] + 1 }) }, '+')));
    };
    return [
      stepper('Undercover', 'under'), stepper('Mr White', 'white'),
      h('p', { class: 'mg-mix' }, n < UC_MIN ? `Il faut au moins ${UC_MIN} joueurs.` : `À ${n} : ${mix(n, u)}.`, h('small', {}, `${max} infiltré${max > 1 ? 's' : ''} maximum${n < 7 ? `, ${max + 1} à partir de ${max * 2 + 3} joueurs` : ''}`)),
      opt('Parties', 'n', [[1, '1'], [3, '3'], [5, '5'], [8, '8']], u, save),
      opt('Indices', 'mode', [['ecrit', 'Écrits'], ['oral', 'À voix haute']], u, save),
      opt('Par indice', 'sec', [[30, '30 s'], [60, '1 min'], [120, '2 min']], u, save),
      opt('Débat', 'talk', [[60, '1 min'], [120, '2 min'], [300, '5 min']], u, save),
      h('p', { class: 'muted small mg-rule' }, 'Les civils ont le même mot, l\'undercover un mot proche, Mr White aucun. Un indice chacun, puis on vote pour éliminer. Points : civil 2, Mr White 6, undercover 10.'),
    ];
  }
  const c0 = () => S().cfg;
  function toggleCat(x) {
    const l = bacCfg().cats; const on = l.includes(x);
    if (on && l.length <= MIN_CATS) return toast(`Garde au moins ${MIN_CATS} catégories`);
    if (!on && l.length >= MAX_CATS) return toast(`${MAX_CATS} catégories maximum : enlève-en une d'abord`);
    room.update({ cfg: { ...S().cfg, bac: { ...bacCfg(), cats: on ? l.filter((y) => y !== x) : [...l, x] } } });
  }
  async function addCat() {
    const v = (await promptBox('Nouvelle catégorie', { placeholder: 'Ex : Chose dans la cuisine', ok: 'Ajouter' }))?.slice(0, 28);
    if (!v || !room.isLeader() || S().status !== 'lobby') return;
    const known = [...CATS, ...bacCfg().cats].find((y) => y.toLowerCase() === v.toLowerCase());
    if (!known || !bacCfg().cats.includes(known)) toggleCat(known || v);
  }
  async function invite() {
    const url = location.origin + location.pathname + '#/jeux/' + code;
    const text = `Rejoins-moi sur Blourr : Famille → Mini-jeux, code ${code}`;
    if (navigator.share) { try { await navigator.share({ text, url }); } catch { /* annulé */ } return; }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); toast('Invitation copiée'); } catch { errToast(`Donne le code ${code}`); }
  }

  // ------------ manche
  function drawCountdown(n) {
    const g = S().g;
    stage.replaceChildren(h('div', { class: 'mg-count' }, h('p', { class: 'muted' }, g.game === 'quiz' ? `${g.n} questions` : `${g.n} drapeaux`), h('b', {}, n > 3 ? 'Prêts ?' : String(n))));
  }
  // drapeau ou question, selon le jeu ; le reste de la manche est commun
  const askBox = (q) => (q.t ? h('div', { class: 'mg-ask' }, h('small', {}, q.k), h('p', {}, q.t)) : h('div', { class: 'mg-flag' }, flags[q.c]));
  const label = (q, c) => (q.t ? c : NAMES[c]);

  function drawQuestion() {
    const s = S(); const q = s.g.qs[s.r]; const dur = s.g.sec * 1000;
    const mineA = s.ans[me()]?.[s.r]; pick = mineA ? mineA[0] : null;
    const shown = performance.now() - Math.max(0, now() - s.at);
    const timer = makeTimer(3); timer.set(s.at, s.at + dur);
    const btns = q.o.map((c, i) => h('button', { class: 'mg-a' + (pick === c ? ' sel' : ''), 'data-c': c },
      h('i', {}, 'ABCD'[i]), h('span', {}, label(q, c))));
    const choose = (c) => {
      const st = S();
      if (pick === c || st.phase !== 'q' || st.r !== s.r || now() > roundEnd()) return;
      pick = c;
      const l = [...(st.ans[me()] || [])]; for (let i = 0; i < st.r; i++) l[i] = l[i] || null;
      l[st.r] = [c, Math.round(performance.now() - shown)];
      st.ans[me()] = l;
      room.send('ans', { g: st.g.id, id: me(), a: l });
      btns.forEach((b) => b.classList.toggle('sel', b.dataset.c === c));
      box.classList.add('picked'); hint.classList.add('on');
      navigator.vibrate?.(12);
      drawCrowd();
    };
    btns.forEach((b) => b.addEventListener('pointerdown', (e) => { if (e.button === 0) choose(b.dataset.c); }));
    btns.forEach((b) => b.addEventListener('click', () => choose(b.dataset.c))); // clavier, lecteur d'écran
    stage.choose = (i) => choose(q.o[i]);
    const box = h('div', { class: 'mg-as' + (pick ? ' picked' : '') }, btns);
    const hint = h('div', { class: 'mg-hint' + (pick ? ' on' : ''), role: 'status' }, 'Tu peux encore changer');
    stage.hurry = () => {
      if (!box.isConnected || S().at + dur - now() < T_LAST) return;
      timer.set(now(), now() + T_LAST); hint.textContent = 'Tout le monde a répondu, dernière chance de changer';
    };
    stage.replaceChildren(h('div', { class: 'mg-q' },
      h('div', { class: 'mg-qtop' }, h('span', {}, `${s.r + 1} / ${s.g.n}`), timer.el), askBox(q), hint, box));
  }

  function drawAnswer() {
    const s = S(); const q = s.g.qs[s.r]; const a = s.ans[me()]?.[s.r];
    const by = {}; for (const id of inGame()) { const x = s.ans[id]?.[s.r]; if (x) (by[x[0]] ||= []).push(id); }
    const good = a && a[0] === q.c; const plus = bonus(s.r)[me()] || 0;
    for (const l of Object.values(by)) l.sort((x, y) => s.ans[x][s.r][1] - s.ans[y][s.r][1]);
    stage.replaceChildren(h('div', { class: 'mg-q' },
      h('div', { class: 'mg-qtop' }, h('span', {}, `${s.r + 1} / ${s.g.n}`),
        h('div', { class: 'mg-verdict ' + (good ? 'ok' : a ? 'ko' : '') }, good ? (plus === 2 ? 'Réponse la plus rapide, +1,5' : plus === 1 ? '2e plus rapide, +1,25' : 'Bien vu, +1') : a ? 'Raté, −0,25' : 'Trop tard, 0 point')),
      askBox(q), h('div', { class: 'mg-hint' }),
      h('div', { class: 'mg-as locked' }, q.o.map((c, i) => h('div', { class: 'mg-a ' + (c === q.c ? 'good' : a?.[0] === c ? 'bad' : 'off') },
        h('i', {}, c === q.c ? icon('check') : a?.[0] === c ? icon('x') : 'ABCD'[i]), h('span', {}, label(q, c)),
        h('div', { class: 'mg-who' }, (by[c] || []).slice(0, 5).map((id) => face(id))))))));
  }

  // classement : les lignes partent de l'ancien ordre puis glissent vers le nouveau
  function drawBoard() {
    const s = S(); const cur = ranking(s.r); const H = 60;
    const prev = {}; if (s.r > 0) ranking(s.r - 1).forEach((x) => { prev[x.id] = x; });
    const from = (x) => (prev[x.id] ? prev[x.id].rank : x.rank);
    const rows = cur.map((x) => {
      const p = prev[x.id]; const up = p ? p.rank - x.rank : 0;
      const score = h('b', { class: 'mg-sc' }, p ? p.txt : '0');
      const rank = h('span', { class: 'mg-rk' }, String(from(x) + 1));
      const el = h('div', { class: 'mg-row' + (x.id === me() ? ' mine' : '') + (up > 0 ? ' up' : '') }, rank, face(x.id),
        h('div', { class: 'grow mg-nm' }, nameOf(x.id)),
        up ? h('span', { class: 'mg-mv ' + (up > 0 ? 'u' : 'd') }, (up > 0 ? '▲ ' : '▼ ') + Math.abs(up)) : null,
        h('span', { class: 'mg-dl ' + (x.sg > 0 ? 'ok' : x.sg < 0 ? 'ko' : '') }, x.dl), score);
      el.style.transform = `translateY(${from(x) * H}px)`;
      return { el, x, score, rank };
    });
    const list = h('div', { class: 'mg-rows', style: { height: cur.length * H + 'px' } }, rows.map((r) => r.el));
    const lastR = s.r + 1 >= s.g.n;
    stage.replaceChildren(h('div', { class: 'mg-board' },
      h('h2', {}, lastR ? 'Dernier classement' : 'Classement'),
      h('p', { class: 'muted small' }, lastR ? 'Le podium arrive' : `Après ${s.r + 1} manche${s.r ? 's' : ''} sur ${s.g.n}`),
      h('div', { class: 'mg-scroll' }, list)));
    const go2 = () => rows.forEach(({ el, x, score, rank }) => {
      el.classList.add('go'); el.style.transform = `translateY(${x.rank * H}px)`; score.textContent = x.txt; rank.textContent = x.rank + 1;
    });
    if (now() - s.at > (mod() ? 0 : T_ANS) + 1200) go2(); else timers.push(setTimeout(go2, 550));
    const mineI = cur.findIndex((x) => x.id === me());
    timers.push(setTimeout(() => { const sc = stage.querySelector('.mg-scroll'); if (sc && mineI * H > sc.clientHeight - H) sc.scrollTo({ top: mineI * H - sc.clientHeight / 2, behavior: 'smooth' }); }, 1300));
  }

  // ------------ fin
  let endBox = null;
  function drawPodium() {
    const s = S(); const R = ranking(s.g.n - 1); const best = R.slice(0, 3); const rest = R.slice(3);
    const mineR = R.find((x) => x.id === me());
    const step = (x, place) => (x ? h('div', { class: 'mg-pod p' + place },
      h('div', { class: 'mg-pod-who' }, place === 1 ? h('i', { class: 'mg-crown big' }, icon('crown')) : null, face(x.id, place === 1 ? 'xl' : 'lg'),
        h('b', {}, x.id === me() ? 'Toi' : room.people[x.id]?.n), h('span', {}, `${x.txt} pt${x.many ? 's' : ''}`)),
      h('div', { class: 'mg-pod-step' }, String(place))) : h('div', { class: 'mg-pod' }));
    endBox = h('div', { class: 'mg-cta' });
    stage.replaceChildren(h('div', { class: 'mg-end' },
      h('h2', {}, 'Podium'),
      h('div', { class: 'mg-podium' }, step(best[1], 2), step(best[0], 1), step(best[2], 3)),
      mineR && mod() ? h('p', { class: 'mg-me' }, mod().meLine(mineR)) : mineR && (mineR.ok || mineR.bad) ? h('p', { class: 'mg-me' }, `Toi : ${mineR.ok} bonne${mineR.ok > 1 ? 's' : ''} réponse${mineR.ok > 1 ? 's' : ''} sur ${s.g.n}` + (mineR.ok ? `, en ${(mineR.ms / mineR.ok / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} s en moyenne` : '')) : null,
      rest.length ? h('div', { class: 'mg-rest' }, rest.map((x) => h('div', { class: 'mg-row flat' + (x.id === me() ? ' mine' : '') }, h('span', { class: 'mg-rk' }, String(x.rank + 1)), face(x.id), h('div', { class: 'grow mg-nm' }, nameOf(x.id)), h('b', { class: 'mg-sc' }, x.txt)))) : null,
      endBox));
    drawEndActions();
    if (!calm.matches) timers.push(setTimeout(confetti, 1500));
  }
  function drawEndActions() {
    if (!endBox) return;
    endBox.replaceChildren(room.isLeader()
      ? h('div', { class: 'row' }, h('button', { class: 'btn grow', onclick: () => room.update({ status: 'lobby', g: null, ans: {} }) }, 'Retour au salon'), h('button', { class: 'btn primary grow', onclick: start }, icon('refresh'), 'Rejouer'))
      : h('div', { class: 'mg-hold' }, `${room.people[room.leader()]?.n || 'L\'hôte'} peut relancer une partie`));
  }
  function confetti() {
    if (closed || S()?.status !== 'end') return;
    const cv = h('canvas', { class: 'mg-conf' }); root.append(cv);
    const W = cv.width = root.clientWidth, HH = cv.height = root.clientHeight; const x = cv.getContext('2d');
    const cols = ['#7c5cff', '#ff3d7f', '#ffffff', '#ffc24d'];
    const ps = Array.from({ length: 110 }, (_, i) => ({ x: W / 2, y: HH * 0.42, vx: (Math.random() - 0.5) * 13, vy: -Math.random() * 13 - 3, r: Math.random() * 6, s: 4 + Math.random() * 5, c: cols[i % 4] }));
    let last = performance.now(); const t0 = last;
    (function f(t) {
      const k = Math.min(3, (t - last) / 16.7) || 0; last = t; x.clearRect(0, 0, W, HH);
      for (const p of ps) { p.vy += 0.3 * k; p.vx *= 0.985; p.x += p.vx * k; p.y += p.vy * k; p.r += 0.15 * k; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); }
      if (t - t0 < 3200 && cv.isConnected) requestAnimationFrame(f); else cv.remove();
    }(last));
  }

  // ------------ réactions : affichées tout de suite chez soi, envoyées par petits paquets
  let out = []; let outT = null;
  function emojiBtn(e, i) {
    let hold = null;
    const fire = () => {
      burst([i], room?.me); out.push(i);
      if (!outT) outT = setTimeout(() => { outT = null; const l = out.slice(0, 12); out = []; room.send('emo', { id: room.me, l }); }, 150);
    };
    const stop = () => { clearInterval(hold); hold = null; };
    const b = h('button', { 'aria-label': 'Réagir ' + e, onclick: (ev) => { if (ev.detail === 0) fire(); } }, e);
    b.addEventListener('pointerdown', (ev) => { if (ev.button) return; ev.preventDefault(); fire(); stop(); hold = setInterval(() => (b.isConnected ? fire() : stop()), 130); });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, stop);
    window.addEventListener('blur', stop, { once: true });
    b.addEventListener('contextmenu', (ev) => ev.preventDefault());
    return b;
  }
  const lastName = {};
  function burst(l, id) { l.forEach((i, n) => { if (EMOJIS[i]) setTimeout(() => float(EMOJIS[i], id), n * (150 / l.length)); }); }
  function float(e, id) {
    if (closed || document.hidden) return;
    while (fly.childElementCount > 70) fly.firstElementChild.remove();
    const t = Date.now(); const who = t - (lastName[id] || 0) > 900 && room?.people[id]?.n;
    if (who) lastName[id] = t;
    const el = h('div', { style: { right: 6 + Math.random() * 62 + 'px' } }, h('span', {}, e), who ? h('small', {}, id === room.me ? 'Toi' : who) : null);
    fly.append(el);
    const H = fly.clientHeight; const w = () => (Math.random() - 0.5) * 34; const s = 0.85 + Math.random() * 0.5;
    const up = calm.matches ? 60 : H * (0.6 + Math.random() * 0.32);
    el.animate([
      { transform: 'translate(0,20px) scale(.3)', opacity: 0 },
      { transform: `translate(${w()}px,${-up * 0.12}px) scale(${s * 1.15})`, opacity: 1, offset: 0.1 },
      { transform: `translate(${w()}px,${-up * 0.55}px) scale(${s})`, opacity: 1, offset: 0.55 },
      { transform: `translate(${w()}px,${-up}px) scale(${s * 0.9})`, opacity: 0 },
    ], { duration: 2300 + Math.random() * 700, easing: 'cubic-bezier(.25,.6,.4,1)' }).onfinish = () => el.remove();
  }

  // ------------ divers
  async function wake(on) {
    try {
      if (on && !lock && document.visibilityState === 'visible') { lock = await navigator.wakeLock?.request('screen'); lock?.addEventListener('release', () => { lock = null; }); }
      else if (!on && lock) { lock.release(); lock = null; }
    } catch { /* non disponible */ }
  }
  const keys = (e) => {
    const i = ['1', '2', '3', '4'].indexOf(e.key) >= 0 ? +e.key - 1 : 'abcd'.indexOf(e.key.toLowerCase());
    if (e.key.length === 1 && i >= 0 && root.dataset.phase === 'q' && !e.metaKey && !e.ctrlKey) stage.choose?.(i);
  };
  document.addEventListener('keydown', keys);
  const vv = window.visualViewport;
  const fit = () => {
    const kb = window.innerHeight - vv.height > 120;
    root.classList.toggle('kb', kb);
    root.style.height = kb ? vv.height + 'px' : ''; root.style.bottom = kb ? 'auto' : ''; root.style.top = kb ? vv.offsetTop + 'px' : '';
  };
  vv?.addEventListener('resize', fit); vv?.addEventListener('scroll', fit);
  async function quit() {
    if (S()?.status === 'play' && !(await confirmBox('Quitter la partie ?', 'Les autres continuent sans toi. Tu peux revenir avec le même code.', 'Quitter'))) return;
    try { sessionStorage.removeItem(CREATED); } catch { /* rien */ }
    go('#/famille');
  }
  root.cleanup = () => {
    closed = true; room.close(); wake(false);
    timers.forEach((t) => { clearInterval(t); clearTimeout(t); });
    document.removeEventListener('keydown', keys); vv?.removeEventListener('resize', fit); vv?.removeEventListener('scroll', fit);
    document.body.classList.remove('in-room');
  };
  return root;
}
