// ======================================================================
// Écoute : un espace à part, façon appli de streaming, pour le Coran et
// les anasheed. Son propre menu (Accueil, Rechercher, Bibliothèque),
// pages récitateur, playlists, récemment écoutés, lecteur plein écran.
// ======================================================================
import { h, icon, sheet, toast, errToast, confirmBox, promptBox, bytes, clock, uid, ext, swipeToClose } from './ui.js';
import { sb, state, uploadMany, removeKeys } from './api.js';
import { go } from './router.js';
import { SURAHS, surahName, surahAr } from './surahs.js';
import * as A from './audio.js';
import { convertToMp3, mp3Name, isVideoFile } from './mp3conv.js';

// ---------- Récitateurs ----------
const MQ_API = 'https://www.mp3quran.net/api/v3/reciters?language=eng';
const OMAR = 'Omar Hisham Al Arabi';
const YASSER = { id: 'mq-92', mq: 92, name: 'Yasser Al-Dosari', ar: 'ياسر الدوسري', server: 'https://cdn.mp3quran.net/audio/yasser-dosari/r1/', list: null, top: 2 };
const BUILTIN = [
  { id: 'omar-hisham', name: OMAR, ar: 'عمر هشام العربي', artist: OMAR, top: 1 },
  YASSER,
];
const POPULAR = [18, 36, 55, 67, 56, 1, 2, 19, 12, 112];
const MINE_KEY = 'blourr-recitateurs';
const mine = () => { try { return JSON.parse(localStorage.getItem(MINE_KEY) || '[]'); } catch { return []; } };
const saveMine = (l) => localStorage.setItem(MINE_KEY, JSON.stringify(l));

const pad3 = (n) => String(n).padStart(3, '0');
const allSurahs = () => SURAHS.map((_, i) => i + 1);
const mqTrack = (r, n) => ({ ref: `mq:${r.mq}:${n}`, kind: 'quran', title: surahName(n), ar: surahAr(n), surah: n, artist: r.name, url: r.server + pad3(n) + '.mp3' });
const rowTrack = (x) => ({ ref: 'r2:' + x.id, id: x.id, kind: x.kind, title: x.title, ar: x.surah ? surahAr(x.surah) : undefined, surah: x.surah || undefined, artist: x.artist, key: x.key, duration: x.duration || undefined, size: x.size });
const sameArtist = (a, b) => (a || '').trim().toLowerCase() === (b || '').trim().toLowerCase();

let mqCache = null;
async function mqReciters() {
  if (mqCache) return mqCache;
  try { const s = JSON.parse(sessionStorage.getItem('blourr-mq') || 'null'); if (s) return (mqCache = s); } catch { /* rien */ }
  const res = await fetch(MQ_API);
  if (!res.ok) throw new Error('mp3quran ne répond pas');
  const { reciters } = await res.json();
  mqCache = reciters.map((r) => {
    const m = r.moshaf.find((x) => /hafs/i.test(x.name) && /murattal/i.test(x.name)) || r.moshaf.find((x) => /hafs/i.test(x.name)) || r.moshaf[0];
    return m && { mq: r.id, name: r.name.trim(), server: m.server, list: m.surah_list, total: m.surah_total, riwaya: m.name };
  }).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));
  try { sessionStorage.setItem('blourr-mq', JSON.stringify(mqCache)); } catch { /* plein */ }
  return mqCache;
}
const listOf = (r) => (r.list ? String(r.list).split(',').map(Number).filter(Boolean).sort((a, b) => a - b) : allSurahs());

// ---------- Pistes envoyées (R2) ----------
let rows = null; const tbus = new EventTarget();
const onRows = (fn) => { tbus.addEventListener('change', fn); return () => tbus.removeEventListener('change', fn); };
async function loadRows(force = false) {
  if (rows && !force) return rows;
  const { data, error } = await sb.from('audio_tracks').select('*').order('surah', { ascending: true, nullsFirst: false }).order('created_at');
  if (error) throw error;
  rows = data || [];
  tbus.dispatchEvent(new Event('change'));
  return rows;
}
const nasheeds = () => (rows || []).filter((x) => x.kind === 'nasheed').map(rowTrack);
const uploadedArtists = () => [...new Set((rows || []).filter((x) => x.kind === 'quran').map((x) => x.artist.trim()))]
  .filter((a) => !sameArtist(a, OMAR));

function reciters() {
  return [
    ...BUILTIN,
    ...uploadedArtists().map((a) => ({ id: 'up-' + encodeURIComponent(a), name: a, artist: a })),
    ...mine().filter((m) => !BUILTIN.some((b) => b.mq === m.mq)).map((m) => ({ ...m, id: 'mq-' + m.mq })),
  ];
}
async function findReciter(id) {
  const b = BUILTIN.find((x) => x.id === id);
  if (b) return b;
  if (id.startsWith('up-')) { const a = decodeURIComponent(id.slice(3)); return { id, name: a, artist: a }; }
  if (id.startsWith('mq-')) {
    const n = +id.slice(3);
    const m = mine().find((x) => x.mq === n);
    if (m) return { ...m, id };
    const r = (await mqReciters()).find((x) => x.mq === n);
    if (r) return { ...r, id };
  }
  return null;
}
async function reciterTracks(r) {
  if (r.server) return listOf(r).map((n) => mqTrack(r, n));
  await loadRows();
  return rows.filter((x) => x.kind === 'quran' && sameArtist(x.artist, r.artist)).map(rowTrack);
}
// une sourate « tout court » : Omar Hisham s'il l'a, sinon Yasser Al-Dosari
function surahTrack(n) {
  const o = (rows || []).find((x) => x.kind === 'quran' && x.surah === n && sameArtist(x.artist, OMAR) && x.title === surahName(n));
  return o ? rowTrack(o) : mqTrack(YASSER, n);
}

// ---------- Playlists (Supabase) ----------
let playlists = null; const pbus = new EventTarget();
const onPlaylists = (fn) => { pbus.addEventListener('change', fn); return () => pbus.removeEventListener('change', fn); };
async function loadPlaylists(force = false) {
  if (playlists && !force) return playlists;
  const { data, error } = await sb.from('audio_playlists').select('*').order('updated_at', { ascending: false });
  if (error) throw error;
  playlists = data || [];
  pbus.dispatchEvent(new Event('change'));
  return playlists;
}
async function createPlaylist(name, tracks = []) {
  const { data, error } = await sb.from('audio_playlists').insert({ user_id: state.profile.id, name, tracks: tracks.map(A.strip) }).select().single();
  if (error) throw error;
  await loadPlaylists(true);
  return data;
}
async function savePlaylist(p, patch) {
  const { error } = await sb.from('audio_playlists').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', p.id);
  if (error) throw error;
  Object.assign(p, patch);
  await loadPlaylists(true);
}
async function addToPlaylist(p, t) {
  if ((p.tracks || []).some((x) => x.ref === t.ref)) { toast('Déjà dans « ' + p.name + ' »'); return; }
  await savePlaylist(p, { tracks: [...(p.tracks || []), A.strip(t)] });
  toast('Ajouté à « ' + p.name + ' »');
}

// ---------- Récemment écoutés ----------
const REC_KEY = 'blourr-ecoute-recents';
const recents = () => { try { return JSON.parse(localStorage.getItem(REC_KEY) || '[]'); } catch { return []; } };
function pushRecent(ctx) {
  if (!ctx) return;
  const l = recents().filter((x) => x.href !== ctx.href);
  l.unshift(ctx);
  try { localStorage.setItem(REC_KEY, JSON.stringify(l.slice(0, 16))); } catch { /* plein */ }
}
// lance une liste en notant d'où elle vient (pour « récemment écoutés »)
function playFrom(ctx, tracks, i = 0, opts) {
  if (!tracks.length) { toast('Rien à lire pour l\'instant'); return; }
  pushRecent(ctx);
  A.playList(tracks, i, opts);
}

