/* Interacción Fare (Juan, 19-dic): la de Stylo Vayet, igual en toda app Fare.
   1) Inclinación 3D: bloques, columnas y ventanas se inclinan hacia el cursor o el dedo y vuelven con rebote.
   2) Luz que sigue al cursor/dedo dentro del bloque o la ventana (en el color de la marca).
   3) Brillo en los botones que sigue al cursor/dedo.
   4) Empujón con flechas: al elegir con el teclado, el bloque elegido se inclina un poco.
   5) Rebote al tocar: todo se hunde un poco al oprimirlo.
   Uso: InteraccionFare.iniciar({ rgb: "75,227,106", inclinar: ".bloque", ventanas: ".caja", botones: ".btn" }) */
(function () {
  var o, quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function css() {
    var c = function (a) { return "rgba(" + o.rgb + "," + a + ")"; };
    var s = document.createElement("style");
    s.textContent =
      ".fi-incl{transform:perspective(1000px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg)) translateY(var(--ty,0px)) scale(var(--sc,1))!important;" +
      "transition:transform .4s cubic-bezier(.3,1.4,.5,1),border-color .25s,background .25s,box-shadow .3s!important;animation-fill-mode:backwards!important}" +
      ".fi-incl::after{content:''!important;display:block!important;position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .3s;box-shadow:none;" +
      "background:radial-gradient(420px circle at var(--lx,50%) var(--ly,50%)," + c(.16) + ",transparent 60%)!important}" +
      ".fi-incl.fi-sobre::after,.fi-incl.sel::after{opacity:1}" +
      ".fi-incl.fi-sobre{--ty:-4px}.fi-incl:active{--sc:.985}" +
      ".fi-ven{transform:perspective(900px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg))!important;transition:transform .45s cubic-bezier(.3,1.4,.5,1)!important}" +
      ".fi-btn{overflow:hidden}.fi-btn::before{content:'';position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .3s;" +
      "background:radial-gradient(120px circle at var(--bx,50%) var(--by,50%),#ffffff38,transparent 65%)}.fi-btn:hover::before,.fi-btn:focus-visible::before{opacity:1}" +
      ".fi-btn:active{transform:scale(.96)}" +
      "@media (prefers-reduced-motion:reduce){.fi-incl,.fi-ven{transform:none!important}}";
    document.head.appendChild(s);
  }
  function marcar() {
    if (o.inclinar) document.querySelectorAll(o.inclinar).forEach(function (b) { if (!b.classList.contains("fi-incl")) b.classList.add("fi-incl"); });
    if (o.ventanas) document.querySelectorAll(o.ventanas).forEach(function (b) { if (!b.classList.contains("fi-ven")) b.classList.add("fi-ven"); });
    if (o.botones) document.querySelectorAll(o.botones).forEach(function (b) { if (b.classList.contains("fi-btn")) return; b.classList.add("fi-btn"); if (getComputedStyle(b).position === "static") b.style.position = "relative"; });
  }
  function inclinar(b, x, y, fx, fy) {
    b.style.setProperty("--rx", (-y * fy).toFixed(2) + "deg"); b.style.setProperty("--ry", (x * fx).toFixed(2) + "deg");
    b.style.setProperty("--lx", ((x + .5) * 100).toFixed(1) + "%"); b.style.setProperty("--ly", ((y + .5) * 100).toFixed(1) + "%");
  }
  function soltar(b) { b.style.removeProperty("--rx"); b.style.removeProperty("--ry"); b.classList.remove("fi-sobre"); }
  function mover(e) {
    var t = e.target; if (!t.closest) return;
    var bt = t.closest(".fi-btn"); if (bt) { var rb = bt.getBoundingClientRect(); bt.style.setProperty("--bx", (e.clientX - rb.left) + "px"); bt.style.setProperty("--by", (e.clientY - rb.top) + "px"); }
    if (quieto) return;
    var b = t.closest(".fi-incl"), v = !b && t.closest(".fi-ven"), el = b || v; if (!el) return;
    var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    var f = Math.min(1, 520 / r.width); // las columnas largas se inclinan menos
    if (b) { b.classList.add("fi-sobre"); inclinar(b, x, y, 7 * f, 5 * Math.min(1, 160 / r.height + .4)); } else inclinar(v, x, y, 8, 6);
  }
  function salir(e) {
    var t = e.target; if (!t.closest) return;
    var el = t.closest(".fi-incl,.fi-ven"); if (el && !el.contains(e.relatedTarget)) soltar(el);
  }
  // Empujón con flechas: el elegido con el teclado se inclina hacia adelante un momento
  function empujon(e) {
    if (quieto || !/^Arrow/.test(e.key)) return;
    setTimeout(function () {
      var b = document.querySelector(".fi-incl.sel"); if (!b) return;
      var dx = e.key === "ArrowRight" ? .35 : e.key === "ArrowLeft" ? -.35 : 0, dy = e.key === "ArrowDown" ? .35 : e.key === "ArrowUp" ? -.35 : 0;
      inclinar(b, dx, dy, 7, 5); clearTimeout(b._fi); b._fi = setTimeout(function () { if (!b.classList.contains("fi-sobre")) soltar(b); }, 380);
    }, 0);
  }
  window.InteraccionFare = {
    iniciar: function (opc) {
      o = opc; css(); marcar();
      new MutationObserver(marcar).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
      document.addEventListener("pointermove", mover, { passive: true });
      document.addEventListener("pointerdown", mover, { passive: true });
      document.addEventListener("pointerout", salir);
      document.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") { var el = e.target.closest && e.target.closest(".fi-incl,.fi-ven"); if (el) setTimeout(function () { soltar(el); }, 250); } });
      document.addEventListener("keydown", empujon);
    }
  };
})();
