/**
 * ANÁLISIS DEL REGISTRO DE COMUNICACIONES — las observaciones por cuenta
 * ======================================================================
 *
 * FUENTE ÚNICA de las siete observaciones. La pantalla
 * `/comunicacion/analisis` y el guión `scripts/reanaliza-cuentas-...` salen
 * los dos de aquí, y eso NO es comodidad: dos implementaciones de las mismas
 * siete reglas dan cifras distintas en un mes y nadie sabe cuál creer. Es la
 * trampa de las «paletas gemelas» con otra cara.
 * Ver [[atlas-dashboard-contrast-architecture]], 6ª ronda.
 *
 * ── QUÉ ES ESTO Y QUÉ NO ──────────────────────────────────────────────────
 *
 * El registro del conector es la comunicación de **TODO Callpicker** con el
 * cliente —Soporte, Ventas, Facturación, Provisión—, no la de SAC. Al cruzarlo
 * con lo que el tablero concluye hoy, en 118 de las 227 cuentas la conclusión
 * deja de sostenerse. Esas son las observaciones.
 *
 * NO TOCA EL REPORTE DE TICKETS. `lib/tickets-data.json` y su carga semanal se
 * quedan como están: son una fuente institucional con su propio ciclo, y el
 * hecho de que sólo exporte cerrados es una propiedad de ESA fuente, no un
 * defecto que este módulo venga a arreglar. Instrucción del 9 dic 2026: lo que
 * se encuentre va en un submódulo con sus comentarios, no en un reporte ajeno.
 *
 * NO ESCRIBE NADA. Ni `cuentas.estado`, ni `alertas_episodios`, ni contactos.
 * Una comunicación abre un INDICIO; una baja necesita autorización y se
 * consuma pasando a Dormida con `CHURN_CONFIRMADO_DIRECCION` diciendo por qué.
 * Un expediente que escribe «baja confirmada» documenta un riesgo, no consuma
 * una baja. [[polak-grupo-no-es-churn]] [[churn-confirmado-direccion]]
 */

import { supabaseAdmin, traerPaginasConFallo } from './supabase'
import {
  barridoCacheado, type ComunicacionesCuenta, type TicketAbierto,
} from './comunicaciones-barrido'

/* ── Las siete observaciones ──────────────────────────────────────────────── */

export type ClaseObservacion =
  /** Ninguna luz verde se sostiene con una petición de baja viva. */
  | 'verde-con-baja'
  /** Pasar a Dormida es nuestra forma de dar de baja. */
  | 'dormida-que-habla'
  /** La alerta sigue siendo verdad; lo falso es «no habla con nosotros». */
  | 'silencio-que-no-era'
  /** `sin_contactos` deja de ser «no sabemos quién es». */
  | 'contactos-sin-capturar'
  /** El caso ALTERNET: pidió la baja y nada lo registró. */
  | 'baja-sin-episodio'
  /** No es una incidencia: es la razón por la que un cliente se va. */
  | 'defecto-de-producto'
  /** O falta en cartera, o el CID está mal puesto. */
  | 'fuera-de-cartera'

export interface Observacion {
  clase: ClaseObservacion
  cuentaId: string | null
  consecutivo: string | null
  empresa: string
  asesor: string | null
  cid: string
  /** `null` cuando el motor nunca midió importe para esta cuenta. NO es cero. */
  mrr: number | null
  /** El comentario, escrito con palabras. Es el contenido del submódulo. */
  comentario: string
  /** Los tickets que sostienen la observación, cuando los hay. */
  tickets: TicketAbierto[]
}

export interface AnalisisComunicaciones {
  cortadoEn: string
  observaciones: Observacion[]
  /** Cuentas barridas que NO entraron a ninguna regla porque no se pudieron leer. */
  noMedibles: { cid: string; motivo: string | null }[]
  /** Para que la pantalla pueda decir sobre cuántas cuentas se concluyó. */
  cuentasBarridas: number
  cuentasConcluidas: number
}

/* ── Los patrones ─────────────────────────────────────────────────────────── */

/**
 * LO QUE EL CLIENTE ESTÁ PIDIENDO, no lo que nosotros opinamos de él.
 *
 * `ajuste de plan` y `cambio de plan` entran a propósito: un downgrade es una
 * pérdida de MRR que el tablero no ve venir, y el cliente lo pide con esas
 * palabras antes de pedir la baja entera. [[brecha-plan-consumo]]
 */
const BAJA = /(cancelaci[oó]n|cancelar|baja (del|de) (servicio|l[ií]nea)|baja de l[ií]neas|solicitud de baja|dar de baja|ajuste de plan|cambio de plan|downgrade|reducci[oó]n de (plan|l[ií]neas|extensiones))/i

