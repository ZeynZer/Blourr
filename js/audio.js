// Moteur audio de l'onglet Écoute : un seul lecteur pour toute l'appli,
// file d'attente, aléatoire / répétition, écran verrouillé (Media Session),
// favoris (Supabase) et écoute hors connexion (Cache Storage de l'appareil).
import { sb, state, signedUrl, freshUrl } from './api.js';

const bus = new EventTarget();
export const on = (type, fn) => { bus.addEventListener(type, fn); return () => bus.removeEventListener(type, fn); };
const emit = (type) => bus.dispatchEvent(new Event(type));

export const audio = new Audio();
audio.preload = 'auto';
audio.setAttribute('playsinline', '');

const SAVE_KEY = 'blourr-ecoute';
export const player = { queue: [], order: [], pos: -1, shuffle: false, repeat: 'off', sleepAt: 0, sleepEnd: false };
export const current = () => player.queue[player.order[player.pos]] || null;

// ---------- Sources ----------
const AUDIO_CACHE = 'blourr-audio';
const OFF_KEY = 'blourr-audio-offline';
const cacheReq = (ref) => new Request(location.origin + '/__audio/' + encodeURIComponent(ref));
let offline = {};
try { offline = JSON.parse(localStorage.getItem(OFF_KEY) || '{}'); } catch { offline = {}; }
const saveOffline = () => { try { localStorage.setItem(OFF_KEY, JSON.stringify(offline)); } catch { /* plein */ } emit('offline'); };
export const offlineList = () => Object.values(offline).filter((o) => o.done).sort((a, b) => b.at - a.at).map((o) => o.track);
export const offlineState = (ref) => offline[ref] ? (offline[ref].done ? 'done' : 'loading') : null;
export const offlineSupported = () => 'caches' in window;

async function remoteUrl(t, fresh = false) {
  if (t.url) return t.url;
  if (t.key) return fresh ? freshUrl(t.key) : signedUrl(t.key);
  throw new Error('Piste sans fichier');
}
let blobUrl = null;
async function sourceFor(t, fresh) {
  if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null; }
  if (offline[t.ref]?.done && offlineSupported()) {
    try {
      const res = await (await caches.open(AUDIO_CACHE)).match(cacheReq(t.ref));
      if (res) { blobUrl = URL.createObjectURL(await res.blob()); return blobUrl; }
    } catch { /* on passe au réseau */ }
  }
  return remoteUrl(t, fresh);
}

export async function download(t, onProgress) {
  if (!offlineSupported()) throw new Error('Cet appareil ne permet pas l\'écoute hors connexion');
  if (offline[t.ref]?.done) return;
  offline[t.ref] = { track: strip(t), done: false, at: Date.now() };
  emit('offline');
  try {
    const res = await fetch(await remoteUrl(t)).catch(() => { throw new Error('Cette source ne permet pas le téléchargement hors ligne'); });
    if (!res.ok) throw new Error('Téléchargement refusé (' + res.status + ')');
    const total = +res.headers.get('content-length') || 0;
    const reader = res.body.getReader();
    const chunks = []; let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value); got += value.length;
      if (total && onProgress) onProgress(got / total);
    }
    const blob = new Blob(chunks, { type: res.headers.get('content-type') || 'audio/mpeg' });
    await (await caches.open(AUDIO_CACHE)).put(cacheReq(t.ref), new Response(blob, { headers: { 'Content-Type': blob.type } }));
    offline[t.ref] = { track: strip(t), done: true, at: Date.now(), size: blob.size };
    saveOffline();
  } catch (e) {
    delete offline[t.ref]; saveOffline();
    throw e;
  }
}
export async function removeDownload(ref) {
  delete offline[ref]; saveOffline();
  try { await (await caches.open(AUDIO_CACHE)).delete(cacheReq(ref)); } catch { /* rien */ }
}
export const offlineSize = () => Object.values(offline).reduce((a, o) => a + (o.size || 0), 0);

// ---------- Favoris ----------
let likes = null; // Map ref -> track
export async function loadLikes(force = false) {
  if (likes && !force) return likes;
  const { data, error } = await sb.from('audio_likes').select('ref, meta, created_at').order('created_at', { ascending: false });
  if (error) throw error;
  likes = new Map((data || []).map((r) => [r.ref, r.meta]));
  emit('likes');
  return likes;
}
export const isLiked = (ref) => !!likes?.has(ref);
export const likedTracks = () => (likes ? [...likes.values()] : []);
export async function toggleLike(t) {
  await loadLikes();
  if (likes.has(t.ref)) {
    likes.delete(t.ref); emit('likes');
    await sb.from('audio_likes').delete().eq('user_id', state.profile.id).eq('ref', t.ref);
  } else {
    const meta = strip(t);
    likes = new Map([[t.ref, meta], ...likes]); emit('likes');
    await sb.from('audio_likes').upsert({ user_id: state.profile.id, ref: t.ref, meta });
  }
}

