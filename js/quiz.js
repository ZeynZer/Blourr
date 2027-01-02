// Quiz culture G : tirage des questions (le déroulé est celui des drapeaux, dans games.js)
import { RAW, CAPITALS, ATOMS, CITIES, DEPTS, CRIES } from './quizdata.js';

export const QUIZ = { n: 10, sec: 15, level: 0, themes: [] }; // themes vide = tous
const rnd = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export const BANK = []; // { k: thème, l: niveau, t: question, c: bonne réponse, f: fausses }
let k = '';
for (const line of RAW.trim().split('\n')) {
  if (line[0] === '#') { k = line.slice(2); continue; }
  const [l, t, c, ...f] = line.split('|'); BANK.push({ k, l: +l, t, c, f });
}
function series(theme, sets, ask) {
  const all = Object.entries(sets).flatMap(([l, s]) => s.split('|').map((x) => { const i = x.indexOf(':'); return { l: +l, a: x.slice(0, i), c: x.slice(i + 1) }; }));
  // fausses réponses de même niveau, pour que ce ne soit pas évident
  for (const x of all) BANK.push({ k: theme, l: x.l, t: ask(x.a), c: x.c, pool: [...new Set(all.filter((y) => y.l === x.l && y.c !== x.c).map((y) => y.c))], s: ask('') });
}
series('Géographie', CAPITALS, (a) => `Quelle est la capitale ${a} ?`);
series('Sciences', ATOMS, (a) => `Quel élément chimique a pour symbole « ${a} » ?`);
series('Géographie', CITIES, (a) => `Dans quel pays se trouve la ville : ${a} ?`);
series('Géographie', DEPTS, (a) => `Quel est le numéro du département : ${a} ?`);
series('Animaux et nature', CRIES, (a) => `Quel est le cri de cet animal : ${a.toLowerCase()} ?`);
export const THEMES = [...new Set(BANK.map((q) => q.k))];

// Chaque téléphone retient les questions déjà vues, pour ne pas les retomber d'une partie à l'autre
const SEEN = 'blourr-quiz-vues';
const seen = () => { try { return JSON.parse(localStorage.getItem(SEEN)) || []; } catch { return []; } };
export function rememberQuestions(list) {
  try { const now = new Set(list); localStorage.setItem(SEEN, JSON.stringify([...seen().filter((x) => !now.has(x)), ...now].slice(-BANK.length))); } catch { /* rien */ }
}

export function drawQuiz(cfg) {
  const c = { ...QUIZ, ...cfg }; const themes = c.themes.length ? c.themes : THEMES;
  const pool = BANK.filter((q) => themes.includes(q.k) && (!c.level || q.l === c.level));
  const age = new Map(seen().map((t, i) => [t, i + 1])); // jamais vue = 0, puis les plus anciennes d'abord
  // on alterne les thèmes, et une même série (capitales, symboles) ne sort pas plus d'une fois sur cinq
  const by = Object.fromEntries(themes.map((t) => [t, shuffle(pool.filter((q) => q.k === t)).sort((a, b) => (age.get(a.t) || 0) - (age.get(b.t) || 0))]));
  const out = []; const serial = {}; const cap = Math.max(1, Math.ceil(c.n / 5));
  let order = [];
  for (let guard = 0; out.length < c.n && guard < 2000; guard++) {
    if (!order.length) order = shuffle(themes.filter((t) => by[t].length));
    if (!order.length) break;
    const list = by[order.pop()];
    let i = list.findIndex((q) => !q.s || (serial[q.s] || 0) < cap); if (i < 0) i = 0;
    const [q] = list.splice(i, 1); if (!q) continue;
    if (q.s) serial[q.s] = (serial[q.s] || 0) + 1;
    out.push({ t: q.t, k: q.k, c: q.c, o: shuffle([q.c, ...(q.pool ? shuffle([...q.pool]).slice(0, 3) : q.f)]) });
  }
  return out;
}
