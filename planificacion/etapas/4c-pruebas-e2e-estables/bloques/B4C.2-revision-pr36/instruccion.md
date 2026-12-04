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


# Tarea del bloque B4C.2 — Correcciones de la revisión del PR #36

## Objetivo

Corregir los cuatro hallazgos de la revisión del PR #36 (Etapa 4C, issue #33) en las pruebas e2e. **Solo se tocan pruebas; el código de `src/` no cambia.**

## Rutas

**Permitidas:**

- `e2e/verificacion/b4c-1/b4c-1.verificacion.spec.ts`
- `e2e/helpers/falla-guardado-cliente.ts`

**Prohibidas:** todo lo demás, en especial `src/`, `playwright.config.ts`, `package.json`, las otras pruebas de `e2e/` y `e2e/verificacion/b4c-2/` (es del verificador).

## Qué hay que corregir

### 1. Doble toque de C7 (`b4c-1.verificacion.spec.ts`, prueba "C7: tras la falla real, doble toque en Guardar...", líneas 137-141)

Hoy:

```ts
// Double tap on retry
await expect(input).toHaveValue('Beto Dos');
await guardar.click();
await guardar.click({ force: true, noWaitAfter: true }).catch(() => undefined);
```

Problemas: `playwright.config.ts` no fija `actionTimeout`, así que si el modal sale del DOM antes del segundo clic, el clic forzado espera hasta los 60 s de la prueba y la hace fallar; el `.catch(() => undefined)` oculta errores (las reglas del proyecto lo prohíben), y el segundo clic suele llegar cuando el primer guardado ya terminó, así que no ejercita la guarda `guardando` de `ClienteModalComponent.guardar` (`src/app/clientes/ui/cliente.modal.ts:262-267`).

Cambio: los dos toques van en el mismo turno del navegador, como en `e2e/verificacion/b4b-4/b4b-4.verificacion.spec.ts:399-403`:

```ts
await guardar.evaluate((el) => {
  (el as HTMLElement).click();
  (el as HTMLElement).click();
});
```

Sin `force`, sin `noWaitAfter` y sin `.catch`. Se mantienen todas las aserciones que siguen (el modal se cierra, el expediente muestra "Beto Dos", `{ fallidos: 1, aplicados: 1 }`, un solo cliente "Beto Dos" y ninguno "Beto Uno"). El comentario dice que los dos toques llegan mientras el primer guardado sigue en curso.

### 2. `verificarTocableConTarjetaVisible` (`e2e/helpers/falla-guardado-cliente.ts:66-84`)

Hoy da la tarjeta por visible solo si `getBoundingClientRect().width > 0`. Durante el primer cuadro de la animación de entrada (`opacity: 0`), al salir (`.app-aviso-tarjeta--saliendo`, que lleva la opacidad a 0) o con `visibility: hidden`, el ancho sigue siendo mayor que 0.

Cambio: `tarjetaVisible` exige además, con `getComputedStyle(tarjeta)`, `visibility !== 'hidden'` y `parseFloat(opacity) > 0`, y que la tarjeta no tenga la clase `app-aviso-tarjeta--saliendo`. El resto del ayudante (misma lectura de botón y tarjeta en una sola pasada, `expect.poll`, mensaje, 1000 ms) no cambia.

### 3. Prueba "C2: esperarIndicadorQuieto falla con mensaje claro si la selección quedó en otro botón" (`b4c-1.verificacion.spec.ts:100-110`)

Hoy `rejects.toThrow(/ion-segment indicator did not settle on the tapped button/)` solo comprueba el mensaje general de `expect.poll` (`e2e/helpers/segmento.ts:48`), que es el mismo para cualquier fallo del ayudante.

Cambio: la prueba exige también la causa exacta que devuelve el ayudante en ese caso, `the tapped button is not the checked one` (`e2e/helpers/segmento.ts:38`). Si el error fuera por otra causa (`the indicator is still moving`, `indicator not found`), la prueba falla. Comprueba con una ejecución real qué texto trae el error de `expect.poll` (el valor recibido aparece en el mensaje) y acota a ese texto; no uses un `try/catch` sin aserción.

### 4. `fallarProximoGuardadoDeCliente` (`e2e/helpers/falla-guardado-cliente.ts:13-40`)

