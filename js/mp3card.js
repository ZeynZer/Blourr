// Carte admin (Profil) : convertir une vidéo MP4 en MP3, dans le navigateur
import { h, icon, toast, errToast, bytes } from './ui.js';
import { convertToMp3, mp3Name } from './mp3conv.js';
import { go } from './router.js';

export function mp3Card() {
  const input = h('input', { type: 'file', accept: 'video/mp4,video/quicktime,video/*,.mp4,.m4v,.mov', class: 'hidden' });
  const quality = h('select', { class: 'select' },
    h('option', { value: '128' }, 'Standard · 128 kb/s'),
    h('option', { value: '192' }, 'Haute · 192 kb/s'),
    h('option', { value: '96' }, 'Légère · 96 kb/s'));
  const pick = h('button', { class: 'btn primary block', onclick: () => input.click() }, icon('upload'), 'Choisir une vidéo MP4');
  const box = h('div');
  let ctrl = null; let lastUrl = null;

  input.addEventListener('change', async () => {
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    if (lastUrl) { URL.revokeObjectURL(lastUrl); lastUrl = null; }
    ctrl = new AbortController();
    const fill = h('i');
    const label = h('span', {}, 'Extraction du son… 0 %');
    const cancel = h('button', { class: 'btn sm', onclick: () => ctrl?.abort() }, icon('x'), 'Annuler');
    box.replaceChildren(h('div', { class: 'mp3-job' },
      h('div', { class: 'mp3-name' }, icon('video'), h('span', { class: 'grow' }, file.name), h('span', { class: 'small muted' }, bytes(file.size))),
      h('div', { class: 'bar' }, fill),
      h('div', { class: 'row small muted', style: { marginTop: '8px' } }, h('span', { class: 'grow' }, label), cancel)));
    pick.disabled = true; quality.disabled = true;
    try {
      const blob = await convertToMp3(file, {
        kbps: +quality.value, signal: ctrl.signal,
        onProgress: (p) => { const pc = Math.round(p * 100); fill.style.width = pc + '%'; label.textContent = (p >= 0.97 ? 'Finalisation… ' : 'Extraction du son… ') + pc + ' %'; },
      });
      const name = mp3Name(file.name);
      const mp3 = new File([blob], name, { type: 'audio/mpeg' });
      lastUrl = URL.createObjectURL(blob);
      box.replaceChildren(h('div', { class: 'mp3-job done' },
        h('div', { class: 'mp3-name' }, icon('check'), h('span', { class: 'grow' }, name), h('span', { class: 'small muted' }, bytes(blob.size))),
        h('audio', { controls: true, src: lastUrl, preload: 'metadata', class: 'mp3-audio' }),
        h('div', { class: 'mp3-actions' },
          h('a', { class: 'btn primary block', href: lastUrl, download: name }, icon('download'), 'Télécharger le MP3'),
          h('button', { class: 'btn block', onclick: async () => { go('#/ecoute'); const { openUpload } = await import('./listen.js'); setTimeout(() => openUpload({ files: [mp3] }), 350); } }, icon('headphones'), 'Mettre dans l\'Écoute'))));
      toast('MP3 prêt ✓');
    } catch (e) {
      box.replaceChildren();
      if (e.name !== 'AbortError') errToast(e); else toast('Conversion annulée');
    } finally { pick.disabled = false; quality.disabled = false; ctrl = null; }
  });

  return h('div', { class: 'card' },
    h('h3', {}, icon('music'), 'Convertisseur MP4 → MP3'),
    h('p', { class: 'small muted', style: { marginTop: 0 } }, 'Garde seulement le son d\'une vidéo. Tout se fait sur ton appareil : la vidéo n\'est envoyée nulle part.'),
    h('div', { class: 'field' }, h('label', {}, 'Qualité (128 kb/s ≈ 1 Mo par minute)'), quality),
    input, pick, box);
}
