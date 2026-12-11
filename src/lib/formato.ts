import type { Moneda } from './credito'

const cache = new Map<string, Intl.NumberFormat>()

function fmt(key: string, opts: Intl.NumberFormatOptions) {
  let f = cache.get(key)
  if (!f) {
    f = new Intl.NumberFormat('es-PE', opts)
    cache.set(key, f)
  }
  return f
}

export const simbolo = (m: Moneda) => (m === 'PEN' ? 'S/' : 'US$')

export function dinero(x: number, m: Moneda, decimales = 2): string {
  const n = fmt(`d${decimales}`, { minimumFractionDigits: decimales, maximumFractionDigits: decimales }).format(x)
  return `${simbolo(m)} ${n}`
}

export function dineroCorto(x: number, m: Moneda): string {
  const n = fmt('c', { notation: 'compact', maximumFractionDigits: 1 }).format(x)
  return `${simbolo(m)} ${n}`
}

export function porcentaje(x: number, decimales = 2): string {
  return `${fmt(`p${decimales}`, { minimumFractionDigits: decimales, maximumFractionDigits: decimales }).format(x)}%`
}

export function plazo(meses: number): string {
  const a = Math.floor(meses / 12)
  const m = meses % 12
  const partes = []
  if (a) partes.push(`${a} ${a === 1 ? 'año' : 'años'}`)
  if (m) partes.push(`${m} ${m === 1 ? 'mes' : 'meses'}`)
  return partes.join(' ') || '0 meses'
}

/** Marcas del eje X en meses, espaciadas por años según la longitud del crédito. */
export function ticksAnuales(meses: number): number[] {
  const paso = meses > 240 ? 60 : meses > 120 ? 24 : 12
  const t: number[] = []
  for (let m = 0; m <= meses; m += paso) t.push(m)
  return t
}
