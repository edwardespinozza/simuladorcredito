import { describe, expect, it } from 'vitest'
import {
  cuotaFrancesa,
  itfOperacion,
  mapaPrepagos,
  puntoEquilibrio,
  simular,
  tcea,
  teaATem,
  type ParametrosCredito,
} from './credito'

const base: ParametrosCredito = {
  moneda: 'PEN',
  valorInmueble: 400000,
  cuotaInicial: 80000,
  tea: 9,
  plazoAnios: 20,
  desgravamenMensual: 0,
  seguroInmuebleMensual: 0,
  portes: 0,
  itf: 0,
}

const sinPrepagos = new Map<number, number>()

describe('tasas y cuota', () => {
  it('convierte TEA a TEM', () => {
    expect(teaATem(9)).toBeCloseTo(0.00720732, 7)
  })

  it('cuota francesa coincide con la fórmula', () => {
    const i = teaATem(9)
    const c = cuotaFrancesa(320000, i, 240)
    expect(c).toBeCloseTo((320000 * i) / (1 - Math.pow(1 + i, -240)), 8)
    expect(c).toBeGreaterThan(2800)
    expect(c).toBeLessThan(2900)
  })
})

describe('simular', () => {
  it('sin prepagos: 240 meses, saldo final 0 y amortizaciones suman el préstamo', () => {
    const r = simular(base, sinPrepagos, 'ninguno')
    expect(r.filas).toHaveLength(240)
    expect(r.filas.at(-1)!.saldoFinal).toBe(0)
    const amort = r.filas.reduce((a, f) => a + f.amortizacion, 0)
    expect(amort).toBeCloseTo(320000, 4)
  })

  it('cuota base constante incluyendo desgravamen', () => {
    const r = simular({ ...base, desgravamenMensual: 0.028 }, sinPrepagos, 'ninguno')
    const c0 = r.filas[0].cuotaBase
    for (const f of r.filas.slice(0, -1)) expect(f.cuotaBase).toBeCloseTo(c0, 6)
  })

  it('reducir plazo acorta meses y ahorra intereses', () => {
    const pp = mapaPrepagos([{ id: 'a', mes: 24, monto: 50000 }], [], 240)
    const b = simular(base, pp, 'ninguno')
    const r = simular(base, pp, 'reducirPlazo')
    expect(r.totales.meses).toBeLessThan(240)
    expect(r.totales.intereses).toBeLessThan(b.totales.intereses)
    expect(r.filas.at(-1)!.saldoFinal).toBe(0)
    expect(r.filas[30].cuotaBase).toBeCloseTo(r.filas[0].cuotaBase, 6)
  })

  it('reducir cuota mantiene el plazo y baja la cuota', () => {
    const pp = mapaPrepagos([{ id: 'a', mes: 24, monto: 50000 }], [], 240)
    const r = simular(base, pp, 'reducirCuota')
    expect(r.totales.meses).toBe(240)
    expect(r.filas[24].cuotaBase).toBeLessThan(r.filas[0].cuotaBase)
    expect(r.filas.at(-1)!.saldoFinal).toBe(0)
  })

  it('reducir plazo ahorra más intereses que reducir cuota', () => {
    const pp = mapaPrepagos([], [{ id: 'r', monto: 5000, cadaMeses: 12, desdeMes: 12, hastaMes: 0 }], 240)
    const plazo = simular(base, pp, 'reducirPlazo')
    const cuota = simular(base, pp, 'reducirCuota')
    expect(plazo.totales.intereses).toBeLessThan(cuota.totales.intereses)
  })

  it('un prepago mayor al saldo cancela el crédito', () => {
    const pp = mapaPrepagos([{ id: 'a', mes: 10, monto: 1e9 }], [], 240)
    const r = simular(base, pp, 'reducirPlazo')
    expect(r.totales.meses).toBe(10)
    expect(r.filas.at(-1)!.saldoFinal).toBe(0)
    const pagadoCapital = r.filas.reduce((a, f) => a + f.amortizacion + f.prepago, 0)
    expect(pagadoCapital).toBeCloseTo(320000, 4)
  })
})

describe('mapaPrepagos', () => {
  it('expande recurrentes y suma puntuales en el mismo mes', () => {
    const m = mapaPrepagos(
      [{ id: 'p', mes: 12, monto: 1000 }],
      [{ id: 'r', monto: 500, cadaMeses: 6, desdeMes: 6, hastaMes: 24 }],
      240,
    )
    expect([...m.entries()]).toEqual([
      [12, 1500],
      [6, 500],
      [18, 500],
      [24, 500],
    ])
  })
})

describe('tcea', () => {
  it('sin costos adicionales la TCEA es igual a la TEA', () => {
    expect(tcea(simular(base, sinPrepagos, 'ninguno'))).toBeCloseTo(9, 4)
  })
  it('con seguros y portes la TCEA supera la TEA', () => {
    const p = { ...base, desgravamenMensual: 0.028, seguroInmuebleMensual: 0.025, portes: 10 }
    expect(tcea(simular(p, sinPrepagos, 'ninguno'))).toBeGreaterThan(9)
  })
})

