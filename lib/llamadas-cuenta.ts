/**
 * Atención de llamadas por cuenta — lógica, umbrales y redacción.
 *
 * El componente no decide nada: todo el juicio vive aquí, para que cambiar un
 * umbral no obligue a tocar la pantalla.
 *
 * ── LAS REGLAS QUE NO SE NEGOCIAN ──────────────────────────────────────────
 * 1. Entrante «Lost» y saliente «Lost» NO son lo mismo y nunca se suman. La
 *    entrante es un cliente final al que ninguna extensión le contestó (20.4%
 *    en el archivo); la saliente es una marcación que no conectó (43.6%, que es
 *    lo normal). Por eso las salientes se publican INVERTIDAS, como «% que
 *    conectó»: así restarlas contra el indicador de entrantes no es solo una
 *    prohibición, es aritméticamente imposible.
 * 2. `Self_service` no es una falla: son 111,224 llamadas que el menú resolvió
 *    sin agente. Va del lado atendido del cociente y jamás en el numerador.
 *    Un solo denominador en todo el módulo —todas las entrantes— que es el
 *    mismo que dibuja la barra apilada, para que la cifra se pueda reproducir
 *    midiendo la gráfica.
 * 3. Los nombres de destino NO se clasifican por su texto. Un filtro de
 *    palabras clave marcó «CLAUDIA ROMAN» como agente virtual porque el nombre
 *    contiene la subcadena "ia ". El nombre se imprime tal cual.
 * 4. Se dice «llamadas» y «números distintos», nunca «personas»: D2 registra
 *    2,625 llamadas desde 1,237 números. Y «sin contestar» para entrantes,
 *    «no conectó» para salientes; nunca «perdidas» a secas.
 * 5. La cifra general es la «línea base de lo medido», no de la cartera. La
 *    lectura viene de DOS extracciones con criterio distinto y cero CIDs en
 *    común —clientes con consumo de 0 a 40% de su plan (86 cuentas) y el resto
 *    de la cartera medida (62)— que juntas cubren 148 de las 219 cuentas con
 *    asesor y CID. Las otras 71 no tienen lectura y ahí no se afirma nada.
 *    Cada cuenta se compara contra su PROPIA base previa, nunca contra ese
 *    general.
 * 6. Las ventanas no coinciden entre direcciones. Las entrantes del corte 40+
 *    cubren de enero a septiembre, pero sus salientes arrancan el 9 de abril:
 *    al archivo le falta el tramo anterior. Por eso cada cuenta guarda su
 *    ventana real y la pantalla la declara en vez de dar por hecho que lo que
 *    no aparece es cero.
 * 7. «Entrantes Mayor consumo 40 Parte 1» no trae la columna de destino: son
 *    799,999 filas —el 31% de todas las entrantes— cuyo destino nunca se
 *    exportó. Esas van a un bucket propio y JAMÁS al de «(sin destino
 *    registrado)»: una cosa es que la llamada no llegara a ninguna extensión
 *    y otra que la columna no viniera en el archivo.
 */

export interface DestinoLlamadas {
  /** Literal de `destination_data_1`, sin corregir acentos ni mayúsculas. */
  d: string
  /** No contestadas que cayeron en este destino. */
  l: number
  /**
   * NO PERDIDAS por este destino: todo lo que no fue `Lost`. Sostiene la
   * compuerta del destino por confirmar.
   *
   * No es «contestadas», aunque se publicó con ese rótulo hasta el 7 oct 2026:
   * dentro van las que resolvió el menú y las que cayeron al buzón. Para
   * atención por una persona, `redir`.
   */
  c: number
  min: number
  /** Números distintos que quedaron sin contestar. -1 en el bucket «otros». */
  n: number
  otros?: number
  /**
   * El reparto de `c`, que cierra contra el total de su tipo: `redir` la tomó
   * una persona, `ivr` la resolvió el menú, `buzon` cayó al buzón de voz.
   *
   * OPCIONALES a propósito, y no por comodidad: un `llamadas-data.ts` generado
   * antes del 7 oct 2026 no los trae, y la diferencia entre «no hubo buzón» y
   * «no se midió» no se puede colapsar a cero. Quien los lea enseña `—` cuando
   * faltan. Ver [[feedback-cero-sin-medicion]].
   */
  redir?: number
  ivr?: number
  buzon?: number
}

export interface MesEntrantes { t: number; l: number; r: number; s: number; v: number }
export interface MesSalientes { t: number; n: number }

