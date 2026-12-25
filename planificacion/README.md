# Planificación

Índice del trabajo por etapas. Para retomar en una sesión nueva, lee este archivo, el `PLAN.md` de la etapa en curso y el `REPORTE.md` de la última etapa cerrada. Las etapas 0 a 4B tienen su reporte en Engram (el `topic_key` de la tabla); desde la 4E va en `REPORTE.md`.

## Etapas

| # | Etapa | Requisitos que cubre | Estado | Plan | Reporte |
|---|-------|----------------------|--------|------|---------|
| 0 | Fundaciones | RNF-01, RNF-02, RNF-03, RNF-04; esquema con A1, A2, A5, A6 y las correcciones B | ✅ hecha (PR #3) | [PLAN](etapas/0-fundaciones/PLAN.md) | `etapas/0-fundaciones/reporte` |
| 1 | Motor contable (dominio puro, sin interfaz) | RN-03, RF-11, RF-16; reglas de RF-12, RF-13, RF-14, RF-17, RF-19 y RF-20; A1, A3, A4; pendientes de la revisión de la Etapa 0 | ✅ hecha (PR #5) | [PLAN](etapas/1-motor-contable/PLAN.md) | `etapas/1-motor-contable/reporte` |
| 2 | Inventario y aportes de capital | RN-01, RN-02, RF-01, RF-02, RF-03, RF-04; A2, A3; navegación con pestañas | ✅ hecha (PR #11) | [PLAN](etapas/2-inventario/PLAN.md) | `etapas/2-inventario/reporte` |
| 3 | Clientes y punto de venta | RF-05, RF-07, RF-08, RF-09, RF-10, RNF-05; A4 (aviso) | ✅ hecha (PR #15) | [PLAN](etapas/3-clientes-venta/PLAN.md) | `etapas/3-clientes-venta/reporte` |
| 3B | Rediseño visual | Mockups aprobados del canvas de diseño; `comun/diseno.md`; defecto del selector de clientes (Etapa 3, L16); R-13 y R-17 en compra y aporte | ✅ hecha (PR #21) | [PLAN](etapas/3b-rediseno-visual/PLAN.md) | `etapas/3b-rediseno-visual/reporte` |
| 4 | Cartera y expediente del cliente | RF-06, RF-11, RF-12, RF-13, RF-14, RF-15; confirmación del abono (R-15) | ✅ hecha (PR #23) | [PLAN](etapas/4-cartera-expediente/PLAN.md) | `etapas/4-cartera-expediente/reporte` |
| 4B | Ajustes visuales de la Etapa 4 | issues #24 a #28: botón deshabilitado gris, «Hoy» en el abono, avisos que no tapan, expediente sin acciones sin deuda, separación del segmento | ✅ hecha (PR #32) | [PLAN](etapas/4b-ajustes-visuales/PLAN.md) | `etapas/4b-ajustes-visuales/reporte` |
| 4C | Pruebas e2e estables | issue #33: esperas fijas y tarjeta de error armada a mano en las e2e | ✅ hecha (PR #36) | [PLAN](etapas/4c-pruebas-e2e-estables/PLAN.md) | — |
| 4D | Tarjeta de error en los modales | issue #35: la tarjeta no tapa el encabezado ni el botón principal de los modales; tarjeta compacta en toda la app | ✅ hecha (PR #38) | [PLAN](etapas/4d-tarjeta-en-modales/PLAN.md) | — |
| 4E | Guardado real en la verificación del B4B.1 | issue #34: estado guardando forzado a mano en la e2e del B4B.1; permisos por bloque de agy | ✅ hecha (PR #39, correcciones de la revisión en B4E.2) | [PLAN](etapas/4e-guardado-real-b4b1/PLAN.md) | [REPORTE](etapas/4e-guardado-real-b4b1/REPORTE.md) |
<<<<<<< HEAD
| 4F | Íconos del medio de pago | issue #30: Efectivo y Transferencia con su ícono y su color en toda la app | ✅ hecha (PR abierto) | [PLAN](etapas/4f-iconos-medio-pago/PLAN.md) | — |
| 4G | Estado deshabilitado para lectores de pantalla | issue #37: `aria-disabled` que no se actualiza en botones y campos | ✅ hecha (PR #43) | [PLAN](etapas/4g-aria-disabled/PLAN.md) | [REPORTE](etapas/4g-aria-disabled/REPORTE.md) |
=======
| 4F | Íconos del medio de pago | issue #30: Efectivo y Transferencia con su ícono y su color en toda la app | ✅ hecha (PR #41) | [PLAN](etapas/4f-iconos-medio-pago/PLAN.md) | [REPORTE](etapas/4f-iconos-medio-pago/REPORTE.md) |
>>>>>>> feat/30-iconos-medio-pago
| 5 | Finanzas: retiros, traspasos y dashboard | RN-04, RF-17, RF-18, RF-19, RF-20, RF-21; A5 (ganancia mensual) | pendiente | — | — |
| 6 | Respaldo, historial de ventas y anulaciones | RNF-06; A7 (una migración nueva); historial de ventas por número, cliente (incluido Mostrador) o fecha | pendiente | — | — |
| 7 | APK de release firmada | RNF-01 (entrega): clave de firma, nombre, ícono y versión de la app | pendiente | — | — |

El motor contable va antes que las pantallas porque las etapas 2 a 5 ya lo necesitan: las compras mueven bolsillos y los cobros reparten capital y ganancia.

**Ajustes de la revisión del plan (2026-11-16):**

- **Etapa 3B:** rehace las pantallas existentes (Finanzas provisional, Vender, Inventario y Clientes) según los mockups aprobados. Las etapas 4 y 5 diseñan lo que falta con el mismo sistema (`comun/diseno.md`). Si un mockup ignoró una regla, se corrige el mockup antes de implementarlo.
- **Reglas nuevas en el código:** R-13 (nada con fecha futura) y R-17 (aporte mayor a $0) de `comun/modelo-contable.md` todavía no se cumplen en la compra ni en el aporte. Se corrigen en la Etapa 3B, que rehace esas pantallas.
- **Etapa 6:** una venta no se edita. Se consulta por su número, se anula con confirmación (devuelve el stock y revierte el dinero) y se registra la venta correcta (A7, R-12).
- **Etapa 7:** el PR #12 ya agregó la plataforma Android y la APK de debug (`npm run apk`), y las pruebas en el dispositivo se hacen en cada etapa. Queda solo la APK de release firmada. El aviso de la Etapa 0 sobre el SDK y JDK 21 ya no aplica.

## Estructura

```
planificacion/
├── README.md                                 este índice
├── especificaci_n_y_dise_o_del_sistema.md    documento maestro (fuente de verdad)
├── planteamiento_requerimientos.md           planteamiento inicial
├── comun/
│   ├── base.md                               contexto que va al inicio de toda instrucción de agy
│   ├── modelo-contable.md                    reglas contables y esquema v1 corregidos (A1–A7, R-01–R-17)
│   └── diseno.md                             sistema de diseño de la interfaz (mockups aprobados)
└── etapas/
    └── <n>-<nombre>/
        ├── PLAN.md                           Specs, decisiones, bloques, verificación, commits, Por aprobar, Log
        ├── REPORTE.md                        reporte final de la etapa (desde la 4E)
        ├── revision/                         prototipos y evidencia
        ├── bloques/<id>-<nombre>/            tarea.md e instruccion.md de cada bloque delegado
        └── logs/                             salida de agy (no se versiona)
```

## Cómo trabajamos

Formato híbrido: una estructura de planificación por etapas propia más la trazabilidad de ODD (gentle-ai).

1. **Plan:** cada etapa tiene un `PLAN.md` con **Specs** (`S#` que citan textualmente los RF, RN o RNF y las decisiones), los bloques y un **Log** con los mensajes del usuario copiados tal cual. No se escribe código hasta que el plan está aprobado.
2. **Bloques:** cada bloque delegado lleva `tarea.md`, con sus `S#` y sus rutas permitidas, e `instruccion.md` = `comun/base.md` + `tarea.md`, en UTF-8 sin BOM.
3. **Lanzamiento de agy** (desde la Etapa 3, código: `gemini-4-hydrogen-medium`; pruebas y verificación: `gemini-4-hydrogen-high`; si Hydrogen se queda sin cuota, se vuelve a `gemini-3.8-flash-high` y `gemini-4-argon-medium`):

   ```
   agy -p "Lee el archivo planificacion/etapas/<etapa>/bloques/<id>/instruccion.md (UTF-8) y ejecuta al pie de la letra la instruccion completa que contiene. Ese archivo es tu unica tarea." --model "<modelo>" --dangerously-skip-permissions --output-format json *> planificacion/etapas/<etapa>/logs/<id>.log
   ```

4. **Revisión:** el coordinador compara `HEAD` antes y después, revisa el diff contra las rutas permitidas y hace commits atómicos (skill `work-unit-commits`).
   **PRs por etapa:** el plan va en su propio PR y **se integra apenas se aprueba**, antes de empezar a implementar. La rama de implementación sale siempre del `main` actual; los PRs nunca se encadenan. Todos los merges se hacen con rebase.
5. **Cierre:**
   - **todos los bloques quedan revisados** antes de abrir el PR: los que la evaluación de riesgo dejó pendientes de revisión se revisan juntos en ese momento;
   - el encargo de la verificación independiente incluye revisar la calidad de las pruebas (regla 6 de `comun/base.md`), además de los `S#`;
   - un hallazgo que no bloquea pero se corrige en menos de unas 20 líneas se arregla antes del PR; a "Pendientes para la Etapa N+1" solo pasa lo que necesita una decisión o mucho trabajo, con el motivo;
   - el reporte va en `etapas/<n>-<nombre>/REPORTE.md`, con el formato de la skill `planificacion-por-etapas` (paso 6): commits, bloques con sus correcciones y escalados, ajustes del coordinador, verificación con números, pendientes, "Escapes" y "Métricas del ciclo" (`ciclo.mjs --metricas`), y se enlaza en la tabla de etapas;
   - Engram es opcional y queda solo en el computador de quien cierra: no se corre `engram sync` ni se versiona `.engram/` (Juan ya no usa Engram, 2026-12-13).

`agy` tiene acceso de **solo lectura** a Engram; solo el coordinador escribe en él.

## Índice de bloques

Este índice cubre las etapas 0 y 1. Desde la Etapa 2, el estado de cada bloque está en la tabla **Bloques** del `PLAN.md` de su etapa.

| Etapa | Bloque | Estado |
|-------|--------|--------|
| 0 | B0.1 Configuración del proyecto (ola 1) | ✅ hecho (`agy`, intento 1) |
| 0 | B0.3 Tipos de dominio compartidos (ola 1) | ✅ hecho (`agy`, intento 1; 25 pruebas nuevas) |
| 0 | B0.2 Persistencia SQLite (ola 2) | ✅ hecho (`agy`, intento 2; el 1 se cortó por falta de memoria; 22 pruebas nuevas) |
| 0 | V0 Verificación independiente (ola 3) | ✅ hecho (`agy` Argon: S1–S12 cumplen, 0 bloqueantes) |
| 1 | B1.0 Ajustes de persistencia y error de negocio (ola 1) | ✅ hecho (`agy` Argon high, intento 1; revisión nativa aprobada) |
| 1 | B1.1 Reglas de cobro y cartera, y margen de venta (ola 2) | ✅ hecho (`agy` Flash high, intento 1) |
| 1 | B1.2 Libro de dinero y su repositorio (ola 2) | ✅ hecho (`agy` Flash high, intento 1) |
| 1 | V1 Verificación independiente (ola 3) | ✅ hecho (`agy` Argon high, intento 2: S1–S13 y E1–E8 cumplen, 0 bloqueantes) |
| 1 | P1 y P2 Cierre de pendientes (`escrituraAplicada`, `FACTURA_INVALIDA`) | ✅ hecho (`agy` Flash high, intento 1) |
| 1 | V2 Verificación de los pendientes | ✅ hecho (`agy` Argon medium: P1 y P2 cumplen, 0 bloqueantes) |
| 1 | P3 Calidad de las pruebas (regla 6) y regresiones de V2 | ✅ hecho (`agy` Flash high, intento 1; 156 pruebas) |
