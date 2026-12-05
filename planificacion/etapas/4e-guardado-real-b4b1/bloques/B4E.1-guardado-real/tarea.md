# Tarea del bloque B4E.1 — Guardado real en la verificación del B4B.1 (issue #34)

## Objetivo

Que la prueba "C1, C2, C3, C4 — botones deshabilitados, guardando y habilitados" de `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts` mida el estado "guardando" que pone la app durante un guardado real, en lugar de forzar `disabled` y `aria-busy` a mano. **Solo se toca esa prueba; el código de `src/` no cambia.**

## Rutas

**Permitida:** `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts`

**Prohibidas:** todo lo demás, en especial `src/`, `playwright.config.ts`, `package.json`, `e2e/helpers/**`, las otras pruebas de `e2e/` y `e2e/verificacion/b4e-1/` (es del verificador). Si crees que necesitas un ayudante compartido, escríbelo dentro del mismo archivo de prueba.

## Comandos que puedes usar

Esta sesión de agy solo tiene permitidos estos comandos de terminal (cualquier otro se niega y cancela tu turno):

- `npm run lint` (y `npm run eslint`, `npm run prettier ...`, `npm run typecheck:e2e`)
- `npx playwright test e2e/verificacion/b4b-1 ...` (con las opciones que necesites, por ejemplo `--repeat-each=3 --workers=2`)
- `npx tsc ...`, `npx eslint ...`, `npx prettier ...` sobre el archivo permitido
- git de solo lectura: `git status`, `git diff`, `git log`, `git show`, `git ls-files`, `git rev-parse`, `git grep`
- lectura: `rg`, `ls`, `dir`, `cat`, `type`, `grep`, `findstr`, `head`, `tail`, `wc`, `pwd`, `echo`, `Get-Content`, `Get-ChildItem`, `Select-String`, `Test-Path`, `Get-Location`, `Get-Item`, `Select-Object`, `Measure-Object`, `Write-Output`

No corras `npm run test:unit`, `npm run build`, `npm run test:e2e` completo ni `node`: el coordinador los corre al cerrar. Esto manda sobre la sección "Verificación antes de terminar" de `base.md`.

## Qué hay hoy

- **Resumen de venta forzado a mano** (líneas 261-298): tras abrir el resumen de la venta a fiado de Ana Pérez, la prueba pone con `evaluate` `disabled = true` y `aria-busy="true"` en **Aceptar** (`btn-aceptar-venta`) y `disabled = true` en **Volver a editar** (`btn-volver-editar`), mide con `medirBoton` (`mAceptarGuardando`, `mVolverDeshab`) y lo revierte para aceptar la venta.
- **Cancelar del abono forzado a mano** (líneas 315-319): pone `disabled = true` en `btn-cancelar-abono` y mide `mCancelarAbonoDeshab`.
- **Lo que hace la app:**
  - `src/app/ventas/ui/resumen-venta.modal.ts:114-137`: **Aceptar** lleva `[disabled]="guardando() || guardado()"` y `[attr.aria-busy]="guardando() ? 'true' : null"`; **Volver a editar** `[disabled]="guardando() || guardado()"`. La venta se guarda con `INSERT INTO ventas` (`src/app/ventas/infrastructure/venta.repository.ts:25`).
  - `src/app/cartera/ui/abono.modal.ts:78-89`: **Cancelar** (`btn-cancelar-abono`) lleva `[disabled]="guardando() || abriendoResumen() || cerrando()"`. `guardando` lo sincroniza el resumen del abono mientras guarda (`abono.modal.ts:830`). El abono se guarda con `INSERT INTO abonos` (`src/app/cartera/infrastructure/abono.repository.ts:31`). El resumen del abono tiene **Aceptar** con `data-testid="btn-aceptar-abono"` (`src/app/cartera/ui/resumen-abono.modal.ts:129`).
- **Patrón que ya existe para demorar una escritura:** `e2e/etapa-3.acceptance.spec.ts:374-390` sustituye `run` del elemento `jeep-sqlite`:

```ts
await page.evaluate(() => {
  const jeep = document.querySelector('jeep-sqlite') as unknown as {
    run: (opts: { statement: string }) => Promise<unknown>;
  };
  const origRun = jeep.run.bind(jeep);
  Object.defineProperty(jeep, 'run', {
    configurable: true,
    writable: true,
    value: async (opts: { statement: string }) => {
      if (opts.statement.includes('INSERT INTO ventas')) {
        await new Promise((r) => setTimeout(r, 700));
      }
      return origRun(opts);
    },
  });
});
```

## Qué hay que cambiar (D1 a D3 del plan)

