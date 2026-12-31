/* Fondo Fare (Juan, 19-dic): la sección «Fondo» de Stylo Vayet, igual en toda app Fare.
   5 fondos del sistema (Solo el logo, Aurora, Polvo, Ondas de luz, Rombos de ambiente) en el color de la marca + filtro de oscuridad.
   Uso: FondoFare.iniciar({ capa, antes, rgb: "75,227,106", clave: "fs-fondo", oscuro: () => n, ponerOscuro: n => {} })
        FondoFare.pintar(contenedor) · FondoFare.tecla(e) → true si la usó · FondoFare.salir(guardar) */
(function () {
  var FONDOS = [
    { k: "quieto", nombre: "Solo el logo", ayuda: "Sin animación" },
    { k: "aurora", nombre: "Aurora", ayuda: "Luces suaves que se mueven" },
    { k: "polvo", nombre: "Polvo de luz", ayuda: "Partículas que flotan" },
    { k: "ondas", nombre: "Ondas de luz", ayuda: "Brillo que gira despacio" },
    { k: "rombos", nombre: "Rombos de ambiente", ayuda: "Rombos sueltos que flotan" }
  ];
  var o, capa, lienzo, ctx, motas = [], animando = false, ult = 0, actual = "aurora", probando = null, sel = 0, enOsc = false, cont = null;
  function css(rgb) {
    var c = function (a) { return "rgba(" + rgb + "," + a + ")"; };
    var s = document.createElement("style");
    s.textContent =
      ".ff-capa{position:absolute;inset:0;pointer-events:none;overflow:hidden}" +
      ".ff-capa canvas,.ff-anim,.ff-rombos{position:absolute;inset:0;display:none}" +
      ".ff-capa[data-fondo=polvo] canvas,.ff-capa[data-fondo=aurora] .ff-anim,.ff-capa[data-fondo=ondas] .ff-anim,.ff-capa[data-fondo=rombos] .ff-rombos{display:block}" +
      ".ff-capa[data-fondo=aurora] .ff-anim::before,.ff-capa[data-fondo=aurora] .ff-anim::after{content:'';position:absolute;width:70vmax;height:70vmax;border-radius:50%;filter:blur(60px);opacity:.55}" +
      ".ff-capa[data-fondo=aurora] .ff-anim::before{left:-15vmax;top:-20vmax;background:radial-gradient(circle," + c(.33) + ",transparent 65%);animation:ff-a1 26s ease-in-out infinite alternate}" +
      ".ff-capa[data-fondo=aurora] .ff-anim::after{right:-20vmax;bottom:-25vmax;background:radial-gradient(circle," + c(.4) + ",transparent 65%);animation:ff-a2 32s ease-in-out infinite alternate}" +
      ".ff-capa[data-fondo=ondas] .ff-anim::before{content:'';position:absolute;left:50%;top:50%;width:180vmax;height:180vmax;translate:-50% -50%;filter:blur(50px);opacity:.6;background:conic-gradient(from 0deg,transparent 0 12%," + c(.17) + " 18%,transparent 26% 46%," + c(.13) + " 54%,transparent 62% 80%," + c(.12) + " 88%,transparent 96%);animation:ff-gira 70s linear infinite}" +
      ".ff-rombos i{position:absolute;border:1px solid " + c(.25) + ";background:linear-gradient(135deg," + c(.06) + ",transparent);rotate:45deg;animation:ff-flota 22s ease-in-out infinite alternate}" +
      "@keyframes ff-a1{to{translate:30vmax 18vmax}}@keyframes ff-a2{to{translate:-28vmax -14vmax}}@keyframes ff-gira{to{rotate:360deg}}@keyframes ff-flota{to{translate:30px -60px;rotate:135deg}}" +
      "@media (prefers-reduced-motion:reduce){.ff-capa *,.ff-capa *::before,.ff-capa *::after{animation:none!important}}" +
      ".ff-lista{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}" +
      ".ff-op{display:flex;flex-direction:column;align-items:flex-start;gap:4px;padding:12px;text-align:left;color:inherit;cursor:pointer;border:1px solid #ffffff26;background:linear-gradient(150deg,#ffffff12,#ffffff04);font:inherit;clip-path:polygon(12px 0,100% 0,100% calc(100% - 12px),calc(100% - 12px) 100%,0 100%,0 12px);transition:border-color .2s,background .2s}" +
      ".ff-op b{font-size:.9rem}.ff-op small{font-size:.74rem;opacity:.75}" +
      ".ff-op.sel{border-color:" + c(.8) + ";background:linear-gradient(150deg," + c(.16) + ",#ffffff06);box-shadow:inset 0 0 0 1px " + c(.4) + "}" +
      ".ff-op.actual small{color:rgb(" + rgb + ");opacity:1}" +
      ".ff-mini{display:block;width:100%;height:56px;margin-bottom:6px;border:1px solid #ffffff1a;background:#050505;position:relative;overflow:hidden}" +
      ".ff-mini[data-m=aurora]{background:radial-gradient(circle at 20% 20%," + c(.4) + ",transparent 60%),radial-gradient(circle at 85% 90%," + c(.45) + ",transparent 60%),#050505}" +
      ".ff-mini[data-m=polvo]{background:radial-gradient(" + c(.8) + " 1px,transparent 1.5px) 0 0/14px 14px,#050505}" +
      ".ff-mini[data-m=ondas]{background:conic-gradient(from 30deg at 50% 50%,transparent," + c(.35) + ",transparent 30%," + c(.25) + " 55%,transparent 75%),#050505}" +
      ".ff-mini[data-m=rombos]::before,.ff-mini[data-m=rombos]::after{content:'';position:absolute;width:14px;height:14px;border:1px solid " + c(.7) + ";rotate:45deg;left:18%;top:28%}" +
      ".ff-mini[data-m=rombos]::after{left:72%;top:46%;width:20px;height:20px}" +
      ".ff-mini i{position:absolute;left:50%;top:50%;width:34px;height:30px;translate:-50% -50%;background:" + c(.85) + ";-webkit-mask:var(--ff-logo) center/contain no-repeat;mask:var(--ff-logo) center/contain no-repeat}" +
      ".ff-caja-ancha{width:min(860px,100%)!important}" +
      ".ff-osc{display:grid;grid-template-columns:1fr minmax(120px,280px) auto;align-items:center;gap:16px;margin-top:14px;padding:14px 16px;border:1px solid #ffffff22;background:linear-gradient(150deg,#ffffff12,#ffffff04);clip-path:polygon(12px 0,100% 0,100% calc(100% - 12px),calc(100% - 12px) 100%,0 100%,0 12px)}" +
      ".ff-osc.sel{border-color:" + c(.8) + ";box-shadow:inset 0 0 0 1px " + c(.4) + "}" +
      ".ff-osc b{display:block;font-size:.95rem}.ff-osc small{display:block;font-size:.76rem;opacity:.75}" +
      ".ff-osc input{width:100%;accent-color:rgb(" + rgb + ")}.ff-osc output{font:600 .85rem ui-monospace,monospace;color:rgb(" + rgb + ")}";
    document.head.appendChild(s);
  }
  function medir() { lienzo.width = innerWidth; lienzo.height = innerHeight; }
  function polvo(t) {
    if (capa.dataset.fondo !== "polvo" || document.hidden) { animando = false; return; }
    requestAnimationFrame(polvo); if (t - ult < 33) return; ult = t;
    ctx.clearRect(0, 0, lienzo.width, lienzo.height);
    motas.forEach(function (m) {
      m.y -= m.v; m.x += Math.sin((t / 1000 + m.f) * .6) * .25; if (m.y < -5) { m.y = lienzo.height + 5; m.x = Math.random() * lienzo.width; }
      var a = .25 + .35 * (.5 + .5 * Math.sin(t / 700 + m.f * 5));
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 6.283); ctx.fillStyle = "rgba(" + o.rgb + "," + a.toFixed(2) + ")"; ctx.fill();
    });
  }
  function mostrar(k) {
    capa.dataset.fondo = k;
    if (o.alCambiar) o.alCambiar(k);
    if (k === "polvo" && ctx && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      medir(); if (!motas.length) for (var i = 0; i < 55; i++) motas.push({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: .6 + Math.random() * 1.8, v: .15 + Math.random() * .45, f: Math.random() * 10 });
      if (!animando) { animando = true; requestAnimationFrame(polvo); }
    }
  }
  function guardar(k) { actual = k; try { localStorage.setItem(o.clave, k); } catch (e) {} mostrar(k); if (o.alGuardar) o.alGuardar(k); }
  function pintar(c) {
    if (c) cont = c; if (!cont) return;
    var v = o.oscuro();
    cont.innerHTML = '<div class="ff-lista">' + FONDOS.map(function (f, i) {
      return '<button type="button" class="ff-op' + (!enOsc && i === sel ? " sel" : "") + (f.k === actual ? " actual" : "") + '" data-ff="' + i + '"><span class="ff-mini" data-m="' + f.k + '"><i></i></span><b>' + f.nombre + '</b><small>' + f.ayuda + (f.k === actual ? " · en uso" : "") + '</small></button>';
    }).join("") + '</div><label class="ff-osc' + (enOsc ? " sel" : "") + '"><div><b>Filtro de oscuridad</b><small>0 % sin filtro · 100 % fondo negro · ← → para ajustar</small></div><input type="range" min="0" max="100" step="5" value="' + v + '"><output>' + v + ' %</output></label>';
    cont.querySelector("input").oninput = function () { o.ponerOscuro(+this.value); cont.querySelector("output").textContent = this.value + " %"; };
  }
  function abrir() { probando = actual; sel = Math.max(0, FONDOS.findIndex(function (f) { return f.k === actual; })); enOsc = false; }
  function salir(guarda) { if (!guarda && probando) mostrar(probando); probando = null; }
  function tecla(e) {
    var k = e.key;
    if (enOsc) {
      if (k === "ArrowLeft" || k === "ArrowRight") { o.ponerOscuro(Math.max(0, Math.min(100, o.oscuro() + (k === "ArrowLeft" ? -5 : 5)))); pintar(); return true; }
      if (k === "ArrowUp") { enOsc = false; pintar(); return true; }
      if (k === "Enter") { guardar(FONDOS[sel].k); probando = actual; pintar(); return "listo"; }
      return false;
    }
    var n = FONDOS.length;
    if (k === "ArrowRight" || k === "ArrowLeft") { sel = (sel + (k === "ArrowRight" ? 1 : -1) + n) % n; mostrar(FONDOS[sel].k); pintar(); return true; }
    if (k === "ArrowDown") { enOsc = true; pintar(); return true; }
    if (k === "ArrowUp") return true;
    if (k === "Enter" || k === " ") { guardar(FONDOS[sel].k); probando = actual; pintar(); return "listo"; }
    return false;
  }
  window.FondoFare = {
    iniciar: function (opc) {
      o = opc; css(o.rgb); if (o.logo) document.documentElement.style.setProperty("--ff-logo", "url(" + o.logo + ")");
      capa = document.createElement("div"); capa.className = "ff-capa"; capa.setAttribute("aria-hidden", "true");
      capa.innerHTML = '<div class="ff-anim"></div><canvas></canvas><div class="ff-rombos"></div>';
      o.capa.insertBefore(capa, o.antes || o.capa.firstChild);
      var r = capa.querySelector(".ff-rombos");
      [[8, 18], [83, 12], [22, 72], [70, 64], [46, 30], [90, 82], [5, 52], [60, 90], [35, 8]].forEach(function (p, i) { var d = document.createElement("i"); var t = 26 + (i * 37) % 90; d.style.cssText = "left:" + p[0] + "%;top:" + p[1] + "%;width:" + t + "px;height:" + t + "px;animation-duration:" + (18 + (i * 7) % 16) + "s;animation-delay:-" + (i * 3) + "s"; r.appendChild(d); });
      lienzo = capa.querySelector("canvas"); ctx = lienzo.getContext && lienzo.getContext("2d");
      try { var g = localStorage.getItem(o.clave); if (FONDOS.some(function (f) { return f.k === g; })) actual = g; } catch (e) {}
      mostrar(actual);
      addEventListener("resize", function () { if (capa.dataset.fondo === "polvo") medir(); });
      document.addEventListener("visibilitychange", function () { if (!document.hidden && capa.dataset.fondo === "polvo") mostrar("polvo"); });
      cont = null;
      document.addEventListener("click", function (e) { if (!cont || !cont.isConnected) return; var b = e.target.closest("[data-ff]"); if (b && cont.contains(b)) { sel = +b.dataset.ff; enOsc = false; guardar(FONDOS[sel].k); probando = actual; pintar(); } });
    },
    pintar: pintar, abrir: abrir, salir: salir, tecla: tecla, lista: FONDOS,
    poner: function (k) { if (FONDOS.some(function (f) { return f.k === k; })) { actual = k; try { localStorage.setItem(o.clave, k); } catch (e) {} if (!probando) mostrar(k); if (cont && cont.isConnected) pintar(); } } // llega de la nube
  };
})();
