import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { Moneda, ResultadoSimulacion } from '../../lib/credito'
import type { MetricasEstrategia } from '../../lib/estrategias'
import { dinero, dineroCorto, ticksAnuales } from '../../lib/formato'
import { useColores, type Colores } from '../../lib/useColores'
import { Leyenda } from '../Leyenda'

type Metrica = 'saldo' | 'intereses' | 'pagado'

const METRICAS: { id: Metrica; nombre: string; descripcion: string }[] = [
  { id: 'saldo', nombre: 'Saldo pendiente', descripcion: 'Deuda restante al final de cada mes.' },
  {
    id: 'intereses',
    nombre: 'Intereses acumulados',
    descripcion: 'Intereses pagados hasta cada mes. Mientras más baja la curva, más ahorras.',
  },
  {
    id: 'pagado',
    nombre: 'Desembolso acumulado',
    descripcion: 'Todo lo que pagaste hasta cada mes (cuotas + prepagos). Muestra el ritmo de salida de dinero.',
  },
]

interface Props {
  base: ResultadoSimulacion
  metricas: MetricasEstrategia[]
  moneda: Moneda
}

const colorDe = (c: Colores, slot: number) => c[`--series-${(slot % 8) + 1}` as keyof Colores]

/** Serie mensual de la métrica; tras cancelar el crédito, el saldo termina y los acumulados se mantienen planos. */
function serie(r: ResultadoSimulacion, metrica: Metrica, meses: number): (number | null)[] {
  const out: (number | null)[] = [metrica === 'saldo' ? r.totales.prestamo : 0]
  let acum = 0
  for (let m = 1; m <= meses; m++) {
    const f = r.filas[m - 1]
    if (metrica === 'saldo') out.push(f ? f.saldoFinal : null)
    else {
      if (f) acum += metrica === 'intereses' ? f.interes : f.cuotaTotal + f.prepago
      out.push(acum)
    }
  }
  return out
}

