# Simulador de crédito hipotecario (Perú)

Simulador 100% del lado del cliente (Vite + React + TypeScript + Recharts) para evaluar un crédito
hipotecario con el **método francés** y comparar el efecto de las **amortizaciones anticipadas**.

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # tests del motor de cálculo
npm run build   # build estático en dist/
```

Los datos ingresados se guardan en `localStorage` del navegador.

## Cómo calcula

| Concepto | Fórmula |
|---|---|
| Préstamo | valor del inmueble − cuota inicial |
| TEM | (1 + TEA)^(1/12) − 1 |
| Cuota fija | anualidad francesa con `i = TEM + % desgravamen`: `C = S·i / (1 − (1+i)^−n)` |
| Interés del mes | saldo × TEM |
| Desgravamen | saldo × % desgravamen mensual |
| Amortización | C − interés − desgravamen |
| Seguro inmueble | valor del inmueble × % mensual (fijo) |
| Cuota total | C + seguro inmueble + portes |
| ITF | 0.005% de cada operación (cuota y prepago por separado), en múltiplos de S/ 0.05 hacia abajo |
| TCEA | TIR mensual de los pagos (sin ITF) anualizada |

Todos los importes se redondean a céntimos en cada fila (como un cronograma bancario), por lo que la
última cuota absorbe la diferencia de redondeo.

Al incluir el desgravamen en la tasa de la anualidad, la suma capital + interés + desgravamen queda
constante, como en los cronogramas de los bancos peruanos.

### Prepagos

- Se aplican **al final del mes indicado**, después de pagar la cuota, y se topan al saldo pendiente.
- **Puntuales** (monto en un mes) y **recurrentes** (monto cada N meses, desde/hasta un mes).
- Siempre se comparan tres escenarios:
  - **Sin prepagos**: la base.
  - **Reducir plazo**: la cuota se mantiene y el crédito termina antes.
  - **Reducir cuota**: tras cada prepago la cuota se recalcula con los meses restantes.

### Punto de equilibrio (capital vs interés)

- **Por cuota**: primer mes en que la amortización de la cuota supera al interés (% capital > 50%).
  En el método francés ocurre unos `ln 2 / ln(1+i)` meses antes del final del crédito (~93 meses con TEA 9%),
  por eso *reducir plazo* lo adelanta y *reducir cuota* casi no lo mueve.
- **Acumulado**: primer mes en que lo abonado a capital (amortizaciones + prepagos) alcanza a lo pagado en intereses.
  Sin prepagos puede no alcanzarse nunca, si el total de intereses supera al préstamo.

### Comparar estrategias

Pestaña para comparar hasta 6 estrategias, cada una con sus propios prepagos y modo:

- **Reducir plazo**, **reducir cuota**, o **reducir cuota + reinvertir**: la cuota baja y cada mes se prepaga
  además lo que bajó, así que el desembolso mensual es constante. Financieramente equivale a reducir plazo,
  pero la cuota obligatoria va bajando.
- Métricas: aporte extra (dinero propio además de la cuota, sin contar lo reinvertido), plazo real, ahorro total,
  ahorro por cada sol aportado, mayor pago mensual (liquidez necesaria), intereses, punto de equilibrio y cuota final.
- Gráficos: saldo pendiente, intereses acumulados o desembolso acumulado por estrategia, e intereses ahorrados.
- Ejemplos precargados: *misma plata, distinto ritmo*, *plazo vs cuota vs reinvertir* y *¿cuándo prepagar?*

## Estructura

- `src/lib/credito.ts`: motor de cálculo (funciones puras) y `credito.test.ts`.
- `src/components/`: formulario, prepagos, tarjetas de comparación, gráficos y cronograma.

## Pendiente / ideas

- Periodo de gracia (total o parcial).
- Bono MiVivienda / Bono del Buen Pagador.
- Tasa variable o cambio de TEA en el tiempo.
- Cuotas dobles en julio y diciembre (gratificaciones).
- Exportar el cronograma a CSV.
