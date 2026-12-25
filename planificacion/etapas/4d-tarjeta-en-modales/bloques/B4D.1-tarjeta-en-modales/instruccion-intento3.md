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


# Retoma del bloque B4D.1 (intento 3)

El intento 1 se cortó por falta de memoria. En el intento 2, el implementador terminó la tarea y corrió toda la verificación con éxito (lint; 648 de 648 unitarias en 8 corridas; build; 52 de 52 e2e con `--workers=1`; 33 de 33 e2e tocadas con `--repeat-each=3 --workers=2`). El verificador se cortó al empezar porque se acabó la cuota de Claude: **nada está verificado todavía**.

El trabajo del intento 2 está en el árbol, sin commit. Su reporte señaló dos defectos anteriores al bloque. El coordinador los comprobó en el código y decidió:

1. **El resumen de venta no se cierra cuando falla la venta: se arregla en este bloque.** `resumen-venta.modal.ts:354` llama a `modalCtrl.dismiss({ error: true }, ROL_ERROR)`, pero `vender.page.ts:1138` crea el modal con `canDismiss: soloCierreExplicito`, que solo admite `ROL_GUARDADO` y `ROL_CANCELAR` (`shared/ui/formulario.ts:11-13`). El modal queda abierto y la rama `role === ROL_ERROR` de `vender.page.ts:1151` (que recarga los datos) nunca corre. El código del resumen y de Vender pide cerrar con `ROL_ERROR`.
2. **`aria-disabled` queda en `true` en el `<button>` interno de `ion-button`:** queda fuera de este bloque, en la issue #37. No lo toques.

## Qué hacer

1. **Arreglo del cierre (criterio C14 nuevo):** en `vender.page.ts`, el `canDismiss` del resumen de venta admite también `ROL_ERROR`, además de lo que ya admite `soloCierreExplicito`. No cambies `soloCierreExplicito` (la usan otros modales). El backdrop y el gesto de deslizar siguen sin cerrar el resumen. Agrega en `src/app/ventas/ui/vender.page.spec.ts` una prueba de ese `canDismiss`: admite `ROL_ERROR`, `ROL_GUARDADO` y `ROL_CANCELAR`, y rechaza `backdrop`, `gesture` y `undefined`.
2. **C4 vuelve a lo que dice el criterio:** la e2e del resumen de venta comprueba que, al fallar la venta (`INSERT INTO ventas`), el modal se cierra solo, Vender recarga sus datos y la tarjeta queda centrada en la pantalla (±2 px de 195, 422) y visible hasta que se va sola. Quita el paso que toca **Volver a editar** para cerrar el modal.
3. Revisa que el resto siga cumpliendo la tarea y los criterios (no lo des por bueno porque ya pasaba) y corre la verificación completa de la tarea. Corre los comandos de Playwright uno a la vez y no dejes servidores ni navegadores abiertos.
4. En tu reporte, separa lo que cambiaste en este intento de lo que ya estaba.

**Rutas permitidas nuevas** (además de las de la tarea): `src/app/ventas/ui/vender.page.ts` (solo el `canDismiss` del resumen de venta) y `src/app/ventas/ui/vender.page.spec.ts`.

**Criterio nuevo:**

- C14: Cuando falla la venta, el resumen de venta se cierra solo con `ROL_ERROR` y Vender recarga sus datos; su `canDismiss` admite `ROL_ERROR`, `ROL_GUARDADO` y `ROL_CANCELAR`, y rechaza el backdrop, el gesto y un rol vacío. `soloCierreExplicito` no cambia.
  Cómo comprobarlo: prueba unitaria del `canDismiss` en `vender.page.spec.ts` y la e2e de C4.


# Tarea del bloque B4D.1 — Tarjeta compacta en la zona libre del modal (issue #35)

## Objetivo

La tarjeta de aviso (`mostrarAviso`, `src/app/shared/ui/aviso.ts`) pasa a un tamaño compacto y, cuando hay un modal de hoja abierto, se ubica en el espacio libre del modal sin tapar su encabezado (**Cancelar**) ni su botón principal (**Guardar**, **Aceptar**, **Revisar abono**), a cualquier altura de la hoja.

## Rutas

**Permitidas:**

