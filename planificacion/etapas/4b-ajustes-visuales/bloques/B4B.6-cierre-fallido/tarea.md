# Tarea B4B.6 — Avisos de "registrado" solo cuando falla el cierre (ronda 2 de la revisión del PR #32)

## Objetivo

En la ronda 1 se agregó, para cuando falla el cierre de un modal después de guardar dinero, una nota "Abono registrado" y un botón **Cerrar**. Juan encontró que la nota y el botón se pintan en **todo** abono normal mientras el resumen baja (rompe el cierre en un solo movimiento de la issue #26), y que el modal de abono restaurado no dice que el abono se guardó. Este bloque corrige eso y aplica el mismo patrón al resumen de venta.

## Specs (texto de Juan, ronda 2)

- **Q1** "el bloque `@if (guardado())` se pinta apenas `registrar` guarda, antes de que termine el `dismiss` de `aceptar()` […] en cualquier abono normal, mientras el resumen baja, aparecen la nota y el botón lima **Cerrar** encima de **Aceptar** en gris. Eso rompe el cierre en un solo movimiento de #26." Arreglo: "Agregar `readonly falloCierre = signal(false)` y activarlo solo en el `catch` del `dismiss` de `aceptar()`. Mostrar la nota y **Cerrar** con `@if (falloCierre())`, y usar `falloCierre()` en la guarda de `cerrarTrasGuardar()`. Ajustar la prueba R4 y el C4 de `b4b-5`, y agregar una que confirme que con el `dismiss` exitoso no aparece ninguno de los dos."
- **Q2** "cuando `restaurarModalVisible()` vuelve a mostrar el modal con `abonoRegistrado()` en `true` […] el formulario sigue editable con la deuda anterior y el botón de salida dice **Cancelar** […] no sabe si el abono quedó." Arreglo: "Con `abonoRegistrado()` en `true`, mostrar la nota \"Abono registrado\", como en el resumen. Cambiar el texto de `btn-cancelar-abono` a **Cerrar**. Deshabilitar los campos y selectores con `guardando() || abonoRegistrado()`. Cubrirlo en la prueba R3."
- **Q4** (aprobado por Miguel, L13): `resumen-venta.modal.ts:98` tiene el mismo `@if (guardado())`: "Venta registrada" aparece en toda venta normal mientras el resumen baja. Se corrige con el mismo patrón.

## Qué hacer

1. **Resumen del abono** (`src/app/cartera/ui/resumen-abono.modal.ts`):
   - `readonly falloCierre = signal(false)`.
   - En `aceptar()`, tras guardar: `const cerrado = await this.modalCtrl.dismiss({ guardado: true }, ROL_GUARDADO);` y si `cerrado === false` → `falloCierre.set(true)`; en el `catch` del `dismiss` → `falloCierre.set(true)`. (`dismiss` devuelve `Promise<boolean>` y resuelve `false` si `canDismiss` se niega, sin lanzar.)
   - La nota y **Cerrar** se muestran con `@if (falloCierre())`, no con `guardado()`. La nota lleva `role="status"`.
   - `cerrarTrasGuardar()`: `if (!this.falloCierre() || this.cerrando()) return;`; si el reintento resuelve `false` o rechaza, **Cerrar** queda habilitado (no reinicies `falloCierre`).
   - `guardado()` sigue en `[disabled]`/`aria-disabled` de **Aceptar** y **Volver a editar** y en las guardas de `aceptar()` y `volverAEditar()`.
2. **Resumen de venta** (`src/app/ventas/ui/resumen-venta.modal.ts`), mismo patrón: `falloCierre` activado solo si el `dismiss` con `ROL_GUARDADO` rechaza o resuelve `false`; la nota "Venta registrada" (`data-testid="mensaje-venta-registrada"`, `role="status"`) y un botón **Cerrar** (`data-testid="btn-cerrar-resumen-venta"`, `expand="block"`, `color="primary"`) solo con `@if (falloCierre())`; `cerrarTrasGuardar()` con guarda `cerrando` (signal activado antes del `await`, liberado en `finally`, `disabled` + `aria-disabled` + `aria-busy` mientras cierra) que reintenta `dismiss({ guardado: true }, ROL_GUARDADO)` sin volver a registrar. No cambies el camino de error (`ROL_ERROR`).
3. **Modal de abono** (`src/app/cartera/ui/abono.modal.ts`):
   - `readonly cerrando = signal(false)` y `readonly formularioBloqueado = computed(() => this.guardando() || this.abonoRegistrado())`.
   - Usa `formularioBloqueado()` en lugar de `guardando()` en `[disabled]`/`[attr.aria-disabled]` de: segmento de modo, `fieldset.grupo-facturas` (agrega su `aria-disabled`) y sus radios, `input-monto-pagar-todo`, el `app-campo-pesos` del monto (manteniendo la condición de factura), segmento de medio, `btn-fecha-abono` y la clase `campo-inactivo` del selector de fecha si depende de `guardando()`.
   - Al inicio de `onModoChange`, `seleccionarFactura`, `onMedioChange`, `abrirSelectorFecha` y `onFechaSeleccionada`: `if (this.formularioBloqueado()) return;`. En `alGuardar` cierra el selector de fecha (`selectorFechaAbierto.set(false)`).
   - Con `abonoRegistrado()` verdadero: el botón `btn-cancelar-abono` dice "Cerrar" (si no, "Cancelar"), y en el pie (`ion-footer.abono-footer`, encima de **Revisar abono**) se muestra `<ion-note color="success" class="ion-text-center" role="status" data-testid="mensaje-abono-registrado">Abono registrado</ion-note>`. Ajusta el estilo del pie para que la nota quede en columna sobre el botón.
   - `cancelar()`: guarda `cerrando` (corta si `guardando() || abriendoResumen() || cerrando()`, se activa antes del primer `await`, se libera en `finally`); `btn-cancelar-abono` deshabilitado con `guardando() || abriendoResumen() || cerrando()` y `aria-busy` con `cerrando()`. En la rama `abonoRegistrado()`, si `dismiss` rechaza **o resuelve `false`**, llama `restaurarModalVisible()`; si tuvo éxito, no restaures.
   - En `abrirResumen()`, si el `dismiss` del modal de abono resuelve `false`, trátalo igual que el rechazo (`restaurarModalVisible()`).
   - `canDismiss` del `ion-modal` (cerca de `:679`): rechaza `ROL_CANCELAR` cuando `abonoRegistrado()` es verdadero; `ROL_GUARDADO` sigue aceptado. No consultes `cerrando()` ahí (bloquearía el propio `dismiss` de `cancelar()`).
   - No cambies `[attr.aria-busy]` de `btn-revisar-abono`.
4. **Cierre en un solo movimiento** (`e2e/cierre-abono.spec.ts`): en los cierres normales ("A la deuda" y "Pagar todo") comprueba, en cada cuadro del muestreo (o con un `MutationObserver` instalado antes de tocar **Aceptar**), que nunca aparecen `mensaje-abono-registrado` ni `btn-cerrar-resumen-abono`. Agrega una e2e equivalente para la venta en Vender si `e2e/vender.spec.ts` ya tiene un flujo de venta completo: `mensaje-venta-registrada` y `btn-cerrar-resumen-venta` nunca aparecen.

## Pruebas que hay que escribir o ajustar

- `resumen-abono.modal.spec.ts`: la prueba R4 pasa a usar `falloCierre`; nuevas: con `dismiss` pendiente y con `dismiss` resuelto `true` no hay nota ni **Cerrar** y `cerrarTrasGuardar()` no llama `dismiss`; con `dismiss` resuelto `false` entra en `falloCierre`.
- `resumen-venta.modal.spec.ts`: lo mismo para la venta (nota y **Cerrar** solo con fallo; doble toque → un `dismiss`; reintento fallido deja **Cerrar** habilitado; `registrar` una vez). Ajusta las pruebas que hoy esperan la nota con un cierre normal.
- `abono.modal.spec.ts`: las pruebas R3 asertan además nota, texto "Cerrar" y controles bloqueados; nuevas: bloqueo en los tres modos (primera, segunda y última factura), manejadores sin efecto, doble `cancelar()` → un `dismiss`, `canDismiss` con `ROL_CANCELAR`/`ROL_GUARDADO`, `dismiss` resuelto `false` restaura, y sin abono registrado todo igual que antes (nota ausente, "Cancelar", campos habilitados).
- `src/verificacion/b4b-5/b4b-5.verificacion.spec.ts`: ajusta C3 y C4 al comportamiento nuevo.
- Verifica el texto exacto que ve el usuario, no solo `toHaveBeenCalled`.

## Rutas

**Permitidas:** `src/app/cartera/ui/resumen-abono.modal.ts` y `.spec.ts`; `src/app/cartera/ui/abono.modal.ts` y `.spec.ts`; `src/app/ventas/ui/resumen-venta.modal.ts` y `.spec.ts`; `src/verificacion/b4b-5/b4b-5.verificacion.spec.ts`; `src/verificacion/b4-2/b4-2.verificacion.spec.ts` y `src/verificacion/b4-3/b4-3.verificacion.spec.ts` (solo aserciones de la nota o del texto del botón); `e2e/cierre-abono.spec.ts`, `e2e/vender.spec.ts`, `e2e/expediente-avisos.spec.ts`, `e2e/estilos-compartidos.spec.ts`, `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts`, `e2e/verificacion/b4b-3/b4b-3.verificacion.spec.ts`, `e2e/verificacion/b4b-4/b4b-4.verificacion.spec.ts` (solo aserciones de la nota, de **Cerrar**/**Cancelar** o del cierre).

**Prohibidas:** todo lo demás, en especial `shared/ui/aviso.ts`, `ventas/ui/vender.page.ts`, `clientes/ui/expediente.page.ts`, el dominio, la aplicación, estilos globales, `package.json`, `src/verificacion/b4b-6/**` (carpeta del verificador) y `planificacion/**`. No corras `npm install`. No hagas commits.

## Comandos de verificación

`npm run lint`, `npm run test:unit`, `npm run build` y `npx playwright test --workers=1`. Espera a que termine cada uno antes de responder.
