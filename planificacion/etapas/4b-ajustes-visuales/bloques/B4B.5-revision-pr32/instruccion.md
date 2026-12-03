[MODO EJECUTOR]

# Contexto base para bloques delegados

Eres el desarrollador de un bloque del proyecto **Gestor de Resmas**. Tu tarea está al final de este archivo: la parte del plan que va copiada en tu tarea es la fuente de verdad. Si algo de este contexto la contradice, manda la tarea, y lo informas en tu reporte.

## Proyecto

Aplicación Android, 100 % offline, para administrar un negocio de venta de resmas de papel Carta y Oficio: compra de cajas por lotes, ventas con precio por lote, cartera de clientes con abonos y control financiero que separa el capital de la ganancia.

- Requisitos: `planificacion/especificaci_n_y_dise_o_del_sistema.md`, con las correcciones de `planificacion/comun/modelo-contable.md`, que tiene prioridad.
- Montos en pesos colombianos (COP) y cantidades: **siempre enteros**. Nunca uses decimales para dinero.

## Stack (versiones instaladas)

| Área | Versión |
|------|---------|
| Angular | 22, con componentes standalone y signals |
| Ionic | 9 (`@ionic/angular`) |
| Capacitor | 8 |
| TypeScript | 6, con `strict: true` |
| Pruebas unitarias | Vitest 5 mediante `ng test` (builder de Angular, entorno jsdom) |
| Pruebas e2e | Playwright |
| Base de datos | `@capacitor-community/sqlite` 8.x en la app y `sql.js` 1.11.0 en las pruebas |

## Arquitectura

Organización por funcionalidad (screaming) con capas hexagonales:

```
src/app/
├── shared/
│   ├── domain/           tipos de dominio compartidos (pesos, resmas, medios de pago, fecha)
│   └── infrastructure/   puerto SqlDatabase, adaptadores y migraciones
├── <funcionalidad>/      inventario, clientes, ventas, cartera, finanzas
│   ├── domain/           reglas puras: sin Angular, sin SQLite, sin fechas del sistema
│   ├── application/      casos de uso: orquestan el dominio y los puertos dentro de una transacción
│   ├── infrastructure/   repositorios SQLite que implementan los puertos
│   └── ui/               páginas y componentes de Ionic
└── testing/              utilidades solo para pruebas (adaptador sql.js)
```

- `domain/` no importa nada de Angular, Ionic, Capacitor ni SQLite.
- Las dependencias apuntan hacia adentro: `ui` → `application` → `domain`; `infrastructure` implementa los puertos de `domain` o `application`.
- **Nombres:** los conceptos de dominio van en español, igual que el esquema (`Lote`, `Venta`, `registrarAbono`). Los sufijos técnicos van en inglés (`*.port.ts`, `*.adapter.ts`, `*.repository.ts`, `*.spec.ts`). Los comentarios, los textos de las pruebas y los mensajes internos de los errores, en inglés. Las pantallas muestran los errores de negocio en español, traduciéndolos por su `codigo`.
- Para el estado compartido, reutiliza la función que ya existe. Nunca reimplementes con otra forma un paso que ya tiene función (por ejemplo, registrar un movimiento de dinero).

## Reglas de calidad y de interfaz