/**
 * UNA FALLA DEL PRODUCTO, descrita por el cliente.
 *
 * El primer corte de esto exigía más de 15 días y devolvía UN caso. Cuatro
 * defectos se habían abierto el 1 de diciembre —llamadas que no suenan,
 * cruzadas, agente IA que no responde, intermitencias— y el umbral los
 * escondía. Un defecto recién reportado no es menos grave: es más fácil de
 * arreglar. Salen todos con su edad y que el lector decida.
 */
const DEFECTO = /(llamadas? (perdidas?|cruzadas?|que no (sonaron|suena))|no (suena|repica|entra)|problemas? con|intermitencia|no funciona|falla|no responde|no (se )?escucha|audio|no recibe|no llegan|error|ca[ií]da|no ofreci[oó]|no transfiere|se corta)/i

/* ── La consulta ──────────────────────────────────────────────────────────── */

interface FilaCuenta {
  id: string
  cid: string | null
  consecutivo: string | null
  empresa: string | null
  asesor: string | null
  estado: string | null
  contactos_json: unknown
}

interface FilaEpisodio {
  cuenta_id: string
  tipo: string | null
  familia: string | null
  estado: string | null
  condicion_desde: string | null
  mrr_actual: number | null
}

function dias(desde: string | null, hasta: string): number | null {
  if (!desde) return null
  const a = Date.parse(`${desde}T00:00:00Z`)
  const b = Date.parse(`${hasta}T00:00:00Z`)
  if (Number.isNaN(a) || Number.isNaN(b)) return null
  return Math.round((b - a) / 86_400_000)
}

