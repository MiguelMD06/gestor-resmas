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

# Retoma del B4B.2 (intento 2)

El intento 1 hizo la ronda 0 completa y el verificador pidió cambios (abajo, "Hallazgos de la verificación"). El ciclo se detuvo al empezar la ronda 1 porque uno de los hallazgos estaba en un archivo que no era de este bloque; ya está permitido.

**Estado del árbol (sin commit), hecho en la ronda 0:** todo lo de la tarea, en las rutas permitidas: `shared/ui/aviso.ts` y su prueba, el `id` de la barra en `tabs.page.ts`, `formatearFechaHoraRelativa` y su prueba, el expediente sin botones sin deuda, los diez avisos con `mostrarAviso`, sus pruebas y `e2e/expediente-avisos.spec.ts`.

**Qué te toca:** corregir los hallazgos de abajo sin rehacer lo que ya cumple, y correr los comandos de verificación. Además:

- **`src/verificacion/b4-2/b4-2.verificacion.spec.ts`** (prueba de la Etapa 4, ahora permitida): solo actualiza la aserción de la fecha del campo para que espere `Hoy · 12:00 p. m.` con el `CLOCK` de la prueba. No cambies nada más de ese archivo.
- **`typecheck:e2e`:** importar `aviso.ts` desde la e2e mete los tipos de Ionic/Angular en el programa de las e2e y rompe la comprobación de tipos de otros archivos. Mueve las opciones de los avisos (constantes puras, sin imports) a `src/app/shared/ui/aviso-opciones.ts` (permitido), haz que `aviso.ts` las use y que la e2e importe solo ese archivo. No toques `tsconfig.e2e.json`.
- **E11 intermitente:** antes de crear y medir el aviso, espera a que el modal termine de abrir (por ejemplo, el evento `ionModalDidPresent` o que su posición deje de cambiar entre dos cuadros). Comprueba la estabilidad con `npx playwright test e2e/expediente-avisos.spec.ts --workers=1 --repeat-each=3`: las tres corridas deben pasar.

# Hallazgos de la verificación (ronda 1)


## Criterios que no se cumplen
- C13: Al mutar temporalmente `aviso.ts` a `position: 'bottom'` sin ancla, `npx.cmd playwright test e2e/expediente-avisos.spec.ts --workers=1` falló en línea 177 (`seCruzan(toastVentaRect, tabBarRectEnVender)`). Sin embargo, tras restaurar `aviso.ts` exactamente como estaba, `e2e/expediente-avisos.spec.ts` falló 2/2 corridas directas (línea 242 `bottom: 970 > 844` y línea 105 `seCruzan(toastErrorClienteRect, btnGuardarClienteRect)`) y 3/3 con `--repeat-each=3` (líneas 105, 104 `bottom: 891.48 > 844`, 105) porque mide el toast inmediatamente tras `toBeVisible()` antes de que termine la animación de apertura del modal sheet.
- C14: `npm.cmd run test:unit` falla en `src/verificacion/b4-2/b4-2.verificacion.spec.ts:141` (`AssertionError: expected 'Hoy · 12:00 p. m.' to contain '20 nov 2026 · 12:00 p. m.'`). Las demás 72 suites (580 tests) pasaron.
- C15: Solo se modificaron rutas permitidas (`git status -s`) y `npm.cmd run build` terminó con código 0 y 0 advertencias. Sin embargo: `npm.cmd run lint` salió con código 1 en `typecheck:e2e` (3 errores TS2345 en `e2e/estilos-compartidos.spec.ts:82`, `e2e/verificacion/b4b-1/b4b-1.adversarial.spec.ts:37` y `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts:81` por la importación de `../src/app/shared/ui/aviso` en `e2e/expediente-avisos.spec.ts`, que arrastra `@ionic/angular` a `tsconfig.e2e.json`); `npm.cmd run test:unit` salió con código 1 por `b4-2.verificacion.spec.ts:141`; y aunque `npx.cmd playwright test --workers=1` pasó 31/31 en la primera corrida, `e2e/expediente-avisos.spec.ts` falló 3/3 al repetirlo (`--repeat-each=3`).

