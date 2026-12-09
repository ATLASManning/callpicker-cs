/**
 * GET /api/comunicaciones/analisis
 * ================================
 *
 * Las observaciones del registro de comunicaciones, por cuenta. SÓLO LECTURA.
 *
 * Las siete reglas viven en `lib/comunicaciones-analisis.ts` y esta ruta no
 * decide ninguna: sólo sirve. La pantalla `/comunicacion/analisis` y el guión
 * de consola salen de la misma función, para que no puedan divergir.
 *
 * `LECTURA_LIBRE = true` en `lib/dueno.ts` (instrucción del 15 oct 2026): la
 * línea va entre LEER y ESCRIBIR, no entre carteras. Por eso esto no filtra
 * por dueño — escrito aquí para que si algún día pasa a `false`, esta ruta
 * aparezca en el barrido en vez de quedarse abierta en silencio.
 *
 * No sirve NINGÚN contenido de comunicación: ni cuerpo de correo, ni
 * transcripción, ni grabación. Conteos, fechas, folios y asuntos.
 */

import { NextResponse } from 'next/server'

import { analizaComunicaciones } from '@/lib/comunicaciones-analisis'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    return NextResponse.json(await analizaComunicaciones())
  } catch (e) {
    /* NO se devuelve una lista vacía con 200. Una pantalla que recibe
       `{observaciones: []}` dice «no hay nada que observar», que es
       exactamente lo contrario de lo que pasó. */
    return NextResponse.json(
      {
        error: 'No se pudo armar el análisis de comunicaciones',
        detalle: e instanceof Error ? e.message : String(e),
      },
      { status: 500 },
    )
  }
}
