import { useEffect, useMemo, useState } from 'react'
import { Comparacion } from './components/Comparacion'
import { Cronograma } from './components/Cronograma'
import { FormularioCredito } from './components/FormularioCredito'
import { GraficoComposicion } from './components/GraficoComposicion'
import { GraficoEquilibrio } from './components/GraficoEquilibrio'
import { GraficoSaldo } from './components/GraficoSaldo'
import { Prepagos } from './components/Prepagos'
import { EquilibrioEstrategias } from './components/estrategias/EquilibrioEstrategias'
import { GraficosEstrategias } from './components/estrategias/GraficosEstrategias'
import { ListaEstrategias } from './components/estrategias/ListaEstrategias'
import { ResumenEstrategias } from './components/estrategias/ResumenEstrategias'
import {
  mapaPrepagos,
  simular,
  tcea,
  type ModoPrepago,
  type ParametrosCredito,
  type PrepagoPuntual,
  type PrepagoRecurrente,
} from './lib/credito'
import { ESCENARIOS } from './lib/escenarios'
import { EJEMPLOS, evaluarEstrategia, type Estrategia } from './lib/estrategias'

type Vista = 'simulador' | 'estrategias'

interface Estado {
  params: ParametrosCredito
  puntuales: PrepagoPuntual[]
  recurrentes: PrepagoRecurrente[]
  estrategias: Estrategia[]
}

const INICIAL: Estado = {
  params: {
    moneda: 'PEN',
    valorInmueble: 400000,
    cuotaInicial: 80000,
    tea: 9,
    plazoAnios: 20,
    desgravamenMensual: 0.028,
    seguroInmuebleMensual: 0.025,
    portes: 10,
    itf: 0.005,
  },
  puntuales: [{ id: 'p1', mes: 24, monto: 20000 }],
  recurrentes: [{ id: 'r1', monto: 3000, cadaMeses: 12, desdeMes: 12, hastaMes: 0 }],
  estrategias: EJEMPLOS[0].crear(),
}

const CLAVE = 'simulador-hipotecario-v1'

function cargar(): Estado {
  try {
    const raw = localStorage.getItem(CLAVE)
    if (raw) {
      const e = JSON.parse(raw) as Estado
      return { ...INICIAL, ...e, params: { ...INICIAL.params, ...e.params }, estrategias: e.estrategias ?? INICIAL.estrategias }
    }
  } catch {
    /* estado corrupto: usar valores iniciales */
  }
  return INICIAL
}

export default function App() {
  const [estado, setEstado] = useState<Estado>(cargar)
  const [seleccion, setSeleccion] = useState<ModoPrepago>('reducirPlazo')
  const [vista, setVista] = useState<Vista>(() => (localStorage.getItem(`${CLAVE}-vista`) as Vista) || 'simulador')
  const { params, puntuales, recurrentes, estrategias } = estado

  useEffect(() => {
    localStorage.setItem(CLAVE, JSON.stringify(estado))
  }, [estado])
  useEffect(() => {
    localStorage.setItem(`${CLAVE}-vista`, vista)
  }, [vista])

  const { resultados, tceaBase, hayPrepagos } = useMemo(() => {
    const n = Math.round(params.plazoAnios * 12)
    const mapa = mapaPrepagos(puntuales, recurrentes, n)
    const resultados = ESCENARIOS.map((e) => simular(params, mapa, e.modo))
    return { resultados, tceaBase: tcea(resultados[0]), hayPrepagos: mapa.size > 0 }
  }, [params, puntuales, recurrentes])

  const metricas = useMemo(
    () => (vista === 'estrategias' ? estrategias.map((e) => evaluarEstrategia(params, e, resultados[0])) : []),
    [vista, estrategias, params, resultados],
  )

  const modoVisible: ModoPrepago = hayPrepagos ? seleccion : 'ninguno'
  const resultadoSel = resultados.find((r) => r.modo === modoVisible)!
  const prestamoValido = resultados[0].totales.prestamo > 0

  return (
    <div className="app">
      <header className="cabecera">
        <div>
          <h1>Simulador de crédito hipotecario</h1>
          <p>Método francés · cuotas mensuales · TEA → TEM · Perú</p>
        </div>
        <button className="secundario" onClick={() => setEstado(INICIAL)}>
          Restablecer valores
        </button>
      </header>

      <div className="segmentado tabs-principal" role="tablist" aria-label="Sección">
        <button role="tab" aria-selected={vista === 'simulador'} className={vista === 'simulador' ? 'activo' : ''} onClick={() => setVista('simulador')}>
          Simulador
        </button>
        <button role="tab" aria-selected={vista === 'estrategias'} className={vista === 'estrategias' ? 'activo' : ''} onClick={() => setVista('estrategias')}>
          Comparar estrategias
        </button>
      </div>

      <div className="layout">
        <aside className="columna-form">
          <FormularioCredito p={params} onChange={(p) => setEstado((e) => ({ ...e, params: p }))} />
          {vista === 'simulador' ? (
            <Prepagos
              moneda={params.moneda}
              puntuales={puntuales}
              recurrentes={recurrentes}
              onPuntuales={(v) => setEstado((e) => ({ ...e, puntuales: v }))}
              onRecurrentes={(v) => setEstado((e) => ({ ...e, recurrentes: v }))}
            />
          ) : (
            <ListaEstrategias
              moneda={params.moneda}
              estrategias={estrategias}
              onChange={(v) => setEstado((e) => ({ ...e, estrategias: v }))}
            />
          )}
        </aside>

        <main className="columna-resultados">
          {!prestamoValido ? (
            <section className="panel">
              <p>La cuota inicial cubre todo el valor del inmueble: no hay monto a financiar.</p>
            </section>
          ) : vista === 'estrategias' ? (
            estrategias.length === 0 ? (
              <section className="panel">
                <p>Agrega una estrategia o carga un ejemplo para empezar a comparar.</p>
              </section>
            ) : (
              <>
                <ResumenEstrategias base={resultados[0]} metricas={metricas} moneda={params.moneda} />
                <GraficosEstrategias base={resultados[0]} metricas={metricas} moneda={params.moneda} />
                <EquilibrioEstrategias base={resultados[0]} metricas={metricas} />
              </>
            )
          ) : (
            <>
              <Comparacion resultados={resultados} moneda={params.moneda} tceaBase={tceaBase} hayPrepagos={hayPrepagos} />
              {!hayPrepagos && (
                <p className="nota">Agrega amortizaciones anticipadas para comparar los escenarios de reducir plazo y reducir cuota.</p>
              )}

              <GraficoSaldo resultados={resultados} moneda={params.moneda} hayPrepagos={hayPrepagos} />

              <GraficoEquilibrio resultados={resultados} hayPrepagos={hayPrepagos} />

              <section className="panel">
                <div className="panel-cabecera">
                  <h2>Interés vs capital</h2>
                  {hayPrepagos && (
                    <div className="segmentado" role="tablist" aria-label="Escenario">
                      {ESCENARIOS.map((e) => (
                        <button
                          key={e.modo}
                          role="tab"
                          aria-selected={seleccion === e.modo}
                          className={seleccion === e.modo ? 'activo' : ''}
                          onClick={() => setSeleccion(e.modo)}
                        >
                          {e.nombre}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <GraficoComposicion resultado={resultadoSel} moneda={params.moneda} />
                <h3>Cronograma</h3>
                <Cronograma resultado={resultadoSel} moneda={params.moneda} />
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  )
}
