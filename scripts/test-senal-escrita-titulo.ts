/**
 * EL PATRÓN DE TÍTULO DE FOLIO, PROBADO AL REVÉS
 * ==============================================
 *
 * `RX_BAJA_TITULO` existe porque el asunto de un ticket es un título sin
 * verbo y `RX_BAJA` —escrito para prosa— no lo caza. Pero un patrón sin verbo
 * es justo el que más fácil inventa: «cancelación de un DID» no es la baja de
 * la cuenta, y «riesgo de cancelación del servicio» es alguien HABLANDO del
 * tema, no pidiéndola.
 *
 * Por eso esto se prueba primero con lo que NO debe entrar. Una regla sólo
 * queda probada con los casos que tiene que rechazar.
 * [[feedback-probar-al-reves]]
 *
 *   npm run test:senal-titulo
 */

import { senalesEscritas, type TextoCuenta } from '@/lib/senal-escrita'

let fallos = 0
const ok = (s: string) => console.log(`  ok    · ${s}`)
const mal = (s: string) => { fallos++; console.log(`  FALLA · ${s}`) }

function senalDe(texto: string, origen: TextoCuenta['origen']) {
  const m = senalesEscritas([{ cuentaId: 'c1', fecha: '2026-12-01', origen, autor: null, texto }])
  return m.get('c1') ?? null
}

/* ── 1. LO QUE NO DEBE ENTRAR, aunque venga de un ticket ─────────────────── */

const NO_ENTRA: Array<[string, string]> = [
  ['Revision conmutador', 'un soporte cualquiera'],
  ['Soporte Linea', 'un soporte cualquiera'],
  ['Seguimiento a su experiencia con Callpicker', 'un seguimiento comercial'],
  ['Integracion de Callpicker con Freshdesk', 'una integración'],
  ['Jose Antonio Romero Reyes', 'un folio titulado con un nombre'],
  ['Cancelacion de un DID', 'una baja PARCIAL no es la baja de la cuenta'],
  ['Cancelacion de 3 extensiones', 'una baja PARCIAL no es la baja de la cuenta'],
  ['Riesgo de cancelacion del servicio', 'alguien HABLANDO del riesgo, no pidiéndolo'],
  ['Evitar la cancelacion del servicio', 'lo contrario de una baja'],
  ['[#120401]: Canceled, tags: provisioning', 'el volcado de provisión que dice «Canceled»'],
  ['Re: Ajuste de plan Callpicker', 'un ajuste de plan no es una baja de la cuenta'],
]

console.log('\n  LO QUE NO DEBE ENTRAR (origen `ticket`)\n')
for (const [texto, porque] of NO_ENTRA) {
  const s = senalDe(texto, 'ticket')
  if (s?.tipo === 'baja_declarada') {
    mal(`«${texto}» → baja_declarada · ${porque}`)
  } else {
    ok(`rechazado: «${texto}» — ${porque}`)
  }
}

/* ── 2. LO QUE SÍ ──────────────────────────────────────────────────────── */

const SI_ENTRA: string[] = [
  'Cancelacion de servicio y migracion de lineas',
  'Cancelacion de servicio',
  'Solicitud de baja del servicio omnicanal Chatpicker',
  'Cancelación del servicio',
  'Re: Cancelacion de servicio',
  'Baja de cuenta',
]

console.log('\n  LO QUE SÍ (origen `ticket`)\n')
for (const texto of SI_ENTRA) {
  const s = senalDe(texto, 'ticket')
  if (s?.tipo === 'baja_declarada') ok(`cazado: «${texto}»`)
  else mal(`«${texto}» NO encendió baja_declarada (dio ${s?.tipo ?? 'nada'})`)
}

/* ── 3. EL ACOTE AL ORIGEN, que es la mitad del diseño ──────────────────── */

console.log('\n  EL MISMO TEXTO EN PROSA **NO** DEBE ENCENDERLO\n')
for (const origen of ['notas', 'observaciones_kam', 'seguimiento'] as const) {
  const s = senalDe('Cancelacion de servicio y migracion de lineas', origen)
  if (s?.tipo === 'baja_declarada') {
    mal(`origen ${origen}: el patrón de título se escapó a la prosa`)
  } else {
    ok(`origen ${origen}: no se aplica, como debe`)
  }
}
/* Y el control al revés: una nota en PROSA con el verbo sí tiene que seguir
   encendiéndolo, o habría roto lo que ya funcionaba. */
const prosa = senalDe('El cliente solicitó la baja del servicio el lunes.', 'notas')
if (prosa?.tipo === 'baja_declarada') ok('la prosa con verbo sigue funcionando')
else mal(`rompí RX_BAJA en prosa: dio ${prosa?.tipo ?? 'nada'}`)

console.log('\n  ' + '─'.repeat(66))
if (fallos) {
  console.log(`  ${fallos} FALLA(S).\n`)
  process.exit(1)
}
console.log('  TODO OK — el patrón de título caza lo suyo y rechaza lo demás.\n')
