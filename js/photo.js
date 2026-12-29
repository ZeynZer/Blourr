// Photo de profil : choisir, envoyer, et la proposer une fois à ceux qui n'en ont pas
import { h, icon, toast, errToast, avatar, sheet } from './ui.js';
import { sb, state, putUrls, putFile, removeKeys } from './api.js';
import { resizeImage } from './media.js';

export const choosePhoto = () => new Promise((res) => {
  const inp = h('input', { type: 'file', accept: 'image/*', style: { display: 'none' } });
  inp.addEventListener('change', () => { res(inp.files[0]); inp.remove(); });
  document.body.append(inp); inp.click();
});

export async function setPhoto(file) {
  if (!file) return false;
  if (state.configured === false) { errToast('Le stockage n\'est pas encore configuré.'); return false; }
  const p = state.profile;
  try {
    toast('Envoi de la photo…');
    const { blob } = await resizeImage(file, { mode: 'cover', w: 480, h: 480, q: 0.86 });
    const key = `g/${p.id}/avatar_${Date.now().toString(36)}.jpg`;
    const urls = await putUrls([key]);
    await putFile(urls[key], blob, 'image/jpeg');
    const old = p.avatar_key;
    const { error } = await sb.from('profiles').update({ avatar_key: key }).eq('id', p.id);
    if (error) throw error;
    p.avatar_key = key;
    if (old) removeKeys([old]).catch(() => {});
    toast('Photo mise à jour');
    return true;
  } catch (e) { errToast(e); return false; }
}

const ASKED = 'blourr-photo-ask';
export function offerPhoto(onDone) {
  const p = state.profile;
  try {
    if (!p || p.avatar_key || localStorage.getItem(ASKED) === p.id) return;
    localStorage.setItem(ASKED, p.id);
  } catch { return; }
  sheet((close) => [
    h('div', { class: 'photo-ask' }, h('div', { class: 'avatar-edit' }, avatar(p, 'xl'), h('div', { class: 'cam' }, icon('images'))),
      h('h2', {}, 'Ajoute ta photo'),
      h('p', { class: 'muted' }, 'La famille te reconnaîtra ici et dans les mini-jeux.')),
    h('button', { class: 'btn primary block', onclick: async () => { const pick = choosePhoto(); close(); if (await setPhoto(await pick)) onDone?.(p); } }, icon('images'), 'Choisir une photo'),
    h('button', { class: 'btn block', style: { marginTop: '8px' }, onclick: close }, 'Plus tard'),
  ]);
}
