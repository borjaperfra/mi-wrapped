// Dura entre 60 y 80 segundos si no dices otra cosa.
// Graba tu wrapped como vídeo, fotograma a fotograma y con un reloj propio: sale fluido aunque el ordenador sea lento.
//   node grabar.mjs <carpeta> [--vertical] [--segundos 70] [--fps 30] [--musica alegre|tranquila|nocturna|no] [--semilla 7]
//                   [--audio mi-pista.mp3] [--procesos 3] [--fotos]      (--fotos: solo una captura por parada, para revisar antes)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn, spawnSync } from 'node:child_process';
import { argumentos, proyecto, sirve, abre, hayFfmpeg, fin } from './comun.mjs';
import { compone, CARACTER } from './musica.mjs';
const o = argumentos(), dir = proyecto(o), web = path.join(dir, 'web'), out = path.join(dir, 'video');
if (!fs.existsSync(path.join(web, 'index.html'))) fin('Primero genera la web con generar.mjs');
if (!hayFfmpeg()) fin('Para el vídeo hace falta ffmpeg en el PATH.');
const F = o.vertical ? { ancho: 540, alto: 960, escala: 2 } : { ancho: 1280, alto: 720, escala: 1.5 }, nombre = o.vertical ? 'vertical' : 'horizontal';
const fps = +(o.fps || 30), car = CARACTER[o.musica] ? o.musica : 'alegre', pulso = 60 / CARACTER[car].bpm, k = Math.max(1, +(o.procesos || Math.min(3, Math.max(1, os.cpus().length >> 2))));
if (o.musica && o.musica !== 'no' && !CARACTER[o.musica]) fin('--musica puede ser: ' + Object.keys(CARACTER).join(', ') + ' o no');
if (o.audio && !fs.existsSync(o.audio)) fin('No encuentro ' + o.audio);
fs.mkdirSync(out, { recursive: true });

