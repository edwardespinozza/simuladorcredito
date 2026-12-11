import { useMemo, useState, type ReactNode } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { puntoEquilibrio, type PuntoEquilibrio, type ResultadoSimulacion } from '../lib/credito'
import { plazo, ticksAnuales } from '../lib/formato'
import { useColores } from '../lib/useColores'
import { Leyenda } from './Leyenda'

export type VistaEquilibrio = 'cuota' | 'acumulado'

export interface SerieEquilibrio {
  id: string
  nombre: string
  /** Color ya resuelto (hex), para Recharts */
  color: string
  resultado: ResultadoSimulacion
}

interface Props {
  /** La primera serie es la referencia (sin prepagos): se dibuja punteada y las demás se comparan contra ella. */
  series: SerieEquilibrio[]
  /** Nota opcional bajo el gráfico, según la vista y los meses de equilibrio de cada serie. */
  nota?: (vista: VistaEquilibrio, meses: (number | null)[]) => ReactNode
}

const VISTAS: { id: VistaEquilibrio; nombre: string; descripcion: string }[] = [
  {
    id: 'cuota',
    nombre: 'Por cuota',
    descripcion: '% de cada cuota (capital + interés) que va a capital. El equilibrio es el primer mes en que supera el 50%.',
  },
  {
    id: 'acumulado',
    nombre: 'Acumulado',
    descripcion:
      '% de todo lo pagado hasta ese mes (cuotas + prepagos, sin seguros) que fue a capital. El equilibrio es cuando lo abonado a capital alcanza a lo pagado en intereses.',
  },
]

const mesSegun = (e: PuntoEquilibrio, v: VistaEquilibrio) => (v === 'cuota' ? e.mesCuota : e.mesAcumulado)

export function PanelEquilibrio({ series, nota }: Props) {
  const c = useColores()
  const [vista, setVista] = useState<VistaEquilibrio>('cuota')
  const comparando = series.length > 1

  const equilibrios = useMemo(() => series.map((s) => puntoEquilibrio(s.resultado)), [series])
  const meses = equilibrios.map((e) => mesSegun(e, vista))
  const clave = vista === 'cuota' ? 'pctCapitalCuota' : 'pctCapitalAcumulado'

  const datos = useMemo(() => {
    const n = Math.max(...equilibrios.map((e) => e.serie.length))
    return Array.from({ length: n }, (_, m) => {
      const fila: Record<string, number | null> = { mes: m + 1 }
      equilibrios.forEach((e, k) => {
        fila[`e${k}`] = e.serie[m]?.[clave] ?? null
      })
      return fila
    })
  }, [equilibrios, clave])

  const mesBase = meses[0]
  const vistaActual = VISTAS.find((v) => v.id === vista)!
  const indices = series.map((_, k) => k)

  return (
    <section className="panel">
      <div className="panel-cabecera">
        <h2>Punto de equilibrio: capital vs interés</h2>
        <div className="segmentado" role="tablist" aria-label="Tipo de equilibrio">
          {VISTAS.map((v) => (
            <button
              key={v.id}
              role="tab"
              aria-selected={vista === v.id}
              className={vista === v.id ? 'activo' : ''}
              onClick={() => setVista(v.id)}
            >
              {v.nombre}
            </button>
          ))}
        </div>
      </div>
      <p className="subtitulo">{vistaActual.descripcion}</p>

      <div className="equilibrio-stats">
        {series.map((s, k) => {
          const mes = meses[k]
          const diff = mes !== null && mesBase !== null ? mesBase - mes : null
          return (
            <div key={s.id} className="equilibrio-stat">
              <span className="equilibrio-nombre">
                <span className={`punto ${k === 0 && comparando ? 'base' : ''}`} style={k === 0 && comparando ? { borderColor: s.color } : { background: s.color }} aria-hidden />
                {s.nombre}
              </span>
              {mes !== null ? (
                <>
                  <strong>Mes {mes}</strong>
                  <span className="equilibrio-detalle">
                    {plazo(mes)}
                    {k > 0 && diff !== null && diff > 0 && <span className="delta"> · {diff} meses antes</span>}
                    {k > 0 && diff !== null && diff < 0 && <span> · {-diff} meses después</span>}
                    {k > 0 && diff === 0 && <span> · igual que sin prepagos</span>}
                    {k > 0 && mesBase === null && <span className="delta"> · sin prepagos no se alcanza</span>}
                  </span>
                </>
              ) : (
                <>
                  <strong>No se alcanza</strong>
                  <span className="equilibrio-detalle">
                    {vista === 'cuota'
                      ? `El crédito se cancela antes, en el mes ${s.resultado.totales.meses}`
                      : 'En total pagas más intereses que capital'}
                  </span>
                </>
              )}
            </div>
          )
        })}
      </div>

      <div className="grafico">
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={datos} margin={{ top: 8, right: 16, bottom: 4, left: 8 }}>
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
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              tickFormatter={(v) => `${v}%`}
              stroke={c['--axis']}
              tick={{ fill: c['--text-secondary'], fontSize: 12 }}
              width={48}
            />
            <ReferenceLine
              y={50}
              stroke={c['--text-secondary']}
              strokeDasharray="4 4"
              label={{ value: 'Equilibrio 50%', position: 'insideTopLeft', fill: c['--text-secondary'], fontSize: 12 }}
            />
            <Tooltip
              cursor={{ stroke: c['--axis'] }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null
                return (
                  <div className="tooltip">
                    <strong>Mes {label}</strong>
                    {series.map((s, k) => {
                      const v = payload[0].payload[`e${k}`] as number | null
                      return (
                        <div key={s.id}>
                          <span className="punto" style={{ background: s.color }} /> {s.nombre}:{' '}
                          {v === null ? 'crédito cancelado' : `${v.toFixed(1)}% a capital`}
                        </div>
                      )
                    })}
                  </div>
                )
              }}
            />
            {/* Orden de dibujo: cada serie encima de las anteriores (si coinciden, la que termina antes queda visible
                sobre la que sigue) y la referencia al final, punteada, para verse sobre cualquiera. */}
            {[...indices.slice(1), 0].map((k) => (
              <Line
                key={series[k].id}
                type="monotone"
                dataKey={`e${k}`}
                stroke={series[k].color}
                strokeWidth={2}
                strokeDasharray={k === 0 && comparando ? '6 4' : undefined}
                dot={false}
                activeDot={{ r: 4 }}
                isAnimationActive={false}
              />
            ))}
            {indices.map((k) => {
              const mes = meses[k]
              if (mes === null) return null
              // Referencia como anillo (debajo) y el resto relleno encima: si coinciden se ven ambos.
              const anillo = k === 0 && comparando
              return (
                <ReferenceDot
                  key={`d${series[k].id}`}
                  x={mes}
                  y={datos[mes - 1]?.[`e${k}`] ?? 50}
                  r={anillo ? 8 : 5}
                  fill={anillo ? c['--surface-1'] : series[k].color}
                  stroke={anillo ? series[k].color : c['--surface-1']}
                  strokeWidth={2}
                />
              )
            })}
          </LineChart>
        </ResponsiveContainer>
        {comparando && <Leyenda items={series.map((s) => ({ nombre: s.nombre, color: s.color }))} />}
      </div>

      {nota?.(vista, meses)}
    </section>
  )
}
