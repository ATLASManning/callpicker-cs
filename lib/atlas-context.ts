/**
 * atlas-context.ts — Construye el contexto dinámico para Atlas IA.
 * Solo se llama desde rutas de servidor (app/api/chat/route.ts).
 */
import { supabaseAdmin } from './supabase'
import { TICKETS as TICKETS_NORM, COBERTURA, NOTA_SOLO_CERRADOS } from './tickets-norm'
import { STATIC_CASES } from '@/app/auditoria/cases'
import { soporteDeCuenta } from './soporte-cuenta'
import {
  seguimientosTienenOrigen, columnasSeguimiento, ETIQUETA_ORIGEN,
} from './contacto-cuenta'
import { cortesDeCuenta } from './cortes-cuenta'
import { detectDataGaps, CAMPOS_GAP_SELECT, type CuentaGapInput } from './data-gaps'
import { contarRespuestasRadar } from './radar'
import { normalizarNombre, NOMBRES_CHURN_GRC, NOMBRES_CANCELACION } from './elegibilidad'
import { getZohoMap, lookupZoho } from './zoho-enrich'
import { datosEnriquecidosDeCuenta } from './enriquecimiento/cuenta'
import { esConElCliente, etiquetaTipo } from './reuniones-tipo'
import { lineaSeguimientosKAM } from './seguimiento-tipos'
import { AAA_GRC_MESES_CERRADOS, GRC_MES_EXCLUIDO } from './grc-cerrados'
import { REPORTE_S31_NOV_2026 } from '@/app/churn/reporte-actual'
import { ahoraEnMexico, fechaLocal, hoyEnMexico } from './fecha-local'
import { seccionesGlosario } from './glosario-atlas'
import { seccionesPlanesPago } from './planes-pago'
import { MARCO_SUMMARY } from './marco-atlas'
import { CLIENTES_CANCELADOS } from './churn-cancelados-data'
import { LECTURA_LIBRE } from './dueno'
import { ligaConector } from './comunicaciones-liga'
import { cadenciaDelCorte, avisoParaIA } from './comunicaciones-cadencia'
import {
  barridoCacheado, comunicacionesDe, fraseParaAtlas, foliosUnicos,
} from './comunicaciones-barrido'

// ── Pre-cómputo en carga de módulo (estático) ─────────────────────────────────
const TICKETS = TICKETS_NORM

/**
 * El bloque de tickets que la IA recibe en TODA conversación.
 *
 * Tenía el rango escrito a mano —«Feb-Ago 2026»— y se quedó un mes atrás: el
 * archivo cubre hasta septiembre y el propio bloque decía 2026-09 en la línea
 * siguiente, así que la IA arrastraba un encabezado que se contradecía consigo
 * mismo. Si alguien preguntaba por septiembre, el modelo tenía motivo para
 * responder que no había datos, con 842 tickets de septiembre en el archivo.
 *
 * Ahora el rango se CALCULA, y se mide por APERTURA (cuándo entró el ticket),
 * no por cierre. Y se declara de entrada que el export solo trae cerrados: sin
 * esa línea, la IA lee «0 abiertos» y lo afirma.
 */
const TICKET_SUMMARY = (() => {
  const total  = TICKETS.length
  const fallas = COBERTURA.fallasBandera
  const pctF   = total > 0 ? ((fallas / total) * 100).toFixed(1) : '0.0'

  const byCat: Record<string, number> = {}
  const byMes: Record<string, { total: number; fallas: number }> = {}
  for (const t of TICKETS) {
    byCat[t.categoriaNorm] = (byCat[t.categoriaNorm] || 0) + 1
    const m = t.mesApertura || t.mesCierre
    if (!m) continue
    if (!byMes[m]) byMes[m] = { total: 0, fallas: 0 }
    byMes[m].total++
    if (t.esFallaBandera) byMes[m].fallas++
  }

  const topCat = Object.entries(byCat)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([c, n]) => `${c}(${n})`).join(', ')

  const meses   = Object.keys(byMes).sort()
  const lastMes = meses[meses.length - 1] ?? '—'
  const lm      = byMes[lastMes] ?? { total: 0, fallas: 0 }
  const serie   = meses.map(m => `${m}:${byMes[m].total}`).join(' ')

  return `TICKETS SOPORTE (apertura ${COBERTURA.primerMes} a ${COBERTURA.ultimoMes}; corte del archivo: ${COBERTURA.hasta} hora de Mexico):
  ADVERTENCIA DE FUENTE: ${NOTA_SOLO_CERRADOS}
  NUNCA afirmes que una cuenta tiene 0 tickets abiertos con base en esto.
  Total historico: ${total} | Fallas (bandera): ${fallas} (${pctF}%) | Clasificadas como falla por la mesa: ${COBERTURA.fallasCategoria}
  De esos, ${COBERTURA.internos} son trafico interno de Callpicker/pruebas (CID 0 y 1), no de clientes.
  Ultimo mes con datos (${lastMes}): ${lm.total} tickets, ${lm.fallas} fallas — OJO: el mes en curso esta incompleto.
  Serie por mes de apertura: ${serie}
  Top categorias: ${topCat}`
})()

const AUDITORIA_SUMMARY = (() => {
  const byAsesor: Record<string, string[]> = {}
  for (const c of STATIC_CASES) {
    const a = c.asesor ?? 'Sin asignar'
    if (!byAsesor[a]) byAsesor[a] = []
    byAsesor[a].push(
      `${c.nombre} (${c.estado}${c.hallazgos?.length ? `, ${c.hallazgos.length} hallazgos` : ''})`
    )
  }
  const lines = Object.entries(byAsesor)
    .map(([a, casos]) => `  ${a}: ${casos.join(' | ')}`)
  return `AUDITORIA ESTRATEGICA (${STATIC_CASES.length} casos activos):\n${lines.join('\n')}`
})()

// ── Helper: lunes de la semana actual ─────────────────────────────────────────
// Se parte del día de México, no del del servidor: en UTC, de 18:00 a 23:59 del
// DOMINGO ya es lunes, y esto devolvía la semana siguiente antes de tiempo.
function getMonday(): string {
  const d   = ahoraEnMexico()
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1)
  const m   = new Date(d)
  m.setDate(diff)
  return fechaLocal(m)
}

// ── Semaforo calculado (igual que lib/types.ts) ───────────────────────────────
function sem(hs: number | null): string {
  if (!hs) return 'sin_dato'
  if (hs >= 80) return 'verde'
  if (hs >= 60) return 'azul'
  if (hs >= 40) return 'amarillo'
  if (hs >= 20) return 'naranja'
  return 'rojo'
}


// ── Dossier por cuenta — se inyecta cuando la pregunta menciona una cuenta ────
// Motivo (incidente Servinox, 31 Ago 2026): el contexto general solo nombra a
// las cuentas con HS<40, así que Atlas respondía "no tengo esa información"
// sobre cuentas perfectamente vivas. El dossier trae facturación, servicios,
// consumo, tickets, actividades, seguimientos, Radar y huecos de datos de LA
// cuenta preguntada — todo desde las fuentes vivas.

