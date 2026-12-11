// Convertisseur MP4 → MP3, entièrement dans le navigateur (rien n'est envoyé).
// Chemin rapide : mp4box découpe le fichier par morceaux, WebCodecs décode le son
// au fil de l'eau, lamejs (worker) encode en MP3 — la vidéo n'est jamais chargée en entier.
// Sinon (navigateur sans WebCodecs) : décodage du fichier entier par Web Audio.
import { createFile } from './vendor/mp4box.js';

const CHUNK = 4 * 1024 * 1024;
const abortErr = () => Object.assign(new Error('Conversion annulée'), { name: 'AbortError' });
const tick = () => new Promise((r) => setTimeout(r, 0));

// encodeur MP3 dans le worker, avec contrôle du débit (on n'empile pas plus de N morceaux)
function mp3Encoder(kbps) {
  const w = new Worker('js/mp3worker.js');
  let inited = false; let inflight = 0; let waiter = null; let failed = null; let doneRes = null;
  w.onmessage = (e) => {
    const m = e.data;
    if (m.ack) { inflight--; if (waiter && inflight < 8) { const f = waiter; waiter = null; f(); } }
    if (m.error) { failed = new Error('Encodage MP3 : ' + m.error); if (waiter) { const f = waiter; waiter = null; f(); } doneRes?.reject(failed); }
    if (m.done) doneRes?.resolve(m.blob);
  };
  w.onerror = (e) => { failed = new Error('Encodeur MP3 indisponible' + (e.message ? ' : ' + e.message : '')); doneRes?.reject(failed); };
  return {
    get started() { return inited; },
    init(channels, sampleRate) { inited = true; w.postMessage({ init: true, channels, sampleRate, kbps }); },
    async push(planes) {
      if (failed) throw failed;
      inflight++;
      w.postMessage({ pcm: planes }, planes.map((p) => p.buffer));
      if (inflight >= 8) await new Promise((r) => { waiter = r; });
      if (failed) throw failed;
    },
    end() {
      return new Promise((resolve, reject) => {
        if (failed) { reject(failed); return; }
        doneRes = { resolve, reject };
        w.postMessage({ end: true });
      }).finally(() => w.terminate());
    },
    kill() { w.terminate(); },
  };
}

// AudioData → canaux en Float32 (1 ou 2)
function planesOf(ad) {
  const ch = Math.min(ad.numberOfChannels, 2); const n = ad.numberOfFrames;
  const out = [];
  try {
    for (let c = 0; c < ch; c++) { const f = new Float32Array(n); ad.copyTo(f, { planeIndex: c, format: 'f32-planar' }); out.push(f); }
    return out;
  } catch { /* conversion non gérée : on lit le format d'origine */ }
  const fmt = ad.format || '';
  const planar = fmt.endsWith('-planar');
  const isS16 = fmt.startsWith('s16'); const isS32 = fmt.startsWith('s32'); const isU8 = fmt.startsWith('u8');
  const Ctor = isS16 ? Int16Array : isS32 ? Int32Array : isU8 ? Uint8Array : Float32Array;
  const norm = (v) => (isS16 ? v / 32768 : isS32 ? v / 2147483648 : isU8 ? (v - 128) / 128 : v);
  if (planar) {
    for (let c = 0; c < ch; c++) { const raw = new Ctor(n); ad.copyTo(raw, { planeIndex: c }); out.push(Float32Array.from(raw, norm)); }
  } else {
    const all = ad.numberOfChannels; const raw = new Ctor(n * all); ad.copyTo(raw, { planeIndex: 0 });
    for (let c = 0; c < ch; c++) { const f = new Float32Array(n); for (let i = 0; i < n; i++) f[i] = norm(raw[i * all + c]); out.push(f); }
  }
  return out;
}

function decoderDescription(mp4, trackId) {
  const trak = mp4.getTrackById(trackId);
  const entry = trak?.mdia?.minf?.stbl?.stsd?.entries?.[0];
  const dsi = entry?.esds?.esd?.descs?.[0]?.descs?.[0]?.data;
  return dsi ? new Uint8Array(dsi) : undefined;
}