export interface LlamadasCuenta {
  cid: string
  empresa: string
  norm: string
  /** De qué entrega vino: '0-40', '40+' o 'oct-2026'. */
  corte: string
  /**
   * HASTA CUÁNDO SE MIRÓ ESTA CUENTA. «YYYY-MM-DD».
   *
   * No es su última llamada —eso es `ultima`— sino el fin de la ventana del
   * archivo que la alimentó. La diferencia es justo el silencio.
   *
   * Existe porque desde el 12 oct 2026 el tablero convive con DOS añadas: la
   * entrega vieja corta el 14 sep y la nueva el 12 oct. Con un corte global
   * único, las 143 cuentas de la entrega vieja habrían aparecido con hasta 28
   * días de silencio inventado, y varias habrían cruzado el umbral de 30 que
   * las declara «en silencio». Medir contra una fecha a la que no se miró es
   * exactamente colapsar «no medido» a «no pasó».
   *
   * `undefined` en registros anteriores a este campo: ahí se cae a
   * `LlamadasMeta.corte`, que es lo que había.
   */
  hasta?: string
  /**
   * El último mes COMPLETO de esta cuenta. «YYYY-MM».
   *
   * Mismo motivo: una cuenta mirada hasta el 12 oct tiene septiembre cerrado;
   * una mirada hasta el 14 sep, no. Publicar «en septiembre quedaron sin
   * contestar N» sobre una cuenta cuyo septiembre está a medias es inventar
   * un mes. `cerrado` y `base` se calculan contra ESTE mes, no contra el
   * global.
   */
  mesCerrado?: string
  /**
   * Hasta dónde llega la base de esta cuenta. «YYYY-MM».
   *
   * Es el mes anterior a su `mesCerrado`, y va por cuenta porque la ficha
   * NARRA la ventana: «su propia base de ene a sep era X%». Si `base` se suma
   * hasta agosto y el rótulo dice septiembre, el texto afirma que un mes entró
   * en una suma de la que quedó fuera — un denominador contado de más, de los
   * que no revientan nada.
   *
   * `undefined` en registros anteriores a este campo: ahí se cae a
   * `LlamadasMeta.baseFin`.
   */
  baseFin?: string
  ent: {
    total: number; lost: number
    meses: Record<string, MesEntrantes>
    dow: number[]; dowL: number[]
    hora: number[]; horaL: number[]
    dest: DestinoLlamadas[]
    primera: string | null; ultima: string | null
    lostSinNum: number
    /** Filas cuyo archivo no traía la columna de destino. No es «sin destino». */
    sinCol: number
  } | null
  sal: { total: number; noCon: number; meses: Record<string, MesSalientes>; desde: string | null; ultima: string | null } | null
  cerrado: { t: number; l: number } | null
  base: { t: number; l: number }
  ultima: string | null
}

export interface LlamadasMeta {
  corte: string; mesCerrado: string; baseFin: string
  meses: string[]; cuentas: number; fuente: string
  entTotal: number; entLost: number; salTotal: number; salNoCon: number
  baseEnt: number; baseSalCon: number
}

export type VeredictoLlamadas =
  | 'sin_lectura' | 'en_silencio' | 'por_confirmar' | 'sin_volumen'
  | 'llama' | 'vigilar' | 'estable'

/* ── Umbrales, todos en un solo lugar ─────────────────────────────────────── */
export const U = {
  /** Menos de esto en toda la ventana: no hay con qué medir atención. */
  VOLUMEN_MINIMO: 30,
  /** Días sin una sola llamada, contados contra el CORTE DEL ARCHIVO. */
  DIAS_SILENCIO: 30,
  /** Base mínima del mes cerrado y de los meses previos para comparar. */
  MES_MINIMO: 300,
  BASE_MINIMA: 300,
  /** Puntos porcentuales de deterioro contra su propia base. */
  PTS_LLAMA: 5,
  PTS_VIGILAR: 2,
  /** Compuerta del destino por confirmar. */
  CONF_CONCENTRACION: 0.60,
  CONF_MINIMO: 200,
  /** Un día o una hora solo se publican como hallazgo con esta base. */
  N_MINIMO_DIA: 100,
  N_MINIMO_HORA: 100,
  PTS_HALLAZGO: 5,
  /** Un mes con menos de esto no lleva etiqueta de porcentaje. */
  MES_ETIQUETA: 30,
  /**
   * Cadencia del archivo: SEMESTRAL, por instrucción de dirección (11 sep 2026).
   * El aviso de archivo vencido se mide contra eso y no contra un mes: con
   * refresco semestral, avisar a los 45 días gritaría todo el tiempo y el
   * asesor aprendería a ignorar el aviso. 200 días = semestre más margen.
   */
  DIAS_ARCHIVO_VIEJO: 200,
} as const