- **Reglas 1 a 12 de `CLAUDE.md`** (raíz del repositorio): son obligatorias en todo bloque. Léelas antes de empezar: validación de cada campo, guarda contra el doble envío, vista bloqueada mientras procesa, cuatro estados de carga, reintentos seguros, pruebas obligatorias, dinero en enteros, confirmación de acciones irreversibles, sin código muerto, accesibilidad mínima, fechas desde `CLOCK` y checklist del PR.
- **Diseño:** las pantallas siguen `planificacion/comun/diseno.md` y los mockups aprobados.
- **Montos que se escriben:** usa siempre el campo de pesos de `src/app/shared/ui/` (muestra "$ 3.800" y entrega el entero `3800`, o `null` si está vacío). No crees otro campo de dinero.
- **La app es *zoneless*:** el estado que cambia después de un `await` vive en signals; si no, la pantalla no se actualiza.
- **Encabezado de las vistas y barra de estado (issue #29):** el espacio de la barra de estado de Android lo da una sola regla global (`src/app/shared/ui/estilos/_encabezado.scss`): área segura + 16 px. **Nunca fijes `padding` ni `padding-top` en el `ion-toolbar` del encabezado de una vista;** si la vista necesita otro espacio que 16 px, declara `--app-encabezado-extra` en su toolbar. Toda vista nueva del router se agrega a `e2e/area-segura.spec.ts`. En el navegador el área segura vale 0, así que sin esa prueba el problema solo se ve en el teléfono.

## Reglas de trabajo

1. **Solo tocas las rutas permitidas** de tu tarea. Si necesitas otra, no la toques: detente y explícalo en el reporte.
2. **No uses git:** nada de `commit`, `add`, `stash`, `checkout` ni `push`. El coordinador revisa y hace los commits.
3. **Pruebas primero** cuando haya una regla con resultado esperado claro: escribe la prueba, mírala fallar (RED), implementa (GREEN) y refactoriza con las pruebas en verde. Escribe una prueba por cada regla que pide la tarea, y cada prueba verifica todos los efectos observables de la regla.
4. **Archivos temporales** fuera del repositorio. Si alguno queda dentro, informa su ruta exacta.
5. **No instales dependencias** salvo que la tarea lo pida, y nunca corras formateadores, generadores ni instalaciones sobre todo el repositorio.
6. **Pruebas que prueban lo que dicen:**
   - prueba intentando romper el código: además del caso feliz, cubre valores límite, el segundo y el último elemento (no solo el primero), repetir la acción (doble envío) y fallos de carga o escritura;
   - cada prueba llama a la función que nombra su título;
   - un rechazo esperado se acota al error exacto: `toThrow(expect.objectContaining({ codigo: '...' }))` o un mensaje concreto, nunca `toThrow()` o `rejects.toThrow()` a secas;
   - nada de `try/catch` para verificar un error: si no se lanza, la prueba tiene que fallar;
   - los casos límite usan el valor límite exacto.
7. **Engram:** tienes acceso de solo lectura. Úsalo si te sirve para tener contexto; nunca intentes escribir en él.
8. **Cierra todo servidor** que levantes para una prueba apenas termine.

## Trampas conocidas del stack

- **`@capacitor-community/sqlite`:** dentro de una transacción manual (`beginTransaction` / `commitTransaction` / `rollbackTransaction`), llama a `run`, `execute` y `executeSet` con `transaction = false`. Si no, el plugin abre su propia transacción.
- **En web (jeep-sqlite)**, después de cada commit hay que llamar a `saveToStore(nombreBD)`, o los datos se pierden al recargar.
- **En web y en las pruebas se usa la misma `sql.js@1.11.0`:** jeep-sqlite 2.8 trae empaquetado el JS de sql.js 1.11 y necesita el `.wasm` de **esa** versión (`angular.json` copia `sql-wasm.wasm` desde `node_modules/sql.js/dist`). No subas `sql.js` sin comprobar la compatibilidad con jeep-sqlite.
- **`sql.js` funciona dentro de `ng test`** con `await initSqlJs()` sin configuración extra (verificado con la versión 1.11.0).
- **SQLite no valida tipos por sí solo:** los CHECK del esquema usan `typeof(col) = 'integer'`. No los quites.
- **`PRAGMA foreign_keys = ON`** se activa en cada conexión, no queda guardado en la base.
- **Windows y PowerShell 5.1:** guarda los archivos en UTF-8 sin BOM.

## Verificación antes de terminar

Corre en primer plano y copia el resultado de cada uno en tu reporte:

```
npm run lint
npm run test:unit
npm run build
npm run test:e2e
```

Si tu bloque corre en paralelo con otro, la tarea dice cuáles de estos comandos corre el coordinador (por ejemplo, `build` porque los dos escribirían en `www/`, o `test:e2e` porque ambos usarían el puerto 4200).

## Reporte final

1. Qué hiciste, archivo por archivo.
2. Qué `S#` de la tarea cubriste y con qué prueba.
3. Resultado de cada comando de verificación (`<comando>: <resultado observado>`).
4. Lo que quedó pendiente o no pudiste verificar.
5. Rutas de archivos temporales, si las hubo.

Cierra con una sección `## Key Learnings` de 1 a 5 puntos numerados, cada uno con un aprendizaje reutilizable en una oración completa. Omítela si no hubo ninguno.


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


# Criterios de aceptación — B4B.5

**Antes de responder, espera a que termine cada comando** (pruebas, lint, build). No cierres el turno con comandos corriendo en segundo plano ni con un "esperando el resultado": la respuesta final debe traer el resultado de cada comando que citas como evidencia. Si un comando tarda, espera; el límite es de 60 minutos.

Tus pruebas van en `src/verificacion/b4b-5/` (Vitest; se corren con `npm run test:unit`).

- C1: Expediente: abono guardado (`onDidDismiss` con `ROL_GUARDADO`) y `cargarExpediente` falla → aparece la tarjeta con el texto "Abono registrado" y también el mensaje de error de carga con el botón **Reintentar**. Con recarga exitosa, la tarjeta sale igual que antes. Con `ROL_CANCELAR`, no hay tarjeta.
- C2: Vender: venta guardada y `cargarDatos` falla → tarjeta "Venta registrada" y el error de carga con **Reintentar**; el formulario quedó reiniciado (sin líneas). Cancelar no muestra tarjeta.
- C3: Modal de abono: si `modalCtrl.dismiss` rechaza después de `ocultarModalParaCierre()`, tanto en `abrirResumen()` (abono guardado) como en `cancelar()` (con `abonoRegistrado()` verdadero), el `ion-modal` queda sin `visibility`, `opacity` ni `pointer-events` en línea y con `animated` igual al valor previo. Con `dismiss` exitoso, sigue oculto. Después de restaurado, **Cancelar** vuelve a intentar `dismiss` con `ROL_GUARDADO` y `registrar` no se vuelve a llamar.
- C4: Resumen del abono: `registrar` resuelve y `dismiss` rechaza → se ve la nota "Abono registrado" (texto exacto), **Aceptar** y **Volver a editar** deshabilitados y **Cerrar** visible y habilitado. **Cerrar** llama `dismiss({ guardado: true }, ROL_GUARDADO)`; dos toques seguidos con el primero en curso producen una sola llamada; mientras cierra, **Cerrar** tiene `disabled`, `aria-disabled="true"` y `aria-busy="true"`; si vuelve a fallar, **Cerrar** queda habilitado otra vez. `registrar` se llamó una sola vez en todo el flujo. Con `dismiss` exitoso en el primer intento no se ve **Cerrar** antes de guardar.
- C5: Vender: si `onDidDismiss()` rechaza con la venta ya guardada (`alGuardar` llamado), se muestra "Venta registrada" y nunca "No se pudo abrir"; también si la recarga pendiente falla. Si rechaza sin venta guardada, se muestra el error "No se pudo abrir" con su mensaje, como antes.
- C6: **Confirmar venta** (`btn-confirmar-venta`) tiene `aria-busy="true"` mientras `abriendoResumen()` o `guardando()` y no tiene el atributo en reposo. La e2e de estilos sigue viéndolo lima con opacidad 0,6 mientras abre el resumen, no gris.
- C7: En `expediente.page.ts` no queda ningún `void descartarAviso()`.
- C8: `resumen-abono.modal.ts` usa `inject(CLOCK)` sin `optional`, y `formatearFecha` no tiene respaldo a `formatearFechaHoraLegible`. Montar el resumen sin proveer `CLOCK` falla con error de inyección (no cae en silencio a la fecha completa).
- C9: `abono.modal.spec.ts`, `expediente.page.spec.ts`, `vender.page.spec.ts`, `clientes.page.spec.ts` y `nueva-compra.modal.spec.ts` llaman `descartarAviso()` en `afterEach`; al terminar cada prueba no queda `[data-testid="tarjeta-aviso"]` en `document.body`.
- C10: `abono-ui.helpers.spec.ts` prueba `2026-11-20 23:59:59` → `Hoy · 11:59 p. m.` y `2026-11-21 00:00:00` → `21 nov 2026 · 12:00 a. m.` (con `ahora` = 2026-11-20 12:00).
- C11: `npm run lint`, `npm run test:unit`, `npm run build` y `npx playwright test --workers=1` pasan. Solo cambiaron archivos de las rutas permitidas, y las pruebas existentes que cambiaron son las que asertaban el comportamiento viejo de R2, R6 u R8.
