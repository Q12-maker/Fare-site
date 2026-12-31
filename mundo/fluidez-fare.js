/* Fluidez Fare (Kit, 28-dic, «af»): lo que hace cómoda a Audio Fare, para todas las webs y Administraciones Fare.
   Copia maestra: una sola pieza, la misma en cada plataforma (no editar las copias a mano: cambiar aquí y copiar).
   1) Toque directo (direct manipulation): bloques, botones, columnas y ventanas siguen al dedo o al cursor desde el primer
      toque, sin esperar, con una luz donde está el dedo; al soltar vuelven con un rebote corto (resorte, ~0,35 s).
   2) Dock que crece (dock magnification): los botones de la barra crecen cerca del dedo o del cursor. Con el dedo se puede
      deslizar por la barra y al soltar se elige el botón que quedó debajo.
   3) Estirón (stretch overscroll): al llegar al principio o al final y seguir empujando, el contenido se estira como goma,
      con luz en el borde, y al soltar vuelve con rebote. Dedo, rueda y panel táctil.
   4) Entrada con desenfoque (blur crossfade): lo que aparece (ventanas, vistas) entra desde un desenfoque en 0,26 s.
      FluidezFare.cambiar(el, fn) hace el cambio completo: sale en desenfoque (0,12 s), cambia y entra (0,22 s).
   5) Refracción (refraction, la deformación líquida de los videos de Kit): el vidrio deforma lo que pasa por detrás, como el
      de Audio Fare (filtro SVG feTurbulence + feDisplacementMap, escala 34, con blur 2 px): en barras, bloques, botones y columnas.
      Solo se ve en Chrome, Edge y Android (Chromium); en iPhone, Safari y Firefox queda el vidrio esmerilado de siempre.
   7) Cambio de zona con desvanecido: al saltar de zona desde la barra, sale con desenfoque y entra la nueva (Kit, 28-dic).
      En webs de diapositivas, en cambio, solo RECORRE hasta la elegida, sin desenfoque (modo 'recorrido'; Kit lo pidió así el 28-dic).
   Tiempos (Kit, 28-dic): toda respuesta a un toque entre 0,1 y 0,4 s.
   Uso: FluidezFare.iniciar({ rgb: '255,255,255', toque: '.btn,.bloque', soloDedo: '.bloque' (con el cursor lo mueve otra pieza), excluir: '.dock button',
          docks: [{ el: '#dock', items: 'button', prop: '--s', crece: .7, radio: 130, cursor: false }],
          estirar: [{ scroll: window, mover: function () { return document.querySelector('main'); } }],
          entrar: '.ventana', vidrio: '.dock::before', vidrioTexto: '.tarjeta' }) */
