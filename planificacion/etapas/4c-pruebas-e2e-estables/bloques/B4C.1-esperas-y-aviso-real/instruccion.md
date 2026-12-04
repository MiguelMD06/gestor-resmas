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

---

# Retoma del bloque B4C.1 (intento 2)

El intento 1 ya hizo casi todo el bloque y el trabajo está en el árbol, sin commits. **No lo rehagas:** revísalo contra los criterios, completa lo que falta y corre la verificación.

## Qué quedó del intento 1

- `e2e/helpers/segmento.ts` (nuevo): `esperarIndicadorQuieto(boton)` espera con `expect.poll` a que el botón tocado esté marcado, con el indicador encima, sin transiciones y con dos lecturas iguales.
- `e2e/helpers/falla-guardado-cliente.ts` (nuevo): rechaza una sola vez `UPDATE clientes`, cuenta los guardados y consulta el cliente por nombre.
- `estilos-compartidos.spec.ts`, `b4b-1.adversarial.spec.ts` y `b4b-1.verificacion.spec.ts` usan el ayudante del segmento; las esperas de 50 y 100 ms de `b4b-1.verificacion.spec.ts` usan `expect.poll` sobre el estilo.
- `cierre-abono.spec.ts`, `b4b-4.verificacion.spec.ts`, `expediente-avisos.spec.ts` y `b4b-3.verificacion.spec.ts` usan `toHaveCount(0, { timeout: 2000 })` para la tarjeta de éxito.
- `expediente-avisos.spec.ts` y `b4b-3.verificacion.spec.ts` provocan la tarjeta de error con la falla real al guardar el cliente y comprueban el reintento.
- Resultado del intento 1: lint en verde; las e2e fallaban solo en dos pruebas, por el cruce de la tarjeta con **Cancelar** (dos `expect.soft`). El verificador no alcanzó a revisar: se cortó por cuota.

## Lo que falta (las dos cosas que el intento 1 dejó pendientes ya tienen decisión)

1. **Cancelar (D6, decisión de Juan del 2026-12-03):** con la hoja del cliente a 0,65, la tarjeta real tapa parte de **Cancelar**. Se acepta por ahora y se corrige en la issue #35. Cambia los `expect.soft` de cruce: quita la aserción "no se cruza con Cancelar" y en su lugar comprueba que **Cancelar** se puede tocar con la tarjeta visible, sin cerrar el modal (`click({ trial: true })` de Playwright, o `document.elementFromPoint` en el centro de **Cancelar** devuelve el botón y no la tarjeta). La aserción "no se cruza con Guardar" se queda como aserción normal, no `soft`. Ver C6 y C6b.
2. **`b4b-2.verificacion.spec.ts` ya está en tus rutas permitidas:** cambia `inyectarToastErrorYVerificarSinCruce` (`:62-100`, usada en `:356`) para que la tarjeta salga de la misma falla real (usa `e2e/helpers/falla-guardado-cliente.ts`), con las mismas comprobaciones de C6 y C6b, y deja el resto del recorrido igual.

## Aprendizajes del intento 1

- `ion-button` pasa `aria-disabled` a su botón interno: "habilitado" se comprueba sobre `locator('button')`.
- Para esperar un `ion-segment` hay que indicar el botón tocado, porque el indicador del botón anterior también puede parecer quieto.

---

# Tarea del bloque B4C.1 — Esperas estables y tarjeta de error real (issue #33)

## Objetivo

Estabilizar las pruebas e2e: quitar las esperas fijas (`page.waitForTimeout`) y hacer que la tarjeta de error que miden tres pruebas la cree la app, no la prueba. **Solo se tocan pruebas; el código de `src/` no cambia.**

## Rutas

**Permitidas:**

- `e2e/estilos-compartidos.spec.ts`
- `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts`
- `e2e/verificacion/b4b-1/b4b-1.adversarial.spec.ts`
- `e2e/expediente-avisos.spec.ts`
- `e2e/verificacion/b4b-3/b4b-3.verificacion.spec.ts`
- `e2e/cierre-abono.spec.ts`
- `e2e/verificacion/b4b-4/b4b-4.verificacion.spec.ts`
- `e2e/verificacion/b4b-2/b4b-2.verificacion.spec.ts`
- `e2e/helpers/` (archivos nuevos o los que ya hay)