const SIN_DESTINO = '(sin destino registrado)'

/**
 * Los renglones que NO son un destino del cliente, sino un cubo que el
 * generador agrega para que la tabla cierre. Ninguna regla que juzgue un
 * destino puede aplicárseles: no son un lugar por el que se pueda preguntar.
 *
 * Los nombres están duplicados en `scripts/gen-llamadas-data.py`, que es Python
 * y no puede importar de aquí. Si se renombra uno allá, hay que renombrarlo
 * aquí — y `revisa-imports.py` no puede verlo porque cruza dos lenguajes.
 */
const CUBOS_AGREGADOS: ReadonlySet<string> = new Set([
  SIN_DESTINO,
  '(destino no venía en el archivo)',
  'otros destinos',
  'destinos sin ninguna perdida',
])
const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']
const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
const MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
  'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

const n = (x: number) => x.toLocaleString('es-MX')

export function mesCorto(ym: string) {
  const [y, m] = ym.split('-')
  return `${MESES_CORTOS[parseInt(m, 10) - 1]}${y !== '2026' ? ` ${y.slice(2)}` : ''}`
}
export function mesLargo(ym: string) {
  const [y, m] = ym.split('-')
  return `${MESES_LARGOS[parseInt(m, 10) - 1]} ${y}`
}
export function fechaCorta(iso: string) {
  const [y, m, d] = iso.split('-')
  return `${parseInt(d, 10)} ${MESES_CORTOS[parseInt(m, 10) - 1].toLowerCase()} ${y}`
}
function diasEntre(a: string, b: string) {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86400000)
}