// ---------- Visuels ----------
const grad = (s) => { const [a, b] = A.colorsFor(s); return `linear-gradient(135deg, ${a}, ${b})`; };
function cover(t, cls = '') {
  const label = t.surah ? String(t.surah) : A.initialsOf(t.artist || t.title);
  return h('div', { class: 'sp-cover ' + cls, style: { background: grad(t.artist || t.title) } }, h('span', {}, label));
}
function reciterCover(r, cls = '') {
  return h('div', { class: 'sp-rcover ' + cls, style: { background: grad(r.name) } },
    r.ar ? h('span', { class: 'ar' }, r.ar) : h('span', {}, A.initialsOf(r.name)));
}
function playlistCover(p, cls = '') {
  const t = (p.tracks || []).slice(0, 4);
  if (t.length >= 4) return h('div', { class: 'sp-pcover grid ' + cls }, t.map((x) => cover(x)));
  return h('div', { class: 'sp-pcover ' + cls, style: { background: t[0] ? grad(t[0].artist || t[0].title) : 'linear-gradient(135deg,#3a3a3a,#1f1f1f)' } }, icon('music'));
}
function ctxCover(c, cls = '') {
  if (c.type === 'likes') return h('div', { class: 'sp-pcover likes ' + cls }, icon('heartf'));
  if (c.type === 'offline') return h('div', { class: 'sp-pcover offline ' + cls }, icon('download'));
  if (c.type === 'anasheed') return h('div', { class: 'sp-pcover nash ' + cls }, icon('headphones'));
  if (c.type === 'cat') return h('div', { class: 'sp-pcover ' + cls, style: { background: c.color } }, icon(c.icon || 'music'));
  if (c.type === 'reciter') return reciterCover(c, cls);
  if (c.type === 'playlist') { const p = (playlists || []).find((x) => x.id === c.id); return p ? playlistCover(p, cls) : h('div', { class: 'sp-pcover ' + cls }, icon('music')); }
  if (c.type === 'surah') return cover({ surah: c.surah, artist: c.sub }, cls);
  return h('div', { class: 'sp-pcover ' + cls }, icon('music'));
}
const bars = () => h('span', { class: 'sp-bars' }, h('i'), h('i'), h('i'));
const isCurrent = (t) => A.current()?.ref === t.ref;
const loading = () => h('div', { class: 'center-load' }, h('div', { class: 'spinner' }));

function bigPlay(getTracks, ctx, isMine) {
  const b = h('button', { class: 'sp-play', 'aria-label': 'Lecture' });
  const paint = () => { const on = isMine() && !A.audio.paused; b.replaceChildren(icon(on ? 'pause' : 'play')); };
  b.addEventListener('click', async () => {
    if (isMine()) { A.toggle(); return; }
    playFrom(ctx, await getTracks(), 0, { shuffle: A.player.shuffle });
  });
  paint();
  b._paint = paint;
  return b;
}

// ---------- Lignes de piste ----------
function trackRow(t, play, { plist } = {}) {
  const title = h('div', { class: 'sp-t' });
  const dl = h('span', { class: 'sp-dl' });
  const like = h('button', { class: 'sp-ib sp-like', 'aria-label': 'Favori', onclick: (e) => { e.stopPropagation(); A.toggleLike(t).catch(errToast); } });
  const row = h('div', { class: 'sp-row', onclick: play },
    cover(t, 'row'),
    h('div', { class: 'sp-txt' }, title, h('div', { class: 'sp-s' }, dl, t.ar ? h('span', { class: 'ar' }, t.ar) : null, t.ar ? h('span', { class: 'sp-dot' }, '•') : null, t.artist)),
    like,
    h('button', { class: 'sp-ib', 'aria-label': 'Plus', onclick: (e) => { e.stopPropagation(); trackMenu(t, { plist }); } }, icon('more')));
  const paint = () => {
    const cur = isCurrent(t);
    row.classList.toggle('playing', cur);
    title.replaceChildren(cur && !A.audio.paused ? bars() : null, t.title);
    like.replaceChildren(icon(A.isLiked(t.ref) ? 'heartf' : 'heart'));
    like.classList.toggle('on', A.isLiked(t.ref));
    const o = A.offlineState(t.ref);
    dl.replaceChildren(o === 'done' ? icon('dlfill') : null);
  };
  paint();
  row._paint = paint;
  return row;
}
function listBlock(tracks, ctx, opts = {}) {
  return h('div', { class: 'sp-list' }, tracks.map((t, i) => trackRow(t, () => playFrom(ctx, opts.queue || tracks, opts.queue ? opts.queue.indexOf(t) : i), opts)));
}
// rafraîchit lignes et gros boutons quand la lecture / les favoris changent
function live(root) {
  const paint = () => root.querySelectorAll('.sp-row, .sp-play').forEach((r) => r._paint?.());
  const offs = ['track', 'state', 'likes', 'offline'].map((e) => A.on(e, paint));
  return () => offs.forEach((f) => f());
}

function trackMenu(t, { plist } = {}) {
  sheet((close) => {
    const o = A.offlineState(t.ref);
    const adminRow = state.isAdmin && t.ref.startsWith('r2:');
    return [
      h('div', { class: 'sp-menu-head' }, cover(t, 'menu'), h('div', {}, h('b', {}, t.title), h('div', { class: 'muted small' }, t.artist))),
      h('button', { class: 'list-btn', onclick: () => { close(); A.toggleLike(t).catch(errToast); } }, icon(A.isLiked(t.ref) ? 'heartf' : 'heart'), A.isLiked(t.ref) ? 'Retirer des titres likés' : 'Ajouter aux titres likés'),
      h('button', { class: 'list-btn', onclick: () => { close(); pickPlaylist(t); } }, icon('plus'), 'Ajouter à une playlist'),
      plist ? h('button', { class: 'list-btn', onclick: async () => { close(); try { await savePlaylist(plist, { tracks: plist.tracks.filter((x) => x.ref !== t.ref) }); toast('Retiré de la playlist'); } catch (e) { errToast(e); } } }, icon('x'), 'Retirer de cette playlist') : null,
      h('button', { class: 'list-btn', onclick: () => { close(); A.addNext(t); toast('Ajouté à la file d\'attente'); } }, icon('list'), 'Ajouter à la file d\'attente'),
      A.offlineSupported() ? (o === 'done'
        ? h('button', { class: 'list-btn', onclick: () => { close(); A.removeDownload(t.ref); toast('Retiré de l\'appareil'); } }, icon('trash'), 'Retirer le téléchargement')
        : h('button', { class: 'list-btn', disabled: o === 'loading', onclick: () => { close(); dlTrack(t); } }, icon('download'), o === 'loading' ? 'Téléchargement…' : 'Télécharger')) : null,
      t.surah && t.kind === 'quran' ? h('button', { class: 'list-btn', onclick: () => { close(); go('#/ecoute/r/' + reciterIdOf(t)); } }, icon('user'), 'Voir le récitateur') : null,
      adminRow ? h('button', { class: 'list-btn', onclick: () => { close(); editRow(t); } }, icon('edit'), 'Modifier (sourate, titre, récitateur)') : null,
      adminRow ? h('button', { class: 'list-btn danger', onclick: async () => { close(); await deleteRow(t); } }, icon('trash'), 'Supprimer le fichier') : null,
    ];
  });
}
function reciterIdOf(t) {
  if (t.ref.startsWith('mq:')) return 'mq-' + t.ref.split(':')[1];
  if (sameArtist(t.artist, OMAR)) return 'omar-hisham';
  return 'up-' + encodeURIComponent(t.artist);
}
async function pickPlaylist(t) {
  let list;
  try { list = await loadPlaylists(); } catch (e) { errToast(e); return; }
  sheet((close) => [
    h('h2', {}, 'Ajouter à une playlist'),
    h('button', { class: 'list-btn', onclick: async () => {
      close();
      const name = await promptBox('Nouvelle playlist', { placeholder: 'Nom de la playlist', ok: 'Créer' });
      if (!name) return;
      try { await createPlaylist(name, [t]); toast('Playlist créée'); } catch (e) { errToast(e); }
    } }, h('span', { class: 'sp-newpl' }, icon('plus')), 'Nouvelle playlist'),
    list.map((p) => h('button', { class: 'list-btn', onclick: async () => { close(); try { await addToPlaylist(p, t); } catch (e) { errToast(e); } } },
      playlistCover(p, 'mini'), h('span', { class: 'grow' }, p.name), h('span', { class: 'small muted' }, (p.tracks || []).length))),
  ]);
}
async function dlTrack(t) {
  toast('Téléchargement : ' + t.title);
  try { await A.download(t); toast('Disponible hors connexion ✓'); } catch (e) { errToast(e); }
}
function editRow(t) {
  const row = (rows || []).find((x) => x.id === t.id);
  if (!row) return;
  sheet((close) => {
    const kindSel = h('select', { class: 'select' }, h('option', { value: 'quran' }, 'Coran'), h('option', { value: 'nasheed' }, 'Nasheed'));
    kindSel.value = row.kind;
    const sel = surahSelect(row.surah);
    const titleInp = h('input', { class: 'input', value: row.title });
    const artistInp = h('input', { class: 'input', value: row.artist });
    const surahField = h('div', { class: 'field' }, h('label', {}, 'Sourate'), sel);
    const titleField = h('div', { class: 'field' }, h('label', {}, 'Titre'), titleInp);
    const sync = () => {
      const q = kindSel.value === 'quran';
      surahField.classList.toggle('hidden', !q);
      titleField.classList.toggle('hidden', q && !!+sel.value);
    };
    kindSel.addEventListener('change', sync); sel.addEventListener('change', sync); sync();
    const save = h('button', { class: 'btn primary block' }, icon('check'), 'Enregistrer');
    save.addEventListener('click', async () => {
      const q = kindSel.value === 'quran';
      const s = q ? (+sel.value || null) : null;
      const patch = { kind: kindSel.value, surah: s, title: s ? surahName(s) : (titleInp.value.trim() || row.title), artist: artistInp.value.trim() || row.artist };
      save.disabled = true;
      try {
        const { error } = await sb.from('audio_tracks').update(patch).eq('id', row.id);
        if (error) throw error;
        await loadRows(true);
        toast('Modifié ✓');
        close();
      } catch (e) { errToast(e); save.disabled = false; }
    });
    return [h('h2', {}, 'Modifier'), h('p', { class: 'muted small', style: { marginTop: '-8px' } }, row.key.split('/').pop()),
      h('div', { class: 'field' }, h('label', {}, 'Type'), kindSel), surahField, titleField,
      h('div', { class: 'field' }, h('label', {}, 'Récitateur / artiste'), artistInp), save];
  });
}
async function deleteRow(t) {
  if (!(await confirmBox('Supprimer ?', `« ${t.title} » sera supprimé pour toute la famille.`, 'Supprimer'))) return;
  try {
    const { error } = await sb.from('audio_tracks').delete().eq('id', t.id);
    if (error) throw error;
    await removeKeys([t.key]).catch(() => {});
    A.removeDownload(t.ref);
    await loadRows(true);
    toast('Supprimé');
  } catch (e) { errToast(e); }
}