// garde seulement ce qui sert à rejouer la piste (pas d'URL signée périmée)
export function strip(t) {
  const o = { ref: t.ref, title: t.title, artist: t.artist, kind: t.kind };
  if (t.ar) o.ar = t.ar;
  if (t.surah) o.surah = t.surah;
  if (t.url) o.url = t.url;
  if (t.key) o.key = t.key;
  if (t.duration) o.duration = t.duration;
  return o;
}

// ---------- Lecture ----------
function makeOrder(start) {
  const n = player.queue.length;
  const idx = [...Array(n).keys()];
  if (!player.shuffle) return { order: idx, pos: start };
  const rest = idx.filter((i) => i !== start);
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  return { order: [start, ...rest], pos: 0 };
}

export function playList(tracks, start = 0, { shuffle } = {}) {
  if (!tracks.length) return;
  if (shuffle != null) player.shuffle = shuffle;
  player.queue = tracks.map(strip);
  if (shuffle) start = Math.floor(Math.random() * tracks.length);
  const o = makeOrder(start);
  player.order = o.order; player.pos = o.pos;
  return loadCurrent(true);
}
export function addNext(t) {
  if (!current()) return playList([t]);
  player.queue.push(strip(t));
  player.order.splice(player.pos + 1, 0, player.queue.length - 1);
  persist(); emit('queue');
}
export function jumpTo(posInOrder) { player.pos = posInOrder; return loadCurrent(true); }

let loadToken = 0;
async function loadCurrent(autoplay, startAt = 0, fresh = false) {
  const t = current();
  emit('track'); persist();
  if (!t) return;
  const my = ++loadToken;
  setMeta(t);
  try {
    const src = await sourceFor(t, fresh);
    if (my !== loadToken) return;
    audio.src = src;
    if (startAt) {
      const seek = () => { try { audio.currentTime = startAt; } catch { /* rien */ } };
      audio.addEventListener('loadedmetadata', seek, { once: true });
    }
    if (autoplay) await audio.play().catch((e) => { if (e.name !== 'AbortError' && e.name !== 'NotSupportedError') throw e; });
  } catch (e) {
    bus.dispatchEvent(Object.assign(new Event('error'), { error: e }));
  }
}

export function toggle() {
  if (!current()) return;
  if (!audio.src) return loadCurrent(true, restoredAt);
  if (audio.paused) audio.play().catch(() => {}); else audio.pause();
}
export function next(auto = false) {
  if (!player.queue.length) return;
  if (auto && player.repeat === 'one') { audio.currentTime = 0; audio.play().catch(() => {}); return; }
  if (player.pos < player.order.length - 1) { player.pos++; return loadCurrent(true); }
  if (player.repeat === 'all' || !auto) {
    if (player.shuffle) { const o = makeOrder(player.order[0]); player.order = o.order; }
    player.pos = 0;
    return loadCurrent(auto ? true : !audio.paused || auto);
  }
  audio.pause(); audio.currentTime = 0; emit('state');
}
export function prev() {
  if (!player.queue.length) return;
  if (audio.currentTime > 3 || player.pos === 0) { audio.currentTime = 0; return; }
  player.pos--; return loadCurrent(true);
}
export function seek(s) { if (isFinite(s)) audio.currentTime = Math.max(0, Math.min(s, audio.duration || s)); }
export function setShuffle(v) {
  const cur = player.order[player.pos];
  player.shuffle = v;
  if (cur != null) { const o = makeOrder(cur); player.order = o.order; player.pos = o.pos; }
  persist(); emit('mode');
}
export function cycleRepeat() {
  player.repeat = player.repeat === 'off' ? 'all' : player.repeat === 'all' ? 'one' : 'off';
  persist(); emit('mode');
}
export function stop() {
  audio.pause(); audio.removeAttribute('src'); audio.load();
  player.queue = []; player.order = []; player.pos = -1;
  persist(); emit('track');
}

// minuterie de sommeil : minutes, ou 'end' = à la fin de la piste
let sleepT = null;
export function setSleep(v) {
  clearTimeout(sleepT); player.sleepAt = 0; player.sleepEnd = false;
  if (v === 'end') player.sleepEnd = true;
  else if (v) { player.sleepAt = Date.now() + v * 60000; sleepT = setTimeout(() => { audio.pause(); player.sleepAt = 0; emit('mode'); }, v * 60000); }
  emit('mode');
}

