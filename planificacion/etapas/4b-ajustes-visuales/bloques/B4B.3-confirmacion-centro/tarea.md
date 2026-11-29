# Tarea B4B.3 — Confirmaciones y errores con tarjeta al centro (issue #26)

## Objetivo

Miguel probó la APK de B4B.1 y B4B.2. El aviso de éxito abajo ("Abono registrado", "Venta registrada") sale mientras el modal se cierra y la vista se recarga, y esa mezcla de movimientos se ve como un fallo. Se reemplazan los avisos (`ion-toast`) por una **tarjeta pequeña al centro**, igual para éxito y error, como en los mockups aprobados.

## Specs (copiadas del plan)

- **D9:** "`mostrarAviso` deja de usar `ion-toast` y muestra una tarjeta pequeña centrada, no interactiva (no oscurece ni recibe toques), con ícono y texto. **Éxito:** chulo verde `#34D399` y el texto ("Venta registrada", "Abono registrado"); sale cuando el modal ya terminó de cerrarse y la vista ya muestra los datos nuevos; fundido de entrada (≈150 ms), 1,2 s visible, fundido de salida (≈200 ms); `role="status"`. **Error:** X roja `#FF6B6B`, un título según la acción ("No se pudo guardar", "No se pudo registrar la venta"…) y debajo el mensaje de `mensajes-error.ts`; unos 3 s; `role="alert"`; el modal o la vista quedan como estaban, con el botón habilitado. Una sola tarjeta a la vez y abrir un modal la quita (como en D5). Los errores de cada campo siguen junto al campo."
- **S4:** "El aviso no tapa acciones ni la barra de pestañas."
- **S6:** reglas 10 (accesibilidad) y 11 (`CLOCK`, nada de `new Date()`) de `CLAUDE.md`.

Mockups aprobados (imágenes, ábrelos): `planificacion/etapas/4b-ajustes-visuales/revision/mockup-confirmacion-centro.png` y `planificacion/etapas/4b-ajustes-visuales/revision/mockup-errores-centro.png`.

## Qué hay hoy (después de B4B.2)

- `src/app/shared/ui/aviso.ts`: `mostrarAviso(toastCtrl, mensaje, tipo, ancla?)` crea un `ion-toast` con las opciones de `aviso-opciones.ts` (`OPCIONES_AVISO`), guarda el aviso activo, lo reemplaza si sale otro y lo descarta con `descartarAviso()` o al escuchar `ionModalWillPresent`. Si crear o presentar falla, no lanza.
- **Éxitos, mostrados desde el resumen antes de cerrarlo** (la causa del efecto raro):
  - `cartera/ui/resumen-abono.modal.ts:392`: `mostrarAviso(..., 'Abono registrado', 'exito', 'app-tab-bar')` y después `modalCtrl.dismiss(...)` del resumen y del modal de abono;
  - `ventas/ui/resumen-venta.modal.ts:341`: `mostrarAviso(..., 'Venta registrada', 'exito', 'vender-footer')` y después `modalCtrl.dismiss(...)`.
  - Las vistas de abajo ya saben cuándo se guardó y recargan: `clientes/ui/expediente.page.ts:697-698` (`onDidDismiss`, `ROL_GUARDADO`, recarga) y `ventas/ui/vender.page.ts:1085` (`abrirResumen`, `onDidDismiss`, `ROL_GUARDADO`, `cargarDatos()`).
- **Errores** (`tipo 'error'`, anclados al `ion-header`):
  - `cliente.modal.ts:309` (`guardar`), `finanzas/ui/aporte.modal.ts:383` (`guardar`), `inventario/ui/nueva-compra.modal.ts:691` (`guardar`), `ventas/ui/resumen-venta.modal.ts:323` (`aceptar`), `cartera/ui/abono.modal.ts:812` (`abrirResumen`);
  - en vistas: `clientes/ui/clientes.page.ts:509` (`abrirModalCliente`), `clientes/ui/expediente.page.ts:726` (al abrir el modal de editar o de abono), `ventas/ui/vender.page.ts:1164` (`crearNuevoCliente` y `abrirResumen`).
- Anclas que dejarán de usarse: `id="app-tab-bar"` en `shell/tabs.page.ts` y el `id` del pie de Vender, si solo existían para el aviso.

