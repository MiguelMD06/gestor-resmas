# Etapa 4G — El estado deshabilitado que leen los lectores de pantalla (issue #37)

**Estado:** ✅ hecha, PR abierto · **Rama:** `fix/37-aria-disabled` (sale de `feat/30-iconos-medio-pago`, PR #41, porque cambian los mismos archivos) · **Entrega:** un PR con base en esa rama; cuando se integren los anteriores, la base pasa a `main` · **Pruebas:** Vitest y Playwright
**Objetivo:** lo que anuncia un lector de pantalla coincide siempre con el estado real del botón o del campo.

## El defecto, medido en el navegador

Ionic copia el `aria-disabled` del host al control nativo una sola vez, al cargar. Si la plantilla lo escribe, el control se queda con el valor de ese momento:

| Control y momento | Estado real | `aria-disabled` del control nativo, antes | Ahora |
|---|---|---|---|
| Guardar aporte, formulario completo | habilitado | `true` | sin atributo |
| Cancelar, mientras guarda | deshabilitado | `false` | sin atributo |
| Monto del abono, después de elegir la factura | habilitado | `true` | sin atributo |

## Decisiones

| # | Decisión | Por qué |
|---|----------|---------|
| D1 | Se quita `aria-disabled` de los 23 `ion-button`. | El control nativo ya recibe `disabled`, y el host lo pone Ionic. Los 45 sitios de la issue incluían otros elementos. |
| D2 | Se quita también de los 6 `ion-input`. | Es el mismo defecto. |
| D3 | Se queda en los `ion-segment`, en los elementos nativos y en el host de `app-campo-pesos`. | Ahí Angular lo actualiza en el mismo elemento. |
| D4 | Las unitarias comprueban `disabled` y no `aria-disabled` en esos controles. | En jsdom el atributo depende de si Ionic alcanzó a dibujar el host. Donde la prueba ya comprobaba `disabled`, se quita la línea repetida. |

## Criterios

- C1: Guardar y Cancelar del aporte, Guardar de la compra, Guardar cliente, Registrar abono, Pagar todo y Revisar abono anuncian el estado que tienen: al abrir, al habilitarse, al volver a deshabilitarse y mientras se guarda.
- C2: El monto del aporte y el del abono a una factura también, antes y después de elegir la factura.
- C3: `e2e/estado-deshabilitado.spec.ts` falla si se devuelve el atributo a un `ion-button` y si se devuelve a un `ion-input`.
- C4: No queda `aria-disabled` en ningún `ion-button` ni `ion-input` de `src/app`. Los segmentos y los elementos nativos siguen igual.
- C5: Ninguna unitaria pierde una comprobación del estado: cada línea quitada tiene al lado la de `disabled` con el mismo valor.
- C6: No cambia nada de lo que se ve ni de lo que se bloquea.

## Resultado

- **Verificación independiente:** aprobada, sin hallazgos que bloqueen. Se quitaron 74 comprobaciones de `aria-disabled` en las unitarias: 67 repetían la de `disabled` de al lado y 7 se cambiaron por ella.
- **C3:** `e2e/estado-deshabilitado.spec.ts` falla al devolver el atributo a Guardar aporte (línea 50), a Cancelar (línea 55) y al `ion-input` del campo de pesos (línea 111), cada uno por separado.
- **Pruebas del verificador** en `e2e/verificacion/b4g-1/`: los momentos de C1 y C2 que la e2e no miraba (el expediente mientras carga, Guardar al volver a deshabilitarse y mientras guarda, Revisar abono con el resumen abierto).
- **Sin e2e propia:** los campos de nombre, celular, cajas, cantidad y el monto de Pagar todo. La búsqueda de C4 confirma que ya no tienen el atributo.

## Log

- **L1** (2026-12-24): [Defecto confirmado en el navegador, con y sin el atributo. Plan aprobado, con los `ion-input` incluidos.]
- **L2** (2026-12-24): [El cambio se hizo sin bloque delegado, porque era quitar el atributo; la verificación sí fue independiente. Sus pruebas las corre el CI.]
