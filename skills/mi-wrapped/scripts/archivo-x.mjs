// Saca los tuits de un año del archivo que X te deja descargar. Solo abre tweets.js, note-tweet.js y tus imágenes: ni mensajes, ni contactos.
//   node archivo-x.mjs <archivo descomprimido> <carpeta del wrapped> [--anio 2026] [--usuario tu_usuario] [--por-mes 12] [--respuestas]
//   node archivo-x.mjs <archivo descomprimido> <carpeta del wrapped> --copia ID,ID     copia a img/ las imágenes de esos tuits
import fs from 'node:fs'; import path from 'node:path';
import { argumentos, fin } from './comun.mjs';
const o = argumentos(), [src, dst] = o._; if (!src || !dst) fin('Uso: node archivo-x.mjs <archivo descomprimido> <carpeta del wrapped> [--anio 2026] [--usuario tu_usuario]');
const base = fs.existsSync(path.join(src, 'data')) ? path.join(src, 'data') : src, hay = fs.existsSync(base) ? fs.readdirSync(base) : fin('No existe ' + src);
const lee = re => hay.filter(f => re.test(f)).flatMap(f => { const s = fs.readFileSync(path.join(base, f), 'utf8'); return JSON.parse(s.slice(s.indexOf('['))); });
const crudos = lee(/^tweets?(-part\d+)?\.js$/).map(t => t.tweet || t); if (!crudos.length) fin(`No encuentro tweets.js en ${base}`);
const limpia = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim(), largos = lee(/^note-tweet(-part\d+)?\.js$/).map(n => n.noteTweet || n);
const datos = path.join(dst, 'datos.json'), anio = +(o.anio || (fs.existsSync(datos) && JSON.parse(fs.readFileSync(datos, 'utf8')).anio) || new Date().getFullYear());
const mios = new Set(crudos.map(t => t.id_str)), dirM = path.join(base, hay.find(f => /^tweets?_media$/.test(f)) || 'tweets_media'), med = fs.existsSync(dirM) ? fs.readdirSync(dirM) : [];
const T = crudos.map(t => {
  const d = new Date(t.created_at); let s = t.full_text || t.text || '';
  for (const m of t.extended_entities?.media || t.entities?.media || []) s = s.replace(m.url, '');
  for (const l of t.entities?.urls || []) s = s.replace(l.url, l.expanded_url);
  s = limpia(s);
  // Los tuits largos vienen cortados; el texto entero está en otro fichero
  const n = largos.find(n => Math.abs(new Date(n.createdAt) - d) < 5000 && limpia(n.core?.text || '').slice(0, 40) === s.slice(0, 40));
  return { id: t.id_str, d, rt: /^RT @/.test(s), resp: !!t.in_reply_to_status_id_str && !mios.has(t.in_reply_to_status_id_str), original: n ? limpia(n.core.text) : s, likes: +t.favorite_count || 0, rts: +t.retweet_count || 0, imagenes: med.filter(f => f.startsWith(t.id_str + '-')) };
});
if (o.copia) {
  fs.mkdirSync(path.join(dst, 'img'), { recursive: true });
  for (const id of String(o.copia).split(',')) { const t = T.find(t => t.id === id.trim()); if (!t) { console.log(id + ': no está en el archivo'); continue; } const f = t.imagenes.filter(f => /\.(jpe?g|png|webp|gif)$/i.test(f)); f.forEach((n, i) => { const a = `${t.id}-${i + 1}${path.extname(n)}`; fs.copyFileSync(path.join(dirM, n), path.join(dst, 'img', a)); console.log('img/' + a); }); if (!f.length) console.log(id + ': sin imágenes'); }
  process.exit(0);
}
const del = T.filter(t => t.d.getFullYear() === anio && !t.rt && (o.respuestas || !t.resp)), por = +(o['por-mes'] || 12), dos = n => String(n).padStart(2, '0');
const sale = {}; for (let m = 0; m < 12; m++) { const l = del.filter(t => t.d.getMonth() === m).sort((a, b) => b.likes - a.likes).slice(0, por); if (l.length) sale[m + 1] = l.map(t => ({ id: t.id, fecha: `${t.d.getFullYear()}-${dos(m + 1)}-${dos(t.d.getDate())}`, likes: t.likes, retuits: t.rts, original: t.original, enlace: o.usuario ? `https://x.com/${String(o.usuario).replace('@', '')}/status/${t.id}` : `https://x.com/i/status/${t.id}`, imagenes: t.imagenes.length })); }
fs.mkdirSync(path.join(dst, 'fuentes'), { recursive: true }); const f = path.join(dst, 'fuentes', 'tuits.json'); fs.writeFileSync(f, JSON.stringify(sale, null, 1));
console.log(`${del.length} tuits tuyos en ${anio}. Los ${por} con más likes de cada mes están en ${f}`);