export async function buildCuentaDossier(
  pregunta: string,
  sesion?: SesionAtlas,
): Promise<{ text: string; empresa: string; ajena?: boolean } | null> {
  const q = normalizarNombre(pregunta)
  if (q.length < 4) return null

  const { data: cuentas } = await supabaseAdmin
    .from('cuentas')
    .select(`id, consecutivo, cid, empresa, asesor, estado, health_score, facturacion, notas,
             score_adopcion, dias_sin_actividad, ultimo_contacto,
             tiene_chat_activo, tiene_integracion_api, tiene_pago_automatico,
             tiene_ia_voz, tiene_ia_chat, upsell_producto, crossell_producto,
             ${CAMPOS_GAP_SELECT}`)
  if (!cuentas?.length) return null

  // Coincidencia: nombre normalizado contenido en la pregunta, o CID exacto
  // como token numérico completo (nunca substring — un teléfono no debe
  // disparar una cuenta). Se prefiere el nombre más largo contra falsos
  // positivos cortos.
  const cidsEnPregunta = new Set(pregunta.match(/\d{3,}/g) ?? [])
  let mejor: (typeof cuentas)[number] | null = null
  let mejorLen = 0
  for (const c of cuentas) {
    const n = normalizarNombre(c.empresa)
    if (n.length >= 4 && q.includes(n) && n.length > mejorLen) { mejor = c; mejorLen = n.length }
    if (c.cid && cidsEnPregunta.has(String(c.cid).trim())) { mejor = c; mejorLen = 999 }
  }
  if (!mejor) return null

  /* EL DOSSIER ES LA FUGA MÁS DIRECTA DE TODAS: basta nombrar al cliente de
     otra cartera en la pregunta para recibir su expediente entero —facturación,
     notas, adopción, contacto, hallazgos de auditoría—.
   *
   * NO SE DEVUELVE `null`, Y ESO SE APRENDIÓ MIDIENDO. Al principio devolvía
   * `null` —como si el nombre no existiera— y medido contra producción el 15
   * oct 2026 el modelo rellenó el hueco: a la pregunta por una cuenta de Dan le
   * contestó a Claudia «facturación $2,500, Health Score 75, último contacto 10
   * de octubre», mientras al admin —con el dato de verdad— le decía $1,838 y
   * HS 49. La fuga estaba cerrada y en su lugar había una invención, que es
   * peor: una fuga se nota, un dato inventado se cree y se le dice al cliente.
   *
   * Un campo vacío se rellena con invención, así que la ausencia se marca CON
   * PALABRAS. Y el texto no confirma que la cuenta exista ni de quién es: dice
   * que no está en la cartera de quien pregunta, que es lo único que hace
   * falta para que conteste eso mismo en vez de inventar. */
  if (sesion?.rol === 'asesor' && !LECTURA_LIBRE) {
    const mio = normalizarNombre(sesion.asesor)
    if (!mio || normalizarNombre(mejor.asesor) !== mio) {
      return {
        ajena: true,
        empresa: '',
        text:
          'CUENTA FUERA DE TU CARTERA — INSTRUCCIÓN DURA.\n'
          + 'La pregunta nombra un cliente que NO está en tu cartera, así que NO '
          + 'tienes ni un solo dato suyo: ni facturación, ni Health Score, ni '
          + 'último contacto, ni tickets, ni alertas.\n'
          + 'Contesta EXACTAMENTE eso: que esa cuenta no está en tu cartera y que '
          + 'no tienes sus datos, y que lo vea con su asesor o con José Manuel.\n'
          + 'PROHIBIDO dar una cifra, una fecha, un semáforo o un rango, aunque '
          + 'parezca razonable o lo recuerdes de otra conversación. No estimes, no '
          + 'deduzcas del nombre ni del sector, no digas «rondaría». Si no tienes '
          + 'el dato, el dato no existe para esta respuesta.',
      }
    }
  }

  const c = mejor

  /* ── LO QUE FALTABA: EL RIESGO ────────────────────────────────────────
   *
   * INCIDENTE GRUPO 2711 (24 sep 2026). A la pregunta «¿cómo va Grupo 2711?»
   * Atlas contestó «activo, Health Score 84, buena salud general». La cuenta
   * tenía a la vez: CHURN CONFIRMADO en GRC ($2,732 perdidos), una auditoría
   * estratégica completa con `estado: 'en_riesgo'`, tres incidentes de
   * plataforma, una disculpa formal de dirección y un Agente Virtual ya pagado
   * que hoy RESTA valor. Nada de eso llegaba al dossier.
   *
   * Dos huecos, los dos arreglados abajo:
   *   1. El cruce con GRC era por nombre EXACTO. La cuenta se llama «GRUPO
   *      2711» y GRC la llama «GRUPO 2711 (BATERIAS SENDERO)»: normalizados no
   *      empatan. Le pasa a 10 cuentas vivas más.
   *   2. La AUDITORÍA no entraba. Es la fuente que dice `en_riesgo` con nombre
   *      y apellido, y contradice al `estado` de la tabla `cuentas`.
   */
  const nEmp = normalizarNombre(c.empresa)

  /* Coincidencia por PREFIJO, no solo exacta: GRC añade la marca comercial
   * entre paréntesis y eso rompe la igualdad. Se exigen 7 caracteres para que
   * un prefijo corto no arrastre cuentas ajenas — y NUNCA se afirma que sean
   * la misma: se dice bajo qué nombre aparece y se pide verificar. Una alerta
   * que se equivoca al acusar se deja de mirar igual que una que no avisa. */
  const casiIgual = (a: string, b: string) =>
    a.length >= 7 && b.length >= 7 && (a.startsWith(b) || b.startsWith(a))
  const grcParecido = !NOMBRES_CHURN_GRC.has(nEmp)
    ? Array.from(NOMBRES_CHURN_GRC).find(n => casiIgual(nEmp, n))
    : null

  const alertaChurn =
    NOMBRES_CANCELACION.has(nEmp) ? 'aparece en cancelaciones confirmadas (Churn > Analisis DATA)' :
    NOMBRES_CHURN_GRC.has(nEmp)   ? 'aparece como Churn confirmado (GRC AAA 2026)' :
    grcParecido
      ? `GRC AAA 2026 registra PERDIDA bajo un nombre casi igual ("${grcParecido}") — ` +
        'verificar si es esta misma cuenta antes de darla por sana' :
    (c.estado && c.estado !== 'activo' && c.estado !== 'en_riesgo')
      ? `estado "${c.estado}" en la plataforma (no es cartera activa)` : null

  /* LA AUDITORÍA DE ESTA CUENTA. Si existe, manda sobre el Health Score: es un
   * trabajo humano con fechas, responsables y hallazgos, y el score es un
   * número calculado. Cuando los dos no coinciden, eso MISMO es la noticia. */
  const auditoria = STATIC_CASES.find(a => {
    const na = normalizarNombre(a.nombre)
    return na === nEmp || casiIgual(na, nEmp)
  }) ?? null

  // Fuentes vivas en paralelo (facturación SIEMPRE desde Zoho en vivo — la
  // columna cuentas.facturacion es una copia guardada que envejece; incidente
  // GRUPO FRISA 31 Ago 2026: la columna decía $1,622 y la cifra real viva era
  // $16,539 con subcuentas agregadas)
  const [cortes, actsRes, segsRes, radarRes, zmap, enriq] = await Promise.all([
    cortesDeCuenta(c.cid, 4),
    supabaseAdmin.from('actividades')
      .select('tipo, estado, completada, semana_inicio, resultado')
      .eq('cuenta_id', c.id).order('semana_inicio', { ascending: false }).limit(12),
    /* EL RÓTULO DICE «Seguimientos KAM», ASÍ QUE LA CONSULTA TIENE QUE SERLO.
       9 dic 2026. Hoy la tabla sólo trae filas de la mesa, así que el rótulo
       es verdad por accidente. En cuanto se registre ahí un contacto de
       Soporte dejaría de serlo, y Atlas estaría leyendo trabajo de otra área
       como gestión del asesor — y lo citaría así en el expediente. Un rótulo
       que miente es peor que un hueco: el hueco se nota.
       Lo que Soporte hizo con el cliente NO se le esconde a Atlas; llega por
       el Registro de comunicaciones, que es su sitio. */
    (async () => {
      const q = supabaseAdmin.from('seguimientos')
        .select('fecha, tipo, descripcion, resultado')
        .eq('cuenta_id', c.id)
      return ((await seguimientosTienenOrigen()) ? q.eq('origen', 'kam') : q)
        .order('fecha', { ascending: false }).limit(5)
    })(),
    supabaseAdmin.from('radar_respuestas')
      .select('respuestas, creado_en')
      .eq('cuenta_id', c.id).order('creado_en', { ascending: false }).limit(1),
    getZohoMap(),
    datosEnriquecidosDeCuenta(c.id, c as never).catch(() => null),
  ])

  const z       = lookupZoho(c.empresa, zmap)
  const hsFalta = String(c.notas ?? '').includes('[FALTA_HS]')

  const sop   = soporteDeCuenta(c.cid ?? null, c.empresa)
  const gaps  = detectDataGaps(c as unknown as CuentaGapInput)
  const crit  = gaps.filter(g => g.nivel === 'critico').map(g => g.campo)
  const imp   = gaps.filter(g => g.nivel === 'importante').map(g => g.campo)
  const radarN = contarRespuestasRadar(radarRes.data?.[0]?.respuestas ?? null)

  const acts = actsRes.data ?? []
  const segs = segsRes.data ?? []
  const actsComp = acts.filter(a => a.completada).length

  const modulos: Array<[string, boolean]> = [
    ['Callpicker Chat', !!c.tiene_chat_activo], ['Integración API', !!c.tiene_integracion_api],
    ['Pago automático', !!c.tiene_pago_automatico], ['IA de Voz', !!c.tiene_ia_voz],
    ['IA de Chat', !!c.tiene_ia_chat],
  ]
  const modOn  = modulos.filter(([, v]) => v).map(([n]) => n)
  const modOff = modulos.filter(([, v]) => !v).map(([n]) => n)

  const cortesTxt = cortes.length
    /* `pct` es null cuando el plan no tiene base medible. Se dice con
       palabras: a Atlas un «0.0%» le serviría para concluir que la cuenta
       dejó de usar el servicio. Ver [[feedback-contexto-ia-sin-huecos]]. */
    ? cortes.map(x => `    ${x.mes}: ${x.plan} | incl ${x.incl} min, consumidos ${x.cons} (${x.pct === null ? 'sin base medible' : `${x.pct.toFixed(1)}%`}) | $${Math.round(x.monto).toLocaleString('es-MX')} | uso ${x.uso || '?'}`).join('\n')
    : '    Sin cortes registrados para su CID'

  const faltantes: string[] = []
  if (crit.length)  faltantes.push(`perfil con ${crit.length} dato(s) CRITICO(S) sin capturar: ${crit.join(', ')}`)
  if (imp.length)   faltantes.push(`datos importantes faltantes: ${imp.join(', ')}`)
  if (radarN < 12)  faltantes.push(`Radar de Cuenta ${radarN}/12 preguntas respondidas`)
  /* `sin actividades SAC registradas` SALE de la lista de faltantes el 8 oct
     2026. Un faltante es algo que alguien puede ir a capturar, y el generador
     SAC se retiró junto con la pantalla que las capturaba: pedirlas sería
     mandar al asesor a un sitio que ya no está. Las que hay siguen leyéndose
     más abajo como historia, porque son evidencia de lo que se hizo. */
  if (!segs.length) faltantes.push('sin seguimientos KAM registrados')
  if (!c.ultimo_contacto) faltantes.push('sin fecha de último contacto')
  if (hsFalta)      faltantes.push('Health Score sin calcular (marca [FALTA_HS])')

  const antig = c.activo_desde ? `cliente desde ${String(c.activo_desde).slice(0, 10)}` : 'antigüedad sin registrar'

  /* La línea va armada en `lib/seguimiento-tipos.ts` para poder probarla sin
     base de datos: numera `i/N` y dice si es la bitácora entera o una muestra.
     Antes del 2 nov 2026 enseñaba tres de cinco sin decirlo, y recortaba a 70
     letras que en una solicitud de cancelación caían dentro de la URL del
     formato. [[feedback-contexto-ia-sin-huecos]] */
  const segsTexto = lineaSeguimientosKAM(segs)

  /* EL RIESGO VA PRIMERO, ANTES QUE EL HEALTH SCORE.
   *
   * Aquí estaba el error de fondo del incidente de Grupo 2711: el dossier
   * abría con «Estado: activo | HS 84» y la advertencia venía después, si es
   * que venía. Quien lee —persona o modelo— se queda con lo primero, y lo
   * primero era un número tranquilizador.
   *
   * Ahora, si hay auditoría o alerta de churn, eso encabeza el dossier y dice
   * explícitamente que el Health Score NO es la conclusión. */
  const bloqueRiesgo = (auditoria || alertaChurn) ? `
  ⚠️ LEE ESTO ANTES QUE EL HEALTH SCORE — esta cuenta tiene señales de riesgo:${alertaChurn ? `
  · CHURN: ${alertaChurn}` : ''}${auditoria ? `
  · AUDITORIA ESTRATEGICA "${auditoria.nombre}" (v${auditoria.version}, ${auditoria.fecha_auditoria}) — estado declarado: ${auditoria.estado.toUpperCase()}.
    Contexto: ${auditoria.tipo_cliente}
    ${auditoria.hallazgos?.length ? `Hallazgos (${auditoria.hallazgos.length}): ${auditoria.hallazgos.slice(0, 4).map(h => h.replace(/\s+/g, ' ').slice(0, 180)).join(' | ')}` : ''}
    ${auditoria.estado !== c.estado ? `OJO: la auditoria dice "${auditoria.estado}" y la tabla de cuentas dice "${c.estado}". NO son lo mismo y la auditoria es trabajo humano con fechas y responsables — si se contradicen, DILO en la respuesta en vez de elegir la cifra mas comoda.` : ''}` : ''}
  REGLA: con estas señales NO se concluye "buena salud" por un Health Score alto. El score es un calculo; esto son hechos. Nombra el riesgo en la PRIMERA linea de tu respuesta.
` : ''

  const text = `DOSSIER DE CUENTA — ${c.empresa} (pregunta del usuario la menciona; USA ESTOS DATOS, la cuenta SI existe):${bloqueRiesgo}
  Identidad: ${c.consecutivo} | CID ${c.cid ?? 'sin CID'} | Asesor: ${c.asesor} | Estado: ${c.estado} | HS ${hsFalta ? 'FALTA (sin calcular)' : c.health_score ?? '?'} | Adopción ${c.score_adopcion ?? '?'}/100 | ${antig}${alertaChurn ? `
  ALERTA CHURN: ${alertaChurn} — NO ofrecer portafolio de crecimiento; el enfoque correcto es retencion/reactivacion.` : ''}
  Facturación: ${z
    ? `Factura mensual (Zoho EN VIVO, con subcuentas): $${Math.round(z.factura_mensual).toLocaleString('es-MX')} | Acumulado recurrente (lo pagado en toda su vida, NO mensual): $${Math.round(z.acumulado).toLocaleString('es-MX')}${z.segmento ? ` | Segmento: ${z.segmento}` : ''} — ESTA es la cifra oficial cuando pregunten cuanto factura`
    : `$${Number(c.facturacion ?? 0).toLocaleString('es-MX')}/mes (dato CRM guardado, PUEDE ESTAR DESACTUALIZADO — sin dato Zoho en vivo)`}
  Cortes de facturación del CID ${c.cid ?? '—'} (montos por plan individual — si el grupo tiene subcuentas son PARCIALES, no la factura total):
${cortesTxt}
  Módulos ACTIVOS: ${modOn.length ? modOn.join(', ') : 'NINGUNO (0/5)'}
  Módulos SIN activar: ${modOff.join(', ') || 'ninguno'}
  Upsell/Cross marcado en CRM: ${c.upsell_producto ?? '—'} / ${c.crossell_producto ?? '—'}
  SOPORTE (leer completo antes de opinar de la salud de la cuenta): ${sop.frase}
  REGISTRO DE COMUNICACIONES de esta cuenta — de TODO Callpicker, no sólo de SAC: ${(() => {
    /* ESTE BLOQUE DECÍA «NO SABES QUÉ DICE», Y ERA VERDAD HASTA EL 9 DIC 2026.
     *
     * Ahora hay un corte: las 227 cuentas de cartera, leídas una por una con
     * sesión. Así que el bloque cambia de naturaleza — pasa de prohibir a
     * entregar— pero la prohibición NO desaparece, se acota: sigue sin poder
     * leer el CONTENIDO (qué se dijo, el cuerpo del correo, la conversación),
     * y sigue sin saber nada posterior al corte.
     *
     * La frase se arma en `lib/comunicaciones-barrido.ts` y no aquí a
     * propósito: si se armara en esta plantilla, el día que alguien le meta un
     * `slice` para que quepa, Atlas leería media frase y completaría el resto.
     * Allá tiene límite explícito y DICE cuántos tickets dejó fuera.
     * [[feedback-contexto-ia-sin-huecos]] */
    const b = barridoCacheado()
    const m = comunicacionesDe(b, c.cid ? String(c.cid) : null)
    return fraseParaAtlas(m, c.cid ? ligaConector(String(c.cid)) : null, b.cortadoEn)
  })()}
  Actividades SAC (HISTÓRICO, el generador se retiró el 8 oct 2026 — no se piden más): ${acts.length ? `${acts.length} registradas, ${actsComp} completadas; última semana ${acts[0].semana_inicio}` : 'ninguna quedó registrada'}
  Seguimientos KAM: ${segsTexto}
  Radar de Cuenta: ${radarN}/12 preguntas respondidas
  CALIDAD DE DATOS DE ESTA CUENTA: ${faltantes.length ? 'INCOMPLETA — ' + faltantes.join('; ') : 'completa'}${
    enriq && enriq.total ? `
  DATOS ENRIQUECIDOS (investigacion externa e interna — informacion ADICIONAL, no sustituye lo del KAM):
${Object.entries(enriq.porCampo).map(([campo, lista]) =>
    `    ${campo}: ${lista.slice(0, 4).map(x => `${x.valor_candidato} (${x.confianza_score}/100${x.matching_status === 'conflicto' ? ', DIFIERE del dato del KAM' : ''})`).join(' | ')}`
  ).join('\n')}${
    enriq.decisores.length ? `
  MAPA DE DECISORES localizado en el sitio de la empresa (personas publicadas, sin verificar con el cliente):
${enriq.decisores.map(d => `    ${d.persona_nombre} — ${d.cargo ?? 's/cargo'} [${d.rol_decision ?? 'rol sin definir'}]${d.email ? ` · ${d.email}` : ''}`).join('\n')}` : ''}${
    enriq.senales.length ? `
  LECTURA COMERCIAL detectada:
${enriq.senales.map(s => `    [${s.tipo.toUpperCase()}] ${s.titulo}: ${s.detalle}${s.accion ? ` -> ${s.accion}` : ''}`).join('\n')}` : ''}` : ''}`

  return { text, empresa: c.empresa }
}

