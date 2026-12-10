// ======================================================================
// Écoute : Coran et anasheed, façon appli de musique
// ======================================================================
import { h, icon, sheet, toast, errToast, confirmBox, bytes, clock, uid, ext, swipeToClose } from './ui.js';
import { sb, state, uploadMany, removeKeys } from './api.js';
import { go } from './router.js';
import { SURAHS, surahName, surahAr } from './surahs.js';
import * as A from './audio.js';

// ---------- Récitateurs ----------
const MQ_API = 'https://www.mp3quran.net/api/v3/reciters?language=eng';
const OMAR = 'Omar Hisham Al Arabi';
const BUILTIN = [
  { id: 'omar-hisham', name: OMAR, ar: 'عمر هشام العربي', artist: OMAR, top: 1 },
  { id: 'mq-92', mq: 92, name: 'Yasser Al-Dosari', ar: 'ياسر الدوسري', server: 'https://cdn.mp3quran.net/audio/yasser-dosari/r1/', list: null, top: 2 },
];
// Récitations d'Omar Hisham Al Arabi diffusées en podcast par Quran Central (flux officiel, lu à la source)
const OMAR_POD = 'https://podcasts.qurancentral.com/omar-hisham-al-arabi/omar-hisham-al-arabi-qurancentral.com-';
// [sourate, titre (extraits seulement), fichier, durée en s]
const OMAR_EPISODES = [
  [3, "Aal Imran · versets 189-200", "surah-ali-imran---verses-189-200-2019-07-08-08-34-08.mp3", 1083],
  [12, null, "012-yusuf-2021-11-10-09-37-51.mp3", 2265],
  [12, "Yusuf · versets 77-98", "surah-yusuf-ayah-77-98-2019-07-08-08-44-15.mp3", 1256],
  [14, "Ibrahim · versets 31-41", "surah-ibrahim--ayahs-31-41--2019-07-08-08-43-36.mp3", 862],
  [16, "An-Nahl · versets 51-70", "surah-an---nahl-ayahs-51---70-2019-07-08-08-34-54.mp3", 1221],
  [17, null, "017-al-isra-2019-07-08-07-47-01.mp3", 2197],
  [18, null, "018-al-kahf-2021-11-10-09-38-52.mp3", 1856],
  [20, null, "020-ta-ha-2021-11-10-09-39-14.mp3", 1455],
  [25, null, "025-al-furqan-2019-07-08-07-43-57.mp3", 697],
  [32, null, "032-as-sajda-2021-11-10-09-39-36.mp3", 1147],
  [36, null, "036-ya-seen-2019-07-08-08-43-59.mp3", 779],
  [40, null, "040-ghafir-2019-07-08-08-43-12.mp3", 879],
  [44, null, "044-ad-dukhan-2021-11-10-09-40-13.mp3", 1087],
  [46, null, "046-al-ahqaf-2021-11-10-09-40-31.mp3", 740],
  [53, null, "053-an-najm-2019-07-08-08-46-46.mp3", 526],
  [55, null, "055-ar-rahman-2021-11-10-09-40-46.mp3", 562],
  [56, null, "056-al-waqia-2021-11-10-09-41-04.mp3", 603],
  [59, null, "059-al-hashr-2021-11-10-09-41-29.mp3", 1225],
  [61, null, "061-as-saff-2019-07-08-08-35-26.mp3", 885],
  [63, null, "063-al-munafiqoon-2019-07-08-08-04-31.mp3", 550],
  [67, null, "067-al-mulk-2021-11-10-09-41-46.mp3", 354],
  [72, null, "072-al-jinn-2019-07-08-07-47-54.mp3", 683],
  [73, null, "073-al-muzzammil-2021-11-10-09-42-06.mp3", 700],
  [75, null, "075-al-qiyama-2019-07-08-07-38-55.mp3", 695],
  [76, null, "076-al-insan-2021-11-10-09-42-32.mp3", 1273],
  [78, null, "078-an-naba-2021-11-10-09-42-49.mp3", 294],
  [79, null, "079-an-naziat-2019-07-08-08-48-50.mp3", 889],
  [80, null, "080-abasa-2019-07-08-07-40-10.mp3", 544],
  [86, null, "086-at-tariq-2019-07-08-08-35-58.mp3", 243],
  [89, null, "089-al-fajr-2019-07-08-08-48-34.mp3", 552],
  [90, null, "090-al-balad-2019-07-08-08-33-37.mp3", 280],
  [91, null, "091-ash-shams-2021-11-10-09-43-09.mp3", 249],
  [92, null, "092-al-lail-2021-11-10-09-43-22.mp3", 180],
  [93, "Ad-Duha, Ash-Sharh, At-Tin", "surah-ad-duha--ash-sharh-at-teen-2019-07-08-07-42-10.mp3", 826],
  [99, null, "099-az-zalzala-2019-07-08-08-36-23.mp3", 107],
  [100, null, "100-al-adiyat-2019-07-08-07-35-43.mp3", 155],
  [101, null, "101-al-qaria-2019-07-08-08-45-56.mp3", 63],
  [102, null, "102-at-takathur-2019-07-08-08-47-12.mp3", 69],
  [103, null, "103-al-asr-2019-07-08-07-42-47.mp3", 48],
  [105, null, "105-al-fil-2019-07-08-07-43-05.mp3", 70],
];
const omarTracks = () => OMAR_EPISODES.map(([n, t, f, d]) => ({ ref: 'oh:' + f, kind: 'quran', title: t || surahName(n), ar: surahAr(n), surah: n, artist: OMAR, url: OMAR_POD + f, duration: d }));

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
async function loadRows(force = false) {
  if (rows && !force) return rows;
  const { data, error } = await sb.from('audio_tracks').select('*').order('surah', { ascending: true, nullsFirst: false }).order('created_at');
  if (error) throw error;
  rows = data || [];
  tbus.dispatchEvent(new Event('change'));
  return rows;
}
const uploadedArtists = () => [...new Set((rows || []).filter((x) => x.kind === 'quran').map((x) => x.artist.trim()))]
  .filter((a) => !sameArtist(a, OMAR));