export async function analizaComunicaciones(): Promise<AnalisisComunicaciones> {
  const b = barridoCacheado()
  const CORTE = b.cortadoEn

  /* `traerPaginasConFallo` Y NO `traerPorPaginas`, y la diferencia ya se cobró
     una corrida entera.
     `lib/supabase.ts:686` lo dice textual: «usar ésta es aceptar que un fallo
     se verá como una tabla vacía». Con `traerPorPaginas` la consulta devolvió
     CERO cuentas, ninguna coincidió por CID, y las 221 cuentas medibles
     salieron rotuladas «CID con comunicaciones fuera de cartera» — una
     observación falsa, con aplomo, sobre toda la cartera. Aquí hay una
     respuesta HTTP donde cabe el motivo, así que el motivo se levanta.
     [[feedback-cero-sin-medicion]] */
  const qc = await traerPaginasConFallo<FilaCuenta>((d, h) =>
    supabaseAdmin.from('cuentas')
      .select('id, cid, consecutivo, empresa, asesor, estado, contactos_json')
      .range(d, h))
  if (qc.fallo) throw new Error(`no se pudieron leer las cuentas: ${qc.fallo}`)
  const cuentas = qc.filas
  /* Y un vacío sin fallo TAMBIÉN es un fallo aquí. La tabla de cuentas no
     puede estar vacía: si lo está, el cruce entero deja de significar nada y
     la pantalla pintaría 227 cuentas «fuera de cartera». */
  if (!cuentas.length) {
    throw new Error('la tabla de cuentas devolvió cero filas sin declarar error: '
      + 'el cruce por CID no significa nada así, y publicarlo diría que toda la '
      + 'cartera está fuera de cartera')
  }

  /* OJO CON TRES COSAS, Y LAS TRES ESTUVIERON MAL EN LA PRIMERA VERSIÓN:
   *
   * 1. `estado` es 'abierta', NO 'abierto'. El filtro con 'abierto' no casaba
   *    con nada y el cruce corrió con CERO alertas sin fallar: todas las
   *    cuentas parecían «sin alerta de riesgo». Un filtro que no casa es
   *    indistinguible de una ausencia real. Lo delató la contradicción
   *    interna —la clase de silencio daba 0 cuando otro cruce daba 55—, no un
   *    error. [[feedback-cero-sin-medicion]] [[feedback-auditorias-verificar]]
   *
   * 2. La alerta concreta vive en `tipo` ('silencio_60', 'sin_contactos'), no
   *    en `condicion`, que es el grupo del motor ('contacto', 'radar'). Y lo
   *    que la hace de riesgo es `familia = 'riesgo'`.
   *
   * 3. `cuentas.facturacion` NO es el MRR. Medido: a Not Just le da $0
   *    mientras el motor dice $5,628. El importe sale de `mrr_actual`, que el
   *    motor resuelve con `importeDeCuenta()` sobre el GRC. [[grc-fuente-zoho]]
   */
  const qe = await traerPaginasConFallo<FilaEpisodio>((d, h) =>
    supabaseAdmin.from('alertas_episodios')
      .select('cuenta_id, tipo, familia, estado, condicion_desde, mrr_actual')
      .range(d, h))
  if (qe.fallo) throw new Error(`no se pudieron leer los episodios: ${qe.fallo}`)
  const eps = qe.filas

  const porCid = new Map<string, FilaCuenta>()
  for (const c of cuentas) if (c.cid && !porCid.has(String(c.cid))) porCid.set(String(c.cid), c)

  const abiertas = new Map<string, FilaEpisodio[]>()
  const mrrDe = new Map<string, number>()
  for (const e of eps) {
    if (e.estado === 'abierta') {
      abiertas.set(e.cuenta_id, [...(abiertas.get(e.cuenta_id) ?? []), e])
    }
    if (e.mrr_actual !== null && e.mrr_actual !== undefined) {
      mrrDe.set(e.cuenta_id, Math.max(mrrDe.get(e.cuenta_id) ?? 0, Number(e.mrr_actual)))
    }
  }

  const obs: Observacion[] = []
  const noMedibles: { cid: string; motivo: string | null }[] = []
  let concluidas = 0

  const base = (cid: string, c: FilaCuenta | undefined, v: ComunicacionesCuenta) => ({
    cuentaId: c?.id ?? null,
    consecutivo: c?.consecutivo ?? null,
    empresa: c?.empresa ?? (v.tituloZoho ?? `CID ${cid}`),
    asesor: c?.asesor ?? null,
    cid,
    mrr: c ? (mrrDe.get(c.id) ?? null) : null,
  })

  for (const [cid, m] of b.porCid) {
    /* NO SE CONCLUYE SOBRE UNA CUENTA QUE EL CONECTOR NO SUPO LEER. */
    if (!m.medible || !m.valor) {
      noMedibles.push({ cid, motivo: m.motivo })
      continue
    }
    concluidas++
    const v = m.valor
    const c = porCid.get(cid)

    const reales = v.ticketsReales
    const bajas = reales.filter(t => BAJA.test(t.asunto))
    const defectos = reales.filter(t => !BAJA.test(t.asunto) && DEFECTO.test(t.asunto))

    /* 7 · un CID con comunicaciones que no corresponde a ninguna cuenta */
    if (!c) {
      if (v.total > 0 || reales.length) {
        obs.push({
          clase: 'fuera-de-cartera',
          ...base(cid, c, v),
          comentario: `El conector conoce este CID y lo resuelve a «${v.tituloZoho ?? 'sin título'}»`
            + ` con ${v.total} comunicaciones, pero ningún registro de cuentas lo tiene.`
            + ` O falta en cartera, o el CID está mal puesto. No se concluye cuál sin mirarlo.`,
          tickets: reales,
        })
      }
      continue
    }

    const ab = abiertas.get(c.id) ?? []
    const riesgo = ab.filter(e => e.familia === 'riesgo')
    const bajaRegistrada = ab.some(e => ['indicio_baja', 'indicio_downgrade',
      'solicitud_cancelacion', 'churn_confirmado'].includes(String(e.tipo)))

    /* 1 · verde con petición de baja abierta */
    if (bajas.length && riesgo.length === 0) {
      obs.push({
        clase: 'verde-con-baja',
        ...base(cid, c, v),
        comentario: `Esta cuenta no tiene ninguna alerta de riesgo abierta y el cliente tiene`
          + ` ${bajas.length === 1 ? 'un ticket' : `${bajas.length} tickets`} pidiendo baja o`
          + ` cambio de plan. Ninguna luz verde se sostiene con una petición de baja viva.`,
        tickets: bajas,
      })
    }

    /* 5 · petición de baja sin episodio de riesgo DE BAJA */
    if (bajas.length && !bajaRegistrada) {
      const masViejo = Math.max(...bajas.map(t => t.dias ?? 0))
      obs.push({
        clase: 'baja-sin-episodio',
        ...base(cid, c, v),
        comentario: `El cliente pidió baja o cambio de plan por ticket —el más viejo lleva`
          + ` ${masViejo} días— y no hay ningún episodio de riesgo de baja registrado.`
          + ` Es el caso ALTERNET: pidió la baja por automatización e IA, que es nuestro`
          + ` propio catálogo, y la auditoría no lo mencionaba.`,
        tickets: bajas,
      })
    }

    /* 2 · dormida que sigue hablando */
    if (c.estado === 'hibernacion') {
      const dd = v.diasDesdeUltima
      if (dd !== null && dd <= 60) {
        obs.push({
          clase: 'dormida-que-habla',
          ...base(cid, c, v),
          comentario: `Está en hibernación y habló con Callpicker hace ${dd} ${dd === 1 ? 'día' : 'días'}`
            + ` (${v.ultima}), con ${v.techo ? `al menos ${v.total}` : v.total} comunicaciones.`
            + ` Pasar a Dormida es nuestra forma de dar de baja: o la baja no ocurrió, o`
            + ` alguien la está atendiendo sin saber que está dada de baja.`,
          tickets: reales,
        })
      }
    }

    /* 3 · silencio que no era silencio */
    const sil = ab.find(e => String(e.tipo ?? '').startsWith('silencio'))
    if (sil?.condicion_desde && v.ultima && v.ultima > sil.condicion_desde) {
      const sep = dias(sil.condicion_desde, v.ultima)
      obs.push({
        clase: 'silencio-que-no-era',
        ...base(cid, c, v),
        comentario: `Lleva alerta de silencio desde el ${sil.condicion_desde} y Callpicker le habló`
          + ` ${sep} días después (${v.ultima}). LA ALERTA SIGUE SIENDO VERDAD: la mide sobre los`
          + ` seguimientos de la mesa KAM, y el asesor no la tocó. Lo falso es la frase «esta`
          + ` cuenta no habla con nosotros». Las dos cosas se publican; ninguna tapa a la otra.`,
        tickets: [],
      })
    }

    /* 4 · cero contactos capturados, pero sabemos con quién hablamos */
    const cj = c.contactos_json
    const vacio = !cj || (Array.isArray(cj) && cj.length === 0)
    if (vacio && v.total > 0) {
      obs.push({
        clase: 'contactos-sin-capturar',
        ...base(cid, c, v),
        comentario: `La ficha tiene cero contactos capturados y el registro trae`
          + ` ${v.techo ? `al menos ${v.total}` : v.total} comunicaciones, así que sí sabemos con`
          + ` quién hablamos. La alerta deja de ser «no sabemos quién es» y pasa a ser «no lo`
          + ` hemos capturado». NO se importan solos: en GTC, «Daniel Martínez» es de Callpicker`
          + ` y el decisor es Christian Torres. Hace falta que alguien confirme de qué lado está`
          + ` cada nombre.`,
        tickets: [],
      })
    }

    /* 6 · defecto de producto reportado por el cliente */
    if (defectos.length) {
      obs.push({
        clase: 'defecto-de-producto',
        ...base(cid, c, v),
        comentario: `El cliente reportó ${defectos.length === 1 ? 'una falla' : `${defectos.length} fallas`}`
          + ` del servicio. Eso no es una incidencia más: es la razón por la que un cliente se va,`
          + ` y de las que se arreglan si alguien las mira a tiempo.`,
        tickets: defectos,
      })
    }
  }

  /* El orden decide lo que se lee. Primero lo que pide salir, luego lo roto,
     luego la ceguera; y dentro de cada clase, por dinero medido. */
  const PESO: Record<ClaseObservacion, number> = {
    'verde-con-baja': 0, 'baja-sin-episodio': 1, 'defecto-de-producto': 2,
    'dormida-que-habla': 3, 'silencio-que-no-era': 4,
    'contactos-sin-capturar': 5, 'fuera-de-cartera': 6,
  }
  obs.sort((a, z) => PESO[a.clase] - PESO[z.clase] || (z.mrr ?? -1) - (a.mrr ?? -1))

  return {
    cortadoEn: CORTE,
    observaciones: obs,
    noMedibles,
    cuentasBarridas: b.porCid.size,
    cuentasConcluidas: concluidas,
  }
}

