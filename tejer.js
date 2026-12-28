/* Ovillo · vista para tejer: una línea por vuelta, tachado, avance guardado y tarjeta «Ahora». */
"use strict";
let vistaId = null, soloUna = LS.get("ovillo.soloUna", false), bloqueo = null;
const notasLinea = id => LS.get("ovillo.notas." + id, {});
const primeraLibre = (p, h) => p.vueltas.findIndex((v, k) => !h.has(k));
const nombreLinea = v => (v.seccion ? v.seccion + " · " : "") + v.titulo;

const altoFijo = () => { const c = document.querySelector("header"); return getComputedStyle(c).position === "sticky" ? c.offsetHeight : 0; };

function abrir(id) {
  vistaId = id; soltarPantalla(); if (!pintarVista()) return;
  pintarContador(id); ir("vista", id.startsWith("lib-") ? "patrones" : "mis"); if (buscarPatron(id).grafico) Tapices.pintarGrafico(buscarPatron(id));
  if (progreso(id).length) window.scrollTo(0, scrollY + $("tejer").getBoundingClientRect().top - altoFijo() - 10);
}
function textoAncla(p) {
  const h = new Set(progreso(p.id)), n = p.vueltas.length, i = primeraLibre(p, h);
  if (!n) return "Este patrón aún no tiene vueltas.";
  if (!h.size) return `Aún no empiezas. Primer paso: ${p.inicio ? "inicio y " : ""}${nombreLinea(p.vueltas[0])}.`;
  if (i === -1) return "Terminaste todas las líneas. Sigue con los acabados.";
  return `Quedaste en: ${nombreLinea(p.vueltas[i])} (${h.size} de ${n} hechas).`;
}
/* lectura de una línea ya guardada */
function lecturaLinea(p, i) {
  const v = p.vueltas[i]; let prev = null;
  if (v.suelto) return null;
  for (let j = i - 1; j >= 0 && (p.vueltas[j].seccion || "") === (v.seccion || ""); j--) { const x = num(p.vueltas[j].recuento); if (Number.isFinite(x)) { prev = x; break; } }
  const dicho = Number.isFinite(num(v.recuento)) ? num(v.recuento) : null, l = Lector.leerVuelta(v.texto || "", prev, dicho);
  return l.duda.length || !l.nodos.some(x => x.id || x.grupo) ? null : l;
}
function pasosHtml(a) {
  return `<ul class="calma">${a.map(x => { const s = x.id && SIMB_ID[{pina: "pop", aumpa: "aum", dismpa: "dismpa"}[x.id] || x.id]; return `<li>${s ? svg(s.svg) : ""}<span>${esc(x.t)}</span>${x.sub ? pasosHtml(x.sub) : ""}</li>`; }).join("")}</ul>`;
}
function hebra(t) {
  return /hebra trasera|\bblo\b/i.test(t) ? "Pincha solo la hebra de atrás de cada punto." : /hebra delantera|\bflo\b/i.test(t) && !/libre/i.test(t) ? "Pincha solo la hebra de adelante de cada punto." : "";
}
function pintarAhora(p) {
  pintarLinea(p);
  if (p.grafico) Tapices.pintarGrafico(p);
}
function pintarLinea(p) {
  const h = new Set(progreso(p.id)), i = primeraLibre(p, h), n = p.vueltas.length, pct = n ? Math.round(h.size / n * 100) : 0;
  const barra = `<div class="avance" role="progressbar" aria-label="Avance" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${h.size}"><i style="width:${pct}%"></i></div><p class="ayuda" id="avanceTxt">${h.size} de ${n} · ${pct} % · guardado</p>`;
  const el = $("ahora"); if (!el) return;
  if (!n) { el.innerHTML = "<p>Este patrón aún no tiene vueltas.</p>"; return; }
  if (i < 0) { el.innerHTML = `${barra}<h2>Terminaste todas las líneas</h2><p>${p.acabados ? "Sigue con los acabados, más abajo." : "Pieza lista."}</p><button class="btn sec" data-a="deshacer">Deshacer la última</button>`; return; }
  const v = p.vueltas[i], l = p.grafico ? null : lecturaLinea(p, i), reps = l ? Lector.repeticiones(l.nodos) : 0, g = LS.get("ovillo.repes." + p.id, {}), hechas = g.i === i ? g.n : 0;
  const salto = Math.max(...h, -1) > i ? p.vueltas.filter((x, k) => k < Math.max(...h) && !h.has(k)).length : 0, aviso = hebra(`${v.titulo} ${v.texto}`), sig = p.vueltas.findIndex((x, k) => k > i && !h.has(k));
  el.innerHTML = `${barra}
    ${salto ? `<div class="aviso">Hay ${salto} ${salto === 1 ? "línea sin marcar" : "líneas sin marcar"} antes de la última que marcaste. <button class="btn chico" data-a="anteriores">Marcar las anteriores</button></div>` : ""}
    <p class="donde">${esc(v.seccion || "Ahora")}</p><h2 id="ahoraTitulo">${esc(v.titulo)}</h2>
    ${p.grafico ? Tapices.ahora(p, i, hechas) : `<p class="instruccion">${esc(v.texto)}</p>`}
    ${v.recuento != null && v.recuento !== "" ? `<p class="quedan"><strong>${esc(v.recuento)}</strong> puntos al terminar</p>` : ""}
    ${aviso && !p.grafico ? `<p class="control">${aviso}</p>` : ""}
    ${reps ? `<div class="repes"><p id="repesT">Repeticiones: <strong>${hechas} de ${reps}</strong></p><div role="group" aria-labelledby="repesT">${Array.from({length: reps}, (_, k) => `<button data-rep="${k + 1}" aria-pressed="${k < hechas}" aria-label="Repetición ${k + 1}">${k < hechas ? "✓" : k + 1}</button>`).join("")}</div></div>` : ""}
    <div class="acciones"><button class="btn grandeBtn" data-a="hecha">✓ Hecha</button><button class="btn sec" data-a="deshacer"${h.size ? "" : " disabled"}>Deshacer</button></div>
    ${v.control ? `<p class="control">Punto de control: ${esc(v.control)}</p>` : ""}
    ${v.aviso ? `<p class="aviso">${esc(v.aviso)}</p>` : ""}
    ${l ? `<details class="explica"${LS.get("ovillo.explica", true) ? " open" : ""}><summary>Leer con calma</summary>${pasosHtml(Lector.explicar(l.nodos))}</details>` : ""}
    ${v.original ? `<details class="explica"><summary>Texto original</summary><p class="original">${esc(v.original)}</p></details>` : ""}
    <label for="notaLinea" class="chicoL">Mi nota en esta línea</label><input id="notaLinea" class="ancho" data-i="${i}" value="${esc(notasLinea(p.id)[i] || "")}">
    ${sig > 0 ? `<p class="ayuda">Después: ${esc(nombreLinea(p.vueltas[sig]))}</p>` : ""}
    <label class="opcion"><input type="checkbox" data-a="solo"${soloUna ? " checked" : ""}> Ver solo esta línea</label>
    ${"wakeLock" in navigator ? `<label class="opcion"><input type="checkbox" data-a="pantalla"${bloqueo ? " checked" : ""}> No apagar la pantalla</label>` : ""}`;
}
function lineaHtml(p, i, h, notas) {
  const v = p.vueltas[i];
  return `<div class="vuelta${h.has(i) ? " hecha" : ""}" id="fv_${i}"><input type="checkbox" id="v_${i}" data-v="${i}"${h.has(i) ? " checked" : ""}>
    <label for="v_${i}" class="texto"><strong>${esc(v.titulo)}:</strong> ${esc(v.texto)}${v.recuento != null && v.recuento !== "" ? ` <span class="rec">[${esc(v.recuento)}]</span>` : ""}
    ${v.control ? `<span class="control" style="display:block">Punto de control: ${esc(v.control)}</span>` : ""}${notas[i] ? `<span class="nota">Nota: ${esc(notas[i])}</span>` : ""}</label></div>`;
}
function pintarVista() {
  const p = buscarPatron(vistaId);
  if (!p) { ir("patrones"); return false; }
  const h = new Set(progreso(p.id)), m = p.muestra || {}, notas = notasLinea(p.id), i0 = primeraLibre(p, h);
  const filaT = (t, v) => v ? `<tr><th scope="row">${t}</th><td>${esc(v)}</td></tr>` : "";
  const textoMuestra = m.pts ? `${fmt(num(m.pts))} puntos × ${fmt(num(m.vtas))} vueltas = 10 cm${m.punto ? ", en " + NOMBRE_PUNTO[m.punto] : ""}. ${m.texto || ""}` : (m.texto || "Sin muestra anotada.");
  const secs = []; p.vueltas.forEach((v, i) => { const u = secs[secs.length - 1]; u && u.t === (v.seccion || "") ? u.i.push(i) : secs.push({t: v.seccion || "", i: [i]}); });
  const agrupadas = !p.lib && Lector.separarGrupos(p.vueltas).vueltas.length > p.vueltas.length, tabla = filaT("Nivel", p.nivel) + filaT("Técnica", p.tecnica) + filaT("Medidas", p.medidas) + filaT("Hilo", p.hilo) + filaT("Gancho", p.gancho) + filaT("Extras", p.extras);
  $("vistaCuerpo").innerHTML = `
    <p><span class="etiqueta">${esc(p.tipo || "Otro")}</span>${p.nivel ? `<span class="etiqueta">${esc(p.nivel)}</span>` : ""}${p.region && p.region !== "es" ? `<span class="etiqueta">${esc(Lector.REGIONES[p.region])}</span>` : ""}${p.lib ? "" : '<span class="etiqueta">Mío</span>'}</p>
    <h1>${esc(p.nombre)}</h1>
    <p class="ancla no-print" id="anclaTxt">${esc(textoAncla(p))}</p>
    <details class="tarjeta"${h.size ? "" : " open"}><summary><strong>Materiales, abreviaturas y muestra</strong></summary>
      ${tabla ? `<table>${tabla}</table>` : ""}
      <h3>Abreviaturas</h3><p>${ABREV_BASE}</p>
      <h3>Muestra de tensión</h3><p>${esc(textoMuestra)}</p>
      ${m.pts ? '<button class="btn chico sec no-print" id="compararMuestra">Comparar con mi muestra</button>' : ""}
      ${p.region && p.notas ? `<h3>Lo que decía el patrón antes de la primera vuelta</h3><p style="white-space:pre-wrap">${esc(p.notas)}</p>` : ""}
    </details>
    ${p.inicio ? `<div class="tarjeta"><p style="margin:0"><strong>Inicio:</strong> ${esc(p.inicio)}</p></div>` : ""}
    <div class="tejer${soloUna ? " solo" : ""}${p.grafico ? " conGrafico" : ""}" id="tejer">
      <aside class="tarjeta terra no-print" id="ahora" aria-label="Línea actual"></aside>
      <div class="lineas">
        <details class="tarjeta no-print" id="verOriginal" hidden><summary><strong>Ver el original</strong></summary><div id="originalImgs"></div></details>
        ${p.grafico ? Tapices.tarjeta(p) : !p.lib && Tapiz.dePatron(p) ? `<div class="tarjeta salvia no-print"><p style="margin:0">Las filas de este patrón son tramos de color. Puedes verlo como gráfico y marcar tramo por tramo; tu avance se conserva.</p><button class="btn chico" id="aGrafico">Ver como gráfico de colores</button></div>` : ""}
        ${agrupadas ? `<div class="tarjeta salvia no-print"><p style="margin:0">Este patrón tiene vueltas agrupadas. Puedes separarlas para tachar una por una; tu avance se conserva.</p><button class="btn chico" id="separar">Separar las vueltas</button></div>` : ""}
        ${secs.map(s => { const hechas = s.i.filter(i => h.has(i)).length, filas = s.i.map(i => lineaHtml(p, i, h, notas)).join("");
          return s.t ? `<details class="tarjeta pieza" data-sec="${s.i[0]}"${s.i.includes(i0) || !h.size && s.i[0] === 0 ? " open" : ""}><summary><strong>${esc(s.t)}</strong> <span class="ayuda enlinea" data-cuenta="${s.i.join()}">${hechas} de ${s.i.length}</span></summary>${filas}</details>` : `<div class="tarjeta"><h2>Paso a paso</h2>${filas}</div>`; }).join("")}
        <button class="btn sec no-print" id="reiniciar">Reiniciar progreso</button>
      </div>
    </div>
    ${p.acabados ? `<div class="tarjeta"><h2>Acabados y montaje</h2><p>${esc(p.acabados)}</p></div>` : ""}
    ${p.variacion ? `<div class="tarjeta salvia"><h2>Variación para explorar</h2><p>${esc(p.variacion)}</p></div>` : ""}
    ${p.notas && !p.region ? `<div class="tarjeta"><h2>Notas</h2><p style="white-space:pre-wrap">${esc(p.notas)}</p></div>` : ""}
    <div class="no-print">
      <button class="btn" id="imprimir">Imprimir o guardar en PDF</button>
      ${p.lib ? '<button class="btn sec" id="copiarMio">Copiar a Mis patrones para editarlo</button>' : '<button class="btn sec" id="editarEste">Editar</button>'}
    </div>
    ${cajaConsulta(p.refs)}`;
  $("contadorBarra").hidden = !!p.grafico; // en un gráfico, los tramos ya llevan la cuenta
  pintarAhora(p);
  if (!p.lib && typeof Leer !== "undefined") Leer.originales(p.id).then(a => {
    if (!a || !a.length || vistaId !== p.id || !$("verOriginal")) return;
    $("verOriginal").hidden = false;
    $("verOriginal").addEventListener("toggle", () => { if ($("originalImgs").childElementCount) return; a.forEach((b, i) => { const im = new Image(); im.alt = `Página ${i + 1} del original`; im.src = URL.createObjectURL(b); im.onload = () => URL.revokeObjectURL(im.src); $("originalImgs").append(im); }); });
  });
  return true;
}
/* actualiza solo lo que cambió, sin mover la página */
function refrescar(p) {
  const h = new Set(progreso(p.id)), i0 = primeraLibre(p, h);
  p.vueltas.forEach((v, i) => { const f = $("fv_" + i); if (!f) return; f.classList.toggle("hecha", h.has(i)); $("v_" + i).checked = h.has(i); });
  document.querySelectorAll("[data-cuenta]").forEach(e => { const a = e.dataset.cuenta.split(","); e.textContent = `${a.filter(i => h.has(+i)).length} de ${a.length}`; if (a.includes(String(i0))) e.closest("details").open = true; });
  $("anclaTxt").textContent = textoAncla(p); pintarAhora(p);
}
function guardarAvance(p, h) {
  if (!guardarProgreso(p.id, [...h].sort((a, b) => a - b))) alert("No se pudo guardar el avance: el navegador bloquea el almacenamiento o está lleno.");
  refrescar(p);
}
async function soltarPantalla() { if (bloqueo) { const b = bloqueo; bloqueo = null; try { await b.release(); } catch (e) {} } }
async function pedirPantalla() { try { bloqueo = await navigator.wakeLock.request("screen"); } catch (e) { bloqueo = null; } }
document.addEventListener("visibilitychange", () => { if (bloqueo && document.visibilityState === "visible") pedirPantalla(); });

