/* Pruebas del lector. Uso: node herramientas/probar_lector.js */
const L = require("../lector.js");
let malas = 0, n = 0;
const ok = (c, t) => { n++; if (!c) { malas++; console.log("FALLA:", t); } };
// [nomenclatura, instrucción, puntos de la vuelta anterior, puntos esperados]
const VUELTAS = [
  ["us", "6 sc in magic ring", null, 6], ["us", "MR, 6 sc", null, 6], ["us", "Start with a magic ring, sc 6", null, 6], ["us", "ch 2, 6 sc in 2nd ch from hook", null, 6],
  ["us", "2 sc in each st around", 6, 12], ["us", "inc in each st around", 6, 12], ["us", "inc x6", 6, 12], ["us", "[inc] x 6", 6, 12], ["us", "inc around", 6, 12],
  ["us", "(sc, inc) x 6", 12, 18], ["us", "*sc 1, inc 1* repeat 6 times", 12, 18], ["us", "*Sc in next 2 sts, 2 sc in next st; rep from * around", 18, 24], ["us", "*sc in next 2 sts, 2 sc in next st*, repeat from * to * 6 times", 18, 24],
  ["us", "[sc in next 3 st, inc in next st] repeat 6 times", 24, 30], ["us", "(4 sc, inc) 6x", 30, 36], ["us", "sc in each st around", 36, 36], ["us", "sc around", 36, 36], ["us", "36 sc", 36, 36],
  ["us", "sc 10, inc, sc 5, inc, sc 1", 18, 20], ["us", "(sc 4, invdec) x 6", 36, 30], ["us", "*sc in next 3 sts, sc2tog; repeat from * around", 30, 24], ["us", "(sc2tog, sc in next 2 sts) around", 24, 18], ["us", "dec x 6", 12, 6],
  ["us", "BLO sc in each st around", 24, 24], ["us", "In FLO, 24 sc", 24, 24], ["us", "3 dc in same st, sc in next 5 sts", 6, 8], ["us", "hdc in next 4 sts, sc in next 2 sts", 6, 6],
  ["us", "sc in next 5 sts, 3 sc in next st, sc in next 5 sts", 11, 13], ["us", "sc in first 4 sts, ch 1, turn", 4, 4], ["us", "ch 1, sc in each st across, turn", 15, 15], ["us", "(sc, hdc, dc) in next st, sc in next 5 sts", 6, 8], ["us", "sc 5, sc3tog, sc 5", 13, 11],
  ["us", "ch 3 (counts as dc), dc in same st, 2 dc in each st around, join with sl st", null, null],
  ["uk", "6 dc in magic ring", null, 6], ["uk", "(dc, 2 dc in next st) 6 times", 12, 18], ["uk", "(1 dc, dc2tog) x 6", 18, 12], ["uk", "miss 1 st, dc in next 5 sts", 6, 5], ["uk", "htr in each st around", 20, 20],
  ["es", "AM de 6 pb", null, 6], ["es", "6 pb en anillo mágico", null, 6], ["es", "aum en cada punto", 6, 12], ["es", "*1 pb, 1 aum* x 6", 12, 18], ["es", "(2 pb, aum) 6 veces", 18, 24], ["es", "2 puntos bajos, 1 aumento, repetir 6 veces", 18, null], ["es", "1 pb en cada punto", 24, 24], ["es", "*2 pb, dism, repite desde * toda la vuelta", 24, 18], ["es", "(1 mp, 1 dis) x 6", 18, 12], ["es", "3 pb, 2 pb en el siguiente punto, 3 pb", 7, 8], ["es", "1 pb en los siguientes 4 puntos y 1 aum", 5, 6], ["es", "6 dism.", 12, 6],
  ["ja", "わの作り目に細編み6目編み入れる", null, 6], ["ja", "輪の中に細編み6目", null, 6], ["ja", "増し目6回", 6, 12], ["ja", "(細編み1目、増し目)×6", 12, 18], ["ja", "(細編み2目、細編み2目編み入れる)を6回繰り返す", 18, 24], ["ja", "細編み3目、増し目1回を6回繰り返す", 24, 30], ["ja", "増減なしで編む", 30, 30], ["ja", "(細編み3目、細編み2目一度)×6回", 30, 24], ["ja", "減らし目6回", 12, 6], ["ja", "すじ編み12目", 12, 12]
];
VUELTAS.forEach(([r, t, prev, esp]) => {
  const tr = L.traducir(t, r).texto, l = L.leerVuelta(tr, prev, null);
  ok(esp == null ? !l.ok || l.prod > 0 : l.ok && l.prod === esp && (!l.usaSabe || prev == null || l.usa === prev), `${r} «${t}» → «${tr}» prod ${l.prod} usa ${l.usa} (esperaba ${esp}) ${l.duda}`);
});
const DET = [["us", "Rnd 1: 6 sc in MR (6)"], ["uk", "Rnd 1: 6 dc in MR (6)\nRnd 2: 2 dc in each st (12)\nRnd 3: (dc, 2 dc in next) x6 (18)"], ["uk", "UK terms. Row 1: tr in each st"], ["us", "Ch 3 (counts as dc), 2 dc in ring"], ["ja", "1段目 細編み6目"], ["es", "V1: 6 pb en AM (6)"], ["uk", "Rnd 1: ch 2, 2tr into ring, *ch2, 3tr into loop* rpt x 3"], ["uk", "Row 1: 1 htr in each st, miss 1 st"]];
DET.forEach(([r, t]) => { const d = L.detectar(t); ok(d.region === r && d.seguro, `detectar «${t}» → ${d.region} ${d.seguro}`); });
ok(!L.detectar("Row 1: dc in each st across").seguro, "dc sin pistas debe quedar como dudoso");
ok(L.traducir("5 dc", "us").texto === "5 pa" && L.traducir("5 dc", "uk").texto === "5 pb", "dc cambia entre US y UK");
ok(L.traducir("2 tr", "us").texto === "2 pad" && L.traducir("2 tr", "uk").texto === "2 pa", "tr cambia entre US y UK");
const D = (t, o) => L.leerDocumento(t, o), tit = d => d.pasos.map(p => `${p.seccion}|${p.titulo}|${p.recuento}`).join("\n");
let d = D("HEAD\nRnd 1: 6 sc in MR (6)\nRnds 2-3: sc in each st\naround (6)\nEARS (make 2)\nR1: 5 sc in MR (5)");
ok(tit(d) === "Cabeza|Vuelta 1|6\nCabeza|Vuelta 2|6\nCabeza|Vuelta 3|6\nOrejas (1 de 2)|Vuelta 1|5\nOrejas (2 de 2)|Vuelta 1|5", "piezas, rangos y copias:\n" + tit(d));
d = D("頭\n段 目数\n4 18\n3 18\n2 12\n1 6"); ok(d.pasos.map(p => p.recuento).join() === "6,12,18,18" && d.pasos[2].texto === "(1 pb, 1 aum) x6", "tabla japonesa al revés:\n" + tit(d));
d = D("Rnd 1: 6 sc in MR (6)\nRnd 2: inc x 6 (13)"); ok(d.pasos[1].estado === "revisa", "avisa si el recuento no cuadra");
d = D("Fila 1: 10 pb (10)\nFila 2: 1 cad, gira, 10 pb (10)\nFilas 3 a 6: repite filas 1 y 2"); ok(d.pasos.length === 6, "repetir filas: " + d.pasos.length);
for (let a = 1; a < 60; a++) for (let b = 1; b < 90; b++) { const t = L.desdeRecuento(a, b); if (/repartidos/.test(t)) continue; const l = L.leerVuelta(t, a, null); if (!(l.ok && l.prod === b && l.usa === a)) ok(false, `desdeRecuento ${a}→${b}: ${t} da ${l.prod}/${l.usa}`); }
d = D("Rosa: teje 12 puntos altos en un anillo.\n\nNaranja: 2 puntos altos en cada espacio.\n\nFin."); ok(d.porParrafos && d.pasos.length === 2, "sin vueltas numeradas: un paso por párrafo");
d = D("V1: 6 pb en AM (6)\nRemate: corta el hilo.\nPierna 2: repite de V1 a V1, sin cortar."); ok(d.pasos.length === 3 && d.pasos[2].seccion === "Pierna 2", "repetir una pieza:\n" + tit(d));
d = D("Squares\n(make 3)\nRnd 1: 6 sc in MR (6)"); ok(d.pasos.length === 3, "copias en su propia línea:\n" + tit(d));
const g = L.separarGrupos([{titulo: "Pierna 1 · V2"}, {titulo: "Pierna 1 · V3–V4", control: "x"}, {titulo: "Filas 5 a 7"}]);
ok(g.vueltas.map(v => v.titulo).join() === "Pierna 1 · V2,Pierna 1 · V3,Pierna 1 · V4,Fila 5,Fila 6,Fila 7" && g.origen.join() === "0,1,1,2,2,2", "separar grupos: " + g.vueltas.map(v => v.titulo));
console.log(`${n - malas} de ${n} pruebas correctas`); process.exit(malas ? 1 : 0);
