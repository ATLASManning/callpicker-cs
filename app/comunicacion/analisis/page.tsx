'use client'

/**
 * SUBMÓDULO — Observaciones del registro de comunicaciones
 * ========================================================
 *
 * Instrucción del 9 dic 2026: lo que se encuentre al leer el registro de
 * comunicaciones va en un submódulo con sus comentarios, NO alterando el
 * reporte de tickets. El reporte de tickets es una fuente institucional con
 * su carga semanal; el hecho de que sólo exporte cerrados es una propiedad
 * de ESA fuente, no un defecto que este módulo venga a arreglar.
 *
 * ── DE DÓNDE SALE ─────────────────────────────────────────────────────────
 *
 * Las siete reglas viven en `lib/comunicaciones-analisis.ts` y esta pantalla
 * no decide ninguna: pinta lo que esa función devuelve. El guion de consola
 * `npm run reanaliza:comunicaciones` sale de la misma función, así que las
 * dos salidas no pueden divergir. Dos implementaciones de la misma regla dan
 * cifras distintas en un mes y nadie sabe cuál creer.
 *
 * ── CONTRASTE ─────────────────────────────────────────────────────────────
 *
 * Esta página es ISLA CLARA: no tiene ni una `.cp-card`, así que la letra va
 * OSCURA. Las pastillas se CALCULAN con `lib/contraste.ts` contra el fondo
 * real, nunca se eligen a ojo: el ámbar `#F59E0B` sobre blanco mide 1.93:1.
 * Medido en `npm run mide:pastillas-comunicacion`.
 * Ver [[atlas-dashboard-contrast-architecture]].
 *
 * NO ESCRIBE NADA. Ni `cuentas.estado`, ni alertas, ni contactos.
 */

import { useCallback, useEffect, useMemo, useState } from 'react'
import PageHeader from '@/components/PageHeader'
import { ArrowLeft, ExternalLink, AlertTriangle } from 'lucide-react'

import { ligaConector } from '@/lib/comunicaciones-liga'
import { pastillaClara } from '@/lib/contraste'

const INK   = '#202E3B'
const INK_M = '#3D4B5C'
const AZUL  = '#2696F1'
const BORDE = '#E3E9F0'
const FONDO = '#F5F8FB'

/* ── Lo que sirve la ruta ─────────────────────────────────────────────────── */

interface Ticket {
  folio: string
  estado: string
  abiertoEn: string | null
  asunto: string
  clase: string
  dias: number | null
}

interface Observacion {
  clase: string
  cuentaId: string | null
  consecutivo: string | null
  empresa: string
  asesor: string | null
  cid: string
  mrr: number | null
  comentario: string
  tickets: Ticket[]
}

interface Analisis {
  cortadoEn: string
  observaciones: Observacion[]
  noMedibles: { cid: string; motivo: string | null }[]
  cuentasBarridas: number
  cuentasConcluidas: number
}

/* Los rótulos se duplican aquí a propósito y SÓLO los rótulos: importar el
   módulo de análisis arrastraría `lib/supabase.ts` al paquete del navegador.
   Las REGLAS no se duplican — ésas viajan dentro de cada `comentario`. */
const TITULO: Record<string, string> = {
  'verde-con-baja':         'Verde con petición de baja abierta',
  'baja-sin-episodio':      'Petición de baja sin episodio de riesgo',
  'defecto-de-producto':    'Defecto de producto reportado',
  'dormida-que-habla':      'Dormida que sigue hablando',
  'silencio-que-no-era':    'Silencio que no era silencio',
  'contactos-sin-capturar': 'Contactos que no se han capturado',
  'fuera-de-cartera':       'CID con comunicaciones fuera de cartera',
}

/* El tono de cada clase. Se CALCULA contra la tarjeta blanca; los hex crudos
   son semillas, no colores de pantalla. */
