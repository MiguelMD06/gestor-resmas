# Retoma del B4B.2 (intento 2)

El intento 1 hizo la ronda 0 completa y el verificador pidió cambios (abajo, "Hallazgos de la verificación"). El ciclo se detuvo al empezar la ronda 1 porque uno de los hallazgos estaba en un archivo que no era de este bloque; ya está permitido.

**Estado del árbol (sin commit), hecho en la ronda 0:** todo lo de la tarea, en las rutas permitidas: `shared/ui/aviso.ts` y su prueba, el `id` de la barra en `tabs.page.ts`, `formatearFechaHoraRelativa` y su prueba, el expediente sin botones sin deuda, los diez avisos con `mostrarAviso`, sus pruebas y `e2e/expediente-avisos.spec.ts`.

**Qué te toca:** corregir los hallazgos de abajo sin rehacer lo que ya cumple, y correr los comandos de verificación. Además:

- **`src/verificacion/b4-2/b4-2.verificacion.spec.ts`** (prueba de la Etapa 4, ahora permitida): solo actualiza la aserción de la fecha del campo para que espere `Hoy · 12:00 p. m.` con el `CLOCK` de la prueba. No cambies nada más de ese archivo.
- **`typecheck:e2e`:** importar `aviso.ts` desde la e2e mete los tipos de Ionic/Angular en el programa de las e2e y rompe la comprobación de tipos de otros archivos. Mueve las opciones de los avisos (constantes puras, sin imports) a `src/app/shared/ui/aviso-opciones.ts` (permitido), haz que `aviso.ts` las use y que la e2e importe solo ese archivo. No toques `tsconfig.e2e.json`.
- **E11 intermitente:** antes de crear y medir el aviso, espera a que el modal termine de abrir (por ejemplo, el evento `ionModalDidPresent` o que su posición deje de cambiar entre dos cuadros). Comprueba la estabilidad con `npx playwright test e2e/expediente-avisos.spec.ts --workers=1 --repeat-each=3`: las tres corridas deben pasar.