- `src/app/shared/ui/aviso.ts`, `src/app/shared/ui/aviso.spec.ts` y `src/app/shared/ui/estilos/_aviso.scss`
- Solo para agregar el atributo `data-boton-principal` (nada más cambia en ellas): `src/app/clientes/ui/cliente.modal.ts`, `src/app/finanzas/ui/aporte.modal.ts`, `src/app/inventario/ui/nueva-compra.modal.ts`, `src/app/ventas/ui/resumen-venta.modal.ts` y `src/app/cartera/ui/abono.modal.ts`
- `e2e/expediente-avisos.spec.ts`, `e2e/verificacion/b4b-2/**`, `e2e/verificacion/b4b-3/**`, `e2e/helpers/**` y la prueba nueva `e2e/aviso-en-modales.spec.ts`

**Prohibidas:** todo lo demás, en especial los demás archivos de `src/`, `playwright.config.ts`, `package.json`, `e2e/verificacion/b4c-1/`, `e2e/verificacion/b4c-2/` y `e2e/verificacion/b4d-1/` (es del verificador). Las firmas de las funciones exportadas de `e2e/helpers/falla-guardado-cliente.ts` no cambian (las usan `b4c-1` y `b4c-2`).

## Qué hay hoy

- `.app-aviso-capa` (`_aviso.scss:33-43`) es `position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; padding: 16px; pointer-events: none`, así que la tarjeta queda siempre en el centro de la pantalla. `mostrarAviso` (`aviso.ts:120-153`) arma la tarjeta, la agrega a `document.body` y programa su salida (`DURACION_EXITO_MS` 1200, `DURACION_ERROR_MS` 3000, `DURACION_SALIDA_MS` 200). Una sola tarjeta a la vez; `ionModalWillPresent` la descarta (`asegurarListenerModal`).
- La tarjeta entra con una animación que la escala de 0,94 a 1 (`app-aviso-entrar`): `getBoundingClientRect()` la mide más pequeña durante 150 ms. Para ubicarla, usa `offsetHeight`, que no depende de la escala.
- Modales que muestran la tarjeta de error mientras están abiertos, con la zona libre medida en la app real a 390×844 (del borde inferior del `ion-header` del modal al borde superior de su botón principal):

  | Modal | Alturas de la hoja | Botón principal | Zona libre |
  |---|---|---|---|
  | Cliente, nuevo (`clientes.page.ts:497`) y editar (`expediente.page.ts:655`) | 0,65 · 0,9 | `btn-guardar-cliente` (`cliente.modal.ts:113`) | 204 px (editar) |
  | Aporte (`inventario.page.ts:458`, `nueva-compra.modal.ts:660`) | 0,72 · 0,95 | `btn-guardar-aporte` (`aporte.modal.ts:142`) | 360 px |
  | Compra (`inventario.page.ts:443`) | 0,92 · 1 | `btn-guardar-compra` (`nueva-compra.modal.ts:278`) | 394 px |
  | Resumen de venta (`vender.page.ts:1122`); muestra el error y enseguida se cierra con `ROL_ERROR` (`resumen-venta.modal.ts:347-353`) | 0,85 · 1 | `btn-aceptar-venta` (`resumen-venta.modal.ts:121`) | 289 px |
  | Abono (`expediente.page.ts:690`); su tarjeta solo sale si falla `modalCtrl.create` | 1 | `btn-revisar-abono` (`abono.modal.ts:288`), dentro del `ion-footer` | 684 px |

- Las pruebas de hoy aceptan el defecto: `e2e/expediente-avisos.spec.ts` (paso C12, con `verificarTarjetaCentradaYNoTactil`, que exige el centro de la pantalla en `:75-77`), `e2e/verificacion/b4b-2/b4b-2.verificacion.spec.ts` (`provocarErrorAlGuardarClienteYMedir`, centro en `:93`) y `e2e/verificacion/b4b-3/b4b-3.verificacion.spec.ts` (centro en `:321`) dicen que la tarjeta "puede tapar parte de Cancelar (#35)". `b4b-3` además fija los tamaños de hoy: `:190-195` (éxito) y `:305-310` (error), con ícono de 60 px y título de 17 px.
- La falla real de escritura: `e2e/helpers/falla-guardado-cliente.ts` sustituye `run` del elemento `jeep-sqlite` para rechazar una vez `UPDATE clientes`. Las demás escrituras pasan también por `run`: `INSERT INTO clientes`, `INSERT INTO movimientos_dinero` (aporte), `INSERT INTO lotes_cajas` (compra) e `INSERT INTO ventas` (venta).

## Qué hay que hacer

### 1. Tarjeta compacta (D8), en éxito y error

En `_aviso.scss`:

- `.app-aviso-tarjeta`: `padding: 18px` (hoy `24px 20px`).
- `.app-aviso-icono`: `width: 44px; height: 44px; margin-bottom: 10px` (hoy 60, 60 y 16).
- `.app-aviso-titulo`: `font-size: 16px` (hoy 17).
- `.app-aviso-detalle`: `margin: 4px 0 0` (hoy `8px 0 0`).