const SEMILLA: Record<string, string> = {
  'verde-con-baja':         '#DC2626',
  'baja-sin-episodio':      '#DC2626',
  'defecto-de-producto':    '#D97706',
  'dormida-que-habla':      '#D97706',
  'silencio-que-no-era':    '#1D6CAA',
  'contactos-sin-capturar': '#0F766E',
  'fuera-de-cartera':       '#1D6CAA',
}

export default function AnalisisComunicacionPage() {
  const [a, setA] = useState<Analisis | null>(null)
  const [falla, setFalla] = useState<string | null>(null)
  const [cargando, setCargando] = useState(true)
  const [clase, setClase] = useState<string>('')

  const cargar = useCallback(async () => {
    setCargando(true)
    try {
      const r = await fetch('/api/comunicaciones/analisis')
      const j = await r.json()
      if (!r.ok || j?.error) {
        setFalla(String(j?.detalle ?? j?.error ?? `la consulta respondió ${r.status}`))
      } else {
        setA(j as Analisis)
        setFalla(null)
      }
    } catch (e) {
      setFalla(e instanceof Error ? e.message : 'no respondió')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => { cargar() }, [cargar])

  const clases = useMemo(() => {
    if (!a) return []
    const m = new Map<string, number>()
    for (const o of a.observaciones) m.set(o.clase, (m.get(o.clase) ?? 0) + 1)
    /* El orden lo decidió la librería y aquí se respeta: lo que pide salir,
       luego lo roto, luego la ceguera. */
    const vistas: string[] = []
    for (const o of a.observaciones) if (!vistas.includes(o.clase)) vistas.push(o.clase)
    return vistas.map(c => [c, m.get(c) ?? 0] as [string, number])
  }, [a])

  const visibles = useMemo(
    () => (a ? a.observaciones.filter(o => !clase || o.clase === clase) : []),
    [a, clase],
  )

  const dinero = (v: number | null) =>
    v === null ? 'sin importe medido' : `$${Math.round(v).toLocaleString('es-MX')}`

  /* Suma SÓLO lo medido y DECLARA lo que dejó fuera. Un total que trata un
     no-medido como cero miente hacia abajo. [[feedback-cero-sin-medicion]] */
  const total = useMemo(() => {
    const con = visibles.filter(o => o.mrr !== null)
    return {
      suma: con.reduce((t, o) => t + (o.mrr ?? 0), 0),
      con: con.length,
      sin: visibles.length - con.length,
      cuentas: new Set(visibles.map(o => o.cuentaId ?? `cid:${o.cid}`)).size,
    }
  }, [visibles])

  return (
    <div style={{ background: FONDO, minHeight: '100vh' }}>
      <PageHeader
        title="Observaciones del registro de comunicaciones"
        subtitle="Dónde lo que concluye el tablero deja de sostenerse al entrar el registro de todo Callpicker"
      />

      <div style={{ padding: '0 24px 32px', maxWidth: 1200 }}>

        <a
          href="/comunicacion"
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5,
            color: AZUL, textDecoration: 'none', marginBottom: 16, fontWeight: 600,
          }}
        >
          <ArrowLeft size={14} /> Volver a Comunicación
        </a>

        {/* ── Qué es esto ─────────────────────────────────────────────── */}
        <div
          style={{
            background: '#fff', border: `1px solid ${BORDE}`, borderRadius: 12,
            padding: '16px 18px', marginBottom: 20, display: 'flex', gap: 12,
          }}
        >
          <AlertTriangle size={18} color={AZUL} style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ fontSize: 13, color: INK_M, lineHeight: 1.65 }}>
            <div style={{ color: INK, fontWeight: 600, marginBottom: 4 }}>
              Esto no cambia ningún estado. Son indicios, con su comentario.
            </div>
            El registro del conector es la comunicación de todo Callpicker con el
            cliente. Al cruzarlo con lo que el tablero concluye hoy, aparecen cuentas
            donde la conclusión deja de sostenerse.{' '}
            <strong><span style={{ background: 'transparent', color: INK }}>Nada de aquí da de baja a nadie</span></strong>{' '}
            ni abre una alerta: una baja necesita autorización y se consuma pasando a
            Dormida. Cada fila lleva la regla que la sostiene, para que se discuta la
            regla y no el número.
            {a && (
              <>
                {' '}Corte del{' '}
                <strong><span style={{ background: 'transparent', color: INK }}>{a.cortadoEn}</span></strong>;
                se concluyó sobre {a.cuentasConcluidas} de {a.cuentasBarridas} cuentas.
              </>
            )}
          </div>
        </div>

        {cargando ? (
          <div style={{ background: '#fff', border: `1px solid ${BORDE}`, borderRadius: 12, padding: 40, textAlign: 'center', fontSize: 13, color: INK_M }}>
            Armando el análisis…
          </div>
        ) : falla ? (
          /* NO una lista vacía: el motivo, con palabras. Una pantalla vacía
             aquí diría «no hay nada que observar». */
          <div style={{ background: '#fff', border: `1px solid ${BORDE}`, borderRadius: 12, padding: '22px 20px', fontSize: 12.5, color: INK_M, lineHeight: 1.7 }}>
            <strong><span style={{ background: 'transparent', color: INK }}>No se pudo armar el análisis.</span></strong>{' '}
            Eso <em>no</em> significa que no haya nada que observar: significa que no lo
            sabemos. Motivo: {falla}
          </div>
        ) : !a ? null : (
          <>
            {/* ── Filtro por clase ──────────────────────────────────── */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
              {([['', a.observaciones.length] as [string, number]]).concat(clases).map(([c, n]) => {
                const act = clase === c
                const p = c ? pastillaClara(SEMILLA[c] ?? '#1D6CAA', 0.12) : null
                return (
                  <button
                    key={c || 'todas'}
                    onClick={() => setClase(c)}
                    style={{
                      background: act ? (p?.background ?? AZUL + '1f') : '#fff',
                      color: act ? (p?.color ?? AZUL) : INK_M,
                      border: `1px solid ${act ? (p?.borderColor ?? AZUL) : BORDE}`,
                      borderRadius: 999, padding: '6px 13px', fontSize: 12.5,
                      fontWeight: 600, cursor: 'pointer',
                    }}
                  >
                    {c ? (TITULO[c] ?? c) : 'Todas'} · {n}
                  </button>
                )
              })}
            </div>

            {/* ── El total, con su denominador ─────────────────────── */}
            <div style={{ fontSize: 12, color: INK_M, marginBottom: 14, lineHeight: 1.6 }}>
              {visibles.length} observaciones en {total.cuentas}{' '}
              {total.cuentas === 1 ? 'cuenta' : 'cuentas'} ·{' '}
              {/* El MRR sale de `mrr_actual`, que el motor de alertas resuelve
                  sobre el GRC. `cuentas.facturacion` NO es el MRR: a Not Just
                  le da $0 cuando el motor dice $5,628. */}
              MRR ${Math.round(total.suma).toLocaleString('es-MX')} en {total.con}
              {total.sin > 0 && (
                <>
                  {' '}·{' '}
                  <strong><span style={{ background: 'transparent', color: INK }}>
                    {total.sin} sin importe medido
                  </span></strong>, que no es cero
                </>
              )}
            </div>

            {/* ── Las observaciones ────────────────────────────────── */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {visibles.map((o, i) => {
                const p = pastillaClara(SEMILLA[o.clase] ?? '#1D6CAA', 0.12)
                return (
                  <div
                    key={`${o.clase}-${o.cid}-${i}`}
                    style={{
                      background: '#fff', border: `1px solid ${BORDE}`,
                      borderLeft: `3px solid ${p.color}`, borderRadius: 10,
                      padding: '14px 16px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9, flexWrap: 'wrap', marginBottom: 7 }}>
                      <span
                        style={{
                          background: p.background, color: p.color, fontSize: 11,
                          fontWeight: 700, padding: '3px 8px', borderRadius: 5,
                        }}
                      >
                        {TITULO[o.clase] ?? o.clase}
                      </span>
                      <span
                        style={{
                          background: FONDO, color: INK_M, fontSize: 11,
                          fontWeight: 700, padding: '3px 7px', borderRadius: 5,
                        }}
                      >
                        {o.consecutivo ?? '—'}
                      </span>
                      <span style={{ background: 'transparent', color: INK, fontSize: 13.5, fontWeight: 600 }}>
                        {o.empresa}
                      </span>
                      <span style={{ background: 'transparent', color: INK_M, fontSize: 11.5 }}>
                        {o.asesor ?? 'sin asesor'} · {dinero(o.mrr)}
                      </span>
                      <a
                        href={ligaConector(o.cid)}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          marginLeft: 'auto', display: 'inline-flex', alignItems: 'center',
                          gap: 5, fontSize: 12, fontWeight: 600, color: AZUL,
                          textDecoration: 'none', flexShrink: 0,
                        }}
                      >
                        Ver el registro <ExternalLink size={11} />
                      </a>
                    </div>

                    {/* EL COMENTARIO. Es el contenido del submódulo: la regla
                        y el hecho, en palabras, no un número suelto. */}
                    <div style={{ fontSize: 12.5, color: INK_M, lineHeight: 1.7 }}>
                      {o.comentario}
                    </div>

                    {o.tickets.length > 0 && (
                      <div style={{ marginTop: 9, paddingTop: 9, borderTop: `1px solid ${BORDE}` }}>
                        {o.tickets.slice(0, 5).map(t => (
                          <div key={t.folio} style={{ fontSize: 11.5, color: INK_M, lineHeight: 1.75 }}>
                            <span style={{ background: 'transparent', color: INK, fontWeight: 600 }}>
                              #{t.folio}
                            </span>{' '}
                            {t.estado} ·{' '}
                            {/* Una fecha vacía se declara, no vale 0 días. */}
                            {t.dias === null ? 'sin fecha de apertura' : `${t.dias} días abierto`}
                            {' · '}«{t.asunto}»
                          </div>
                        ))}
                        {o.tickets.length > 5 && (
                          /* SE DICE CUÁNTOS FALTAN. Un recorte callado se lee
                             como si fuera el total. */
                          <div style={{ fontSize: 11.5, color: INK_M, marginTop: 3 }}>
                            y {o.tickets.length - 5} tickets más — son {o.tickets.length} en total
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            {/* ── Sobre qué NO se concluyó ─────────────────────────── */}
            {a.noMedibles.length > 0 && (
              <div
                style={{
                  background: '#fff', border: `1px solid ${BORDE}`, borderRadius: 12,
                  padding: '16px 18px', marginTop: 20,
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 700, color: INK, marginBottom: 8, letterSpacing: 0.3 }}>
                  SOBRE {a.noMedibles.length} CUENTAS NO SE CONCLUYÓ NADA
                </div>
                <div style={{ fontSize: 12, color: INK_M, lineHeight: 1.7, marginBottom: 9 }}>
                  El conector contestó, pero no con una ficha. Eso no es un cero y no es
                  «no habla con nosotros»: es que no se pudo leer. Por eso estas cuentas
                  no entran a ninguna regla de arriba.
                </div>
                {a.noMedibles.map(n => (
                  <div key={n.cid} style={{ fontSize: 11.5, color: INK_M, lineHeight: 1.7 }}>
                    <span style={{ background: 'transparent', color: INK, fontWeight: 600 }}>
                      CID {n.cid}
                    </span>{' '}
                    — {n.motivo ?? 'sin motivo registrado'}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