// ---- Dentro de la página, antes que nada: el tiempo solo avanza cuando lo decimos ----
function reloj() {
  let now = 0, seq = 0, seed = 7; const raf = new Map(), timers = new Map(), anims = new WeakMap(), real = requestAnimationFrame.bind(window);
  window.__video = true; window.AudioContext = window.webkitAudioContext = undefined;
  performance.now = () => now;
  Math.random = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
  window.requestAnimationFrame = f => { raf.set(++seq, f); return seq; }; window.cancelAnimationFrame = i => raf.delete(i);
  window.setTimeout = (f, ms = 0, ...a) => { timers.set(++seq, { f, a, at: now + Math.max(0, +ms || 0) }); return seq; }; window.clearTimeout = i => { timers.delete(i); };
  window.__reloj = {
    pinta: () => new Promise(r => real(() => real(r))),
    avanza(to) {
      for (let n = 0; n < 5000; n++) { let k = null; for (const [i, t] of timers) if (t.at <= to && (k === null || t.at < timers.get(k).at)) k = i; if (k === null) break; const t = timers.get(k); timers.delete(k); now = Math.max(now, t.at); try { t.f(...t.a); } catch (e) { console.error(e); } }
      now = to; const q = [...raf.values()]; raf.clear(); for (const f of q) try { f(now); } catch (e) { console.error(e); }
      for (const a of document.getAnimations()) { if (!anims.has(a)) { anims.set(a, now); a.pause(); } const c = now - anims.get(a), end = a.effect.getComputedTiming().endTime; if (c >= end) a.finish(); else a.currentTime = c; }
    }
  };
}
// ---- El guion sale solo: junta lo que cabe en pantalla y le da el tiempo que se tarda en leerlo ----
function guion(pulso, pide) {
  const M = __wrapped.medidas(), vu = M.vu, cs = __wrapped.columnas().filter(c => c.w > 0), P = [], maxS = M.max / M.u, an = vu < 100 ? .94 : .86;
  let g = null, paso = false; const cierra = () => { if (g) P.push(g); g = null; };
  const lee = c => (c.palabras ? .3 + c.palabras / 4 : 0) + (c.foto ? .9 : 0) + (c.titulo ? .4 : 0) + (c.dibujo ? .8 : 0) + ({ sobre: 4.6, estrellas: 1}[c.tipo] || 0);
  for (const c of cs) {
    const s = document.getElementById(c.mes), cu = s.classList.contains('cuerda') && c.titulo, a = c.x, b = Math.max(c.x + c.w, c.dibujo ? c.dibujo[1] : 0);
    if (c.tipo === 'contador') { cierra(); P.push({ a, b, t: 5, pasea: true }); continue; }
    // En vertical, un mes que solo enseña su nombre se ve de paso
    if (vu < 100 && c.titulo && !c.palabras && !cu) { cierra(); paso = true; continue; }
    if (g && (b - g.a > vu * an || g.cuerda || cu || c.tipo === 'sobre')) cierra();
    if (!g) { g = { a, b, t: 0, paso }; paso = false; }
    g.b = b; g.t += lee(c); if (cu) { g.cuerda = +s.dataset.dias; g.t = Math.max(g.t, 2.7); } if (b - g.a > vu * an) g.pasea = true;
  }
  cierra();
  // Un título de mes suelto en pantalla no necesita una parada entera
  P.forEach(p => { p.t = Math.max(p.t, 1.3); const c = (p.a + p.b) / 2 - vu / 2; p.s0 = p.pasea ? p.a - vu * .05 : c - .8; p.s1 = p.pasea ? Math.max(p.a - vu * .05, p.b - vu * .95) : c + .8; p.t0 = p.a + Math.min(12, (p.b - p.a) * .2); p.t1 = p.b + 11; });
  P.unshift({ t: 2.2, s0: 0, s1: 0, t0: M.A.x, t1: M.A.x }); P.push({ t: 6, s0: maxS, s1: maxS, t0: M.Z.x, t1: M.Z.x, final: true });
  const viaje = p => p.final || p === P[1] ? 1.5 : p.paso ? 1.4 : 1, bruto = P.reduce((n, p, i) => n + p.t + (i ? viaje(p) : 0), 0), meta = pide || Math.max(62, Math.min(78, bruto)), medio = pulso / 2;
  // Todo cae a tiempo con la música. Si no cabe, se acortan las paradas por igual hasta llegar a la duración
  let t = 0, q = pide ? 3 : 1.35;
  const reparte = () => { t = 0; P.forEach((p, i) => { p.llega = t; const extremo = !i || p.final; p.sale = t + Math.max(2, Math.round((extremo ? p.t : p.t * q) / medio)) * medio; t = p.sale + (P[i + 1] ? Math.max(2, Math.round(viaje(P[i + 1]) * Math.max(.8, Math.min(1, q)) / medio)) * medio : 0); }); };
  for (reparte(); t > meta && q > .3; q -= .01) reparte();
  P.forEach(p => { p.s0 = Math.max(0, Math.min(maxS, p.s0)); p.s1 = Math.max(0, Math.min(maxS, p.s1)); });
  const io = e => e * e * e * (e * (6 * e - 15) + 10), mez = (a, b, k) => a + (b - a) * k, visto = new Set(); let tip = 0, hecho = false;
  window.__cam = {
    P, total: t, prisa: q, log: [],
    pon(x) {
      let i = P.findIndex((p, n) => x < (P[n + 1]?.llega ?? 1e9)), p = P[i], n = P[i + 1], s, tt;
      if (x <= p.sale || !n) { const e = Math.min(1, (x - p.llega) / (p.sale - p.llega)), l = p.pasea ? e * e * (3 - 2 * e) : e; s = mez(p.s0, p.s1, l); tt = mez(p.t0, p.t1, p.pasea ? l : 1 - (1 - e) ** 2); }
      else { const e = io((x - p.sale) / (n.llega - p.sale)); s = mez(p.s1, n.s0, e); tt = mez(p.t1, n.t0, e); }
      document.getElementById('track').scrollLeft = s * M.u; tip = Math.max(tip, tt); window.__tip = i === 0 && x <= p.sale ? null : tip;
      if (p.cuerda) for (let j = 0; j < 6; j++) { const c = p.llega + (j + 1) * pulso / 2, id = i + '-' + j; if (x >= c && c < p.sale && !visto.has(id)) { visto.add(id); __cuerda((j + 1) / 8); __cam.log.push({ t: c, que: 'cuerda', n: [0, 2, 4, 3, 5, 7][j] }); } }
      if (p.final && !hecho && x > p.llega + .9) { hecho = true; __garabato(); }
      document.querySelectorAll('.hito.up').forEach(h => { if (!visto.has(h)) { visto.add(h); __cam.log.push({ t: x, que: 'hito' }); } });
    }
  };
}
const CSS = '.pie,.utiles,#modo,.lead p+p,[data-novideo]{display:none!important}*{cursor:none!important}';
const srv = await sirve(web), errores = [];
async function lista() {
  const p = await abre({ ...F, errores, antes: `(${reloj})()` }); await p.ve(srv.url);
  await p.ev(`(async()=>{const s=document.createElement('style');s.textContent=${JSON.stringify(CSS)};document.head.append(s);dispatchEvent(new Event('resize'));for(let i=1;i<6;i++){__reloj.avanza(i);await __reloj.pinta()}dispatchEvent(new Event('resize'));(${guion})(${pulso},${+o.segundos || 0})})()`);
  return p;
}
const paso = (p, f) => p.ev(`(async()=>{__cam.pon(${f / fps});${fps < 50 ? `__reloj.avanza(${10 + (f - .5) * 1000 / fps});` : ''}__reloj.avanza(${10 + f * 1000 / fps});await __reloj.pinta()})()`);
const corre = a => new Promise((ok, ko) => spawn('ffmpeg', ['-y', '-loglevel', 'error', ...a], { stdio: ['ignore', 'inherit', 'inherit'] }).on('close', c => c ? ko(new Error('ffmpeg ha fallado')) : ok()));

