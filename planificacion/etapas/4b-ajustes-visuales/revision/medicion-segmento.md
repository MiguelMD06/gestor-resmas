# Medición del segmento antes del B4B.1 (D6)

**Fecha:** 2026-11-28 · **Rama:** `fix/etapa-4b-ajustes-visuales` en `5b26ccc` · **Viewport:** 390 × 844 (Chromium de Playwright, modo `md` de Ionic)

Capturas en `antes/` (vista completa y cada segmento por separado) y datos crudos en `antes/medicion.json`. Se midieron los diez segmentos visibles de la app, no solo los del plan.

## Resultado

| Vista | Segmento | Contenedor (alto) | Botón activo (alto) | Separación del botón al borde (arriba · abajo · izquierda) | Indicador de Ionic |
|---|---|---|---|---|---|
| Inventario | Carta / Oficio | 58 | 50 | 4 · 4 · 4 | barra de 2 px en el borde inferior del botón |
| Aporte | Efectivo / Transferencia | 54 | 46 | 4 · 4 · 4 | igual |
| Compra | Carta / Oficio | 54 | 46 | 4 · 4 · 4 | igual |
| Compra | Efectivo / Transferencia | 54 | 46 | 4 · 4 · 4 | igual |
| Vender | Contado / Fiado / Abono inicial | 54 | 46 | 4 · 4 · 4 | igual |
| Vender | Efectivo / Transferencia | 54 | 46 | 4 · 4 · 4 | igual |
| Clientes | Todos · N / Con deuda · N | 54 | 46 | 4 · 4 · 4 | igual |
| Expediente | Facturas · N / Abonos · N | 54 | 46 | 4 · 4 · 4 | igual |
| Abono | A la deuda / A una factura / Pagar todo | 54 | 46 | 4 · 4 · 4 | igual |
| Abono | Efectivo / Transferencia | 48 | 40 | 4 · 4 · 4 | igual |

## De dónde salen los píxeles

- La caja del botón activo sí queda a 4 px del contenedor en los cuatro lados. El `padding: 4px` de `_segmento.scss` funciona.
- El gris del botón activo lo pinta el propio `ion-segment-button` (`--background-checked: #2a2c31`), con todo su alto.
- Además, Ionic en modo `md` dibuja su indicador (`::part(indicator)` con `::part(indicator-background)`) como **una barra de 2 px pegada al borde inferior del botón**, del mismo color y con `border-radius: 9px`. En las capturas se ve como una raya separada del relleno, con una línea oscura entre los dos. Eso hace que abajo parezca que no hay separación o que la separación es distinta a la de arriba (ver `antes/clientes-segmento-0.png` y `antes/abono-segmento-1.png`).
- No es el alto del botón: el `min-height: 40px` y el `min-height: 48px` del contenedor no causan el defecto. El segmento de Efectivo / Transferencia del abono mide 48 de alto y los demás 54 porque su contenido es más bajo; la separación es la misma.

## Corrección para el B4B.1

Que el fondo gris del activo lo pinte un solo elemento, que llene el botón completo:

- el indicador de Ionic ocupa todo el alto del botón (`::part(indicator)` con `height: 100%` y su fondo con el radio de 9 px), y el botón activo deja de pintar su propio fondo (`--background-checked: transparent`), así se conserva la animación al cambiar de opción;
- o, si eso no queda limpio, se oculta el indicador (`::part(indicator) { display: none; }`) y el gris lo sigue pintando `--background-checked`.

Criterio de aceptación: en los diez segmentos, el gris visible del botón activo queda a 4 px (±1 px) del borde del contenedor en los cuatro lados, y no queda ninguna barra o línea aparte debajo del activo (captura a 390 px de cada uno).
