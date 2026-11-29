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

# Retoma del B4B.3 (intento 2)

El intento 1 hizo la ronda 0 completa y el verificador pidió cambios (abajo, "Hallazgos de la verificación"). El ciclo se detuvo al empezar la ronda 1 porque un hallazgo estaba en pruebas de la Etapa 4 que no eran de este bloque; ya están permitidas (`src/verificacion/b4-1/` a `b4-5/`, solo en lo que dependa del aviso viejo).

**Estado del árbol (sin commit), hecho en la ronda 0:** todo lo de la tarea en las rutas permitidas: la tarjeta, la firma nueva de `mostrarAviso`, los títulos de error, los éxitos desde el expediente y Vender, sus pruebas y la e2e.

**Qué te toca:** corregir los hallazgos de abajo sin rehacer lo que ya cumple, y correr los comandos de verificación. En particular:

- **`src/verificacion/b4-3/b4-3.verificacion.spec.ts:340` y `:499`:** pasan a verificar que se llamó a `mostrarAviso` (con el tipo, título y mensaje que corresponden) donde antes esperaban `mockToastCtrl.create`. Revisa también `b4-1`, `b4-2`, `b4-4` y `b4-5`: quita los `ToastController`/`mockToastCtrl` que ya no hagan falta y ajusta solo lo que dependa del aviso viejo.
- **E2E intermitente (`e2e/expediente-avisos.spec.ts:350`):** el clic de prueba en el centro de la pantalla cae sobre **Pagar todo** y abre un modal, y la prueba se cuelga. Elige un punto del centro de la tarjeta que esté sobre algo inofensivo, o comprueba "no recibe toques" con `document.elementFromPoint` y una marca de clic en un elemento sin acción, sin abrir modales. Comprueba la estabilidad con `npx playwright test e2e/expediente-avisos.spec.ts --workers=1 --repeat-each=3`: las tres corridas deben pasar.
- **Detalle barato:** quita los `ToastController` y `mockToastCtrl` que quedan en `abono.modal.spec.ts`, `clientes.page.spec.ts`, `expediente.page.spec.ts`, `nueva-compra.modal.spec.ts` y `vender.page.spec.ts`, ya que los componentes no los inyectan.

# Hallazgos de la verificación (ronda 1)


## Criterios que no se cumplen
- C14: Al correr `npm run test:unit`, 583 pruebas pasaron pero 2 fallaron en `src/verificacion/b4-3/b4-3.verificacion.spec.ts` (líneas 340 y 499) porque siguen esperando `mockToastCtrl.create` tras retirar `ToastController` de `ExpedientePage` y `AbonoModalComponent`. Además `e2e/expediente-avisos.spec.ts` mostró intermitencia al repetirse.
- C15: Los archivos tocados por el implementador corresponden a rutas permitidas (`PLAN.md` fue modificado antes por el coordinador). `npm run lint` salió con código 0 y `npm run build` con código 0 sin advertencias, pero `npm run test:unit` salió con código 1 (2 fallos en `src/verificacion/b4-3/b4-3.verificacion.spec.ts`) y en la corrida posterior `npx playwright test --workers=1` salió con código 1 (33 pasaron, 1 timeout en `e2e/expediente-avisos.spec.ts`).

## Hallazgos bloqueantes
- `src/verificacion/b4-3/b4-3.verificacion.spec.ts:340` (C14): Las pruebas `C12: Editar con doble toque y error de creacion muestra toast y libera guarda; sin guardar no recarga` (línea 340) y `C21 y C23: present() falla antes de guardar muestra toast y libera UI; si ya guardo y dismiss falla no muestra toast` (línea 499) fallan en `npm run test:unit` (`Expected "vi.fn()" to be called... Number of calls: 0`) porque siguen verificando `mockToastCtrl.create`, mientras que `ExpedientePage` y `AbonoModalComponent` ya muestran la tarjeta con `mostrarAviso`. El archivo no estaba incluido en las rutas permitidas del bloque, por lo que `npm run test:unit` termina con código 1 (C14 y C15).
- `e2e/expediente-avisos.spec.ts:350` (C15): La prueba es intermitente (falló por timeout de 90 s en la corrida completa `npx playwright test --workers=1` tras revertir la mutación y 1 de 3 veces al ejecutar `npx playwright test e2e/expediente-avisos.spec.ts --workers=1 --repeat-each=3`). En la línea 350, `el?.click()` sobre `document.elementFromPoint(cx, cy)` en el centro del viewport sobre el expediente cae sobre `btn-pagar-todo` (o su hijo) y abre `app-abono-modal` en modo `Pagar todo`; inmediatamente después la línea 360 intenta `await btnPagarTodo.click()`, que queda interceptado por el `<ion-modal>` ya abierto hasta agotar el timeout.

## Detalles (corrige solo si es barato)
- `src/app/cartera/ui/abono.modal.spec.ts:4` (C1): En `abono.modal.spec.ts`, `clientes.page.spec.ts`, `expediente.page.spec.ts`, `nueva-compra.modal.spec.ts` y `vender.page.spec.ts` aún queda `ToastController` importado y provisto como `mockToastCtrl` en `TestBed`, aunque los componentes ya no lo inyectan (no afecta el comportamiento ni el código de producción).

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