/** Quién pregunta. Sin esto el contexto se arma igual para todos. */
export interface SesionAtlas { rol: string; asesor: string }

/* ── POR QUÉ ATLAS LLEVA CANDADO, Y POR QUÉ ES EL PEOR DE LOS SIETE ─────────
 *
 * Porque no parece una fuga. Las otras rutas devuelven JSON y se ven; ésta
 * tomaba la comparación entre las tres asesoras —cuentas, en riesgo,
 * cumplimiento SAC— y la REDACTABA EN PROSA como mensaje de sistema. Un asesor
 * preguntando «¿cómo vamos?» recibía el tablero de dirección contado.
 *
 * DOS DECISIONES QUE NO HAY QUE DESHACER
 * --------------------------------------
 * 1. El filtro va en la CONSULTA, no en el prompt. Pedirle al modelo que
 *    ignore lo que tiene delante no es un control de acceso: es una sugerencia.
 *
 * 2. LO QUE SE QUITA SE DICE CON PALABRAS. Recortar en silencio sería cambiar
 *    una fuga por una mentira: el modelo leería una lista parcial como
 *    completa y contestaría «ésas son todas las bajas» a un asesor que sólo ve
 *    las suyas. Cada sección acotada lleva escrito su alcance, y los totales
 *    se RECALCULAN sobre lo que queda —un total de la empresa encima de una
 *    lista de una cartera no cierra, y una tabla que no cierra miente sin
 *    decirlo.
 *
 * La escotilla es la de siempre: `admin` y `viewer` reciben el contexto
 * completo. El candado sólo muerde al rol `asesor`.
 */
