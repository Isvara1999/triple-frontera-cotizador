(function () {
  "use strict";
  var C = window.TF_CONFIG, D = window.TF_CUMPLE;
  var $ = function (s) { return document.querySelector(s); };
  var money = function (n) { return "$" + Math.round(n).toLocaleString("es-AR"); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  // Mismo criterio que el cotizador: precios siempre para arriba, terminados en 50 o en 00.
  var arriba50 = function (n) { return Math.ceil(Math.round(n) / 50) * 50; };
  var disc = function (carta, pct) { return arriba50(carta * (1 - pct)); };
  var pctDe = function (n) { var p = 0; C.escalonesEvento.forEach(function (x) { if (n >= x.desde) p = x.pct; }); return p; };
  var TAM = { simple: "simples", doble: "dobles" };
  var MAX = C.maximoEvento;

  var S = { tam: "simple", q: {} };
  C.variedades.forEach(function (v) { S.q[v.id] = D.mezcla[v.id] || 0; });
  var total = function () { return C.variedades.reduce(function (a, v) { return a + S.q[v.id]; }, 0); };

  function renderLista() {
    var pct = pctDe(total());
    $("#lista").innerHTML = C.variedades.map(function (v) {
      var carta = v.precios[S.tam], p = disc(carta, pct), q = S.q[v.id];
      return '<li class="fila' + (q ? "" : " cero") + '" data-id="' + esc(v.id) + '">' +
        '<img src="../' + esc(v.foto) + '" alt="" width="64" height="64" loading="lazy">' +
        '<div class="fila__txt"><b>' + esc(v.nombre) + ((D.populares || []).indexOf(v.id) > -1 ? '<span class="pop">Más pedida</span>' : '') + '</b><span class="fila__desc">' + esc(v.desc) + '</span>' +
        '<span class="px">' + (pct ? '<s>' + money(carta) + '</s> ' : "") + '<b>' + money(p) + '</b> c/u</span></div>' +
        '<div class="cont"><button type="button" class="cont__b" data-d="-1" aria-label="Quitar una ' + esc(v.nombre) + '">−</button>' +
        '<output class="cont__n" aria-live="polite">' + q + '</output>' +
        '<button type="button" class="cont__b" data-d="1" aria-label="Sumar una ' + esc(v.nombre) + '">+</button></div></li>';
    }).join("");
  }

  function renderResumen() {
    var n = total(), pct = pctDe(n), cartaTot = 0, sub = 0, filas = [];
    C.variedades.forEach(function (v) {
      var q = S.q[v.id]; if (!q) return;
      var c = v.precios[S.tam]; cartaTot += c * q; sub += disc(c, pct) * q;
      filas.push(q + " " + v.nombre);
    });
    var ok = n >= D.minimo && n <= MAX;
    var est = $("#estado");
    est.className = "estado" + (ok ? " ok" : " mal");
    if (n < D.minimo) est.textContent = "Faltan " + (D.minimo - n) + " para llegar al mínimo de " + D.minimo + " burgers.";
    else if (n > MAX) est.textContent = "Para más de " + MAX + " burgers escribinos y lo armamos a medida.";
    else est.textContent = n + " burgers " + TAM[S.tam] + " elegidas. Listo para reservar.";

    var r = $("#resumen");
    if (!ok) { r.innerHTML = '<p class="chico">Completá entre ' + D.minimo + ' y ' + MAX + ' burgers para ver el presupuesto.</p>'; }
    else {
      var senia = arriba50(sub * C.pago.senia), resto = sub - senia;
      r.innerHTML =
        '<div class="rl"><span>' + n + ' burgers ' + TAM[S.tam] + ' con papas</span><span>' + money(cartaTot) + '</span></div>' +
        '<div class="rl rl--ahorro"><span>Descuento por cantidad (' + Math.round(pct * 100) + '%)</span><span>−' + money(cartaTot - sub) + '</span></div>' +
        '<div class="rl rl--total"><span>Total</span><span>' + money(sub) + '</span></div>' +
        '<div class="rl rl--sub"><span>Al reservar (' + Math.round(C.pago.senia * 100) + '%)</span><span>' + money(senia) + '</span></div>' +
        '<div class="rl rl--sub"><span>Al entregar (' + Math.round((1 - C.pago.senia) * 100) + '%)</span><span>' + money(resto) + '</span></div>';
    }
    // Aviso del próximo escalón.
    var prox = C.escalonesEvento.filter(function (x) { return x.desde > n; })[0];
    $("#nudge").textContent = (ok && prox) ? "Sumando " + (prox.desde - n) + " burgers más (" + prox.desde + " en total) el descuento pasa al " + Math.round(prox.pct * 100) + "%." : "";

    // WhatsApp con el pedido armado.
    var nom = $("#nom").value.trim();
    var ff = $("#fec").value ? new Date($("#fec").value + "T12:00:00").toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" }) : "";
    var msg = "Hola! Quiero reservar el presupuesto de cumpleaños" + (nom ? " para " + nom : "") + (ff ? " (festejo el " + ff + ")" : "") + ": " + n + " burgers " + TAM[S.tam] + " con papas (" + filas.join(", ") + ")." + (ok ? " Total " + money(sub) + "." : "") + " ¿Lo coordinamos?";
    $("#wa").href = "https://wa.me/" + C.whatsapp + "?text=" + encodeURIComponent(msg);
  }

  function renderPara() {
    var nom = $("#nom").value.trim(), f = $("#fec").value, partes = [];
    if (nom) partes.push("Para: " + nom);
    if (D.cumple) partes.push("Cumple el " + D.cumple);
    if (f) { var d = new Date(f + "T12:00:00"); partes.push("Lo festejamos el " + d.toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })); }
    var p = $("#para"); p.hidden = !partes.length; p.textContent = partes.join(" · ");
  }

  function todo() { renderLista(); renderResumen(); }

  // ---------- Eventos ----------
  $("#lista").addEventListener("click", function (e) {
    var b = e.target.closest(".cont__b"); if (!b) return;
    var id = b.closest(".fila").dataset.id, d = Number(b.dataset.d);
    S.q[id] = Math.max(0, Math.min(MAX, S.q[id] + d));
    todo();
  });
  document.querySelectorAll(".tam__b").forEach(function (b) {
    b.addEventListener("click", function () {
      S.tam = b.dataset.tam;
      document.querySelectorAll(".tam__b").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      todo();
    });
  });
  $("#nom").addEventListener("input", function () { renderPara(); renderResumen(); });
  $("#fec").addEventListener("input", function () { renderPara(); renderResumen(); });
  $("#pdf").addEventListener("click", function () { window.print(); });

  // ---------- Datos fijos ----------
  document.querySelectorAll(".min").forEach(function (el) { el.textContent = D.minimo; });
  $("#dias").textContent = C.anticipacionDiasHabiles;
  $("#pago").textContent = C.formaDePago + ". " + Math.round(C.pago.senia * 100) + "% para reservar y " + Math.round((1 - C.pago.senia) * 100) + "% al entregar.";
  $("#dir").textContent = C.direccion;
  $("#ig").textContent = C.instagram;
  $("#casa-nota").textContent = C.espacios.casa.nota + " Capacidad: " + C.espacios.casa.capacidad + " personas.";
  $("#fecha-pres").textContent = "Presupuesto preparado el " + new Date().toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" }) + ".";
  if (D.nombre) $("#nom").value = D.nombre;
  if (D.fecha) $("#fec").value = D.fecha;
  $("#sug").addEventListener("click", function () {
    C.variedades.forEach(function (v) { S.q[v.id] = D.mezcla[v.id] || 0; });
    todo();
  });
  renderPara();
  todo();
})();
