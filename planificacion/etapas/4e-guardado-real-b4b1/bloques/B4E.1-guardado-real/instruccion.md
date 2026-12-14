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

# Retoma del bloque B4E.1 (intento 2)

El intento 1 dejó el trabajo hecho en el árbol: `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts` ya mide la venta y el Cancelar del abono con guardado real, y cumplió C1, C2, C3, C4, C6 y C7. Además, en `e2e/verificacion/b4e-1/` quedaron las pruebas del verificador del intento 1; no las toques.

El ciclo escaló solo por C5. El criterio estaba mal escrito: pedía que la prueba fallara al quitar `guardando() ||` del `[disabled]` de `btn-cancelar-abono`, pero con el resumen del abono abierto la app ya lo deshabilita por `abriendoResumen()` (`src/app/cartera/ui/abono.modal.ts:815-873`), así que eso no se puede distinguir desde la prueba sin tocar `src/`. **C5 está corregido** abajo: se mide el estado deshabilitado real con el resumen abierto y el guardado demorado, y la prueba debe fallar si se quita el `[disabled]` completo.

Qué hacer: revisa el archivo contra los criterios corregidos. Si ya los cumple, no lo cambies (como mucho, ajusta el comentario de la medición del Cancelar para que diga que lo deshabilitan `abriendoResumen()` y `guardando()`). Después corre los comandos de "Verificación antes de terminar" y repórtalos.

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