export function GraficosEstrategias({ base, metricas, moneda }: Props) {
  const c = useColores()
  const [metrica, setMetrica] = useState<Metrica>('saldo')

  const datos = useMemo(() => {
    const meses = base.filas.length
    const sBase = serie(base, metrica, meses)
    const sEst = metricas.map((m) => serie(m.resultado, metrica, meses))
    return sBase.map((v, mes) => {
      const fila: Record<string, number | null> = { mes, base: v }
      metricas.forEach((m, k) => (fila[m.estrategia.id] = sEst[k][mes]))
      return fila
    })
  }, [base, metricas, metrica])

  const barras = metricas.map((m) => ({
    id: m.estrategia.id,
    nombre: m.estrategia.nombre,
    ahorro: m.ahorroIntereses,
    eficiencia: m.eficiencia,
    aporte: m.aporteExtra,
    color: colorDe(c, m.estrategia.slot),
  }))

  const leyenda = [
    { nombre: 'Sin prepagos', color: c['--text-secondary'] },
    ...metricas.map((m) => ({ nombre: m.estrategia.nombre, color: colorDe(c, m.estrategia.slot) })),
  ]
  const actual = METRICAS.find((x) => x.id === metrica)!

  return (
    <>
      <section className="panel">
        <div className="panel-cabecera">
          <h2>{actual.nombre}</h2>
          <div className="segmentado" role="tablist" aria-label="Métrica">
            {METRICAS.map((x) => (
              <button
                key={x.id}
                role="tab"
                aria-selected={metrica === x.id}
                className={metrica === x.id ? 'activo' : ''}
                onClick={() => setMetrica(x.id)}
              >
                {x.nombre}
              </button>
            ))}
          </div>
        </div>
        <p className="subtitulo">{actual.descripcion}</p>
        <div className="grafico">
          <ResponsiveContainer width="100%" height={340}>
            <LineChart data={datos} margin={{ top: 8, right: 16, bottom: 4, left: 8 }}>
              <CartesianGrid stroke={c['--grid']} vertical={false} />
              <XAxis
                dataKey="mes"
                type="number"
                domain={[0, 'dataMax']}
                ticks={ticksAnuales(datos.length - 1)}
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
                cursor={{ stroke: c['--axis'] }}
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null
                  const fila = payload[0].payload as Record<string, number | null>
                  const item = (nombre: string, color: string, v: number | null) => (
                    <div key={nombre}>
                      <span className="punto" style={{ background: color }} /> {nombre}:{' '}
                      {v === null ? 'crédito cancelado' : dinero(v, moneda, 0)}
                    </div>
                  )
                  return (
                    <div className="tooltip">
                      <strong>Mes {label}</strong>
                      {item('Sin prepagos', c['--text-secondary'], fila.base)}
                      {metricas.map((m) => item(m.estrategia.nombre, colorDe(c, m.estrategia.slot), fila[m.estrategia.id]))}
                    </div>
                  )
                }}
              />
              <Line
                type="monotone"
                dataKey="base"
                stroke={c['--text-secondary']}
                strokeWidth={2}
                strokeDasharray="6 4"
                dot={false}
                isAnimationActive={false}
              />
              {metricas.map((m) => (
                <Line
                  key={m.estrategia.id}
                  type="linear"
                  dataKey={m.estrategia.id}
                  stroke={colorDe(c, m.estrategia.slot)}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
          <Leyenda items={leyenda} />
        </div>
      </section>

      <section className="panel">
        <h2>Intereses ahorrados vs sin prepagos</h2>
        <p className="subtitulo">
          Cuánto interés te ahorra cada estrategia y cuánto rinde cada sol extra que aportas.
        </p>
        <div className="grafico">
          <ResponsiveContainer width="100%" height={Math.max(120, barras.length * 52 + 24)}>
            <BarChart data={barras} layout="vertical" margin={{ top: 4, right: 200, bottom: 4, left: 8 }} barCategoryGap={10}>
              <CartesianGrid stroke={c['--grid']} horizontal={false} />
              <XAxis
                type="number"
                tickFormatter={(v) => dineroCorto(v, moneda)}
                stroke={c['--axis']}
                tick={{ fill: c['--text-secondary'], fontSize: 12 }}
              />
              <YAxis
                type="category"
                dataKey="nombre"
                width={170}
                stroke={c['--axis']}
                tick={{ fill: c['--text-primary'], fontSize: 12 }}
              />
              <Tooltip
                cursor={{ fill: c['--grid'], opacity: 0.4 }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null
                  const b = payload[0].payload as (typeof barras)[number]
                  return (
                    <div className="tooltip">
                      <strong>{b.nombre}</strong>
                      <div>Intereses ahorrados: {dinero(b.ahorro, moneda, 0)}</div>
                      <div>Aporte extra: {dinero(b.aporte, moneda, 0)}</div>
                      <div>
                        Por cada {dinero(1, moneda, 0)}: {dinero(b.eficiencia, moneda)}
                      </div>
                    </div>
                  )
                }}
              />
              <Bar dataKey="ahorro" radius={[0, 4, 4, 0]} isAnimationActive={false}>
                {barras.map((b) => (
                  <Cell key={b.id} fill={b.color} />
                ))}
                <LabelList
                  dataKey="ahorro"
                  position="right"
                  content={(props) => {
                    const { x, y, width, height, index } = props as {
                      x: number
                      y: number
                      width: number
                      height: number
                      index: number
                    }
                    // Al cambiar de estrategias, Recharts puede renderizar con índices del set anterior.
                    const b = barras[index]
                    if (!b) return null
                    return (
                      <text
                        x={x + width + 8}
                        y={y + height / 2}
                        dominantBaseline="central"
                        fontSize={12}
                        fill={c['--text-secondary']}
                      >
                        {dinero(b.ahorro, moneda, 0)} · {dinero(b.eficiencia, moneda)} por {dinero(1, moneda, 0)}
                      </text>
                    )
                  }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </>
  )
}
