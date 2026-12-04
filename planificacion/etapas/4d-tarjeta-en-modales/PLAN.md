# Etapa 4D — La tarjeta de error no tapa los modales (issue #35)

**Estado:** aprobado, B4D.1 en curso · **Rama:** `fix/tarjeta-error-en-modales` (sale de `main` en `a3891bf`, con la Etapa 4C fusionada en el PR #36) · **Entrega:** un PR a `main` · **Pruebas:** Vitest (`aviso.spec.ts`) y Playwright (`e2e/`)
**Objetivo:** con un modal de hoja abierto, la tarjeta de error (`mostrarAviso`) no tapa el encabezado (**Cancelar**) ni el botón principal del modal, a ninguna de sus alturas, como pide la issue #35. Además, la tarjeta pasa a un tamaño compacto en toda la app (decisión de Juan, L4).

## Qué hay hoy

- **La tarjeta se centra siempre en la pantalla:** `.app-aviso-capa` es `position: fixed; inset: 0` con `align-items: center` (`src/app/shared/ui/estilos/_aviso.scss:33-43`). `mostrarAviso` (`src/app/shared/ui/aviso.ts:120`) no sabe si hay un modal abierto. La tarjeta no recibe toques (`pointer-events: none`), así que el problema es solo visual.
- **Modales que muestran la tarjeta de error mientras están abiertos** (los demás llamados a `mostrarAviso` son de páginas o salen cuando el modal ya se cerró):

  | Modal | Llamado | Alturas de la hoja | Botón principal |
  |---|---|---|---|
  | Cliente (nuevo y editar) | `cliente.modal.ts:306` | 0,65 · 0,9 (`clientes.page.ts:497`, `expediente.page.ts:655`) | `btn-guardar-cliente`, dentro del contenido |
  | Aporte | `aporte.modal.ts:381` | 0,72 · 0,95 (`inventario.page.ts:458`, `nueva-compra.modal.ts:660`) | `btn-guardar-aporte`, dentro del contenido |
  | Compra | `nueva-compra.modal.ts:689` | 0,92 · 1 (`inventario.page.ts:443`) | `btn-guardar-compra`, dentro del contenido |
  | Resumen de venta | `resumen-venta.modal.ts:347` (después se cierra con `ROL_ERROR`) | 0,85 · 1 (`vender.page.ts:1122`) | `btn-aceptar-venta`, dentro del contenido |
  | Abono | `abono.modal.ts:866` (solo si falla `modalCtrl.create`, ver la Etapa 4C) | 1 (`expediente.page.ts:690`) | `btn-revisar-abono`, en el `ion-footer` |

- **Medición** (prototipo en `revision/zonas-844.json` y `revision/zonas-700.json`, app real a 390×844 y 390×700). Zona libre = del borde inferior del `ion-header` del modal al borde superior de su botón principal:

  | Modal | Altura | Zona libre (px, 390×844) | Alto de la zona |
  |---|---|---|---|
  | Cliente (editar) | 0,65 / 0,9 | 358–562 / 149–353 | **204** |
  | Cliente (nuevo, con la ayuda de Guardar visible) | 0,65 / 0,9 | 358–578 / 149–369 | 220 |
  | Resumen de venta | 0,85 / 1 | 199–488 / 74–363 | 289 |
  | Aporte | 0,72 / 0,95 | 300–660 / 108–468 | 360 |
  | Compra | 0,92 / 1 | 133–527 / 66–460 | 394 |
  | Abono | 1 | 80–764 | 684 |

  El alto de la zona depende del contenido, no de la pantalla: a 390×700 es el mismo. La tarjeta de error de hoy mide de **195 a 217 px** según el texto (198 px con "No se pudo guardar el cliente" y "Ocurrió un error inesperado"): en editar cliente cabe con 3 px de margen y un texto de dos líneas ya no cabe.
- **Tarjeta compacta** (prototipo, `revision/tarjeta-actual-065.png`, `revision/tarjeta-compacta-065.png` y `revision/tarjeta-horizontal-065.png`): con ícono de 44 px, relleno de 18 px y título de 16 px, la tarjeta de error mide **136 px** con el texto del cliente (el título cabe en una línea) y **156 px** con el texto más largo de la app; en editar cliente queda con 34 y 24 px de margen. Juan eligió esta variante (L4).
- **Capturas** de la tarjeta de hoy centrada en la zona del modal de editar cliente: `revision/editar-cliente-065-despues.png` y `revision/editar-cliente-09-despues.png`. Las de hoy, con la tarjeta tapando Cancelar o Guardar: `revision/editar-cliente-065-antes.png` y `revision/editar-cliente-09-antes.png`.
- **Medidas de la tarjeta fijadas en pruebas:** `e2e/verificacion/b4b-3/b4b-3.verificacion.spec.ts:180-198` (éxito) y `:300-315` (error) comprueban el ícono de 60 px y el título de 17 px. El diseño de la tarjeta lo aprobaron Juan y Miguel en la Etapa 4B (D9 y los mockups de `4b-ajustes-visuales/revision/`); `comun/diseno.md` no tiene sus medidas.
- **Pruebas que hoy dan por bueno el defecto** (Etapa 4C, D6): `e2e/expediente-avisos.spec.ts`, `e2e/verificacion/b4b-2/b4b-2.verificacion.spec.ts` y `e2e/verificacion/b4b-3/b4b-3.verificacion.spec.ts` dicen que la tarjeta "puede tapar parte de Cancelar (#35)"; `b4b-2` y `b4b-3` además exigen el centro de la pantalla (422 px) con el modal del cliente abierto. `e2e/helpers/falla-guardado-cliente.ts` provoca la falla real (primer `UPDATE clientes` rechazado).
- **Escrituras que se pueden hacer fallar** para cada modal (todas pasan por `run` de `jeep-sqlite`): `INSERT INTO clientes`, `UPDATE clientes`, `INSERT INTO movimientos_dinero` (aporte), `INSERT INTO lotes_cajas` (compra) e `INSERT INTO ventas` (venta).

## Decisiones

| # | Decisión | Por qué |
|---|----------|---------|
| D1 | **Con un modal abierto, la tarjeta se centra en la zona libre del modal:** del borde inferior de su `ion-header` al borde superior de su botón principal, o al borde inferior de la pantalla si el botón queda más abajo o el modal no lo marca (en ese caso, al borde superior de su `ion-footer`, si tiene). Sin modal abierto, sigue centrada en la pantalla, como hoy. El ancho (200 px éxito, 280 px error), los colores, la animación, la duración y `pointer-events: none` no cambian. | Es lo que propone la issue. La medición muestra que la tarjeta cabe en todos los modales con los textos que puede mostrar cada uno. |
| D2 | **Cada modal marca su botón principal con el atributo `data-boton-principal`:** cliente (`btn-guardar-cliente`), aporte (`btn-guardar-aporte`), compra (`btn-guardar-compra`), resumen de venta (`btn-aceptar-venta`) y abono (`btn-revisar-abono`). | Explícito: no depende del orden de los botones ni de detalles internos de Ionic. Un modal nuevo solo agrega el atributo. |
| D3 | **El modal que cuenta es el de arriba:** el `ion-modal` presentado (sin la clase `overlay-hidden`) con mayor `z-index`. | El aporte se puede abrir encima de la compra, y los modales en línea (los selectores de fecha) viven ocultos dentro de su modal. |
| D4 | **La tarjeta nunca tapa el encabezado (Cancelar) ni el botón principal.** Se prueban tres espacios, en este orden: (1) la zona de D1; (2) del borde inferior del botón principal al borde inferior de la pantalla; (3) del borde inferior de la barra de estado (`--ion-safe-area-top`) al borde superior de la hoja. La tarjeta se centra en el primero en que cabe. Si no cabe en ninguno, se centra en el más alto de los tres. | Decisión de Juan (L4): en el caso hipotético de una tarjeta más alta que la zona, no debe quedar tapado ni **Guardar** ni **Cancelar**. En editar cliente, el espacio (2) mide 230 px a 0,65 y 439 px a 0,9. Con la tarjeta compacta (D8), hoy siempre cabe en (1). |
| D5 | **La tarjeta sigue a la hoja:** mientras está visible, se vuelve a ubicar cuando la hoja cambia de altura (`ionBreakpointDidChange`), cuando un modal se cierra (`ionModalDidDismiss`, por ejemplo el resumen de venta, que se cierra justo después de mostrar el error) y con `resize` (el teclado del teléfono). Los escuchas se quitan cuando la tarjeta se va. | La issue pide "a ninguna de sus alturas", y la tarjeta dura 3 s: el usuario puede arrastrar la hoja mientras está visible. |
| D6 | **El abono no lleva una e2e con falla real.** Su tarjeta de error solo sale si falla `modalCtrl.create` (lo midió la Etapa 4C), así que se cubre con una prueba unitaria de la ubicación y con su marca (D2). Su zona libre es de 684 px. | Provocar esa falla dependería de detalles internos de Ionic. |
| D7 | **Un bloque, `B4D.1`, con el ciclo verificado.** Par principal `gemini-4-hydrogen-high` · Sonnet `high`; respaldo Sonnet `high` · Opus `high`. | Lógica acotada a `aviso.ts`, sus estilos y las pruebas, sin datos persistidos: no cumple los criterios de Neon. |
| D8 | **Tarjeta compacta en toda la app (éxito y error),** con el mismo diseño (ícono arriba, texto centrado): ícono de 44×44 px (antes 60) con `margin-bottom: 10px` (antes 16) y su X o chulo de 22 px (antes 28); relleno de la tarjeta `18px` (antes `24px 20px`); título de 16 px (antes 17); `margin-top` del detalle 4 px (antes 8). Colores, bordes, radio, anchos y el tamaño del detalle (14 px) no cambian. `comun/diseno.md` registra las medidas. | Decisión de Juan (L4): la tarjeta de hoy es demasiado grande para el modal. La de error baja de 198 a 136 px y deja 34 px de margen en el modal más justo. Se aplica también a la de éxito para que se vean iguales. |

## Bloques

| ID | Bloque | Rutas | Implementador · verificador | Ola |
|----|--------|-------|-----------------------------|-----|
| B4D.1 | Tarjeta compacta en la zona libre del modal (#35) | `src/app/shared/ui/aviso.ts`, `src/app/shared/ui/aviso.spec.ts`, `src/app/shared/ui/estilos/_aviso.scss`, la plantilla de los 5 modales de D2 (solo el atributo), `e2e/expediente-avisos.spec.ts`, `e2e/verificacion/b4b-2/**`, `e2e/verificacion/b4b-3/**`, `e2e/helpers/**` y una e2e nueva `e2e/aviso-en-modales.spec.ts` | ciclo (D7) | 1 |

## Verificación

Criterios de aceptación de B4D.1 (los mismos de `bloques/B4D.1-tarjeta-en-modales/criterios.md`):

- C1: Sin modal abierto, la tarjeta de éxito y la de error siguen centradas en la pantalla (centro a ±2 px de 195, 422 a 390×844).
- C2: Con un modal de hoja abierto, la tarjeta de error queda centrada verticalmente (±2 px) en la zona libre del modal de arriba (del borde inferior de su `ion-header` al borde superior de su `[data-boton-principal]`), centrada en horizontal y de 280 px de ancho. La medida se toma con la tarjeta ya sin escala.
- C3: Con fallas reales de escritura, a 390×844, la tarjeta no se cruza con el `ion-header` del modal (ni con **Cancelar**) ni con su botón principal, y queda dentro de la pantalla, con el título y el detalle exactos: editar cliente a 0,65 y a 0,9 (`UPDATE clientes`), nuevo cliente a 0,65 (`INSERT INTO clientes`), aporte a 0,72 y a 0,95 (`INSERT INTO movimientos_dinero`), compra a 0,92 y a 1 (`INSERT INTO lotes_cajas`).
- C4: Resumen de venta con falla real (`INSERT INTO ventas`): cuando el modal se cierra, la tarjeta queda centrada en la pantalla (±2 px) y visible hasta que se va sola.
- C5: Cuando la tarjeta no cabe en la zona (unitarias con medidas simuladas), va al espacio (2) si cabe; si no, al (3), por debajo de la barra de estado; si no cabe en ninguno, se centra en el más alto. Mientras quepa en alguno, no se cruza con el encabezado ni con el botón principal. Valor límite exacto: un espacio igual al alto de la tarjeta la recibe; uno 1 px más bajo pasa al siguiente.
- C6: Mientras la tarjeta está visible, cambiar la altura de la hoja la vuelve a ubicar: en editar cliente, la tarjeta sale a 0,65 y, al pasar la hoja a 0,9 con `setCurrentBreakpoint`, queda centrada en la nueva zona sin cruzarse con el encabezado ni con **Guardar** (e2e). `ionModalDidDismiss` (sin contar el modal que se cierra) y `resize` también la reubican (unitarias).
- C7: Cuando la tarjeta se va (por tiempo, con `descartarAviso` o al reemplazarla por otra), se quitan sus escuchas: los eventos de C6 ya no hacen nada y no se acumulan escuchas al mostrar varias tarjetas seguidas (unitaria).
- C8: Con dos modales presentados cuenta el de mayor `z-index`, y un modal con `overlay-hidden` no cuenta (unitaria). Un modal sin `data-boton-principal` usa el borde superior de su `ion-footer` o el de la pantalla (unitaria). El abono se cubre con una unitaria con sus medidas.
- C9: Los 5 modales tienen exactamente un elemento con `data-boton-principal`, en `btn-guardar-cliente`, `btn-guardar-aporte`, `btn-guardar-compra`, `btn-aceptar-venta` y `btn-revisar-abono`; nada más cambia en sus plantillas.
  Cómo comprobarlo: `git diff` de los 5 archivos muestra solo esa línea en cada uno.
- C10: `expediente-avisos.spec.ts`, `b4b-2` y `b4b-3` dejan de aceptar que la tarjeta tape **Cancelar**: exigen que no se cruce con el encabezado ni con **Cancelar** ni con **Guardar**, y donde exigían el centro de la pantalla con el modal del cliente abierto exigen el centro de la zona. Siguen comprobando que **Cancelar** se puede tocar y todo lo demás que medían. `e2e/verificacion/b4c-1` y `b4c-2` pasan sin cambios.
- C11: Tarjeta compacta, medida en la app real a 390×844 en la de éxito y la de error: ícono de 44×44 px con borde de 2 px y `margin-bottom` de 10 px, SVG del ícono de 22 px, relleno de la tarjeta de 18 px, título de 16 px y peso 600, detalle de 14 px con `margin-top` de 4 px; anchos de 200 y 280 px y colores, borde y radio iguales a hoy. La de error con "No se pudo guardar el cliente" y "Ocurrió un error inesperado" mide 136 px de alto (±2 px). `b4b-3` comprueba los valores nuevos.
- C12: Las pruebas nuevas cumplen la regla 6 del proyecto: cada una ejercita lo que dice su título, los rechazos se acotan al error exacto, nada de `try/catch` ni `.catch(() => undefined)` que oculte un fallo, y sin `waitForTimeout` ni retardos fijos (la demora dentro de un `run` sustituido para simular una escritura lenta está permitida).
- C13: `npm run lint`, `npm run test:unit`, `npm run build` y `npx playwright test --workers=1` pasan, y las e2e tocadas pasan tres veces seguidas en paralelo: `npx playwright test e2e/aviso-en-modales.spec.ts e2e/expediente-avisos.spec.ts e2e/verificacion/b4b-2 e2e/verificacion/b4b-3 --repeat-each=3 --workers=2`.

Casos que intentan romperlo: el modal más justo (editar cliente, 204 px), las dos alturas de cada hoja, cambiar la altura con la tarjeta visible, un modal encima de otro, un modal que se cierra con la tarjeta visible, dos tarjetas seguidas, los valores límite de C5 y la zona sin botón marcado.

### Verificación del coordinador

- Leer `resultado.json` y el diff de `aviso.ts`: que la altura se mida sin la escala de la animación, que los escuchas se quiten en todos los caminos de salida y que no quede ningún cálculo con números fijos de un modal.
- Correr lint, unitarias, build y las e2e completas sobre el resultado (Haiku).
- Revisión visual a 390×844 de los modales de la tabla y de una tarjeta de éxito, con la barra de estado simulada (`--safe-area-inset-top: 40px`): capturas en `revision/`.

## Commits

1. `docs: plan de la Etapa 4D (tarjeta de error en los modales, #35)`: este plan, la carpeta del bloque, la fila del README y las medidas de la tarjeta en `comun/diseno.md`. Incluye en el plan de la 4C la ronda 2 de la revisión del PR #36 y los hashes que dejó el rebase (`16c61d7`, `0c18042`).
2. `fix(ui): tarjeta compacta que no tapa el encabezado ni el botón principal de los modales (#35)`: el bloque B4D.1.
3. `docs: cierre de la Etapa 4D`: resultado del ciclo y fila del README.

El PR cierra la #35 (`Closes #35`).

## Aprobado

Aprobado por Juan el 2026-12-04 (L5).


1. ✅ **P1:** D1 a D3: centrar la tarjeta en la zona libre del modal de arriba, con el botón principal marcado con `data-boton-principal` en los 5 modales.
2. ✅ **P2:** D4: la tarjeta nunca tapa **Guardar** ni **Cancelar**; si no cabe, se va a otro espacio libre de la pantalla (L4).
3. ✅ **P3:** D5: la tarjeta se reubica si la hoja cambia de altura, si se cierra un modal o si cambia el tamaño de la pantalla mientras está visible.
4. ✅ **P4:** D6: el abono se cubre con una prueba unitaria, sin e2e con falla real.
5. ✅ **P5:** D8: tarjeta compacta (136 px la de error) en toda la app, éxito y error (L4).

## Log

- **L1** (2026-12-04): "Ahora que ya terminó la issue 33 vamos con la 35" [El PR #36 de la 4C seguía abierto. Juan eligió: "Revisar y fusionar #36 (Recomendado)". Mientras Carbon revisa el #36, se mide la zona libre de cada modal en la app real y se escribe este plan.]
- **L2** (2026-12-04): "Avísale a Miguel que estamos revisando el pr 36 ya qué él se demoró en revisarlo" [Aviso enviado por WhatsApp.] Revisión del #36: ronda 1 con cuatro hallazgos, corregidos en B4C.2; ronda 2 `APROBADO`; fusionado con rebase (`a3891bf`).
- **L3** (2026-12-04): "No entiendo el P2" [Se explicó con el ejemplo de una tarjeta de 217 px en los 204 px del modal de editar cliente y las otras dos opciones.]
- **L4** (2026-12-04): "En ese caso hipotético toca priorizar que no quede bloqueado el botón guardar ni cancelar, ese modal no se puede hacer más pequeño? Siento que es demasiado grande a comparación del tamaño de la ventana" [D4 reescrita: la tarjeta nunca tapa Guardar ni Cancelar. Prototipo de dos tarjetas más pequeñas (compacta, 136 px; horizontal, 76 px).] Juan eligió: "Compacta (Recomendado)" [D8, en toda la app.]
- **L5** (2026-12-04): "Apruebo" [P1 a P5 aprobados. Rama `fix/tarjeta-error-en-modales` desde `a3891bf`; se lanza B4D.1.]
