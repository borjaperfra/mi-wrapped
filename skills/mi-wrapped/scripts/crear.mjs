// node crear.mjs <carpeta> [--ejemplo]   Prepara la carpeta de tu wrapped (con --ejemplo, uno inventado para ver cómo queda)
import fs from 'node:fs'; import path from 'node:path';
import { RAIZ, argumentos, fin } from './comun.mjs';
const o = argumentos(), dir = path.resolve(o._[0] || fin('Uso: node crear.mjs <carpeta> [--ejemplo]'));
if (fs.existsSync(dir) && fs.readdirSync(dir).length) fin(`${dir} ya existe y no está vacía. No la toco.`);
fs.mkdirSync(path.join(dir, 'img'), { recursive: true });
if (o.ejemplo) fs.cpSync(path.join(RAIZ, 'ejemplo'), dir, { recursive: true });
else fs.copyFileSync(path.join(RAIZ, 'plantilla', 'datos-vacio.json'), path.join(dir, 'datos.json'));
// Si lo subes a un repo, que no se cuelen las fuentes en bruto
fs.writeFileSync(path.join(dir, '.gitignore'), 'fuentes/\nrevision/\nvideo/\n');
console.log(`Listo: ${dir}\nAhora rellena datos.json y ejecuta: node "${path.join(RAIZ, 'scripts', 'generar.mjs')}" "${dir}"`);
