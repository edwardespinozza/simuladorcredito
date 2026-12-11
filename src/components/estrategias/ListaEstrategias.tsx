import type { Moneda } from '../../lib/credito'
import {
  EJEMPLOS,
  MAX_ESTRATEGIAS,
  MODOS,
  colorSlot,
  nombreModo,
  nuevoId,
  slotLibre,
  type Estrategia,
  type ModoEstrategia,
} from '../../lib/estrategias'
import { EditorPrepagos } from '../Prepagos'

interface Props {
  moneda: Moneda
  estrategias: Estrategia[]
  onChange: (e: Estrategia[]) => void
}

export function ListaEstrategias({ moneda, estrategias, onChange }: Props) {
  const editar = (id: string, cambios: Partial<Estrategia>) =>
    onChange(estrategias.map((e) => (e.id === id ? { ...e, ...cambios } : e)))
  const lleno = estrategias.length >= MAX_ESTRATEGIAS

  const agregar = () =>
    onChange([
      ...estrategias,
      {
        id: nuevoId(),
        nombre: `Estrategia ${estrategias.length + 1}`,
        slot: slotLibre(estrategias),
        modo: 'reducirPlazo',
        puntuales: [],
        recurrentes: [{ id: nuevoId(), monto: 1000, cadaMeses: 1, desdeMes: 1, hastaMes: 0 }],
      },
    ])

  const duplicar = (e: Estrategia) =>
    onChange([
      ...estrategias,
      {
        ...e,
        id: nuevoId(),
        nombre: `${e.nombre} (copia)`,
        slot: slotLibre(estrategias),
        puntuales: e.puntuales.map((p) => ({ ...p, id: nuevoId() })),
        recurrentes: e.recurrentes.map((r) => ({ ...r, id: nuevoId() })),
      },
    ])

  return (
    <section className="panel">
      <h2>Estrategias</h2>
      <p className="nota">
        Cada estrategia tiene sus propios prepagos y su forma de aplicarlos. Todas se comparan contra no hacer prepagos,
        con los mismos datos del crédito.
      </p>

      <h3>Cargar un ejemplo</h3>
      <div className="ejemplos">
        {EJEMPLOS.map((ej) => (
          <button key={ej.id} className="ejemplo" onClick={() => onChange(ej.crear())} title={ej.descripcion}>
            <strong>{ej.nombre}</strong>
            <span>{ej.descripcion}</span>
          </button>
        ))}
      </div>

      <h3>Tus estrategias ({estrategias.length}/{MAX_ESTRATEGIAS})</h3>
      {estrategias.map((e) => (
        <details key={e.id} className="estrategia" open={estrategias.length <= 2}>
          <summary>
            <span className="punto" style={{ background: colorSlot(e.slot) }} aria-hidden />
            <span className="estrategia-nombre">{e.nombre}</span>
            <span className="estrategia-modo">{nombreModo(e.modo)}</span>
          </summary>
          <div className="estrategia-cuerpo">
            <label className="campo">
              <span className="campo-label">Nombre</span>
              <span className="campo-input">
                <input type="text" value={e.nombre} onChange={(ev) => editar(e.id, { nombre: ev.target.value })} />
              </span>
            </label>
            <label className="campo">
              <span className="campo-label">Cómo aplicar los prepagos</span>
              <span className="campo-input">
                <select value={e.modo} onChange={(ev) => editar(e.id, { modo: ev.target.value as ModoEstrategia })}>
                  {MODOS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nombre}
                    </option>
                  ))}
                </select>
              </span>
              <span className="campo-ayuda">{MODOS.find((m) => m.id === e.modo)!.ayuda}</span>
            </label>
            <EditorPrepagos
              moneda={moneda}
              puntuales={e.puntuales}
              recurrentes={e.recurrentes}
              onPuntuales={(v) => editar(e.id, { puntuales: v })}
              onRecurrentes={(v) => editar(e.id, { recurrentes: v })}
            />
            <div className="estrategia-acciones">
              <button className="secundario" disabled={lleno} onClick={() => duplicar(e)}>
                Duplicar
              </button>
              <button className="secundario peligro" onClick={() => onChange(estrategias.filter((x) => x.id !== e.id))}>
                Eliminar estrategia
              </button>
            </div>
          </div>
        </details>
      ))}
      <button className="agregar" disabled={lleno} onClick={agregar}>
        {lleno ? `Máximo ${MAX_ESTRATEGIAS} estrategias` : '+ Agregar estrategia'}
      </button>
    </section>
  )
}
