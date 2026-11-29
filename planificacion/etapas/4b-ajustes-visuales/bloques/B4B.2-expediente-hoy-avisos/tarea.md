# Tarea B4B.2 — Expediente sin acciones sin deuda, «Hoy» en el abono y avisos que no tapan (issues #25, #26 y #27)

## Objetivo

Tres ajustes que quedaron de la revisión de la Etapa 4:

1. **#27:** si el cliente no tiene deuda, el expediente no muestra **Registrar abono** ni **Pagar todo** (hoy se ven deshabilitados).
2. **#25:** el campo **Fecha del abono** y el resumen del abono dicen "Hoy · 10:20 a. m." cuando la fecha es la del día.
3. **#26:** los avisos (`ion-toast`) dejan de tapar botones y la barra de pestañas.

## Specs (copiadas del plan)

- **S1:** "El #27 me gustaría que se ocultara el botón, de pago y de registrar abono ya que si no hay deuda no hay abono por realizar."
- **S3:** "Con la fecha del día, "Hoy · 10:20 a. m."; con otra fecha, la fecha completa como hoy."
- **S4:** "El aviso no tapa acciones ni la barra de pestañas."
- **S6:** "los estados deshabilitados se reflejan también para lectores de pantalla" · "Nunca `new Date()` directo […] siempre el token `CLOCK`" (reglas 10 y 11 de `CLAUDE.md`).
- **D1:** con `exp.deuda.total <= 0`, el bloque `acciones-deuda` del expediente no se renderiza (`@if`). El esqueleto de carga no cambia. El dominio sigue rechazando con `SIN_DEUDA`.
- **D4:** función pura nueva `formatearFechaHoraRelativa(fecha, ahora)` en `abono-ui.helpers.ts`, que compara año, mes y día (no 24 horas). La usan el campo **Fecha del abono** y el resumen del abono, con `ahora` del `CLOCK`. Las listas del expediente siguen con la fecha completa.
- **D5:** función compartida `mostrarAviso` en `shared/ui/aviso.ts` (sobre `ToastController`). El aviso de éxito que sale al cerrar un modal se ancla con `positionAnchor` y se descarta al abrir otro modal. Los de error salen arriba (`position: 'top'`), debajo del encabezado y del área segura.

## Qué hay hoy

- **#27:** `src/app/clientes/ui/expediente.page.ts:196-220` renderiza siempre **Registrar abono** (`btn-registrar-abono`) y **Pagar todo** (`btn-pagar-todo`) y los deshabilita con `exp.deuda.total <= 0`. El esqueleto de carga (`:117-137`) los muestra deshabilitados con `aria-disabled="true"`. Lo verifican `expediente.page.spec.ts:423-428` (esqueleto: se queda igual) y `src/verificacion/b4-3/b4-3.verificacion.spec.ts:240-251` y `:374` (sin deuda: hay que cambiarlo a "no están").
- **#25:** `formatearFechaHoraLegible` (`src/app/cartera/ui/abono-ui.helpers.ts:5`) siempre arma "20 nov 2026 · 12:00 p. m.". La usan `abono.modal.ts:527` (`fechaLegible`, campo **Fecha del abono**), `resumen-abono.modal.ts:55` (`resumen-fecha`) y las listas del expediente (`expediente.page.ts:256` y `:330`). `abono.modal.ts` ya inyecta `CLOCK` (`:466`); `resumen-abono.modal.ts` no. No existe `abono-ui.helpers.spec.ts`.
- **#26:** hay diez avisos, todos con `position: 'bottom'`, que tapan la barra de pestañas (`shell/tabs.page.ts`, alto 72 px) o el botón principal del modal:
  - éxito: "Abono registrado" (`cartera/ui/resumen-abono.modal.ts:387`) y "Venta registrada" (`ventas/ui/resumen-venta.modal.ts:345`), los dos con `duration: 2500` y lanzados al cerrar el resumen;
  - error dentro de un modal: `cartera/ui/abono.modal.ts:812`, `clientes/ui/cliente.modal.ts:307`, `finanzas/ui/aporte.modal.ts:382`, `inventario/ui/nueva-compra.modal.ts:690` y `ventas/ui/resumen-venta.modal.ts:322`;
  - error en una vista: `clientes/ui/clientes.page.ts:508`, `clientes/ui/expediente.page.ts:729` y `ventas/ui/vender.page.ts:1163`;
  - los de error usan `duration: 3000`, `color: 'danger'` y `mensajeDeError(error)`.
