/* Ovillo · pantalla «Leer patrón»: recibe el archivo, saca el texto y muestra la lectura para revisarla antes de guardar.
   Todo ocurre en el dispositivo. Usa Lector (lector.js) y las utilidades de index.html. */
"use strict";
const Leer = (() => {
  const LIB = new URL("lib/", document.baseURI).href, CON_LIB = location.protocol.startsWith("http");
  let est = null; // {texto, lectura, region, separar, copias, fuera:Set, imagenes:[Blob], pdf, archivo}
  const msg = (t, tipo) => { $("leerMsg").innerHTML = t ? `<div class="${tipo === "mal" ? "aviso" : "control"}">${t}</div>` : ""; };

  /* ---------- originales (fotos o páginas) en IndexedDB ---------- */
  const abrirBD = () => new Promise((si, no) => { const r = indexedDB.open("ovillo", 1); r.onupgradeneeded = () => r.result.createObjectStore("originales"); r.onsuccess = () => si(r.result); r.onerror = () => no(r.error); });
  const bd = async (modo, f) => { const b = await abrirBD(); return new Promise((si, no) => { const t = b.transaction("originales", modo), q = f(t.objectStore("originales")); t.oncomplete = () => { si(q.result); b.close(); }; t.onerror = t.onabort = () => { no(t.error); b.close(); }; }); };
  const originales = id => bd("readonly", s => s.get(id)).catch(() => null);
  const guardarOriginales = (id, a) => bd("readwrite", s => s.put(a, id));
  const borrarOriginales = id => bd("readwrite", s => s.delete(id)).catch(() => {});

  /* ---------- sacar el texto ---------- */
  const mismoLugar = i => `${i.str.trim()}|${Math.round(i.transform[4] / 6)}|${Math.round(i.transform[5] / 6)}`;
  function lineasPdf(items, plantilla) {
    const a = items.filter(i => !plantilla.has(mismoLugar(i))).filter(i => i.str && i.str.trim()).map(i => ({x: i.transform[4], y: i.transform[5], w: i.width, h: Math.abs(i.transform[3]) || i.height || 10, s: i.str}));
    if (!a.length) return "";
    const armar = g => {
      const filas = []; g.sort((p, q) => q.y - p.y || p.x - q.x);
      g.forEach(i => { const f = filas.find(f => Math.abs(f.y - i.y) < Math.max(2, Math.min(f.h, i.h) * 0.45)); f ? f.i.push(i) : filas.push({y: i.y, h: i.h, i: [i]}); });
      filas.sort((p, q) => q.y - p.y);
      let out = "", ant = null;
      const saltos = filas.slice(1).map((f, k) => filas[k].y - f.y).sort((x, y) => x - y), normal = saltos[Math.floor(saltos.length / 3)] || 14;
      filas.forEach(f => {
        f.i.sort((p, q) => p.x - q.x); let l = "", fin = null;
        f.i.forEach(i => { if (fin != null && i.x - fin > i.h * 0.18 && !l.endsWith(" ")) l += i.x - fin > i.h * 1.5 ? "    " : " "; l += i.s; fin = i.x + i.w; });
        if (ant != null) out += ant - f.y > normal * 1.45 ? "\n\n" : "\n";
        out += l; ant = f.y;
      });
      return out;
    };
    // dos columnas: una franja vertical vacía cerca del centro
    const x0 = Math.min(...a.map(i => i.x)), x1 = Math.max(...a.map(i => i.x + i.w)), an = x1 - x0;
    for (let c = 0.7; c >= 0.2; c -= 0.02) {
      const x = x0 + an * c, cruza = a.filter(i => i.x < x - 2 && i.x + i.w > x + 2), iz = a.filter(i => i.x + i.w <= x + 2), de = a.filter(i => i.x >= x - 2);
      const n = g => g.reduce((s, i) => s + i.s.length, 0), filas = g => new Set(g.map(i => Math.round(i.y / 4))).size || 1;
      // texto corrido partido en trozos: a la altura de una misma línea, un lado sigue pegado al otro
      const pegadas = iz.filter(i => x - i.x - i.w < i.h * 2.5 && de.some(j => Math.abs(j.y - i.y) < i.h * 0.45 && j.x - i.x - i.w < i.h * 0.9)).length;
      if (pegadas <= filas(iz) * 0.12 && cruza.length <= a.length * 0.06 && n(iz) / filas(iz) > 12 && n(de) / filas(de) > 18 && filas(iz) > 5 && filas(de) > 5) {
        const tope = Math.max(...iz.map(i => i.y), ...de.map(i => i.y)), arriba = cruza.filter(i => i.y >= tope - 2), resto = cruza.filter(i => i.y < tope - 2);
        return [arriba, iz.concat(resto), de].filter(g => g.length).map(armar).join("\n\n");
      }
    }
    return armar(a);
  }
  async function abrirPdf(datos) {
    const lib = await import(LIB + "pdf/pdf.min.mjs");
    lib.GlobalWorkerOptions.workerSrc = LIB + "pdf/pdf.worker.min.mjs";
    return lib.getDocument({data: datos, cMapUrl: LIB + "pdf/cmaps/", cMapPacked: true, wasmUrl: LIB + "pdf/wasm/", isEvalSupported: false}).promise;
  }
  async function pagina(pdf, n, ancho) {
    const p = await pdf.getPage(n), v0 = p.getViewport({scale: 1}), v = p.getViewport({scale: ancho / v0.width}), c = document.createElement("canvas");
    c.width = Math.round(v.width); c.height = Math.round(v.height);
    await p.render({canvas: c, canvasContext: c.getContext("2d"), viewport: v, background: "#fff"}).promise; return c;
  }
  const aBlob = (c, q = 0.8) => new Promise(r => c.toBlob(r, "image/jpeg", q));
  async function achicar(blob, max) {
    const b = await createImageBitmap(blob), k = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement("canvas");
    c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); b.close(); return c;
  }
  async function leerDocx(buf) { // .docx es un zip: busca word/document.xml
    const v = new DataView(buf), u = new Uint8Array(buf); let f = buf.byteLength - 22;
    while (f >= 0 && v.getUint32(f, true) !== 0x06054b50) f--;
    if (f < 0) throw new Error("docx");
    let p = v.getUint32(f + 16, true); const n = v.getUint16(f + 10, true);
    for (let i = 0; i < n; i++) {
      const met = v.getUint16(p + 10, true), tam = v.getUint32(p + 20, true), ln = v.getUint16(p + 28, true), le = v.getUint16(p + 30, true), lc = v.getUint16(p + 32, true), loc = v.getUint32(p + 42, true);
      if (new TextDecoder().decode(u.subarray(p + 46, p + 46 + ln)) === "word/document.xml") {
        const ini = loc + 30 + v.getUint16(loc + 26, true) + v.getUint16(loc + 28, true), d = u.slice(ini, ini + tam);
        const xml = met ? await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text() : new TextDecoder().decode(d);
        const doc = new DOMParser().parseFromString(xml, "application/xml"), W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main", out = [];
        const tp = e => [...e.getElementsByTagNameNS(W, "*")].map(x => x.localName === "t" ? x.textContent : x.localName === "tab" && x.parentNode.localName === "r" ? "\t" : x.localName === "br" ? "\n" : "").join("");
        const rec = e => { for (const h of e.children) { if (h.localName === "p") out.push(tp(h)); else if (h.localName === "tr") out.push([...h.children].filter(c => c.localName === "tc").map(c => tp(c).trim()).join("  ")); else rec(h); } };
        rec(doc.documentElement); return out.join("\n");
      }
      p += 46 + ln + le + lc;
    }
    throw new Error("docx");
  }
  let guion = null;
  const cargarOcr = () => guion || (guion = new Promise((si, no) => { const s = document.createElement("script"); s.src = LIB + "ocr/tesseract.min.js"; s.onload = si; s.onerror = () => { guion = null; no(new Error("ocr")); }; document.head.appendChild(s); }));
  async function ocr(fuentes, idioma) {
    await cargarOcr();
    const w = await Tesseract.createWorker(idioma, 1, {workerPath: LIB + "ocr/worker.min.js", corePath: LIB + "ocr/tesseract-core-simd-lstm.wasm.js", langPath: LIB + "ocr", workerBlobURL: false});
    await w.setParameters({preserve_interword_spaces: "1", tessedit_pageseg_mode: "4"});
    try {
      const r = [];
      for (let i = 0; i < fuentes.length; i++) { msg(`Leyendo la imagen ${i + 1} de ${fuentes.length}. Puede tardar hasta un minuto.`); const f = await fuentes[i](); r.push((await w.recognize(f)).data.text); }
      let t = r.join("\n\n");
      if (idioma === "jpn") t = t.replace(/([\u3000-\u9fff\uff00-\uffef]) +(?=[\u3000-\u9fff\uff00-\uffef])/g, "$1").replace(/([\u3000-\u9fff]) +(?=\d)/g, (m, a) => a === "段" ? m : a).replace(/(\d) +(?=[\u3000-\u9fff])/g, "$1");
      if (idioma === "jpn") t = t.replace(/[細紳綱][綿錦線緑編縞]み/g, "細編み").replace(/人細編/g, "細編").replace(/[錦綿]み/g, "編み").replace(/中長[綿錦線]/g, "中長編").replace(/長[綿錦線]み/g, "長編み").replace(/^頸(?=\s*[(（:：]|$)/gm, "頭").replace(/揃し目/g, "増し目");
      return t.replace(/[|｜]/g, " ").replace(/\b(\d*)\s?5c\b/g, "$1 sc").replace(/\bRnd\s?l\b/g, "Rnd 1").replace(/\(l /g, "(1 ");
    } finally { w.terminate(); }
  }

  /* ---------- entrada ---------- */
  async function recibir(archivos) {
    archivos = [...archivos]; if (!archivos.length) return;
    est = null; $("leerRevision").innerHTML = ""; $("leerFoto").innerHTML = "";
    const f = archivos[0], ext = (f.name.split(".").pop() || "").toLowerCase(), nombre = f.name.replace(/\.[^.]+$/, "").replace(/[_]+/g, " ");
    const sinLib = "En esta copia de Ovillo (un solo archivo) puedo leer texto y Word. Para PDF y fotos abre la versión publicada en encuaderna.github.io/ovillo, o copia el texto y pégalo abajo.";
    try {
      msg("Abriendo el archivo…");
      if (archivos.every(x => x.type.startsWith("image/") || /^(jpe?g|png|webp|heic|heif|gif|bmp)$/i.test(x.name.split(".").pop()))) {
        if (!CON_LIB) return msg(sinLib, "mal");
        const lienzos = []; for (const x of archivos) lienzos.push(await achicar(x, 2400));
        est = {archivo: archivos.length > 1 ? "" : nombre, fuentes: lienzos.map(c => async () => c), lienzos}; return pedirIdioma(`${lienzos.length === 1 ? "Foto lista" : lienzos.length + " fotos listas"}.`);
      }
      if (ext === "pdf" || f.type === "application/pdf") {
        if (!CON_LIB) return msg(sinLib, "mal");
        const pdf = await abrirPdf(await f.arrayBuffer()), t = [];
        for (let i = 1; i <= pdf.numPages; i++) t.push((await (await pdf.getPage(i)).getTextContent()).items);
        // lo que se repite en el mismo lugar en 3 o más páginas es encabezado, pie o recuadro fijo: se deja solo la primera vez, al final
        const veces = new Map(); t.forEach(its => new Set(its.filter(x => x.str && x.str.trim()).map(mismoLugar)).forEach(k => veces.set(k, (veces.get(k) || 0) + 1)));
        const fijo = new Set([...veces].filter(([, n]) => n >= 3).map(([k]) => k)), vistos = new Set(), pie = [];
        if (fijo.size) t.forEach(its => its.forEach(x => { if (x.str) { const k = mismoLugar(x); if (fijo.has(k) && !vistos.has(k)) { vistos.add(k); pie.push(x); } } }));
        const fijoTxt = pie.length ? lineasPdf(pie, new Set()) : "", texto = [/=|–|-/.test(fijoTxt) ? "Abbreviations\n" + fijoTxt : "", ...t.map(its => lineasPdf(its, fijo))].filter(Boolean).join("\n\n");
        est = {archivo: nombre, pdf};
        if (texto.replace(/\s/g, "").length < 40 * Math.min(3, pdf.numPages)) { const n = Math.min(pdf.numPages, 12); est.fuentes = Array.from({length: n}, (_, i) => () => pagina(pdf, i + 1, 2000)); return pedirIdioma(`Este PDF es una imagen escaneada, no trae texto. Puedo leerlo como foto${pdf.numPages > 12 ? " (las primeras 12 páginas)" : ""}.`); }
        return analizar(texto);
      }
      if (ext === "docx") { est = {archivo: nombre}; return analizar(await leerDocx(await f.arrayBuffer())); }
      if (ext === "doc" || ext === "pages" || ext === "odt") return msg("No puedo abrir este formato. Guárdalo como PDF o Word (.docx), o copia el texto y pégalo abajo.", "mal");
      est = {archivo: nombre}; analizar(await f.text());
    } catch (e) {
      console.error(e);
      msg(e && e.name === "PasswordException" ? "El PDF tiene contraseña. Ábrelo, copia el texto y pégalo abajo." : !navigator.onLine ? "La primera vez necesito internet para cargar el lector de PDF y fotos. Mientras tanto puedes pegar el texto." : "No pude abrir este archivo. Prueba con otra copia, o copia el texto y pégalo abajo.", "mal");
    }
  }
  function pedirIdioma(t) {
    msg("");
    $("leerFoto").innerHTML = `<div class="tarjeta ocre"><h2>¿En qué idioma está?</h2><p>${t} La primera lectura descarga unos 6 MB; después funciona sin internet.</p>
      <button class="btn" data-ocr="eng">Inglés</button><button class="btn" data-ocr="spa">Español</button><button class="btn" data-ocr="jpn">Japonés</button>
      <p class="ayuda">Leo texto y tablas. Los gráficos de símbolos no: para esos usa «Tengo solo el gráfico japonés».</p></div>`;
    $("leerFoto").scrollIntoView({block: "start"});
  }
  $("leerFoto").addEventListener("click", async e => {
    const b = e.target.closest("[data-ocr]"); if (!b || !est) return;
    $("leerFoto").innerHTML = "";
    try { const t = await ocr(est.fuentes, b.dataset.ocr); est.foto = true; analizar(t, b.dataset.ocr === "jpn" ? "ja" : null); }
    catch (err) { console.error(err); msg(navigator.onLine ? "No pude leer la foto. Prueba con más luz y la hoja derecha, o escribe el texto abajo." : "La primera vez necesito internet para cargar el lector de fotos.", "mal"); }
  });

  /* ---------- lectura y revisión ---------- */
  function analizar(texto, region) {
    if (!String(texto || "").trim()) return msg("No encontré texto. Prueba pegándolo abajo.", "mal");
    est = Object.assign({archivo: ""}, est, {texto, region: region || null, separar: true, copias: true}); LS.set("ovillo.borrador", texto); $("leerTexto").value = texto;
    msg(""); leer(true); $("leerRevision").scrollIntoView({block: "start"});
  }
  function leer(primera) {
    const d = est.lectura = Lector.leerDocumento(est.texto, {region: est.region, separar: est.separar, copias: est.copias});
    if (est.grafico) d.pasos.forEach(p => { if (/aum|dism/.test(p.texto)) { p.estado = "generada"; p.aviso = "Repartí los aumentos o disminuciones en forma pareja: compáralo con el gráfico."; } });
    const secs = [...new Set(d.pasos.map(p => p.seccion))];
    if (primera || est.rehacer) {
      est.fuera = new Set(); est.rehacer = false; let armado = false;
      const ultima = d.pasos.map(p => !p.suelto).lastIndexOf(true);
      secs.forEach(s => {
        const ps = d.pasos.filter(p => p.seccion === s), v = ps.filter(p => !p.suelto).length, esArmado = /^(armado|acabado|montaje|costura|ensamble|assembly|finishing|making up)/i.test(s) || /armar/i.test(s);
        if (armado && v < 2 && !esArmado) est.fuera.add(s);
        if (esArmado) armado = true;
        if (ultima >= 0 && v === 0 && !armado && d.pasos.indexOf(ps[0]) > ultima && !ps.some(p => /\b(cose|cóse|coser|remata|borda|rellen|sew)/i.test(p.texto))) est.fuera.add(s);
      });
      if (primera) est.nombre = est.archivo && !/^(img|dsc|image|foto|scan|photo|\d)/i.test(est.archivo) ? est.archivo : d.nombre || "Patrón nuevo";
    }
    est.tapiz = est.noTapiz ? null : Tapiz.deTexto(est.texto);
    pintarRevision();
  }
  const ejemploAmbiguo = () => (Lector.limpiar(est.texto).split("\n").find(l => /\d/.test(l) && /\b(dc|tr|dtr)\b/i.test(l)) || "").trim().slice(0, 110);
  const MARCA = {cuadra: ["✓", "cuadra"], revisa: ["!", "revisar"], generada: ["≈", "sugerida"], sin: ["·", "sin verificar"]};
  function pintarTapiz() { // las filas son tramos de color: se guarda como gráfico
    const {g, avisos, puntoSeguro} = est.tapiz;
    $("leerRevision").innerHTML = `<div class="tarjeta terra"><h2>2 · Es un tapiz de colores</h2><p>Armé el gráfico a partir de las filas escritas. Compáralo con el del patrón.</p>
        <canvas id="rv_tapiz" role="img" aria-label="Gráfico armado desde el texto" style="max-width:100%;height:auto"></canvas>
        <ul class="leyenda">${g.colores.map(c => `<li>${Tapices.chip(c.hex)} ${esc(c.nombre)}</li>`).join("")}</ul>
        <p class="resumenLectura"><strong>${g.w} puntos × ${g.h} filas.</strong> ${avisos.length ? "" : `<span class="marca-cuadra">✓ Todas las filas suman ${g.w}</span>`}</p>
        ${avisos.length ? `<div class="aviso"><strong>Por revisar:</strong><ul>${avisos.map(a => `<li>${esc(a)}</li>`).join("")}</ul></div>` : ""}
        <label for="rv_nombre">Nombre</label><input id="rv_nombre" class="ancho" value="${esc(est.nombre)}">
        <label for="rv_punto">Punto${puntoSeguro ? "" : ' <span class="ayuda">No lo encontré en el texto: elígelo.</span>'}</label><select id="rv_punto">${Tapices.opPunto(g.punto)}</select>
        <p class="ayuda">Los tonos son aproximados. Después puedes cambiarlos, corregir puntos y agregar tu muestra en «Editar».</p>
        <button class="btn sec chico" id="rv_noTapiz">No es un tapiz: leerlo como patrón normal</button></div>
      <details class="tarjeta"><summary><strong>Corregir el texto leído</strong></summary><textarea id="rv_texto" aria-label="Texto leído" style="min-height:16rem">${esc(est.texto)}</textarea><button class="btn sec" id="rv_releer">Volver a leer</button></details>
      <div class="barraGuardar"><button class="btn" id="rv_guardar">Guardar y empezar a tejer</button></div>`;
    Tapices.dibujar($("rv_tapiz"), g, Math.max(3, Math.min(12, ($("leerRevision").clientWidth - 100) / g.w))); $("rv_tapiz").style.height = "auto";
  }
  function pintarRevision() {
    if (est.tapiz) return pintarTapiz();
    const d = est.lectura, det = d.deteccion, n = d.pasos.length;
    if (!n) {
      $("leerRevision").innerHTML = `<div class="tarjeta terra"><h2>No encontré vueltas</h2><p>Busco líneas como <code>Rnd 1: 6 sc</code>, <code>Vuelta 1: 6 pb</code>, <code>V1:</code> o <code>1段目</code>. ${est.foto ? "La foto pudo quedar mal leída." : ""} Corrige el texto y vuelve a leer.</p>
        <label for="rv_texto">Texto leído</label><textarea id="rv_texto" style="min-height:14rem">${esc(est.texto)}</textarea><button class="btn" id="rv_releer">Volver a leer</button></div>`; return;
    }
    const secs = []; d.pasos.forEach(p => { const u = secs[secs.length - 1]; u && u.t === p.seccion ? u.p.push(p) : secs.push({t: p.seccion, p: [p]}); });
    const dentro = d.pasos.filter(p => !est.fuera.has(p.seccion)), c = k => dentro.filter(p => p.estado === k).length, ingles = d.region === "us" || d.region === "uk", ej = ingles ? ejemploAmbiguo() : "";
    const dudoso = !est.region && !det.seguro && ej;
    $("leerRevision").innerHTML = `
      <div class="tarjeta terra"><h2>2 · Revisa la lectura</h2>
        <label for="rv_nombre">Nombre</label><input id="rv_nombre" class="ancho" value="${esc(est.nombre)}">
        <label for="rv_region">Nomenclatura</label>
        <select id="rv_region">${Object.entries(Lector.REGIONES).map(([k, t]) => `<option value="${k}"${k === d.region ? " selected" : ""}>${t}</option>`).join("")}</select>
        ${est.region ? "" : `<p class="ayuda">${det.razones.map(esc).join(" ")}</p>`}
        ${dudoso ? `<div class="aviso"><strong>No sé si es US o UK.</strong> En esta línea: <code>${esc(ej)}</code>
          <p style="margin:.4rem 0 0"><strong>US:</strong> ${esc(Lector.traducir(ej, "us").texto)}<br><strong>UK:</strong> ${esc(Lector.traducir(ej, "uk").texto)}</p>
          <button class="btn chico" data-region="us">Es US</button><button class="btn chico" data-region="uk">Es UK</button>
          <span class="ayuda">Pista: busca «US terms» o «UK terms», o el país de la autora. Si no aparece «sc» en todo el patrón, puede ser UK.</span></div>` : ""}
        ${det.contra && det.contra.length && !est.region ? `<div class="aviso">También hay señales de la otra nomenclatura: ${det.contra.map(esc).join(" ")}</div>` : ""}
        ${d.porParrafos ? `<div class="aviso">Este patrón no numera sus vueltas. Lo separé en un paso por párrafo.</div>` : ""}
        <p class="resumenLectura"><strong>${dentro.length} pasos.</strong> ${[["cuadra", "cuadran"], ["revisa", "por revisar"], ["generada", "sugeridas"], ["sin", "sin verificar"]].filter(([k]) => c(k)).map(([k, t]) => `<span class="marca-${k}">${MARCA[k][0]} ${c(k)} ${t}</span>`).join(" ")}</p>
        <p class="ayuda">«Cuadran» significa que sumé los puntos de la instrucción y dan lo que dice el patrón.</p>
        <label class="opcion"><input type="checkbox" id="rv_separar"${est.separar ? " checked" : ""}> Una línea por vuelta (separa «vueltas 3 a 5»)</label>
        <label class="opcion"><input type="checkbox" id="rv_copias"${est.copias ? " checked" : ""}> Repetir las piezas que se tejen más de una vez</label>
      </div>
      ${secs.map((s, i) => { const rev = s.p.filter(p => p.estado === "revisa").length, on = !est.fuera.has(s.t);
        return `<details class="tarjeta pieza${on ? "" : " fuera"}"${rev && on || i === 0 ? " open" : ""}><summary><strong>${esc(s.t || "Patrón")}</strong> <span class="ayuda enlinea">${s.p.length} ${s.p.length === 1 ? "paso" : "pasos"}${rev ? ` · ${rev} por revisar` : ""}${on ? "" : " · no se guarda"}</span></summary>
        <label class="opcion"><input type="checkbox" data-sec="${esc(s.t)}"${on ? " checked" : ""}> Guardar esta parte</label>
        ${s.p.map(p => `<div class="leida ${p.estado || ""}"><p><strong>${esc(p.titulo)}:</strong> ${esc(p.texto)}${p.recuento != null ? ` <span class="rec">[${p.recuento}]</span>` : ""}${p.estado ? ` <span class="marca-${p.estado}">${MARCA[p.estado][0]} ${MARCA[p.estado][1]}</span>` : ""}</p>
          ${p.original ? `<p class="original" lang="${d.region === "ja" ? "ja" : "en"}">${esc(p.original)}</p>` : ""}${p.control ? `<p class="ayuda">Al terminar: ${esc(p.control)}</p>` : ""}${p.aviso && p.estado !== "generada" ? `<p class="aviso">${esc(p.aviso)}</p>` : ""}${p.faltan && p.faltan.length ? `<p class="ayuda">Sin traducir: ${esc(p.faltan.join(", "))}</p>` : ""}</div>`).join("")}</details>`; }).join("")}
      ${c("generada") ? `<div class="aviso">Las líneas «sugeridas» vienen de una tabla que solo da el número de puntos. Repartí los aumentos en forma pareja; compáralas con el gráfico.</div>` : ""}
      <details class="tarjeta"><summary><strong>Corregir el texto leído</strong></summary><textarea id="rv_texto" aria-label="Texto leído" style="min-height:16rem">${esc(est.texto)}</textarea><button class="btn sec" id="rv_releer">Volver a leer</button></details>
      <div class="barraGuardar"><button class="btn" id="rv_guardar">Guardar y empezar a tejer</button></div>`;
  }
  $("leerRevision").addEventListener("input", e => { if (e.target.id === "rv_nombre") est.nombre = e.target.value; });
  $("leerRevision").addEventListener("change", e => {
    const t = e.target, y = scrollY;
    if (t.id === "rv_punto") { est.tapiz.g.punto = t.value; pintarTapiz(); }
    else if (t.id === "rv_region") { est.region = t.value; est.rehacer = true; leer(); }
    else if (t.id === "rv_separar" || t.id === "rv_copias") { est[t.id.slice(3)] = t.checked; est.rehacer = true; leer(); }
    else if (t.dataset.sec != null) { t.checked ? est.fuera.delete(t.dataset.sec) : est.fuera.add(t.dataset.sec); const ab = [...document.querySelectorAll("#leerRevision details.pieza")].map(x => x.open); pintarRevision(); document.querySelectorAll("#leerRevision details.pieza").forEach((x, i) => x.open = ab[i]); }
    else return;
    scrollTo(0, y);
  });
  $("leerRevision").addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.region) { est.region = b.dataset.region; est.rehacer = true; leer(); }
    if (b.id === "rv_releer") { est.texto = $("rv_texto").value; LS.set("ovillo.borrador", est.texto); est.rehacer = true; leer(); $("leerRevision").scrollIntoView({block: "start"}); }
    if (b.id === "rv_noTapiz") { est.noTapiz = true; est.rehacer = true; leer(); }
    if (b.id === "rv_guardar") { b.disabled = true; b.textContent = "Guardando…"; await guardar(); }
  });
  async function guardar() {
    const d = est.lectura, id = nuevoId(), ahora = new Date().toISOString();
    const vueltas = d.pasos.filter(p => !est.fuera.has(p.seccion)).map(p => { const v = {titulo: p.titulo, texto: p.texto, recuento: p.recuento, control: p.control || ""}; if (p.seccion) v.seccion = p.seccion; if (p.original) v.original = p.original; if (p.aviso) v.aviso = p.aviso; if (p.suelto) v.suelto = true; return v; });
    const ami = /anillo m|am de/i.test(d.pasos.map(p => p.texto).join(" ")) && !vueltas.some(v => /^Fila/.test(v.titulo));
    const p = est.tapiz ? {...Tapices.comoPatron(est.tapiz.g, est.nombre), id} : {id, lib: false, nombre: (est.nombre || "").trim() || "Patrón nuevo", tipo: ami ? "Amigurumi" : "Otro", nivel: "", tecnica: "", forma: ami ? "amigurumi" : "libre", medidas: "", hilo: d.hilo, gancho: d.gancho, extras: "", muestra: {},
      inicio: "", vueltas, acabados: "", variacion: "", notas: d.notas, region: d.region, creado: ahora, modificado: ahora};
    const a = misPatrones(); a.push(p);
    if (!guardarMis(a)) { msg("No se pudo guardar: el navegador bloquea el almacenamiento o está lleno.", "mal"); pintarRevision(); $("leerMsg").scrollIntoView(); return; }
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    try {
      const im = [];
      if (est.lienzos) for (const c of est.lienzos) im.push(await aBlob(c.width > 1600 || c.height > 1600 ? await achicar(await aBlob(c, 0.9), 1600) : c));
      else if (est.pdf) for (let i = 1; i <= Math.min(est.pdf.numPages, 20); i++) im.push(await aBlob(await pagina(est.pdf, i, 1200)));
      if (im.length) await guardarOriginales(id, im);
    } catch (e) { console.warn("No se guardó el original", e); }
    try { localStorage.removeItem("ovillo.borrador"); } catch (e) {}
    est = null; $("leerRevision").innerHTML = ""; $("leerTexto").value = ""; $("leerArchivo").value = ""; $("leerCamara").value = "";
    abrir(id);
  }

  /* ---------- gráfico japonés: anotar los puntos de cada vuelta ---------- */
  function desdeGrafico() {
    const lineas = $("leerPuntos").value.split("\n").map(l => l.trim()).filter(Boolean), out = [];
    for (const l of lineas) {
      const m = /^(.*?)\s*[:：]\s*(.+)$/.exec(l) || /^([^\d]*)\s*(\d.*)$/.exec(l); if (!m) continue;
      const cop = /\((\d+)\s*(?:piezas?|veces)?\)|\bx\s?(\d+)\s*$/i.exec(m[1]), nom = m[1].replace(/\(.*?\)|\bx\s?\d+\s*$/gi, "").trim() || "Pieza", nums = [];
      for (const q of m[2].matchAll(/(\d+)\s*(?:[x×*]\s*(\d+))?/g)) for (let i = 0; i < +(q[2] || 1) && nums.length < 300; i++) nums.push(+q[1]);
      if (!nums.length) continue;
      out.push(`${nom[0].toUpperCase() + nom.slice(1)}${cop ? ` (tejer ${cop[1] || cop[2]})` : ""}:`);
      nums.forEach((n, i) => out.push(`Vuelta ${i + 1}: ${Lector.desdeRecuento(i ? nums[i - 1] : null, n)} (${n})`)); out.push("");
    }
    if (!out.length) return msg("Escribe los puntos de cada vuelta, por ejemplo: cabeza: 6, 12, 18, 18, 12", "mal");
    est = {archivo: "", grafico: true}; analizar(out.join("\n"), "es");
  }

  $("leerArchivo").addEventListener("change", e => recibir(e.target.files));
  $("leerCamara").addEventListener("change", e => recibir(e.target.files));
  $("leerPegar").addEventListener("click", () => { est = null; $("leerFoto").innerHTML = ""; analizar($("leerTexto").value); });
  $("leerGrafico").addEventListener("click", desdeGrafico);
  const zona = $("leerZona");
  ["dragover", "drop"].forEach(t => zona.addEventListener(t, e => { e.preventDefault(); if (t === "drop") recibir(e.dataTransfer.files); }));
  const b = LS.get("ovillo.borrador", ""); if (b) $("leerTexto").value = b;
  /* una imagen, o la primera página de un PDF, como lienzo */
  async function aLienzo(f, max) {
    if (f.type !== "application/pdf" && !/\.pdf$/i.test(f.name)) return achicar(f, max);
    if (!CON_LIB) throw new Error("sin lector de PDF"); return pagina(await abrirPdf(await f.arrayBuffer()), 1, max);
  }
  return {originales, borrarOriginales, guardarOriginales, aLienzo};
})();