// ======================================================================
// Pages
// ======================================================================
export function listenView(p = []) {
  const [sec, id] = p;
  let view;
  if (sec === 'recherche') view = searchView();
  else if (sec === 'biblio') view = libraryView();
  else if (sec === 'r' && id) view = reciterView(id);
  else if (sec === 'p' && id) view = playlistView(id);
  else if (sec === 'favoris') view = likesView();
  else if (sec === 'hors-ligne') view = offlineView();
  else if (sec === 'anasheed') view = anasheedView();
  else if (sec === 'cat' && id) view = categoryView(id);
  else if (sec === 'recitateurs') view = recitersView();
  else view = homeView();
  view.classList.add('sp');
  const tab = sec === 'recherche' || sec === 'cat' || sec === 'recitateurs' ? 'recherche' : sec === 'biblio' || sec === 'p' || sec === 'favoris' || sec === 'hors-ligne' ? 'biblio' : sec ? null : 'accueil';
  spNav?.querySelectorAll('a').forEach((a) => a.classList.toggle('active', a.dataset.tab === (tab || lastTab)));
  if (tab) lastTab = tab;
  A.loadLikes().catch(() => {});
  return view;
}
let lastTab = 'accueil';

function hello() {
  const hr = new Date().getHours();
  return hr < 5 ? 'Bonne nuit' : hr < 12 ? 'Bonjour' : hr < 18 ? 'Bon après-midi' : 'Bonsoir';
}
// petit bouton discret pour revenir au reste de Blourr
const exitBtn = () => h('a', { class: 'sp-exit', href: '#/cine', 'aria-label': 'Revenir au Ciné' }, icon('back'), h('span', {}, 'Ciné'));

function homeView() {
  const root = h('div', { class: 'view sp-home' });
  let filter = 'all';
  const chips = h('div', { class: 'sp-chips' });
  const body = h('div');
  root.append(h('div', { class: 'sp-homehead' }, exitBtn(), chips,
    state.isAdmin ? h('button', { class: 'sp-ib', 'aria-label': 'Ajouter des fichiers', onclick: () => uploadSheet() }, icon('upload')) : null), body);

  const draw = () => {
    chips.replaceChildren([['all', 'Tout'], ['quran', 'Coran'], ['nasheed', 'Anasheed']].map(([k, l]) =>
      h('button', { class: 'sp-chip' + (filter === k ? ' on' : ''), onclick: () => { filter = k; draw(); } }, l)));
    const recs = recents().filter((c) => filter === 'all' || (filter === 'quran' ? c.kind !== 'nasheed' : c.kind === 'nasheed'));
    // raccourcis (grille 2 colonnes) : titres likés, puis récents, complétés par les récitateurs
    const sc = [];
    if (filter !== 'nasheed') sc.push({ type: 'likes', title: 'Titres likés', href: '#/ecoute/favoris' });
    for (const c of recs) if (sc.length < 8 && !sc.some((x) => x.href === c.href)) sc.push(c);
    if (filter !== 'nasheed') for (const r of reciters()) if (sc.length < 8 && !sc.some((x) => x.href === '#/ecoute/r/' + r.id)) sc.push({ type: 'reciter', ...r, title: r.name, href: '#/ecoute/r/' + r.id });
    if (filter !== 'quran' && sc.length < 8 && !sc.some((x) => x.type === 'anasheed')) sc.push({ type: 'anasheed', title: 'Anasheed', href: '#/ecoute/anasheed', kind: 'nasheed' });
    if (sc.length % 2) sc.push({ type: 'offline', title: 'Téléchargés', href: '#/ecoute/hors-ligne' });

    const shelves = [];
    if (filter !== 'nasheed') {
      shelves.push(shelf('Tes récitateurs', reciters().map((r) => card({ type: 'reciter', ...r, title: r.name, sub: 'Récitateur', href: '#/ecoute/r/' + r.id }, true)), '#/ecoute/recitateurs'));
      shelves.push(shelf('Sourates à écouter', POPULAR.slice(0, 8).map((n) => {
        const t = surahTrack(n);
        return surahCard(t);
      })));
    }
    const n = nasheeds();
    if (filter !== 'quran') {
      shelves.push(n.length ? shelf('Anasheed', n.slice(0, 12).map((t, i) => trackCard(t, () => playFrom({ type: 'anasheed', title: 'Anasheed', href: '#/ecoute/anasheed', kind: 'nasheed' }, n, i))), '#/ecoute/anasheed')
        : h('section', { class: 'sp-shelf' }, h('h2', {}, 'Anasheed'), h('p', { class: 'sp-note' }, state.isAdmin ? 'Aucun nasheed pour l\'instant : envoie tes MP3 avec le bouton ⬆ en haut.' : 'Aucun nasheed pour l\'instant.')));
    }
    if (recs.length > 2) shelves.push(shelf('Récemment écoutés', recs.slice(0, 10).map((c) => card(c, c.type === 'reciter'))));
    if (filter !== 'nasheed') shelves.push(h('section', { class: 'sp-shelf' }, h('h2', {}, 'Explorer'),
      h('a', { class: 'sp-banner', href: '#/ecoute/recitateurs' }, h('div', {}, h('b', {}, 'Plus de 200 récitateurs'), h('span', {}, 'Mishary, Sudais, Minshawi, Abdul Basit…')), icon('next'))));

    body.replaceChildren(
      h('h1', { class: 'sp-hello' }, hello()),
      h('div', { class: 'sp-shortcuts' }, sc.map((c) => h('a', { class: 'sp-sc', href: c.href }, ctxCover(c, 'sc'), h('b', {}, c.title)))),
      shelves);
  };
  draw();
  const offs = [onRows(draw), onPlaylists(draw), live(root)];
  loadRows().catch(() => {});
  loadPlaylists().catch(() => {});
  root.cleanup = () => offs.forEach((f) => f());
  return root;
}
function shelf(title, cards, more) {
  return h('section', { class: 'sp-shelf' },
    h('div', { class: 'sp-shelf-h' }, h('h2', {}, title), more ? h('a', { href: more }, 'Tout afficher') : null),
    h('div', { class: 'sp-hs' }, cards));
}
function card(c, round = false) {
  return h('a', { class: 'sp-card' + (round ? ' round' : ''), href: c.href }, ctxCover(c, 'card'),
    h('b', {}, c.title), h('span', {}, c.sub || (c.type === 'reciter' ? 'Récitateur' : c.type === 'playlist' ? 'Playlist' : '')));
}
function surahCard(t) {
  return h('button', { class: 'sp-card', onclick: () => playFrom({ type: 'surah', surah: t.surah, title: t.title, sub: t.artist, href: '#/ecoute/r/' + reciterIdOf(t) }, [t]) },
    h('div', { class: 'sp-surah card', style: { background: grad(t.title) } }, h('span', { class: 'ar' }, t.ar), h('i', {}, t.surah)),
    h('b', {}, t.title), h('span', {}, t.artist));
}
function trackCard(t, play) {
  return h('button', { class: 'sp-card', onclick: play }, cover(t, 'card'), h('b', {}, t.title), h('span', {}, t.artist));
}

