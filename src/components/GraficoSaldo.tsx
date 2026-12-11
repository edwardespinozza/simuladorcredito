import { useMemo } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Moneda, ResultadoSimulacion } from '../lib/credito'
import { ESCENARIOS } from '../lib/escenarios'
import { dinero, dineroCorto } from '../lib/formato'
import { ticksAnuales } from '../lib/formato'
import { useColores } from '../lib/useColores'
import { Leyenda } from './Leyenda'

interface Props {
  resultados: ResultadoSimulacion[]
  moneda: Moneda
  hayPrepagos: boolean
}

export function GraficoSaldo({ resultados, moneda, hayPrepagos }: Props) {
  const c = useColores()
  const colores = [c['--series-1'], c['--series-2'], c['--series-3']]
  const visibles = hayPrepagos ? [0, 1, 2] : [0]

  const datos = useMemo(() => {
    const n = resultados[0].filas.length
    const filas: Record<string, number | null>[] = [{ mes: 0, s0: resultados[0].totales.prestamo, s1: resultados[1].totales.prestamo, s2: resultados[2].totales.prestamo }]
    for (let m = 1; m <= n; m++) {
      const fila: Record<string, number | null> = { mes: m }
      resultados.forEach((r, i) => {
        const f = r.filas[m - 1]
        // Tras cancelar el crédito (la última fila ya llega a 0), la línea termina.
        fila[`s${i}`] = f ? f.saldoFinal : null
      })
      filas.push(fila)
    }
    return filas
  }, [resultados])

  return (
    <section className="panel">
      <h2>Saldo pendiente</h2>
      <p className="subtitulo">Deuda restante al final de cada mes{hayPrepagos ? ', por escenario' : ''}.</p>
      <div className="grafico">
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={datos} margin={{ top: 8, right: 16, bottom: 4, left: 8 }}>
            <CartesianGrid stroke={c['--grid']} vertical={false} />
            <XAxis
              dataKey="mes"
              type="number"
              domain={[0, 'dataMax']}
              tickFormatter={(m) => `${Math.round(m / 12)}a`}
              ticks={ticksAnuales(datos.length - 1)}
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
              formatter={(v, name) => [dinero(Number(v), moneda), name]}
              labelFormatter={(m) => `Mes ${m}`}
              contentStyle={{ background: c['--surface-1'], borderRadius: 8, border: `1px solid ${c['--grid']}` }}
              cursor={{ stroke: c['--axis'] }}
            />
            {visibles.map((i) => (
              <Line
                key={i}
                type="monotone"
                dataKey={`s${i}`}
                name={ESCENARIOS[i].nombre}
                stroke={colores[i]}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
                isAnimationActive={false}
                connectNulls={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
        {visibles.length > 1 && <Leyenda items={visibles.map((i) => ({ nombre: ESCENARIOS[i].nombre, color: colores[i] }))} />}
      </div>
    </section>
  )
}
