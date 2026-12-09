/**
 * CONCENTRADOR POR CUENTA — el registro de comunicaciones de TODO Callpicker
 * ==========================================================================
 *
 * Lee la forma del dato de `lib/comunicaciones-tipos.ts`. Esto NO es una
 * fuente nueva: es el barrido manual del conector `com-contexto`, guardado en
 * `data/barrido-comunicaciones-2026-12-09*.json`, puesto en una sola forma
 * para que las pantallas y el contexto de Atlas lo consuman por cuenta.
 *
 * ── LO QUE ESTE DATO ES, Y NO ES ──────────────────────────────────────────
 *
 * ES el registro de lo que el cliente habló con **Callpicker**, no con SAC.
 * Soporte, Ventas, Facturación y Provisión están ahí dentro. Esa distinción
 * NO es un detalle: la alerta de silencio mide nuestros `seguimientos`, que
 * son de la mesa KAM, así que una cuenta puede llevar 90 días «en silencio»
 * y haber hablado ayer con Soporte. Las dos cosas son verdad a la vez y las
 * dos se publican. Lo que NO se hace es tapar una con la otra.
 *
 * NO ES un flujo vivo. Es un CORTE con fecha, leído a mano con la sesión de
 * Google de Callpicker el 9 dic 2026, porque el conector responde HTTP 200
 * con la pantalla de login a cualquier petición sin sesión. Por eso cada
 * lectura trae `cortadoEn` y toda pantalla que la use está obligada a
 * enseñarlo. Un número sin fecha que nadie sabe de cuándo es acaba siendo
 * peor que no tenerlo: es la misma enfermedad de la puerta DATA de Dormidas
 * y de `GRC_BASE_MRR`, que se quedan viejos sin que nada falle.
 * Ver [[conector-comunicaciones]] y [[feedback-fuentes-semanales-snapshot]].
 *
 * Cuando exista `salida=json` + `CONECTOR_COMUNICACIONES_TOKEN`, esta misma
 * forma se llena desde el conector y `cortadoEn` pasa a ser la hora de la
 * consulta. Las pantallas no cambian.
 *
 * ── TRES ESTADOS, NO DOS ──────────────────────────────────────────────────
 *
 * Seis de las 227 cuentas NO son cero y no son dato:
 *   cinco CIDs que el conector dice no conocer, y uno (TATSA, 186042) al que
 *   le sirve la pantalla de login mientras sus vecinas responden ficha.
 * Salen como `medible: false` con motivo escrito. Un cero fabricado aquí
 * diría «este cliente no habla con nosotros» sobre una cuenta que factura.
 * Ver [[feedback-cero-sin-medicion]].
 *
 * ── EL TECHO NO ES UN TOTAL ───────────────────────────────────────────────
 *
 * El rótulo tiene dos formas y sólo una es un total:
 *   «Comunicaciones (21)»                  → 21, el total.
 *   «Comunicaciones (60, las más recientes)» → 60 es un TOPE.
 * GTC trae techo. Promediar o sumar sobre un tope miente hacia abajo, así que
 * `techo: true` viaja con el número y las pantallas lo rotulan.
 */

/* Sin `node:fs` ni `node:path` a propósito: los lotes entran por `import`
   —ver LOTES, más abajo— y así este módulo no depende del sistema de
   archivos del servidor que lo ejecute. */

import type { Cid, Medicion } from './comunicaciones-tipos'

/* ── La forma que publica este módulo ─────────────────────────────────────── */

/**
 * Por qué un ticket abierto no cuenta como trabajo pendiente.
 *
 * Las cinco clases salieron de barrer las 227 cuentas, no de imaginarlas, y
 * las dos últimas aparecieron SÓLO al pasar de 73 a 227: un filtro cerrado
 * con la primera muestra las habría dejado entrar.
 */