**Prohibidas:** todo lo demás, en especial `src/`, `playwright.config.ts`, `package.json` y `e2e/verificacion/b4c-1/` (es del verificador).

## Qué hay hoy

- **22 esperas fijas** en esos 7 archivos:
  - 11 de 450 ms antes de medir un `ion-segment` tras cambiar de opción, mientras se anima el indicador: `estilos-compartidos.spec.ts:68` (dentro de `verificarSegmento`, con `esperarAnimacion`), `b4b-1.verificacion.spec.ts:357, 411 y 441`, `b4b-1.adversarial.spec.ts:99, 102, 140, 143, 160, 189 y 214`.
  - 2 antes de medir un botón: `b4b-1.verificacion.spec.ts:199` (50 ms, después de llenar el monto del aporte, antes de medir **Guardar** habilitado) y `:262` (100 ms, después de forzar `disabled`, antes de medir).
  - 9 de 2000 ms antes de comprobar que la tarjeta de éxito se fue: `cierre-abono.spec.ts:324, 345 y 363`; `expediente-avisos.spec.ts:219`; `b4b-3.verificacion.spec.ts:399`; `b4b-4.verificacion.spec.ts:407, 426, 444 y 458`. La tarjeta de éxito dura 1200 ms más 200 ms de salida (`src/app/shared/ui/aviso.ts:12-14`).
- **Tres tarjetas de error armadas a mano** con `document.createElement`: `expediente-avisos.spec.ts:89-122` (`inyectarTarjetaError`, usada en `:268` sobre el modal de abono), `b4b-3.verificacion.spec.ts:252-320` y `b4b-2.verificacion.spec.ts:62-100` (`inyectarToastErrorYVerificarSinCruce`, usada en `:356` sobre el modal del cliente en modo edición; su tarjeta no tiene ícono, así que es más baja que la real). Si `aviso.ts` cambia sus clases o su rol, siguen pasando.
- Ese error ("La fecha del abono es anterior a una factura que paga") **no se puede provocar desde la interfaz**: el modal de abono deshabilita **Revisar** con esa fecha, y la falla al guardar el abono sale dentro del resumen, no en la tarjeta.

## Qué hacer

