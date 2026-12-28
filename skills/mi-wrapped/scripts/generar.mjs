// node generar.mjs <carpeta>   Lee datos.json y monta la web en <carpeta>/web (--largo: aunque pase de la medida)
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { createRequire } from 'node:module';
import { RAIZ, argumentos, proyecto, hayFfmpeg, fin } from './comun.mjs';
const Trazos = createRequire(import.meta.url)(path.join(RAIZ, 'plantilla', 'trazos.js'));
const args = argumentos(), dir = proyecto(args), web = path.join(dir, 'web');
let D; try { D = JSON.parse(fs.readFileSync(path.join(dir, 'datos.json'), 'utf8')); } catch (e) { fin('datos.json no es un JSON válido: ' + e.message); }
const mal = [], ojo = [];
fs.mkdirSync(path.join(web, 'img'), { recursive: true });

// ---- Idioma ----
const I = (D.idioma || 'es').toLowerCase();
const T = { ...(I.startsWith('en')
  ? { coge: 'Grab the zero and draw your {sig}.', rueda: 'Scroll down or drag', dedo: 'Swipe', borrar: 'Clear', guardar: 'Save drawing', volver: 'Back to January', meses: 'Months', modoO: 'Dark', modoC: 'Light', hito: 'Milestone', abrir: 'Open pack', otro: 'Open another', verTuit: 'See post', leer: 'Read', repo: 'See repo', ver: 'Open', likes: 'likes', estrellas: 'stars', si: 'Done', no: 'Not done', cuerda: 'Nothing much to tell, so the line stays tight as a string: {dias} days, {dias} notes. Play it.', enlace: 'My profile', comillas: ['“', '”'] }
  : { coge: 'Coge el cero y dibuja tu {sig}.', rueda: 'Baja con la rueda o arrastra', dedo: 'Desliza', borrar: 'Borrar', guardar: 'Guardar dibujo', volver: 'Volver al principio', meses: 'Meses', modoO: 'Oscuro', modoC: 'Claro', hito: 'Hito', abrir: 'Abrir sobre', otro: 'Abrir otro', verTuit: 'Ver tuit', leer: 'Leer', repo: 'Ver repo', ver: 'Abrir', likes: 'likes', estrellas: 'estrellas', si: 'Cumplido', no: 'No cumplido', cuerda: 'Nada que contar, así que la línea se queda tensa como una cuerda: {dias} días, {dias} notas. Tócala.', enlace: 'Mi perfil', comillas: ['«', '»'] }), ...(D.textos || {}) };

