import type { Moneda, ResultadoSimulacion } from '../lib/credito'
import { dinero } from '../lib/formato'

interface Props {
  resultado: ResultadoSimulacion
  moneda: Moneda
}

export function Cronograma({ resultado, moneda }: Props) {
  const d = (x: number) => dinero(x, moneda).replace(/^\S+\s/, '')
  const t = resultado.totales
  const totalAmortizacion = resultado.filas.reduce((a, f) => a + f.amortizacion, 0)
  const totalCuotas = resultado.filas.reduce((a, f) => a + f.cuotaTotal, 0)
  return (
    <div className="tabla-scroll">
      <table className="cronograma">
        <thead>
          <tr>
            <th>Mes</th>
            <th>Saldo inicial</th>
            <th>Amortización</th>
            <th>Interés</th>
            <th>Desgrav.</th>
            <th>Seg. inmueble</th>
            <th>Portes</th>
            <th>Cuota total</th>
            <th>ITF</th>
            <th>Prepago</th>
            <th>Saldo final</th>
          </tr>
        </thead>
        <tbody>
          {resultado.filas.map((f) => (
            <tr key={f.mes} className={f.prepago > 0 ? 'con-prepago' : ''}>
              <td>{f.mes}</td>
              <td>{d(f.saldoInicial)}</td>
              <td>{d(f.amortizacion)}</td>
              <td>{d(f.interes)}</td>
              <td>{d(f.desgravamen)}</td>
              <td>{d(f.seguroInmueble)}</td>
              <td>{d(f.portes)}</td>
              <td className="fuerte">{d(f.cuotaTotal)}</td>
              <td>{d(f.itf)}</td>
              <td>{f.prepago > 0 ? d(f.prepago) : '—'}</td>
              <td>{d(f.saldoFinal)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>Total</td>
            <td />
            <td>{d(totalAmortizacion)}</td>
            <td>{d(t.intereses)}</td>
            <td>{d(t.desgravamen)}</td>
            <td>{d(t.seguroInmueble)}</td>
            <td>{d(t.portes)}</td>
            <td>{d(totalCuotas)}</td>
            <td>{d(t.itf)}</td>
            <td>{d(t.prepagos)}</td>
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  )
}
