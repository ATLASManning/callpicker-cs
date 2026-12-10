/**
 * LA PRUEBA DE QUE LA CONDICIÓN NUEVA ENTRÓ DE VERDAD
 * ===================================================
 *
 * No es que el guion no reviente. Es **episodios NUEVOS en el primer pase y
 * CERO en el segundo**: lo primero dice que la condición se detecta y que la
 * base la acepta; lo segundo, que el episodio se reconoce a sí mismo en la
 * corrida siguiente en vez de abrirse otra vez cada día.
 *
 * Un guion que sólo corriera el primer pase no distingue «funciona» de «abre
 * un episodio nuevo cada vez», que es el fallo que se vería como éxito.
 * [[alertas-movimiento]]
 *
 *   npm run prueba:episodios-ticket
 *
 * ESCRIBE EN `alertas_episodios` —es lo que se está probando— pero no borra ni
 * cierra nada: `sincronizarEpisodios` sólo abre, actualiza y cierra por su
 * propia lógica, la misma que corre en producción.
 */

import { detectarAlertas } from '@/lib/alertas-detectar'
import { sincronizarEpisodios } from '@/lib/alertas-episodios'
import { CONDICION } from '@/lib/alertas'

const TIPO = 'ticket_abierto_sin_cierre'

async function pase(n: number) {
  const alertas = await detectarAlertas()
  const r = await sincronizarEpisodios(alertas, { alcance: 'completo' })
  /* `sincronizarEpisodios` RECOGE el fallo de la base y devuelve `nuevos: 0`
     en vez de reventar. Un pase que no mire `falla` leería ese 0 como «no
     había nada nuevo» cuando lo que pasó es que la base rechazó la fila. */
  if (r.falla) throw new Error(`pase ${n}: la base rechazó la escritura — ${r.falla}`)
  return { alertas, r }
}