function reciterCards() {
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
  const up = rows.filter((x) => x.kind === 'quran' && sameArtist(x.artist, r.artist)).map(rowTrack);
  if (r.id !== 'omar-hisham') return up;
  // podcast + fichiers envoyés : une sourate complète envoyée remplace celle du podcast
  const full = new Set(up.filter((t) => t.surah && t.title === surahName(t.surah)).map((t) => t.surah));
  const pod = omarTracks().filter((t) => !(full.has(t.surah) && t.title === surahName(t.surah)));
  return [...pod, ...up].sort((a, b) => (a.surah || 999) - (b.surah || 999));
}

// ---------- Petits éléments ----------
function cover(t, cls = '') {
  const label = t.surah ? String(t.surah) : A.initialsOf(t.artist || t.title);
  const [a, b] = A.colorsFor(t.artist || t.title);
  return h('div', { class: 'ec-cover ' + cls, style: { background: `linear-gradient(135deg, ${a}, ${b})` } }, h('span', {}, label));
}
function reciterCover(r, cls = '') {
  const [a, b] = A.colorsFor(r.name);
  return h('div', { class: 'ec-rcover ' + cls, style: { background: `linear-gradient(135deg, ${a}, ${b})` } },
    r.ar ? h('span', { class: 'ar' }, r.ar) : h('span', {}, A.initialsOf(r.name)));
}
function bars() { return h('span', { class: 'ec-bars' }, h('i'), h('i'), h('i')); }
const isCurrent = (t) => A.current()?.ref === t.ref;

function trackRow(t, play, { index } = {}) {
  const like = h('button', { class: 'icon-btn plain ec-like', 'aria-label': 'Favori', onclick: (e) => { e.stopPropagation(); A.toggleLike(t).catch(errToast); } });
  const dl = h('span', { class: 'ec-dl' });
  const title = h('div', { class: 'ec-t' }, t.title);
  const row = h('div', { class: 'ec-row', onclick: play },
    cover(t, 'sm'),
    h('div', { class: 'grow ec-txt' }, title,
      h('div', { class: 'ec-s' }, dl, t.ar ? h('span', { class: 'ar' }, t.ar) : null, t.ar ? ' · ' : null, t.artist)),
    like,
    h('button', { class: 'icon-btn plain', 'aria-label': 'Plus', onclick: (e) => { e.stopPropagation(); trackMenu(t); } }, icon('more')));
  const paint = () => {
    const cur = isCurrent(t);
    row.classList.toggle('playing', cur);
    title.replaceChildren(cur && !A.audio.paused ? bars() : null, t.title);
    like.replaceChildren(icon(A.isLiked(t.ref) ? 'heartf' : 'heart'));
    like.classList.toggle('on', A.isLiked(t.ref));
    const o = A.offlineState(t.ref);
    dl.replaceChildren(o === 'done' ? icon('download') : null);
    dl.className = 'ec-dl' + (o === 'done' ? ' on' : '');
  };
  paint();
  row._paint = paint;
  return row;
}
// rafraîchit les lignes visibles quand la lecture / les favoris changent
function liveRows(root) {
  const paint = () => root.querySelectorAll('.ec-row').forEach((r) => r._paint?.());
  const offs = ['track', 'state', 'likes', 'offline'].map((e) => A.on(e, paint));
  return () => offs.forEach((f) => f());
}

