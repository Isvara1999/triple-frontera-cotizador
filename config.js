/*
 * Triple Frontera · Cotizador de eventos — CONFIGURACIÓN
 * Todo lo que cambia (precios, descuentos, número, marcas) vive acá.
 * Este archivo es público: no escribir acá costos, márgenes ni notas internas.
 * Precios de carta al 10/12/2026.
 */
window.TF_CONFIG = {
  // Número del local en formato internacional sin + ni espacios (ej: 5493510000000).
  // Vacío = el botón abre WhatsApp para elegir contacto.
  whatsapp: "5493544562445",
  contacto: "Isvara", // Quién atiende: sale en el saludo y debajo del botón.
  instagram: "@triple.frontera.ar",
  // Confianza: se muestra debajo de la portada. Vacío = no aparece.
  burgersVendidas: "+2.000", // Actualizar cuando crezca.
  logro: { titulo: "Llegamos a cuartos de final del Mundial de Hamburgueserías 2026", detalle: "Entre 82 de Córdoba, siendo solo 3 en todo el negocio y con menos de un mes abiertos." },
  direccion: "Ituzaingó 612, Nueva Córdoba",

  // De las propuestas: variedades y cantidades a más tardar 3 días hábiles antes.
  anticipacionDiasHabiles: 3,
  minimoEvento: 20,
  maximoEvento: 100, // Más de esto no se cotiza acá: se consulta por WhatsApp.

  // Burger sin papas y con gaseosa = carta - papas + gaseosa (precios sueltos de carta, 10/12/2026).
  precioPapas: 2900,
  precioGaseosa: 3000,
  // El envío no tiene precio fijo: se consulta según la distancia y no se suma al total.

  // Servicio en el evento: recargo sobre el valor de la comida (sin envío).
  servido: {
    recargo: 0.25,
    minimoUnidades: 50,
    minimoMonto: 100000, // Mínimo del servicio.
    nombre: "Servido con historia",
    desc: "Vamos a tu evento, servimos y les contamos la historia de Triple Frontera, de cada producto y de sus sabores.",
  },

  formaDePago: "Transferencia",
  // Siempre en dos cuotas: senia = parte que se paga al reservar; el resto, al entregar.
  pago: { senia: 0.5 },
  // Cuánto de cada voucher / burger del Día del equipo paga la empresa; el resto lo paga cada persona.
  aportes: [
    { pct: 1, nombre: "100%" },
    { pct: 0.7, nombre: "70%" },
    { pct: 0.5, nombre: "50%" },
  ],

  // Descuento por volumen sobre la carta (burgers). Igual para una o varias variedades.
  escalonesEvento: [
    { desde: 20, pct: 0.05 },
    { desde: 50, pct: 0.1 },
    { desde: 100, pct: 0.15 },
  ],
  topeConGaseosa: 0.1, // Con gaseosa no se pasa de este descuento.

  // Escalones por cantidad de vouchers.
  vouchers: {
    minimo: 10,
    maximo: 100,
    escalones: [
      { desde: 10, pct: 0.05 },
      { desde: 25, pct: 0.1 },
      { desde: 50, pct: 0.15 },
    ],
    // El valor de carta de cada voucher es el de la burger más cara que se puede elegir con él.
    tipos: [
      { id: "simple", nombre: "Simple + papas" },
      { id: "doble", nombre: "Doble + papas" },
    ],
    categorias: [
      { id: "clasicas", nombre: "Las 4 clásicas", nota: "Triple Frontera, Gringa, Cebolla o Full Cheddar, también veggie." },
      { id: "todas", nombre: "Toda la carta", nota: "Cualquier burger de la carta, también veggie." },
    ],
    validez: "Válido por 60 días",
  },

  // Descuento semanal para empleados (lunes a viernes). Usa los mismos escalones que los eventos.
  diaEquipo: { minimoBurgers: 20, maximoBurgers: 100 },

  // Variedades. precios = carta (burger con papas). veggie = versión veggie (opcional).
  // unaVariedad: entra en la Opción 1 (las 4 clásicas de las propuestas).
  // Lo que llevan todas (se muestra una vez arriba de las variedades).
  incluyenTodas: "Cada burger lleva medallones smash de 120 g con cheddar fundido (2 fetas por medallón), pan tostado y papas fritas. Simple, doble o triple: 1, 2 o 3 medallones. También hay versiones veggie.",
  veggieNota: "Cambian la carne por un medallón vegetariano: no llevan carne, panceta ni jamón. Son vegetarianas, no veganas, porque el medallón lleva huevo y las burgers llevan cheddar.",
  variedades: [
    { id: "triple-frontera", nombre: "La Triple Frontera", foto: "assets/burgers/triple-frontera.jpg", fotoVeggie: "assets/burgers/triple-frontera-veggie.jpg", unaVariedad: true,
      desc: "Las 3 salsas de 3 países: guasacaca, huancaína y mayo chimi.", incluye: "Nuestra firma: 3 salsas de 3 países. Guasacaca venezolana, crema de ají amarillo peruana (no pica) y mayo chimi cordobesa.",
      precios: { simple: 11500, doble: 17000, triple: 21300 }, veggie: { simple: 9100, doble: 11200, triple: 14000 } },
    { id: "gringa", nombre: "La Gringa", foto: "assets/burgers/gringa.jpg", fotoVeggie: "assets/burgers/gringa-veggie.jpg", unaVariedad: true,
      desc: "Tomate, lechuga y mil islas. Verde, rojo y naranja.", incluye: "La clásica y fresca: lechuga, tomate y salsa Mil Islas.",
      precios: { simple: 11500, doble: 16100, triple: 20600 }, veggie: { simple: 9000, doble: 11200, triple: 13500 } },
    { id: "cebolla", nombre: "La Cebolla", foto: "assets/burgers/cebolla.jpg", fotoVeggie: "assets/burgers/cebolla-veggie.jpg", unaVariedad: true,
      desc: "Cebolla desbordando y mayo de ajo.", incluye: "Cebolla smasheada sobre el medallón en la plancha hasta dorarse, con mayo de ajo.",
      precios: { simple: 11500, doble: 15700, triple: 20500 }, veggie: { simple: 9000, doble: 10800, triple: 13100 } },
    { id: "full-cheddar", nombre: "La Full Cheddar", foto: "assets/burgers/full-cheddar.jpg", fotoVeggie: "assets/burgers/full-cheddar-veggie.jpg", unaVariedad: true,
      desc: "Avalancha de cheddar.", incluye: "Para fanáticos del queso: 3 fetas de cheddar fundido por medallón y mayo de ajo.",
      precios: { simple: 11500, doble: 16600, triple: 21900 }, veggie: { simple: 9000, doble: 11700, triple: 14400 } },
    { id: "peruanita", nombre: "La Peruanita", foto: "assets/burgers/peruanita.jpg", fotoVeggie: "assets/burgers/peruanita-veggie.jpg", unaVariedad: false,
      desc: "Ají amarillo, lomo saltado y lluvia de papas.", incluye: "Sabor a lomo saltado peruano: glaseado lomo saltado, crema de ají amarillo (no pica), cebolla caramelizada, tomate, cilantro, lluvia de papas y mayo de ajo.",
      precios: { simple: 13500, doble: 18500, triple: 24400 }, veggie: { simple: 11200, doble: 13600, triple: 16200 } },
    { id: "cochina", nombre: "La Cochina", foto: "assets/burgers/cochina.jpg", unaVariedad: false,
      desc: "Panceta crujiente.", incluye: "Panceta crujiente y mayo de ajo. Simple y contundente.",
      precios: { simple: 14100, doble: 18800, triple: 23400 } },
    { id: "guara", nombre: "La Guara", foto: "assets/burgers/guara.jpg", fotoVeggie: "assets/burgers/guara-veggie.jpg", unaVariedad: false,
      desc: "Panceta, plátano maduro y lluvia de papas.", incluye: "Dulce y salada: panceta, plátano maduro, lechuga, tomate, salsa Mil Islas y lluvia de papas.",
      precios: { simple: 14400, doble: 19000, triple: 23700 }, veggie: { simple: 12200, doble: 14400, triple: 16200 } },
  ],

  // JyQ Frontera: sándwich para eventos. precio = empresas/eventos (final, sin otro descuento); carta = precio de lista. No lleva papas.
  jyq: {
    nombre: "JyQ Frontera", foto: "assets/burgers/jyq-frontera.jpg",
    desc: "El pan de nuestras burgers, jamón, doble queso, lechuga y Mil Islas.",
    variantes: [
      { id: "sandwich", nombre: "Sándwich", carta: 4000, precio: 3500 },
      { id: "combo", nombre: "Sándwich + gaseosa", carta: 6000, precio: 5500 },
    ],
  },

  // Espacios aliados para el evento. capacidad = personas.
  espacios: {
    casa: { nombre: "La Casa Universitaria", zona: "Nueva Córdoba", dir: "Buenos Aires 1120", capacidad: 40, maps: "https://maps.app.goo.gl/9nE4cHM1CimnkHmt9",
      // Terraza: precio por persona con un mínimo de personas (con menos de 10 se paga el mínimo: $50.000).
      alquiler: { porPersona: 5000, minimoPersonas: 10 },
      nota: "Terraza: $5.000 por persona, mínimo 10 personas (con menos, $50.000). Se abona aparte a La Casa Universitaria, que cobra y factura su parte. Barra libre opcional, a cotizar según la cantidad de personas." },
    vidon: { nombre: "Vidón Bar", zona: "Alta Córdoba", dir: "Miguel de Cervantes 725", capacidad: 100, maps: "https://maps.app.goo.gl/tGzFejuxwX6io4gT7",
      nota: "Se pueden consumir nuestras hamburguesas y las bebidas del bar. Para más información, consultar." },
  },

  // Personalización por marca: abrir el link con ?marca=miempresa
  // Logo: poner el archivo en assets/marcas/ (ver LEEME.md de esa carpeta).
  marcas: {
    // miempresa: { nombre: "Mi Empresa", logo: "assets/marcas/miempresa.svg" },
  },
};