export type ClaseTicket =
  /** Trabajo real: soporte, venta, ajuste, baja, integración. */
  | 'real'
  /** «Nuevo contacto Callpicker 5550140326» — un número que llamó. */
  | 'aviso-contacto'
  /** «Automatic reply:» / «Respuesta automática:» — fuera-de-oficina. */
  | 'respuesta-automatica'
  /** «[Service Desk #…]» / «[#50266] Transcripción» — otro sistema. */
  | 'notificacion-sistema'
  /** «Tienes un Buzón de Voz de 8186026440» — aviso de buzón. */
  | 'aviso-buzon'
  /**
   * «<cuenta> [CID]: Canceled, Tags: SIP, API Llamadas» — volcado del sistema
   * de provisión. Dice literalmente «Canceled» y eso es justo lo que lo hace
   * peligroso: contarlo como riesgo de baja inventa cancelaciones.
   */
  | 'volcado-provision'
  /**
   * El relevo de KAM del 8 y 9 dic 2026. NO es ruido —es trabajo real— pero
   * son 28 tickets abiertos en masa el mismo día, y medir su edad junto con
   * los de servicio hunde la mediana de la que cuelga el umbral.
   */
  | 'relevo-kam'

export interface TicketAbierto {
  folio: string
  estado: string
  abiertoEn: string | null
  asunto: string
  clase: ClaseTicket
  /** Días desde que se abrió hasta el corte. `null` si la fuente no dio fecha:
   *  una fecha vacía NO vale cero días. */
  dias: number | null
}

export interface ComunicacionesCuenta {
  cid: Cid
  /** El nombre del registro en Zoho, que NO siempre es nuestra cuenta: el CID
   *  74943 se titula «Extmet» y contiene «Polak Grupo». Es la empresa matriz,
   *  no un error de lectura. */
  tituloZoho: string | null
  /** Cuántas comunicaciones ve el conector. Ver nota del techo. */
  total: number
  techo: boolean
  /** Fecha de la última comunicación de CUALQUIER área de Callpicker. */
  ultima: string | null
  diasDesdeUltima: number | null
  tickets: TicketAbierto[]
  /** Sólo los de clase `real`. Es lo que una mesa puede trabajar. */
  ticketsReales: TicketAbierto[]
  /**
   * Cuántas comunicaciones por canal —«Correo», «WhatsApp», «Llamada»…—.
   *
   * VA COMO `Medicion` Y NO COMO OBJETO A SECAS porque sólo se capturó en el
   * PRIMER lote: 17 cuentas de 221. Si viajara como `{}` cuando falta, la
   * ficha pintaría «0 llamadas» en 204 cuentas y eso diría que el cliente no
   * llama, cuando lo que pasa es que ese día no se anotó el desglose.
   * [[feedback-cero-sin-medicion]]
   */
  porCanal: Medicion<Record<string, number>>
  /** Lo mismo por mes («2026-11»: 2). Misma cobertura y mismo motivo. */
  porMes: Medicion<Record<string, number>>
  /**
   * CIDs distintos que el conector resuelve a ESTA MISMA ficha. Tres devuelven
   * «Zebra Digital Marketing» con los mismos cinco tickets, y tres devuelven
   * «Bliss crédito libre». Quien sume tickets sin mirar esto cuenta el mismo
   * folio tres veces.
   */
  cidsColapsados: Cid[]
}

export interface BarridoComunicaciones {
  /** La fecha del corte. Obligatoria en pantalla. */
  cortadoEn: string
  /** Cómo se leyó, para que nadie lo confunda con un flujo vivo. */
  lectura: 'manual-con-sesion' | 'conector-json'
  porCid: Map<Cid, Medicion<ComunicacionesCuenta>>
}

/* ── Clasificación ────────────────────────────────────────────────────────── */

