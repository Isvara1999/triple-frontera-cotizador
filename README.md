# Triple Frontera – Cotizador de eventos

Cotizador web de **Triple Frontera**, hamburguesería de Nueva Córdoba (Argentina) que une sabores de Venezuela, Argentina y Perú. Una empresa arma su pedido, ve al instante cuánto paga y cuánto ahorra, y lo manda por WhatsApp con todo el detalle ya escrito.

**Sitio:** https://triplefrontera-eventos.netlify.app

HTML, CSS y JavaScript puros: sin frameworks, sin dependencias y sin build.

![Captura del cotizador en computadora](docs/captura.png)

<img src="docs/captura-celular.png" alt="Captura del cotizador en celular" width="300">

## Por qué lo hice

Cotizar un evento por chat lleva muchos mensajes: cuántos son, qué comen, con papas o sin papas, quién lo lleva, cuánto sale. El cotizador busca:

- **Responder el precio al instante**, sin esperar a que alguien conteste.
- **Mostrar el ahorro**: cada opción compara el precio de evento con el de carta.
- **Que el mensaje llegue completo**: cantidad, variedades, entrega, fecha y total, listos para confirmar.
- **Que el equipo cambie precios sin programar**: todo vive en un solo archivo, `config.js`.

> Alcance: la cotización es estimada y la confirma el local. No hay base de datos, cuentas ni pagos en línea.

## Qué se puede cotizar

| Sección | Para qué sirve | Mínimo |
|---|---|---|
| **Evento** | Burgers o sándwiches para un encuentro, con retiro o envío | 20 unidades |
| **Vouchers** | Vales para regalarle al equipo, para las 4 clásicas o toda la carta, con vista previa | 10 vouchers |
| **Día del equipo** | Un día fijo de la semana con descuento para los empleados en toda la carta, con los mismos escalones que los eventos | 20 burgers |

## Funciones

- **Tres formas de elegir:** cada uno la suya (mezcla), una variedad para todos, o el sándwich JyQ Frontera.
- **Descuento por cantidad:** 5% desde 20, 10% desde 50 y 15% desde 100 unidades. Con gaseosa el tope es 10%.
- **Aviso de escalón:** si sumar unas pocas unidades baja el total, lo dice. Ejemplo: con 49 burgers, *"Sumá 1 más y pagás $19.050 menos en total"*.
- **Con papas o con gaseosa**, tamaño simple o doble, y versiones veggie.
- **Servido con historia:** el equipo va al evento, sirve y cuenta la historia de cada producto. Suma 25% sobre la comida, desde 50 unidades y con un mínimo de $100.000.
- **Mensaje de WhatsApp armado** con el detalle completo, y botón para copiar la cotización.
- **Link personalizado por empresa** con `?empresa=Nombre`, o con logo usando `?marca=clave`.
- **Pensado para el celular:** barra fija con el total, campos numéricos y botones grandes.

## Cómo correrlo

No hay nada que instalar. Se puede abrir `index.html` con doble clic o servir la carpeta:

```bash
git clone https://github.com/Isvara1999/triple-frontera-cotizador.git
cd triple-frontera-cotizador
npx serve .
```

## Cómo cambiar precios y textos

Todo está en [`config.js`](config.js):

| Qué cambiar | Campo |
|---|---|
| Precios de carta | `variedades[].precios` y `variedades[].veggie` |
| Descuentos por cantidad | `escalonesEvento` y `vouchers.escalones` |
| Mínimos | `minimoEvento`, `vouchers.minimo`, `diaEquipo.minimoBurgers` |
| Servicio en el evento | `servido` |
| Sándwich JyQ Frontera | `jyq.variantes` |
| WhatsApp y quién atiende | `whatsapp` y `contacto` |
| Datos de confianza de la portada | `burgersVendidas` y `logro` (vacío = no aparece) |

Ese archivo se publica con el sitio: no debe contener costos, márgenes ni notas internas.

Para sumar el logo de una empresa, ver [`assets/marcas/LEEME.md`](assets/marcas/LEEME.md).

## Estructura