/** El rótulo de cada clase, para pantalla y para consola. */
export const CLASE_TITULO: Record<ClaseObservacion, string> = {
  'verde-con-baja':         'Verde con petición de baja abierta',
  'baja-sin-episodio':      'Petición de baja sin episodio de riesgo',
  'defecto-de-producto':    'Defecto de producto reportado',
  'dormida-que-habla':      'Dormida que sigue hablando',
  'silencio-que-no-era':    'Silencio que no era silencio',
  'contactos-sin-capturar': 'Contactos que no se han capturado',
  'fuera-de-cartera':       'CID con comunicaciones fuera de cartera',
}

/** La regla que sostiene cada clase. Se publica junto al conteo: un número sin
 *  su regla se discute por el número. */
export const CLASE_REGLA: Record<ClaseObservacion, string> = {
  'verde-con-baja':
    'Ninguna luz verde se sostiene con una petición de baja viva.',
  'baja-sin-episodio':
    'Si el cliente lo pidió por escrito, tiene que existir el episodio.',
  'defecto-de-producto':
    'Una falla del servicio es causa de baja, no una incidencia más.',
  'dormida-que-habla':
    'Pasar a Dormida es nuestra forma de dar de baja.',
  'silencio-que-no-era':
    'La alerta mide la mesa KAM; el registro mide todo Callpicker. Las dos son verdad.',
  'contactos-sin-capturar':
    'Sabemos con quién hablamos y no está en la ficha. No se importan solos.',
  'fuera-de-cartera':
    'O falta en cartera, o el CID está mal puesto.',
}
