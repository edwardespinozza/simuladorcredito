import { useEffect, useState } from 'react'

const VARS = [
  '--series-1',
  '--series-2',
  '--series-3',
  '--series-4',
  '--series-5',
  '--series-6',
  '--series-7',
  '--series-8',
  '--text-primary',
  '--capital', '--interes', '--grid', '--axis', '--text-secondary', '--surface-1'] as const
export type Colores = Record<(typeof VARS)[number], string>

function leer(): Colores {
  const cs = getComputedStyle(document.documentElement)
  return Object.fromEntries(VARS.map((v) => [v, cs.getPropertyValue(v).trim()])) as Colores
}

/** Lee los colores de las variables CSS (cambian con el modo claro/oscuro) para pasarlos a Recharts. */
export function useColores(): Colores {
  const [c, setC] = useState(leer)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const h = () => setC(leer())
    mq.addEventListener('change', h)
    return () => mq.removeEventListener('change', h)
  }, [])
  return c
}