describe('puntoEquilibrio', () => {
  const pp = mapaPrepagos([{ id: 'a', mes: 24, monto: 50000 }], [], 240)

  it('base: la cuota cruza ~93 meses antes del final (ln2 / ln(1+i))', () => {
    const eq = puntoEquilibrio(simular(base, sinPrepagos, 'ninguno'))
    const i = teaATem(9)
    const esperado = Math.ceil(240 + 1 - Math.log(2) / Math.log(1 + i))
    expect(eq.mesCuota).toBe(esperado)
    const f = simular(base, sinPrepagos, 'ninguno').filas
    expect(f[eq.mesCuota! - 1].amortizacion).toBeGreaterThanOrEqual(f[eq.mesCuota! - 1].interes)
    expect(f[eq.mesCuota! - 2].amortizacion).toBeLessThan(f[eq.mesCuota! - 2].interes)
  })

  it('reducir plazo adelanta el equilibrio; reducir cuota casi no lo mueve', () => {
    const b = puntoEquilibrio(simular(base, pp, 'ninguno')).mesCuota!
    const plazo = puntoEquilibrio(simular(base, pp, 'reducirPlazo')).mesCuota!
    const cuota = puntoEquilibrio(simular(base, pp, 'reducirCuota')).mesCuota!
    expect(plazo).toBeLessThan(b - 12)
    expect(Math.abs(cuota - b)).toBeLessThanOrEqual(2)
  })

  it('acumulado: sin prepagos y con intereses > préstamo nunca se cruza', () => {
    const r = simular(base, sinPrepagos, 'ninguno')
    expect(r.totales.intereses).toBeGreaterThan(r.totales.prestamo)
    expect(puntoEquilibrio(r).mesAcumulado).toBeNull()
  })

  it('acumulado: los prepagos cuentan como capital', () => {
    const big = mapaPrepagos([{ id: 'a', mes: 1, monto: 100000 }], [], 240)
    expect(puntoEquilibrio(simular(base, big, 'reducirCuota')).mesAcumulado).toBe(1)
  })
})

describe('consistencia del cronograma (importes en céntimos)', () => {
  const completo = { ...base, desgravamenMensual: 0.028, seguroInmuebleMensual: 0.025, portes: 10, itf: 0.005 }
  const pp = mapaPrepagos(
    [{ id: 'a', mes: 24, monto: 20000 }],
    [{ id: 'b', monto: 3000, cadaMeses: 12, desdeMes: 12, hastaMes: 0 }],
    240,
  )
  const cent = (x: number) => Math.round(x * 100)

  for (const modo of ['ninguno', 'reducirPlazo', 'reducirCuota'] as const) {
    it(`${modo}: el desglose suma la cuota y el saldo encadena exactamente`, () => {
      const r = simular(completo, pp, modo)
      r.filas.forEach((f, k) => {
        expect(cent(f.amortizacion) + cent(f.interes) + cent(f.desgravamen) + cent(f.seguroInmueble) + cent(f.portes)).toBe(
          cent(f.cuotaTotal),
        )
        expect(cent(f.saldoInicial) - cent(f.amortizacion) - cent(f.prepago)).toBe(cent(f.saldoFinal))
        if (k > 0) expect(f.saldoInicial).toBe(r.filas[k - 1].saldoFinal)
      })
      expect(r.filas.at(-1)!.saldoFinal).toBe(0)
    })
  }
})

describe('itfOperacion', () => {
  it('va en múltiplos de S/ 0.05 hacia abajo', () => {
    expect(itfOperacion(999.99, 0.005)).toBe(0)
    expect(itfOperacion(1000, 0.005)).toBe(0.05)
    expect(itfOperacion(2000, 0.005)).toBe(0.1)
    expect(itfOperacion(2985.99, 0.005)).toBe(0.1)
    expect(itfOperacion(20000, 0.005)).toBe(1)
  })
})

describe('reducirCuotaReinvertir', () => {
  const mensual = mapaPrepagos([], [{ id: 'm', monto: 2000, cadaMeses: 1, desdeMes: 1, hastaMes: 0 }], 240)

  it('equivale a reducir plazo: mismo desembolso mensual, mismos meses e intereses', () => {
    const plazo = simular(base, mensual, 'reducirPlazo')
    const reinv = simular(base, mensual, 'reducirCuotaReinvertir')
    expect(reinv.totales.meses).toBe(plazo.totales.meses)
    expect(Math.abs(reinv.totales.intereses - plazo.totales.intereses)).toBeLessThan(5)
    // desembolso (cuota + prepago) constante salvo el último mes
    const c0 = reinv.filas[0].cuotaTotal + reinv.filas[0].prepago
    for (const f of reinv.filas.slice(0, -1)) expect(f.cuotaTotal + f.prepago).toBeCloseTo(c0, 1)
  })

  it('la cuota obligatoria baja con el tiempo', () => {
    const reinv = simular(base, mensual, 'reducirCuotaReinvertir')
    expect(reinv.filas[60].cuotaBase).toBeLessThan(reinv.filas[0].cuotaBase * 0.6)
  })

  it('sin prepagos programados se comporta como sin prepagos', () => {
    const a = simular(base, new Map(), 'reducirCuotaReinvertir')
    expect(a.totales.intereses).toBeCloseTo(simular(base, new Map(), 'ninguno').totales.intereses, 6)
  })
})
