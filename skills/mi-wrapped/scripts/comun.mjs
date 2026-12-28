// Lo que comparten los scripts: carpeta del proyecto, servidor local y un Chrome sin ventana.
import { spawn, spawnSync } from 'node:child_process';
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';

if (+process.versions.node.split('.')[0] < 22) { console.error('Hace falta Node 22 o superior (tienes ' + process.versions.node + ').'); process.exit(1); }
export const RAIZ = path.resolve(import.meta.dirname, '..');
export const espera = ms => new Promise(r => setTimeout(r, ms));
export function argumentos() {
  const o = { _: [] }, a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) { const [k, v] = a[i].slice(2).split('='); o[k] = v ?? (a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : true); } else o._.push(a[i]);
  return o;
}
export function fin(msg) { console.error('\n' + msg + '\n'); process.exit(1); }
export const hayFfmpeg = () => spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0;
export function proyecto(o) {
  const dir = path.resolve(o._[0] || '.');
  if (!fs.existsSync(path.join(dir, 'datos.json'))) fin(`No hay datos.json en ${dir}`);
  return dir;
}

const TIPOS = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', svg: 'image/svg+xml', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', woff2: 'font/woff2' };
export function sirve(dir, puerto = 0) {
  const base = path.resolve(dir);
  const s = http.createServer((q, r) => {
    let p; try { p = decodeURIComponent(q.url.split('?')[0]); } catch { r.writeHead(400).end(); return; }
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(base, p);
    if (!f.startsWith(base + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404).end('No está'); return; }
    r.writeHead(200, { 'content-type': TIPOS[path.extname(f).slice(1).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(f).pipe(r);
  });
  // Solo en este ordenador: nadie de la red puede entrar
  return new Promise((ok, ko) => { s.on('error', ko); s.listen(puerto, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}/`, cierra: () => { s.closeAllConnections(); s.close(); } })); });
}

const CHROMES = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', (process.env.LOCALAPPDATA || '') + '/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium'];
// Un Chrome aparte, con un perfil vacío: no toca tu sesión ni tus pestañas
export async function abre({ ancho, alto, escala = 1, movil = false, antes = '', errores = [] }) {
  const exe = process.env.CHROME || CHROMES.find(p => fs.existsSync(p));
  if (!exe) fin('No encuentro Chrome. Pon su ruta en la variable CHROME.');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wrapped-'));
  const c = spawn(exe, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--hide-scrollbars', '--no-first-run', '--mute-audio', '--force-color-profile=srgb', '--disable-frame-rate-limit', '--disable-gpu-vsync', '--font-render-hinting=none', 'about:blank'], { stdio: 'ignore' });
  let port, ws;
  for (let i = 0; i < 150 && !port; i++) { try { port = fs.readFileSync(path.join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch { await espera(100); } }
  for (let i = 0; i < 50 && !ws; i++) { try { ws = new WebSocket((await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page').webSocketDebuggerUrl); } catch { await espera(100); } }
  if (!ws) fin('Chrome no arranca.');
  await new Promise(r => ws.onopen = r);
  let id = 0; const wait = {};
  ws.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.id) { wait[d.id]?.(d); delete wait[d.id]; }
    else if (d.method === 'Runtime.exceptionThrown') errores.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
    else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errores.push(d.params.args.map(a => a.description || a.value).join(' '));
    else if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') errores.push(d.params.entry.text + ' ' + (d.params.entry.url || ''));
  };
  const S = (method, params = {}) => new Promise((ok, ko) => { wait[++id] = d => d.error ? ko(new Error(method + ' ' + d.error.message)) : ok(d.result); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async e => { const r = await S('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  await S('Runtime.enable'); await S('Log.enable'); await S('Page.enable');
  await S('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: escala, mobile: movil });
  if (movil) await S('Emulation.setTouchEmulationEnabled', { enabled: true });
  if (antes) await S('Page.addScriptToEvaluateOnNewDocument', { source: antes });
  const ve = async url => {
    await S('Page.navigate', { url });
    for (let i = 0; !(await ev(`document.readyState==='complete'&&!!window.__wrapped`)); i++) { if (i > 200) fin('La página no carga:\n' + errores.join('\n')); await espera(100); }
    await ev(`(async()=>{document.querySelectorAll('img[loading=lazy]').forEach(i=>i.loading='eager');await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.getAttribute('src')).map(i=>i.decode().catch(()=>console.error('No carga la imagen '+i.src))));dispatchEvent(new Event('resize'))})()`);
  };
  const foto = async (o = {}) => Buffer.from((await S('Page.captureScreenshot', { format: 'jpeg', quality: 85, optimizeForSpeed: true, ...o })).data, 'base64');
  const cierra = async () => { try { await S('Browser.close'); } catch {} ws.close(); c.kill(); await espera(400); try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} };
  return { S, ev, ve, foto, cierra, errores };
}