## Rutas

**Permitidas** (solo estas):

- `src/app/shared/ui/aviso.ts`, `src/app/shared/ui/aviso-opciones.ts`, `src/app/shared/ui/aviso.spec.ts`
- Un componente o estilo nuevo para la tarjeta, solo dentro de `src/app/shared/ui/` (por ejemplo `tarjeta-aviso.component.ts` y su `.spec.ts`, o `estilos/_aviso.scss` más su `@forward` en `estilos/_index.scss`)
- Los diez sitios que llaman a `mostrarAviso` y sus `.spec.ts`: `cartera/ui/abono.modal.ts`, `cartera/ui/resumen-abono.modal.ts`, `clientes/ui/cliente.modal.ts`, `clientes/ui/clientes.page.ts`, `clientes/ui/expediente.page.ts`, `finanzas/ui/aporte.modal.ts`, `inventario/ui/nueva-compra.modal.ts`, `ventas/ui/resumen-venta.modal.ts`, `ventas/ui/vender.page.ts` (todo bajo `src/app/`)
- `src/app/shell/tabs.page.ts` y su `.spec.ts` (solo quitar el `id` si ya no se usa)
- `src/app/shared/ui/mensajes-error.ts` y su `.spec.ts`: **solo para agregar** los títulos de error del punto 5 (por ejemplo, un objeto `TITULOS_ERROR`); los mensajes existentes no cambian
- Las pruebas de la Etapa 4 `src/verificacion/b4-1/` a `src/verificacion/b4-5/` (`b4-N.verificacion.spec.ts`): **solo** lo que dependa del aviso viejo (`ToastController`, `mockToastCtrl`, `create` del aviso), que pasa a verificar `mostrarAviso` con el mismo propósito
- `e2e/expediente-avisos.spec.ts`, y `e2e/verificacion/b4b-2/b4b-2.verificacion.spec.ts` **solo** en las aserciones de posición y de `ion-toast` de los avisos, que pasan a verificar la tarjeta

**Prohibidas:** todo lo demás, en especial el dominio y la aplicación (`*/domain/**`, `*/application/**`), cambiar los mensajes existentes de `mensajes-error.ts`, los demás estilos de `shared/ui/estilos/`, `src/global.scss`, `src/theme/**`, `angular.json`, `package.json`, `e2e/verificacion/b4b-3/**` (carpeta del verificador) y `planificacion/**`. No corras `npm install`.

## Qué hacer

1. **La tarjeta.** `mostrarAviso` muestra una tarjeta centrada en la pantalla, por encima de vistas y modales, que **no recibe toques** (`pointer-events: none`) y no oscurece el fondo. Puedes crearla con un componente de Angular o con elementos del DOM; no uses `ion-toast`, `ion-alert` ni `ion-modal`. Diseño (según los mockups):
   - tarjeta `#17181B`, borde 1 px `#2A2C31`, radio 22 px, sombra; contenido centrado;
   - ícono en círculo de 60 px: éxito con chulo verde `#34D399` (fondo `rgba(52, 211, 153, 0.14)`, borde 2 px `#34D399`); error con X roja `#FF6B6B` (fondo `rgba(255, 107, 107, 0.14)`, borde 2 px `#FF6B6B`). El ícono es decorativo (`aria-hidden="true"`);
   - éxito: 200 px de ancho, el texto a 17 px, peso 600; error: 280 px de ancho, un título a 17 px peso 600 y debajo el mensaje a 14 px en `#A1A1AA`;
   - entrada con fundido y leve crecimiento (≈150 ms), salida con fundido (≈200 ms). Éxito visible 1200 ms; error visible 3000 ms. Respeta `prefers-reduced-motion` (sin animación de tamaño).
   - éxito con `role="status"` y `aria-live="polite"`; error con `role="alert"`.
