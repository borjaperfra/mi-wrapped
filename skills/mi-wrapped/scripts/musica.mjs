// Compone una pista original con código: acordes, arpegio, bajo y batería. No hay muestras ni canciones de nadie.
//   node musica.mjs salida.wav [--segundos 60] [--caracter alegre|tranquila|nocturna] [--semilla 7]
import fs from 'node:fs'; import path from 'node:path';
export const CARACTER = {
  alegre: { bpm: 112, tono: 57, prog: [[0, 4, 7, 11], [7, 11, 14, 16], [9, 12, 16, 19], [5, 9, 12, 16]], escala: [0, 2, 4, 7, 9], bateria: 1 },
  tranquila: { bpm: 88, tono: 55, prog: [[0, 4, 7, 14], [9, 12, 16, 19], [5, 9, 12, 19], [7, 12, 14, 17]], escala: [0, 2, 4, 7, 9], bateria: .55 },
  nocturna: { bpm: 100, tono: 52, prog: [[0, 3, 7, 10], [8, 12, 15, 19], [3, 7, 10, 14], [10, 14, 17, 20]], escala: [0, 3, 5, 7, 10], bateria: .9 }
};
// golpes: [{ t, que: 'hito' | 'cuerda', n }] en segundos, para que la música responda a lo que se ve
export function compone({ segundos, caracter = 'alegre', semilla = 7, golpes = [] }) {
  const C = CARACTER[caracter]; if (!C) throw new Error('No hay ese carácter. Prueba: ' + Object.keys(CARACTER).join(', '));
  const R = 44100, N = Math.round(segundos * R), L = new Float32Array(N), D = new Float32Array(N), eco = new Float32Array(N), sala = new Float32Array(N);
  let s = semilla * 9973 % 2147483647 || 1; const az = () => (s = s * 16807 % 2147483647) / 2147483647;
  const hz = m => 440 * 2 ** ((m - 69) / 12), pulso = 60 / C.bpm, compas = pulso * 4, nc = Math.ceil(segundos / compas);
  const pon = (t, dur, f, g, pan = 0, e = 0, r = 0) => { const a = Math.round(t * R), n = Math.min(N - a, Math.round(dur * R)), l = Math.cos((pan + 1) * Math.PI / 4), d = Math.sin((pan + 1) * Math.PI / 4); for (let i = 0; i < n; i++) { const v = f(i / R, i) * g, k = a + i; if (k < 0) continue; L[k] += v * l; D[k] += v * d; eco[k] += v * e; sala[k] += v * r; } };
  const pua = (t, m, g, pan) => { // cuerda pulsada (Karplus-Strong)
    const p = Math.max(2, Math.round(R / hz(m))), b = new Float32Array(p); let y = 0; for (let i = 0; i < p; i++) b[i] = y = y * .45 + (az() * 2 - 1) * .55; let j = 0;
    pon(t, 1.6, x => { const v = b[j], k = (j + 1) % p; b[j] = (v + b[k]) * .4975; j = k; return v * Math.min(1, (1.6 - x) * 4); }, g, pan, .35, .25);
  };
  const campana = (t, m, g) => { const w = hz(m) * 2 * Math.PI; pon(t, 2.2, x => (Math.sin(w * x + 1.6 * Math.exp(-5 * x) * Math.sin(w * 3.5 * x))) * Math.exp(-2.6 * x) * Math.min(1, x * 300), g, .15, .4, .5); };
  const dibujo = Array.from({ length: 8 }, () => Math.floor(az() * 4)), fin = nc - 1;
  for (let c = 0; c < nc; c++) {
    const t = c * compas, ac = C.prog[c % 4], frac = c / Math.max(1, nc), ultimo = c >= fin, calma = frac > .7 && frac < .7 + 2.1 / nc;
    const nivel = c < 2 ? 0 : c < 4 ? 1 : calma ? 0 : ultimo ? 0 : 2;
    ac.forEach((n, i) => { const w = hz(C.tono + n) * 2 * Math.PI; pon(t, compas * 1.15, x => { const e = Math.min(1, x / .5) * Math.min(1, (compas * 1.15 - x) / .6); return (Math.sin(w * x) + .35 * Math.sin(w * 2.003 * x) + .2 * Math.sin(w * .997 * x)) * e; }, .036, i % 2 ? .5 : -.5, 0, .3); });
    if (ultimo) { ac.forEach((n, i) => pua(t + i * .05, C.tono + 12 + C.prog[0][i], .3, 0)); continue; }
    for (let i = 0; i < 16; i += nivel === 0 ? 2 : 1) { if (i % 2 && az() < .45) continue; const n = ac[dibujo[(i + (c % 2) * 3) % 8]] + (i % 8 > 4 ? 12 : 0); pua(t + i * pulso / 4, C.tono + 12 + n, (i % 4 ? .15 : .22) * (nivel ? 1 : .8), i % 2 ? .4 : -.35); }
    if (nivel) for (const [i, d] of [[0, 1.4], [6, .4], [8, 1.2], [14, .4]]) { const w = hz(C.tono - 24 + ac[0] % 12 + (i === 14 ? 7 : 0)) * 2 * Math.PI, du = d * pulso; pon(t + i * pulso / 4, du, x => Math.tanh(1.8 * (Math.sin(w * x) + .3 * Math.sin(2 * w * x))) * Math.min(1, x * 200) * Math.min(1, (du - x) * 30), .16); }
    if (nivel && C.bateria) for (let b = 0; b < 4; b++) {
      const q = t + b * pulso, v = C.bateria;
      if (nivel === 2 || b % 2 === 0) pon(q, .32, x => Math.sin(2 * Math.PI * (46 * x + 9 * (1 - Math.exp(-28 * x)) / 2)) * Math.exp(-9 * x), .5 * v);
      if (nivel === 2 && b % 2) { let h = 0; pon(q, .18, x => { const r = az() * 2 - 1, y = r - h; h = r; return y * Math.exp(-24 * x) + Math.sin(2 * Math.PI * 190 * x) * .5 * Math.exp(-30 * x); }, .16 * v, 0, 0, .3); }
      for (const o of nivel === 2 ? [0, .5] : [.5]) { let h = 0; pon(q + o * pulso, .06, x => { const r = az() * 2 - 1, y = r - h; h = r; return y * Math.exp(-(o ? 45 : 80) * x); }, (o ? .075 : .04) * v, .25); }
    }
  }
  for (const g of golpes) if (g.que === 'hito') { const t = Math.round(g.t / (pulso / 2)) * pulso / 2, ac = C.prog[Math.floor(t / compas) % 4]; [0, 2, 3].forEach((k, i) => campana(t + i * pulso / 4, C.tono + 24 + ac[k], .085)); } else pua(g.t, C.tono + 12 + C.escala[g.n % 5] + 12 * Math.floor(g.n / 5), .42, 0);
  // Eco a contratiempo y una sala pequeña
  const d1 = Math.round(pulso * .75 * R); for (let i = d1; i < N; i++) { eco[i] += eco[i - d1] * .38; } for (let i = d1; i < N; i++) { L[i] += eco[i - d1] * .32; if (i >= d1 + 700) D[i] += eco[i - d1 - 700] * .32; }
  for (const [z, ch, g] of [[1557, L, .8], [1617, D, .8], [1491, L, .78], [1422, D, .78], [1277, L, .76], [1356, D, .76]]) { const b = new Float32Array(z); let lp = 0; for (let i = 0; i < N; i++) { const j = i % z, y = b[j]; lp = y * .7 + lp * .3; b[j] = sala[i] + lp * g; ch[i] += y * .16; } }
  let pico = 0; for (let i = 0; i < N; i++) { const e = Math.min(1, i / R / .05) * Math.min(1, (N - i) / R / 2.2); L[i] = Math.tanh(L[i] * 1.1) * e; D[i] = Math.tanh(D[i] * 1.1) * e; pico = Math.max(pico, Math.abs(L[i]), Math.abs(D[i])); }
  const w = Buffer.alloc(44 + N * 4), k = 32000 / (pico || 1);
  w.write('RIFF', 0); w.writeUInt32LE(36 + N * 4, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(2, 22); w.writeUInt32LE(R, 24); w.writeUInt32LE(R * 4, 28); w.writeUInt16LE(4, 32); w.writeUInt16LE(16, 34); w.write('data', 36); w.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) { w.writeInt16LE(Math.round(L[i] * k), 44 + i * 4); w.writeInt16LE(Math.round(D[i] * k), 46 + i * 4); }
  return w;
}
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const { argumentos, fin } = await import('./comun.mjs'), o = argumentos();
  fs.writeFileSync(o._[0] || fin('Uso: node musica.mjs salida.wav [--segundos 60] [--caracter alegre|tranquila|nocturna] [--semilla 7]'), compone({ segundos: +(o.segundos || 60), caracter: o.caracter, semilla: +(o.semilla || 7) }));
}
