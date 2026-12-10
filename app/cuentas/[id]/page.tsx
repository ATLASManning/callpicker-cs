import { notFound } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft, Phone, Globe, MapPin, ExternalLink, Building2,
  TrendingUp, AlertTriangle, MessageSquare, Calendar, ClipboardCheck, ShieldAlert
} from 'lucide-react'
import {
  SOLICITUD_CANCELACION, leerSolicitud, etiquetaTipoSeguimiento,
} from '@/lib/seguimiento-tipos'
import { findAuditoriaForConsecutivo } from '@/app/auditoria/registry'
import { getAuditCaseById }           from '@/app/auditoria/cases'
import { soporteDeCuenta } from '@/lib/soporte-cuenta'
import { chatDeCuenta } from '@/lib/chat-cuenta'
import CuentaChatPanel from '@/components/CuentaChatPanel'
import { leerLlamadas, colaDeRiesgo } from '@/lib/llamadas-cuenta'
import { getCidsDeAsesor } from '@/lib/supabase'
import { LLAMADAS, LLAMADAS_META } from '@/app/cuentas/llamadas-data'
import CuentaLlamadasPanel, { LlamadasSinLectura } from '@/components/CuentaLlamadasPanel'
// Sin `getOportunidades` ni `getTickets`: sus tablas están vacías y nadie
// escribe en ellas (ver la nota del Promise.all más abajo).
import { getCuentaById, normalizeCuentaId, getSeguimientos, getActividadesByCuenta, getConteoAdopcion } from '@/lib/supabase'
import { getSemaforoCuenta, formatMXN, SEMAFORO_CONFIG } from '@/lib/types'
import { bloqueoComercialDeCuenta } from '@/lib/elegibilidad'
import EstadoCuentaBadge from '@/components/EstadoCuentaBadge'
import CuentaBloqueoBanner from '@/components/CuentaBloqueoBanner'
import CuentaVeredicto from '@/components/CuentaVeredicto'
import CuentaComunicaciones from '@/components/CuentaComunicaciones'
import { cadenciaDelCorte } from '@/lib/comunicaciones-cadencia'
import { barridoCacheado, comunicacionesDe } from '@/lib/comunicaciones-barrido'
import { llegoAlCliente } from '@/lib/contacto-cuenta'
import { CompromisosDeCuenta } from '@/components/CompromisosSla'
import { veredictosDeCartera } from '@/lib/alertas-estado'
import { tonoSobreClaro, tonoSobrePagina, pastillaClara, rellenoParaTextoClaro } from '@/lib/contraste'

/**
 * El relleno de la pastilla de número Callpicker.
 *
 * Era `#0284C7` con letra blanca y medía **3.51:1** en pantalla: el blanco puro
 * ya no llegaba a AA sobre ese azul (4.09:1) y `globals.css` lo rebaja al 88%.
 * Aquí no se puede aclarar la letra —ya es blanca—, así que se muda el relleno.
 * El borde se queda con el azul original, que ahora hace de filo claro.
 */
const DID_RELLENO = rellenoParaTextoClaro('#0284C7')

/**
 * El relleno de la pastilla de número EN PORTABILIDAD.
 *
 * Ámbar y no azul a propósito: estos números todavía NO son nuestros, y
 * pintarlos del mismo color que los DID entregados los haría indistinguibles
 * de un vistazo —que es justo como se mira esta sección—. El tono se calcula
 * igual que el azul de al lado, contra el blanco PISADO al 88% que fuerza
 * `globals.css` y no contra el blanco puro: el `#F59E0B` a pelo mide 1.93:1 y
 * no llega ni a la mitad de AA. El borde conserva el ámbar vivo como filo.
 *
 * Y el color NO es lo único que lo distingue: la etiqueta dice «portabilidad»
 * con palabras y el bloque lleva su propio rótulo. Un estado que solo se
 * comunica por color no se comunica.
 */
const PORT_RELLENO = rellenoParaTextoClaro('#F59E0B')
import { TX_BAJO } from '@/lib/paleta-cs'
import { guionDe } from '@/lib/alertas-guion'
import { movimientoDeAlertas } from '@/lib/alertas-movimiento'
import CuentaActualizarButton from '@/components/CuentaActualizarButton'
import SemaforoBadge from '@/components/SemaforoBadge'
import HealthScoreRing from '@/components/HealthScoreRing'
import AsesorBadge from '@/components/AsesorBadge'
import HealthScoreDiagnostico from '@/components/HealthScoreDiagnostico'
import SeguimientoForm from '@/components/SeguimientoForm'
import SeguimientoStatusSelect from '@/components/SeguimientoStatusSelect'
/* `HealthHistorialChart` y `SoloEnCliente` se fueron con el panel «Evolución
   Health Score» (6 nov 2026): era la ÚNICA gráfica de esta ficha, así que la
   página ya no renderiza recharts y no necesita la envoltura de cliente.
   Si alguien vuelve a meter una gráfica aquí, tiene que volver a envolverla.
   [[recharts-nunca-en-servidor]] */
import AdopcionProducto from '@/components/AdopcionProducto'
import RadarCuenta from '@/components/RadarCuenta'
import CuentaInfoEditor from '@/components/CuentaInfoEditor'
import CuentaTicketsPanel from '@/components/CuentaTicketsPanel'
import CuentaFacturacionPanel from '@/components/CuentaFacturacionPanel'
import CuentaCortesPanel from '@/components/CuentaCortesPanel'
import CuentaFacHeaderLive from '@/components/CuentaFacHeaderLive'
import CuentaReunionButton from '@/components/CuentaReunionButton'
import { updateKam, deleteKam, agregarObservacionKam } from '@/app/actions/updateKam'
import { parseObservaciones } from '@/lib/observaciones-kam'
import { getTicketsByCuenta } from '@/lib/cuenta-data'
import { datosEnriquecidosDeCuenta } from '@/lib/enriquecimiento/cuenta'
import { cortesDeCuenta } from '@/lib/cortes-cuenta'
import { didsDeCuenta, portabilidadDeCuenta } from '@/lib/dids-cuenta'
import DatosEnriquecidosPanel from '@/components/DatosEnriquecidos'
import CuentaRelacionPanel from '@/components/CuentaRelacionPanel'
import CuentaAnexosPanel from '@/components/CuentaAnexosPanel'
import { getReunionesDeCuenta, getAnexosDeCuenta } from '@/lib/supabase'
import { relacionamientoDeCuenta } from '@/lib/relacionamiento'
import { headers } from 'next/headers'
import { sesionDe, puedeConsultar } from '@/lib/dueno'
import { hoyEnMexico, textoFecha } from '@/lib/fecha-local'
import { estadoDeCuenta } from '@/lib/estado-cuenta'
import { personasConNombre } from '@/lib/personas-cuenta'
import CuentaGlobo from '@/components/CuentaGlobo'

export const dynamic = 'force-dynamic'

const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

/** Cuántos números se pintan antes de plegar el resto. */
const MAX_DIDS_VISIBLES = 12

/**
 * `YYYY-MM-DD` → `21 sep 2026`, sin pasar por `new Date`.
 *
 * `new Date('2026-09-21')` se interpreta como medianoche UTC, y al pintarlo en
 * una zona con desfase negativo sale el día ANTERIOR. La fecha ya viene en
 * partes: se formatea con ellas y no hay nada que desplazar.
 */
function fmtFechaKam(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!m) return iso
  return `${parseInt(m[3], 10)} ${MESES_CORTOS[parseInt(m[2], 10) - 1] ?? m[2]} ${m[1]}`
}

interface Props { params: { id: string } }

