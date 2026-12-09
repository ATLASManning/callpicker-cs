/**
 * LAS OBSERVACIONES DEL REGISTRO DE COMUNICACIONES, EN CONSOLA
 * ============================================================
 *
 *   npm run reanaliza:comunicaciones
 *
 * SUSTITUYE a `scripts/reanaliza-cuentas-comunicaciones.py`, que tenía las
 * siete reglas escritas por segunda vez. Dos implementaciones de la misma
 * regla dan cifras distintas en un mes y nadie sabe cuál creer — y la versión
 * en Python ya había llegado a conclusiones falsas por su cuenta: filtraba los
 * episodios por `estado = 'abierto'` cuando en la tabla es `'abierta'`, así
 * que corrió con CERO alertas sin fallar y daba todas las cuentas como «sin
 * alerta de riesgo».
 *
 * Aquí no hay ninguna regla: todas salen de `lib/comunicaciones-analisis.ts`,
 * que es también lo que sirve la pantalla. Si las dos salidas discrepan, es un
 * bug de presentación, no dos verdades.
 *
 * NO ESCRIBE NADA. Ni `cuentas.estado`, ni `alertas_episodios`, ni contactos.
 */

import {
  analizaComunicaciones, CLASE_TITULO, CLASE_REGLA,
  type ClaseObservacion, type Observacion,
} from '../lib/comunicaciones-analisis'

const dinero = (v: number | null) =>
  v === null ? 'sin importe medido' : `$${Math.round(v).toLocaleString('es-MX')}`

async function main() {
  const a = await analizaComunicaciones()

  console.log('\n' + '='.repeat(78))
  console.log('  OBSERVACIONES DEL REGISTRO DE COMUNICACIONES DE TODO CALLPICKER')
  console.log(`  corte del ${a.cortadoEn} · ${a.cuentasBarridas} cuentas barridas`
    + ` · se concluyó sobre ${a.cuentasConcluidas}`)
  console.log('='.repeat(78))

  const porClase = new Map<ClaseObservacion, Observacion[]>()
  for (const o of a.observaciones) {
    porClase.set(o.clase, [...(porClase.get(o.clase) ?? []), o])
  }

  /* El orden ya lo decidió la librería: lo que pide salir, luego lo roto,
     luego la ceguera. Aquí sólo se respeta. */
  const vistas: ClaseObservacion[] = []
  for (const o of a.observaciones) if (!vistas.includes(o.clase)) vistas.push(o.clase)

  for (const clase of vistas) {
    const filas = porClase.get(clase)!
    console.log(`\n  ${CLASE_TITULO[clase].toUpperCase()}  (${filas.length})`)
    console.log(`      REGLA: ${CLASE_REGLA[clase]}`)
    /* Suma SÓLO lo medido y declara lo que dejó fuera. Un total que trata un
       no-medido como cero miente hacia abajo. */
    const con = filas.filter(f => f.mrr !== null)
    if (con.length) {
      const s = con.reduce((t, f) => t + (f.mrr ?? 0), 0)
      const falta = filas.length - con.length
      console.log(`      MRR: $${Math.round(s).toLocaleString('es-MX')} en ${con.length} cuentas`
        + (falta ? ` · ${falta} más sin importe medido` : ''))
    }
    for (const o of filas) {
      console.log(`    ${(o.consecutivo ?? '?').padEnd(5)} ${(o.empresa).slice(0, 28).padEnd(28)}`
        + ` ${(o.asesor ?? '—').slice(0, 9).padEnd(9)} ${dinero(o.mrr).padStart(16)}`)
      console.log(`          ${o.comentario.replace(/\s+/g, ' ')}`)
      for (const t of o.tickets.slice(0, 4)) {
        console.log(`          · #${t.folio} ${t.estado}`
          + `${t.dias !== null ? `, ${t.dias} d` : ', sin fecha'}: «${t.asunto.slice(0, 54)}»`)
      }
      if (o.tickets.length > 4) {
        // SE DICE CUÁNTOS FALTAN. Un recorte callado se lee como el total.
        console.log(`          · y ${o.tickets.length - 4} tickets más`)
      }
    }
  }

  if (a.noMedibles.length) {
    console.log(`\n  NO MEDIBLE  (${a.noMedibles.length})`)
    console.log('      El conector contestó, pero no con una ficha. Esto NO es un cero,')
    console.log('      y por eso estas cuentas no entran a ninguna regla de arriba.')
    for (const n of a.noMedibles) {
      console.log(`    CID ${n.cid.padEnd(9)} ${(n.motivo ?? 'sin motivo').replace(/\s+/g, ' ').slice(0, 90)}`)
    }
  }

  /* ASSERT DE CIERRE: toda cuenta barrida está concluida o es no medible. */
  const suma = a.cuentasConcluidas + a.noMedibles.length
  if (suma !== a.cuentasBarridas) {
    console.log(`\n  *** LAS CUENTAS NO CIERRAN: ${a.cuentasConcluidas} + ${a.noMedibles.length}`
      + ` != ${a.cuentasBarridas} barridas ***`)
    process.exit(1)
  }

  const cuentas = new Set(a.observaciones.map(o => o.cuentaId ?? `cid:${o.cid}`))
  console.log('\n' + '='.repeat(78))
  console.log(`  cierre: ${a.cuentasConcluidas} concluidas + ${a.noMedibles.length} no medibles`
    + ` = ${a.cuentasBarridas} barridas  OK`)
  console.log(`  ${a.observaciones.length} observaciones en ${cuentas.size} cuentas`)
  console.log('  ESTE GUIÓN NO ESCRIBE NADA. Ni estado, ni alertas, ni contactos.')
  console.log('='.repeat(78) + '\n')
}

main().catch(e => { console.error(e); process.exit(1) })
