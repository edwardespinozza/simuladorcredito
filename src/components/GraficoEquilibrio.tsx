import { useMemo } from 'react'
import type { ResultadoSimulacion } from '../lib/credito'
import { ESCENARIOS } from '../lib/escenarios'
import { useColores } from '../lib/useColores'
import { PanelEquilibrio } from './PanelEquilibrio'

interface Props {
  resultados: ResultadoSimulacion[]
  hayPrepagos: boolean
}

/** Punto de equilibrio de los tres escenarios del simulador (sin prepagos / reducir plazo / reducir cuota). */
export function GraficoEquilibrio({ resultados, hayPrepagos }: Props) {
  const c = useColores()
  const series = useMemo(() => {
    const colores = [c['--series-1'], c['--series-2'], c['--series-3']]
    const todas = resultados.map((r, k) => ({ id: r.modo, nombre: ESCENARIOS[k].nombre, color: colores[k], resultado: r }))
    return hayPrepagos ? todas : todas.slice(0, 1)
  }, [resultados, hayPrepagos, c])

  return (
    <PanelEquilibrio
      series={series}
      nota={(vista, meses) =>
        vista === 'cuota' &&
        hayPrepagos &&
        meses[1] !== null &&
        meses[2] !== null && (
          <p className="nota">
            Reducir el plazo adelanta el equilibrio porque la cuota sigue igual pero el saldo, y con él el interés, baja. Al
            reducir la cuota, el crédito se recalcula con los meses restantes y el equilibrio se mantiene en torno al mismo
            mes: en el método francés depende de cuántos meses faltan, no del monto.
          </p>
        )
      }
    />
  )
}