(function () {
  'use strict';
  if (window.FluidezFare) return;
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var o = { rgb: '255,255,255' };
  var chromium = false;
  try { chromium = !!(navigator.userAgentData && navigator.userAgentData.brands.some(function (b) { return /Chromium/.test(b.brand); })); } catch (_) {}

  function estilo(txt) { var s = document.createElement('style'); s.textContent = txt; document.head.appendChild(s); }
  function luzRgb(a) { return 'rgba(' + o.rgb + ',' + a + ')'; }

  /* Vibración corta (haptic feedback). En iPhone el navegador no lo permite: ahí no vibra. */
  function vibrar(ms) { if (o.vibrar === false) return; try { if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(ms); } catch (_) {} }
  /* Último toque o clic: de ahí sale la ventana que se abra enseguida (elemento compartido). */
  var ultimo = null;
  document.addEventListener('pointerup', function (e) {
    var n = e.target && e.target.closest ? e.target.closest(o.origen || 'button,a,[role=button],.bloque,.col,.tarjeta,.paq,img,figure') : null;
    if (n) ultimo = { r: n.getBoundingClientRect(), t: performance.now() };
  }, { passive: true, capture: true });

  /* ---------------- 1) Toque directo ---------------- */
  var activa = null;
  function corriendoFinita(el) {
    if (!el.getAnimations) return false;
    return el.getAnimations().some(function (a) { var t = a.effect && a.effect.getTiming ? a.effect.getTiming() : {}; return a.playState === 'running' && t.iterations !== Infinity && a.effect && a.effect.target === el && /transform|rotate|scale|translate/.test(JSON.stringify(a.effect.getKeyframes ? a.effect.getKeyframes() : [])); });
  }
  function empezar(el) {
    var v = el.__ff;
    if (!v) v = el.__ff = { el: el, cx: 0, cy: 0, vx: 0, vy: 0, p: 0 };
    if (!v.corre) {
      if (corriendoFinita(el)) return null; // está entrando o moviéndose: no se toca
      v.pausa = el.getAnimations ? el.getAnimations().filter(function (a) { var t = a.effect && a.effect.getTiming ? a.effect.getTiming() : {}; return a.playState === 'running' && t.iterations === Infinity && a.effect && a.effect.target === el; }) : [];
      v.pausa.forEach(function (a) { a.pause(); });
      var t = getComputedStyle(el).transform; v.base = t && t !== 'none' ? t + ' ' : '';
      v.trans = el.style.getPropertyValue('transition'); v.transP = el.style.getPropertyPriority('transition');
      var tr = getComputedStyle(el).transitionProperty || '';
      // la inclinación va sin transición (sigue al dedo al instante); lo demás (colores) conserva la suya
      el.style.setProperty('transition-property', tr.split(',').map(function (x) { return x.trim(); }).filter(function (x) { return x !== 'transform' && x !== 'all'; }).join(',') || 'none', 'important');
      v.cx = v.cy = v.vx = v.vy = 0; v.p = 0;
      var r = el.getBoundingClientRect(); v.max = Math.min(22, Math.max(4, 4000 / (r.width + r.height))); // como Audio Fare: tarjeta 22°, barra ~12°, columna larga ~4°
      v.vidrio = /url\(/.test(getComputedStyle(el).backdropFilter + getComputedStyle(el, '::before').backdropFilter);
      v.plano = Math.min(.3, 24 / Math.max(80, r.width) * 1.5); // en barras largas basta un giro pequeño
      if (!v.luz || v.luz.parentNode !== el) {
        var pos = getComputedStyle(el).position;
        if (pos === 'static' && !el.querySelector(':scope > [style*="absolute"]')) { el.style.position = 'relative'; pos = 'relative'; }
        if (pos !== 'static') { v.luz = document.createElement('span'); v.luz.className = 'ff-luz'; v.luz.setAttribute('aria-hidden', 'true'); el.appendChild(v.luz);
          // el brillo lleva el mismo recorte de la pieza (en las barras el marco va en ::before): si no, se ve un cuadro en las puntas
          var corte = getComputedStyle(el).clipPath; if (!corte || corte === 'none') {
            corte = getComputedStyle(el, '::before').clipPath;
            if (corte && corte !== 'none') v.luz.classList.add('ff-luz-plana'); // con el vidrio en ::before, una mezcla (blend) encima apagaría la refracción
          }
          if ((o.docks || []).some(function (d) { return typeof d.el === 'string' && el.matches(d.el); })) v.luz.classList.add('ff-luz-plana'); // en las barras el brillo va detrás de los íconos: no los lava
          if (corte && corte !== 'none') v.luz.style.clipPath = corte; }
      }
    }
    v.volver = false; v.desde = performance.now(); clearTimeout(v.fin);
    return v;
  }
  function apuntar(v, x, y) {
    var r = v.el.getBoundingClientRect(); if (!r.width) return;
    var px = Math.max(0, Math.min(1, (x - r.left) / r.width)), py = Math.max(0, Math.min(1, (y - r.top) / r.height));
    v.tx = (.5 - py) * v.max; v.ty = (px - .5) * v.max * 1.15;
    if (v.luz) { v.luz.style.setProperty('--x', (px * 100).toFixed(1) + '%'); v.luz.style.setProperty('--y', (py * 100).toFixed(1) + '%'); v.luz.classList.add('on'); }
    if (!v.corre) { v.corre = true; v.t = performance.now(); requestAnimationFrame(function paso(t) { cuadro(v, t, paso); }); }
  }
  function cuadro(v, t, paso) {
    var dt = Math.max(1, Math.min(40, t - v.t)) / 1000; v.t = t;
    if (!v.el.isConnected) { v.corre = false; return; }
    if (!v.volver) {
      var k = 1 - Math.exp(-dt / .09); v.cx += (v.tx - v.cx) * k; v.cy += (v.ty - v.cy) * k; v.vx = v.vy = 0; // sigue al dedo con un poco de peso (~0,2 s), como la barra de Audio Fare
      v.p += ((v.prensa ? 1 : 0) - v.p) * (1 - Math.exp(-dt / .09)); v.vp = 0;
    } else { // resorte (spring) con un rebote pequeño: la inclinación y el aplastado vuelven pasándose un poco
      var K = 140, C = 20; // vuelve en ~0,4 s pasándose un poco
      v.vx += (-K * v.cx - C * v.vx) * dt; v.vy += (-K * v.cy - C * v.vy) * dt; v.cx += v.vx * dt; v.cy += v.vy * dt;
      // el aplastado rebota más, como cubic-bezier(.3,1.6,.5,1) de Audio Fare
      v.vp = (v.vp || 0) + (-220 * v.p - 12 * (v.vp || 0)) * dt; v.p += v.vp * dt;
      if (Math.abs(v.cx) + Math.abs(v.cy) < .04 && Math.abs(v.vx) + Math.abs(v.vy) < .4 && Math.abs(v.p) < .01 && Math.abs(v.vp) < .05) {
        v.corre = false; v.el.style.removeProperty('transform'); v.el.style.removeProperty('transition-property');
        if (v.trans) v.el.style.setProperty('transition', v.trans, v.transP);
        (v.pausa || []).forEach(function (a) { try { a.play(); } catch (_) {} });
        return;
      }
    }
    // aplastar al oprimir (squash and stretch): se ensancha y se baja un poco, como vidrio blando
    var sx = 1 + .04 * v.p, sy = 1 - .04 * v.p; // 1,04 × 0,96 = Audio Fare
    // Chrome apaga la refracción en pantallas densas si la pieza se inclina con perspectiva: las de vidrio que refracta se inclinan en plano
    var giro = v.vidrio ? 'translate(' + (v.cy * .35).toFixed(2) + 'px,' + (-v.cx * .35).toFixed(2) + 'px) skew(' + (-v.cx * .3).toFixed(3) + 'deg,' + (v.cy * v.plano).toFixed(3) + 'deg)'
      : 'perspective(800px) rotateX(' + v.cx.toFixed(2) + 'deg) rotateY(' + v.cy.toFixed(2) + 'deg)';
    v.el.style.setProperty('transform', v.base + giro + ' scale(' + sx.toFixed(4) + ',' + sy.toFixed(4) + ')', 'important');
    requestAnimationFrame(paso);
  }
  function soltar(ya) {
    var v = activa; if (!v) return; activa = null; v.prensa = false;
    v.fin = setTimeout(function () { v.volver = true; if (v.luz) v.luz.classList.remove('on'); }, ya ? 0 : Math.max(0, 220 - (performance.now() - v.desde))); // un toque corto también alcanza a verse
  }
  function objetivo(n) {
    if (!o.toque || !n || !n.closest) return null;
    var el = n.closest(o.toque); if (!el) return null;
    if (o.excluir && el.matches(o.excluir)) return null;
    if (el.closest('[data-ff-quieto]')) return null;
    return el;
  }
  function ir(el, x, y) {
    if (activa && activa.el !== el) soltar(true);
    if (!el) return;
    var v = activa || empezar(el); if (!v) return; activa = v; apuntar(v, x, y);
  }
  function iniciarToque() {
    // brillo (glare) igual al de Audio Fare: luz blanca suave que se mezcla con lo de abajo, centrada en el dedo
    estilo('.ff-luz{position:absolute;inset:0;z-index:3;pointer-events:none;opacity:0;border-radius:inherit;corner-shape:inherit;transition:opacity .25s;mix-blend-mode:soft-light;' +
      'background:radial-gradient(circle at var(--x,50%) var(--y,50%),rgba(255,255,255,.85),rgba(255,255,255,0) 58%)}.ff-luz.on{opacity:1}' +
      // sobre vidrio oscuro el soft-light casi no se ve: un segundo brillo más pequeño se suma con screen
      '.ff-luz::after{content:"";position:absolute;inset:0;border-radius:inherit;corner-shape:inherit;mix-blend-mode:screen;background:radial-gradient(circle at var(--x,50%) var(--y,50%),' + luzRgb(.28) + ',' + luzRgb(0) + ' 45%)}' +
      '.ff-luz-plana,.ff-luz-plana::after{mix-blend-mode:normal}.ff-luz-plana{z-index:-1;background:radial-gradient(circle at var(--x,50%) var(--y,50%),rgba(255,255,255,.34),rgba(255,255,255,0) 58%)}');
    var y0 = 0, top0 = 0;
    document.addEventListener('touchstart', function (e) {
      if (e.touches.length > 1) { soltar(true); return; }
      var t = e.touches[0], el = objetivo(e.target); ir(el, t.clientX, t.clientY);
      if (activa) { activa.prensa = true; y0 = t.clientY; top0 = el.getBoundingClientRect().top; vibrar(6); }
    }, { passive: true, capture: true });
    document.addEventListener('touchmove', function (e) {
      if (!activa) return; var t = e.touches[0];
      // si lo que se mueve es la página (deslizar), no es manipulación: se suelta
      if (Math.abs(activa.el.getBoundingClientRect().top - top0) > 8) { soltar(true); return; }
      apuntar(activa, t.clientX, t.clientY);
    }, { passive: true, capture: true });
    ['touchend', 'touchcancel'].forEach(function (ev) { document.addEventListener(ev, function () { soltar(); }, { passive: true, capture: true }); });
    if (o.soloDedo !== true) {
      document.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return; var el = objetivo(e.target);
        if (el && typeof o.soloDedo === 'string' && el.matches(o.soloDedo)) el = null; // eso ya lo mueve otra pieza con el cursor
        ir(el, e.clientX, e.clientY);
      }, { passive: true, capture: true });
      document.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' && activa) activa.prensa = true; }, { passive: true, capture: true });
      document.addEventListener('pointerup', function (e) { if (e.pointerType === 'mouse' && activa) activa.prensa = false; }, { passive: true, capture: true });
      document.documentElement.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') soltar(true); });
    }
  }

  /* ---------------- 2) Dock que crece ---------------- */
  function dock(d) {
    // d.el: un elemento o un selector (con selector vale para cada barra que lo cumpla, también las que se pintan después)
    var porSel = typeof d.el === 'string', fijo = porSel ? null : d.el; if (!porSel && !fijo) return;
    var crece = d.crece || .6, radio = d.radio || 120, vert = !!d.vertical, xy = d.eje === 'xy', sel = d.items || 'button,a', el = fijo, eligeAlSoltar = d.eligeAlSoltar !== false && !xy;
    function barra(n) { return porSel ? (n && n.closest ? n.closest(d.el) : null) : (fijo.contains(n) ? fijo : null); }
    function lista(b) { return b ? [].slice.call(b.querySelectorAll(sel)) : []; }
    function poner(b, s) {
      if (d.prop) b.style.setProperty(d.prop, s.toFixed(3));
      else b.style.scale = s === 1 ? '' : s.toFixed(3);
    }
    var bajo = null, quita = 0;
    // d.alSenalar(boton | null): cuál quedó bajo el dedo, para sacar su nombre; se va solo un momento después de soltar
    function senalar(b, espera) { if (!d.alSenalar) return; clearTimeout(quita); if (espera) quita = setTimeout(function () { d.alSenalar(null); }, espera); else d.alSenalar(b); }
    function crecer(x, y, dedo) {
      if (dedo) { var h = document.elementFromPoint(x, y); h = h && h.closest ? h.closest(sel) : null; if (h && h !== bajo && el && el.contains(h)) { if (bajo) vibrar(4); bajo = h; senalar(h); } }
      lista(el).forEach(function (b) {
        var r = b.getBoundingClientRect(); if (!r.width) return;
        var cx = r.left + r.width / 2, cy = r.top + r.height / 2, dd = xy ? Math.hypot(x - cx, y - cy) : vert ? Math.abs(y - cy) : Math.abs(x - cx);
        poner(b, 1 + crece * Math.max(0, 1 - dd / radio));
      });
    }
    function bajar(b) { lista(b || el).forEach(function (x) { poner(x, 1); }); }
    var marca = 'ff-dock' + Math.random().toString(36).slice(2, 7);
    if (!d.prop) estilo('.' + marca + ' :is(' + sel + '){transition:scale .14s ease-out}');
    function preparar(b) { if (b && !b.classList.contains(marca)) { b.classList.add(marca); if (!xy) b.style.touchAction = vert ? 'pan-x' : 'pan-y'; } }
    if (fijo) preparar(fijo);
    var x0 = 0, y0 = 0, lx = 0, ly = 0, movio = false, dentro = false, donde = porSel ? document : fijo;
    donde.addEventListener('touchstart', function (e) {
      var b = barra(e.target); if (!b) return; el = b; preparar(b);
      var t = e.touches[0]; x0 = lx = t.clientX; y0 = ly = t.clientY; movio = false; dentro = true; bajo = null; crecer(lx, ly, true);
    }, { passive: true });
    donde.addEventListener('touchmove', function (e) {
      if (!dentro) return; var t = e.touches[0]; lx = t.clientX; ly = t.clientY;
      if (Math.abs((vert ? ly - y0 : lx - x0)) > 10) movio = true;
      if (movio && eligeAlSoltar && e.cancelable) e.preventDefault(); // deslizando por la barra: la página no se mueve
      crecer(lx, ly, true);
    }, { passive: false });
    donde.addEventListener('touchend', function (e) {
      if (!dentro) return; dentro = false; bajar(); senalar(null, 1400);
      if (movio && eligeAlSoltar) { // deslizar y soltar: se elige el botón que quedó bajo el dedo
        if (e.cancelable) e.preventDefault();
        var b = document.elementFromPoint(lx, ly); b = b && b.closest ? b.closest(sel) : null;
        if (b && el && el.contains(b)) b.click();
      }
    }, { passive: false });
    donde.addEventListener('touchcancel', function () { if (dentro) { dentro = false; bajar(); senalar(null, 1); } }, { passive: true });
    if (d.cursor) {
      var sobre = null;
      donde.addEventListener('mousemove', function (e) {
        var b = barra(e.target);
        if (sobre && sobre !== b) bajar(sobre);
        sobre = b; if (b) { el = b; crecer(e.clientX, e.clientY); }
      }, { passive: true });
      donde.addEventListener('mouseleave', function () { if (sobre) bajar(sobre); sobre = null; });
    }
  }

  /* ---------------- 3) Estirón ---------------- */
  var luces = null;
  function lucesBorde() {
    if (luces) return luces;
    estilo('.ff-estira-luz{position:fixed;left:0;right:0;height:120px;z-index:2147483000;pointer-events:none;opacity:0}' +
      '.ff-estira-luz.arriba{top:0;background:radial-gradient(60% 100% at 50% 0%,' + luzRgb(.38) + ',' + luzRgb(.12) + ' 45%,transparent 75%)}' +
      '.ff-estira-luz.abajo{bottom:0;background:radial-gradient(60% 100% at 50% 100%,' + luzRgb(.38) + ',' + luzRgb(.12) + ' 45%,transparent 75%)}');
    var a = document.createElement('div'), b = document.createElement('div');
    a.className = 'ff-estira-luz arriba'; b.className = 'ff-estira-luz abajo';
    document.body.appendChild(a); document.body.appendChild(b); luces = { arriba: a, abajo: b }; return luces;
  }
  function estirar(c) {
    // c.scroll: window, un elemento, o un selector (se busca en cada gesto: sirve para paneles que se crean después)
    var win = c.scroll === window || !c.scroll, perezoso = typeof c.scroll === 'string', fijo = (!win && !perezoso) ? c.scroll : null;
    var sc = fijo, Y = c.eje !== 'x', tiro = 0, ultimo = null, wt = 0, el = null;
    var L = c.luz === false ? null : lucesBorde();
    function caja() { return win ? (document.scrollingElement || document.documentElement) : sc; }
    function alInicio() { var s = caja(); return (Y ? s.scrollTop : s.scrollLeft) <= 0; }
    function alFinal() { var s = caja(), h = win ? innerHeight : s.clientHeight, w = win ? innerWidth : s.clientWidth; return Y ? s.scrollTop + h >= s.scrollHeight - 1 : s.scrollLeft + w >= s.scrollWidth - 1; }
    function tam() { return (Y ? (win ? innerHeight : sc.clientHeight) : (win ? innerWidth : sc.clientWidth)) || 1; }
    function blanco() { var m = typeof c.mover === 'function' ? c.mover(sc) : (typeof c.mover === 'string' ? document.querySelector(c.mover) : c.mover); return m || (win ? null : sc); }
    function pintar() {
      if (!el) { el = blanco(); if (!el) return; }
      var k = 1 + Math.min(.16, Math.abs(tiro) / tam() * .45);
      el.style.transformOrigin = tiro > 0 ? (Y ? '50% 0' : '0 50%') : (Y ? '50% 100%' : '100% 50%');
      el.style.setProperty('transform', (Y ? 'scaleY(' : 'scaleX(') + k.toFixed(4) + ')', 'important');
      if (L) { L.arriba.style.opacity = tiro > 0 ? Math.min(1, tiro / 140).toFixed(3) : 0; L.abajo.style.opacity = tiro < 0 ? Math.min(1, -tiro / 140).toFixed(3) : 0; }
    }
    function suelta() {
      ultimo = null; if (!tiro || !el) { tiro = 0; return; }
      var e = el, desde = e.style.transform; tiro = 0; el = null;
      e.style.removeProperty('transform');
      if (e.animate) e.animate([{ transform: desde }, { transform: Y ? 'scaleY(1)' : 'scaleX(1)' }], { duration: 420, easing: 'cubic-bezier(.18,.9,.3,1.18)' })
        .onfinish = function () { if (!tiro) e.style.transformOrigin = ''; };
      if (L) [L.arriba, L.abajo].forEach(function (l) { if (l.animate) l.animate([{ opacity: l.style.opacity || 0 }, { opacity: 0 }], { duration: 380, easing: 'ease-out' }); l.style.opacity = 0; });
    }
    var dondeEsc = (win || perezoso) ? window : fijo;
    if (!dondeEsc) return;
    function tomar(e) { // ¿este gesto es de esta caja?
      if (win) return true;
      if (perezoso) { sc = e.target && e.target.closest ? e.target.closest(c.scroll) : null; return !!sc; }
      return fijo.contains(e.target);
    }
    function libre(e) { // no estirar si el dedo está en algo que se desliza por dentro (otra lista, un carrusel, un mapa)
      var n = e.target;
      while (n && n !== sc && n !== document.body && n.nodeType === 1) {
        if (c.ignorar && n.matches && n.matches(c.ignorar)) return false;
        var cs = getComputedStyle(n), ov = Y ? cs.overflowY : cs.overflowX;
        if ((ov === 'auto' || ov === 'scroll') && (Y ? n.scrollHeight > n.clientHeight + 1 : n.scrollWidth > n.clientWidth + 1)) return false;
        n = n.parentNode;
      }
      return true;
    }
    var pos = function (t) { return Y ? t.clientY : t.clientX; };
    dondeEsc.addEventListener('touchstart', function (e) { ultimo = e.touches.length === 1 && !tiro && tomar(e) && libre(e) ? pos(e.touches[0]) : null; if (ultimo == null && !tiro) return; }, { passive: true });
    dondeEsc.addEventListener('touchmove', function (e) {
      if (ultimo == null || e.touches.length > 1 || !caja()) return;
      var p = pos(e.touches[0]), d = p - ultimo; ultimo = p;
      if (tiro) { var antes = tiro; tiro += d * .6 * (1 - Math.min(.7, Math.abs(tiro) / 400)); if (antes * tiro <= 0) { tiro = 0; if (el) { el.style.removeProperty('transform'); el = null; } return; } pintar(); return; }
      if ((d > 0 && alInicio()) || (d < 0 && alFinal())) { tiro = d * .6; pintar(); }
    }, { passive: true });
    dondeEsc.addEventListener('touchend', suelta, { passive: true });
    dondeEsc.addEventListener('touchcancel', suelta, { passive: true });
    dondeEsc.addEventListener('wheel', function (e) {
      if (!tiro && (!tomar(e) || !libre(e))) return;
      var d = -(Y ? e.deltaY : (e.deltaX || 0)); if (!d || !caja()) return;
      if ((d > 0 && alInicio()) || (d < 0 && alFinal())) { tiro = Math.max(-220, Math.min(220, tiro + d * .4)); pintar(); clearTimeout(wt); wt = setTimeout(suelta, 140); }
    }, { passive: true });
  }

  /* ---------------- 4) Entrada con desenfoque ---------------- */
  var visto = new WeakMap(), pendiente = false;
  function visible(el) {
    if (el.hidden || !el.getClientRects().length) return false;
    var cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none';
  }
  function entra(el, ms) {
    if (quieto || !el.animate) return;
    // Elemento compartido (shared element transition): si se acaba de tocar algo, la ventana nace de ahí y crece a su lugar
    if (ultimo && performance.now() - ultimo.t < 700 && (!o.compartir || el.matches(o.compartir))) {
      var a = ultimo.r, b = el.getBoundingClientRect(); ultimo = null;
      if (b.width > 0 && a.width > 0) {
        el.animate([{ transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(' + (a.width / b.width).toFixed(4) + ',' + (a.height / b.height).toFixed(4) + ')', transformOrigin: '0 0', opacity: .35, filter: 'blur(4px)' },
          { transform: 'none', transformOrigin: '0 0', opacity: 1, filter: 'blur(0px)' }], { duration: 380, easing: 'cubic-bezier(.2,.9,.25,1.08)' });
        return;
      }
    }
    var g = el.getBoundingClientRect(), pantalla = g.width >= innerWidth * .9 && g.height >= innerHeight * .9;
    el.animate([{ opacity: 0, filter: 'blur(8px)' }, { opacity: 1, filter: 'blur(0px)' }], { duration: ms || (pantalla ? 380 : 260), easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  function revisar() {
    pendiente = false; if (!o.entrar) return;
    document.querySelectorAll(o.entrar).forEach(function (el) {
      if (el.closest('.ff-copia')) return;
      var v = visible(el), antes = visto.get(el);
      if (v && antes === false) entra(el);
      visto.set(el, v);
    });
  }
  function iniciarEntrar() {
    revisar();
    new MutationObserver(function () { if (!pendiente) { pendiente = true; requestAnimationFrame(revisar); } })
      .observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden', 'open'] });
    // lo que se agrega nuevo y ya visible también entra
    new MutationObserver(function (ms) {
      ms.forEach(function (m) { m.addedNodes.forEach(function (n) {
        if (n.nodeType !== 1 || !n.matches) return;
        var todos = n.matches(o.entrar) ? [n] : []; [].push.apply(todos, n.querySelectorAll(o.entrar));
        todos.forEach(function (x) { if (visto.has(x) || x.closest('.ff-copia')) return; visto.set(x, true); requestAnimationFrame(function () { if (visible(x)) entra(x); }); });
      }); });
    }).observe(document.documentElement, { subtree: true, childList: true });
  }
  // Salida con desenfoque: lo que se va (ventana, visor, panel) no desaparece de golpe, sale desvaneciéndose (Kit, 28-dic)
  function sale(el, fn, ms) {
    if (quieto || !el || !el.animate || !el.isConnected) { if (fn) fn(); return; }
    el.style.pointerEvents = 'none';
    el.animate([{ opacity: 1, filter: 'blur(0px)' }, { opacity: 0, filter: 'blur(8px)' }], { duration: ms || 220, easing: 'ease-in', fill: 'forwards' })
      .onfinish = function () { if (fn) fn(); };
  }
  // Si una pieza fija (ventana, visor, panel) se quita de golpe, queda una copia que sale con desenfoque
  function iniciarSalir() {
    new MutationObserver(function (ms) {
      if (quieto) return;
      ms.forEach(function (m) { m.removedNodes.forEach(function (n) {
        if (n.nodeType !== 1 || !n.matches || n.__ffSale || !m.target.isConnected) return;
        if (!(n.matches(o.salir) || n.querySelector(o.salir))) return;
        if (n.matches('.ff-copia') || n.getAttribute('aria-hidden') === 'true') return;
        var c = n.cloneNode(true); c.__ffSale = true; c.classList.add('ff-copia'); c.setAttribute('aria-hidden', 'true'); c.removeAttribute('id');
        c.querySelectorAll('[id]').forEach(function (x) { x.removeAttribute('id'); });
        c.querySelectorAll('video').forEach(function (x) { x.removeAttribute('autoplay'); });
        c.style.pointerEvents = 'none';
        m.target.insertBefore(c, m.nextSibling && m.nextSibling.parentNode === m.target ? m.nextSibling : null);
        var cs = getComputedStyle(c);
        if ((cs.position !== 'fixed' && cs.position !== 'absolute') || cs.display === 'none' || +cs.opacity < .05) { c.remove(); return; }
        if (n.scrollTop) c.scrollTop = n.scrollTop;
        sale(c, function () { c.remove(); }, 240);
      }); });
    }).observe(document.body, { subtree: true, childList: true });
  }
  function cambiar(el, fn) {
    if (quieto || !el || !el.animate) { fn(); return; }
    el.animate([{ opacity: 1, filter: 'blur(0px)' }, { opacity: 0, filter: 'blur(8px)' }], { duration: 120, easing: 'ease-in' }).onfinish = function () {
      fn(); el.animate([{ opacity: 0, filter: 'blur(8px)' }, { opacity: 1, filter: 'blur(0px)' }], { duration: 220, easing: 'ease-out' });
    };
  }

  /* ---------------- 6) Elegir deslizando (swipe to select) ----------------
     Donde se eligen varias cosas: se oprime una y, sin soltar, se pasa el dedo o el cursor por las demás; todas quedan
     igual que la primera (elegidas o no). Con el dedo hay que mantener 0,25 s antes de deslizar, para no estorbar el
     desplazamiento normal. c = { caja, item, elegido: function (el) → bool, poner: function (el, si) } (por defecto: clic). */
  function elegirDeslizando(c) {
    var caja = typeof c.caja === 'string' ? document.querySelector(c.caja) : c.caja; if (!caja) return;
    var modo = null, primero = null, pasados = [], espera = 0, x0 = 0, y0 = 0, listo = false, pid = null, quietoClic = 0;
    var es = c.elegido || function (el) { return el.classList.contains('sel') || el.classList.contains('elegida') || el.getAttribute('aria-pressed') === 'true' || el.getAttribute('aria-checked') === 'true'; };
    var pon = c.poner || function (el, si) { if (es(el) !== si) el.click(); };
    function clave(el) { return c.clave ? c.clave(el) : el; } // si la lista se vuelve a pintar, la clave reconoce el mismo elemento
    function item(n) { var it = n && n.closest ? n.closest(c.item) : null; return it && caja.contains(it) ? it : null; }
    function pasar(x, y) {
      var it = item(document.elementFromPoint(x, y)); if (!it) return; var k = clave(it); if (pasados.indexOf(k) >= 0) return;
      pasados.push(k); pon(it, modo); vibrar(5);
    }
    function arrancar(it, x, y) { listo = true; pasados = [clave(it)]; modo = !es(it); pon(it, modo); vibrar(8); quietoClic = performance.now(); }
    caja.addEventListener('pointerdown', function (e) {
      if (e.button > 0 || (c.activo && !c.activo())) return; var it = item(e.target); if (!it) return;
      x0 = e.clientX; y0 = e.clientY; listo = false; pid = e.pointerId; clearTimeout(espera);
      if (e.pointerType === 'mouse') { pasados = [it]; primero = it; modo = null; } else espera = setTimeout(function () { arrancar(it, x0, y0); }, 250);
    });
    caja.addEventListener('pointermove', function (e) {
      if (e.pointerId !== pid) return;
      if (e.pointerType === 'mouse') {
        if (!(e.buttons & 1)) return;
        if (!listo && Math.hypot(e.clientX - x0, e.clientY - y0) > 8) arrancar(primero, x0, y0);
        if (listo) pasar(e.clientX, e.clientY);
      } else if (!listo && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) clearTimeout(espera);
    });
    caja.addEventListener('touchmove', function (e) { if (!listo) return; if (e.cancelable) e.preventDefault(); var t = e.touches[0]; pasar(t.clientX, t.clientY); }, { passive: false });
    function fin() { clearTimeout(espera); pid = null; if (listo) { listo = false; quietoClic = performance.now(); } }
    ['pointerup', 'pointercancel', 'touchend', 'touchcancel'].forEach(function (ev) { caja.addEventListener(ev, fin, { passive: true }); });
    // el clic que llega al soltar ya se aplicó deslizando: no se repite
    caja.addEventListener('click', function (e) { if (performance.now() - quietoClic < 350 && item(e.target) && e.isTrusted) { e.stopPropagation(); e.preventDefault(); } }, true);
    caja.addEventListener('contextmenu', function (e) { if (listo || performance.now() - quietoClic < 600) e.preventDefault(); });
    caja.addEventListener('dragstart', function (e) { if (item(e.target)) e.preventDefault(); }); // las fotos no se arrastran como archivo: se eligen
  }

  /* ---------------- 7) Cambio de zona con desvanecido (blur crossfade al saltar de zona) ----------------
     Al elegir otra zona desde la barra (dock) o un enlace interno, la zona actual se desvanece con desenfoque (0,14 s),
     salta sin recorrido y la nueva entra desde el desenfoque (0,26 s). Deslizar con el dedo sigue igual.
     c = { el: '#deck' (lo que se desvanece), disparadores: '#dock button' } */
  var rehaciendo = false;
  /* Webs de diapositivas (Kit, 28-dic, «esg»): desde la barra NO se desvanece: se RECORRE hasta la diapositiva elegida y,
     mientras va de camino, todo se desenfoca en el sentido del movimiento (más rápido = más desenfoque) y se aclara al llegar.
     c = { modo: 'recorrido', scroll: '#deck' | window, diapos: '#deck > .diapo', disparadores: '#dock button' } */
  function recorrido(c) {
    // Sin desenfoque (Kit, 28-dic: lo quitó): la página solo recorre hasta la diapositiva; aquí se sabe cuándo va y cuándo llegó
    var corre = false, hasta = 0;
    function caja() { return c.scroll === window || !c.scroll ? (document.scrollingElement || document.documentElement) : document.querySelector(c.scroll); }
    function ir() {
      hasta = performance.now() + 1800; if (corre) return; corre = true;
      var sc = caja(); if (!sc) { corre = false; api.recorriendo = null; return; }
      var y = sc.scrollTop, quietos = 0, inicio = performance.now(), movio = false;
      (function paso(ahora) {
        var dy = sc.scrollTop - y; y = sc.scrollTop;
        if (Math.abs(dy) >= .5) movio = true;
        // el recorrido puede tardar en arrancar: no se da por terminado sin haberse movido (salvo que pasen 0,9 s)
        quietos = Math.abs(dy) < .5 && (movio || ahora - inicio > 900) ? quietos + 1 : 0;
        if (quietos > 8 || ahora > hasta) {
          api.recorriendo = null; document.dispatchEvent(new CustomEvent('ff-recorrido-fin'));
          corre = false; return;
        }
        requestAnimationFrame(paso);
      })(performance.now());
    }
    document.addEventListener('click', function (e) {
      if (quieto) return; var t = e.target && e.target.closest ? e.target.closest(c.disparadores) : null;
      if (t) { api.recorriendo = t; requestAnimationFrame(ir); }
    }, true);
  }
  function zona(c) {
    if (c.modo === 'recorrido') return recorrido(c);
    document.addEventListener('click', function (e) {
      if (rehaciendo || quieto) return;
      var t = e.target && e.target.closest ? e.target.closest(c.disparadores) : null; if (!t) return;
      var el = typeof c.el === 'function' ? c.el() : document.querySelector(c.el); if (!el || !el.animate) return;
      if (t.classList.contains('on') || t.getAttribute('aria-current') === 'true' || t.getAttribute('aria-current') === 'page') return; // ya está ahí
      e.preventDefault(); e.stopImmediatePropagation();
      var sale = el.animate([{ opacity: 1, filter: 'blur(0px)' }, { opacity: 0, filter: 'blur(8px)' }], { duration: 140, easing: 'ease-in', fill: 'forwards' });
      sale.onfinish = function () {
        // el salto va sin recorrido: mientras tanto, todo desplazamiento pedido es instantáneo
        var P = Element.prototype, sI = P.scrollIntoView, sT = P.scrollTo, sB = P.scrollBy, wT = window.scrollTo, wB = window.scrollBy;
        var ya = function (a) { return a && typeof a === 'object' ? Object.assign({}, a, { behavior: 'instant' }) : a; };
        P.scrollIntoView = function (a) { return sI.call(this, typeof a === 'object' ? ya(a) : { block: a === false ? 'end' : 'start', behavior: 'instant' }); };
        P.scrollTo = function (a, b) { return typeof a === 'object' ? sT.call(this, ya(a)) : sT.call(this, a, b); };
        P.scrollBy = function (a, b) { return typeof a === 'object' ? sB.call(this, ya(a)) : sB.call(this, a, b); };
        window.scrollTo = function (a, b) { return typeof a === 'object' ? wT.call(window, ya(a)) : wT.call(window, a, b); };
        window.scrollBy = function (a, b) { return typeof a === 'object' ? wB.call(window, ya(a)) : wB.call(window, a, b); };
        var sbEl = el.style.scrollBehavior, sbH = document.documentElement.style.scrollBehavior;
        el.style.scrollBehavior = 'auto'; document.documentElement.style.scrollBehavior = 'auto';
        rehaciendo = true; try { t.click(); } finally { rehaciendo = false; }
        setTimeout(function () {
          P.scrollIntoView = sI; P.scrollTo = sT; P.scrollBy = sB; window.scrollTo = wT; window.scrollBy = wB;
          el.style.scrollBehavior = sbEl; document.documentElement.style.scrollBehavior = sbH;
          el.animate([{ opacity: 0, filter: 'blur(8px)' }, { opacity: 1, filter: 'blur(0px)' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
          sale.cancel();
        }, 60);
      };
    }, true);
  }

  /* ---------------- 5) Refracción ---------------- */
  function iniciarVidrio() {
    if (o.vidrioClaro && !chromium) estilo(o.vidrioClaro + '{background:linear-gradient(180deg,rgba(255,255,255,.16),rgba(255,255,255,0) 45%),rgba(255,255,255,.05)!important}');
    if (!chromium || (!o.vidrio && !o.vidrioTexto && !o.vidrioClaro)) return;
    document.documentElement.classList.add('ff-refracta');
    var ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    // el mismo vidrio de Audio Fare: ruido suave que desplaza lo de atrás
    svg.innerHTML = '<filter id="ff-lg" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.012 0.018" numOctaves="2" seed="4" result="n"/>' +
      '<feGaussianBlur in="n" stdDeviation="2.5" result="nb"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="nb" scale="34" xChannelSelector="R" yChannelSelector="G"/></filter>';
    document.body.appendChild(svg);
    var pre = function (s) { return s.split(',').map(function (x) { return 'html.ff-refracta ' + x.trim(); }).join(','); };
    var css = '';
    // barras en vidrio CLARO como Audio Fare: más transparente, filo de luz arriba y brillo interior
    if (o.vidrioClaro) css += o.vidrioClaro.split(',').map(function (x) { return x.trim(); }).join(',') + '{background:linear-gradient(180deg,rgba(255,255,255,.16),rgba(255,255,255,0) 45%),rgba(255,255,255,.035)!important;' +
      'box-shadow:inset 0 1px 0 rgba(255,255,255,.55),inset 0 -1px 1px rgba(255,255,255,.18),inset 10px 10px 22px -16px rgba(255,255,255,.55),inset -10px -10px 22px -18px ' + luzRgb(.3) + ',0 10px 28px -12px rgba(0,0,0,.7)!important}';
    var barras = [o.vidrioClaro, o.vidrio].filter(Boolean).join(','); // las barras claras también deforman lo de atrás
    if (barras) css += pre(barras) + '{-webkit-backdrop-filter:url(#ff-lg) blur(1px) saturate(1.8) brightness(1.3)!important;backdrop-filter:url(#ff-lg) blur(1px) saturate(1.8) brightness(1.3)!important}';
    if (o.vidrioTexto) css += pre(o.vidrioTexto) + '{-webkit-backdrop-filter:url(#ff-lg) blur(4px) saturate(1.7) brightness(1.05)!important;backdrop-filter:url(#ff-lg) blur(4px) saturate(1.7) brightness(1.05)!important}';
    estilo(css);
  }

  /* ---------------- 8) Marca de la barra que se desliza ----------------
     c = { items: '#dock button', clase: 'on' }: la marca del botón activo (su ::before) viaja desde el anterior al nuevo;
     así nunca se ven cuadros a medio aparecer detrás de los botones. */
  function indicador(c) {
    var previo = document.querySelector(c.items + '.' + c.clase), viaje = null;
    function revisa() {
      var b = document.querySelector(c.items + '.' + c.clase); if (!b || b === previo) return;
      var a = previo; previo = b; if (!a || !a.isConnected || !a.offsetWidth || quieto || !b.animate) return;
      var dx = a.getBoundingClientRect().left - b.getBoundingClientRect().left;
      // si iba a medio camino, sigue desde donde estaba
      if (viaje) { var k = viaje, q = k.an.effect && k.an.effect.getComputedTiming().progress; if (q != null && q < 1) dx += k.dx * (1 - q); }
      var an = b.animate([{ transform: 'translateX(' + dx.toFixed(1) + 'px)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.25,.8,.25,1)', pseudoElement: '::before' });
      viaje = { an: an, dx: dx };
    }
    new MutationObserver(revisa).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
  }

  var api = window.FluidezFare = {
    recorriendo: null, // el botón de la barra hacia cuya diapositiva se va (null si no se está recorriendo)
    version: '2026.12.28.7',
    refracta: chromium,
    iniciar: function (opc) {
      for (var k in opc) o[k] = opc[k];
      var arrancar = function () {
        iniciarVidrio();
        if (!quieto) {
          if (o.toque) iniciarToque();
          (o.docks || []).forEach(dock);
          (o.estirar || []).forEach(estirar);
        }
        if (o.entrar) iniciarEntrar();
        if (o.salir) iniciarSalir();
        (o.elegir || []).forEach(elegirDeslizando);
        (o.zonas || []).forEach(zona);
        (o.indicador || []).forEach(indicador);
      };
      if (document.body) arrancar(); else document.addEventListener('DOMContentLoaded', arrancar);
    },
    cambiar: cambiar,
    entra: entra,
    sale: sale,
    dock: dock,
    estirar: estirar,
    elegirDeslizando: elegirDeslizando,
    vibrar: vibrar
  };
})();
