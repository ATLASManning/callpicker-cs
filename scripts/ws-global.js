/**
 * `WebSocket` GLOBAL PARA LOS GUIONES QUE IMPORTAN `lib/supabase.ts`
 * ==================================================================
 *
 *     ts-node --project tsconfig.import.json \
 *       -r ./scripts/ws-global.js -r ./scripts/alias-ts.js guion.ts
 *
 * ── POR QUÉ HACE FALTA ────────────────────────────────────────────────────
 *
 * `createClient()` de supabase-js construye un `RealtimeClient` SIEMPRE, en el
 * constructor, aunque nadie se suscriba a nada. Ese cliente exige un
 * `WebSocket` y Node 20 no lo trae global —llegó en el 22—, así que
 * `lib/supabase.ts:18` revienta al importarse:
 *
 *     Error: Node.js 20 detected without native WebSocket support.
 *
 * Dentro de Next no pasa: su runtime ya lo provee. Pasa sólo fuera, y por eso
 * hasta ahora todo guion que consultaba la base en este repositorio estaba
 * escrito en Python contra la API REST. Esto abre la puerta a los de
 * TypeScript, que es lo que permite que una regla de negocio se escriba UNA
 * vez y la lean la pantalla y la consola.
 *
 * ── POR QUÉ NO SE TOCA `lib/supabase.ts` ──────────────────────────────────
 *
 * Porque ahí no está roto. El archivo corre en Vercel y en el dev server, los
 * dos con `WebSocket`. Meterle un `transport: ws` para que funcione un guion
 * de consola sería cargar la dependencia en el camino de producción para
 * resolver un problema que producción no tiene. El puente va donde está el
 * hueco: en el arranque del guion.
 *
 * Y no se activa si ya existe: en Node 22 este archivo no hace nada, así que
 * no puede tapar el WebSocket bueno con el del paquete.
 */
if (typeof globalThis.WebSocket === 'undefined') {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  globalThis.WebSocket = require('ws')
}

/* ── Y `.env.local`, QUE ES LA MITAD QUE DE VERDAD FALTABA ─────────────────
 *
 * `lib/supabase.ts:5` lee `process.env.NEXT_PUBLIC_SUPABASE_URL` y cae a
 * `'https://placeholder.supabase.co'` si no está. Next carga `.env.local`
 * solo; `ts-node` no. Así que sin esto el cliente se construye apuntando a un
 * host inventado y la consulta muere con un `TypeError: fetch failed` que no
 * dice nada de credenciales ni de entorno — parece un problema de red.
 *
 * Eso costó una corrida entera: la lectura de `cuentas` devolvía vacío, nada
 * coincidía por CID, y el guion rotuló las 221 cuentas medibles como «CID con
 * comunicaciones fuera de cartera». Una observación falsa sobre toda la
 * cartera, sin que fallara nada.
 *
 * El patrón es el de `supabase/import.ts:10`. Y FALLA RUIDOSO si el archivo no
 * está: quedarse con el placeholder en silencio es justo lo que pasó.
 */
const path = require('path')
const fs   = require('fs')

const ENV = path.join(__dirname, '..', '.env.local')
if (!fs.existsSync(ENV)) {
  throw new Error(
    'No existe .env.local, así que `lib/supabase.ts` se quedaría con ' +
    '`placeholder.supabase.co` y la consulta moriría con «fetch failed». ' +
    'Fallar aquí es preferible a leer de un host inventado.')
}
// eslint-disable-next-line @typescript-eslint/no-var-requires
require('dotenv').config({ path: ENV })

if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
  throw new Error(
    'Se cargó .env.local pero NEXT_PUBLIC_SUPABASE_URL sigue vacía. No se ' +
    'sigue: el cliente apuntaría al placeholder.')
}
