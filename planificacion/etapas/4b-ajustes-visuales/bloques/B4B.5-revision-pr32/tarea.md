# Tarea B4B.5 — Correcciones de la revisión del PR #32

## Objetivo

Juan revisó el PR #32 y pidió cambios. Este bloque corrige los puntos R2 a R10 de su revisión. Son arreglos cortos; casi todos tocan lo que pasa **después de guardar dinero** (abono o venta), así que la prioridad es que el usuario nunca crea que no se guardó algo que sí se guardó.

## Specs (texto de la revisión de Juan)

- **R2** "\"Abono registrado\" y \"Venta registrada\" solo se muestran si `errorCarga() === null`. […] el abono o la venta ya quedaron guardados […] pero falla `cargarExpediente()` o `cargarDatos()`. La pantalla solo muestra el error de carga […]. El usuario cree que no se guardó y lo registra otra vez". Arreglo: "mostrar el aviso de éxito después de `ROL_GUARDADO` aunque la recarga falle (la tarjeta no recibe toques y deja ver debajo el error con **Reintentar**). Hay que ajustar las pruebas que hoy exigen lo contrario: `expediente.page.spec.ts:515` y `vender.page.spec.ts:1110`."
- **R3** "`ocultarModalParaCierre()` pone el `ion-modal` en `visibility: hidden`, `opacity: 0` y `pointer-events: none`. Si después falla `modalCtrl.dismiss(...)` (`:804` en `abrirResumen()` y `:737` en `cancelar()`), no lo revierte." Arreglo: "agregar un `restaurarModalVisible()` que devuelva `animated`, `visibility`, `opacity` y `pointerEvents`, llamarlo en los `catch` del `dismiss` de `abrirResumen()` y `cancelar()`, y cubrirlo con una prueba."
- **R4** "`registrarAbono.registrar` guarda, pero `modalCtrl.dismiss` falla. **Aceptar** y **Volver a editar** quedan deshabilitados por `guardado()`, `canDismiss` impide cerrar […] y nada dice que el abono se guardó. El resumen de venta sí muestra la nota \"Venta registrada\" (`resumen-venta.modal.ts:98-102`)." Arreglo: "mostrar la misma nota \"Abono registrado\" cuando `guardado()` sea verdadero, y agregar un botón **Cerrar** que reintente `dismiss({ guardado: true }, ROL_GUARDADO)`."
- **R5** "En `src/app/ventas/ui/vender.page.ts:1156`, si `modal.onDidDismiss()` falla después de que `alGuardar()` registró la venta, el `catch` muestra \"No se pudo abrir\"". Arreglo: "en ese `catch`, si `ventaGuardada` es verdadero, esperar `recargaPendiente` y mostrar \"Venta registrada\" en lugar del error, como hace `abono.modal.ts:810` con `abonoGuardado`."
- **R6** "a **Confirmar venta** le falta `[attr.aria-busy]`. […] Agregar `[attr.aria-busy]=\"abriendoResumen() || guardando() ? 'true' : null\"`, como en **Revisar abono**."
- **R7** "En `src/app/clientes/ui/expediente.page.ts:649` y `:684` sobra el `void` de `void descartarAviso()`, porque ahora es síncrona. […] Quitar el `void` o la llamada."
- **R8** "`resumen-abono.modal.ts:326` inyecta `CLOCK` con `{ optional: true }`, y en `:331` cae sin avisar a la fecha completa cuando falta. […] Proveer `CLOCK` en `src/verificacion/b4-3/b4-3.verificacion.spec.ts:520` y en `src/verificacion/b4-4/b4-4.verificacion.spec.ts`, e inyectarlo sin `optional`."
- **R9** "Hay pruebas que dejan vivos el aviso y su timer en `document.body`: `abono.modal.spec.ts:451`, `expediente.page.spec.ts:520, 554 y 568`, `vender.page.spec.ts:1118 y 1152`, `clientes.page.spec.ts:224` y `nueva-compra.modal.spec.ts:222`. Llamar a `descartarAviso()` en `afterEach`, como hacen `cliente.modal.spec.ts` y `aporte.modal.spec.ts`."
- **R10** "En `src/app/cartera/ui/abono-ui.helpers.spec.ts:14-17` falta el límite superior de \"Hoy\". Agregar `2026-11-20 23:59:59` → `Hoy · 11:59 p. m.` y `2026-11-21 00:00:00` → `21 nov 2026 · 12:00 a. m.`."