function trackMenu(t) {
  sheet((close) => {
    const o = A.offlineState(t.ref);
    const isAdminRow = state.isAdmin && t.ref.startsWith('r2:');
    return [
      h('div', { class: 'row', style: { marginBottom: '10px' } }, cover(t, 'md'),
        h('div', { class: 'grow' }, h('b', {}, t.title), h('div', { class: 'muted small' }, t.artist))),
      h('button', { class: 'list-btn', onclick: () => { close(); A.playList([t]); } }, icon('play'), 'Lire'),
      h('button', { class: 'list-btn', onclick: () => { close(); A.addNext(t); toast('Ajouté à la suite'); } }, icon('list'), 'Lire ensuite'),
      h('button', { class: 'list-btn', onclick: () => { close(); A.toggleLike(t).catch(errToast); } }, icon(A.isLiked(t.ref) ? 'heartf' : 'heart'), A.isLiked(t.ref) ? 'Retirer des favoris' : 'Ajouter aux favoris'),
      A.offlineSupported() ? (o === 'done'
        ? h('button', { class: 'list-btn', onclick: () => { close(); A.removeDownload(t.ref); toast('Retiré de l\'appareil'); } }, icon('trash'), 'Retirer du hors ligne')
        : h('button', { class: 'list-btn', disabled: o === 'loading', onclick: () => { close(); dlTrack(t); } }, icon('download'), o === 'loading' ? 'Téléchargement…' : 'Télécharger (hors ligne)')) : null,
      isAdminRow ? h('button', { class: 'list-btn danger', onclick: async () => { close(); await deleteRow(t); } }, icon('trash'), 'Supprimer le fichier') : null,
    ];
  });
}
async function dlTrack(t) {
  toast('Téléchargement : ' + t.title);
  try { await A.download(t); toast('Disponible hors ligne ✓'); } catch (e) { errToast(e); }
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

function listBlock(tracks, playAt = (i) => A.playList(tracks, i)) {
  const box = h('div', { class: 'ec-list' });
  box.append(tracks.map((t, i) => trackRow(t, () => playAt(i), { index: i })));
  return box;
}
function playButtons(getTracks) {
  return h('div', { class: 'row ec-actions' },
    h('button', { class: 'btn primary grow', onclick: async () => { const t = await getTracks(); t.length ? A.playList(t, 0, { shuffle: false }) : toast('Rien à lire pour l\'instant'); } }, icon('play'), 'Lecture'),
    h('button', { class: 'btn grow', onclick: async () => { const t = await getTracks(); t.length ? A.playList(t, 0, { shuffle: true }) : toast('Rien à lire pour l\'instant'); } }, icon('shuffle'), 'Aléatoire'));
}
const loading = () => h('div', { class: 'center-load' }, h('div', { class: 'spinner' }));
function back(title, extra) {
  return h('div', { class: 'topbar' },
    h('button', { class: 'icon-btn', 'aria-label': 'Retour', onclick: () => (history.length > 1 ? history.back() : go('#/ecoute')) }, icon('back')),
    h('h1', {}, title), extra || null);
}

// ======================================================================
// Vues
// ======================================================================
export function listenView(p = []) {
  const [sec, id] = p;
  let view;
  if (sec === 'r' && id) view = reciterView(id);
  else if (sec === 'anasheed') view = anasheedView();
  else if (sec === 'favoris') view = likesView();
  else if (sec === 'hors-ligne') view = offlineView();
  else if (sec === 'explorer') view = exploreView();
  else view = homeView();
  view.classList.add('ecoute');
  return view;
}

function homeView() {
  const root = h('div', { class: 'view' });
  const resume = h('div');
  const recBox = h('div', { class: 'ec-hscroll' });
  const nashBox = h('div');
  const hour = new Date().getHours();
  root.append(
    h('div', { class: 'topbar' }, h('h1', {}, 'Écoute'),
      state.isAdmin ? h('button', { class: 'icon-btn', 'aria-label': 'Ajouter des fichiers', onclick: () => uploadSheet() }, icon('upload')) : null),
    h('p', { class: 'ec-hello' }, 'As-salāmu ʿalaykum', h('span', {}, hour < 12 ? ' · bonne matinée' : hour < 18 ? ' · bon après-midi' : ' · bonne soirée')),
    resume,
    h('div', { class: 'ec-tiles' },
      tile('Favoris', 'heartf', '#/ecoute/favoris', '#be123c'),
      tile('Hors ligne', 'download', '#/ecoute/hors-ligne', '#0f766e'),
      tile('Anasheed', 'headphones', '#/ecoute/anasheed', '#7c3aed'),
      tile('Explorer', 'compass', '#/ecoute/explorer', '#b45309')),
    h('h2', { class: 'ec-h2' }, 'Tes récitateurs'), recBox,
    h('div', { class: 'ec-h2 row' }, h('h2', { class: 'grow' }, 'Anasheed'), h('a', { href: '#/ecoute/anasheed', class: 'ec-more' }, 'Tout voir')), nashBox);

  const drawResume = () => {
    const t = A.current();
    resume.replaceChildren(t ? h('div', { class: 'ec-resume', onclick: () => openFull() }, cover(t, 'md'),
      h('div', { class: 'grow' }, h('div', { class: 'small muted' }, 'Reprendre'), h('b', {}, t.title), h('div', { class: 'small muted' }, t.artist)),
      h('button', { class: 'icon-btn', onclick: (e) => { e.stopPropagation(); A.toggle(); } }, icon(A.audio.paused ? 'play' : 'pause'))) : null);
  };
  const drawRecs = () => recBox.replaceChildren(reciterCards().map((r) => h('a', { class: 'ec-rcard', href: '#/ecoute/r/' + r.id },
    reciterCover(r), r.top ? h('i', { class: 'ec-top' }, 'Top ' + r.top) : null,
    h('b', {}, r.name), h('span', { class: 'small muted' }, 'Coran'))));
  const drawNash = () => {
    const t = (rows || []).filter((x) => x.kind === 'nasheed').map(rowTrack);
    nashBox.replaceChildren(t.length ? listBlock(t.slice(0, 6)) : h('p', { class: 'muted small ec-pad' },
      state.isAdmin ? 'Aucun nasheed pour l\'instant. Ajoute tes fichiers avec le bouton ⬆ en haut.' : 'Aucun nasheed pour l\'instant.'));
  };
  drawResume(); drawRecs(); nashBox.append(loading());
  A.loadLikes().catch(() => {});
  loadRows().then(() => { drawRecs(); drawNash(); }).catch((e) => nashBox.replaceChildren(h('p', { class: 'muted ec-pad' }, e.message)));
  const offs = [A.on('track', drawResume), A.on('state', drawResume), liveRows(root)];
  const onRows = () => { drawRecs(); drawNash(); };
  tbus.addEventListener('change', onRows);
  root.cleanup = () => { offs.forEach((f) => f()); tbus.removeEventListener('change', onRows); };
  return root;
}
function tile(label, ic, href, color) {
  return h('a', { class: 'ec-tile', href, style: { '--c': color } }, h('span', { class: 'ec-tile-ic' }, icon(ic)), h('b', {}, label));
}

function reciterView(id) {
  const root = h('div', { class: 'view' });
  const body = h('div', {}, loading());
  root.append(back(''), body);
  const offs = [liveRows(root)];
  let onRows = null;
  (async () => {
    const r = await findReciter(id);
    if (!r) { body.replaceChildren(h('p', { class: 'muted ec-pad' }, 'Récitateur introuvable.')); return; }
    await A.loadLikes().catch(() => {});
    const draw = async () => {
      const tracks = await reciterTracks(r);
      const search = h('input', { class: 'input', placeholder: 'Chercher une sourate (nom ou numéro)', type: 'search' });
      const listBox = h('div');
      const renderList = () => {
        const q = search.value.trim().toLowerCase();
        const f = q ? tracks.filter((t) => String(t.surah) === q || t.title.toLowerCase().includes(q) || (t.ar || '').includes(q)) : tracks;
        // jouer depuis une liste filtrée garde toute la récitation en file d'attente
        listBox.replaceChildren(f.length ? listBlock(f, (i) => A.playList(tracks, tracks.indexOf(f[i]))) : h('p', { class: 'muted small ec-pad' }, q ? 'Aucune sourate trouvée.' : ''));
      };
      search.addEventListener('input', renderList);
      const isMine = r.mq && !BUILTIN.some((b) => b.mq === r.mq) && mine().some((m) => m.mq === r.mq);
      const follow = r.mq && !BUILTIN.some((b) => b.mq === r.mq)
        ? h('button', { class: 'btn sm' + (isMine ? '' : ' primary'), onclick: () => {
          const l = mine();
          if (isMine) saveMine(l.filter((m) => m.mq !== r.mq));
          else saveMine([...l, { mq: r.mq, name: r.name, server: r.server, list: r.list, ar: r.ar }]);
          toast(isMine ? 'Retiré de tes récitateurs' : 'Ajouté à tes récitateurs');
          draw();
        } }, isMine ? 'Suivi ✓' : 'Suivre') : null;
      body.replaceChildren(
        h('div', { class: 'ec-hero' }, reciterCover(r, 'lg'),
          h('div', { class: 'ec-hero-t' },
            r.top ? h('i', { class: 'ec-top' }, 'Top ' + r.top) : null,
            h('h1', {}, r.name), r.ar ? h('div', { class: 'ar ec-hero-ar' }, r.ar) : null,
            h('div', { class: 'muted small' }, tracks.length + (r.id === 'omar-hisham' ? ' récitations · podcast Quran Central' : (tracks.length > 1 ? ' sourates' : ' sourate') + (r.riwaya ? ' · ' + r.riwaya.replace(/ - .*/, '') : r.server ? ' · Hafs' : ' · tes fichiers'))),
            follow)),
        tracks.length ? playButtons(async () => tracks) : null,
        tracks.length > 8 ? h('div', { class: 'ec-pad' }, search) : null,
        tracks.length ? listBox : emptyReciter(r));
      renderList();
    };
    await draw();
    if (!r.server) { onRows = () => draw(); tbus.addEventListener('change', onRows); }
  })().catch((e) => body.replaceChildren(h('p', { class: 'muted ec-pad' }, e.message)));
  root.cleanup = () => { offs.forEach((f) => f()); if (onRows) tbus.removeEventListener('change', onRows); };
  return root;
}
function emptyReciter(r) {
  return h('div', { class: 'empty' },
    h('div', { class: 'em-ic' }, icon('headphones')),
    h('h3', {}, 'Pas encore de sourates'),
    h('p', {}, state.isAdmin ? `Envoie les fichiers MP3 de ${r.name} : le numéro de sourate est lu dans le nom du fichier (ex. « 018 Al-Kahf.mp3 »).` : 'Les sourates arrivent bientôt, in shā’ Allāh.'),
    state.isAdmin ? h('button', { class: 'btn primary', onclick: () => uploadSheet({ kind: 'quran', artist: r.artist || r.name }) }, icon('upload'), 'Ajouter des fichiers') : null);
}

function anasheedView() {
  const root = h('div', { class: 'view' });
  const body = h('div', {}, loading());
  root.append(back('Anasheed', state.isAdmin ? h('button', { class: 'icon-btn', onclick: () => uploadSheet({ kind: 'nasheed' }) }, icon('upload')) : null), body);
  const draw = () => {
    const t = (rows || []).filter((x) => x.kind === 'nasheed').map(rowTrack);
    const artists = [...new Set(t.map((x) => x.artist))];
    const chips = h('div', { class: 'chips' });
    const listBox = h('div');
    let pick = null;
    const render = () => {
      const f = pick ? t.filter((x) => x.artist === pick) : t;
      chips.replaceChildren(artists.length > 1 ? [h('button', { class: 'chip' + (pick ? '' : ' active'), onclick: () => { pick = null; render(); } }, 'Tous'),
        ...artists.map((a) => h('button', { class: 'chip' + (pick === a ? ' active' : ''), onclick: () => { pick = a; render(); } }, a))] : []);
      listBox.replaceChildren(listBlock(f));
    };
    body.replaceChildren(t.length ? [playButtons(async () => (pick ? t.filter((x) => x.artist === pick) : t)), chips, listBox]
      : h('div', { class: 'empty' }, h('div', { class: 'em-ic' }, icon('headphones')), h('h3', {}, 'Aucun nasheed'),
        h('p', {}, state.isAdmin ? 'Ajoute tes fichiers audio : ils seront disponibles ici.' : 'Rien pour l\'instant.'),
        state.isAdmin ? h('button', { class: 'btn primary', onclick: () => uploadSheet({ kind: 'nasheed' }) }, icon('upload'), 'Ajouter des fichiers') : null));
    if (t.length) render();
  };
  A.loadLikes().catch(() => {});
  loadRows().then(draw).catch((e) => body.replaceChildren(h('p', { class: 'muted ec-pad' }, e.message)));
  tbus.addEventListener('change', draw);
  const off = liveRows(root);
  root.cleanup = () => { off(); tbus.removeEventListener('change', draw); };
  return root;
}

function likesView() {
  const root = h('div', { class: 'view' });
  const body = h('div', {}, loading());
  root.append(back('Favoris'), body);
  const draw = () => {
    const t = A.likedTracks();
    body.replaceChildren(t.length ? [playButtons(async () => A.likedTracks()), listBlock(t)]
      : h('div', { class: 'empty' }, h('div', { class: 'em-ic' }, icon('heart')), h('h3', {}, 'Pas encore de favoris'), h('p', {}, 'Touche le ♡ à côté d\'une sourate ou d\'un nasheed.')));
  };
  A.loadLikes(true).then(draw).catch((e) => body.replaceChildren(h('p', { class: 'muted ec-pad' }, e.message)));
  // on ne redessine pas à chaque ♡ (la ligne resterait, grisée) : seulement à l'ouverture
  const off = liveRows(root);
  root.cleanup = off;
  return root;
}

function offlineView() {
  const root = h('div', { class: 'view' });
  const body = h('div');
  root.append(back('Hors ligne'), body);
  const draw = () => {
    const t = A.offlineList();
    body.replaceChildren(t.length ? [h('p', { class: 'muted small ec-pad' }, `${t.length} piste${t.length > 1 ? 's' : ''} sur cet appareil · ${bytes(A.offlineSize())}`), playButtons(async () => A.offlineList()), listBlock(t)]
      : h('div', { class: 'empty' }, h('div', { class: 'em-ic' }, icon('download')), h('h3', {}, 'Rien sur l\'appareil'),
        h('p', {}, A.offlineSupported() ? 'Dans le menu ⋯ d\'une piste, choisis « Télécharger » pour l\'écouter sans réseau.' : 'Ce navigateur ne permet pas l\'écoute hors connexion.')));
  };
  draw();
  const offs = [A.on('offline', draw), liveRows(root)];
  root.cleanup = () => offs.forEach((f) => f());
  return root;
}

function exploreView() {
  const root = h('div', { class: 'view' });
  const search = h('input', { class: 'input', type: 'search', placeholder: 'Chercher un récitateur' });
  const body = h('div', {}, loading());
  root.append(back('Explorer'), h('p', { class: 'muted small ec-pad' }, 'Plus de 200 récitateurs, fournis par mp3quran.net. Touche « Suivre » sur sa page pour l\'ajouter à tes récitateurs.'),
    h('div', { class: 'ec-pad' }, search), body);
  mqReciters().then((list) => {
    const render = () => {
      const q = search.value.trim().toLowerCase();
      const f = q ? list.filter((r) => r.name.toLowerCase().includes(q)) : list;
      body.replaceChildren(h('div', { class: 'ec-list' }, f.slice(0, 300).map((r) => h('a', { class: 'ec-row', href: '#/ecoute/r/mq-' + r.mq },
        reciterCover(r, 'sm'), h('div', { class: 'grow ec-txt' }, h('div', { class: 'ec-t' }, r.name), h('div', { class: 'ec-s' }, `${r.total} sourates · ${r.riwaya.replace(/ - .*/, '')}`))))));
    };
    search.addEventListener('input', render);
    render();
  }).catch((e) => body.replaceChildren(h('p', { class: 'muted ec-pad' }, e.message)));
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
function durationOf(file) {
  return new Promise((res) => {
    const a = new Audio(); const u = URL.createObjectURL(file);
    const done = (v) => { URL.revokeObjectURL(u); res(v); };
    a.preload = 'metadata';
    a.onloadedmetadata = () => done(isFinite(a.duration) ? a.duration : null);
    a.onerror = () => done(null);
    setTimeout(() => done(null), 8000);
    a.src = u;
  });
}

function uploadSheet({ kind = 'quran', artist } = {}) {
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
    const files = h('input', { type: 'file', accept: 'audio/*,.mp3,.m4a,.aac,.ogg,.opus,.wav,.flac', multiple: true, class: 'hidden' });
    const pickBtn = h('button', { class: 'btn block', onclick: () => files.click() }, icon('file'), 'Choisir les fichiers audio');
    const list = h('div', { class: 'ec-up-list' });
    const bar = h('div', { class: 'bar hidden' }, h('i'));
    const go = h('button', { class: 'btn primary block', disabled: true }, icon('upload'), 'Envoyer');
    let picked = [];
    function preview() {
      const q = kindSel.value === 'quran';
      list.replaceChildren(picked.map((f) => {
        const s = q ? surahFromName(f.name) : null;
        return h('div', { class: 'ec-up' }, h('span', { class: 'grow' }, f.name),
          q ? h('span', { class: 'small ' + (s ? 'muted' : 'ec-warn') }, s ? `${s}. ${surahName(s)}` : 'sourate ?') : null,
          h('span', { class: 'small muted' }, bytes(f.size)));
      }));
      go.disabled = !picked.length;
      go.lastChild.textContent = picked.length ? `Envoyer ${picked.length} fichier${picked.length > 1 ? 's' : ''}` : 'Envoyer';
    }
    files.addEventListener('change', () => { picked = [...files.files]; preview(); });
    go.addEventListener('click', async () => {
      const who = artistInp.value.trim();
      if (!who) { errToast(kindSel.value === 'quran' ? 'Indique le récitateur' : 'Indique l\'artiste'); return; }
      const q = kindSel.value === 'quran';
      const bad = q ? picked.filter((f) => !surahFromName(f.name)) : [];
      if (bad.length && !(await confirmBox('Sourate non reconnue', `${bad.length} fichier(s) sans numéro de sourate reconnu : ils seront rangés à la fin, sous leur nom de fichier.`, 'Envoyer quand même', false))) return;
      go.disabled = true; pickBtn.disabled = true; bar.classList.remove('hidden');
      try {
        const items = []; const meta = [];
        for (const f of picked) {
          const key = `c/audio/${uid()}.${ext(f.name)}`;
          const s = q ? surahFromName(f.name) : null;
          items.push({ key, body: f, type: f.type || 'audio/mpeg' });
          meta.push({ kind: kindSel.value, artist: who, surah: s, title: s ? surahName(s) : f.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_]+/g, ' ').trim(), key, mime: f.type || 'audio/mpeg', size: f.size, duration: await durationOf(f) });
        }
        await uploadMany(items, (p) => { bar.firstChild.style.width = Math.round(p * 100) + '%'; });
        const { error } = await sb.from('audio_tracks').insert(meta);
        if (error) { await removeKeys(items.map((i) => i.key)).catch(() => {}); throw error; }
        await loadRows(true);
        toast(`${meta.length} fichier${meta.length > 1 ? 's' : ''} ajouté${meta.length > 1 ? 's' : ''} ✓`);
        close();
      } catch (e) { errToast(e); go.disabled = false; pickBtn.disabled = false; }
    });
    return [h('h2', {}, 'Ajouter des fichiers audio'),
      h('div', { class: 'field' }, h('label', {}, 'Type'), kindSel),
      h('div', { class: 'field' }, h('label', {}, 'Récitateur / artiste'), artistInp),
      h('p', { class: 'muted small', style: { marginTop: '-4px' } }, 'Pour le Coran, le numéro de sourate est lu dans le nom du fichier (« 001.mp3 », « 18 - Al Kahf.mp3 »…).'),
      files, pickBtn, list, bar, h('div', { style: { height: '12px' } }), go];
  });
}

