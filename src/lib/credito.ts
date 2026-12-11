// Motor de cálculo de crédito hipotecario — método francés (práctica peruana).
// Funciones puras, sin dependencias de React.

export type Moneda = 'PEN' | 'USD'
/**
 * - reducirPlazo: la cuota se mantiene y el crédito termina antes.
 * - reducirCuota: tras cada prepago se recalcula la cuota con los meses restantes.
 * - reducirCuotaReinvertir: como reducirCuota, pero cada mes se prepaga además lo que bajó la cuota
 *   respecto a la original (el desembolso mensual se mantiene constante).
 */
export type ModoPrepago = 'ninguno' | 'reducirPlazo' | 'reducirCuota' | 'reducirCuotaReinvertir'

export interface ParametrosCredito {
  moneda: Moneda
  valorInmueble: number
  cuotaInicial: number
  /** Tasa efectiva anual en % (ej. 9 = 9%) */
  tea: number
  plazoAnios: number
  /** Seguro de desgravamen, % mensual sobre el saldo (ej. 0.028) */
  desgravamenMensual: number
  /** Seguro del inmueble, % mensual sobre el valor del inmueble (ej. 0.025) */
  seguroInmuebleMensual: number
  /** Portes / comisión fija mensual */
  portes: number
  /** Impuesto a las transacciones financieras en % (0.005 en Perú) */
  itf: number
}

export interface PrepagoPuntual {
  id: string
  mes: number
  monto: number
}

export interface PrepagoRecurrente {
  id: string
  monto: number
  cadaMeses: number
  desdeMes: number
  /** 0 o vacío = hasta el final del crédito */
  hastaMes: number
}

export interface FilaCronograma {
  mes: number
  saldoInicial: number
  interes: number
  amortizacion: number
  desgravamen: number
  seguroInmueble: number
  portes: number
  /** Cuota fija: amortización + interés + desgravamen */
  cuotaBase: number
  /** Cuota total a pagar en el mes (sin ITF) */
  cuotaTotal: number
  itf: number
  prepago: number
  /** Parte del prepago que viene de reinvertir lo que bajó la cuota (no es dinero extra) */
  reinvertido: number
  saldoFinal: number
}

export interface Totales {
  prestamo: number
  meses: number
  cuotaInicial: number
  cuotaFinal: number
  intereses: number
  desgravamen: number
  seguroInmueble: number
  portes: number
  itf: number
  prepagos: number
  totalPagado: number
}

export interface ResultadoSimulacion {
  modo: ModoPrepago
  filas: FilaCronograma[]
  totales: Totales
}

export const redondear = (x: number) => Math.round((x + Number.EPSILON) * 100) / 100

/**
 * ITF de una operación: alícuota sobre el monto, expresado en múltiplos de S/ 0.05 hacia abajo
 * (ej. 0.005% de S/ 2,985.99 = 0.149 → S/ 0.10; montos menores a S/ 1,000 no pagan).
 */
export function itfOperacion(monto: number, tasaPct: number): number {
  if (!(monto > 0) || !(tasaPct > 0)) return 0
  return Math.floor((monto * tasaPct) / 100 * 20 + 1e-9) / 20
}

export function teaATem(teaPct: number): number {
  return Math.pow(1 + teaPct / 100, 1 / 12) - 1
}

/** Cuota de anualidad francesa: C = S·i / (1 − (1+i)^−n) */
export function cuotaFrancesa(saldo: number, i: number, n: number): number {
  if (n <= 0) return saldo
  if (i === 0) return saldo / n
  return (saldo * i) / (1 - Math.pow(1 + i, -n))
}

export function montoPrestamo(p: ParametrosCredito): number {
  return Math.max(0, p.valorInmueble - p.cuotaInicial)
}

/** Expande prepagos puntuales y recurrentes en un mapa mes → monto total. */
export function mapaPrepagos(
  puntuales: PrepagoPuntual[],
  recurrentes: PrepagoRecurrente[],
  mesesMax: number,
): Map<number, number> {
  const mapa = new Map<number, number>()
  const sumar = (mes: number, monto: number) => {
    if (mes < 1 || mes > mesesMax || !(monto > 0)) return
    mapa.set(mes, (mapa.get(mes) ?? 0) + monto)
  }
  for (const p of puntuales) sumar(Math.round(p.mes), p.monto)
  for (const r of recurrentes) {
    const cada = Math.max(1, Math.round(r.cadaMeses))
    const desde = Math.max(1, Math.round(r.desdeMes))
    const hasta = r.hastaMes > 0 ? Math.min(mesesMax, Math.round(r.hastaMes)) : mesesMax
    for (let m = desde; m <= hasta; m += cada) sumar(m, r.monto)
  }
  return mapa
}

