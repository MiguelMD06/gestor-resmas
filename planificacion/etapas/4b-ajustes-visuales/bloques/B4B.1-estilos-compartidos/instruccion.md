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

# Retoma del B4B.1 (intento 6)

- **Intentos 1 a 5:** se cortaron antes de tener un veredicto. En el intento 3 el verificador pidió cambios (los estilos sin tocar, faltaban los dos `aria-busy` y `e2e/estilos-compartidos.spec.ts`, y Prettier fallaba en `cliente.modal.spec.ts`) y el implementador los hizo en la ronda 1; en el intento 4 retocó `cliente.modal.spec.ts` y `_botones.scss` (el comentario ya está en español); en el intento 5 el verificador agregó `e2e/verificacion/b4b-1/b4b-1.adversarial.spec.ts`. **Nada de lo que hay está verificado.**

**Estado del árbol (sin commit), hecho en la ronda 1 del intento 3:**

- `src/app/shared/ui/estilos/_botones.scss`: reglas para `.button-disabled:not([aria-busy='true'])` (gris en el primario; borde y texto grises en el de borde) y para `.button-disabled[aria-busy='true']` (opacidad 0,6).
- `src/app/shared/ui/estilos/_segmento.scss`: `--background-checked: transparent` y el indicador (`::part(indicator)` y `::part(indicator-background)`) a `height: 100%`.
- `cliente.modal.ts` y `abono.modal.ts`: el `[attr.aria-busy]` de **Guardar** y de **Revisar abono**.
- `cliente.modal.spec.ts` y `abono.modal.spec.ts`: las pruebas de C5 y C6.
- `e2e/estilos-compartidos.spec.ts` (nuevo).

**Qué te toca:** revisar esos archivos contra la tarea y los criterios de abajo, corregir solo lo que no cumpla y correr los comandos de verificación. Comprueba en particular:

- que la opacidad efectiva (host por `::part(native)`) sea 1 en el gris y 0,6 en el guardando, y que el botón con borde deshabilitado tenga borde `rgb(58, 61, 68)` y texto `rgb(107, 111, 120)` (en la ronda 0 se midió 0,5 con los estilos de Ionic);
- que en los diez segmentos no quede ninguna barra de 2 px y que el gris del activo quede a 4 px (±1) del contenedor en los cuatro lados, también después de cambiar de opción;
- que en `cliente.modal.spec.ts` ningún `mockRejectedValueOnce` quede anulado por un `mockReset()` posterior (lo marcó el verificador);
- que `npm run lint` pase (Prettier) y que el comentario de `_botones.scss` esté en español, como el resto del proyecto;
- la comprobación del C11: quita temporalmente las reglas nuevas de `_botones.scss` y `_segmento.scss`, corre `npx playwright test e2e/estilos-compartidos.spec.ts --workers=1`, confirma que falla y **devuelve los archivos a como estaban antes de seguir**.

No toques `e2e/verificacion/b4b-1/` (es del verificador).

# Tarea B4B.1 — Botón deshabilitado gris y separación del segmento (issues #24 y #28)

## Objetivo

Dos estilos compartidos que hoy se ven mal en toda la app:

1. **#24:** un botón deshabilitado se ve igual que uno que está guardando (lima atenuado). Debe verse gris cuando está deshabilitado y seguir lima atenuado solo mientras guarda.
2. **#28:** en los segmentos (`ion-segment`), el botón activo no tiene la misma separación abajo que arriba y a los lados.

Los dos cambios van en los estilos compartidos (`src/app/shared/ui/estilos/`), no vista por vista.

## Specs (copiadas del plan)