const RUIDO: ReadonlyArray<[RegExp, ClaseTicket]> = [
  [/^nuevo contacto callpicker/i, 'aviso-contacto'],
  [/^(automatic reply|respuesta autom)/i, 'respuesta-automatica'],
  [/^(\[service desk|\[#\d+\]\s*transcripci)/i, 'notificacion-sistema'],
  [/^tienes un buz/i, 'aviso-buzon'],
  [/\]:\s*canceled,\s*tags/i, 'volcado-provision'],
  [/(nuevo kam|contacto kam|kam callpicker|contacto callpicker kam)/i, 'relevo-kam'],
]

/**
 * El orden importa y el primero que casa gana. `RUIDO` se recorre antes que
 * nada porque «Respuesta automática: 1 Missed call on Previsión Legal» es
 * ruido aunque mencione una llamada perdida.
 *
 * NO hay regla para «el asunto es sólo un nombre de persona». El primer
 * intento fue una regex de palabras capitalizadas y se llevó «Nuevas
 * Extensiones», «Cotización Extenciones» y «Soporte Línea» al cubo de no
 * clasificable: una venta de extensiones fuera del conteo sin que nada
 * fallara. Esos se quedan en `real`, donde cuentan, y se señalan en pantalla
 * para que alguien los lea. Ver [[feedback-verificar-antes-asegurar]].
 */
export function clasificaTicket(asunto: string): ClaseTicket {
  const a = (asunto ?? '').trim()
  for (const [rx, clase] of RUIDO) if (rx.test(a)) return clase
  return 'real'
}

/* ── Lectura ──────────────────────────────────────────────────────────────── */

/**
 * LOS TRES LOTES, POR `import` Y NO POR `fs`.
 *
 * El primer intento los leía con `fs.readFileSync(path.join(raiz, 'data', …))`
 * y **saltaba en silencio el lote que no encontrara**. En local los tres
 * estaban; en Vercel NINGUNO, porque el rastreo de archivos no mete un
 * `data/*.json` que sólo se nombra dentro de una plantilla de ruta. Resultado
 * medido en producción: las 227 fichas publicaron «NO BARRIDA», que es una
 * lectura fallida disfrazada de dato — exactamente la frase que este módulo
 * existe para evitar.
 *
 * Con `import` el archivo entra en el grafo de módulos: si falta, **no
 * compila**. Un fallo en build es infinitamente mejor que un cero en
 * pantalla. Pesan 54 KB entre los tres y hay precedente en el repositorio
 * (`lib/planes-pago.ts`, `app/api/contratos/route.ts`).
 * [[feedback-verificar-antes-asegurar]] [[feedback-cero-sin-medicion]]
 */
import lote1 from '@/data/barrido-comunicaciones-2026-12-09.json'
import lote2 from '@/data/barrido-comunicaciones-2026-12-09-lote2.json'
import lote3 from '@/data/barrido-comunicaciones-2026-12-09-lote3.json'

const LOTES: ReadonlyArray<{ nombre: string; datos: { cuentas?: unknown[] } }> = [
  { nombre: 'barrido-comunicaciones-2026-12-09.json', datos: lote1 },
  { nombre: 'barrido-comunicaciones-2026-12-09-lote2.json', datos: lote2 },
  { nombre: 'barrido-comunicaciones-2026-12-09-lote3.json', datos: lote3 },
]

const CORTE = '2026-12-09'

function dias(desde: string | null | undefined, hasta: string): number | null {
  if (!desde) return null
  const a = Date.parse(`${desde}T00:00:00Z`)
  const b = Date.parse(`${hasta}T00:00:00Z`)
  if (Number.isNaN(a) || Number.isNaN(b)) return null
  return Math.round((b - a) / 86_400_000)
}

type FilaLote = {
  cid: string
  n?: number | null
  techo?: boolean | null
  ultima?: string | null
  titulo_zoho?: string | null
  abiertos?: Array<[string, string, string, string]> | null
  tipos?: Record<string, number> | null
  meses?: Record<string, number> | null
  nd?: boolean
  login?: boolean
  nota?: string
}

/** El desglose sólo se anotó en el primer lote. Donde falta se dice por qué. */
const SIN_DESGLOSE =
  'El desglose no se capturó para esta cuenta: en el barrido del 9 dic 2026 '
  + 'sólo se anotó en el primer lote, 17 de 221 cuentas. No es que no haya '
  + 'comunicaciones de esos canales: es que ese día no se desglosó.'

/**
 * Carga el corte desde `data/`, que es parte del repositorio: este dato ya
 * está committeado y no sale de `public/` — nada con información de cliente
 * se sirve estáticamente. Ver [[pwa-documentos-cliente]].
 *
 * `raiz` se conserva por compatibilidad con los guiones que la pasaban; ya no
 * se usa, porque los lotes entran por `import`.
 */
export function cargarBarrido(_raiz?: string): BarridoComunicaciones {
  const porCid = new Map<Cid, Medicion<ComunicacionesCuenta>>()
  const filas: FilaLote[] = []

  const vacios: string[] = []
  for (const { nombre, datos } of LOTES) {
    const cuentas = (datos?.cuentas ?? []) as FilaLote[]
    if (!cuentas.length) vacios.push(nombre)
    for (const f of cuentas) filas.push(f)
  }

  /* UN LOTE VACÍO NO SE SALTA EN SILENCIO. Si el corte llega mermado, cada
     ficha que consulte un CID ausente va a publicar «NO BARRIDA», y eso se
     lee como un hecho sobre el cliente cuando es un fallo nuestro. Reventar
     aquí es lo correcto: la ficha ya envuelve esta llamada en try/catch y
     pinta el motivo en vez de un dato falso. */
  if (vacios.length) {
    throw new Error(
      `el corte de comunicaciones llegó incompleto: ${vacios.join(', ')} `
      + `sin filas. No se publica un barrido parcial: cada CID ausente se `
      + `leería como «esta cuenta no habla con Callpicker», que es lo `
      + `contrario de lo que pasa.`,
    )
  }

  /* Los CIDs que el conector colapsa se detectan MIDIENDO, no a mano: misma
     ficha = mismo título de Zoho y mismo conjunto de folios. */
  const porTitulo = new Map<string, Cid[]>()
  for (const f of filas) {
    const t = (f.titulo_zoho ?? '').trim()
    if (!t) continue
    porTitulo.set(t, [...(porTitulo.get(t) ?? []), f.cid])
  }

  for (const f of filas) {
    const cid = String(f.cid)

    /* Tres estados, no dos. Un CID que el conector no conoce, o al que le
       sirve el login, NO es un cero. */
    if (f.nd) {
      porCid.set(cid, {
        medible: false,
        motivo: 'El conector contestó y dijo que no conoce este CID. Eso no es '
          + 'que el cliente no hable con nosotros: es que no sabemos preguntarle.',
        valor: null,
      })
      continue
    }
    if (f.login || f.n === null || f.n === undefined) {
      porCid.set(cid, {
        medible: false,
        motivo: f.nota
          ?? 'El conector sirvió la pantalla de login para este CID. No se pudo leer.',
        valor: null,
      })
      continue
    }

    const tickets: TicketAbierto[] = (f.abiertos ?? []).map(([folio, estado, abierto, asunto]) => ({
      folio: String(folio),
      estado: String(estado),
      abiertoEn: abierto || null,
      asunto: String(asunto ?? ''),
      clase: clasificaTicket(String(asunto ?? '')),
      dias: dias(abierto || null, CORTE),
    }))

    const colapsados = (porTitulo.get((f.titulo_zoho ?? '').trim()) ?? [])
      .filter(x => x !== cid)

    porCid.set(cid, {
      medible: true,
      motivo: null,
      valor: {
        cid,
        tituloZoho: f.titulo_zoho ?? null,
        total: f.n,
        techo: Boolean(f.techo),
        ultima: f.ultima ?? null,
        diasDesdeUltima: dias(f.ultima ?? null, CORTE),
        tickets,
        ticketsReales: tickets.filter(t => t.clase === 'real'),
        porCanal: f.tipos && Object.keys(f.tipos).length
          ? { medible: true, motivo: null, valor: f.tipos }
          : { medible: false, motivo: SIN_DESGLOSE, valor: null },
        porMes: f.meses && Object.keys(f.meses).length
          ? { medible: true, motivo: null, valor: f.meses }
          : { medible: false, motivo: SIN_DESGLOSE, valor: null },
        cidsColapsados: colapsados,
      },
    })
  }

  return { cortadoEn: CORTE, lectura: 'manual-con-sesion', porCid }
}

/**
 * Lo que una cuenta tiene que leer. Devuelve SIEMPRE una `Medicion`: una
 * cuenta que no se barrió es `medible: false` con motivo, nunca un cero.
 */
export function comunicacionesDe(
  barrido: BarridoComunicaciones,
  cid: string | null | undefined,
): Medicion<ComunicacionesCuenta> {
  if (!cid) {
    return {
      medible: false,
      motivo: 'Esta cuenta no tiene CID, así que no hay forma de consultarla en '
        + 'el registro. Eso no significa que no tenga comunicaciones.',
      valor: null,
    }
  }
  return barrido.porCid.get(String(cid)) ?? {
    medible: false,
    motivo: `Esta cuenta no entró en el corte del ${CORTE}. No es cero: es NO BARRIDA.`,
    valor: null,
  }
}

/**
 * El corte, leído UNA vez por proceso. Son tres archivos del repositorio que
 * no cambian en caliente, así que releerlos en cada cuenta de un dossier de
 * 227 sería leer disco 227 veces para el mismo dato.
 */
let _cache: BarridoComunicaciones | null = null
export function barridoCacheado(raiz = process.cwd()): BarridoComunicaciones {
  if (!_cache) _cache = cargarBarrido(raiz)
  return _cache
}

/**
 * LA FRASE QUE VE ATLAS, para UNA cuenta.
 *
 * Vive aquí y no en `lib/atlas-context.ts` por dos razones. La primera es que
 * así se puede probar sin montar el contexto entero. La segunda es la que
 * importa: **recortar lo que ve un modelo en silencio cambia una fuga por una
 * mentira**. Si la prosa se arma a pedazos en la plantilla del dossier, el día
 * que alguien le meta un `slice` para que quepa, Atlas va a leer «tickets
 * abiertos: 3 —» y completar la frase él. Aquí se arma entera, se le pone
 * límite explícito, y se DICE cuántos se dejaron fuera.
 * Ver [[feedback-contexto-ia-sin-huecos]].
 *
 * Las tres cosas que la frase tiene que dejar cerradas:
 *
 *   · LO QUE SÍ SABE — conteo, fecha de la última, y los tickets abiertos
 *     reales con folio, estado, edad y asunto. Con la FECHA DEL CORTE pegada,
 *     porque un dato sin fecha lo trata como si fuera de hoy.
 *   · LO QUE SIGUE SIN SABER — el CONTENIDO: qué se dijo en una llamada, el
 *     cuerpo de un correo, la conversación de WhatsApp. El conector enseña el
 *     análisis de cada llamada en su pantalla, pero eso no entra en el corte.
 *   · LO QUE NO ES CERO — las seis cuentas que el conector no supo leer.
 */
export function fraseParaAtlas(
  m: Medicion<ComunicacionesCuenta>,
  liga: string | null,
  corte: string,
  maxTickets = 8,
): string {
  if (!m.medible || !m.valor) {
    return `${liga ? `${liga}\n    ` : ''}NO MEDIBLE en el corte del ${corte}: `
      + `${m.motivo ?? 'sin motivo registrado'}\n`
      + `    Eso NO es un cero y NO es «no habla con nosotros». Es que no se pudo leer. `
      + `PROHIBIDO responder que esta cuenta no tiene comunicaciones.`
  }

  const v = m.valor
  const reales = v.ticketsReales
  const ruido = v.tickets.length - reales.length
  const muestra = [...reales].sort((a, b) => (b.dias ?? -1) - (a.dias ?? -1))
  const enseña = muestra.slice(0, maxTickets)
  const fuera = muestra.length - enseña.length

  const lineas: string[] = []
  if (liga) lineas.push(liga)

  lineas.push(
    `CORTE DEL ${corte} (lectura manual con sesión; no es un flujo vivo). `
    + `${v.techo
        ? `El conector rotuló «las más recientes», así que ${v.total} es un TOPE, no un total`
        : `${v.total} comunicaciones en total`}`
    + `, de TODO Callpicker —Soporte, Ventas, Facturación, Provisión—, no sólo de SAC.`)

  lineas.push(v.ultima
    ? `Última comunicación de CUALQUIER área: ${v.ultima}`
      + `${v.diasDesdeUltima !== null ? ` (hace ${v.diasDesdeUltima} días al corte)` : ''}.`
      + ` OJO: esto NO contradice una alerta de silencio, que mide los seguimientos de la`
      + ` mesa KAM. Las dos pueden ser verdad: habló con Soporte y el asesor no la tocó.`
    : `La fuente no declaró fecha de última comunicación. No es que no haya: no se leyó.`)

  if (reales.length === 0) {
    lineas.push(`Tickets abiertos de trabajo real al corte: NINGUNO.`
      + `${ruido ? ` (${ruido} avisos del sistema separados: buzones, respuestas automáticas, volcados de provisión.)` : ''}`)
  } else {
    lineas.push(`Tickets ABIERTOS de trabajo real al corte: ${reales.length}`
      + `${ruido ? ` (+${ruido} avisos del sistema, separados a propósito: buzones de voz, respuestas automáticas y volcados de provisión que dicen «Canceled» sin ser una cancelación)` : ''}:`)
    for (const t of enseña) {
      lineas.push(`  · #${t.folio} ${t.estado}`
        + `${t.dias !== null ? `, ${t.dias} días abierto` : ', sin fecha de apertura'}`
        + `: «${t.asunto}»`)
    }
    if (fuera > 0) {
      // SE DICE CUÁNTOS FALTAN. Un recorte callado es lo que el modelo rellena.
      lineas.push(`  · y ${fuera} más que NO caben aquí —son ${reales.length} en total—. `
        + `Si la pregunta es de tickets, di que hay ${reales.length} y manda a la liga.`)
    }
  }

  if (v.cidsColapsados.length) {
    lineas.push(`OJO: el conector resuelve ${v.cidsColapsados.length + 1} CIDs distintos `
      + `(${[v.cid, ...v.cidsColapsados].join(', ')}) a la MISMA ficha de Zoho `
      + `«${v.tituloZoho ?? '?'}». Esos tickets son los mismos, no se suman.`)
  }

  lineas.push(`LO QUE NO SABES: el CONTENIDO. Qué se dijo en una llamada, el cuerpo de un `
    + `correo, la conversación de WhatsApp. Eso NO está en el corte —se abre en la liga, con `
    + `la sesión de Google de Callpicker de quien pregunta—. Tampoco sabes nada posterior al `
    + `${corte}. No lo resumas, no lo cites, no lo caracterices.`)

  return lineas.join('\n    ')
}

/**
 * Los folios únicos de un conjunto de cuentas. Deduplica porque tres CIDs
 * pueden traer la misma ficha: sin esto, Zebra Digital Marketing aporta
 * quince tickets donde hay cinco.
 */
export function foliosUnicos(
  cuentas: Iterable<ComunicacionesCuenta>,
  clase: ClaseTicket | 'todas' = 'todas',
): TicketAbierto[] {
  const vistos = new Set<string>()
  const out: TicketAbierto[] = []
  for (const c of cuentas) {
    for (const t of c.tickets) {
      if (clase !== 'todas' && t.clase !== clase) continue
      if (vistos.has(t.folio)) continue
      vistos.add(t.folio)
      out.push(t)
    }
  }
  return out.sort((a, b) => (b.dias ?? -1) - (a.dias ?? -1))
}