# Criterios de aceptación — B4B.3

**Antes de responder, espera a que termine cada comando** (pruebas, lint, build). No cierres el turno con comandos corriendo en segundo plano ni con un "esperando el resultado": la respuesta final debe traer el resultado de cada comando que citas como evidencia. Si un comando tarda, espera; el límite es de 60 minutos.

Las e2e se miden a 390 × 844 en el proyecto e2e (Chromium). "La tarjeta" es el elemento que crea `mostrarAviso`; "se cruza" significa que los rectángulos de `getBoundingClientRect` se solapan en al menos 1 px. Los mockups aprobados están en `planificacion/etapas/4b-ajustes-visuales/revision/mockup-confirmacion-centro.png` y `mockup-errores-centro.png`.

- C1: Ningún archivo de `src/app` crea un `ion-toast` (`ToastController`, `<ion-toast>`) para avisos; `mostrarAviso` muestra la tarjeta. No quedan `ToastController` inyectados sin uso, ni anclas (`id`) que solo existían para el aviso, ni exportaciones sin uso (regla 9).
- C2: La tarjeta de éxito mide 200 px de ancho, fondo `rgb(23, 24, 27)`, borde 1 px `rgb(42, 44, 49)`, radio 22 px; ícono en círculo de 60 px con borde 2 px `rgb(52, 211, 153)`; el texto a 17 px y peso 600; `role="status"`. La de error mide 280 px de ancho, mismo fondo, borde y radio; ícono con borde 2 px `rgb(255, 107, 107)`; título a 17 px peso 600 y mensaje a 14 px color `rgb(161, 161, 170)`; `role="alert"`. El ícono tiene `aria-hidden="true"`.
- C3: La tarjeta está centrada en el viewport (su centro a ±2 px del centro de la pantalla), por encima de vistas y modales, y no recibe toques: `document.elementFromPoint` en su centro devuelve lo que está debajo, y un clic en ese punto llega a ese elemento. No oscurece el fondo (no hay backdrop).
- C4: "Abono registrado" aparece después de que el modal de abono y su resumen salieron del DOM y con la deuda nueva ya visible en el expediente; nunca mientras el modal sigue en el DOM. Si el modal se cierra sin guardar (Cancelar), no aparece.
- C5: "Venta registrada" aparece en Vender después de que el resumen salió del DOM y la vista recargó los lotes; no aparece si el resumen se cierra con **Volver a editar**.
- C6: La de éxito desaparece del DOM a los 1200 ms (más la salida de ≈200 ms) y la de error a los 3000 ms (más la salida), comprobado con temporizadores falsos en `aviso.spec.ts`; en la e2e, la de éxito ya no está a los 2 s.
- C7: Una sola tarjeta a la vez: mostrar otra reemplaza a la anterior (nunca hay dos en el DOM). Abrir un modal (por ejemplo **Pagar todo** enseguida después de "Abono registrado") la quita antes de que el modal termine de abrir, y `descartarAviso()` también.
- C8: Cada error muestra su título exacto y el mensaje de `mensajeDeError(error)`: "No se pudo guardar el cliente", "No se pudo guardar el aporte", "No se pudo guardar la compra", "No se pudo registrar la venta", "No se pudo abrir el resumen", "No se pudo abrir" (Clientes, expediente y Vender al abrir un modal) y el de Vender si su recarga falla (o el que el implementador justifique en el reporte). Los títulos viven en `mensajes-error.ts` y los mensajes existentes no cambiaron. Cubierto con `toBe` en las pruebas unitarias de cada sitio.
- C9: Después de un error, el modal o la vista quedan como estaban y el botón principal queda habilitado para reintentar (pruebas unitarias de cada modal).
- C10: Si mostrar la tarjeta falla, `mostrarAviso` no lanza y la acción que la llamó termina igual (`aviso.spec.ts`).
- C11: Con `prefers-reduced-motion: reduce`, la tarjeta no anima el tamaño (solo fundido o nada).
- C12: En la tarjeta de error sobre el modal de abono abierto, la tarjeta no se cruza con **Cancelar** del encabezado ni con **Revisar abono**, y mide 280 px de ancho; el mensaje largo "La fecha del abono es anterior a una factura que paga" cabe sin salirse de la tarjeta.
- C13: `e2e/expediente-avisos.spec.ts` cubre C3, C4, C5, C6 (que la de éxito ya no está a los 2 s), C7 y C12 con valores exactos, y falla si la tarjeta vuelve a salir mientras el modal sigue en el DOM.
  Cómo comprobarlo: mover temporalmente el `mostrarAviso` de éxito de vuelta al resumen del abono antes del `dismiss`, correr la prueba, ver que falla y devolver el código a como estaba.
- C14: Las pruebas existentes siguen pasando; solo cambian las que medían `ion-toast` o esperaban la firma anterior de `mostrarAviso`.
- C15: El bloque solo modifica las rutas permitidas; `npm run lint`, `npm run test:unit`, `npm run build` y `npx playwright test --workers=1` terminan con código 0 y el build no muestra advertencias.
