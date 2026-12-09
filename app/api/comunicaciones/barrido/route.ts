/**
 * GET /api/comunicaciones/barrido
 * ===============================
 *
 * Sirve el corte de comunicaciones concentrado por cuenta. SÓLO LECTURA: no
 * escribe en ninguna tabla y no toca `cuentas.estado`.
 *
 * ── POR QUÉ UNA RUTA Y NO UN IMPORT ──────────────────────────────────────
 *
 * `lib/comunicaciones-barrido.ts` lee de disco con `node:fs`, así que no se
 * puede importar desde `app/comunicacion/page.tsx`, que es un componente de
 * cliente. El corte entra por aquí y la pantalla lo cruza con `/api/cuentas`,
 * que es de donde ya saca la cartera.
 *
 * ── EL CANDADO ────────────────────────────────────────────────────────────
 *
 * `LECTURA_LIBRE = true` en `lib/dueno.ts` por instrucción de dirección del
 * 15 oct 2026: la línea va entre LEER y ESCRIBIR, no entre carteras. Un asesor
 * puede consultar cualquier cuenta. Por eso esto no filtra por dueño — y lo
 * escribo aquí para que si algún día `LECTURA_LIBRE` pasa a `false`, esta ruta
 * aparezca en el barrido en vez de quedarse abierta en silencio.
 *
 * Esta ruta no sirve NINGÚN contenido de comunicación: ni cuerpo de correo, ni
 * transcripción, ni grabación. Sólo conteos, fechas, folios y asuntos. El
 * contenido se abre en su sistema con la sesión de quien mira.
 * Ver [[pwa-documentos-cliente]].
 */

import { NextResponse } from 'next/server'

import { cargarBarrido } from '@/lib/comunicaciones-barrido'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const b = cargarBarrido(process.cwd())

    const cuentas: unknown[] = []
    const noMedibles: unknown[] = []

    for (const [cid, m] of b.porCid) {
      if (!m.medible || !m.valor) {
        /* UN NO MEDIBLE VIAJA CON SU MOTIVO O NO VIAJA. Si la pantalla
           recibiera sólo el CID, pintaría un hueco, y un hueco se lee como
           cero. [[feedback-cero-sin-medicion]] */
        noMedibles.push({ cid, motivo: m.motivo })
        continue
      }
      const v = m.valor
      cuentas.push({
        cid: v.cid,
        tituloZoho: v.tituloZoho,
        total: v.total,
        techo: v.techo,
        ultima: v.ultima,
        diasDesdeUltima: v.diasDesdeUltima,
        cidsColapsados: v.cidsColapsados,
        tickets: v.tickets.map(t => ({
          folio: t.folio, estado: t.estado, abiertoEn: t.abiertoEn,
          asunto: t.asunto, clase: t.clase, dias: t.dias,
        })),
      })
    }

    return NextResponse.json({
      cortadoEn: b.cortadoEn,
      lectura: b.lectura,
      cuentas,
      noMedibles,
    })
  } catch (e) {
    /* NO se devuelve una lista vacía con 200. Una pantalla que recibe
       `{cuentas: []}` dice «ninguna cuenta tiene comunicaciones», que es
       exactamente la mentira que este módulo existe para no contar. */
    return NextResponse.json(
      {
        error: 'No se pudo leer el corte de comunicaciones',
        detalle: e instanceof Error ? e.message : String(e),
      },
      { status: 500 },
    )
  }
}
