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
