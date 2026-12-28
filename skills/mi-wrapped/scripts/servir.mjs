// node servir.mjs <carpeta> [--puerto 8128]   Abre la web en este ordenador
import path from 'node:path'; import fs from 'node:fs';
import { argumentos, proyecto, sirve, fin } from './comun.mjs';
const o = argumentos(), dir = path.join(proyecto(o), 'web');
if (!fs.existsSync(path.join(dir, 'index.html'))) fin('Primero genera la web con generar.mjs');
const s = await sirve(dir, +(o.puerto || 8128)).catch(e => fin(e.code === 'EADDRINUSE' ? 'Ese puerto está ocupado. Prueba con --puerto 8140' : e.message));
console.log('Tu wrapped está en ' + s.url + '  (Ctrl+C para parar)');
