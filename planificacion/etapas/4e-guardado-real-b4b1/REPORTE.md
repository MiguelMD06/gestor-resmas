# Reporte de la Etapa 4E — Guardado real en la verificación del B4B.1 (issue #34)

**Rama:** `fix/guardado-real-b4b1` · **PR:** #39 a `main` (cierra la #34) · **Plan:** [PLAN.md](PLAN.md)

## Commits

| Commit | Qué |
|--------|-----|
| `7b32408` | `docs: plan de la Etapa 4E (guardado real en la verificación del B4B.1, #34)` |
| `2e574b3` | `test(e2e): guardado real en la verificación del B4B.1 (#34)`: bloque B4E.1 |
| `277cae1` | `docs: cierre de la Etapa 4E` |
| `41eff6d` | `docs: revisión del PR #39 y bloque B4E.2` |
| `65c8814` | `test(e2e): doble toque real y retención de escritura compartida (revisión del PR #39)`: bloque B4E.2 |
| `c595cd1` | `docs: cierre del B4E.2` |

## Bloques

- **B4E.1 — Guardado real en la verificación del B4B.1** (2026-12-04). Par principal: Hydrogen `high` implementó y Sonnet `high` verificó.
  - Intento 1: `NO_CONVERGE` solo por C5. El criterio pedía que la prueba fallara al quitar `guardando() ||` del Cancelar del abono, pero `abriendoResumen()` ya lo deshabilita con el resumen abierto. El error estaba en el criterio, no en la prueba: se corrigió C5 y se relanzó con `retoma.md`.
  - Intento 2: aprobado sin correcciones (C1–C7).
  - Resultado: `b4b-1.verificacion.spec.ts` retiene la escritura real (`INSERT INTO ventas (` e `INSERT INTO abonos (`) con una promesa que la prueba libera y mide los botones mientras la app guarda, sin `disabled` ni `aria-busy` forzados.
- **B4E.2 — Correcciones de la revisión del PR #39** (2026-12-13). Par de respaldo, porque la semanal de Gemini estaba en 3,2 %, dentro de la reserva del 15 % para revisar PR: Sonnet `high` implementó y Opus `high` verificó. Aprobado en la ronda 0 (C1–C10).
  - Resultado: el doble toque es real (`dispatchEvent('click')`, y después de liberar espera el aviso "Venta registrada" antes de contar). Aceptar del abono se mide deshabilitado y con `aria-busy` mientras guarda. Las dos pruebas usan un solo ayudante, `e2e/helpers/retener-escritura.ts`, con la clave `window.__runOriginalJeep`. Además: locator `:not(.cloned-input)`, espera de "Abonos · 1" y el archivo renombrado a `b4e-1.verificacion.spec.ts`.
  - Mutaciones del verificador: la prueba falla al quitar `this.guardando() ||` de `aceptar()` del resumen de venta, y al quitar `[attr.aria-busy]` o `guardando() ||` de Aceptar del abono. `src/` quedó idéntico.
  - Pruebas del verificador: `e2e/verificacion/b4e-1/` (B4E.1) y `e2e/verificacion/b4e-2/` (B4E.2) se quedan en el repositorio.

## Ajustes del coordinador

- **B4E.1:** C5 corregido entre intentos (ver arriba).
- **B4E.2** (13 líneas, los `detalles` del verificador):
  - `ControlEscrituraSqlite` ya no se exporta (regla 9);
  - `liberar`, `obtenerIntentos` y `obtenerAplicadas` lanzan un error si el control no está en la página, en vez de `?.` y `?? 0` (regla 4);
  - el `fill` del abono de `b4e-1` usa `input:not(.cloned-input)` como `b4b-1`.
- **Criterio C7 de B4E.2:** el implementador no usa git (regla 2 de `comun/base.md`), así que el renombrado se pidió como "crear el nuevo y borrar el viejo", no con `git mv`.

## Verificación

- **B4E.1** (sobre `2e574b3`): `npm run lint` 0; `npm run test:unit` 618/618; `npm run build` 0; `npx playwright test --workers=1` 47/47.
- **B4E.2** (sobre el resultado del bloque, con los ajustes): `npm run lint` 0; `npm run test:unit` 618/618; `npm run build` 0; `npx playwright test --workers=1` 49/49. La prueba final del ciclo también corrió `b4b-1`, `b4e-1` y `b4e-2` con `--repeat-each=3 --workers=2`.
- **CI del PR #39:** `verify` pasó en la versión que revisó Juan; el CI de la versión con B4E.2 corre con el push del 2026-12-13.

