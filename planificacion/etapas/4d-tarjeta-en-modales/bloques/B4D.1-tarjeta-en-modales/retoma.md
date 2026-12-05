# Retoma del bloque B4D.1 (intento 5)

Este intento es para que el bloque **se verifique**. La implementación ya está terminada en el árbol, sin commit:

- Intento 1: se cortó por falta de memoria.
- Intento 2: el implementador terminó la tarea y pasó toda la verificación; el verificador se cortó por la cuota de Claude.
- Intento 3: el implementador agregó el arreglo del cierre del resumen de venta (C14) y ajustó la e2e de C4. Pasó toda la verificación: lint, unitarias, build y e2e. El verificador volvió a cortarse por la cuota de Claude.
- Intento 4: se cortó por falta de memoria mientras corrían las pruebas unitarias, que abren 11 procesos de unos 300 MB.

Así va el criterio C14 (agregado en el intento 3):

- C14: Cuando falla la venta, el resumen de venta se cierra solo con `ROL_ERROR` y Vender recarga sus datos; su `canDismiss` admite `ROL_ERROR`, `ROL_GUARDADO` y `ROL_CANCELAR`, y rechaza el backdrop, el gesto y un rol vacío. `soloCierreExplicito` no cambia.

Rutas permitidas además de las de la tarea: `src/app/ventas/ui/vender.page.ts` (solo el `canDismiss` del resumen de venta) y `src/app/ventas/ui/vender.page.spec.ts`. La issue #37 (`aria-disabled` en `ion-button`) queda fuera del bloque.

## Memoria (los dos agentes)

El equipo tiene poca memoria libre. Corre las pruebas unitarias **siempre** con
`npx ng test --no-watch --runner-config planificacion/herramientas/vitest-pocos-workers.mts`
(la misma configuración del proyecto, con 4 workers), nunca con `npm run test:unit` ni `ng test` a secas. Corre Playwright con `--workers=1` o `--workers=2`, un comando a la vez, y cierra todo servidor o navegador al terminar.

## Implementador

No cambies nada. Corre `npm run lint` y las pruebas unitarias (con el comando de arriba) para confirmar que el árbol sigue entero, y reporta el resultado en pocas líneas. Si algo falla, corrígelo y dilo. No corras Playwright: la verificación lo hace.

## Verificador

El verificador del intento 3 dejó una prueba a medias, que se movió fuera del repositorio: `planificacion/etapas/4d-tarjeta-en-modales/bloques/B4D.1-tarjeta-en-modales/logs-intento3/verificador-parcial.spec.ts.txt`. Puedes usarla como punto de partida o empezar de cero. Tus pruebas van en `e2e/verificacion/b4d-1/`. Corre los comandos de Playwright uno a la vez y no dejes servidores ni navegadores abiertos.
