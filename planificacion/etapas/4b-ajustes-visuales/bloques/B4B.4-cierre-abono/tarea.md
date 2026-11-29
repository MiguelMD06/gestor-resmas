# Tarea B4B.4 — Cierre del abono en un solo movimiento (issue #26)

## Objetivo

Miguel probó la APK del B4B.3: al **Aceptar** un abono, la transición de cierre se ve rara. Se grabaron cuadros cada 60 ms en el navegador (`planificacion/etapas/4b-ajustes-visuales/revision/b4b4-cierre-abono-antes.png`, ábrelo):

- 0–120 ms: el resumen del abono (`app-resumen-abono-modal`) baja y **vuelve a aparecer completo el modal de abono** (`app-abono-modal`) que estaba debajo;
- 180–240 ms: ese modal de abono baja también;
- 300 ms: se ve el expediente con la tarjeta "Abono registrado".

Son dos deslizamientos seguidos con el modal de abono "resucitando" en medio. Debe verse **un solo movimiento**: baja el resumen y debajo ya está el expediente; después, la tarjeta.

## Specs

- **D9** (plan de la Etapa 4B): la confirmación de éxito "sale cuando el modal ya terminó de cerrarse y la vista ya muestra los datos nuevos".
- **L8** (Miguel): "al momento de hacer el abono que no me gusta cómo se comporta el modal, porque lo hace tan rápido que pues se hace un efecto visual raro. Entonces aún no queda bien esa parte de la transición de cierre".
- Reglas 2, 3 y 4 de `CLAUDE.md` (guarda de proceso, la vista no se toca mientras procesa, errores visibles).

## Qué hay hoy

- `cartera/ui/resumen-abono.modal.ts:373` (`aceptar`): registra el abono, llama `alGuardar()` y luego `modalCtrl.dismiss({ guardado: true }, ROL_GUARDADO)` (cierra el resumen con su animación).
- `cartera/ui/abono.modal.ts:747` (`abrirResumen`): crea el resumen con `alGuardar` (`:786`) y, cuando el resumen termina de cerrarse (`onDidDismiss`, `:795`) con `ROL_GUARDADO`, cierra el modal de abono con `modalCtrl.dismiss({ guardado: true }, ROL_GUARDADO)` (`:800`), también con animación.
- `clientes/ui/expediente.page.ts`: espera el `onDidDismiss` del modal de abono, recarga y muestra la tarjeta.

## Rutas

**Permitidas:** `src/app/cartera/ui/abono.modal.ts` y su `.spec.ts`; `src/app/cartera/ui/resumen-abono.modal.ts` y su `.spec.ts`; `src/app/clientes/ui/expediente.page.ts` y su `.spec.ts`; `src/verificacion/b4-2/`, `b4-3/` y `b4-4/` (`b4-N.verificacion.spec.ts`) **solo** en lo que dependa de la secuencia de cierre del abono; `e2e/expediente-avisos.spec.ts`, `e2e/etapa-4.acceptance.spec.ts` (solo si cambia la espera del cierre) y `e2e/cierre-abono.spec.ts` (nuevo).

**Prohibidas:** todo lo demás, en especial `shared/ui/aviso.ts` y sus estilos, el dominio y la aplicación, `src/global.scss`, `src/theme/**`, `angular.json`, `package.json`, `e2e/verificacion/b4b-4/**` (carpeta del verificador) y `planificacion/**`. No corras `npm install`.

## Qué hacer

1. **Un solo movimiento.** Cuando el abono se guardó, el modal de abono que está debajo del resumen **deja de verse al instante** (sin animación; por ejemplo, ocultando su `ion-modal` con `visibility: hidden` o `opacity: 0` en el momento en que el resumen avisa que guardó, o con `animated = false`), de modo que mientras el resumen baja con su animación normal, debajo se ve el expediente. Después se cierra el modal de abono **sin animación** (`animated = false` en su `ion-modal` antes del `dismiss`) y el expediente recarga y muestra la tarjeta, como hoy.
2. **No romper lo demás:** si el guardado falla, el resumen y el modal de abono quedan visibles como hoy, con el error y los botones habilitados para reintentar. **Volver a editar** y **Cancelar** siguen igual, con su animación. El modal de abono abierto sin guardar no cambia. "Pagar todo" se comporta igual que "A la deuda" y "A una factura".
3. **Pruebas unitarias:** en `abono.modal.spec.ts`, que al guardar el modal de abono se oculta antes de que el resumen termine de cerrarse y se cierra sin animación con `ROL_GUARDADO`; que con error, Volver a editar o Cancelar no se oculta ni pierde la animación.
4. **E2E** `e2e/cierre-abono.spec.ts`, a 390 × 844: después de tocar **Aceptar** en el resumen, muestrea cada ≈30 ms hasta que no quede ningún `ion-modal` en el DOM y comprueba que en **ningún** cuadro el modal de abono (`app-abono-modal`) es visible (su `ion-modal` con `visibility` distinta de `hidden`, opacidad mayor que 0 y alguna parte dentro del viewport sin estar tapada por el resumen). Comprueba también que la tarjeta "Abono registrado" aparece después de que no queda ningún modal en el DOM y con la deuda nueva en pantalla. Cubre "A la deuda" y "Pagar todo".

## Comandos de verificación

`npm run lint`, `npm run test:unit`, `npm run build` (sin advertencias de presupuesto) y `npx playwright test --workers=1` (todas las e2e).
