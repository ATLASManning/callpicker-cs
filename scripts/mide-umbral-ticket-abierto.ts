/**
 * EL UMBRAL Y LA SEVERIDAD SE MIDEN, NO SE ELIGEN
 * ===============================================
 *
 * Antes de escribir `if (dias > 30)` hay que saber a cuántas cuentas afecta y
 * cuánto MRR mueve. Un umbral elegido de memoria produce una alerta que
 * enciende media cartera —y entonces nadie la mira— o tres cuentas —y entonces
 * no existe. [[feedback-kpi-con-fuente]]
 *
 *   npm run mide:umbral-ticket
 */

import { supabaseAdmin, traerPaginasConFallo } from '@/lib/supabase'
import { barridoCacheado, comunicacionesDe } from '@/lib/comunicaciones-barrido'
/* El MRR sale del GRC a traves de `mapaFacturacion`, NO de `cuentas.facturacion`:
   esa columna da $0 en cuentas que el motor valora en miles. [[grc-fuente-zoho]] */
import { mapaFacturacion, importeDeCuenta } from '@/lib/facturacion-cuenta'

type Fila = {
  id: string; cid: string | null; consecutivo: string | null
  empresa: string | null; asesor: string | null; facturacion: number | null
}

async function main() {
  const b = barridoCacheado()
  const mapa = await mapaFacturacion()
  const q = await traerPaginasConFallo<Fila>((d, h) =>
    supabaseAdmin.from('cuentas')
      .select('id, cid, consecutivo, empresa, asesor, facturacion').range(d, h))
  if (q.fallo) throw new Error(`no se pudieron leer las cuentas: ${q.fallo}`)
  if (!q.filas.length) throw new Error('`cuentas` devolvió cero filas sin declarar error')

  const asignadas = q.filas.filter(c => (c.asesor ?? '').trim())

  /* Por cuenta: el ticket real ABIERTO más viejo. `null` de días NO vale 0:
     un folio sin fecha no es un folio de hoy. */
  const porCuenta: Array<{ c: Fila; dias: number; folio: string; asunto: string }> = []
  let sinFecha = 0
  for (const c of asignadas) {
    const m = comunicacionesDe(b, c.cid)
    if (!m.medible || !m.valor) continue
    let mejor: { dias: number; folio: string; asunto: string } | null = null
    for (const t of m.valor.ticketsReales) {
      if (t.dias === null) { sinFecha++; continue }
      if (!mejor || t.dias > mejor.dias) mejor = { dias: t.dias, folio: t.folio, asunto: t.asunto }
    }
    if (mejor) porCuenta.push({ c, ...mejor })
  }

  /* `origen: 'sin_dato'` NO es $0: es que no se midió. Devolver 0 ahí haría que
     el MRR en riesgo saliera bajo y el umbral pareciera inofensivo. */
  const mrr = (c: Fila): number | null => {
    const i = importeDeCuenta(c, mapa)
    return i.origen === 'sin_dato' ? null : i.mrr
  }

  console.log('')
  console.log(`Cuentas con al menos un ticket real abierto y fechado: ${porCuenta.length}`)
  console.log(`Folios abiertos SIN fecha (no cuentan como 0 días): ${sinFecha}`)
  console.log('')
  console.log('  umbral   cuentas   % de 227   MRR en riesgo      sin importe medido')
  console.log('  ' + '-'.repeat(68))
  for (const u of [0, 7, 15, 30, 45, 60, 90]) {
    const xs = porCuenta.filter(x => x.dias > u)
    let suma = 0, sinImporte = 0
    for (const x of xs) {
      const v = mrr(x.c)
      if (v === null) sinImporte++; else suma += v
    }
    console.log(`  > ${String(u).padStart(2)} d   ${String(xs.length).padStart(6)}`
      + `   ${(100 * xs.length / asignadas.length).toFixed(1).padStart(7)}%`
      + `   ${('$' + Math.round(suma).toLocaleString('en-US')).padStart(14)}`
      + `   ${String(sinImporte).padStart(8)}`)
  }

  console.log('')
  console.log('  Las 12 mas viejas:')
  porCuenta.sort((a, z) => z.dias - a.dias)
  for (const x of porCuenta.slice(0, 12)) {
    const v = mrr(x.c)
    console.log(`    ${String(x.dias).padStart(3)} d  ${(x.c.consecutivo ?? '?').padEnd(5)}`
      + ` ${(x.c.empresa ?? '?').slice(0, 30).padEnd(30)}`
      + ` ${(v === null ? 'sin importe medido' : '$' + Math.round(v).toLocaleString('en-US')).padStart(18)}`
      + `  #${x.folio} «${x.asunto.slice(0, 44)}»`)
  }
  console.log('')
}

main().catch(e => { console.error('FALLO:', e.message); process.exit(1) })
