/**
 * `seguimientos.origen`, PROBADO AL REVÉS
 * =======================================
 *
 * Esta columna existe para que registrar un contacto de Soporte NO apague la
 * alerta de silencio del asesor. El fallo que evita es SILENCIOSO: no hay
 * error, no hay pantalla rota, simplemente una cuenta sale de la lista de
 * llamadas sin que nadie la llame.
 *
 * Un fallo silencioso sólo se prueba con lo que NO debe pasar.
 * [[feedback-probar-al-reves]]
 *
 *   npm run test:origen
 */

import {
  llegoAlCliente, alcanzoAlCliente, esDeLaMesa, ORIGENES_SEGUIMIENTO,
  ETIQUETA_ORIGEN,
} from '@/lib/contacto-cuenta'

let fallos = 0
const ok = (s: string) => console.log(`  ok    · ${s}`)
const mal = (s: string) => { fallos++; console.log(`  FALLA · ${s}`) }

/** Una llamada que llegó al cliente, con el origen que se quiera. */
const llamada = (origen?: string) => ({
  tipo: 'llamada', resultado: 'exitoso',
  descripcion: 'Se habló con el cliente sobre su plan.',
  ...(origen === undefined ? {} : { origen }),
})

/* ── 1. LO QUE NO DEBE REINICIAR EL RELOJ DE LA MESA ─────────────────────── */

console.log('\n  NINGUNO DE ÉSTOS ES GESTIÓN DEL ASESOR\n')
for (const o of ORIGENES_SEGUIMIENTO.filter(x => x !== 'kam')) {
  const s = llamada(o)
  if (llegoAlCliente(s)) {
    mal(`origen \`${o}\` reinicia el reloj de silencio — apagaría la alerta`)
  } else {
    ok(`\`${o}\` no cuenta como gestión del asesor`)
  }
  /* Y la otra mitad de la verdad: SÍ alcanzó al cliente. Si esto diera falso,
     el panel de la ficha dejaría de avisarle al asesor de que Callpicker ya
     habló con ese cliente, que es la otra cosa que no puede perderse. */
  if (!alcanzoAlCliente(s)) {
    mal(`\`${o}\` tampoco cuenta como contacto real — se perdería el aviso al asesor`)
  } else {
    ok(`\`${o}\` SÍ es contacto real con el cliente (el asesor debe leerlo)`)
  }
}

/* ── 2. LO QUE SÍ ────────────────────────────────────────────────────────── */

console.log('\n  LO QUE SÍ ES GESTIÓN DEL ASESOR\n')
const casosKam: Array<[ReturnType<typeof llamada>, string]> = [
  [llamada('kam'), 'origen `kam` explícito'],
  [llamada(undefined), 'SIN columna `origen` — la migración aún no corrió'],
  [llamada(''), 'origen vacío'],
  [llamada('KAM'), 'origen en mayúsculas'],
  [llamada(' kam '), 'origen con espacios'],
]
for (const [s, porque] of casosKam) {
  if (llegoAlCliente(s)) ok(`cuenta: ${porque}`)
  else mal(`NO cuenta y debería: ${porque}`)
}

/* ── 3. EL ORIGEN NO PUEDE RESUCITAR UN CONTACTO QUE NO LLEGÓ ───────────── */

console.log('\n  `kam` NO CONVIERTE EN CONTACTO LO QUE NO LO ES\n')
const noLlegan: Array<[Record<string, unknown>, string]> = [
  [{ tipo: 'nota', resultado: 'exitoso', descripcion: 'x', origen: 'kam' },
   'una nota interna sigue sin ser contacto'],
  [{ tipo: 'ticket', resultado: 'exitoso', descripcion: 'x', origen: 'kam' },
   'un enlace a Zoho sigue sin ser contacto'],
  [{ tipo: 'llamada', resultado: 'sin_respuesta', descripcion: '', origen: 'kam' },
   'una llamada sin respuesta no llegó'],
  [{ tipo: 'llamada', resultado: 'exitoso', descripcion: 'No contestó nadie.', origen: 'kam' },
   'el texto dice que no contestó'],
]
for (const [s, porque] of noLlegan) {
  if (llegoAlCliente(s)) mal(`cuenta y no debería: ${porque}`)
  else ok(`rechazado: ${porque}`)
}

/* ── 4. CADA ORIGEN TIENE NOMBRE EN CASTELLANO ───────────────────────────── */

console.log('\n  NINGÚN VALOR CRUDO LLEGA A UNA PANTALLA\n')
for (const o of ORIGENES_SEGUIMIENTO) {
  if (ETIQUETA_ORIGEN[o]) ok(`\`${o}\` → «${ETIQUETA_ORIGEN[o]}»`)
  else mal(`\`${o}\` no tiene etiqueta: saldría el valor crudo en pantalla`)
}

/* ── 5. `esDeLaMesa` por su cuenta ───────────────────────────────────────── */

if (!esDeLaMesa({})) mal('`esDeLaMesa({})` debe ser true: sin columna, es la mesa')
else ok('sin columna `origen`, `esDeLaMesa` dice que sí — las 616 filas son KAM')
if (esDeLaMesa({ origen: 'soporte' })) mal('`soporte` no es la mesa')
else ok('`soporte` no es la mesa')

console.log('\n  ' + '─'.repeat(66))
if (fallos) {
  console.log(`  ${fallos} FALLA(S).\n`)
  process.exit(1)
}
console.log('  TODO OK — un contacto de otra área no apaga la alerta del asesor,\n'
  + '  y sigue siendo un contacto real que la ficha le enseña.\n')
