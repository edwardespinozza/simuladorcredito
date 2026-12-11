import type { Moneda, ResultadoSimulacion } from '../lib/credito'
import { ESCENARIOS } from '../lib/escenarios'
import { dinero, plazo, porcentaje } from '../lib/formato'

interface Props {
  resultados: ResultadoSimulacion[]
  moneda: Moneda
  tceaBase: number
  hayPrepagos: boolean
}

export function Comparacion({ resultados, moneda, tceaBase, hayPrepagos }: Props) {
  const base = resultados[0].totales
  return (
    <div className="tarjetas">
      {resultados.map((r, idx) => {
        const t = r.totales
        const esc = ESCENARIOS[idx]
        const ahorro = base.intereses - t.intereses
        const ahorroTotal = base.totalPagado - t.totalPagado
        const mesesMenos = base.meses - t.meses
        const atenuada = idx > 0 && !hayPrepagos
        return (
          <article key={r.modo} className={`tarjeta ${atenuada ? 'atenuada' : ''}`}>
            <header>
              <span className="punto" style={{ background: esc.color }} aria-hidden />
              <h3>{esc.nombre}</h3>
            </header>
            <dl>
              <div>
                <dt>Cuota inicial</dt>
                <dd>{dinero(t.cuotaInicial, moneda)}</dd>
              </div>
              {idx === 2 && (
                <div>
                  <dt>Cuota al final</dt>
                  <dd>{dinero(t.cuotaFinal, moneda)}</dd>
                </div>
              )}
              <div>
                <dt>Plazo real</dt>
                <dd>
                  {plazo(t.meses)}
                  {idx > 0 && mesesMenos > 0 && <span className="delta"> −{mesesMenos} meses</span>}
                </dd>
              </div>
              <div>
                <dt>Total intereses</dt>
                <dd>{dinero(t.intereses, moneda)}</dd>
              </div>
              <div>
                <dt>Seguros + portes + ITF</dt>
                <dd>{dinero(t.desgravamen + t.seguroInmueble + t.portes + t.itf, moneda)}</dd>
              </div>
              <div>
                <dt>Total pagado</dt>
                <dd>{dinero(t.totalPagado, moneda)}</dd>
              </div>
              {idx === 0 ? (
                <div>
                  <dt>TCEA</dt>
                  <dd>{porcentaje(tceaBase)}</dd>
                </div>
              ) : (
                <>
                  <div className="ahorro">
                    <dt>Ahorro en intereses</dt>
                    <dd>{dinero(ahorro, moneda)}</dd>
                  </div>
                  <div className="ahorro">
                    <dt title="Diferencia de total pagado: intereses, seguros, portes e ITF">Ahorro total</dt>
                    <dd>{dinero(ahorroTotal, moneda)}</dd>
                  </div>
                </>
              )}
            </dl>
          </article>
        )
      })}
    </div>
  )
}