1. **Esperas antes de medir un segmento (D1).** Crea en `e2e/helpers/` un ayudante que espere con `expect.poll` (o `expect(...).toPass`) hasta que el indicador del segmento quede quieto: dos lecturas seguidas iguales de su posición y su ancho, o el indicador alineado con el botón marcado. Úsalo en lugar de las 11 esperas de 450 ms. Si el indicador nunca se estabiliza o queda en otro botón, la prueba tiene que fallar con un mensaje claro (no se traga el error ni sigue como si nada).
2. **Esperas antes de medir un botón.** Cambia las de `b4b-1.verificacion.spec.ts:199` y `:262` por `expect.poll` sobre el estilo calculado que la prueba compara después, hasta que tenga el valor esperado. No cambies que `:254-275` fuerza `disabled` a mano: queda fuera de este bloque.
3. **Esperas de 2000 ms (D2).** Cámbialas por `await expect(<tarjeta>).toHaveCount(0, { timeout: 2000 })`. Antes de cada una, la prueba ya debe haber comprobado que la tarjeta apareció con su texto (hoy lo hace con `toContainText`).
4. **Tarjeta de error real (D3).** En `expediente-avisos.spec.ts` (C12), en `b4b-3.verificacion.spec.ts:252-320` y en `b4b-2.verificacion.spec.ts:356`, provoca una falla real:
   - desde el expediente, toca **Editar** (`btn-editar-cliente`), cambia el nombre en el modal del cliente (`app-cliente-modal`, `input-nombre`);
   - antes de guardar, sustituye `run` del elemento `jeep-sqlite` para que rechace **una sola vez** la sentencia que contiene `UPDATE clientes` (patrón de `e2e/etapa-3.acceptance.spec.ts:374-390`, con `Object.defineProperty`);
   - toca **Guardar** (`btn-guardar-cliente`): la app muestra con `mostrarAviso` la tarjeta "No se pudo guardar el cliente" / "Ocurrió un error inesperado" (`cliente.modal.ts:306`, `TITULOS_ERROR.guardarCliente` y `MENSAJE_ERROR_GENERICO` de `src/app/shared/ui/mensajes-error.ts`);
   - mide esa tarjeta como se medía la armada a mano: centrada y de 280 px, `role="alert"`, dentro de la pantalla, sin cruzarse con **Guardar** del modal del cliente, el detalle cabe y, en `b4b-3`, el mismo objeto de estilos esperado;
   - **Cancelar** (decisión de Juan del 2026-12-03, D6): la tarjeta real tapa parte de **Cancelar** con la hoja a 0,65 y eso se acepta por ahora (issue #35). En lugar de "no se cruza con Cancelar", comprueba que **Cancelar** se puede tocar con la tarjeta visible, sin cerrar el modal: `click({ trial: true })` de Playwright, o `document.elementFromPoint` en el centro de **Cancelar** devuelve el botón y no la tarjeta. No dejes `expect.soft` ni aserciones que fallen por esto;
   - **reintento:** comprueba que el modal sigue abierto con el nombre escrito y **Guardar** habilitado; vuelve a guardar (ya sin falla) y comprueba que se cierra, que el expediente muestra el nombre nuevo y que una consulta a `jeep-sqlite` (como `etapa-3.acceptance.spec.ts:412-422`) devuelve un solo cliente con ese nombre.
   - Borra `inyectarTarjetaError`, el armado manual de `b4b-3` y el de `inyectarToastErrorYVerificarSinCruce` en `b4b-2`. Ajusta lo que venga después en cada prueba para que el resto del recorrido (por ejemplo, el abono que sigue) parta del estado correcto.
   - Si la prueba captura errores de consola (`e2e/helpers/errores-consola.ts`), filtra solo el error esperado de la falla simulada, por su texto.
   - Actualiza el título o el comentario del escenario para que diga que la tarjeta sale de una falla real al guardar el cliente.
5. Todo lo demás de cada prueba sigue comprobando lo mismo (mismas posiciones, colores y textos).

## Criterios de aceptación

- C1: No queda ningún `waitForTimeout` en `e2e/`, y ninguna espera fija lo reemplaza (`setTimeout` dentro de `evaluate`, `page.clock`, bucles con pausa fija, `new Promise` con temporizador en la prueba). Las demoras que sustituyen `run` de `jeep-sqlite` para simular una escritura lenta, si las hay, no cuentan.
  Cómo comprobarlo: `grep -rn "waitForTimeout" e2e` sin resultados; leer el diff de los 8 archivos y de `e2e/helpers/` buscando temporizadores.
- C2: Después de cambiar la opción de un `ion-segment`, las pruebas esperan con `expect.poll` (o `expect(...).toPass`) a que el indicador quede quieto antes de medir: dos lecturas seguidas iguales de su posición y ancho, o el indicador sobre el botón marcado. Cubre las 11 esperas de 450 ms: `estilos-compartidos.spec.ts:68` (`verificarSegmento`), `b4b-1.verificacion.spec.ts:357, 411 y 441` y `b4b-1.adversarial.spec.ts:99, 102, 140, 143, 160, 189 y 214`. Si el indicador terminara en otro botón, la prueba falla (la espera no se traga el error).
  Cómo comprobarlo: leer el ayudante; una prueba del verificador que cambia el segmento y mide enseguida con el ayudante obtiene la posición final, la misma que tras dejar terminar la animación.
- C3: Las esperas de 50 ms (`b4b-1.verificacion.spec.ts:199`) y 100 ms (`:262`) antes de medir un botón se cambian por `expect.poll` sobre el estilo calculado que la prueba compara después, hasta que tenga el valor esperado.
- C4: Las 9 esperas de 2000 ms antes de comprobar que la tarjeta de éxito se fue (`cierre-abono.spec.ts:324, 345 y 363`; `expediente-avisos.spec.ts:219`; `b4b-3.verificacion.spec.ts:399`; `b4b-4.verificacion.spec.ts:407, 426, 444 y 458`) se cambian por `expect(<tarjeta>).toHaveCount(0, { timeout: 2000 })`, y antes de cada una la prueba ya comprobó que la tarjeta apareció con su texto.
- C5: En `expediente-avisos.spec.ts` (C12, hoy `inyectarTarjetaError` en `:89-122`, usada en `:268`), en `b4b-3.verificacion.spec.ts:252-320` y en `b4b-2.verificacion.spec.ts` (`inyectarToastErrorYVerificarSinCruce`, `:62-100`, usada en `:356` con el modal del cliente en modo edición), la tarjeta de error la crea la app: desde el expediente se edita el cliente (`btn-editar-cliente`), se cambia el nombre y se guarda con `run` del elemento `jeep-sqlite` sustituido para que rechace una sola vez la sentencia que contiene `UPDATE clientes` (patrón de `e2e/etapa-3.acceptance.spec.ts:374-390`). Las funciones `inyectarTarjetaError` e `inyectarToastErrorYVerificarSinCruce` desaparecen (o dejan de armar la tarjeta) y ninguna prueba de `e2e/` crea la tarjeta: no hay `createElement` que arme la capa, la tarjeta, el ícono, el título ni el detalle del aviso.
  Cómo comprobarlo: `grep -rn "app-aviso-tarjeta\|app-aviso-capa" e2e` solo aparece en selectores y lecturas; leer las tres pruebas.
- C6: Sobre la tarjeta real se mantienen las mediciones de antes: título "No se pudo guardar el cliente" y detalle "Ocurrió un error inesperado" exactos, `role="alert"`, 280 px de ancho y centrada (`verificarTarjetaCentradaYNoTactil` o `esperarTarjetaEstable`, según el archivo), dentro de la pantalla, sin cruzarse con **Guardar** (`btn-guardar-cliente`) del modal del cliente, el detalle cabe en la tarjeta y, en `b4b-3`, los mismos estilos esperados (fondo, borde, radio, ícono de 60 px con borde rojo, tamaños y pesos del título y del detalle).
- C6b: **Cancelar** (`btn-cancelar`) del modal del cliente se puede tocar mientras la tarjeta de error está visible, aunque la tarjeta lo tape en parte (decisión de Juan del 2026-12-03; la posición se corrige en la issue #35). La prueba lo comprueba sin cerrar el modal: `click({ trial: true })` de Playwright sobre **Cancelar** con la tarjeta visible, o `document.elementFromPoint` en el centro de **Cancelar** devuelve el botón y no la tarjeta. Ninguna prueba conserva un `expect.soft` ni una aserción de "no se cruza con Cancelar" que falle por esto.
  Cómo comprobarlo: leer las tres pruebas; las tres pasan.
- C7: Reintento (regla 5 de `CLAUDE.md`): después de la falla, el modal del cliente sigue abierto con el nombre escrito y **Guardar** habilitado; al tocar **Guardar** otra vez se guarda una sola vez: el modal se cierra, el expediente muestra el nombre nuevo y una consulta a `jeep-sqlite` (como `etapa-3.acceptance.spec.ts:412-422`) devuelve un solo cliente con ese nombre. La sustitución falla solo la primera vez.
- C8: No cambia ningún archivo fuera de los 8 de la tarea y `e2e/helpers/`. Cada prueba sigue comprobando lo mismo que antes (mismas aserciones de posición, color y texto), salvo el escenario de C5, cuyo título o comentario dice que la tarjeta sale de una falla real al guardar el cliente. Si una prueba captura errores de consola (`e2e/helpers/errores-consola.ts`), el error esperado de la falla simulada se filtra de forma acotada (por su texto), sin desactivar la captura.
- C9: `npm run lint` y `npx playwright test --workers=1` pasan, y las pruebas tocadas pasan tres veces seguidas en paralelo: `npx playwright test e2e/estilos-compartidos.spec.ts e2e/expediente-avisos.spec.ts e2e/cierre-abono.spec.ts e2e/verificacion/b4b-1 e2e/verificacion/b4b-2 e2e/verificacion/b4b-3 e2e/verificacion/b4b-4 --repeat-each=3 --workers=2`.

## Verificación antes de terminar (manda sobre `base.md`)

No cambias `src/`, así que no hace falta `npm run test:unit` ni `npm run build`. Corre y copia el resultado:

```
npm run lint
npx playwright test --workers=1
npx playwright test e2e/estilos-compartidos.spec.ts e2e/expediente-avisos.spec.ts e2e/cierre-abono.spec.ts e2e/verificacion/b4b-1 e2e/verificacion/b4b-2 e2e/verificacion/b4b-3 e2e/verificacion/b4b-4 --repeat-each=3 --workers=2
```

Playwright levanta y cierra solo el servidor de desarrollo (`playwright.config.ts`); no dejes ninguno abierto.