- **S2:** "**Deshabilitado:** fondo gris y texto `#8A8E96` […] **Guardando:** lima con opacidad 0.6" (issue #24).
- **S5:** "La misma separación de 4 px arriba, abajo y a los lados (`.segmento{padding:4px}`)" (issue #28).
- **S6:** "los estados deshabilitados se reflejan también para lectores de pantalla" (regla 10 de `CLAUDE.md`).
- **D2:** gris de deshabilitado `#2A2C31` con texto `#8A8E96`; el botón con borde deshabilitado lleva borde `#3A3D44` y texto `#6B6F78`. Va en `_botones.scss`, para el `ion-button` deshabilitado que **no** tenga `aria-busy="true"`. Con `aria-busy="true"` queda lima con opacidad 0,6. Se quita la opacidad por defecto de Ionic.
- **D3:** cada botón que guarda lleva `[attr.aria-busy]` mientras guarda. Sin esa marca, el gris de D2 pintaría también el botón que está guardando.

## Qué hay hoy

- `src/app/shared/ui/estilos/_botones.scss` solo define tamaño, radio, color y tipografía de `ion-button[color='primary']` y de `ion-button[fill='outline'][color='secondary']`. No hay nada para el estado deshabilitado, así que Ionic aplica su opacidad por defecto.
- Ya tienen `[attr.aria-busy]="guardando() ? 'true' : null"` en el botón principal: `finanzas/ui/aporte.modal.ts` (`btn-guardar-aporte`), `inventario/ui/nueva-compra.modal.ts` (`btn-guardar-compra`), `ventas/ui/resumen-venta.modal.ts` (`btn-aceptar-venta`) y `cartera/ui/resumen-abono.modal.ts` (`btn-aceptar-abono`).
- **Les falta:** `clientes/ui/cliente.modal.ts` (`btn-guardar-cliente`, mientras `guardando()`) y `cartera/ui/abono.modal.ts` (`btn-revisar-abono`, mientras `abriendoResumen()`).
- **Segmento (medido a 390 px, ver `planificacion/etapas/4b-ajustes-visuales/revision/medicion-segmento.md`):** la caja del botón activo ya queda a 4 px del contenedor en los cuatro lados, y el gris lo pinta el propio `ion-segment-button` (`--background-checked`). El defecto es que Ionic, en modo `md`, dibuja además su indicador (`::part(indicator)` / `::part(indicator-background)`) como **una barra de 2 px pegada al borde inferior del botón**, del mismo color. Se ve como una raya separada del relleno, con una línea oscura entre los dos. No es un problema del alto del botón ni del `padding` del contenedor.

## Rutas

**Permitidas** (solo estas):

- `src/app/shared/ui/estilos/_botones.scss`
- `src/app/shared/ui/estilos/_segmento.scss`
- `src/app/clientes/ui/cliente.modal.ts` y `src/app/clientes/ui/cliente.modal.spec.ts`: solo el `[attr.aria-busy]` del botón **Guardar** y su prueba
- `src/app/cartera/ui/abono.modal.ts` y `src/app/cartera/ui/abono.modal.spec.ts`: solo el `[attr.aria-busy]` del botón **Revisar abono** y su prueba
- `e2e/estilos-compartidos.spec.ts` (nuevo)

**Prohibidas:** todo lo demás, en especial `src/global.scss`, `src/theme/**`, los demás archivos de `src/app/shared/ui/estilos/`, cualquier otra línea de los modales, `angular.json`, `package.json`, `e2e/verificacion/b4b-1/**` (carpeta del verificador) y `planificacion/**`. No corras `npm install`.

## Qué hacer

1. **Botón deshabilitado (`_botones.scss`).** Para `ion-button[color='primary']` deshabilitado y **sin** `aria-busy="true"`: fondo `#2A2C31`, texto `#8A8E96` y opacidad efectiva 1. Para `ion-button[fill='outline'][color='secondary']` deshabilitado y sin `aria-busy="true"`: borde `#3A3D44`, texto `#6B6F78`, fondo transparente y opacidad efectiva 1. Para el `ion-button[color='primary']` deshabilitado **con** `aria-busy="true"`: sigue lima (el color primario del tema, sin cambiarlo), con opacidad efectiva 0,6.
   - Ionic marca el host deshabilitado con la clase `button-disabled` y le baja la opacidad (en el host o con `--opacity` sobre `::part(native)`, según la versión). Revisa cuál aplica en Ionic 9 y neutralízala para que la **opacidad efectiva** sea la pedida (la del host multiplicada por la de `::part(native)`).
   - No toques los botones `fill="clear"` (por ejemplo, **Cancelar** del encabezado de los modales).
   - Comenta en el archivo, en una línea, por qué se separa por `aria-busy` (issue #24).
2. **`aria-busy` que falta.** En `cliente.modal.ts`, agrega `[attr.aria-busy]="guardando() ? 'true' : null"` al botón **Guardar** (`btn-guardar-cliente`). En `abono.modal.ts`, agrega `[attr.aria-busy]="abriendoResumen() ? 'true' : null"` al botón **Revisar abono** (`btn-revisar-abono`). No cambies su `[disabled]` ni su `[attr.aria-disabled]`.
3. **Pruebas unitarias** en `cliente.modal.spec.ts` y `abono.modal.spec.ts`: mientras guarda (o abre el resumen) el botón tiene `aria-busy="true"` y está deshabilitado; antes y después, `aria-busy` no está; si el guardado falla, el botón queda sin `aria-busy` y habilitado de nuevo.
4. **Segmento (`_segmento.scss`).** Que el gris del botón activo lo pinte un solo elemento, que llene el botón completo y deje los 4 px del contenedor en los cuatro lados. Opción preferida: el indicador de Ionic ocupa todo el alto del botón (`::part(indicator)` con `height: 100%`, su `::part(indicator-background)` con el gris `#2A2C31` y radio 9 px) y el botón activo deja de pintar su propio fondo (`--background-checked: transparent`); así se conserva la animación al cambiar de opción. Si eso no queda limpio en algún segmento, oculta el indicador (`::part(indicator) { display: none; }`) y deja el gris en `--background-checked`. Explica en el reporte cuál usaste y por qué. No cambies los colores, el radio, los tamaños de letra ni el `padding: 4px` del contenedor.
5. **Prueba e2e** `e2e/estilos-compartidos.spec.ts`, a 390 × 844:
   - **Botones:** en vistas reales, lee los estilos calculados del host y de su `button-native` (sombra) y comprueba los valores de los puntos 1 con `toBe` exactos: el **Guardar** del aporte vacío (gris), el **Guardar** de la compra vacía (gris) y el **Revisar abono** con un monto mayor que la deuda (gris). Para el estado guardando y para el botón con borde, que en el navegador no se pueden retener, fuerza el estado con `page.evaluate` sobre el botón real (`disabled = true` y, para el guardando, `setAttribute('aria-busy', 'true')`), espera a que Ionic aplique la clase y comprueba los valores; usa el **Volver a editar** del resumen de venta y el **Aceptar** del resumen de venta.
   - **Segmentos:** en los diez segmentos de la app (Inventario: Carta / Oficio; aporte: medio de pago; compra: Carta / Oficio y medio de pago; Vender: modalidad y medio de pago; Clientes: filtro; expediente: Facturas / Abonos; abono: modo y medio de pago), toma todos los elementos del botón activo (el host y los de su sombra) con fondo distinto de transparente y comprueba que cada uno ocupa todo el botón (mismo alto, ±1 px) y que su rectángulo queda a 4 px (±1 px) del borde del contenedor en los cuatro lados. Repite en al menos un segmento después de tocar la **segunda** opción y en uno de tres opciones después de tocar la **última**, esperando a que termine la animación.
   - Prepara los datos por la interfaz, como `e2e/etapa-4.acceptance.spec.ts` (aporte, compra, cliente, venta a fiado).

## Comandos de verificación

`npm run lint`, `npm run test:unit`, `npm run build` (sin advertencias de presupuesto) y `npx playwright test --workers=1` (todas las e2e, las existentes y la nueva).

# Criterios de aceptación — B4B.1

**Antes de responder, espera a que termine cada comando** (pruebas, lint, build). No cierres el turno con comandos corriendo en segundo plano ni con un "esperando el resultado": la respuesta final debe traer el resultado de cada comando que citas como evidencia. Si un comando tarda, espera; el límite es de 60 minutos.

Todo se mide a 390 × 844 en el proyecto e2e (Chromium, modo `md` de Ionic). "Opacidad efectiva" es la opacidad calculada del host `ion-button` multiplicada por la de su `button-native` (sombra), y por la de cualquier ancestro dentro del botón que la cambie. Los colores se comparan como `rgb(...)` calculados.

- C1: Un `ion-button[color='primary']` deshabilitado y sin `aria-busy` tiene fondo calculado `rgb(42, 44, 49)` (`#2A2C31`) en su `button-native`, texto `rgb(138, 142, 150)` (`#8A8E96`) y opacidad efectiva 1. Se cumple en el **Guardar** del aporte con el monto vacío, en el **Guardar** de la compra con los campos vacíos y en el **Revisar abono** con un monto mayor que la deuda.
- C2: Un `ion-button[color='primary']` deshabilitado **con** `aria-busy="true"` conserva el fondo lima del color primario del tema (el mismo `rgb` que tiene ese botón habilitado) y su opacidad efectiva es 0,6 (±0,01). Comprobado en el **Aceptar** del resumen de venta forzando `disabled` y `aria-busy="true"`.
  Cómo comprobarlo: comparar el fondo calculado del botón habilitado con el del mismo botón forzado a guardando.
- C3: Un `ion-button[fill='outline'][color='secondary']` deshabilitado y sin `aria-busy` tiene borde `rgb(58, 61, 68)` (`#3A3D44`), texto `rgb(107, 111, 120)` (`#6B6F78`), fondo transparente y opacidad efectiva 1. Comprobado en el **Volver a editar** del resumen de venta forzando `disabled`.
- C4: Los botones habilitados no cambian: el **Guardar** del aporte con un monto válido y el **Volver a editar** habilitado tienen el mismo fondo, borde, texto y opacidad que antes del bloque (lima y celeste del tema, opacidad 1). Los botones `fill="clear"` (como **Cancelar** del encabezado) no cambian, ni habilitados ni deshabilitados.
- C5: El **Guardar** del modal de cliente tiene `aria-busy="true"` mientras `guardando()` es verdadero, y no tiene el atributo antes ni después. Si el guardado falla, el botón queda sin `aria-busy`, habilitado y sin `aria-disabled="true"`. Lo cubren pruebas unitarias en `cliente.modal.spec.ts` que revisan el atributo en el DOM, no solo la señal.
- C6: El **Revisar abono** tiene `aria-busy="true"` mientras `abriendoResumen()` es verdadero, y no lo tiene antes ni después, también cuando abrir el resumen falla. Lo cubren pruebas unitarias en `abono.modal.spec.ts` que revisan el atributo en el DOM.
- C7: Los cuatro botones que ya tenían `aria-busy` (aporte, compra, resumen de venta, resumen de abono) lo siguen teniendo igual; ningún `[disabled]` ni `[attr.aria-disabled]` de los seis modales cambió.
- C8: En los diez segmentos de la app (Inventario: Carta / Oficio; aporte: medio de pago; compra: Carta / Oficio y medio de pago; Vender: modalidad y medio de pago; Clientes: filtro; expediente: Facturas / Abonos; abono: modo y medio de pago), cada elemento del botón activo con fondo no transparente (el host o uno de su sombra) mide el alto del botón (±1 px), y su rectángulo queda a 4 px (±1 px) del borde del contenedor arriba, abajo y del lado exterior (izquierda en la primera opción, derecha en la última). No queda ninguna barra o línea de menos alto que el botón.
- C9: El C8 se cumple también después de cambiar de opción: tocar la **segunda** opción de un segmento de dos y la **última** de uno de tres (modo del abono o modalidad de Vender), esperando a que termine la animación. El color del activo sigue siendo `rgb(42, 44, 49)` y el texto activo sigue `rgb(245, 245, 245)`.
- C10: El contenedor de cada segmento conserva `padding: 4px`, su radio y su fondo; los botones del segmento conservan su tamaño de letra y radio de 9 px.
- C11: `e2e/estilos-compartidos.spec.ts` cubre C1 a C4, C8 y C9 con valores exactos (`toBe`, o `toBeCloseTo` solo donde el criterio da una tolerancia) y falla si se quitan los estilos nuevos.
  Cómo comprobarlo: quitar temporalmente las reglas nuevas de `_botones.scss` y de `_segmento.scss`, correr la prueba, ver que falla y devolver los archivos a como estaban.
- C12: Las e2e existentes y las pruebas unitarias existentes siguen pasando sin cambios fuera de las rutas permitidas (`npx playwright test --workers=1` y `npm run test:unit`).
- C13: El bloque solo modifica las rutas permitidas; `npm run lint`, `npm run test:unit` y `npm run build` terminan con código 0 y el build no muestra advertencias (en particular, ninguna de presupuesto de estilos).
