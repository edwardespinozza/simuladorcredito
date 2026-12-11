import type { ModoPrepago } from './credito'

export const ESCENARIOS: { modo: ModoPrepago; nombre: string; color: string }[] = [
  { modo: 'ninguno', nombre: 'Sin prepagos', color: 'var(--series-1)' },
  { modo: 'reducirPlazo', nombre: 'Reducir plazo', color: 'var(--series-2)' },
  { modo: 'reducirCuota', nombre: 'Reducir cuota', color: 'var(--series-3)' },
]

export const nombreEscenario = (m: ModoPrepago) => ESCENARIOS.find((e) => e.modo === m)!.nombre