Hoy captura `jeep.run.bind(jeep)` en cada llamada. Si una prueba lo llama dos veces en la misma página sin guardar en medio, el segundo envoltorio envuelve al primero y fallan dos `UPDATE clientes` seguidos.

Cambio: el `run` original se guarda una sola vez por página (por ejemplo en `window`) y cada llamada arma su envoltorio sobre ese original, con un conteo nuevo. Así, llamar dos veces deja una sola sustitución: el siguiente `UPDATE clientes` falla una vez y el que sigue se aplica. Las firmas de las cuatro funciones exportadas no cambian (las usan `expediente-avisos`, `b4b-2`, `b4b-3` y `b4c-1`).

## Criterios de aceptación

- C1: En la prueba C7 de `b4c-1`, los dos toques en **Guardar** van en el mismo turno del navegador (un solo `evaluate` con dos `click()`), sin `force`, sin `noWaitAfter` y sin `.catch`, y la prueba sigue comprobando que el modal se cierra, que el expediente muestra "Beto Dos", `{ fallidos: 1, aplicados: 1 }`, un solo cliente "Beto Dos" y ninguno "Beto Uno".
  Cómo comprobarlo: leer la prueba; una prueba del verificador con `run` de `jeep-sqlite` demorado muestra que, con los dos toques en el mismo turno, se intenta un solo `UPDATE clientes` (el segundo toque llega mientras el primero sigue en curso).
- C2: No queda ningún `.catch(() => undefined)`, `force: true` ni `noWaitAfter` en `e2e/verificacion/b4c-1/` ni en `e2e/helpers/`.
  Cómo comprobarlo: `grep -rn "catch(() => undefined)\|force: true\|noWaitAfter" e2e/verificacion/b4c-1 e2e/helpers` sin resultados.
- C3: `verificarTocableConTarjetaVisible` solo da la tarjeta por visible si su ancho es mayor que 0, su `visibility` calculada no es `hidden`, su `opacity` calculada es mayor que 0 y no tiene la clase `app-aviso-tarjeta--saliendo`. Con la tarjeta real en `opacity: 0`, en `visibility: hidden` o con la clase `--saliendo`, el ayudante falla con su mensaje.
  Cómo comprobarlo: prueba del verificador que provoca la tarjeta real (falla de `UPDATE clientes`) y fuerza cada uno de esos tres estados.
- C4: La prueba "C2: esperarIndicadorQuieto falla con mensaje claro..." exige el mensaje del ayudante y la causa exacta `the tapped button is not the checked one`; un error con otra causa no la haría pasar.
  Cómo comprobarlo: leer la aserción; el verificador comprueba que el error real trae ese texto.
- C5: Llamar dos veces `fallarProximoGuardadoDeCliente` en la misma página sin guardar en medio deja una sola sustitución: el siguiente `UPDATE clientes` falla una vez, el que sigue se aplica y el conteo queda `{ fallidos: 1, aplicados: 1 }`.
  Cómo comprobarlo: prueba del verificador.
- C6: Las firmas de las funciones exportadas de `falla-guardado-cliente.ts` no cambian; `expediente-avisos.spec.ts`, `b4b-2`, `b4b-3` y `b4c-1` siguen pasando y comprobando lo mismo. No cambia ningún archivo fuera de los dos permitidos.
- C7: `npm run lint` y `npx playwright test --workers=1` pasan, y las pruebas que usan los ayudantes pasan tres veces seguidas en paralelo: `npx playwright test e2e/expediente-avisos.spec.ts e2e/verificacion/b4b-2 e2e/verificacion/b4b-3 e2e/verificacion/b4c-1 --repeat-each=3 --workers=2`.

## Verificación antes de terminar (manda sobre `base.md`)

No cambias `src/`, así que no hace falta `npm run test:unit` ni `npm run build`. Corre y copia el resultado:

```
npm run lint
npx playwright test --workers=1
npx playwright test e2e/expediente-avisos.spec.ts e2e/verificacion/b4b-2 e2e/verificacion/b4b-3 e2e/verificacion/b4c-1 --repeat-each=3 --workers=2
```

Playwright levanta y cierra solo el servidor de desarrollo (`playwright.config.ts`); no dejes ninguno abierto.