En `aviso.ts`, `crearSvgIcono`: el SVG pasa de `width`/`height` `28` a `22`.

Nada más cambia: anchos (200 y 280 px), colores, bordes, radio, sombra, tamaño del detalle (14 px), animaciones, duraciones, roles y `pointer-events: none`. Resultado esperado a 390×844: la tarjeta de error con "No se pudo guardar el cliente" y "Ocurrió un error inesperado" mide 136 px de alto.

### 2. Botón principal marcado (D2)

Agrega el atributo `data-boton-principal` (sin valor) al `ion-button` de cada fila de la tabla: `btn-guardar-cliente`, `btn-guardar-aporte`, `btn-guardar-compra`, `btn-aceptar-venta` y `btn-revisar-abono`. Exactamente uno por modal.

### 3. Ubicación de la tarjeta (D1, D3, D4)

Después de agregar la tarjeta al DOM, `aviso.ts` calcula dónde ponerla:

1. **Modal de arriba (D3):** entre los `ion-modal` del documento, los presentados (sin la clase `overlay-hidden`), el de mayor `z-index` calculado. Si no hay ninguno, la tarjeta queda centrada en la pantalla como hoy.
2. **Medidas del modal**, sin contar lo que esté dentro de otro `ion-modal` anidado (los selectores de fecha en línea del aporte, la compra y el abono):
   - borde inferior de su `ion-header`;
   - el elemento `[data-boton-principal]`, si tiene;
   - borde superior de la hoja: el `getBoundingClientRect().top` del elemento de la página del modal (el hijo `.ion-page` del `ion-modal`, que es el componente);
   - si no tiene botón marcado, el borde superior de su `ion-footer`, si tiene.
3. **Espacios candidatos (D4)**, en este orden:
   1. del borde inferior del `ion-header` al borde superior del botón principal (sin botón: al borde superior del `ion-footer` o, si no hay, al borde inferior de la pantalla). Si el botón queda por debajo de la pantalla, el espacio termina en el borde inferior de la pantalla;
   2. del borde inferior del botón principal al borde inferior de la pantalla (vacío si no hay botón);
   3. del borde inferior de la barra de estado al borde superior de la hoja. La barra de estado mide lo que vale `var(--ion-safe-area-top, 0px)`; léelo con un elemento de medida (`getPropertyValue` puede devolver `env(...)` sin resolver).
4. La tarjeta se centra verticalmente en el **primer espacio en que cabe** (cabe si su `offsetHeight` es menor o igual al alto del espacio). Si no cabe en ninguno, se centra en el más alto de los tres. En horizontal sigue centrada en la pantalla.
5. Para ubicarla, la capa sigue cubriendo la pantalla (`position: fixed; inset: 0`) y la tarjeta se desplaza en vertical (por ejemplo `align-items: flex-start` y `padding-top` en la capa con el valor calculado, o `top` fijo en la tarjeta). Sin números fijos de ningún modal en el código.
6. Si algo de la medición falla, la tarjeta queda centrada en la pantalla y ningún error sale de `mostrarAviso` (como hoy con las fallas del DOM).

### 4. La tarjeta sigue a la hoja (D5)

Mientras la tarjeta está visible, recalcula su ubicación con:

- `ionBreakpointDidChange` (la hoja cambió de altura);
- `ionModalDidDismiss` (un modal se cerró). El modal que se cerró es `event.target` y puede seguir en el DOM un momento: no cuenta al recalcular. Así, la tarjeta del resumen de venta queda centrada en la pantalla cuando el resumen se cierra;
- `resize` de `window` (el teclado del teléfono).

Los dos primeros eventos burbujean desde el `ion-modal`: escucha en `document`. Quita los tres escuchas cuando la tarjeta se va: al terminar su salida, con `descartarAviso` y al reemplazarla por otra. Mostrar varias tarjetas seguidas no acumula escuchas.

### 5. Pruebas

**Unitarias (`aviso.spec.ts`, Vitest con jsdom).** jsdom no calcula diseño: simula las medidas con `getBoundingClientRect` y `offsetHeight` sobre los elementos que armes (`ion-modal` con `style.zIndex`, su `.ion-page`, `ion-header`, el botón marcado, `ion-footer`). Cubre:

