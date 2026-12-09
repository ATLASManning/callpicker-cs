/**
 * QUÉ VA A DECIR CADA UNA DE LAS 227 FICHAS
 * =========================================
 *
 * `cobertura-comunicaciones.py` contesta si el corte alcanza a todas las
 * cuentas asignadas. Esto contesta la siguiente, que es la que decide si el
 * cambio sirve: **en cuántas fichas aparece algo que cambie una llamada.**
 *
 * Un panel que se pinta en 227 fichas y sólo dice algo en 3 es decorado. Un
 * panel que contradice a la alerta en 80 es prevención. Hasta medirlo no se
 * sabe cuál de los dos construí, así que no se afirma.
 *
 * USA LAS FUNCIONES REALES —`comunicacionesDe`, `llegoAlCliente`— y no una
 * copia de su lógica: un espejo tecleado a mano deja de ser espejo en cuanto
 * alguien toca el original. [[feedback-verificar-antes-asegurar]]
 *
 *   npm run mide:fichas-comunicaciones
 */

import { supabaseAdmin, traerPaginasConFallo } from '@/lib/supabase'
import { llegoAlCliente } from '@/lib/contacto-cuenta'
import { barridoCacheado, comunicacionesDe } from '@/lib/comunicaciones-barrido'

type FilaCuenta = {
  id: string; cid: string | null; consecutivo: string | null
  empresa: string | null; asesor: string | null
}
type FilaSeg = {
  cuenta_id: string; fecha: string
  tipo: string | null; resultado: string | null; descripcion: string | null
}

function dias(desde: string, hasta: string): number | null {
  const a = Date.parse(`${desde}T00:00:00Z`)
  const b = Date.parse(`${hasta}T00:00:00Z`)
  if (Number.isNaN(a) || Number.isNaN(b)) return null
  return Math.round((b - a) / 86_400_000)
}

