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


# Tarea: plan de trabajo independiente para la ronda 2 de la revisión del PR #32 (SOLO LECTURA)

Eres un revisor de planes. **No edites, crees ni borres ningún archivo** y no corras comandos que escriban (nada de `npm install`, `git add`, `git commit`, formateadores ni pruebas que generen archivos fuera de `test-results/`). Solo lees el código con herramientas de lectura y respondes con texto.

## Contexto

La rama `fix/etapa-4b-ajustes-visuales` (PR #32) recibió una segunda revisión de Juan. Su texto completo está en `planificacion/etapas/4b-ajustes-visuales/bloques/B4B.6-plan-carbon/revision-ronda2.md` (léelo entero). Los archivos implicados son, sobre todo:

- `src/app/cartera/ui/resumen-abono.modal.ts` y `resumen-abono.modal.spec.ts`
- `src/app/cartera/ui/abono.modal.ts` y `abono.modal.spec.ts`
- `src/verificacion/b4b-5/b4b-5.verificacion.spec.ts`
- `src/app/clientes/ui/expediente.page.ts` (quién abre el modal de abono y qué hace al cerrarse)
- `e2e/cierre-abono.spec.ts` y `e2e/verificacion/b4b-4/` (cierre del abono en un solo movimiento, issue #26)

Las reglas de calidad del proyecto están en `CLAUDE.md` (reglas 1 a 12) y en el contexto base de arriba.

## Qué tienes que entregar

Un plan de trabajo propio para corregir los tres puntos de Juan, que intente asegurar la calidad del PR. Léete el código real antes de opinar y cita `archivo:línea`. Responde en español, en Markdown, con estas secciones:

1. **Diagnóstico:** confirma o refuta cada punto de Juan con evidencia del código. Si su arreglo propuesto tiene huecos o efectos secundarios, dilo.
2. **Arreglo propuesto por punto:** qué cambiar exactamente (señales, plantillas, guardas, textos), y por qué. Considera el estado de cada señal en cada camino: abono normal, `dismiss` que falla, `onDidDismiss` que rechaza, reintento de cierre, error al guardar, Volver a editar.
3. **Casos borde y riesgos:** lo que podría romperse (cierre en un solo movimiento de #26, doble envío, accesibilidad, lectores de pantalla, pruebas existentes que asertan lo viejo). Incluye lo que Juan no mencionó.
4. **Criterios de aceptación** comprobables, uno por línea con id `C1`, `C2`… (formato: "- C1: <qué debe pasar>"), incluidos los casos para romperlo.
5. **Pruebas:** qué pruebas existentes cambian (archivo y nombre) y qué pruebas nuevas hacen falta, unitarias y e2e.
6. **Rutas permitidas** para el implementador (lista exacta de archivos).

Sé concreto y breve: no más de unas 120 líneas.
