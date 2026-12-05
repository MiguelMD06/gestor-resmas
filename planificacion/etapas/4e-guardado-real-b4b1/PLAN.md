# Etapa 4E — Guardado real en la verificación del B4B.1 (issue #34)

**Estado:** ✅ hecha (B4E.1), PR por abrir · **Rama:** `fix/guardado-real-b4b1` (sale de `main` en `a3891bf`) · **Entrega:** un PR a `main` · **Pruebas:** Playwright (`e2e/`)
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