1. **Resumen de venta (D1).** Antes de tocar **Aceptar**, sustituye `run` de `jeep-sqlite` para que `INSERT INTO ventas` espere una promesa que **la prueba libera** (por ejemplo, guarda su `resolve` en `window` y la prueba lo llama con otro `evaluate` después de medir). **No uses un tiempo fijo** (`setTimeout` con milisegundos, `waitForTimeout`, `page.clock`): la regla de la Etapa 4C prohíbe las esperas fijas. Toca **Aceptar** con un clic real de Playwright. Mientras la escritura está detenida, espera con `expect.poll` a que **Aceptar** tenga `aria-busy="true"` y esté deshabilitado, y mide `mAceptarGuardando` y `mVolverDeshab` con las mismas aserciones que hoy (fondo igual a `mAceptarHabil.backgroundColor`, opacidad efectiva 0,6 ± 0,01; Volver con borde `rgb(58, 61, 68)`, texto `rgb(107, 111, 120)`, fondo `rgba(0, 0, 0, 0)` y opacidad 1). Después libera la escritura y espera a que el modal del resumen se cierre. No reviertas nada a mano.
2. **Cancelar del abono (D2).** Mantén la medición de `mAbonoDeshab` con el monto mayor que la deuda (20000). Después cambia el monto por uno válido (por ejemplo, 5000; la deuda es 15000), toca **Revisar** (`btn-revisar-abono`), espera el resumen del abono, demora `INSERT INTO abonos` con una promesa liberada por la prueba (igual que en el punto 1), toca **Aceptar** del resumen (`btn-aceptar-abono`) y, mientras la escritura está detenida, espera con `expect.poll` a que `btn-cancelar-abono` esté deshabilitado y mide `mCancelarAbonoDeshab`. Luego libera la escritura y espera a que el guardado termine.
3. **Una sola escritura (D3).** Después de cada guardado, comprueba que quedó una sola venta nueva para Ana Pérez y un solo abono registrado (cuenta las llamadas reales a `INSERT INTO ventas` e `INSERT INTO abonos` en el envoltorio de `run`, o consulta la interfaz: el expediente de Ana Pérez muestra una factura y un abono).
4. **Nada más cambia:** las mediciones de aporte, compra y abono con monto inválido, las aserciones de C1 a C4, las etiquetas de `medirBoton` y la salida `BOTONES_MEDICION` quedan iguales. El título de la prueba se mantiene. Si un comentario describe el estado forzado, actualízalo para describir el guardado real.

## Criterios de aceptación

- C1: En `b4b-1.verificacion.spec.ts` no queda ninguna asignación a `disabled` ni `setAttribute`/`removeAttribute` de `aria-busy` o `disabled` hecha por la prueba sobre botones de la app.
- C2: **Aceptar** del resumen de venta se mide mientras el `INSERT INTO ventas` real está demorado: `disabled`, `aria-busy="true"`, mismo fondo que habilitado y opacidad efectiva 0,6 ± 0,01. **Volver a editar** se mide en ese mismo momento con borde `rgb(58, 61, 68)`, texto `rgb(107, 111, 120)`, fondo transparente y opacidad 1.
- C3: La demora se libera desde la prueba, no con un tiempo fijo: no hay `waitForTimeout`, `setTimeout` con tiempo fijo dentro de `evaluate`, `page.clock` ni bucles con espera fija. Si la app dejara de deshabilitar **Aceptar** o de poner `aria-busy` al guardar, la prueba falla.
- C4: Tras liberar la demora, la venta termina sola: el modal del resumen se cierra y queda una sola venta nueva para Ana Pérez.
- C5: `btn-cancelar-abono` se mide en su estado deshabilitado real, con el resumen del abono abierto y el `INSERT INTO abonos` real demorado (abono válido aceptado en el resumen del abono): fondo `rgba(0, 0, 0, 0)`, mismo color que habilitado y opacidad efectiva menor que 1. Tras liberar, el abono queda registrado una sola vez. Con el resumen abierto, la app lo deshabilita por `abriendoResumen()` y, mientras guarda, también por `guardando()`: las dos condiciones se solapan, así que la prueba no tiene que distinguir cuál lo deshabilita.
- C6: Las demás mediciones y los textos de `BOTONES_MEDICION` siguen iguales. No cambia ningún archivo fuera de la ruta permitida.
- C7: `npm run lint` pasa y `npx playwright test e2e/verificacion/b4b-1 --workers=1` pasa; la prueba tocada pasa tres veces seguidas en paralelo (`npx playwright test e2e/verificacion/b4b-1 --repeat-each=3 --workers=2`).

## Verificación antes de terminar (manda sobre `base.md`)

Corre en primer plano y copia el resultado:

```
npm run lint
npx playwright test e2e/verificacion/b4b-1 --workers=1
npx playwright test e2e/verificacion/b4b-1 --repeat-each=3 --workers=2
```

Playwright levanta y cierra solo el servidor de desarrollo (`playwright.config.ts`); no dejes ninguno abierto. Si algún comando te es negado, no busques otro camino: anótalo en el reporte.
