# Etapa 4F — Íconos de Efectivo y Transferencia en toda la app (issue #30)

**Estado:** ✅ hecha (B4F.1), PR #41 · **Rama:** `feat/30-iconos-medio-pago` (sale de `fix/tarjeta-error-en-modales`, PR #38, porque cambian los mismos modales) · **Entrega:** PR #41 a `main` (el #38 ya se integró) · **Pruebas:** Vitest y Playwright
**Objetivo:** el medio de pago lleva siempre su ícono y su color: Efectivo con el billete verde y Transferencia con las flechas violeta (decisión del 2026-12-03 en la issue).

## Qué hay hoy

| Sitio | Cómo se muestra | Archivo |
|---|---|---|
| Selector del abono | ícono, color y texto | `cartera/ui/abono.modal.ts:188-210` |
| Pestaña Abonos del expediente | chip con ícono | `clientes/ui/expediente.page.ts:327-337` |
| Selector de Vender | solo texto, sin nombre accesible | `ventas/ui/vender.page.ts:388-404` |
| Selector de la compra y del aporte | solo texto | `nueva-compra.modal.ts:184-201`, `aporte.modal.ts:87-104` |
| Resumen de venta, resumen de abono y «Saldo disponible en …» de la compra | solo texto | `resumen-venta.modal.ts:294`, `resumen-abono.modal.ts:60`, `nueva-compra.modal.ts:237` |

El nombre del medio está escrito tres veces (`etiquetaMedioPago`, `formatearMedio` y la plantilla de la compra) y los `data-testid` cambian de una vista a otra.

## Decisiones

| # | Decisión | Por qué |
|---|----------|---------|
| D1 | Dos componentes en `shared/ui`: `app-selector-medio` y `app-chip-medio`. Nombre, ícono y colores, en un solo sitio. | Lo pide la decisión de la issue. |
| D2 | El chip entra también en el resumen de abono y en «Saldo disponible en …», que la issue no nombra. | La decisión dice «siempre, en toda la app». |
| D3 | El selector avisa solo cuando la persona cambia el medio, no al cargar ni al fijarlo desde el código. | En la compra, cada aviso recalcula la vista previa. |
| D4 | Los `data-testid` se unifican (`segment-medio`, `medio-efectivo`, `medio-transferencia`) y se cambian en las pruebas que usaban los otros. | Es un solo componente. |
| D5 | El ícono es decorativo y el texto del medio está siempre. | El color no puede ser lo único que los distinga. |

## Bloques

| ID | Bloque | Estado |
|----|--------|--------|
| B4F.1 | Selector y chip de medio de pago compartidos | ✅ aprobado, con una corrección |

Tarea, rutas y criterios C1–C14: `bloques/B4F.1-medio-pago-compartido/`.

## Verificación del coordinador

- Leer `resultado.json` y el diff completo.
- Revisión visual a 390×844 de los cuatro selectores y los cuatro chips (capturas en `revision/`). La barra de estado no se simula: no cambia ningún encabezado, y `e2e/area-segura.spec.ts` la cubre en el CI.
- El CI corre lint, unitarias, build y la suite e2e completa.

## Resultado

- **Qué quedó:** `app-selector-medio` en Vender, compra, aporte y abono; `app-chip-medio` en el expediente, el resumen de venta, el resumen de abono y «Saldo disponible en …» de la compra. Nombre e ícono en `shared/ui/medio-pago.ts`; colores en `estilos/_medio-pago.scss`.
- **Corrección de la ronda 1:** en la compra, los dos puntos después del chip caían solos al renglón siguiente (a 390 px con Transferencia y un saldo de $ 400.000). Ahora no se separan del chip, y el monto no se parte.
- **Prueba final:** lint, 685/685 unitarias, build y 24/24 e2e de lo que usa el medio de pago. Las mutaciones de las ramas nuevas las atrapan las pruebas.
- **Pruebas del verificador** en `e2e/verificacion/b4f-1/`: la fila del saldo en todos los anchos de 320 a 430 px, toques seguidos sin esperar, teclado, nombre accesible y montos grandes a 320 px.

## Log

- **L1** (2026-12-24): [Plan aprobado, con el resumen de abono y el saldo de la compra incluidos. Se agregaron a los criterios los `data-testid`, cuándo avisa el selector, el valor inicial al reabrir, el lector de pantalla y no agregar `aria-disabled` a los `ion-button`.]
- **L2** (2026-12-24): [B4F.1 aprobado. A la prueba del verificador se le quitaron las capturas que escribía en `planificacion/` en cada corrida; sus comprobaciones no cambiaron.]
- **L3** (2026-12-25): [Revisión del PR #41: el selector podía mostrar un medio y guardarse el otro. Se reprodujo en la aplicación con `ion-segment` real, en el aporte y en la compra, y se corrigió: un cambio descartado devuelve el segmento al medio vigente. Entraron también los tres detalles; el fondo del chip de Transferencia queda escrito aparte, junto a su color, porque usa otro violeta y derivarlo cambiaría lo que se ve.]