export default async function CuentaDetailPage({ params }: Props) {
  // Obtener la cuenta primero (función getCuentaById ahora soporta UUID o consecutivo)
  const cuentaBase = await getCuentaById(params.id)
  // Regla 30 Ago 2026: nunca la columna guardada. Y 24 Sep 2026: el export de
  // Zoho solo trae cerrados, así que «abiertos» no se mide con él — lo medible
  // son los vencidos del corte de la mesa de ayuda.
  const soporte = cuentaBase ? soporteDeCuenta(cuentaBase.cid ?? null, cuentaBase.empresa) : null
  const cuenta = cuentaBase && soporte
    ? {
        ...cuentaBase,
        tickets_abiertos: soporte.historia.abiertos ?? 0,
        tickets_vencidos: soporte.vencidos.length,
        peor_dias_sla:    soporte.peorDiasSLA,
        reincide_mesa:    soporte.reincideEnMesa,
        fecha_corte_mesa: soporte.fechaCorte,
      }
    : cuentaBase
  if (!cuenta) notFound()

  /* ── DE QUIÉN ES ESTA CUENTA ──────────────────────────────────────────────
   *
   * CONSULTAR ES LIBRE (instrucción de dirección, 15 oct 2026): cualquier
   * asesor abre la ficha de cualquier cuenta. Lo que la ficha SÍ sigue
   * decidiendo por cartera es `canEdit`, más abajo — y eso ahora significa lo
   * que dice, porque las rutas que escriben comprueban dueño de verdad. Antes
   * `canEdit` escondía los botones y las APIs de atrás aceptaban igual.
   *
   * La comprobación se queda escrita porque es la escotilla: `LECTURA_LIBRE =
   * false` en lib/dueno.ts vuelve a cerrar la consulta, y entonces es
   * `notFound()` y no una ficha recortada —una versión reducida seguiría
   * confirmando que la cuenta existe y quién es, que es precisamente el dato—.
   *
   * Va AQUÍ y no junto a `canEdit` porque desde este punto la página pide
   * seguimientos, reuniones, anexos, llamadas, cortes y adopción: con
   * la consulta cerrada, comprobarlo al final sería traer todo eso para después
   * no pintarlo. */
  if (!puedeConsultar(sesionDe(headers()), cuenta.asesor)) notFound()

  // Usar el UUID real para las demás queries
  const cuentaUUID = cuenta.id

  /* `getHealthHistorial` salió de aquí con el panel que lo pintaba (6 nov
     2026). Dejar la consulta habría costado una ida a Supabase por cada ficha
     para un dato que ya no se dibuja — el trabajo invisible que nadie acaba
     notando porque no rompe nada.

     `getOportunidades` y `getTickets` salieron el mismo día y por la misma
     razón, pero con un motivo más fuerte: SUS TABLAS ESTÁN VACÍAS Y NADIE
     ESCRIBE EN ELLAS. Medido, no supuesto — `oportunidades` 0 filas,
     `tickets` 0 filas sobre las 224 cuentas, y ni `upsertOportunidad` ni
     `addTicket` tienen una sola llamada en todo el repo. Eran dos consultas
     por ficha que sólo podían devolver `[]`.

     Los tickets de verdad son los de Zoho y ya están abajo, en
     `CuentaTicketsPanel` (ver `lib/tickets-norm.ts`): la tabla de Supabase
     quedó superada, no retirada. El panel viejo, además, se titulaba
     «Tickets» igual que el de Zoho, así que si algún día se hubiera llenado
     la ficha habría enseñado dos secciones con el mismo nombre y cifras
     distintas. */
  const [seguimientos, actividades, revisionesAdopcion, enriquecido,
         reunionesCuenta, relacion, anexosCuenta, veredictoRes] = await Promise.all([
    getSeguimientos(cuentaUUID),
    getActividadesByCuenta(cuentaUUID),
    getConteoAdopcion(cuentaUUID),
    // Datos generales enriquecidos — información adicional, nunca sustituye
    datosEnriquecidosDeCuenta(cuentaUUID, cuenta),
    // Reuniones vinculadas por cuenta_id y el índice de relacionamiento que
    // alimenta score_relacional (15% del Health Score).
    getReunionesDeCuenta(cuentaUUID),
    relacionamientoDeCuenta({
      cuentaId:         cuentaUUID,
      consecutivo:      cuenta.consecutivo,
      ultimoContacto:   cuenta.ultimo_contacto,
      contactosJson:    cuenta.contactos_json,
      observacionesKam: cuenta.observaciones_kam,
      notas:            cuenta.notas,
    }),
    // Documentos anexados a esta cuenta (Word/Excel/PDF en el bucket privado).
    getAnexosDeCuenta(cuentaUUID),
    /* El VEREDICTO de esta cuenta, acotado a ella: `veredictosDeCartera` pasa
       el `cuentaId` hasta el detector, así que no calcula las 192 para tirar
       191. Entra en el `Promise.all` y no después para no sumar su latencia a
       la de la ficha.
       `.catch` y no `try`: el motor de alertas NO puede tumbar la ficha. Si
       falla, el panel no se dibuja y el resto de la pantalla sigue en pie —
       pero tampoco se dibuja un veredicto inventado. */
    veredictosDeCartera({ cuentaId: cuentaUUID })
      .catch(e => { console.warn('[CuentaVeredicto] no se pudo calcular:', e); return null }),
  ])

  /* La fila de esta cuenta dentro del resultado. Viene acotado a una, pero se
     busca por id en vez de tomar `[0]`: si el filtro cambiara algún día, un
     índice fijo mostraría el veredicto de OTRA cuenta en esta ficha, que es la
     peor forma de equivocarse aquí. */
  const veredictoCuenta = veredictoRes?.cuentas.find(c => c.cuentaId === cuentaUUID) ?? null

  /* ── EL REGISTRO DE COMUNICACIONES DE TODO CALLPICKER ────────────────────
   *
   * Corte del 9 dic 2026, leído del repositorio: ni una consulta más. La
   * ficha es un componente de SERVIDOR, así que el concentrador se importa
   * directo en vez de pasar por una ruta.
   *
   * `ultimoContactoKam` se calcula AQUÍ con `llegoAlCliente`, que es el mismo
   * filtro que usa el motor de alertas, y sobre los `seguimientos` que esta
   * página YA cargó. Las dos alternativas —`ultimoContactoPorCuenta` y
   * `ultimoContactoEfectivoPorCuenta`— leen la tabla ENTERA para responder
   * por una cuenta, y esta ficha no necesita las otras 2,779.
   *
   * Se pasa para CONTRASTAR, no para pisarlo: la alerta mide la mesa KAM y
   * eso sigue siendo verdad. Lo que el panel añade es si otra área de
   * Callpicker habló después. */
  const ultimoContactoKam = seguimientos
    .filter(s => llegoAlCliente(s))
    .map(s => String(s.fecha ?? '').slice(0, 10))
    .filter(Boolean)
    .sort()
    .pop() ?? null

  const comunicaciones = (() => {
    try {
      const b = barridoCacheado()
      return { corte: b.cortadoEn, medicion: comunicacionesDe(b, cuenta.cid) }
    } catch (e) {
      /* El corte NO puede tumbar la ficha, igual que el motor de alertas.
         Y tampoco se dibuja un panel inventado: se dibuja el motivo. */
      console.warn('[CuentaComunicaciones] no se pudo leer el corte:', e)
      return null
    }
  })()

  /* ── QUÉ LE HIZO A ESTAS ALERTAS LO QUE EL EQUIPO CAPTURÓ ────────────────
     Va DESPUÉS y no dentro del `Promise.all` porque necesita las alertas que
     ese cálculo devuelve. Es una consulta acotada a esta cuenta, no a la
     cartera.
     Mismo trato que el veredicto: si falla, el bloque no se dibuja y la ficha
     sigue en pie. `null` significa «no se está midiendo», que NO es lo mismo
     que «no hubo cambios» — ver la cabecera del módulo. */
  const movimiento = veredictoCuenta
    ? await movimientoDeAlertas(cuentaUUID)
        .catch(e => { console.warn('[CuentaVeredicto] movimiento:', e); return null })
    : null

  // Números (DIDs) que Callpicker le entrega a esta cuenta. Se cruzan SOLO por
  // CID: la columna «CUENTA» del export es la etiqueta de cada número, no la
  // razón social, y cruzar por nombre mezclaría cuentas.
  const dids = await didsDeCuenta(cuenta.cid)
  const portabilidad = await portabilidadDeCuenta(cuenta.cid)

  // Plan contratado según el último corte de facturación (fuente viva).
  // Se muestra en Información como referencia de qué tiene el cliente.
  const cortesRecientes = await cortesDeCuenta(cuenta.cid, 3)
  const planVigente     = cortesRecientes.at(-1) ?? null

  // Modulo de Callpicker Chat. Solo devuelve algo donde hay chat; la voz de
  // arriba no se toca. Mira 6 cortes y no los 3 de la ficha porque la linea de
  // chat no aparece todos los meses: el archivo trae un solo plan por mes.
  // cortesDeCuenta cachea, asi que esta segunda llamada no relee el archivo.
  const chat = chatDeCuenta(cuenta.cid, cuenta.health_score, await cortesDeCuenta(cuenta.cid, 6))

  // Atencion de llamadas. Se concilia por CID O por nombre de cliente, por
  // instruccion de direccion: hoy las dos rutas dan las mismas 86 cuentas, y el
  // nombre existe para cuando un CID se capture mal o cambie en la extraccion.
  const llamadas = leerLlamadas(
    LLAMADAS, LLAMADAS_META, cuenta.cid, cuenta.empresa,
    hoyEnMexico(),
  )

  // Lugar en la cola de atencion del asesor. Las actividades SAC se agendan por
  // mayor urgencia y el tope de 4 por semana no cambia, pero ninguna cuenta se
  // descarta del orden: se rankean todas y el asesor baja por la lista.
  let colaLlamadas: { pos: number; total: number; asesor: string } | null = null
  if (llamadas && cuenta.asesor) {
    const cola = colaDeRiesgo(LLAMADAS, LLAMADAS_META, await getCidsDeAsesor(cuenta.asesor))
    const i = cola.findIndex(x => x.cid === llamadas.datos.cid)
    if (i >= 0) colaLlamadas = { pos: i + 1, total: cola.length, asesor: cuenta.asesor }
  }

  const h       = headers()
  const rol     = h.get('x-user-rol') ?? 'viewer'
  const canEdit = rol === 'admin' || rol === 'asesor'

  const auditoria     = findAuditoriaForConsecutivo(cuenta.consecutivo)
  const auditoriaCase = auditoria ? getAuditCaseById(auditoria.id) : null
  const zohoTickets   = getTicketsByCuenta(cuenta.cid ?? null, cuenta.empresa)

  // El estatus manda sobre el Health Score: una cuenta cancelada no puede
  // pintarse "Estable" aunque conserve un HS alto (ver getSemaforoCuenta).
  const semaforo = getSemaforoCuenta(cuenta)
  const cfg = SEMAFORO_CONFIG[semaforo]
  const bloqueo = bloqueoComercialDeCuenta(cuenta)
  const diasCliente = cuenta.activo_desde
    ? Math.floor((Date.now() - new Date(cuenta.activo_desde).getTime()) / 86400000)
    : cuenta.dias_como_cliente

  /* ── EL GLOBO: lo que hay que saber ANTES de llamar ────────────────────
   * Instrucción de dirección (25 sep 2026): al abrir cada cuenta hay que
   * decirle al asesor su último contacto, su último ticket, si tiene análisis
   * de llamadas, si tiene auditoría y en qué estado, y si ha tenido o no
   * actividades SAC.
   *
   * NO consulta nada: se compone con lo que la página ya trajo arriba. La ficha
   * tiene toda esta información, pero repartida en once paneles y abajo del
   * pliegue — y el asesor que entra treinta segundos antes de una llamada no
   * baja a buscarla.
   *
   * Va envuelto en try/catch por el incidente del 24 de septiembre: un rediseño
   * de UNA pantalla tumbó el tablero entero con una excepción en el cliente.
   * Un resumen que falla debe desaparecer, nunca llevarse la ficha con él. */
  let estadoGlobo = null
  try {
    const ultimoTk = zohoTickets.rows?.[0] ?? null
    estadoGlobo = estadoDeCuenta({
      empresa:        cuenta.empresa,
      ultimoContacto: cuenta.ultimo_contacto,
      estado:         cuenta.estado,
      bloqueada:      bloqueo.bloqueada,
      motivosBloqueo: bloqueo.motivos,
      seguimientos,
      actividades,
      soporte,
      ultimoTicket: ultimoTk
        ? { fecha: ultimoTk.apertura || ultimoTk.fecha, categoria: ultimoTk.categoria, folio: ultimoTk.num }
        : null,
      llamadas,
      auditoria: auditoria
        ? {
            nombre: auditoria.nombre,
            estado: auditoriaCase?.estado ?? null,
            // `fecha_auditoria` es un texto tipo «Jun 2026», no una fecha ISO:
            // se pasa tal cual y `fmt` la devuelve sin tocar si no la reconoce.
            fecha:  auditoriaCase?.fecha_auditoria ?? null,
          }
        : null,
      personas: personasConNombre(cuenta),
      corte: planVigente
        ? { mes: planVigente.mes, pct: planVigente.base ? planVigente.pct : null, plan: planVigente.plan }
        : null,
      hoy: hoyEnMexico(),
    })
  } catch (e) {
    console.warn(`[CuentaGlobo] No se pudo componer el estado de ${cuenta.empresa}:`, e)
  }


  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="px-6 pt-5 pb-4 border-b border-border">
        <Link href="/cuentas" className="flex items-center gap-1.5 text-xs text-textLow hover:text-textMid mb-3 w-fit">
          <ArrowLeft size={13} /> Volver a cuentas
        </Link>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold"
              /* La inicial de la empresa es lo PRIMERO de la ficha y pintaba
                 la letra con el color del semáforo sobre su propio tinte al
                 12.5%, encima de la página clara: «Observación» 1.64:1,
                 «Saludable» 1.90:1, «En Riesgo» 2.28:1.

                 El tono se calcula contra la PÁGINA, no contra blanco: este
                 encabezado no tiene fondo propio y debajo está el `#F5F8FB`.
                 Con `tonoSobreClaro` los seis estados se quedaban en
                 4.17–4.33:1 — pasaban el cálculo y no la pantalla. */
              style={{ background: `${cfg.color}20`, color: tonoSobrePagina(cfg.color, 0.125), border: `1px solid ${cfg.color}40` }}>
              {cuenta.empresa.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-lg font-bold text-textHi">{cuenta.empresa}</h1>
                {/* CID de Callpicker, justo donde termina el nombre. Es la llave
                    con la que la cuenta cruza contra llamadas, cortes, tickets y
                    chat — tenerla a la vista evita ir a buscarla a otro lado.
                    Cuando falta se dice, no se deja el hueco: hoy solo TATSA
                    (D59) no la tiene capturada y sin ella no cruza con nada. */}
                {/* Este encabezado NO está dentro de una `.cp-card`: vive sobre
                    el fondo claro de la página. Las dos pastillas traían la
                    paleta de tarjeta oscura —blanco al 66% y ámbar claro— y
                    quedaban claro sobre claro. Van con letra oscura. */}
                {cuenta.cid ? (
                  <span className="font-mono text-xs px-2 py-0.5 rounded"
                    style={{ background: '#DFE8EF', color: '#334155', border: '1px solid #CBD5E1' }}
                    title="CID · Customer ID de Callpicker">
                    CID {cuenta.cid}
                  </span>
                ) : (
                  <span className="font-mono text-xs px-2 py-0.5 rounded"
                    style={{ background: '#FEF3C7', color: '#B45309', border: '1px solid #FDE68A' }}
                    title="Sin CID capturado: esta cuenta no cruza con llamadas, cortes, tickets ni chat">
                    sin CID
                  </span>
                )}
                <span className="font-mono text-xs text-cp bg-cp/10 px-2 py-0.5 rounded">{cuenta.consecutivo}</span>
                <EstadoCuentaBadge estado={cuenta.estado} />
                <SemaforoBadge semaforo={semaforo} score={cuenta.health_score} />
              </div>
              <div className="flex items-center gap-4 mt-1">
                <AsesorBadge asesor={cuenta.asesor} size="md" />
                {cuenta.giro && <span className="text-xs text-textLow">{cuenta.giro}</span>}
                {/* `text-cpTeal` (#0EA5E9) sobre la página clara da 2.55:1, y a
                    qué grupo empresarial pertenece la cuenta es dato, no
                    adorno: no tiene otra señal que lo diga. `text-cp`
                    (#0057FF) mide 5.07:1 y conserva el acento de marca. */}
                {cuenta.grupo_empresarial && (
                  <span className="text-xs text-cp">Grupo: {cuenta.grupo_empresarial}</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {auditoria && (
              <Link href={`/auditoria?caso=${auditoria.id}`}
                className="cp-btn text-xs font-semibold text-white"
                style={{ background: '#10355D' }}
                title={`Ver auditoría: ${auditoria.nombre}`}>
                <ClipboardCheck size={13} /> Auditoría
              </Link>
            )}
            {/* «Actualizar» va junto a Auditoría por instrucción de dirección
                (12 oct 2026). No es un recargar: vuelve a leer las fuentes de
                esta cuenta Y sella su memoria de alertas, que es lo que una
                recarga NO hace. Ver la ruta para por qué no cierra nada. */}
            <CuentaActualizarButton cuentaId={cuentaUUID} />
            <CuentaReunionButton cuentaId={cuentaUUID} />
            {cuenta.zoho_link && (
              <a href={cuenta.zoho_link} target="_blank" rel="noopener noreferrer"
                className="cp-btn cp-btn-ghost text-xs">
                <ExternalLink size={13} /> Zoho CRM
              </a>
            )}
            <CuentaFacHeaderLive
              cid={cuenta.cid ?? null}
              empresa={cuenta.empresa}
              fallback={cuenta.facturacion}
            />
          </div>
        </div>

        {/* El aviso rotativo de la cuenta: UNA nota a la vez, diez segundos, la
            siguiente a los cinco minutos.

            Va AQUÍ —dentro del encabezado, debajo del nombre y de los importes—
            por instrucción de dirección del 26 sep 2026. La primera versión
            flotaba abajo a la izquierda y el menú lateral se la comía: se veía
            media nota. Aquí cae donde la vista ya está puesta al abrir la ficha.

            Colapsa a alto cero cuando no hay nota, así que entre aviso y aviso
            el encabezado se ve exactamente como si no existiera. */}
        <CuentaGlobo estado={estadoGlobo} cuentaId={cuenta.id} empresa={cuenta.empresa} />
      </div>

      {/* Banner: cuenta bloqueada para SAC — va PRIMERO, antes que cualquier
          otro aviso: si la cuenta ya no es cliente, lo demás es secundario. */}
      {bloqueo.bloqueada && (
        <div className="mx-6 mt-4">
          <CuentaBloqueoBanner bloqueo={bloqueo} />
        </div>
      )}

      {/* Banner: perfil incompleto (cuenta sin activo_desde, contacto ni giro) */}
      {!cuenta.activo_desde && !cuenta.contacto_nombre && !cuenta.giro && (
        <div className="mx-6 mt-4 px-4 py-3 rounded-lg bg-amarillo/10 border border-amarillo/30 flex items-start gap-3">
          <AlertTriangle size={16} className="text-amarillo mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-textHi">Perfil incompleto — se requiere captura de datos</p>
            <p className="text-xs text-textMid mt-0.5">
              Solicita al cliente: <strong>fecha de inicio</strong> · <strong>contacto principal</strong> · <strong>giro de negocio</strong> · <strong>servicios contratados</strong> · <strong>MRR</strong>
            </p>
          </div>
        </div>
      )}

      {/* ══ El veredicto de esta cuenta — su ALERTA, en su propia ficha ══════
          Va arriba del todo y antes de los paneles de detalle: es la respuesta
          a «¿qué le pasa a esta cuenta y qué hago hoy?», que es con lo que el
          asesor entra. Los paneles de abajo son la evidencia. */}
      {veredictoCuenta && (
        <div className="mx-6 mt-4">
          <CuentaVeredicto
            veredicto={veredictoCuenta.veredicto}
            guion={guionDe(veredictoCuenta)}
            movimiento={movimiento}
            fuentes={veredictoCuenta.datos.fuentes}
            verTodas={`/alertas${cuenta.asesor ? `?asesor=${encodeURIComponent(cuenta.asesor)}` : ''}`}
          />
        </div>
      )}

      {/* ══ CON QUIÉN HABLÓ CALLPICKER, NO SÓLO LA MESA ══════════════════════
          Justo debajo del veredicto y antes de los paneles de detalle, porque
          responde lo que hay que saber ANTES de descolgar: el veredicto dice
          «lleva 91 días sin contacto» —y es verdad de la mesa KAM— y esto dice
          si Soporte, Ventas o Facturación hablaron con el cliente después.
          Medido en LINEACEL: la alerta dice 2026-09-08 y Callpicker le escribió
          el 2026-11-03.

          SECCIÓN FIJA: se pinta aunque no haya dato, y entonces dice por qué.
          [[feedback-cero-sin-medicion]] */}
      {comunicaciones && (
        <div className="mx-6 mt-4">
          <CuentaComunicaciones
            medicion={comunicaciones.medicion}
            cid={cuenta.cid ? String(cuenta.cid) : null}
            cortadoEn={comunicaciones.corte}
            ultimoContactoKam={ultimoContactoKam}
            /* El reloj se mira AQUÍ y no dentro del panel: un componente que
               lee la hora no se puede probar con el calendario en la mano, y
               esta regla —primera semana de cada mes— sólo se prueba así. */
            cadencia={cadenciaDelCorte(comunicaciones.corte, hoyEnMexico())}
          />
        </div>
      )}

      {/* ══ LOS COMPROMISOS DE ATENCIÓN DE ESTA CUENTA ═══════════════════════
          Debajo del veredicto y ARRIBA de los paneles, porque responde la
          pregunta siguiente: el veredicto dice qué le pasa, esto dice para
          cuándo hay que haberlo atendido y con qué se cierra.

          Es SECCIÓN FIJA: se pinta aunque no haya ninguna alerta abierta, y en
          ese caso lo dice con palabras. Esconderla cuando está vacía haría que
          «sin alertas» y «no se midió» se vieran igual, que es exactamente lo
          que no se puede colapsar. [[feedback-cero-sin-medicion]]

          `superficie="clara"`: esta ficha NO tiene ni una `.cp-card` —medido—,
          así que es isla clara y la letra va oscura.
          [[atlas-dashboard-contrast-architecture]] */}
      <div className="mx-6 mt-4">
        <CompromisosDeCuenta
          cuentaId={cuenta.id}
          superficie="clara"
          rol={h.get('x-user-rol') ?? 'viewer'}
        />
      </div>

      <div className="p-6 grid grid-cols-1 xl:grid-cols-3 gap-5">

        {/* LEFT COL — Health Score + info */}
        <div className="space-y-5">

          {/* Health Score — Diagnóstico automático 6 dimensiones */}
          <HealthScoreDiagnostico
            cuenta={cuenta}
            seguimientos={seguimientos}
            ticketRows={zohoTickets.rows}
            diasCliente={diasCliente}
            auditoriaEstado={auditoriaCase?.estado ?? null}
            auditoriaNombre={auditoriaCase?.nombre ?? null}
            revisionesAdopcion={revisionesAdopcion}
          />

          {/* Info básica */}
          <div className="cp-card space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-textMid uppercase tracking-wide">Información</h3>
              <CuentaInfoEditor cuenta={cuenta} canEdit={canEdit} />
            </div>
            {/* Servicios — lista dinámica primero, fallback al campo legacy */}
            {(cuenta.servicios_json && cuenta.servicios_json.length > 0) ? (
              <div>
                <p className="text-[10px] text-textLow mb-1.5">Servicios contratados</p>
                <div className="flex flex-wrap gap-1.5">
                  {cuenta.servicios_json.map((sv, i) => (
                    <div key={i} className="bg-cp/10 border border-cp/20 rounded-lg px-2 py-1">
                      <p className="text-xs text-cp font-medium">{sv.nombre}</p>
                      {sv.descripcion && <p className="text-[10px] text-textLow">{sv.descripcion}</p>}
                    </div>
                  ))}
                </div>
              </div>
            ) : cuenta.servicio ? (
              <div><p className="text-[10px] text-textLow mb-0.5">Servicio</p>
                <p className="text-xs text-textHi">{cuenta.servicio}</p></div>
            ) : null}

            {/* ── Números Callpicker (DIDs) ──────────────────────────────
                Azul cielo con letra blanca, como pidió dirección, para que se
                distingan de las pastillas de servicios.

                Los dos `background` de dentro NO son decorativos: esto vive en
                una `.cp-card` y globals.css fuerza a blanco todo <span> que no
                declare uno. Sin ellos la etiqueta desaparecería sobre el azul.

                La etiqueta se pinta TAL CUAL viene del export: es como el
                cliente bautizó ese número y puede diferir a propósito. */}
            {dids.length > 0 && (
              <div>
                <p className="text-[10px] text-textLow mb-1.5">
                  Números Callpicker · {dids.length.toLocaleString('es-MX')}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {dids.slice(0, MAX_DIDS_VISIBLES).map(d => (
                    <div key={d.numero}
                      title={d.etiqueta ? `${d.display} — ${d.etiqueta}` : d.display}
                      style={{ background: DID_RELLENO, border: '1px solid #0284C7', borderRadius: 8, padding: '3px 9px' }}>
                      <p style={{ background: 'transparent', color: '#FFFFFF', fontSize: 12, fontWeight: 700, margin: 0, whiteSpace: 'nowrap' }}>
                        {d.display}
                      </p>
                      {d.etiqueta && (
                        <p style={{ background: 'transparent', color: 'rgba(255,255,255,0.88)', fontSize: 10, margin: 0, maxWidth: 190, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {d.etiqueta}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
                {/* Hay cuentas con cientos de números —una llega a 596—:
                    pintarlos todos rompe la ficha. El resto va plegado, pero
                    NO oculto: la cuenta de arriba ya dice cuántos son. */}
                {dids.length > MAX_DIDS_VISIBLES && (
                  <details style={{ marginTop: 6 }}>
                    <summary style={{ fontSize: 11, color: '#8AD7F8', cursor: 'pointer', listStyle: 'none', fontWeight: 600 }}>
                      Ver los {(dids.length - MAX_DIDS_VISIBLES).toLocaleString('es-MX')} restantes
                    </summary>
                    <div className="flex flex-wrap gap-1.5" style={{ marginTop: 6 }}>
                      {dids.slice(MAX_DIDS_VISIBLES).map(d => (
                        <div key={d.numero}
                          title={d.etiqueta ? `${d.display} — ${d.etiqueta}` : d.display}
                          style={{ background: DID_RELLENO, border: '1px solid #0284C7', borderRadius: 8, padding: '3px 9px' }}>
                          <p style={{ background: 'transparent', color: '#FFFFFF', fontSize: 12, fontWeight: 700, margin: 0, whiteSpace: 'nowrap' }}>
                            {d.display}
                          </p>
                          {d.etiqueta && (
                            <p style={{ background: 'transparent', color: 'rgba(255,255,255,0.88)', fontSize: 10, margin: 0, maxWidth: 190, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {d.etiqueta}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </details>
                )}
              </div>
            )}

            {/* ── En portabilidad ────────────────────────────────────────────
                Los números que el cliente está trayendo y que TODAVÍA NO son
                nuestros. Van en su propio bloque y con su propio conteo, no
                sumados a los de arriba: «Números Callpicker · N» responde a
                «¿qué números tiene hoy?», y un número en trámite no es uno de
                esos. Salen de `data/dids-portabilidad.json` porque `dids.json`
                lo genera un script y borraría cualquier fila escrita a mano.

                Mismo tratamiento de color que las pastillas azules —relleno
                calculado contra el blanco PISADO, etiqueta en `<p>` con
                `background` declarado— y ámbar para que no se confundan con un
                DID entregado. */}
            {portabilidad.length > 0 && (
              <div>
                <p className="text-[10px] text-textLow mb-1.5">
                  En portabilidad · {portabilidad.length.toLocaleString('es-MX')} — aún no son nuestros
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {portabilidad.map(p => (
                    <div key={p.numero}
                      title={[p.display, p.etiqueta, p.desde ? `en trámite desde ${p.desde}` : '', p.nota]
                        .filter(Boolean).join(' — ')}
                      style={{ background: PORT_RELLENO, border: '1px solid #F59E0B', borderRadius: 8, padding: '3px 9px' }}>
                      <p style={{ background: 'transparent', color: '#FFFFFF', fontSize: 12, fontWeight: 700, margin: 0, whiteSpace: 'nowrap' }}>
                        {p.display}
                      </p>
                      {p.etiqueta && (
                        <p style={{ background: 'transparent', color: 'rgba(255,255,255,0.88)', fontSize: 10, margin: 0, maxWidth: 190, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {p.etiqueta}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Plan contratado según el último corte de facturación. Se lee de
                la fuente viva; no toca ningún campo de la cuenta. */}
            {planVigente?.plan && (
              <div>
                <p className="text-[10px] text-textLow mb-0.5">Plan contratado (último corte)</p>
                <p className="text-xs text-textHi font-medium">{planVigente.plan}</p>
                {/* Los minutos salen de la base REAL, no de la columna del
                    archivo: en los planes por extensiones esa columna trae 1 y
                    aquí se leía «1 min incluidos · 175% consumido». La regla de
                    1,500 minutos por extensión vive en lib/plan-minutos.ts. */}
                <p className="text-[10px] text-textLow">
                  {planVigente.mes}
                  {planVigente.base !== null && ` · ${planVigente.base.toLocaleString('es-MX')} min incluidos`}
                  {planVigente.origenBase === 'extensiones' && planVigente.extensiones
                    && ` (${planVigente.extensiones} ext × 1,500)`}
                  {/* El `!== null` es explícito a propósito. `null > 0` ya daba
                      `false` y no se pintaba nada, así que el comportamiento no
                      cambia — pero dependía de una coerción, no de una decisión,
                      y «sin medir» y «cero» tienen que distinguirse a la vista
                      del que lee el código. Ver [[feedback-cero-sin-medicion]]. */}
                  {planVigente.pct !== null && planVigente.pct > 0
                    && ` · ${planVigente.pct.toFixed(0)}% consumido`}
                  {planVigente.uso && ` · uso ${planVigente.uso}`}
                </p>
              </div>
            )}

            {/* Cliente activo desde — se muestra SIEMPRE. Cuando falta el dato
                queda visible como pendiente en vez de desaparecer del panel. */}
            <div className="flex items-center gap-2 text-xs flex-wrap">
              <Calendar size={12} className="text-textLow flex-shrink-0" />
              <span className="text-textMid">Cliente activo desde:</span>
              {cuenta.activo_desde ? (
                <>
                  <span className="text-textHi font-medium">
                    {textoFecha(cuenta.activo_desde, { year: 'numeric', month: 'long' }) ?? '—'}
                  </span>
                  <span className="text-cpTeal">
                    ({diasCliente >= 365
                      ? `${Math.floor(diasCliente / 365)} año${Math.floor(diasCliente / 365) !== 1 ? 's' : ''}`
                      : `${diasCliente}d`})
                  </span>
                </>
              ) : (
                <span className="font-medium px-1.5 py-0.5 rounded"
                  style={{ background: 'rgba(234,179,8,0.15)', color: '#EAB308' }}>
                  Sin registrar — capturar con el cliente
                </span>
              )}
            </div>

            {/* Contactos — lista dinámica primero, fallback al campo legacy
             *
             * El `id` es el destino de la alerta `sin_contactos`: el botón del
             * panel de alertas aterriza aquí, no en lo alto de la ficha. El
             * `scrollMarginTop` existe porque el encabezado es pegajoso y sin él
             * el ancla deja la sección justo debajo, fuera de la vista. */}
            <div id="contactos" style={{ scrollMarginTop: 96 }} />
            {(cuenta.contactos_json && cuenta.contactos_json.length > 0) ? (
              <div className="space-y-2">
                <p className="text-[10px] text-textLow">Contactos ({cuenta.contactos_json.length})</p>
                {cuenta.contactos_json.map((ct, i) => (
                  <div key={i} className="bg-surface rounded-lg px-3 py-2 border border-border">
                    <p className="text-xs font-medium text-textHi">{ct.nombre}</p>
                    {ct.cargo && <p className="text-[11px] text-textLow">{ct.cargo}</p>}
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1">
                      {ct.tel && (
                        <div className="flex items-center gap-1">
                          <Phone size={10} className="text-textLow" />
                          <span className="text-[11px] text-textMid">{ct.tel}</span>
                        </div>
                      )}
                      {ct.email && (
                        <div className="flex items-center gap-1">
                          <span className="text-[11px] text-textLow">{ct.email}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : cuenta.contacto_nombre ? (
              <div><p className="text-[10px] text-textLow mb-0.5">Contacto</p>
                <p className="text-xs text-textHi">{cuenta.contacto_nombre}</p>
                {cuenta.contacto_cargo && <p className="text-[11px] text-textLow">{cuenta.contacto_cargo}</p>}
                {cuenta.contacto_tel && (
                  <div className="flex items-center gap-1.5 mt-1">
                    <Phone size={11} className="text-textLow" />
                    <span className="text-xs text-textMid">{cuenta.contacto_tel}</span>
                  </div>
                )}
              </div>
            ) : null}

            {cuenta.pagina_web && (
              <a href={cuenta.pagina_web} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-xs text-cp hover:text-cpTeal transition-colors">
                <Globe size={12} /> {cuenta.pagina_web.replace(/^https?:\/\//, '')}
              </a>
            )}
            {cuenta.direccion_fiscal && (
              <div className="flex items-start gap-1.5 text-xs">
                <MapPin size={12} className="text-textLow mt-0.5 flex-shrink-0" />
                <span className="text-textMid">{cuenta.direccion_fiscal}</span>
              </div>
            )}
            {cuenta.tamano_empresa && (
              <div className="flex items-center gap-1.5 text-xs">
                <Building2 size={12} className="text-textLow" />
                <span className="text-textMid">{cuenta.tamano_empresa}</span>
                {cuenta.total_empleados && <span className="text-textLow">· {cuenta.total_empleados} empleados</span>}
              </div>
            )}

            {/* Datos localizados por Atlas — dentro de la misma tarjeta, en
                violeta, para distinguirlos de lo capturado por el KAM. */}
            <DatosEnriquecidosPanel datos={enriquecido} />
          </div>

          {/* Callpicker Chat — solo en las cuentas que lo tienen */}
          {chat && <CuentaChatPanel chat={chat} />}

          {/* Adopción de Producto — interactiva con historial.
              El ancla la usa la alerta `uso_bajo`. */}
          <div id="adopcion" style={{ scrollMarginTop: 96 }} />
          <AdopcionProducto cuentaId={String(cuenta.id)} asesor={cuenta.asesor ?? ''} />

          {/* Radar de Cuenta — evaluación automática de ATLAS + 12 preguntas del asesor.
              El ancla la usa la alerta `sin_radar`. */}
          <div id="radar" style={{ scrollMarginTop: 96 }} />
          <RadarCuenta cuentaId={String(cuenta.id)} asesor={cuenta.asesor ?? ''} canEdit={canEdit} />
        </div>

        {/* CENTER + RIGHT — Seguimientos + Oportunidades */}
        <div className="xl:col-span-2 space-y-5">

          {/* ── «EVOLUCIÓN HEALTH SCORE» SE RETIRÓ (6 nov 2026) ──────────────
              Instrucción de dirección: «no tiene ningún valor o apoyo a todo lo
              que se encuentra sobre la cuenta y solo ensucia la vista y
              confunde».

              Y el dato le daba la razón: `health_score_historial` tiene OCHO
              filas de ocho cuentas —una tabla que se creó y nunca se llenó—,
              así que el panel salía en un puñado de fichas y con UN punto. Una
              gráfica de evolución con un punto no muestra evolución: muestra
              que no hay con qué compararla, y ocupa el mismo sitio que algo
              que sí informaría.

              EL HISTORIAL SE SIGUE GRABANDO (ver `lib/supabase.ts`): lo que se
              retiró es la vista, no el dato. Si algún día la tabla se llena de
              verdad, el panel se recupera del historial de git. */}

          {/* Oportunidades — sólo de las columnas de `cuentas`.
              La lista de la tabla `oportunidades` salió de aquí: 0 filas y
              ningún escritor, así que su `.map` nunca pintó nada. */}
          {(cuenta.upsell_producto || cuenta.crossell_producto) && (
            <div className="cp-card">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-semibold text-textMid uppercase tracking-wide">Oportunidades</h3>
                <span className="text-xs text-cpTeal">Upsell / Cross-sell</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {cuenta.upsell_producto && (
                  <div className="bg-cpTeal/5 border border-cpTeal/20 rounded-lg p-3">
                    <p className="text-[10px] text-textLow mb-1 uppercase tracking-wide">↑ Upsell</p>
                    <p className="text-sm font-semibold text-cpTeal">{cuenta.upsell_producto}</p>
                    {cuenta.valor_upsell_estimado && (
                      <p className="text-xs text-textMid mt-1">Est. {formatMXN(cuenta.valor_upsell_estimado)}</p>
                    )}
                  </div>
                )}
                {cuenta.crossell_producto && (
                  <div className="bg-purple-500/5 border border-purple-500/20 rounded-lg p-3">
                    <p className="text-[10px] text-textLow mb-1 uppercase tracking-wide">⇄ Cross-sell</p>
                    <p className="text-sm font-semibold text-purple-400">{cuenta.crossell_producto}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* El panel «Tickets» de la tabla de Supabase se retiró el 6 nov
              2026. No se pierde nada visible: nunca pudo pintarse —la tabla
              tiene 0 filas y ningún escritor— y los tickets reales son los de
              Zoho Desk, que esta misma ficha enseña más abajo en
              `CuentaTicketsPanel`. Se recupera del historial de git si algún
              día la tabla llega a usarse. */}

          {/* Relacionamiento y reuniones — alimenta score_relacional (15% del HS) */}
          <CuentaRelacionPanel
            relacion={relacion}
            reuniones={reunionesCuenta.rows}
            migracionPendiente={!reunionesCuenta.vinculoDisponible}
          />

          {/* Documentos anexados a esta cuenta */}
          <CuentaAnexosPanel
            anexos={anexosCuenta.rows}
            tablaExiste={anexosCuenta.tablaExiste}
          />

          {/* Observaciones Auditoría */}
          {auditoriaCase && (() => {
            const ACOLOR: Record<string, string> = {
              en_riesgo:'#ef4444', rescatable:'#22c55e',
              activo:'#1D6CAA', recuperado:'#1D6CAA', perdido:'#667384',
            }
            const ALABEL: Record<string, string> = {
              en_riesgo:'En Riesgo', rescatable:'Rescatable',
              activo:'Activo', recuperado:'Recuperado', perdido:'Perdido',
            }
            const stColor  = ACOLOR[auditoriaCase.estado] ?? '#1D6CAA'
            const stLabel  = ALABEL[auditoriaCase.estado] ?? auditoriaCase.estado
            const top3h    = auditoriaCase.hallazgos.slice(0, 3)
            const top2p    = auditoriaCase.plan_inmediato.slice(0, 2)
            const rec      = auditoriaCase.recomendacion_central
            const truncRec = rec.length > 220 ? rec.slice(0, 220) + '…' : rec
            return (
              <div style={{ background:'#fff', border:'1px solid #DFE8EF', borderRadius:12, padding:'14px 16px' }}>
                {/* Header */}
                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:10 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                    <span style={{ fontSize:11, fontWeight:700, color:'#082742', textTransform:'uppercase', letterSpacing:'0.06em' }}>
                      Observaciones Auditoría
                    </span>
                    {/* Letra y fondo del mismo color: con «rescatable» el
                        verde daba 2.10:1 a 9px. Los otros cuatro estados se
                        quedaban entre 3.3 y 4.3:1 — se leían, pero tampoco
                        cumplían. `pastillaClara` los arregla los cinco. */}
                    <span style={{ fontSize:9, fontWeight:700, ...pastillaClara(stColor), padding:'2px 8px', borderRadius:99, textTransform:'uppercase', letterSpacing:'0.05em' }}>
                      {stLabel}
                    </span>
                  </div>
                  <Link href={`/auditoria?caso=${auditoriaCase.id}`}
                    style={{ fontSize:11, fontWeight:700, color:'#10355D', background:'#F5F8FB', border:'1px solid #A8BACB', borderRadius:6, padding:'4px 12px', display:'flex', alignItems:'center', gap:4, textDecoration:'none' }}>
                    <ClipboardCheck size={11} /> Ver auditoría completa →
                  </Link>
                </div>

                {/* Meta */}
                {/* `PLATA` (#A8BACB) es tinta de fondo MARINO —6.25:1 ahí—; este
                    panel es blanco y ahí mide 1.99:1. No lo pisa nadie: es texto
                    casi invisible HOY, y lo dice el propio comentario del token
                    en `lib/paleta-cs.ts`. El tenue de fondo claro es TX_BAJO. */}
                <p style={{ fontSize:11, color:TX_BAJO, margin:'0 0 10px' }}>
                  {auditoriaCase.fecha_periodo} · v{auditoriaCase.version} · Auditado: {auditoriaCase.fecha_auditoria}
                </p>

                {/* KPIs */}
                {auditoriaCase.kpis.length > 0 && (
                  <div style={{ display:'flex', gap:6, flexWrap:'wrap', marginBottom:12 }}>
                    {auditoriaCase.kpis.map((k, i) => (
                      <div key={i} style={{ background:`${k.color}10`, border:`1px solid ${k.color}30`, borderRadius:8, padding:'4px 10px' }}>
                        {/* El alfa real del fondo es `10` = 0.0627, no el 0.14
                            por omisión: calcular contra el fondo equivocado es
                            el error que ya costó dos etiquetas hoy. A 9px el
                            objetivo se queda en 4.5:1, no se baja. */}
                        <p style={{ fontSize:9, color:tonoSobreClaro(k.color, 0.0627), fontWeight:700, textTransform:'uppercase', margin:0 }}>{k.label}</p>
                        <p style={{ fontSize:11, color:'#082742', fontWeight:600, margin:0 }}>{k.value}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Problema raíz */}
                <div style={{ marginBottom:10 }}>
                  <p style={{ fontSize:10, fontWeight:700, color:'#3D4B5C', textTransform:'uppercase', letterSpacing:'0.05em', margin:'0 0 3px' }}>⚡ Problema Raíz</p>
                  <p style={{ fontSize:12, color:'#082742', lineHeight:1.55, margin:0 }}>{auditoriaCase.problema_raiz}</p>
                </div>

                {/* Señal de alarma */}
                {auditoriaCase.senal_alarma && (
                  <div style={{ background:'#FFF7ED', border:'1px solid #FED7AA', borderRadius:8, padding:'8px 12px', marginBottom:10 }}>
                    <p style={{ fontSize:10, fontWeight:700, color:'#C2410C', margin:'0 0 2px', textTransform:'uppercase' }}>⚠ Señal de Alarma</p>
                    <p style={{ fontSize:11, color:'#7C2D12', lineHeight:1.5, margin:0 }}>
                      {auditoriaCase.senal_alarma.length > 200 ? auditoriaCase.senal_alarma.slice(0, 200) + '…' : auditoriaCase.senal_alarma}
                    </p>
                  </div>
                )}

                {/* Hallazgos clave */}
                {top3h.length > 0 && (
                  <div style={{ marginBottom:10 }}>
                    <p style={{ fontSize:10, fontWeight:700, color:'#3D4B5C', textTransform:'uppercase', letterSpacing:'0.05em', margin:'0 0 5px' }}>
                      🔍 Hallazgos clave · {auditoriaCase.hallazgos.length} en total
                    </p>
                    <div style={{ display:'flex', flexDirection:'column', gap:4 }}>
                      {top3h.map((h, i) => (
                        <div key={i} style={{ display:'flex', gap:6, alignItems:'flex-start' }}>
                          <span style={{ color:TX_BAJO, fontSize:13, flexShrink:0, lineHeight:1.4 }}>·</span>
                          <p style={{ fontSize:11, color:'#334155', lineHeight:1.5, margin:0 }}>
                            {h.length > 140 ? h.slice(0, 140) + '…' : h}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Plan inmediato */}
                {top2p.length > 0 && (
                  <div style={{ marginBottom:12 }}>
                    <p style={{ fontSize:10, fontWeight:700, color:'#3D4B5C', textTransform:'uppercase', letterSpacing:'0.05em', margin:'0 0 5px' }}>
                      📋 Próximos pasos
                    </p>
                    <div style={{ display:'flex', flexDirection:'column', gap:4 }}>
                      {top2p.map((pl, i) => (
                        <div key={i} style={{ display:'flex', gap:6, alignItems:'flex-start' }}>
                          <span style={{ color:'#10355D', fontSize:11, flexShrink:0, fontWeight:700, lineHeight:1.5 }}>{i + 1}.</span>
                          <p style={{ fontSize:11, color:'#334155', lineHeight:1.5, margin:0 }}>
                            {pl.accion.length > 130 ? pl.accion.slice(0, 130) + '…' : pl.accion}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recomendación central */}
                <div style={{ background:'#F5F8FB', borderRadius:8, padding:'8px 12px', borderLeft:'3px solid #10355D' }}>
                  <p style={{ fontSize:10, fontWeight:700, color:'#10355D', margin:'0 0 3px', textTransform:'uppercase' }}>💡 Recomendación central</p>
                  <p style={{ fontSize:11, color:'#082742', lineHeight:1.6, margin:0 }}>{truncRec}</p>
                </div>
              </div>
            )
          })()}

          {/* Tickets Zoho Desk — por cuenta */}
          <CuentaTicketsPanel
            rows={zohoTickets.rows}
            total={zohoTickets.total}
            matchedBy={zohoTickets.matchedBy}
            comoCruzo={zohoTickets.comoCruzo}
            fallas={soporte?.historia.fallas ?? 0}
            cid={cuenta.cid ?? null}
            empresa={cuenta.empresa}
          />

          {/* Actividades SAC */}

          {/* Facturación — Factura Mensual y MRR salen del corte GRC */}
          <CuentaFacturacionPanel
            cid={cuenta.cid ?? null}
            empresa={cuenta.empresa}
          />

          {/* Cortes de facturación — consumo por periodo */}
          <CuentaCortesPanel
            cid={cuenta.cid ?? null}
            empresa={cuenta.empresa}
          />

          {/* Atención de llamadas — entrantes y salientes, debajo de los cortes.
              El ancla la necesitan `llamadas_sin_contestar` y
              `llamadas_perdidas_masivas` del catálogo de alertas: su enlace
              tiene que caer en este panel y no en lo alto de la ficha. */}
          <div id="llamadas" style={{ scrollMarginTop: 96 }} />
          {llamadas
            ? <CuentaLlamadasPanel l={llamadas} meta={LLAMADAS_META} cola={colaLlamadas} />
            : <LlamadasSinLectura cid={cuenta.cid ?? null} meta={LLAMADAS_META} />}

          {/* Seguimiento KAM y Observaciones KAM cierran la ficha.
              Dirección los bajó al final, después de Atención de llamadas:
              lo de arriba es diagnóstico —lo que la cuenta ES— y esto es
              lo que el KAM escribe. Se lee después de haber visto el caso,
              no antes. */}
          {/* Seguimientos — el ancla la usan las alertas de silencio
              (`silencio_30`, `silencio_60`, `nunca_contactada`), que se
              resuelven exactamente aquí: registrando el contacto. */}
          <div id="seguimientos" style={{ scrollMarginTop: 96 }} />
          <div className="cp-card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-semibold text-textMid uppercase tracking-wide flex items-center gap-2">
                <MessageSquare size={13} /> Seguimiento KAM
              </h3>
              <span className="text-xs text-textLow">{seguimientos.length} registros</span>
            </div>
            <SeguimientoForm cuentaId={cuenta.id} asesor={cuenta.asesor} canEdit={canEdit}
              consecutivo={cuenta.consecutivo} cid={cuenta.cid} empresa={cuenta.empresa} />
            <div className="mt-4 space-y-3">
              {seguimientos.length === 0 ? (
                <p className="text-xs text-textLow text-center py-6">Sin actividad registrada</p>
              ) : seguimientos.map(s => {
                /* La solicitud de cancelación se pinta desarmada: el formato,
                   la cuenta a la que quedó ligada y la acción de retención van
                   como campos, no enterrados en el párrafo. Lo que NO se
                   declaró se dice con palabras — una solicitud registrada antes
                   de esta regla no trae nada, y rellenar el hueco en silencio
                   sería inventarlo. */
                const sol = s.tipo === SOLICITUD_CANCELACION ? leerSolicitud(s.descripcion) : null
                return (
                <div key={s.id} className="flex gap-3">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-cp/10 flex items-center justify-center text-cp">
                    {sol ? <ShieldAlert size={13} /> : <MessageSquare size={13} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-xs font-semibold text-textHi">
                        {etiquetaTipoSeguimiento(s.tipo)}
                      </span>
                      <SeguimientoStatusSelect seguimientoId={s.id} resultado={s.resultado}
                        tipo={s.tipo} canEdit={canEdit} />
                      <span className="text-[10px] text-textLow ml-auto flex-shrink-0">
                        {textoFecha(s.fecha) ?? s.fecha}
                      </span>
                    </div>
                    {sol ? (
                      <div className="text-xs text-textMid space-y-0.5">
                        <p>
                          <span className="text-textLow">Formato: </span>
                          {sol.url
                            ? <a href={sol.url} target="_blank" rel="noopener noreferrer"
                                className="text-cp hover:underline">
                                {sol.enviado ? 'enviado' : 'pendiente de enviar'} — abrir
                              </a>
                            : <span className="text-naranja">no se declaró</span>}
                        </p>
                        <p>
                          <span className="text-textLow">Cuenta ligada: </span>
                          {sol.cuenta ?? <span className="text-naranja">no se declaró</span>}
                        </p>
                        <p>
                          <span className="text-textLow">Para evitar la baja: </span>
                          {sol.accion ?? <span className="text-naranja">no se declaró</span>}
                        </p>
                        {sol.detalle && <p className="pt-0.5">{sol.detalle}</p>}
                      </div>
                    ) : (
                      s.descripcion && <p className="text-xs text-textMid">{s.descripcion}</p>
                    )}
                    {s.asesor && <p className="text-[11px] text-textLow mt-0.5">{s.asesor}</p>}
                  </div>
                </div>
                )
              })}
            </div>
          </div>

          {/* Notas KAM — Server Actions, build válido.
              El ancla la usa la alerta `sin_ficha`. */}
          <div id="ficha" style={{ scrollMarginTop: 96 }} />
          {(() => {
            const obs = cuenta.observaciones_kam?.trim() || null
            const entradas = parseObservaciones(cuenta.observaciones_kam)
            return (
              <div style={{ background:'#fff', border:'1px solid #DFE8EF', borderRadius:12, padding:'14px 16px' }}>
                {/* Encabezado */}
                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:10 }}>
                  <span style={{ fontSize:11, fontWeight:700, color:'#082742', textTransform:'uppercase', letterSpacing:'0.06em' }}>
                    Observaciones KAM
                  </span>
                  {obs && canEdit && (
                    <form action={deleteKam} style={{ margin:0 }}>
                      <input type="hidden" name="cuenta_id" value={cuenta.id} />
                      <button type="submit"
                        style={{ fontSize:13, color:'#DC2626', background:'none', border:'none', cursor:'pointer', fontWeight:600 }}
                      >
                        🗑 Borrar
                      </button>
                    </form>
                  )}
                </div>

                {/* Bitácora: una entrada por resumen, con su separador de fecha */}
                {entradas.length === 0 ? (
                  <p style={{ fontSize:12, color:TX_BAJO, fontStyle:'italic', margin:'0 0 12px' }}>Sin observaciones registradas.</p>
                ) : (
                  <div style={{ margin:'0 0 12px' }}>
                    {entradas.map((e, i) => (
                      <div key={i} style={{ marginBottom: i === entradas.length - 1 ? 0 : 14 }}>
                        {/* El separador de fecha que pidió dirección: deja ver
                            de un vistazo qué semanas tienen resumen y cuáles
                            se saltaron. */}
                        <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:5 }}>
                          <span style={{
                            background: e.fecha ? '#F5F8FB' : '#F5F8FB',
                            color: e.fecha ? '#10355D' : '#3D4B5C',
                            border: `1px solid ${e.fecha ? '#A8BACB' : '#DFE8EF'}`,
                            fontSize:10.5, fontWeight:700, padding:'2px 8px', borderRadius:99, whiteSpace:'nowrap',
                          }}>
                            {e.fecha ? fmtFechaKam(e.fecha) : 'Sin fecha'}
                            {e.semana ? ` · Sem. ${e.semana}` : ''}
                          </span>
                          {e.autor && (
                            <span style={{ background:'transparent', fontSize:10.5, color:'#3D4B5C', fontWeight:600 }}>{e.autor}</span>
                          )}
                          {e.automatica && (
                            <span style={{ background:'#FEF3C7', color:'#B45309', border:'1px solid #FDE68A', fontSize:9.5, fontWeight:700, padding:'1px 7px', borderRadius:99 }}>
                              automático
                            </span>
                          )}
                          <span style={{ flex:1, height:1, background:'#DFE8EF' }} />
                        </div>
                        <p style={{ fontSize:13, color:'#082742', lineHeight:1.65, whiteSpace:'pre-wrap', margin:0, paddingLeft:2 }}>
                          {e.cuerpo}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Alta de resumen semanal — el camino normal del asesor.
                    Va SEPARADO del editor de abajo a propósito: aquí solo se
                    agrega, así que un resumen nuevo no puede borrar por
                    descuido el historial anterior. */}
                {canEdit && (
                  <form action={agregarObservacionKam} style={{ marginTop:4, marginBottom:10 }}>
                    <input type="hidden" name="cuenta_id" value={cuenta.id} />
                    <textarea
                      name="resumen"
                      rows={4}
                      required
                      placeholder={'Resumen de la semana — breve.\n• Comportamiento de la cuenta\n• Tickets\n• Reuniones internas'}
                      style={{
                        width:'100%', padding:'10px 12px', borderRadius:8,
                        border:'1px solid #CBD5E1', fontSize:13, color:'#082742',
                        fontFamily:'inherit', resize:'vertical', boxSizing:'border-box',
                        lineHeight:1.6,
                      }}
                    />
                    <div style={{ display:'flex', alignItems:'center', gap:10, marginTop:8 }}>
                      <button type="submit" style={{
                        padding:'7px 18px', borderRadius:7, border:'none',
                        background:'#10355D', color:'#fff',
                        fontSize:12, fontWeight:700, cursor:'pointer',
                      }}>
                        ＋ Agregar resumen
                      </button>
                      <span style={{ fontSize:11, color:'#3D4B5C' }}>
                        Se guarda con la fecha de hoy y tu nombre. No reemplaza lo anterior.
                      </span>
                    </div>
                  </form>
                )}

                {/* Editor del texto completo — para CORREGIR lo ya escrito */}
                {canEdit && (
                  <details style={{ marginTop:4 }}>
                    <summary style={{
                      fontSize:12, fontWeight:600, color:'#3D4B5C',
                      background:'#F5F8FB', border:'1px solid #DFE8EF',
                      borderRadius:6, padding:'6px 12px', cursor:'pointer',
                      listStyle:'none',
                    }}>
                      ✏ Corregir el historial completo
                    </summary>
                    <p style={{ fontSize:11, color:'#B45309', background:'#FFFBEB', border:'1px solid #FDE68A', borderRadius:6, padding:'7px 10px', margin:'8px 0 0' }}>
                      Esto reemplaza TODA la bitácora, no agrega. Úsalo solo para corregir
                      algo ya escrito. Cada entrada abre con su línea <code>━━ fecha ━━</code>:
                      si la borras, esa entrada pierde su fecha.
                    </p>
                    <form action={updateKam} style={{ marginTop:10 }}>
                      <input type="hidden" name="cuenta_id" value={cuenta.id} />
                      <textarea
                        name="observaciones_kam"
                        defaultValue={obs ?? ''}
                        rows={12}
                        placeholder="Estado de la relación, compromisos, riesgos, acuerdos..."
                        style={{
                          width:'100%', padding:'10px 12px', borderRadius:8,
                          border:'1px solid #CBD5E1', fontSize:13, color:'#082742',
                          fontFamily:'inherit', resize:'vertical', boxSizing:'border-box',
                          lineHeight:1.6,
                        }}
                      />
                      <button type="submit" style={{
                        marginTop:8, padding:'7px 18px', borderRadius:7, border:'none',
                        background:'#10355D', color:'#fff',
                        fontSize:12, fontWeight:700, cursor:'pointer',
                      }}>
                        💾 Reemplazar historial
                      </button>
                    </form>
                  </details>
                )}
              </div>
            )
          })()}

        </div>
      </div>
    </div>
  )
}