## Qué hay hoy

- `clientes/ui/expediente.page.ts:695-699` (`abrirAbono`): tras `ROL_GUARDADO` recarga y muestra "Abono registrado" solo si `errorCarga() === null`. `:649` y `:684`: `void descartarAviso();`.
- `ventas/ui/vender.page.ts:1140-1160` (`abrirResumen`): con `ROL_GUARDADO` o `ventaGuardada` espera la recarga y muestra "Venta registrada" solo si `errorCarga() === null`; el `catch` llama `mostrarToastError(error)` siempre. `:438-446`: botón `data-testid="btn-confirmar-venta"` sin `aria-busy`.
- `cartera/ui/abono.modal.ts`: `ocultarModalParaCierre()` en `:858`; los `catch` del `dismiss` en `:738` (`cancelar`) y `:805` (`abrirResumen`) solo tienen un comentario.
- `cartera/ui/resumen-abono.modal.ts`: botones **Aceptar** (`:105`) y **Volver a editar** (`:120`); `aceptar()` en `:373` ignora el fallo del `dismiss` (`:385-389`); `CLOCK` opcional en `:326` y `formatearFecha` con respaldo en `:330-332`.

## Rutas

**Permitidas:**
- `src/app/clientes/ui/expediente.page.ts` y `expediente.page.spec.ts`
- `src/app/ventas/ui/vender.page.ts` y `vender.page.spec.ts`
- `src/app/cartera/ui/abono.modal.ts` y `abono.modal.spec.ts`
- `src/app/cartera/ui/resumen-abono.modal.ts` y `resumen-abono.modal.spec.ts`
- `src/app/cartera/ui/abono-ui.helpers.spec.ts`
- `src/app/clientes/ui/clientes.page.spec.ts` y `src/app/inventario/ui/nueva-compra.modal.spec.ts` (solo el `afterEach` de R9)
- `src/verificacion/b4-2/b4-2.verificacion.spec.ts`, `src/verificacion/b4-3/b4-3.verificacion.spec.ts`, `src/verificacion/b4-4/b4-4.verificacion.spec.ts` (solo proveer `CLOCK` o ajustar lo que dependa de R2–R4)
- `e2e/expediente-avisos.spec.ts`, `e2e/vender.spec.ts`, `e2e/cierre-abono.spec.ts`, `e2e/estilos-compartidos.spec.ts`, `e2e/verificacion/b4b-1/*.ts`, `e2e/verificacion/b4b-3/b4b-3.verificacion.spec.ts`, `e2e/verificacion/b4b-4/b4b-4.verificacion.spec.ts` **solo** en las aserciones que exigían el comportamiento viejo de R2 o el atributo de R6

**Prohibidas:** todo lo demás, en especial `shared/ui/aviso.ts` y sus estilos, el dominio y la aplicación, `src/global.scss`, `src/theme/**`, `angular.json`, `package.json`, `src/verificacion/b4b-5/**` (carpeta del verificador) y `planificacion/**`. No corras `npm install`. No hagas commits.

## Qué hacer

