# Etapa 4E — Guardado real en la verificación del B4B.1 (issue #34)

**Estado:** ✅ B4E.1 y B4E.2 hechos; PR #39 espera la nueva revisión de Juan · **Rama:** `fix/guardado-real-b4b1` (sale de `main` en `a3891bf`) · **Entrega:** un PR a `main` · **Pruebas:** Playwright (`e2e/`)
**Objetivo:** que la prueba de los botones del B4B.1 mida el estado "guardando" que pone la app durante un guardado real, no uno forzado a mano, como pide la issue #34. De paso, la etapa prueba los permisos por bloque de agy (`--settings`, D4) para proponérselo a Juan en la skill `ciclo-verificado`.

## Qué hay hoy

- **`main` en `a3891bf`**, con la Etapa 4C integrada (PR #36). Juan trabaja la Etapa 4D (#35) en `fix/tarjeta-error-en-modales`, que toca `e2e/verificacion/b4b-2/**`, `b4b-3/**`, `e2e/helpers/**` y los modales; esta etapa no toca nada de eso.
- **Resumen de venta forzado a mano:** `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts:261-268` pone `disabled = true` y `aria-busy="true"` en **Aceptar** y `disabled = true` en **Volver a editar** con `evaluate`, mide (`:269-288`) y lo revierte (`:291-298`) para aceptar la venta. Si el resumen dejara de deshabilitar sus botones o de poner `aria-busy` al guardar, la prueba seguiría pasando.
- **Cancelar del abono forzado a mano:** `:315-317` pone `disabled = true` en `btn-cancelar-abono` para medir C4 (un botón `fill="clear"` deshabilitado). La app lo deshabilita de verdad con `guardando() || abriendoResumen() || cerrando()` (`src/app/cartera/ui/abono.modal.ts:81`); `guardando` lo sincroniza el resumen del abono mientras guarda (`abono.modal.ts:830`).
- **Lo que hace la app:** en `src/app/ventas/ui/resumen-venta.modal.ts:117-137`, **Aceptar** lleva `[disabled]="guardando() || guardado()"` y `[attr.aria-busy]="guardando() ? 'true' : null"`, y **Volver a editar** `[disabled]="guardando() || guardado()"`.
- **Patrón de guardado lento que ya existe:** `e2e/etapa-3.acceptance.spec.ts:374-390` sustituye `run` del elemento `jeep-sqlite` para demorar `INSERT INTO ventas` 700 ms. Las escrituras del abono son `INSERT INTO abonos` (`src/app/cartera/infrastructure/abono.repository.ts:31`).
- **Permisos de agy:** el ciclo lanza agy con `--mode accept-edits`; sin `--dangerously-skip-permissions`, agy en `-p` niega lo que no esté en `permissions.allow` y una sola negación cancela el turno. El 2026-12-04 se comprobó que `agy --settings <archivo>` (agy 1.5.23) da una lista `allow` solo para esa sesión, que **reemplaza** a la global, y que las `deny` globales siguen activas. `ciclo.mjs` todavía no pasa `--settings`.

## Decisiones

| # | Decisión | Por qué |
|---|----------|---------|
| D1 | **Resumen de venta con guardado real:** antes de tocar **Aceptar**, la prueba demora `INSERT INTO ventas` sustituyendo `run` de `jeep-sqlite` (patrón de `etapa-3.acceptance.spec.ts:374-390`), toca **Aceptar** y, mientras guarda, mide **Aceptar** (deshabilitado, `aria-busy="true"`, mismo fondo y opacidad 0,6) y **Volver a editar** (estilo deshabilitado de C3). Después deja que la venta termine sola: el modal se cierra y no se revierte nada a mano. La demora se libera desde la prueba (una promesa que la prueba resuelve), no con un tiempo fijo, para no depender de cuánto tarda medir. | Es el arreglo de la issue. Liberar la demora a mano evita una espera fija (regla de la 4C) y que la venta termine antes de medir. |
| D2 | **Cancelar del abono con guardado real:** la prueba registra un abono válido (monto menor que la deuda), abre el resumen, demora `INSERT INTO abonos` igual que D1, toca **Aceptar** del resumen y, mientras guarda, mide `btn-cancelar-abono` del modal de abono. La medición de C1 con el monto mayor que la deuda (`abono-deshab`) se mantiene antes. | La issue lo nombra ("Hace algo parecido con Cancelar del modal de abono"). Así C4 mide el Cancelar que deshabilita la app. |
| D3 | **Las aserciones de C1 a C4 no cambian:** mismos colores, opacidades y etiquetas del `console.log`. Solo cambia cómo se llega al estado. Se agrega que **Aceptar** tenga `aria-busy="true"` mientras guarda y que la venta y el abono queden guardados una sola vez. | La prueba debe seguir comprobando lo mismo; lo nuevo es lo que la issue echa en falta. |
| D4 | **Permisos por bloque de agy:** el bloque lleva `agy-permisos.json` con la lista exacta de comandos que necesita (derivada de `package.json`, `playwright.config.ts` y los criterios), y el ciclo se lanza con un envoltorio en `CICLO_AGY` que agrega `--settings <ese archivo>` a las llamadas `-p` de agy (no a `agy usage`). No usa `--dangerously-skip-permissions`. El envoltorio vive fuera del repositorio (`~/.claude/`). Si el ciclo termina sin negaciones, el resultado justifica proponerle a Juan un campo `permisosAgy` en `ciclo.json`. | Es la prueba pedida por Miguel (L1). El envoltorio no toca la skill de Juan, que es de solo lectura. |
| D5 | **Un bloque, `B4E.1`, con el ciclo verificado.** Par principal `gemini-4-hydrogen-high` · Sonnet `high`; respaldo Sonnet `high` · Opus `high`. Presupuesto de Gemini del día al planear: 11,3 %, sin gasto (alcanza). Si al lanzar el script elige el respaldo, la prueba de D4 no ocurre (agy no corre) y se avisa antes de seguir. | Solo pruebas, sin riesgo en datos, pero necesita criterio (liberar la demora a tiempo). |

## Bloques

| ID | Bloque | Rutas | Implementador · verificador | Ola |
|----|--------|-------|-----------------------------|-----|
| B4E.1 | Guardado real en la verificación del B4B.1 (#34) | `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts`; pruebas del verificador en `e2e/verificacion/b4e-1/` | ciclo (D5), con permisos por bloque (D4) | 1 |
| B4E.2 | Correcciones de la revisión del PR #39 (ver "Revisión del PR #39") | `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts`, `e2e/verificacion/b4e-1/**`, `e2e/helpers/retener-escritura.ts` (nuevo); pruebas del verificador en `e2e/verificacion/b4e-2/` | ciclo (D10) | 2 |

### Permisos del bloque (D4, por aprobar)

Lista exacta de `agy-permisos.json` (reemplaza a la global solo en este bloque; las `deny` globales siguen):

```
command(regex:npm(\.cmd)? run (lint|eslint|prettier|typecheck:e2e).*)
command(regex:npx(\.cmd)? playwright test e2e/verificacion/b4b-1.*)
command(regex:npx(\.cmd)? (tsc|eslint|prettier) .*)
command(regex:git (status|diff|log|show|ls-files|rev-parse|grep).*)
command(regex:(rg|ls|dir|cat|type|grep|findstr|head|tail|wc|pwd|echo).*)
command(regex:(Get-Content|Get-ChildItem|Select-String|Test-Path|Get-Location|Get-Item|Select-Object|Measure-Object|Write-Output).*)
```

Frente a la lista global se quitan `node .*` (cualquier script), `npm run build`, `test:unit` y `test:e2e` completo, y Playwright queda limitado a la prueba del bloque. El verificador (Claude Code) no usa esta lista.

## Verificación

Criterios de aceptación de B4E.1 (los mismos de `bloques/B4E.1-guardado-real/criterios.md`):

- C1: En `b4b-1.verificacion.spec.ts` no queda ninguna asignación a `disabled` ni `setAttribute`/`removeAttribute` de `aria-busy` o `disabled` hecha por la prueba sobre botones de la app.
- C2: **Aceptar** del resumen de venta se mide mientras el `INSERT INTO ventas` real está demorado: `disabled`, `aria-busy="true"`, mismo fondo que habilitado y opacidad efectiva 0,6 ± 0,01. **Volver a editar** se mide en ese mismo momento con borde `rgb(58, 61, 68)`, texto `rgb(107, 111, 120)`, fondo transparente y opacidad 1.
- C3: La demora se libera desde la prueba, no con un tiempo fijo: no hay `waitForTimeout`, `setTimeout` con tiempo fijo dentro de `evaluate`, `page.clock` ni bucles con espera fija. Si la app dejara de deshabilitar **Aceptar** o de poner `aria-busy` al guardar, la prueba falla.
  Cómo comprobarlo: el verificador quita `[attr.aria-busy]` (o `guardando()` de `[disabled]`) en una copia temporal y confirma que la prueba falla; restaura el archivo.
- C4: Tras liberar la demora, la venta termina sola: el modal del resumen se cierra y la base tiene una sola venta nueva para Ana Pérez.
- C5: `btn-cancelar-abono` se mide en su estado deshabilitado real, con el resumen del abono abierto y el `INSERT INTO abonos` real demorado (abono válido aceptado en el resumen del abono): fondo `rgba(0, 0, 0, 0)`, mismo color que habilitado y opacidad efectiva menor que 1. Tras liberar, el abono queda registrado una sola vez. Con el resumen abierto, la app lo deshabilita por `abriendoResumen()` y, mientras guarda, también por `guardando()`: las dos condiciones se solapan, así que la prueba no tiene que distinguir cuál lo deshabilita.
- C6: Las demás mediciones (C1 con aporte, compra y abono con monto mayor que la deuda; C4 de aporte y Volver habilitados) y los textos del `console.log` (`BOTONES_MEDICION`) siguen iguales. No cambia ningún archivo fuera de las rutas del bloque.
- C7: `npm run lint` pasa y `npx playwright test e2e/verificacion/b4b-1 e2e/verificacion/b4e-1 --workers=1` pasa; la prueba tocada pasa tres veces seguidas en paralelo (`--repeat-each=3 --workers=2`).

### Verificación del coordinador

- Leer `resultado.json` y el diff: que no quede ningún estado forzado (C1) y que la demora no se haya cambiado por una espera fija (C3).
- Revisar los logs de agy: cuántas negaciones de permisos hubo (esperado: ninguna) y qué comandos corrió, para el PR a Juan.
- Correr lint, las e2e completas y `npm run test:unit` sobre el resultado (Haiku).

## Commits

1. `docs: plan de la Etapa 4E (guardado real en la verificación del B4B.1, #34)`: este plan, la carpeta del bloque y la fila del README.
2. `test(e2e): guardado real en la verificación del B4B.1 (#34)`: el bloque B4E.1.
3. `docs: cierre de la Etapa 4E`: resultado del ciclo, uso de permisos y fila del README.

El PR cierra la #34 (`Closes #34`). La propuesta a Juan (campo `permisosAgy` en `ciclo.json`) va aparte, en su repositorio de skills, con la evidencia de esta etapa.

## Resultado

| Bloque | Commit | Ciclo | Qué quedó |
|--------|--------|-------|-----------|
| B4E.1 | `2e574b3` | Par principal: Hydrogen `high` implementó y Sonnet `high` verificó. Intento 1: `NO_CONVERGE` solo por C5 mal planteado (L4); 36 min, 1,15 USD de Sonnet, semanal de Gemini 59,2 % → 57,9 %. Intento 2 con `retoma.md`: aprobado, 0 correcciones (C1–C7), 17 min, 0,64 USD de Sonnet, semanal de Gemini 58,0 % → 57,9 % | `b4b-1.verificacion.spec.ts` retiene la escritura real (`retenerEscrituraSqlite`: `run` de `jeep-sqlite` espera una promesa que la prueba libera) en `INSERT INTO ventas (` y `INSERT INTO abonos (`, mide **Aceptar**, **Volver a editar** y **Cancelar** del abono mientras la app guarda, y comprueba una sola venta y un solo abono. Sin `disabled` ni `aria-busy` forzados. Pruebas del verificador en `e2e/verificacion/b4e-1/` (se quedan) |

- **Prueba final del ciclo:** `npm run lint`, `npx playwright test e2e/verificacion/b4b-1 e2e/verificacion/b4e-1 --workers=1` y las mismas con `--repeat-each=3 --workers=2`, código 0.
- **Mutaciones del verificador** (copia temporal fuera del repositorio): la prueba falla al quitar `[attr.aria-busy]` de **Aceptar**, al quitar `guardando() ||` de su `[disabled]` y al quitar el `[disabled]` del **Cancelar** del abono.
- **Permisos por bloque (D4):** 4 turnos de agy (intento 1: 3; intento 2: 1) con la lista de `agy-permisos.json`: **0 negaciones** (`denied_actions` vacío en los cuatro). agy corrió `npm.cmd run lint`, `npx.cmd playwright test e2e/verificacion/b4b-1 ...`, `git status` y `Select-String`. Control aparte: por el mismo envoltorio, `node --version` (permitido en la lista global, no en la del bloque) fue negado, así que la lista del bloque sí reemplaza a la global.
- **Lint y pruebas sobre `2e574b3`** (Haiku): `npm run lint` 0; `npm run test:unit` 618/618; `npm run build` 0; `npx playwright test --workers=1` 47/47.
- **Revisión del coordinador:** diff de la prueba leído completo: sin estados forzados, la demora se libera con una promesa, el `run` original se guarda una sola vez por elemento y la venta y el abono se cuentan por la escritura y en el expediente.
- **Detalle sobre D4:** la salida JSON de agy trae `denied_actions`; el script podría copiarlo a `resultado.json` para ver las negaciones sin abrir los logs.

## Revisión del PR #39

Juan pidió cambios el 2026-12-05 (`CHANGES_REQUESTED`). Corrió lint y las e2e con este PR sobre el #38: 62/62 pasan. Los seis hallazgos se reprodujeron en el código el 2026-12-13; ninguno se descarta:

1. **Bloqueante:** el doble toque de `b4e-1.verificador.spec.ts:114` usa `click({ force: true, noWaitAfter: true, timeout: 2000 }).catch(() => undefined)`. Ionic le pone `pointer-events: none` al botón deshabilitado, así que el clic no llega a `aceptar()`, y el `.catch` oculta el fallo. Aunque llegara, el segundo guardado esperaría en la `SerialQueue` (`capacitor-sql-database.adapter.ts:74`), así que `intentos` no podría ser 2 mientras la escritura está retenida, y `despues` se lee apenas se cierra el resumen.
2. **Detalle:** el abono no comprueba el estado "guardando". `btn-cancelar-abono` lo deshabilita `abriendoResumen()` todo el tiempo que el resumen está abierto (`abono.modal.ts:81`), así que si `ResumenAbonoModalComponent.aceptar()` dejara de activar `guardando()`, las dos pruebas seguirían pasando. **Aceptar** del abono sí lleva `[disabled]` y `[attr.aria-busy]` con `guardando()` (`resumen-abono.modal.ts:125-127`).
3. **Detalle:** `instalarRetencion` (`b4e-1:9`) repite `retenerEscrituraSqlite` (`b4b-1:78`) y no guarda el `run` original. Los dos tests de `b4e-1` repiten la misma preparación (`:64-102` y `:131-166`). `b4b-1` guarda el original en `jeep.__origRun`, mientras que `e2e/helpers/falla-guardado-cliente.ts` (ya en `main`) y `falla-escritura.ts` del #38 lo guardan en `window.__runOriginalJeep`: usadas en la misma página, una sustitución envolvería a la otra.
4. **Detalle:** `b4b-1.verificacion.spec.ts:390` llena el monto sin `:not(.cloned-input)` y `:397` con él (el primer `fill` dispara el scroll assist de Ionic, que clona el input).
5. **Detalle:** posible intermitencia en `b4b-1.verificacion.spec.ts:435`. Al cerrarse el abono, el expediente se recarga (`cargando()`) y el clic en `segment-abonos` puede caer sobre el contenido que se está desmontando.
6. **Detalle:** `b4e-1.verificador.spec.ts` no sigue el nombre de los demás (`*.verificacion.spec.ts`).

### Decisiones de B4E.2

| # | Decisión | Por qué |
|---|----------|---------|
| D6 | **El doble toque se hace real**, no se quita: con la escritura de la venta retenida, `await aceptar.dispatchEvent('click')` (llega al manejador del host aunque esté deshabilitado), sin `.catch` ni `noWaitAfter`. Después de liberar, se espera el aviso "Venta registrada" antes de leer el conteo: la recarga de la vista pasa por la misma cola FIFO, así que para entonces un segundo guardado ya habría corrido. | La regla 6 del proyecto pide la prueba de doble envío, y esta es la única que lo prueba sobre el guardado real de la venta. Es el arreglo que propone Juan. |
| D7 | **El abono mide su Aceptar mientras guarda:** `btn-aceptar-abono` deshabilitado y con `aria-busy="true"`, dentro del `expect.poll` de `b4b-1` (`:408-426`) y junto a `b4e-1:184`. | Hallazgo 2: es lo único que depende de `guardando()` en el abono. |
| D8 | **Un solo ayudante, `e2e/helpers/retener-escritura.ts`**, que exporta `retenerEscrituraSqlite` y guarda el `run` original en `window.__runOriginalJeep` con `??=`, la misma clave de `falla-guardado-cliente.ts`. Así nunca envuelve otra sustitución y no depende del orden en que se fusionen el #38 y el #39. Lo usan `b4b-1` y `b4e-1`; la preparación repetida de `b4e-1` pasa a una función. | Hallazgo 3. Alinear la clave con lo que ya está en `main` evita esperar al #38. |
| D9 | **Los detalles 4 a 6 se arreglan como los propone Juan:** el mismo locator `input:not(.cloned-input)` en `:390` y `:397`; esperar a que `segment-abonos` muestre "Abonos · 1" antes del clic; renombrar con `git mv` a `b4e-1.verificacion.spec.ts`. | Cada uno ocupa pocas líneas (regla "lo barato se arregla en la misma entrega"). |
| D10 | **Un bloque, `B4E.2`, con el ciclo.** Par principal `gemini-4-hydrogen-high` · Sonnet `high`, con `permisosAgy`; respaldo Sonnet `high` · Opus `high`. Hoy la semanal de Gemini está en 3,2 %, dentro de la reserva del 15 % para revisar PR, así que el script usará el **respaldo**. La lista de permisos del bloque usa la cola segura de la skill (`( [\w ./:=,+'*-]*)?`), no `.*`. | Solo pruebas, sin riesgo en datos; D6 necesita criterio, así que el bloque no es mecánico. |

### Criterios de B4E.2

- C1: El doble toque de `b4e-1` es real: con la escritura de la venta retenida, el segundo toque usa `dispatchEvent('click')` sobre **Aceptar**; no queda `.catch(() => undefined)` ni `noWaitAfter` en `e2e/verificacion/b4e-1/`. Tras liberar, la prueba espera el aviso con el texto exacto "Venta registrada" y después comprueba `aplicadas = 1`, `intentos = 1` y una sola fila en `ventas`.
  Cómo comprobarlo (verificador, en una copia guardada en `mutaciones/` de la carpeta del bloque): quitar `this.guardando() ||` de la guarda de `aceptar()` en `src/app/ventas/ui/resumen-venta.modal.ts:326`, correr la prueba y confirmar que falla; restaurar el archivo idéntico.
- C2: Con la escritura del abono retenida, `btn-aceptar-abono` está deshabilitado y con `aria-busy="true"`, en el `expect.poll` de `b4b-1` y en la prueba del abono de `b4e-1`.
  Cómo comprobarlo: quitar `[attr.aria-busy]` de `btn-aceptar-abono` (`resumen-abono.modal.ts:127`), y aparte `guardando() ||` de su `[disabled]`; en los dos casos fallan las dos pruebas. Restaurar.
- C3: `retenerEscrituraSqlite` vive solo en `e2e/helpers/retener-escritura.ts` y la usan `b4b-1` y `b4e-1`; ninguno de los dos specs sustituye `run` por su cuenta. El `run` original se guarda en `window.__runOriginalJeep` con `??=`.
  No debe: envolver una sustitución anterior. Llamarlo dos veces en la misma página, o después de `fallarProximoGuardadoDeCliente`, deja una sola capa sobre el `run` original (lo prueba el verificador).
- C4: La preparación repetida de `b4e-1` (aporte, compra, cliente y venta hasta el resumen) está en una sola función que usan los dos tests.
- C5: `b4b-1.verificacion.spec.ts` llena el monto del abono con `input:not(.cloned-input)` en las dos líneas (`:390` y `:397`).
- C6: Antes de tocar `segment-abonos`, `b4b-1` espera a que muestre el texto "Abonos · 1".
- C7: El archivo se llama `e2e/verificacion/b4e-1/b4e-1.verificacion.spec.ts` y `b4e-1.verificador.spec.ts` ya no existe (el implementador no usa git: crea el nuevo y borra el viejo; el commit lo registra como renombrado).
- C8: Las mediciones de C1 a C7 de B4E.1 (colores, opacidades, `BOTONES_MEDICION`) siguen iguales.
  No debe: tocar nada en `src/`, `e2e/helpers/falla-guardado-cliente.ts` ni otro archivo fuera de las rutas del bloque; agregar `waitForTimeout`, `setTimeout` con tiempo fijo, `page.clock` ni bucles con espera fija.
- C9: El bloque no debilita las pruebas ni los controles.
  No debe: borrar, desactivar (`skip`) ni quitarles aserciones a pruebas que ya existían; dejar enfocada ninguna prueba (`only`); agregar `eslint-disable` o `@ts-ignore`; cambiar la configuración del lint, de Playwright o del `tsconfig`, ni agregar dependencias.
  Cómo comprobarlo: `git status`, `git diff HEAD` (incluidos los archivos nuevos) y "Señales del script" de `verificacion.md`.
- C10: `npm run lint` pasa; `npx playwright test e2e/verificacion/b4b-1 e2e/verificacion/b4e-1 e2e/verificacion/b4e-2 e2e/verificacion/b4c-1 e2e/verificacion/b4c-2 --workers=1` pasa (b4c usa `falla-guardado-cliente.ts`, que comparte la clave de D8), y las mismas con `--repeat-each=3 --workers=2`.

**Verificación del coordinador:** leer `resultado.json` (con `accesosFuera` y `senalesDebilitamiento`); correr lint, `test:unit`, `build` y las e2e completas sobre el resultado (Haiku); resolver el conflicto del `README.md` con el #38 si ese se fusiona antes. Después, Juan vuelve a revisar el PR.

**Commits de B4E.2:**

1. `docs: revisión del PR #39 y bloque B4E.2`: esta sección y la carpeta del bloque.
2. `test(e2e): doble toque real y retención de escritura compartida (revisión del PR #39)`: el bloque B4E.2.
3. `docs: cierre del B4E.2`: resultado del ciclo y fila del README.

### Resultado de B4E.2

- **Ciclo:** aprobado, 0 correcciones (C1–C10). Par de respaldo (semanal de Gemini en 3,2 %, dentro de la reserva): Sonnet `high` implementó y Opus `high` verificó; 17 min, 1,46 USD. Mutaciones del verificador: la prueba falla al quitar `this.guardando() ||` de `aceptar()` del resumen de venta, y al quitar `[attr.aria-busy]` o `guardando() ||` de **Aceptar** del abono; `src/` quedó idéntico. Las 2 pruebas del verificador quedan en `e2e/verificacion/b4e-2/` (una sola capa sobre el `run` original al combinar los ayudantes).
- **Señales:** solo `pruebaBorrada` de `b4e-1.verificador.spec.ts`, que es el renombrado de C7. `accesosFuera`: escrituras dentro del repositorio (heredoc y mutaciones), sin accesos a otros repositorios ni a la web.
- **Detalles corregidos por el coordinador** (13 líneas): `ControlEscrituraSqlite` ya no se exporta (regla 9); `liberar`, `obtenerIntentos` y `obtenerAplicadas` lanzan un error si el control no está en la página, en vez de `?.`/`?? 0` (regla 4); el `fill` del abono de `b4e-1` usa `input:not(.cloned-input)` como `b4b-1`.
- **Lint y pruebas sobre el resultado** (Haiku): `npm run lint` 0; `npm run test:unit` 618/618; `npm run build` 0; `npx playwright test --workers=1` 49/49.

## Aprobado (B4E.2)

Aprobado por Miguel el 2026-12-13 (L7).

1. ✅ **P4:** D6 a D9: doble toque real con `dispatchEvent`, Aceptar del abono medido mientras guarda, ayudante compartido con la clave `__runOriginalJeep` y los tres detalles.
2. ✅ **P5:** D10: un bloque con el ciclo; hoy correrá con el respaldo Sonnet `high` · Opus `high` (sin presupuesto de Gemini).

## Aprobado

Aprobado por Miguel el 2026-12-04 (L3).

1. ✅ **P1:** D1 a D3: guardado real con la demora liberada desde la prueba, en el resumen de venta y en el Cancelar del abono.
2. ✅ **P2:** D4: la lista de permisos del bloque de arriba y el envoltorio con `--settings`.
3. ✅ **P3:** D5: un bloque con el par principal (respaldo si no hay presupuesto).

## Log

- **L1** (2026-12-04): "Pues actualmente hay issues abiertas en el repositorio de gestor-resmas, podriamos atacar una de esas y probar esta función para plantearle este cambio a Juan por una PR y así tendriamos una prueba ya hecha con la que se le justifica esta PR." [Se propuso la #34.]
- **L2** (2026-12-04): "Sí, vamos con la #34"
- **L3** (2026-12-04): "apruebo, lanza el ciclo" [Se lanza B4E.1 con `agy-permisos.json` (D4).]
- **L4** (2026-12-04): [B4E.1, intento 1: Hydrogen `high` implementó y Sonnet `high` verificó; C1-C4, C6 y C7 cumplen. Escaló `NO_CONVERGE` solo por C5: el criterio pedía que la prueba fallara al quitar `guardando() ||` del Cancelar del abono, pero `abriendoResumen()` ya lo deshabilita con el resumen abierto (`abono.modal.ts:815-873`). Error del criterio, no de la prueba: C5 corregido (falla al quitar el `[disabled]` completo) y se relanza con `retoma.md`. Permisos por bloque (D4): 0 negaciones en los 3 turnos de agy; comprobado aparte que el envoltorio aplica la lista (`node --version` negado).]
- **L5** (2026-12-04): [B4E.1, intento 2: aprobado sin correcciones; 0 negaciones de permisos.]
- **L6** (2026-12-13): "Quiero saber en que estado está este proyecto" [PR #39 con cambios pedidos por Juan.] "Sí" [a armar el plan de las correcciones.] "Usaste la skill de ciclo verificado para hacer el plan?" [Se cargó antes de escribir los criterios; D10 sigue el par sin NaN de `referencia/agy.md`.]
- **L7** (2026-12-13): "apruebo, lanza el ciclo" [P4 y P5 aprobados. C7 ajustado: sin `git mv`, porque el implementador no usa git. Se lanza B4E.2.]
- **L8** (2026-12-13): [B4E.2 aprobado sin correcciones; tres detalles corregidos por el coordinador; lint, unitarias, build y 49 e2e en verde.]
