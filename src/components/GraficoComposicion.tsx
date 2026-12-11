import { useMemo } from 'react'
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { puntoEquilibrio, type Moneda, type ResultadoSimulacion } from '../lib/credito'
import { dinero, dineroCorto, ticksAnuales } from '../lib/formato'
import { useColores } from '../lib/useColores'
import { Leyenda } from './Leyenda'

interface Props {
  resultado: ResultadoSimulacion
  moneda: Moneda
}

export function GraficoComposicion({ resultado, moneda }: Props) {
  const c = useColores()
  const datos = useMemo(
    () =>
      resultado.filas.map((f) => ({
        mes: f.mes,
        capital: f.amortizacion,
        interes: f.interes,
        pctInteres: (f.interes / (f.interes + f.amortizacion)) * 100,
        prepago: f.prepago,
      })),
    [resultado],
  )
  const mesesPrepago = datos.filter((d) => d.prepago > 0).map((d) => d.mes)
  const cruce = useMemo(() => puntoEquilibrio(resultado).mesCuota, [resultado])

  return (
    <div className="grafico">
      <p className="subtitulo">
        Cuánto de cada cuota va a interés y cuánto a capital (sin seguros, comisiones ni prepagos).
        {cruce !== null && ` Desde el mes ${cruce} pagas más capital que interés.`}
        {mesesPrepago.length > 0 && ' Las líneas punteadas marcan los meses con prepago.'}
      </p>
      <ResponsiveContainer width="100%" height={300}>
        <AreaChart data={datos} margin={{ top: 8, right: 16, bottom: 4, left: 8 }}>
          <CartesianGrid stroke={c['--grid']} vertical={false} />
          <XAxis
            dataKey="mes"
            type="number"
            domain={[1, 'dataMax']}
            ticks={ticksAnuales(datos.length).filter((t) => t > 0)}
            tickFormatter={(m) => `${m / 12}a`}
            stroke={c['--axis']}
            tick={{ fill: c['--text-secondary'], fontSize: 12 }}
          />
          <YAxis
            tickFormatter={(v) => dineroCorto(v, moneda)}
            stroke={c['--axis']}
            tick={{ fill: c['--text-secondary'], fontSize: 12 }}
            width={72}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null
              const d = payload[0].payload as (typeof datos)[number]
              return (
                <div className="tooltip">
                  <strong>Mes {d.mes}</strong>
                  <div>
                    <span className="punto" style={{ background: c['--capital'] }} /> Capital: {dinero(d.capital, moneda)}
                  </div>
                  <div>
                    <span className="punto" style={{ background: c['--interes'] }} /> Interés: {dinero(d.interes, moneda)} (
                    {d.pctInteres.toFixed(1)}%)
                  </div>
                  {d.prepago > 0 && <div>Prepago: {dinero(d.prepago, moneda)}</div>}
                </div>
              )
            }}
            cursor={{ stroke: c['--axis'] }}
          />
          {mesesPrepago.map((m) => (
            <ReferenceLine key={m} x={m} stroke={c['--axis']} strokeDasharray="3 3" />
          ))}
          <Area
            type="stepAfter"
            dataKey="capital"
            name="Capital"
            stackId="1"
            stroke={c['--capital']}
            fill={c['--capital']}
            fillOpacity={0.85}
            strokeWidth={0}
            isAnimationActive={false}
          />
          <Area
            type="stepAfter"
            dataKey="interes"
            name="Interés"
            stackId="1"
            stroke={c['--surface-1']}
            strokeWidth={2}
            fill={c['--interes']}
            fillOpacity={0.85}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
      <Leyenda
        items={[
          { nombre: 'Capital', color: c['--capital'] },
          { nombre: 'Interés', color: c['--interes'] },
        ]}
      />
    </div>
  )
}
