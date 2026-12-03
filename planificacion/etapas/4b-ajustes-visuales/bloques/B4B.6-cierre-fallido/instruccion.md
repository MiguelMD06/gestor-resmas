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


# Retoma (intento 2)

El intento 1 de este bloque se cortó a mitad del turno del implementador porque el sistema se quedó sin memoria. **El trabajo hecho sigue en el árbol, sin verificar y posiblemente a medias**: hay cambios en `e2e/cierre-abono.spec.ts`, `e2e/vender.spec.ts`, `src/app/cartera/ui/abono.modal.ts` y su `.spec.ts`, `src/app/cartera/ui/resumen-abono.modal.ts` y su `.spec.ts`, `src/app/ventas/ui/resumen-venta.modal.ts` y su `.spec.ts`, y `src/verificacion/b4b-5/b4b-5.verificacion.spec.ts`.

Qué hacer:

1. Mira `git diff` de esos archivos y compáralo con la tarea de abajo, punto por punto. No descartes lo que ya está bien; no empieces de cero.
2. Completa lo que falte y corrige lo que esté a medias o no cumpla los criterios (C1–C10).
3. Corre los comandos de verificación y espera a que termine cada uno.

Para ahorrar memoria: corre los comandos de uno en uno, nunca dos a la vez, y las e2e siempre con `--workers=1`.


# Tarea B4B.6 — Avisos de "registrado" solo cuando falla el cierre (ronda 2 de la revisión del PR #32)

## Objetivo