// ---------- Rechercher ----------
const CATS = [
  { id: 'coran', title: 'Coran', color: '#0f766e', icon: 'book' },
  { id: 'anasheed', title: 'Anasheed', color: '#7c3aed', icon: 'headphones' },
  { id: 'courtes', title: 'Sourates courtes', color: '#b45309', icon: 'sparkle' },
  { id: 'vendredi', title: 'Vendredi', color: '#1d4ed8', icon: 'star' },
  { id: 'nuit', title: 'Avant de dormir', color: '#312e81', icon: 'moon' },
  { id: 'matin', title: 'Le matin', color: '#c2410c', icon: 'bulb' },
  { id: 'recitateurs', title: 'Récitateurs', color: '#be123c', icon: 'users' },
  { id: 'telecharges', title: 'Téléchargés', color: '#047857', icon: 'download' },
];
const CAT_SURAHS = { courtes: [...Array(37).keys()].map((i) => 78 + i), vendredi: [18, 62, 87, 88, 32, 76], nuit: [67, 32, 2, 112, 113, 114, 56, 36], matin: [1, 36, 55, 56, 112, 113, 114] };
const CAT_DESC = { courtes: 'Juz ʿAmma, de An-Naba à An-Nas', vendredi: 'Al-Kahf et les sourates du vendredi', nuit: 'Al-Mulk, As-Sajda, Al-Baqara, les trois Qul', matin: 'Pour bien commencer la journée' };

function searchView() {
  const root = h('div', { class: 'view sp-search' });
  const inp = h('input', { class: 'sp-input', type: 'search', placeholder: 'Sourate, récitateur, nasheed…', autocomplete: 'off' });
  const res = h('div');
  const browse = h('div', { class: 'sp-browse' }, CATS.map((c) => h('a', { class: 'sp-cat', href: c.id === 'recitateurs' ? '#/ecoute/recitateurs' : c.id === 'telecharges' ? '#/ecoute/hors-ligne' : c.id === 'anasheed' ? '#/ecoute/anasheed' : '#/ecoute/cat/' + c.id, style: { background: c.color } },
    h('b', {}, c.title), h('span', { class: 'sp-cat-ic' }, icon(c.icon)))));
  root.append(h('div', { class: 'sp-head' }, exitBtn(), h('h1', {}, 'Rechercher')),
    h('label', { class: 'sp-searchbox' }, icon('search'), inp), res,
    h('div', { class: 'sp-browse-wrap' }, h('h2', { class: 'sp-h2' }, 'Parcourir tout'), browse));
  let mq = [];
  mqReciters().then((l) => { mq = l; if (inp.value) run(); }).catch(() => {});
  loadRows().catch(() => {});
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9؀-ۿ]/g, '');
  const run = () => {
    const q = norm(inp.value);
    browse.parentElement.classList.toggle('hidden', !!q);
    if (!q) { res.replaceChildren(); return; }
    const surahs = SURAHS.map((_, i) => i + 1).filter((n) => String(n) === q || norm(surahName(n)).includes(q) || norm(surahAr(n)).includes(q)).slice(0, 8).map(surahTrack);
    const recs = [...reciters(), ...mq.filter((m) => !reciters().some((r) => r.mq === m.mq)).map((m) => ({ ...m, id: 'mq-' + m.mq }))]
      .filter((r) => norm(r.name).includes(q) || norm(r.ar).includes(q)).slice(0, 6);
    const nash = [...nasheeds(), ...(rows || []).filter((x) => x.kind === 'quran' && !x.surah).map(rowTrack)].filter((t) => norm(t.title).includes(q) || norm(t.artist).includes(q)).slice(0, 8);
    res.replaceChildren(!surahs.length && !recs.length && !nash.length ? h('p', { class: 'sp-note' }, 'Aucun résultat pour « ' + inp.value + ' »') : [
      recs.length ? h('div', { class: 'sp-list' }, recs.map((r) => h('a', { class: 'sp-row', href: '#/ecoute/r/' + r.id }, reciterCover(r, 'row'),
        h('div', { class: 'sp-txt' }, h('div', { class: 'sp-t' }, r.name), h('div', { class: 'sp-s' }, 'Récitateur'))))) : null,
      surahs.length ? [h('h2', { class: 'sp-h2' }, 'Sourates'), listBlock(surahs, { type: 'cat', title: 'Recherche', href: '#/ecoute/recherche' })] : null,
      nash.length ? [h('h2', { class: 'sp-h2' }, 'Titres'), listBlock(nash, { type: 'anasheed', title: 'Anasheed', href: '#/ecoute/anasheed', kind: 'nasheed' })] : null,
    ]);
  };
  inp.addEventListener('input', run);
  const off = live(root);
  root.cleanup = off;
  return root;
}

