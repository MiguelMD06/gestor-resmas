# Etapa 4C — Pruebas e2e estables (issue #33)

**Estado:** ✅ hecha (B4C.1 y B4C.2), PR #36 fusionado con rebase (`a3891bf`) · **Rama:** `fix/pruebas-e2e-estables` (sale de `main` en `5ffc8a6`) · **Entrega:** un PR a `main` · **Pruebas:** Playwright (`e2e/`)
**Objetivo:** quitar las esperas fijas de las pruebas e2e y hacer que la tarjeta de error que se mide la cree la app, como pide la issue #33 (puntos 11 y 12 de la revisión del PR #32).

## Qué hay hoy

- **`main` en `5ffc8a6`**, con la Etapa 4B integrada (PR #32). No hay PRs abiertos. Issues abiertas: #30 (íconos del medio de pago en toda la app, decidida el 2026-12-03) y #33.
- **22 esperas fijas** (`page.waitForTimeout`) en 7 archivos:
  - **13 cortas antes de medir** (las de la issue): `e2e/estilos-compartidos.spec.ts:68` (450 ms, dentro de `verificarSegmento`); `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts:199` (50), `:262` (100), `:357`, `:411` y `:441` (450); `e2e/verificacion/b4b-1/b4b-1.adversarial.spec.ts:99, 102, 140, 143, 160, 189 y 214` (450). Esperan a que termine la animación del indicador del `ion-segment` o el cambio de estilo de un botón; con el CI cargado pueden medir un cuadro intermedio.
  - **9 de 2000 ms antes de comprobar que la tarjeta de éxito se fue** (no están en la issue, mismo defecto): `e2e/cierre-abono.spec.ts:324, 345 y 363`; `e2e/expediente-avisos.spec.ts:219`; `e2e/verificacion/b4b-3/b4b-3.verificacion.spec.ts:399`; `e2e/verificacion/b4b-4/b4b-4.verificacion.spec.ts:407, 426, 444 y 458`. No fallan, pero esperan siempre 2 s y, como `toHaveCount(0)` reintenta 5 s más, en realidad aceptan hasta 7 s.
- **Dos tarjetas de error armadas a mano:** `e2e/expediente-avisos.spec.ts:89-122` (`inyectarTarjetaError`, usada en `:268`) y `e2e/verificacion/b4b-3/b4b-3.verificacion.spec.ts:252-320` crean la tarjeta con `document.createElement` sobre el modal de abono abierto, con el texto de `ABONO_ANTERIOR_A_FACTURA`. Si `src/app/shared/ui/aviso.ts` cambia sus clases o su rol, esas pruebas siguen pasando.
- **Ese error no se puede provocar desde la interfaz:** `abono.modal.ts:630` (`errorFecha`) deshabilita **Revisar** con una fecha anterior a la factura, y en el abono la falla al guardar se muestra dentro del resumen (`resumen-abono.modal.ts:431`, `errorGuardar`), no como tarjeta. La única tarjeta de error del modal de abono es la de `abrirResumen` (`abono.modal.ts:866`), que solo sale si falla `modalCtrl.create`.
- **Hay una falla real que sí muestra la tarjeta con un modal abierto en el expediente:** editar el cliente (`btn-editar-cliente`, `expediente.page.ts:73`) y guardar con la escritura fallando. `cliente.modal.ts:306` muestra `mostrarAviso` con `TITULOS_ERROR.guardarCliente` ("No se pudo guardar el cliente") y `MENSAJE_ERROR_GENERICO` ("Ocurrió un error inesperado"). La escritura es `UPDATE clientes` (`cliente.repository.ts:74`) y pasa por `run` del elemento `jeep-sqlite`. Las e2e ya provocan fallas así: `e2e/etapa-3.acceptance.spec.ts:374-390` (demora `INSERT INTO ventas`) y E18 (`:427`, falla una vez `query`).

## Decisiones

| # | Decisión | Por qué |
|---|----------|---------|
| D1 | **Las esperas antes de medir se cambian por `expect.poll`** hasta que la medición se estabilice (dos lecturas seguidas iguales, o el indicador sobre el botón marcado) o el estilo tenga el valor esperado. Un ayudante compartido en `e2e/helpers/`. | Es el arreglo de la issue. Un ayudante evita repetir la espera en tres archivos. |
| D2 | **Las 9 esperas de 2000 ms también se quitan:** `expect(tarjeta).toHaveCount(0, { timeout: 2000 })`. | Mismo defecto y menos de 20 líneas (regla "lo barato se arregla en la misma entrega"). Además la prueba queda más estricta: la tarjeta de éxito dura 1200 + 200 ms (`aviso.ts:12-14`) y la prueba dice "desaparece en 2 s". |
| D3 | **La tarjeta de error la crea la app con una falla real:** sustituir `run` del elemento `jeep-sqlite` para que rechace una vez `UPDATE clientes` mientras se edita el cliente desde el expediente. Las mediciones de C12 (centrada, 280 px, no tapa los botones del modal, el detalle cabe, estilos de B4B.3) se hacen sobre esa tarjeta, con los botones del modal del cliente. | El error de fecha del abono no se puede provocar (ver "Qué hay hoy"), y forzar `modalCtrl.create` dependería de detalles internos de Ionic. La falla de escritura usa un patrón que ya existe en las e2e y además cubre el reintento (regla 5). |
| D4 | **Un bloque, `B4C.1`, con el ciclo verificado.** Par principal `gemini-4-hydrogen-high` · Sonnet `high`; respaldo Sonnet `high` · Opus `high`. Hoy no hay presupuesto de Gemini, así que el script usará el respaldo. | Solo pruebas, sin riesgo en datos; necesita criterio (el escenario de D3), así que no es mecánico. |
| D5 | **Fuera de alcance:** `b4b-1.verificacion.spec.ts:254-275` también fuerza a mano `disabled` en los botones del resumen de venta para medir el estado "guardando". | No está en la issue. Registrado en la issue #34. |
| D6 | **La tarjeta real puede tapar parte de Cancelar** del modal de editar cliente (hoja a 0,65: tarjeta 323–521 px, Cancelar 314–346 px). Las pruebas comprueban que Cancelar se puede tocar con la tarjeta visible y que Guardar no queda tapado; la posición se corrige después (issue #35). **`b4b-2.verificacion.spec.ts` entra al bloque:** su `inyectarToastErrorYVerificarSinCruce` también armaba la tarjeta, sin ícono y por eso más baja que la real, y ocultaba lo mismo. | Lo encontró el intento 1 de B4C.1 al medir la tarjeta real; decisión de Juan (L3). La tarjeta no recibe toques (D9 de la 4B), así que el problema es solo visual. |

## Bloques

| ID | Bloque | Rutas | Implementador · verificador | Ola |
|----|--------|-------|-----------------------------|-----|
| B4C.1 | Esperas estables y tarjeta de error real (#33) | los 7 archivos de "Qué hay hoy", `e2e/verificacion/b4b-2/b4b-2.verificacion.spec.ts` (D6) y `e2e/helpers/**` | ciclo (D4) | 1 |
| B4C.2 | Correcciones de la revisión del PR #36 (ver "Revisión del PR #36") | `e2e/verificacion/b4c-1/b4c-1.verificacion.spec.ts` y `e2e/helpers/falla-guardado-cliente.ts` | ciclo, par de respaldo (sin presupuesto de Gemini) | 2 |

## Verificación

Criterios de aceptación de B4C.1 (los mismos de `bloques/B4C.1-esperas-y-aviso-real/criterios.md`):

- C1: no queda ningún `waitForTimeout` en `e2e/` ni otro retardo fijo en su lugar (`setTimeout` dentro de `evaluate`, `page.clock`, bucles con espera fija).
- C2: tras cambiar la opción de un `ion-segment`, las pruebas esperan con `expect.poll` a que el indicador quede quieto antes de medir; cubre las 11 esperas de 450 ms (incluida `verificarSegmento` de `estilos-compartidos.spec.ts`).
- C3: las esperas de 50 y 100 ms de `b4b-1.verificacion.spec.ts:199` y `:262` se cambian por `expect.poll` sobre el estilo calculado que se va a medir, hasta que tenga el valor esperado.
- C4: las 9 esperas de 2000 ms se cambian por `expect(tarjeta).toHaveCount(0, { timeout: 2000 })`, después de comprobar que la tarjeta apareció.
- C5: en `expediente-avisos.spec.ts` (C12) y en `b4b-3.verificacion.spec.ts`, la tarjeta de error la crea la app con la falla de D3; ninguna prueba arma la tarjeta con `document.createElement` y `inyectarTarjetaError` desaparece.
- C6: sobre la tarjeta real se mantienen las mediciones: título "No se pudo guardar el cliente" y detalle "Ocurrió un error inesperado" exactos, `role="alert"`, 280 px y centrada, sin tapar **Cancelar** ni **Guardar** del modal del cliente, el detalle cabe y los estilos de `b4b-3` (fondo, borde, radio, ícono, tipografía) iguales.
- C7: reintento: tras la falla, el modal del cliente sigue abierto con lo escrito y **Guardar** habilitado; al guardar de nuevo se aplica una sola vez (el expediente muestra el nombre nuevo y la base tiene un solo cliente con ese nombre); la falla se produce una sola vez.
- C8: no cambia nada fuera de las rutas del bloque; cada prueba sigue comprobando lo mismo, salvo el escenario de C5, cuyo título y comentarios lo describen.
- C9: `npm run lint` y `npx playwright test --workers=1` pasan, y las pruebas tocadas pasan tres veces seguidas en paralelo (`--repeat-each=3 --workers=2`).

### Verificación del coordinador

- Leer `resultado.json` y el diff de los 7 archivos y el ayudante: que ninguna espera se haya disfrazado (C1), que `expect.poll` compare contra algo que falle si el indicador queda mal, y que la tarjeta medida sea la de `aviso.ts`.
- Correr lint y las e2e completas sobre el resultado (Haiku).

## Commits

1. `docs: plan de la Etapa 4C (pruebas e2e estables, #33)`: este plan, la carpeta del bloque y la fila del README.
2. `test(e2e): esperas estables y tarjeta de error real (#33)`: el bloque B4C.1.
3. `docs: cierre de la Etapa 4C`: resultado del ciclo y fila del README.

El PR cierra la #33 (`Closes #33`).

## Resultado

| Bloque | Commit | Ciclo | Qué quedó |
|--------|--------|-------|-----------|
| B4C.1 | `16c61d7` | intento 1: Sonnet `high` implementó (16 min, 1,55 USD); el verificador Opus `high` se cortó por el límite de uso de Claude (`SIN_CUOTA`, 1,29 USD). Intento 2 con `retoma.md` y D6: aprobado, 0 correcciones (C1–C9), Sonnet 0,74 USD y Opus 2,07 USD. Par de respaldo (sin presupuesto de Gemini) | Sin `waitForTimeout` en `e2e/`: ayudante `e2e/helpers/segmento.ts` (`esperarIndicadorQuieto`) y `expect.poll` sobre el estilo; la tarjeta de éxito con `toHaveCount(0, { timeout: 2000 })`. La tarjeta de error de `expediente-avisos`, `b4b-2` y `b4b-3` sale de una falla real de `UPDATE clientes` (`e2e/helpers/falla-guardado-cliente.ts`), con reintento de un solo guardado y **Cancelar** tocable con la tarjeta visible (D6). Pruebas del verificador en `e2e/verificacion/b4c-1/` (5 pruebas, se quedan en el repositorio) |

- **Prueba final del ciclo:** `npm run lint`, `npx playwright test --workers=1` y las pruebas tocadas con `--repeat-each=3 --workers=2`, con código 0.
- **Lint y pruebas sobre `16c61d7`:** lint y todas las e2e en la prueba final del ciclo; `npm run test:unit` (618/618) y `npm run build` en verde.
- **Revisión del coordinador:** ayudantes, las tres pruebas de la tarjeta y las esperas de `b4b-1` leídas en el diff. C6b no lo contó el script (solo lee ids numéricos); lo revisó el verificador y el coordinador en el código.
- **Detalles aceptados (no bloquean):** (1) las mediciones de la tarjeta de error deben terminar en los 3 s que dura; hoy tardan mucho menos y el CI reintenta dos veces. (2) El detalle medido es "Ocurrió un error inesperado", más corto que el texto de la tarjeta armada a mano, así que "el detalle cabe" ya no prueba un texto de varias líneas.
- **Issues abiertas en la etapa:** #34 (D5) y #35 (D6).

## Revisión del PR #36

- Los hashes de esta sección son los de la rama; tras el rebase quedaron así en `main`: `99fe582` → `16c61d7` y `52ff8dd` → `0c18042`.
- **Coordinador:** diff de `e2e/` leído completo (`99fe582`), sin bloqueantes.
- **Revisor de otro modelo, ronda 1** (encargo acotado sobre `99fe582`, sin correr pruebas porque el CI pasó; 878 s, semanal de Gemini 34,9 % → 27,9 %, 5 h 100 % → 74 %): **CAMBIOS NECESARIOS**. Los cuatro hallazgos se reprodujeron en el código; ninguno se descartó:
  1. **Bloqueante:** el doble toque de C7 (`b4c-1.verificacion.spec.ts:139-140`) usa `click({ force: true, noWaitAfter: true }).catch(() => undefined)`. Sin `actionTimeout` en `playwright.config.ts`, si el modal sale del DOM antes del segundo clic, este espera hasta los 60 s de la prueba; el `.catch` oculta errores, y el segundo clic suele llegar con el guardado ya terminado, así que no ejercita la guarda `guardando`.
  2. **Detalle:** `verificarTocableConTarjetaVisible` (`falla-guardado-cliente.ts:76-78`) da la tarjeta por visible solo por su ancho, aunque tenga opacidad 0 o esté saliendo.
  3. **Detalle:** la prueba C2 del ayudante del segmento (`b4c-1.verificacion.spec.ts:107-109`) acepta cualquier fallo del ayudante, no la causa que nombra su título.
  4. **Detalle:** `fallarProximoGuardadoDeCliente` (`falla-guardado-cliente.ts:22-38`) encadena envoltorios si se llama dos veces en la misma página.
- Los cuatro se corrigen en el bloque B4C.2 (menos de 20 líneas cada uno).
- **B4C.2:** aprobado, 0 correcciones (C1–C7). Par de respaldo: Sonnet `high` implementó (8 min, 0,67 USD) y Opus `high` verificó (9 min, 1,60 USD). Los dos toques de C7 van en el mismo turno del navegador (con la escritura demorada, el segundo toque llega antes de que empiece el único `UPDATE clientes`); `verificarTocableConTarjetaVisible` exige también `visibility`, `opacity` y que la tarjeta no esté saliendo; la prueba del ayudante del segmento exige la causa exacta en la línea `Received:`; el `run` original se guarda una sola vez por página. Las 4 pruebas del verificador quedan en `e2e/verificacion/b4c-2/`. Prueba final del ciclo: lint, las 45 e2e con `--workers=1` y las que usan los ayudantes con `--repeat-each=3 --workers=2`, código 0.
- **Detalle aceptado:** el `run` original queda atado al elemento `jeep-sqlite` de la primera llamada; si la app reemplazara ese elemento sin recargar, el ayudante usaría el viejo. Hoy el elemento vive lo mismo que la página.
- **Revisor de otro modelo, ronda 2** (solo los cuatro puntos, sobre `52ff8dd`; 378 s, semanal de Gemini 28,4 % → 25,3 %, 5 h 74 % → 64 %): **APROBADO**, sin bloqueantes ni detalles. El CI pasó sobre `d4c13de` y el PR se fusionó con rebase el 2026-12-04 (`a3891bf`); la issue #33 se cerró.

## Aprobado

Aprobado por Juan el 2026-12-03 (L2).

1. ✅ **P1:** D1 a D4: un bloque con el ciclo, la tarjeta de error real con la edición del cliente que falla y las 9 esperas de 2000 ms incluidas.
2. ✅ **P2:** D5, el `disabled` forzado del resumen de venta, queda fuera: issue #34.

## Log

- **L1** (2026-12-03): "limpia las ramas que ya no se usan y la issue #30 se van a usar los iconos en toda la app, la issue #33 se demora en resolver? sino se demora comencemos a hacerla" [Ramas `feat/etapa-3b-rediseno-visual` y `feat/etapa-4-cartera` borradas (sin commits fuera de `main`); la remota de la 4B ya no existía. Decisión de la #30 comentada en la issue. La #33 solo toca pruebas: se planea como Etapa 4C.]
- **L2** (2026-12-03): "apruebo" [P1 y P2 aprobados. Issue #34 abierta para D5. Se lanza B4C.1.]
- **L3** (2026-12-03): [B4C.1, intento 1: Sonnet implementó (16 min); el verificador Opus se cortó por el límite de uso de Claude (`SIN_CUOTA`). El implementador reportó que la tarjeta real tapa parte de Cancelar en el modal del cliente y que `b4b-2` también arma la tarjeta.] Juan eligió: "Aceptar y abrir issue (Recomendado)" [D6; issue #35; criterios C5, C6 y C6b ajustados; intento 2 con `retoma.md`.]
- **L4** (2026-12-04): "Ahora que ya terminó la issue 33 vamos con la 35" [El PR #36 seguía abierto, sin revisión. Juan eligió: "Revisar y fusionar #36 (Recomendado)". Revisión: ver "Revisión del PR #36"; se lanza B4C.2.]
- **L5** (2026-12-04): "Avísale a Miguel que estamos revisando el pr 36 ya qué él se demoró en revisarlo" [Aviso enviado por WhatsApp; la revisión del #36 le había quedado asignada.]
