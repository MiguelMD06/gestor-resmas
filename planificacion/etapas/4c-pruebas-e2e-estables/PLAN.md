# Etapa 4C — Pruebas e2e estables (issue #33)

**Estado:** aprobado (L2), en curso · **Rama:** `fix/pruebas-e2e-estables` (sale de `main` en `5ffc8a6`) · **Entrega:** un PR a `main` · **Pruebas:** Playwright (`e2e/`)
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

## Bloques

| ID | Bloque | Rutas | Implementador · verificador | Ola |
|----|--------|-------|-----------------------------|-----|
| B4C.1 | Esperas estables y tarjeta de error real (#33) | los 7 archivos de "Qué hay hoy" y `e2e/helpers/**` | ciclo (D4) | 1 |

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

## Aprobado

Aprobado por Juan el 2026-12-03 (L2).

1. ✅ **P1:** D1 a D4: un bloque con el ciclo, la tarjeta de error real con la edición del cliente que falla y las 9 esperas de 2000 ms incluidas.
2. ✅ **P2:** D5, el `disabled` forzado del resumen de venta, queda fuera: issue #34.

## Log

- **L1** (2026-12-03): "limpia las ramas que ya no se usan y la issue #30 se van a usar los iconos en toda la app, la issue #33 se demora en resolver? sino se demora comencemos a hacerla" [Ramas `feat/etapa-3b-rediseno-visual` y `feat/etapa-4-cartera` borradas (sin commits fuera de `main`); la remota de la 4B ya no existía. Decisión de la #30 comentada en la issue. La #33 solo toca pruebas: se planea como Etapa 4C.]
- **L2** (2026-12-03): "apruebo" [P1 y P2 aprobados. Issue #34 abierta para D5. Se lanza B4C.1.]