- Vender tiene un pie (`ion-footer class="vender-footer"`, `vender.page.ts:437`) con **Confirmar venta** justo encima de la barra de pestañas.

## Rutas

**Permitidas** (solo estas):

- `src/app/shared/ui/aviso.ts`, `src/app/shared/ui/aviso-opciones.ts` (constantes puras de los avisos) y `src/app/shared/ui/aviso.spec.ts` (nuevos)
- `src/app/shell/tabs.page.ts` y `src/app/shell/tabs.page.spec.ts` (solo el `id` de la barra y su prueba)
- `src/app/cartera/ui/abono-ui.helpers.ts` y `src/app/cartera/ui/abono-ui.helpers.spec.ts` (nuevo)
- `src/app/clientes/ui/expediente.page.ts` y su `.spec.ts`
- Los avisos (y el `CLOCK` del resumen del abono) en: `cartera/ui/abono.modal.ts`, `cartera/ui/resumen-abono.modal.ts`, `clientes/ui/cliente.modal.ts`, `clientes/ui/clientes.page.ts`, `finanzas/ui/aporte.modal.ts`, `inventario/ui/nueva-compra.modal.ts`, `ventas/ui/resumen-venta.modal.ts`, `ventas/ui/vender.page.ts`, y sus `.spec.ts` (todo bajo `src/app/`)
- `src/verificacion/b4-3/b4-3.verificacion.spec.ts`: solo las aserciones de los botones sin deuda
- `src/verificacion/b4-2/b4-2.verificacion.spec.ts`: solo la aserción de la fecha del campo del abono
- `e2e/etapa-4.acceptance.spec.ts` (solo si hace falta para el comportamiento nuevo) y `e2e/expediente-avisos.spec.ts` (nuevo)

**Prohibidas:** todo lo demás, en especial el dominio y la aplicación (`*/domain/**`, `*/application/**`), `shared/ui/mensajes-error.ts`, `shared/ui/estilos/**`, `src/global.scss`, `src/theme/**`, `angular.json`, `package.json`, `e2e/verificacion/b4b-2/**` (carpeta del verificador) y `planificacion/**`. No corras `npm install`.

## Qué hacer

