/* Pruebas de tapiz.js. Uso: node herramientas/probar_tapiz.js */
const T = require("../tapiz.js"); let n = 0, malas = 0;
const ok = (c, t) => { n++; if (!c) { malas++; console.log("✗", t); } };
const texto = "Row 1. 10 hdc white\nR 2. 4 mpa white, 6 petroleum blue mpa.\nF 3. 5 petroleum blue mpa, 5white mpa\nR 4. 6 white mpa, 2 gray\nmpa, 2 white mpa.\nF 5. 10 mpa white.";
let r = T.deTexto(texto);
ok(r && r.g.w === 10 && r.g.h === 5 && r.g.punto === "mpa" && !r.avisos.length, "lee filas en inglés con abreviaturas mezcladas");
ok(r.g.filas[1] === "0000111111" && r.g.filas[2] === "0000011111" && r.g.filas[3] === "0000002200", "dibuja ida y vuelta: " + r.g.filas);
ok(T.textoFila(r.g, 2) === "5 azul petróleo, 5 blanco", "vuelve a escribir la fila en el orden en que se teje: " + T.textoFila(r.g, 2));
ok(T.textoFila({...r.g, zurda: true}, 1) === "6 azul petróleo, 4 blanco", "mano izquierda invierte la lectura");
r = T.deTexto("Fila 1: 5A, 5B\nFila 2: 5B, 5A\nFila 3: 5A, 4B\nFila 4: 5B, 5A\nFila 5: 5A, 5B"); ok(r && r.avisos.length === 1 && /fila 3/.test(r.avisos[0]), "avisa si una fila no suma lo mismo");
ok(!T.deTexto("Rnd 1: 6 sc in MR (6)\nRnd 2: inc x 6 (12)\nRnd 3: (sc, inc) x 6 (18)\nRnd 4: sc in each st (18)"), "un amigurumi no es un tapiz");
ok(!T.deTexto("Row 1: 10 sc\nRow 2: ch 1, 10 sc\nRow 3: 10 sc\nRow 4: 10 sc"), "filas de un solo color no son un tapiz");
ok(!T.deTexto("Fila 1: 3 pa, 2 cad, 3 pa\nFila 2: 3 pa, 2 cad, 3 pa\nFila 3: 3 pa, 2 cad, 3 pa\nFila 4: 3 pa, 2 cad, 3 pa"), "puntos y cadenas no son colores");
ok(T.hebras("0011000").length === 2 && T.hebras("0011111100").length === 3, "una hebra se lleva escondida hasta 5 puntos");
const g = T.nuevo(4, 3, {filas: ["0000", "0100", "0000"]}); ok(T.limpiarSueltos(g).n === 1 && T.limpiarSueltos(g).g.filas[1] === "0000", "quita un punto suelto");
const m = {pts: 10, filas: 5, ancho: 5, alto: 3.5}; ok(T.aPuntos(m, 25, 29).w === 50 && T.aPuntos(m, 25, 29).h === 41 && Math.abs(T.medidas(m, 50, 42).alto - 29.4) < 1e-9, "pasa de centímetros a puntos y al revés");
for (let k = 0; k < 200; k++) { const w = 5 + k % 20, f = Array.from({length: 6}, () => Array.from({length: w}, () => "012"[Math.random() * 3 | 0]).join("")), a = T.nuevo(w, 6, {filas: f, colores: ["rojo", "azul", "verde"].map(x => ({nombre: x, hex: "#000000"}))}), b = T.deTexto(T.vueltasDe(a).map(v => `${v.titulo}: ${v.texto}`).join("\n")); const nom = q => q.filas.map(x => [...x].map(c => q.colores[T.CH.indexOf(c)].nombre).join()).join("|"); ok(b && nom(b.g) === nom(a), "ida y vuelta de texto a gráfico " + k); }
console.log(`${n - malas} de ${n} pruebas correctas`); process.exit(malas ? 1 : 0);
