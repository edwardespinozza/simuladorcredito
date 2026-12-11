import { useState } from 'react'

interface Props {
  label: string
  value: number
  onChange: (v: number) => void
  sufijo?: string
  prefijo?: string
  step?: number
  min?: number
  ayuda?: string
}

/** Input numérico que permite editar libremente y solo propaga valores válidos. */
export function Campo({ label, value, onChange, sufijo, prefijo, step = 1, min = 0, ayuda }: Props) {
  const [texto, setTexto] = useState(String(value))
  const [previo, setPrevio] = useState(value)
  // Si el valor cambia desde fuera (p. ej. "Restablecer"), sincronizar el texto.
  if (value !== previo) {
    setPrevio(value)
    if (Number(texto) !== value) setTexto(String(value))
  }

  return (
    <label className="campo">
      <span className="campo-label">{label}</span>
      <span className="campo-input">
        {prefijo && <span className="afijo">{prefijo}</span>}
        <input
          type="number"
          inputMode="decimal"
          value={texto}
          step={step}
          min={min}
          onChange={(e) => {
            setTexto(e.target.value)
            const n = Number(e.target.value)
            if (e.target.value !== '' && Number.isFinite(n) && n >= min) onChange(n)
          }}
        />
        {sufijo && <span className="afijo">{sufijo}</span>}
      </span>
      {ayuda && <span className="campo-ayuda">{ayuda}</span>}
    </label>
  )
}