## Permisos por bloque de agy

B4E.1 probó `agy --settings` con una lista propia (`agy-permisos.json`): 4 turnos de agy y **0 negaciones**. Un control aparte confirmó que la lista del bloque reemplaza a la global (`node --version` se negó). La skill `ciclo-verificado` ya incluye el campo `permisosAgy`. B4E.2 lleva su lista con la cola segura `( [\w ./:=,+'*-]*)?`, pero no la usó, porque corrió con el respaldo.

## Pendientes

- Que Juan vuelva a revisar y fusione el PR #39 (se le pidió en un comentario el 2026-12-13).
- `planificacion/README.md` choca con el #38 y con el #40; lo resuelve el PR que se fusione después.
- La carpeta `bloques/B4E.2-revision-pr39/mutaciones/` (copias de `src/` del verificador) quedó sin versionar; se puede borrar.

## Cambios en la forma de trabajar

- Desde esta etapa el reporte va en `REPORTE.md` y no en Engram, que queda solo en el computador de quien cierra, sin `engram sync` (PR #40).
- Las skills `planificacion-por-etapas` y `ciclo-verificado` se cargan **antes** de escribir los criterios del plan.

## Escapes

| Quién lo encontró | Bloque | Qué falló | Tipo | Regla que lo cubre |
|-------------------|--------|-----------|------|--------------------|
| Juan, revisión del PR #39 | B4E.1 | El doble toque de la prueba del verificador usaba `click({ force: true })` sobre un botón con `pointer-events: none`, con un `.catch` que se tragaba el error: no llegaba a `aceptar()` y la prueba pasaba sin probar nada | Prueba que no ejercita lo que nombra su título; error tragado | Regla 6 de `comun/base.md` ("nada de `try/catch`", "cada prueba llama a la función que nombra") y regla 6 del `CLAUDE.md` del proyecto (doble envío) |
| Juan, revisión del PR #39 | B4E.1 | El abono solo medía Cancelar, que ya deshabilita `abriendoResumen()`: si `guardando()` dejaba de activarse, las pruebas seguían pasando | Aserción que no distingue la causa | Criterio de mutación de `ciclo-verificado` (sección 1): faltó una mutación sobre `guardando()` en el abono |

Los dos son del mismo tipo: pruebas que pasan aunque falte lo que dicen probar. En B4E.2 los cubren mutaciones explícitas en los criterios (C1 y C2).

## Métricas del ciclo

| Bloque | Estado | Implementó | Rondas | Intentos | Entrada | Caché | Salida | USD | Duración |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B4E.1-guardado-real | APROBADO | gemini-4-hydrogen-high | 0 (2 antes) | 2 | 900 k | 12,4 M | 120 k | 1,79 | 53 min |
| B4E.2-revision-pr39 | APROBADO | sonnet@high | 0 | 1 | 130 k | 1,3 M | 25 k | 1,46 | 17 min |

- Bloques: 2, los dos aprobados (B4E.2 en la ronda 0; B4E.1 en la ronda 0 tras relanzar). Escalados: 0 al cierre (B4E.1 escaló `NO_CONVERGE` en el intento 1).
- Total: 1,0 M de tokens de entrada, 13,8 M de caché, 145 k de salida; 3,24 USD; 70 min.

| Modelo | Turnos | Entrada | Caché | Salida | USD |
| --- | --- | --- | --- | --- | --- |
| agy:gemini-4-hydrogen-high | 4 | 672 k | 6,8 M | 88 k | — |
| claude:opus | 1 | 71 k | 978 k | 17 k | 1,10 |
| claude:sonnet | 5 | 287 k | 6,0 M | 40 k | 2,15 |

**Por PR:**

| PR | Ronda | Revisor | Resultado | Gasto |
|----|-------|---------|-----------|-------|
| #39 | 1 (2026-12-05) | Juan | `CHANGES_REQUESTED`: 1 bloqueante y 5 detalles, todos corregidos en B4E.2 | — |
| #39 | 2 | Juan | pendiente | — |