## Hallazgos bloqueantes
- `e2e/expediente-avisos.spec.ts:3` (C15): `npm run lint` falla con código 1 en `typecheck:e2e` (`tsc -p tsconfig.e2e.json`) con 3 errores TS2345 (`e2e/estilos-compartidos.spec.ts:82`, `e2e/verificacion/b4b-1/b4b-1.adversarial.spec.ts:37`, `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts:81`). Causa: la línea 3 de `e2e/expediente-avisos.spec.ts` (`import { OPCIONES_AVISO } from '../src/app/shared/ui/aviso'`) arrastra `@ionic/angular`/`@ionic/core` y su aumentación global `HTMLElementTagNameMap` a `tsconfig.e2e.json`, cambiando el tipo inferido de `querySelectorAll('ion-segment-button')` a `HTMLIonSegmentButtonElement` frente a `HTMLElement`/`Element` en las pruebas previas. Reproducción: ejecutar `npm run lint`.
- `src/verificacion/b4-2/b4-2.verificacion.spec.ts:141` (C14): `npm run test:unit` falla con código 1 (580 passed, 1 failed) en `C1: default state renders header, Ana, $ 40.000, Efectivo, clock date, help text, disabled Revisar abono`: el test sigue esperando `'20 nov 2026 · 12:00 p. m.'` en `btn-fecha-abono`, pero con B4B.2 recibe `'Hoy · 12:00 p. m.'`. Reproducción: ejecutar `npm run test:unit`.
- `e2e/expediente-avisos.spec.ts:84` (C13): La prueba E2E `e2e/expediente-avisos.spec.ts` es intermitente/inestable en las mediciones de E11: aunque pasó en la corrida completa inicial (31/31), falló 5/6 veces en corridas posteriores (incluyendo 3/3 con `--repeat-each=3`) con `toastErrorClienteRect.bottom = 891.48 > 844`, `seCruzan(toastErrorClienteRect, btnGuardarClienteRect) = true` y `toastErrorAbonoRect.bottom = 970 > 844`. Causa: tras `await expect(modal).toBeVisible()`, `evaluate(...)` inyecta y presenta el `ion-toast` antes de que finalice la animación de apertura del modal sheet (`ionModalDidPresent`), por lo que `positionAnchor = header` ancla el aviso mientras el encabezado aún está subiendo desde la parte inferior. Reproducción: `npx playwright test e2e/expediente-avisos.spec.ts --workers=1 --repeat-each=3`.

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

# Criterios de aceptación — B4B.2

**Antes de responder, espera a que termine cada comando** (pruebas, lint, build). No cierres el turno con comandos corriendo en segundo plano ni con un "esperando el resultado": la respuesta final debe traer el resultado de cada comando que citas como evidencia. Si un comando tarda, espera; el límite es de 60 minutos.

Las e2e se miden a 390 × 844 en el proyecto e2e (Chromium). "Se cruza" significa que los rectángulos de `getBoundingClientRect` se solapan en al menos 1 px; para el aviso se mide su parte visible (`::part(container)` o el contenedor interno de su sombra), no el host a pantalla completa.