// ======================================================================
// Mini-lecteur (au-dessus du menu) et lecteur plein écran
// ======================================================================
let mini = null;
export function mountMiniPlayer() {
  if (mini) return;
  const art = h('div', { class: 'mini-art' });
  const t1 = h('b'); const t2 = h('span', { class: 'small muted' });
  const playBtn = h('button', { class: 'icon-btn plain', 'aria-label': 'Lecture', onclick: (e) => { e.stopPropagation(); A.toggle(); } });
  const nextBtn = h('button', { class: 'icon-btn plain', 'aria-label': 'Suivant', onclick: (e) => { e.stopPropagation(); A.next(); } }, icon('nextep'));
  const prog = h('i');
  mini = h('div', { class: 'mini hidden', onclick: () => openFull() }, art, h('div', { class: 'grow mini-t' }, t1, t2), playBtn, nextBtn, h('div', { class: 'mini-prog' }, prog));
  document.body.append(mini);
  const draw = () => {
    const t = A.current();
    mini.classList.toggle('hidden', !t);
    document.body.classList.toggle('has-mini', !!t);
    if (!t) return;
    art.replaceChildren(cover(t, 'xs'));
    t1.textContent = t.title; t2.textContent = t.artist || '';
    playBtn.replaceChildren(icon(A.audio.paused ? 'play' : 'pause'));
  };
  const time = () => { const d = A.audio.duration; prog.style.width = d ? (A.audio.currentTime / d * 100) + '%' : '0'; };
  A.on('track', draw); A.on('state', draw); A.on('time', time);
  A.on('error', (e) => errToast(e.error));
  draw();
  // quand une vidéo du Ciné est ouverte, on cache le mini-lecteur
  new MutationObserver(() => mini.classList.toggle('under', !!document.querySelector('.player, .detail-ov'))).observe(document.body, { childList: true });
}

