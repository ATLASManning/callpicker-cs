/**
 * ¿ENTRÓ `seguimientos.origen`, Y QUÉ CAMBIÓ AL ENTRAR?
 * ====================================================
 *
 * Dos trabajos, y el segundo es el que importa:
 *
 *   1. Decir si la columna existe. No «debería»: se le pregunta a la base.
 *   2. Medir el reloj de contacto POR LOS DOS CAMINOS —contando todo y
 *      contando sólo la mesa— y enseñar la diferencia cuenta por cuenta.
 *
 * Lo segundo es la prueba de que el cambio es seguro de desplegar ANTES de
 * correr la migración: mientras todo sea de la mesa, las dos lecturas tienen
 * que dar EXACTAMENTE lo mismo. Si difieren con la columna ausente, hay un
 * fallo en el camino de degradación y el tablero mentiría en producción.
 *
 * Y el día que haya filas de otra área, este mismo guion dice cuántas cuentas
 * cambiarían de respuesta — que es justo lo que no se puede descubrir mirando
 * una pantalla.
 *
 *   npm run mide:origen-seguimientos
 */

import { supabaseAdmin, traerPorPaginas } from '@/lib/supabase'
import {
  seguimientosTienenOrigen, llegoAlCliente, alcanzoAlCliente, esDeLaMesa,
  ETIQUETA_ORIGEN,
} from '@/lib/contacto-cuenta'

type Fila = {
  cuenta_id: string | null; fecha: string | null; tipo: string | null
  resultado: string | null; descripcion: string | null; origen?: string | null
}

async function main() {
  const tiene = await seguimientosTienenOrigen()
  console.log('')
  console.log('  LA COLUMNA `seguimientos.origen`')
  console.log('  ' + '─'.repeat(66))
  console.log(tiene
    ? '  EXISTE. La migración ya corrió.'
    : '  NO EXISTE todavía. Corre scripts/migracion-seguimientos-origen.sql\n'
      + '  en Supabase → SQL Editor. Hasta entonces todo se lee como `kam`,\n'
      + '  que para las filas de hoy es la verdad.')

  const cols = 'cuenta_id, fecha, tipo, resultado, descripcion'
    + (tiene ? ', origen' : '')
  const filas = await traerPorPaginas<Fila>((d, h) =>
    supabaseAdmin.from('seguimientos').select(cols).range(d, h).returns<Fila[]>())

  console.log('')
  console.log(`  ${filas.length} seguimientos leídos.`)

  /* ── El reparto por origen ──────────────────────────────────────────── */
  const porOrigen = new Map<string, number>()
  for (const f of filas) {
    const o = String(f.origen ?? '').trim().toLowerCase() || '(sin columna)'
    porOrigen.set(o, (porOrigen.get(o) ?? 0) + 1)
  }
  console.log('')
  console.log('  POR ORIGEN')
  for (const [o, n] of [...porOrigen].sort((a, b) => b[1] - a[1])) {
    const etiqueta = ETIQUETA_ORIGEN[o] ?? (o === '(sin columna)'
      ? 'la columna aún no existe — se lee como la mesa' : 'VALOR DESCONOCIDO')
    console.log(`    ${o.padEnd(14)} ${String(n).padStart(5)}   ${etiqueta}`)
  }

  /* ── Los dos relojes ────────────────────────────────────────────────── */
  const relojMesa = new Map<string, string>()
  const relojTodo = new Map<string, string>()
  const anota = (m: Map<string, string>, id: string, dia: string) => {
    const p = m.get(id)
    if (!p || dia > p) m.set(id, dia)
  }
  for (const f of filas) {
    const id = f.cuenta_id
    const dia = String(f.fecha ?? '').slice(0, 10)
    if (!id || !dia) continue
    if (llegoAlCliente(f)) anota(relojMesa, id, dia)
    if (alcanzoAlCliente(f)) anota(relojTodo, id, dia)
  }

  const ids = new Set([...relojMesa.keys(), ...relojTodo.keys()])
  const difieren: Array<[string, string, string]> = []
  for (const id of ids) {
    const m = relojMesa.get(id) ?? '(nunca)'
    const t = relojTodo.get(id) ?? '(nunca)'
    if (m !== t) difieren.push([id, m, t])
  }

  console.log('')
  console.log('  LOS DOS RELOJES')
  console.log('  ' + '─'.repeat(66))
  console.log(`    cuentas con contacto de LA MESA ....... ${relojMesa.size}`)
  console.log(`    cuentas con contacto de CUALQUIERA .... ${relojTodo.size}`)
  console.log(`    cuentas donde los dos DIFIEREN ........ ${difieren.length}`)

  for (const [id, m, t] of difieren.slice(0, 25)) {
    console.log(`      ${id.slice(0, 8)}  mesa ${m}   cualquiera ${t}`)
  }
  if (difieren.length > 25) console.log(`      … y ${difieren.length - 25} más`)

  /* ── EL CANDADO ─────────────────────────────────────────────────────── */
  console.log('')
  if (!tiene) {
    if (difieren.length) {
      console.log('  *** FALLO. La columna NO existe, así que todo tiene que leerse')
      console.log('      como de la mesa y los dos relojes TIENEN que coincidir.')
      console.log('      Que difieran significa que el camino de degradación está roto:')
      console.log('      desplegar esto cambiaría cifras en producción sin migración.')
      process.exit(1)
    }
    console.log('  OK — sin la columna, los dos relojes coinciden en las '
      + `${ids.size} cuentas.`)
    console.log('  Desplegar NO cambia ninguna cifra. La migración puede esperar.')
  } else {
    const noMesa = filas.filter(f => !esDeLaMesa(f)).length
    console.log(`  La columna existe. ${noMesa} seguimientos NO son de la mesa, y`)
    console.log(`  ${difieren.length} cuentas tienen una respuesta distinta según`)
    console.log('  qué reloj se mire. Ésas son las que el asesor cree atendidas.')
  }
  console.log('')
}

main().catch(e => { console.error(e); process.exit(1) })