- C1: Con deuda (Ana, $40.000), el expediente muestra **Registrar abono** y **Pagar todo · $ 40.000** habilitados, sin `aria-disabled="true"`, igual que antes del bloque (E1).
- C2: Después de **Pagar todo** de Ana, el expediente muestra deuda total `$ 0` y "Al día", y `btn-registrar-abono` y `btn-pagar-todo` no existen en el DOM del expediente (`toHaveCount(0)`), tampoco ocultos con CSS (E2). Lo mismo con Beto, que nunca compró (E3).
- C3: Mientras el expediente carga, el esqueleto sigue mostrando los dos botones deshabilitados con `aria-disabled="true"` (E4). Si la carga falla, se ve el error con su salida (sin los botones).
- C4: Al pasar la deuda de $1 a $0 con una recarga (abono que salda la última factura), los botones desaparecen; y un cliente sin deuda que compra a fiado y vuelve a su expediente los ve aparecer, habilitados.
- C5: `formatearFechaHoraRelativa` devuelve exactamente: con `ahora` 2026-11-20 12:00, "Hoy · 12:00 p. m." para 2026-11-20 12:00; "Hoy · 12:00 a. m." para 2026-11-20 00:00; "19 nov 2026 · 11:59 p. m." para 2026-11-19 23:59; "19 nov 2026 · 12:00 p. m." para 2026-11-19 12:00; "20 nov 2025 · 12:00 p. m." para 2025-11-20 12:00; y la cadena de entrada tal cual si su formato no es válido. Cubierto en `abono-ui.helpers.spec.ts` con `toBe`.
- C6: El campo **Fecha del abono** y `resumen-fecha` del resumen del abono muestran "Hoy · …" con la fecha del `CLOCK`, y la fecha completa con otra fecha elegida en la hoja de fecha. Ninguno de los dos usa `new Date()`: el resumen inyecta `CLOCK`. Las listas de facturas y abonos del expediente siguen con la fecha completa, también para un abono de hoy.
- C7: Existe `src/app/shared/ui/aviso.ts` con `mostrarAviso`, y los diez avisos de la app la usan; ningún archivo de `src/app` fuera de `aviso.ts` llama a `ToastController.create`. Los mensajes no cambian ("Abono registrado", "Venta registrada" y `mensajeDeError(error)`), ni la duración (2500 ms éxito, 3000 ms error) ni el color (`success`, `danger`).
- C8: Un aviso de error usa `position: 'top'` y `positionAnchor` con el `ion-header` de la vista o del modal donde ocurrió. En el modal de cliente y en el de abono abiertos de verdad, un aviso con esas mismas opciones no se cruza con el botón principal (**Guardar** / **Revisar abono**) ni con **Cancelar** del encabezado, y queda dentro del viewport (E11).
- C9: Ante un error al guardar en el modal de abono, en el de cliente, en el aporte, en la compra y en el resumen de venta, se llama a `mostrarAviso` con tipo error, el mensaje de `mensajeDeError` y el ancla del encabezado de ese modal, y el botón principal queda habilitado para reintentar. Cubierto por las pruebas unitarias de cada modal, que revisan el texto exacto del mensaje.
- C10: "Abono registrado" se ve encima de la barra de pestañas sin cruzarse con ella; si enseguida se toca **Pagar todo**, el aviso desaparece del DOM antes de que el modal termine de abrir, y no se cruza con **Revisar pago** ni con la barra (E10). Repetir la acción: dos abonos seguidos muestran cada uno su aviso sin quedar dos avisos a la vez.
- C11: "Venta registrada" en Vender se ve encima del pie (`vender-footer`) sin cruzarse con **Confirmar venta** ni con la barra de pestañas.
- C12: Si crear o presentar el aviso falla (`ToastController.create` rechaza), `mostrarAviso` no lanza y la acción que lo llamó termina igual (el modal se cierra o el botón se habilita). Cubierto en `aviso.spec.ts`.
- C13: `e2e/expediente-avisos.spec.ts` cubre C1, C2, C6 (el "Hoy" en el campo con la fecha real del sistema), C8, C10 y C11 con valores exactos, y falla si se vuelve a `position: 'bottom'` sin ancla en `mostrarAviso`.
  Cómo comprobarlo: cambiar temporalmente las opciones en `aviso.ts`, correr la prueba, ver que falla y devolver el archivo a como estaba.
- C14: Las pruebas existentes siguen pasando; solo cambian las que verificaban los botones deshabilitados sin deuda (pasan a verificar que no están) y las que esperaban `position: 'bottom'` en los avisos (E13).
- C15: El bloque solo modifica las rutas permitidas; `npm run lint`, `npm run test:unit`, `npm run build` y `npx playwright test --workers=1` terminan con código 0 y el build no muestra advertencias.