// en-tête « collection » (playlist, titres likés, catégorie) avec dégradé
function collectionHead({ coverEl, title, sub, color, small }) {
  const el = h('div', { class: 'sp-coll' },
    h('div', { class: 'sp-coll-art' }, coverEl),
    h('h1', { class: small ? 'small' : '' }, title),
    sub ? h('div', { class: 'sp-coll-sub' }, sub) : null);
  el.style.setProperty('--c', color || '#3a3a3a');
  return el;
}
function actionRow(getTracks, ctx, isMine, extra = []) {
  return h('div', { class: 'sp-actions' }, extra,
    h('span', { class: 'grow' }),
    h('button', { class: 'sp-ib sp-shuf' + (A.player.shuffle ? ' on' : ''), 'aria-label': 'Aléatoire', onclick: (e) => { A.setShuffle(!A.player.shuffle); e.currentTarget.classList.toggle('on', A.player.shuffle); } }, icon('shuffle')),
    bigPlay(getTracks, ctx, isMine));
}
const fromCtx = (href) => () => !!A.current() && recents()[0]?.href === href;
function backBar(title) {
  const bar = h('div', { class: 'sp-backbar' },
    h('button', { class: 'sp-ib', 'aria-label': 'Retour', onclick: () => (history.length > 1 ? history.back() : go('#/ecoute')) }, icon('back')),
    h('b', {}, title || ''));
  return bar;
}
// la barre du haut prend la couleur de la page quand on défile
function stickyTitle(root, bar, color) {
  const onScroll = () => {
    const y = window.scrollY;
    bar.classList.toggle('solid', y > 220);
    bar.style.setProperty('--c', color || '#2a2a2a');
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  return () => window.removeEventListener('scroll', onScroll);
}

function categoryView(id) {
  const c = CATS.find((x) => x.id === id) || CATS[0];
  const root = h('div', { class: 'view' });
  const body = h('div', {}, loading());
  const bar = backBar(c.title);
  root.append(bar, body);
  const href = '#/ecoute/cat/' + id;
  const ctx = { type: 'cat', id, title: c.title, color: c.color, icon: c.icon, href, sub: 'Sélection' };
  const draw = () => {
    if (id === 'coran') {
      body.replaceChildren(collectionHead({ coverEl: h('div', { class: 'sp-pcover big', style: { background: c.color } }, icon('book')), title: 'Coran', color: c.color, sub: 'Les 114 sourates · ' + reciters().length + ' récitateurs suivis' }),
        h('h2', { class: 'sp-h2' }, 'Récitateurs'), h('div', { class: 'sp-grid' }, reciters().map((r) => card({ type: 'reciter', ...r, title: r.name, href: '#/ecoute/r/' + r.id }, true))),
        h('h2', { class: 'sp-h2' }, 'Toutes les sourates'), listBlock(allSurahs().map(surahTrack), ctx));
      return;
    }
    const tracks = (CAT_SURAHS[id] || []).map(surahTrack);
    body.replaceChildren(collectionHead({ coverEl: h('div', { class: 'sp-pcover big', style: { background: c.color } }, icon(c.icon)), title: c.title, color: c.color, sub: (CAT_DESC[id] || '') + ' · ' + tracks.length + ' sourates' }),
      actionRow(async () => tracks, ctx, fromCtx(href)), listBlock(tracks, ctx));
  };
  loadRows().then(draw).catch(draw);
  const offs = [live(root), stickyTitle(root, bar, c.color)];
  root.cleanup = () => offs.forEach((f) => f());
  return root;
}

function recitersView() {
  const root = h('div', { class: 'view' });
  const inp = h('input', { class: 'sp-input', type: 'search', placeholder: 'Chercher un récitateur' });
  const box = h('div', {}, loading());
  root.append(backBar('Récitateurs'), h('div', { class: 'sp-pagehead' }, h('h1', {}, 'Récitateurs'), h('p', { class: 'sp-note' }, 'Plus de 200 récitateurs, fournis par mp3quran.net. Touche « Suivre » sur leur page pour les garder dans ta bibliothèque.')),
    h('label', { class: 'sp-searchbox' }, icon('search'), inp), box);
  mqReciters().then((list) => {
    const render = () => {
      const q = inp.value.trim().toLowerCase();
      const f = q ? list.filter((r) => r.name.toLowerCase().includes(q)) : list;
      box.replaceChildren(h('div', { class: 'sp-list' }, f.slice(0, 300).map((r) => h('a', { class: 'sp-row', href: '#/ecoute/r/mq-' + r.mq },
        reciterCover(r, 'row'), h('div', { class: 'sp-txt' }, h('div', { class: 'sp-t' }, r.name), h('div', { class: 'sp-s' }, `${r.total} sourates · ${r.riwaya.replace(/ - .*/, '').replace(/^Rewayat /, '')}`))))));
    };
    inp.addEventListener('input', render);
    render();
  }).catch((e) => box.replaceChildren(h('p', { class: 'sp-note' }, e.message)));
  return root;
}

// ---------- Page récitateur (façon page artiste) ----------
function reciterView(id) {
  const root = h('div', { class: 'view sp-artist' });
  const bar = backBar('');
  const body = h('div', {}, loading());
  root.append(bar, body);
  const offs = [live(root)];
  (async () => {
    const r = await findReciter(id);
    if (!r) { body.replaceChildren(h('p', { class: 'sp-note' }, 'Récitateur introuvable.')); return; }
    bar.querySelector('b').textContent = r.name;
    const [c1] = A.colorsFor(r.name);
    offs.push(stickyTitle(root, bar, c1));
    const href = '#/ecoute/r/' + r.id;
    const ctx = { type: 'reciter', id: r.id, title: r.name, ar: r.ar, name: r.name, href, kind: 'quran' };
    const draw = async () => {
      const tracks = await reciterTracks(r);
      const follows = () => mine().some((m) => m.mq === r.mq);
      const canFollow = r.mq && !BUILTIN.some((b) => b.mq === r.mq);
      const followBtn = canFollow ? h('button', { class: 'sp-outline', onclick: () => {
        const l = mine();
        if (follows()) saveMine(l.filter((m) => m.mq !== r.mq)); else saveMine([...l, { mq: r.mq, name: r.name, server: r.server, list: r.list, ar: r.ar }]);
        followBtn.textContent = follows() ? 'Abonné' : 'Suivre';
        toast(follows() ? 'Ajouté à ta bibliothèque' : 'Retiré de ta bibliothèque');
      } }, follows() ? 'Abonné' : 'Suivre') : null;
      const pop = POPULAR.map((n) => tracks.find((t) => t.surah === n && t.title === surahName(n))).filter(Boolean).slice(0, 5);
      const search = h('input', { class: 'sp-input', type: 'search', placeholder: 'Chercher une sourate' });
      const all = h('div');
      const renderAll = () => {
        const q = search.value.trim().toLowerCase();
        const f = q ? tracks.filter((t) => String(t.surah) === q || t.title.toLowerCase().includes(q) || (t.ar || '').includes(q)) : tracks;
        all.replaceChildren(f.length ? listBlock(f, ctx, { queue: tracks }) : h('p', { class: 'sp-note' }, q ? 'Aucune sourate trouvée.' : ''));
      };
      search.addEventListener('input', renderAll);
      body.replaceChildren(
        h('div', { class: 'sp-ahero', style: { background: grad(r.name) } },
          r.ar ? h('div', { class: 'ar sp-ahero-ar' }, r.ar) : null,
          h('div', { class: 'sp-ahero-t' }, r.top ? h('span', { class: 'sp-badge' }, '★ Top ' + r.top) : null, h('h1', {}, r.name))),
        h('div', { class: 'sp-ameta' }, tracks.length + (tracks.length > 1 ? ' sourates' : ' sourate') + (r.riwaya ? ' · ' + r.riwaya.replace(/ - .*/, '').replace(/^Rewayat /, '') : r.server ? ' · Hafs ʿan ʿĀṣim' : ' · tes fichiers')),
        tracks.length ? actionRow(async () => tracks, ctx, fromCtx(href), [followBtn,
          state.isAdmin && !r.server ? h('button', { class: 'sp-ib', 'aria-label': 'Ajouter des fichiers', onclick: () => uploadSheet({ kind: 'quran', artist: r.artist || r.name }) }, icon('upload')) : null]) : h('div', { class: 'sp-actions' }, followBtn),
        tracks.length ? [
          pop.length >= 3 && tracks.length > 8 ? [h('h2', { class: 'sp-h2' }, 'Populaires'), listBlock(pop, ctx, { queue: tracks })] : null,
          h('h2', { class: 'sp-h2' }, 'Toutes les sourates'),
          tracks.length > 10 ? h('label', { class: 'sp-searchbox slim' }, icon('search'), search) : null,
          all,
        ] : emptyReciter(r));
      renderAll();
    };
    await draw();
    if (!r.server) offs.push(onRows(() => draw()));
  })().catch((e) => body.replaceChildren(h('p', { class: 'sp-note' }, e.message)));
  root.cleanup = () => offs.forEach((f) => f());
  return root;
}
function emptyReciter(r) {
  return h('div', { class: 'sp-empty' },
    h('h3', {}, 'Pas encore de sourates'),
    h('p', {}, state.isAdmin ? `Envoie les MP3 de ${r.name} : le numéro de sourate est lu dans le nom du fichier (« 018 Al-Kahf.mp3 »).` : 'Les sourates arrivent bientôt, in shā’ Allāh.'),
    state.isAdmin ? h('button', { class: 'sp-pill', onclick: () => uploadSheet({ kind: 'quran', artist: r.artist || r.name }) }, 'Ajouter des fichiers') : null);
}

// ---------- Bibliothèque ----------
function libraryView() {
  const root = h('div', { class: 'view sp-lib' });
  let filter = 'all';
  const chips = h('div', { class: 'sp-chips' });
  const list = h('div', { class: 'sp-list' });
  root.append(h('div', { class: 'sp-head' }, exitBtn(), h('h1', {}, 'Bibliothèque'),
    h('button', { class: 'sp-ib', 'aria-label': 'Nouvelle playlist', onclick: newPlaylist }, icon('plus'))), chips, list);
  const draw = () => {
    chips.replaceChildren([['all', 'Tout'], ['pl', 'Playlists'], ['rec', 'Récitateurs'], ['dl', 'Téléchargés']].map(([k, l]) =>
      h('button', { class: 'sp-chip' + (filter === k ? ' on' : ''), onclick: () => { filter = filter === k ? 'all' : k; draw(); } }, l)));
    const items = [];
    const likes = A.likedTracks().length; const off = A.offlineList().length;
    if (filter === 'all' || filter === 'pl') items.push(libRow({ type: 'likes' }, 'Titres likés', `Playlist · ${likes} titre${likes > 1 ? 's' : ''}`, '#/ecoute/favoris', true));
    if (filter === 'all' || filter === 'dl') items.push(libRow({ type: 'offline' }, 'Téléchargés', `${off} titre${off > 1 ? 's' : ''} · ${bytes(A.offlineSize())}`, '#/ecoute/hors-ligne', true));
    if (filter === 'all' || filter === 'pl') for (const p of playlists || []) items.push(libRow({ type: 'playlist', id: p.id }, p.name, `Playlist · ${(p.tracks || []).length} titres`, '#/ecoute/p/' + p.id));
    if (filter === 'all' || filter === 'rec') for (const r of reciters()) items.push(libRow({ type: 'reciter', ...r }, r.name, 'Récitateur', '#/ecoute/r/' + r.id, false, true));
    if ((filter === 'all') && nasheeds().length) items.push(libRow({ type: 'anasheed' }, 'Anasheed', `${nasheeds().length} titres`, '#/ecoute/anasheed'));
    list.replaceChildren(items, (filter === 'all' || filter === 'pl') && !(playlists || []).length
      ? h('button', { class: 'sp-row', onclick: newPlaylist }, h('div', { class: 'sp-pcover row add' }, icon('plus')), h('div', { class: 'sp-txt' }, h('div', { class: 'sp-t' }, 'Créer une playlist'), h('div', { class: 'sp-s' }, 'Range tes sourates et anasheed préférés'))) : null);
  };
  draw();
  const offs = [onPlaylists(draw), onRows(draw), A.on('likes', draw), A.on('offline', draw)];
  loadPlaylists().catch((e) => errToast(e)); loadRows().catch(() => {}); A.loadLikes().catch(() => {});
  root.cleanup = () => offs.forEach((f) => f());
  return root;
}
function libRow(c, title, sub, href, pin = false, round = false) {
  return h('a', { class: 'sp-row', href }, ctxCover({ ...c, title }, 'row' + (round ? ' round' : '')),
    h('div', { class: 'sp-txt' }, h('div', { class: 'sp-t' }, title), h('div', { class: 'sp-s' }, pin ? h('span', { class: 'sp-pin' }, icon('pin')) : null, sub)));
}
async function newPlaylist() {
  const name = await promptBox('Nouvelle playlist', { placeholder: 'Ma playlist n°' + (((playlists || []).length) + 1), ok: 'Créer' });
  if (!name) return;
  try { const p = await createPlaylist(name); go('#/ecoute/p/' + p.id); } catch (e) { errToast(e); }
}

function likesView() {
  const root = h('div', { class: 'view' });
  const bar = backBar('Titres likés');
  const body = h('div', {}, loading());
  root.append(bar, body);
  const href = '#/ecoute/favoris';
  const ctx = { type: 'likes', title: 'Titres likés', href };
  const draw = () => {
    const t = A.likedTracks();
    body.replaceChildren(collectionHead({ coverEl: ctxCover({ type: 'likes' }, 'big'), title: 'Titres likés', color: '#4f3bb5', sub: `${state.profile?.display_name || ''} · ${t.length} titre${t.length > 1 ? 's' : ''}` }),
      t.length ? [actionRow(async () => A.likedTracks(), ctx, fromCtx(href), [dlAllBtn(() => A.likedTracks())]), listBlock(t, ctx)]
        : h('div', { class: 'sp-empty' }, h('h3', {}, 'Les titres que tu likes apparaîtront ici'), h('p', {}, 'Touche ♡ à côté d\'une sourate ou d\'un nasheed.')));
  };
  A.loadLikes(true).then(draw).catch((e) => body.replaceChildren(h('p', { class: 'sp-note' }, e.message)));
  const offs = [live(root), stickyTitle(root, bar, '#4f3bb5')];
  root.cleanup = () => offs.forEach((f) => f());
  return root;
}
function dlAllBtn(get) {
  if (!A.offlineSupported()) return null;
  return h('button', { class: 'sp-ib', 'aria-label': 'Tout télécharger', onclick: async () => {
    const t = get().filter((x) => !A.offlineState(x.ref));
    if (!t.length) { toast('Tout est déjà téléchargé'); return; }
    if (!(await confirmBox('Tout télécharger ?', `${t.length} titre${t.length > 1 ? 's' : ''} seront gardés sur l'appareil pour une écoute sans réseau.`, 'Télécharger', false))) return;
    let ok = 0;
    for (const x of t) { try { await A.download(x); ok++; } catch { /* on continue */ } }
    toast(`${ok}/${t.length} téléchargé${ok > 1 ? 's' : ''}`);
  } }, icon('download'));
}

function offlineView() {
  const root = h('div', { class: 'view' });
  const bar = backBar('Téléchargés');
  const body = h('div');
  root.append(bar, body);
  const href = '#/ecoute/hors-ligne';
  const ctx = { type: 'offline', title: 'Téléchargés', href };
  const draw = () => {
    const t = A.offlineList();
    body.replaceChildren(collectionHead({ coverEl: ctxCover({ type: 'offline' }, 'big'), title: 'Téléchargés', color: '#047857', sub: `${t.length} titre${t.length > 1 ? 's' : ''} sur cet appareil · ${bytes(A.offlineSize())}` }),
      t.length ? [actionRow(async () => A.offlineList(), ctx, fromCtx(href)), listBlock(t, ctx)]
        : h('div', { class: 'sp-empty' }, h('h3', {}, 'Rien sur l\'appareil'), h('p', {}, A.offlineSupported() ? 'Dans le menu ⋯ d\'un titre, choisis « Télécharger » pour l\'écouter sans réseau.' : 'Ce navigateur ne permet pas l\'écoute hors connexion.')));
  };
  draw();
  const offs = [A.on('offline', draw), live(root), stickyTitle(root, bar, '#047857')];
  root.cleanup = () => offs.forEach((f) => f());
  return root;
}

function anasheedView() {
  const root = h('div', { class: 'view' });
  const bar = backBar('Anasheed');
  const body = h('div', {}, loading());
  root.append(bar, body);
  const href = '#/ecoute/anasheed';
  const ctx = { type: 'anasheed', title: 'Anasheed', href, kind: 'nasheed' };
  let pick = null;
  const draw = () => {
    const t = nasheeds();
    const artists = [...new Set(t.map((x) => x.artist))];
    const f = pick ? t.filter((x) => x.artist === pick) : t;
    body.replaceChildren(collectionHead({ coverEl: ctxCover({ type: 'anasheed' }, 'big'), title: 'Anasheed', color: '#6d28d9', sub: `${t.length} titre${t.length > 1 ? 's' : ''}` + (artists.length ? ' · ' + artists.slice(0, 3).join(', ') : '') }),
      t.length ? [
        actionRow(async () => f, ctx, fromCtx(href), [state.isAdmin ? h('button', { class: 'sp-ib', 'aria-label': 'Ajouter', onclick: () => uploadSheet({ kind: 'nasheed' }) }, icon('upload')) : null, dlAllBtn(() => f)]),
        artists.length > 1 ? h('div', { class: 'sp-chips pad' }, [null, ...artists].map((a) => h('button', { class: 'sp-chip' + (pick === a ? ' on' : ''), onclick: () => { pick = a; draw(); } }, a || 'Tous'))) : null,
        listBlock(f, ctx)]
        : h('div', { class: 'sp-empty' }, h('h3', {}, 'Aucun nasheed pour l\'instant'), h('p', {}, state.isAdmin ? 'Envoie tes MP3 : ils apparaîtront ici.' : 'Rien pour l\'instant.'),
          state.isAdmin ? h('button', { class: 'sp-pill', onclick: () => uploadSheet({ kind: 'nasheed' }) }, 'Ajouter des fichiers') : null));
  };
  loadRows().then(draw).catch((e) => body.replaceChildren(h('p', { class: 'sp-note' }, e.message)));
  const offs = [onRows(draw), live(root), stickyTitle(root, bar, '#6d28d9')];
  root.cleanup = () => offs.forEach((f) => f());
  return root;
}

function playlistView(id) {
  const root = h('div', { class: 'view' });
  const bar = backBar('');
  const body = h('div', {}, loading());
  root.append(bar, body);
  const href = '#/ecoute/p/' + id;
  const offs = [live(root)];
  const draw = () => {
    const p = (playlists || []).find((x) => x.id === id);
    if (!p) { body.replaceChildren(h('p', { class: 'sp-note' }, 'Playlist introuvable.')); return; }
    bar.querySelector('b').textContent = p.name;
    const t = p.tracks || [];
    const color = t[0] ? A.colorsFor(t[0].artist || t[0].title)[0] : '#3a3a3a';
    const ctx = { type: 'playlist', id, title: p.name, href, sub: 'Playlist' };
    const more = h('button', { class: 'sp-ib', 'aria-label': 'Options', onclick: () => sheet((close) => [
      h('h2', {}, p.name),
      h('button', { class: 'list-btn', onclick: async () => { close(); const n = await promptBox('Renommer', { value: p.name, ok: 'Renommer' }); if (n) savePlaylist(p, { name: n }).catch(errToast); } }, icon('edit'), 'Renommer'),
      h('button', { class: 'list-btn danger', onclick: async () => {
        close();
        if (!(await confirmBox('Supprimer la playlist ?', `« ${p.name} » sera supprimée.`, 'Supprimer'))) return;
        const { error } = await sb.from('audio_playlists').delete().eq('id', p.id);
        if (error) { errToast(error); return; }
        await loadPlaylists(true); go('#/ecoute/biblio', true);
      } }, icon('trash'), 'Supprimer la playlist')]) }, icon('more'));
    body.replaceChildren(collectionHead({ coverEl: playlistCover(p, 'big'), title: p.name, color, sub: `${state.profile?.display_name || ''} · ${t.length} titre${t.length > 1 ? 's' : ''}` }),
      actionRow(async () => p.tracks || [], ctx, fromCtx(href), [dlAllBtn(() => p.tracks || []), more]),
      t.length ? listBlock(t, ctx, { plist: p }) : h('div', { class: 'sp-empty' }, h('h3', {}, 'Ajoutons des titres'), h('p', {}, 'Dans le menu ⋯ d\'une sourate ou d\'un nasheed, choisis « Ajouter à une playlist ».'),
        h('a', { class: 'sp-pill', href: '#/ecoute/recherche' }, 'Chercher des titres')));
  };
  loadPlaylists().then(draw).catch((e) => body.replaceChildren(h('p', { class: 'sp-note' }, e.message)));
  offs.push(onPlaylists(draw));
  offs.push(stickyTitle(root, bar, '#3a3a3a'));
  root.cleanup = () => offs.forEach((f) => f());
  return root;
}

// ======================================================================
// Envoi de fichiers (admin)
// ======================================================================
function surahFromName(name) {
  const base = name.replace(/\.[a-z0-9]+$/i, '');
  const m = /(^|[^0-9])(\d{1,3})([^0-9]|$)/.exec(base);
  if (m && +m[2] >= 1 && +m[2] <= 114) return +m[2];
  const norm = (s) => s.toLowerCase().replace(/[^a-z]/g, '').replace(/^(al|an|at|ad|ar|as|ash|az)/, '');
  const b = norm(base);
  if (!b) return null;
  const i = SURAHS.findIndex(([lat]) => { const n = norm(lat); return n.length > 2 && b.includes(n); });
  return i >= 0 ? i + 1 : null;
}
function surahSelect(value) {
  const sel = h('select', { class: 'select sm' }, h('option', { value: '' }, '— Choisir la sourate —'),
    SURAHS.map(([lat, ar], i) => h('option', { value: String(i + 1) }, `${i + 1}. ${lat} · ${ar}`)));
  sel.value = value ? String(value) : '';
  return sel;
}
function durationOf(file) {
  return new Promise((res) => {
    const a = new Audio(); const u = URL.createObjectURL(file);
    let done = false;
    const fin = (v) => { if (done) return; done = true; URL.revokeObjectURL(u); res(v); };
    a.preload = 'metadata';
    a.onloadedmetadata = () => fin(isFinite(a.duration) ? a.duration : null);
    a.onerror = () => fin(null);
    setTimeout(() => fin(null), 8000);
    a.src = u;
  });
}
export const openUpload = (opts) => uploadSheet(opts);
function uploadSheet({ kind = 'quran', artist, files: preset } = {}) {
  sheet((close) => {
    const kindSel = h('select', { class: 'select' }, h('option', { value: 'quran' }, 'Coran'), h('option', { value: 'nasheed' }, 'Nasheed'));
    kindSel.value = kind;
    const artistInp = h('input', { class: 'input', value: artist || (kind === 'quran' ? OMAR : ''), placeholder: kind === 'quran' ? 'Récitateur' : 'Munshid (artiste)' });
    kindSel.addEventListener('change', () => {
      artistInp.placeholder = kindSel.value === 'quran' ? 'Récitateur' : 'Munshid (artiste)';
      if (kindSel.value === 'quran' && !artistInp.value) artistInp.value = OMAR;
      if (kindSel.value === 'nasheed' && artistInp.value === OMAR) artistInp.value = '';
      preview();
    });
    const files = h('input', { type: 'file', accept: 'audio/*,video/mp4,video/quicktime,.mp3,.m4a,.aac,.ogg,.opus,.wav,.flac,.mp4,.m4v,.mov', multiple: true, class: 'hidden' });
    const pickBtn = h('button', { class: 'btn block', onclick: () => files.click() }, icon('file'), 'Choisir des fichiers audio ou vidéo');
    const step = h('div', { class: 'small muted hidden', style: { margin: '8px 0 4px' } });
    const list = h('div', { class: 'ec-up-list' });
    const bar = h('div', { class: 'bar hidden' }, h('i'));
    const send = h('button', { class: 'btn primary block', disabled: true }, icon('upload'), h('span', {}, 'Envoyer'));
    let picked = []; // [{ file, surah, title }]
    const baseName = (n) => n.replace(/\.[a-z0-9]+$/i, '').replace(/[_]+/g, ' ').trim();
    function preview() {
      const q = kindSel.value === 'quran';
      list.replaceChildren(picked.map((it) => {
        const titleInp = h('input', { class: 'input sm', value: it.title, placeholder: 'Titre' });
        titleInp.addEventListener('input', () => { it.title = titleInp.value; });
        const sel = surahSelect(it.surah);
        const row = h('div', { class: 'ec-up' + (q && !it.surah ? ' warn' : '') },
          h('div', { class: 'ec-up-top' }, h('span', { class: 'grow' }, it.file.name), isVideoFile(it.file) ? h('span', { class: 'small ec-vid' }, 'vidéo → MP3') : null, h('span', { class: 'small muted' }, bytes(it.file.size))),
          q ? sel : null,
          !q || !it.surah ? titleInp : null);
        sel.addEventListener('change', () => { it.surah = +sel.value || null; preview(); });
        return row;
      }));
      send.disabled = !picked.length;
      send.lastChild.textContent = picked.length ? `Envoyer ${picked.length} fichier${picked.length > 1 ? 's' : ''}` : 'Envoyer';
    }
    const setFiles = (list) => { picked = [...list].map((f) => ({ file: f, surah: surahFromName(f.name), title: baseName(f.name) })); preview(); };
    files.addEventListener('change', () => setFiles(files.files));
    if (preset?.length) setTimeout(() => setFiles(preset), 0);
    send.addEventListener('click', async () => {
      const who = artistInp.value.trim();
      if (!who) { errToast(kindSel.value === 'quran' ? 'Indique le récitateur' : 'Indique l\'artiste'); return; }
      const q = kindSel.value === 'quran';
      const bad = q ? picked.filter((it) => !it.surah) : [];
      if (bad.length && !(await confirmBox('Sourate non choisie', `${bad.length} fichier(s) sans sourate : ils seront rangés à la fin, sous le titre indiqué. Tu peux choisir la sourate dans la liste au-dessus.`, 'Envoyer quand même', false))) return;
      send.disabled = true; pickBtn.disabled = true; bar.classList.remove('hidden');
      try {
        const items = []; const meta = [];
        // les vidéos sont d'abord converties en MP3, sur l'appareil
        const vids = picked.filter((it) => isVideoFile(it.file));
        for (let i = 0; i < vids.length; i++) {
          const it = vids[i];
          step.classList.remove('hidden');
          const blob = await convertToMp3(it.file, { onProgress: (p) => { step.textContent = `Conversion en MP3 ${vids.length > 1 ? `(${i + 1}/${vids.length}) ` : ''}: ${Math.round(p * 100)} %`; bar.firstChild.style.width = Math.round(p * 100) + '%'; } });
          it.file = new File([blob], mp3Name(it.file.name), { type: 'audio/mpeg' });
        }
        step.textContent = 'Envoi…';
        for (const it of picked) {
          const f = it.file;
          const key = `c/audio/${uid()}.${ext(f.name)}`;
          const s = q ? it.surah : null;
          items.push({ key, body: f, type: f.type || 'audio/mpeg' });
          meta.push({ kind: kindSel.value, artist: who, surah: s, title: s ? surahName(s) : (it.title.trim() || baseName(f.name)), key, mime: f.type || 'audio/mpeg', size: f.size, duration: await durationOf(f) });
        }
        await uploadMany(items, (p) => { bar.firstChild.style.width = Math.round(p * 100) + '%'; });
        const { error } = await sb.from('audio_tracks').insert(meta);
        if (error) { await removeKeys(items.map((i) => i.key)).catch(() => {}); throw error; }
        await loadRows(true);
        toast(`${meta.length} fichier${meta.length > 1 ? 's' : ''} ajouté${meta.length > 1 ? 's' : ''} ✓`);
        close();
      } catch (e) { errToast(e); send.disabled = false; pickBtn.disabled = false; step.classList.add('hidden'); preview(); }
    });
    return [h('h2', {}, 'Ajouter des fichiers audio'),
      h('div', { class: 'field' }, h('label', {}, 'Type'), kindSel),
      h('div', { class: 'field' }, h('label', {}, 'Récitateur / artiste'), artistInp),
      h('p', { class: 'muted small', style: { marginTop: '-4px' } }, 'Pour le Coran, le numéro de sourate est lu dans le nom du fichier (« 001.mp3 », « 18 - Al Kahf.mp3 »…). Les vidéos MP4 sont converties en MP3 avant l\'envoi.'),
      files, pickBtn, list, step, bar, h('div', { style: { height: '12px' } }), send];
  });
}

// ======================================================================
// Menu du bas de l'Écoute, mini-lecteur, lecteur plein écran
// ======================================================================
let spNav = null; let mini = null;
export function mountListen() {
  if (spNav) return;
  spNav = h('nav', { class: 'sp-nav' },
    h('a', { href: '#/ecoute', 'data-tab': 'accueil' }, icon('home'), 'Accueil'),
    h('a', { href: '#/ecoute/recherche', 'data-tab': 'recherche' }, icon('search'), 'Rechercher'),
    h('a', { href: '#/ecoute/biblio', 'data-tab': 'biblio' }, icon('library'), 'Bibliothèque'));
  document.body.append(spNav);

  const art = h('div', { class: 'mini-art' });
  const t1 = h('b'); const t2 = h('span');
  const likeBtn = h('button', { class: 'sp-ib', 'aria-label': 'Favori', onclick: (e) => { e.stopPropagation(); const t = A.current(); if (t) A.toggleLike(t).catch(errToast); } });
  const playBtn = h('button', { class: 'sp-ib', 'aria-label': 'Lecture', onclick: (e) => { e.stopPropagation(); A.toggle(); } });
  const prog = h('i');
  mini = h('div', { class: 'sp-mini hidden', onclick: () => openFull() }, art, h('div', { class: 'mini-t' }, t1, t2), likeBtn, playBtn, h('div', { class: 'mini-prog' }, prog));
  document.body.append(mini);
  const draw = () => {
    const t = A.current();
    mini.classList.toggle('hidden', !t);
    document.body.classList.toggle('has-mini', !!t);
    if (!t) return;
    mini.style.setProperty('--c', A.colorsFor(t.artist || t.title)[1]);
    art.replaceChildren(cover(t, 'mini'));
    t1.textContent = t.title; t2.textContent = t.artist || '';
    playBtn.replaceChildren(icon(A.audio.paused ? 'play' : 'pause'));
    likeBtn.replaceChildren(icon(A.isLiked(t.ref) ? 'heartf' : 'heart')); likeBtn.classList.toggle('on', A.isLiked(t.ref));
  };
  const time = () => { const d = A.audio.duration; prog.style.width = d ? (A.audio.currentTime / d * 100) + '%' : '0'; };
  A.on('track', draw); A.on('state', draw); A.on('likes', draw); A.on('time', time);
  A.on('error', (e) => errToast(e.error));
  draw();
  // vidéo du Ciné ou fiche ouverte : on cache le mini-lecteur
  new MutationObserver(() => mini.classList.toggle('under', !!document.querySelector('.player, .detail-ov'))).observe(document.body, { childList: true });
}

let full = null;
export function openFull() {
  if (full || !A.current()) return;
  const art = h('div', { class: 'np-art' });
  const title = h('h2'); const artist = h('a', { class: 'np-artist' }); const ar = h('div', { class: 'ar np-ar' });
  const like = h('button', { class: 'sp-ib np-like', onclick: () => A.toggleLike(A.current()).catch(errToast) });
  const range = h('input', { type: 'range', class: 'np-range', min: 0, max: 1000, value: 0 });
  const cur = h('span'); const dur = h('span');
  const shuf = h('button', { class: 'sp-ib', 'aria-label': 'Aléatoire', onclick: () => A.setShuffle(!A.player.shuffle) }, icon('shuffle'));
  const rep = h('button', { class: 'sp-ib', 'aria-label': 'Répéter', onclick: () => A.cycleRepeat() });
  const play = h('button', { class: 'np-play', 'aria-label': 'Lecture', onclick: () => A.toggle() });
  const dl = h('button', { class: 'sp-ib', 'aria-label': 'Télécharger', onclick: () => {
    const t = A.current(); if (!t) return;
    if (A.offlineState(t.ref) === 'done') { A.removeDownload(t.ref); toast('Retiré de l\'appareil'); } else if (!A.offlineState(t.ref)) dlTrack(t);
  } });
  const sleepBtn = h('button', { class: 'sp-ib', 'aria-label': 'Minuterie', onclick: sleepSheet }, icon('moon'));
  const src = h('b');
  let seeking = false;
  range.addEventListener('input', () => { seeking = true; const d = A.audio.duration || A.current()?.duration || 0; cur.textContent = clock(range.value / 1000 * d); range.style.setProperty('--p', (range.value / 10) + '%'); });
  range.addEventListener('change', () => { const d = A.audio.duration || 0; if (d) A.seek(range.value / 1000 * d); seeking = false; });

  const el = h('div', { class: 'np' },
    h('div', { class: 'np-top' },
      h('button', { class: 'sp-ib', 'aria-label': 'Fermer', onclick: () => closeFull() }, icon('chevdown')),
      h('div', { class: 'np-src' }, h('span', {}, 'LECTURE EN COURS'), src),
      h('button', { class: 'sp-ib', 'aria-label': 'Options', onclick: () => { const t = A.current(); if (t) trackMenu(t); } }, icon('more'))),
    art,
    h('div', { class: 'np-head' }, h('div', { class: 'np-ti' }, title, artist, ar), like),
    range, h('div', { class: 'np-times' }, cur, dur),
    h('div', { class: 'np-ctrl' }, shuf,
      h('button', { class: 'sp-ib big', 'aria-label': 'Précédent', onclick: () => A.prev() }, icon('prevtrack')),
      play,
      h('button', { class: 'sp-ib big', 'aria-label': 'Suivant', onclick: () => A.next() }, icon('nextep')),
      rep),
    h('div', { class: 'np-bottom' }, sleepBtn, h('span', { class: 'grow' }), dl,
      h('button', { class: 'sp-ib', 'aria-label': 'File d\'attente', onclick: queueSheet }, icon('list'))));

  const drawTrack = () => {
    const t = A.current();
    if (!t) { closeFull(); return; }
    const [a, b] = A.colorsFor(t.artist || t.title);
    el.style.setProperty('--np1', a); el.style.setProperty('--np2', b);
    art.replaceChildren(cover(t, 'npart'));
    title.textContent = t.title; artist.textContent = t.artist || ''; ar.textContent = t.ar || '';
    artist.onclick = () => { if (t.kind === 'quran') { closeFull(); go('#/ecoute/r/' + reciterIdOf(t)); } };
    src.textContent = recents()[0]?.title || (t.kind === 'quran' ? 'Coran' : 'Anasheed');
    drawMode(); drawState(); drawTime();
  };
  const drawMode = () => {
    const t = A.current(); if (!t) return;
    like.replaceChildren(icon(A.isLiked(t.ref) ? 'heartf' : 'heart')); like.classList.toggle('on', A.isLiked(t.ref));
    shuf.classList.toggle('on', A.player.shuffle);
    rep.replaceChildren(icon(A.player.repeat === 'one' ? 'repeat1' : 'repeat')); rep.classList.toggle('on', A.player.repeat !== 'off');
    sleepBtn.classList.toggle('on', !!(A.player.sleepAt || A.player.sleepEnd));
    const o = A.offlineState(t.ref);
    dl.replaceChildren(icon(o === 'done' ? 'dlfill' : 'download')); dl.classList.toggle('on', o === 'done'); dl.classList.toggle('busy', o === 'loading');
  };
  const drawState = () => play.replaceChildren(icon(A.audio.paused ? 'play' : 'pause'));
  const drawTime = () => {
    const d = A.audio.duration || A.current()?.duration || 0;
    const c = A.restoredTime();
    if (!seeking) { range.value = d ? Math.round(c / d * 1000) : 0; cur.textContent = clock(c); range.style.setProperty('--p', (range.value / 10) + '%'); }
    dur.textContent = d ? clock(d) : '-:--';
  };
  const offs = [A.on('track', drawTrack), A.on('mode', drawMode), A.on('likes', drawMode), A.on('offline', drawMode), A.on('state', drawState), A.on('time', drawTime)];
  drawTrack();
  document.body.append(el);
  swipeToClose(el, closeFull, () => true, { threshold: 140 });
  full = { el, offs };
  const onBack = () => closeFull(true);
  history.pushState({ np: 1 }, '', location.hash);
  window.addEventListener('popstate', onBack, { once: true });
  full.onBack = onBack;
}
function closeFull(fromBack = false) {
  if (!full) return;
  const { el, offs, onBack } = full; full = null;
  offs.forEach((f) => f());
  window.removeEventListener('popstate', onBack);
  if (!fromBack && history.state?.np) history.back();
  el.style.transition = 'transform .28s cubic-bezier(.2,.8,.2,1)'; el.style.transform = 'translateY(100%)';
  setTimeout(() => el.remove(), 280);
}

function queueSheet() {
  sheet((close) => {
    const { order, pos, queue } = A.player;
    const items = order.map((qi, i) => ({ t: queue[qi], i })).slice(pos);
    const [now, ...next] = items;
    return [h('h2', {}, 'File d\'attente'),
      now ? [h('h3', { class: 'sh' }, 'En cours de lecture'), h('div', { class: 'sp-list flat' }, h('div', { class: 'sp-row playing' }, cover(now.t, 'row'), h('div', { class: 'sp-txt' }, h('div', { class: 'sp-t' }, now.t.title), h('div', { class: 'sp-s' }, now.t.artist))))] : null,
      next.length ? [h('h3', { class: 'sh' }, 'À suivre'), h('div', { class: 'sp-list flat' }, next.slice(0, 200).map(({ t, i }) => h('div', { class: 'sp-row', onclick: () => { close(); A.jumpTo(i); } },
        cover(t, 'row'), h('div', { class: 'sp-txt' }, h('div', { class: 'sp-t' }, t.title), h('div', { class: 'sp-s' }, t.artist)))))] : null,
      h('button', { class: 'btn danger block', style: { marginTop: '14px' }, onclick: () => { close(); closeFull(); A.stop(); } }, icon('x'), 'Arrêter la lecture')];
  });
}
function sleepSheet() {
  sheet((close) => {
    const set = (v, msg) => () => { close(); A.setSleep(v); toast(msg); };
    const active = A.player.sleepAt || A.player.sleepEnd;
    return [h('h2', {}, 'Minuterie de sommeil'),
      active ? h('p', { class: 'muted small', style: { marginTop: '-8px' } }, A.player.sleepEnd ? 'Arrêt à la fin du titre' : `Arrêt dans ${Math.max(1, Math.round((A.player.sleepAt - Date.now()) / 60000))} min`) : null,
      ...[5, 15, 30, 45, 60].map((m) => h('button', { class: 'list-btn', onclick: set(m, `Arrêt dans ${m} min`) }, icon('moon'), `${m} minutes`)),
      h('button', { class: 'list-btn', onclick: set('end', 'Arrêt à la fin du titre') }, icon('moon'), 'Fin du titre'),
      active ? h('button', { class: 'list-btn danger', onclick: set(0, 'Minuterie désactivée') }, icon('x'), 'Désactiver la minuterie') : null];
  });
}