export function simular(
  p: ParametrosCredito,
  prepagos: Map<number, number>,
  modo: ModoPrepago,
): ResultadoSimulacion {
  // Todos los importes se redondean a céntimos en cada fila, como en un cronograma bancario:
  // así el desglose mostrado suma exactamente la cuota y los saldos encadenan.
  const prestamo = redondear(montoPrestamo(p))
  const n = Math.max(1, Math.round(p.plazoAnios * 12))
  const tem = teaATem(p.tea)
  const desg = p.desgravamenMensual / 100
  const i = tem + desg
  const seguroInm = redondear(p.valorInmueble * (p.seguroInmuebleMensual / 100))
  const portes = redondear(p.portes)

  const filas: FilaCronograma[] = []
  let saldo = prestamo
  let cuota = redondear(cuotaFrancesa(saldo, i, n))
  const cuotaOriginal = cuota
  const recalculaCuota = modo === 'reducirCuota' || modo === 'reducirCuotaReinvertir'

  for (let mes = 1; mes <= n && saldo > 0; mes++) {
    const saldoInicial = saldo
    const interes = redondear(saldo * tem)
    const desgravamen = redondear(saldo * desg)
    let amortizacion = redondear(cuota - interes - desgravamen)
    // Último mes o cuota que alcanza para cancelar: se liquida el saldo (absorbe el redondeo).
    if (amortizacion >= saldo || mes === n) amortizacion = saldo
    const cuotaBase = redondear(amortizacion + interes + desgravamen)
    saldo = redondear(saldo - amortizacion)

    let prepago = 0
    let reinvertido = 0
    if (modo !== 'ninguno' && saldo > 0) {
      const programado = redondear(prepagos.get(mes) ?? 0)
      const aReinvertir = modo === 'reducirCuotaReinvertir' ? redondear(Math.max(0, cuotaOriginal - cuota)) : 0
      prepago = Math.min(redondear(programado + aReinvertir), saldo)
      // Si el prepago se topa con el saldo, se usa primero lo reinvertido.
      reinvertido = Math.min(aReinvertir, prepago)
      saldo = redondear(saldo - prepago)
      if (prepago > 0 && recalculaCuota && saldo > 0) {
        cuota = redondear(cuotaFrancesa(saldo, i, n - mes))
      }
    }

    const cuotaTotal = redondear(cuotaBase + seguroInm + portes)
    // La cuota y el prepago son operaciones distintas: cada una paga su ITF.
    const itf = redondear(itfOperacion(cuotaTotal, p.itf) + itfOperacion(prepago, p.itf))

    filas.push({
      mes,
      saldoInicial,
      interes,
      amortizacion,
      desgravamen,
      seguroInmueble: seguroInm,
      portes,
      cuotaBase,
      cuotaTotal,
      itf,
      prepago,
      reinvertido,
      saldoFinal: saldo,
    })
  }

  const suma = (k: keyof FilaCronograma) => filas.reduce((a, f) => a + f[k], 0)
  const totales: Totales = {
    prestamo,
    meses: filas.length,
    cuotaInicial: filas[0]?.cuotaTotal ?? 0,
    cuotaFinal: filas.length > 1 ? filas[filas.length - 2].cuotaTotal : (filas[0]?.cuotaTotal ?? 0),
    intereses: suma('interes'),
    desgravamen: suma('desgravamen'),
    seguroInmueble: suma('seguroInmueble'),
    portes: suma('portes'),
    itf: suma('itf'),
    prepagos: suma('prepago'),
    totalPagado: suma('cuotaTotal') + suma('prepago') + suma('itf'),
  }
  return { modo, filas, totales }
}

export interface PuntoEquilibrioSerie {
  mes: number
  /** % de la cuota (capital + interés) que va a capital ese mes */
  pctCapitalCuota: number
  /** % de todo lo pagado hasta ese mes (capital + prepagos + interés) que fue a capital */
  pctCapitalAcumulado: number
}

export interface PuntoEquilibrio {
  serie: PuntoEquilibrioSerie[]
  /** Primer mes en que la cuota amortiza más capital que interés (null si nunca) */
  mesCuota: number | null
  /** Primer mes en que el capital acumulado pagado (incl. prepagos) supera al interés acumulado */
  mesAcumulado: number | null
}

/**
 * Punto de equilibrio capital vs interés.
 * - Por cuota: amortización ≥ interés en la cuota del mes.
 * - Acumulado: Σ(amortización + prepago) ≥ Σ interés.
 * La última cuota se omite de la serie por cuota si es un pago parcial de liquidación.
 */
export function puntoEquilibrio(r: ResultadoSimulacion): PuntoEquilibrio {
  const serie: PuntoEquilibrioSerie[] = []
  let capAcum = 0
  let intAcum = 0
  let mesCuota: number | null = null
  let mesAcumulado: number | null = null
  const filas = r.filas
  filas.forEach((f, k) => {
    capAcum += f.amortizacion + f.prepago
    intAcum += f.interes
    const esLiquidacionParcial = k === filas.length - 1 && k > 0 && f.cuotaBase < filas[k - 1].cuotaBase * 0.99
    const pctCuota = (f.amortizacion / (f.amortizacion + f.interes || 1)) * 100
    if (mesCuota === null && !esLiquidacionParcial && f.amortizacion >= f.interes) mesCuota = f.mes
    if (mesAcumulado === null && capAcum >= intAcum) mesAcumulado = f.mes
    serie.push({
      mes: f.mes,
      pctCapitalCuota: esLiquidacionParcial ? serie[k - 1].pctCapitalCuota : pctCuota,
      pctCapitalAcumulado: (capAcum / (capAcum + intAcum || 1)) * 100,
    })
  })
  return { serie, mesCuota, mesAcumulado }
}

/**
 * TCEA: tasa que iguala el préstamo recibido con los pagos (cuotas + prepagos, sin ITF),
 * anualizada. Se resuelve la TIR mensual por bisección.
 */
export function tcea(r: ResultadoSimulacion): number {
  const flujos = r.filas.map((f) => f.cuotaTotal + f.prepago)
  const vp = (t: number) => flujos.reduce((a, c, k) => a + c / Math.pow(1 + t, k + 1), 0)
  const objetivo = r.totales.prestamo
  if (objetivo <= 0 || flujos.length === 0) return 0
  let lo = 0
  let hi = 1
  for (let k = 0; k < 200; k++) {
    const mid = (lo + hi) / 2
    if (vp(mid) > objetivo) lo = mid
    else hi = mid
  }
  return (Math.pow(1 + (lo + hi) / 2, 12) - 1) * 100
}
