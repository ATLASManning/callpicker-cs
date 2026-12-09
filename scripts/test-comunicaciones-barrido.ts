/**
 * PRUEBA DE `lib/comunicaciones-barrido.ts`
 * =========================================
 *
 *   npm run test:barrido
 *
 * ── SE PRUEBA AL REVÉS ───────────────────────────────────────────────────
 *
 * Una regla de clasificación no se prueba con lo que SÍ debe entrar: eso lo
 * pasa cualquier regex. Se prueba con lo que NO debe entrar, y sobre todo con
 * los casos en que un filtro demasiado listo se come un ticket real.
 *
 * Ese error ya ocurrió escribiendo esto. El primer intento separaba «el
 * asunto es sólo un nombre de persona» con una regex de palabras
 * capitalizadas, y se llevó «Nuevas Extensiones», «Cotización Extenciones» y
 * «Soporte Línea» fuera del conteo. Una venta de extensiones desaparecida sin
 * que nada fallara. Los contraejemplos de abajo son esos tres, y están aquí
 * para que no vuelvan a salirse. Ver [[feedback-probar-al-reves]].
 *
 * El guión SALE CON CÓDIGO ≠ 0 si algo falla. Un verificador que concluye
 * éxito por omisión es peor que no tenerlo.
 * Ver [[feedback-verificar-antes-asegurar]].
 */

import {
  cargarBarrido, clasificaTicket, comunicacionesDe, foliosUnicos,
  type ClaseTicket,
} from '../lib/comunicaciones-barrido'

let fallos = 0
const ok = (cond: boolean, que: string) => {
  console.log(`${cond ? '  ok  ' : '  FALLA'} ${que}`)
  if (!cond) fallos++
}

/* ── 1. Lo que NO debe quedar como trabajo real ───────────────────────────── */

const RUIDO: Array<[string, ClaseTicket]> = [
  ['Nuevo contacto Callpicker 4434569038', 'aviso-contacto'],
  ['Automatic reply: Reporte diario', 'respuesta-automatica'],
  ['Respuesta automática: 1 Missed call on Previsión Legal', 'respuesta-automatica'],
  ['[Service Desk #118181] Fulano resolvió tu ticket', 'notificacion-sistema'],
  ['[#50266] Transcripción de la conversación', 'notificacion-sistema'],
  ['Tienes un Buzon de Voz de 8186026440', 'aviso-buzon'],
  ['SOBERANI [178523]: Canceled, Tags: PickupGroups, Stripe', 'volcado-provision'],
  ['Seguimiento de tu nuevo KAM en Callpicker | Baterias LTH', 'relevo-kam'],
  ['Contacto KAM Callpicker | CH Desarrollos', 'relevo-kam'],
]
console.log('\n1 · lo que NO es trabajo real')
for (const [asunto, esperada] of RUIDO) {
  const dio = clasificaTicket(asunto)
  ok(dio === esperada, `«${asunto.slice(0, 46)}» → ${esperada} (dio ${dio})`)
}

/* ── 2. LOS CONTRAEJEMPLOS: tickets reales que un filtro listo se comió ──── */

console.log('\n2 · lo que SÍ es trabajo real y ya se perdió una vez')
for (const asunto of [
  'Nuevas Extensiones',
  'Cotizacion Extenciones',
  'Soporte Linea',
  'Solicitud Info Funcionalidad Premium',
  'Campanas',
  'Acompanamiento Callpicker',
  'Seguimiento Tech People',
  'Cancelacion de servicio',
  'Baja de Lineas',
  'Cambio de plan',
  'Llamadas perdidas que no sonaron',
  'Problemas con respuestas de agente IA',
]) {
  ok(clasificaTicket(asunto) === 'real', `«${asunto}» sigue siendo real`)
}

/* El más fino: un ticket REAL que menciona una cancelación de contrato NO es
   el volcado de provisión. La diferencia está en «]: Canceled, Tags». */
console.log('\n3 · «Canceled» en la prosa no es el volcado de provisión')
ok(clasificaTicket('Cancelación de servicio y migración de líneas') === 'real',
   'el ticket de Polak sigue siendo real')
