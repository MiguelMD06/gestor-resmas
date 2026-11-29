# Retoma del B4B.3 (intento 2)

El intento 1 hizo la ronda 0 completa y el verificador pidió cambios (abajo, "Hallazgos de la verificación"). El ciclo se detuvo al empezar la ronda 1 porque un hallazgo estaba en pruebas de la Etapa 4 que no eran de este bloque; ya están permitidas (`src/verificacion/b4-1/` a `b4-5/`, solo en lo que dependa del aviso viejo).

**Estado del árbol (sin commit), hecho en la ronda 0:** todo lo de la tarea en las rutas permitidas: la tarjeta, la firma nueva de `mostrarAviso`, los títulos de error, los éxitos desde el expediente y Vender, sus pruebas y la e2e.

**Qué te toca:** corregir los hallazgos de abajo sin rehacer lo que ya cumple, y correr los comandos de verificación. En particular:

- **`src/verificacion/b4-3/b4-3.verificacion.spec.ts:340` y `:499`:** pasan a verificar que se llamó a `mostrarAviso` (con el tipo, título y mensaje que corresponden) donde antes esperaban `mockToastCtrl.create`. Revisa también `b4-1`, `b4-2`, `b4-4` y `b4-5`: quita los `ToastController`/`mockToastCtrl` que ya no hagan falta y ajusta solo lo que dependa del aviso viejo.
- **E2E intermitente (`e2e/expediente-avisos.spec.ts:350`):** el clic de prueba en el centro de la pantalla cae sobre **Pagar todo** y abre un modal, y la prueba se cuelga. Elige un punto del centro de la tarjeta que esté sobre algo inofensivo, o comprueba "no recibe toques" con `document.elementFromPoint` y una marca de clic en un elemento sin acción, sin abrir modales. Comprueba la estabilidad con `npx playwright test e2e/expediente-avisos.spec.ts --workers=1 --repeat-each=3`: las tres corridas deben pasar.
- **Detalle barato:** quita los `ToastController` y `mockToastCtrl` que quedan en `abono.modal.spec.ts`, `clientes.page.spec.ts`, `expediente.page.spec.ts`, `nueva-compra.modal.spec.ts` y `vender.page.spec.ts`, ya que los componentes no los inyectan.
