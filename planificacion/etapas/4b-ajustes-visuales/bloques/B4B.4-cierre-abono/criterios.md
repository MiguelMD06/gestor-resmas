# Criterios de aceptación — B4B.4

**Antes de responder, espera a que termine cada comando** (pruebas, lint, build). No cierres el turno con comandos corriendo en segundo plano ni con un "esperando el resultado": la respuesta final debe traer el resultado de cada comando que citas como evidencia. Si un comando tarda, espera; el límite es de 60 minutos.

Las e2e se miden a 390 × 844 en el proyecto e2e (Chromium). La grabación de antes está en `planificacion/etapas/4b-ajustes-visuales/revision/b4b4-cierre-abono-antes.png`.

- C1: Al **Aceptar** un abono "A la deuda" que se guarda bien, muestreando cada ≈30 ms desde el toque hasta que no queda ningún `ion-modal` en el DOM, en ningún cuadro se ve el modal de abono: su `ion-modal` tiene `visibility: hidden` u opacidad 0, o no tiene ninguna parte dentro del viewport que no esté tapada por el resumen. El resumen baja con su animación normal (no desaparece de golpe).
- C2: Lo mismo con "Pagar todo" y con "A una factura".
- C3: La tarjeta "Abono registrado" aparece solo cuando ya no hay ningún `ion-modal` en el DOM y el expediente muestra la deuda nueva; desaparece sola como en el B4B.3.
- C4: Si registrar el abono falla, el resumen sigue abierto con su error y **Aceptar** habilitado, y al tocar **Volver a editar** el modal de abono se ve normal, con los datos que tenía. Cubierto con pruebas unitarias.
- C5: **Cancelar** del modal de abono y **Volver a editar** del resumen cierran con su animación de siempre; el modal de abono nunca queda oculto sin haberse guardado el abono.
- C6: La guarda de proceso sigue: dos toques en **Aceptar** registran un solo abono, y mientras guarda no se puede cerrar ninguno de los dos modales (reglas 2 y 3).
- C7: `e2e/cierre-abono.spec.ts` cubre C1, C2 y C3 y falla si se quita el ocultamiento del modal de abono.
  Cómo comprobarlo: quitar temporalmente el ocultamiento, correr la prueba, ver que falla y devolver el código a como estaba.
- C8: Las pruebas existentes siguen pasando (`npm run test:unit` y `npx playwright test --workers=1`); solo cambian las que dependían de la secuencia de cierre.
- C9: El bloque solo modifica las rutas permitidas; `npm run lint`, `npm run test:unit`, `npm run build` y `npx playwright test --workers=1` terminan con código 0 y el build no muestra advertencias.
