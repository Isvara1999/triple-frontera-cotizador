/*
 * Datos de ESTE presupuesto (cumpleaños). Se edita acá; los precios salen de ../config.js.
 * Esta página no está enlazada en ningún lado: solo entra quien tenga el link exacto.
 */
window.TF_CUMPLE = {
  minimo: 30, // Mínimo de burgers de este presupuesto.
  nombre: "", // Nombre de la mamá (también se puede escribir en la página).
  cumple: "25 de diciembre", // Día del cumpleaños.
  fecha: "2026-12-26", // Día del festejo / entrega.
  // Mezcla sugerida de 30, según el mix de ventas de Triple Frontera (Notion, 14-oct-2026):
  // Cochina 26%, Peruanita 23%, Gringa 16%, Cebolla 14%, Triple Frontera 14%, Full Cheddar 7%.
  // La Guará no estaba en esa muestra, por eso arranca en 0 (se puede sumar en la página).
  mezcla: { "cochina": 8, "peruanita": 7, "gringa": 5, "cebolla": 4, "triple-frontera": 4, "full-cheddar": 2, "guara": 0 },
  populares: ["cochina", "peruanita"], // Se marcan como "Más pedida".
};
