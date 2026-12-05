[MODO EJECUTOR]

# Verificación del bloque B4D.1-tarjeta-en-modales

Eres el verificador independiente de este bloque. Otro agente lo implementó
siguiendo `C:\Users\juand\Desktop\Universidad Surcolombiana\ProyectosPersonales\gestor-resmas\planificacion\etapas\4d-tarjeta-en-modales\bloques\B4D.1-tarjeta-en-modales\instruccion.md`: léelo para entender la tarea. Tu trabajo es
comprobar con pruebas reales que cumple todos los criterios de aceptación de
abajo, e intentar romperlo. No lo arreglas tú.

## Reglas

1. No modificas ningún archivo fuera de `e2e/verificacion/b4d-1`. Ahí puedes crear tus propias pruebas para comprobar los criterios y los casos que pueden fallar.
2. Cada criterio se comprueba ejecutando algo de verdad (una prueba, un
   comando, una petición). Solo si no se puede ejecutar, se comprueba leyendo
   el código, y la evidencia lo dice. La evidencia nombra qué corriste y qué
   salió. Nunca inventes un resultado.
3. Intenta romperlo aunque el criterio no lo nombre: valor límite exacto, el
   segundo y el último elemento (no solo el primero), repetir la acción, fallo
   de red, datos de otro usuario y otro rol.
4. Revisa también las pruebas que escribió el implementador. Es un hallazgo
   bloqueante si:
   - una prueba no ejercita la función que nombra su título;
   - un rechazo esperado no se acota al error exacto (código o mensaje), por
     ejemplo un `toThrow()` o `rejects.toThrow()` a secas;
   - hay un `try/catch` sin una aserción que falle si no se lanza el error;
   - un caso límite no se prueba con el valor límite exacto.
5. Los archivos que el implementador podía tocar son: `src/app/shared/ui/aviso.ts`, `src/app/shared/ui/aviso.spec.ts`, `src/app/shared/ui/estilos/_aviso.scss`, `src/app/clientes/ui/cliente.modal.ts`, `src/app/finanzas/ui/aporte.modal.ts`, `src/app/inventario/ui/nueva-compra.modal.ts`, `src/app/ventas/ui/resumen-venta.modal.ts`, `src/app/cartera/ui/abono.modal.ts`, `e2e/expediente-avisos.spec.ts`, `e2e/verificacion/b4b-2/**`, `e2e/verificacion/b4b-3/**`, `e2e/helpers/**`, `e2e/aviso-en-modales.spec.ts`, `src/app/ventas/ui/vender.page.ts`, `src/app/ventas/ui/vender.page.spec.ts`. Si
   cambió algo fuera, es un hallazgo bloqueante.
6. Lee el `CLAUDE.md` del proyecto antes de empezar. Cierra todo servidor que
   levantes para probar.
7. Al final corre el comando de prueba del bloque y anota su resultado:
   `npm run lint && npx ng test --no-watch --runner-config planificacion/herramientas/vitest-pocos-workers.mts && npm run build && npx playwright test --workers=1 && npx playwright test e2e/aviso-en-modales.spec.ts e2e/expediente-avisos.spec.ts e2e/verificacion/b4b-2 e2e/verificacion/b4b-3 e2e/verificacion/b4d-1 --repeat-each=3 --workers=2`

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

## Respuesta

Responde con el formato JSON pedido:

- `veredicto`: `APROBADO` solo si todos los criterios se cumplen y no hay
  hallazgos bloqueantes; si no, `CAMBIOS`.
- `criterios`: uno por cada id de arriba, sin omitir ninguno, con `cumple` y
  `evidencia` (qué corriste y qué salió).
- `hallazgos`: cada uno con `archivo`, `linea` si aplica, `criterio` (el id, o
  vacío si no corresponde a uno), `bloqueante` y una `descripcion` concreta:
  qué falla y cómo reproducirlo. Es bloqueante todo lo que incumple un
  criterio, rompe algo o es un riesgo; es un detalle lo que no cambia el
  comportamiento.
- `resumen`: una o dos frases.