const uno = await lista(), G = await uno.ev('({P:__cam.P,total:__cam.total,prisa:__cam.prisa})'), N = Math.round(G.total * fps);
console.log(`${nombre}: ${G.P.length} paradas, ${G.total.toFixed(1)} s`);
if (G.prisa < .65) console.log('Ojo: en ese tiempo no da para leerlo todo. Quita piezas del vídeo con "video": false, o alarga --segundos.');
if (G.total > 140) console.log('Ojo: pasa de 2:20, el máximo de X para cuentas gratuitas. Prueba con --segundos 120 o "video": false en algunas piezas.');
if (o.fotos) { // el final de cada parada, que es cuando está todo dibujado
  let f = 0; for (const x of fs.readdirSync(out)) if (x.startsWith(nombre + '-') && x.endsWith('.jpg')) fs.rmSync(path.join(out, x));
  for (const [i, p] of G.P.entries()) { for (; f <= Math.min(N - 1, Math.round(p.sale * fps) - 1); f++) await paso(uno, f); fs.writeFileSync(path.join(out, `${nombre}-${String(i + 1).padStart(2, '0')}.jpg`), await uno.foto()); }
  await uno.cierra(); srv.cierra(); console.log('Capturas en ' + out);
} else {
  // Cada proceso repite el recorrido desde el principio y solo guarda su tramo: así todos ven lo mismo
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tramos-')), pesos = [...Array(k)].map((_, i) => 1 - i * .06), suma = pesos.reduce((a, b) => a + b), corte = [0]; pesos.forEach(w => corte.push(corte.at(-1) + N * w / suma));
  let hechos = 0, golpes = [];
  const partes = await Promise.all(pesos.map(async (_, i) => {
    const p = i ? await lista() : uno, a = Math.round(corte[i]), b = i === k - 1 ? N : Math.round(corte[i + 1]), f0 = path.join(tmp, i + '.mp4');
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', fps, '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:v', 'libx264', '-preset', 'fast', '-crf', '17', '-r', fps, f0], { stdio: ['pipe', 'inherit', 'inherit'] }), fin = new Promise((ok, ko) => ff.on('close', c => c ? ko(new Error('ffmpeg ha fallado')) : ok()));
    for (let f = 0; f < b; f++) { await paso(p, f); if (f < a) continue; if (!ff.stdin.write(await p.foto({ quality: 95 }))) await new Promise(r => ff.stdin.once('drain', r)); if (++hechos % (fps * 10) === 0) console.log(`  ${Math.round(hechos / N * 100)} %`); }
    ff.stdin.end(); await fin; if (i === k - 1) golpes = await p.ev('__cam.log'); await p.cierra(); return f0;
  }));
  srv.cierra();
  const mudo = path.join(tmp, 'mudo.mp4'), final = path.join(out, `wrapped-${nombre}.mp4`), lst = path.join(tmp, 'l.txt');
  fs.writeFileSync(lst, partes.map(f => `file '${f.replaceAll('\\', '/')}'`).join('\n')); await corre(['-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', mudo]);
  if (o.musica === 'no' && !o.audio) fs.copyFileSync(mudo, final);
  else {
    let pista = o.audio; if (!pista) { pista = path.join(tmp, 'm.wav'); fs.writeFileSync(pista, compone({ segundos: G.total, caracter: car, semilla: +(o.semilla || 7), golpes })); }
    // Volumen medido y corregido a -14 LUFS, lo habitual en redes
    const m = spawnSync('ffmpeg', ['-hide_banner', '-i', pista, '-t', String(G.total), '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], { encoding: 'utf8' }).stderr, j = JSON.parse(m.slice(m.lastIndexOf('{'), m.lastIndexOf('}') + 1));
    await corre(['-i', mudo, '-i', pista, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', `volume=${(-14 - j.input_i).toFixed(2)}dB,alimiter=limit=.7:level=false,afade=t=out:st=${Math.max(0, G.total - 1.8)}:d=1.8,aresample=48000`, '-c:a', 'aac', '-b:a', '192k', '-t', String(G.total), '-movflags', '+faststart', final]);
  }
  fs.rmSync(tmp, { recursive: true, force: true }); console.log('Vídeo: ' + final);
}
if (errores.length) { console.log('Errores en la página:\n' + [...new Set(errores)].join('\n')); process.exit(2); }
process.exit(0);
