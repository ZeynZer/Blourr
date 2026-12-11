// Encodeur MP3 (lamejs) dans un worker : reçoit du son décodé, renvoie un fichier MP3.
/* global lamejs */
importScripts('vendor/lame.min.js');

const BLOCK = 1152;
let enc = null; let channels = 1; let parts = []; let rest = null;

function toInt16(f) {
  const out = new Int16Array(f.length);
  for (let i = 0; i < f.length; i++) { const s = Math.max(-1, Math.min(1, f[i])); out[i] = s < 0 ? s * 0x8000 : s * 0x7fff; }
  return out;
}
function push(buf) { if (buf.length) parts.push(new Uint8Array(buf.buffer, buf.byteOffset, buf.length).slice()); }
function encode(planes) {
  // on garde un reste pour n'envoyer que des blocs entiers de 1152 échantillons
  if (rest) planes = planes.map((p, c) => { const m = new Int16Array(rest[c].length + p.length); m.set(rest[c]); m.set(p, rest[c].length); return m; });
  const n = planes[0].length; const full = n - (n % BLOCK);
  for (let i = 0; i < full; i += BLOCK) {
    const l = planes[0].subarray(i, i + BLOCK);
    push(channels === 2 ? enc.encodeBuffer(l, planes[1].subarray(i, i + BLOCK)) : enc.encodeBuffer(l));
  }
  rest = full < n ? planes.map((p) => p.slice(full)) : null;
}

self.onmessage = (e) => {
  const m = e.data;
  try {
    if (m.init) {
      channels = m.channels === 2 ? 2 : 1;
      enc = new lamejs.Mp3Encoder(channels, m.sampleRate, m.kbps || 128);
      parts = []; rest = null;
    } else if (m.pcm) {
      encode(m.pcm.slice(0, channels).map(toInt16));
      self.postMessage({ ack: true });
    } else if (m.end) {
      if (rest) push(channels === 2 ? enc.encodeBuffer(rest[0], rest[1]) : enc.encodeBuffer(rest[0]));
      push(enc.flush());
      self.postMessage({ done: true, blob: new Blob(parts, { type: 'audio/mpeg' }) });
      parts = []; enc = null;
    }
  } catch (err) { self.postMessage({ error: String(err && err.message || err) }); }
};