$("vistaCuerpo").addEventListener("change", async e => {
  const p = buscarPatron(vistaId), t = e.target;
  if (t.dataset.v) { const h = new Set(progreso(p.id)); t.checked ? h.add(+t.dataset.v) : h.delete(+t.dataset.v); LS.set("ovillo.ultima." + p.id, t.checked ? +t.dataset.v : null); guardarAvance(p, h); }
  if (t.id === "notaLinea") { const n = notasLinea(p.id), i = t.dataset.i; t.value.trim() ? n[i] = t.value.trim() : delete n[i]; LS.set("ovillo.notas." + p.id, n); const f = $("fv_" + i); if (f) f.outerHTML = lineaHtml(p, +i, new Set(progreso(p.id)), n); }
  if (t.dataset.a === "solo") { soloUna = t.checked; LS.set("ovillo.soloUna", soloUna); $("tejer").classList.toggle("solo", soloUna); }
  if (t.dataset.a === "pantalla") { t.checked ? await pedirPantalla() : await soltarPantalla(); t.checked = !!bloqueo; }
});
$("vistaCuerpo").addEventListener("toggle", e => { if (e.target.matches && e.target.matches(".explica") && e.target.querySelector(".calma")) LS.set("ovillo.explica", e.target.open); }, true);
$("vistaCuerpo").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  const id = b.id, p = buscarPatron(vistaId), h = new Set(progreso(p.id)), a = b.dataset.a;
  if (b.dataset.rep) {
    const i = primeraLibre(p, h), g = LS.get("ovillo.repes." + p.id, {}), n = +b.dataset.rep, act = g.i === i ? g.n : 0;
    LS.set("ovillo.repes." + p.id, {i, n: n === act ? n - 1 : n}); pintarAhora(p);
    const f = document.querySelector(`[data-rep="${n}"]`); if (f) f.focus({preventScroll: true});
  }
  if (a === "hecha") {
    const i = primeraLibre(p, h); if (i < 0) return;
    h.add(i); LS.set("ovillo.ultima." + p.id, i); guardarAvance(p, h);
    const q = document.querySelector('[data-a="hecha"]'); if (q) q.focus({preventScroll: true});
    const y = $("ahora").getBoundingClientRect().top, tope = altoFijo(); if (y < tope || y > innerHeight / 2) window.scrollBy(0, y - tope - 8);
  }
  if (a === "deshacer" && h.size) { const u = LS.get("ovillo.ultima." + p.id, null), i = h.has(u) ? u : Math.max(...h); h.delete(i); LS.set("ovillo.ultima." + p.id, null); guardarAvance(p, h); }
  if (a === "anteriores") { const u = Math.max(...h); for (let k = 0; k < u; k++) h.add(k); guardarAvance(p, h); }
  if (id === "separar") {
    const s = Lector.separarGrupos(p.vueltas), todos = misPatrones(), k = todos.findIndex(x => x.id === p.id), n0 = notasLinea(p.id), n1 = {};
    s.origen.forEach((o, i) => { if (n0[o] && s.origen[i + 1] !== o) n1[i] = n0[o]; });
    todos[k] = {...p, vueltas: s.vueltas, modificado: new Date().toISOString()};
    if (!guardarMis(todos)) { alert("No se pudo guardar el cambio."); return; }
    guardarProgreso(p.id, s.origen.map((o, i) => h.has(o) ? i : -1).filter(i => i >= 0)); LS.set("ovillo.notas." + p.id, n1); LS.set("ovillo.repes." + p.id, {}); LS.set("ovillo.ultima." + p.id, null);
    pintarVista();
  }
  if (id === "reiniciar" && confirm("¿Desmarcar todas las vueltas de este patrón?")) { guardarProgreso(p.id, []); LS.set("ovillo.repes." + p.id, {}); pintarVista(); }
  if (id === "imprimir") imprimir(p);
  if (id === "copiarMio") {
    const copia = JSON.parse(JSON.stringify(p));
    Object.assign(copia, {id: nuevoId(), lib: false, nombre: p.nombre + " (mi versión)", creado: new Date().toISOString(), modificado: new Date().toISOString()});
    const t = misPatrones(); t.push(copia); guardarMis(t);
    ir("mis"); editar(copia.id);
  }
  if (id === "editarEste") { ir("mis"); editar(p.id); }
  if (id === "compararMuestra") {
    const m = p.muestra;
    $("g_pts").value = m.pts; $("g_vtas").value = m.vtas || "";
    $("g_lpts").value = [...new Set(p.vueltas.map(v => num(v.recuento)).filter(Number.isFinite))].join(", ");
    ir("calculadoras");
    document.querySelector('[data-calc="c_tension"]').click();
    $("c_tension").scrollIntoView({block: "start"});
  }
});
function imprimir(p) {
  const t = document.title, cerrados = [...document.querySelectorAll("#vistaCuerpo details:not([open]):not(.no-print)")];
  cerrados.forEach(d => d.open = true); Tapices.paraImprimir(p, true);
  document.title = "Ovillo - " + p.nombre;
  window.print();
  document.title = t; cerrados.forEach(d => d.open = false); Tapices.paraImprimir(p, false);
}