audio.addEventListener('ended', () => {
  if (player.sleepEnd) { player.sleepEnd = false; emit('mode'); return; }
  next(true);
});
let retried = null;
audio.addEventListener('error', () => {
  const t = current();
  if (!t || !audio.src) return;
  // URL signée expirée : on en redemande une, une seule fois
  if (t.key && retried !== t.ref) { retried = t.ref; loadCurrent(true, audio.currentTime || 0, true); return; }
  const now = Date.now();
  if (lastErr.ref === t.ref && now - lastErr.at < 4000) return;
  lastErr = { ref: t.ref, at: now };
  bus.dispatchEvent(Object.assign(new Event('error'), { error: new Error('Lecture impossible : ' + (t.title || 'piste') + ' (la source ne répond pas)') }));
});
let lastErr = { ref: null, at: 0 };
for (const ev of ['play', 'pause', 'playing', 'waiting']) audio.addEventListener(ev, () => { emit('state'); updatePosition(); });
audio.addEventListener('playing', () => { retried = null; });
let lastSave = 0;
audio.addEventListener('timeupdate', () => {
  emit('time');
  if (Date.now() - lastSave > 5000) { lastSave = Date.now(); persist(); }
});
audio.addEventListener('loadedmetadata', updatePosition);

// une vidéo du Ciné qui démarre coupe l'audio
document.addEventListener('play', (e) => { if (e.target instanceof HTMLVideoElement && !audio.paused) audio.pause(); }, true);

// ---------- Écran verrouillé ----------
const ms = 'mediaSession' in navigator ? navigator.mediaSession : null;
function art(t) {
  // pochette générée (dégradé + initiales), pour l'écran verrouillé
  try {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d');
    const [a, b] = colorsFor(t.artist || t.title);
    const gr = g.createLinearGradient(0, 0, 512, 512); gr.addColorStop(0, a); gr.addColorStop(1, b);
    g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    g.fillStyle = 'rgba(255,255,255,.95)'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 190px Inter, sans-serif';
    g.fillText(t.surah ? String(t.surah) : initialsOf(t.artist || t.title), 256, t.ar ? 220 : 256);
    if (t.ar) { g.font = '600 64px serif'; g.fillText(t.ar, 256, 380); }
    return c.toDataURL('image/png');
  } catch { return null; }
}
function setMeta(t) {
  if (!ms) return;
  const a = art(t);
  ms.metadata = new MediaMetadata({ title: t.title, artist: t.artist || '', album: t.kind === 'quran' ? 'Coran' : 'Anasheed', artwork: a ? [{ src: a, sizes: '512x512', type: 'image/png' }] : [] });
}
function updatePosition() {
  if (!ms?.setPositionState || !isFinite(audio.duration) || !audio.duration) return;
  try { ms.setPositionState({ duration: audio.duration, position: Math.min(audio.currentTime, audio.duration), playbackRate: audio.playbackRate || 1 }); } catch { /* rien */ }
}
if (ms) {
  const set = (a, f) => { try { ms.setActionHandler(a, f); } catch { /* non géré */ } };
  set('play', () => toggle());
  set('pause', () => audio.pause());
  set('previoustrack', () => prev());
  set('nexttrack', () => next());
  set('seekto', (d) => { seek(d.seekTime); updatePosition(); });
  set('seekbackward', (d) => seek(audio.currentTime - (d.seekOffset || 10)));
  set('seekforward', (d) => seek(audio.currentTime + (d.seekOffset || 10)));
}

// ---------- Couleurs & initiales (pochettes générées) ----------
const PALETTE = [['#0f766e', '#134e4a'], ['#1d4ed8', '#1e1b4b'], ['#b45309', '#451a03'], ['#7c3aed', '#2e1065'], ['#047857', '#022c22'], ['#be123c', '#4c0519'], ['#0369a1', '#082f49'], ['#a16207', '#1c1917']];
const FIXED = { 'omar hisham al arabi': ['#0f766e', '#042f2c'], 'yasser al-dosari': ['#1d4ed8', '#0b1440'] };
export function colorsFor(s) {
  const f = FIXED[String(s || '').trim().toLowerCase()];
  if (f) return f;
  let x = 0; for (const c of String(s || '')) x = (x * 31 + c.charCodeAt(0)) >>> 0;
  return PALETTE[x % PALETTE.length];
}
export function initialsOf(s) {
  return String(s || '?').split(/\s+/).filter((w) => w && !/^(al|el|ad|as|ash|an|ar)[-']?$/i.test(w)).slice(0, 2).map((w) => w.replace(/^(al|el)-/i, '')[0]).join('').toUpperCase() || '?';
}

// ---------- Mémoire entre deux ouvertures ----------
let restoredAt = 0;
function persist() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      queue: player.queue.slice(0, 400), order: player.order.filter((i) => i < 400), pos: player.pos,
      shuffle: player.shuffle, repeat: player.repeat, t: audio.currentTime || restoredAt || 0,
    }));
  } catch { /* plein */ }
}
try {
  const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
  if (s?.queue?.length && s.pos >= 0) {
    Object.assign(player, { queue: s.queue, order: s.order, pos: Math.min(s.pos, s.order.length - 1), shuffle: !!s.shuffle, repeat: s.repeat || 'off' });
    restoredAt = s.t || 0;
    if (current()) setMeta(current());
  }
} catch { /* rien */ }
export const restoredTime = () => (audio.src ? audio.currentTime : restoredAt);