// ---- Utilidades ----
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const rico = s => esc(s).replace(/\[(circulo|subraya)\|([^\]]+)\]/g, '<span class="mark" data-mark="$1">$2</span>');
const plano = s => String(s ?? '').replace(/\[(?:circulo|subraya)\|([^\]]+)\]/g, '$1');
const nf = new Intl.NumberFormat(I, { useGrouping: 'always' }), df = new Intl.DateTimeFormat(I, { day: 'numeric', month: 'short', timeZone: 'UTC' });
const anio = +D.anio, sig = anio + 1;
if (!(anio > 2000 && anio < 2100)) mal.push('Falta "anio", por ejemplo 2026.');
if (!String(anio).includes('0') || !String(sig).includes('0')) mal.push('El año necesita un cero.');
const url = (h, donde) => { if (!h) return ''; if (!/^(https?:\/\/|\/|#|\.\/|mailto:)/i.test(h)) mal.push(`${donde}: el enlace "${h}" tiene que empezar por https://`); return esc(h); };
const ext = h => /^https?:/i.test(h) ? ' target="_blank" rel="noopener"' : '';
const cuando = (x, donde) => {
  if (x.fecha && (!/^\d{4}-\d\d-\d\d$/.test(x.fecha) || isNaN(+new Date(x.fecha)))) { mal.push(`${donde}: la fecha "${x.fecha}" va como 2026-03-12`); return ''; }
  if (x.fecha && +x.fecha.slice(0, 4) !== anio) ojo.push(`${donde}: la fecha ${x.fecha} no es de ${anio}`);
  return esc(x.fechaTexto ?? (x.fecha ? df.format(new Date(x.fecha)).replace('.', '') : ''));
};

// ---- Imágenes: se copian más pequeñas y sin metadatos (las fotos del móvil guardan dónde las hiciste) ----
const ff = hayFfmpeg(), imgs = new Map();
function mide(f) {
  const b = fs.readFileSync(f);
  if (b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b[0] === 0xff && b[1] === 0xd8) for (let i = 2; i < b.length - 9;) { if (b[i] !== 0xff) { i++; continue; } const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; if (m === 0xff || m === 1 || m >= 0xd0 && m <= 0xd8) { i += m === 0xff ? 1 : 2; continue; } i += 2 + b.readUInt16BE(i + 2); }
  const s = b.toString('utf8', 0, 3000), v = s.match(/viewBox="[\d.-]+[ ,]+[\d.-]+[ ,]+([\d.]+)[ ,]+([\d.]+)"/), wh = [s.match(/<svg[^>]*\swidth="([\d.]+)"/), s.match(/<svg[^>]*\sheight="([\d.]+)"/)];
  if (v) return [+v[1], +v[2]]; if (wh[0] && wh[1]) return [+wh[0][1], +wh[1][1]];
  if (b.toString('latin1', 0, 3) === 'GIF') return [b.readUInt16LE(6), b.readUInt16LE(8)];
  return null;
}
function img(n, donde) {
  if (imgs.has(n)) return imgs.get(n);
  const f = path.resolve(dir, 'img', n), base = path.basename(n);
  if (!f.startsWith(path.join(dir, 'img') + path.sep) || !fs.existsSync(f)) { mal.push(`${donde}: no está la imagen img/${n}`); return { src: '', s: [4, 3] }; }
  const e = path.extname(n).toLowerCase(); let out = 'img/' + base;
  if (/\.(jpe?g|png|webp|heic|avif|bmp|tiff?)$/.test(e)) {
    if (ff) {
      out = 'img/' + base.slice(0, -e.length) + '-' + e.slice(1) + '.jpg'; const dst = path.join(web, out);
      if (!fs.existsSync(dst) || fs.statSync(dst).mtimeMs < fs.statSync(f).mtimeMs) {
        const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, '-map_metadata', '-1', '-frames:v', '1', '-vf', "scale='min(1400,iw)':-2:flags=lanczos", '-q:v', '4', dst], { encoding: 'utf8' });
        if (r.status) mal.push(`${donde}: no puedo leer img/${n}. Conviértela a JPG o PNG.`);
      }
    } else if (/\.(heic|tiff?)$/.test(e)) mal.push(`${donde}: img/${n} no se ve en el navegador. Conviértela a JPG.`);
    else { fs.copyFileSync(f, path.join(web, out)); ojo.push(`img/${n} se copia tal cual, con sus metadatos (puede llevar la ubicación). Con ffmpeg instalado se limpian solos.`); }
  } else fs.copyFileSync(f, path.join(web, out));
  const r = { src: encodeURI(out), s: (fs.existsSync(path.join(web, out)) && mide(path.join(web, out))) || (ojo.push(`No sé cuánto mide img/${n}; la trato como 4:3`), [4, 3]) };
  imgs.set(n, r); return r;
}
const im = (n, alt, donde, borde) => { const i = img(n, donde); return `<img src="${esc(i.src)}" alt="${esc(alt)}" width="${Math.round(i.s[0])}" height="${Math.round(i.s[1])}" loading="lazy" draggable="false"${borde ? ' class="borde"' : ''}>`; };
const ratio = (n, donde) => { const s = img(n, donde).s; return s[0] / s[1]; };

// ---- Piezas ----
const HRT = '<svg class="hrt" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.6C6.2 16.3 2.9 12.9 2.9 8.900c0-2.9 2.1-4.9 4.7-4.9 1.9 0 3.5 1 4.4 2.800C12.9 5 14.5 4 16.4 4c2.6 0 4.7 2 4.7 4.9 0 4-3.3 7.4-9.1 11.700z"/></svg>';
const EST = 'M12 3.200l2.6 6 6.4.6-4.9 4.2 1.5 6.300L12 17l-5.6 3.3 1.5-6.300L3 9.800l6.4-.6z', STR = `<svg class="hrt" viewBox="0 0 24 24" aria-hidden="true"><path d="${EST}"/></svg>`;
function likes(x, donde, tope = 9) {
  const f = cuando(x, donde), n = x.likes ?? x.estrellas, st = x.likes == null && x.estrellas != null;
  if (n == null) return f ? `<span class="src"><span class="dt">${f}</span></span>` : '';
  if (!Number.isInteger(n) || n < 0) { mal.push(`${donde}: los likes van como número entero`); return ''; }
  // El tamaño depende de lo que suele gustar lo tuyo, no de una cifra fija
  const ls = Math.min(tope, 3.2 + Math.max(0, Math.log10(Math.max(1, n) / MEDIA)) * 3.1);
  return `<span class="src" style="--ls:${ls.toFixed(2)}">${st ? STR : HRT}<b data-n="${n}">${nf.format(n)}</b><span class="dt"><span class="vh">${st ? T.estrellas : T.likes}, </span>${f}</span></span>`;
}
const todos = [...(D.meses || []), { items: D.balance || [] }].flatMap(m => m.items || []);
const ns = todos.map(x => x.likes).filter(n => n > 0).sort((a, b) => a - b), MEDIA = Math.max(5, (ns[Math.floor(ns.length / 3)] || 50) * .7);
const norm = s => plano(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
let carta = 0;

const P = {
  tuit(x, d) {
    if (!x.texto) mal.push(`${d}: falta "texto"`);
    const lit = x.literal !== false, len = plano(x.texto).length;
    if (lit && !x.original) ojo.push(`${d}: va entre comillas y no tiene "original" para comprobar que es literal`);
    if (lit && x.original) for (const t of plano(x.texto).split(/\[?(?:…|\.\.\.)\]?/)) if (norm(t) && !norm(x.original).includes(norm(t))) mal.push(`${d}: "${t.trim()}" no está así en el original. Corrígelo o pon "literal": false`);
    if (len > 240) ojo.push(`${d}: ${len} letras. Se lee mejor por debajo de 180; recorta con […]`);
    const cl = x.grande ? 'big' : x.foto || len > 170 ? 'sm' : '', [a, z] = lit ? T.comillas : ['', ''];
    const w = x.grande ? (len > 90 ? 72 : 58) : len > 150 ? 58 : len > 90 ? 54 : 46;
    const cu = x.efecto === 'dudas' ? `<p class="typed"><span class="ghost">${esc(a + plano(x.texto) + z)}</span><span class="live" aria-hidden="true"></span></p>` : `<p>${a}${rico(x.texto)}${z}</p>`;
    const dentro = `${cu}${likes(x, d)}`, peek = x.img ? ` data-peek="${esc(img(x.img, d).src)}"` : '';
    const go = x.enlace ? `<a class="go" href="${url(x.enlace, d)}"${ext(x.enlace)} data-go="${esc(T.verTuit)}"${peek}>${dentro}</a>` : `<div class="go"${peek ? ' data-go=""' + peek : ''}>${dentro}</div>`;
    let h = `<blockquote class="i q ${cl}"${x.fecha ? ` data-d="${esc(x.fecha)}"` : ''}>${go}</blockquote>`;
    if (x.foto && x.img) { const r = ratio(x.img, d); h = foto({ img: x.img, alt: x.alt, enlace: x.enlace }, d) + h; return { h, w: Math.min(56, Math.max(28, 33 * r)), y: 8 }; }
    return { h, w, y: 9, corto: true };
  },
  texto(x, d) { return { h: `<div class="i t${x.grande ? ' big' : ''}"><div class="go">${String(x.texto || '').split('\n').filter(Boolean).map(l => `<p>${rico(l)}</p>`).join('')}</div></div>`, w: x.grande ? 58 : 46, y: 10, corto: true }; },
  foto(x, d) { const r = ratio(x.img, d); return { h: foto(x, d), w: Math.min(58, Math.max(26, (x.pie ? 38 : 42) * r)), y: 8 }; },
  tarjeta(x, d) {
    if (!x.img || !x.titulo) mal.push(`${d}: una tarjeta necesita "img" y "titulo"`);
    const tag = x.etiqueta || 'Web', go = /art|post|essay/i.test(tag) ? T.leer : /repo|skill/i.test(tag) ? T.repo : T.ver, el = x.enlace ? 'a' : 'div', r = ratio(x.img, d), baja = carta++ % 2 && 44 / r < 27;
    return { h: `<${el} class="i f tar" style="--r:${baja ? 1 : -1}deg" data-p="${baja ? .07 : .04}"${x.enlace ? ` href="${url(x.enlace, d)}"${ext(x.enlace)} data-go="${esc(go)}"` : ''}><span class="go"><span class="in">${im(x.img, '', d, 1)}<span class="tag">${esc(tag)}</span></span><span class="ti">${esc(x.titulo)}</span>${likes(x, d, 4.6)}</span></${el}>`, w: Math.min(46, 34 * r), y: baja ? 34 : 12 };
  },
  hito(x, d) {
    if (!x.titulo) mal.push(`${d}: un hito necesita "titulo"`);
    if (plano(x.titulo).length > 70) ojo.push(`${d}: el título del hito es largo; mejor una línea o dos`);
    const el = x.enlace ? 'a' : 'div';
    return { h: `<${el} class="i hito"${x.fecha ? ` data-d="${esc(x.fecha)}"` : ''}${x.enlace ? ` href="${url(x.enlace, d)}"${ext(x.enlace)} data-go="${esc(T.ver)}"` : ''}><span class="pole"></span><span class="lb"><strong>${esc(x.titulo)}</strong><span class="hd">${cuando(x, d)}</span></span></${el}>`, w: 38, y: 0 };
  },
  lista(x, d) {
    const M = { true: `<svg class="vv" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 13.500c2 1.6 3.8 3.7 5.2 6.200C11.3 13 15 7.6 21 3.5"/></svg><span class="vh">${T.si}: </span>`, false: `<svg class="vv" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 4.800c5 4.2 10 9 15 14.700M19.3 4.200C14.5 8.7 9.5 14 5 19.8"/></svg><span class="vh">${T.no}: </span>` };
    if ((x.puntos || []).length > 6) ojo.push(`${d}: más de 6 puntos no caben en pantalla`);
    return { h: `<div class="i lista"${x.fecha ? ` data-d="${esc(x.fecha)}"` : ''}><div class="go">${x.titulo ? `<p class="h">${esc(x.titulo)}</p>` : ''}<ul>${(x.puntos || []).map((p, i) => `<li style="--n:${i}">${M[p.hecho] || ''}<span>${esc(p.texto ?? p)}${p.nota ? `<small>${esc(p.nota)}</small>` : ''}</span></li>`).join('')}</ul>${likes(x, d)}</div></div>`, w: 66, y: 8 };
  },
  contador(x, d) {
    const a = x.datos || [];
    if (a.length < 2 || a.some((p, i) => !/^\d{4}-\d\d-\d\d$/.test(p[0]) || !(p[1] >= 0) || i && p[0] < a[i - 1][0])) { mal.push(`${d}: "datos" va como [["2026-05-12", 0], ["2026-05-20", 1200]], en orden`); return null; }
    if (++contadores > 1) mal.push(`${d}: solo puede haber un contador`);
    return { h: `<div class="i count"><b>${nf.format(a.at(-1)[1])}</b><span>${esc(x.texto)}</span><span class="cuando"></span></div>`, w: 166, y: 9, ancha: true, clase: 'contador', data: ` data-datos='${esc(JSON.stringify(a))}'` };
  },
  estrellas(x, d) { const n = Math.min(400, x.numero | 0); if (!n) mal.push(`${d}: falta "numero"`); return { h: `<div class="i stars" role="img" aria-label="${n} ${esc(T.estrellas)}">${Array.from({ length: n }, (_, i) => `<i style="--n:${(i * 97 % n / n).toFixed(3)}"><svg viewBox="0 0 24 24"><path d="${EST}"/></svg></i>`).join('')}</div>`, w: 84, y: 30 }; },
  sobre(x, d) {
    if ((x.cromos || []).length < 5) mal.push(`${d}: el sobre necesita al menos 5 cromos`);
    const c = (x.cromos || []).map(k => ({ nombre: k.nombre, rareza: k.rareza, img: img(k.img, d).src }));
    return { h: `<div class="i album" data-cromos='${esc(JSON.stringify(c)).replace(/'/g, '&#39;')}'><button class="pack" type="button"><strong>${anio}</strong><span class="lb">${esc(T.abrir)}</span></button></div>`, w: 104, y: 4, ancha: true };
  },
  dibujo(x, d) { return { h: '', w: 20, y: 0, ancha: true }; }
};
let contadores = 0, giro = 0;
function foto(x, d) {
  if (!x.alt) ojo.push(`${d}: ponle "alt" a la foto (qué se ve), para quien no la ve`);
  const el = x.enlace ? 'a' : 'div', r = [-1.5, 2, -2.5, 1.5][giro++ % 4];
  return `<${el} class="i f" style="--r:${r}deg" data-p="${[.04, .06, .08][giro % 3]}"${x.enlace ? ` href="${url(x.enlace, d)}"${ext(x.enlace)} data-go="${esc(T.ver)}"` : ''}><span class="go"><span class="in">${im(x.img, x.alt || '', d, x.borde)}</span>${x.pie ? `<span class="cap">${esc(x.pie)}</span>` : ''}</span></${el}>`;
}
function columna(x, d) {
  if (!P[x.tipo]) { mal.push(`${d}: no conozco el tipo "${x.tipo}". Los que hay: ${Object.keys(P).join(', ')}`); return null; }
  if (['foto'].includes(x.tipo) && !x.img) { mal.push(`${d}: falta "img"`); return null; }
  const c = P[x.tipo](x, d); if (c && x.dibujo) { try { Trazos.dame(x.dibujo, D.dibujos); c.dib = x; } catch (e) { mal.push(`${d}: ${e.message}. Los que hay: ${Trazos.nombres.join(', ')} y palabra:loquesea`); } }
  return c && { ...c, tipo: x.tipo, corte: x.video === false };
}
const attr = c => `${c.dib ? ` data-dibujo="${esc(c.dib.dibujo)}"${c.dib.anima ? ` data-anima="${esc(c.dib.anima)}"` : ''}` : ''}${c.data || ''}${c.corte ? ' data-novideo' : ''}`;
const col = c => `<div class="col${c.ancha ? ' ancha' : ''}${c.clase ? ' ' + c.clase : ''}" data-tipo="${c.tipo}" style="--w:${c.w.toFixed(1)};--y:${c.y}"${attr(c)}>${c.h}</div>`;

// Los hitos comparten columna con la pieza de al lado, si no lleva dibujo: ocupan poco y así el recorrido no se alarga
function junta(cs) {
  const cabe = c => c && ['tuit', 'foto', 'tarjeta', 'texto'].includes(c.tipo) && !c.dib && !c.hito && !c.corte;
  for (let i = 0; i < cs.length; i++) if (cs[i].tipo === 'hito' && !cs[i].corte) {
    const q = [cs[i - 1], cs[i + 1]].find(cabe); if (!q) continue;
    q.h += cs[i].h; q.hito = true; q.corto = false; q.w = Math.max(q.w, 34); if (q.tipo === 'tarjeta') q.y = 12; cs.splice(i--, 1);
  }
  return cs;
}

// ---- Meses ----
const mf = new Intl.DateTimeFormat(I, { month: 'long', timeZone: 'UTC' }), porMes = new Map();
for (const m of D.meses || []) { if (!(m.mes >= 1 && m.mes <= 12)) mal.push(`"mes" va de 1 a 12 (hay un ${m.mes})`); else if (porMes.has(m.mes)) mal.push(`El mes ${m.mes} está dos veces`); else porMes.set(m.mes, m); }
if (!porMes.size) mal.push('No hay ningún mes en "meses".');
const ult = Math.max(...porMes.keys(), 1); let M = '', ancho = 0;
for (let n = 1; n <= ult; n++) {
  const m = porMes.get(n) || { items: [] }, dias = new Date(Date.UTC(anio, n, 0)).getUTCDate();
  let nom = mf.format(new Date(Date.UTC(anio, n - 1, 1))); nom = nom[0].toUpperCase() + nom.slice(1);
  const cuerda = !(m.items || []).length || m.cuerda, its = [...(m.items || [])];
  if (cuerda) its.unshift({ tipo: 'texto', texto: m.texto || T.cuerda.replaceAll('{dias}', dias) });
  // El dibujo del mes va bajo la primera pieza corta que no tenga uno
  if (m.dibujo && !cuerda) { const i = its.findIndex(x => ['tuit', 'texto'].includes(x.tipo) && !x.dibujo && !x.foto && plano(x.texto).length < 130); if (i >= 0) its[i] = { ...its[i], dibujo: m.dibujo, anima: m.anima }; else its.push({ tipo: 'dibujo', dibujo: m.dibujo, anima: m.anima }); }
  const cs = junta(its.map((x, i) => columna(x, `${nom}, pieza ${i + 1}`)).filter(Boolean));
  // El nombre del mes lleva debajo la primera pieza, si es corta y no tiene dibujo
  const a = cs[0]?.corto && !cs[0].corte && !cs[0].dib && !its[0].grande ? cs.shift() : null;
  ancho += 16 + (a ? a.w : 45) + cs.reduce((n, c) => n + 11 + Math.max(c.w, c.dib ? Trazos.dame(c.dib.dibujo, D.dibujos).ancho * .9 : 0), 0);
  M += `<section class="s${cuerda ? ' cuerda' : ''}" id="mes-${n}" data-mes="${n}" data-dias="${dias}" aria-label="${esc(nom)}">\n<div class="col mes" data-tipo="mes" style="--w:${a ? a.w.toFixed(1) : 40}"><h2 class="month">${esc(nom)}</h2>${a ? a.h : ''}</div>\n${cs.map(col).join('\n')}\n</section>\n\n`;
}
if (D.balance?.length) M += `<section class="s" id="balance">\n${D.balance.map((x, i) => columna(x, `balance, pieza ${i + 1}`)).filter(Boolean).map(col).join('\n')}\n</section>\n\n`;

// ---- Medida: con más de esto, el recorrido se hace largo ----
const largo = [], quita = [], piezas = m => (m.items || []).filter(x => !['hito', 'dibujo'].includes(x.tipo)), nomMes = n => mf.format(new Date(Date.UTC(anio, n - 1, 1)));
const fuerte = [...porMes.values()].sort((a, b) => piezas(b).length - piezas(a).length)[0];
for (const m of porMes.values()) {
  const p = piezas(m), tope = m === fuerte ? 4 : 3; if (p.length <= tope) continue;
  largo.push(`${nomMes(m.mes)} tiene ${p.length} piezas (máximo ${tope}${m === fuerte ? ', y solo en el mes fuerte' : ''})`);
  [...p].sort((a, b) => (a.likes ?? a.estrellas ?? 1e9) - (b.likes ?? b.estrellas ?? 1e9)).slice(0, p.length - tope).forEach(x => quita.push(`${nomMes(m.mes)}: ${x.tipo} «${plano(x.titulo || x.texto || x.pie || x.img).slice(0, 60)}»${x.likes != null ? ` (${x.likes} likes)` : ''}`));
}
const nh = todos.filter(x => x.tipo === 'hito').length, pant = (ancho + (D.balance || []).length * 70 + 366) / 183;
if (nh > 10) largo.push(`hay ${nh} hitos (entre 8 y 10; si todo es un hito, ninguno lo es)`);
if ((D.balance || []).length > 2) largo.push('el balance tiene más de 2 piezas');
if (pant > 22) largo.push(`el recorrido ocupa unas ${Math.round(pant)} pantallas de escritorio (la medida es 20)`);

// ---- Aspecto ----
const BASES = JSON.parse(fs.readFileSync(path.join(RAIZ, 'plantilla', 'aspectos.json'), 'utf8')), ap = D.aspecto || {};
if (!BASES[ap.base]) mal.push(`Elige un aspecto: "aspecto": { "base": "…" }. Hay ${Object.keys(BASES).join(', ')}, y encima puedes cambiar colores y letra.`);
const E = { ...BASES[ap.base] || Object.values(BASES)[0], ...ap }, C = { claro: { ...E.claro, ...ap.claro }, oscuro: E.oscuro === null ? null : { ...E.oscuro, ...ap.oscuro } };
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const con = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const reglas = {};
for (const [k, c] of Object.entries(C)) if (c) {
  for (const n of ['fondo', 'tinta', 'acento']) if (!/^#[0-9a-f]{6}$/i.test(c[n] || '')) { mal.push(`aspecto.${k}.${n} va como #rrggbb`); c[n] = '#888888'; }
  const so = c.sobreAcento || (con(c.fondo, c.acento) >= con(c.tinta, c.acento) ? c.fondo : c.tinta);
  if (con(c.tinta, c.fondo) < 4.5) mal.push(`Modo ${k}: el texto no se lee bien sobre el fondo (contraste ${con(c.tinta, c.fondo).toFixed(1)}, mínimo 4,5)`);
  if (con(so, c.acento) < 4.5) ojo.push(`Modo ${k}: el texto sobre el color de acento se lee justo (contraste ${con(so, c.acento).toFixed(1)})`);
  reglas[k] = `--fondo:${c.fondo};--tinta:${c.tinta};--acento:${c.acento};--sobre-acento:${so};--trazo:${c.trazo || c.acento};--raya:color-mix(in srgb, ${c.tinta} 45%, transparent)`;
}
const modo = C.oscuro ? E.modo || 'claro' : 'claro', fam = f => `'${String(f).replace(/[^\p{L}\p{N} -]/gu, '')}'`, resp = E.respaldo || 'system-ui, sans-serif';
fs.rmSync(path.join(web, 'index.html'), { force: true });
if (mal.length) { console.error('\nNo genero la web hasta arreglar esto en datos.json:\n' + mal.map(m => '  - ' + m).join('\n') + '\n'); process.exit(1); }

if (largo.length && !args.largo) {
  console.error('\nEs demasiado largo:\n' + largo.map(m => '  - ' + m).join('\n') + (quita.length ? '\nPara empezar, quitaría esto, que es lo que menos gustó:\n' + quita.map(m => '  - ' + m).join('\n') : '') + '\nDecide con la persona qué se queda. Si lo quiere así de largo, añade --largo.\n');
  process.exit(3);
}

function escribe() {
  const css = `/* Sale de "aspecto" en datos.json */\n:root{${reglas.claro};--fuente:${fam(E.fuente)}, ${resp};--titulos:${fam(E.titulos || E.fuente)}, ${resp};--peso:${+E.peso || 400};--apretado:${+E.apretado || 0}em}\n${reglas.oscuro ? `:root[data-tema="oscuro"]{${reglas.oscuro}}\n` : ''}`;
  const g = [...new Set([E.fuente, E.titulos].filter(Boolean))].map(f => `family=${encodeURIComponent(f).replace(/%20/g, '+')}${f === E.titulos || !E.titulos ? `:wght@${[...new Set([400, +E.peso || 400])].sort((a, b) => a - b).join(';')}` : ''}`).join('&');
  const cero = (y, id) => { const s = String(y), i = s.indexOf('0'); return `<span class="n">${s.slice(0, i)}</span><span class="o" id="${id}"></span><span class="n">${s.slice(i + 1)}</span>`; };
  const cfg = { anio, idioma: I, cero: +E.cero || .08, grosor: +E.grosor || 1, dibujos: D.dibujos || {}, garabatos: D.garabatos || ['corazon', 'estrella', 'cohete'], textos: { hito: T.hito, otro: T.otro } };
  cfg.garabatos.forEach(n => Trazos.dame(n, D.dibujos));
  const V = {
    LANG: esc(I), TEMA: modo === 'auto' ? '' : ` data-tema="${modo}"`, TITULO: esc(D.titulo || `${anio}${D.nombre ? ' · ' + D.nombre : ''}`), DESC: esc(D.descripcion || plano(D.entradilla)), ICONO: encodeURIComponent(C.claro.acento), FUENTES: E.local ? '' : `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="https://fonts.googleapis.com/css2?${esc(g)}&amp;display=swap" rel="stylesheet">`,
    AUTO: modo === 'auto' ? ";document.documentElement.dataset.tema=matchMedia('(prefers-color-scheme: dark)').matches?'oscuro':'claro'" : '', NOMBRE: esc(D.nombre), MODO: C.oscuro ? `<button id="modo" type="button">${esc(T.modoC)} / ${esc(T.modoO)}</button>` : '', ANIO: anio, SIG: sig, ENTRADILLA: rico(D.entradilla), CIERRE: rico(D.cierre), CEROA: cero(anio, 'cero'), CEROB: cero(sig, 'cero2'), MESES: M,
    ENLACE: D.enlace ? `<a href="${url(D.enlace, 'enlace')}"${ext(D.enlace)}>${esc(D.usuario || T.enlace)}</a>` : `<span>${esc(D.usuario)}</span>`, CONFIG: JSON.stringify(cfg).replace(/</g, '\\u003c'),
    T_RUEDA: esc(T.rueda), T_DEDO: esc(T.dedo), T_COGE: esc(T.coge.replace('{sig}', sig)), T_BORRAR: esc(T.borrar), T_GUARDAR: esc(T.guardar), T_VOLVER: esc(T.volver), T_MESES: esc(T.meses)
  };
  const html = fs.readFileSync(path.join(RAIZ, 'plantilla', 'index.html'), 'utf8').replace(/@@(\w+)@@/g, (_, k) => V[k] ?? '');
  for (const f of ['estilos.css', 'app.js', 'trazos.js']) fs.copyFileSync(path.join(RAIZ, 'plantilla', f), path.join(web, f));
  fs.writeFileSync(path.join(web, 'aspecto.css'), css); fs.writeFileSync(path.join(web, 'index.html'), html);
}
escribe();
if (ojo.length) console.log('Para revisar:\n' + ojo.map(m => '  - ' + m).join('\n'));
console.log(`Web lista en ${web} (${porMes.size} meses, ${todos.length - nh} piezas, ${nh} hitos, unas ${Math.round(pant)} pantallas)`);