- sin modal: centrada como hoy;
- centrada en el espacio (1);
- valor límite: espacio (1) igual al alto de la tarjeta, la recibe; 1 px más bajo, va al (2);
- (1) y (2) sin espacio suficiente: va al (3), por debajo de la barra de estado;
- ninguno alcanza: centrada en el más alto;
- dos modales presentados: cuenta el de mayor `z-index`; uno con `overlay-hidden` no cuenta;
- modal sin botón marcado: usa su `ion-footer`, o la pantalla si no tiene;
- el abono, con sus medidas (botón marcado dentro del `ion-footer`);
- `ionBreakpointDidChange`, `ionModalDidDismiss` (el modal que se cierra ya no cuenta) y `resize` la reubican;
- después de que la tarjeta se va (por tiempo, por `descartarAviso` o por otra tarjeta), esos eventos no hacen nada, y tras varias tarjetas seguidas hay un solo juego de escuchas activo;
- el SVG del ícono mide 22.

Las pruebas que ya hay siguen pasando.

**e2e nueva `e2e/aviso-en-modales.spec.ts`** a 390×844, con fallas reales de escritura: agrega en `e2e/helpers/` un ayudante genérico que hace fallar una vez la primera sentencia de `run` que contenga un texto dado (mismo patrón que `falla-guardado-cliente.ts`, sin tocar sus funciones). Para cada caso, espera la tarjeta con su título y detalle exactos, mide su rectángulo cuando ya terminó de entrar (280 px de ancho) y comprueba que no se cruza con el `ion-header` del modal ni con **Cancelar** ni con el botón principal, que queda dentro de la pantalla y centrada (±2 px) en el espacio (1):

- editar cliente a 0,65 y a 0,9 (`UPDATE clientes`);
- nuevo cliente a 0,65 (`INSERT INTO clientes`);
- aporte a 0,72 y a 0,95 (`INSERT INTO movimientos_dinero`);
- compra a 0,92 y a 1 (`INSERT INTO lotes_cajas`);
- editar cliente: la tarjeta sale a 0,65 y, con la tarjeta visible, `setCurrentBreakpoint(0.9)` la lleva al centro de la nueva zona, sin cruzarse con el encabezado ni con **Guardar**;
- resumen de venta (`INSERT INTO ventas`): cuando el modal se cierra, la tarjeta queda centrada en la pantalla (±2 px de 195, 422) y visible hasta que se va sola;
- las medidas compactas en la app real (ver C11), en una tarjeta de error y una de éxito.

Para cambiar la altura de la hoja usa `setCurrentBreakpoint` del `ion-modal` y espera con `expect.poll` a que la hoja quede quieta. Sin `waitForTimeout` ni retardos fijos.

**Pruebas que cambian:**

- `expediente-avisos.spec.ts`, paso C12: la tarjeta sobre el modal de editar cliente se comprueba centrada en el espacio (1), sin cruzarse con el encabezado, **Cancelar** ni **Guardar**. `verificarTarjetaCentradaYNoTactil` sigue exigiendo el centro de la pantalla donde no hay modal. Se quita el comentario "La tarjeta puede tapar parte de Cancelar (se corrige en la issue #35)".
- `b4b-2` (`provocarErrorAlGuardarClienteYMedir`) y `b4b-3` (paso 4): lo mismo; donde exigían 422 px con el modal del cliente abierto exigen el centro del espacio (1).
- `b4b-3`: los estilos esperados de la tarjeta de éxito y la de error pasan a los valores de C11. Todo lo demás que medían se mantiene, incluido que **Cancelar** se puede tocar.

## Criterios de aceptación

