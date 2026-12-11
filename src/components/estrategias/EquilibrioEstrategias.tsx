import { useMemo } from 'react'
import type { ResultadoSimulacion } from '../../lib/credito'
import type { MetricasEstrategia } from '../../lib/estrategias'
import { useColores, type Colores } from '../../lib/useColores'
import { PanelEquilibrio } from '../PanelEquilibrio'

interface Props {
  base: ResultadoSimulacion
  metricas: MetricasEstrategia[]
}

export function EquilibrioEstrategias({ base, metricas }: Props) {
  const c = useColores()
  const series = useMemo(
    () => [
      { id: 'base', nombre: 'Sin prepagos', color: c['--text-secondary'], resultado: base },
      ...metricas.map((m) => ({
        id: m.estrategia.id,
        nombre: m.estrategia.nombre,
        color: c[`--series-${(m.estrategia.slot % 8) + 1}` as keyof Colores],
        resultado: m.resultado,
      })),
    ],
    [base, metricas, c],
  )
  const reduceCuota = metricas.some((m) => m.estrategia.modo !== 'reducirPlazo')

  return (
    <PanelEquilibrio
      series={series}
      nota={(vista, meses) =>
        vista === 'cuota' &&
        reduceCuota &&
        meses.slice(1).some((m) => m === null) && (
          <p className="nota">
            En las estrategias que <em>reducen cuota</em>, la cuota se recalcula con los meses que faltan, así que el
            equilibrio llega siempre
            {meses[0] !== null ? ` unos ${base.totales.meses - meses[0] + 1} meses` : ''} antes del final del plazo
            original. Si los prepagos cancelan el crédito antes, ese mes nunca llega, aunque estés abonando mucho capital
            con los prepagos: revisa la vista <strong>Acumulado</strong>.
          </p>
        )
      }
    />
  )
}
