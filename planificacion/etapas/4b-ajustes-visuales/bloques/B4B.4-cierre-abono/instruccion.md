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

# Tarea B4B.4 — Cierre del abono en un solo movimiento (issue #26)

## Objetivo

Miguel probó la APK del B4B.3: al **Aceptar** un abono, la transición de cierre se ve rara. Se grabaron cuadros cada 60 ms en el navegador (`planificacion/etapas/4b-ajustes-visuales/revision/b4b4-cierre-abono-antes.png`, ábrelo):

- 0–120 ms: el resumen del abono (`app-resumen-abono-modal`) baja y **vuelve a aparecer completo el modal de abono** (`app-abono-modal`) que estaba debajo;
- 180–240 ms: ese modal de abono baja también;
- 300 ms: se ve el expediente con la tarjeta "Abono registrado".

Son dos deslizamientos seguidos con el modal de abono "resucitando" en medio. Debe verse **un solo movimiento**: baja el resumen y debajo ya está el expediente; después, la tarjeta.

## Specs

- **D9** (plan de la Etapa 4B): la confirmación de éxito "sale cuando el modal ya terminó de cerrarse y la vista ya muestra los datos nuevos".
- **L8** (Miguel): "al momento de hacer el abono que no me gusta cómo se comporta el modal, porque lo hace tan rápido que pues se hace un efecto visual raro. Entonces aún no queda bien esa parte de la transición de cierre".
- Reglas 2, 3 y 4 de `CLAUDE.md` (guarda de proceso, la vista no se toca mientras procesa, errores visibles).

## Qué hay hoy

- `cartera/ui/resumen-abono.modal.ts:373` (`aceptar`): registra el abono, llama `alGuardar()` y luego `modalCtrl.dismiss({ guardado: true }, ROL_GUARDADO)` (cierra el resumen con su animación).
- `cartera/ui/abono.modal.ts:747` (`abrirResumen`): crea el resumen con `alGuardar` (`:786`) y, cuando el resumen termina de cerrarse (`onDidDismiss`, `:795`) con `ROL_GUARDADO`, cierra el modal de abono con `modalCtrl.dismiss({ guardado: true }, ROL_GUARDADO)` (`:800`), también con animación.
- `clientes/ui/expediente.page.ts`: espera el `onDidDismiss` del modal de abono, recarga y muestra la tarjeta.

## Rutas

**Permitidas:** `src/app/cartera/ui/abono.modal.ts` y su `.spec.ts`; `src/app/cartera/ui/resumen-abono.modal.ts` y su `.spec.ts`; `src/app/clientes/ui/expediente.page.ts` y su `.spec.ts`; `src/verificacion/b4-2/`, `b4-3/` y `b4-4/` (`b4-N.verificacion.spec.ts`) **solo** en lo que dependa de la secuencia de cierre del abono; `e2e/expediente-avisos.spec.ts`, `e2e/etapa-4.acceptance.spec.ts` (solo si cambia la espera del cierre) y `e2e/cierre-abono.spec.ts` (nuevo).

**Prohibidas:** todo lo demás, en especial `shared/ui/aviso.ts` y sus estilos, el dominio y la aplicación, `src/global.scss`, `src/theme/**`, `angular.json`, `package.json`, `e2e/verificacion/b4b-4/**` (carpeta del verificador) y `planificacion/**`. No corras `npm install`.

## Qué hacer

