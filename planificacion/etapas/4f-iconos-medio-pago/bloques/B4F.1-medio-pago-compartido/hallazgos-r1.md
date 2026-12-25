[MODO EJECUTOR]

# Hallazgos de la verificación (ronda 1)

Corrige solo esto. Archivos permitidos: `src/app/shared/ui/medio-pago*.ts`, `src/app/shared/ui/selector-medio.component*.ts`, `src/app/shared/ui/chip-medio.component*.ts`, `src/app/shared/ui/estilos/**`, `src/app/cartera/ui/**`, `src/app/clientes/ui/expediente.page*.ts`, `src/app/finanzas/ui/aporte.modal*.ts`, `src/app/inventario/ui/nueva-compra.modal*.ts`, `src/app/ventas/ui/resumen-venta.modal*.ts`, `src/app/ventas/ui/vender.page*.ts`, `src/verificacion/b4b-6/b4b-6.verificacion.spec.ts`, `e2e/medio-pago.spec.ts`, `e2e/helpers/**`, `e2e/inventario.acceptance.spec.ts`, `e2e/vender.spec.ts`, `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts`. No modifiques `e2e/verificacion/b4f-1`.

## Criterios que no se cumplen
- C3: El `textContent` es correcto, y las pruebas de texto que ya existían pasan sin cambios. En pantalla, en cambio, «Saldo disponible en …:» se rompe: los dos puntos caen solos a otra línea, separados del medio. Con saldo de $ 400.000 ocurre a 390 px con Transferencia y a 360 px con Efectivo. Lo detecta mi prueba `e2e/verificacion/b4f-1` (primer caso, falla). Capturas en `salidas/saldo-0-transferencia-390.png` y `salidas/saldo-0-efectivo-360.png`.

## Hallazgos bloqueantes
- `src/app/inventario/ui/nueva-compra.modal.ts:230` (C3): En «Saldo disponible en <app-chip-medio/>: » el navegador puede partir la línea entre el chip y los dos puntos, y el «:» queda solo en el renglón siguiente. Antes iba pegado a la palabra. Para reproducirlo: aportar $ 400.000 en cada bolsillo, abrir Nueva compra, poner 2 cajas a $ 120.000 y elegir Transferencia a 390 px, o Efectivo a 360 px. El chip y los dos puntos deben quedar juntos sin cambiar el `textContent`, por ejemplo con un envoltorio `white-space: nowrap`. Ojo: si el envoltorio es un `span`, le aplican las reglas `.previa-fila span:first-child` y `span:last-child` (color y peso 600). Ninguna prueba del repositorio lo detecta; la mía es el primer caso de `e2e/verificacion/b4f-1/b4f-1.verificacion.spec.ts`.

## Detalles (corrige solo si es barato)
- `src/app/shared/ui/selector-medio.component.ts:79`: Mutación M10 (`event.detail?.value` → `event.detail.value`): sobrevive, las 125 pruebas pasan. Lo dejo como detalle porque un `?.` no está entre las ramas que enumera la regla y `ion-segment` siempre emite `detail`, así que en la app quitarlo no cambia nada observable. Se puede quitar el `?.` o agregar un caso con un `ionChange` sin `detail`.