async function main() {
  console.log('')
  console.log(`CONDICIÓN NUEVA: ${TIPO} → grupo «${CONDICION[TIPO]}»`)
  console.log('='.repeat(68))

  const p1 = await pase(1)
  const mias1 = p1.alertas.filter(a => a.tipo === TIPO)
  console.log('')
  console.log(`PASE 1 · alertas ${TIPO}: ${mias1.length}`)
  console.log(`         episodios nuevos (todas las condiciones): ${p1.r.nuevos}`)
  console.log(`         abiertos: ${p1.r.abiertos} · detectados: ${p1.r.detectados}`
    + ` · cerrados: ${p1.r.cerrados}`)

  if (!mias1.length) {
    throw new Error(
      'el detector no levantó NI UNA alerta de este tipo. O el umbral está mal, '
      + 'o el barrido no llegó, o la rama del if/else nunca se alcanza porque '
      + 'otra condición de `mesa` gana siempre. Un pase 1 en cero no se puede '
      + 'leer como «no había casos»: hay 16 cuentas medidas por encima de 30 días.',
    )
  }

  console.log('')
  for (const a of [...mias1].sort((x, y) => (y.dias ?? -1) - (x.dias ?? -1)).slice(0, 16)) {
    console.log(`  ${String(a.dias ?? '?').padStart(4)} d  ${(a.consecutivo ?? '?').padEnd(5)}`
      + ` ${(a.empresa ?? '?').slice(0, 32).padEnd(32)} ${a.severidad}`)
  }

  /* ── ¿A QUIÉN DESPLAZA? ────────────────────────────────────────────────
   *
   * Los tipos de `mesa` son excluyentes, así que una rama nueva puede APAGAR
   * una alerta que existía. Eso no es un error —es la definición de
   * excluyente— pero publicarlo sin decirlo haría que una cuenta desapareciera
   * de una lista sin que nadie supiera por qué.
   *
   * Mi rama va DESPUÉS de los dos de SLA (que traen medición de la mesa y
   * pesan más) y ANTES de `sac_fallas_recurrentes` (que es un conteo del
   * histórico). Así que lo único que puede desplazar son fallas. */
  const { ticketStatsCuenta } = await import('@/lib/tickets-cuenta')
  const { MESA } = await import('@/lib/alertas-detectar')
  const desplazadas = mias1.filter(a => {
    const tk = ticketStatsCuenta(a.cid ?? null, a.empresa)
    return tk.fallas >= MESA.fallas
  })
  console.log('')
  console.log(`DESPLAZA a sac_fallas_recurrentes en ${desplazadas.length} de ${mias1.length} cuentas`)
  for (const a of desplazadas) {
    console.log(`  ${(a.consecutivo ?? '?').padEnd(5)} ${(a.empresa ?? '?').slice(0, 34)}`)
    /* La evidencia TIENE que conservar lo de las fallas, o el desplazamiento
       se come un dato. Se imprime para poder verlo, y se verifica abajo. */
    console.log(`        ${a.evidencia}`)
  }
  const sinConservar = desplazadas.filter(a => !/fallas del servicio/.test(a.evidencia))
  if (sinConservar.length) {
    throw new Error(`${sinConservar.length} de las ${desplazadas.length} desplazadas `
      + 'perdieron la evidencia de las fallas: el desplazamiento se esta comiendo '
      + 'un dato que la pantalla publicaba antes.')
  }
  if (!desplazadas.length) {
    console.log('  ninguna: las 16 son cuentas que no encendían nada de la mesa.')
  }

  /* ── LAS SEÑALES ESCRITAS QUE SALEN DE UN ASUNTO DE FOLIO ──────────────
   *
   * El asunto de los folios abiertos entra a `senalesEscritas`, así que una
   * cuenta cuyo folio diga «Cancelación de servicio» enciende `baja_declarada`
   * —que SÍ es indicio de baja— en vez de quedarse en la columna ámbar de
   * «Nos falta a nosotros».
   *
   * LA TRAMPA QUE HAY QUE PROBAR AL REVÉS: el conector trae volcados de
   * provisión cuyo asunto contiene literalmente «Canceled». Si alguno se
   * colara, inventaría una baja con la frase literal de evidencia. */
  const deFolio = p1.alertas.filter(a =>
    /^(Asunto de un folio abierto|Folio abierto el)/.test(a.evidencia))
  console.log('')
  console.log(`SEÑALES ESCRITAS que salen de un asunto de folio: ${deFolio.length}`)
  for (const a of deFolio) {
    console.log(`  ${(a.consecutivo ?? '?').padEnd(5)} ${(a.empresa ?? '?').slice(0, 26).padEnd(26)}`
      + ` ${a.tipo}`)
    console.log(`        ${a.evidencia}`)
  }
  const falsas = deFolio.filter(a => /canceled,\s*tags/i.test(a.evidencia))
  if (falsas.length) {
    throw new Error(`${falsas.length} señal(es) salen de un VOLCADO DE PROVISIÓN: `
      + 'el asunto dice «Canceled» y no hay ninguna cancelación. El filtro de '
      + 'clase `real` no está funcionando.')
  }

  const p2 = await pase(2)
  const mias2 = p2.alertas.filter(a => a.tipo === TIPO)
  console.log('')
  console.log(`PASE 2 · alertas ${TIPO}: ${mias2.length}`)
  console.log(`         episodios nuevos: ${p2.r.nuevos}   <-- tiene que ser 0`)
  console.log(`         abiertos: ${p2.r.abiertos} · detectados: ${p2.r.detectados}`
    + ` · cerrados: ${p2.r.cerrados}`)

  console.log('')
  if (mias2.length !== mias1.length) {
    throw new Error(`el detector no es estable: ${mias1.length} en el pase 1 y `
      + `${mias2.length} en el 2, sin que nada cambiara entre medias`)
  }
  if (p2.r.nuevos !== 0) {
    throw new Error(`el pase 2 abrió ${p2.r.nuevos} episodios NUEVOS. El episodio `
      + 'no se está reconociendo a sí mismo: cada corrida abriría uno y el '
      + '«lleva N días así» volvería a cero todos los días.')
  }

  console.log('OK — la condición abre episodio y el episodio persiste.')
  console.log('')
}

main().catch(e => { console.error('FALLO:', e.message); process.exit(1) })