```
├── index.html     # estructura de la página y textos fijos
├── styles.css     # identidad visual, con los colores como variables CSS
├── config.js      # precios, descuentos, mínimos y contacto
├── app.js         # estado, cálculos, render y mensaje de WhatsApp
├── assets/        # fotos, logos y tipografías alojadas en el propio sitio
├── docs/          # capturas de este README
├── _headers       # cabeceras de seguridad y caché para Netlify
└── netlify.toml   # carpeta de publicación
```

## Decisiones de diseño

- **Sin framework.** Es una sola pantalla y la mantiene un equipo chico. Sin dependencias no hay build que se rompa ni paquetes que actualizar.
- **Datos separados del código.** Cambiar un precio no toca la lógica.
- **Precios redondos, siempre hacia arriba.** Terminan en 50 o en 00 (`$10.925` pasa a `$10.950`). El importe se redondea antes a pesos enteros para evitar errores de decimales.
- **El total se calcula con el precio unitario ya redondeado**, así la suma coincide con lo que ve el cliente.
- **Un color, una función.** Carmín para lo elegido y la acción principal, dorado para descuentos y ahorro, celeste solo en detalles, sobre un negro cálido que se funde con las fotos.
- **Fotos cuadradas enteras**, sin recortes.
- **La cotización parece un ticket** y el voucher, un pase fronterizo.

## Accesibilidad

- Navegación por teclado, con flechas para cambiar de sección, y foco visible.
- El foco se conserva cuando la página se vuelve a dibujar.
- Roles y etiquetas ARIA en pestañas, botones y campos; el resumen se anuncia al cambiar.
- Respeta `prefers-reduced-motion`.

## Seguridad y privacidad

- **Content Security Policy** estricta: solo se ejecuta código propio, sin scripts ni estilos en línea.
- Cabeceras contra el embebido en otros sitios, HTTPS forzado y permisos del navegador desactivados.
- Lo que escribe el usuario y lo que llega por la URL se escapa antes de mostrarse.
- Sin cookies, sin analítica y sin guardar datos. El pedido solo sale cuando la persona lo envía por WhatsApp.
- El cálculo ocurre en el navegador y el mensaje se puede editar, por eso **el local verifica el total antes de cobrar**.

## Comprobaciones

Antes de publicar se recorrió con Chrome automatizado, en tamaño de computadora y de celular:

- 251 pulsaciones de botones, sin errores de JavaScript.
- El aviso de ahorro comparado con el total real en 520 combinaciones, sin diferencias.
- Intentos de inyección de código por la URL y por los campos de texto, sin éxito.

Los scripts de esas pruebas todavía no están en el repositorio.

## Uso de IA

Claude ayudó con el diseño, el código y las pruebas. Las decisiones de negocio (qué vender, a qué precio, con qué mínimos y descuentos) y la dirección visual son de la autora. Los commits hechos con ayuda de IA llevan `Co-Authored-By`.

## Próximos pasos

- Sumar las pruebas al repositorio y correrlas con GitHub Actions.
- Agregar testimonios y fotos de eventos reales.
- Medir cuántas visitas terminan en una reserva.

## Proyectos relacionados

- [catalisis-recibos](https://github.com/Isvara1999/catalisis-recibos): generador de presupuestos, solicitudes de pago y recibos.
- [catalisis-landing](https://github.com/Isvara1999/catalisis-landing): landing de Catálisis.

## Licencia

El código se publica con licencia [MIT](LICENSE). La marca Triple Frontera, sus logos, ilustraciones y fotos (`assets/` y `docs/`) **no** están cubiertos por esa licencia y no se pueden reutilizar sin permiso. Las tipografías Bebas Neue y Barlow tienen licencia SIL Open Font License.

## Autora

Isvara Rojas Romero. Diseño y desarrollo de este repositorio.

[LinkedIn](https://www.linkedin.com/in/isvara-rojas-romero-53a20a298/) · [GitHub](https://github.com/Isvara1999)

## Aviso de versión nueva

Si se publican cambios mientras alguien tiene el cotizador abierto, aparece arriba el aviso "Hay nuevos cambios en el cotizador" con el botón Actualizar. El cotizador compara las huellas (ETag) de los archivos publicados al volver a la pestaña y cada 5 minutos, así que no hay que tocar nada al publicar. Al actualizar se conserva lo que la persona ya había elegido.
