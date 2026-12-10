import { supabaseAdmin, traerPorPaginas } from '@/lib/supabase'
import { REQUISITOS_FICHA } from '@/lib/requisitos-ficha'
import { todosLosCortes } from '@/lib/cortes-cuenta'
import {
  mapaFacturacion, importeDeCuenta, topDeCartera, type ImporteCuenta,
} from '@/lib/facturacion-cuenta'
import { baseMinutos } from '@/lib/plan-minutos'
import { hoyEnMexico } from '@/lib/fecha-local'
import {
  CANALES_CONTACTO, llegoAlCliente, llegoAlClienteActividad, columnasSeguimiento,
} from '@/lib/contacto-cuenta'
import { senalesEscritas, type TextoCuenta } from '@/lib/senal-escrita'
import { mesaDeCuenta } from '@/lib/mesa-ayuda'
import { ticketStatsCuenta } from '@/lib/tickets-cuenta'
import { barridoCacheado, comunicacionesDe } from '@/lib/comunicaciones-barrido'
/* LAS LLAMADAS, QUE ESTE ARCHIVO NO ABRÍA NUNCA (14 oct 2026).
   Se usa `llamadas-resumen` y no `llamadas-cuenta`: el segundo arma la lectura
   completa que pinta una ficha —series por mes, matriz día×hora, destinos—, y
   eso es correcto para una cuenta y caro para doscientas. Aquí hacen falta
   cuatro cifras. */
import { resumenLlamadas, VOLUMEN_MINIMO, type ResumenLlamadas } from '@/lib/llamadas-resumen'
import { senalGrcDe, MESES_MEDIDOS, RACHA_MINIMA } from '@/lib/grc-senal-cuenta'
import { construirAlerta, type Alerta, type TipoAlerta } from '@/lib/alertas'

/**
 * lib/alertas-detectar.ts — DETECCIÓN DETERMINISTA
 *
 * La detección NO la hace la IA, y es una decisión de diseño, no una
 * limitación: cuando el ejecutivo pregunte «¿por qué saltó esto?», la
 * respuesta tiene que ser una regla que se pueda leer, no la opinión de un
 * modelo. Es también lo que la vuelve defendible ante dirección.
 *
 * La IA viene después, encima de estas señales, para INTERPRETAR y
 * RECOMENDAR — nunca para detectar.
 *
 * Cada regla escribe su `evidencia` CON NÚMEROS. Una alerta sin su número no
 * se puede defender frente al cliente ni frente al equipo, y es exactamente
 * lo que convirtió las 383 acciones de auditoría en texto que nadie siguió.
 */

/**
 * Los umbrales de la mesa de ayuda, medidos ANTES de escribir las alarmas con
 * `scripts/mide-alarmas-sac.py`. Una alarma que salta en el 80% de la cartera
 * no es una alarma: es un color de fondo.
 *
 *   fuera de SLA, cualquier día   2 cuentas (1.0%)  $332,221  ← el 15% del dinero
 *   >= 3 de 20 cortes con vencidos 6 cuentas (3.1%)  $365,949
 *   >= 3 fallas en el histórico   16 cuentas (8.3%)  $590,633
 *
 * Con `>= 1 falla` serían 59 cuentas, el 30.7% — demasiado para que la palabra
 * «recurrente» signifique algo.
 */
export const MESA = {
  /** Cortes con vencidos a partir de los cuales deja de ser un mal día. */
  cortesCronico: 3,
  /** Fallas en el histórico para hablar de recurrencia. */
  fallas: 3,
}

/**
 * DÍAS QUE UN FOLIO PUEDE LLEVAR ABIERTO ANTES DE SER UNA ALERTA.
 *
 * Medido con `npm run mide:umbral-ticket` ANTES de escribir el `if`, sobre las
 * 227 cuentas asignadas y con el MRR del GRC —no `cuentas.facturacion`, que da
 * $0 en cuentas que el motor valora en miles—:
 *
 *      >  0 d    52 cuentas (22.9%)   $659,264
 *      >  7 d    44 cuentas (19.4%)   $581,251
 *      > 15 d    29 cuentas (12.8%)   $377,431
 *      > 30 d    16 cuentas ( 7.0%)   $275,124   ← éste
 *      > 45 d     7 cuentas ( 3.1%)   $ 78,670
 *      > 60 d     5 cuentas ( 2.2%)   $ 49,461
 *
 * A 15 días la lista deja de ser trabajable y a 45 se cae a siete cuentas. Y
 * 30 es el MISMO número que ya usan la mesa de `/comunicacion` y el panel de
 * la ficha: un umbral, un significado, en vez de tres cifras que discutir.
 */
export const UMBRAL_TICKET_ABIERTO = 30

/**
 * LA ATENCIÓN TELEFÓNICA. Medida con `scripts/mide-fuentes-sin-alerta.py`
 * ANTES de escribir las dos alarmas, igual que se hizo con la mesa.
 *
 * La curva completa, sobre las 180 cuentas vivas con lectura medible:
 *
 *     tasa >= 10%   147 cuentas (76.2%)   $1,182,237   ← un color de fondo
 *     tasa >= 20%    85 cuentas (44.0%)   $  675,615
 *     tasa >= 30%    42 cuentas (21.8%)   $  423,501
 *     tasa >= 40%    17 cuentas ( 8.8%)   $  191,377   ← éste
 *     tasa >= 50%     8 cuentas ( 4.1%)   $  113,451
 *
 *     >= 10,000 perdidas   11 cuentas (5.7%)   añade 9 y $133,060 sobre el 40%
 *
 * El 40% deja 17 cuentas, el mismo calibre que `sac_fallas_recurrentes` (16,
 * 8.3%). Y el volumen va aparte porque mide otra cosa: Alianza Multimarca
 * pierde 40,935 llamadas con una tasa del 55% y OOAPAS pierde 2,625 con el
 * 99.7%. Con la tasa sola, una cuenta grande que pierde veinte mil al 35% no
 * saldría en ninguna lista.
 */
export const ATENCION = {
  /** Tasa de entrantes que nadie contestó, en porcentaje. */
  tasa: 40,
  /** Perdidas absolutas en la ventana, cuando la tasa no alcanza el umbral. */
  volumen: 10000,
  /** Debajo de esto no se interpreta nada. Lo fija `lib/llamadas-resumen.ts`. */
  volumenMinimo: VOLUMEN_MINIMO,
} as const