/* ---------- lectura: tamaño, espaciado y tema ---------- */
const lectura = () => LS.get("ovillo.lectura", {tam: 1, esp: false, tema: "sistema", dis: false, alto: false});
function aplicarLectura() {
  const l = lectura(), r = document.documentElement;
  r.dataset.tam = l.tam; r.dataset.esp = l.esp ? "si" : "no"; r.dataset.dis = l.dis ? "si" : "no"; r.dataset.alto = l.alto ? "si" : "no";
  r.dataset.tema = l.tema === "sistema" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "oscuro" : "claro") : l.tema;
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = r.dataset.tema === "oscuro" ? "#2B211B" : "#A9492A";
  document.querySelectorAll("[data-tam-op]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.tamOp === l.tam));
  document.querySelectorAll("[data-tema-op]").forEach(b => b.setAttribute("aria-pressed", b.dataset.temaOp === l.tema));
  if ($("espOp")) $("espOp").checked = !!l.esp;
  if ($("disOp")) $("disOp").checked = !!l.dis;
  if ($("altoOp")) $("altoOp").checked = !!l.alto;
}
$("lecturaBtn").addEventListener("click", () => { const c = $("lecturaCaja"); c.hidden = !c.hidden; $("lecturaBtn").setAttribute("aria-expanded", !c.hidden); });
$("lecturaCaja").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const l = lectura(); if (b.dataset.tamOp) l.tam = +b.dataset.tamOp; if (b.dataset.temaOp) l.tema = b.dataset.temaOp; LS.set("ovillo.lectura", l); aplicarLectura(); });
$("espOp").addEventListener("change", e => { const l = lectura(); l.esp = e.target.checked; LS.set("ovillo.lectura", l); aplicarLectura(); });
[["disOp", "dis"], ["altoOp", "alto"]].forEach(([id, k]) => $(id).addEventListener("change", e => { const l = lectura(); l[k] = e.target.checked; LS.set("ovillo.lectura", l); aplicarLectura(); }));
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", aplicarLectura);
aplicarLectura();
