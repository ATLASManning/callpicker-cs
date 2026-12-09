'use client'

/**
 * COMUNICACIÓN — el apartado desde el que se consulta el registro de
 * comunicaciones de una cuenta (tickets, llamadas, correos y WhatsApp).
 * ========================================================================
 *
 * QUÉ ES ESTO Y QUÉ NO ES, PARA QUE NADIE SE CONFUNDA
 *
 * Esta pantalla NO trae los datos al tablero: abre el conector `com-contexto`
 * en una pestaña, con la sesión de Google de quien la usa. Es deliberado y hoy
 * es lo único honesto que se puede hacer:
 *
 *   El conector responde **HTTP 200 con la pantalla de login** a cualquier
 *   petición sin sesión de navegador. Medido el 11 nov 2026: 745 bytes que
 *   dicen «Entrar», contra los 68,609 de una ficha real. Traerlo al servidor
 *   sin credencial haría que una cuenta sin permiso se viera como una cuenta
 *   sin actividad. Ver `lib/comunicaciones-conector.ts`, que ya tiene las
 *   compuertas puestas para cuando exista `CONECTOR_COMUNICACIONES_TOKEN`.
 *
 * O sea: la CONSULTA ya sirve hoy; la INGESTA —alertas de tickets abiertos,
 * columnas en cartera, contexto de Atlas— espera esa credencial.
 *
 * LA LIGA VA POR `?q=<CID>`, Y ESO SE MIDIÓ, NO SE SUPUSO
 *
 * El buscador del conector es un GET con el parámetro `q`, leído de su propio
 * formulario. Se probó con dos cuentas reales —CID 190271 Plastitabla, 35
 * registros; CID 26654 ABRL, 14— y con un CID inexistente, que devuelve «No
 * encontré nada» sin el rótulo de comunicaciones. Las 224 cuentas de cartera
 * tienen CID, así que no hay que cruzar por nombre ni una sola vez.
 *
 * EL CANDADO DE CARTERA LO PONE LA API, NO ESTA PANTALLA
 *
 * La lista sale de `/api/cuentas`, que ya aplica `lib/dueno.ts`. Esta pantalla
 * no vuelve a decidir quién ve qué —duplicar esa decisión es justo como se
 * abrieron las once fugas de octubre—. Si la API devuelve una cuenta, se
 * puede consultar. [[auditoria-acceso-oct2026]]
 */

import { useCallback, useEffect, useMemo, useState } from 'react'
import PageHeader from '@/components/PageHeader'
import { ExternalLink, Search, MessageSquare, Info, Clock } from 'lucide-react'

/* La liga vive en `lib/comunicaciones-liga.ts`, NO aquí: un archivo de página
   no puede tener exports con nombre —`next build` lo rechaza aunque `tsc` lo
   dé por bueno— y además la van a usar la ficha de cuenta y Alertas. */
import { ligaConector } from '@/lib/comunicaciones-liga'
/* Un color de marca sobre blanco NO sirve a secas: el verde `#22C55E` mide
   2.28:1. Las pastillas de edad se CALCULAN. Ver
   [[atlas-dashboard-contrast-architecture]], 10ª ronda. */
import { pastillaClara } from '@/lib/contraste'

const INK    = '#202E3B'
const INK_M  = '#3D4B5C'
const AZUL   = '#2696F1'
const BORDE  = '#E3E9F0'
const FONDO  = '#F5F8FB'

/* El umbral de la mesa. Medido sobre los 90 tickets reales del corte: mediana
   13 d, p75 26 d, máx 138 d; a 30 d disparan 17 en 15 cuentas (19%). No es
   una condición de alerta —eso necesita tabla y autorización—, es el corte
   visual de esta pantalla. */
const UMBRAL_DIAS = 30

interface Cuenta {
  id: string
  consecutivo: string | null
  cid: string | null
  empresa: string
  asesor: string | null
}

/* ── EL CORTE ────────────────────────────────────────────────────────────── */

interface TicketCorte {
  folio: string
  estado: string
  abiertoEn: string | null
  asunto: string
  clase: string
  dias: number | null
}

interface CuentaCorte {
  cid: string
  tituloZoho: string | null
  total: number
  techo: boolean
  ultima: string | null
  diasDesdeUltima: number | null
  cidsColapsados: string[]
  tickets: TicketCorte[]
}

