import path from 'node:path';
import { createHash } from 'node:crypto';

export const sha256 = value => createHash('sha256').update(value).digest('hex');
export function slug(value) {
  return String(value ?? '').normalize('NFKD').replace(/\p{Diacritic}/gu,'')
    .toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')
    .slice(0,72).replace(/-+$/,'');
}
export function originalStem(url) {
  let name = path.posix.basename(new URL(url).pathname);
  try { name = decodeURIComponent(name); } catch {}
  return slug(name.replace(/\.[^.]+$/,'').replace(/-\d+x\d+$/i,'').replace(/-scaled$/i,''));
}
export function informative(value) {
  if (!value || /^[\da-f-]{20,}$/.test(value) || /^(?:imagen-de-whatsapp|whatsapp-image|img-|dsc-|dji-|pxl-|cropped-t-)/i.test(value)) return false;
  return !/^(?:img|dsc|dji|pxl|screenshot|image|imagen|foto|render|captura|photo|whatsapp-image|untitled|sin-titulo|picture|picture[0-9]+|p)[-\d]*$/i.test(value)
    && /[a-z]{3}/.test(value);
}
// Verified public-page context for otherwise ambiguous source names.
const sourceLabels = new Map([
  ['/wp-content/uploads/2023/09/cropped-T-11-1.jpg','murus-studio-portada-interiorismo'],
  ['/wp-content/uploads/2023/01/IMG_20220914_202603-2000x1200.jpg','murus-studio-servicios-arquitectura'],
  ['/wp-content/uploads/2023/09/Casa-TK-Mod.jpg','murus-studio-nosotros-casa-tk'],
  ['/wp-content/uploads/2023/09/Para-insta-3-1920x1200.jpg','murus-studio-galeria-interiorismo'],
  ['/wp-content/uploads/2022/09/Memorial-toma-desde-abajo-2-2-scaled.jpg','murus-studio-contacto-memorial'],
  ['/wp-content/uploads/2023/01/Urbanismo.jpg','murus-studio-proceso-creativo-urbanismo'],
  ['/wp-content/uploads/2023/01/112-1-2048x1525.png','murus-studio-proceso-diseno']
]);
export function descriptiveStem(asset, contexts = []) {
  const curated=sourceLabels.get(new URL(asset.url).pathname);
  if(curated)return curated;
  const original = originalStem(asset.url);
  const alt = contexts.map(c=>slug(c.alt)).find(informative);
  const heading = contexts.map(c=>slug(c.heading)).find(informative);
  if (informative(original)) return original;
  if (alt) return alt;
  if (heading) return heading;
  const route = contexts.find(c=>c.route)?.route;
  return route && route !== '/' ? 'murus-studio-'+slug(route) : 'murus-studio-recurso';
}
export function mediaFile(local) {
  const match = /^\/media\/([a-z0-9][a-z0-9._-]*\.[a-z0-9]+)$/i.exec(local ?? '');
  if (!match || match[1].includes('..')) throw new Error('Invalid media path: '+local);
  return match[1];
}
export function namedFile(stem,digest,extension) {
  if (!/^[a-f0-9]{64}$/.test(digest)) throw new Error('Invalid content SHA-256');
  const ext=String(extension).toLowerCase();
  if (!/^\.[a-z0-9]+$/.test(ext)) throw new Error('Invalid extension');
  return slug(stem)+'-'+digest.slice(0,16)+ext;
}
