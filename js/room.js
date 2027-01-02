// ======================================================================
// Salon de jeu en temps réel (Supabase Realtime, canal privé « jeu:CODE »)
// - L'état complet du salon circule à chaque changement : un téléphone qui
//   se reconnecte se remet à jour avec un seul message.
// - Les heures (début de manche, fin…) sont des heures serveur : chacun lance
//   la manche tout seul au bon moment, sans attendre le réseau.
// ======================================================================
import { sb, state as app } from './api.js';

let offset = 0; let synced = false;
export const now = () => Date.now() + offset;
async function syncClock() {
  let best = Infinity;
  for (let i = 0; i < 5; i++) {
    const t0 = performance.now(); const d0 = Date.now();
    const { data, error } = await sb.rpc('server_now');
    const rtt = performance.now() - t0;
    if (!error && data && rtt < best) { best = rtt; offset = data + rtt / 2 - (d0 + rtt); synced = true; }
  }
}

export const newCode = () => String(1000 + Math.floor(Math.random() * 9000));

export function openRoom(code, { create = false, initial, onState, onAnswers, onEmoji, onPlayers, onFail }) {
  const me = app.profile.id;
  const joinedAt = Date.now();
  let S = null; let ch = null; let closed = false; let joined = false; let helloT = null; let replyT = null; let failT = null;
  const people = {}; // tous ceux qu'on a vus : id → { n, c, k }
  const mine = { n: app.profile.display_name, c: app.profile.color, k: app.profile.avatar_key || null };
  let online = { [me]: { ...mine, t: joinedAt } };
  people[me] = mine;

  const send = (event, payload) => { if (joined && ch) ch.send({ type: 'broadcast', event, payload }); };
  const order = () => Object.keys(online).sort((a, b) => online[a].t - online[b].t || (a < b ? -1 : 1));
  const leader = () => (S && online[S.host] ? S.host : order()[0]);

  function adopt(s) {
    if (S && s.seq < S.seq) return;
    Object.assign(people, s.people || {});
    // on garde les réponses déjà reçues, même si l'expéditeur ne les avait pas encore
    if (S?.g && s.g && S.g.id === s.g.id) {
      s.ans = mergeAns(S.ans, s.ans);
      for (const k of LIVE) s[k] = mergeLast(S[k], s[k]);
    }
    S = s;
    clearTimeout(failT); clearInterval(helloT); clearTimeout(replyT);
    onState(S);
  }
  // Modifie l'état et le diffuse à tout le salon
  function update(patch) {
    S = { ...S, ...patch, seq: S.seq + 1, people: { ...people } };
    send('state', S);
    onState(S);
  }

  // demande l'état du salon (arrivée ou retour après une coupure)
  function hello() {
    let n = 0;
    clearInterval(helloT);
    send('hello', { id: me });
    helloT = setInterval(() => { if (++n > 8) clearInterval(helloT); else send('hello', { id: me }); }, 600);
  }

  async function connect() {
    if (ch) { const old = ch; ch = null; joined = false; await sb.removeChannel(old).catch(() => {}); }
    if (closed) return;
    await sb.realtime.setAuth();
    const c = sb.channel('jeu:' + code, { config: { private: true, broadcast: { self: false, ack: false }, presence: { key: me } } });
    ch = c;
    c.on('broadcast', { event: 'state' }, ({ payload }) => adopt(payload))
      .on('broadcast', { event: 'hello' }, ({ payload }) => {
        if (!S || payload.id === me) return;
        clearTimeout(replyT);
        // l'hôte répond tout de suite ; les autres seulement s'il ne répond pas
        const wait = leader() === me ? 0 : 350 + order().indexOf(me) * 150;
        replyT = setTimeout(() => send('state', { ...S, people: { ...people } }), wait);
      })
      .on('broadcast', { event: 'ans' }, ({ payload }) => {
        if (!S?.g || payload.g !== S.g.id) return;
        S.ans = mergeAns(S.ans, { [payload.id]: payload.a });
        onAnswers();
      })
      .on('broadcast', { event: 'put' }, ({ payload: p }) => {
        if (!S?.g || p.g !== S.g.id || !LIVE.includes(p.k)) return;
        S[p.k] = mergeLast(S[p.k], { [p.id]: p.d });
        onAnswers();
      })
      .on('broadcast', { event: 'emo' }, ({ payload }) => onEmoji(payload.id, payload.l))
      .on('presence', { event: 'sync' }, () => {
        const st = c.presenceState(); const next = {};
        for (const [id, metas] of Object.entries(st)) {
          const m = metas[0]; if (!m) continue;
          next[id] = { n: m.n, c: m.c, k: m.k, t: Math.min(...metas.map((x) => x.t || Infinity)) };
          people[id] = { n: m.n, c: m.c, k: m.k };
        }
        if (!next[me]) next[me] = { ...mine, t: joinedAt };
        online = next;
        onPlayers();
      })
      .subscribe((status, err) => {
        if (ch !== c || closed) return;
        if (status === 'SUBSCRIBED') {
          joined = true;
          c.track({ ...mine, t: joinedAt });
          if (!S && create) { S = { ...initial, code, host: me, seq: 1, people: { ...people }, ans: {} }; onState(S); }
          else hello();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          joined = false;
          if (err) console.warn('[salon]', status, err.message || err);
          setTimeout(() => { if (!closed && ch === c && !joined && c.state !== 'joining') connect(); }, 1500);
        }
      });
  }
  const onVisible = () => {
    if (document.visibilityState !== 'visible' || closed) return;
    if (joined && ch?.state === 'joined' && sb.realtime.isConnected()) hello();
    setTimeout(() => { if (!closed && (!sb.realtime.isConnected() || ch?.state !== 'joined')) connect(); }, 1200);
  };
  document.addEventListener('visibilitychange', onVisible);

  // Si l'hôte est parti pour de bon, le plus ancien joueur reprend le salon
  let goneAt = 0;
  const hostT = setInterval(() => {
    if (!S || !joined || online[S.host]) { goneAt = 0; return; }
    if (!goneAt) goneAt = Date.now();
    else if (Date.now() - goneAt > 4000 && leader() === me) { goneAt = 0; update({ host: me }); }
  }, 1000);

  (async () => {
    try { await Promise.race([syncClock(), new Promise((r) => setTimeout(r, 2500))]); } catch { /* horloge du téléphone */ }
    if (closed) return;
    connect();
    failT = setTimeout(() => { if (!S && !closed) onFail(joined ? 'introuvable' : 'reseau'); }, 7000);
  })();

  return {
    me, code, send, update, people,
    // donnée d'un joueur (mots, votes) : la plus récente gagne
    put(k, d) {
      if (!S?.g) return;
      const v = { ...d, n: Math.max(Date.now(), (S[k]?.[me]?.n || 0) + 1) };
      S[k] = { ...S[k], [me]: v };
      send('put', { g: S.g.id, k, id: me, d: v });
    },
    get S() { return S; }, set S(v) { S = v; },
    get joined() { return joined; }, get clockOk() { return synced; },
    online: () => online, order, leader, isLeader: () => leader() === me,
    close() {
      closed = true;
      clearInterval(hostT); clearInterval(helloT); clearTimeout(replyT); clearTimeout(failT);
      document.removeEventListener('visibilitychange', onVisible);
      if (ch) { sb.removeChannel(ch).catch(() => {}); ch = null; }
    },
  };
}

const LIVE = ['w', 'vt', 'act'];
function mergeLast(a = {}, b = {}) {
  const out = { ...a };
  for (const [id, d] of Object.entries(b)) if (d && (!out[id] || d.n > out[id].n)) out[id] = d;
  return out;
}

// a, b : { idJoueur: [ [choix, ms] | null, … ] }
export function mergeAns(a = {}, b = {}) {
  const out = { ...a };
  for (const [id, l] of Object.entries(b)) {
    const cur = out[id] || []; const m = [];
    // réponse modifiée : la plus récente (temps le plus long) gagne
    for (let i = 0; i < Math.max(cur.length, l.length); i++) m[i] = cur[i] && l[i] ? (l[i][1] > cur[i][1] ? l[i] : cur[i]) : cur[i] || l[i] || null;
    out[id] = m;
  }
  return out;
}