interface Corte {
  cortadoEn: string
  lectura: string
  cuentas: CuentaCorte[]
  noMedibles: { cid: string; motivo: string | null }[]
}

/** Las seis clases que NO son trabajo de mesa, con su nombre en castellano. */
const RUIDO_NOMBRE: Record<string, string> = {
  'aviso-contacto':       'un número llamó',
  'respuesta-automatica': 'fuera de oficina',
  'notificacion-sistema': 'aviso de otro sistema',
  'aviso-buzon':          'buzón de voz',
  'volcado-provision':    'volcado de provisión',
  'relevo-kam':           'relevo de KAM',
}

export default function ComunicacionPage() {
  const [cuentas, setCuentas] = useState<Cuenta[]>([])
  const [cargando, setCargando] = useState(true)
  const [busca, setBusca] = useState('')
  const [asesor, setAsesor] = useState('')
  const [libre, setLibre] = useState('')
  const [corte, setCorte] = useState<Corte | null>(null)
  /* TRES ESTADOS, NO DOS. Si el corte no se pudo leer, la mesa dice que no se
     pudo leer — NO se pinta vacía, porque una mesa vacía se lee como «no hay
     tickets atascados», que es lo contrario de lo que pasó.
     [[feedback-cero-sin-medicion]] */
  const [corteFalla, setCorteFalla] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    setCargando(true)
    try {
      const c = await fetch('/api/cuentas').then(r => r.json()).catch(() => [])
      const lista = Array.isArray(c) ? c : (c?.data ?? [])
      setCuentas(
        lista.map((x: Record<string, unknown>) => ({
          id: String(x.id),
          consecutivo: (x.consecutivo as string) ?? null,
          cid: (x.cid as string) ?? null,
          empresa: String(x.empresa ?? ''),
          asesor: (x.asesor as string) ?? null,
        })),
      )

      try {
        const r = await fetch('/api/comunicaciones/barrido')
        const j = await r.json()
        if (!r.ok || j?.error) {
          setCorteFalla(String(j?.error ?? `la consulta respondió ${r.status}`))
        } else {
          setCorte(j as Corte)
          setCorteFalla(null)
        }
      } catch (e) {
        setCorteFalla(e instanceof Error ? e.message : 'no respondió')
      }
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => { cargar() }, [cargar])

  const asesores = useMemo(
    () => [...new Set(cuentas.map(c => c.asesor).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, 'es')),
    [cuentas],
  )

  const visibles = useMemo(() => {
    const t = busca.trim().toLowerCase()
    return cuentas
      .filter(c => (asesor ? c.asesor === asesor : true))
      .filter(c =>
        !t ||
        c.empresa.toLowerCase().includes(t) ||
        (c.consecutivo ?? '').toLowerCase().includes(t) ||
        (c.cid ?? '').includes(t),
      )
      .sort((a, b) => a.empresa.localeCompare(b.empresa, 'es'))
  }, [cuentas, busca, asesor])

  /* CUÁNTAS SE PUEDEN CONSULTAR Y CUÁNTAS NO — con palabras, no con un cero.
     Una cuenta sin CID no es una cuenta sin comunicaciones: es una cuenta que
     no sabemos preguntar. [[feedback-cero-sin-medicion]] */
  const sinCid = visibles.filter(c => !c.cid).length

  const abrir = (q: string) => window.open(ligaConector(q), '_blank', 'noopener,noreferrer')

  /* ── LA MESA ──────────────────────────────────────────────────────────────
   *
   * Se arma con DOS cuidados que no son adorno:
   *
   * 1. DEDUPLICA POR FOLIO. El conector resuelve tres CIDs distintos a la
   *    misma ficha de Zoho —tres devuelven «Zebra Digital Marketing» con los
   *    mismos cinco tickets, tres devuelven «Bliss crédito libre»—, y el CID
   *    30023 comparte el #120401 con Not Just. Sin esto, Zebra aporta quince
   *    tickets donde hay cinco y el total miente hacia arriba.
   *
   * 2. UNA FECHA VACÍA NO VALE CERO DÍAS. `dias` llega `null` cuando la fuente
   *    no dio fecha de apertura, y un `null` tratado como 0 pondría el ticket
   *    al final de la lista como si se hubiera abierto hoy.
   */
  const mesa = useMemo(() => {
    if (!corte) return null

    const porCid = new Map(corte.cuentas.map(c => [c.cid, c]))
    const cuentaDe = new Map<string, Cuenta>()
    for (const c of cuentas) if (c.cid) cuentaDe.set(c.cid, c)

    const vistos = new Set<string>()
    const reales: Array<{ t: TicketCorte; cid: string; c: Cuenta | undefined }> = []
    const ruido = new Map<string, number>()

    for (const cc of corte.cuentas) {
      for (const t of cc.tickets) {
        if (vistos.has(t.folio)) continue
        vistos.add(t.folio)
        if (t.clase === 'real') {
          reales.push({ t, cid: cc.cid, c: cuentaDe.get(cc.cid) })
        } else {
          ruido.set(t.clase, (ruido.get(t.clase) ?? 0) + 1)
        }
      }
    }

    /* El filtro de la pantalla manda también aquí: si estás viendo la cartera
       de un asesor, la mesa es la de ese asesor. Una cuenta del corte que no
       está en la cartera filtrada se cae de la mesa, no se cuela. */
    const dentro = new Set(visibles.map(v => v.cid).filter(Boolean) as string[])
    const mios = reales.filter(r => dentro.has(r.cid))

    mios.sort((a, b) => (b.t.dias ?? -1) - (a.t.dias ?? -1))

    const techo = corte.cuentas.filter(c => c.techo).length
    const sinFecha = mios.filter(r => r.t.dias === null).length

    return {
      reales: mios,
      pasados: mios.filter(r => (r.t.dias ?? 0) > UMBRAL_DIAS),
      ruido: [...ruido.entries()].sort((a, b) => b[1] - a[1]),
      ruidoTotal: [...ruido.values()].reduce((a, b) => a + b, 0),
      techo,
      sinFecha,
      porCid,
    }
  }, [corte, cuentas, visibles])

  /* Las pastillas de edad se CALCULAN sobre la tarjeta BLANCA. Un `#DC2626`
     a secas mide 4.83:1 y pasa, pero el ámbar `#F59E0B` mide 1.93:1 y el
     verde 2.28:1: a ojo no se distingue cuál falla. */
  const PASTILLA = {
    viejo:  pastillaClara('#DC2626', 0.12),
    medio:  pastillaClara('#D97706', 0.12),
    nuevo:  pastillaClara('#0F766E', 0.12),
  }
  const pastillaDe = (d: number | null) =>
    d === null ? PASTILLA.nuevo
      : d > UMBRAL_DIAS ? PASTILLA.viejo
      : d > 15 ? PASTILLA.medio
      : PASTILLA.nuevo

  return (
    <div style={{ background: FONDO, minHeight: '100vh' }}>
      <PageHeader
        title="Comunicación"
        subtitle="Tickets, llamadas, correos y WhatsApp de cada cuenta, en una sola línea de tiempo"
      />

      <div style={{ padding: '0 24px 32px', maxWidth: 1200 }}>

        {/* ── Qué es esto ─────────────────────────────────────────────── */}
        <div
          style={{
            background: '#fff', border: `1px solid ${BORDE}`, borderRadius: 12,
            padding: '16px 18px', marginBottom: 20, display: 'flex', gap: 12,
          }}
        >
          <Info size={18} color={AZUL} style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ fontSize: 13, color: INK_M, lineHeight: 1.65 }}>
            <div style={{ color: INK, fontWeight: 600, marginBottom: 4 }}>
              Este registro es de TODO Callpicker, no sólo de SAC.
            </div>
            Soporte, Ventas, Facturación y Provisión están ahí dentro. Por eso una
            cuenta puede llevar 90 días «en silencio» en Alertas —que mide los
            seguimientos de la mesa KAM— y haber hablado ayer con Soporte:{' '}
            <strong><span style={{ background: 'transparent', color: INK }}>las dos cosas son verdad</span></strong>{' '}
            y las dos se publican. La mesa de abajo es un corte leído a mano con
            sesión; el detalle de cada comunicación se abre en su fuente, que entra
            con tu cuenta de Google (@callpicker.com). Sigue faltando una credencial
            de servicio para que esto se actualice solo.
          </div>
        </div>

        {/* ── Búsqueda libre ──────────────────────────────────────────── */}
        <div
          style={{
            background: '#fff', border: `1px solid ${BORDE}`, borderRadius: 12,
            padding: '18px 20px', marginBottom: 20,
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, color: INK, marginBottom: 10, letterSpacing: 0.3 }}>
            BUSCAR EN EL REGISTRO
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input
              value={libre}
              onChange={e => setLibre(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && libre.trim()) abrir(libre) }}
              placeholder="Correo, teléfono de 10 dígitos, CID o ID de Zoho"
              style={{
                flex: '1 1 320px', border: `1px solid ${BORDE}`, borderRadius: 8,
                padding: '10px 12px', fontSize: 14, color: INK, outline: 'none',
              }}
            />
            <button
              onClick={() => libre.trim() && abrir(libre)}
              disabled={!libre.trim()}
              style={{
                display: 'flex', alignItems: 'center', gap: 7,
                background: libre.trim() ? AZUL : '#B8C4D0', color: '#fff', border: 'none',
                borderRadius: 8, padding: '10px 18px', fontSize: 14, fontWeight: 600,
                cursor: libre.trim() ? 'pointer' : 'default',
              }}
            >
              <Search size={15} /> Buscar
            </button>
          </div>
          <div style={{ fontSize: 11.5, color: INK_M, marginTop: 8, lineHeight: 1.6 }}>
            Sirve también para quien no está en cartera — un prospecto, un número que llamó.
          </div>
        </div>

        {/* LAS CUATRO TARJETAS DE CANAL SE QUITARON (instrucción, 12 nov 2026):
            «sólo van a confundir a quien los vea». Y tenía razón — describían
            lo que el conector trae, en una pantalla cuyo trabajo es LLEVARTE
            ahí. Lo que se va a ver son los detalles de la comunicación entre
            el cliente y Callpicker, y eso se ve al abrirlo, no se resume de
            antemano. El inventario de canales sigue, donde sí sirve, en el
            artículo de la Base de Conocimiento. */}

        {/* ── LA MESA: tickets abiertos que el tablero no mide ────────── */}
        <div style={{ background: '#fff', border: `1px solid ${BORDE}`, borderRadius: 12, overflow: 'hidden', marginBottom: 20 }}>
          <div style={{ padding: '16px 20px', borderBottom: `1px solid ${BORDE}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 5 }}>
              <Clock size={15} color={AZUL} />
              <span style={{ background: 'transparent', color: INK, fontSize: 12, fontWeight: 700, letterSpacing: 0.3 }}>
                TICKETS ABIERTOS QUE EL TABLERO NO MIDE
              </span>
              {/* El submódulo de observaciones. La mesa enseña QUÉ hay abierto;
                  el análisis enseña DÓNDE lo que concluye el tablero deja de
                  sostenerse. Son dos preguntas distintas y dos pantallas. */}
              <a
                href="/comunicacion/analisis"
                style={{
                  marginLeft: 'auto', display: 'inline-flex', alignItems: 'center',
                  gap: 5, fontSize: 12, fontWeight: 600, color: AZUL,
                  textDecoration: 'none',
                }}
              >
                Ver observaciones por cuenta →
              </a>
            </div>
            <div style={{ fontSize: 11.5, color: INK_M, lineHeight: 1.6 }}>
              {/* LA FECHA DEL CORTE VA EN LA CARA, SIEMPRE. Un número sin fecha
                  acaba siendo peor que no tenerlo: nadie sabe de cuándo es y se
                  queda viejo sin que nada falle. */}
              {corte
                ? <>Corte del <strong><span style={{ background: 'transparent', color: INK }}>{corte.cortadoEn}</span></strong>,
                   leído a mano con sesión de Callpicker. El export de Zoho sólo trae
                   tickets CERRADOS, así que esto es lo único que ve los abiertos.</>
                : 'El export de Zoho sólo trae tickets cerrados; esto es lo único que ve los abiertos.'}
            </div>
          </div>

          {cargando ? (
            <div style={{ padding: 32, textAlign: 'center', fontSize: 13, color: INK_M }}>
              Leyendo el corte…
            </div>
          ) : corteFalla ? (
            /* NO una tabla vacía: el motivo, con palabras. */
            <div style={{ padding: '22px 20px', fontSize: 12.5, color: INK_M, lineHeight: 1.7 }}>
              <strong><span style={{ background: 'transparent', color: INK }}>No se pudo leer el corte.</span></strong>{' '}
              Eso <em>no</em> significa que no haya tickets atascados: significa que no
              lo sabemos. Motivo: {corteFalla}
            </div>
          ) : !mesa || mesa.reales.length === 0 ? (
            <div style={{ padding: '22px 20px', fontSize: 12.5, color: INK_M, lineHeight: 1.7 }}>
              Ninguna cuenta del filtro tiene tickets abiertos en el corte del{' '}
              {corte?.cortadoEn ?? '—'}.
            </div>
          ) : (
            <>
              <div style={{ padding: '12px 20px', display: 'flex', gap: 22, flexWrap: 'wrap', fontSize: 12, color: INK_M, background: FONDO, borderBottom: `1px solid ${BORDE}` }}>
                <span style={{ background: 'transparent' }}>
                  <strong><span style={{ background: 'transparent', color: INK }}>{mesa.reales.length}</span></strong> de trabajo real
                </span>
                <span style={{ background: 'transparent' }}>
                  <strong><span style={{ background: 'transparent', color: PASTILLA.viejo.color }}>{mesa.pasados.length}</span></strong> pasan de {UMBRAL_DIAS} días
                </span>
                {mesa.ruidoTotal > 0 && (
                  <span style={{ background: 'transparent' }}>
                    {/* EL RUIDO SE DICE, NO SE ESCONDE. Un conteo que oculta lo
                        que descartó es el mismo problema por el otro lado. */}
                    <strong><span style={{ background: 'transparent', color: INK }}>{mesa.ruidoTotal}</span></strong> separados:{' '}
                    {mesa.ruido.map(([k, n]) => `${RUIDO_NOMBRE[k] ?? k} ${n}`).join(' · ')}
                  </span>
                )}
              </div>

              <div style={{ maxHeight: 520, overflowY: 'auto' }}>
                {mesa.reales.map(({ t, cid, c }) => {
                  const p = pastillaDe(t.dias)
                  return (
                    <div
                      key={t.folio}
                      style={{
                        display: 'flex', alignItems: 'flex-start', gap: 12,
                        padding: '11px 20px', borderBottom: `1px solid ${BORDE}`,
                      }}
                    >
                      <span
                        style={{
                          background: p.background, color: p.color, fontSize: 11,
                          fontWeight: 700, padding: '3px 7px', borderRadius: 5,
                          minWidth: 52, textAlign: 'center', flexShrink: 0,
                        }}
                      >
                        {/* Una fecha vacía se declara, no se convierte en 0 d. */}
                        {t.dias === null ? 'sin fecha' : `${t.dias} d`}
                      </span>
                      <span
                        style={{
                          background: FONDO, color: INK_M, fontSize: 11, fontWeight: 700,
                          padding: '3px 7px', borderRadius: 5, minWidth: 44,
                          textAlign: 'center', flexShrink: 0,
                        }}
                      >
                        {c?.consecutivo ?? '—'}
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, color: INK, lineHeight: 1.45 }}>
                          {t.asunto || '(sin asunto)'}
                        </div>
                        <div style={{ fontSize: 11, color: INK_M, marginTop: 2 }}>
                          {c?.empresa ?? `CID ${cid}`}
                          {c?.asesor ? ` · ${c.asesor}` : ''}
                          {' · '}#{t.folio} · {t.estado}
                        </div>
                      </div>
                      <button
                        onClick={() => abrir(cid)}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 5,
                          background: '#fff', color: AZUL, border: `1px solid ${AZUL}`,
                          borderRadius: 7, padding: '5px 10px', fontSize: 12,
                          fontWeight: 600, cursor: 'pointer', flexShrink: 0,
                        }}
                      >
                        Abrir <ExternalLink size={11} />
                      </button>
                    </div>
                  )
                })}
              </div>

              <div style={{ padding: '11px 20px', fontSize: 11.5, color: INK_M, background: FONDO, lineHeight: 1.65 }}>
                {mesa.techo > 0 && (
                  <>
                    {/* EL TECHO NO ES UN TOTAL, y por eso se rotula. */}
                    En {mesa.techo} cuentas el conector rotuló «las más recientes»: ahí
                    el conteo de comunicaciones es un <strong><span style={{ background: 'transparent', color: INK }}>tope</span></strong>, no un total.{' '}
                  </>
                )}
                {corte && corte.noMedibles.length > 0 && (
                  <>
                    {corte.noMedibles.length} cuentas quedaron{' '}
                    <strong><span style={{ background: 'transparent', color: INK }}>NO MEDIBLES</span></strong>{' '}
                    (CID {corte.noMedibles.map(n => n.cid).join(', ')}): el conector
                    contestó, pero no con una ficha. Eso no es un cero.
                  </>
                )}
              </div>
            </>
          )}
        </div>

        {/* ── Cartera ─────────────────────────────────────────────────── */}
        <div style={{ background: '#fff', border: `1px solid ${BORDE}`, borderRadius: 12, overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: `1px solid ${BORDE}`, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ background: 'transparent', color: INK, fontSize: 12, fontWeight: 700, letterSpacing: 0.3 }}>
              TUS CUENTAS
            </span>
            <input
              value={busca}
              onChange={e => setBusca(e.target.value)}
              placeholder="Filtrar por empresa, consecutivo o CID"
              style={{
                flex: '1 1 240px', border: `1px solid ${BORDE}`, borderRadius: 8,
                padding: '8px 11px', fontSize: 13, color: INK, outline: 'none',
              }}
            />
            {asesores.length > 1 && (
              <select
                value={asesor}
                onChange={e => setAsesor(e.target.value)}
                style={{
                  border: `1px solid ${BORDE}`, borderRadius: 8, padding: '8px 11px',
                  fontSize: 13, color: INK, background: '#fff', outline: 'none',
                }}
              >
                <option value="">Todos los asesores</option>
                {asesores.map(a => <option key={a} value={a}>{a}</option>)}
              </select>
            )}
          </div>

          {cargando ? (
            <div style={{ padding: 40, textAlign: 'center', fontSize: 13, color: INK_M }}>
              Cargando cartera…
            </div>
          ) : visibles.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', fontSize: 13, color: INK_M }}>
              {cuentas.length === 0
                ? 'No se pudo leer la cartera. No es que no haya cuentas: es que la consulta no respondió.'
                : 'Ninguna cuenta coincide con el filtro.'}
            </div>
          ) : (
            <>
              <div style={{ maxHeight: 560, overflowY: 'auto' }}>
                {visibles.map(c => (
                  <div
                    key={c.id}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 12,
                      padding: '11px 20px', borderBottom: `1px solid ${BORDE}`,
                    }}
                  >
                    <span
                      style={{
                        background: FONDO, color: INK_M, fontSize: 11, fontWeight: 700,
                        padding: '3px 7px', borderRadius: 5, minWidth: 44, textAlign: 'center',
                      }}
                    >
                      {c.consecutivo ?? '—'}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 600, color: INK, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {c.empresa}
                      </div>
                      <div style={{ fontSize: 11, color: INK_M }}>
                        {c.asesor ?? 'sin asesor'}{c.cid ? ` · CID ${c.cid}` : ''}
                      </div>
                    </div>
                    {c.cid ? (
                      <button
                        onClick={() => abrir(c.cid as string)}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 6,
                          background: '#fff', color: AZUL, border: `1px solid ${AZUL}`,
                          borderRadius: 7, padding: '6px 12px', fontSize: 12.5,
                          fontWeight: 600, cursor: 'pointer', flexShrink: 0,
                        }}
                      >
                        <MessageSquare size={13} /> Ver comunicaciones
                        <ExternalLink size={11} />
                      </button>
                    ) : (
                      /* SIN CID NO SE PUEDE PREGUNTAR, y eso se escribe con
                         palabras. No es una cuenta callada. */
                      <span
                        style={{
                          background: FONDO, color: INK_M, fontSize: 11.5,
                          padding: '6px 11px', borderRadius: 7, flexShrink: 0,
                        }}
                      >
                        sin CID · no se puede consultar
                      </span>
                    )}
                  </div>
                ))}
              </div>

              <div style={{ padding: '10px 20px', fontSize: 11.5, color: INK_M, background: FONDO }}>
                {visibles.length} cuenta{visibles.length === 1 ? '' : 's'}
                {sinCid > 0 && ` · ${sinCid} sin CID, que no se pueden consultar`}
              </div>
            </>
          )}
        </div>

      </div>
    </div>
  )
}
