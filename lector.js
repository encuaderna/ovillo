/* Ovillo · motor de lectura de patrones.
   Recibe texto (US, UK, japonés o español) y devuelve pasos con traducción, recuento y verificación.
   No usa la pantalla ni la red: se puede probar con Node (herramientas/probar_lector.js). */
(function (raiz) {
"use strict";

const PUNTOS = {
  cad: {es: "cadeneta", pl: "cadenetas", prod: 0, usa: 0},
  pd: {es: "punto deslizado", pl: "puntos deslizados", prod: 0, usa: 0},
  pb: {es: "punto bajo", pl: "puntos bajos", prod: 1, usa: 1},
  mpa: {es: "medio punto alto", pl: "medios puntos altos", prod: 1, usa: 1},
  pa: {es: "punto alto", pl: "puntos altos", prod: 1, usa: 1},
  pad: {es: "punto alto doble", pl: "puntos altos dobles", prod: 1, usa: 1},
  pat: {es: "punto alto triple", pl: "puntos altos triples", prod: 1, usa: 1},
  aum: {es: "aumento", pl: "aumentos", ayuda: "2 puntos en el mismo punto", prod: 2, usa: 1},
  aumpa: {es: "aumento de punto alto", pl: "aumentos de punto alto", ayuda: "2 puntos altos en el mismo punto", prod: 2, usa: 1},
  aummpa: {es: "aumento de medio punto alto", pl: "aumentos de medio punto alto", ayuda: "2 medios puntos altos en el mismo punto", prod: 2, usa: 1},
  dism: {es: "disminución", pl: "disminuciones", ayuda: "2 puntos cerrados juntos", prod: 1, usa: 2},
  dismpa: {es: "disminución de punto alto", pl: "disminuciones de punto alto", ayuda: "2 puntos altos cerrados juntos", prod: 1, usa: 2},
  dismmpa: {es: "disminución de medio punto alto", pl: "disminuciones de medio punto alto", ayuda: "2 medios puntos altos cerrados juntos", prod: 1, usa: 2},
  puff: {es: "punto puff", pl: "puntos puff", prod: 1, usa: 1},
  pina: {es: "punto piña", pl: "puntos piña", prod: 1, usa: 1},
  cangrejo: {es: "punto cangrejo", pl: "puntos cangrejo", prod: 1, usa: 1}
};
const REGIONES = {us: "Inglés de EE. UU. (US)", uk: "Inglés británico (UK)", ja: "Japonés", es: "Español"};
const ES_JA = /[\u3040-\u30ff\u4e00-\u9fff]/;

/* ---------- limpieza ---------- */
function limpiar(t) {
  return String(t || "").normalize("NFKC").replace(/\r\n?/g, "\n").replace(/[\u00a0\u2000-\u200a\u3000]/g, " ").replace(/[\u200b\u00ad\ufeff\ue000-\uf8ff\f]/g, "")
    .replace(/[∗＊✱⁎]/g, "*").replace(/[−‐‑]/g, "-").replace(/[~∼〜～]/g, "~").replace(/[ ]+\n/g, "\n");
}

/* ---------- detección de nomenclatura ---------- */
function detectar(texto) {
  const t = limpiar(texto), b = t.toLowerCase();
  const kana = (t.match(/[\u3040-\u30ff\u4e00-\u9fff]/g) || []).length, letras = (t.match(/[a-záéíóúñ]/gi) || []).length;
  if (kana >= 4 && kana * 4 > letras) return {region: "ja", seguro: true, razones: ["El texto está en japonés."]};
  const hay = re => re.test(b), cuenta = re => (b.match(re) || []).length;
  const es = cuenta(/\b(pb|mpa|cad|aum|dism|vuelta|vueltas|hilera|puntos?|cadenetas?|vareta|tejer|teje|cada|anillo|hilo|gancho|ganchillo)\b/g);
  const en = cuenta(/\b(sc|hdc|htr|dc|tr|ch|inc|dec|rnd|rnds|round|rounds|row|rows|st|sts|stitch|stitches|yarn|hook|each|next|crochet hook)\b/g);
  if (es > en) {
    const a = {region: "es", seguro: true, razones: ["El texto está en español."]};
    if (hay(/\bmp\b|medio punto(?! alto)/) && !hay(/\bpb\b|punto bajo/)) a.razones.push("Leí «mp» o «medio punto» como punto bajo, como se usa en Argentina y España.");
    return a;
  }
  if (!en) return {region: "es", seguro: false, razones: ["No encontré abreviaturas de crochet conocidas."]};
  const us = [], uk = []; let pus = 0, puk = 0;
  const U = (p, r) => { pus += p; us.push(r); }, K = (p, r) => { puk += p; uk.push(r); };
  if (hay(/\b(us|u\.s\.|american)\s*(crochet\s*)?(terms|terminology|abbreviations|notation)/) || hay(/\(us\b[^)]*\)/)) U(8, "El patrón dice que usa términos de EE. UU.");
  if (hay(/\b(uk|u\.k\.|british)\s*(crochet\s*)?(terms|terminology|abbreviations|notation)/)) K(8, "El patrón dice que usa términos británicos.");
  if (hay(/\bsc(\d|\b)|\bsc\d?tog|single crochet/)) U(6, "Aparece «sc» (single crochet), que solo existe en EE. UU.");
  if (hay(/\bhdc|half double/)) U(6, "Aparece «hdc», que solo existe en EE. UU.");
  if (hay(/\buk (half |double )?(treble|double|single|dc|tr)\b/)) K(8, "El patrón nombra sus puntos como «UK».");
  if (hay(/\bus (half )?(treble|double|single|dc|sc)\b/)) U(8, "El patrón nombra sus puntos como «US».");
  if (hay(/\bhtr|half treble/)) K(6, "Aparece «htr» (half treble), que solo existe en el Reino Unido.");
  if (hay(/\b(yrh|yoh)\b/)) K(3, "Aparece «yrh» o «yoh», de uso británico.");
  if (hay(/\bmiss (the |next |\d|1|one)/)) K(3, "Dice «miss» en vez de «skip».");
  if (hay(/\btension\b/) && !hay(/\bgauge\b/)) K(2, "Dice «tension» en vez de «gauge».");
  if (hay(/\bgauge\b/)) U(2, "Dice «gauge» en vez de «tension».");
  if (hay(/\bcolour/)) K(2, "Escribe «colour» a la británica.");
  if (hay(/\bcolor/)) U(1, "Escribe «color».");
  if (hay(/\b(skip|sk) (the |next |\d|1|one)/)) U(1, "Dice «skip».");
  if (hay(/ch\s*3[^.\n]{0,40}counts? as[^.\n]{0,20}\bdc\b/) || hay(/\bdc in (the )?(3rd|third|4th|fourth) ch/)) U(5, "El «dc» parte con 3 cadenetas: es un punto alto.");
  if (hay(/ch\s*3[^.\n]{0,40}counts? as[^.\n]{0,20}\btr\b/) || hay(/\btr in (the )?(3rd|third|4th|fourth) ch/)) K(5, "El «tr» parte con 3 cadenetas: es un punto alto.");
  if (!hay(/\bsc\d?\b|\bhdc/) && hay(/\bch(ain)?\.?\s*[23]\b[^.\n]{0,12}?[\s,(]\d*\s*tr\b/)) K(4, "El «tr» parte con 2 o 3 cadenetas y nunca aparece «sc»: es un punto alto.");
  if (hay(/\bch(ain)?\.?\s*3\b[^.\n]{0,12}?[\s,(]\d*\s*dc\b/) && !hay(/\btr\b/)) U(3, "El «dc» parte con 3 cadenetas: es un punto alto.");
  if (hay(/\bdc in (the )?(2nd|second) ch/)) K(5, "El «dc» parte en la 2.ª cadeneta: es un punto bajo.");
  if (!hay(/\bsc\d?\b|\bhdc/) && hay(/\bdc\b/)) {
    // Crecimiento por vuelta: 6 por vuelta es punto bajo, 12 es punto alto.
    const c = [...b.matchAll(/^.*?\b(?:rnd|round|r)\w*\.?\s*(\d+)\b.*?[\(\[](\d+)[^\d)\]]{0,14}[\)\]]\.?\s*$/gm)].map(m => +m[2]);
    const d = c.slice(1).map((x, i) => x - c[i]).filter(x => x > 0);
    if (d.filter(x => x === 6).length >= 2) K(5, "El «dc» crece de 6 en 6 puntos por vuelta y nunca aparece «sc»: es un punto bajo.");
    else if (d.filter(x => x === 12).length >= 2) U(4, "El «dc» crece de 12 en 12 puntos por vuelta: es un punto alto.");
  }
  if (!pus && !puk) return {region: "us", seguro: !hay(/\b(dc|tr|dtr)\b|double crochet|treble/), razones: hay(/\b(dc|tr|dtr)\b|double crochet|treble/) ? ["El patrón usa «dc» o «tr» y no trae pistas del país."] : ["No usa puntos que cambien entre EE. UU. y Reino Unido."]};
  const r = pus >= puk ? "us" : "uk", dif = Math.abs(pus - puk);
  return {region: r, seguro: dif >= 3, razones: r === "us" ? us : uk, contra: r === "us" ? uk : us};
}

/* ---------- traducción: se recorre el texto una sola vez y gana la primera regla que calza ---------- */
const ST = "(?:sts?\\b\\.?|stitch(?:es)?\\b)";
function reglasIngles(region) {
  const uk = region === "uk";
  const S = uk
    ? {"double crochets?|dc|sc|single crochets?": "pb", "half trebles?(?: crochets?)?|htr|hdc": "mpa", "double trebles?(?: crochets?)?|dtr": "pad", "triple trebles?|ttr|trtr": "pat", "trebles?(?: crochets?)?|trs?": "pa"}
    : {"single crochets?|scs?": "pb", "half double crochets?|hdcs?": "mpa", "double trebles?(?: crochets?)?|dtr": "pat", "trebles?(?: crochets?)?|triple crochets?|trc?s?": "pad", "double crochets?|dcs?": "pa"};
  const orden = Object.entries(S).sort((a, b) => b[0].length - a[0].length);
  const cual = w => { for (const [k, v] of orden) if (new RegExp("^(?:" + k + ")$", "i").test(w)) return v; return w; };
  const P = "(" + ["half double crochets?", "half trebles?(?: crochets?)?", "double trebles?(?: crochets?)?", "triple trebles?", "triple crochets?", "single crochets?", "double crochets?", "trebles?(?: crochets?)?", "hdcs?", "htr", "dtr", "ttr", "trtr", "trc", "scs?", "dcs?", "trs?"].join("|") + ")";
  const aum = p => p === "pb" ? "aum" : p === "pa" ? "aum pa" : p === "mpa" ? "aum mpa" : `2 ${p} en el mismo punto`;
  const dis = (p, n) => +n === 2 ? (p === "pb" ? "dism" : p === "pa" ? "dism pa" : p === "mpa" ? "dism mpa" : `2 ${p} juntos`) : `${n} ${p} juntos`;
  const N = {one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10};
  const R = [
    // abreviaturas compuestas
    [`${P}\\s*(\\d)\\s*tog(?:ether)?\\b`, m => dis(cual(m[1]), m[2])],
    [`(\\d+) ${P} tog(?:ether)?\\b`, m => dis(cual(m[2]), m[1])],
    [`${P} (?:inc(?:rease)?s?)\\b`, m => aum(cual(m[1]))], [`inc(?:rease)?s? ${P}\\b`, m => aum(cual(m[1]))],
    [`${P} (?:dec(?:rease)?s?)\\b`, m => dis(cual(m[1]), 2)],
    [`fp\\s?${P}\\b`, m => cual(m[1]) + " en relieve delantero"], [`bp\\s?${P}\\b`, m => cual(m[1]) + " en relieve trasero"],
    ["(?:inv(?:isible)?\\.?\\s*dec(?:rease)?s?|invdec)\\b", () => "dism invisible"],
    ["(?:reverse|rev) ?(?:sc|dc|single crochet|double crochet)\\b|crab stitch", () => "punto cangrejo"],
    // número después del punto
    ["ch(?:ain)?-(\\d+) (?:sps?|spaces?|loops?|lps?)\\b\\.?", m => `espacio de ${m[1]} cad`],
    ["(?:ch|chain|chains)\\.? ?(\\d+)\\b", m => `${m[1]} cad`],
    [`${P} (\\d+)\\b(?! ?(?:tog|st|x\\b|times))`, m => `${m[2]} ${cual(m[1])}`],
    ["inc(?:rease)? (\\d+)\\b(?! ?(?:x\\b|times|st))", m => `${m[1]} aum`], ["dec(?:rease)? (\\d+)\\b(?! ?(?:x\\b|times|st))", m => `${m[1]} dism`],
    ["(?:sl|slip) ?-?(?:sts?\\b\\.?|stitch(?:es)?) (\\d+)\\b", m => `${m[1]} pd`],
    // posiciones
    [`in(?:to)? each of (?:the )?(?:next|following) (\\d+) (?:${ST}|${P})`, m => `en los siguientes ${m[1]} puntos`],
    [`(?:in(?:to)? |over |across )?(?:the )?(?:next|following) (\\d+) (?:${ST}|${P}(?=\\W|$))`, m => `en los siguientes ${m[1]} puntos`],
    ["(?:in(?:to)? )?(?:the )?(?:next|following) (\\d+)(?=\\s*(?:[,;.)\\]*]|$))", m => `en los siguientes ${m[1]} puntos`],
    [`in(?:to)? (?:the )?(?:last|remaining) (\\d+) ${ST}`, m => `en los últimos ${m[1]} puntos`], [`in(?:to)? (?:the )?first (\\d+) ${ST}`, m => `en los primeros ${m[1]} puntos`],
    [`in(?:to)? (?:the )?(?:next|following) (?:${ST}|${P}(?=\\W|$))`, () => "en el siguiente punto"],
    [`in(?:to)? (?:the )?same (?:${ST}|${P}(?=\\W|$))`, () => "en el mismo punto"], [`in(?:to)? (?:the )?last (?:${ST}|${P}(?=\\W|$))`, () => "en el último punto"],
    [`(?:in(?:to)?|to) (?:the )?(?:first|1st) (?:${ST}|${P}(?=\\W|$))`, () => "en el primer punto"],
    [`(?:in(?:to)? )?(?:each|every) (?:${ST}|${P}(?=\\W|$))(?: (?:all )?(?:around|across|to (?:the )?end|of (?:the )?(?:round|rnd|row)))?`, () => "en cada punto"],
    ["in(?:to)? each ch(?:ain)?(?: across)?\\b", () => "en cada cad"], ["in(?:to)? (?:the )?next (?:ch(?:ain)?-? ?)?(?:sp|space)\\b", () => "en el siguiente espacio"],
    ["in(?:to)? each (?:corner|sp|space)\\b", () => "en cada espacio"], ["in(?:to)? (?:the )?same (?:sp|space)\\b", () => "en el mismo espacio"],
    ["in(?:to)? (?:the )?(\\d)(?:st|nd|rd|th) ch(?:ain)?(?: st)? from (?:the )?hook", m => `en la ${m[1]}ª cad desde el gancho`], ["in(?:to)? (?:the )?second ch(?:ain)? from (?:the )?hook", () => "en la 2ª cad desde el gancho"],
    ["in(?:to)? (?:a |the |your )?(?:magic|adjustable) (?:ring|circle|loop)|in(?:to)? (?:a |the )?(?:mr|mc)\\b", () => "en el anillo mágico"],
    ["(?:make |start with |create )?(?:a |an |the )?(?:magic|adjustable) (?:ring|circle|loop)|\\b(?:mr|mc)\\b", () => "anillo mágico"],
    ["(?:to )?form(?:ing)? (?:a )?(?:ring|loop|circle)", () => "para formar un anillo"], ["to join\\b", () => "para cerrar"], ["in(?:to)? (?:the )?ring\\b", () => "en el anillo"],
    [`(to |on |onto |of |in )?the (${Object.keys(PARTES_EN).filter(k => !/instr|pattern|body2|left|right|assembly|finish/.test(k)).join("|")})\\b`, m => { const p = PARTES_EN[m[2].toLowerCase()], pl = /s$/.test(p), fem = /^(cabeza|oreja|pierna|cola|nariz|mano|ala|aleta|base|asa|correa|manga|espalda|hoja|flor|mejilla|bufanda)/.test(p), a = pl ? (fem ? "las" : "los") : fem ? "la" : "el", q = (m[1] || "").trim().toLowerCase(); return (q === "to" || q === "onto" ? (a === "el" ? "al" : "a " + a) : q === "of" ? (a === "el" ? "del" : "de " + a) : q ? "en " + a : a) + " " + p; }],
    ["(?:(?:in|through|working in|work in) )?(?:the )?(?:back loops?(?: only)?|blo)\\b", () => "por la hebra trasera"], ["(?:(?:in|through|working in|work in) )?(?:the )?(?:front loops?(?: only)?|flo)\\b", () => "por la hebra delantera"],
    // repeticiones
    ["(?:repeat|rep|rpt)\\.?(?: from)? \\*(?: to \\*)?", () => "repite desde *"], ["(?:repeat|rep|rpt)\\.? between \\*s?(?: and \\*)?", () => "repite desde *"],
    ["(\\d+) more times?", m => `${m[1]} veces más`], ["(\\d+) times?(?: total)?\\b", m => `${m[1]} veces`], ["twice more", () => "2 veces más"], ["twice", () => "2 veces"], ["once more", () => "1 vez más"], ["once", () => "1 vez"],
    ["(?:one|two|three|four|five|six|seven|eight|nine|ten) (more )?times", m => { const n = N[m[0].split(" ")[0].toLowerCase()]; return `${n} veces${m[1] ? " más" : ""}`; }],
    ["(?:(?:repeat|rep|rpt) )?(?:all )?around\\b", () => "toda la vuelta"], ["across\\b|to (?:the )?end(?: of (?:the )?(?:row|rnd|round))?\\b", () => "hasta el final"],
    [`(?:until|to) (?:the )?last (\\d+) ${ST}`, m => `hasta los últimos ${m[1]} puntos`], [`(?:until|to) (?:the )?last ${ST}`, () => "hasta los últimos 1 puntos"],
    // cierre, inicio, varios
    ["(?:join|close) with (?:a )?(?:sl|slip) ?-?(?:sts?\\b\\.?|stitch)", () => "cierra con pd"], ["(?:sl|slip) ?-?(?:sts?\\b\\.?|stitch(?:es)?)|\\bss\\b", () => "pd"],
    ["(?:yarn|colou?r) ([A-H])\\b(?! )", m => `${/^y/i.test(m[0]) ? "hilo" : "color"} ${m[1].toUpperCase()}`], ["(?:yarn|colou?r) ([B-H])\\b", m => `${/^y/i.test(m[0]) ? "hilo" : "color"} ${m[1].toUpperCase()}`],
    ["(?:repeat|rep|rpt) (rnd|round|row) (\\d+)\\b(?! ?(?:-|–|&|and|to|,))", m => `repite la ${/row/i.test(m[1]) ? "fila" : "vuelta"} ${m[2]}`],
    ["(?:repeat|rep|rpt) (?:rnds?|rounds?)\\b", () => "repite las vueltas"], ["(?:repeat|rep|rpt) rows?\\b", () => "repite las filas"],
    ["does not count as (?:a )?(?:st|stitch)\\b", () => "no cuenta como punto"], ["(?:here and throughout|throughout)", () => "siempre"], ["counts? as (?:the )?(?:first )?", () => "cuenta como "],
    ["fasten off(?: and)?,? (?:leaving|leave) a (?:long )?(?:tail|end)(?: (?:for|to) sew(?:ing)?)?", () => "remata y deja una hebra larga para coser"], ["(?:leaving|leave) a (?:long )?(?:tail|end)(?: (?:for|to) sew(?:ing)?)?", () => "deja una hebra larga para coser"],
    ["fasten off", () => "remata"], ["\\bfo\\b", () => "remata"], ["weave in (?:all |the |your )?(?:loose )?ends?", () => "esconde las hebras"], ["cut (?:the )?yarn", () => "corta el hilo"], ["finish off", () => "remata"],
    ["do not (?:join|close)", () => "no cierres"], ["don'?t (?:join|close)", () => "no cierres"], ["do not turn", () => "no gires"], ["do not (?:fasten off|cut)", () => "no cortes"], ["do not stuff", () => "no rellenes"],
    ["(?:change|switch) (?:to )?(?:colou?r|yarn)?(?: to)?", () => "cambia a color"], ["(?:with|using) (?:colou?r )?", () => "con "],
    ["stuff\\b", () => "rellena"], ["(?:fiberfill|fibrefill|stuffing|polyfill)", () => "relleno"], ["firmly", () => "con firmeza"], ["lightly", () => "poco"], ["as you go", () => "a medida que avanzas"],
    ["sew\\b", () => "cose"], ["attach\\b", () => "fija"], ["pin\\b", () => "sujeta con alfileres"], ["embroider (?:the )?", () => "borda "], ["place (?:the )?", () => "coloca "], ["insert (?:the )?", () => "pon "],
    ["(?:safety )?eyes", () => "ojos"], ["(?:stitch )?markers?", () => "marcador"], ["nose", () => "nariz"], ["mouth", () => "boca"],
    ["between (?:rnds?|rounds?|rows?)", () => "entre las vueltas"], ["(?:rnds?|rounds?)\\b\\.?", m => /s\.?$/i.test(m[0]) ? "vueltas" : "vuelta"], ["rows?\\b", m => /s$/i.test(m[0]) ? "filas" : "fila"],
    ["(?:turn|turning)\\b", () => "gira"], ["join\\b", () => "une"], [`(?:skip|sk|miss) (?:the )?(?:next )?(\\d+) (?:${ST}|chs?|chains?|${P})`, m => `salta ${m[1]} puntos`], [`(?:skip|sk|miss) (?:the )?(?:next |first )?(?:${ST}|ch|chain|${P})`, () => "salta 1 punto"], ["(?:skip|sk|miss)\\b", () => "salta"],
    ["(?:increase|inc)s?\\b", () => "aum"], ["(?:decrease|dec)s?\\b", () => "dism"], ["(?:popcorn|pc)(?: stitch| st)?\\b", () => "punto piña"], ["puff(?: stitch| st)?\\b", () => "punto puff"], ["picot\\b", () => "picot"], ["shell\\b", () => "abanico"], ["cluster\\b|\\bcl\\b", () => "racimo"], ["bobble\\b", () => "punto garbanzo"],
    [`${P}(?=\\W|$)`, m => cual(m[1])], ["(?:chains?|chs?)\\b", () => "cad"], ["sps?\\b|spaces?\\b", () => "espacio"], ["corners?\\b", () => "esquina"], ["loops?\\b|lps?\\b", () => "hebra"],
    [`${ST}`, m => /^(st|stitch)\b/i.test(m[0]) ? "punto" : "puntos"], ["(?:yarn over|yo|yoh|yrh)\\b", () => "lazada"], ["yarn\\b", () => "hilo"], ["hook\\b", () => "gancho"], ["tail\\b", () => "hebra"], ["piece\\b", () => "pieza"],
    ["right side|\\brs\\b", () => "derecho"], ["wrong side|\\bws\\b", () => "revés"], ["(?:the )?previous (?:rnd|round)", () => "la vuelta anterior"], ["(?:the )?previous row", () => "la fila anterior"],
    ["work (?:even|in (?:a )?spiral|in rounds)", m => /even/i.test(m[0]) ? "sin aumentos ni disminuciones" : /spiral/i.test(m[0]) ? "teje en espiral" : "teje en redondo"], ["work\\b|crochet\\b|make\\b", () => "teje"], ["repeat\\b|rep\\b|rpt\\b", () => "repite"], ["continue\\b", () => "continúa"], ["finish(?:ed|ing)?\\b", () => "terminar"], ["close (?:the )?(?:hole|opening)", () => "cierra la abertura"], ["for each\\b", () => "por cada"],
    ["apart\\b", () => "de distancia"], ["then\\b", () => "luego"], ["and\\b", () => "y"], ["or\\b", () => "o"], ["until\\b", () => "hasta"], ["with\\b", () => "con"], ["for\\b", () => "para"], ["to\\b", () => "a"], ["from\\b", () => "desde"], ["of\\b", () => "de"], ["on\\b", () => "en"], ["in(?:to)?\\b", () => "en"], ["the\\b", () => "el"], ["an?\\b", m => m[0] === "A" ? "A" : "un"], ["each\\b", () => "cada"], ["next\\b", () => "siguiente"], ["last\\b", () => "último"], ["first\\b", () => "primero"], ["same\\b", () => "mismo"], ["total\\b", () => "total"], ["both\\b", () => "ambos"], ["only\\b", () => "solo"], ["long\\b", () => "largo"], ["between\\b", () => "entre"], ["now\\b", () => "ahora"], ["body\\b", () => "cuerpo"], ["head\\b", () => "cabeza"], ["legs?\\b", m => /s$/i.test(m[0]) ? "piernas" : "pierna"], ["arms?\\b", m => /s$/i.test(m[0]) ? "brazos" : "brazo"], ["ears?\\b", m => /s$/i.test(m[0]) ? "orejas" : "oreja"], ["color|colour", () => "color"], ["x\\b", () => "x"]
  ];
  return R.map(([r, f]) => [new RegExp(/^[(\\]?\\b|\\b$|\\W/.test(r) ? r : "(?:" + r + ")\\b", "iy"), f]);
}
const JP = {"中長編み|中長編": "mpa", "三つ巻き長編み": "pat", "長々編み|長長編み|長々編": "pad", "長編み|長編": "pa", "細編み|細編|こま編み|こま編": "pb", "くさり編み|くさり|鎖編み|鎖編|鎖|クサリ": "cad", "引き抜き編み|引抜き編み|引き抜き|引抜": "pd"};
function reglasJapones() {
  const orden = Object.entries(JP), cual = w => { for (const [k, v] of orden) if (new RegExp("^(?:" + k + ")$").test(w)) return v; return w; };
  const P = "(" + orden.map(x => x[0]).join("|") + ")", ANI = "(?:わ|輪)(?:の作り目|の中)?";
  const dis = (p, n) => +n === 2 && p === "pb" ? "dism" : +n === 2 && (p === "pa" || p === "mpa") ? "dism " + p : `${n} ${p} juntos`;
  const R = [
    [`${ANI}(?:に|を作り|へ|から)?[、, ]*${P}(?:を|で)? ?(\\d+) ?目(?:を)?(?:編み入れる|編み入れます|編み入れ|編みます|編む)?`, m => `${m[2]} ${cual(m[1])} en el anillo mágico`],
    ["わの作り目|輪の作り目|(?:わ|輪)の中(?:に)?|輪(?:に)?|わ(?=に|を)", () => "anillo mágico"],
    [`${P} ?(\\d+) ?目 ?(?:の)?一度`, m => dis(cual(m[1]), m[2])], ["(\\d+) ?目 ?(?:の)?一度", m => dis("pb", m[1])],
    [`${P}(?:を)? ?(\\d+) ?目(?:を)?編み入れる?`, m => +m[2] === 2 ? (cual(m[1]) === "pb" ? "aum" : "aum " + cual(m[1])) : `${m[2]} ${cual(m[1])} en el mismo punto`],
    [`${P}の?(?:増し目|増目)`, m => cual(m[1]) === "pb" ? "aum" : "aum " + cual(m[1])], [`${P}の?(?:減らし目|減目)`, m => dis(cual(m[1]), 2)],
    ["(?:細編みの?|こま編みの?)?すじ編み(?:を)? ?(\\d+) ?目", m => `${m[1]} pb por la hebra trasera`], ["(?:細編みの?)?(?:すじ編み|うね編み)", () => "pb por la hebra trasera"],
    ["(?:増し目|増目)(?:を)? ?(\\d+) ?(?:回|目)", m => `${m[1]} aum`], ["(?:減らし目|減目)(?:を)? ?(\\d+) ?(?:回|目)", m => `${m[1]} dism`], ["増し目|増目", () => "aum"], ["減らし目|減目", () => "dism"],
    ["(?:毎段)?(\\d+) ?目(?:ずつ)?(?:増やす|増す|増やし|増し|増)", m => `aumenta ${m[1]} puntos repartidos`], ["(?:毎段)?(\\d+) ?目(?:ずつ)?(?:減らす|減らし|減)", m => `disminuye ${m[1]} puntos repartidos`],
    ["増減(?:なし|なく|無し|せず)(?:で|に)?(?:編む|編みます)?", () => "sin aumentos ni disminuciones"],
    [`${P}(?:を|で)? ?(\\d+) ?目`, m => `${m[2]} ${cual(m[1])}`], [`(\\d+) ?目(?:の)?${P}`, m => `${m[1]} ${cual(m[2])}`], [`${P}`, m => cual(m[1])],
    ["(?:を)?[x×] ?(\\d+) ?回?", m => ` x${m[1]}`], ["(?:を|の)? ?(\\d+) ?回(?:を)?(?:繰り返す|繰り返し|くり返す|くりかえす|繰返す|繰り返します|編む)?", m => ` x${m[1]}`],
    ["立ち上がり(?:の)?", () => "de subida "], ["前段の(?:各|すべての)?目(?:に)?|(?:各|全)目(?:に)?|すべての目に", () => "en cada punto"], ["前段", () => "vuelta anterior"], ["手前(?:側)?(?:の)?半目(?:に|を)?", () => "por la hebra delantera"], ["(?:向こう|向う|奥)側?(?:の)?半目(?:に|を)?", () => "por la hebra trasera"],
    ["(\\d+) ?段目", m => `vuelta ${m[1]}`], ["(\\d+) ?段", m => `${m[1]} vueltas`], ["(\\d+) ?目", m => `${m[1]} puntos`],
    ["糸(?:端)?を(?:(?:約)?(\\d+)cm)?(?:残して|残し)(?:て)?(?:切る|切ります)?", m => `corta el hilo dejando ${m[1] ? m[1] + " cm" : "una hebra larga"}`], ["糸を切る|糸を切ります|糸を切り", () => "corta el hilo"], ["糸始末(?:をする)?|糸の始末", () => "esconde las hebras"],
    ["(?:手芸)?(?:綿|わた|ワタ)を(?:しっかり)?(?:詰める|つめる|詰めます|入れる|詰め)", m => /しっかり/.test(m[0]) ? "rellena con firmeza" : "rellena"], ["(?:手芸)?(?:綿|わた|ワタ)", () => "relleno"],
    ["(?:縫い付ける|縫いつける|縫い付けます|とじ付ける|とじつける|つける|付ける)", () => "cose en su lugar"], ["(?:とじる|はぐ|巻きかがり)", () => "cose los bordes"], ["(?:絞る|しぼる|絞ります|絞り止め)", () => "frunce y cierra"], ["刺しゅう(?:する)?|刺繍(?:する)?|ししゅう", () => "borda"], ["残り(?:の)?(?:目)?", () => "los puntos restantes"],
    ["配色糸?", () => "color de contraste"], ["地糸", () => "color base"], ["糸を(?:替える|かえる|変える)|色を(?:替える|変える)", () => "cambia de color"], ["編み終わり", () => "final del tejido"], ["編み始め|編みはじめ", () => "inicio del tejido"], ["作り目", () => "base"], ["ぐるぐる編む|らせん(?:状)?(?:に編む)?", () => "teje en espiral"], ["裏(?:側)?", () => "revés"], ["表(?:側)?", () => "derecho"],
    ["毎段", () => "en cada vuelta "], ["編み(?:ます|入れる)|編む|編み", () => "teje"], ["まで", () => " hasta aquí"], ["から", () => " desde ahí"],
    [`(頭|顔|胴体|胴|体|ボディ|耳|手足|手|腕|足|脚|しっぽ|尻尾|鼻|口|目玉|くちばし|羽|ひれ|帽子|底|側面|ふた|持ち手)`, m => PARTES_JA[m[1]]],
    ["[をにでのはとがへ]", () => " "], ["[、､]", () => ", "], ["[。｡]", () => ". "], ["・", () => " "], ["[「」【】『』]", () => ""], ["[※★●■◆○]", () => ""]
  ];
  return R.map(([r, f]) => [new RegExp(r, "iy"), f]);
}
const PARTES_JA = {"頭": "cabeza", "顔": "cara", "胴体": "cuerpo", "胴": "cuerpo", "体": "cuerpo", "ボディ": "cuerpo", "耳": "oreja", "手足": "brazos y piernas", "手": "brazo", "腕": "brazo", "足": "pierna", "脚": "pierna", "しっぽ": "cola", "尻尾": "cola", "鼻": "nariz", "口": "boca", "目玉": "ojo", "くちばし": "pico", "羽": "ala", "ひれ": "aleta", "帽子": "gorro", "底": "base", "側面": "costado", "ふた": "tapa", "持ち手": "asa"};
const PARTES_EN = {head: "cabeza", body: "cuerpo", "head and body": "cabeza y cuerpo", ear: "oreja", ears: "orejas", arm: "brazo", arms: "brazos", leg: "pierna", legs: "piernas", tail: "cola", nose: "nariz", snout: "hocico", muzzle: "hocico", beak: "pico", wing: "ala", wings: "alas", feet: "pies", foot: "pie", hand: "mano", hands: "manos", hair: "pelo", hat: "gorro", fin: "aleta", fins: "aletas", belly: "vientre", horn: "cuerno", horns: "cuernos", eyes: "ojos", assembly: "armado", finishing: "acabados", base: "base", sides: "costados", handle: "asa", handles: "asas", strap: "correa", border: "borde", edging: "borde", sleeve: "manga", sleeves: "mangas", back: "espalda", front: "delantero", neck: "cuello", body2: "cuerpo", petals: "pétalos", leaf: "hoja", leaves: "hojas", flower: "flor", bottom: "base", cheeks: "mejillas", scarf: "bufanda", shell: "caparazón", tentacles: "tentáculos", left: "izquierda", right: "derecha", instructions: "instrucciones", pattern: "patrón"};
const cacheReglas = {};
const COLORES = {white: "blanco", black: "negro", red: "rojo", blue: "azul", green: "verde", yellow: "amarillo", brown: "café", pink: "rosado", grey: "gris", gray: "gris", orange: "naranja", purple: "morado", beige: "beige", cream: "crema"};

function traducir(texto, region) {
  if (region === "es") return {texto, faltan: []};
  const reglas = cacheReglas[region] || (cacheReglas[region] = region === "ja" ? reglasJapones() : reglasIngles(region));
  let t = limpiar(texto).replace(/×/g, "x");
  if (region === "ja") { // «A、Bを6回» sin paréntesis repite toda la frase
    t = t.replace(/(^|[。:：])([^。:：()\[\]{}「]*[、,][^。:：()\[\]{}]*?)を ?(\d+) ?回(?:繰り返す|くり返す|くりかえす|繰返す|繰り返します)?/g, "$1($2)x$3回").replace(/「([^」]*)」/g, "($1)");
  } else t = t.replace(/(\d)([a-z])/gi, (m, a, b) => /[a-z]/i.test(b) ? a + " " + b : m).replace(/(\d) (st|nd|rd|th|mm|cm|g|m)\b(?! ?[*x])/gi, (m, a, b) => /^(st)$/i.test(b) ? (/(^|\D)1$/.test("" + a) ? a + " " + b : a + " " + b) : a + b)
      .replace(/\b(sc|dc|hdc|tr|htr) ?(\d) tog/gi, "$1 $2tog").replace(/\b(1) st (st|ch|rnd|round|row|dc|sc|tr)\b/gi, "first $2");
  let i = 0, out = ""; const faltan = [], ja = region === "ja";
  while (i < t.length) {
    const previa = i ? t[i - 1] : " ";
    if (ja || !/[a-z0-9]/i.test(previa)) {
      let hit = null;
      for (const [re, f] of reglas) { re.lastIndex = i; const m = re.exec(t); if (m && m[0].length) { hit = [m, f]; break; } }
      if (hit) {
        const r = hit[1](hit[0]);
        if (ja && out && /[\wáéíóúñ)]$/.test(out) && /^[\wáéíóúñ(]/.test(r)) out += " ";
        out += r; i += hit[0][0].length;
        if (!ja && r.endsWith(" ") && t[i] === " ") i++;
        continue;
      }
    }
    if (/[a-z]/i.test(t[i])) {
      const w = /^[a-z'’-]+/i.exec(t.slice(i))[0], c = COLORES[w.toLowerCase()];
      if (!c && w.length > 1 && !PUNTOS[w.toLowerCase()]) faltan.push(w);
      if (ja && out && /[\wáéíóúñ]$/.test(out)) out += " ";
      out += c || w; i += w.length; continue;
    }
    if (ES_JA.test(t[i])) { const w = /^[\u3040-\u30ff\u4e00-\u9fff]/.exec(t.slice(i))[0]; faltan.push(w); if (out && /[\wáéíóúñ]$/.test(out)) out += " "; out += w; i += w.length; continue; }
    out += t[i++];
  }
  out = out.replace(/ {2,}/g, " ").replace(/ ([,.;:)\]])/g, "$1").replace(/([(\[]) /g, "$1").replace(/\ben el (cuerpo|cabeza)/g, (m, a) => a === "cabeza" ? "en la cabeza" : m).trim();
  return {texto: out, faltan: [...new Set(faltan)]};
}

/* ---------- lectura de una vuelta (siempre sobre el texto en español) ---------- */
function canon(texto) {
  let t = " " + limpiar(texto).toLowerCase().normalize("NFD").replace(/[\u0300-\u0302\u0304-\u036f]/g, "").replace(/ñ/g, "n") + " ";
  t = t.replace(/×/g, " x ").replace(/(\d)\s*[ªº]/g, "$1o").replace(/\{/g, "[").replace(/\}/g, "]").replace(/\bp\.\s?b\.?/g, "pb").replace(/\bp\.\s?a\.?/g, "pa").replace(/\bm\.\s?p\.\s?a\.?/g, "mpa").replace(/\bp\.\s?[de]\.?(?=\W)/g, "pd")
    .replace(/(\d)(?=(pb|pa|mpa|pad|mp|cad|aum|dism|pd|pt|pts|puntos|x|v)\b)/g, "$1 ").replace(/\bx(?=\d)/g, "x ");
  const s = [[/\bmedi[oa]s? (puntos? altos?|varetas?|varas?)\b/g, "mpa"], [/\bpuntos? altos? triples?\b/g, "pat"], [/\b(puntos? altos? dobles?|varetas? dobles?|dobles? varetas?)\b/g, "pad"], [/\bpuntos? (altos?)\b|\bvaretas?\b/g, "pa"],
    [/\bpuntos? bajos?\b|\bmedios? puntos?\b|\bmp\b/g, "pb"], [/\bpuntos? (deslizados?|enanos?|rasos?|corridos?)\b|\bpe\b|\bpr\b/g, "pd"], [/\bpuntos? puff\b/g, "puff"], [/\bpuntos? pina\b/g, "pina"], [/\bpuntos? cangrejo\b/g, "cangrejo"],
    [/\b(cadenetas?|cadenas?|cads|cad\.)(?=\W)/g, "cad"], [/\b(aumentos?|aumentar|aum\.|aums)(?=\W)/g, "aum"], [/\b(disminucion(es)?|disminuir|dism\.|dis|dim)\b/g, "dism"], [/\bdism(?:\.)? invisibles?\b/g, "dism"],
    [/\baum (?:de |en )?(pa|mpa)\b/g, "aum$1"], [/\bdism (?:de |en )?(pa|mpa)\b/g, "dism$1"], [/\baum (?:de |en )?pb\b/g, "aum"], [/\bdism (?:de |en )?pb\b/g, "dism"], [/\bsin (?:hacer )?aum ni dism\b/g, "sinaum"],
    [/\b(anillo|circulo|aro) (magico|ajustable|de inicio)\b|\bam\b/g, "anillo"], [/\bpuntos?\b|\bpts?\b\.?|\bpunt\b/g, "pt"], [/\bun[ao]?\b(?= (pb|pa|mpa|pad|pat|aum|dism|cad|pd|pt))/g, "1"],
    [/\b2 pb (juntos|cerrados juntos|en 1)\b/g, "dism"], [/[,;]?\s*(?:tejiendo |tejidos? |trabajando )?(?:solo |solamente )?(?:por|en|tomando) (?:solo )?(?:la |las )?hebras? (?:trasera|delantera)s?(?: solamente| solo)?/g, " "], [/\(?\b(?:en )?(?:blo|flo)\b\)?:?/g, " "], [/\ben relieve (delantero|trasero)\b/g, " "], [/\bcada un[oa] de\b/g, "cada"], [/\b(1 vez)\b/g, "1 veces"]];
  s.forEach(([a, b]) => t = t.replace(a, b));
  return t.replace(/\s+/g, " ").trim();
}
const PT = "pb|mpa|pa|pad|pat|aumpa|aummpa|aum|dismpa|dismmpa|dism|puff|pina|cangrejo";
function nodo(clausula) {
  let c = clausula.trim().replace(/^(y|luego|despues|teje|tejer|haz|hacer|con)\s+/, "").replace(/^(y|luego|teje|haz)\s+/, "").trim(), m;
  if (!c) return {nada: true};
  if (/^(gira|voltea|no cierres|no gires|cierra|une|no cortes|en espiral|teje en (espiral|redondo)|pon marcador|coloca (el )?marcador)\b/.test(c)) return {accion: c};
  if (/^sinaum$/.test(c)) return {R: true, id: "pb", n: 1};
  if (m = /^(\d+) (?:pt|pb) sinaum$/.exec(c)) return {id: "pb", n: +m[1], prod: +m[1], usa: +m[1]};
  if (m = new RegExp(`^(?:anillo)(?: (?:de|con) (\\d+) (${PT}))?$`).exec(c)) return m[1] ? {id: m[2], n: +m[1], prod: +m[1] * PUNTOS[m[2]].prod, usa: 0, anillo: true} : {anillo: true, accion: "anillo mágico"};
  if (m = /^(\d+)? ?cad\b(.*)$/.exec(c)) { if (/cada|siguientes/.test(m[2])) return {duda: c}; const n = +(m[1] || 1); return {id: "cad", n, prod: 0, usa: 0, cad: n}; }
  if (m = /^(\d+)? ?pd\b(.*)$/.exec(c)) return {id: "pd", n: +(m[1] || 1), prod: 0, usa: 0, cierre: true};
  if (m = /^salta (?:(\d+) pt|(?:el )?(?:siguiente )?pt(?: siguiente)?)$/.exec(c)) return {salta: +(m[1] || 1), n: +(m[1] || 1), prod: 0, usa: +(m[1] || 1)};
  if (m = /^(\d+) (pb|mpa|pa|pad|pat) juntos$/.exec(c)) return {id: m[2], juntos: +m[1], n: 1, prod: 1, usa: +m[1]};
  m = new RegExp(`^(?:(\\d+) )?(${PT})(?: (?:x )?(\\d+)(?: veces)?(?! ?pt))?(?: (.*))?$`).exec(c);
  if (!m) return {duda: c};
  const expl = m[1] != null, id = m[2], p = PUNTOS[id], n = +(m[1] || 1) * +(m[3] || 1); let r = (m[4] || "").replace(/^(en|sobre|alrededor de) /, "en ").trim(), q;
  const base = {id, n, prod: n * p.prod, usa: n * p.usa};
  if (!r || /^(en )?(total|cada vuelta|todo el contorno)$/.test(r)) return base;
  r = r.replace(new RegExp(`^en cada (${PT})\\b`), "en cada pt");
  if (/^(toda la vuelta|hasta el final|alrededor|en toda la vuelta|en cada pt.*|en todos los pt.*|en los pt restantes)$/.test(r)) {
    if (/toda la vuelta|alrededor/.test(r) && expl && n > 3) return base;
    if (q = /hasta los ultimos (\d+) pt/.exec(r)) return {R: true, id, n, hasta: +q[1]};
    return {R: true, id, n};
  }
  if (/^hasta los ultimos \d+ pt$/.test(r)) return {R: true, id, n};
  if (q = new RegExp(`^en (?:cada )?(?:los |las )?(?:(?:siguientes|proximos|ultimos|primeros) )?(\\d+) (?:pt|${PT})(?: (?:siguientes|restantes|proximos))?$`).exec(r)) return {id, n: n * +q[1], porPunto: n, prod: n * p.prod * +q[1], usa: +q[1] * p.usa};
  if (new RegExp(`^en (?:el |la )?(?:siguiente|proximo|ultimo|primer|mismo)(?: (?:pt|${PT}))?$|^en (?:el )?pt siguiente$`).test(r)) {
    if (/mismo/.test(r)) return {...base, mismo: true, usa: n > 1 ? 1 : 0};
    return n > 1 && p.prod === 1 && p.usa === 1 ? {...base, mismo: true, usa: 1} : base;
  }
  if (/^(en|dentro de) (el |la |un )?anillo$/.test(r)) return {...base, usa: 0, anillo: true};
  if (/^en la \d+(o|a|\.a)?\.? cad desde el gancho/.test(r)) return {...base, usa: 0, libre: true};
  if (/^en (las siguientes \d+ cad|(el |cada |la )?(siguiente |mismo )?(espacio|esquina|arco)( de \d+ cad)?)$/.test(r)) { if (/cada/.test(r)) return {duda: c}; q = /siguientes (\d+) cad/.exec(r); return q ? {id, n: n * +q[1], prod: n * p.prod * +q[1], usa: 0, libre: true} : {...base, usa: 0, libre: true}; }
  return {duda: c};
}
function sufijo(s) { // qué se hace con un grupo entre paréntesis
  s = s.trim(); let m;
  if (m = /^(?:x )?(\d+)(?: veces)? mas$/.exec(s)) return {rep: +m[1] + 1, alt: +m[1]};
  if (m = /^x ?(\d+)(?: veces)?$|^(\d+) (?:veces(?: en total)?|x)$/.exec(s)) return {rep: +(m[1] || m[2])};
  if (/^(toda la vuelta|alrededor|en toda la vuelta|hasta el final.*|hasta los ultimos \d+ pt)$/.test(s)) return {R: true};
  if (/^en (el |la )?(siguiente|mismo|proximo|primer) (pt|espacio|esquina|cad)$/.test(s)) return {mismo: true, libre: !/pt$/.test(s)};
  if (/^en (cada )?(esquina|espacio).*$/.test(s)) return null;
  return undefined;
}
function partir(t) { // separa por comas o puntos fuera de paréntesis
  const r = []; let n = 0, a = "";
  for (let i = 0; i < t.length; i++) { const c = t[i]; if ("([".includes(c)) n++; if (")]".includes(c)) n = Math.max(0, n - 1); if (!n && (/[,;]/.test(c) || (c === "." && !/\d/.test(t[i + 1] || "")))) { r.push(a); a = ""; } else a += c; }
  r.push(a);
  const u = []; r.forEach(x => /[(\[]/.test(x) ? u.push(x) : x.split(/ (?:y|luego|\+) (?=(?:luego |teje |haz )?(?:\d+ )?(?:pb|mpa|pa|pad|aum|dism|cad|pd|gira|salta|cierra)|en (?:cada|los|el))| \+ /).forEach(z => u.push(z)));
  return u.map(x => x.trim()).filter(Boolean);
}
function arbol(t) {
  const nodos = [];
  for (const c of partir(t)) {
    const a = c.search(/[(\[]/);
    if (a < 0) { nodos.push(nodo(c)); continue; }
    let n = 0, f = -1;
    for (let i = a; i < c.length; i++) { if ("([".includes(c[i])) n++; if (")]".includes(c[i]) && --n === 0) { f = i; break; } }
    if (f < 0) { nodos.push({duda: c}); continue; }
    let antes = c.slice(0, a).trim(), dentro = c.slice(a + 1, f), des = c.slice(f + 1).trim(), pre = /^(\d+) ?(x|veces)$/.exec(antes);
    if (antes && !pre) {
      const k = nodo(antes); nodos.push(k);
      if (/cuenta/.test(dentro)) { if (k.cad && /cuenta como/.test(dentro) && !/no cuenta/.test(dentro)) nodos.push({id: "pb", n: 1, prod: 1, usa: 1, cadInicial: true}); if (!des) continue; nodos.push({duda: des}); continue; }
      if (!des && /^(= ?)?\d+( pt)?$/.test(dentro.trim())) continue;
    } else if (!antes && /cuenta/.test(dentro)) continue;
    const s = pre && !des ? {rep: +pre[1]} : des ? sufijo(des) : {rep: 1}, hijos = arbol(dentro);
    if (!s) { nodos.push({duda: c}); continue; }
    if (s.R && hijos.length === 1 && hijos[0].R) { nodos.push(hijos[0]); continue; }
    nodos.push({grupo: hijos, ...s});
  }
  return nodos.filter(x => !x.nada);
}
function sumar(nodos) {
  const r = {prod: 0, usa: 0, cad: 0, duda: [], libre: false, R: null, cierre: false, cadInicial: false, acciones: 0};
  for (const x of nodos) {
    if (x.duda) { r.duda.push(x.duda); continue; }
    if (x.accion) { r.acciones++; if (x.anillo) r.libre = true; continue; }
    if (x.grupo) {
      const g = sumar(x.grupo); x.g = g; r.duda.push(...g.duda); if (g.R) r.duda.push("repetición dentro de otra");
      if (x.R) { if (r.R) r.duda.push("dos repeticiones abiertas"); r.R = x; r.libre = r.libre || g.libre; continue; }
      const k = x.mismo ? 1 : x.rep; r.prod += g.prod * k; r.cad += g.cad * k; r.usa += x.mismo ? 1 : g.usa * k; r.libre = r.libre || g.libre || !!x.libre; continue;
    }
    if (x.R) { if (r.R) r.duda.push("dos repeticiones abiertas"); r.R = x; continue; }
    r.prod += x.prod || 0; r.usa += x.usa || 0; r.cad += x.cad || 0; r.libre = r.libre || !!x.libre || !!x.anillo; r.cierre = r.cierre || !!x.cierre; r.cadInicial = r.cadInicial || !!x.cadInicial;
  }
  return r;
}
/* previo: puntos de la vuelta anterior; dicho: recuento que declara el patrón */
function leerVuelta(textoEs, previo, dicho) {
  let t = canon(textoEs);
  if (dicho != null) t = t.replace(new RegExp(`[\\(\\[<]\\s*=?\\s*${dicho}\\b[^)\\]>]*[\\)\\]>]\\s*\\.?\\s*$`), "");
  t = t.replace(/\*([^*]+)\*[,;]? (?:repite|repetir) desde \*(?: ?(?:a|hasta) \*)?/g, "[$1]").replace(/([\])*])[,;]? (?:repite|repetir) (?=\d+ veces)/g, "$1 ").replace(/^([^()\[\]*]+?),? (?:y )?(?:repite|repetir) (\d+ veces)\.?$/, "[$1] $2");
  t = t.replace(/\*([^*]+?)[,;.]?\s*(?:y )?repite (?:desde|de|entre) \*(?: ?(?:a|hasta|y) \*)?\s*/g, "[$1] ").replace(/\]\s+(?=[,;.]|$)/g, "] toda la vuelta").replace(/\]\s+(?=\d+ veces)/g, "] ").replace(/\*([^*]+)\*/g, "[$1]").replace(/\b(\d+) (?:x|veces) (?=[(\[])/g, "$1 x ");
  t = t.replace(/^(en espiral|teje)[,:]?\s*/, "");
  const nodos = arbol(t);
  const intento = () => {
    const s = sumar(nodos);
    if (s.R && !s.duda.length) {
      const g = s.R.grupo ? s.R.g : {prod: s.R.n * PUNTOS[s.R.id].prod, usa: PUNTOS[s.R.id].usa, cad: 0};
      if (previo == null || !g.usa || s.libre) return {...s, abierta: true};
      const k = (previo - s.usa) / g.usa;
      if (k < 0 || k !== Math.floor(k)) return {...s, abierta: true, noCalza: previo - s.usa};
      s.R.reps = k; s.prod += k * g.prod; s.usa += k * g.usa; s.cad += k * (g.cad || 0);
    }
    return s;
  };
  let s = intento();
  const alt = nodos.find(x => x.alt != null);
  if (alt && dicho != null && s.prod !== dicho) { const v = alt.rep; alt.rep = alt.alt; const z = intento(); if (z.prod === dicho) s = z; else { alt.rep = v; s = intento(); } }
  const ok = nodos.length > 0 && !s.duda.length && !s.abierta && (s.prod > 0);
  return {ok, nodos, prod: s.prod, usa: s.usa, usaSabe: ok && !s.libre, cad: s.cad, duda: s.duda, cierre: s.cierre, cadInicial: s.cadInicial, noCalza: s.noCalza};
}
/* explicación en frases cortas */
function explicar(nodos) {
  const uno = x => {
    if (x.duda) return `«${x.duda}»: léelo en el texto, no supe interpretarlo`;
    if (x.accion) return x.accion.replace(/\bpt\b/g, "punto").replace(/^./, c => c.toUpperCase());
    if (x.cadInicial) return "La cadeneta inicial cuenta como el primer punto";
    if (x.salta) return `Salta ${x.salta} ${x.salta === 1 ? "punto" : "puntos"} sin tejer`;
    const p = PUNTOS[x.id], nom = n => `${n} ${n === 1 ? p.es : p.pl}`;
    if (x.R) return `${nom(x.n)} en cada punto${x.reps ? ` (${x.reps} ${x.reps === 1 ? "vez" : "veces"})` : ""}`;
    if (x.juntos) return `${x.juntos} ${p.pl} cerrados juntos: queda 1`;
    if (x.anillo) return `${nom(x.n)} dentro del anillo mágico`;
    if (x.porPunto) return x.porPunto > 1 ? `${x.porPunto} ${p.pl} en cada uno de los ${x.usa} puntos siguientes` : `${nom(x.n)}, uno en cada punto`;
    if (x.mismo && x.n > 1) return `${nom(x.n)} en un mismo punto`;
    if (x.id === "pd") return x.n > 1 ? nom(x.n) : "1 punto deslizado";
    return nom(x.n) + (p.ayuda ? ` (${p.ayuda})` : "");
  };
  return nodos.map(x => {
    if (!x.grupo) return {t: uno(x), id: x.id};
    const k = x.mismo ? null : x.R ? x.reps : x.rep;
    return {t: x.mismo ? "Todo esto en un mismo lugar:" : k ? (k === 1 ? "Una vez:" : `Repite ${k} veces:`) : "Repite hasta terminar la vuelta:", rep: k, sub: explicar(x.grupo)};
  });
}
/* cuántas repeticiones tiene la vuelta, para ir marcándolas */
function repeticiones(nodos) {
  const g = nodos.filter(x => x.grupo && !x.mismo), k = g.length === 1 ? (g[0].R ? g[0].reps : g[0].rep) : 0;
  return k > 1 && k <= 60 ? k : 0;
}

/* ---------- instrucciones a partir de recuentos (tablas japonesas) ---------- */
function desdeRecuento(prev, n) {
  if (prev == null) return `${n} pb en el anillo mágico`;
  const d = n - prev;
  if (d === 0) return `${n} pb`;
  const g = (k, w, r) => k > 0 ? `(${k} pb, 1 ${w}) x${r}` : `${r} ${w}`;
  if (d > 0) { if (d > prev) return `aumenta ${d} puntos repartidos`; const q = Math.floor(prev / d), r = prev % d; return r ? `${g(q, "aum", r)}, ${g(q - 1, "aum", d - r)}` : g(q - 1, "aum", d); }
  const e = -d; if (prev < 2 * e) return `disminuye ${e} puntos repartidos`;
  const q = Math.floor(prev / e), r = prev % e; return r ? `${g(q - 1, "dism", r)}, ${g(q - 2, "dism", e - r)}` : g(q - 2, "dism", e);
}

/* ---------- separar el documento en piezas y vueltas ---------- */
const PAL = "rounds?|rnds?|rows?|vueltas?|vtas?|rondas?|hileras?|filas?|carreras?|v|r|f";
const NUM = "(\\d+)(?:st|nd|rd|th|ª|º|a(?! ?\\d))?";
const RANGO = `${NUM}(?:\\s*(?:-|–|—|~|to|through|thru|a|al|y|and|&|,)\\s*(?:${PAL})?\\.?\\s*${NUM})?`;
const MARCA = new RegExp(`^(${PAL})\\.?\\s*${RANGO}(?![\\d,]*\\d)\\s*(\\((?!\\d+\\s*(?:sts?|pts?|puntos)?\\))[^)\\d]*\\))?\\s*[:.)\\-–—=]*\\s*`, "i");
const MARCA2 = new RegExp(`^(\\d+)\\s*(?:st|nd|rd|th|ª|º|a|o)\\s*(rounds?|rnds?|rows?|vueltas?|filas?|hileras?)\\s*[:.)\\-–]*\\s*`, "i");
const MARCA_JA = /^第?\s*(\d+)\s*(?:段目?)?\s*(?:[-–~]|から)\s*(\d+)\s*段目?(?:まで)?\s*[:.、)]*\s*|^第?\s*(\d+)\s*段目?\s*[:.、)]*\s*/;
const MARCA_N = /^(\d+)(?:\s*[-–~]\s*(\d+))?\s*[.:)]\s*(?=\S)/;
const HAY_PUNTO = /\b(\d*\s*(sc|dc|hdc|htr|tr|dtr|ch|inc|dec|pb|pa|mpa|pad|cad|aum|dism|mp|mr|am|pd|pe)\d?\b|sl st|magic (ring|circle)|anillo m[aá]gico|puntos? bajos?|puntos? altos?|single crochet|double crochet)|細編|こま編|長編|増し目|減らし目|くさり|鎖/i;
const NOMBRE_VUELTA = w => /^(rows?|filas?|hileras?|carreras?|f)$/i.test(w || "") ? "Fila" : "Vuelta";

function recuentoDe(texto) {
  // devuelve {n, resto (texto sin el recuento), despues (lo que viene tras el recuento)}
  const U = "(?:sts?|stitches|sc|dc|hdc|htr|tr|puntos?|pts?|p|pb|pa|mp|目)?";
  const re = new RegExp(`[\\(\\[<{]\\s*(?:=|計|合計|total:?|son)?\\s*(\\d+)\\s*${U}\\.?(?:\\s*(?:in total|total|en total|around))?\\s*(?:[—–\\-,:;]\\s*[^)\\]>}\\d]*)?[\\)\\]>}](?!\\s*(?:x|×|\\*)?\\s*\\d+\\s*(?:x|veces|times|回|$)|\\s*(?:x|×|\\*)\\s*\\d)`, "gi");
  let m, u = null; while (m = re.exec(texto)) { u = m; }
  if (u) { const antes = texto.slice(0, u.index).trim(), des = texto.slice(u.index + u[0].length).replace(/^[\s.:;,]+/, "").trim(); if (antes) return {n: +u[1], resto: antes.replace(/[\s,;=:–-]+$/, ""), despues: des}; }
  if (m = /(?:\s*[=:–—]|\.{2,}|\s-)\s*(\d+)\s*(?:sts?|stitches|sc|dc|pb|puntos?|pts?|目)?\.?$/i.exec(texto)) return {n: +m[1], resto: texto.slice(0, m.index).trim(), despues: ""};
  if (m = /[.,;]?\s+(?:計|合計)?(\d+)\s*(?:sts|stitches|puntos|pts|目)\s*\.?$/i.exec(texto)) { const r = texto.slice(0, m.index).trim(); if (r && !/(miss|sk|salta|ch|next|siguientes|last|últimos|each|en|x|×|skip|salta|the|las|los|編み|編|を)$/i.test(r) && HAY_PUNTO.test(r)) return {n: +m[1], resto: r, despues: ""}; }
  return {n: null, resto: texto.trim(), despues: ""};
}
const COPIAS = /[(\[]?\s*(?:make|crochet|work|tejer|teje|hacer|haz|x|×)\s*(\d+)\s*(?:veces|times|pieces|piezas)?\s*[)\]]?|[(\[]\s*(\d+)\s*(?:x|piezas|veces|unidades|枚|個|本|つ)\s*(?:編む|作る)?\s*[)\]]|(\d+)\s*(?:枚|個|本|つ)(?:編む|作る)?/i;
function copiasDe(t) { const m = /[(\[]?\bmake (two|three|four)\b[)\]]?/i.exec(t); if (m) return {n: {two: 2, three: 3, four: 4}[m[1].toLowerCase()], t: t.replace(m[0], "")}; const k = COPIAS.exec(t); return k ? {n: +(k[1] || k[2] || k[3]), t: t.replace(k[0], "")} : {n: 1, t}; }
function tituloSeccion(t, region) {
  t = t.replace(/^\d+\s*[.)]\s*/, "").replace(/[:：]\s*$/, "").replace(/^[●•■◆★☆▶\-*#\s【]+|[】*#\s]+$/g, "").trim();
  if (region === "ja") return traducir(t, "ja").texto.replace(/^./, c => c.toUpperCase());
  if (region === "us" || region === "uk") { const k = t.toLowerCase().trim(); if (PARTES_EN[k]) return PARTES_EN[k].replace(/^./, c => c.toUpperCase()); const p = k.split(/\s+/).map(w => PARTES_EN[w] || (w === "and" || w === "&" ? "y" : /^\d+$/.test(w) ? w : null)); if (p.every(Boolean)) return p.join(" ").replace(/^./, c => c.toUpperCase()); }
  if (t === t.toUpperCase() && t.length > 3) t = t[0] + t.slice(1).toLowerCase();
  return t;
}
function esTitulo(l, region) {
  if (l.length > 60 || !l) return false;
  const s = l.replace(/^\d+\s*[.)]\s*/, "").trim();
  if (/^(abbreviations|abreviaturas|materials?|materiales|gauge|tension|notes?|notas?|supplies)\b/i.test(s)) return true;
  if (/^[●•■◆★☆▶【]/.test(l) && l.length < 25) return true;
  const c = copiasDe(s), b = c.t.replace(/[()\[\]:：*#]/g, "").trim();
  if (region === "ja") return b.length <= 12 && !/\d/.test(b) && !HAY_PUNTO.test(b) && !/[。、]/.test(b) && (c.n > 1 || PARTES_JA[b] || Object.keys(PARTES_JA).some(k => b.startsWith(k)) || /^(まとめ|仕上げ|組み立て)/.test(b));
  if (HAY_PUNTO.test(b) || /[.;,]$/.test(s)) return false;
  if (PARTES_EN[b.toLowerCase()] || c.n > 1) return true;
  if (/^[a-záéíóúñ]/.test(s)) return false;
  if (/[:：]$/.test(s)) return true;
  if (/[.!?]/.test(s)) return false;
  if (/ {3,}|\d{2,}$|^https?:/.test(s)) return false;
  return (b === b.toUpperCase() && /[A-ZÁÉÍÓÚÑ]{3}/.test(b)) || (b.split(/\s+/).length <= 7 && /^[A-ZÁÉÍÓÚÑ]/.test(b));
}
function marcaDe(l, region, numerada) {
  let s = l.replace(/^[●•▪·o☐□✓\-]\s+/, ""), m;
  const sin = s.replace(/^\d+\s*[.)]\s+/, "");
  for (const x of sin !== s ? [sin, s] : [s]) {
    if (region === "ja" && (m = MARCA_JA.exec(x))) return {a: +(m[1] || m[3]), b: +(m[2] || m[3]), w: "Vuelta", resto: x.slice(m[0].length)};
    if (m = MARCA2.exec(x)) return {a: +m[1], b: +m[1], w: NOMBRE_VUELTA(m[2]), resto: x.slice(m[0].length)};
    if (m = MARCA.exec(x)) {
      if (/^(v|r|f)$/i.test(m[1]) && m[1] === m[1].toLowerCase() && !/[:.)\-–]/.test(m[0])) continue;
      const a = +m[2], b = +(m[3] || m[2]); if (b < a || b - a > 300) continue;
      return {a, b, w: NOMBRE_VUELTA(m[1]), resto: x.slice(m[0].length), extra: (m[4] || "").replace(/^\(|\)$/g, "").trim()};
    }
  }
  if (numerada && (m = MARCA_N.exec(s)) && HAY_PUNTO.test(s.slice(m[0].length))) return {a: +m[1], b: +(m[2] || m[1]), w: "Vuelta", resto: s.slice(m[0].length)};
  return null;
}
const FILA_TABLA = /^(\d+)(?:\s*[-–~]\s*(\d+))?\s*(?:段目?)?[\s|:]+(\d+)\s*目?(?:[\s|(]+(?:([+\-±]?\s*\d+)\s*目?(?:増|減|増し|減らし)?|増減なし|増減なく|毎段.*|"|〃)?\)?)?\s*$/;

function leerDocumento(textoCrudo, op) {
  op = Object.assign({region: null, separar: true, copias: true}, op);
  let texto = limpiar(textoCrudo);
  const deteccion = detectar(texto), region = op.region || deteccion.region, ja = region === "ja";
  // vueltas escritas en una sola línea: «V1: … (6) | V2: … (12)»
  texto = texto.replace(/\s*[|│]\s*(?=(?:rnd|round|row|r|v|vuelta|fila)s?\.?\s*\d)/gi, "\n")
    .replace(/([.;)\]])\s+(?=(?:Rnds?|Rounds?|Rows?|Vueltas?|Filas?|Hileras?|R|V)\.?\s*\d+(?:\s*(?:-|–|a|to)\s*[RV]?\d+)?\s*[:.)]\s)/g, (m, a, i, todo) => /(^|\n)\s*\d+[.)]$/.test(todo.slice(Math.max(0, i - 12), i + 1)) ? m : a + "\n");
  if (ja) texto = texto.replace(/([。)\]目])\s*(?=\d+(?:[-~]\d+)?段目\s*[:、]?\s*\S)/g, "$1\n");
  const lineas = texto.split("\n").map(l => l.trim());
  const numerada = !lineas.some(l => MARCA.test(l.replace(/^\d+\s*[.)]\s+/, "")) && marcaDe(l, region, false));
  const secciones = [], previas = []; let sec = null, act = null, empezo = false, blanco = false, tabla = false;
  const nueva = (t, n, crudo) => { sec = {titulo: t, copias: n || 1, crudo, pasos: []}; secciones.push(sec); act = null; };
  const completa = p => !p || !p.vuelta || recuentoDe(p.t).n != null || /[.!。]$/.test(p.t);
  let glos = false;
  for (const cruda of lineas) {
    const vin = /^[●•▪]\s*/.test(cruda), l = vin && !/^[●•▪]\s*\S{1,20}$/.test(cruda) ? cruda.replace(/^[●•▪]\s*/, "") : cruda;
    if (vin && act) blanco = true;
    if (!l) { blanco = true; continue; }
    if (/^\d+[.)]$/.test(l)) { if (act && !/[.:!?]$/.test(act.t)) act.t += " " + l; continue; }
    if (/^(page|página|pag\.?)?\s*\d+\s*(\/|of|de)?\s*\d*$/i.test(l) && !(ja && tabla)) continue;
    let m;
    if (ja && /段.*目\s*数|段数.*目数/.test(l) && !HAY_PUNTO.test(l)) { tabla = true; if (!sec) nueva("", 1); continue; }
    if ((ja || tabla) && (m = FILA_TABLA.exec(l)) && (tabla || /段/.test(l))) {
      if (!sec) nueva("", 1); empezo = true; blanco = false;
      act = {vuelta: true, a: +m[1], b: +(m[2] || m[1]), w: "Vuelta", t: "", n: +m[3], tabla: true, crudo: l}; sec.pasos.push(act); act = null; continue;
    }
    const k = marcaDe(l, region, numerada);
    if (k && (k.resto || k.extra)) { if (!sec) nueva("", 1); empezo = true; glos = false; act = {vuelta: true, a: k.a, b: k.b, w: k.w, t: k.resto, extra: k.extra, crudo: l}; sec.pasos.push(act); blanco = false; continue; }
    const def = /^\W*(sc|dc|hdc|htr|tr|dtr|ch|st|sts|inc|dec|mr|blo|flo|sl st|ss|pb|pa|mpa|cad|aum|dism|am|pd|pe|rnd|yo|sk|sp)\b\s*(\([^)]*\))?\s*[=:–\-]\s*(?!\d)\D{3,}/i.test(l);
    if (def && !act) { previas.push(l); continue; }
    // continuación de una vuelta cortada por el ancho de la página
    const nuevoParrafo = /^[A-ZÁÉÍÓÚÑ¡¿]/.test(l) && act && /[.!?:]$/.test(act.t);
    if (act && act.vuelta && !vin && !(blanco && completa(act)) && !(esTitulo(l, region) && (completa(act) || /^\d+[.)]\s+[A-ZÁÉÍÓÚ]/.test(l))) && (!completa(act) || /^[a-záéíóúñ(\[*]/.test(l) || !blanco && act.t.length > 25 && !/^\d+\s*[.)]/.test(l) && !esTitulo(l, region) && !/^[A-ZÁÉÍÓÚÑ][^.]{0,40}:\s*\S/.test(l))) { act.t += (ja ? "" : " ") + l; act.crudo += " " + l; blanco = false; continue; }
    const solo = copiasDe(l); // «(make 2)» en su propia línea
    if (solo.n > 1 && /^(for each.*|para cada.*|of each.*)?$/i.test(solo.t.replace(/[^\p{L} ]/gu, "").trim())) { if (sec && !sec.pasos.some(p => p.vuelta)) { sec.copias = solo.n; blanco = false; continue; } }
    if (esTitulo(l, region) && !(vin && !ja && !/[:：]$/.test(l) && !PARTES_EN[l.toLowerCase()])) {
      const c = copiasDe(l.replace(/^\d+\s*[.)]\s*/, "")); glos = /^(\d+\s*[.)]\s*)?(abbreviations|abreviaturas|materials?|materiales|supplies|gauge|tension|muestra|notes?|notas?|you will need|necesitas|用意するもの|材料)/i.test(l);
      if (glos) { sec = null; act = null; previas.push(l); blanco = false; continue; }
      if (sec && !sec.pasos.length && sec.titulo) previas.push(sec.crudo);
      if (sec && !sec.pasos.length) secciones.pop();
      nueva(tituloSeccion(c.t, region), c.n, l); blanco = false; continue;
    }
    if (glos) { previas.push(l); blanco = false; continue; }
    blanco = blanco || !act;
    if (!empezo && !sec) { previas.push(l); blanco = false; continue; }
    // texto suelto dentro de una pieza: relleno, costura, notas
    if (act && !act.vuelta && !blanco && !nuevoParrafo && !/^\d+\s*[.)]/.test(l)) { act.t += (ja ? "" : " ") + l; act.crudo += " " + l; }
    else { if (!sec) nueva("", 1); act = {vuelta: false, t: l.replace(/^\d+\s*[.)]\s*|^[●•▪·\-]\s+/, ""), crudo: l}; sec.pasos.push(act); }
    blanco = false;
  }
  // lo que hay antes de la primera vuelta y no es una pieza se guarda como nota
  const conVuelta = secciones.findIndex(s => s.pasos.some(p => p.vuelta));
  if (conVuelta > 0) secciones.splice(0, conVuelta).forEach(s => { if (s.crudo) previas.push(s.crudo); s.pasos.forEach(p => previas.push(p.crudo)); });
  if (conVuelta < 0) { const t = secciones.flatMap(s => s.pasos); if (!t.some(p => HAY_PUNTO.test(p.t))) secciones.length = 0; }
  let porParrafos = false;
  if (!secciones.length) {
    const ps = texto.replace(/([a-záéíóúñ])-\n(?=[a-záéíóúñ])/g, "$1").split(/\n\s*\n/).map(x => x.replace(/\s*\n\s*/g, ja ? "" : " ").trim()).filter(x => x && !/[a-z]\s*=\s*[a-z]/i.test(x)), con = ps.map(x => HAY_PUNTO.test(x) && /\d/.test(x)), a = con.indexOf(true), z = con.lastIndexOf(true);
    if (con.filter(Boolean).length >= 2) { porParrafos = true; nueva("", 1); previas.length = 0; ps.forEach((x, i) => i < a || i > z ? previas.push(x) : sec.pasos.push({vuelta: false, t: x.replace(/^[●•▪]\s*/, ""), crudo: x})); }
  }
  // base de cadenetas o anillo escrito antes de la fila 1
  if (previas.length && secciones[0]) { const u = previas[previas.length - 1]; if (/^(ch(ain)?\.? ?\d+|make a magic|magic|mr\b|with .*ch(ain)? ?\d+|\d+ cad|anillo|teje \d+ cad|haz)/i.test(u) && !/=/.test(u)) { secciones[0].pasos.unshift({vuelta: false, t: u, crudo: u}); previas.pop(); } }

  const pasos = [];
  secciones.forEach(s => {
    // tablas escritas de abajo hacia arriba
    const v = s.pasos.filter(p => p.vuelta); if (v.length > 2 && v.every((p, i) => !i || p.a < v[i - 1].a)) s.pasos.reverse();
    const lista = []; let prev = null;
    const agrega = o => { lista.push(o); };
    s.pasos.forEach(p => {
      if (!p.vuelta) {
        const m = /(?:repeat|repite|repetir)\b[^.]{0,20}?\b(?:from |desde |de )?(?:r|v|rnds?|rounds?|vueltas?)\.?\s*(\d+)\s*(?:-|–|a|to|hasta)\s*(?:la )?(?:r|v|rnd|round|vuelta)?\.?\s*(\d+)(.*)$/i.exec(p.t);
        const fuente = m && !/until|hasta que|measures|mida/i.test(m[3]) ? [...lista, ...pasos].filter(x => x.num >= +m[1] && x.num <= +m[2]) : [];
        const lab = /^([^:.]{2,24}):/.exec(p.t);
        if (op.separar && m && lab && fuente.length === +m[2] - +m[1] + 1) {
          const resto = (m[3] || "").replace(/^[\s,.;]+/, ""), tr = traducir(resto, region).texto, nom = traducir(lab[1], region).texto;
          fuente.forEach((f, i) => agrega({...f, sub: nom, control: i === fuente.length - 1 ? tr.replace(/^./, c => c.toUpperCase()) : f.control, prev: undefined, original: i ? f.original : p.t})); prev = fuente[fuente.length - 1].recuento; return;
        }
        // «Pierna 1:» funciona como subtítulo
        const tr = traducir(p.t, region); agrega({titulo: "Paso", texto: tr.texto.replace(/(^|[.!?] )([a-záéíóúñ])/g, (x, a, b) => a + b.toUpperCase()), original: region === "es" ? "" : p.crudo, recuento: null, suelto: true, faltan: tr.faltan}); return;
      }
      const w = p.w; let r = p.tabla ? {n: p.n, resto: "", despues: ""} : recuentoDe(p.t), soloN = null;
      if (ja && !p.tabla && (soloN = /^(\d+)\s*目\s*[(]?\s*([+\-±]\s*\d+|増減なし)?\s*目?\s*[)]?\s*$/.exec(p.t))) r = {n: +soloN[1], resto: "", despues: ""};
      const cuantas = op.separar ? p.b - p.a + 1 : 1;
      const rep = /^(?:repeat|rep|rpt|repite|repetir)\.? (?:las? )?(?:rnds?|rounds?|rows?|vueltas?|filas?|r|v)\.?\s*(\d+)(?:\s*(?:-|–|y|and|&|a|to)\s*(\d+))?\.?$/i.exec(r.resto);
      const desde = [prev];
      for (let i = 0; i < cuantas; i++) {
        const num = p.a + i, ant = desde[0]; let base = r.resto, gen = false, tr, copia = null;
        if (rep) { const a = +rep[1], b = +(rep[2] || rep[1]); copia = lista.find(x => x.num === a + i % (b - a + 1)); }
        if (copia) tr = {texto: copia.texto, faltan: []};
        else if (!base && r.n != null) {
          // en un rango de tabla con cambio repartido («3~5 段 毎段6目») el recuento es el de la última vuelta
          let n = r.n; const c0 = prev; if (cuantas > 1 && c0 != null && r.n !== c0 && (r.n - c0) % cuantas === 0 && i < cuantas - 1 && /毎段/.test(p.crudo)) n = c0 + (r.n - c0) / cuantas * (i + 1);
          gen = true; tr = {texto: desdeRecuento(ant, n), faltan: []}; const l0 = leerVuelta(tr.texto, ant, n);
          agrega(paso(w, num, p, tr, n, l0, ant, gen, "", s)); desde[0] = n; continue;
        } else tr = traducir(base, region);
        const dicho = r.n != null ? r.n : null;
        if (dicho != null && ant != null && /^(aumenta|disminuye) \d+ puntos repartidos\.?$/.test(tr.texto)) { tr = {texto: desdeRecuento(ant, dicho), faltan: []}; gen = true; }
        let l = leerVuelta(tr.texto, ant, dicho);
        const n = dicho != null ? dicho : l.ok ? l.prod : null;
        const ult = i === cuantas - 1, ctl = ult && r.despues ? traducir(r.despues, region) : null;
        const o = paso(w, num, p, tr, n, l, ant, gen, ctl ? ctl.texto : "", s); o.dicho = dicho; agrega(o); desde[0] = n;
      }
      if (cuantas === 1 && p.b > p.a) { const u = lista[lista.length - 1]; u.titulo = `${w}s ${p.a} a ${p.b}`; u.grupo = [p.a, p.b]; }
      prev = desde[0];
    });
    // «Pierna 1:» sin instrucciones propias nombra a las vueltas que siguen
    const veces = op.copias && s.copias > 1 && s.copias <= 12 ? s.copias : 1;
    for (let c = 1; c <= veces; c++) lista.forEach(x => { const t = x.sub || s.titulo; pasos.push({...x, seccion: (t || "Patrón") + (veces > 1 ? ` (${c} de ${veces})` : "")}); });
    if (veces === 1 && s.copias > 1) pasos.forEach(x => { if (x.seccion === s.titulo) x.seccion = `${s.titulo} (tejer ${s.copias})`; });
  });
  function paso(w, num, p, tr, n, l, ant, gen, control, s) {
    const rev = revisar(l, n, ant, gen, p.dicho);
    return {titulo: `${w} ${num}${p.extra ? ` (${traducir(p.extra, region).texto})` : ""}`, num, texto: tr.texto || `${n} pb`, original: region === "es" ? "" : p.crudo, recuento: n, control, generado: gen, faltan: tr.faltan, estado: rev.estado, aviso: rev.aviso};
  }
  if (pasos.length && pasos.every(p => p.seccion === "Patrón") ) pasos.forEach(p => p.seccion = "");
  let ns = 0; pasos.forEach((p, i) => { if (p.suelto) { ns = i && pasos[i - 1].seccion === p.seccion && pasos[i - 1].suelto ? ns + 1 : 1; p.titulo = "Paso " + ns; } delete p.sub; delete p.prev; });
  const cab = previas.join("\n");
  const mm = /(\d+(?:[.,]\d+)?)\s*mm/.exec(texto), hilo = previas.find(l => /\b(yarn|hilado|hilo|lana|ovillo|dk|worsted|fingering|cotton|algod[oó]n)\b|毛糸|糸/i.test(l) && l.length < 180);
  const nom = lineas.find(l => l && l.length < 70 && !marcaDe(l, region, numerada) && !/^\d+$/.test(l) && !/[=:]/.test(l));
  return {deteccion, region, porParrafos, pasos, notas: cab, gancho: mm ? mm[1].replace(".", ",") + " mm" : "", hilo: hilo || "", nombre: nom || "", revisar: pasos.filter(p => p.estado === "revisa").length, cuadran: pasos.filter(p => p.estado === "cuadra").length, sin: pasos.filter(p => p.estado === "sin").length};
}
function revisar(l, n, ant, gen) {
  if (gen) return {estado: "generada", aviso: "El patrón solo da el número de puntos. Repartí los aumentos o disminuciones en forma pareja: compáralo con el gráfico."};
  if (!l.ok) return l.noCalza != null ? {estado: "revisa", aviso: `La repetición no calza justo con los ${ant} puntos de la vuelta anterior.`} : {estado: "sin", aviso: ""};
  if (n == null) return {estado: "sin", aviso: ""};
  if (l.prod !== n) {
    if (l.cad && Math.abs(l.prod - n) === 1) return {estado: "sin", aviso: `Cuento ${l.prod} puntos y el patrón dice ${n}. La diferencia puede ser la cadeneta inicial, si cuenta como punto.`};
    return {estado: "revisa", aviso: `El patrón dice ${n} puntos y yo cuento ${l.prod}. Puede haber un error en el patrón o en mi lectura.`};
  }
  if (l.usaSabe && ant != null && l.usa !== ant) return {estado: "revisa", aviso: `Esta vuelta usa ${l.usa} puntos y la anterior dejó ${ant}. Revísala antes de tejer.`};
  return {estado: "cuadra", aviso: ""};
}
/* separa vueltas agrupadas de un patrón ya guardado («V3–V4», «Filas 2 a 8») */
function separarGrupos(vueltas) {
  const re = /^(.*?)(\b(?:v|r|f|vueltas?|filas?|hileras?|rnds?|rounds?|rows?)\.?\s*)(\d+)\s*(?:-|–|—|a|to)\s*(?:v|r|f)?\.?\s*(\d+)(.*)$/i, nuevas = [], origen = [];
  vueltas.forEach((v, i) => {
    const m = re.exec(v.titulo || ""), a = m && +m[3], b = m && +m[4];
    if (!m || b <= a || b - a > 300) { nuevas.push(v); origen.push(i); return; }
    const w = m[2].replace(/s(\.?\s*)$/i, "$1");
    for (let k = a; k <= b; k++) { nuevas.push({...v, titulo: m[1] + w + k + m[5], control: k === b ? v.control : ""}); origen.push(i); }
  });
  return {vueltas: nuevas, origen};
}
const api = {detectar, traducir, leerVuelta, explicar, repeticiones, leerDocumento, desdeRecuento, separarGrupos, recuentoDe, limpiar, PUNTOS, REGIONES};
if (typeof module !== "undefined" && module.exports) module.exports = api; else raiz.Lector = api;
})(typeof window !== "undefined" ? window : globalThis);
