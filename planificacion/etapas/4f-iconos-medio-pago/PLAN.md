# Etapa 4F — Íconos de Efectivo y Transferencia en toda la app (issue #30)

**Estado:** en curso · **Rama:** `feat/30-iconos-medio-pago` (sale de `fix/tarjeta-error-en-modales`, PR #38, porque cambian los mismos modales) · **Entrega:** un PR con base en esa rama; cuando el #38 se integre, la base pasa a `main` · **Pruebas:** Vitest y Playwright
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
| B4F.1 | Selector y chip de medio de pago compartidos | en curso |

Tarea, rutas y criterios C1–C13: `bloques/B4F.1-medio-pago-compartido/`.

## Verificación del coordinador

- Leer `resultado.json` y el diff completo.
- Revisión visual a 390×844 de los cuatro selectores y los cuatro chips, con la barra de estado simulada (capturas en `revision/`).
- El CI corre lint, unitarias, build y la suite e2e completa.

## Log

- **L1** (2026-12-24): [Plan aprobado, con el resumen de abono y el saldo de la compra incluidos. Se agregaron a los criterios los `data-testid`, cuándo avisa el selector, el valor inicial al reabrir, el lector de pantalla y no agregar `aria-disabled` a los `ion-button`.]
