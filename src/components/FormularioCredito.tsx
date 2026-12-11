import type { Moneda, ParametrosCredito } from '../lib/credito'
import { montoPrestamo } from '../lib/credito'
import { dinero, porcentaje, simbolo } from '../lib/formato'
import { Campo } from './Campo'

interface Props {
  p: ParametrosCredito
  onChange: (p: ParametrosCredito) => void
}

export function FormularioCredito({ p, onChange }: Props) {
  const set = <K extends keyof ParametrosCredito>(k: K, v: ParametrosCredito[K]) => onChange({ ...p, [k]: v })
  const s = simbolo(p.moneda)
  const pctInicial = p.valorInmueble > 0 ? (p.cuotaInicial / p.valorInmueble) * 100 : 0

  return (
    <section className="panel">
      <h2>Crédito</h2>
      <div className="segmentado" role="radiogroup" aria-label="Moneda">
        {(['PEN', 'USD'] as Moneda[]).map((m) => (
          <button
            key={m}
            role="radio"
            aria-checked={p.moneda === m}
            className={p.moneda === m ? 'activo' : ''}
            onClick={() => set('moneda', m)}
          >
            {m === 'PEN' ? 'Soles (S/)' : 'Dólares (US$)'}
          </button>
        ))}
      </div>

      <div className="grid-campos">
        <Campo label="Valor del inmueble" prefijo={s} value={p.valorInmueble} step={1000} onChange={(v) => set('valorInmueble', v)} />
        <Campo
          label="Cuota inicial"
          prefijo={s}
          value={p.cuotaInicial}
          step={1000}
          onChange={(v) => set('cuotaInicial', v)}
          ayuda={`${porcentaje(pctInicial, 1)} del valor`}
        />
        <Campo label="TEA" sufijo="%" value={p.tea} step={0.05} onChange={(v) => set('tea', v)} />
        <Campo label="Plazo" sufijo="años" value={p.plazoAnios} step={1} min={1} onChange={(v) => set('plazoAnios', v)} />
      </div>

      <div className="resaltado">
        <span>Monto del préstamo</span>
        <strong>{dinero(montoPrestamo(p), p.moneda)}</strong>
      </div>

      <h3>Seguros y costos</h3>
      <div className="grid-campos">
        <Campo
          label="Desgravamen"
          sufijo="% mens."
          value={p.desgravamenMensual}
          step={0.001}
          onChange={(v) => set('desgravamenMensual', v)}
          ayuda="Sobre el saldo"
        />
        <Campo
          label="Seguro inmueble"
          sufijo="% mens."
          value={p.seguroInmuebleMensual}
          step={0.001}
          onChange={(v) => set('seguroInmuebleMensual', v)}
          ayuda="Sobre el valor del inmueble"
        />
        <Campo label="Portes / comisión" prefijo={s} value={p.portes} step={1} onChange={(v) => set('portes', v)} ayuda="Fijo mensual" />
        <Campo label="ITF" sufijo="%" value={p.itf} step={0.001} onChange={(v) => set('itf', v)} ayuda="Sobre cada pago" />
      </div>
    </section>
  )
}
