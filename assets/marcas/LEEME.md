# Logos de marcas (cotizador personalizado)

1. Guardá el logo de la empresa acá (SVG o PNG con fondo transparente, preferentemente blanco o claro porque el fondo es negro). Ej: `miempresa.svg`.
2. Agregalo en `config.js`, dentro de `marcas`: `miempresa: { nombre: "Mi Empresa", logo: "assets/marcas/miempresa.svg" }`.
3. Compartí el link con `?marca=miempresa` al final. Ej: `https://tu-sitio.netlify.app/?marca=miempresa`.

Si el logo no existe, se muestra el nombre en texto. Sin `?marca=`, el cotizador sale general.
Para un nombre suelto sin configurar: `?empresa=Nombre%20de%20la%20empresa`.
Regla de la marca: no poner el nombre ni logo de un cliente sin su permiso.