1. **R2, expediente:** en `abrirAbono`, con `ROL_GUARDADO`, recarga y muestra `mostrarAviso({ tipo: 'exito', mensaje: 'Abono registrado' })` **siempre**, falle o no la recarga. Si falla, la vista queda en su estado de error con **Reintentar**, como hoy.
2. **R2, Vender:** igual con "Venta registrada": con `ROL_GUARDADO` o `ventaGuardada`, la tarjeta sale aunque `cargarDatos()` deje `errorCarga()`. El formulario queda reiniciado.
3. **R5, Vender:** en el `catch` de `abrirResumen`, si `ventaGuardada` es verdadero, espera `recargaPendiente` (si existe; ignora su error, porque la vista ya muestra el error de carga) y muestra "Venta registrada" en lugar de `mostrarToastError`. Si `ventaGuardada` es falso, sigue el error de hoy.
4. **R6:** al botón **Confirmar venta** agrega `[attr.aria-busy]="abriendoResumen() || guardando() ? 'true' : null"`.
5. **R3:** en `abono.modal.ts`, agrega `private restaurarModalVisible()` que, sobre el mismo `ion-modal` que oculta `ocultarModalParaCierre()`, devuelva `animated` al valor que tenía antes de ocultarlo (guárdalo al ocultar) y quite los estilos en línea `visibility`, `opacity` y `pointerEvents`. Llámalo en el `catch` del `dismiss` de `cancelar()` y de `abrirResumen()`. Con el modal restaurado, el usuario debe poder volver a cerrarlo: deja `abonoRegistrado()` como está para que **Cancelar** vuelva a intentar el `dismiss` con `ROL_GUARDADO`.
6. **R4:** en `resumen-abono.modal.ts`, cuando `guardado()` sea verdadero, muestra `<ion-note color="success" class="ion-text-center" data-testid="mensaje-abono-registrado">Abono registrado</ion-note>` (como `resumen-venta.modal.ts:98-102`) y un botón **Cerrar** (`data-testid="btn-cerrar-resumen-abono"`, `expand="block"`, `color="primary"`) habilitado, que llama `cerrarTrasGuardar()`. Ese método tiene su guarda (`cerrando` como signal; se activa antes del primer `await` y se libera en `finally`), llama `modalCtrl.dismiss({ guardado: true }, ROL_GUARDADO)` y, si vuelve a fallar, deja **Cerrar** habilitado. Mientras cierra, **Cerrar** queda deshabilitado con `aria-disabled` y `aria-busy`. Nunca vuelve a llamar `registrar`. **Aceptar** y **Volver a editar** siguen deshabilitados con `guardado()`.
7. **R7:** quita el `void` de las dos llamadas `descartarAviso()` en `expediente.page.ts`.
8. **R8:** `inject(CLOCK)` sin `optional` en `resumen-abono.modal.ts`; `formatearFecha` usa siempre `formatearFechaHoraRelativa(fecha, this.clock.ahora())`; quita el import de `formatearFechaHoraLegible` si queda sin uso. Provee `CLOCK` en todas las pruebas que montan `ResumenAbonoModalComponent` y hoy no lo proveen (`src/verificacion/b4-3/b4-3.verificacion.spec.ts` cerca de `:520`, `src/verificacion/b4-4/b4-4.verificacion.spec.ts`, y cualquier otra que falle).
9. **R9:** agrega `afterEach(() => { descartarAviso(); })` (o la llamada dentro del `afterEach` existente) en `abono.modal.spec.ts`, `expediente.page.spec.ts`, `vender.page.spec.ts`, `clientes.page.spec.ts` y `nueva-compra.modal.spec.ts`.
10. **R10:** agrega los dos casos de la revisión a `abono-ui.helpers.spec.ts`.

## Pruebas que hay que escribir o ajustar

- `expediente.page.spec.ts:515` y `vender.page.spec.ts:1110`: hoy exigen que no haya tarjeta con error de recarga; pasan a exigir la tarjeta **y** el mensaje de error de carga con **Reintentar**. El caso de cancelar sigue sin tarjeta.
- `abono.modal.spec.ts`: `dismiss` que rechaza en `abrirResumen()` y en `cancelar()` → el `ion-modal` queda visible (sin `visibility`/`opacity`/`pointer-events` en línea y `animated` como antes); con `dismiss` exitoso, sigue oculto.
- `resumen-abono.modal.spec.ts`: `registrar` resuelve y `dismiss` rechaza → nota "Abono registrado" (texto exacto), **Cerrar** visible y habilitado, **Aceptar** y **Volver a editar** deshabilitados; **Cerrar** llama `dismiss({ guardado: true }, ROL_GUARDADO)`; dos llamadas a `cerrarTrasGuardar()` con la primera en curso producen una sola llamada a `dismiss`; si el segundo `dismiss` falla, **Cerrar** vuelve a quedar habilitado; `registrar` se llamó una sola vez.
- `vender.page.spec.ts`: `onDidDismiss` rechaza con la venta guardada → tarjeta "Venta registrada" y ningún "No se pudo abrir"; rechaza sin venta guardada → "No se pudo abrir". `aria-busy="true"` en **Confirmar venta** mientras abre el resumen y sin el atributo en reposo.
- Las pruebas verifican el texto exacto que ve el usuario (`[data-testid="tarjeta-aviso"]`, notas, mensajes), no solo `toHaveBeenCalled`.

## Criterios de aceptación

Los de `criterios.md` de esta carpeta (C1–C11); el verificador los va a comprobar uno por uno intentando romperlos.

## Comandos de verificación

`npm run lint`, `npm run test:unit`, `npm run build` (sin advertencias de presupuesto) y `npx playwright test --workers=1` (todas las e2e). Espera a que termine cada uno antes de responder.
