// node revisar.mjs <carpeta> [--movil | --escritorio]   Recorre la web en escritorio y móvil, saca hojas de capturas y avisa de lo que falla
import fs from 'node:fs'; import path from 'node:path';
import { argumentos, proyecto, sirve, abre, espera, fin } from './comun.mjs';
const o = argumentos(), dir = proyecto(o), out = path.join(dir, 'revision');
if (!fs.existsSync(path.join(dir, 'web', 'index.html'))) fin('Primero genera la web con generar.mjs');
fs.mkdirSync(out, { recursive: true });
const srv = await sirve(path.join(dir, 'web')), avisos = [], bien = [];
const TAM = [{ n: 'escritorio', ancho: 1440, alto: 900, movil: false, cols: 3, w: 640 }, { n: 'movil', ancho: 390, alto: 844, movil: true, cols: 7, w: 270 }].filter(t => !(o.movil || o.escritorio) || o[t.n]);
const ir = (p, x) => p.ev(`(()=>{track.scrollLeft=${x}})()`), donde = p => p.ev('Math.round(track.scrollLeft)');

async function hoja(fotos, t, nombre) { // varias capturas en una sola imagen
  const h = Math.round(t.alto * t.w / t.ancho), filas = Math.ceil(fotos.length / t.cols), W = t.cols * (t.w + 8), H = filas * (h + 8), p = await abre({ ancho: W, alto: H });
  await p.ev(`document.body.style.cssText='margin:0;background:#f0f'`);
  for (let i = 0; i < fotos.length; i++) await p.ev(`(async()=>{const i=new Image();i.src='data:image/jpeg;base64,${fotos[i].toString('base64')}';i.style.cssText='position:absolute;width:${t.w}px;height:${h}px;left:${i % t.cols * (t.w + 8)}px;top:${Math.floor(i / t.cols) * (h + 8)}px';document.body.append(i);await i.decode()})()`);
  fs.writeFileSync(path.join(out, nombre), await p.foto()); await p.cierra();
}
async function recorre(t) {
  const errores = [], p = await abre({ ...t, errores }); await p.ve(srv.url); await espera(500);
  const m = await p.ev('__wrapped.medidas()'), cs = await p.ev('__wrapped.columnas()'), fotos = [], n = Math.ceil(m.max / (t.ancho * .94)) + 1;
  // Lo que se puede medir sin mirar
  for (const c of cs) {
    const q = `${t.n}, ${c.mes}, «${c.texto.slice(0, 32)}»`;
    if (c.bajo > 84) avisos.push(`${q}: llega hasta la línea (${Math.round(c.bajo)} de 86). Acorta el texto o usa una imagen menos alta.`);
    else if (c.hito && c.bajo > 75) avisos.push(`${q}: pisa el hito que lleva debajo. Acórtalo o pon el hito junto a otra pieza.`);
    if (c.dibujo?.[2]) avisos.push(`${q}: el dibujo no cabe debajo. Ponlo en otra pieza.`);
  }
  if (await p.ev('document.documentElement.scrollWidth>innerWidth')) avisos.push(`${t.n}: la página se desborda a lo ancho.`);
  for (let i = 0; i < n; i++) { const x = Math.min(m.max, i * t.ancho * .94); await ir(p, Math.max(0, x - 200)); await espera(120); await ir(p, x); await espera(i ? 1500 : 600); fotos.push(await p.foto()); }
  // Que se pueda usar: rueda y teclado, o dedo; y dibujar al final
  const toca = (type, x, y) => p.S('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const raton = (type, x, y, k = {}) => p.S('Input.dispatchMouseEvent', { type, x, y, ...k });
  const prueba = (q, ok) => (ok ? bien : avisos).push(`${t.n}: ${q}${ok ? '' : ' NO funciona'}`);
  await ir(p, 0); await espera(300);
  if (t.movil) {
    const pasa = async (a, b, c, d) => { await toca('touchStart', a, b); for (let i = 1; i <= 12; i++) { await toca('touchMove', a + (c - a) * i / 12, b + (d - b) * i / 12); await espera(14); } await toca('touchEnd'); await espera(1100); return donde(p); };
    prueba('avanzar con el dedo en horizontal', await pasa(330, 520, 60, 520) > 100);
    const a = await donde(p); prueba('avanzar con el dedo en vertical', await pasa(200, 640, 200, 300) > a + 100);
  } else {
    for (let i = 0; i < 5; i++) { await raton('mouseWheel', 700, 400, { deltaX: 0, deltaY: 100 }); await espera(30); } await espera(900);
    const a = await donde(p); prueba('avanzar con la rueda', a > 300);
    await p.S('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 }); await p.S('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight' }); await espera(1000);
    prueba('avanzar con el teclado', await donde(p) > a + 200);
  }
  await ir(p, 1e7); await espera(1300);
  const c = JSON.parse(await p.ev('JSON.stringify(coge.getBoundingClientRect())')), cx = c.x + c.width / 2, cy = c.y + c.height / 2;
  const camino = [...Array(50)].map((_, i) => [t.ancho * (.15 + i * .014), Math.max(90, c.y - 50) + 26 * Math.sin(i / 4)]);
  if (t.movil) { await toca('touchStart', cx, cy); for (const q of camino) { await toca('touchMove', ...q); await espera(8); } await toca('touchEnd'); }
  else { await raton('mousePressed', cx, cy, { button: 'left', clickCount: 1 }); for (const q of camino) { await raton('mouseMoved', ...q, { button: 'left', buttons: 1 }); await espera(8); } await raton('mouseReleased', ...camino.at(-1), { button: 'left', clickCount: 1 }); }
  await espera(1500); prueba(`dibujar el ${await p.ev('WRAPPED.anio+1')}`, !(await p.ev('utiles.hidden'))); fotos.push(await p.foto());
  await p.cierra(); errores.forEach(e => avisos.push(`${t.n}: error en la página: ${e}`));
  const por = t.cols * 4; await Promise.all([...Array(Math.ceil(fotos.length / por))].map((_, k) => hoja(fotos.slice(k * por, (k + 1) * por), t, `${t.n}-${k + 1}.jpg`)));
}
for (const f of fs.readdirSync(out)) if (/^(escritorio|movil)-\d+\.jpg$/.test(f)) fs.rmSync(path.join(out, f));
await Promise.all(TAM.map(recorre)); srv.cierra();
console.log('Funciona:\n' + bien.map(b => '  - ' + b).join('\n'));
console.log(avisos.length ? 'Para arreglar:\n' + [...new Set(avisos)].map(a => '  - ' + a).join('\n') : 'Nada que arreglar en lo que se puede medir.');
console.log(`Ahora mira las capturas, una a una: ${out}`);
process.exit(avisos.length ? 2 : 0);
