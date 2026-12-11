import {
  mapaPrepagos,
  puntoEquilibrio,
  simular,
  type ModoPrepago,
  type ParametrosCredito,
  type PrepagoPuntual,
  type PrepagoRecurrente,
  type ResultadoSimulacion,
} from './credito'

export type ModoEstrategia = Exclude<ModoPrepago, 'ninguno'>

export interface Estrategia {
  id: string
  nombre: string
  /** Índice de color categórico (0–7); se fija al crear y no cambia al borrar otras. */
  slot: number
  modo: ModoEstrategia
  puntuales: PrepagoPuntual[]
  recurrentes: PrepagoRecurrente[]
}

export const MAX_ESTRATEGIAS = 6

export const MODOS: { id: ModoEstrategia; nombre: string; ayuda: string }[] = [
  { id: 'reducirPlazo', nombre: 'Reducir plazo', ayuda: 'La cuota se mantiene; el crédito termina antes.' },
  { id: 'reducirCuota', nombre: 'Reducir cuota', ayuda: 'La cuota baja tras cada prepago; el plazo se mantiene.' },
  {
    id: 'reducirCuotaReinvertir',
    nombre: 'Reducir cuota + reinvertir',
    ayuda: 'La cuota baja, y cada mes prepagas además lo que bajó. Tu desembolso mensual se mantiene.',
  },
]

export const nombreModo = (m: ModoEstrategia) => MODOS.find((x) => x.id === m)!.nombre

export const colorSlot = (slot: number) => `var(--series-${(slot % 8) + 1})`

export interface MetricasEstrategia {
  estrategia: Estrategia
  resultado: ResultadoSimulacion
  meses: number
  mesesAhorrados: number
  intereses: number
  ahorroIntereses: number
  /** Diferencia de total pagado vs sin prepagos: intereses + seguros + portes + ITF */
  ahorroTotal: number
  prepagos: number
  /** Dinero propio puesto además de la cuota: prepagos sin contar lo reinvertido de la cuota */
  aporteExtra: number
  reinvertido: number
  /** Intereses ahorrados por cada unidad monetaria de aporte extra */
  eficiencia: number
  mesEquilibrio: number | null
  cuotaFinal: number
  /** Mayor monto pagado en un solo mes (cuota + prepago) */
  desembolsoMaximo: number
  totalPagado: number
}

export function simularBase(params: ParametrosCredito): ResultadoSimulacion {
  return simular(params, new Map(), 'ninguno')
}

export function evaluarEstrategia(params: ParametrosCredito, e: Estrategia, base: ResultadoSimulacion): MetricasEstrategia {
  const n = Math.max(1, Math.round(params.plazoAnios * 12))
  const r = simular(params, mapaPrepagos(e.puntuales, e.recurrentes, n), e.modo)
  const t = r.totales
  const b = base.totales
  const ahorroIntereses = b.intereses - t.intereses
  const reinvertido = r.filas.reduce((a, f) => a + f.reinvertido, 0)
  const aporteExtra = t.prepagos - reinvertido
  return {
    estrategia: e,
    resultado: r,
    meses: t.meses,
    mesesAhorrados: b.meses - t.meses,
    intereses: t.intereses,
    ahorroIntereses,
    ahorroTotal: b.totalPagado - t.totalPagado,
    prepagos: t.prepagos,
    aporteExtra,
    reinvertido,
    eficiencia: aporteExtra > 0 ? ahorroIntereses / aporteExtra : 0,
    mesEquilibrio: puntoEquilibrio(r).mesCuota,
    cuotaFinal: t.cuotaFinal,
    desembolsoMaximo: r.filas.reduce((m, f) => Math.max(m, f.cuotaTotal + f.prepago), 0),
    totalPagado: t.totalPagado,
  }
}

export const nuevoId = () => Math.random().toString(36).slice(2, 9)

export function slotLibre(estrategias: Estrategia[]): number {
  const usados = new Set(estrategias.map((e) => e.slot))
  for (let s = 0; s < 8; s++) if (!usados.has(s)) return s
  return estrategias.length % 8
}

// ---------- Ejemplos ----------

const rec = (monto: number, cadaMeses: number, desdeMes: number, hastaMes: number): PrepagoRecurrente => ({
  id: nuevoId(),
  monto,
  cadaMeses,
  desdeMes,
  hastaMes,
})
const pun = (mes: number, monto: number): PrepagoPuntual => ({ id: nuevoId(), mes, monto })

const est = (slot: number, nombre: string, modo: ModoEstrategia, p: PrepagoPuntual[], r: PrepagoRecurrente[]): Estrategia => ({
  id: nuevoId(),
  nombre,
  slot,
  modo,
  puntuales: p,
  recurrentes: r,
})

export interface Ejemplo {
  id: string
  nombre: string
  descripcion: string
  crear: () => Estrategia[]
}

export const EJEMPLOS: Ejemplo[] = [
  {
    id: 'ritmo',
    nombre: 'Misma plata, distinto ritmo',
    descripcion: 'S/ 120,000 en 5 años: mensual, anual, dos fuertes o una sola al final. Todas reducen plazo.',
    crear: () => [
      est(0, 'Mensual S/ 2,000', 'reducirPlazo', [], [rec(2000, 1, 1, 60)]),
      est(1, 'Anual S/ 24,000', 'reducirPlazo', [], [rec(24000, 12, 12, 60)]),
      est(2, 'Dos de S/ 60,000', 'reducirPlazo', [pun(30, 60000), pun(60, 60000)], []),
      est(3, 'Una de S/ 120,000 (año 5)', 'reducirPlazo', [pun(60, 120000)], []),
    ],
  },
  {
    id: 'modo',
    nombre: 'Plazo vs cuota vs reinvertir',
    descripcion: 'S/ 2,000 cada mes con los tres modos de aplicar el prepago.',
    crear: () => [
      est(0, 'Reducir plazo', 'reducirPlazo', [], [rec(2000, 1, 1, 0)]),
      est(1, 'Reducir cuota', 'reducirCuota', [], [rec(2000, 1, 1, 0)]),
      est(2, 'Reducir cuota + reinvertir', 'reducirCuotaReinvertir', [], [rec(2000, 1, 1, 0)]),
    ],
  },
  {
    id: 'cuando',
    nombre: '¿Cuándo prepagar?',
    descripcion: 'Un mismo prepago de S/ 50,000 hecho en el año 1, 5, 10 o 15.',
    crear: () => [
      est(0, 'Año 1', 'reducirPlazo', [pun(12, 50000)], []),
      est(1, 'Año 5', 'reducirPlazo', [pun(60, 50000)], []),
      est(2, 'Año 10', 'reducirPlazo', [pun(120, 50000)], []),
      est(3, 'Año 15', 'reducirPlazo', [pun(180, 50000)], []),
    ],
  },
]
