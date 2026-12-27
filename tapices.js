/* Ovillo · sección «Tapices»: crear, dibujar y tejer gráficos de color en intarsia.
   Usa Tapiz (tapiz.js) para los cálculos y las utilidades de index.html. */
"use strict";
const Tapices = (() => {
  const T = Tapiz, MAXW = 300, MAXH = 400, K_BORR = "ovillo.tapiz.borrador", K_MED = "ovillo.tapiz.medidas";
  const chip = hex => `<i class="chipColor" style="background:${esc(hex)}"></i>`;
  const col = (g, c) => g.colores[T.CH.indexOf(c)];
  const opPunto = sel => Object.entries(T.PUNTO).map(([k, n]) => `<option value="${k}"${k === sel ? " selected" : ""}>${n} (${k})</option>`).join("");
  const entero = (v, max) => { const n = Math.round(num(v)); return n > 0 ? Math.min(n, max) : 0; };

  /* ---------- dibujo del gráfico ---------- */
  function dibujar(c, g, cw, op = {}) {
    const r = T.razon(g), num_ = op.numeros !== false, letra = Math.max(9, Math.min(13, cw * 1.1)), mx = num_ ? Math.ceil(letra * 2.4) : 0, my = num_ ? Math.ceil(letra * 1.6) : 0;
    let ch = cw * r; const W = g.w * cw + mx * 2, H = g.h * ch + my; let k = op.dpr || Math.min(devicePixelRatio || 1, 2); k = Math.min(k, Math.sqrt(12e6 / (W * H)));
    c.width = Math.round(W * k); c.height = Math.round(H * k); if (!op.suelto) { c.style.width = W + "px"; c.style.height = H + "px"; }
    const x = c.getContext("2d"); x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = "#fff"; x.fillRect(0, 0, W, H);
    c._g = {cw, ch, mx, my, r};
    g.filas.forEach((f, i) => { const y = (g.h - 1 - i) * ch; for (let a = 0; a < f.length;) { let b = a; while (b < f.length && f[b] === f[a]) b++; x.fillStyle = col(g, f[a]).hex; x.fillRect(mx + a * cw, y, (b - a) * cw + 0.3, ch + 0.3); a = b; } });
    if (cw >= 4) for (const [paso, est] of [[1, "rgba(90,70,50,.38)"], [10, "rgba(40,25,15,.85)"]]) {
      x.strokeStyle = est; x.lineWidth = paso === 10 ? 1.2 : 0.6; x.beginPath();
      for (let i = 0; i <= g.w; i += paso) { x.moveTo(mx + i * cw, 0); x.lineTo(mx + i * cw, g.h * ch); }
      for (let i = 0; i <= g.h; i += paso) { x.moveTo(mx, (g.h - i) * ch); x.lineTo(mx + g.w * cw, (g.h - i) * ch); }
      x.stroke();
    }
    if (op.hechas) { x.fillStyle = "rgba(255,255,255,.55)"; op.hechas.forEach(i => { if (i < g.h) x.fillRect(mx, (g.h - 1 - i) * ch, g.w * cw, ch); }); }
    if (num_) {
      x.font = `${letra}px Verdana, sans-serif`; x.textBaseline = "middle"; const cada = ch >= letra ? 1 : ch * 2 >= letra ? 2 : ch * 5 >= letra ? 5 : 10;
      for (let i = 0; i < g.h; i++) {
        const act = i === op.actual; if (!act && ((i + 1) % cada && i || op.actual >= 0 && Math.abs(i - op.actual) * ch < letra)) continue;
        const izq = T.alaDerecha(g, i), y = (g.h - i - 0.5) * ch; x.fillStyle = act ? "#A9492A" : "#33241B"; x.textAlign = izq ? "right" : "left"; x.fillText(i + 1, izq ? mx - 4 : mx + g.w * cw + 4, Math.max(letra / 2, y));
      }
      x.fillStyle = "#33241B"; x.textAlign = "center"; for (let i = 5; i <= g.w; i += 5) if (cw * 5 > letra * 2.2 || i % 10 === 0) x.fillText(i, mx + (i - 0.5) * cw, g.h * ch + my / 2);
    }
    if (op.actual >= 0 && op.actual < g.h) {
      const y = (g.h - 1 - op.actual) * ch, marco = (a, b, c1, l) => { x.strokeStyle = "#fff"; x.lineWidth = l + 2.5; x.strokeRect(mx + a * cw, y, (b - a) * cw, ch); x.strokeStyle = c1; x.lineWidth = l; x.strokeRect(mx + a * cw, y, (b - a) * cw, ch); };
      marco(0, g.w, "#A9492A", 2);
      if (op.tramo) { const {desde, n} = op.tramo, d = T.alaDerecha(g, op.actual); marco(d ? desde : g.w - desde - n, d ? desde + n : g.w - desde, "#111", 3); }
    }
    return c;
  }
  const mini = g => { const c = document.createElement("canvas"); dibujar(c, g, Math.max(1, Math.min(3, 180 / g.w)), {numeros: false, suelto: true, dpr: 1}); return c.toDataURL(); };

  /* ---------- medidas y materiales ---------- */
  function resumenMedidas(g) { const m = T.medidas(g.muestra, g.w, g.h); return `${g.w} puntos × ${g.h} filas${m ? ` · unos ${fmt(m.ancho)} × ${fmt(m.alto)} cm` : ""}`; }
  function materiales(g) {
    const n = T.conteo(g), tot = g.w * g.h, m = T.medidas(g.muestra, g.w, g.h), gr = g.grosor || leerMuestra().grosor || "4", gramos = m && G100_PB[gr] * FACTOR_PUNTO[g.punto] * m.ancho * m.alto / 100 * 1.25;
    const ov = g.colores.map(() => 0); g.filas.forEach(f => { const c = {}; T.hebras(f).forEach(h => { const i = T.CH.indexOf(h.c); c[i] = (c[i] || 0) + 1; ov[i] = Math.max(ov[i], c[i]); }); });
    return `<table><thead><tr><th>Color</th><th>Parte</th>${m ? "<th>Hilo</th>" : ""}${g.carga ? "" : "<th>Ovillitos</th>"}</tr></thead><tbody>${g.colores.map((c, i) => n[i] ? `<tr><td>${chip(c.hex)} ${esc(c.nombre)}</td><td>${fmt(n[i] / tot * 100, 0)} %</td>${m ? `<td>${fmt(Math.max(1, gramos * n[i] / tot), 0)} g</td>` : ""}${g.carga ? "" : `<td>${ov[i]}</td>`}</tr>` : "").join("")}</tbody></table>
      ${m ? `<label for="tapGrosor">Grosor de la lana</label><select id="tapGrosor">${[1, 2, 3, 4, 5, 6].map(k => `<option${String(k) === String(gr) ? " selected" : ""}>${k}</option>`).join("")}</select><p class="ayuda">Los gramos son una estimación, no verificada con tu lana. Incluyen 25 % más por las puntas de cada cambio de color.</p>` : `<p class="ayuda">Agrega tu muestra en «Editar» para ver centímetros y gramos.</p>`}
      ${g.carga ? "" : `<p class="ayuda">«Ovillitos» es cuántas hebras de ese color usas a la vez como máximo. Con una pinza de ropa o un cartón basta para enrollar cada una.</p>`}`;
  }

  /* ---------- vista para tejer ---------- */
  let zoom = LS.get("ovillo.tapiz.zoom", false);
  function tarjeta(p) {
    return `<div class="tarjeta" id="tapCarta"><h2>Gráfico</h2><p class="ayuda">${esc(resumenMedidas(p.grafico))}, en ${T.PUNTO[p.grafico.punto]}. Se teje de abajo hacia arriba.</p>
      <div class="chips no-print" role="group" aria-label="Tamaño del gráfico"><button data-zoom="0" aria-pressed="${!zoom}">Ver completo</button><button data-zoom="1" aria-pressed="${zoom}">Acercar a mi fila</button></div>
      <div class="lienzo" id="tapLienzo" tabindex="0" role="group" aria-label="Gráfico de colores, se puede desplazar"><canvas id="tapVista" role="img" aria-label="Gráfico del tapiz"></canvas></div>
      <ul class="leyenda">${p.grafico.colores.map(c => `<li>${chip(c.hex)} ${esc(c.nombre)}</li>`).join("")}</ul>
      <details class="explica no-print" id="tapMat"><summary>Medidas, hilo y ovillitos</summary><div id="tapMatC">${materiales(p.grafico)}</div></details>
      <button class="btn chico sec no-print" id="tapPng">Descargar el gráfico como imagen</button></div>`;
  }
  function estado(p) {
    const h = new Set(progreso(p.id)), i = primeraLibre(p, h), g = LS.get("ovillo.repes." + p.id, {}), n = g.i === i ? g.n : 0;
    return {h, i, n, t: i >= 0 && i < p.grafico.h ? T.tramos(p.grafico, i) : []};
  }
  function pintarGrafico(p) {
    const c = $("tapVista"), caja = $("tapLienzo"); if (!c || !caja.clientWidth) return;
    const g = p.grafico, e = estado(p), libre = caja.clientWidth - 4, cw = zoom ? 24 : Math.max(2, (libre - 2 * 24) / g.w, 0);
    dibujar(c, g, zoom ? cw : Math.min(cw, 18), {hechas: e.h, actual: e.i, tramo: e.t[e.n]});
    const q = c._g, y = (g.h - 1 - Math.max(0, e.i)) * q.ch; caja.scrollTop = y - caja.clientHeight / 2 + q.ch / 2;
    if (zoom && e.t.length) { const t = e.t[Math.min(e.n, e.t.length - 1)], d = T.alaDerecha(g, e.i), a = d ? t.desde : g.w - t.desde - t.n; caja.scrollLeft = q.mx + (d ? a : a + t.n) * q.cw - (d ? caja.clientWidth * 0.25 : caja.clientWidth * 0.75); }
  }
  /* lo que reemplaza a la instrucción en la tarjeta «Ahora» */
  function ahora(p, i, hechos) {
    const g = p.grafico, t = T.tramos(g, i), d = T.alaDerecha(g, i), reves = i % 2 === 1, une = T.entran(g, i), n = T.hebras(g.filas[i]).length;
    const pos = {}; une.forEach(h => { const k = col(g, h.c).nombre; (pos[k] = pos[k] || []).push(g.w === h.b - h.a + 1 ? "" : T.ladoMas(h, g.w)); });
    return `<p class="lee">Lee el gráfico hacia la <strong>${d ? "derecha →" : "izquierda ←"}</strong></p>
      <div class="tramos" role="group" aria-label="Tramos de color de esta fila">${t.map((x, k) => `<button data-rep="${k + 1}" aria-pressed="${k < hechos}"${k === hechos ? ' class="toca"' : ""}>${chip(col(g, x.c).hex)}<b>${x.n}</b> ${esc(col(g, x.c).nombre)}${k < hechos ? " ✓" : ""}</button>`).join("")}</div>
      <p class="ayuda">Toca cada tramo al terminarlo. ${t.length > 1 ? "Cambia de color en la última lazada del punto anterior." : ""}</p>
      ${une.length && !g.carga ? `<p class="control">${i ? "Une hebra nueva" : "Empiezas con"}: ${Object.entries(pos).map(([k, v]) => esc(k) + (v[0] ? ` (${[...new Set(v)].join(", ")} del gráfico${v.length > 1 ? `, ${v.length} hebras` : ""})` : "")).join("; ")}.</p>` : ""}
      <p class="ayuda">${reves ? "Vas por el revés: las hebras quedan delante, hacia ti." : "Vas por el derecho: las hebras quedan detrás."} ${g.carga ? "" : `En esta fila usas ${n} ${n === 1 ? "hebra" : "hebras"}.`}</p>`;
  }
  function convertir(p) {
    const r = T.dePatron(p); if (!r) return;
    r.g.carga = /tapestry/i.test(`${p.nombre} ${p.tecnica}`); const v = T.vueltasDe(r.g), a = misPatrones(), k = a.findIndex(x => x.id === p.id);
    a[k] = {...p, grafico: r.g, vueltas: p.vueltas.map((x, i) => ({...x, ...v[i], original: x.original || x.texto})), modificado: new Date().toISOString()};
    if (!guardarMis(a)) { alert("No se pudo guardar el cambio."); return; } LS.set("ovillo.repes." + p.id, {}); pintarVista();
  }
  function png(g, nombre) { const c = document.createElement("canvas"); dibujar(c, g, Math.max(8, Math.min(24, 1600 / g.w)), {suelto: true, dpr: 1}); c.toBlob(b => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = `${nombre || "tapiz"}.png`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }); }
  function paraImprimir(p, si) { if (!p.grafico || !$("tapVista")) return; if (si) { const c = $("tapVista"); dibujar(c, p.grafico, 16, {dpr: 1.5}); c.style.width = c.style.height = ""; } else pintarGrafico(p); }
  $("vistaCuerpo").addEventListener("click", e => {
    const b = e.target.closest("button"), p = b && buscarPatron(vistaId); if (!p) return;
    if (b.id === "aGrafico") convertir(p);
    if (!p.grafico) return;
    if (b.dataset.zoom) { zoom = b.dataset.zoom === "1"; LS.set("ovillo.tapiz.zoom", zoom); document.querySelectorAll("[data-zoom]").forEach(x => x.setAttribute("aria-pressed", (x.dataset.zoom === "1") === zoom)); pintarGrafico(p); }
    if (b.id === "tapPng") png(p.grafico, p.nombre);
  });
  $("vistaCuerpo").addEventListener("change", e => {
    if (e.target.id !== "tapGrosor") return; const a = misPatrones(), p = a.find(x => x.id === vistaId); if (!p) return;
    p.grafico.grosor = e.target.value; guardarMis(a); $("tapMatC").innerHTML = materiales(p.grafico);
  });

  /* ---------- guardar como patrón ---------- */
  function comoPatron(g, nombre, notas, previo) {
    const m = g.muestra, med = T.medidas(m, g.w, g.h), giro = g.punto === "pa" ? 2 : 1, ahora_ = new Date().toISOString();
    return {id: nuevoId(), lib: false, tipo: "Pictórico", nivel: "", gancho: "", extras: "", hilo: "", acabados: "Esconde las hebras por el revés, cada una dentro de su color. Humedece, fija con alfileres a la medida y deja secar plano.", variacion: "", creado: ahora_, ...(previo || {}),
      nombre: (nombre || "").trim() || "Tapiz nuevo", notas: notas || "", tecnica: g.carga ? "Tapestry (hebras escondidas)" : "Intarsia", forma: "filas", medidas: med ? `${fmt(med.ancho)} × ${fmt(med.alto)} cm` : previo && previo.medidas || `${g.w} puntos × ${g.h} filas`,
      muestra: med ? {pts: +(m.pts / m.ancho * 10).toFixed(1), vtas: +(m.filas / m.alto * 10).toFixed(1), punto: g.punto} : {punto: g.punto},
      inicio: `${g.w} cad y ${giro} cad más para subir. Al final de cada fila: ${giro} cad (no ${giro === 1 ? "cuenta" : "cuentan"} como punto) y gira. Todo en ${T.PUNTO[g.punto]}.`,
      grafico: g, vueltas: T.vueltasDe(g), modificado: ahora_};
  }

  /* ---------- página: lista y nuevo tapiz ---------- */
  function ejemplo() { // dibujo propio para practicar: sol sobre colinas
    const w = 30, h = 24, r = 1.4, f = [];
    for (let i = 0; i < h; i++) { let s = ""; for (let k = 0; k < w; k++) { const a = 6 + 3 * Math.sin((k + 4) / 6), b = 10 + 2.5 * Math.cos((k - 6) / 7); s += i < a ? "1" : i < b ? "2" : (k - 20.5) ** 2 + ((i - 16) * r) ** 2 < 34 ? "3" : "0"; } f.push(s); }
    return T.nuevo(w, h, {filas: f, colores: [{nombre: "crudo", hex: "#EFE6D2"}, {nombre: "terracota", hex: "#B5583A"}, {nombre: "salvia", hex: "#8CA27E"}, {nombre: "mostaza", hex: "#D9A52E"}]});
  }
  let foto = null; // {c: lienzo, r: recorte {x,y,w,h}, g}
  function medidasIni() { const m = leerMuestra(), v = LS.get(K_MED, null); return v || {punto: m.punto === "pa" || m.punto === "pb" ? m.punto : "mpa", pts: "", filas: "", ancho: "", alto: "", un: "puntos", w: 30, h: 24}; }
  function pintar() {
    $("tapEditor").hidden = true; $("tapEditor").innerHTML = ""; $("tapLista").hidden = false; foto = null; te = null;
    const a = misPatrones(), mios = a.filter(p => p.grafico), otros = a.filter(p => !p.grafico && T.dePatron(p)), b = LS.get(K_BORR, null), m = medidasIni();
    $("tapMios").innerHTML = `${b ? `<div class="aviso">Tienes un dibujo sin guardar: «${esc(b.nombre || "Tapiz nuevo")}». <button class="btn chico" id="tapSeguir">Seguir dibujando</button><button class="btn chico sec" id="tapDescartar">Descartar</button></div>` : ""}
      ${mios.length || otros.length ? `<h2>Mis tapices</h2><div class="rejilla">${mios.map(p => ficha(p, `<button class="btn chico" data-abrir="${p.id}">Tejer</button><button class="btn chico sec" data-tap="${p.id}">Editar</button>`)).join("")}${otros.map(p => ficha(p, `<button class="btn chico" data-abrir="${p.id}">Abrir</button><p class="ayuda">Se puede pasar a gráfico de colores.</p>`)).join("")}</div>` : ""}`;
    $("tm_punto").innerHTML = opPunto(m.punto); ["pts", "filas", "ancho", "alto", "un", "w", "h"].forEach(k => $("tm_" + k).value = m[k]);
    $("tapFoto").innerHTML = ""; calcular();
  }
  function leerMedidas() {
    const v = k => num($("tm_" + k).value), m = {pts: v("pts"), filas: v("filas"), ancho: v("ancho"), alto: v("alto")}, ok = Object.values(m).every(x => x > 0), punto = $("tm_punto").value, cm = $("tm_un").value === "cm";
    let w = v("w"), h = v("h"), falta = ""; if (cm && !ok) falta = "Para partir de centímetros necesito tu muestra: completa los cuatro datos del paso 1."; else if (!(w > 0 && h > 0)) falta = "Escribe ancho y alto."; else if (cm) { const q = T.aPuntos(m, w, h); w = q.w; h = q.h; }
    w = entero(w, 1e6); h = entero(h, 1e6); if (!falta && (w > MAXW || h > MAXH)) falta = `Da ${fmt(w, 0)} × ${fmt(h, 0)}. El máximo es ${MAXW} puntos × ${MAXH} filas.`;
    return {w, h, punto, muestra: ok ? m : null, falta};
  }
  function calcular() {
    const m = leerMedidas(), med = !m.falta && T.medidas(m.muestra, m.w, m.h);
    $("tm_res").innerHTML = m.falta ? `<p>${m.falta}</p>` : `<p class="grande">${m.w} puntos × ${m.h} filas</p><p>${med ? `Medirá unos ${fmt(med.ancho)} × ${fmt(med.alto)} cm.` : "Sin muestra no puedo decirte los centímetros. Puedes dibujar igual y agregarla después."}</p>`;
    if (foto) convertirFoto(); return m;
  }
  $("tapMedidas").addEventListener("input", () => { LS.set(K_MED, Object.fromEntries(["punto", "pts", "filas", "ancho", "alto", "un", "w", "h"].map(k => [k, $("tm_" + k).value]))); calcular(); });

  /* ---------- desde una imagen o un gráfico ---------- */
  async function recibirFoto(f) {
    if (!f) return; const caja = $("tapFoto"); caja.innerHTML = `<div class="control">Abriendo…</div>`;
    try { foto = {c: await Leer.aLienzo(f, 2000)}; foto.r = {x: 0, y: 0, w: foto.c.width, h: foto.c.height}; } catch (e) { console.error(e); foto = null; caja.innerHTML = `<div class="aviso">No pude abrir este archivo. Prueba con una foto JPG o PNG.</div>`; return; }
    caja.innerHTML = `<div class="tarjeta terra"><h2>3 · Ajusta la imagen</h2><p>Arrastra sobre la imagen para recortar.</p>
      <div class="fila"><div><canvas id="tf_o" class="fotoO" aria-label="Imagen original, arrastra para recortar"></canvas><button class="btn chico sec" id="tf_todo">Usar la imagen completa</button></div>
      <div><canvas id="tf_r" role="img" aria-label="Resultado"></canvas><p class="ayuda" id="tf_txt" role="status"></p></div></div>
      <label for="tf_k">Cantidad de colores: <output id="tf_kn">5</output></label><input type="range" id="tf_k" min="2" max="10" value="5">
      <label class="opcion"><input type="checkbox" id="tf_cuad"> Es un gráfico cuadriculado. En el paso 2, escribe los mismos puntos y filas del gráfico</label><p class="control" id="tf_aviso" role="status"></p>
      <label class="opcion" id="tf_propL"><input type="checkbox" id="tf_prop" checked> Calcular las filas para no deformar la imagen</label>
      <label class="opcion" id="tf_limL"><input type="checkbox" id="tf_lim" checked> Quitar puntos sueltos (se teje más fácil)</label>
      <button class="btn" id="tf_usar">Usar y retocar</button></div>`;
    convertirFoto(); caja.scrollIntoView({block: "start"});
  }
  function pintarOriginal() { const c = $("tf_o"), a = foto.c, k = Math.min(1, 640 / a.width, 640 / a.height), r = foto.r; c.width = a.width * k; c.height = a.height * k; foto.k = k; const x = c.getContext("2d"); x.drawImage(a, 0, 0, c.width, c.height); x.fillStyle = "rgba(20,10,5,.6)"; x.beginPath(); x.rect(0, 0, c.width, c.height); x.rect(r.x * k, r.y * k, r.w * k, r.h * k); x.fill("evenodd"); x.strokeStyle = "#E0A100"; x.lineWidth = 3; x.strokeRect(r.x * k, r.y * k, r.w * k, r.h * k); }
  function convertirFoto() {
    if (!$("tf_o")) return; pintarOriginal(); const m = leerMedidas(), cuad = $("tf_cuad").checked, prop = !cuad && $("tf_prop").checked, r = foto.r; $("tf_propL").hidden = $("tf_limL").hidden = cuad; $("tf_kn").textContent = $("tf_k").value;
    let {w, h} = m; if (m.falta && !(prop && w > 0 && w <= MAXW)) { $("tf_txt").textContent = m.falta; foto.g = null; return; }
    if (prop) h = Math.max(1, Math.min(MAXH, Math.round(w * (r.h / r.w) / T.razon({punto: m.punto, muestra: m.muestra}))));
    const d = foto.c.getContext("2d", {willReadFrequently: true}).getImageData(r.x, r.y, r.w, r.h).data, cel = [], fr = cuad ? 0.22 : 0.5;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x0 = Math.floor((i + 0.5 - fr) * r.w / w), x1 = Math.max(x0 + 1, Math.floor((i + 0.5 + fr) * r.w / w)), y0 = Math.floor((j + 0.5 - fr) * r.h / h), y1 = Math.max(y0 + 1, Math.floor((j + 0.5 + fr) * r.h / h)); let a = 0, b = 0, c = 0, n = 0;
      for (let y = Math.max(0, y0); y < Math.min(y1, r.h); y++) for (let x = Math.max(0, x0); x < Math.min(x1, r.w); x++) { const q = (y * r.w + x) * 4; a += d[q]; b += d[q + 1]; c += d[q + 2]; n++; }
      cel.push(n ? [a / n, b / n, c / n] : [255, 255, 255]);
    }
    const q = T.agrupar(cel, +$("tf_k").value, cuad ? 700 : 60), filas = []; for (let j = h - 1; j >= 0; j--) filas.push(q.asigna.slice(j * w, j * w + w).map(i => T.CH[i]).join(""));
    const usados = {}, colores = q.colores.map(hex => { let n = T.nombreHex(hex); usados[n] = (usados[n] || 0) + 1; return {nombre: usados[n] > 1 ? `${n} ${usados[n]}` : n, hex}; });
    let g = T.nuevo(w, h, {filas, colores, punto: m.punto, muestra: m.muestra}); if (!cuad && $("tf_lim").checked) for (let i = 0; i < 2; i++) g = T.limpiarSueltos(g).g;
    foto.g = g; dibujar($("tf_r"), g, Math.max(2, Math.min(12, 340 / w)), {numeros: false}); const mx = T.maxHebras(g);
    $("tf_txt").textContent = `${resumenMedidas(g)}. Hasta ${mx.n} hebras en una fila${mx.n > 12 ? ": es mucho para intarsia. Baja los colores o simplifica la imagen." : "."}`;
  }
  let rec = null;
  $("tapFoto").addEventListener("pointerdown", e => { if (e.target.id !== "tf_o") return; e.preventDefault(); const p = puntoFoto(e); rec = p; e.target.setPointerCapture(e.pointerId); });
  const puntoFoto = e => { const c = $("tf_o"), b = c.getBoundingClientRect(); return {x: Math.max(0, Math.min(foto.c.width, (e.clientX - b.left) / b.width * foto.c.width)), y: Math.max(0, Math.min(foto.c.height, (e.clientY - b.top) / b.height * foto.c.height))}; };
  $("tapFoto").addEventListener("pointermove", e => { if (!rec) return; const p = puntoFoto(e), w = Math.round(Math.abs(p.x - rec.x)), h = Math.round(Math.abs(p.y - rec.y)); if (w < 12 || h < 12) return; const x = Math.floor(Math.min(p.x, rec.x)), y = Math.floor(Math.min(p.y, rec.y)); foto.r = {x, y, w: Math.min(w, foto.c.width - x), h: Math.min(h, foto.c.height - y)}; pintarOriginal(); });
  ["pointerup", "pointercancel"].forEach(t => $("tapFoto").addEventListener(t, () => { if (rec) { rec = null; convertirFoto(); } }));
  $("tapFoto").addEventListener("input", e => { if (e.target.id === "tf_cuad" && e.target.checked) {
    $("tf_k").value = 8; const {width: w, height: h} = foto.c, r = T.buscarCuadricula(foto.c.getContext("2d", {willReadFrequently: true}).getImageData(0, 0, w, h).data, w, h); if (r) foto.r = r;
    $("tf_aviso").textContent = r ? "Encontré la cuadrícula y la recorté. Revisa que el marco calce; si no, arrastra de nuevo." : "No encontré el borde de la cuadrícula. Arrastra sobre la imagen para marcarlo.";
  } convertirFoto(); });
  $("tapFoto").addEventListener("click", e => { if (e.target.id === "tf_todo") { foto.r = {x: 0, y: 0, w: foto.c.width, h: foto.c.height}; convertirFoto(); } if (e.target.id === "tf_usar") { if (foto.g) abrirEditor(foto.g, ""); } });
  $("tapArchivo").addEventListener("change", e => { recibirFoto(e.target.files[0]); e.target.value = ""; });

  /* ---------- editor ---------- */
  let te = null; // {id, g, nombre, notas, hist, fut, herr, col, cw, cur}
  function editar(id) { const p = misPatrones().find(x => x.id === id); if (p && p.grafico) abrirEditor(JSON.parse(JSON.stringify(p.grafico)), p.nombre, id, p.notas); }
  function abrirEditor(g, nombre, id, notas) {
    ir("tapices"); te = {id: id || null, g, nombre: nombre || "", notas: notas || "", hist: [], fut: [], herr: "pintar", col: Math.min(1, g.colores.length - 1), cw: 0, cur: {x: 0, y: g.h - 1}};
    $("tapLista").hidden = true; $("tapEditor").hidden = false;
    $("tapEditor").innerHTML = `<h1>${id ? "Editar tapiz" : "Dibuja tu tapiz"}</h1>
      <label for="te_nombre">Nombre</label><input id="te_nombre" class="ancho" value="${esc(te.nombre)}" placeholder="Tapiz nuevo">
      <div class="tarjeta terra dibujo"><div class="chips" role="group" aria-label="Herramientas">${[["pintar", "Pintar"], ["rellenar", "Rellenar"], ["tomar", "Tomar color"], ["mover", "Mover"]].map(([k, t]) => `<button data-herr="${k}">${t}</button>`).join("")}<button data-te="deshacer">Deshacer</button><button data-te="rehacer">Rehacer</button><button data-te="menos" aria-label="Alejar">−</button><button data-te="mas" aria-label="Acercar">+</button></div>
        <div class="chips" role="group" aria-label="Colores" id="te_pal"></div>
        <div class="lienzo" id="te_caja"><canvas id="te_c" tabindex="0" role="application" aria-label="Cuadrícula. Muévete con las flechas y pinta con la barra espaciadora."></canvas></div>
        <p class="ayuda" id="te_res" role="status"></p><p class="ayuda">En el celular, usa «Mover» para desplazar el dibujo con el dedo.</p></div>
      <div class="tarjeta rosa" id="te_color"></div>
      <details class="tarjeta"><summary><strong>Tamaño, punto y muestra</strong></summary>
        <div class="fila"><div><label for="te_w">Puntos de ancho</label><input id="te_w" inputmode="numeric" value="${g.w}"></div><div><label for="te_h">Filas de alto</label><input id="te_h" inputmode="numeric" value="${g.h}"></div></div>
        <button class="btn chico sec" data-te="tamano">Cambiar tamaño</button><p class="ayuda">Agrega o quita por la derecha y por arriba.</p>
        <label for="te_punto">Punto</label><select id="te_punto">${opPunto(g.punto)}</select>
        <p style="margin:.8rem 0 0"><strong>Mi muestra</strong></p><div class="fila">${[["pts", "Puntos"], ["filas", "Filas"], ["ancho", "Ancho (cm)"], ["alto", "Alto (cm)"]].map(([k, t]) => `<div><label for="te_m_${k}">${t}</label><input id="te_m_${k}" data-mu="${k}" inputmode="decimal" value="${esc(g.muestra ? g.muestra[k] : "")}"></div>`).join("")}</div>
        <label class="opcion"><input type="checkbox" id="te_zurda"${g.zurda ? " checked" : ""}> Tejo con la mano izquierda (la fila 1 se lee hacia la derecha)</label>
        <label class="opcion"><input type="checkbox" id="te_carga"${g.carga ? " checked" : ""}> Voy a esconder las hebras dentro de los puntos (tapestry)</label></details>
      <label for="te_notas">Notas y decisiones propias</label><textarea id="te_notas">${esc(te.notas)}</textarea>
      <div class="barraGuardar"><button class="btn" data-te="guardar">Guardar y tejer</button></div><button class="btn sec" data-te="salir">Salir sin guardar</button>`;
    herramienta("pintar"); te.cw = Math.max(g.w > 60 ? 10 : 8, Math.min(26, ($("te_caja").clientWidth - 60) / g.w)); paleta(); pintarTodo(); scrollTo(0, 0); $("te_caja").scrollTop = 1e6;
  }
  const herramienta = h => { te.herr = h; document.querySelectorAll("[data-herr]").forEach(b => b.setAttribute("aria-pressed", b.dataset.herr === h)); $("te_c").style.touchAction = h === "mover" ? "auto" : "none"; $("te_c").style.cursor = h === "mover" ? "grab" : "crosshair"; };
  function paleta() {
    const g = te.g, c = g.colores[te.col];
    $("te_pal").innerHTML = g.colores.map((x, i) => `<button data-col="${i}" aria-pressed="${i === te.col}">${chip(x.hex)} ${esc(x.nombre)}</button>`).join("") + (g.colores.length < 36 ? `<button data-te="nuevoColor">+ Color</button>` : "");
    $("te_color").innerHTML = `<h2>Color elegido</h2><div class="fila"><div><label for="te_cn">Nombre</label><input id="te_cn" value="${esc(c.nombre)}" maxlength="30"></div><div><label for="te_ch">Tono</label><input type="color" id="te_ch" value="${esc(c.hex)}"></div></div>
      ${g.colores.length > 1 ? `<label for="te_cr">Reemplazarlo en todo el dibujo por</label><select id="te_cr"><option value="">Elegir…</option>${g.colores.map((x, i) => i === te.col ? "" : `<option value="${i}">${esc(x.nombre)}</option>`).join("")}</select>` : ""}`;
  }
  function resumen() {
    const m = T.maxHebras(te.g), s = T.limpiarSueltos(te.g).n;
    $("te_res").innerHTML = `${esc(resumenMedidas(te.g))}. ${te.g.carga ? "" : `Hasta ${m.n} hebras a la vez (fila ${m.fila})${m.n > 12 ? ": es mucho para intarsia" : ""}. `}${s ? `${s} ${s === 1 ? "punto suelto" : "puntos sueltos"}. <button class="btn chico sec" data-te="limpiar">Quitar puntos sueltos</button>` : ""}`;
    document.querySelector('[data-te="deshacer"]').disabled = !te.hist.length; document.querySelector('[data-te="rehacer"]').disabled = !te.fut.length;
  }
  function pintarTodo() { dibujar($("te_c"), te.g, te.cw); cursor(); resumen(); }
  function cursor() { if (document.activeElement !== $("te_c")) return; const c = $("te_c"), q = c._g, x = c.getContext("2d"); x.strokeStyle = "#E0A100"; x.lineWidth = 3; x.strokeRect(q.mx + te.cur.x * q.cw, (te.g.h - 1 - te.cur.y) * q.ch, q.cw, q.ch); }
  const foto_ = () => ({g: {...te.g, filas: [...te.g.filas], colores: te.g.colores.map(c => ({...c}))}});
  const antes = () => { te.hist.push(foto_()); if (te.hist.length > 80) te.hist.shift(); te.fut = []; };
  const borrador = () => LS.set(K_BORR, {id: te.id, g: te.g, nombre: te.nombre, notas: te.notas});
  const listo = () => { pintarTodo(); borrador(); };
  const poner = (x, y) => { const g = te.g, c = T.CH[te.col]; if (x < 0 || y < 0 || x >= g.w || y >= g.h || g.filas[y][x] === c) return; g.filas[y] = g.filas[y].slice(0, x) + c + g.filas[y].slice(x + 1); const q = $("te_c")._g, k = $("te_c").getContext("2d"); k.fillStyle = g.colores[te.col].hex; k.fillRect(q.mx + x * q.cw + 0.5, (g.h - 1 - y) * q.ch + 0.5, q.cw - 1, q.ch - 1); };
  function rellenar(x, y) { const g = te.g, de = g.filas[y][x], a = T.CH[te.col]; if (de === a) return; const f = g.filas.map(r => [...r]), p = [[x, y]]; while (p.length) { const [i, j] = p.pop(); if (i < 0 || j < 0 || i >= g.w || j >= g.h || f[j][i] !== de) continue; f[j][i] = a; p.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); } g.filas = f.map(r => r.join("")); }
  const celda = e => { const c = $("te_c"), b = c.getBoundingClientRect(), q = c._g; return {x: Math.floor((e.clientX - b.left - q.mx) / q.cw), y: te.g.h - 1 - Math.floor((e.clientY - b.top) / q.ch)}; };
  const dentro = p => p.x >= 0 && p.y >= 0 && p.x < te.g.w && p.y < te.g.h;
  function usar(p) {
    if (!dentro(p)) return false; te.cur = p;
    if (te.herr === "tomar") { te.col = T.CH.indexOf(te.g.filas[p.y][p.x]); herramienta("pintar"); paleta(); return false; }
    if (te.herr === "rellenar") { antes(); rellenar(p.x, p.y); listo(); return false; }
    if (te.herr === "pintar") { antes(); poner(p.x, p.y); return true; }
    return false;
  }
  let trazo = null;
  const ed_ = $("tapEditor");
  ed_.addEventListener("pointerdown", e => { if (e.target.id !== "te_c" || e.button) return; const p = celda(e); if (usar(p)) { trazo = p; e.target.setPointerCapture(e.pointerId); } });
  ed_.addEventListener("pointermove", e => { if (!trazo) return; const p = celda(e), n = Math.max(Math.abs(p.x - trazo.x), Math.abs(p.y - trazo.y)); for (let i = 1; i <= n; i++) poner(Math.round(trazo.x + (p.x - trazo.x) * i / n), Math.round(trazo.y + (p.y - trazo.y) * i / n)); trazo = p; });
  ["pointerup", "pointercancel"].forEach(t => ed_.addEventListener(t, () => { if (trazo) { trazo = null; listo(); } }));
  ed_.addEventListener("keydown", e => {
    if (e.target.id !== "te_c") return; const d = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1]}[e.key];
    if (d) { e.preventDefault(); const p = {x: te.cur.x + d[0], y: te.cur.y + d[1]}; if (dentro(p)) { te.cur = p; pintarTodo(); } }
    if (e.key === " " || e.key === "Enter") { e.preventDefault(); usar(te.cur); listo(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); atras(); }
  });
  ed_.addEventListener("focusin", e => { if (e.target.id === "te_c" && e.target.matches(":focus-visible")) cursor(); });
  const mover = (de, a) => { if (!te[de].length) return; te[a].push(foto_()); te.g = te[de].pop().g; te.col = Math.min(te.col, te.g.colores.length - 1); paleta(); listo(); };
  const atras = () => mover("hist", "fut");
  ed_.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b || !te) return; const g = te.g;
    if (b.dataset.herr) herramienta(b.dataset.herr);
    if (b.dataset.col) { te.col = +b.dataset.col; if (te.herr === "mover" || te.herr === "tomar") herramienta("pintar"); paleta(); }
    const a = b.dataset.te;
    if (a === "deshacer") atras(); if (a === "rehacer") mover("fut", "hist");
    if (a === "mas" || a === "menos") { const caja = $("te_caja"), px = (caja.scrollLeft + caja.clientWidth / 2) / caja.scrollWidth, py = (caja.scrollTop + caja.clientHeight / 2) / caja.scrollHeight; te.cw = Math.max(3, Math.min(44, te.cw * (a === "mas" ? 1.35 : 1 / 1.35))); pintarTodo(); caja.scrollLeft = px * caja.scrollWidth - caja.clientWidth / 2; caja.scrollTop = py * caja.scrollHeight - caja.clientHeight / 2; }
    if (a === "nuevoColor") { antes(); const hex = ["#5F7353", "#D9A52E", "#1F6F7F", "#EBA98C", "#6B6B6B", "#7A4E93", "#2F5DA8", "#7A4F31"].find(h => !g.colores.some(c => c.hex.toLowerCase() === h.toLowerCase())) || "#888888"; g.colores.push({nombre: hex === "#5F7353" ? "salvia" : T.nombreHex(hex), hex}); te.col = g.colores.length - 1; paleta(); listo(); }
    if (a === "limpiar") { antes(); te.g = T.limpiarSueltos(g).g; listo(); }
    if (a === "tamano") { const w = entero($("te_w").value, MAXW), h = entero($("te_h").value, MAXH); if (w && h) { antes(); te.g = T.redimensionar(g, w, h); te.cur = {x: 0, y: 0}; $("te_w").value = w; $("te_h").value = h; listo(); } }
    if (a === "salir") { if (te.hist.length && !confirm("¿Salir sin guardar los cambios?")) return; olvidar(); const id = te.id; te = null; id ? abrir(id) : ir("tapices"); }
    if (a === "guardar") guardar();
  });
  ed_.addEventListener("change", e => {
    if (!te) return; const t = e.target, g = te.g;
    if (t.id === "te_cn") { antes(); g.colores[te.col].nombre = t.value.trim() || "color"; paleta(); listo(); }
    if (t.id === "te_ch") { antes(); g.colores[te.col].hex = t.value; paleta(); listo(); }
    if (t.id === "te_cr" && t.value !== "") { antes(); const de = T.CH[te.col], a = T.CH[+t.value], fuera = te.col; g.filas = g.filas.map(f => [...f].map(x => x === de ? a : x).map(x => { const i = T.CH.indexOf(x); return T.CH[i > fuera ? i - 1 : i]; }).join("")); g.colores.splice(fuera, 1); te.col = +t.value > fuera ? +t.value - 1 : +t.value; paleta(); listo(); }
    if (t.id === "te_punto") { g.punto = t.value; listo(); }
    if (t.dataset.mu) { const m = {}; document.querySelectorAll("[data-mu]").forEach(x => m[x.dataset.mu] = num(x.value)); g.muestra = Object.values(m).every(x => x > 0) ? m : null; listo(); }
    if (t.id === "te_zurda") { g.zurda = t.checked; listo(); } if (t.id === "te_carga") { g.carga = t.checked; listo(); }
    if (t.id === "te_nombre" || t.id === "te_notas") { te[t.id.slice(3)] = t.value; borrador(); }
  });
  const olvidar = () => { try { localStorage.removeItem(K_BORR); } catch (e) {} };
  function guardar() {
    te.nombre = $("te_nombre").value; te.notas = $("te_notas").value;
    const usados = T.conteo(te.g), mapa = {}, colores = te.g.colores.filter((c, i) => usados[i] && (mapa[T.CH[i]] = T.CH[Object.keys(mapa).length])); // quita colores sin uso
    const g = {...te.g, colores, filas: te.g.filas.map(f => [...f].map(x => mapa[x]).join(""))}, a = misPatrones(), k = a.findIndex(x => x.id === te.id), p = comoPatron(g, te.nombre, te.notas, k >= 0 ? a[k] : null);
    k >= 0 ? a[k] = p : a.push(p);
    if (!guardarMis(a)) { alert("No se pudo guardar: el navegador bloquea el almacenamiento o está lleno."); return; }
    guardarProgreso(p.id, progreso(p.id).filter(i => i < g.h)); LS.set("ovillo.repes." + p.id, {}); olvidar(); te = null;
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    abrir(p.id);
  }
  $("tapLista").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.id === "tapBlanco") { const m = calcular(); if (m.falta) { $("tm_res").scrollIntoView({block: "center"}); return; } abrirEditor(T.nuevo(m.w, m.h, {punto: m.punto, muestra: m.muestra}), ""); }
    if (b.id === "tapEjemplo") abrirEditor(ejemplo(), "Sol sobre colinas");
    if (b.id === "tapSeguir") { const d = LS.get(K_BORR, null); if (d) { const id = d.id && misPatrones().some(p => p.id === d.id) ? d.id : null; abrirEditor(d.g, d.nombre, id, d.notas); } }
    if (b.id === "tapDescartar") { olvidar(); pintar(); }
    if (b.dataset.tap) editar(b.dataset.tap);
  });
  let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { const p = !$("vista").hidden && buscarPatron(vistaId); if (p && p.grafico) pintarGrafico(p); }, 200); });
  return {tarjeta, ahora, pintarGrafico, paraImprimir, pintar, editar, mini, dibujar, comoPatron, opPunto, resumenMedidas, chip};
})();
