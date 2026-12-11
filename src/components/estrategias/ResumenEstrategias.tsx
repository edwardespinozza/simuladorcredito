import { puntoEquilibrio, type Moneda, type ResultadoSimulacion } from '../../lib/credito'
import { colorSlot, nombreModo, type MetricasEstrategia } from '../../lib/estrategias'
import { dinero, plazo } from '../../lib/formato'

interface Props {
  base: ResultadoSimulacion
  metricas: MetricasEstrategia[]
  moneda: Moneda
}

/**
 * Estrategias que ganan en una métrica. Las que quedan a menos de `tolerancia` del mejor valor
 * se consideran empatadas (p. ej. reducir plazo y reducir cuota + reinvertir).
 */
function ganadores(metricas: MetricasEstrategia[], valor: (m: MetricasEstrategia) => number, mayor: boolean, tolerancia: number) {
  if (metricas.length < 2) return []
  const valores = metricas.map(valor)
  const mejor = mayor ? Math.max(...valores) : Math.min(...valores)
  const g = metricas.filter((_, k) => Math.abs(valores[k] - mejor) <= tolerancia)
  return g.length === metricas.length ? [] : g // si todas empatan, nadie destaca
}

const nombres = (g: MetricasEstrategia[]) => {
  const n = g.map((m) => m.estrategia.nombre)
  return n.length === 1 ? n[0] : `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}`
}

export function ResumenEstrategias({ base, metricas, moneda }: Props) {
  const d = (x: number) => dinero(x, moneda, 0)
  const mesBaseEq = puntoEquilibrio(base).mesCuota
  const uno = dinero(1, moneda, 0)
  const conAporte = metricas.filter((m) => m.aporteExtra > 0)
  const gAhorro = ganadores(conAporte, (m) => m.ahorroTotal, true, 50)
  const gEficiencia = ganadores(conAporte, (m) => m.eficiencia, true, 0.005)
  const gRapida = ganadores(conAporte, (m) => m.meses, false, 0)
  const gLiquidez = ganadores(conAporte, (m) => m.desembolsoMaximo, false, 1)
  const insignia = (m: MetricasEstrategia, g: MetricasEstrategia[]) =>
    g.some((x) => x.estrategia.id === m.estrategia.id) ? <span className="insignia">mejor</span> : null
  /** Concordancia: "es la que más ahorra" / "empatan como las que más ahorran". */
  const frase = (g: MetricasEstrategia[], singular: string, plural: string) =>
    g.length > 1 ? `empatan como las que ${plural}` : `es la que ${singular}`

  return (
    <section className="panel">
      <h2>Comparación de estrategias</h2>
      {conAporte.length >= 2 && (
        <ul className="conclusiones">
          {gAhorro.length > 0 && (
            <li>
              <strong>{nombres(gAhorro)}</strong> {frase(gAhorro, 'más ahorra', 'más ahorran')} en total: {d(gAhorro[0].ahorroTotal)}{' '}
              (intereses, seguros y comisiones).
            </li>
          )}
          {gEficiencia.length > 0 && (
            <li>
              <strong>{nombres(gEficiencia)}</strong> {frase(gEficiencia, 'más rinde', 'más rinden')} por cada sol extra:{' '}
              {dinero(gEficiencia[0].eficiencia, moneda)} de interés ahorrado por cada {uno} aportado.
            </li>
          )}
          {gRapida.length > 0 && (
            <li>
              <strong>{nombres(gRapida)}</strong> {frase(gRapida, 'termina antes', 'terminan antes')}: en {plazo(gRapida[0].meses)} (
              {gRapida[0].mesesAhorrados} meses menos).
            </li>
          )}
          {gLiquidez.length > 0 && (
            <li>
              <strong>{nombres(gLiquidez)}</strong> {frase(gLiquidez, 'menos liquidez exige', 'menos liquidez exigen')}: nunca pagas más de{' '}
              {d(gLiquidez[0].desembolsoMaximo)} en un mes.
            </li>
          )}
        </ul>
      )}
      <div className="tabla-scroll">
        <table className="cronograma tabla-estrategias">
          <thead>
            <tr>
              <th>Estrategia</th>
              <th title="Dinero propio puesto además de la cuota. No incluye lo que se reinvierte de la cuota.">Aporte extra</th>
              <th>Plazo real</th>
              <th title="Mes desde el que la cuota paga más capital que interés">Equilibrio</th>
              <th title="Diferencia de total pagado vs sin prepagos: intereses, seguros, portes e ITF">Ahorro total</th>
              <th title="Interés ahorrado por cada unidad monetaria de aporte extra">Ahorro por {uno}</th>
              <th title="Mayor monto pagado en un solo mes (cuota + prepago)">Mayor pago mensual</th>
              <th>Intereses</th>
              <th title="Cuota obligatoria al final del crédito">Cuota final</th>
            </tr>
          </thead>
          <tbody>
            <tr className="fila-base">
              <td>
                <span className="celda-estrategia">
                  <span className="punto base" aria-hidden />
                  Sin prepagos
                </span>
              </td>
              <td>—</td>
              <td>{plazo(base.totales.meses)}</td>
              <td>{mesBaseEq !== null ? `Mes ${mesBaseEq}` : '—'}</td>
              <td>—</td>
              <td>—</td>
              <td>{d(base.filas[0]?.cuotaTotal ?? 0)}</td>
              <td>{d(base.totales.intereses)}</td>
              <td>{d(base.totales.cuotaFinal)}</td>
            </tr>
            {metricas.map((m) => (
              <tr key={m.estrategia.id}>
                <td>
                  <span className="celda-estrategia">
                    <span className="punto" style={{ background: colorSlot(m.estrategia.slot) }} aria-hidden />
                    <span>
                      {m.estrategia.nombre}
                      <small>{nombreModo(m.estrategia.modo)}</small>
                    </span>
                  </span>
                </td>
                <td>
                  {d(m.aporteExtra)}
                  {m.reinvertido > 0 && <small className="sub">+ {d(m.reinvertido)} reinvertido</small>}
                </td>
                <td>
                  {plazo(m.meses)}
                  {insignia(m, gRapida)}
                </td>
                <td>
                  {m.mesEquilibrio !== null ? `Mes ${m.mesEquilibrio}` : 'No se alcanza'}
                  {m.mesEquilibrio !== null && mesBaseEq !== null && m.mesEquilibrio < mesBaseEq && (
                    <small className="sub delta">{mesBaseEq - m.mesEquilibrio} meses antes</small>
                  )}
                </td>
                <td>
                  {d(m.ahorroTotal)}
                  {insignia(m, gAhorro)}
                </td>
                <td>
                  {m.aporteExtra > 0 ? dinero(m.eficiencia, moneda) : '—'}
                  {insignia(m, gEficiencia)}
                </td>
                <td>
                  {d(m.desembolsoMaximo)}
                  {insignia(m, gLiquidez)}
                </td>
                <td>{d(m.intereses)}</td>
                <td>{d(m.cuotaFinal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="nota">
        <strong>Aporte extra</strong> es el dinero que pones además de la cuota; con <em>reinvertir</em>, lo que baja la cuota
        se vuelve a prepagar pero no es dinero nuevo. <strong>Ahorro por {uno}</strong> permite comparar estrategias con
        aportes distintos. <strong>Mayor pago mensual</strong> muestra cuánta liquidez necesitas en el peor mes.
      </p>
    </section>
  )
}