En la ronda 1 se agregó, para cuando falla el cierre de un modal después de guardar dinero, una nota "Abono registrado" y un botón **Cerrar**. Juan encontró que la nota y el botón se pintan en **todo** abono normal mientras el resumen baja (rompe el cierre en un solo movimiento de la issue #26), y que el modal de abono restaurado no dice que el abono se guardó. Este bloque corrige eso y aplica el mismo patrón al resumen de venta.

## Specs (texto de Juan, ronda 2)

- **Q1** "el bloque `@if (guardado())` se pinta apenas `registrar` guarda, antes de que termine el `dismiss` de `aceptar()` […] en cualquier abono normal, mientras el resumen baja, aparecen la nota y el botón lima **Cerrar** encima de **Aceptar** en gris. Eso rompe el cierre en un solo movimiento de #26." Arreglo: "Agregar `readonly falloCierre = signal(false)` y activarlo solo en el `catch` del `dismiss` de `aceptar()`. Mostrar la nota y **Cerrar** con `@if (falloCierre())`, y usar `falloCierre()` en la guarda de `cerrarTrasGuardar()`. Ajustar la prueba R4 y el C4 de `b4b-5`, y agregar una que confirme que con el `dismiss` exitoso no aparece ninguno de los dos."
- **Q2** "cuando `restaurarModalVisible()` vuelve a mostrar el modal con `abonoRegistrado()` en `true` […] el formulario sigue editable con la deuda anterior y el botón de salida dice **Cancelar** […] no sabe si el abono quedó." Arreglo: "Con `abonoRegistrado()` en `true`, mostrar la nota \"Abono registrado\", como en el resumen. Cambiar el texto de `btn-cancelar-abono` a **Cerrar**. Deshabilitar los campos y selectores con `guardando() || abonoRegistrado()`. Cubrirlo en la prueba R3."
- **Q4** (aprobado por Miguel, L13): `resumen-venta.modal.ts:98` tiene el mismo `@if (guardado())`: "Venta registrada" aparece en toda venta normal mientras el resumen baja. Se corrige con el mismo patrón.

## Qué hacer

1. **Resumen del abono** (`src/app/cartera/ui/resumen-abono.modal.ts`):
   - `readonly falloCierre = signal(false)`.
   - En `aceptar()`, tras guardar: `const cerrado = await this.modalCtrl.dismiss({ guardado: true }, ROL_GUARDADO);` y si `cerrado === false` → `falloCierre.set(true)`; en el `catch` del `dismiss` → `falloCierre.set(true)`. (`dismiss` devuelve `Promise<boolean>` y resuelve `false` si `canDismiss` se niega, sin lanzar.)
   - La nota y **Cerrar** se muestran con `@if (falloCierre())`, no con `guardado()`. La nota lleva `role="status"`.
   - `cerrarTrasGuardar()`: `if (!this.falloCierre() || this.cerrando()) return;`; si el reintento resuelve `false` o rechaza, **Cerrar** queda habilitado (no reinicies `falloCierre`).
   - `guardado()` sigue en `[disabled]`/`aria-disabled` de **Aceptar** y **Volver a editar** y en las guardas de `aceptar()` y `volverAEditar()`.
2. **Resumen de venta** (`src/app/ventas/ui/resumen-venta.modal.ts`), mismo patrón: `falloCierre` activado solo si el `dismiss` con `ROL_GUARDADO` rechaza o resuelve `false`; la nota "Venta registrada" (`data-testid="mensaje-venta-registrada"`, `role="status"`) y un botón **Cerrar** (`data-testid="btn-cerrar-resumen-venta"`, `expand="block"`, `color="primary"`) solo con `@if (falloCierre())`; `cerrarTrasGuardar()` con guarda `cerrando` (signal activado antes del `await`, liberado en `finally`, `disabled` + `aria-disabled` + `aria-busy` mientras cierra) que reintenta `dismiss({ guardado: true }, ROL_GUARDADO)` sin volver a registrar. No cambies el camino de error (`ROL_ERROR`).
3. **Modal de abono** (`src/app/cartera/ui/abono.modal.ts`):
   - `readonly cerrando = signal(false)` y `readonly formularioBloqueado = computed(() => this.guardando() || this.abonoRegistrado())`.
   - Usa `formularioBloqueado()` en lugar de `guardando()` en `[disabled]`/`[attr.aria-disabled]` de: segmento de modo, `fieldset.grupo-facturas` (agrega su `aria-disabled`) y sus radios, `input-monto-pagar-todo`, el `app-campo-pesos` del monto (manteniendo la condición de factura), segmento de medio, `btn-fecha-abono` y la clase `campo-inactivo` del selector de fecha si depende de `guardando()`.
   - Al inicio de `onModoChange`, `seleccionarFactura`, `onMedioChange`, `abrirSelectorFecha` y `onFechaSeleccionada`: `if (this.formularioBloqueado()) return;`. En `alGuardar` cierra el selector de fecha (`selectorFechaAbierto.set(false)`).
   - Con `abonoRegistrado()` verdadero: el botón `btn-cancelar-abono` dice "Cerrar" (si no, "Cancelar"), y en el pie (`ion-footer.abono-footer`, encima de **Revisar abono**) se muestra `<ion-note color="success" class="ion-text-center" role="status" data-testid="mensaje-abono-registrado">Abono registrado</ion-note>`. Ajusta el estilo del pie para que la nota quede en columna sobre el botón.
   - `cancelar()`: guarda `cerrando` (corta si `guardando() || abriendoResumen() || cerrando()`, se activa antes del primer `await`, se libera en `finally`); `btn-cancelar-abono` deshabilitado con `guardando() || abriendoResumen() || cerrando()` y `aria-busy` con `cerrando()`. En la rama `abonoRegistrado()`, si `dismiss` rechaza **o resuelve `false`**, llama `restaurarModalVisible()`; si tuvo éxito, no restaures.
   - En `abrirResumen()`, si el `dismiss` del modal de abono resuelve `false`, trátalo igual que el rechazo (`restaurarModalVisible()`).
   - `canDismiss` del `ion-modal` (cerca de `:679`): rechaza `ROL_CANCELAR` cuando `abonoRegistrado()` es verdadero; `ROL_GUARDADO` sigue aceptado. No consultes `cerrando()` ahí (bloquearía el propio `dismiss` de `cancelar()`).
   - No cambies `[attr.aria-busy]` de `btn-revisar-abono`.
4. **Cierre en un solo movimiento** (`e2e/cierre-abono.spec.ts`): en los cierres normales ("A la deuda" y "Pagar todo") comprueba, en cada cuadro del muestreo (o con un `MutationObserver` instalado antes de tocar **Aceptar**), que nunca aparecen `mensaje-abono-registrado` ni `btn-cerrar-resumen-abono`. Agrega una e2e equivalente para la venta en Vender si `e2e/vender.spec.ts` ya tiene un flujo de venta completo: `mensaje-venta-registrada` y `btn-cerrar-resumen-venta` nunca aparecen.

## Pruebas que hay que escribir o ajustar

- `resumen-abono.modal.spec.ts`: la prueba R4 pasa a usar `falloCierre`; nuevas: con `dismiss` pendiente y con `dismiss` resuelto `true` no hay nota ni **Cerrar** y `cerrarTrasGuardar()` no llama `dismiss`; con `dismiss` resuelto `false` entra en `falloCierre`.
- `resumen-venta.modal.spec.ts`: lo mismo para la venta (nota y **Cerrar** solo con fallo; doble toque → un `dismiss`; reintento fallido deja **Cerrar** habilitado; `registrar` una vez). Ajusta las pruebas que hoy esperan la nota con un cierre normal.
- `abono.modal.spec.ts`: las pruebas R3 asertan además nota, texto "Cerrar" y controles bloqueados; nuevas: bloqueo en los tres modos (primera, segunda y última factura), manejadores sin efecto, doble `cancelar()` → un `dismiss`, `canDismiss` con `ROL_CANCELAR`/`ROL_GUARDADO`, `dismiss` resuelto `false` restaura, y sin abono registrado todo igual que antes (nota ausente, "Cancelar", campos habilitados).
- `src/verificacion/b4b-5/b4b-5.verificacion.spec.ts`: ajusta C3 y C4 al comportamiento nuevo.
- Verifica el texto exacto que ve el usuario, no solo `toHaveBeenCalled`.

## Rutas

**Permitidas:** `src/app/cartera/ui/resumen-abono.modal.ts` y `.spec.ts`; `src/app/cartera/ui/abono.modal.ts` y `.spec.ts`; `src/app/ventas/ui/resumen-venta.modal.ts` y `.spec.ts`; `src/verificacion/b4b-5/b4b-5.verificacion.spec.ts`; `src/verificacion/b4-2/b4-2.verificacion.spec.ts` y `src/verificacion/b4-3/b4-3.verificacion.spec.ts` (solo aserciones de la nota o del texto del botón); `e2e/cierre-abono.spec.ts`, `e2e/vender.spec.ts`, `e2e/expediente-avisos.spec.ts`, `e2e/estilos-compartidos.spec.ts`, `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts`, `e2e/verificacion/b4b-3/b4b-3.verificacion.spec.ts`, `e2e/verificacion/b4b-4/b4b-4.verificacion.spec.ts` (solo aserciones de la nota, de **Cerrar**/**Cancelar** o del cierre).

**Prohibidas:** todo lo demás, en especial `shared/ui/aviso.ts`, `ventas/ui/vender.page.ts`, `clientes/ui/expediente.page.ts`, el dominio, la aplicación, estilos globales, `package.json`, `src/verificacion/b4b-6/**` (carpeta del verificador) y `planificacion/**`. No corras `npm install`. No hagas commits.

## Comandos de verificación

`npm run lint`, `npm run test:unit`, `npm run build` y `npx playwright test --workers=1`. Espera a que termine cada uno antes de responder.


# Criterios de aceptación — B4B.6

**Antes de responder, espera a que termine cada comando** (pruebas, lint, build). No cierres el turno con comandos corriendo en segundo plano ni con un "esperando el resultado": la respuesta final debe traer el resultado de cada comando que citas como evidencia. Si un comando tarda, espera; el límite es de 60 minutos.

**Alcance de la verificación (pedido de Miguel):** revisa **solo los cambios de este bloque** (`git diff` sobre los archivos de la tarea) y lo que usa directamente esos cambios (quién abre estos modales y las pruebas que los cubren). No audites el resto de la aplicación ni propongas mejoras fuera de estos archivos; un hallazgo fuera de ese alcance va como detalle no bloqueante, solo si lo rompe este cambio.

Tus pruebas van en `src/verificacion/b4b-6/` (Vitest; se corren con `npm run test:unit`).

- C1: Resumen del abono: mientras `registrar` está en curso, mientras el `dismiss` de `aceptar()` está pendiente y cuando resuelve `true`, `falloCierre()` es falso y no existen `mensaje-abono-registrado` ni `btn-cerrar-resumen-abono`.
- C2: Resumen del abono: si el `dismiss` de `aceptar()` rechaza o resuelve `false`, `falloCierre()` pasa a verdadero y se ven la nota "Abono registrado" (`role="status"`) y **Cerrar** habilitado; **Aceptar** y **Volver a editar** siguen deshabilitados con `aria-disabled="true"`.
- C3: Resumen del abono: `cerrarTrasGuardar()` con `falloCierre()` falso no llama `dismiss`; con verdadero, dos toques con el primero en curso → un solo `dismiss({ guardado: true }, ROL_GUARDADO)`, con `aria-busy="true"` y `aria-disabled="true"` mientras cierra; si vuelve a fallar (rechazo o `false`), **Cerrar** queda habilitado; `registrar` se llamó una sola vez.
- C4: Modal de abono restaurado con `abonoRegistrado()` verdadero (por `dismiss` rechazado o `false` en `abrirResumen()`, por `onDidDismiss` del resumen rechazado tras `alGuardar()`, y por `dismiss` rechazado o `false` en `cancelar()`): se ve `mensaje-abono-registrado` ("Abono registrado", `role="status"`) y `btn-cancelar-abono` dice "Cerrar".
- C5: Con `abonoRegistrado()` verdadero quedan deshabilitados, con `aria-disabled="true"` donde aplique, en los tres modos: segmento de modo, grupo de facturas y sus radios (primera, segunda y última), monto, monto de "Pagar todo", segmento de medio, `btn-fecha-abono` y `btn-revisar-abono`; llamar a `onModoChange`, `seleccionarFactura`, `onMedioChange`, `abrirSelectorFecha` y `onFechaSeleccionada` no cambia el estado ni abre el selector; tras `alGuardar` el selector de fecha está cerrado.
- C6: Modal de abono: dos llamadas seguidas a `cancelar()` con `abonoRegistrado()` verdadero → un solo `dismiss({ guardado: true }, ROL_GUARDADO)`; `btn-cancelar-abono` deshabilitado y con `aria-busy="true"` mientras cierra; si el cierre tuvo éxito no se restaura la visibilidad. `canDismiss` del `ion-modal` devuelve falso con `ROL_CANCELAR` y `abonoRegistrado()` verdadero, y verdadero con `ROL_GUARDADO`.
- C7: Sin abono registrado (estado inicial, error al guardar, **Volver a editar**) el modal de abono no muestra la nota, el botón dice "Cancelar", los campos están habilitados y `canDismiss` acepta `ROL_CANCELAR` como antes.
- C8: Resumen de venta: en una venta normal (`dismiss` pendiente o resuelto `true`) no existen `mensaje-venta-registrada` ni `btn-cerrar-resumen-venta`; si el `dismiss` con `ROL_GUARDADO` rechaza o resuelve `false`, se ven "Venta registrada" (`role="status"`) y **Cerrar** habilitado; dos toques → un solo `dismiss`; reintento fallido deja **Cerrar** habilitado; la venta se registra una sola vez. El camino de error (`ROL_ERROR`) no cambia.
- C9: `e2e/cierre-abono.spec.ts`: en los cierres normales ("A la deuda" y "Pagar todo") nunca aparecen `mensaje-abono-registrado` ni `btn-cerrar-resumen-abono` en ningún cuadro, y el cierre sigue en un solo movimiento (las comprobaciones que ya tenía siguen pasando).
- C10: `npm run lint`, `npm run test:unit`, `npm run build` y `npx playwright test --workers=1` pasan; solo cambiaron archivos permitidos, y las pruebas existentes que cambiaron son las que asertaban la nota o el botón con el comportamiento viejo.