1. **Expediente sin deuda (#27).** Envuelve el bloque `acciones-deuda` del expediente cargado en `@if (exp.deuda.total > 0)`. Con deuda, todo queda igual que hoy (incluido el texto **Pagar todo · $ N**); sin deuda, los dos botones no están en el DOM (no ocultos con CSS). Quita la rama `@else` de "Pagar todo" que ya no se usa. El esqueleto de carga no cambia. Actualiza las pruebas: en `expediente.page.spec.ts` y `b4-3.verificacion.spec.ts`, donde hoy se espera que estén deshabilitados sin deuda, se espera que no existan; la del esqueleto se queda.
2. **«Hoy» en el abono (#25).** Agrega a `abono-ui.helpers.ts` la función pura `formatearFechaHoraRelativa(fecha: FechaHora, ahora: FechaHora): string`: si año, mes y día de `fecha` y `ahora` coinciden, devuelve `Hoy · <hora> <a. m./p. m.>` con la misma hora que `formatearFechaHoraLegible`; si no, devuelve `formatearFechaHoraLegible(fecha)`. Úsala en `fechaLegible` de `abono.modal.ts` (con `this.clock.ahora()`, recalculando con el valor vigente del reloj, no con uno guardado al abrir) y en `resumen-fecha` de `resumen-abono.modal.ts` (inyectando `CLOCK`). Las listas del expediente siguen con `formatearFechaHoraLegible`. Crea `abono-ui.helpers.spec.ts` con los casos E7, E8 y E9 de abajo y una fecha con formato inválido (se devuelve tal cual).
3. **Avisos (#26).**
   - Crea `src/app/shared/ui/aviso.ts` con una función `mostrarAviso` que reciba el `ToastController`, el mensaje, el tipo (`'exito'` o `'error'`) y el elemento ancla, y que cree y presente el aviso. Conserva la duración y el color de hoy (éxito 2500 ms y `success`; error 3000 ms y `danger`). Si crear o presentar el aviso falla, no lanza (hoy cada sitio lo envuelve en `try/catch` vacío; centralízalo).
   - **Error:** `position: 'top'`, anclado (`positionAnchor`) al `ion-header` de la vista o del modal donde ocurre, para que salga justo debajo del encabezado y no tape el botón **Cancelar** ni el botón principal.
   - **Éxito:** `position: 'bottom'`, anclado encima del pie de la vista que queda visible si tiene uno (Vender: `vender-footer`) o, si no, encima de la barra de pestañas. Agrega un `id` a `ion-tab-bar` en `tabs.page.ts` para anclarlo.
   - **Al abrir otro modal se descarta el aviso visible**, para que no tape el modal nuevo (por ejemplo, **Pagar todo** enseguida después de "Abono registrado"). Puede ser con un `descartarAviso()` exportado que llamen las vistas antes de abrir un modal, o escuchando la apertura de modales; explica en el reporte cuál usaste.
   - Reemplaza los diez `toastCtrl.create` por `mostrarAviso`, sin cambiar los mensajes. Actualiza las pruebas que esperaban `position: 'bottom'`.
   - `aviso.spec.ts`: opciones exactas de cada tipo, que un fallo al presentar no lanza, y que abrir un modal descarta el aviso visible.
4. **Prueba e2e** `e2e/expediente-avisos.spec.ts`, a 390 × 844, con datos creados por la interfaz (como `e2e/etapa-4.acceptance.spec.ts`): E1, E2, E3, E7, E10 y E11 de abajo, con valores exactos. Para E10, mide con `getBoundingClientRect` que el aviso no se cruza con la barra de pestañas ni con **Revisar pago**; para E11, como en el navegador no se puede provocar un fallo de guardado (el celular repetido se muestra junto al campo, sin aviso), abre el modal de cliente y el de abono reales, crea en la página un `ion-toast` con las mismas opciones que usa `mostrarAviso` para un error (las mismas constantes, exportadas desde `aviso.ts`, y el mismo ancla) y mide que no se cruza con el botón principal ni con **Cancelar**. Las pruebas unitarias de cada modal comprueban que, ante un error al guardar, se llama a `mostrarAviso` con tipo error y el ancla de su encabezado, y que el botón queda habilitado.

## Ejemplos de aceptación (del plan)

Datos de partida: Ana con F1 y F2, deuda $40.000; Beto sin compras. En pruebas unitarias, el `CLOCK` marca 2026-11-20 12:00.

| ID | Situación | Resultado esperado |
|----|-----------|--------------------|
| E1 | Expediente de Ana con deuda. | **Registrar abono** y **Pagar todo · $ 40.000** visibles y habilitados, como hoy |
| E2 | "Pagar todo" de Ana y vuelta al expediente. | Ana queda "Al día" y **no aparecen** ni **Registrar abono** ni **Pagar todo** (no están en el DOM). La deuda total muestra $ 0 |
| E3 | Expediente de Beto (nunca compró). | tampoco aparecen los dos botones |
| E4 | Expediente cargando. | el esqueleto sigue mostrando los dos botones deshabilitados con `aria-disabled="true"` |
| E7 | Campo **Fecha del abono** con la fecha actual del `CLOCK`. | "Hoy · 12:00 p. m." |
| E8 | Fecha del abono de ayer, o el mismo día de otro año (2025-11-20 12:00). | "19 nov 2026 · 12:00 p. m." y "20 nov 2025 · 12:00 p. m." |
| E9 | 2026-11-20 00:00 y 2026-11-19 23:59. | "Hoy · 12:00 a. m." y "19 nov 2026 · 11:59 p. m." |
| E10 | Guardar un abono y tocar enseguida **Pagar todo**. | el aviso "Abono registrado" no tapa **Revisar pago** ni la barra de pestañas |
| E11 | Error al guardar en el modal de abono o en el de cliente. | el aviso de error se ve y no tapa el botón principal, que queda habilitado para reintentar |

## Comandos de verificación

`npm run lint`, `npm run test:unit`, `npm run build` (sin advertencias de presupuesto) y `npx playwright test --workers=1` (todas las e2e).