/** Umbrales. Están juntos A PROPÓSITO: son la perilla del volumen. */
export const UMBRALES = {
  /** Meses consecutivos a la baja para declarar caída sostenida. */
  mesesCaida: 3,
  /** Pérdida mínima contra el punto de partida, en tanto por uno. */
  caidaMinima: 0.30,
  /** Por debajo de esto no se mira la caída: el ruido de una cuenta chica. */
  consumoMinimoParaMirar: 10,
  /** Desplome: venía de este nivel y cayó por debajo del otro. */
  desplomeDesde: 40,
  desplomeHasta: 10,
  /** Uso crónicamente bajo: nunca pasó de esto en todo el periodo. */
  usoBajo: 15,
  /** Le SOBRA plan: nunca pasó de esto, pero sí pasó de `usoBajo`.
   *
   *  Es el techo de la brecha que se considera indicio de downgrade. Por
   *  encima el plan está bien dimensionado — el 93% de la cartera medible
   *  consume por debajo de su plan, así que una alerta sin techo no
   *  distinguiría nada. Tiene que valer lo mismo que el tramo `baja` de
   *  `BRECHA_CONSUMO` en `lib/alertas-veredicto.ts`, que es lo que la ficha
   *  pinta; `scripts/mide-brecha-colores.mjs` falla si se separan. */
  planSobrado: 70,
  /** Debajo de esto el consumo es CERO, no bajo. No es 0 exacto para que un
   *  residuo de punto flotante —0.0000001%— no se lea como uso real. */
  consumoCero: 0.5,
  /** Silencio, contado desde el último contacto que LLEGÓ al cliente. */
  silencioLargo: 60,
  silencioCorto: 30,
  /** Intentos fallidos seguidos para declarar que no hay interlocutor.
   *  Dos, no tres: Biolaboratorio Sadat llevaba cuatro cuando ya era tarde. */
  intentosFallidos: 2,
  /** Rebase: por encima de esto se está cobrando excedente. */
  rebase: 100,
} as const

interface CuentaAlerta {
  id: string
  cid: string | null
  consecutivo: string | null
  empresa: string
  asesor: string | null
  estado: string | null
  facturacion: number | null
  ultimo_contacto: string | null
  observaciones_kam: string | null
  notas: string | null
  contactos_json: unknown
  /* Los datos duros de la ficha. Entran para `sin_datos_auditables`: son los
     campos sin los cuales una auditoría no se puede escribir. */
  giro: string | null
  tamano_empresa: string | null
  servicio: string | null
  activo_desde: string | null
}

const CAMPOS =
  'id, cid, consecutivo, empresa, asesor, estado, facturacion, ultimo_contacto, ' +
  'observaciones_kam, notas, contactos_json, ' +
  'giro, tamano_empresa, servicio, activo_desde'

function diasDesde(fecha: string | null | undefined, hoy: string): number | null {
  if (!fecha) return null
  const f = String(fecha).slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f)) return null
  const a = Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10))
  const b = Date.UTC(+hoy.slice(0, 4), +hoy.slice(5, 7) - 1, +hoy.slice(8, 10))
  return Math.max(0, Math.round((b - a) / 86400000))
}

/* El catálogo de requisitos de ficha vive en `lib/requisitos-ficha.ts`.
   Se movió el 18 nov 2026 TAL CUAL —ni un campo, ni un `critico`, ni un
   dueño— porque el expediente de entrega lo necesita para decidir si una
   activación es «Cuenta» o «Cliente», y al importarlo de aquí arrastraba el
   motor entero y con él `lib/supabase`. Se sigue usando igual. */

function cuantosContactos(v: unknown): number {
  try {
    const arr = Array.isArray(v) ? v : (typeof v === 'string' && v ? JSON.parse(v) : [])
    return Array.isArray(arr) ? arr.length : 0
  } catch { return 0 }
}

const dinero = (n: number) => '$' + Math.round(n).toLocaleString('es-MX')

/**
 * Todas las alertas de la cartera viva, ya ordenadas por prioridad.
 *
 * Lee de fuentes vivas y NO guarda estado: el `id` de cada alerta es estable
 * (`tipo:cuentaId`), así que cuando se agregue la tabla de seguimiento, la
 * misma condición detectada mañana empata con la fila de hoy y la alerta
 * envejece en vez de renacer.
 */