async function viaWebCodecs(file, { kbps, onProgress, signal }) {
  const enc = mp3Encoder(kbps);
  const mp4 = createFile();
  let decoder = null; let fail = null; let foundAudio = null;
  const setFail = (e) => { if (!fail) fail = e; };
  try {
    const ready = new Promise((resolve) => {
      mp4.onError = (e) => { setFail(Object.assign(new Error('Fichier MP4 illisible'), { fallback: true, cause: e })); resolve(); };
      mp4.onReady = async (info) => {
        try {
          const t = info.audioTracks[0];
          if (!t) { setFail(Object.assign(new Error('Cette vidéo n\'a pas de son'), { fatal: true })); resolve(); return; }
          foundAudio = t;
          const config = { codec: t.codec, sampleRate: t.audio.sample_rate, numberOfChannels: t.audio.channel_count, description: decoderDescription(mp4, t.id) };
          const sup = await AudioDecoder.isConfigSupported(config).catch(() => ({ supported: false }));
          if (!sup.supported) { setFail(Object.assign(new Error('Format audio non géré : ' + t.codec), { fallback: true })); resolve(); return; }
          decoder = new AudioDecoder({
            output: (ad) => {
              try {
                if (!enc.started) enc.init(Math.min(ad.numberOfChannels, 2), ad.sampleRate);
                const planes = planesOf(ad);
                pending.push(planes);
              } catch (e) { setFail(e); } finally { ad.close(); }
            },
            error: (e) => setFail(Object.assign(new Error('Décodage du son impossible'), { fallback: true, cause: e })),
          });
          decoder.configure(config);
          mp4.onSamples = (id, _u, samples) => {
            for (const s of samples) {
              if (fail) break;
              decoder.decode(new EncodedAudioChunk({ type: 'key', timestamp: Math.round(s.cts * 1e6 / s.timescale), duration: Math.round(s.duration * 1e6 / s.timescale), data: s.data }));
            }
            if (samples.length) mp4.releaseUsedSamples(id, samples[samples.length - 1].number);
          };
          mp4.setExtractionOptions(t.id, null, { nbSamples: 200 });
          mp4.start();
        } catch (e) { setFail(Object.assign(e, { fallback: true })); }
        resolve();
      };
    });
    const pending = [];
    const drain = async () => {
      while (pending.length) { if (signal?.aborted) throw abortErr(); await enc.push(pending.shift()); }
    };

    let pos = 0;
    while (pos < file.size) {
      if (signal?.aborted) throw abortErr();
      if (fail) throw fail;
      const buf = await file.slice(pos, pos + CHUNK).arrayBuffer();
      buf.fileStart = pos;
      mp4.appendBuffer(buf);
      pos += buf.byteLength;
      // on laisse le décodeur et l'encodeur suivre avant de lire la suite
      while (decoder && decoder.decodeQueueSize > 60) { await tick(); await drain(); }
      await tick(); await drain();
      onProgress?.(0.96 * pos / file.size);
    }
    mp4.flush();
    await ready;
    if (fail) throw fail;
    if (!foundAudio) throw Object.assign(new Error('Fichier MP4 illisible'), { fallback: true });
    if (!decoder) throw Object.assign(new Error('Décodage du son impossible'), { fallback: true });
    await decoder.flush();
    await drain();
    if (fail) throw fail;
    if (!enc.started) throw Object.assign(new Error('Aucun son trouvé dans la vidéo'), { fallback: true });
    onProgress?.(0.98);
    const blob = await enc.end();
    onProgress?.(1);
    return blob;
  } catch (e) {
    enc.kill();
    throw e;
  } finally {
    try { if (decoder && decoder.state !== 'closed') decoder.close(); } catch { /* rien */ }
    try { mp4.stop?.(); } catch { /* rien */ }
  }
}

async function viaWebAudio(file, { kbps, onProgress, signal }) {
  onProgress?.(0.05);
  const buf = await file.arrayBuffer();
  if (signal?.aborted) throw abortErr();
  const Ctx = window.AudioContext || window.webkitAudioContext;
  const ctx = new Ctx();
  let audio;
  try {
    audio = await new Promise((res, rej) => { const p = ctx.decodeAudioData(buf, res, rej); if (p?.then) p.then(res, rej); });
  } catch {
    throw new Error('Impossible de lire le son de cette vidéo sur cet appareil');
  } finally { ctx.close?.(); }
  onProgress?.(0.3);
  const enc = mp3Encoder(kbps);
  try {
    const ch = Math.min(audio.numberOfChannels, 2);
    enc.init(ch, audio.sampleRate);
    const data = [...Array(ch).keys()].map((c) => audio.getChannelData(c));
    const step = 1152 * 200;
    for (let i = 0; i < audio.length; i += step) {
      if (signal?.aborted) throw abortErr();
      await enc.push(data.map((d) => d.slice(i, i + step)));
      onProgress?.(0.3 + 0.68 * Math.min(1, (i + step) / audio.length));
    }
    const blob = await enc.end();
    onProgress?.(1);
    return blob;
  } catch (e) { enc.kill(); throw e; }
}

export async function convertToMp3(file, { kbps = 128, onProgress, signal } = {}) {
  if ('AudioDecoder' in window && 'EncodedAudioChunk' in window) {
    try {
      return await viaWebCodecs(file, { kbps, onProgress, signal });
    } catch (e) {
      if (!e.fallback) throw e;
      console.warn('[mp3] passage au décodage complet :', e.message);
    }
  }
  return viaWebAudio(file, { kbps, onProgress, signal });
}

export const mp3Name = (name) => (name || 'audio').replace(/\.[a-z0-9]{1,5}$/i, '') + '.mp3';
export const isVideoFile = (f) => /^video\//.test(f.type) || /\.(mp4|m4v|mov)$/i.test(f.name);
