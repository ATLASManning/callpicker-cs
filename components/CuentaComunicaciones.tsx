/**
 * EL REGISTRO DE COMUNICACIONES, EN LA FICHA DE LA CUENTA
 * =======================================================
 *
 * ── POR QUÉ ESTÁ AQUÍ Y NO EN UNA PANTALLA APARTE ─────────────────────────
 *
 * Un submódulo que hay que acordarse de visitar no previene nada. La ficha es
 * donde el asesor entra antes de llamar, y es ahí donde este dato cambia una
 * decisión. El caso que lo motivó, medido el 9 dic 2026:
 *
 *   LINEACEL (C, CID 180969). La ficha dice «Último contacto que llegó al
 *   cliente: 2026-09-08, hace 91 días». Es verdad: lo mide sobre los
 *   `seguimientos` de la mesa KAM. Pero Callpicker habló con ese cliente el
 *   2026-11-03 —correo y WhatsApp—, 56 días DESPUÉS. Un asesor que llama
 *   diciendo «hace tres meses que no sabemos de usted» se equivoca delante
 *   del cliente, y el cliente lo sabe.
 *
 * Las dos cifras son verdad y las dos se publican. Este panel NO corrige la
 * alerta ni la calla: la alerta sigue diciendo que el ASESOR no la tocó, que
 * es su trabajo. Lo que añade es con quién SÍ habló la empresa.
 *
 * ── LO QUE NO HACE ────────────────────────────────────────────────────────
 *
 * No escribe. No mueve `cuentas.estado`. No abre ni cierra alertas. Y no
 * enseña CONTENIDO: ni el cuerpo de un correo, ni la transcripción de una
 * llamada. Eso se abre en su fuente con la sesión de quien mira.
 * [[pwa-documentos-cliente]]
 *
 * ── CONTRASTE ─────────────────────────────────────────────────────────────
 *
 * `app/cuentas/[id]/page.tsx` NO tiene ni una `.cp-card` —medido—, así que es
 * ISLA CLARA y la letra va OSCURA. Ése fue exactamente el bug de la 8ª ronda:
 * `CuentaVeredicto` se publicó pintado en blanco translúcido sobre esta misma
 * página y sólo se leía seleccionando el texto. Las pastillas se CALCULAN con
 * `lib/contraste.ts`, nunca se eligen.
 * Ver [[atlas-dashboard-contrast-architecture]].
 */

import { MessageSquare, ExternalLink } from 'lucide-react'

import { ligaConector } from '@/lib/comunicaciones-liga'
import { pastillaClara } from '@/lib/contraste'
import type { ComunicacionesCuenta } from '@/lib/comunicaciones-barrido'
import type { Medicion } from '@/lib/comunicaciones-tipos'
import type { CadenciaCorte } from '@/lib/comunicaciones-cadencia'

const INK   = '#202E3B'
const INK_M = '#3D4B5C'
const AZUL  = '#2696F1'
const BORDE = '#E3E9F0'
const FONDO = '#F5F8FB'

const UMBRAL_DIAS = 30

function dias(desde: string | null, hasta: string): number | null {
  if (!desde) return null
  const a = Date.parse(`${desde}T00:00:00Z`)
  const b = Date.parse(`${hasta}T00:00:00Z`)
  if (Number.isNaN(a) || Number.isNaN(b)) return null
  return Math.round((b - a) / 86_400_000)
}