export async function detectarAlertas(
  opciones?: { asesor?: string; cuentaId?: string },
): Promise<Alerta[]> {
  /* `hoyEnMexico()`, NO `hoyLocal()`. Este código corre en el servidor y Vercel
     va en UTC: de 18:00 a 23:59 de México, `hoyLocal()` ya devuelve el día
     siguiente. Cada tarde, durante seis horas, todas las antigüedades salían un
     día infladas y los umbrales se cruzaban una jornada antes de tiempo. Ver
     [[feedback-fechas-zona-mexico]]. */
  const hoy = hoyEnMexico()

  let q = supabaseAdmin.from('cuentas').select(CAMPOS).in('estado', ['activo', 'en_riesgo'])
  if (opciones?.asesor) q = q.eq('asesor', opciones.asesor)
  /* `cuentaId` existe para la FICHA, que necesita el veredicto de UNA cuenta.
     Se filtra aquí arriba y no al final a propósito: todo lo de abajo —radar,
     seguimientos, actividades, cortes— se consulta con `in('cuenta_id', ids)`,
     así que acotar la lista de cuentas acota la corrida entera en vez de
     calcular las 192 para tirar 191. */
  if (opciones?.cuentaId) q = q.eq('id', opciones.cuentaId)
  const { data: cuentasRaw, error } = await q
  if (error) throw error
  /* SÓLO CARTERA ASIGNADA — instrucción de dirección del 16 nov 2026: las
     alertas son «exclusivamente de las cuentas o clientes que se encuentran
     asignados a los asesores».

     HOY NO QUITA NINGUNA —medido: las 649 alertas de producción salen de 189
     cuentas y las 189 tienen asesor— y por eso mismo se escribe: una condición
     que hoy se cumple sola es la que mañana se rompe sin que nadie lo note. Una
     cuenta que entre sin dueño emitiría alertas que nadie puede trabajar, y
     aparecería en el total de riesgo de una mesa en la que no está. Falla
     cerrado, como `lib/dueno.ts`. [[auditoria-acceso-oct2026]] */
  const todas = (cuentasRaw ?? []) as unknown as CuentaAlerta[]
  const cuentas = todas.filter(c => (c.asesor ?? '').trim() !== '')
  if (!cuentas.length) return []

  const ids = cuentas.map(c => c.id)

  /* El corte del Registro de comunicaciones. Es un `import` del repositorio,
     así que no suma ni una consulta ni latencia a este detector; se resuelve
     una vez y no dentro del bucle de cuentas. */
  const barrido = barridoCacheado()

  const [radarRows, segRows, actRows, cortes] = await Promise.all([
    traerPorPaginas<{ cuenta_id: string }>((d, h) =>
      supabaseAdmin.from('radar_respuestas').select('cuenta_id').in('cuenta_id', ids).range(d, h)),
    /* `origen` entra el 9 dic 2026 y SÓLO si la base ya lo tiene: la migración
       es manual y pedir una columna que no existe tumbaría el detector entero.
       El filtro no vive aquí sino dentro de `llegoAlCliente`, que desde hoy
       exige que lo haya escrito la mesa. Sin esa distinción, registrar en esta
       tabla un contacto de Soporte APAGARÍA la alerta de silencio de esa
       cuenta: nadie la habría llamado y desaparecería de la lista de llamadas.
       Ver lib/contacto-cuenta.ts. */
    (async () => {
      const cols = await columnasSeguimiento('cuenta_id, fecha, tipo, resultado, descripcion')
      return traerPorPaginas<{ cuenta_id: string; fecha: string; tipo: string | null;
                        resultado: string | null; descripcion: string | null
                        origen?: string | null }>((d, h) =>
        supabaseAdmin.from('seguimientos')
          .select(cols)
          .in('cuenta_id', ids).range(d, h)
          /* La lista se arma en ejecución, así que supabase-js no infiere la
             fila; `.returns` se la dice sin apagar el chequeo de lo demás. */
          .returns<Array<{ cuenta_id: string; fecha: string; tipo: string | null
                           resultado: string | null; descripcion: string | null
                           origen?: string | null }>>())
    })(),
    /* `tipo`, las dos fechas, `resultado` y `descripcion` entran el 7 oct 2026,
       y no son adorno: sin ellos este detector no podía ver que una actividad
       de tipo `llamada` CERRADA es un contacto real, y acusaba de «nunca
       contactada» a quince cuentas a las que sí se llamó. Ver el detalle en
       `lib/contacto-cuenta.ts`.

       `estado`, `asesor` y `semana_inicio` salen el 8 oct 2026: entraron para
       que `asignada_sin_cerrar` pudiera decir desde cuándo y a nombre de quién,
       y esa alerta ya no existe. Esta consulta ahora sirve a UNA cosa —el reloj
       de contacto— y pide solo lo que esa cosa lee. */
    traerPorPaginas<{ cuenta_id: string; completada: boolean | null
                      tipo: string | null; completada_en: string | null
                      fecha_programada: string | null; resultado: string | null
                      descripcion: string | null }>((d, h) =>
      supabaseAdmin.from('actividades')
        /* En UNA línea: ver `lib/alertas-estado.ts`. */
        .select('cuenta_id, completada, tipo, completada_en, fecha_programada, resultado, descripcion')
        .in('cuenta_id', ids).range(d, h)),
    todosLosCortes(),
  ])

  const conRadar = new Set(radarRows.map(r => r.cuenta_id))

  /* La prosa del equipo, de sus tres fuentes. Los seguimientos ya vienen de la
     consulta de arriba; la ficha aporta `observaciones_kam` y `notas`, que no
     guardan fecha — y eso se DICE en la evidencia en vez de inventar una. */
  const textos: TextoCuenta[] = []
  for (const s of segRows) {
    if (s.cuenta_id && s.descripcion) {
      textos.push({ cuentaId: s.cuenta_id, fecha: String(s.fecha ?? '').slice(0, 10) || null,
                    origen: 'seguimiento', autor: null, texto: s.descripcion })
    }
  }
  for (const c of cuentas) {
    if (c.observaciones_kam) {
      textos.push({ cuentaId: c.id, fecha: null, origen: 'observaciones_kam',
                    autor: c.asesor, texto: c.observaciones_kam })
    }
    if (c.notas) {
      textos.push({ cuentaId: c.id, fecha: null, origen: 'notas',
                    autor: c.asesor, texto: c.notas })
    }

    /* ── EL ASUNTO DE LOS FOLIOS ABIERTOS ────────────────────────────────
     *
     * Entra el 9 dic 2026, y entra AQUÍ y no en un clasificador nuevo.
     *
     * El motivo lo dio Polak. Su folio 114944 lleva 91 días abierto y se
     * titula «Cancelación de servicio y migración de líneas»: el cliente
     * pidió la baja POR ESCRITO. Sin esto, la alerta que lo detecta no es
     * indicio de baja —`esIndicioDeBaja` va por una lista de tipos— y la
     * ficha lo pintaba en ámbar, en la columna «Nos falta a nosotros», sin
     * peso. La petición de baja mejor documentada de la cartera, archivada
     * como un hueco de captura nuestro.
     *
     * Y no vale meter el tipo entero en la lista de indicios: ECODELI tiene
     * un folio abierto que dice «Revisión conmutador», y eso NO es una baja.
     * Lo que decide es el ASUNTO, uno por uno — que es exactamente lo que
     * `senalesEscritas` ya sabe hacer, con su vocabulario, sus negaciones y
     * su descarte de plantillas. Un segundo clasificador aquí sería un
     * espejo que deja de serlo.
     *
     * SÓLO LOS DE CLASE `real`: los volcados de provisión dicen literalmente
     * «Canceled» sin ser una cancelación, y colarlos aquí inventaría seis
     * bajas declaradas con la frase literal de evidencia. */
    const mc = comunicacionesDe(barrido, c.cid)
    if (mc.medible && mc.valor) {
      for (const t of mc.valor.ticketsReales) {
        if (!t.asunto.trim()) continue
        textos.push({
          cuentaId: c.id, fecha: t.abiertoEn ?? null, origen: 'ticket',
          autor: null, texto: t.asunto,
        })
      }
    }
  }
  const escritas = senalesEscritas(textos, opciones?.asesor ?? 'cartera-completa')

  /* ── QUÉ ES UN CONTACTO, Y CUÁNDO LLEGÓ AL CLIENTE ──────────────────────
   *
   * Dos filtros, y el primero importa más que el segundo.
   *
   * 1. SÓLO LOS CANALES CUENTAN. De los 445 seguimientos registrados, 193 son
   *    `nota` y 38 son `ticket`: actividad interna y enlaces a Zoho, no
   *    contacto con nadie. Hasta hoy reiniciaban el reloj del silencio igual
   *    que una llamada, así que escribir una nota diciendo «esta cuenta está
   *    en riesgo» la hacía parecer recién atendida. Quedan 212 contactos de
   *    verdad.
   *
   * 2. DE ESOS, CUÁLES LLEGARON. `resultado` no es un enum —junto a 'exitoso'
   *    y 'sin_respuesta' hay frases escritas a mano—, así que se define lo que
   *    NO llegó y todo lo demás cuenta. Medido: 49 de 212, el 23%.
   *
   * `pendiente` NO basta por sí solo para declarar un fallo, y se comprobó
   * mirando las filas: entre las marcadas así hay una reunión con el cliente y
   * varias notas de trabajo. Lo que delata el fallo es el TEXTO —«no fue
   * posible», «se continuará intentando», «ya no forma parte de la empresa»—,
   * y eso es lo que se busca.
   *
   * El sesgo va a propósito hacia la alarma: tomar un contacto real por
   * fallido cuesta un aviso de más; tomar un fallido por real esconde una
   * cuenta que se está yendo. */
  /* La definición de «llegó al cliente» NO vive aquí: vive en
     lib/contacto-cuenta.ts y la comparten este motor y `getCuentas`. Tenerla
     dos veces fue exactamente lo que produjo que Sección Amarilla saliera con
     96 días en una pantalla y 36 en otra. */

  /** Por cuenta, SÓLO los canales de contacto: el último, el último que LLEGÓ,
   *  y la racha de intentos fallidos consecutivos al final del historial. */
  const porCuenta = new Map<string, typeof segRows>()
  const notasInternas = new Map<string, number>()
  for (const s of segRows) {
    if (!s.cuenta_id || !s.fecha) continue
    if (!CANALES_CONTACTO.has(String(s.tipo ?? '').toLowerCase())) {
      notasInternas.set(s.cuenta_id, (notasInternas.get(s.cuenta_id) ?? 0) + 1)
      continue
    }
    const arr = porCuenta.get(s.cuenta_id) ?? []
    arr.push(s)
    porCuenta.set(s.cuenta_id, arr)
  }
  const ultimoSeg = new Map<string, string>()
  const ultimoEfectivo = new Map<string, string>()
  const rachaFallida = new Map<string, number>()
  for (const [id, arr] of porCuenta) {
    arr.sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)))
    ultimoSeg.set(id, String(arr[arr.length - 1].fecha).slice(0, 10))
    for (const s of arr) {
      if (!llegoAlCliente(s)) continue
      const f = String(s.fecha).slice(0, 10)
      if (f > (ultimoEfectivo.get(id) ?? '')) ultimoEfectivo.set(id, f)
    }
    let n = 0
    for (let i = arr.length - 1; i >= 0 && !llegoAlCliente(arr[i]); i--) n++
    rachaFallida.set(id, n)
  }

  /* ── LAS ACTIVIDADES SAC CERRADAS TAMBIÉN SON CONTACTO ───────────────────
   *
   * Los dos relojes de arriba se arman SÓLO con `seguimientos`, y eso costó
   * caro: 100 de las 192 cuentas vivas no tienen ni un seguimiento de canal
   * real, y QUINCE de ellas tienen una actividad SAC cerrada de llamada —
   * ODONTOPREV, LOGYMEX, Medicall Expert, KW-Pedregal, JAZAK TRUCKS, REJAMEX,
   * ESDIE, CH Desarrollos y siete más, $47,322. El tablero les decía a las
   * asesoras que habían abandonado cuentas a las que sí llamaron.
   *
   * Pasa por el MISMO `llegoAlCliente`: una llamada cerrada con resultado «no
   * contestó» tampoco llegó, venga de donde venga. Y se descartan las que no
   * están cerradas: una actividad programada y no hecha es una intención.
   *
   * La fecha sale de `fecha_programada` porque `completada_en` está vacío en
   * las 87 cerradas de canal — es la semana en que tocaba, no el día exacto, y
   * para un reloj que cuenta en decenas de días no cambia ninguna decisión. */
  for (const a of actRows) {
    if (!a.cuenta_id || !a.completada) continue
    /* `...Actividad` y no `llegoAlCliente`: la `descripcion` de una actividad es
       la plantilla que generamos nosotros, y la de la llamada preventiva dice
       «¿Existe algún ticket pendiente sin respuesta?» — que el filtro leía como
       «el cliente no contestó». 36 llamadas reales de 32 cuentas se caían por el
       texto de su propio libreto. */
    if (!llegoAlClienteActividad(a)) continue
    const f = String(a.completada_en ?? a.fecha_programada ?? '').slice(0, 10)
    if (!f) continue
    if (f > (ultimoSeg.get(a.cuenta_id) ?? '')) ultimoSeg.set(a.cuenta_id, f)
    if (f > (ultimoEfectivo.get(a.cuenta_id) ?? '')) ultimoEfectivo.set(a.cuenta_id, f)
  }
  const nSeguimientos = new Map<string, number>()
  for (const s of segRows) {
    if (!s.cuenta_id) continue
    nSeguimientos.set(s.cuenta_id, (nSeguimientos.get(s.cuenta_id) ?? 0) + 1)
  }

  /* ── EL IMPORTE DE CADA CUENTA, RESUELTO UNA SOLA VEZ ──────────────────
   *
   * Instrucción de dirección: la facturación sale de Gross Revenue, y de ahí
   * se toma lo que a la cuenta le falte. Importa aquí más que en ninguna otra
   * pantalla porque este archivo pondera por dinero: `prioridad()` ordena con
   * él y el TOP 25 se calcula con él. Una cuenta en cero no es una cuenta
   * barata, es una cuenta invisible — se iba al fondo de todas las listas.
   *
   * Medido el 6 oct 2026: 55 cuentas cambian de importe y la cartera viva pasa
   * de $1,884,241 a $2,167,114. Entran cuatro al TOP 25, y la mayor —IMPAS
   * Municipio Chihuahua, $65,640 al mes— figuraba en CERO. */
  const facturacion = await mapaFacturacion()
  const importes = new Map<string, ImporteCuenta>()
  for (const c of cuentas) importes.set(c.id, importeDeCuenta(c, facturacion))
  /** La cuenta tal como la ve el resto del archivo, ya con el importe bueno. */
  const conImporte = (c: CuentaAlerta): CuentaAlerta =>
    ({ ...c, facturacion: importes.get(c.id)?.mrr ?? c.facturacion })

  /* Diez cuentas vivas no tienen importe en NINGUNA fuente. Escribir «$0 al
     mes» en su evidencia sería decir que no valen nada, cuando lo que pasa es
     que no lo sabemos. Se dice con palabras. [[feedback-cero-sin-medicion]] */
  const cuantoPaga = (c: CuentaAlerta): string => {
    const i = importes.get(c.id)
    if (!i || i.origen === 'sin_dato') return 'un importe que no está en ninguna fuente'
    return `${dinero(i.mrr)} al mes`
  }

  /* Las TOP salen del dinero, no de una lista a mano: la lista envejece y
     nadie la actualiza. Ver [[feedback-fuente-unica-cuentas]].

     Y salen de la CARTERA COMPLETA, no de las cuentas que esta llamada cargó.
     Se calculaban aquí mismo sobre `cuentas`, que con un filtro de asesora son
     sólo las suyas: a Fátima «TOP» le significaba sus 25 mayores y al tablero
     las 25 de la empresa, con la misma palabra en los dos sitios. La prioridad
     de una alerta multiplica por 1.6 si la cuenta es TOP, así que el orden de
     la cola de un asesor dependía de a quién pertenecía la cuenta. */
  const top = await topDeCartera(facturacion)

  /* ── LA LECTURA DE LLAMADAS, UNA VEZ POR CUENTA ─────────────────────────
   *
   * `resumenLlamadas` es async por cuenta pero comparte una caché de módulo y
   * una carga en vuelo, así que las 193 peticiones abren el archivo de 2.7 MB
   * UNA sola vez. Se resuelven todas aquí arriba para que el bucle de abajo
   * siga siendo sincrónico: un `await` dentro de un `for` sobre 193 cuentas
   * serializa lo que puede ir junto.
   *
   * Un `null` NO significa que la cuenta atienda bien: significa que no se
   * midió —sin CID, sin fila en el archivo, o menos de 30 entrantes en toda la
   * ventana—. Las dos cosas se distinguen abajo. [[feedback-cero-sin-medicion]] */
  const llamadas = new Map<string, ResumenLlamadas | null>()
  await Promise.all(cuentas.map(async c => {
    llamadas.set(c.id, await resumenLlamadas(c.cid))
  }))

  const alertas: Alerta[] = []
  const add = (tipo: TipoAlerta, c: CuentaAlerta, ev: string, dias: number | null = null) =>
    alertas.push(construirAlerta(tipo, conImporte(c), ev, top.has(c.id), dias))

  for (const c of cuentas) {
    // ── Consumo: la serie de la cuenta, de su propio corte ───────────────
    const serie = (c.cid ? cortes.get(String(c.cid)) : null) ?? []
    const pcts = serie
      .map(x => {
        const b = baseMinutos(x.plan, x.incl)
        return b.base && b.base > 0
          ? { mes: x.mes, pct: (100 * x.cons) / b.base }
          : null
      })
      .filter((x): x is { mes: string; pct: number } => x !== null)
      .sort((a, b) => a.mes.localeCompare(b.mes))
      .slice(-5)

    if (pcts.length < 3) {
      // CEGUERA, y es la más grave: 18 de las 25 TOP caen aquí.
      add('sin_consumo_medible', c,
          c.cid
            ? `El CID ${c.cid} tiene ${pcts.length} de 5 meses con dato de consumo: no `
              + `alcanza para una serie, y factura ${cuantoPaga(c)}.`
            : `La cuenta no tiene CID capturado, así que no cruza con ningún corte: `
              + `${cuantoPaga(c)} sin un solo minuto medible.`)
    } else {
      const ult = pcts[pcts.length - 1]
      const prev = pcts.slice(0, -1)
      const maxPrev = Math.max(...prev.map(p => p.pct))
      const n = UMBRALES.mesesCaida
      const tramo = pcts.slice(-n)
      const bajando = tramo.length === n && tramo.every((p, i) => i === 0 || p.pct < tramo[i - 1].pct)
      const caida = tramo.length === n && tramo[0].pct > 0
        ? (tramo[0].pct - ult.pct) / tramo[0].pct : 0

      if (bajando && tramo[0].pct >= UMBRALES.consumoMinimoParaMirar
          && caida >= UMBRALES.caidaMinima) {
        add('caida_consumo', c,
            `Consumo de ${tramo.map(p => `${p.pct.toFixed(0)}%`).join(' → ')} `
            + `entre ${tramo[0].mes} y ${ult.mes}: ${(caida * 100).toFixed(0)}% menos.`)
      } else if (maxPrev >= UMBRALES.desplomeDesde && ult.pct < UMBRALES.desplomeHasta) {
        add('desplome_consumo', c,
            `Llegó a usar el ${maxPrev.toFixed(0)}% de su plan y en ${ult.mes} usó `
            + `el ${ult.pct.toFixed(0)}%.`)
      } else if (Math.max(...pcts.map(p => p.pct)) < UMBRALES.consumoCero) {
        /* ANTES de `uso_bajo` a propósito: sin esta rama, una cuenta con cero
           minutos salía con la evidencia «nunca pasó del 0% de su plan», que
           es una frase sin sentido y una severidad equivocada. */
        add('consumo_cero', c,
            `Cero minutos consumidos en los ${pcts.length} meses medidos `
            + `(${pcts[0].mes} a ${ult.mes}), y paga ${cuantoPaga(c)}.`)
      } else if (Math.max(...pcts.map(p => p.pct)) < UMBRALES.usoBajo) {
        add('uso_bajo', c,
            `Nunca pasó del ${Math.max(...pcts.map(p => p.pct)).toFixed(0)}% de su plan en `
            + `${pcts.length} meses, y paga ${cuantoPaga(c)}.`)
      } else if (Math.max(...pcts.map(p => p.pct)) < UMBRALES.planSobrado) {
        /* DESPUÉS de `uso_bajo` y ANTES de `rebasa_bolsa`. Al ir en la misma
           cadena `if/else if`, una cuenta cae en UNO solo de los cubos, y pasar
           de aquí a `uso_bajo` es el mismo episodio empeorando —los dos son
           condición `consumo`— y no una alerta nueva. */
        const pico = Math.max(...pcts.map(p => p.pct))
        add('plan_sobrado', c,
            `Nunca pasó del ${pico.toFixed(0)}% de su plan en ${pcts.length} meses: `
            + `le sobra el ${(100 - pico).toFixed(0)}% de la bolsa que paga, `
            + `y paga ${cuantoPaga(c)}.`)
      } else if (ult.pct > UMBRALES.rebase) {
        add('rebasa_bolsa', c,
            `En ${ult.mes} consumió el ${ult.pct.toFixed(0)}% de su bolsa: el excedente se cobra.`)
      }
    }

    /* ── Contacto ─────────────────────────────────────────────────────────
     *
     * El reloj del silencio lo reinicia un contacto que LLEGÓ al cliente, no
     * cualquier renglón del historial. Medido el 6 oct 2026: con el criterio
     * viejo había 25 cuentas en silencio largo; con éste aparecen 9 más que
     * estaban tapadas por actividad que nunca alcanzó a nadie —$53,640 de MRR,
     * entre ellas SW Sapien, contactada «hace 11 días» y sin un contacto real
     * desde hace 90—. */
    const racha = rachaFallida.get(c.id) ?? 0
    const fEfectivo = ultimoEfectivo.get(c.id) ?? null
    /* `cuentas.ultimo_contacto` NO se usa, ni siquiera como último recurso.
     *
     * Esa columna la escribe el cierre de CUALQUIER actividad, incluidas las
     * que no hablan con nadie: `app/api/actividades/[id]/route.ts` pone
     * `ultimo_contacto = hoy` también al cerrar una de tipo `validacion`,
     * `analisis`, `kam`, `tickets` o `pagos`. O sea que revisar unos datos
     * marcaba la cuenta como contactada hoy.
     *
     * Y no se pierde nada al soltarla: esa misma ruta —y `/api/seguimientos`—
     * insertan SIEMPRE la fila en `seguimientos` antes de tocar la columna, así
     * que `seguimientos` es un superconjunto. La columna sólo añadía ruido.
     * Fuente única, ver [[feedback-fuente-unica-cuentas]]. */
    const fCualquiera = ultimoSeg.get(c.id) ?? null
    const dEfectivo = diasDesde(fEfectivo, hoy)
    const dCualquiera = diasDesde(fCualquiera, hoy)

    if (dCualquiera === null) {
      /* Se dice lo que se sabe Y lo que no. Son 100 de las 192 cuentas vivas,
         y en 49 de ellas la ficha SÍ trae una fecha en `ultimo_contacto`. Esa
         fecha no prueba una conversación —la escribe también el cierre de una
         tarea de validación— pero tampoco prueba lo contrario. Callarla sería
         acusar; darla por buena sería lo que veníamos haciendo. Se enseña y se
         dice de dónde viene. Ver [[feedback-contexto-ia-sin-huecos]]. */
      const nNotas = notasInternas.get(c.id) ?? 0
      const trozos: string[] = [
        `Cero contactos registrados por un canal real —ni llamada, ni correo, `
        + `ni WhatsApp, ni reunión— en una cuenta de ${cuantoPaga(c)}.`,
      ]
      if (nNotas > 0) {
        trozos.push(`Hay ${nNotas} ${nNotas === 1 ? 'nota interna' : 'notas internas'}, `
                    + `que documentan la cuenta pero no son haber hablado con ella.`)
      }
      if (c.ultimo_contacto) {
        trozos.push(`La ficha marca ${String(c.ultimo_contacto).slice(0, 10)} como último `
                    + `contacto, pero esa fecha la escribe también el cierre de tareas `
                    + `internas: no acredita una conversación.`)
      }
      add('nunca_contactada', c, trozos.join(' '))
    } else if (racha >= UMBRALES.intentosFallidos) {
      const desde = (porCuenta.get(c.id) ?? []).slice(-racha)[0]
      const dDesde = diasDesde(desde ? String(desde.fecha).slice(0, 10) : null, hoy)
      add('sin_interlocutor', c,
          `${racha} intentos de contacto seguidos sin que nadie respondiera, `
          + `desde el ${desde ? String(desde.fecha).slice(0, 10) : '—'}`
          + (dDesde !== null ? ` (hace ${dDesde} días)` : '')
          + `. El último que llegó al cliente fue `
          + (fEfectivo ? `el ${fEfectivo}.` : 'ninguno de los registrados.'),
          dDesde)
    } else {
      // Si nunca hubo uno efectivo, el reloj corre desde el intento: no se
      // premia con un reloj a cero a quien marcó y no le contestaron.
      const d = dEfectivo ?? dCualquiera
      const base = fEfectivo ?? fCualquiera
      const matiz = fEfectivo && fCualquiera && fEfectivo !== fCualquiera
        ? ` Hubo actividad más reciente —el ${fCualquiera}—, pero no llegó al cliente.`
        : ''
      if (d > UMBRALES.silencioLargo) {
        add('silencio_60', c, `Último contacto que llegó al cliente: ${base}, `
            + `hace ${d} días.${matiz}`, d)
      } else if (d > UMBRALES.silencioCorto) {
        add('silencio_30', c, `Último contacto que llegó al cliente: ${base}, `
            + `hace ${d} días.${matiz}`, d)
      }
    }

    // ── Ceguera de ficha ─────────────────────────────────────────────────
    if (!conRadar.has(c.id)) {
      add('sin_radar', c,
          `0 de 12 preguntas del Radar respondidas, en una cuenta de `
          + `${cuantoPaga(c)}.`)
    }
    if (cuantosContactos(c.contactos_json) === 0) {
      add('sin_contactos', c,
          `Cero contactos capturados en una cuenta de ${cuantoPaga(c)}.`)
    }
    if (!(c.observaciones_kam ?? '').trim()) {
      const ns = nSeguimientos.get(c.id) ?? 0
      add('sin_ficha', c,
          `Cero observaciones del KAM en una cuenta de ${cuantoPaga(c)}, `
          + `con ${ns} ${ns === 1 ? 'seguimiento' : 'seguimientos'} en el historial.`)
    }

    /* ── Lo que falta para poder AUDITARLA ────────────────────────────────
     * Dispara sólo si falta un campo CRITICO. Los opcionales que falten se
     * nombran en la misma evidencia para que una sola visita cierre todo —
     * pero no encienden la alerta por su cuenta.
     *
     * La evidencia dice LOS NOMBRES y SUS DUEÑOS, no un conteo. «Faltan 3
     * campos» obliga a entrar a averiguar cuáles, y lo que no se lee de un
     * golpe no se atiende. [[feedback-contexto-ia-sin-huecos]] */
    const faltan = REQUISITOS_FICHA.filter(r => !r.hay(c))
    if (faltan.some(r => r.critico)) {
      const criticos = faltan.filter(r => r.critico)
      const opcionales = faltan.filter(r => !r.critico)

      /* «giro o sector, servicio contratado y tamaño» — con «y» antes del
         último, que es como se escribe una enumeración en español. Una lista
         separada sólo por comas se lee como un formulario. */
      const nombres = (rs: typeof faltan) => {
        const e = rs.map(r => r.etiqueta)
        return e.length <= 1
          ? (e[0] ?? '')
          : `${e.slice(0, -1).join(', ')} y ${e[e.length - 1]}`
      }

      /* Los dueños van UNA VEZ al final, no detrás de cada campo. La primera
         versión los repetía —«giro o sector, servicio contratado (el asesor)
         … tamaño de empresa (el asesor)»— y leerla en pantalla fue lo que lo
         destapó: ninguna prueba de datos iba a cazarlo. */
      const duenos = Array.from(new Set(faltan.map(r => r.dueno)))
      const uno = criticos.length === 1

      /* La evidencia NO repite el título. Abría con «No se puede auditar:» y
         el título ya dice «Faltan datos para poder auditarla» — leído en la
         pantalla, una línea decía dos veces lo mismo antes de llegar al dato.
         La evidencia empieza donde el título termina. */
      add('sin_datos_auditables', c,
          `La ficha no tiene ${nombres(criticos)}. `
          + `Factura ${cuantoPaga(c)}.`
          + (opcionales.length ? ` De paso falta ${nombres(opcionales)}.` : '')
          + ` Sin ${uno ? 'ese dato' : 'esos datos'} no hay contra qué comparar `
          + `sus llamadas, su consumo ni su deterioro: el análisis sería `
          + `opinión. Lo requisita ${duenos.join(' y ')}.`)
    }

    /* ── Lo que el equipo YA ESCRIBIÓ ─────────────────────────────────────
     * La única alerta cuya evidencia es una CITA. Las guardas que evitan los
     * falsos positivos viven en lib/senal-escrita.ts, y las cinco salieron de
     * mirar el texto real, no de imaginarlo. */
    const se = escritas.get(c.id)
    if (se) {
      /* DE DÓNDE SALE LA CITA, y ahora importa más que antes.
         Los tres orígenes viejos son cosas que escribió el EQUIPO, así que
         «Escrito el …» bastaba. Un asunto de folio no lo escribió el equipo:
         decir «Escrito en la ficha» sobre «Cancelación de servicio» pondría
         en nuestra boca una frase del cliente, y es la diferencia entre «un
         compañero anotó que podría irse» y «el cliente abrió un folio para
         irse». El asesor va a usar esa frase delante del cliente. */
      const donde = se.origen === 'ticket' ? 'Asunto de un folio abierto'
                  : se.origen === 'notas'  ? 'Escrito en las notas'
                  : 'Escrito en la ficha'
      const cuando = se.fecha
        ? (se.origen === 'ticket'
            ? `Folio abierto el ${se.fecha}`
            : `Escrito el ${se.fecha}` + (se.autor ? ` por ${se.autor}` : ''))
        : donde + (se.autor ? ` por ${se.autor}` : '') + ' (sin fecha)'
      const d = diasDesde(se.fecha, hoy)
      add(se.tipo, c,
          `${cuando}${d !== null ? `, hace ${d} días` : ''}: «${se.frase}»`,
          d)
    }

    /* Aquí vivía la familia ABANDONO: `asignada_sin_cerrar` y `nunca_asignada`.
       Se retiraron el 8 oct 2026 con el generador SAC. Las dos medían nuestra
       contabilidad del lote, no la cuenta: la primera pedía cerrar una
       actividad en una pantalla que ya borramos, la segunda prometía una cola
       que ya no drena. «Nadie está cuidando esta cuenta» lo dice ahora el motor
       de veredictos con `no_la_vemos` y `sin_auditar`, sobre el cliente.

       Lo que NO se fue: el bucle de arriba que mete las actividades cerradas de
       canal en el reloj de contacto. Esas 87 filas son evidencia de que alguien
       llamó, y son la razón por la que el tablero dejó de acusar a 32 cuentas
       de abandono cuando sí se les había llamado. */

    /* ── LA MESA DE AYUDA ──────────────────────────────────────────────────
     *
     * Dirección, 9 oct 2026: «reforzar, robustecer las alarmas de las cuentas,
     * darles mayor peso a tus hallazgos».
     *
     * Hasta hoy el detector no abría `lib/mesa-ayuda.ts` ni una vez. Medido el
     * mismo día: el `health_score` correlaciona con `fallas` en +0.121 y con
     * `tickets` en +0.098 —EN POSITIVO—, porque no existe ninguna ruta de
     * código de la mesa al número. GRUPO TORRES CORZO arrastra el folio 106428
     * escalado 155 días, 156 sin que nadie lo mueva, sobre $316,541 al mes, y
     * salía en el lugar 16 del tablero.
     *
     * LOS TRES SON EXCLUYENTES, y en ese orden, porque comparten grupo de
     * episodio (`CONDICION[...] = 'mesa'`) y dentro de un grupo los tipos
     * tienen que serlo: son la misma historia empeorando. Crónico gana a
     * vencido porque arrastrarlo veinte cortes dice más que tenerlo hoy. */
    const mesa = mesaDeCuenta(c.cid)
    const peor = mesa.peor

    /* El folio ABIERTO más viejo que vio el conector, si la cuenta entró en el
       barrido. Una cuenta NO barrida no es una cuenta sin tickets: por eso se
       pregunta por `medible` y, si no lo es, aquí no se enciende nada — el
       panel de la ficha ya dice con palabras por qué no se midió.
       [[feedback-cero-sin-medicion]] */
    const ticketViejo = (() => {
      const m = comunicacionesDe(barrido, c.cid)
      if (!m.medible || !m.valor) return null
      let top: { folio: string; dias: number; estado: string; asunto: string } | null = null
      for (const t of m.valor.ticketsReales) {
        /* Un folio sin fecha NO vale 0 días: se deja fuera del cálculo de
           antigüedad en vez de contarlo como abierto hoy. */
        if (t.dias === null) continue
        if (!top || t.dias > top.dias) {
          top = { folio: t.folio, dias: t.dias, estado: t.estado, asunto: t.asunto }
        }
      }
      return top
        ? { ...top, otros: m.valor.ticketsReales.length - 1 }
        : null
    })()
    if (mesa.cortesConVencidos >= MESA.cortesCronico && mesa.cortesTotales > 0) {
      add('sac_atraso_cronico', c,
          `Aparece con tickets vencidos en ${mesa.cortesConVencidos} de los `
        + `${mesa.cortesTotales} cortes de la mesa`
        + (peor
            ? `. Hoy el peor es el folio ${peor.folio} con ${peor.diasSLA} días fuera `
              + `de SLA y ${peor.diasSinMover} sin que nadie lo mueva (${peor.estado})`
            : `. Hoy no tiene ninguno abierto`)
        + `. Corte del ${mesa.fechaCorte}`,
          peor?.diasSLA ?? null)
    } else if (peor) {
      add('sac_fuera_sla', c,
          `Folio ${peor.folio} con ${peor.diasSLA} días fuera de SLA y `
        + `${peor.diasSinMover} sin que nadie lo mueva (${peor.estado}`
        + (peor.responsable ? `, ${peor.responsable}` : '') + `). `
        + `«${peor.asunto}». Corte del ${mesa.fechaCorte}`,
          peor.diasSLA)
    } else if (ticketViejo && ticketViejo.dias > UMBRAL_TICKET_ABIERTO) {
      /* ── EL FOLIO ABIERTO QUE NUESTRA FUENTE NO PUEDE VER ───────────────
       *
       * Va DESPUÉS de los dos de SLA porque aquéllos traen una medición de la
       * mesa —cuántos días fuera de compromiso— y éste sólo trae la EDAD. Y va
       * ANTES de `sac_fallas_recurrentes` porque un folio abierto HOY pesa más
       * que un conteo del histórico.
       *
       * El dato sale del barrido del Registro de comunicaciones, que es un
       * `import` del repositorio: ni una consulta más en el detector. */
      add('ticket_abierto_sin_cierre', c,
          `Folio ${ticketViejo.folio} abierto desde hace ${ticketViejo.dias} días `
        + `(${ticketViejo.estado}). «${ticketViejo.asunto}»`
        + (ticketViejo.otros > 0
            ? `. Y ${ticketViejo.otros} folio${ticketViejo.otros === 1 ? '' : 's'} `
              + `abierto${ticketViejo.otros === 1 ? '' : 's'} más`
            : '')
        + `. El export semanal de Zoho no lo ve: sólo trae tickets cerrados. `
        + `Registro de comunicaciones, corte del ${barrido.cortadoEn}`
        /* ESTA RAMA DESPLAZA A `sac_fallas_recurrentes` —medido: 4 de las 16,
           entre ellas Polak y Tech People— porque son excluyentes dentro del
           grupo `mesa`. El orden es el correcto: una petición de baja abierta
           91 días pesa más que un conteo del histórico. Pero si la evidencia
           no dijera lo de las fallas, esa información desaparecería de la
           pantalla sin que nadie lo notara, que es exactamente como se pierde
           un dato en este proyecto. Así que se conserva aquí dentro. */
        + (() => {
            const tk = ticketStatsCuenta(c.cid ?? null, c.empresa)
            return tk.fallas >= MESA.fallas
              ? `. Además arrastra ${tk.fallas} fallas del servicio en el `
                + `histórico de la mesa, sobre ${tk.total} tickets atendidos`
              : ''
          })(),
          ticketViejo.dias)
    } else {
      /* Las fallas son del histórico de la mesa, NO de una ventana de 60 días:
         `ticketStatsCuenta` no la publica. Se dice así en la evidencia, porque
         «3 fallas en 60 días» y «3 fallas en el histórico» no son lo mismo y la
         diferencia la discute el cliente. */
      const tk = ticketStatsCuenta(c.cid ?? null, c.empresa)
      if (tk.fallas >= MESA.fallas) {
        add('sac_fallas_recurrentes', c,
            `${tk.fallas} fallas del servicio registradas en el histórico de la `
          + `mesa, sobre ${tk.total} tickets atendidos`
          + (tk.ultima ? `. El último, el ${tk.ultima}` : ''))
      }
    }

    /* ── LA ATENCIÓN TELEFÓNICA ───────────────────────────────────────────
     *
     * Instrucción de dirección, 14 oct 2026: «tu objetivo es que nutras las
     * alertas con toda la data que tiene cada cuenta y con la información que
     * se les alimenta».
     *
     * Esta fuente es la más grande de las que el motor ignoraba —180 de 193
     * cuentas vivas con lectura medible, $1,633,640 de MRR institucional— y la
     * auditoría de PROBEMEDIC ya había escrito el diagnóstico: «la atención
     * telefónica se mide bien y se pinta bien, pero no tiene ningún detector
     * que la saque de la ficha. Una cuenta así sólo se descubre si alguien la
     * abre, y nadie abre una cuenta que no sale en ninguna lista». Nueve meses
     * con cuatro de cada diez llamadas sin llegar a una persona, cero alertas.
     *
     * LOS DOS SON EXCLUYENTES y en este orden, porque comparten condición de
     * episodio (`CONDICION[...] = 'atencion'`): la tasa gana al volumen porque
     * dice algo peor —no es que se pierdan muchas, es que se pierden casi
     * todas—. Dentro de un grupo los tipos tienen que ser excluyentes o el
     * episodio se cierra el día que empeora.
     *
     * LO QUE NO SE HACE AQUÍ: señalar la pérdida por destino. Eso está en
     * `lib/llamadas-cuenta.ts`, que sí tiene la matriz, y es lo primero que
     * dice el guion — en PROBEMEDIC el 84.2% de las pérdidas estaba en «(sin
     * destino registrado)» mientras 47,593 llamadas se atendían al 96%. El
     * agregado dispara la alerta; el detalle lo resuelve quien la abre. */
    const ll = llamadas.get(c.id) ?? null
    if (ll) {
      /* El denominador son las ENTRANTES y nada más. La pérdida SALIENTE no se
         suma —marcar y no conectar es normal— y `Self_service` va del lado
         atendido, porque el menú sí resolvió la llamada. Las tres reglas son
         de `lib/llamadas-resumen.ts` y aquí sólo se respetan. */
      if (ll.pctSinContestar >= ATENCION.tasa) {
        add('llamadas_sin_contestar', c,
            `${ll.sinContestar.toLocaleString('es-MX')} de `
          + `${ll.entrantes.toLocaleString('es-MX')} llamadas entrantes `
          + `(${ll.pctSinContestar.toFixed(1)}%) no las contestó nadie, en `
          + `${ll.ventana}. `
          + (ll.menu > 0
              ? `El menú resolvió otras ${ll.menu.toLocaleString('es-MX')} `
                + `(${ll.pctMenu.toFixed(1)}%), que NO cuentan como falla. `
              : '')
          + `Paga ${cuantoPaga(c)}, y quien pierde la llamada es su cliente: `
          + `por eso no se queja.`)
      } else if (ll.sinContestar >= ATENCION.volumen) {
        add('llamadas_perdidas_masivas', c,
            `${ll.sinContestar.toLocaleString('es-MX')} llamadas entrantes sin `
          + `respuesta en ${ll.ventana}. La tasa es del `
          + `${ll.pctSinContestar.toFixed(1)}% —por debajo del `
          + `${ATENCION.tasa}% que enciende la alarma de tasa— pero son `
          + `${ll.sinContestar.toLocaleString('es-MX')} personas que llamaron `
          + `y no hablaron con nadie, sobre `
          + `${ll.entrantes.toLocaleString('es-MX')} entrantes.`)
      }
    }

    /* ── LO QUE DICE LA FACTURACIÓN (16 nov 2026) ─────────────────────────
     *
     * El GRC tenía medido mes a mes quién bajó su MRR y quién entró en churn, y
     * no llegaba aquí. Son los dos únicos tipos que no son un indicio sino una
     * PRUEBA: la factura ya se movió.
     *
     * EXCLUYENTES, y el churn gana. Si facturación ya la da por perdida, que
     * además se hubiera reducido antes es el prólogo de la misma historia y
     * comparten grupo de episodio `facturacion`: contarlas por separado haría
     * envejecer dos episodios de un solo hecho.
     *
     * El mes vivo no cuenta —lo excluye `lib/grc-senal-cuenta.ts`— porque ahí
     * «Churn confirmado» significa cobranza pendiente. [[regla-churn-mes-vencido]] */
    if (MESES_MEDIDOS > 0) {
      const g = senalGrcDe(c.empresa)
      if (g.churn.length) {
        add('churn_facturado', c,
            `El GRC la marca «Churn confirmado» en ${g.churn.join(', ')}, `
          + `${g.churn.length === 1 ? 'un mes CERRADO' : 'meses CERRADOS'} —no en `
          + `el mes vivo, donde eso sólo significa cobranza pendiente—, y en la `
          + `base sigue como ${c.estado === 'en_riesgo' ? 'EN RIESGO' : 'ACTIVA'}. `
          + `Paga ${cuantoPaga(c)}. Una de las dos cosas está mal.`)
      } else if (g.rachaDowngrade >= RACHA_MINIMA) {
        add('downgrade_repetido', c,
            `Downgrade en ${g.downgrade.length} ${g.downgrade.length === 1 ? 'mes' : 'meses'} `
          + `(${g.downgrade.join(', ')}), con ${g.rachaDowngrade} seguidos. `
          + `Son $${Math.round(g.perdidoDowngrade).toLocaleString('es-MX')} de MRR `
          + `que dejó de pagar sobre los ${cuantoPaga(c)} que paga hoy. `
          + `Dos meses consecutivos a la baja no es un cambio de plan: es una `
          + `cuenta renegociándose sola.`)
      }
    }

    /* ── LA OCTAVA FUENTE, que se medía y no encendía nada ─────────────── */
    if (importes.get(c.id)?.origen === 'sin_dato') {
      /* CON CIFRAS, como todas. La primera versión decía «no tiene importe en
         ninguna fuente» y nada más: cero números en una alerta cuyo asunto ES
         un número. Lo cazó `mide-alarmas-sac.py --vivo`, que exige que toda
         evidencia traiga dígitos — una alerta sin su cifra no se puede
         defender ni frente al cliente ni frente al equipo. Aquí la cifra que
         se puede dar es cuál CID se buscó y qué guarda la ficha. */
      add('sin_importe', c,
          (c.cid
            ? `El CID ${c.cid} no aparece en el Gross Revenue Facturación`
            : 'La cuenta no tiene CID con el que buscarla en el Gross Revenue '
              + 'Facturación')
        + ` y su ficha guarda $${(c.facturacion ?? 0).toLocaleString('es-MX')}. `
        + 'Está viva y no pesa en ninguna cifra de dinero del tablero.')
    }
  }

  return alertas.sort((a, b) =>
    b.prioridad - a.prioridad || b.mrr - a.mrr || a.empresa.localeCompare(b.empresa, 'es'))
}