2. **Una sola a la vez.** Si sale otra, reemplaza a la anterior. Abrir un modal (`ionModalWillPresent`) o llamar a `descartarAviso()` la quita de inmediato. Si mostrarla falla, `mostrarAviso` no lanza.
3. **Firma.** Cambia la firma de `mostrarAviso` a lo que la tarjeta necesita (ya no recibe `ToastController` ni ancla): por ejemplo `mostrarAviso({ tipo: 'exito', mensaje })` y `mostrarAviso({ tipo: 'error', titulo, mensaje })`. Quita lo que quede sin uso (`ToastController` inyectado donde ya no se usa, las anclas, `OPCIONES_AVISO` si sobra): regla 9, sin código muerto. Si `aviso-opciones.ts` deja de tener sentido, puedes borrarlo.
4. **Éxito cuando todo terminó.** Quita los `mostrarAviso` de éxito de `resumen-abono.modal.ts` y `resumen-venta.modal.ts`. Muéstralos desde la vista de abajo, **después** de que el modal (y el resumen) terminaron de cerrarse (`onDidDismiss`) y de que la recarga de datos terminó: "Abono registrado" en `expediente.page.ts` (cuando el modal de abono vuelve con `ROL_GUARDADO`) y "Venta registrada" en `vender.page.ts` (cuando el resumen vuelve con `ROL_GUARDADO` o con la venta guardada). Si la recarga falla, se muestra el error de carga de la vista, no la confirmación.
5. **Títulos de error.** Agrega estos títulos a `mensajes-error.ts` (regla 1: el texto que ve el usuario sale de ahí) y úsalos con el mensaje de `mensajeDeError(error)` debajo:
   - `cliente.modal.ts` → "No se pudo guardar el cliente"; `aporte.modal.ts` → "No se pudo guardar el aporte"; `nueva-compra.modal.ts` → "No se pudo guardar la compra"; `resumen-venta.modal.ts` → "No se pudo registrar la venta";
   - `abono.modal.ts` (`abrirResumen`) → "No se pudo abrir el resumen";
   - `clientes.page.ts`, `expediente.page.ts` y `vender.page.ts` al abrir un modal → "No se pudo abrir"; `vender.page.ts` en `abrirResumen` si la recarga posterior falla → "No se pudo actualizar".
   Si un título no encaja con lo que de verdad hace el código en ese punto, elige uno igual de corto y explica el cambio en el reporte.
6. **Pruebas unitarias.** `aviso.spec.ts`: la tarjeta de cada tipo con su texto, rol, ancho e ícono; reemplazo de una por otra; que se quita al abrir un modal y con `descartarAviso()`; que desaparece del DOM tras 1200 ms (éxito) y 3000 ms (error) con temporizadores falsos; que un fallo no lanza. En cada sitio: el texto exacto del éxito o del título y mensaje del error. En `expediente.page.spec.ts` y `vender.page.spec.ts`: la confirmación se pide después de la recarga, no antes, y no se pide si el modal se cerró sin guardar.
7. **E2E** (`e2e/expediente-avisos.spec.ts`, a 390 × 844): reemplaza las mediciones de `ion-toast` por la tarjeta. Comprueba que "Abono registrado" aparece **después** de que el modal de abono salió del DOM y con la deuda nueva ya en pantalla; que está centrada (centro de la tarjeta a ±2 px del centro del viewport); que no recibe toques (un clic en su centro llega a lo que está debajo: por ejemplo, tocar **Pagar todo** a través de ella, o comprobar con `document.elementFromPoint` que el elemento en su centro no es la tarjeta); que desaparece sola; que abrir **Pagar todo** enseguida la quita; lo mismo con "Venta registrada" en Vender. Para el error, como en el navegador no se puede provocar un fallo de guardado, muestra la tarjeta de error con `mostrarAviso` desde la página de forma controlada (por ejemplo, exponiendo la función solo en la prueba o creando el elemento con el mismo componente) sobre el modal de abono abierto, y mide centro, ancho 280 px, que no se cruza con **Cancelar** del encabezado y que no recibe toques.
8. Actualiza las aserciones de `e2e/verificacion/b4b-2/b4b-2.verificacion.spec.ts` que medían `ion-toast` para que midan la tarjeta con el mismo propósito (no se cruza con la barra ni con **Revisar pago**, se quita al abrir otro modal). No cambies el resto de ese archivo.

## Comandos de verificación

`npm run lint`, `npm run test:unit`, `npm run build` (sin advertencias de presupuesto) y `npx playwright test --workers=1` (todas las e2e).
