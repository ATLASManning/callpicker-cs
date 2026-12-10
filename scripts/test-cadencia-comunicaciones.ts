/**
 * LA CADENCIA DEL CORTE, PROBADA CON EL CALENDARIO EN LA MANO
 * ==========================================================
 *
 * La regla es «la primera semana de cada mes», y el error fácil es contar
 * días sueltos en vez de meses. Un corte del 30 de noviembre y uno del 2 de
 * diciembre se llevan TRES DÍAS y no son lo mismo: el segundo es de este mes
 * y el primero no. Una implementación por «hace más de 30 días» pondría en
 * verde un corte de noviembre durante la primera semana de diciembre — justo
 * la semana en la que hay que rehacerlo.
 *
 * Por eso los casos de abajo son casi todos frontera.
 * [[feedback-probar-al-reves]]
 *
 *   npm run test:cadencia
 */

import { cadenciaDelCorte, avisoParaIA, type EstadoCorte } from '@/lib/comunicaciones-cadencia'

let fallos = 0
const ok = (s: string) => console.log(`  ok    · ${s}`)
const mal = (s: string) => { fallos++; console.log(`  FALLA · ${s}`) }

const CASOS: Array<[string, string, EstadoCorte, string]> = [
  // corte        hoy           esperado       por qué
  ['2026-12-09', '2026-12-09', 'al_dia',
   'el corte de hoy'],
  ['2026-12-01', '2026-12-31', 'al_dia',
   'mismo mes aunque falten 30 días: ya se hizo en diciembre'],
  ['2026-12-09', '2026-12-28', 'al_dia',
   'el corte de este mes sigue valiendo a fin de mes'],

  // LA FRONTERA QUE ROMPE UNA IMPLEMENTACIÓN POR DÍAS
  ['2026-11-30', '2026-12-02', 'toca_ahora',
   'tres días de diferencia, pero es del mes pasado y estamos en la 1ª semana'],
  ['2026-12-02', '2026-12-30', 'al_dia',
   'y al revés: 28 días y sigue siendo de este mes'],

  ['2026-11-05', '2026-12-01', 'toca_ahora',
   'primer día del mes, corte del anterior'],
  ['2026-11-05', '2026-12-07', 'toca_ahora',
   'día 7, último de la primera semana'],
  ['2026-11-05', '2026-12-08', 'vencido',
   'día 8: se pasó la primera semana y nadie lo rehizo'],
  ['2026-10-05', '2026-12-03', 'vencido',
   'dos meses atrás, aunque sea la primera semana: ya se saltó una'],
  ['2026-06-01', '2026-12-09', 'vencido',
   'medio año'],

  // CAMBIO DE AÑO, que es donde se cae una resta de meses mal hecha
  ['2026-12-20', '2027-01-04', 'toca_ahora',
   'diciembre → enero: es UN mes, no once'],
  ['2026-12-20', '2027-01-15', 'vencido',
   'mismo salto de año, pasada la primera semana'],
  ['2025-12-20', '2027-01-04', 'vencido',
   'trece meses: no puede leerse como uno'],
]

console.log('')
for (const [corte, hoy, esperado, porque] of CASOS) {
  const r = cadenciaDelCorte(corte, hoy)
  if (r.estado === esperado) {
    ok(`${corte} visto el ${hoy} → ${r.estado.padEnd(10)} — ${porque}`)
  } else {
    mal(`${corte} visto el ${hoy} → ${r.estado}, esperaba ${esperado} — ${porque}`)
  }
}

/* ── LA FECHA SIEMPRE VA DENTRO DEL MENSAJE ──────────────────────────────
 *
 * Es la regla del detector de contexto: toda cifra del corte viaja con su
 * fecha. Un aviso que dice «el corte venció» sin decir de cuándo obliga a
 * buscarla en otro sitio, y nadie la busca. */
console.log('')
for (const [corte, hoy] of CASOS) {
  const r = cadenciaDelCorte(corte, hoy)
  if (!r.mensaje.includes(corte)) {
    mal(`el mensaje de ${corte}/${hoy} no lleva la fecha dentro`)
  }
}
ok('todos los mensajes llevan la fecha del corte dentro')

/* ── EL AVISO PARA ATLAS ─────────────────────────────────────────────────── */
console.log('')
if (avisoParaIA(cadenciaDelCorte('2026-12-09', '2026-12-09')) !== '') {
  mal('con el corte al día, Atlas no debe recibir ningún aviso')
} else {
  ok('corte al día → Atlas no recibe ruido')
}
for (const [corte, hoy, esperado] of CASOS.filter(c => c[2] !== 'al_dia')) {
  const a = avisoParaIA(cadenciaDelCorte(corte, hoy))
  if (!a) mal(`${esperado} y Atlas no recibe aviso: citaría cifras viejas como de hoy`)
  else if (!a.includes(corte)) mal(`el aviso de ${corte} no lleva la fecha`)
}
ok('todo corte NO al día le avisa a Atlas, con la fecha dentro')

/* ── BASURA ──────────────────────────────────────────────────────────────
 *
 * No se cuelga ni inventa: lo que no se puede leer no puede declararse al
 * día, porque «al día» es la única respuesta que apaga el aviso. */
console.log('')
/* LA CADENA VACÍA NO SE EXONERA. La primera versión de esta prueba llevaba
   un `&& malo !== ''` que la dejaba pasar, y eso es ablandar el candado para
   que no suene: un corte vacío es tan ilegible como «no-es-fecha». */
for (const malo of ['', 'no-es-fecha', '2026-13', '2026-12', '2026-00-10', '2026-12-99']) {
  const r = cadenciaDelCorte(malo, '2026-12-09')
  if (r.estado !== 'ilegible') {
    mal(`«${malo || '(vacío)'}» → ${r.estado}: un corte ilegible sólo puede ser 'ilegible'`)
  } else if (r.mesesAtras !== null) {
    mal(`«${malo || '(vacío)'}» inventa mesesAtras=${r.mesesAtras}: no se midió nada`)
  } else {
    ok(`«${malo || '(vacío)'}» → ilegible, y sin inventar meses`)
  }
}
/* Y un HOY ilegible también: si el reloj viniera roto, comparar contra él
   daría una respuesta con toda la pinta de buena. */
if (cadenciaDelCorte('2026-12-09', 'ayer').estado !== 'ilegible') {
  mal('un `hoy` ilegible no puede producir un veredicto')
} else {
  ok('un `hoy` ilegible tampoco produce veredicto')
}
if (avisoParaIA(cadenciaDelCorte('', '2026-12-09')) === '') {
  mal('un corte ilegible no le avisa a Atlas: citaría el dato sin saber su fecha')
} else {
  ok('un corte ilegible SÍ le avisa a Atlas')
}

console.log('\n  ' + '─'.repeat(66))
if (fallos) { console.log(`  ${fallos} FALLA(S).\n`); process.exit(1) }
console.log('  TODO OK — la cadencia se mide por MES, no por días sueltos.\n')
