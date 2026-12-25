[MODO EJECUTOR]

# Re-verificacion acotada (ronda 1)

Las reglas de `planificacion\etapas\4f-iconos-medio-pago\bloques\B4F.1-medio-pago-compartido\verificacion.md` siguen vigentes. El implementador corrigio los hallazgos de `planificacion\etapas\4f-iconos-medio-pago\bloques\B4F.1-medio-pago-compartido\hallazgos-r1.md`.

## Criterios a comprobar de nuevo

- C3: Los textos que ve el usuario no cambian: «Contado · Efectivo», «Abono inicial de $ 25.000 · Transferencia», «Fiado», «Saldo disponible en Efectivo: $ 0» se leen igual que antes, sin espacios dobles ni un espacio antes de los dos puntos.
  Cómo comprobarlo: las pruebas que ya existían de esos textos pasan sin cambiar lo que esperan.

## Archivos que el implementador cambio en esta ronda

- `e2e/medio-pago.spec.ts`
- `src/app/inventario/ui/nueva-compra.modal.spec.ts`
- `src/app/inventario/ui/nueva-compra.modal.ts`
- `src/app/shared/ui/selector-medio.component.ts`

## Tareas

1. Comprueba de nuevo, con pruebas reales, solo los criterios de la lista de arriba.
2. Revisa el diff de los archivos cambiados y, si la correccion rompio otro criterio, incluyelo en `criterios` con `cumple: false` y agrega un hallazgo bloqueante.
3. Confirma que se corrigieron los hallazgos bloqueantes.
4. Corre el comando de prueba: `npm run lint && npx ng test --no-watch --runner-config planificacion/herramientas/vitest-pocos-workers.mts && npm run build && npx playwright test e2e/medio-pago.spec.ts e2e/estilos-compartidos.spec.ts e2e/inventario.acceptance.spec.ts e2e/vender.spec.ts e2e/etapa-3.acceptance.spec.ts e2e/verificacion/b4b-1 e2e/verificacion/b4b-4 e2e/verificacion/b4f-1 --workers=1`

## Respuesta

El mismo formato JSON de siempre, pero en `criterios` van solo los criterios que comprobaste en esta ronda.

## Señales del script

El script comparó los cambios del bloque con `HEAD` y encontró esto. Por cada señal: si la instrucción o un criterio la pide, dilo en la evidencia del criterio que corresponda; si no, es un hallazgo bloqueante. Una prueba enfocada (`foco`) siempre es bloqueante: apaga el resto de la suite sin cambiar el código de salida.

Una `pruebaCambiada` son líneas cambiadas o borradas de una prueba que ya existía. Compárala con la lista de pruebas ajustables de la instrucción: se acepta solo el cambio exacto que pide para esa prueba, ampliar un `import`, o ajustar un helper o un `beforeEach` compartido sin cambiar la entrada ni lo que comprueban las demás pruebas viejas. El detalle va recortado: lee el grupo completo en `git diff HEAD`.

- `pruebaCambiada` en `e2e/inventario.acceptance.spec.ts:171`: HEAD 171: antes: await seleccionarSegmento(page, 'segment-medio-transferencia'); | ahora: await seleccionarSegmento(page, 'medio-transferencia');
- `pruebaCambiada` en `e2e/inventario.acceptance.spec.ts:183`: HEAD 183: antes: await seleccionarSegmento(page, 'segment-medio-transferencia'); | ahora: await seleccionarSegmento(page, 'medio-transferencia');
- `pruebaCambiada` en `e2e/vender.spec.ts:179`: HEAD 179: antes: await venderPage.locator('[data-testid="segment-transferencia"]').click(); | ahora: await venderPage.locator('[data-testid="medio-transferencia"]').click();
- `pruebaCambiada` en `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts:453`: HEAD 453: antes: mediciones.push(await medirSegmento(modalCompra.locator('[data-testid="select-medio"]'), 'compra-medio')); | ahora: mediciones.push(await medirSegmento(modalCompra.locator('[data-testid="segment-medio"]'), 'compra-medio'));
- `pruebaCambiada` en `src/app/cartera/ui/abono.modal.spec.ts:343`: HEAD 343: antes: component.onMedioChange({ detail: { value: 'TRANSFERENCIA' } } as CustomEvent); | ahora: component.onMedioChange('TRANSFERENCIA');
- `pruebaCambiada` en `src/app/cartera/ui/abono.modal.spec.ts:770`: HEAD 770: antes: component.onMedioChange(new CustomEvent('ionChange', { detail: { value: 'TRANSFERENCIA' } })); | ahora: component.onMedioChange('TRANSFERENCIA');
- `pruebaCambiada` en `src/app/finanzas/ui/aporte.modal.spec.ts:165`: HEAD 165: antes: const selectMedio = fixture.debugElement.query(By.css('[data-testid="select-medio"]')); | ahora: const selectMedio = fixture.debugElement.query(By.css('[data-testid="segment-medio"]'));
- `pruebaCambiada` en `src/app/inventario/ui/nueva-compra.modal.spec.ts:381`: HEAD 381: antes: const selectMedio = fixture.debugElement.query(By.css('[data-testid="select-medio"]')); | ahora: const selectMedio = fixture.debugElement.query(By.css('[data-testid="segment-medio"]'));
- `pruebaCambiada` en `src/verificacion/b4b-6/b4b-6.verificacion.spec.ts:566`: HEAD 566: antes: cascada.component.onMedioChange(new CustomEvent('ionChange', { detail: { value: 'TRANSFERENCIA' } })); | ahora: cascada.component.onMedioChange('TRANSFERENCIA');
