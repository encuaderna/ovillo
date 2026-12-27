/* Ovillo · tapices en intarsia: gráfico de colores, editor y seguimiento por tramos.
   La primera parte (cálculo) no usa la pantalla y se prueba con Node. */
(function (raiz) {
"use strict";
const CH = "0123456789abcdefghijklmnopqrstuvwxyz", PASO = 5; // hasta 5 puntos conviene llevar la hebra escondida
const RAZON = {pb: 0.95, mpa: 1.4, pa: 1.9}; // alto/ancho aproximado de un punto si no hay muestra
const PUNTO = {pb: "punto bajo", mpa: "medio punto alto", pa: "punto alto"};
const COLOR = {raw: ["crudo", "#EFE6D2"], ecru: ["crudo", "#EFE6D2"], "petroleum blue": ["azul petróleo", "#1F6F7F"], "petrol blue": ["azul petróleo", "#1F6F7F"], petrol: ["azul petróleo", "#1F6F7F"], mustard: ["mostaza", "#D9A52E"], salmon: ["salmón", "#EBA98C"], "aqua green": ["verde agua", "#6CCBB4"], aqua: ["verde agua", "#6CCBB4"], gray: ["gris", "#6B6B6B"], grey: ["gris", "#6B6B6B"], "light gray": ["gris claro", "#BDBDBD"], "dark gray": ["gris oscuro", "#4A4A4A"], white: ["blanco", "#FAFAF7"], black: ["negro", "#1E1E1E"], red: ["rojo", "#B3322B"], blue: ["azul", "#2F5DA8"], green: ["verde", "#4C8A4A"], yellow: ["amarillo", "#EBCB3C"], brown: ["café", "#7A4F31"], pink: ["rosado", "#E79BB0"], orange: ["naranjo", "#DD7A2B"], purple: ["morado", "#7A4E93"], beige: ["beige", "#DCC8A6"], cream: ["crema", "#F3E8CC"], navy: ["azul marino", "#22315A"], terracotta: ["terracota", "#B5583A"]};
const HEX_ES = {marron: "#7A4F31", naranja: "#DD7A2B", rosa: "#E79BB0", violeta: "#7A4E93", celeste: "#9CC7E4", turquesa: "#3BB1B0", ocre: "#B98A2E", salvia: "#8CA27E"};
Object.values(COLOR).forEach(([n, h]) => { const k = sinTilde(n); if (!HEX_ES[k]) HEX_ES[k] = h; });
const OTROS = ["#B5583A", "#5F7353", "#D9A52E", "#1F6F7F", "#EBA98C", "#7A4E93", "#2F5DA8", "#7A4F31"];
function sinTilde(t) { return t.toLowerCase().normalize("NFD").replace(/[\u0300-\u0302\u0304-\u036f]/g, "").normalize("NFC"); }

function colorDe(nombre, i) {
  const k = nombre.toLowerCase().trim(); if (COLOR[k]) return {nombre: COLOR[k][0], hex: COLOR[k][1]};
  return {nombre: nombre.trim(), hex: HEX_ES[sinTilde(k)] || OTROS[i % OTROS.length]};
}
/* sentido en que se lee la fila i (0 = abajo). La fila 1 parte por la derecha; zurda, por la izquierda */
const alaDerecha = (g, i) => (i % 2 === 1) !== !!g.zurda;
function tramos(g, i) { // en el orden en que se tejen
  const f = g.filas[i], a = alaDerecha(g, i) ? f : [...f].reverse().join(""), r = [];
  for (let k = 0; k < a.length; k++) { const u = r[r.length - 1]; u && u.c === a[k] ? u.n++ : r.push({c: a[k], n: 1, desde: k}); }
  return r;
}
/* hebras activas: un mismo color separado por pocos puntos se lleva con la misma hebra */
function hebras(fila) {
  const r = [], ult = {};
  for (let k = 0; k < fila.length;) { let f = k; while (f < fila.length && fila[f] === fila[k]) f++; const u = ult[fila[k]]; if (u && k - u.b - 1 <= PASO) u.b = f - 1; else r.push(ult[fila[k]] = {c: fila[k], a: k, b: f - 1}); k = f; }
  return r;
}
function entran(g, i) { // colores que hay que unir en esta fila
  if (!i) return hebras(g.filas[0]);
  const ant = hebras(g.filas[i - 1]);
  return hebras(g.filas[i]).filter(h => !ant.some(p => p.c === h.c && p.a <= h.b + PASO && p.b >= h.a - PASO));
}
const maxHebras = g => { let m = 0, f = 0; g.filas.forEach((x, i) => { const n = hebras(x).length; if (n > m) { m = n; f = i; } }); return {n: m, fila: f + 1}; };
const ladoMas = (h, ancho) => { const p = (h.a + h.b) / 2 / ancho; return p < 0.34 ? "a la izquierda" : p > 0.66 ? "a la derecha" : "al centro"; };
const conteo = g => { const c = g.colores.map(() => 0); g.filas.forEach(f => { for (const x of f) c[CH.indexOf(x)]++; }); return c; };
const textoFila = (g, i) => tramos(g, i).map(t => `${t.n} ${g.colores[CH.indexOf(t.c)].nombre}`).join(", ");
const vueltasDe = g => g.filas.map((f, i) => ({titulo: `Fila ${i + 1} ${alaDerecha(g, i) ? "→" : "←"}`, texto: textoFila(g, i), recuento: f.length}));
const razon = g => { const m = g.muestra; return m && m.pts > 0 && m.filas > 0 && m.ancho > 0 && m.alto > 0 ? (m.alto / m.filas) / (m.ancho / m.pts) : RAZON[g.punto] || 1; };
function medidas(m, ancho, alto) { return m && m.pts > 0 && m.filas > 0 && m.ancho > 0 && m.alto > 0 ? {ancho: ancho * m.ancho / m.pts, alto: alto * m.alto / m.filas} : null; }
function aPuntos(m, cmAncho, cmAlto) { return {w: Math.max(1, Math.round(cmAncho * m.pts / m.ancho)), h: Math.max(1, Math.round(cmAlto * m.filas / m.alto))}; }
function nuevo(w, h, op) { return Object.assign({w, h, filas: Array(h).fill("0".repeat(w)), colores: [{nombre: "crudo", hex: "#EFE6D2"}, {nombre: "terracota", hex: "#B5583A"}], punto: "mpa", muestra: null, zurda: false}, op); }
function redimensionar(g, w, h) { const f = g.filas.map(x => (x + "0".repeat(w)).slice(0, w)).slice(0, h); while (f.length < h) f.push("0".repeat(w)); return {...g, w, h, filas: f}; }
function limpiarSueltos(g) {
  const f = g.filas.map(x => [...x]); let n = 0;
  g.filas.forEach((x, i) => { for (let k = 0; k < x.length; k++) { const v = [x[k - 1], x[k + 1], (g.filas[i - 1] || "")[k], (g.filas[i + 1] || "")[k]].filter(z => z != null); if (v.includes(x[k])) continue; const c = {}; v.forEach(z => c[z] = (c[z] || 0) + 1); f[i][k] = Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; n++; } });
  return {g: {...g, filas: f.map(x => x.join(""))}, n};
}

/* ---------- patrón escrito por colores → gráfico ----------
   «R 2. 20 mpa raw, 30 petroleum blue mpa», «Fila 2 →: 17B, 2C» */
const PT_RE = /\b(half double crochets?|half trebles?|single crochets?|double crochets?|trebles?|medios? puntos? altos?|puntos? altos?|puntos? bajos?|hdc|htr|mpa|sc|dc|tr|pb|pa|mp|sts?|stitch(?:es)?|puntos?|pts?)\b/gi;
function parteColor(t) {
  const m = /^(\d+)\s*(.*)$/.exec(t.trim()); if (!m) return null;
  let pt = ""; const c = m[2].replace(PT_RE, x => { pt = pt || x.toLowerCase(); return " "; }).replace(/\b(in|en|of|de|color|colou?r|yarn|hilo|with|con)\b/gi, " ").replace(/[.:;*]+/g, " ").replace(/\s+/g, " ").trim();
  if (!c || c.length > 24 || /\d/.test(c) || c.split(" ").length > 3 || /^(cad|ch|inc|dec|aum|dism|x|times|veces|cm|mm|g|pd|ss)$/i.test(c)) return null;
  return {n: +m[1], c, pt};
}
function deFilas(filas, nombres) { // filas: [{num, texto}]
  const buenas = [], malas = [];
  filas.forEach(f => {
    let t = f.texto.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").replace(/\.\s+[A-ZÁÉÍÓÚ].*$/, "").replace(/[\[(]\s*\d+\s*[\])]\s*$/, "");
    const ps = t.split(/\s*[,;]\s*/).map(x => x.trim()).filter(x => x && x !== "."), q = ps.map(parteColor);
    q.length && q.every(Boolean) ? buenas.push({num: f.num, p: q}) : malas.push(f.num);
  });
  if (buenas.length < 4 || buenas.length < filas.length * 0.7) return null;
  const cuenta = {}; buenas.forEach(b => { b.s = b.p.reduce((a, x) => a + x.n, 0); cuenta[b.s] = (cuenta[b.s] || 0) + 1; });
  const w = +Object.entries(cuenta).sort((a, b) => b[1] - a[1])[0][0];
  if (w < 4 || w > 600 || cuenta[w] < buenas.length * 0.6) return null;
  const h = Math.max(...filas.map(f => f.num)); if (h > 800) return null;
  const orden = [], idx = c => { const k = sinTilde(c); let i = orden.findIndex(x => x.k === k); if (i < 0) { i = orden.length; orden.push({k, c}); } return i; }, celdas = Array(h).fill(null), avisos = [];
  let pt = "";
  buenas.forEach(b => { let s = b.p.map(x => { pt = pt || x.pt; return CH[Math.min(35, idx(x.c))].repeat(x.n); }).join(""); if (b.s !== w) { avisos.push(`La fila ${b.num} suma ${b.s} puntos y las demás ${w}.`); s = (s + s[s.length - 1].repeat(w)).slice(0, w); } celdas[b.num - 1] = b.num % 2 ? [...s].reverse().join("") : s; });
  if (orden.length < 2 || orden.length > 36) return null;
  celdas.forEach((f, i) => { if (!f) { avisos.push(`No pude leer la fila ${i + 1}. Copié la anterior.`); celdas[i] = celdas[i - 1] || celdas.find(Boolean); } });
  const punto = /^(half|hdc|htr|mpa|medio)/.test(pt) ? "mpa" : /^(double|dc|tr|pa$|punto.? alto)/.test(pt) ? "pa" : pt ? "pb" : "";
  return {g: {w, h, filas: celdas, colores: orden.map((o, i) => colorDe(nombres && nombres[o.c] || o.c, i)), punto: punto || "pb", muestra: null, zurda: false}, avisos, puntoSeguro: !!punto};
}
function deTexto(texto) {
  const t = String(texto || "").normalize("NFKC").replace(/\r/g, ""), re = /(?:^|\n)\s*(?:rows?|r|f|filas?|hileras?)\.?\s*(\d+)\s*[←→]?\s*(?:\([^)\n]*\))?\s*[.:)\-]*\s*/gi, m = [...t.matchAll(re)];
  const filas = m.map((x, i) => ({num: +x[1], texto: t.slice(x.index + x[0].length, i + 1 < m.length ? m[i + 1].index : undefined).split(/\n\s*\n/)[0].split("\n").filter(l => !/^\s*\d+\s*$/.test(l)).join(" ")})).filter((f, i, a) => a.findIndex(z => z.num === f.num) === i);
  return filas.length >= 4 ? deFilas(filas) : null;
}
function dePatron(p) { // patrón ya guardado con filas como «17C, 5B»
  if (p.grafico || /c2c/i.test(`${p.nombre} ${p.tecnica}`)) return null;
  const filas = p.vueltas.map((v, i) => { const n = /^(?:fila|hilera|row)\s*(\d+)\b(?!\s*[-–a])/i.exec(v.titulo || ""); return n && {num: +n[1], texto: v.texto || ""}; });
  if (filas.length < 4 || filas.some((f, i) => !f || f.num !== i + 1)) return null;
  const nombres = {}; for (const m of `${p.hilo || ""}`.matchAll(/(?:^|[;:,.]\s*|\s)([A-Z]) ([a-záéíóúñ ]{3,20}?)(?= ·|[;,.]|$)/g)) nombres[m[1]] = m[2].trim();
  const r = deFilas(filas, nombres); if (r && !r.puntoSeguro && p.muestra && RAZON[p.muestra.punto]) r.g.punto = p.muestra.punto;
  if (r && p.muestra && p.muestra.pts > 0 && p.muestra.vtas > 0) r.g.muestra = {pts: +p.muestra.pts, filas: +p.muestra.vtas, ancho: 10, alto: 10};
  return r;
}
/* reduce los colores de una lista de celdas [r,g,b] a k grupos */
function agrupar(cel, k, tol = 60) {
  const d = (a, b) => (a[0] - b[0]) ** 2 * 0.6 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 * 0.5, cs = [cel.reduce((a, c) => [a[0] + c[0] / cel.length, a[1] + c[1] / cel.length, a[2] + c[2] / cel.length], [0, 0, 0])];
  const dm = cel.map(() => Infinity); cs[0] = cel.reduce((a, c) => d(c, cs[0]) < d(a, cs[0]) ? c : a);
  while (cs.length < k) { let u = 0, mx = 0; cel.forEach((c, i) => { dm[i] = Math.min(dm[i], d(c, cs[cs.length - 1])); if (dm[i] > mx) { mx = dm[i]; u = i; } }); if (mx < tol) break; cs.push(cel[u]); }
  let a = []; for (let v = 0; v < 14; v++) { a = cel.map(c => { let q = 0, m = Infinity; cs.forEach((x, i) => { const z = d(c, x); if (z < m) { m = z; q = i; } }); return q; }); const s = cs.map(() => [0, 0, 0, 0]); cel.forEach((c, i) => { const z = s[a[i]]; z[0] += c[0]; z[1] += c[1]; z[2] += c[2]; z[3]++; }); s.forEach((z, i) => { if (z[3]) cs[i] = [z[0] / z[3], z[1] / z[3], z[2] / z[3]]; }); }
  const n = cs.map((c, i) => a.filter(x => x === i).length), ord = cs.map((c, i) => i).filter(i => n[i]).sort((x, y) => n[y] - n[x]);
  return {asigna: a.map(x => ord.indexOf(x)), colores: ord.map(i => "#" + cs[i].map(v => Math.round(v).toString(16).padStart(2, "0")).join(""))};
}
function nombreHex(hex) { const v = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), a = v(hex); let m = Infinity, r = "color"; Object.values(COLOR).forEach(([n, h]) => { const b = v(h), d = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2; if (d < m) { m = d; r = n; } }); return r; }
/* busca los bordes de una cuadrícula: columnas y filas de píxeles con una línea más oscura que sus vecinas */
function buscarCuadricula(d, W, H) {
  const lum = (x, y) => { const i = (y * W + x) * 4; return d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; }, S = Math.max(3, Math.round(W / 500));
  const lineas = (n, m, v) => { const c = new Float32Array(n); for (let a = S; a < n - S; a++) for (let b = 0; b < m; b += 2) { const q = v(a, b); if (v(a - S, b) - q > 22 && v(a + S, b) - q > 22) c[a]++; } const mx = c.reduce((p, x) => Math.max(p, x), 0), r = []; if (mx * 2 < m * 0.25) return null; c.forEach((x, i) => { if (x > mx * 0.45) r.push(i); }); return r[r.length - 1] - r[0] > n * 0.2 ? [r[0], r[r.length - 1]] : null; };
  const x = lineas(W, H, lum), y = lineas(H, W, (a, b) => lum(b, a)); return x && y ? {x: x[0], y: y[0], w: x[1] - x[0] + 1, h: y[1] - y[0] + 1} : null;
}
const claro = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); return r * 0.299 + g * 0.587 + b * 0.114 > 140; };
const calc = {CH, PASO, RAZON, PUNTO, tramos, hebras, entran, maxHebras, conteo, textoFila, vueltasDe, razon, medidas, aPuntos, nuevo, redimensionar, limpiarSueltos, deTexto, dePatron, agrupar, buscarCuadricula, nombreHex, claro, alaDerecha, ladoMas};
if (typeof module !== "undefined" && module.exports) module.exports = calc; else raiz.Tapiz = calc;
})(typeof window !== "undefined" ? window : globalThis);
