## Revisión del PR #32 (ronda 2)

Hacen falta cambios antes de fusionar. La revisión se hizo sobre `b74b413`, y el CI pasó completo.

Los 12 puntos de la ronda 1 quedaron resueltos; el 11 y el 12, en la issue #33. Lo que sigue salió de revisar los arreglos. Los tres puntos son cortos.

### A corregir

1. **La nota "Abono registrado" y el botón Cerrar aparecen en todos los abonos.** En `src/app/cartera/ui/resumen-abono.modal.ts:106`, el bloque `@if (guardado())` se pinta apenas `registrar` guarda, antes de que termine el `dismiss` de `aceptar()` (`:421`).
   **Escenario:** en cualquier abono normal, mientras el resumen baja, aparecen la nota y el botón lima **Cerrar** encima de **Aceptar** en gris. Eso rompe el cierre en un solo movimiento de #26.
   **Arreglo:**
   - Agregar `readonly falloCierre = signal(false)` y activarlo solo en el `catch` del `dismiss` de `aceptar()`.
   - Mostrar la nota y **Cerrar** con `@if (falloCierre())`, y usar `falloCierre()` en la guarda de `cerrarTrasGuardar()`.
   - Ajustar la prueba R4 y el C4 de `b4b-5`, y agregar una que confirme que con el `dismiss` exitoso no aparece ninguno de los dos.

2. **El modal de abono restaurado no dice que el abono se guardó.** En `src/app/cartera/ui/abono.modal.ts`, cuando `restaurarModalVisible()` vuelve a mostrar el modal con `abonoRegistrado()` en `true` (`:742`, `:810` y `:817`), el formulario sigue editable con la deuda anterior y el botón de salida dice **Cancelar** (`:86`).
   **Escenario:** el resumen guarda y se cierra, pero falla el `dismiss` del modal de abono. El usuario vuelve a ver el mismo formulario, sin ninguna confirmación, y no sabe si el abono quedó. No se puede registrar dos veces, porque `puedeRevisar()` mira `abonoRegistrado()`, pero es el mismo problema del punto 2 de la ronda 1: no saber si se guardó.
   **Arreglo:**
   - Con `abonoRegistrado()` en `true`, mostrar la nota "Abono registrado", como en el resumen.
   - Cambiar el texto de `btn-cancelar-abono` a **Cerrar**.
   - Deshabilitar los campos y selectores con `guardando() || abonoRegistrado()`.
   - Cubrirlo en la prueba R3.

3. **Hashes de antes de reescribir los commits.** La tabla de resultado de `planificacion/etapas/4b-ajustes-visuales/PLAN.md:104-107` y la tabla "Bloques" de la descripción del PR citan `924e61d`, `0c499b1`, `3b8ab21` y `b104a2f`, que ya no están en la rama. Cambiarlos por `b60a69d`, `6cab7f2`, `89edc10` y `1573402`.

Cuando estén, avísame y reviso de nuevo esos puntos.

