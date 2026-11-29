# Retoma del B4B.1 (intento 6)

- **Intentos 1 a 5:** se cortaron antes de tener un veredicto. En el intento 3 el verificador pidió cambios (los estilos sin tocar, faltaban los dos `aria-busy` y `e2e/estilos-compartidos.spec.ts`, y Prettier fallaba en `cliente.modal.spec.ts`) y el implementador los hizo en la ronda 1; en el intento 4 retocó `cliente.modal.spec.ts` y `_botones.scss` (el comentario ya está en español); en el intento 5 el verificador agregó `e2e/verificacion/b4b-1/b4b-1.adversarial.spec.ts`. **Nada de lo que hay está verificado.**

**Estado del árbol (sin commit), hecho en la ronda 1 del intento 3:**

- `src/app/shared/ui/estilos/_botones.scss`: reglas para `.button-disabled:not([aria-busy='true'])` (gris en el primario; borde y texto grises en el de borde) y para `.button-disabled[aria-busy='true']` (opacidad 0,6).
- `src/app/shared/ui/estilos/_segmento.scss`: `--background-checked: transparent` y el indicador (`::part(indicator)` y `::part(indicator-background)`) a `height: 100%`.
- `cliente.modal.ts` y `abono.modal.ts`: el `[attr.aria-busy]` de **Guardar** y de **Revisar abono**.
- `cliente.modal.spec.ts` y `abono.modal.spec.ts`: las pruebas de C5 y C6.
- `e2e/estilos-compartidos.spec.ts` (nuevo).

**Qué te toca:** revisar esos archivos contra la tarea y los criterios de abajo, corregir solo lo que no cumpla y correr los comandos de verificación. Comprueba en particular:

- que la opacidad efectiva (host por `::part(native)`) sea 1 en el gris y 0,6 en el guardando, y que el botón con borde deshabilitado tenga borde `rgb(58, 61, 68)` y texto `rgb(107, 111, 120)` (en la ronda 0 se midió 0,5 con los estilos de Ionic);
- que en los diez segmentos no quede ninguna barra de 2 px y que el gris del activo quede a 4 px (±1) del contenedor en los cuatro lados, también después de cambiar de opción;
- que en `cliente.modal.spec.ts` ningún `mockRejectedValueOnce` quede anulado por un `mockReset()` posterior (lo marcó el verificador);
- que `npm run lint` pase (Prettier) y que el comentario de `_botones.scss` esté en español, como el resto del proyecto;
- la comprobación del C11: quita temporalmente las reglas nuevas de `_botones.scss` y `_segmento.scss`, corre `npx playwright test e2e/estilos-compartidos.spec.ts --workers=1`, confirma que falla y **devuelve los archivos a como estaban antes de seguir**.

No toques `e2e/verificacion/b4b-1/` (es del verificador).
