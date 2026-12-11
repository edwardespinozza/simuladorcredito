import type { Moneda, PrepagoPuntual, PrepagoRecurrente } from '../lib/credito'
import { simbolo } from '../lib/formato'
import { Campo } from './Campo'

interface Props {
  moneda: Moneda
  puntuales: PrepagoPuntual[]
  recurrentes: PrepagoRecurrente[]
  onPuntuales: (v: PrepagoPuntual[]) => void
  onRecurrentes: (v: PrepagoRecurrente[]) => void
}

const nuevoId = () => Math.random().toString(36).slice(2, 9)

export function Prepagos(props: Props) {
  return (
    <section className="panel">
      <h2>Amortizaciones anticipadas</h2>
      <p className="nota">
        Se aplican al final del mes indicado, después de pagar la cuota. Se compara el efecto de reducir el plazo frente a
        reducir la cuota.
      </p>
      <EditorPrepagos {...props} />
    </section>
  )
}

/** Editor de prepagos puntuales y recurrentes, sin contenedor. */
export function EditorPrepagos({ moneda, puntuales, recurrentes, onPuntuales, onRecurrentes }: Props) {
  const s = simbolo(moneda)

  const editarP = (id: string, cambios: Partial<PrepagoPuntual>) =>
    onPuntuales(puntuales.map((x) => (x.id === id ? { ...x, ...cambios } : x)))
  const editarR = (id: string, cambios: Partial<PrepagoRecurrente>) =>
    onRecurrentes(recurrentes.map((x) => (x.id === id ? { ...x, ...cambios } : x)))

  return (
    <>
      <h3>Puntuales</h3>
      {puntuales.length === 0 && <p className="vacio">Sin prepagos puntuales.</p>}
      {puntuales.map((x) => (
        <div className="fila-prepago" key={x.id}>
          <Campo label="Mes" value={x.mes} min={1} onChange={(v) => editarP(x.id, { mes: v })} />
          <Campo label="Monto" prefijo={s} value={x.monto} step={1000} onChange={(v) => editarP(x.id, { monto: v })} />
          <button className="quitar" aria-label="Eliminar prepago" onClick={() => onPuntuales(puntuales.filter((y) => y.id !== x.id))}>
            ×
          </button>
        </div>
      ))}
      <button className="agregar" onClick={() => onPuntuales([...puntuales, { id: nuevoId(), mes: 12, monto: 10000 }])}>
        + Agregar prepago puntual
      </button>

      <h3>Recurrentes</h3>
      {recurrentes.length === 0 && <p className="vacio">Sin prepagos recurrentes.</p>}
      {recurrentes.map((x) => (
        <div className="fila-prepago recurrente" key={x.id}>
          <Campo label="Monto" prefijo={s} value={x.monto} step={500} onChange={(v) => editarR(x.id, { monto: v })} />
          <Campo label="Cada" sufijo="meses" value={x.cadaMeses} min={1} onChange={(v) => editarR(x.id, { cadaMeses: v })} />
          <Campo label="Desde mes" value={x.desdeMes} min={1} onChange={(v) => editarR(x.id, { desdeMes: v })} />
          <Campo label="Hasta mes" value={x.hastaMes} onChange={(v) => editarR(x.id, { hastaMes: v })} ayuda="0 = hasta el final" />
          <button className="quitar" aria-label="Eliminar prepago" onClick={() => onRecurrentes(recurrentes.filter((y) => y.id !== x.id))}>
            ×
          </button>
        </div>
      ))}
      <button
        className="agregar"
        onClick={() => onRecurrentes([...recurrentes, { id: nuevoId(), monto: 2000, cadaMeses: 6, desdeMes: 6, hastaMes: 0 }])}
      >
        + Agregar prepago recurrente
      </button>
    </>
  )
}