let full = null;
export function openFull() {
  if (full || !A.current()) return;
  const art = h('div', { class: 'np-art' });
  const title = h('h2'); const artist = h('div', { class: 'muted' }); const ar = h('div', { class: 'ar np-ar' });
  const like = h('button', { class: 'icon-btn plain np-like', onclick: () => A.toggleLike(A.current()).catch(errToast) });
  const range = h('input', { type: 'range', class: 'np-range', min: 0, max: 1000, value: 0 });
  const cur = h('span'); const dur = h('span');
  const shuf = h('button', { class: 'icon-btn plain', 'aria-label': 'Aléatoire', onclick: () => A.setShuffle(!A.player.shuffle) }, icon('shuffle'));
  const rep = h('button', { class: 'icon-btn plain', 'aria-label': 'Répéter', onclick: () => A.cycleRepeat() });
  const play = h('button', { class: 'np-play', 'aria-label': 'Lecture', onclick: () => A.toggle() });
  const dl = h('button', { class: 'icon-btn plain', 'aria-label': 'Hors ligne', onclick: () => {
    const t = A.current(); if (!t) return;
    if (A.offlineState(t.ref) === 'done') { A.removeDownload(t.ref); toast('Retiré de l\'appareil'); } else if (!A.offlineState(t.ref)) dlTrack(t);
  } });
  const sleepBtn = h('button', { class: 'icon-btn plain', 'aria-label': 'Minuterie', onclick: sleepSheet }, icon('moon'));
  let seeking = false;
  range.addEventListener('input', () => { seeking = true; const d = A.audio.duration || A.current()?.duration || 0; cur.textContent = clock(range.value / 1000 * d); });
  range.addEventListener('change', () => { const d = A.audio.duration || 0; if (d) A.seek(range.value / 1000 * d); seeking = false; });

  const el = h('div', { class: 'np' },
    h('div', { class: 'np-top' },
      h('button', { class: 'icon-btn plain', 'aria-label': 'Fermer', onclick: () => closeFull() }, icon('chevdown')),
      h('div', { class: 'grow np-src' }, h('div', { class: 'small muted' }, 'En lecture'), h('b', { class: 'small' }, '')),
      h('button', { class: 'icon-btn plain', 'aria-label': 'File d\'attente', onclick: queueSheet }, icon('list'))),
    art,
    h('div', { class: 'row np-head' }, h('div', { class: 'grow' }, title, artist, ar), like),
    range, h('div', { class: 'np-times small muted' }, cur, dur),
    h('div', { class: 'np-ctrl' }, shuf,
      h('button', { class: 'icon-btn plain big', 'aria-label': 'Précédent', onclick: () => A.prev() }, icon('prevtrack')),
      play,
      h('button', { class: 'icon-btn plain big', 'aria-label': 'Suivant', onclick: () => A.next() }, icon('nextep')),
      rep),
    h('div', { class: 'np-bottom' }, sleepBtn, dl));
  const src = el.querySelector('.np-src b');

  const drawTrack = () => {
    const t = A.current();
    if (!t) { closeFull(); return; }
    const [a, b] = A.colorsFor(t.artist || t.title);
    el.style.setProperty('--np1', a); el.style.setProperty('--np2', b);
    art.replaceChildren(cover(t, 'xl'));
    title.textContent = t.title; artist.textContent = t.artist || ''; ar.textContent = t.ar || '';
    src.textContent = t.kind === 'quran' ? 'Coran' : 'Anasheed';
    drawMode(); drawState(); drawTime();
  };
  const drawMode = () => {
    const t = A.current(); if (!t) return;
    like.replaceChildren(icon(A.isLiked(t.ref) ? 'heartf' : 'heart')); like.classList.toggle('on', A.isLiked(t.ref));
    shuf.classList.toggle('on', A.player.shuffle);
    rep.replaceChildren(icon(A.player.repeat === 'one' ? 'repeat1' : 'repeat')); rep.classList.toggle('on', A.player.repeat !== 'off');
    sleepBtn.classList.toggle('on', !!(A.player.sleepAt || A.player.sleepEnd));
    const o = A.offlineState(t.ref);
    dl.replaceChildren(icon('download')); dl.classList.toggle('on', o === 'done'); dl.classList.toggle('busy', o === 'loading');
  };
  const drawState = () => play.replaceChildren(icon(A.audio.paused ? 'play' : 'pause'));
  const drawTime = () => {
    const d = A.audio.duration || A.current()?.duration || 0;
    const c = A.restoredTime();
    if (!seeking) { range.value = d ? Math.round(c / d * 1000) : 0; cur.textContent = clock(c); }
    dur.textContent = d ? '-' + clock(d - c) : '';
    range.style.setProperty('--p', (range.value / 10) + '%');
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
    return [h('h2', {}, 'File d\'attente'),
      h('div', { class: 'ec-list' }, items.slice(0, 200).map(({ t, i }) => h('div', { class: 'ec-row' + (i === pos ? ' playing' : ''), onclick: () => { close(); A.jumpTo(i); } },
        cover(t, 'sm'), h('div', { class: 'grow ec-txt' }, h('div', { class: 'ec-t' }, i === pos ? 'En cours · ' : '', t.title), h('div', { class: 'ec-s' }, t.artist))))),
      items.length > 200 ? h('p', { class: 'muted small' }, `… et ${items.length - 200} de plus`) : null,
      h('button', { class: 'btn danger block', style: { marginTop: '14px' }, onclick: () => { close(); closeFull(); A.stop(); } }, icon('x'), 'Arrêter la lecture')];
  });
}
function sleepSheet() {
  sheet((close) => {
    const set = (v, msg) => () => { close(); A.setSleep(v); toast(msg); };
    const active = A.player.sleepAt || A.player.sleepEnd;
    return [h('h2', {}, 'Minuterie de sommeil'),
      active ? h('p', { class: 'muted small', style: { marginTop: '-8px' } }, A.player.sleepEnd ? 'Arrêt à la fin de la piste' : `Arrêt dans ${Math.max(1, Math.round((A.player.sleepAt - Date.now()) / 60000))} min`) : null,
      ...[15, 30, 45, 60].map((m) => h('button', { class: 'list-btn', onclick: set(m, `Arrêt dans ${m} min`) }, icon('moon'), `${m} minutes`)),
      h('button', { class: 'list-btn', onclick: set('end', 'Arrêt à la fin de la piste') }, icon('moon'), 'À la fin de la piste'),
      active ? h('button', { class: 'list-btn danger', onclick: set(0, 'Minuterie annulée') }, icon('x'), 'Annuler la minuterie') : null];
  });
}