1. **Un solo movimiento.** Cuando el abono se guardó, el modal de abono que está debajo del resumen **deja de verse al instante** (sin animación; por ejemplo, ocultando su `ion-modal` con `visibility: hidden` o `opacity: 0` en el momento en que el resumen avisa que guardó, o con `animated = false`), de modo que mientras el resumen baja con su animación normal, debajo se ve el expediente. Después se cierra el modal de abono **sin animación** (`animated = false` en su `ion-modal` antes del `dismiss`) y el expediente recarga y muestra la tarjeta, como hoy.
2. **No romper lo demás:** si el guardado falla, el resumen y el modal de abono quedan visibles como hoy, con el error y los botones habilitados para reintentar. **Volver a editar** y **Cancelar** siguen igual, con su animación. El modal de abono abierto sin guardar no cambia. "Pagar todo" se comporta igual que "A la deuda" y "A una factura".
3. **Pruebas unitarias:** en `abono.modal.spec.ts`, que al guardar el modal de abono se oculta antes de que el resumen termine de cerrarse y se cierra sin animación con `ROL_GUARDADO`; que con error, Volver a editar o Cancelar no se oculta ni pierde la animación.
4. **E2E** `e2e/cierre-abono.spec.ts`, a 390 × 844: después de tocar **Aceptar** en el resumen, muestrea cada ≈30 ms hasta que no quede ningún `ion-modal` en el DOM y comprueba que en **ningún** cuadro el modal de abono (`app-abono-modal`) es visible (su `ion-modal` con `visibility` distinta de `hidden`, opacidad mayor que 0 y alguna parte dentro del viewport sin estar tapada por el resumen). Comprueba también que la tarjeta "Abono registrado" aparece después de que no queda ningún modal en el DOM y con la deuda nueva en pantalla. Cubre "A la deuda" y "Pagar todo".

## Comandos de verificación

`npm run lint`, `npm run test:unit`, `npm run build` (sin advertencias de presupuesto) y `npx playwright test --workers=1` (todas las e2e).

# Criterios de aceptación — B4B.4

**Antes de responder, espera a que termine cada comando** (pruebas, lint, build). No cierres el turno con comandos corriendo en segundo plano ni con un "esperando el resultado": la respuesta final debe traer el resultado de cada comando que citas como evidencia. Si un comando tarda, espera; el límite es de 60 minutos.

Las e2e se miden a 390 × 844 en el proyecto e2e (Chromium). La grabación de antes está en `planificacion/etapas/4b-ajustes-visuales/revision/b4b4-cierre-abono-antes.png`.

- C1: Al **Aceptar** un abono "A la deuda" que se guarda bien, muestreando cada ≈30 ms desde el toque hasta que no queda ningún `ion-modal` en el DOM, en ningún cuadro se ve el modal de abono: su `ion-modal` tiene `visibility: hidden` u opacidad 0, o no tiene ninguna parte dentro del viewport que no esté tapada por el resumen. El resumen baja con su animación normal (no desaparece de golpe).
- C2: Lo mismo con "Pagar todo" y con "A una factura".
- C3: La tarjeta "Abono registrado" aparece solo cuando ya no hay ningún `ion-modal` en el DOM y el expediente muestra la deuda nueva; desaparece sola como en el B4B.3.
- C4: Si registrar el abono falla, el resumen sigue abierto con su error y **Aceptar** habilitado, y al tocar **Volver a editar** el modal de abono se ve normal, con los datos que tenía. Cubierto con pruebas unitarias.
- C5: **Cancelar** del modal de abono y **Volver a editar** del resumen cierran con su animación de siempre; el modal de abono nunca queda oculto sin haberse guardado el abono.
- C6: La guarda de proceso sigue: dos toques en **Aceptar** registran un solo abono, y mientras guarda no se puede cerrar ninguno de los dos modales (reglas 2 y 3).
- C7: `e2e/cierre-abono.spec.ts` cubre C1, C2 y C3 y falla si se quita el ocultamiento del modal de abono.
  Cómo comprobarlo: quitar temporalmente el ocultamiento, correr la prueba, ver que falla y devolver el código a como estaba.
- C8: Las pruebas existentes siguen pasando (`npm run test:unit` y `npx playwright test --workers=1`); solo cambian las que dependían de la secuencia de cierre.
- C9: El bloque solo modifica las rutas permitidas; `npm run lint`, `npm run test:unit`, `npm run build` y `npx playwright test --workers=1` terminan con código 0 y el build no muestra advertencias.
