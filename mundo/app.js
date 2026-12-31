/* Mundo (Kit, 31-dic-2026): juego de geografía sin internet. Mapa para explorar + 7 juegos con repaso espaciado
   (lo que fallas vuelve más seguido). 100 % teclado; todo se guarda en este navegador. */
(function () {
  "use strict";
  var VERSION = "v2026.12.31.2330";
  var M = window.MUNDO, P = M.paises, POR = {};
  P.forEach(function (p) { POR[p.c] = p; });
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var NS = "http://www.w3.org/2000/svg";
  var SUB = { "Southern Europe": "Sur de Europa", "Western Europe": "Europa occidental", "Northern Europe": "Norte de Europa", "Eastern Europe": "Europa oriental",
    "Central Europe": "Europa central", "Southeast Europe": "Sudeste de Europa", "South America": "Sudamérica", "North America": "Norteamérica", "Central America": "Centroamérica",
    "Caribbean": "Caribe", "Northern Africa": "Norte de África", "Western Africa": "África occidental", "Eastern Africa": "África oriental", "Middle Africa": "África central",
    "Southern Africa": "África austral", "Western Asia": "Asia occidental (Oriente Medio)", "Central Asia": "Asia central", "Southern Asia": "Asia del sur",
    "South-Eastern Asia": "Sudeste asiático", "Eastern Asia": "Asia oriental", "Australia and New Zealand": "Australia y Nueva Zelanda", "Melanesia": "Melanesia",
    "Micronesia": "Micronesia", "Polynesia": "Polinesia" };
  function sub(p) { return SUB[p.sr] || p.sr || p.r; }
  function norm(s) { return (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function band(p) { return "banderas/" + p.c.toLowerCase() + ".svg"; }
  function mezclar(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function leer(k, d) { try { var v = localStorage.getItem("mundo-" + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function guardar(k, v) { try { localStorage.setItem("mundo-" + k, JSON.stringify(v)); } catch (e) {} }
  var avisoT;
  function aviso(t) { var a = $("#aviso"); a.textContent = t; a.classList.add("on"); clearTimeout(avisoT); avisoT = setTimeout(function () { a.classList.remove("on"); }, 2200); }

  var est = { vista: "mapa", sel: null, region: leer("region", "todo"), nombres: leer("nombres", true), ronda: leer("ronda", 10), aj: "menu", ajSel: 0 };
  var prog = leer("prog", {}); // prog[modo][pais] = nivel 0..5 (3 o más = lo dominas)

  /* ---------------- Mapa ---------------- */
  var svg = $("#mapa"), gP = $("#m-paises"), gQ = $("#m-pq"), gE = $("#m-etq");
  $("#m-esfera").setAttribute("d", M.esfera); $("#m-grat").setAttribute("d", M.grat); $("#m-fondo").setAttribute("d", M.fondo);
  var nodos = {}, etqs = [];
  P.forEach(function (p) {
    var n = [];
    if (p.d) { var a = document.createElementNS(NS, "path"); a.setAttribute("d", p.d); a.setAttribute("class", "pa"); a.dataset.c = p.c; gP.appendChild(a); n.push(a); }
    if (p.pq || !p.d) { var q = document.createElementNS(NS, "circle"); q.setAttribute("cx", p.x); q.setAttribute("cy", p.y); q.setAttribute("class", "pq"); q.dataset.c = p.c; gQ.appendChild(q); n.push(q); }
    nodos[p.c] = n;
    var t = document.createElementNS(NS, "text"); t.setAttribute("x", p.x); t.setAttribute("y", p.y); t.textContent = p.es; gE.appendChild(t);
    etqs.push({ p: p, t: t, w: Math.max(p.bb[2] - p.bb[0], 1), largo: p.es.length });
  });
  function clase(c, k, si) { (nodos[c] || []).forEach(function (n) { n.classList.toggle(k, si); }); }
  function limpiar(k) { $$("." + k, svg).forEach(function (n) { n.classList.remove(k); }); }

  var vb = { x: 0, y: 0, w: M.W, h: M.H }, anim = null;
  function zonaLibre() { // el rectángulo de pantalla que no tapan las barras
    var top = 86, bot = 100, r = svg.getBoundingClientRect();
    if (est.vista === "partida") { var pr = $("#pregunta").getBoundingClientRect(), rs = $("#respuesta").getBoundingClientRect(); top = pr.bottom + 8; bot = rs.height ? r.height - rs.top + 8 : 24; }
    else if (!$("#ficha").hidden) bot = r.height - $("#ficha").getBoundingClientRect().top + 8;
    return { x: 8, y: top, w: Math.max(80, r.width - 16), h: Math.max(80, r.height - top - bot), W: r.width, H: r.height };
  }
  function pintarVB() {
    var r = svg.getBoundingClientRect();
    // el viewBox se estira al tamaño de la pantalla para que 1 unidad sea igual en x y en y
    svg.setAttribute("viewBox", vb.x + " " + vb.y + " " + vb.w + " " + vb.h);
    svg.setAttribute("preserveAspectRatio", "none");
    var k = r.width / vb.w; // px por unidad
    var rq = (k < 1.2 ? 3.2 : k < 3 ? 4.5 : 6) / k; $$(".pq", gQ).forEach(function (q) { q.setAttribute("r", rq); });
    if (!est.nombres || svg.classList.contains("sin-etq")) return;
    var fs = 11 / k;
    etqs.forEach(function (e) {
      var px = e.w * k, ver = px > e.largo * 6.2 || (k > 3 && e.p.pq) || k > 9;
      var dentro = e.p.x > vb.x && e.p.x < vb.x + vb.w && e.p.y > vb.y && e.p.y < vb.y + vb.h;
      e.t.style.display = ver && dentro ? "" : "none";
      if (ver && dentro) { e.t.setAttribute("font-size", fs); e.t.setAttribute("stroke-width", 3 / k); }
    });
  }
  function proporcion(v) { var r = svg.getBoundingClientRect(), a = r.width / Math.max(1, r.height); return { x: v.x, y: v.y, w: v.w, h: v.w / a }; }
  function limitar(v) {
    var r = svg.getBoundingClientRect(), a = r.width / Math.max(1, r.height);
    v.w = Math.min(Math.max(v.w, 12), M.W * 2.2); v.h = v.w / a;
    var mx = v.w * .5, my = v.h * .5;
    v.x = Math.min(Math.max(v.x, -mx), M.W - v.w + mx); v.y = Math.min(Math.max(v.y, -my), M.H - v.h + my);
    return v;
  }
  function poner(v) { vb = limitar(v); pintarVB(); }
  function volarA(dest, ms) {
    dest = limitar(dest); if (anim) cancelAnimationFrame(anim);
    var a = Object.assign({}, vb), t0 = performance.now(), d = ms == null ? 520 : ms;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) d = 0;
    (function paso(t) {
      var u = d ? Math.min(1, Math.max(0, (t - t0) / d)) : 1, e = 1 - Math.pow(1 - u, 3);
      vb = { x: a.x + (dest.x - a.x) * e, y: a.y + (dest.y - a.y) * e, w: a.w + (dest.w - a.w) * e, h: a.h + (dest.h - a.h) * e }; pintarVB();
      if (u < 1) anim = requestAnimationFrame(paso); else anim = null;
    })(t0);
  }
  // encuadra la caja [x0,y0,x1,y1] (unidades del mapa) dentro de la zona libre de la pantalla
  function encuadrar(b, ms, minW, cubrir) {
    var z = zonaLibre(), bw = Math.max(b[2] - b[0], minW || 0), bh = Math.max(b[3] - b[1], (minW || 0) / 2);
    var cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    var k = Math.min(z.w / bw, z.h / bh) * .86; // px por unidad
    // teléfono vertical: el mundo entero quedaría diminuto; se agranda y se recorre arrastrando
    if (cubrir && z.h > z.w * 1.1) k = Math.min(z.h * .6 / bh, z.w * 2.6 / bw);
    var w = z.W / k, h = z.H / k;
    var x = cx - (z.x + z.w / 2) / k, y = cy - (z.y + z.h / 2) / k;
    volarA({ x: x, y: y, w: w, h: h }, ms);
  }
  var REG_BB = {};
  function cajaDe(lista) { var b = [1e9, 1e9, -1e9, -1e9]; lista.forEach(function (p) { b[0] = Math.min(b[0], p.bb[0]); b[1] = Math.min(b[1], p.bb[1]); b[2] = Math.max(b[2], p.bb[2]); b[3] = Math.max(b[3], p.bb[3]); }); return b; }
  ["África", "América", "Asia", "Europa", "Oceanía"].forEach(function (r) { REG_BB[r] = cajaDe(P.filter(function (p) { return p.r === r && p.c !== "RU" && p.c !== "FJ" && p.c !== "KI"; })); });
  REG_BB.Europa = [880, 120, 1260, 400]; REG_BB.Oceanía = [1560, 560, 1990, 900]; REG_BB.Asia = [1090, 120, 1900, 640];
  function todoElMundo(ms) { var reg = est.vista === "partida" && est.region !== "todo"; encuadrar(reg ? REG_BB[est.region] : [0, 40, M.W, M.H - 40], ms, 0, !reg || est.region === "Asia" || est.region === "Oceanía"); }
  function aPais(p, ms) { var w = Math.max(p.bb[2] - p.bb[0], p.bb[3] - p.bb[1]); encuadrar(p.bb, ms, w < 30 ? 70 : w < 80 ? 120 : 0); }

  // Arrastrar, pellizcar y rueda
  var punteros = new Map(), gesto = null;
  function aMapa(x, y) { var r = svg.getBoundingClientRect(); return { x: vb.x + (x - r.left) / r.width * vb.w, y: vb.y + (y - r.top) / r.height * vb.h }; }
  function zoomEn(px, py, f) { var m = aMapa(px, py), w = vb.w / f, r = svg.getBoundingClientRect(); poner({ x: m.x - (px - r.left) / r.width * w, y: m.y - (py - r.top) / r.height * w / (r.width / r.height), w: w }); }
  svg.addEventListener("pointerdown", function (e) {
    if (anim) { cancelAnimationFrame(anim); anim = null; }
    svg.setPointerCapture(e.pointerId); punteros.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (punteros.size === 1) gesto = { x: e.clientX, y: e.clientY, vb: Object.assign({}, vb), movio: 0, t: performance.now(), blanco: e.target };
    else gesto = { pinza: true, movio: 99 };
  });
  svg.addEventListener("pointermove", function (e) {
    if (!punteros.has(e.pointerId)) return;
    var ant = punteros.get(e.pointerId); punteros.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (punteros.size >= 2) {
      var ps = [].concat.apply([], [Array.from(punteros.values())]), a = ps[0], b = ps[1];
      var dAnt = (ant === a || ant === b) ? 0 : 0; void dAnt;
      var cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2, d = Math.hypot(a.x - b.x, a.y - b.y);
      if (gesto.d) { zoomEn(cx, cy, d / gesto.d); var r = svg.getBoundingClientRect(), k = vb.w / r.width; poner({ x: vb.x - (cx - gesto.cx) * k, y: vb.y - (cy - gesto.cy) * k, w: vb.w }); }
      gesto.d = d; gesto.cx = cx; gesto.cy = cy; return;
    }
    if (!gesto || gesto.pinza) return;
    var dx = e.clientX - gesto.x, dy = e.clientY - gesto.y; gesto.movio = Math.max(gesto.movio, Math.hypot(dx, dy));
    if (gesto.movio > 6) { svg.classList.add("arrastra"); var r2 = svg.getBoundingClientRect(), k2 = gesto.vb.w / r2.width; poner({ x: gesto.vb.x - dx * k2, y: gesto.vb.y - dy * k2, w: gesto.vb.w }); }
  });
  function suelta(e) {
    if (!punteros.has(e.pointerId)) return;
    punteros.delete(e.pointerId); svg.classList.remove("arrastra");
    if (punteros.size === 0 && gesto && !gesto.pinza && gesto.movio <= 6) {
      var n = document.elementFromPoint(e.clientX, e.clientY), c = n && n.dataset ? n.dataset.c : null;
      if (!c && e.pointerType !== "mouse") c = cercano(e.clientX, e.clientY);
      tocarPais(c);
    }
    if (punteros.size === 0) gesto = null;
  }
  svg.addEventListener("pointerup", suelta); svg.addEventListener("pointercancel", function (e) { punteros.delete(e.pointerId); gesto = null; });
  svg.addEventListener("wheel", function (e) { e.preventDefault(); if (anim) { cancelAnimationFrame(anim); anim = null; } zoomEn(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0018))); }, { passive: false });
  svg.addEventListener("dblclick", function (e) { zoomEn(e.clientX, e.clientY, 2); });
  // con el dedo, si tocó el mar muy cerca de un país pequeño, lo toma
  function cercano(x, y) {
    var r = svg.getBoundingClientRect(), k = r.width / vb.w, mejor = null, dm = 22;
    P.forEach(function (p) { if (!p.pq) return; var sx = (p.x - vb.x) * k + r.left, sy = (p.y - vb.y) / vb.h * r.height + r.top, d = Math.hypot(sx - x, sy - y); if (d < dm) { dm = d; mejor = p.c; } });
    return mejor;
  }
  addEventListener("resize", function () { poner(proporcion(vb)); });

  /* ---------------- Ficha (Mapa) ---------------- */
  function ficha(p) {
    var nat = p.nat.filter(function (n) { return n.n; });
    return '<div class="fi-cab"><img src="' + band(p) + '" alt="Bandera de ' + esc(p.es) + '"><div><h2>' + esc(p.es) + '</h2><small>' + esc(p.of) + '</small><small>' + esc(sub(p)) + '</small></div>' +
      '<button type="button" class="ic" id="fi-cerrar" aria-label="Cerrar" title="Cerrar (Esc)"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>' +
      '<div class="fi-filas"><div class="fi-fila"><span>Capital</span><b>' + esc(p.cap) + '</b>' + (p.capN ? '<p>' + esc(p.capN) + '</p>' : '') + '</div>' +
      '<div class="fi-fila"><span>' + (p.id.length === 1 ? "Idioma oficial" : "Idiomas oficiales") + '</span><div class="chips">' + (p.id.length ? p.id.map(function (l) { return '<span class="chip">' + esc(l) + '</span>'; }).join("") : '<span class="chip">sin idioma oficial por ley</span>') + '</div></div>' +
      (nat.length ? '<div class="fi-fila"><span>En sus idiomas</span><div class="nat">' + nat.map(function (n) { return '<div><b lang="und">' + esc(n.n) + '</b><small>' + esc(n.l) + '</small></div>' + (n.o && n.o !== n.n ? '<i lang="und">' + esc(n.o) + '</i>' : ''); }).join("") + '</div></div>' : '') + '</div>';
  }
  function abrirFicha(c, volar) {
    var p = POR[c]; if (!p) return cerrarFicha();
    limpiar("sel"); clase(c, "sel", true); est.sel = c;
    var f = $("#ficha"); f.innerHTML = ficha(p); f.hidden = false; f.scrollTop = 0;
    $("#fi-cerrar").onclick = cerrarFicha;
    if (volar) requestAnimationFrame(function () { aPais(p); });
  }
  function cerrarFicha() { $("#ficha").hidden = true; limpiar("sel"); est.sel = null; }

  /* ---------------- Búsqueda ---------------- */
  var sugs = [], sugSel = 0;
  var INDICE = P.map(function (p) { return { p: p, t: [p.es, p.of, p.cap].concat(p.nat.map(function (n) { return n.n; })).map(norm) }; });
  function buscar(abrir) {
    var si = abrir === undefined ? $("#busca").hidden : abrir;
    $("#busca").hidden = !si; document.body.classList.toggle("buscando", si); $("#b-buscar").classList.toggle("on", si);
    if (si) { $("#q").value = ""; $("#q").focus(); pintarSug(); } else { $("#sugeridas").hidden = true; $("#q").blur(); }
  }
  function pintarSug() {
    var q = norm($("#q").value), s = $("#sugeridas");
    if (!q) { s.hidden = true; sugs = []; return; }
    sugs = INDICE.map(function (x) { var m = 9; x.t.forEach(function (t, i) { if (t.indexOf(q) === 0) m = Math.min(m, i ? 2 : 0); else if (t.indexOf(q) > 0) m = Math.min(m, i ? 3 : 1); }); return { p: x.p, m: m }; })
      .filter(function (x) { return x.m < 9; }).sort(function (a, b) { return a.m - b.m || a.p.es.localeCompare(b.p.es, "es"); }).slice(0, 7).map(function (x) { return x.p; });
    sugSel = 0;
    s.innerHTML = sugs.length ? sugs.map(function (p, i) { return '<button type="button" class="sug' + (i === sugSel ? " sel" : "") + '" data-c="' + p.c + '" role="option"><img src="' + band(p) + '" alt=""><b>' + esc(p.es) + '</b><small>' + esc(p.cap) + ' · ' + esc(p.nat.map(function (n) { return n.n; }).filter(function (n, i, a) { return a.indexOf(n) === i; }).slice(0, 3).join(" · ")) + '</small></button>'; }).join("") : '<div class="sug" style="cursor:default"><b>No encontré ese país</b></div>';
    s.hidden = false;
  }
  $("#q").addEventListener("input", pintarSug);
  $("#sugeridas").addEventListener("click", function (e) { var b = e.target.closest("[data-c]"); if (b) elegirSug(b.dataset.c); });
  function elegirSug(c) { buscar(false); if (est.vista !== "mapa") ir("mapa"); abrirFicha(c, true); }
  $("#b-buscar").onclick = function () { buscar(); };

  /* ---------------- Vistas ---------------- */
  function ir(v, sinHistoria) {
    if (v === est.vista) { if (v === "mapa") { cerrarFicha(); todoElMundo(); } return; }
    if (est.vista === "partida" && v !== "partida" && partida) salirPartida(true);
    est.vista = v;
    $$("#barra button").forEach(function (b) { if (b.dataset.b === v) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    $("#jugar").hidden = v !== "jugar"; $("#ajustes").hidden = v !== "ajustes"; $("#partida").hidden = v !== "partida"; $("#fin").hidden = v !== "fin";
    document.body.classList.toggle("en-jugar", v === "jugar"); document.body.classList.toggle("en-ajustes", v === "ajustes" || v === "fin");
    $("#barra").classList.toggle("fuera", v === "partida" || v === "fin");
    $("#der-mapa").hidden = v !== "mapa"; $("#der-partida").hidden = v !== "partida"; $("#b-volver").hidden = v !== "partida"; $("#logo").hidden = v === "partida";
    if (v !== "mapa") { buscar(false); $("#ficha").hidden = true; }
    if (v === "mapa") { $("#tit-a").textContent = "Mundo"; $("#tit-b").textContent = "195 naciones"; limpiar("apagado"); limpiar("resalta"); limpiar("ok"); limpiar("mal"); svg.classList.toggle("sin-etq", !est.nombres); if (est.sel) abrirFicha(est.sel); pintarVB(); }
    if (v === "jugar") { $("#tit-a").textContent = "Jugar"; $("#tit-b").textContent = "Aprende las 195 naciones"; pintarJugar(); $("#jugar").scrollTop = 0; }
    if (v === "ajustes") { est.aj = "menu"; est.ajSel = 0; pintarAjustes(); }
    if (!sinHistoria) try { history.pushState({ v: v }, ""); } catch (e) {}
  }
  addEventListener("popstate", function () {
    if (est.vista === "ajustes" && est.aj !== "menu") { est.aj = "menu"; pintarAjustes(); try { history.pushState({ v: "ajustes" }, ""); } catch (e) {} return; }
    if (est.vista === "partida" || est.vista === "fin") { ir("jugar", true); return; }
    if (est.vista !== "mapa") ir("mapa", true);
  });
  $("#barra").addEventListener("click", function (e) { var b = e.target.closest("button[data-b]"); if (b) ir(b.dataset.b); });
  $("#b-nombres").onclick = function () { est.nombres = !est.nombres; guardar("nombres", est.nombres); svg.classList.toggle("sin-etq", !est.nombres); this.classList.toggle("on", est.nombres); pintarVB(); aviso(est.nombres ? "Nombres en el mapa" : "Sin nombres"); };
  $("#b-encuadre").onclick = function () { cerrarFicha(); todoElMundo(); };
  $("#b-volver").onclick = function () { ir("jugar"); };

  function tocarPais(c) {
    if (est.vista === "mapa") { if (c) abrirFicha(c, false); else cerrarFicha(); }
    else if (est.vista === "partida" && partida && partida.esperaMapa && c) responderMapa(c);
  }

  /* ---------------- Juegos ---------------- */
  var REGIONES = [["todo", "Todo el mundo"], ["África", "África"], ["América", "América"], ["Asia", "Asia"], ["Europa", "Europa"], ["Oceanía", "Oceanía"]];
  var IC = {
    mapa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>',
    band: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
    cap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h16M6 20V10M18 20V10M10 20v-6h4v6M3 10l9-6 9 6z"/></svg>',
    idi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/></svg>',
    nat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h9M8.5 4v2c0 4-2 7-4.5 8M6 10c1 2 3 3.5 5 4M13 20l4-9 4 9M14.5 17h5"/></svg>',
    mez: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h3c4 0 6 10 10 10h3M4 17h3c1.5 0 2.7-1.4 3.7-3M14 8.5C15 7.5 16 7 17 7h3M17.5 4.5 20 7l-2.5 2.5M17.5 14.5 20 17l-2.5 2.5"/></svg>'
  };
  var MODOS = [
    { k: "ubica", t: "Ubica el país", d: "Te digo el nombre y lo tocas en el mapa", ic: "mapa" },
    { k: "bmapa", t: "¿De quién es la bandera?", d: "Ves la bandera y tocas el país en el mapa", ic: "band" },
    { k: "capital", t: "Capitales", d: "El país se ilumina; eliges su capital", ic: "cap" },
    { k: "bandera", t: "Banderas", d: "El país se ilumina; eliges su bandera", ic: "band" },
    { k: "idioma", t: "Idiomas oficiales", d: "Eliges los idiomas oficiales del país", ic: "idi" },
    { k: "nativo", t: "En su idioma", d: "Ves el nombre en su idioma; adivinas el país", ic: "nat" },
    { k: "mezcla", t: "Mezcla", d: "Un poco de todo, como un examen", ic: "mez" }
  ];
  var JUEGOS = MODOS.filter(function (m) { return m.k !== "mezcla"; });
  function pool(region, modo) {
    return P.filter(function (p) {
      if (region !== "todo" && p.r !== region) return false;
      if (modo === "nativo") return p.nat.some(function (n) { return n.n && norm(n.n) !== norm(p.es); });
      if (modo === "idioma") return p.id.length > 0;
      return true;
    });
  }
  function nivel(m, c) { return (prog[m] && prog[m][c]) || 0; }
  function dominio(m, region) {
    var lista = pool(region, m), ms = m === "mezcla" ? JUEGOS.map(function (x) { return x.k; }) : [m], tot = 0, ok = 0;
    lista.forEach(function (p) { ms.forEach(function (k) { if (k === "nativo" && !pool("todo", "nativo").includes(p)) return; tot++; if (nivel(k, p.c) >= 3) ok++; }); });
    return { ok: ok, tot: tot, pct: tot ? Math.round(ok / tot * 100) : 0 };
  }
  function pintarJugar() {
    $("#regiones").innerHTML = REGIONES.map(function (r) { return '<button type="button" data-r="' + r[0] + '" class="' + (est.region === r[0] ? "activo" : "") + '">' + r[1] + '</button>'; }).join("");
    var lista = pool(est.region, "ubica"), dom = lista.filter(function (p) { return JUEGOS.every(function (m) { return (m.k === "nativo" && !pool("todo", "nativo").includes(p)) || nivel(m.k, p.c) >= 3; }); }).length;
    $("#resumen").innerHTML = '<div style="flex:1;min-width:200px"><b>Dominas ' + dom + ' de ' + lista.length + ' países</b><small>' + (est.region === "todo" ? "En todo el mundo" : "En " + est.region) + ' · un país cuenta cuando lo aciertas 3 veces seguidas en cada juego</small><div class="barrita"><i style="width:' + (lista.length ? dom / lista.length * 100 : 0) + '%"></i></div></div>';
    $("#modos").innerHTML = MODOS.map(function (m, i) {
      var d = dominio(m.k, est.region);
      return '<button type="button" class="bloque" data-m="' + m.k + '"><span class="num">' + (i + 1) + '</span><span class="ico">' + IC[m.ic] + '</span><b>' + m.t + '</b><small>' + m.d + '</small><span class="pie"><span>' + d.pct + ' %</span><span>' + d.ok + '/' + d.tot + '</span></span><span class="barrita"><i style="width:' + d.pct + '%"></i></span></button>';
    }).join("");
    if (window.InteraccionFare && InteraccionFare.marcar) InteraccionFare.marcar();
  }
  $("#regiones").addEventListener("click", function (e) { var b = e.target.closest("[data-r]"); if (!b) return; est.region = b.dataset.r; guardar("region", est.region); pintarJugar(); });
  $("#modos").addEventListener("click", function (e) { var b = e.target.closest("[data-m]"); if (b) empezar(b.dataset.m); });

  var partida = null;
  function elegirPreguntas(modo, n) {
    var ms = modo === "mezcla" ? JUEGOS.map(function (x) { return x.k; }) : [modo], cands = [];
    ms.forEach(function (k) { pool(est.region, k).forEach(function (p) { cands.push({ m: k, p: p, peso: nivel(k, p.c) + Math.random() * 2.2 }); }); });
    cands.sort(function (a, b) { return a.peso - b.peso; });
    var out = [], usados = {};
    for (var i = 0; i < cands.length && out.length < n; i++) { if (usados[cands[i].p.c] && modo === "mezcla") continue; usados[cands[i].p.c] = 1; out.push({ m: cands[i].m, p: cands[i].p }); }
    return mezclar(out);
  }
  function empezar(modo) {
    var n = est.ronda === 0 ? 999 : est.ronda;
    partida = { modo: modo, cola: elegirPreguntas(modo, n), i: 0, ok: 0, fallos: [], repaso: {} , total: 0 };
    partida.total = partida.cola.length;
    if (!partida.cola.length) { aviso("No hay países para este juego en esa región"); partida = null; return; }
    ir("partida");
    limpiar("sel"); limpiar("ok"); limpiar("mal");
    P.forEach(function (p) { clase(p.c, "apagado", est.region !== "todo" && p.r !== est.region); });
    svg.classList.add("sin-etq");
    $("#tit-a").textContent = MODOS.filter(function (m) { return m.k === modo; })[0].t;
    pregunta();
  }
  function salirPartida() { partida = null; limpiar("apagado"); limpiar("resalta"); limpiar("ok"); limpiar("mal"); svg.classList.toggle("sin-etq", !est.nombres); }
  function opcionesDe(q) {
    var p = q.p, valor, lista = [];
    if (q.m === "capital") valor = function (x) { return x.cap; };
    else if (q.m === "idioma") valor = function (x) { return x.id.join(", "); };
    else if (q.m === "bandera") valor = function (x) { return x.c; };
    else valor = function (x) { return x.es; };
    var cerca = mezclar(P.filter(function (x) { return x !== p && x.sr === p.sr; })), region = mezclar(P.filter(function (x) { return x !== p && x.r === p.r && x.sr !== p.sr; })), resto = mezclar(P.filter(function (x) { return x !== p && x.r !== p.r; }));
    if (q.m === "idioma") { cerca = cerca.concat(region); region = []; } // los idiomas se repiten mucho: se buscan de lejos también
    var vistos = {}; vistos[valor(p)] = 1; lista.push(p);
    cerca.concat(region, resto).forEach(function (x) { if (lista.length >= 4 || !x.id.length && q.m === "idioma") return; var v = valor(x); if (vistos[v]) return; vistos[v] = 1; lista.push(x); });
    return mezclar(lista);
  }
  function pregunta() {
    var q = partida.cola[partida.i], p = q.p; partida.q = q; partida.esperaMapa = false; partida.respondida = false;
    limpiar("resalta"); limpiar("ok"); limpiar("mal");
    $("#tit-b").textContent = (partida.i + 1) + " de " + partida.cola.length + (partida.i >= partida.total ? " · repaso" : "");
    $("#marcador").textContent = partida.ok + " ✓";
    var pr = $("#pregunta"), rs = $("#respuesta"), nombreMod = { ubica: "Ubica el país", bmapa: "¿De quién es la bandera?", capital: "Capital", bandera: "Bandera", idioma: "Idiomas oficiales", nativo: "En su idioma" }[q.m];
    var h = '<small>' + nombreMod + '</small>';
    if (q.m === "ubica") h += '<h2>' + esc(p.es) + '</h2><p>Tócalo en el mapa</p>';
    else if (q.m === "bmapa") h += '<img class="grande" src="' + band(p) + '" alt="Bandera"><p>Toca en el mapa el país de esta bandera</p>';
    else if (q.m === "capital") h += '<p>¿Cuál es la capital de</p><h2>' + esc(p.es) + '?</h2>';
    else if (q.m === "bandera") h += '<p>¿Cuál es la bandera de</p><h2>' + esc(p.es) + '?</h2>';
    else if (q.m === "idioma") h += '<p>¿Cuáles son los idiomas oficiales de</p><h2>' + esc(p.es) + '?</h2>';
    else if (q.m === "nativo") { var ns = p.nat.filter(function (n) { return n.n && norm(n.n) !== norm(p.es); }), n = ns[Math.floor(Math.random() * ns.length)]; partida.nat = n; h += '<h2 lang="und">«' + esc(n.n) + '»</h2><p>Así se dice en ' + esc(n.l) + '. ¿Qué país es?</p>'; }
    pr.innerHTML = h;
    if (q.m === "ubica" || q.m === "bmapa") {
      partida.esperaMapa = true; rs.innerHTML = '<span class="toca">Arrastra y pellizca para moverte</span>';
      requestAnimationFrame(function () { todoElMundo(); });
    } else {
      var ops = opcionesDe(q); partida.ops = ops;
      var ban = q.m === "bandera";
      rs.innerHTML = '<div class="opciones' + (ban ? " ban" : q.m === "idioma" ? " lista" : "") + '">' + ops.map(function (x, i) {
        var t = q.m === "capital" ? esc(x.cap) : q.m === "idioma" ? esc(x.id.join(", ")) : ban ? '<img src="' + band(x) + '" alt="Opción ' + (i + 1) + '">' : esc(x.es);
        return '<button type="button" class="op" data-i="' + i + '"><kbd>' + (i + 1) + '</kbd>' + t + '</button>';
      }).join("") + '</div>';
      if (q.m !== "nativo") { clase(p.c, "resalta", true); requestAnimationFrame(function () { aPais(p); }); }
      else requestAnimationFrame(function () { todoElMundo(); });
    }
    if (window.InteraccionFare && InteraccionFare.marcar) InteraccionFare.marcar();
  }
  $("#respuesta").addEventListener("click", function (e) {
    var b = e.target.closest(".op"); if (b && !b.disabled) return responderOp(+b.dataset.i);
    if (e.target.closest("#b-sig")) siguiente();
  });
  function marcarNivel(m, c, bien) {
    prog[m] = prog[m] || {};
    var n = prog[m][c] || 0;
    prog[m][c] = bien ? Math.min(5, n + 1) : 0;
    guardar("prog", prog);
  }
  function responderOp(i) {
    if (partida.respondida) return; partida.respondida = true;
    var q = partida.q, el = partida.ops[i], bien = el === q.p;
    $$(".op", $("#respuesta")).forEach(function (b, j) { b.disabled = true; if (partida.ops[j] === q.p) b.classList.add("ok"); else if (j === i) b.classList.add("mal"); });
    if (q.m === "nativo") { clase(q.p.c, "ok", true); if (!bien) clase(el.c, "mal", true); aPais(q.p); }
    else { limpiar("resalta"); clase(q.p.c, bien ? "ok" : "mal", true); }
    resultado(bien, el);
  }
  function responderMapa(c) {
    if (partida.respondida) return;
    var q = partida.q, bien = c === q.p.c; partida.respondida = true; partida.esperaMapa = false;
    clase(q.p.c, "ok", true); if (!bien) clase(c, "mal", true);
    if (!bien) aPais(q.p);
    resultado(bien, POR[c]);
  }
  function resultado(bien, elegido) {
    var q = partida.q, p = q.p;
    marcarNivel(q.m, p.c, bien);
    if (bien) partida.ok++; else { partida.fallos.push({ m: q.m, p: p }); if (!partida.repaso[q.m + p.c]) { partida.repaso[q.m + p.c] = 1; partida.cola.push({ m: q.m, p: p }); } }
    $("#marcador").textContent = partida.ok + " ✓";
    var sobre = "";
    if (q.m === "capital") sobre = "Capital: " + p.cap;
    else if (q.m === "idioma") sobre = "Idiomas oficiales: " + p.id.join(", ");
    else if (q.m === "nativo") sobre = "«" + partida.nat.n + "» es " + p.es + " en " + partida.nat.l;
    else sobre = p.cap + " · " + p.id.join(", ");
    var malTxt = !bien && elegido && elegido !== p ? (q.m === "bandera" ? "Esa era la de " + elegido.es + ". " : (q.m === "ubica" || q.m === "bmapa" ? "Tocaste " + elegido.es + ". " : "")) : "";
    var v = document.createElement("div"); v.className = "veredicto " + (bien ? "ok" : "mal");
    v.innerHTML = '<img src="' + band(p) + '" alt=""><b>' + (bien ? "¡Bien! " : "No: ") + esc(p.es) + '</b><small>' + esc(malTxt + sobre) + (p.capN && q.m === "capital" ? "<br>" + esc(p.capN) : "") + '</small>' +
      '<button type="button" class="btn prin" id="b-sig">' + (partida.i + 1 >= partida.cola.length ? "Ver resultado" : "Siguiente") + ' <kbd>Enter</kbd></button>';
    var rs = $("#respuesta"); if (q.m === "ubica" || q.m === "bmapa") rs.innerHTML = ""; rs.appendChild(v);
    clearTimeout(partida.auto);
    if (bien) partida.auto = setTimeout(function () { if (partida && partida.respondida && partida.q === q) siguiente(); }, 1500);
  }
  function siguiente() {
    if (!partida || !partida.respondida) return; clearTimeout(partida.auto);
    partida.i++;
    if (partida.i >= partida.cola.length) return terminar();
    pregunta();
  }
  function terminar() {
    var pt = partida, n = pt.total, ok = pt.ok - (pt.cola.length - pt.total - (pt.fallos.length - (pt.cola.length - pt.total))); void ok;
    // aciertos de la primera vuelta = total - fallos de la primera vuelta
    var fallosPrimera = Object.keys(pt.repaso).length, bien = n - fallosPrimera;
    var c = $("#fin-cuerpo"), vistos = {};
    var fallos = pt.fallos.filter(function (f) { var k = f.m + f.p.c; if (vistos[k]) return false; vistos[k] = 1; return true; });
    c.innerHTML = '<div class="fin-cab"><div class="grande">' + bien + '/' + n + '</div><p>' + (bien === n ? "¡Ronda perfecta!" : bien >= n * .7 ? "Muy bien. Lo que fallaste volverá más seguido." : "Lo que fallaste volverá más seguido hasta que lo domines.") + '</p></div>' +
      '<div class="fin-acc"><button type="button" class="btn prin" id="b-otra">Otra ronda <kbd>Enter</kbd></button><button type="button" class="btn" id="b-fin-jugar">Elegir otro juego <kbd>Esc</kbd></button></div>' +
      (fallos.length ? '<div class="aj-grupo"><small>Para repasar</small><div class="fallos">' + fallos.map(function (f) { var p = f.p; return '<div class="fallo"><img src="' + band(p) + '" alt=""><b>' + esc(p.es) + '</b><small>' + esc(p.cap) + ' · ' + esc(p.id.join(", ")) + (p.nat[0] && norm(p.nat[0].n) !== norm(p.es) ? ' · «' + esc(p.nat.map(function (x) { return x.n; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, 3).join("», «")) + '»' : '') + '</small></div>'; }).join("") + '</div></div>' : '');
    var modo = pt.modo; partida = null; salirPartida();
    ir("fin", true); $("#fin").scrollTop = 0;
    $("#b-otra").onclick = function () { $("#fin").hidden = true; est.vista = "jugar"; empezar(modo); };
    $("#b-fin-jugar").onclick = function () { ir("jugar"); };
  }

  /* ---------------- Ajustes ---------------- */
  var ATAJOS = [["Mapa", "M"], ["Jugar", "J"], ["Ajustes", "C"], ["Buscar país", "B"], ["Nombres en el mapa", "N"], ["Ver todo el mundo", "0"], ["Mover el mapa", "← ↑ → ↓"], ["Acercar / alejar", "+ / −"],
    ["Empezar un juego", "1 … 7"], ["Cambiar región (en Jugar)", "Q / E"], ["Responder", "1 … 4"], ["Siguiente pregunta", "Enter"], ["Volver o cerrar", "Esc"]];
  var instalar = null;
  addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); instalar = e; if (est.vista === "ajustes") pintarAjustes(); });
  function sinInternetListo() { return !!(navigator.serviceWorker && navigator.serviceWorker.controller); }
  function pintarAjustes() {
    var c = $("#aj-cuerpo"), tit = { menu: "Ajustes", fondo: "Fondo", atajos: "Atajos de teclado", datos: "De dónde salen los datos" }[est.aj];
    $("#aj-tit").textContent = tit; $("#aj-volver").hidden = est.aj === "menu"; // ess 8: Ajustes no lleva volver; sus subsecciones sí
    if (est.aj === "fondo") { FondoFare.pintar(c); return; }
    if (est.aj === "atajos") { c.innerHTML = '<div class="at-lista">' + ATAJOS.map(function (a) { return '<div class="at-fila"><b>' + a[0] + '</b><span class="at-tecla">' + a[1] + '</span></div>'; }).join("") + '</div>'; return; }
    if (est.aj === "datos") {
      c.innerHTML = '<div class="texto"><p><b>Países:</b> los 193 miembros de la ONU más el Vaticano y Palestina (observadores). Taiwán, Kosovo, el Sáhara Occidental y los territorios (Groenlandia, Puerto Rico…) se ven en gris.</p>' +
        '<p><b>Nombres, idiomas y capitales:</b> base de datos libre «world-countries» (licencia ODbL), revisada a mano: capitales en español, notas de los países con más de una capital, e idiomas oficiales corregidos donde la base traía idiomas regionales.</p>' +
        '<p><b>Mapa:</b> Natural Earth 1:50 millones (dominio público). <b>Banderas:</b> flag-icons (licencia MIT).</p>' +
        '<p>Algunos alfabetos (amhárico, dzongkha, tifinag…) se ven solo si el teléfono o el computador tienen la letra instalada.</p></div>';
      return;
    }
    var ops = [
      { k: "fondo", b: "Fondo", s: "El de Ars o uno animado" },
      { k: "ronda", b: "Preguntas por ronda: " + (est.ronda || "todas"), s: "Toca para cambiar (10, 20 o todas)" },
      { k: "nombres", b: "Nombres en el mapa: " + (est.nombres ? "sí" : "no"), s: "Al explorar el mapa" },
      { k: "atajos", b: "Atajos de teclado", s: "Todo se maneja sin mouse" },
      { k: "instalar", b: instalar ? "Instalar en este equipo" : "Instalar", s: instalar ? "Queda como app, con su ícono" : "Desde el menú del navegador: «Instalar» o «Agregar a la pantalla de inicio»" },
      { k: "datos", b: "De dónde salen los datos", s: "Fuentes y licencias" },
      { k: "borrar", b: est.borrar ? "¿Seguro? Toca otra vez" : "Borrar mi progreso", s: "Empezar de cero en todos los juegos", peligro: 1 }
    ];
    c.innerHTML = '<div class="aj-grupo"><div class="aj-lista">' + ops.map(function (o, i) { return '<button type="button" class="aj-op' + (o.peligro ? " peligro" : "") + '" data-aj="' + o.k + '"><b>' + o.b + '</b><small>' + o.s + '</small></button>'; }).join("") + '</div></div>' +
      '<div class="aj-grupo"><small>Sin internet</small><div class="texto"><div class="offline' + (sinInternetListo() ? " si" : "") + '"><i></i><span>' + (sinInternetListo() ? "Listo: el juego entero quedó guardado en este equipo y funciona sin internet." : "Guardando el juego en este equipo… ábrelo una vez más con internet para que quede listo.") + '</span></div></div></div>' +
      '<span class="aj-ver">Mundo ' + VERSION + '</span>';
    if (window.InteraccionFare && InteraccionFare.marcar) InteraccionFare.marcar();
  }
  $("#aj-cuerpo").addEventListener("click", function (e) {
    var b = e.target.closest("[data-aj]"); if (!b) return; var k = b.dataset.aj;
    if (k !== "borrar") est.borrar = false;
    if (k === "fondo" || k === "atajos" || k === "datos") { if (k === "fondo") FondoFare.abrir(); est.aj = k; pintarAjustes(); $("#ajustes").scrollTop = 0; try { history.pushState({ v: "ajustes" }, ""); } catch (x) {} return; }
    if (k === "ronda") { est.ronda = est.ronda === 10 ? 20 : est.ronda === 20 ? 0 : 10; guardar("ronda", est.ronda); }
    if (k === "nombres") { est.nombres = !est.nombres; guardar("nombres", est.nombres); $("#b-nombres").classList.toggle("on", est.nombres); }
    if (k === "instalar") { if (instalar) { instalar.prompt(); instalar = null; } else aviso("Abre el menú del navegador y elige «Instalar»"); }
    if (k === "borrar") { if (est.borrar) { prog = {}; guardar("prog", prog); est.borrar = false; aviso("Progreso borrado"); } else est.borrar = true; }
    pintarAjustes();
  });
  $("#aj-volver").onclick = function () { if (est.aj === "fondo") FondoFare.salir(true); est.aj = "menu"; pintarAjustes(); };

  /* ---------------- Teclado (100 %) ---------------- */
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key, enTexto = e.target && e.target.id === "q";
    if (enTexto) {
      if (k === "Escape") { buscar(false); e.preventDefault(); }
      else if (k === "ArrowDown" || k === "ArrowUp") { if (sugs.length) { sugSel = (sugSel + (k === "ArrowDown" ? 1 : -1) + sugs.length) % sugs.length; $$(".sug").forEach(function (s, i) { s.classList.toggle("sel", i === sugSel); }); } e.preventDefault(); }
      else if (k === "Enter" && sugs[sugSel]) { elegirSug(sugs[sugSel].c); e.preventDefault(); }
      return;
    }
    if (est.vista === "ajustes" && est.aj === "fondo") { var r = FondoFare.tecla(e); if (r) { e.preventDefault(); return; } }
    if (k === "Escape") {
      e.preventDefault();
      if (est.vista === "mapa") { if (!$("#ficha").hidden) cerrarFicha(); return; }
      if (est.vista === "ajustes" && est.aj !== "menu") { $("#aj-volver").click(); return; }
      if (est.vista === "partida" || est.vista === "fin") { ir("jugar"); return; }
      ir("mapa"); return;
    }
    if (est.vista === "partida" && partida) {
      if (/^[1-4]$/.test(k) && partida.ops && !partida.esperaMapa && !partida.respondida) { responderOp(+k - 1); e.preventDefault(); return; }
      if ((k === "Enter" || k === " ") && partida.respondida) { siguiente(); e.preventDefault(); return; }
    }
    if (est.vista === "fin" && k === "Enter") { $("#b-otra").click(); e.preventDefault(); return; }
    if (est.vista === "jugar") {
      if (/^[1-7]$/.test(k)) { empezar(MODOS[+k - 1].k); e.preventDefault(); return; }
      if (k === "q" || k === "e" || k === "Q" || k === "E") { var i = REGIONES.findIndex(function (r) { return r[0] === est.region; }); est.region = REGIONES[(i + (k.toLowerCase() === "e" ? 1 : -1) + REGIONES.length) % REGIONES.length][0]; guardar("region", est.region); pintarJugar(); return; }
    }
    var l = k.toLowerCase();
    if (l === "m") return ir("mapa");
    if (l === "j") return ir("jugar");
    if (l === "c") return ir("ajustes");
    if (est.vista === "mapa" || est.vista === "partida") {
      var paso = vb.w * .12;
      if (l === "b" && est.vista === "mapa") { e.preventDefault(); return buscar(true); }
      if (l === "n" && est.vista === "mapa") return $("#b-nombres").click();
      if (k === "0") return $("#b-encuadre").click();
      if (k === "+" || k === "=") { var rr = svg.getBoundingClientRect(); return zoomEn(rr.left + rr.width / 2, rr.top + rr.height / 2, 1.5); }
      if (k === "-" || k === "_") { var r3 = svg.getBoundingClientRect(); return zoomEn(r3.left + r3.width / 2, r3.top + r3.height / 2, 1 / 1.5); }
      var mv = { ArrowLeft: [-paso, 0], ArrowRight: [paso, 0], ArrowUp: [0, -paso], ArrowDown: [0, paso] }[k];
      if (mv) { e.preventDefault(); volarA({ x: vb.x + mv[0], y: vb.y + mv[1], w: vb.w }, 160); }
    }
  });

  /* ---------------- Inicio ---------------- */
  FondoFare.lista.unshift({ k: "ars", nombre: "Ars", ayuda: "Dos luces suaves, quietas" });
  try { if (!localStorage.getItem("mundo-fondo")) localStorage.setItem("mundo-fondo", "ars"); } catch (x) {}
  var osc = leer("osc", 0);
  function ponerOsc() { $("#oscuro").style.opacity = osc / 100; }
  FondoFare.iniciar({ alCambiar: function (k) { document.documentElement.dataset.fondo = k; }, capa: $("#fondo"), antes: $("#fondo .marca"), rgb: "95,212,240", logo: "img/logo-sombra.svg", clave: "mundo-fondo", oscuro: function () { return osc; }, ponerOscuro: function (n) { osc = n; guardar("osc", n); ponerOsc(); } });
  ponerOsc();
  InteraccionFare.iniciar({ rgb: "95,212,240", inclinar: ".bloque", ventanas: ".ficha", botones: ".btn,.ic,.modo button,.aj-op,.op,.sug" });
  if (window.FluidezFare) FluidezFare.iniciar({ rgb: "95,212,240",
    toque: ".barra,.ss-top,.bloque,.btn,.ic,.modo,.aj-op,.op", soloDedo: ".bloque", excluir: ".modo button",
    docks: [{ el: "#barra", items: "button", crece: .28, radio: 110, cursor: true }, { el: ".modo", items: "button", crece: .2, radio: 90, cursor: true }],
    estirar: [{ scroll: "#jugar", mover: function (q) { return q.querySelector("#modos"); } }, { scroll: ".seccion", mover: function (q) { return q.querySelector(".cuerpo"); } }],
    entrar: ".vista,.seccion,.pregunta", vidrio: ".btn,.ic,.modo,.barra,.ss-top,.pcab,.aj-op,.op", vidrioTexto: ".bloque" });
  $("#b-nombres").classList.toggle("on", est.nombres); svg.classList.toggle("sin-etq", !est.nombres);
  try { history.replaceState({ v: "mapa" }, ""); } catch (e) {}
  poner({ x: 0, y: 0, w: M.W }); requestAnimationFrame(function () { todoElMundo(0); });
  window.MundoApp = { ir: ir, empezar: empezar, abrirFicha: abrirFicha, est: est, partida: function () { return partida; }, responderMapa: responderMapa, responderOp: responderOp };

  // Sin internet: el service worker guarda todo el juego la primera vez
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("sw.js").then(function () {
      navigator.serviceWorker.addEventListener("controllerchange", function () { if (est.vista === "ajustes") pintarAjustes(); });
    }).catch(function () {});
  }
})();
