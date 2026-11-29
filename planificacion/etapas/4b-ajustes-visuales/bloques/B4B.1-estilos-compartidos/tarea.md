# Tarea B4B.1 — Botón deshabilitado gris y separación del segmento (issues #24 y #28)

## Objetivo

Dos estilos compartidos que hoy se ven mal en toda la app:

1. **#24:** un botón deshabilitado se ve igual que uno que está guardando (lima atenuado). Debe verse gris cuando está deshabilitado y seguir lima atenuado solo mientras guarda.
2. **#28:** en los segmentos (`ion-segment`), el botón activo no tiene la misma separación abajo que arriba y a los lados.

Los dos cambios van en los estilos compartidos (`src/app/shared/ui/estilos/`), no vista por vista.

## Specs (copiadas del plan)

- **S2:** "**Deshabilitado:** fondo gris y texto `#8A8E96` […] **Guardando:** lima con opacidad 0.6" (issue #24).
- **S5:** "La misma separación de 4 px arriba, abajo y a los lados (`.segmento{padding:4px}`)" (issue #28).
- **S6:** "los estados deshabilitados se reflejan también para lectores de pantalla" (regla 10 de `CLAUDE.md`).
- **D2:** gris de deshabilitado `#2A2C31` con texto `#8A8E96`; el botón con borde deshabilitado lleva borde `#3A3D44` y texto `#6B6F78`. Va en `_botones.scss`, para el `ion-button` deshabilitado que **no** tenga `aria-busy="true"`. Con `aria-busy="true"` queda lima con opacidad 0,6. Se quita la opacidad por defecto de Ionic.
- **D3:** cada botón que guarda lleva `[attr.aria-busy]` mientras guarda. Sin esa marca, el gris de D2 pintaría también el botón que está guardando.

## Qué hay hoy

- `src/app/shared/ui/estilos/_botones.scss` solo define tamaño, radio, color y tipografía de `ion-button[color='primary']` y de `ion-button[fill='outline'][color='secondary']`. No hay nada para el estado deshabilitado, así que Ionic aplica su opacidad por defecto.
- Ya tienen `[attr.aria-busy]="guardando() ? 'true' : null"` en el botón principal: `finanzas/ui/aporte.modal.ts` (`btn-guardar-aporte`), `inventario/ui/nueva-compra.modal.ts` (`btn-guardar-compra`), `ventas/ui/resumen-venta.modal.ts` (`btn-aceptar-venta`) y `cartera/ui/resumen-abono.modal.ts` (`btn-aceptar-abono`).
- **Les falta:** `clientes/ui/cliente.modal.ts` (`btn-guardar-cliente`, mientras `guardando()`) y `cartera/ui/abono.modal.ts` (`btn-revisar-abono`, mientras `abriendoResumen()`).
- **Segmento (medido a 390 px, ver `planificacion/etapas/4b-ajustes-visuales/revision/medicion-segmento.md`):** la caja del botón activo ya queda a 4 px del contenedor en los cuatro lados, y el gris lo pinta el propio `ion-segment-button` (`--background-checked`). El defecto es que Ionic, en modo `md`, dibuja además su indicador (`::part(indicator)` / `::part(indicator-background)`) como **una barra de 2 px pegada al borde inferior del botón**, del mismo color. Se ve como una raya separada del relleno, con una línea oscura entre los dos. No es un problema del alto del botón ni del `padding` del contenedor.

## Rutas

**Permitidas** (solo estas):

- `src/app/shared/ui/estilos/_botones.scss`
- `src/app/shared/ui/estilos/_segmento.scss`
- `src/app/clientes/ui/cliente.modal.ts` y `src/app/clientes/ui/cliente.modal.spec.ts`: solo el `[attr.aria-busy]` del botón **Guardar** y su prueba
- `src/app/cartera/ui/abono.modal.ts` y `src/app/cartera/ui/abono.modal.spec.ts`: solo el `[attr.aria-busy]` del botón **Revisar abono** y su prueba
- `e2e/estilos-compartidos.spec.ts` (nuevo)

**Prohibidas:** todo lo demás, en especial `src/global.scss`, `src/theme/**`, los demás archivos de `src/app/shared/ui/estilos/`, cualquier otra línea de los modales, `angular.json`, `package.json`, `e2e/verificacion/b4b-1/**` (carpeta del verificador) y `planificacion/**`. No corras `npm install`.

## Qué hacer

1. **Botón deshabilitado (`_botones.scss`).** Para `ion-button[color='primary']` deshabilitado y **sin** `aria-busy="true"`: fondo `#2A2C31`, texto `#8A8E96` y opacidad efectiva 1. Para `ion-button[fill='outline'][color='secondary']` deshabilitado y sin `aria-busy="true"`: borde `#3A3D44`, texto `#6B6F78`, fondo transparente y opacidad efectiva 1. Para el `ion-button[color='primary']` deshabilitado **con** `aria-busy="true"`: sigue lima (el color primario del tema, sin cambiarlo), con opacidad efectiva 0,6.
   - Ionic marca el host deshabilitado con la clase `button-disabled` y le baja la opacidad (en el host o con `--opacity` sobre `::part(native)`, según la versión). Revisa cuál aplica en Ionic 9 y neutralízala para que la **opacidad efectiva** sea la pedida (la del host multiplicada por la de `::part(native)`).
   - No toques los botones `fill="clear"` (por ejemplo, **Cancelar** del encabezado de los modales).
   - Comenta en el archivo, en una línea, por qué se separa por `aria-busy` (issue #24).
2. **`aria-busy` que falta.** En `cliente.modal.ts`, agrega `[attr.aria-busy]="guardando() ? 'true' : null"` al botón **Guardar** (`btn-guardar-cliente`). En `abono.modal.ts`, agrega `[attr.aria-busy]="abriendoResumen() ? 'true' : null"` al botón **Revisar abono** (`btn-revisar-abono`). No cambies su `[disabled]` ni su `[attr.aria-disabled]`.
3. **Pruebas unitarias** en `cliente.modal.spec.ts` y `abono.modal.spec.ts`: mientras guarda (o abre el resumen) el botón tiene `aria-busy="true"` y está deshabilitado; antes y después, `aria-busy` no está; si el guardado falla, el botón queda sin `aria-busy` y habilitado de nuevo.
4. **Segmento (`_segmento.scss`).** Que el gris del botón activo lo pinte un solo elemento, que llene el botón completo y deje los 4 px del contenedor en los cuatro lados. Opción preferida: el indicador de Ionic ocupa todo el alto del botón (`::part(indicator)` con `height: 100%`, su `::part(indicator-background)` con el gris `#2A2C31` y radio 9 px) y el botón activo deja de pintar su propio fondo (`--background-checked: transparent`); así se conserva la animación al cambiar de opción. Si eso no queda limpio en algún segmento, oculta el indicador (`::part(indicator) { display: none; }`) y deja el gris en `--background-checked`. Explica en el reporte cuál usaste y por qué. No cambies los colores, el radio, los tamaños de letra ni el `padding: 4px` del contenedor.
5. **Prueba e2e** `e2e/estilos-compartidos.spec.ts`, a 390 × 844:
   - **Botones:** en vistas reales, lee los estilos calculados del host y de su `button-native` (sombra) y comprueba los valores de los puntos 1 con `toBe` exactos: el **Guardar** del aporte vacío (gris), el **Guardar** de la compra vacía (gris) y el **Revisar abono** con un monto mayor que la deuda (gris). Para el estado guardando y para el botón con borde, que en el navegador no se pueden retener, fuerza el estado con `page.evaluate` sobre el botón real (`disabled = true` y, para el guardando, `setAttribute('aria-busy', 'true')`), espera a que Ionic aplique la clase y comprueba los valores; usa el **Volver a editar** del resumen de venta y el **Aceptar** del resumen de venta.
   - **Segmentos:** en los diez segmentos de la app (Inventario: Carta / Oficio; aporte: medio de pago; compra: Carta / Oficio y medio de pago; Vender: modalidad y medio de pago; Clientes: filtro; expediente: Facturas / Abonos; abono: modo y medio de pago), toma todos los elementos del botón activo (el host y los de su sombra) con fondo distinto de transparente y comprueba que cada uno ocupa todo el botón (mismo alto, ±1 px) y que su rectángulo queda a 4 px (±1 px) del borde del contenedor en los cuatro lados. Repite en al menos un segmento después de tocar la **segunda** opción y en uno de tres opciones después de tocar la **última**, esperando a que termine la animación.
   - Prepara los datos por la interfaz, como `e2e/etapa-4.acceptance.spec.ts` (aporte, compra, cliente, venta a fiado).

## Comandos de verificación

`npm run lint`, `npm run test:unit`, `npm run build` (sin advertencias de presupuesto) y `npx playwright test --workers=1` (todas las e2e, las existentes y la nueva).