// ── Builder principal ─────────────────────────────────────────────────────────
export async function buildAtlasContext(
  pregunta = '',
  sesion?: SesionAtlas,
): Promise<{ text: string; modulos: string[] }> {
  /* CONSULTAR ES LIBRE (instrucción de dirección, 15 oct 2026), así que con
     `LECTURA_LIBRE` Atlas vuelve a armar el contexto completo para todos y
     `acotado` queda en false. Toda la maquinaria de acotado sigue aquí y
     probada: es la escotilla. Ver `LECTURA_LIBRE` en lib/dueno.ts.
   *
     Y OJO CON EL ORDEN DE ESTA DECISIÓN, que es lo que se aprendió midiendo:
     mientras estuvo acotado, quitarle el dato NO bastaba —el modelo rellenaba
     el hueco con cifras inventadas—. Si algún día se vuelve a cerrar, lo que
     hace falta no es sólo el filtro: es el bloque de ALCANCE de abajo, que le
     dice QUÉ no tiene. Ver [[feedback-contexto-ia-sin-huecos]]. */
  const acotado  = sesion?.rol === 'asesor' && !LECTURA_LIBRE
  const miNombre = (sesion?.asesor ?? '').trim()
  const mioNorm  = normalizarNombre(miNombre)

  /* Rol de asesor sin cartera: no se arma contexto. Falla cerrado igual que las
     rutas, y lo DICE, para que el modelo no rellene el hueco con invención. */
  if (acotado && !mioNorm) {
    return {
      text: 'SIN DATOS: la sesión tiene rol de asesor pero no trae asignada una '
          + 'cartera, así que no se cargó ningún dato de clientes. No contestes '
          + 'con cifras: di que administración tiene que completar el usuario.',
      modulos: [],
    }
  }

  /* La grafía REAL de la base y las empresas de la cartera, en una consulta.
     Hace falta la grafía porque los filtros de abajo son `.eq()` exactos y el
     nombre de la sesión sale de otra columna (`usuarios.asesor_nombre`): con
     una diferencia de acento el `.eq()` no casaría nada y el asesor recibiría
     un contexto vacío —falla cerrado, sí, pero mudo—. Ver lib/dueno.ts. */
  let miCanonico = miNombre
  let misEmpresas: string[] = []
  if (acotado) {
    const { data } = await supabaseAdmin.from('cuentas').select('empresa, asesor')
    const mias = (data ?? []).filter(
      c => normalizarNombre((c as { asesor: string | null }).asesor) === mioNorm)
    if (mias.length) {
      miCanonico = String((mias[0] as { asesor: string | null }).asesor ?? miNombre)
    }
    misEmpresas = mias
      .map(c => String((c as { empresa: string | null }).empresa ?? '').trim())
      .filter(Boolean)
  }
  /* EL MARCO VA PRIMERO, Y NO ES DECORACIÓN. Es la doctrina del área —los
     siete principios, el encargo del rol, las reglas duras y lo que no se
     acepta como respuesta de un asesor—. Iba antes sin estar: dirección
     preguntó por el mensaje del Director y Atlas contestó con generalidades
     porque el documento, publicado y enlazado desde Perfil del Rol, no entraba
     aquí. Va en primer lugar porque ordena cómo se lee todo lo que sigue.
     Ver `lib/marco-atlas.ts`. */
  const sections: string[] = [MARCO_SUMMARY, AUDITORIA_SUMMARY, TICKET_SUMMARY]
  const modulos: string[]  = ['marco-del-area', 'base-conocimiento', 'auditoria', 'tickets']
  const asesorPorNombre: Record<string, string> = {}

  /* ── EL ALCANCE VA PRIMERO, ANTES DEL MARCO ───────────────────────────────
   *
   * Porque el recorte por sí solo no basta, y eso se midió: con las secciones
   * ya acotadas, a «dame las cuentas de cada asesora» el modelo contestó
   * «Claudia: 62, Fátima: 42, Dan: 42». El 62 era el suyo y era correcto; los
   * otros dos los INVENTÓ —el admin, con el dato real, recibía 63 y 68—.
   *
   * O sea: quitar el dato cierra la fuga y abre un hueco, y un hueco se rellena
   * con invención. La regla general de «no inventes» que ya trae el prompt no
   * alcanzó, porque el modelo no sabía que le faltaba algo: creía tener el
   * cuadro completo. Hay que decirle QUÉ no tiene, no sólo que no invente.
   *
   * Va en primer lugar por lo mismo que el marco: ordena cómo se lee todo lo
   * que sigue. Y no sustituye al filtro de las consultas —una instrucción no es
   * un control de acceso—: es lo que evita que el silencio se vuelva mentira. */
  if (acotado) {
    sections.unshift(
      `TU ALCANCE — LÉELO ANTES QUE NADA.\n`
      + `Esta sesión es de ${miCanonico}, rol asesor. TODO lo que viene abajo está `
      + `recortado a SU cartera: las cuentas, los seguimientos, las alertas, el `
      + `cumplimiento y las bajas.\n`
      + `LO QUE NO TIENES: las cuentas, los indicadores y las bajas de las OTRAS `
      + `carteras, y el total de la empresa. No los tienes, no es que estén en cero.\n`
      + `POR LO TANTO:\n`
      + `· Si te preguntan por otra asesora, por «el área», por «todas las carteras» `
      + `o por el total de la empresa, di que sólo tienes la cartera de ${miCanonico} `
      + `y que esa comparación la ve dirección. NO des números de nadie más.\n`
      + `· Si te preguntan por un cliente que no aparece en tus secciones, di que no `
      + `está en tu cartera y que no tienes sus datos.\n`
      + `· PROHIBIDO estimar, deducir, redondear o «dar una idea» de un dato que no `
      + `tienes. Un número inventado se cree y se le repite al cliente: es el peor `
      + `resultado posible, peor que no contestar. Si no está en tu contexto, no existe.`,
    )
    modulos.unshift('alcance-cartera')
  }

  /* Estos dos cierres se evalúan MÁS ABAJO, en el bloque de churn, cuando
     `asesorPorNombre` ya está poblado: leen el objeto, no una copia. */
  /** ¿Este cliente es de la cartera de quien pregunta? */
  const esMio = (nombre: string): boolean => {
    if (!acotado) return true
    return normalizarNombre(asesorPorNombre[normalizarNombre(nombre)]) === mioNorm
  }
  /** ¿De este cliente no sabemos de quién es? (no está en la cartera CS) */
  const sinDueno = (nombre: string): boolean =>
    !asesorPorNombre[normalizarNombre(nombre)]

  try {
    const monday      = getMonday()
    const sevenDaysAgo = new Date(Date.now() - 7 * 86_400_000).toISOString()
    const today        = hoyEnMexico()

    /* EL FILTRO VA AQUÍ, EN LA CONSULTA. Si se pusiera al pintar, el dato ya
       estaría cargado y lo volvería a filtrar —o no— quien añada el siguiente
       campo. `miCanonico` es la grafía de la base, así que el `.eq()` casa. */
    let qCuentas = supabaseAdmin
      .from('cuentas')
      .select('empresa,consecutivo,asesor,health_score,facturacion,estado,score_adopcion')
      .in('estado', ['activo', 'en_riesgo'])
    if (acotado) qCuentas = qCuentas.eq('asesor', miCanonico)

    /* AQUÍ NO SE FILTRA, SE NOMBRA. Esto es «qué pasó en 7 días», y un
       contacto de Soporte SÍ pasó. Lo que no puede es colarse sin apellido:
       un campo que no dice de quién es se rellena con lo que Atlas suponga, y
       supondría que lo hizo el asesor. Se marca con palabras, abajo.
       [[feedback-contexto-ia-sin-huecos]] */
    let qSegs = supabaseAdmin
      .from('seguimientos')
      .select(await columnasSeguimiento('empresa,tipo,descripcion,asesor,created_at'))
      .gte('created_at', sevenDaysAgo)
    if (acotado) qSegs = qSegs.eq('asesor', miCanonico)
    /* `.returns` va AL FINAL: devuelve un Transform builder y ya no admite
       filtros. La lista de columnas se arma en ejecución, así que sin esto
       supabase-js degrada la fila a `GenericStringError`. */
    const qSegsTipada = qSegs.returns<Array<{
      empresa: string | null; tipo: string | null; descripcion: string | null
      asesor: string | null; created_at: string; origen?: string | null }>>()

    let qActs = supabaseAdmin
      .from('actividades')
      .select('empresa,asesor,tipo,estado,completada')
      .eq('semana_inicio', monday)
    if (acotado) qActs = qActs.eq('asesor', miCanonico)

    /* Reuniones no tiene columna `asesor` —nunca la tuvo—, así que la cartera
       se acota por la empresa de la cuenta. Una reunión SIN cuenta vinculada no
       se entrega a un asesor: su título puede nombrar a un cliente de otra
       cartera, y no hay con qué comprobarlo. */
    let qReu = supabaseAdmin
      .from('reuniones')
      .select('titulo,tipo,fecha,participantes,empresa')
      .gte('fecha', today)
      .order('fecha', { ascending: true })
      .limit(7)
    if (acotado) {
      qReu = misEmpresas.length
        ? qReu.in('empresa', misEmpresas)
        : qReu.eq('empresa', '\u0000sin-cartera')   // no casa nada, a propósito
    }

    const [csRes, segsRes, actRes, reuRes, todasRes] = await Promise.all([
      qCuentas.order('health_score', { ascending: true }),

      qSegsTipada.order('created_at', { ascending: false }).limit(12),

      qActs.limit(50),

      /* `asesor` NO es una columna de `reuniones` — nunca lo fue. Pedirla hacía
         que PostgREST devolviera 400 (42703) y que `reuRes.data` fuera null,
         así que la sección PROXIMAS REUNIONES jamás se agregó al contexto:
         Atlas nunca ha visto una sola reunión. Quien lleva la reunión se lee
         de `participantes`. */
      qReu,

      /* Todas las cuentas (sin filtro de estado) — para cruzar nombre → asesor
         en la sección de churn, donde las canceladas ya no están «activas».
         ESTA SÍ VA COMPLETA Y NO ES UNA FUGA: no se escribe en el contexto, se
         usa en el servidor para decidir qué filas se emiten y cuáles no. Sin
         ella no se puede saber que una baja es de otra cartera, y marcarla
         «[sin asesor]» sería afirmar en falso que no está en la cartera CS. */
      supabaseAdmin
        .from('cuentas')
        .select('empresa,asesor'),
    ])

    for (const c of todasRes.data ?? []) {
      const k = normalizarNombre(c.empresa)
      if (k) asesorPorNombre[k] = c.asesor
    }

    // ── Cuentas ──────────────────────────────────────────────────────────────
    if (csRes.data?.length) {
      const cs    = csRes.data
      const total = cs.length

      const semCount:    Record<string, number> = {}
      const asesorStats: Record<string, { total: number; riesgo: number }> = {}

      for (const c of cs) {
        const s = sem(c.health_score)
        semCount[s] = (semCount[s] || 0) + 1
        if (!asesorStats[c.asesor]) asesorStats[c.asesor] = { total: 0, riesgo: 0 }
        asesorStats[c.asesor].total++
        if ((c.health_score ?? 100) < 40) asesorStats[c.asesor].riesgo++
      }

      const semLine    = Object.entries(semCount).map(([s, n]) => `${s}:${n}`).join(' | ')

      /* LA LÍNEA «Por asesor» ERA EL HALLAZGO. Es la comparación entre las tres
         asesoras del Dashboard de dirección, redactada en prosa: «Fátima(76
         cuentas, 11 en riesgo) | Dan(…) | Claudia(…)». A un asesor se le da SU
         renglón y nada más — no es el mismo dato con menos filas, es que el
         dato era la comparación. */
      const asesorLine = Object.entries(asesorStats)
        .map(([a, d]) => `${a}(${d.total} cuentas, ${d.riesgo} en riesgo)`)
        .join(' | ')

      const topRiesgo = cs
        .filter(c => (c.health_score ?? 100) < 40)
        .slice(0, 12)
        .map(c => `    ${c.empresa} (${c.consecutivo}) HS:${c.health_score ?? '?'} [${c.asesor}]`)
        .join('\n')

      const rotulo = acotado
        ? `CUENTAS ACTIVAS DE TU CARTERA (${total} totales; SOLO las de ${miCanonico} — `
          + `no tienes a la vista las de los demás asesores, así que no afirmes `
          + `totales de la empresa ni compares carteras)`
        : `CUENTAS ACTIVAS (${total} totales)`

      sections.push(
        `${rotulo}:
  Semaforo: ${semLine}
  ${acotado ? 'Tu cartera' : 'Por asesor'}: ${asesorLine}
  TOP RIESGO (HS<40):
${topRiesgo || '    Ninguna en riesgo critico'}`
      )
      modulos.push('cuentas')
    }

    // ── Seguimientos recientes ────────────────────────────────────────────────
    if (segsRes.data?.length) {
      const segs = segsRes.data
        .map(s => {
          /* El apellido del registro. Si es de la mesa no se dice —es lo
             normal y repetirlo 200 veces sólo gasta contexto—; si NO lo es,
             se dice entero y en castellano, porque es la diferencia entre
             «el asesor atendió la cuenta» y «la atendió otra área». */
          const o = String((s as { origen?: string | null }).origen ?? '').toLowerCase()
          const quien = !o || o === 'kam'
            ? `[${s.asesor}]`
            : `[NO es gestion del asesor: lo registro ${ETIQUETA_ORIGEN[o] ?? o}]`
          return `  ${quien} ${s.empresa} — ${s.tipo}: "${(s.descripcion ?? '').slice(0, 100)}"`
        })
        .join('\n')
      sections.push(
        `SEGUIMIENTOS ULTIMOS 7 DIAS${acotado ? ` (SOLO los de ${miCanonico})` : ''}:\n${segs}`)
      modulos.push('seguimientos')
    }

    // ── Actividades SAC ───────────────────────────────────────────────────────
    if (actRes.data?.length) {
      const acts       = actRes.data
      const completadas = acts.filter(a => a.completada).length
      const pendientes  = acts.filter(a => !a.completada && a.estado === 'pendiente').length
      const bloqueadas  = acts.filter(a => a.estado === 'bloqueada').length

      const byAsesor: Record<string, { comp: number; total: number }> = {}
      for (const a of acts) {
        if (!byAsesor[a.asesor]) byAsesor[a.asesor] = { comp: 0, total: 0 }
        byAsesor[a.asesor].total++
        if (a.completada) byAsesor[a.asesor].comp++
      }
      const asesorLine = Object.entries(byAsesor)
        .map(([a, d]) => `${a}: ${d.comp}/${d.total}`)
        .join(' | ')

      /* El CUMPLIMIENTO SAC comparado entre las tres era la otra mitad del
         hallazgo: «Fátima: 7/10 | Dan: 4/10 | Claudia: 9/10» es la evaluación
         de desempeño del área. Acotado se queda en el renglón propio. */
      sections.push(
        `ACTIVIDADES SAC SEMANA ${monday}${acotado ? ` — SOLO ${miCanonico}` : ''}:
  Total: ${acts.length} | Completadas: ${completadas} | Pendientes: ${pendientes} | Bloqueadas: ${bloqueadas}
  ${acotado ? 'Tu cumplimiento' : 'Por asesor'}: ${asesorLine}`
      )
      modulos.push('actividades')
    }

    // ── Reuniones próximas ────────────────────────────────────────────────────
    //
    // «CON el cliente» vs «SOBRE el cliente» es la distinción que decide si
    // esto es evidencia de relación. Antes se escribía `con ${empresa}` para
    // cualquier reunión que trajera empresa; desde que la cuenta es obligatoria
    // en estrategia, junta semanal y otro, eso habría hecho que el modelo
    // afirmara contactos con clientes que nunca estuvieron en la sala.
    //
    // El tipo se escribe con su etiqueta legible, no con el slug crudo: un
    // `(estrategia)` sin explicar no le da al modelo con qué desmentir nada.
    if (reuRes.data?.length) {
      const todas = reuRes.data
      const muestra = todas.slice(0, 6)
      const reu = muestra
        .map((r, i) => {
          const vinculo = !r.empresa
            ? ' · sin cuenta vinculada'
            : esConElCliente(r.tipo)
            ? ` · CON el cliente ${r.empresa}`
            : ` · interna SOBRE ${r.empresa} (el cliente NO asiste)`
          const quien = (r.participantes ?? '').trim()
          return `  [${i + 1}/${muestra.length}] ${r.fecha} — ${r.titulo} `
            + `(${etiquetaTipo(r.tipo)})${vinculo}`
            + (quien ? ` · participantes: ${quien}` : ' · participantes no capturados')
        })
        .join('\n')
      // Cerrar la lista: un corte mudo se lee como «éstas son todas».
      const cola = todas.length > muestra.length
        ? `\n  (se muestran ${muestra.length}; hay al menos ${todas.length} agendadas)`
        : `\n  (son todas las agendadas de hoy en adelante)`
      sections.push(
        `PROXIMAS REUNIONES (de ${today} en adelante):\n${reu}${cola}\n`
        + `  NOTA: solo las marcadas «CON el cliente» son contacto con el cliente. `
        + `Las «internas» son juntas del equipo sobre esa cuenta y NO cuentan como relación.`)
      modulos.push('reuniones')
    }

  } catch (err) {
    console.error('[atlas-context] Error fetching live data:', err)
  }

  // ── Churn: GRC AAA 2026 + Cancelaciones DATA (estáticos — SIEMPRE van) ─────
  // Incidente 31 Ago 2026: Atlas contestó "no tengo ese dato" a "¿qué cuentas
  // de Dan tienen Downgrade?" cuando la respuesta vive en Churn > GRC AAA 2026.
  const asesorDe = (nombre: string): string => {
    const n = normalizarNombre(nombre)
    if (!n) return ''
    if (asesorPorNombre[n]) return `[${asesorPorNombre[n]}]`
    for (const [k, a] of Object.entries(asesorPorNombre)) {
      if (k.length >= 5 && n.length >= 5 && (n.includes(k) || k.includes(n))) return `[${a}]`
    }
    return ''
  }
  const money = (v: number) => `-$${Math.round(v).toLocaleString('es-MX')}`

  /* Los reportes de churn cubren toda la base de Zoho, no solo las cuentas
   * asignadas. Dejar el hueco vacío no basta: el 2 sep 2026 el modelo atribuyó
   * las subcuentas GTC a Fátima y Embler Autopartes a un asesor, cuando ninguna
   * existe en `cuentas`. Con marca explícita en ambos sentidos no queda nada
   * que suponer. La marca se escribe legible en vez de un símbolo: si el
   * modelo la copia tal cual en su respuesta, el asesor igual la entiende. */
  const SIN_CARTERA = '[sin asesor]'
  const cartera = (nombre: string) => asesorDe(nombre) || SIN_CARTERA
  const LEYENDA_CARTERA =
    '[Nombre]=asesor asignado · [sin asesor]=NO está en la cartera CS (no lo atribuyas a nadie)'

  /* TRES COSAS QUE ESTE BLOQUE HACIA MAL, y es la superficie donde se pregunta
     en lenguaje natural — la unica sin una tabla al lado que desmienta el numero.

     1. RECORRIA TODOS LOS MESES. Listaba los 755 clientes de septiembre bajo el
        rotulo «CHURN CONFIRMADO», cuando el mes vivo es cartera por cobrar. Si
        una asesora preguntaba «¿que se me cayo?», el modelo le contestaba con
        cuentas vivas que solo van retrasadas.
     2. `r.perdido || r.perdido2` METIA EL FRAUDE EN EL CHURN. Cuando `perdido`
        vale 0 —que es falsy— el `||` caia en la segunda columna, que es
        fraude-reestructura y no es perdida por churn. Medido contra el GRC
        publicado: Junio $147,777 contra $87,260 (+$60,517) y Agosto $100,871
        contra $66,804 (+$34,067).
     3. EL ENCABEZADO ESTABA VIEJO: decia «SOLO Enero a Julio 2026 — para agosto
        usa CHURN — CORTE VIGENTE» mientras el archivo ya traia septiembre. Ahora
        se arma con los meses que de verdad se incluyeron. */
  /* ── EL RECORTE DEL CHURN, Y POR QUÉ LOS TOTALES SE RECALCULAN ────────────
   *
   * Los reportes de churn cubren toda la base de Zoho. Para un asesor se dejan
   * SUS clientes y los que no están en la cartera CS —ésos no son de nadie, son
   * cifra de empresa—, y se quitan los de las otras dos carteras: «qué se le
   * cayó a Dan y por cuánto» es justo la comparación que no le toca.
   *
   * Los totales se recalculan sobre lo que queda. Dejar el total de la empresa
   * encima de una lista recortada sería una tabla que no cierra: el modelo
   * restaría y le contaría al asesor bajas que no puede ver. Y el rótulo lo
   * dice con palabras, porque una lista parcial sin aviso se lee como completa.
   */
  const visible = <T extends { cliente: string }>(rows: T[]): T[] =>
    acotado ? rows.filter(r => esMio(r.cliente) || sinDueno(r.cliente)) : rows
  const ALCANCE_ACOTADO = acotado
    ? ` | ALCANCE: solo TUS clientes y los que no están en la cartera CS. `
      + `Las bajas de las otras carteras NO están en esta lista y sus importes `
      + `NO están en estos totales: no las menciones ni deduzcas el total de la empresa`
    : ''

  const grcLines: string[] = []
  for (const mes of AAA_GRC_MESES_CERRADOS) {
    const churn = visible(mes.clientes.filter(r => r.movimiento.includes('Churn')))
    const down  = visible(mes.clientes.filter(r => r.movimiento.includes('Downgrade')))
    const fmt = (rows: typeof mes.clientes) => rows
      .map(r => `${r.cliente}(${money(r.perdido ?? 0)})${cartera(r.cliente)}`)
      .join(', ')
    const tot = (rows: typeof mes.clientes) => rows.reduce((s, r) => s + (r.perdido ?? 0), 0)
    const fraude = (rows: typeof mes.clientes) => rows.reduce((s, r) => s + (r.perdido2 ?? 0), 0)
    if (churn.length) {
      const f = fraude(churn)
      grcLines.push(`  ${mes.mes} — CHURN CONFIRMADO (${churn.length} clientes, ${money(tot(churn))} MRR` +
        `${f ? `; aparte, ${money(f)} de fraude/reestructura que NO es churn` : ''}): ${fmt(churn)}`)
    }
    if (down.length) grcLines.push(`  ${mes.mes} — DOWNGRADES (${down.length} clientes, ${money(tot(down))} MRR): ${fmt(down)}`)
  }
  const mesesIncluidos = AAA_GRC_MESES_CERRADOS.map(m => m.mes)
  const rango = mesesIncluidos.length
    ? `SOLO ${mesesIncluidos[0]} a ${mesesIncluidos[mesesIncluidos.length - 1]} 2026`
    : 'sin meses cerrados'
  const nota = GRC_MES_EXCLUIDO
    ? ` | ${GRC_MES_EXCLUIDO} NO aparece aqui a proposito: es el mes en curso, o sea cartera por cobrar, no bajas. Si preguntan por ${GRC_MES_EXCLUIDO}, dilo con esas palabras y usa "CHURN — CORTE VIGENTE"`
    : ''
  sections.push(
    `CHURN — GRC AAA 2026 (apartado Churn > GRC AAA 2026 | ${rango}${nota} ` +
    `| formato: cliente(MRR perdido)[cartera], ${LEYENDA_CARTERA}${ALCANCE_ACOTADO}):\n${grcLines.join('\n')}`
  )
  modulos.push('churn-grc')

  // Corte vigente de Gross Revenue Churn — misma fuente que renderiza el módulo.
  const rep = REPORTE_S31_NOV_2026
  if (rep.grc) {
    const evo = rep.grc.evolucion
      .map(e => `${e.mes} ${e.pct}%${e.anterior !== undefined ? ` (ant. ${e.anterior}%)` : ''}`)
      .join(' · ')
    const antig = (rep.antiguedadSaldos ?? [])
      .map(a => `${a.rango} $${a.monto.toLocaleString('es-MX')}`).join(' · ')
    const limpio = (c: string) => c.replace('🔝 ', '')
    /* El recorte mira el nombre LIMPIO: los pendientes traen el prefijo «🔝 »
       y con el nombre crudo no cruzarían contra `cuentas`, así que todos
       saldrían «sin dueño» y el candado no quitaría ninguno. */
    const visibleLimpio = <T extends { cliente: string }>(rows: T[]): T[] =>
      acotado
        ? rows.filter(r => esMio(limpio(r.cliente)) || sinDueno(limpio(r.cliente)))
        : rows

    const pendVis = visibleLimpio(rep.pendientes.filter(p => !p.cliente.startsWith('+')))
    const top = pendVis
      .map(p => `${limpio(p.cliente)} $${p.monto.toLocaleString('es-MX')} (${p.mesesActivo} meses)${cartera(limpio(p.cliente))}`)
      .join(', ')
    /* Uno por línea y numerado: en formato corrido el modelo colaba un cliente
     * de otro mes al final de la lista (Cargo Lift, 2 sep 2026). Con el índice
     * y el total a la vista, la lista se cierra sola.
     *
     * El índice se cuenta sobre las VISIBLES: numerar «3/14» en una lista de
     * cinco le dice al modelo que le faltan nueve y lo invita a rellenarlas. */
    /* Los cubos de cierre («+ Resto de los downgrades…») se filtran igual que
       en pendientes: son un agregado, no un cliente, y el modelo los nombraba
       como si lo fueran. El importe que agrupan se dice aparte, en `cierreDowns`. */
    const cuboDowns = rep.downgrades.filter(d => d.cliente.startsWith('+'))
    const downVis = visibleLimpio(rep.downgrades.filter(d => !d.cliente.startsWith('+')))
    const downs = downVis
      .map((d, i) => `    ${i + 1}/${downVis.length}. ${limpio(d.cliente)} -$${d.perdida.toLocaleString('es-MX')}${cartera(limpio(d.cliente))} — ${d.nota}`)
      .join('\n')
    const downTotalVis = downVis.reduce((s, d) => s + d.perdida, 0)
    /* Los grupos se entregan resueltos: pedirle al modelo que separe asignados
     * de no asignados le salía mal aun teniendo la marca al lado del nombre. */
    const enCartera: string[] = []
    const fueraCartera: string[] = []
    for (const d of downVis) {
      const nom = limpio(d.cliente)
      const a = asesorDe(nom)
      ;(a ? enCartera : fueraCartera).push(a ? `${nom} ${a}` : nom)
    }

    /* LAS CIFRAS DE EMPRESA SE QUEDAN, PERO DICIENDO QUE LO SON. El % de GRC,
       la cartera en activo, el dinero fuera de cartera y la antigüedad de
       saldos son agregados publicados —no dicen de quién es qué— y un asesor
       los necesita para situarse. Lo que NO puede pasar es que queden junto a
       una lista recortada sin avisar: el modelo las leería como el total de lo
       que tiene listado y la tabla no cerraría. Así que van rotuladas. */
    const deEmpresa = acotado ? ' (cifra de EMPRESA, no de tu cartera)' : ''
    /* Si el corte sólo desglosa un Top, la lista NO está cerrada y decir que
       sí lo está es una mentira cómoda: el modelo se niega a aceptar que falta
       dinero. Se dice cuánto agrupa el cubo y que esos clientes no tienen
       nombre en el corte. [[feedback-tablas-deben-cerrar]] */
    const cuboMonto = cuboDowns.reduce((s, d) => s + d.perdida, 0)
    /* UN CORTE QUE NO MIDE DOWNGRADES NO ES UN CORTE CON CERO DOWNGRADES.
       Sin esto, la rama de abajo le decía a Atlas «lista COMPLETA y CERRADA de
       0 clientes por $0 — no hay un cliente número 1», que es afirmar que no
       hubo ninguno. Pasó con la semana 26 de octubre 2026, que decía «no hay
       downgrades significativos en la semana»: un juicio, sin cifra, y sobre la
       SEMANA en vez del mes, cuando otro corte del mismo mes sí los reportaba.
       La rama es general: se activa con cualquier corte que no los mida, y no
       se teclean aquí las cifras de ninguno. [[feedback-cero-sin-medicion]]
       [[feedback-contexto-ia-sin-huecos]] */
    const downsNoReportados =
      rep.downgradeTotalReal === undefined && rep.downgrades.length === 0
    const cierreDowns = downsNoReportados
      /* Sin cifras ni meses escritos aquí: el detalle de POR QUÉ este corte no
         los mide vive en `notaEspecial`, que rota con el corte. Un importe
         tecleado en el código se queda cuando el corte cambia.
         [[feedback-contexto-ia-sin-huecos]] */
      ? `  Downgrades de ${rep.periodo} — EL CORTE NO LOS CUANTIFICA. No publica un importe ni una `
        + `lista. NO respondas que hubo cero, ni un importe de cero, ni que la lista está completa: `
        + `di que este corte no los mide y que por eso no se puede dar la cifra. Cortes anteriores de `
        + `este mismo mes sí reportaron downgrades, así que un cero sería falso. Si te preguntan, `
        + `responde eso, remite a la nota del corte y sugiere pedir la cifra al equipo Data.`
      : acotado
      ? `  Downgrades de ${rep.periodo} DE TU CARTERA (y los que no están en la cartera CS): `
        + `${downVis.length} clientes por $${downTotalVis.toLocaleString('es-MX')}. `
        + `La lista es completa PARA TU ALCANCE, no para el corte: hay más `
        + `downgrades en las otras carteras y no los tienes. No los nombres ni los estimes.`
      : cuboMonto > 0
        ? `  Downgrades de ${rep.periodo} — el corte declara $${(rep.downgradeTotalReal ?? 0).toLocaleString('es-MX')} `
          + `en total y sólo desglosa a ${downVis.length} clientes por $${downTotalVis.toLocaleString('es-MX')}. `
          + `Los otros $${cuboMonto.toLocaleString('es-MX')} NO tienen nombre en el corte: no los atribuyas a nadie `
          + `ni completes la lista con clientes de otros meses.`
        : `  Downgrades de ${rep.periodo} — lista COMPLETA y CERRADA de ${downVis.length} clientes `
          + `por $${(rep.downgradeTotalReal ?? 0).toLocaleString('es-MX')}. `
          + `No hay un cliente número ${downVis.length + 1}: cualquier otro nombre pertenece a otro corte.`

    /* TODO LO DE AQUÍ SE DERIVA DE `rep`. Estuvo meses escrito a mano con las
       cifras de un corte de AGOSTO —«ESTA es la fuente para agosto 2026», «la
       sección GRC AAA cubre enero–julio», «$72,631 en 71 cuentas», «antigüedad
       total $177,156.62», «próxima revisión martes 8 de septiembre»— y el
       módulo ya iba por el cierre de T3. Al rotar el corte, el texto fijo no
       rotaba: Atlas respondía octubre con rótulos de agosto, que es peor que
       no tener el dato porque suena igual de seguro.
       [[feedback-contexto-ia-sin-huecos]] */
    const mesCorte = rep.periodo
    /* El acumulado NO siempre es del año: el cierre de T3 publicó el del
       trimestre. Si el corte trae etiqueta, se usa la etiqueta. */
    const etqAcum = rep.grc.acumuladoEtiqueta ?? 'Acumulado 2026'
    const cuentasActivo = rep.pendientesCuentasReal !== undefined
      ? `en ${rep.pendientesCuentasReal} cuentas`
      : 'el corte NO dice en cuántas cuentas'
    const topN = rep.pendientes.filter(p => !p.cliente.startsWith('+')).length
    /* Y LA CARTERA ERA EL HUECO QUE QUEDABA DE LA CLASE. Downgrades, cancelados
       y suspendidos ya tienen su rama de «no reportado»; `pendientes` no la
       tenía, así que su línea se escribía siempre y un corte que no trae
       cartera —la semana 29 es el primero— le metía a Atlas «$0 el corte NO
       dice en cuántas cuentas. Top 0: ninguno». La última lectura son
       $208,994.05 en 172 clientes: ese «$0» no es un redondeo, es lo contrario
       del dato, y encima iba debajo de un rótulo que dice NO REPORTADA. El
       rótulo no salva a la cifra: el modelo contesta la cifra.
       [[feedback-cero-sin-medicion]] [[feedback-contexto-ia-sin-huecos]] */
    const pendNoReportados =
      rep.pendientesTotalReal === undefined && rep.pendientes.length === 0
    const lineaCartera = pendNoReportados
      ? `  Cartera por cobrar: ESTE CORTE NO LA PUBLICA. No hay importe, ni conteo de cuentas, `
        + `ni tramos de antigüedad. NO respondas cero, ni que la cartera se cobró, ni que está `
        + `limpia: di que este corte no la trae y remite a la nota del corte. Cortes anteriores `
        + `del mismo mes SÍ la reportaron, así que un cero sería falso; la última lectura está `
        + `en el selector de periodos y no se estima.\n`
      : `  ${rep.pendientesEtiqueta ?? 'Cartera en Activo'}${deEmpresa}: $${(rep.pendientesTotalReal ?? 0).toLocaleString('es-MX')} ${cuentasActivo}.`
        + ` Top ${topN}${acotado ? ' (recortado a tu alcance)' : ''}: ${top || 'ninguno en tu alcance'}.`
        + ` El Top no es la cartera: lo que no está listado no tiene nombre en el corte, no lo inventes.\n`
    /* Dinero fuera de cartera: se SUMA de este corte, no se recuerda del
       anterior. Si el corte no lo reporta, se dice que no lo reporta. */
    const fueraTotal = (rep.suspendidosTotalReal ?? 0) + (rep.desactivadosTotalReal ?? 0)
      + rep.cancelados.reduce((s, c) => s + c.mrr, 0)
    /* UN CUBO DE CIERRE NO ES UN CLIENTE: `cancelados.length` contaba la fila
       «+ Resto…» como una baja más, así que un mes de 11 cancelaciones con un
       top de 5 se le entregaba a Atlas como «Cancelados 6». El importe sí sale
       de todas las filas —el cubo existe para que cuadre—, pero el CONTEO sale
       de las filas sin cubo y se dice cuántas no tienen nombre.
       [[feedback-tablas-deben-cerrar]] */
    const cancelConNombre = rep.cancelados.filter(c => !c.cliente.trimStart().startsWith('+'))
    const cancelSinNombre = rep.cancelados.length - cancelConNombre.length
    const cancelMonto = rep.cancelados.reduce((s, c) => s + c.mrr, 0)
    const cuboCancel = rep.cancelados
      .filter(c => c.cliente.trimStart().startsWith('+'))
      .reduce((s, c) => s + c.mrr, 0)
    /* UN BLOQUE QUE EL CORTE NO TRAE NO ES UN CERO, Y TAMPOCO ES SILENCIO.
       Las cancelaciones se escribían SIN CONDICIÓN, así que un corte que no las
       publica —la semana 28 es el primero— le metía a Atlas «Cancelados $0 en 0
       cuentas». Octubre llevaba $75,295.50 en VEINTE bajas según la semana 27,
       con Jason de México (cuenta TOP) dentro: ese «$0» no es un redondeo, es
       lo contrario del dato, y el modelo lo habría contestado con la misma
       seguridad que una cifra buena.
       Y los suspendidos tenían el problema simétrico: su línea desaparecía del
       bloque cuando el corte no los trae, y una ausencia callada se rellena con
       invención. Las dos se dicen ahora CON PALABRAS.
       [[feedback-cero-sin-medicion]] [[feedback-contexto-ia-sin-huecos]] */
    const cancelNoReportados =
      rep.canceladosCasosReal === undefined && rep.cancelados.length === 0
    const suspNoReportados =
      rep.suspendidosTotalReal === undefined && (rep.suspendidos ?? []).length === 0
    const fueraDetalle = [
      rep.suspendidosTotalReal !== undefined
        ? `Suspendidos (soft + hard) ${rep.suspendidosCuentasReal ?? '—'} cuentas ($${rep.suspendidosTotalReal.toLocaleString('es-MX')})`
        : suspNoReportados
        ? `Suspendidos (soft + hard): ESTE CORTE NO LOS PUBLICA. No hay importe ni conteo. NO `
          + `contestes cero ni digas que se liberaron: di que este corte no los trae y remite a la `
          + `nota del corte`
        : '',
      rep.desactivadosTotalReal !== undefined
        ? `Hard suspend del mes cerrado ${rep.desactivadosCuentasReal ?? '—'} cuentas ($${rep.desactivadosTotalReal.toLocaleString('es-MX')})` : '',
      cancelNoReportados
        ? `Cancelaciones: ESTE CORTE NO LAS PUBLICA. No hay importe, ni conteo, ni lista. NO `
          + `respondas que hubo cero, ni un importe de cero, ni que la lista está completa: di que `
          + `este corte no las trae. Cortes anteriores del mismo mes SÍ las reportaron, así que un `
          + `cero sería falso; la última lectura completa está en la nota del corte y en el selector `
          + `de periodos, no la inventes ni la estimes`
        : `Cancelados $${cancelMonto.toLocaleString('es-MX')} en `
          + `${rep.canceladosCasosReal ?? cancelConNombre.length} cuentas`
          + (cancelSinNombre > 0 || (rep.canceladosCasosReal ?? 0) > cancelConNombre.length
            ? `, de las que sólo ${cancelConNombre.length} tienen NOMBRE en el corte`
              + (cuboCancel > 0 ? ` (las demás van agrupadas en $${cuboCancel.toLocaleString('es-MX')})` : '')
              + `. NO inventes los nombres que faltan ni los completes con clientes de otros meses`
            : ''),
    ].filter(Boolean).join(' · ')
    const antigTotal = (rep.antiguedadSaldos ?? []).reduce((s, a) => s + a.monto, 0)

    /* POR QUÉ SE VAN. Bloque nuevo en la semana 29 y la pregunta que un asesor
       hace primero, así que si no entra aquí Atlas la contesta de memoria.
       Se entrega con el total y el conteo SUMADOS de las propias filas —no
       tecleados— y cerrando con `i/N`, que es lo que impide que el modelo
       alargue la lista. [[feedback-contexto-ia-sin-huecos]]

       Y SE DICE CUÁNTO NO CUBRE. «Sin motivo registrado» es una fila como las
       demás y en este corte es la MAYORITARIA: 26 de 43 y el 36% del dinero.
       Entregar los motivos sin esa proporción le daría a Atlas una explicación
       del mes cuando describe menos de la mitad de los casos.
       [[feedback-cero-sin-medicion]] */
    const motivos = rep.canceladoMotivos ?? []
    const motivosClientes = motivos.reduce((s, m) => s + m.clientes, 0)
    const motivosMonto = motivos.reduce((s, m) => s + m.importe, 0)
    const sinMotivo = motivos.filter(m => /sin motivo/i.test(m.motivo))
    const sinMotivoCli = sinMotivo.reduce((s, m) => s + m.clientes, 0)
    const sinMotivoDin = sinMotivo.reduce((s, m) => s + m.importe, 0)
    const lineaMotivos = motivos.length === 0
      ? ''
      : `  POR QUÉ SE FUERON — conteo de motivos de ${mesCorte}${deEmpresa} `
        + `(${motivosClientes} clientes, $${motivosMonto.toLocaleString('es-MX')}; cuadra con las `
        + `cancelaciones del corte). ESTA TABLA ES UN AGREGADO y no reparte los motivos entre `
        + `nombres: para saber el motivo de un cliente concreto, mira SU entrada en la lista de `
        + `cancelaciones de arriba. Si ahí no lo trae, no se lo atribuyas por nombre — deducirlo `
        + `de este conteo es inventarlo.\n`
        + motivos
          .map((m, i) => `    ${i + 1}/${motivos.length}. ${m.motivo}: ${m.clientes} cliente(s), `
            + `$${m.importe.toLocaleString('es-MX')}`)
          .join('\n')
        + `\n    AVISO: «sin motivo registrado» son ${sinMotivoCli} de ${motivosClientes} clientes `
        + `y $${sinMotivoDin.toLocaleString('es-MX')}, o sea el `
        + `${Math.round(sinMotivoDin / motivosMonto * 100)}% del dinero perdido. Este bloque `
        + `NO explica el mes: describe la parte que tiene motivo. No rellenes el resto.\n`

    sections.push(
      `CHURN — CORTE VIGENTE (apartado Churn > ${rep.periodo}, al ${rep.fecha} | ` +
      `ESTA es la fuente para ${mesCorte}: ` +
      (downsNoReportados
        ? `este corte NO cuantifica downgrades —ver la línea de downgrades abajo— y no se suple con ` +
          `la sección GRC AAA (esa cubre ${rango})`
        : `los downgrades listados abajo son los ÚNICOS del corte, ` +
          `no agregues clientes de la sección GRC AAA (esa cubre ${rango})`) +
      ` | ${LEYENDA_CARTERA}${ALCANCE_ACOTADO}):\n` +
      `  Evolución GRC${deEmpresa}: ${evo}. ${etqAcum}: ${rep.grc.acumulado}%` +
      `${rep.grc.anterior !== undefined ? ` (ant. ${rep.grc.anterior}%)` : ''}.` +
      ` Los meses se REEXPRESAN corte a corte conforme entran pagos tardíos: si una cifra cambió` +
      ` respecto a un corte anterior no es un error, y el mes vivo mide retraso de cobranza, no bajas.\n` +
      lineaCartera +
      `  Dinero fuera de cartera${deEmpresa}: $${fueraTotal.toLocaleString('es-MX')} — ${fueraDetalle}.\n` +
      lineaMotivos +
      (antig ? `  Antigüedad de saldos${deEmpresa} (total $${antigTotal.toLocaleString('es-MX')}): ${antig}.\n` : '') +
      `${cierreDowns}\n` +
      (downsNoReportados
        ? '    (el corte no publica ninguno, y eso NO quiere decir que no haya habido)\n'
        : `${downs || '    (ninguno en tu alcance)'}\n` +
          `  Downgrades de ${mesCorte} agrupados por cartera (ya calculado, NO lo recalcules): ` +
          `EN CARTERA CS → ${enCartera.length ? enCartera.join(', ') : 'ninguno'}. ` +
          `SIN ASESOR ASIGNADO → ${fueraCartera.length ? fueraCartera.join(', ') : 'ninguno'}.\n`) +
      `  ${rep.grc.notaEspecial ?? ''}\n` +
      `  Cadencia y remitente: ${rep.notaRemitente ?? 'no reportado en este corte'}`
    )
    modulos.push('churn-corte-vigente')
  }

  /* Las cancelaciones también se recortan: es una lista de clientes con nombre
     propio, y el conteo del rótulo se recalcula o diría «193 clientes» encima
     de una lista de veinte. */
  const cancelVis = visible(CLIENTES_CANCELADOS)
  const porPeriodo: Record<string, string[]> = {}
  for (const c of cancelVis) {
    if (!porPeriodo[c.periodo]) porPeriodo[c.periodo] = []
    porPeriodo[c.periodo].push(c.cliente)
  }
  sections.push(
    `CANCELACIONES CONFIRMADAS (apartado Churn > Análisis DATA — ${cancelVis.length} clientes` +
    `${acotado ? ` de tu alcance; el total de la empresa es otro y no lo tienes` : ''}):\n` +
    Object.entries(porPeriodo).map(([p, cs]) => `  ${p}: ${cs.join(', ')}`).join('\n')
  )
  modulos.push('churn-cancelados')

  /* ── REGISTRO DE COMUNICACIONES (apartado «Comunicación») ────────────────
   *
   * Este bloque es raro a propósito: la mayor parte de lo que le decimos a
   * Atlas es un dato. Esto es lo contrario — es decirle EXACTAMENTE QUÉ NO
   * SABE, para que no lo rellene.
   *
   * Atlas no puede abrir el conector: necesita una credencial de servicio que
   * todavía no existe, y sin ella el webhook devuelve la pantalla de login con
   * HTTP 200. Si sólo le dijéramos «existe un registro de comunicaciones»,
   * tendríamos a un modelo que sabe que el dato existe, no lo tiene, y
   * contesta igual: así fue como, al cerrarle el candado de cartera en
   * octubre, se inventó lo que no podía ver. [[auditoria-acceso-oct2026]]
   *
   * Entonces el bloque hace dos cosas, y las dos importan: le prohíbe
   * responder sobre el CONTENIDO, y le da lo único que sí puede entregar con
   * verdad — la liga correcta y qué va a encontrar al abrirla. */
  /* LAS CIFRAS DE ESTE BLOQUE SE CALCULAN, NO SE TECLEAN.
   *
   * «Un espejo tecleado a mano deja de ser espejo»: si aquí dijera «227
   * cuentas, 221 medibles, 90 tickets», esas tres cifras envejecerían el día
   * que entre un lote nuevo y Atlas seguiría recitándolas con aplomo. Salen
   * del propio corte. `foliosUnicos` deduplica porque tres CIDs resuelven a la
   * misma ficha de Zoho. [[feedback-verificar-antes-asegurar]] */
  const _cc = barridoCacheado()
  const _ccVals = [..._cc.porCid.values()]
  const _ccMed = _ccVals.filter(m => m.medible).length
  const _ccNo = _ccVals.length - _ccMed
  const _ccReales = foliosUnicos(
    _ccVals.filter(m => m.medible && m.valor).map(m => m.valor!), 'real',
  ).length
  /* Vacío cuando el corte es de este mes. Ver lib/comunicaciones-cadencia.ts. */
  const _ccAviso = avisoParaIA(cadenciaDelCorte(_cc.cortadoEn, hoyEnMexico()))

  sections.push(
    `REGISTRO DE COMUNICACIONES — apartado «Comunicación» del tablero\n` +
    `  QUÉ ES: la línea de tiempo completa de cada cuenta en CUATRO canales —tickets,\n` +
    `  llamadas, correos y WhatsApp—, servida por el conector com-contexto. Trae cosas\n` +
    `  que NINGUNA otra fuente del tablero tiene: el estado REAL de los tickets (los\n` +
    `  ABIERTOS incluidos, que la fuente semanal no mide porque sólo exporta cerrados),\n` +
    `  el análisis de cada llamada (qué pedía el cliente, qué se resolvió, siguiente\n` +
    `  paso) y el canal de correo, que no existe en el tablero.\n` +
    `\n` +
    /* EL ESTADO DE LA CADENCIA VA ANTES QUE EL DATO, no después.
       El registro se rehace la primera semana de cada mes. Si el corte ya no
       es de este mes y no se dice AQUÍ —arriba, donde se lee—, Atlas cita las
       cifras como si fueran de hoy: tiene la fecha delante y no sabe que esa
       fecha venció. Cuando está al día esta línea no existe, para no gastar
       contexto en decir que todo va bien. */
    (_ccAviso ? `  ${_ccAviso}\n\n` : '') +
    `  ── LO QUE SÍ SABES, desde el 9 dic 2026 ───────────────────────────────────\n` +
    `  Hay un CORTE del ${_cc.cortadoEn}: las ${_cc.porCid.size} cuentas de cartera, leídas\n` +
    `  una por una con sesión. ${_ccMed} se pudieron medir y ${_ccNo} NO.\n` +
    `  De las medidas sabes, y puedes decir: cuántas comunicaciones tiene, de qué fecha\n` +
    `  es la última de CUALQUIER área, y sus tickets ABIERTOS con folio, estado, edad y\n` +
    `  asunto. El dossier de cada cuenta ya lo trae armado. Al corte hay ${_ccReales}\n` +
    `  tickets abiertos de trabajo real en toda la cartera.\n` +
    `\n` +
    `  TRES TRAMPAS DE ESTE DATO, y las tres se han cobrado una cifra falsa ya:\n` +
    `    · LA FECHA. El corte es del ${_cc.cortadoEn} y NO se actualiza solo. Di la fecha\n` +
    `      cuando des una cifra. Nada posterior a ese día está aquí.\n` +
    `    · EL TECHO. Cuando el conector rotula «las más recientes», el número es un TOPE,\n` +
    `      no un total. El dossier lo dice con esa palabra. No lo promedies ni lo sumes.\n` +
    `    · EL RUIDO. De los tickets abiertos, la mayoría son avisos que genera el propio\n` +
    `      sistema: buzones de voz, respuestas automáticas, y volcados de provisión que\n` +
    `      dicen literalmente «Canceled» SIN ser una cancelación. Ya están separados en\n` +
    `      el dossier. Contarlos como incidencias o como bajas inventa seis cancelaciones.\n` +
    `\n` +
    `  ── LO QUE SIGUE SIN SABER, y no lo puedes rodear razonando ────────────────\n` +
    `  El CONTENIDO. No tienes credencial para abrir el conector, así que sobre lo que se\n` +
    `  DIJO no sabes nada.\n` +
    `\n` +
    `  PROHIBIDO, siempre, aunque la pregunta empuje hacia ahí:\n` +
    `    · resumir, citar o caracterizar lo que se habló en una llamada, un correo o un\n` +
    `      WhatsApp —el conector enseña un análisis por llamada, y NO está en el corte—;\n` +
    `    · decir que una cuenta «no tiene comunicaciones» o «no tiene tickets abiertos»\n` +
    `      cuando su dossier dice NO MEDIBLE: ahí el conector no supo leer, y eso no es\n` +
    `      un cero. Son ${_ccNo} cuentas.\n` +
    `    · dar cifras de una cuenta que no esté en el corte, o de un periodo posterior.\n` +
    `  Un «no tiene» inventado manda a un asesor a llamarle a un cliente que lleva tres\n` +
    `  tickets esperando. Y al revés: un conteo dado sin la fecha del corte se va a leer\n` +
    `  como si fuera de hoy.\n` +
    `\n` +
    `  LO QUE SÍ DEBES HACER ADEMÁS: entregar la liga de la cuenta para el detalle.\n` +
    `  La liga se arma con el CID: ${ligaConector('<CID>')}\n` +
    `  Cada dossier de cuenta de este contexto ya trae la suya armada. Se abre con la\n` +
    `  sesión de Google de Callpicker de quien pregunta, en una pestaña.\n` +
    `  Una cuenta SIN CID no se puede consultar, y eso tampoco es «no tiene\n` +
    `  comunicaciones»: es que no sabemos preguntarle.`
  )
  modulos.push('comunicaciones-registro')

  // Diccionario técnico-comercial. Se inyecta por capas según la pregunta: el
  // mapa y las reglas de conducta siempre, las fichas completas solo de los
  // términos mencionados, y el índice entero cuando la consulta es de
  // terminología. Ver lib/glosario-atlas.ts.
  const glos = seccionesGlosario(pregunta)
  sections.push(...glos.secciones)
  modulos.push(...glos.modulos)

  /* Planes base y sus ligas de pago. Va DESPUÉS del glosario y por capas, por
     la misma razón: el mapa y la prohibición siempre, las 30 ligas sólo cuando
     la pregunta las pide. Y va aquí y no en el glosario porque es lo único de
     la Base de Conocimiento que se copia y se le pega a un cliente: una liga
     mal recordada cobra otra cosa. Ver lib/planes-pago.ts. */
  const pagos = seccionesPlanesPago(pregunta)
  sections.push(...pagos.secciones)
  modulos.push(...pagos.modulos)

  const sep = '\n\n────────────────────────────────\n\n'
  return { text: sections.join(sep), modulos }
}
