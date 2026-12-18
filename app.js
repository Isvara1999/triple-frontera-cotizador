(() => {
  "use strict";
  const C = window.TF_CONFIG;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const money = n => "$" + Math.round(n).toLocaleString("es-AR");
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Precios siempre para arriba, terminados en 50 o en 00: 10.925 -> 10.950 · 9.775 -> 9.800
  const arriba50 = n => Math.ceil(Math.round(n) / 50) * 50;
  const disc = (carta, pct) => arriba50(carta * (1 - pct));
  const clamp = (v, min, max = 100000) => Math.min(max, Math.max(min, Math.floor(Number(v) || 0)));
  // Tope por pestaña: arriba de eso no se muestra precio, se consulta por WhatsApp.
  const topeDe = m => ({ evento: C.maximoEvento, voucher: C.vouchers.maximo, equipo: C.diaEquipo.maximoBurgers })[m];
  const cantDe = m => ({ evento: S.ev.cant, voucher: S.vo.cant, equipo: S.eq.pers })[m];
  const esGrande = () => cantDe(S.modo) > topeDe(S.modo);

  // ---------- Catálogo ----------
  const ITEMS = [];
  C.variedades.forEach(v => {
    ITEMS.push({ key: v.id, id: v.id, nombre: v.nombre, foto: v.foto, desc: v.desc, inc: v.incluye || "", precios: v.precios, una: !!v.unaVariedad, veggie: false });
  });
  C.variedades.filter(v => v.veggie).forEach(v => {
    ITEMS.push({ key: v.id + "-v", id: v.id, nombre: v.nombre + " Veggie", foto: v.fotoVeggie || v.foto, desc: "Versión veggie", inc: "", precios: v.veggie, una: false, veggie: true });
  });
  const byKey = k => ITEMS.find(i => i.key === k);
  const CLASICAS = ITEMS.filter(i => i.una);
  const TAM = { simple: "Simple", doble: "Doble", triple: "Triple" };
  const DIAS_HAB = C.anticipacionDiasHabiles;

  // ---------- Estado ----------
  const S = {
    modo: "evento",
    empresa: "", fecha: "",
    ev: { cant: 50, tam: "simple", comp: "papas", ent: "retiro", lugar: "propio", barra: false, opcion: "mezcla", servido: false, una: CLASICAS[0].key, jyq: C.jyq.variantes[0].id, mix: {}, mixTocado: false, mixAbierto: false, nota: "" },
    vo: { cant: 25, tipo: "simple", cat: "clasicas", empresa: "", msg: "", aporte: 1 }, // aporte = parte que paga la empresa
    eq: { dia: "martes", pers: 30, empresa: "", aporte: 0 },
  };

  function repartir(n) {
    const mix = {}; const q = Math.floor(n / CLASICAS.length); let r = n - q * CLASICAS.length;
    CLASICAS.forEach(i => { mix[i.key] = q + (r-- > 0 ? 1 : 0); });
    return mix;
  }
  S.ev.mix = repartir(S.ev.cant);

  // ---------- Cálculos ----------
  const conGaseosa = () => S.ev.comp === "gaseosa";
  const cartaDe = (item, tam) => item.precios[tam] + (conGaseosa() ? C.precioGaseosa - C.precioPapas : 0);
  const servOn = () => S.ev.servido && S.ev.cant >= C.servido.minimoUnidades;
  // Descuento por volumen; con gaseosa tiene tope.
  function pctEvento(n) {
    let p = 0; C.escalonesEvento.forEach(x => { if (n >= x.desde) p = x.pct; });
    return conGaseosa() ? Math.min(p, C.topeConGaseosa) : p;
  }
  const compTxt = () => conGaseosa() ? "con gaseosa, sin papas" : "con papas";
  const recargoServ = sub => Math.max(arriba50(sub * C.servido.recargo), C.servido.minimoMonto);
  // Alquiler de la terraza (La Casa Universitaria): por persona, con un mínimo de personas.
  function alquilerDe() {
    const a = S.ev.lugar === "casa" && C.espacios.casa.alquiler; if (!a) return 0;
    return Math.max(S.ev.cant, a.minimoPersonas) * a.porPersona;
  }
  function calcEvento() {
    const e = S.ev, pct = pctEvento(e.cant);
    // Opción 1
    const u = byKey(e.una), cartaU = cartaDe(u, e.tam), unitU = disc(cartaU, pct);
    const una = { n: e.cant, unit: unitU, carta: cartaU, sub: unitU * e.cant, cartaTot: cartaU * e.cant };
    // Opción 2
    let n2 = 0, sub2 = 0, cartaTot2 = 0; const lineas = [];
    ITEMS.forEach(i => {
      const q = e.mix[i.key] || 0; if (!q) return;
      const c = cartaDe(i, e.tam), p = disc(c, pct);
      n2 += q; sub2 += p * q; cartaTot2 += c * q; lineas.push({ i, q, p, c });
    });
    const mezcla = { n: n2, sub: sub2, cartaTot: cartaTot2, lineas, falta: e.cant - n2 };
    // Opción 3: JyQ Frontera (precio final, sin descuento)
    const vj = C.jyq.variantes.find(x => x.id === e.jyq), subJ = vj.precio * e.cant;
    const jyq = { n: e.cant, v: vj, unit: vj.precio, sub: subJ, cartaTot: vj.carta * e.cant };
    const sel = { una, mezcla, jyq }[e.opcion];
    const serv = servOn() ? recargoServ(sel.sub) : 0;
    const alq = alquilerDe();
    return { pct, una, mezcla, jyq, sel, serv, alq, total: sel.sub + serv, ahorro: sel.cartaTot - sel.sub, cantSel: sel.n };
  }
  // Cuánto menos se paga en total llegando al próximo escalón (0 si no conviene o no se puede asegurar)
  function ahorroEnEscalon(r, prox) {
    const e = S.ev, hoy = r.sel.sub, p = prox.pct;
    let sub;
    if (e.opcion === "una") sub = disc(r.una.carta, p) * prox.desde;
    else if (!e.mixTocado) { // reparto automático: se calcula igual que al llegar
      const mix = repartir(prox.desde);
      sub = CLASICAS.reduce((t, i) => t + disc(cartaDe(i, e.tam), p) * mix[i.key], 0);
    } else {
      if (r.mezcla.falta !== 0) return 0;
      // Lo ya elegido queda igual y las que se suman son clásicas
      const extra = disc(cartaDe(CLASICAS[0], e.tam), p) * (prox.desde - e.cant);
      sub = r.mezcla.lineas.reduce((t, l) => t + disc(l.c, p) * l.q, extra);
    }
    return Math.max(0, hoy - sub);
  }
  const avisoEscalon = (faltan, pct, menos) => menos > 0
    ? `Sumá ${faltan} más y pagás ${money(menos)} menos en total: el descuento pasa a ${Math.round(pct * 100)}%.`
    : `Sumá ${faltan} más y el descuento pasa a ${Math.round(pct * 100)}%.`;
  const pctEsc = (n, escs) => { let p = 0; escs.forEach(e => { if (n >= e.desde) p = e.pct; }); return p; };
  function pctVoucher(n) { return pctEsc(n, C.vouchers.escalones); }
  // Burgers que se pueden elegir con el voucher, y su valor de carta (el de la más cara)
  const itemsVoucher = cat => ITEMS.filter(i => cat === "todas" || CLASICAS.some(c => c.id === i.id));
  const valorVoucher = (tam, cat) => Math.max(...itemsVoucher(cat).map(i => i.precios[tam]));
  const catVoucher = () => C.vouchers.categorias.find(x => x.id === S.vo.cat);
  function calcVoucher() {
    const v = S.vo, t = C.vouchers.tipos.find(x => x.id === v.tipo), pct = pctVoucher(v.cant), valor = valorVoucher(v.tipo, v.cat);
    const unit = disc(valor, pct), sub = unit * v.cant;
    const prox = C.vouchers.escalones.find(e => e.desde > v.cant);
    // Reparto: la empresa paga su parte de cada voucher y la persona el resto al canjear.
    const emp = parteEmpresa(unit, v.aporte), pers = unit - emp;
    return { t, pct, valor, unit, sub, emp, pers, total: emp * v.cant, cartaTot: valor * v.cant, ahorro: valor * v.cant - sub, prox };
  }
  function calcEquipo() {
    const pct = pctEsc(S.eq.pers, C.escalonesEvento), ref = byKey(CLASICAS[0].key), carta = ref.precios.simple, nuevo = disc(carta, pct);
    const prox = C.escalonesEvento.find(x => x.desde > S.eq.pers);
    const emp = parteEmpresa(nuevo, S.eq.aporte), pers = nuevo - emp;
    return { pct, carta, nuevo, emp, pers, total: emp * S.eq.pers, ref, prox, ahorroUna: carta - nuevo, ahorroEquipo: (carta - nuevo) * S.eq.pers };
  }
  // Parte que paga la empresa de un precio (redondeada para arriba a 50) y pagos en dos cuotas.
  const parteEmpresa = (precio, aporte) => aporte >= 1 ? precio : aporte <= 0 ? 0 : Math.min(precio, arriba50(precio * aporte));
  const cuotas = total => { const a = arriba50(total * C.pago.senia); return [a, total - a]; };
  const aportePct = a => Math.round(a * 100) + "%";

  // ---------- Fecha ----------
  function diasHabilesHasta(fechaISO) {
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const f = new Date(fechaISO + "T00:00:00"); let n = 0;
    for (const d = new Date(hoy); d < f; d.setDate(d.getDate() + 1)) { const w = d.getDay(); if (w !== 0 && w !== 6) n++; }
    return f < hoy ? -1 : n;
  }
  function renderFecha() {
    const el = $("#aviso-fecha"); if (!S.fecha) { el.hidden = true; return; }
    const n = diasHabilesHasta(S.fecha);
    if (n < 0) { el.hidden = false; el.textContent = "Esa fecha ya pasó. Elegí otra."; }
    else if (n < DIAS_HAB) { el.hidden = false; el.textContent = `Pedimos ${DIAS_HAB} días hábiles de anticipación para encargar a los proveedores. Escribinos igual y vemos si llegamos.`; }
    else el.hidden = true;
  }

  // ---------- Render: evento ----------
  function renderEvento() {
    const r = calcEvento(), e = S.ev;
    const nombreU = byKey(e.una).nombre;
    const opc = (id, img, nombre, desc, unit, ahorro) => `
      <button type="button" class="opcion opcion--foto ${e.opcion === id ? "is-sel" : ""}" data-opcion="${id}" aria-pressed="${e.opcion === id}">
        ${img}<div class="op-txt"><b>${esc(nombre)}</b><span>${esc(desc)}</span>
        <div class="op-precio"><span class="op-total">${unit}</span>${ahorro > 0 ? `<span class="op-ahorro">Ahorrás ${money(ahorro)}</span>` : ""}</div></div>
      </button>`;
    const foto = f => `<img src="${f}" alt="" width="240" height="240">`;
    const unitMin = Math.min(...ITEMS.filter(i => !i.veggie).map(i => disc(cartaDe(i, e.tam), r.pct)));
    $("#ev-opciones").innerHTML =
      opc("mezcla", `<div class="op-img op-img--4">${CLASICAS.slice(0, 4).map(i => foto(i.foto)).join("")}</div>`, "Cada uno elige", "Burgers mezcladas, a gusto de todos.", "Desde " + money(unitMin), r.mezcla.cartaTot - r.mezcla.sub) +
      opc("una", `<div class="op-img">${foto(byKey(e.una).foto)}</div>`, "Una para todos", `${nombreU} para todo el equipo.`, money(r.una.unit) + " c/u", r.una.cartaTot - r.una.sub) +
      opc("jyq", `<div class="op-img">${foto(C.jyq.foto)}</div>`, C.jyq.nombre, "Sándwich de jamón, doble queso y Mil Islas.", money(r.jyq.unit) + " c/u", r.jyq.cartaTot - r.jyq.sub);

    // Escala de descuento por volumen
    const esJ = e.opcion === "jyq", escs = C.escalonesEvento, act = escs.filter(x => e.cant >= x.desde).length - 1;
    $("#ev-escala").hidden = esJ;
    $("#ev-escala-txt").textContent = esJ ? `${C.jyq.nombre} tiene precio fijo para eventos, desde ${C.minimoEvento} unidades.` : "Más burgers, más descuento sobre la carta:";
    $("#ev-escala").innerHTML = escs.map((x, k) => `<li class="${k <= act ? "on" : ""} ${k === act ? "aca" : ""}" ${k === act ? 'aria-current="true"' : ""}><b>${Math.round((conGaseosa() ? Math.min(x.pct, C.topeConGaseosa) : x.pct) * 100)}%</b><span>desde ${x.desde}</span></li>`).join("");
    $("#ev-comp-field").hidden = e.opcion === "jyq" || e.lugar === "vidon"; // en Vidón las bebidas son las del bar

    // Dónde es
    const ES = C.espacios, enSala = e.lugar !== "propio";
    const opL = (id, nombre, desc) => `<button type="button" class="opcion ${e.lugar === id ? "is-sel" : ""}" data-lugar="${id}" aria-pressed="${e.lugar === id}"><b>${esc(nombre)}</b><span>${esc(desc)}</span></button>`;
    $("#ev-lugar").innerHTML = opL("propio", "Tu lugar", "Oficina, casa o salón propio.") +
      opL("casa", ES.casa.nombre, `${ES.casa.zona} · hasta ${ES.casa.capacidad} personas`) +
      opL("vidon", ES.vidon.nombre, `${ES.vidon.zona} · hasta ${ES.vidon.capacidad} personas`);
    const ln = $("#ev-lugar-nota"); ln.hidden = !enSala;
    if (enSala) {
      const s = ES[e.lugar], pasa = e.cant > s.capacidad;
      ln.innerHTML = `${pasa ? `<p class="aviso">Para ${e.cant} personas se queda chico: la capacidad es de ${s.capacidad}. Escribinos y vemos otra opción.</p>` : ""}
        <p>${esc(s.nota)}</p>
        ${e.lugar === "casa" ? `<button type="button" class="chip chip--barra" data-barra="1" aria-pressed="${e.barra}">Quiero cotizar barra libre</button>` : ""}
        <a class="linkbtn" href="${esc(s.maps)}" target="_blank" rel="noopener">Ver en el mapa</a>`;
    }
    $("#ev-entrega-field").hidden = enSala; // en un espacio aliado las llevamos nosotros
    $$("#ev-comp button").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.comp === e.comp)));
    $("#ev-nota").hidden = !e.nota; $("#ev-nota-txt").textContent = e.nota;
    $("#ev-tam-field").hidden = e.opcion === "jyq"; // el JyQ no tiene tamaños

    const prox = C.escalonesEvento.find(x => x.desde > e.cant && (!conGaseosa() || x.pct <= C.topeConGaseosa)), nv = $("#ev-nudge");
    nv.hidden = e.opcion === "jyq" || !prox;
    if (prox && e.opcion !== "jyq") {
      const menos = ahorroEnEscalon(r, prox);
      nv.textContent = avisoEscalon(prox.desde - e.cant, prox.pct, menos); nv.classList.toggle("nudge--fuerte", menos > 0);
    }
    const pctS = Math.round(C.servido.recargo * 100), puede = e.cant >= C.servido.minimoUnidades, rec = recargoServ(r.sel.sub);
    $("#ev-servido").innerHTML = `
      <button type="button" class="opcion ${servOn() ? "" : "is-sel"}" data-servido="0" aria-pressed="${!servOn()}">
        <b>Solo la comida</b><span>Ustedes se encargan de servir.</span>
      </button>
      <button type="button" class="opcion ${servOn() ? "is-sel" : ""}" data-servido="1" aria-pressed="${servOn()}" ${puede ? "" : "disabled"}>
        <b>${esc(C.servido.nombre)}</b><span>${esc(C.servido.desc)}</span>
        ${puede ? `<div class="op-precio"><span class="op-total">+${money(rec)}</span><span class="op-ahorro">${rec > C.servido.minimoMonto ? pctS + "% más" : "Mínimo del servicio"}</span></div>` : `<div class="op-precio"><span class="op-ahorro">Disponible desde ${C.servido.minimoUnidades} unidades</span></div>`}
      </button>`;

    const b = $("#ev-builder");
    const incTodas = C.incluyenTodas ? `<p class="inc-todas">${esc(C.incluyenTodas)}</p>` : "";
    if (e.opcion === "una") {
      b.innerHTML = `<p class="sub">Elegí la variedad</p>${incTodas}<div class="grid-b">${CLASICAS.map(i => {
        const c = cartaDe(i, e.tam), p = disc(c, r.pct);
        return `<button type="button" class="bcard ${e.una === i.key ? "is-sel" : ""}" data-una="${i.key}">
          <img src="${i.foto}" alt="${esc(i.nombre)}" width="240" height="240">
          <div class="bc-t"><b>${esc(i.nombre)}</b><small>${esc(i.inc || i.desc)}</small>
          <div class="px"><s>${money(c)}</s><strong>${money(p)}</strong></div></div></button>`;
      }).join("")}</div>`;
    } else if (e.opcion === "jyq") {
      b.innerHTML = `<p class="sub">Elegí cómo lo querés</p><div class="grid-b grid-b--dos">${C.jyq.variantes.map(v =>
        `<button type="button" class="bcard ${e.jyq === v.id ? "is-sel" : ""}" data-jyq="${v.id}" aria-pressed="${e.jyq === v.id}">
          <img src="${C.jyq.foto}" alt="${esc(C.jyq.nombre)}" width="240" height="240">
          <div class="bc-t"><b>${esc(v.nombre)}</b>
          <div class="px"><s>${money(v.carta)}</s><strong>${money(v.precio)}</strong></div></div></button>`).join("")}</div>`;
    } else {
      const falta = e.cant - r.mezcla.n;
      const estado = falta === 0 ? `<div class="estado ok">Completo: ${e.cant} de ${e.cant}</div>`
        : falta > 0 ? `<div class="estado mal"><span>Elegiste ${r.mezcla.n} de ${e.cant} · faltan ${falta}</span><button type="button" class="linkbtn" data-act="repartir">Repartir parejo</button></div>`
        : `<div class="estado mal"><span>Elegiste ${r.mezcla.n} de ${e.cant} · sobran ${-falta}</span><button type="button" class="linkbtn" data-act="repartir">Repartir parejo</button></div>`;
      const abiertoMix = e.mixAbierto || falta !== 0; // en celular la lista arranca plegada
      const row = i => {
        const c = cartaDe(i, e.tam), p = disc(c, r.pct), q = e.mix[i.key] || 0;
        return `<div class="brow ${q ? "on" : ""}">
          <img src="${i.foto}" alt="${esc(i.nombre)}" width="64" height="64">
          <div><b>${esc(i.nombre)}</b>${i.inc ? `<small class="ing">${esc(i.inc)}</small>` : ""}<div class="px"><s>${money(c)}</s><strong>${money(p)}</strong></div></div>
          <div class="stepper stepper--sm">
            <button type="button" data-mix="${i.key}" data-d="-1" aria-label="Menos ${esc(i.nombre)}">−</button>
            <input type="number" inputmode="numeric" min="0" value="${q}" data-mixinput="${i.key}" aria-label="Cantidad ${esc(i.nombre)}">
            <button type="button" data-mix="${i.key}" data-d="1" aria-label="Más ${esc(i.nombre)}">+</button>
          </div></div>`;
      };
      const abierto = ITEMS.some(i => i.veggie && (e.mix[i.key] || 0) > 0) ? "open" : "";
      b.innerHTML = estado + `<div class="mix-res ${abiertoMix ? "is-open" : ""}"><p>${r.mezcla.lineas.map(l => `<b>${l.q}</b> ${esc(l.i.nombre)}`).join(" · ")}</p><button type="button" class="mix-btn" data-act="abrir-mix">Cambiar variedades</button></div>
        <div class="mix-lista ${abiertoMix ? "is-open" : ""}">${incTodas}<div class="mezcla">${ITEMS.filter(i => !i.veggie).map(row).join("")}</div>` +
        `<details class="veg" ${abierto}><summary>Versiones veggie</summary>${C.veggieNota ? `<p class="inc-todas veg-nota">${esc(C.veggieNota)}</p>` : ""}<div class="mezcla">${ITEMS.filter(i => i.veggie).map(row).join("")}</div></details>${falta === 0 ? `<button type="button" class="mix-btn mix-btn--listo" data-act="cerrar-mix">Listo</button>` : ""}</div>`;
    }
    $$("#ev-tam button").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.tam === e.tam)));
    $$("#ev-entrega button").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.ent === e.ent)));
    $$("#ev-chips .chip").forEach(x => x.classList.toggle("is-on", Number(x.dataset.cant) === e.cant));
  }

  // ---------- Render: vouchers ----------
  function renderVoucher() {
    const v = S.vo, r = calcVoucher();
    $("#vo-cats").innerHTML = C.vouchers.categorias.map(c =>
      `<button type="button" class="chip" data-vcat="${c.id}" aria-pressed="${v.cat === c.id}">${esc(c.nombre)}</button>`).join("");
    $("#vo-cat-nota").textContent = catVoucher().nota;
    $("#vo-aporte").innerHTML = C.aportes.map(a => `<button type="button" data-vaporte="${a.pct}" aria-pressed="${v.aporte === a.pct}">${esc(a.nombre)}</button>`).join("");
    $("#vo-aporte-nota").textContent = v.aporte < 1 ? `La empresa paga ${aportePct(v.aporte)} de cada voucher (${money(r.emp)}) y cada persona el resto (${money(r.pers)}) al canjearlo en el local.` : "Los vouchers van por cuenta de la empresa.";
    $("#vo-tipos").innerHTML = C.vouchers.tipos.map(t => {
      const valor = valorVoucher(t.id, v.cat), p = disc(valor, r.pct);
      return `<button type="button" class="opcion ${v.tipo === t.id ? "is-sel" : ""}" data-vtipo="${t.id}" aria-pressed="${v.tipo === t.id}">
        <b>${esc(t.nombre)}</b><span>${esc(catVoucher().nombre)}</span>
        <div class="op-precio"><span class="op-total">${money(p)}</span><span class="op-ahorro">c/u · carta ${money(valor)}</span></div></button>`;
    }).join("");
    $("#vo-menu").innerHTML = carta(itemsVoucher(v.cat).filter(i => !i.veggie),
      `Cada persona elige una al canjear el voucher, ${TAM[v.tipo].toLowerCase()} y con papas fritas. ${v.cat === "todas" ? "Vale para cualquiera" : "Vale para estas 4"}, también en versión veggie.`);
    const nudge = $("#vo-nudge");
    if (r.prox) {
      const menos = v.cant < C.vouchers.minimo ? 0 : Math.max(0, r.sub - disc(r.valor, r.prox.pct) * r.prox.desde) * v.aporte;
      nudge.hidden = false; nudge.textContent = avisoEscalon(r.prox.desde - v.cant, r.prox.pct, menos); nudge.classList.toggle("nudge--fuerte", menos > 0);
    }
    else nudge.hidden = true;
    $$("#vo-chips .chip").forEach(x => x.classList.toggle("is-on", Number(x.dataset.cant) === v.cant));
    const quien = v.empresa.trim();
    $("#vo-preview").innerHTML = `<div class="ticket"><div class="t-cuerpo">
      <small>Este vale cruza la frontera por</small>
      <div class="t-big">1 burger ${esc(TAM[v.tipo].toLowerCase())}<br>con papas</div>
      <small>${v.cat === "todas" ? "A elección de toda la carta" : "A elección entre las 4 clásicas"}</small>
      <div class="t-msg">${esc(v.msg.trim())}</div>
      <div class="t-foot"><span>${quien ? "Te invita " + esc(quien) : "Te invitan a cruzar la frontera"}</span><span>${esc(C.vouchers.validez)}</span></div></div><div class="t-talon"><span>Pase fronterizo</span></div></div>
      <p class="notas">Vista previa. El diseño final lo armamos con vos.</p>`;
  }

  // ---------- Carta de solo lectura (Vouchers y Día del equipo) ----------
  function carta(items, nota, pct) {
    const px = i => pct === undefined ? "" : `<div class="px"><s>${money(i.precios.simple)}</s><strong>${money(disc(i.precios.simple, pct))}</strong></div>`;
    return `${nota ? `<p class="inc-todas">${esc(nota)}</p>` : ""}<ul class="carta">${items.map(i =>
      `<li><img src="${i.foto}" alt="" width="240" height="240" loading="lazy"><div><b>${esc(i.nombre)}</b>${i.inc ? `<span>${esc(i.inc)}</span>` : ""}${px(i)}</div></li>`).join("")}</ul>`;
  }

  // ---------- Render: día del equipo ----------
  function renderEquipo() {
    $("#eq-llevar-txt").textContent = `Te pasamos a la pestaña Evento con ${S.eq.pers} burgers y envío para los ${S.eq.dia}, a precio de evento.`;
    const r = calcEquipo(), nv = $("#eq-nudge");
    nv.hidden = !r.prox;
    if (r.prox) nv.textContent = `Sumá ${r.prox.desde - S.eq.pers} más y el descuento pasa a ${Math.round(r.prox.pct * 100)}%.`;
    $("#eq-escala").innerHTML = C.escalonesEvento.map(x => `<li class="${S.eq.pers >= x.desde ? "on" : ""} ${r.pct === x.pct ? "aca" : ""}"><b>${Math.round(x.pct * 100)}%</b><span>desde ${x.desde}</span></li>`).join("");
    $("#eq-aporte").innerHTML = [{ pct: 0, nombre: "Solo descuento" }, ...C.aportes.slice().reverse()].map(a => `<button type="button" data-eaporte="${a.pct}" aria-pressed="${S.eq.aporte === a.pct}">${esc(a.nombre)}</button>`).join("");
    $("#eq-aporte-nota").textContent = S.eq.aporte > 0 ? `La empresa paga ${aportePct(S.eq.aporte)} de cada burger (${money(r.emp)} en la simple clásica) y cada persona el resto (${money(r.pers)}).` : "Sin aporte: el equipo paga todo con el descuento y a la empresa no le cuesta nada.";
    const pct = Math.round(r.pct * 100);
    $("#eq-menu").innerHTML = carta(ITEMS.filter(i => !i.veggie), `${pct ? `Precios de la simple con ${pct}% de descuento.` : "Precios de carta de la simple."} ${C.incluyenTodas}`, r.pct) +
      `<details class="veg"><summary>Versiones veggie</summary>${C.veggieNota ? `<p class="inc-todas veg-nota">${esc(C.veggieNota)}</p>` : ""}${carta(ITEMS.filter(i => i.veggie), "", r.pct)}</details>`;
  }

  // ---------- Resumen ----------
  function resumen() {
    const m = S.modo;
    if (esGrande()) return {
      consulta: true, ok: true, titulo: "Pedido grande", cta: "Consultar por WhatsApp", total: 0, ahorro: 0, extra: "", porPers: "", totalTxt: "", ahorroTxt: "",
      L: [[m === "voucher" ? "Vouchers" : m === "equipo" ? "Burgers" : "Unidades", String(cantDe(m))]],
      notas: `Para más de ${topeDe(m)} lo armamos a medida. Escribinos y lo charlamos.`,
    };
    let L = [], total = 0, ahorro = 0, extra = "", cta = "Reservar por WhatsApp", porPers = "", notas = "", totalTxt = "Total", ahorroTxt = "", titulo = "Tu cotización", ok = true;
    if (m === "evento") {
      const r = calcEvento(), e = S.ev, s = r.sel;
      const esJyq = e.opcion === "jyq";
      if (esJyq) L.push([`${r.cantSel} × ${C.jyq.nombre} · ${r.jyq.v.nombre}`, money(s.sub)]);
      else {
        L.push([`${r.cantSel} burgers ${TAM[e.tam].toLowerCase()}s ${compTxt()}`, money(s.sub)]);
      }
      L.push(["Precio de carta", money(s.cartaTot)]);
      if (!esJyq && r.pct) L.push(["Descuento por volumen", Math.round(r.pct * 100) + "%"]);
      if (servOn()) L.push([C.servido.nombre, money(r.serv)]);
      if (e.lugar !== "propio") L.push(["Lugar", C.espacios[e.lugar].nombre]);
      // El espacio cobra y factura su parte por separado: no entra en el total de Triple Frontera.
      if (e.lugar === "casa") { L.push(["Terraza, se abona a La Casa Uni", money(r.alq)]); if (e.barra) L.push(["Barra libre", "A cotizar"]); }
      if (e.ent === "envio") { L.push([e.lugar !== "propio" ? "Llevamos las burgers al lugar" : "Envío al evento", "A consultar"]); totalTxt = "Total sin envío"; notas = "El envío se cotiza aparte, según la distancia."; } else L.push(["Retiro en el local", "Sin cargo"]);
      L.push(["Forma de pago", C.formaDePago]);
      { const [a, b] = cuotas(r.total); L.push([`${aportePct(C.pago.senia)} al reservar`, money(a)], [`${aportePct(1 - C.pago.senia)} al entregar`, money(b)]); }
      if (e.lugar === "casa") notas = (notas ? notas + " " : "") + "El alquiler de la terraza lo cobra y factura La Casa Universitaria por separado.";
      total = r.total; ahorro = r.ahorro; if (servOn()) ahorroTxt = " en la comida";
      if (r.cantSel > 0) porPers = `Son ${money(total / r.cantSel)} por persona${esJyq ? "" : ", " + compTxt()}${e.ent === "envio" ? ", sin el envío" : ""}.`;
      if (e.opcion === "mezcla" && r.mezcla.falta !== 0) { ok = false; const f = r.mezcla.falta, k = Math.abs(f); notas = `Te ${f > 0 ? "falta" : "sobra"}${k > 1 ? "n" : ""} ${k} ${k > 1 ? "burgers" : "burger"} para llegar justo a ${e.cant}.`; }
      if (e.cant < C.minimoEvento) { ok = false; notas = `El mínimo para evento es de ${C.minimoEvento} unidades.`; }
    } else if (m === "voucher") {
      const r = calcVoucher(), v = S.vo; titulo = "Tus vouchers";
      L.push([`${v.cant} vouchers ${TAM[v.tipo].toLowerCase()} + papas · ${catVoucher().nombre.toLowerCase()}`, money(r.total)]);
      L.push(["Precio de carta", money(r.cartaTot)]);
      if (r.pct) L.push(["Descuento por cantidad", Math.round(r.pct * 100) + "%"]);
      if (v.aporte < 1) L.push(["La empresa paga", `${aportePct(v.aporte)} · ${money(r.emp)} c/u`], ["Cada persona paga al canjear", money(r.pers)]);
      L.push(["Forma de pago", C.formaDePago]);
      { const [a, b] = cuotas(r.total); L.push([`${aportePct(C.pago.senia)} al reservar`, money(a)], [`${aportePct(1 - C.pago.senia)} al entregar`, money(b)]); }
      total = r.total; ahorro = r.ahorro; totalTxt = v.aporte < 1 ? "Paga la empresa" : "Total";
      if (v.cant > 0) porPers = v.aporte < 1 ? `Cada voucher vale ${money(r.unit)}: la empresa pone ${money(r.emp)} y cada persona ${money(r.pers)}.` : `Son ${money(r.unit)} por voucher.`;
      if (v.cant < C.vouchers.minimo) { ok = false; notas = `El mínimo es de ${C.vouchers.minimo} vouchers.`; }
    } else {
      const r = calcEquipo(), q = S.eq; titulo = "Día del equipo";
      L.push([`Todos los ${q.dia}`, r.pct ? Math.round(r.pct * 100) + "% de descuento" : `Desde ${C.diaEquipo.minimoBurgers} burgers`]);
      if (r.pct) L.push([`Ej.: ${r.ref.nombre} simple`, `${money(r.carta)} → ${money(r.nuevo)}`]);
      if (q.aporte > 0) L.push(["La empresa paga", `${aportePct(q.aporte)} · ${money(r.emp)} por burger`], ["Cada persona paga", money(r.pers)]);
      L.push(["Costo para la empresa", q.aporte > 0 ? money(r.total) : "$0"]);
      if (q.aporte > 0) { const [a, b] = cuotas(r.total); L.push([`${aportePct(C.pago.senia)} al reservar`, money(a)], [`${aportePct(1 - C.pago.senia)} al terminar`, money(b)]); }
      total = r.total; ahorro = r.ahorroEquipo; totalTxt = "Aporte de la empresa";
      if (q.aporte > 0) extra = `<p class="porpers">La empresa cubre ${money(r.emp)} de cada burger simple clásica (${q.pers} burgers) y cada persona paga ${money(r.pers)}. El descuento vale para toda la carta, también veggie.</p>`;
      else if (r.ahorroEquipo > 0) extra = `<p class="porpers">Con ${q.pers} burgers simples clásicas, el equipo ahorra ${money(r.ahorroEquipo)}. El descuento vale para toda la carta, también veggie.</p>`;
      cta = "Armar el día del equipo";
      if (q.pers < C.diaEquipo.minimoBurgers) { ok = false; notas = `El mínimo es de ${C.diaEquipo.minimoBurgers} burgers.`; }
    }
    return { L, total, ahorro, extra, cta, porPers, notas, totalTxt, ahorroTxt, titulo, ok, conAporte: m === "equipo" && S.eq.aporte > 0, equipoMsg: m !== "evento" };
  }
  let selloPrevio = null;
  function renderResumen() {
    const R = resumen(), eq = S.modo === "equipo" && !R.conAporte; // eq = Día del equipo sin aporte: la empresa paga $0
    $("#resumen").innerHTML = `<h2>${R.titulo}</h2>
      <ul class="lineas">${R.L.map(l => `<li><span>${esc(l[0])}</span><span>${esc(l[1])}</span></li>`).join("")}</ul>
      ${eq || R.consulta ? "" : `<div class="total"><span>${R.totalTxt}</span><strong>${money(R.total)}</strong></div>`}
      ${R.ahorro > 0 ? `<div class="sello ${R.ahorro !== selloPrevio ? "golpe" : ""}">${S.modo === "equipo" ? "El equipo ahorra" : "Ahorrás"} ${money(R.ahorro)}${R.ahorroTxt}</div>` : ""}
      ${R.extra}${R.porPers ? `<p class="porpers">${R.porPers}</p>` : ""}
      ${R.notas ? `<p class="notas">${esc(R.notas)}</p>` : ""}
      <button type="button" class="cta" id="cta-main" ${R.ok ? "" : "disabled"}>${R.cta}</button>
      ${C.contacto ? `<p class="contacto">Hablás directo con <b>${esc(C.contacto)}</b>. El mensaje ya va armado con todo el detalle.</p>` : ""}
      <button type="button" class="cta-sec" id="cta-copy">Copiar cotización</button>
      ${R.equipoMsg && R.ok && !R.consulta ? `<button type="button" class="cta-sec" id="cta-eq">Copiar mensaje para tu equipo</button>` : ""}`;
    selloPrevio = R.ahorro;
    $("#bar").innerHTML = `<button type="button" class="bar__t" data-act="ver-detalle"><small>${R.consulta ? "Pedido grande" : !R.ok ? esc(R.notas) : eq ? "La empresa paga $0 · el equipo ahorra" : R.totalTxt + (R.ahorro > 0 && !R.ahorroTxt ? " · ahorrás " + money(R.ahorro) : "")}</small><strong>${R.consulta ? "Consultanos" : eq && R.ok ? money(R.ahorro) : eq ? "$0" : money(R.total)} <i>${R.ok ? "Ver detalle" : "Completar"}</i></strong></button>
      <button type="button" class="cta" id="cta-bar" ${R.ok ? "" : "disabled"}>${R.consulta ? "Consultar" : eq ? "Armar" : "Reservar"}</button>`;
  }

  // ---------- Mensaje de WhatsApp ----------
  function mensaje() {
    const m = S.modo, out = [], hola = `¡Hola${C.contacto ? " " + C.contacto : ""}!`;
    if (esGrande()) {
      const que = { evento: "unidades para un evento", voucher: "vouchers", equipo: "burgers para un día del equipo" }[m];
      const emp = ({ evento: S.empresa, voucher: S.vo.empresa, equipo: S.eq.empresa })[m].trim();
      out.push(`${hola} Quiero consultar por un pedido grande: ${cantDe(m)} ${que}.`, "");
      if (emp) out.push("*Empresa:* " + emp);
      if (m === "evento" && S.fecha) out.push("*Fecha:* " + S.fecha.split("-").reverse().join("/"));
      return out.join("\n");
    }
    if (m === "evento") {
      const e = S.ev, r = calcEvento(), emp = S.empresa.trim(), esJyq = e.opcion === "jyq";
      out.push(`${hola} Quiero reservar ${esJyq ? C.jyq.nombre : "burgers"} para un evento en Triple Frontera.`, "");
      if (emp) out.push("*Empresa o grupo:* " + emp);
      out.push("*Fecha:* " + (S.fecha ? S.fecha.split("-").reverse().join("/") : "a definir"));
      if (e.lugar !== "propio") { const s = C.espacios[e.lugar]; out.push(`*Lugar:* ${s.nombre}, ${[s.dir, s.zona].filter(Boolean).join(", ")}`); if (e.lugar === "casa") { out.push(`*Alquiler de la terraza:* ${money(r.alq)} (se abona aparte a La Casa Universitaria)`); if (e.barra) out.push("*Barra libre:* quiero que me coticen, para " + e.cant + " personas"); } }
      out.push("*Entrega:* " + (e.ent === "envio" ? "en el evento (envío a consultar según la distancia)" : `retiro en el local (${C.direccion})`));
      if (e.nota) out.push(e.nota);
      out.push("", "*Detalle del pedido*");
      if (esJyq) out.push(`- ${e.cant} × ${C.jyq.nombre} · ${r.jyq.v.nombre}: ${money(r.jyq.unit)} c/u = ${money(r.jyq.sub)}`);
      else {
        out.push(`${r.cantSel} burgers ${TAM[e.tam].toLowerCase()}s ${compTxt()}`);
        if (e.opcion === "una") out.push(`- ${e.cant} × ${byKey(e.una).nombre}: ${money(r.una.unit)} c/u = ${money(r.una.sub)}`);
        else r.mezcla.lineas.forEach(l => out.push(`- ${l.q} × ${l.i.nombre}: ${money(l.p)} c/u = ${money(l.p * l.q)}`));
      }
      out.push("");
      if (e.opcion !== "jyq" && r.pct) out.push(`Descuento por volumen: ${Math.round(r.pct * 100)}% (ya aplicado)`);
      if (servOn()) out.push(`Comida: ${money(r.sel.sub)}`, `${C.servido.nombre}: ${money(r.serv)}`);
      out.push(`*Total estimado${e.ent === "envio" ? " sin envío" : ""}: ${money(r.total)}*`);
      if (r.ahorro > 0) out.push(`Ahorro contra la carta${servOn() ? " en la comida" : ""}: ${money(r.ahorro)}`);
      out.push("*Forma de pago:* " + C.formaDePago.toLowerCase() + ", " + pagoTxt(r.total));
    } else if (m === "voucher") {
      const r = calcVoucher(), v = S.vo;
      out.push(`${hola} Quiero comprar vouchers de Triple Frontera para mi equipo.`, "");
      if (v.empresa.trim()) out.push("*Empresa:* " + v.empresa.trim());
      if (v.msg.trim()) out.push("*Mensaje en el voucher:* " + v.msg.trim());
      out.push("*Detalle del pedido*", `- ${v.cant} vouchers de burger ${TAM[v.tipo].toLowerCase()} + papas, a elección ${v.cat === "todas" ? "de toda la carta" : "entre las 4 clásicas"}: ${money(r.unit)} c/u`);
      out.push(`Descuento por cantidad: ${Math.round(r.pct * 100)}%`);
      if (v.aporte < 1) out.push(`La empresa paga el ${aportePct(v.aporte)} (${money(r.emp)} c/u) y cada persona paga ${money(r.pers)} al canjear`);
      out.push("", `*Total estimado${v.aporte < 1 ? " a pagar por la empresa" : ""}: ${money(r.total)}*`);
      if (r.ahorro > 0) out.push(`Ahorro contra la carta: ${money(r.ahorro)}`);
      out.push("*Forma de pago:* " + C.formaDePago.toLowerCase() + ", " + pagoTxt(r.total));
    } else {
      const r = calcEquipo(), q = S.eq;
      out.push(`${hola} Quiero armar un día del equipo con descuento en Triple Frontera.`, "");
      if (q.empresa.trim()) out.push("*Empresa:* " + q.empresa.trim());
      out.push(`*Día:* todos los ${q.dia}`, `*Cantidad:* ${q.pers} burgers`, `*Descuento:* ${Math.round(r.pct * 100)}% sobre toda la carta`);
      if (q.aporte > 0) out.push(`*La empresa paga:* ${aportePct(q.aporte)} (${money(r.emp)} por burger simple clásica); cada persona paga ${money(r.pers)}`, `*Costo estimado para la empresa:* ${money(r.total)}`, "*Forma de pago:* " + C.formaDePago.toLowerCase() + ", " + pagoTxt(r.total));
    }
    return out.join("\n");
  }
  const pagoTxt = total => { const [a, b] = cuotas(total); return `${aportePct(C.pago.senia)} al reservar (${money(a)}) y ${aportePct(1 - C.pago.senia)} al entregar (${money(b)})`; };
  // Texto para que la empresa se lo pase a su equipo
  function mensajeEquipo() {
    const dir = C.direccion;
    if (S.modo === "voucher") {
      const r = calcVoucher(), v = S.vo, quien = v.empresa.trim() || "La empresa";
      return `¡Hola equipo! ${quien} nos invita a cruzar la frontera con Triple Frontera: un Pase fronterizo para 1 burger ${TAM[v.tipo].toLowerCase()} con papas, ${v.cat === "todas" ? "a elección de toda la carta" : "a elección entre las 4 clásicas"}.` +
        (v.aporte < 1 ? ` La empresa pone ${money(r.emp)} y vos solo ${money(r.pers)}, que pagás al canjearlo.` : " Va por cuenta de la empresa.") +
        ` Canjealo en ${dir}. ${C.vouchers.validez}.${v.msg.trim() ? "\n" + v.msg.trim() : ""}`;
    }
    const r = calcEquipo(), q = S.eq, quien = q.empresa.trim() || "la empresa";
    return `¡Hola equipo! Todos los ${q.dia} tenemos beneficio en Triple Frontera (${dir}): ${Math.round(r.pct * 100)}% de descuento sobre la carta` +
      (q.aporte > 0 ? `, y ${quien} suma ${money(r.emp)} por burger: ${r.ref.nombre} simple te sale ${money(r.pers)} en vez de ${money(r.carta)}.` : `: ${r.ref.nombre} simple te sale ${money(r.nuevo)} en vez de ${money(r.carta)}.`);
  }
  function toast(t) { const d = document.createElement("div"); d.className = "toast"; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2200); }
  function enviar() {
    const base = C.whatsapp ? `https://wa.me/${C.whatsapp}` : "https://wa.me/";
    window.open(`${base}?text=${encodeURIComponent(mensaje())}`, "_blank", "noopener");
  }
  async function copiar(texto = mensaje(), aviso = "Cotización copiada") {
    try { await navigator.clipboard.writeText(texto); toast(aviso); }
    catch { toast("No se pudo copiar"); }
  }

  // ---------- Render general ----------
  function render() {
    // Al re-dibujar se conserva el foco del teclado en el botón usado
    const f = document.activeElement, k = f && f.tagName === "BUTTON" && !f.id && Object.keys(f.dataset).length
      ? "button" + Object.entries(f.dataset).map(([n, v]) => `[data-${n}="${CSS.escape(v)}"]`).join("") : "";
    dibujar();
    if (k && !document.contains(f)) $(k)?.focus({ preventScroll: true });
  }
  function dibujar() {
    $$("[data-panel]").forEach(p => p.hidden = p.dataset.panel !== S.modo);
    $$(".modo").forEach(b => { const on = b.dataset.modo === S.modo; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; });
    $$("#eq-dias .chip").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.dia === S.eq.dia)));
    if (S.modo === "evento") renderEvento();
    if (S.modo === "voucher") renderVoucher();
    if (S.modo === "equipo") renderEquipo();
    renderResumen();
  }
  const setVal = (sel, v) => { const el = $(sel); if (el && document.activeElement !== el) el.value = v; };

  function setCantEvento(n) {
    S.ev.cant = clamp(n, C.minimoEvento);
    if (!S.ev.mixTocado) S.ev.mix = repartir(S.ev.cant);
    setVal("#ev-cant", S.ev.cant); render();
  }

  // Lleva al comienzo del formulario (debajo de la portada)
  function irA(el) {
    const suave = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: suave ? "smooth" : "auto", block: "start" });
  }
  const irAlInicio = () => irA($(".modos"));

  // ---------- Eventos ----------
  document.addEventListener("click", ev => {
    const t = ev.target.closest("button"); if (!t) return;
    const d = t.dataset;
    if (d.modo) { S.modo = d.modo; render(); irAlInicio(); return; }
    if (d.act === "ev-cant") return setCantEvento(Math.min(S.ev.cant + Number(d.d), C.maximoEvento));
    if (d.act === "vo-cant") { S.vo.cant = clamp(S.vo.cant + Number(d.d), C.vouchers.minimo, C.vouchers.maximo); setVal("#vo-cant", S.vo.cant); return render(); }
    if (d.act === "eq-pers") { S.eq.pers = clamp(S.eq.pers + Number(d.d), C.diaEquipo.minimoBurgers, C.diaEquipo.maximoBurgers); setVal("#eq-pers", S.eq.pers); return render(); }
    if (d.vaporte) { S.vo.aporte = Number(d.vaporte); return render(); }
    if (d.eaporte !== undefined) { S.eq.aporte = Number(d.eaporte); return render(); }
    if (t.id === "cta-eq") return copiar(mensajeEquipo(), "Mensaje copiado");
    if (d.barra) { S.ev.barra = !S.ev.barra; return render(); }
    if (d.act === "imprimir") return window.print();
    if (d.lugar || d.irLugar) { // elegir un espacio implica que las llevamos nosotros; en Vidón las bebidas son del bar
      const l = d.lugar || d.irLugar; S.ev.lugar = l;
      if (l !== "propio") { S.ev.ent = "envio"; if (l === "vidon") S.ev.comp = "papas"; }
      if (d.irLugar) { S.modo = "evento"; render(); return irA($("#ev-lugar-card")); }
      return render();
    }
    if (d.act === "abrir-mix") { S.ev.mixAbierto = true; return render(); }
    if (d.act === "cerrar-mix") { S.ev.mixAbierto = false; render(); return irA($("#ev-builder")); }
    if (d.act === "ver-detalle") return irA(resumen().ok ? $("#resumen") : S.modo === "evento" && S.ev.cant >= C.minimoEvento ? $("#ev-builder") : $(`[data-panel="${S.modo}"]`));
    if (d.act === "repartir") { S.ev.mix = repartir(S.ev.cant); S.ev.mixTocado = false; return render(); }
    if (d.cant && t.closest("#ev-chips")) return setCantEvento(Number(d.cant));
    if (d.cant && t.closest("#vo-chips")) { S.vo.cant = Number(d.cant); setVal("#vo-cant", S.vo.cant); return render(); }
    if (d.tam) { S.ev.tam = d.tam; return render(); }
    // Servir implica ir al evento: las dos opciones se mantienen coherentes.
    if (d.comp) { S.ev.comp = d.comp; return render(); }
    if (d.act === "quitar-nota") { S.ev.nota = ""; return render(); }
    if (d.ent) { S.ev.ent = d.ent; if (d.ent === "retiro") S.ev.servido = false; return render(); }
    if (d.servido) { S.ev.servido = d.servido === "1"; if (S.ev.servido) S.ev.ent = "envio"; return render(); }
    if (d.opcion) { // al ocultarse o aparecer campos de arriba, la tarjeta tocada queda en el mismo lugar
      const y = t.getBoundingClientRect().top; S.ev.opcion = d.opcion; render();
      const n = $(`[data-opcion="${d.opcion}"]`); if (n) scrollBy(0, n.getBoundingClientRect().top - y); return;
    }
    if (d.jyq) { S.ev.jyq = d.jyq; return render(); }
    if (d.una) { S.ev.una = d.una; return render(); }
    if (d.mix) { const k = d.mix; S.ev.mix[k] = Math.max(0, (S.ev.mix[k] || 0) + Number(d.d)); S.ev.mixTocado = true; return render(); }
    if (d.vtipo) { S.vo.tipo = d.vtipo; return render(); }
    if (d.vcat) { S.vo.cat = d.vcat; return render(); }
    if (d.dia) { S.eq.dia = d.dia; return render(); }
    if (t.id === "eq-llevar") { // pasa a Evento con el día, la cantidad y la entrega ya cargados
      S.ev.nota = `Es para un día fijo: todos los ${S.eq.dia}.`; S.modo = "evento"; S.ev.ent = "envio";
      if (S.eq.empresa) { S.empresa = S.eq.empresa; setVal("#empresa", S.empresa); }
      setCantEvento(S.eq.pers); irAlInicio();
      toast(`Pasamos a Evento: ${S.eq.pers} burgers para los ${S.eq.dia}, con envío`); return;
    }
    if (t.id === "cta-main" || t.id === "cta-bar") return enviar();
    if (t.id === "cta-copy") return copiar();
  });

  // Flechas del teclado para pasar entre Evento, Vouchers y Día del equipo
  $(".modos").addEventListener("keydown", ev => {
    const paso = { ArrowRight: 1, ArrowLeft: -1 }[ev.key]; if (!paso) return;
    const tabs = $$(".modo"), n = tabs[(tabs.indexOf(ev.target.closest(".modo")) + paso + tabs.length) % tabs.length];
    ev.preventDefault(); S.modo = n.dataset.modo; render(); n.focus();
  });

  document.addEventListener("input", ev => {
    const t = ev.target;
    if (t.id === "empresa") { S.empresa = t.value; return; }
    if (t.id === "fecha") { S.fecha = t.value; return renderFecha(); }
    if (t.id === "ev-cant") { S.ev.cant = clamp(t.value, 0); if (!S.ev.mixTocado) S.ev.mix = repartir(S.ev.cant); return render(); }
    if (t.id === "vo-cant") { S.vo.cant = clamp(t.value, 0); return render(); }
    if (t.id === "vo-empresa") { S.vo.empresa = t.value; return renderVoucher(), renderResumen(); }
    if (t.id === "vo-msg") { S.vo.msg = t.value; return renderVoucher(); }
    if (t.id === "eq-empresa") { S.eq.empresa = t.value; return; }
    if (t.id === "eq-pers") { S.eq.pers = clamp(t.value, 0); return render(); }
    if (t.dataset.mixinput) { S.ev.mix[t.dataset.mixinput] = clamp(t.value, 0); S.ev.mixTocado = true; const k = t.dataset.mixinput; render(); const n = $(`[data-mixinput="${k}"]`); if (n) { n.focus(); n.setSelectionRange?.(n.value.length, n.value.length); } }
  });
  // Tocar un número lo selecciona entero, así se escribe encima; Enter cierra el teclado
  document.addEventListener("focusin", ev => { if (ev.target.type === "number") ev.target.select(); });
  document.addEventListener("keydown", ev => { if (ev.key === "Enter" && ev.target.tagName === "INPUT") ev.target.blur(); });
  // La barra fija se va cuando la cotización ya está a la vista
  new IntersectionObserver(([x]) => $("#bar").classList.toggle("is-off", x.isIntersecting || x.boundingClientRect.top < 0),
    { rootMargin: "0px 0px -180px 0px" }).observe($("#resumen"));

  // Al salir de un campo numérico vacío, volver a un valor válido
  document.addEventListener("change", ev => {
    const t = ev.target;
    if (t.id === "ev-cant") setCantEvento(clamp(t.value, 1));
    if (t.id === "vo-cant") { S.vo.cant = clamp(t.value, C.vouchers.minimo); setVal("#vo-cant", S.vo.cant); render(); }
    if (t.id === "eq-pers") { S.eq.pers = clamp(t.value, C.diaEquipo.minimoBurgers); setVal("#eq-pers", S.eq.pers); render(); }
  });

  // ---------- Marca / personalización ----------
  function initMarca() {
    const q = new URLSearchParams(location.search), key = (q.get("marca") || "").toLowerCase(), m = Object.hasOwn(C.marcas, key) ? C.marcas[key] : null;
    const nombre = m ? m.nombre : (q.get("empresa") || "").slice(0, 60);
    if (!nombre) return;
    $("#marca-x").hidden = false;
    const img = $("#marca-logo"), txt = $("#marca-nombre");
    txt.textContent = nombre;
    if (m && m.logo) {
      img.src = m.logo; img.alt = nombre; img.hidden = false;
      img.onerror = () => { img.hidden = true; txt.hidden = false; };
    } else txt.hidden = false;
    document.title = `Cotizador · Triple Frontera × ${nombre}`;
    S.empresa = nombre; S.vo.empresa = nombre; S.eq.empresa = nombre;
    $("#empresa").value = nombre; $("#vo-empresa").value = nombre; $("#eq-empresa").value = nombre;
  }

  $$(".js-ig").forEach(a => a.href = "https://www.instagram.com/" + C.instagram.replace("@", "") + "/");
  $$(".js-ig-txt").forEach(x => x.textContent = C.instagram);
  $("#p-num").textContent = C.burgersVendidas; $("#p-ventas").hidden = !C.burgersVendidas;
  $("#p-logro-t").textContent = C.logro.titulo; $("#p-logro-d").textContent = C.logro.detalle; $("#p-logro").hidden = !C.logro.titulo;
  $("#pie-logro").textContent = C.logro.titulo ? `${C.logro.titulo}. ${C.logro.detalle}` : "";
  $("#foot-dir").textContent = C.direccion;
  $$(".js-dir").forEach(x => x.textContent = C.direccion);
  $$(".js-wa-num").forEach(x => x.textContent = C.whatsapp.replace(/^(\d{2})(\d)(\d{4})(\d+)$/, "+$1 $2 $3 $4"));
  const hoy = new Date(); $("#fecha").min = [hoy.getFullYear(), hoy.getMonth() + 1, hoy.getDate()].map(n => String(n).padStart(2, "0")).join("-");
  $$(".js-minimo").forEach(x => x.textContent = C.minimoEvento);
  $$(".js-min-equipo").forEach(x => x.textContent = C.diaEquipo.minimoBurgers);
  $$(".js-dias").forEach(x => x.textContent = DIAS_HAB);
  $$("[data-cap]").forEach(x => x.textContent = C.espacios[x.dataset.cap].capacidad);
  $$(".js-wa").forEach(a => a.href = (C.whatsapp ? `https://wa.me/${C.whatsapp}` : "https://wa.me/") + "?text=" + encodeURIComponent(a.dataset.msg));
  $$(".js-maximo").forEach(x => x.textContent = C.maximoEvento);
  $$(".js-min-vo").forEach(x => x.textContent = C.vouchers.minimo);
  $$(".js-max-vo").forEach(x => x.textContent = C.vouchers.maximo);
  $$(".js-max-equipo").forEach(x => x.textContent = C.diaEquipo.maximoBurgers);
  initMarca();
  restaurar();
  render();
  vigilarVersion();

  // ---------- Aviso de versión nueva ----------
  // Si se publican cambios con la página abierta, aparece un aviso para actualizar.
  // Compara las huellas (ETag) de los archivos publicados: no hay número que mantener a mano.
  function restaurar() {
    let g; try { g = JSON.parse(sessionStorage.getItem("tf-estado")); sessionStorage.removeItem("tf-estado"); } catch { return; }
    if (!g || typeof g !== "object") return;
    const mezclar = (dst, src) => { if (src && typeof src === "object") Object.keys(dst).forEach(k => { if (k in src && typeof src[k] === typeof dst[k] && (typeof dst[k] !== "object" || k === "mix")) dst[k] = src[k]; }); };
    mezclar(S, g); mezclar(S.ev, g.ev); mezclar(S.vo, g.vo); mezclar(S.eq, g.eq);
    // Lo que ya no exista en la versión nueva vuelve a su valor por defecto
    if (!["evento", "voucher", "equipo"].includes(S.modo)) S.modo = "evento";
    if (!byKey(S.ev.una)) S.ev.una = CLASICAS[0].key;
    if (S.ev.lugar !== "propio" && !C.espacios[S.ev.lugar]) S.ev.lugar = "propio";
    if (!C.vouchers.categorias.some(x => x.id === S.vo.cat)) S.vo.cat = C.vouchers.categorias[0].id;
    if (!C.vouchers.tipos.some(x => x.id === S.vo.tipo)) S.vo.tipo = C.vouchers.tipos[0].id;
    if (!C.jyq.variantes.some(x => x.id === S.ev.jyq)) S.ev.jyq = C.jyq.variantes[0].id;
    const mix = {}; ITEMS.forEach(i => { const n = Number(S.ev.mix[i.key]); if (n > 0) mix[i.key] = Math.floor(n); }); S.ev.mix = mix;
    [["#empresa", S.empresa], ["#fecha", S.fecha], ["#ev-cant", S.ev.cant], ["#vo-cant", S.vo.cant], ["#vo-empresa", S.vo.empresa], ["#vo-msg", S.vo.msg], ["#eq-empresa", S.eq.empresa], ["#eq-pers", S.eq.pers]]
      .forEach(([sel, v]) => { const el = $(sel); if (el) el.value = v; });
    renderFecha();
    if (g.y > 0) requestAnimationFrame(() => scrollTo(0, g.y));
  }
  function vigilarVersion() {
    if (location.protocol === "file:" || !window.fetch) return;
    const archivos = ["./", "app.js", "config.js", "styles.css"];
    const huella = () => Promise.all(archivos.map(a => fetch(a, { method: "HEAD", cache: "no-store" })
      .then(r => r.ok ? (r.headers.get("etag") || r.headers.get("last-modified") || "") : "")))
      .then(x => x.join("|")).catch(() => "");
    let base = "", ultima = 0, avisado = false;
    huella().then(h => { base = h; });
    const revisar = () => {
      if (avisado || !base || document.hidden || Date.now() - ultima < 60000) return;
      ultima = Date.now();
      huella().then(h => { if (h && !h.includes("||") && !h.startsWith("|") && h !== base) { avisado = true; avisar(); } });
    };
    document.addEventListener("visibilitychange", revisar);
    setInterval(revisar, 5 * 60000);
  }
  function avisar() {
    const a = document.createElement("div");
    a.className = "nueva"; a.setAttribute("role", "status");
    a.innerHTML = `<p><b>Hay nuevos cambios</b> en el cotizador.</p><button type="button" class="nueva__ok">Actualizar</button><button type="button" class="nueva__x" aria-label="Cerrar aviso">×</button>`;
    a.querySelector(".nueva__ok").onclick = () => {
      try { sessionStorage.setItem("tf-estado", JSON.stringify({ ...S, y: scrollY })); } catch {}
      location.reload();
    };
    a.querySelector(".nueva__x").onclick = () => a.remove();
    document.body.append(a);
  }

  // Contenido extra que solo aparece en el PDF (se arma desde config.js).
  (function pdfInfo() {
    const pct = x => Math.round(x * 100) + "%";
    const esc2 = a => a.map(x => `<li>${x}</li>`).join("");
    const esc_ = C.escalonesEvento, V = C.vouchers;
    const rango = (arr, i, max) => i < arr.length - 1 ? `${arr[i].desde} a ${arr[i + 1].desde - 1}` : `${arr[i].desde} a ${max}`;
    const tabla = (arr, max, unidad) => arr.map((e, i) => `${rango(arr, i, max)} ${unidad}: <b>${pct(e.pct)}</b> de descuento`);
    $("#pdf-pasos").innerHTML = [
      ["Elegí", "Evento, vouchers para tu equipo o Día del equipo."],
      ["Cotizá", "Armás el pedido en la web y ves al instante el precio y cuánto ahorrás."],
      ["Reservá", `Confirmamos por WhatsApp con ${DIAS_HAB} días hábiles de anticipación. Se abona el ${pct(C.pago.senia)} para reservar.`],
      ["Disfrutá", `Entregamos o servimos las burgers y se abona el ${pct(1 - C.pago.senia)} restante. Pago por transferencia.`],
    ].map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join("");
    const opc = [
      ["Evento", [
        `De ${C.minimoEvento} a ${C.maximoEvento} burgers, las que elijan, con papas.`,
        ...tabla(esc_, C.maximoEvento, "burgers"),
        "Las retirás en el local o las llevamos al lugar (envío a cotizar según la distancia).",
        `Opción "${C.servido.nombre}": ${C.servido.desc} Desde ${C.servido.minimoUnidades} unidades.`,
      ]],
      ["Vouchers", [
        `El Pase fronterizo: de ${V.minimo} a ${V.maximo} vouchers para regalar, cada persona elige su burger.`,
        ...tabla(V.escalones, V.maximo, "vouchers"),
        "Simple o doble con papas, las 4 clásicas o toda la carta.",
        V.validez + ". La empresa puede pagar todo o una parte, y cada persona el resto al canjear.",
      ]],
      ["Día del equipo", [
        `Un día fijo de la semana con descuento para tus empleados, de ${C.diaEquipo.minimoBurgers} a ${C.diaEquipo.maximoBurgers} burgers.`,
        "Mismo descuento por cantidad que en eventos.",
        "Sin costo para la empresa, o con un aporte: puede cubrir 50%, 70% o 100% de cada burger.",
      ]],
    ];
    $("#pdf-opciones").innerHTML = opc.map(([t, l]) => `<article class="pcard"><h3>${t}</h3><ul class="pdf-lista">${esc2(l)}</ul></article>`).join("");
    const filas = C.variedades.map(v => `<article class="pdf-burger"><img src="${esc(v.foto)}" alt="${esc(v.nombre)}" width="160" height="160"><div><h3>${esc(v.nombre)}</h3><p>${esc(v.desc)}</p><p class="pdf-precios">Simple <b>${money(v.precios.simple)}</b> · Doble <b>${money(v.precios.doble)}</b> · Triple <b>${money(v.precios.triple)}</b></p>${v.veggie ? `<p class="pdf-veggie">Versión veggie desde ${money(v.veggie.simple)}</p>` : ""}</div></article>`);
    filas.push(`<article class="pdf-burger"><img src="${esc(C.jyq.foto)}" alt="${esc(C.jyq.nombre)}" width="160" height="160"><div><h3>${esc(C.jyq.nombre)}</h3><p>${esc(C.jyq.desc)}</p><p class="pdf-precios">${C.jyq.variantes.map(x => `${esc(x.nombre)} <b>${money(x.precio)}</b>`).join(" · ")}</p></div></article>`);
    $("#pdf-carta").innerHTML = filas.join("");
    const base = C.variedades[0].precios.simple;
    $("#pdf-ej").innerHTML = esc_.map(e => { const u = disc(base, e.pct); return `<div class="pdf-ej__c"><b>${e.desde} burgers</b><span>Carta ${money(base * e.desde)}</span><span>Descuento ${pct(e.pct)}</span><strong>${money(u * e.desde)}</strong><span>${money(u)} cada una · ahorrás ${money((base - u) * e.desde)}</span></div>`; }).join("");
  })();

  // El PDF muestra todas las respuestas, aunque el acordeón esté cerrado.
  let abiertas = [];
  window.addEventListener("beforeprint", () => { abiertas = [...document.querySelectorAll(".faq details")].filter(x => x.open); document.querySelectorAll(".faq details").forEach(x => { x.open = true; }); });
  window.addEventListener("afterprint", () => { document.querySelectorAll(".faq details").forEach(x => { x.open = abiertas.includes(x); }); });
})();
