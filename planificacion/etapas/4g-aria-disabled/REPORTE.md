# Reporte de la Etapa 4G — Estado deshabilitado para lectores de pantalla (issue #37)

**Rama:** `fix/37-aria-disabled` · **PR:** #43, encima del #41 (cierra la #37) · **Plan:** [PLAN.md](PLAN.md)

## Commits

| Commit | Qué |
|--------|-----|
| `decd63b` | `fix(ui): el estado deshabilitado de botones y campos se anuncia siempre como es (#37)` |
| `d0bd8ba` | `docs`: plan de la etapa |
| `0ff9c61` | `test(e2e): estado deshabilitado en los demás momentos de cada vista (#37)` |
| `b9d04db` | `docs: cierre de la Etapa 4G` |

## Bloques

Sin bloques delegados: el cambio era quitar un atributo y ajustar las unitarias que lo leían. La verificación sí fue independiente: aprobada, sin hallazgos que bloqueen.

## Verificación

- En local: lint, 685/685 unitarias y build.
- `e2e/estado-deshabilitado.spec.ts` falla al devolver el atributo a Guardar aporte, a Cancelar y al `ion-input` del campo de pesos, cada uno por separado.
- CI del PR #43 en verde sobre `b9d04db`: 685 unitarias y 78/78 e2e, incluidas las cuatro del verificador (`e2e/verificacion/b4g-1/`).

## Pendientes

- Revisión del PR #43 antes de integrarlo, después del #41.
- Sin e2e propia del atributo: los campos de nombre, celular, cajas, cantidad y el monto de Pagar todo.

## Escapes

Ninguno hasta ahora.

## Métricas del ciclo

No aplica: no hubo ciclo.