export default function CuentaComunicaciones({
  medicion,
  cid,
  cortadoEn,
  ultimoContactoKam,
  cadencia,
}: {
  medicion: Medicion<ComunicacionesCuenta>
  cid: string | null
  cortadoEn: string
  /** Lo que la alerta de silencio mide: el último seguimiento de la mesa KAM
   *  que llegó al cliente. Se recibe para poder contrastar, no para pisarlo. */
  ultimoContactoKam: string | null
  /** En qué punto de la cadencia mensual está el corte. Se calcula fuera
   *  —esto es un componente de servidor y no debe mirar el reloj— y se pasa
   *  entero para que el panel no tenga que saber la regla. */
  cadencia: CadenciaCorte
}) {
  /* LAS TRES PASTILLAS, ARRIBA DEL TODO.
     Estaban declaradas despues de `titulo`, que las usa: un `const`
     leido antes de su declaracion revienta por TDZ, y la ficha entera
     se cae con un error de runtime que ningun tipo atrapa. */
  const pAviso = pastillaClara('#D97706', 0.12)
  const pViejo = pastillaClara('#DC2626', 0.12)
  const pBien  = pastillaClara('#0F766E', 0.12)

  const marco: React.CSSProperties = {
    background: '#fff', border: `1px solid ${BORDE}`, borderRadius: 12,
    padding: '16px 18px',
  }
  const titulo = (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
      <MessageSquare size={15} color={AZUL} />
      <span style={{ background: 'transparent', color: INK, fontSize: 12, fontWeight: 700, letterSpacing: 0.3 }}>
        REGISTRO DE COMUNICACIONES — TODO CALLPICKER
      </span>
      {/* LA FECHA DEL CORTE, Y SI ESA FECHA YA VENCIÓ.
          Publicar sólo la fecha no basta: un asesor que lee «corte del
          2026-12-09» el 20 de enero ve una fecha, no una advertencia, y toma
          por actual una foto de seis semanas atrás. El registro se rehace la
          primera semana de cada mes, así que el panel sabe en qué punto de
          esa cadencia está. Los tres tonos son los que el panel YA calcula
          con `pastillaClara`; no se inventa ninguno. */}
      <span
        title={cadencia.mensaje}
        style={cadencia.estado === 'al_dia'
          ? { background: FONDO, color: INK_M, fontSize: 10.5, fontWeight: 600, padding: '2px 7px', borderRadius: 5 }
          : { ...(cadencia.estado === 'toca_ahora' ? pAviso : pViejo), fontSize: 10.5, fontWeight: 700, padding: '2px 7px', borderRadius: 5 }}
      >
        {cadencia.estado === 'al_dia'   ? `corte ${cortadoEn}`
         : cadencia.estado === 'toca_ahora' ? `corte ${cortadoEn} · TOCA REHACERLO`
         : cadencia.estado === 'ilegible'   ? 'CORTE SIN FECHA LEGIBLE'
         : `corte ${cortadoEn} · VENCIDO`}
      </span>
      {cid && (
        <a
          href={ligaConector(cid)}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 5,
            fontSize: 12, fontWeight: 600, color: AZUL, textDecoration: 'none',
          }}
        >
          Abrir el registro <ExternalLink size={11} />
        </a>
      )}
    </div>
  )

  /* EL AVISO GRANDE, Y SÓLO CUANDO HACE FALTA.
     La pastilla del título dice «VENCIDO» en tres palabras; eso basta para
     que se note, no para que se entienda. Cuando el corte ya no es de este
     mes, el asesor necesita saber QUÉ deja de ser cierto —un ticket abierto
     puede estar cerrado, puede haber conversaciones que no aparecen—, y eso
     no cabe en una pastilla.
     Con el corte al día no se pinta nada: un aviso que sale siempre se
     aprende a ignorar, y entonces tampoco se ve el día que importa. */
  const avisoCadencia = cadencia.estado === 'al_dia' ? null : (
    <div style={{
      ...(cadencia.estado === 'toca_ahora' ? pAviso : pViejo),
      fontSize: 12, fontWeight: 600, lineHeight: 1.6,
      padding: '8px 10px', borderRadius: 8, marginBottom: 10,
    }}>
      {cadencia.mensaje}
    </div>
  )

  /* SECCIÓN FIJA: se pinta aunque no haya dato, y entonces DICE por qué.
     Esconderla haría que «sin comunicaciones» y «no se midió» se vieran
     igual, que es justo lo que no se puede colapsar. */
  if (!medicion.medible || !medicion.valor) {
    return (
      <div style={marco}>
        {titulo}
        {avisoCadencia}
        <div style={{ fontSize: 12.5, color: INK_M, lineHeight: 1.7 }}>
          <strong><span style={{ background: 'transparent', color: INK }}>NO MEDIBLE.</span></strong>{' '}
          {medicion.motivo ?? 'sin motivo registrado'}{' '}
          Esto <em>no</em> significa que esta cuenta no hable con Callpicker.
        </div>
      </div>
    )
  }

  const v = medicion.valor
  const d = v.diasDesdeUltima

  /* LA CONTRADICCIÓN, QUE ES LO QUE PREVIENE ALGO.
     Si Callpicker habló DESPUÉS de lo que la alerta cree, el asesor tiene que
     saberlo antes de descolgar el teléfono.

     SON DOS CASOS, no uno. El primero que escribí sólo cubría el de la fecha
     posterior, y medido sobre las 227 el OTRO es más grande: 108 cuentas no
     tienen NI UN contacto de la mesa registrado jamás, y a muchas de ellas
     Callpicker sí les habló. Ésa es la contradicción más fuerte que hay
     —«nadie de la mesa ha hablado nunca con este cliente, y la empresa sí»—
     y se me estaba cayendo al cubo mudo porque `ultimoContactoKam` es null y
     null no es mayor que nada. [[feedback-proactividad-jose-manuel]] */
  const sep = (ultimoContactoKam && v.ultima && v.ultima > ultimoContactoKam)
    ? dias(ultimoContactoKam, v.ultima)
    : null
  const nuncaKam = !ultimoContactoKam && !!v.ultima

  const pEdad  = d === null ? pBien : d > 60 ? pViejo : d > UMBRAL_DIAS ? pAviso : pBien

  return (
    <div style={marco}>
      {titulo}
      {avisoCadencia}

      <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'center', marginBottom: (sep !== null || nuncaKam) ? 10 : 0 }}>
        <span style={{ fontSize: 12.5, color: INK_M }}>
          <strong><span style={{ background: 'transparent', color: INK }}>
            {v.techo ? `al menos ${v.total}` : v.total}
          </span></strong>{' '}
          {v.total === 1 ? 'comunicación' : 'comunicaciones'}
          {/* EL TECHO NO ES UN TOTAL. */}
          {v.techo && <span style={{ color: INK_M }}> (el conector rotuló «las más recientes»: es un tope)</span>}
        </span>

        {v.ultima ? (
          <span
            style={{
              background: pEdad.background, color: pEdad.color, fontSize: 11.5,
              fontWeight: 700, padding: '3px 9px', borderRadius: 5,
            }}
          >
            última {v.ultima}{d !== null ? ` · hace ${d} d` : ''}
          </span>
        ) : (
          <span style={{ fontSize: 12, color: INK_M }}>
            la fuente no declaró fecha de la última — no es que no haya
          </span>
        )}

        {v.porCanal.medible && v.porCanal.valor ? (
          <span style={{ fontSize: 12, color: INK_M }}>
            {Object.entries(v.porCanal.valor)
              .sort((a, b) => b[1] - a[1])
              .map(([k, n]) => `${k} ${n}`)
              .join(' · ')}
          </span>
        ) : (
          /* 204 de 221 cuentas caen aquí. Se dice, no se pinta un cero. */
          <span style={{ fontSize: 11.5, color: INK_M, fontStyle: 'italic' }}>
            sin desglose por canal en este corte
          </span>
        )}
      </div>

      {/* ── LA CONTRADICCIÓN ──────────────────────────────────────────── */}
      {sep !== null && (
        <div
          style={{
            background: pAviso.background, border: `1px solid ${pAviso.borderColor}`,
            borderRadius: 8, padding: '10px 12px', marginBottom: 10,
          }}
        >
          <div style={{ fontSize: 12.5, color: INK, fontWeight: 600, marginBottom: 3 }}>
            Antes de llamar: Callpicker SÍ habló con este cliente.
          </div>
          <div style={{ fontSize: 12, color: INK_M, lineHeight: 1.7 }}>
            La alerta mide el último seguimiento de la mesa KAM que llegó al cliente
            —<strong><span style={{ background: 'transparent', color: INK }}>{ultimoContactoKam}</span></strong>—
            y eso sigue siendo verdad: el asesor no la tocó. Pero otra área de Callpicker
            habló con esta cuenta{' '}
            <strong><span style={{ background: 'transparent', color: INK }}>{sep} días después</span></strong>,
            el {v.ultima}. No entres diciendo que llevamos meses sin saber de ellos.
          </div>
        </div>
      )}

      {/* ── LA OTRA CONTRADICCIÓN, Y ES LA MÁS FUERTE ─────────────────────
          La mesa no tiene NI UN contacto registrado con este cliente, y la
          empresa sí le habló. */}
      {nuncaKam && (
        <div
          style={{
            background: pViejo.background, border: `1px solid ${pViejo.borderColor}`,
            borderRadius: 8, padding: '10px 12px', marginBottom: 10,
          }}
        >
          <div style={{ fontSize: 12.5, color: INK, fontWeight: 600, marginBottom: 3 }}>
            La mesa no ha hablado NUNCA con este cliente. Callpicker sí.
          </div>
          <div style={{ fontSize: 12, color: INK_M, lineHeight: 1.7 }}>
            No hay ni un seguimiento del KAM que haya llegado a esta cuenta, y el
            registro de la empresa tiene{' '}
            <strong><span style={{ background: 'transparent', color: INK }}>
              {v.techo ? `al menos ${v.total}` : v.total}
            </span></strong>{' '}
            {v.total === 1 ? 'comunicación' : 'comunicaciones'}, la última el{' '}
            <strong><span style={{ background: 'transparent', color: INK }}>{v.ultima}</span></strong>.
            El cliente ya tiene una relación con Callpicker: léela antes de presentarte.
          </div>
        </div>
      )}

      {/* ── Tickets abiertos ──────────────────────────────────────────── */}
      {v.ticketsReales.length > 0 ? (
        <div style={{ borderTop: `1px solid ${BORDE}`, paddingTop: 9 }}>
          <div style={{ fontSize: 11.5, color: INK_M, marginBottom: 5 }}>
            {/* Lo que el export semanal de Zoho no puede ver, porque sólo trae cerrados. */}
            <strong><span style={{ background: 'transparent', color: INK }}>
              {v.ticketsReales.length} {v.ticketsReales.length === 1 ? 'ticket abierto' : 'tickets abiertos'}
            </span></strong>{' '}
            de trabajo real — el reporte semanal de tickets no los ve, sólo exporta cerrados
          </div>
          {v.ticketsReales
            .slice()
            .sort((a, b) => (b.dias ?? -1) - (a.dias ?? -1))
            .slice(0, 5)
            .map(t => {
              const p = (t.dias ?? 0) > UMBRAL_DIAS ? pViejo : pAviso
              return (
                <div key={t.folio} style={{ fontSize: 12, color: INK_M, lineHeight: 1.85 }}>
                  <span
                    style={{
                      background: p.background, color: p.color, fontSize: 10.5,
                      fontWeight: 700, padding: '1px 6px', borderRadius: 4, marginRight: 7,
                    }}
                  >
                    {/* Una fecha vacía se declara, no vale 0 días. */}
                    {t.dias === null ? 'sin fecha' : `${t.dias} d`}
                  </span>
                  <span style={{ background: 'transparent', color: INK, fontWeight: 600 }}>#{t.folio}</span>{' '}
                  {t.estado} · «{t.asunto}»
                </div>
              )
            })}
          {v.ticketsReales.length > 5 && (
            /* SE DICE CUÁNTOS FALTAN: un recorte callado se lee como el total. */
            <div style={{ fontSize: 11.5, color: INK_M, marginTop: 3 }}>
              y {v.ticketsReales.length - 5} más — son {v.ticketsReales.length} en total
            </div>
          )}
        </div>
      ) : (
        <div style={{ borderTop: `1px solid ${BORDE}`, paddingTop: 9, fontSize: 12, color: INK_M }}>
          Sin tickets abiertos de trabajo real al corte
          {v.tickets.length > 0 && (
            <> ({v.tickets.length} {v.tickets.length === 1 ? 'aviso' : 'avisos'} del
            sistema separados: buzones, respuestas automáticas, volcados de provisión)</>
          )}.
        </div>
      )}

      {/* El conector colapsa CIDs: tres resuelven a la misma ficha de Zoho. */}
      {v.cidsColapsados.length > 0 && (
        <div style={{ marginTop: 9, fontSize: 11.5, color: INK_M, lineHeight: 1.6 }}>
          OJO: el conector resuelve {v.cidsColapsados.length + 1} CIDs
          ({[v.cid, ...v.cidsColapsados].join(', ')}) a la misma ficha de Zoho
          «{v.tituloZoho ?? '?'}». Estos tickets son los mismos, no se suman.
        </div>
      )}
    </div>
  )
}