- C1: Sin modal abierto, la tarjeta de éxito y la de error siguen centradas en la pantalla (centro a ±2 px de 195, 422 a 390×844).
- C2: Con un modal de hoja abierto, la tarjeta de error queda centrada verticalmente (±2 px) en la zona libre del modal de arriba (del borde inferior de su `ion-header` al borde superior de su `[data-boton-principal]`), centrada en horizontal y de 280 px de ancho. La medida se toma con la tarjeta ya sin escala.
- C3: Con fallas reales de escritura, a 390×844, la tarjeta no se cruza con el `ion-header` del modal (ni con **Cancelar**) ni con su botón principal, y queda dentro de la pantalla, con el título y el detalle exactos: editar cliente a 0,65 y a 0,9 (`UPDATE clientes`), nuevo cliente a 0,65 (`INSERT INTO clientes`), aporte a 0,72 y a 0,95 (`INSERT INTO movimientos_dinero`), compra a 0,92 y a 1 (`INSERT INTO lotes_cajas`).
- C4: Resumen de venta con falla real (`INSERT INTO ventas`): cuando el modal se cierra, la tarjeta queda centrada en la pantalla (±2 px) y visible hasta que se va sola.
- C5: Cuando la tarjeta no cabe en la zona (unitarias con medidas simuladas), va al espacio (2) si cabe; si no, al (3), por debajo de la barra de estado; si no cabe en ninguno, se centra en el más alto. Mientras quepa en alguno, no se cruza con el encabezado ni con el botón principal. Valor límite exacto: un espacio igual al alto de la tarjeta la recibe; uno 1 px más bajo pasa al siguiente.
- C6: Mientras la tarjeta está visible, cambiar la altura de la hoja la vuelve a ubicar: en editar cliente, la tarjeta sale a 0,65 y, al pasar la hoja a 0,9 con `setCurrentBreakpoint`, queda centrada en la nueva zona sin cruzarse con el encabezado ni con **Guardar** (e2e). `ionModalDidDismiss` (sin contar el modal que se cierra) y `resize` también la reubican (unitarias).
- C7: Cuando la tarjeta se va (por tiempo, con `descartarAviso` o al reemplazarla por otra), se quitan sus escuchas: los eventos de C6 ya no hacen nada y no se acumulan escuchas al mostrar varias tarjetas seguidas (unitaria).
- C8: Con dos modales presentados cuenta el de mayor `z-index`, y un modal con `overlay-hidden` no cuenta (unitaria). Un modal sin `data-boton-principal` usa el borde superior de su `ion-footer` o el de la pantalla (unitaria). El abono se cubre con una unitaria con sus medidas.
- C9: Los 5 modales tienen exactamente un elemento con `data-boton-principal`, en `btn-guardar-cliente`, `btn-guardar-aporte`, `btn-guardar-compra`, `btn-aceptar-venta` y `btn-revisar-abono`; nada más cambia en sus plantillas.
  Cómo comprobarlo: `git diff` de los 5 archivos muestra solo esa línea en cada uno.
- C10: `expediente-avisos.spec.ts`, `b4b-2` y `b4b-3` dejan de aceptar que la tarjeta tape **Cancelar**: exigen que no se cruce con el encabezado ni con **Cancelar** ni con **Guardar**, y donde exigían el centro de la pantalla con el modal del cliente abierto exigen el centro de la zona. Siguen comprobando que **Cancelar** se puede tocar y todo lo demás que medían. `e2e/verificacion/b4c-1` y `b4c-2` pasan sin cambios.
- C11: Tarjeta compacta, medida en la app real a 390×844 en la de éxito y la de error: ícono de 44×44 px con borde de 2 px y `margin-bottom` de 10 px, SVG del ícono de 22 px, relleno de la tarjeta de 18 px, título de 16 px y peso 600, detalle de 14 px con `margin-top` de 4 px; anchos de 200 y 280 px y colores, borde y radio iguales a hoy. La de error con "No se pudo guardar el cliente" y "Ocurrió un error inesperado" mide 136 px de alto (±2 px). `b4b-3` comprueba los valores nuevos.
- C12: Las pruebas nuevas cumplen la regla 6 del proyecto: cada una ejercita lo que dice su título, los rechazos se acotan al error exacto, nada de `try/catch` ni `.catch(() => undefined)` que oculte un fallo, y sin `waitForTimeout` ni retardos fijos (la demora dentro de un `run` sustituido para simular una escritura lenta está permitida).
- C13: `npm run lint`, `npm run test:unit`, `npm run build` y `npx playwright test --workers=1` pasan, y las e2e tocadas pasan tres veces seguidas en paralelo: `npx playwright test e2e/aviso-en-modales.spec.ts e2e/expediente-avisos.spec.ts e2e/verificacion/b4b-2 e2e/verificacion/b4b-3 --repeat-each=3 --workers=2`.
- C14: Cuando falla la venta, el resumen de venta se cierra solo con `ROL_ERROR` y Vender recarga sus datos; su `canDismiss` admite `ROL_ERROR`, `ROL_GUARDADO` y `ROL_CANCELAR`, y rechaza el backdrop, el gesto y un rol vacío. `soloCierreExplicito` no cambia.
  Cómo comprobarlo: prueba unitaria del `canDismiss` en `vender.page.spec.ts` y la e2e de C4.

## Verificación antes de terminar (manda sobre `base.md`)

Corre y copia el resultado:

```
npm run lint
npm run test:unit
npm run build
npx playwright test --workers=1
npx playwright test e2e/aviso-en-modales.spec.ts e2e/expediente-avisos.spec.ts e2e/verificacion/b4b-2 e2e/verificacion/b4b-3 --repeat-each=3 --workers=2
```

Playwright levanta y cierra solo el servidor de desarrollo (`playwright.config.ts`); no dejes ninguno abierto.