async function main() {
  const barrido = barridoCacheado()

  const qc = await traerPaginasConFallo<FilaCuenta>((d, h) =>
    supabaseAdmin.from('cuentas')
      .select('id, cid, consecutivo, empresa, asesor').range(d, h))
  if (qc.fallo) throw new Error(`no se pudieron leer las cuentas: ${qc.fallo}`)
  /* Una tabla vacía SIN error diría «ninguna ficha dice nada», que es lo
     contrario de lo que pasaría. */
  if (!qc.filas.length) throw new Error('`cuentas` devolvió cero filas sin declarar error')

  const qs = await traerPaginasConFallo<FilaSeg>((d, h) =>
    supabaseAdmin.from('seguimientos')
      .select('cuenta_id, fecha, tipo, resultado, descripcion').range(d, h))
  if (qs.fallo) throw new Error(`no se pudieron leer los seguimientos: ${qs.fallo}`)

  /* El último seguimiento que LLEGÓ AL CLIENTE, por cuenta. Mismo filtro que
     usa el motor de alertas y que usa la ficha. */
  const kam = new Map<string, string>()
  for (const s of qs.filas) {
    if (!llegoAlCliente(s)) continue
    const d = String(s.fecha ?? '').slice(0, 10)
    if (!d) continue
    const prev = kam.get(s.cuenta_id)
    if (!prev || d > prev) kam.set(s.cuenta_id, d)
  }

  const asignadas = qc.filas.filter(c => (c.asesor ?? '').trim())

  let noMedible = 0, sinFecha = 0, conTickets = 0, contradice = 0, soloRegistro = 0
  let nuncaKam = 0, nuncaKamPeroHabla = 0
  const separaciones: number[] = []
  const top: Array<{ c: FilaCuenta; sep: number; kam: string; ult: string }> = []
  const ticketsPorCuenta: Array<{ c: FilaCuenta; n: number; dias: number | null }> = []

  for (const c of asignadas) {
    const m = comunicacionesDe(barrido, c.cid)
    if (!m.medible || !m.valor) { noMedible++; continue }
    const v = m.valor

    if (v.ticketsReales.length) {
      conTickets++
      const viejo = v.ticketsReales.reduce<number | null>(
        (acc, t) => (t.dias !== null && (acc === null || t.dias > acc) ? t.dias : acc), null)
      ticketsPorCuenta.push({ c, n: v.ticketsReales.length, dias: viejo })
    }

    const k = kam.get(c.id) ?? null
    if (!k) {
      nuncaKam++
      /* EL CASO MAS FUERTE, y el que se me estaba cayendo al cubo mudo:
         la mesa NUNCA ha hablado con esta cuenta y Callpicker SI. */
      if (v.ultima) nuncaKamPeroHabla++
    }
    if (!v.ultima) { sinFecha++; continue }

    if (k && v.ultima > k) {
      const sep = dias(k, v.ultima)
      if (sep !== null) {
        contradice++
        separaciones.push(sep)
        top.push({ c, sep, kam: k, ult: v.ultima })
      }
    } else {
      soloRegistro++
    }
  }

  const p = (xs: number[], q: number) =>
    xs.length ? xs.slice().sort((a, b) => a - b)[Math.floor((xs.length - 1) * q)] : null

  const n = (x: number) => String(x).padStart(4)
  console.log('')
  console.log(`QUE VA A DECIR CADA FICHA  ·  ${asignadas.length} cuentas asignadas`)
  console.log('='.repeat(70))
  console.log(`  NO MEDIBLE (lo dice con palabras)        ${n(noMedible)}`)
  console.log(`  CONTRADICE a la alerta de silencio       ${n(contradice)}   <-- lo que previene`)
  console.log(`  tiene tickets ABIERTOS de trabajo real   ${n(conTickets)}   (el export de Zoho no los ve)`)
  console.log(`  registro sin contradiccion               ${n(soloRegistro)}`)
  console.log(`  medible pero la fuente no dio fecha      ${n(sinFecha)}`)
  console.log('')
  console.log(`  sin NINGUN contacto KAM registrado nunca ${n(nuncaKam)}`)
  console.log(`  ...y de esas, Callpicker SI les hablo    ${n(nuncaKamPeroHabla)}   <-- el caso mas fuerte`)
  console.log('')

  /* CIERRE: si esto no suma, alguna cuenta se esta contando dos veces o
     ninguna, y el porcentaje de arriba seria inventado. */
  const suma = noMedible + contradice + soloRegistro + sinFecha
  if (suma !== asignadas.length) {
    throw new Error(`NO CIERRA: ${noMedible}+${contradice}+${soloRegistro}+${sinFecha}`
      + ` = ${suma}, y las asignadas son ${asignadas.length}`)
  }

  if (separaciones.length) {
    console.log('  Dias que Callpicker hablo DESPUES de lo que la alerta cree:')
    console.log(`    min ${p(separaciones, 0)} · p25 ${p(separaciones, 0.25)}`
      + ` · mediana ${p(separaciones, 0.5)} · p75 ${p(separaciones, 0.75)}`
      + ` · MAX ${p(separaciones, 1)}`)
    console.log('')
    console.log('  Las 12 mayores separaciones:')
    top.sort((a, z) => z.sep - a.sep)
    for (const t of top.slice(0, 12)) {
      console.log(`    ${(t.c.asesor ?? '?').padEnd(8)} ${(t.c.consecutivo ?? '?').padEnd(5)}`
        + ` ${(t.c.empresa ?? '?').slice(0, 32).padEnd(32)}`
        + ` KAM ${t.kam} -> Callpicker ${t.ult}  (+${t.sep} d)`)
    }
  }

  if (ticketsPorCuenta.length) {
    console.log('')
    console.log('  Tickets abiertos mas viejos:')
    ticketsPorCuenta.sort((a, z) => (z.dias ?? -1) - (a.dias ?? -1))
    for (const t of ticketsPorCuenta.slice(0, 8)) {
      console.log(`    ${(t.c.consecutivo ?? '?').padEnd(5)}`
        + ` ${(t.c.empresa ?? '?').slice(0, 34).padEnd(34)}`
        + ` ${t.n} ticket(s), el mas viejo `
        + `${t.dias === null ? 'sin fecha' : t.dias + ' d'}`)
    }
  }
  console.log('')
}

main().catch(e => { console.error('FALLO:', e.message); process.exit(1) })