/** Misma normalización que el generador (scripts/gen-llamadas-data.py). */
export function normalizarNombre(s: string | null | undefined): string {
  return String(s ?? '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' y ')
    .replace(/[.,()\-_/]/g, ' ')
    .replace(/\b(s\.?a\.?p\.?i\.?|s\.?a\.?|s\.?\s?de\s?r\.?l\.?|c\.?v\.?|de\s?c\.?v\.?|sc|sofom|e\.?n\.?r\.?|spr|rl)\b/g, ' ')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ').trim()
}

/**
 * Conciliación: por CID o por nombre de cliente, según instrucción de dirección.
 *
 * Hoy las dos rutas dan las mismas 86 cuentas —ningún nombre rescata una cuenta
 * que el CID no haya encontrado— y 85 de 86 coinciden por ambas. La única
 * discrepancia viva es C9: la cartera dice «Neruc Sede Central» y el archivo
 * «Grupo Neruc», con el mismo CID 73660. El cruce por nombre existe para cuando
 * un CID se capture mal o la siguiente extracción cambie de identificador.
 *
 * El nombre solo resuelve si es coincidencia EXACTA normalizada y si apunta a
 * un único registro: un nombre ambiguo no detona nada.
 */
export function conciliar(
  registros: Record<string, LlamadasCuenta>,
  cid: string | null | undefined,
  empresa: string | null | undefined,
): { datos: LlamadasCuenta; via: 'cid' | 'nombre'; nombreDifiere: boolean } | null {
  const id = String(cid ?? '').trim()
  if (id && registros[id]) {
    const d = registros[id]
    return { datos: d, via: 'cid', nombreDifiere: difiere(d.norm, normalizarNombre(empresa)) }
  }
  const nom = normalizarNombre(empresa)
  if (!nom) return null
  const hits = Object.values(registros).filter(r => r.norm && r.norm === nom)
  if (hits.length !== 1) return null   // cero o ambiguo: no se detona nada
  return { datos: hits[0], via: 'nombre', nombreDifiere: false }
}

function difiere(a: string, b: string) {
  if (!a || !b) return false
  return !(a === b || a.includes(b) || b.includes(a))
}

/* ── La compuerta del destino por confirmar ───────────────────────────────── */
/**
 * Un destino queda «por confirmar» cuando NUNCA sostuvo una conversación:
 * cero contestadas y cero minutos, además de concentrar la mayoría de lo no
 * contestado. No mira el texto del nombre — mira la estructura.
 *
 * Medido sobre las 773,486 entrantes:
 *   solo concentración (≥50% y ≥200)      → 25 destinos, 24 falsos positivos
 *                                           (Oficina, Ventas, Juan Cervantes,
 *                                            Jazmin Mendoza… empleados del cliente)
 *   + contestadas = 0 y minutos = 0       →  1 destino,   0 falsos positivos
 *
 * El bucket «(sin destino registrado)» queda excluido: cumpliría «cero
 * contestadas» por definición y no es un lugar por el que se pueda preguntar.
 */
export function destinoPorConfirmar(d: LlamadasCuenta): DestinoLlamadas | null {
  if (!d.ent || d.ent.lost <= 0) return null
  for (const x of d.ent.dest) {
    if (CUBOS_AGREGADOS.has(x.d)) continue
    if (x.c === 0 && x.min === 0 && x.l >= U.CONF_MINIMO &&
        x.l / d.ent.lost >= U.CONF_CONCENTRACION) return x
  }
  return null
}

/* ── Hallazgos de día y hora ──────────────────────────────────────────────── */
export interface Hallazgos {
  pctCuenta: number
  peorDia: { i: number; nombre: string; pct: number; total: number; lost: number } | null
  horas: { h: number; pct: number; total: number; lost: number }[]
  fuera: { total: number; lost: number }
  frase: string
}

export function hallazgos(d: LlamadasCuenta, confirmado: boolean): Hallazgos | null {
  if (!d.ent || d.ent.total <= 0) return null
  const pctCuenta = (100 * d.ent.lost) / d.ent.total

  /* Bucle `for` y no `forEach`: el análisis de flujo de TypeScript no mira
     dentro de una función, así que daba `peorDia` por `null` para siempre, lo
     estrechaba a `never` y las cuatro lecturas de abajo —`peorDia.pct`,
     `.nombre`, `.total`— eran errores que `ignoreBuildErrors` se tragaba. Con
     el bucle plano sí ve las asignaciones, y de paso sobran los `d.ent!`, que
     sólo hacían falta por estar dentro del callback. Mismo recorrido y mismo
     resultado: el `return` del callback es este `continue`. */
  let peorDia: Hallazgos['peorDia'] = null
  for (let i = 0; i < d.ent.dow.length; i++) {
    const t = d.ent.dow[i]
    if (t < U.N_MINIMO_DIA) continue
    const pct = (100 * d.ent.dowL[i]) / t
    if (!peorDia || pct > peorDia.pct) {
      peorDia = { i, nombre: DIAS[i], pct, total: t, lost: d.ent.dowL[i] }
    }
  }
  if (peorDia && peorDia.pct - pctCuenta < U.PTS_HALLAZGO) peorDia = null

  const horas: Hallazgos['horas'] = []
  for (let h = 7; h <= 20; h++) {
    const t = d.ent.hora[h]
    if (t < U.N_MINIMO_HORA) continue
    const pct = (100 * d.ent.horaL[h]) / t
    if (pct - pctCuenta >= U.PTS_HALLAZGO) horas.push({ h, pct, total: t, lost: d.ent.horaL[h] })
  }

  let fueraT = 0, fueraL = 0
  for (let h = 0; h < 24; h++) {
    if (h >= 7 && h <= 20) continue
    fueraT += d.ent.hora[h]; fueraL += d.ent.horaL[h]
  }

  let frase: string
  if (confirmado) {
    frase = 'No se publica hallazgo de día ni de hora: mientras el destino no esté confirmado, ' +
            'el patrón describe a ese destino y no a la atención del cliente.'
  } else if (!peorDia && !horas.length) {
    frase = 'Las no contestadas se reparten parejo: no hay un día ni una hora que expliquen el problema.'
  } else {
    const partes: string[] = []
    if (peorDia) {
      partes.push(`Su peor día es el ${peorDia.nombre}: ${peorDia.pct.toFixed(1)}% sin contestar ` +
                  `sobre ${n(peorDia.total)} llamadas, contra ${pctCuenta.toFixed(1)}% de la cuenta`)
    }
    if (horas.length) {
      const hs = horas.map(x => `${x.h} h`).join(', ')
      partes.push(`${peorDia ? 'y las horas que se salen son' : 'Las horas que se salen son'} ${hs}`)
    }
    frase = partes.join(' ') + '.'
  }
  return { pctCuenta, peorDia, horas, fuera: { total: fueraT, lost: fueraL }, frase }
}

/* ── Riesgo y cola de atención ────────────────────────────────────────────── */
/**
 * Cuántas llamadas se perdieron DE MÁS en el mes cerrado, contra lo que esa
 * misma cuenta suele perder.
 *
 *     exceso = no contestadas del mes − (entrantes del mes × su base previa)
 *
 * Es la unidad correcta para ordenar por urgencia porque combina las dos cosas
 * que importan sin mezclarlas artificialmente: cuánto se deterioró y sobre
 * cuánto volumen. Un +5 pts sobre 454 llamadas (ABRL, 23 de más) no es lo mismo
 * que un +19.6 sobre 840 (Baterías LTH, 165 de más), y ordenar solo por puntos
 * los pondría casi a la par.
 *
 * Además se puede decir en voz alta: «en agosto se les quedaron sin contestar
 * 165 llamadas más de las que normalmente pierden».
 */
export function excesoDelMes(d: LlamadasCuenta): number | null {
  if (!d.cerrado || d.cerrado.t <= 0 || d.base.t <= 0) return null
  const pctBase = d.base.l / d.base.t
  return Math.round(d.cerrado.l - d.cerrado.t * pctBase)
}

export interface ItemCola {
  cid: string
  veredicto: VeredictoLlamadas
  exceso: number | null
  diasSilencio: number | null
}

/**
 * Cola de atención ordenada por urgencia, sin truncar.
 *
 * Por instrucción de dirección (11 sep 2026): las actividades SAC se agendan
 * por mayor urgencia, que es el riesgo más alto; el tope de 4 por semana no
 * cambia, pero ninguna cuenta se descarta del orden — y una tarea sencilla,
 * como preguntar qué atiende un destino, se crea igual en vez de quedarse fuera.
 *
 * Precedencia: un teléfono que dejó de sonar pesa más que cualquier porcentaje.
 * Dentro de cada grupo manda el exceso de llamadas perdidas.
 */
/**
 * El escalón decide QUIÉN entra a la cola; el exceso decide EN QUÉ ORDEN.
 *
 * `llama` y `vigilar` comparten nivel a propósito. Separarlos ordenaba por
 * puntos porcentuales mientras el riesgo está medido en llamadas, y eso se
 * contradecía en los datos: KOMBITEC pierde 112 llamadas de más y salía debajo
 * de ICUSMEX con 40, solo porque el movimiento de ICUSMEX en puntos era mayor.
 * Para el cliente 112 llamadas perdidas pesan más que 40, se mire como se mire.
 *
 * `en_silencio` va primero porque es otro tipo de riesgo: no es que atiendan
 * mal, es que el teléfono dejó de sonar. `por_confirmar` va al final porque no
 * es una alarma sino una pregunta — y aun así se crea, no se descarta.
 */
const PESO_COLA: Partial<Record<VeredictoLlamadas, number>> = {
  en_silencio: 0, llama: 1, vigilar: 1, por_confirmar: 2,
}

export function colaDeRiesgo(
  registros: Record<string, LlamadasCuenta>,
  meta: LlamadasMeta,
  cids?: string[],
): ItemCola[] {
  const universo = cids ? cids.filter(c => registros[c]) : Object.keys(registros)
  const items: ItemCola[] = []
  for (const cid of universo) {
    const d = registros[cid]
    const l = leerLlamadas(registros, meta, cid, null)
    if (!l || PESO_COLA[l.veredicto] === undefined) continue
    items.push({
      cid, veredicto: l.veredicto,
      exceso: excesoDelMes(d),
      diasSilencio: l.diasSinLlamada,
    })
  }
  return items.sort((a, b) => {
    const pa = PESO_COLA[a.veredicto]!, pb = PESO_COLA[b.veredicto]!
    if (pa !== pb) return pa - pb
    // Dentro del silencio manda quién lleva más tiempo callado; en el resto,
    // cuántas llamadas se están perdiendo de más.
    if (pa === 0) return (b.diasSilencio ?? 0) - (a.diasSilencio ?? 0)
    return (b.exceso ?? 0) - (a.exceso ?? 0)
  })
}

/* ── Veredicto ────────────────────────────────────────────────────────────── */
export interface LecturaLlamadas {
  datos: LlamadasCuenta
  via: 'cid' | 'nombre'
  nombreDifiere: boolean
  veredicto: VeredictoLlamadas
  etiqueta: string
  color: string
  /** % sin contestar del último mes cerrado. null si no hay base. */
  pctCerrado: number | null
  /** Puntos contra su propia base previa. null si no hay base suficiente. */
  delta: number | null
  pctBase: number | null
  confirmar: DestinoLlamadas | null
  hall: Hallazgos | null
  diasSinLlamada: number | null
  /** Llamadas perdidas de más contra su propia base. Ordena la cola de riesgo. */
  exceso: number | null
  portada: string
  decir: string[]
  archivoViejo: boolean
}

const ETIQUETA: Record<VeredictoLlamadas, { t: string; c: string }> = {
  sin_lectura:   { t: 'SIN LECTURA',       c: '#94a3b8' },
  en_silencio:   { t: 'EN SILENCIO',       c: '#ef4444' },
  por_confirmar: { t: 'POR CONFIRMAR',     c: '#94a3b8' },
  sin_volumen:   { t: 'SIN VOLUMEN',       c: '#94a3b8' },
  llama:         { t: 'LLAMA ESTA SEMANA', c: '#ef4444' },
  vigilar:       { t: 'VIGILAR',           c: '#f59e0b' },
  estable:       { t: 'ESTABLE',           c: '#22c55e' },
}

export function leerLlamadas(
  registros: Record<string, LlamadasCuenta>,
  meta: LlamadasMeta,
  cid: string | null | undefined,
  empresa: string | null | undefined,
  hoy?: string,
): LecturaLlamadas | null {
  const m = conciliar(registros, cid, empresa)
  if (!m) return null
  const d = m.datos

  const pctCerrado = d.cerrado && d.cerrado.t > 0 ? (100 * d.cerrado.l) / d.cerrado.t : null
  const pctBase = d.base.t > 0 ? (100 * d.base.l) / d.base.t : null
  const comparable = !!d.cerrado && d.cerrado.t >= U.MES_MINIMO && d.base.t >= U.BASE_MINIMA
  const delta = comparable && pctCerrado !== null && pctBase !== null ? pctCerrado - pctBase : null

  const confirmar = destinoPorConfirmar(d)
  /* ── EL SILENCIO SE MIDE CONTRA EL CORTE DE *ESTA* CUENTA ───────────────
   *
   * `meta.corte` es el corte GLOBAL, y desde el 12 oct 2026 ya no describe a
   * todas: la entrega nueva mira hasta el 12 oct y las 143 cuentas que vienen
   * de la entrega anterior, hasta el 14 sep. Midiendo todo contra el global,
   * esas 143 habrían aparecido con hasta 28 días de silencio que nadie
   * observó, y las que ya llevaban 3 o más habrían cruzado el umbral de 30
   * que las declara «EN SILENCIO» — la primera de las precedencias, la que
   * pesa más que cualquier porcentaje.
   *
   * Inventar silencio es peor que no medirlo: manda a llamar a un cliente
   * diciéndole que lleva un mes sin usar el servicio cuando lo usó ayer.
   *
   * `?? meta.corte` para los registros anteriores al campo. */
  const corteSuyo = d.hasta ?? meta.corte
  const diasSinLlamada = d.ultima ? diasEntre(d.ultima, corteSuyo) : null

  // Precedencia. Un teléfono que dejó de sonar pesa más que cualquier porcentaje.
  let veredicto: VeredictoLlamadas
  if (diasSinLlamada !== null && diasSinLlamada > U.DIAS_SILENCIO) veredicto = 'en_silencio'
  else if (confirmar) veredicto = 'por_confirmar'
  else if (!d.ent || d.ent.total < U.VOLUMEN_MINIMO) veredicto = 'sin_volumen'
  else if (delta !== null && delta >= U.PTS_LLAMA) veredicto = 'llama'
  else if (delta !== null && delta >= U.PTS_VIGILAR) veredicto = 'vigilar'
  else veredicto = 'estable'

  const hall = hallazgos(d, !!confirmar)
  const e = ETIQUETA[veredicto]

  return {
    datos: d, via: m.via, nombreDifiere: m.nombreDifiere,
    veredicto, etiqueta: e.t, color: e.c,
    pctCerrado, delta, pctBase, confirmar, hall, diasSinLlamada,
    exceso: excesoDelMes(d),
    portada: portada(d, meta, veredicto, pctCerrado, pctBase, delta, confirmar, diasSinLlamada),
    decir: queDecir(d, meta, veredicto, pctCerrado, confirmar, hall, diasSinLlamada),
    archivoViejo: hoy ? diasEntre(meta.corte, hoy) > U.DIAS_ARCHIVO_VIEJO : false,
  }
}

function portada(
  d: LlamadasCuenta, meta: LlamadasMeta, v: VeredictoLlamadas,
  pct: number | null, base: number | null, delta: number | null,
  conf: DestinoLlamadas | null, dias: number | null,
): string {
  /* El mes cerrado de ESTA cuenta, no el global: una mirada hasta el 14 sep
     no tiene septiembre cerrado y publicar «en septiembre quedaron sin
     contestar N» sobre un mes a medias es inventar el mes. */
  const mes = mesLargo(d.mesCerrado ?? meta.mesCerrado)
  const c = d.cerrado
  if (v === 'en_silencio' && d.ultima) {
    return `Esta cuenta dejó de registrar llamadas el ${fechaCorta(d.ultima)}: ${dias} días sin una sola, ` +
           `al corte del archivo. No es un problema de atención — es una cuenta que se está apagando.`
  }
  if (conf && c) {
    return `En ${mes} quedaron sin contestar ${n(c.l)} de ${n(c.t)} llamadas entrantes, y todas entran ` +
           `a un solo destino que nunca sostuvo una conversación: «${conf.d}». La cifra se publica ` +
           `completa; la alarma queda apagada hasta que alguien confirme qué atiende ahí.`
  }
  if (v === 'sin_volumen') {
    const t = d.ent?.total ?? 0
    return `${n(t)} llamadas entrantes en toda la ventana: muy pocas para medir atención. ` +
           `Aquí la conversación es de uso, no de servicio.`
  }
  if (!c || pct === null) {
    /* ── «SIN REGISTRO» DECÍA DOS COSAS A LA VEZ ──────────────────────────
       Un mes vacío dentro de la ventana que se leyó es un CERO MEDIDO: ese
       mes se miró y no entró ni una llamada. Un mes vacío fuera de la ventana
       es un hueco: nadie miró. Las dos cosas se publicaban con la misma
       frase, «sin registro de entrantes», que no dice cuál es — y son
       conclusiones opuestas: la primera es un hallazgo de cuenta que se
       apaga, la segunda es una fuente que falta.

       Medido el 4 dic 2026 con `revisa-ventanas-llamadas.py`: 28 cuentas
       caían aquí, y las 28 eran ceros medidos. Entre ellas Centro de
       Estudios de Posgrado, con 1 entrante en octubre y CERO en noviembre
       habiéndose leído el mes completo — justo el dato de su expediente de
       churn, publicado como si fuera un dato que no teníamos.
       Ver [[feedback-cero-sin-medicion]]. */
    const leido = (d.mesCerrado ?? meta.mesCerrado) <= (d.hasta ?? meta.corte).slice(0, 7)
    if (leido) {
      return `No recibió ni una llamada entrante en ${mes}, con el mes completo medido. ` +
             `No es un dato que falte: es un cero. Sin llamadas no hay porcentaje de atención que publicar.`
    }
    return `${mes} queda fuera de la ventana que se leyó de esta cuenta (hasta el ` +
           `${fechaCorta(d.hasta ?? meta.corte)}), así que no se midió. No es un cero.`
  }
  const cab = `En ${mes} quedaron sin contestar ${n(c.l)} de ${n(c.t)} llamadas entrantes: ` +
              `${Math.round(pct)} de cada 100.`
  if (delta === null) {
    return `${cab} No alcanza base para compararlo contra sus meses previos.`
  }
  /* La ventana que se NOMBRA tiene que ser la que se SUMÓ: `base` se acumuló
     hasta el `baseFin` de esta cuenta, no hasta el global. */
  const suya = `Su propia base de ${mesCorto(meta.meses[0]).toLowerCase()} a ${mesCorto(d.baseFin ?? meta.baseFin).toLowerCase()} era ${base!.toFixed(1)}%.`
  if (v === 'llama')   return `${cab} ${suya} Esta cuenta vale una de tus 4 actividades de la semana.`
  if (v === 'vigilar') return `${cab} ${suya} Todavía no es urgente: pregúntalo en la próxima llamada.`
  return `${cab} ${suya} Se mantiene en su nivel de siempre.`
}

function queDecir(
  d: LlamadasCuenta, meta: LlamadasMeta, v: VeredictoLlamadas,
  pct: number | null, conf: DestinoLlamadas | null,
  hall: Hallazgos | null, dias: number | null,
): string[] {
  const out: string[] = []
  const c = d.cerrado
  if (conf) {
    out.push(`Antes de reportar nada: preguntar qué atiende el destino «${conf.d}». ` +
             `Recibió ${n(conf.l)} llamadas de ${n(conf.n)} números distintos y ninguna quedó registrada ` +
             `como conversación. Si es un asistente virtual, esta cuenta no tiene un problema de atención.`)
  } else if (v === 'en_silencio' && d.ultima) {
    out.push(`Su última llamada fue el ${fechaCorta(d.ultima)}. Preguntar si migraron el teléfono, ` +
             `si cambiaron de operación o si hay algo que no nos han dicho.`)
  } else if (v === 'sin_volumen') {
    out.push(`El volumen es tan bajo que no se puede hablar de atención. La conversación aquí es de uso: ` +
             `qué esperaban del servicio y qué están usando en realidad.`)
  } else if (c && pct !== null && (v === 'llama' || v === 'vigilar')) {
    const ex = excesoDelMes(d)
    out.push(`En ${mesLargo(d.mesCerrado ?? meta.mesCerrado)} quedaron sin contestar ${n(c.l)} de ${n(c.t)} llamadas ` +
             `entrantes: ${Math.round(pct)} de cada 100.` +
             (ex !== null && ex > 0
               ? ` Son ${n(ex)} llamadas más de las que esta cuenta normalmente pierde.`
               : ''))
  }
  if (hall && !conf) {
    if (hall.peorDia) {
      out.push(`Su peor día es el ${hall.peorDia.nombre}: ${hall.peorDia.pct.toFixed(1)}% sin contestar ` +
               `sobre ${n(hall.peorDia.total)} llamadas.`)
    }
    if (hall.horas.length) {
      const peor = hall.horas.reduce((a, b) => (b.pct > a.pct ? b : a))
      out.push(`A las ${peor.h} h se cae ${peor.pct.toFixed(0)}%: ${n(peor.lost)} de ${n(peor.total)} llamadas. ` +
               `Ahí no hay quien conteste.`)
    }
  }
  const sd = d.ent?.dest.find(x => x.d === SIN_DESTINO)
  if (sd && d.ent && sd.l / d.ent.lost >= 0.5) {
    out.push(`${n(sd.l)} de las ${n(d.ent.lost)} sin contestar no llegaron a ninguna extensión. ` +
             `El archivo no dice por qué; vale revisarlo con soporte antes de culpar a nadie.`)
  }
  return out.slice(0, 3)
}

/**
 * Serie mensual lista para la gráfica, con el mes parcial marcado.
 *
 * ── LOS MESES SON LOS DE *ESTA* CUENTA ────────────────────────────────────
 *
 * `meta.meses` es la unión de todas las ventanas, y desde que conviven dos
 * añadas (12 oct 2026) esa unión le sobra a casi todas. Una cuenta mirada
 * hasta el 14 sep no tiene octubre, y dibujarle una barra de octubre en cero
 * diría que ese mes no recibió llamadas — cuando lo que pasa es que nadie
 * miró. Ver [[feedback-cero-sin-medicion]].
 *
 * Así que la serie se recorta al corte de la cuenta, y el mes parcial y su
 * rótulo «Sep 1–14» salen de SU fecha, no de la global.
 */
export function serieMensual(d: LlamadasCuenta, meta: LlamadasMeta) {
  const corte = d.hasta ?? meta.corte
  const cerrado = d.mesCerrado ?? meta.mesCerrado
  const hastaMes = corte.slice(0, 7)
  return meta.meses.filter(m => m <= hastaMes).map(m => {
    const v = d.ent?.meses[m]
    const parcial = m > cerrado
    return {
      mes: m,
      label: parcial ? `${mesCorto(m)} 1–${parseInt(corte.slice(8), 10)}` : mesCorto(m),
      parcial,
      t: v?.t ?? 0, l: v?.l ?? 0, r: v?.r ?? 0, s: v?.s ?? 0, v: v?.v ?? 0,
      pct: v && v.t > 0 ? (100 * v.l) / v.t : null,
      etiquetable: !!v && v.t >= U.MES_ETIQUETA,
    }
  })
}