ok(clasificaTicket('El cliente pregunta si su plan quedó Canceled') === 'real',
   '«Canceled» sin «]: … Tags» no se confunde con el volcado')
ok(clasificaTicket('Burs AI [163432]: Canceled, Tags: SIP, API Llamadas') === 'volcado-provision',
   'el volcado sí se caza')

/* ── 4. El corte, contra los datos de verdad ──────────────────────────────── */

console.log('\n4 · el corte completo')
const b = cargarBarrido(process.cwd())
ok(b.cortadoEn === '2026-12-09', `el corte declara su fecha: ${b.cortadoEn}`)
ok(b.lectura === 'manual-con-sesion', 'declara que es lectura manual, no flujo vivo')
ok(b.porCid.size === 227, `227 cuentas en el corte (hay ${b.porCid.size})`)

const medibles = [...b.porCid.values()].filter(m => m.medible)
const no = [...b.porCid.values()].filter(m => !m.medible)
ok(medibles.length === 221, `221 medibles (hay ${medibles.length})`)
ok(no.length === 6, `6 NO medibles (hay ${no.length})`)
ok(no.every(m => (m.motivo ?? '').length > 20),
   'TODO no-medible trae motivo escrito con palabras, no vacío')
ok(no.every(m => m.valor === null),
   'ningún no-medible trae valor: un no-medible con número es un cero disfrazado')

/* ── 5. El cierre de los cubos ────────────────────────────────────────────── */

console.log('\n5 · los cubos cierran')
const vals = medibles.map(m => m.valor!)
const todos = vals.flatMap(v => v.tickets)
const porClase = new Map<ClaseTicket, number>()
for (const t of todos) porClase.set(t.clase, (porClase.get(t.clase) ?? 0) + 1)
const suma = [...porClase.values()].reduce((a, c) => a + c, 0)
ok(suma === todos.length, `las clases suman los ${todos.length} tickets leídos`)
console.log('        ' + [...porClase.entries()]
  .sort((a, c) => c[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(' · '))

/* ── 6. La deduplicación por folio ────────────────────────────────────────── */

console.log('\n6 · tres CIDs, una ficha')
const zebra = vals.filter(v => v.tituloZoho === 'Zebra Digital Marketing')
ok(zebra.length === 3, `Zebra aparece en ${zebra.length} CIDs`)
ok(zebra.every(v => v.cidsColapsados.length === 2),
   'cada uno sabe de los otros dos')
const crudos = zebra.flatMap(v => v.tickets).length
const unicos = foliosUnicos(zebra).length
ok(crudos === 15 && unicos === 5,
   `sin dedup son ${crudos} tickets, con dedup ${unicos}: el triple conteo se evita`)

/* ── 7. Una cuenta que no se barrió NO es un cero ─────────────────────────── */

console.log('\n7 · tres estados en la puerta de salida')
const fantasma = comunicacionesDe(b, '999999999')
ok(!fantasma.medible && /NO BARRIDA/.test(fantasma.motivo ?? ''),
   'un CID que no entró al corte sale como NO BARRIDA, no como cero')
const sinCid = comunicacionesDe(b, null)
ok(!sinCid.medible && (sinCid.motivo ?? '').includes('no tiene CID'),
   'una cuenta sin CID sale como no medible, con su motivo')
const gtc = comunicacionesDe(b, '1')
ok(gtc.medible === false || gtc.valor !== null, 'la puerta nunca devuelve undefined')

/* ── 8. El techo no se confunde con un total ──────────────────────────────── */

console.log('\n8 · el techo')
const conTecho = vals.filter(v => v.techo)
ok(conTecho.length > 0, `${conTecho.length} cuentas traen TECHO, no total`)
ok(conTecho.every(v => v.total === 60),
   'todas las de techo declaran 60: es el tope del conector, no su consumo')

console.log(`\n${fallos === 0 ? 'TODO OK' : `${fallos} FALLAS`} — ${fallos === 0 ? 'el concentrador se sostiene' : 'NO publicar'}\n`)
process.exit(fallos === 0 ? 0 : 1)
