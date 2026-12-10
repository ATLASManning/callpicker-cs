/**
 * lib/contacto-cuenta.ts — cuándo se habló por última vez con cada cuenta.
 *
 * POR QUÉ EXISTE
 * --------------
 * `cuentas.dias_sin_actividad` vale **0 en las 222 cuentas**. Se siembra en 0 al
 * alta y nadie la sincroniza nunca. Con ese 0:
 *
 *   · la urgencia por inactividad no se dispara jamás;
 *   · las tres acciones de cadencia de `/seguimiento` —«contacto urgente hoy»,
 *     «programar llamada de reactivación», «enviar check-in»— no se emiten
 *     nunca, aunque 99 cuentas pasen de 14 días y 27 de 60;
 *   · la columna «Días sin act.» de la portada muestra `0d` en los diez
 *     renglones, siempre, y sus umbrales de color no se pueden cruzar.
 *
 * Es la columna que debería decir a quién llamar, y dice cero en la lista de
 * llamadas.
 *
 * POR QUÉ SE SUMAN DOS FUENTES Y NO SE TOMA SOLO LA VIVA
 * ------------------------------------------------------
 * La regla de la casa dice que la fuente viva manda sobre la columna guardada.
 * Aquí no alcanza, y está medido (1 oct 2026, 192 cuentas vivas):
 *
 *   · **21 cuentas sin ningún seguimiento registrado SÍ traen
 *     `ultimo_contacto`.** Tomar solo `seguimientos` las dejaría como «nunca
 *     contactada» cuando alguien anotó un contacto real.
 *   · En **32** cuentas el valor guardado es MÁS NUEVO que el último
 *     seguimiento, y en **21** más viejo. No es un espejo desfasado: la columna
 *     tiene información que ninguna fuente viva tiene.
 *
 * Así que el último contacto es **el más reciente de las dos**. Sumar nunca
 * pierde; elegir una sola sí.
 *
 * LO QUE NO ENTRA, Y POR QUÉ
 * --------------------------
 * Las reuniones vinculadas a una cuenta serían una tercera fuente legítima,
 * pero hoy solo 28 de 82 reuniones llevan `cuenta_id` y aportarían **una sola**
 * cuenta de las 63 sin seguimiento. No se añade una consulta a un camino
 * caliente por una fila; cuando la mayoría de las reuniones lleven cuenta, se
 * suma aquí y se mide otra vez.
 *
 * NUNCA DEVUELVE CERO POR NO SABER
 * --------------------------------
 * `null` es «nunca se registró un contacto» y es distinto de «hoy». Son 63 de
 * las 192 cuentas vivas, y pintarlas como `0d` las manda al final de cualquier
 * orden por urgencia — justo las que más falta hacen.
 */
import {
  supabaseAdmin, traerPorPaginas, esTablaInexistente, esColumnaInexistente,
} from './supabase'
import { ahoraEnMexico, fechaLocal } from './fecha-local'
/* La regla de qué reunión es CON el cliente vive en un solo sitio y la
   importan el formulario, la API y —desde el 12 oct— este reloj. Copiar
   `tipo === 'cliente'` aquí sería volver a sembrar el bug que ese archivo
   documenta. */
import { esConElCliente } from './reuniones-tipo'

/** «YYYY-MM-DD» de un valor que puede ser `date` o `timestamptz`.
 *
 *  `seguimientos.fecha` es `timestamptz` con un DÍA guardado dentro: quien
 *  escribe manda `hoyEnMexico()` y Postgres lo deja en medianoche UTC. Es la
 *  misma distinción que documenta `textoFecha` en lib/fecha-local.ts — una
 *  medianoche UTC exacta es un día escrito; cualquier otra hora, un instante. */
function diaDe(valor: string | null | undefined): string | null {
  const s = String(valor ?? '')
  if (!s) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s
  if (/^\d{4}-\d{2}-\d{2}T00:00:00(\.0+)?(Z|\+00:?00)$/.test(s)) return s.slice(0, 10)
  const d = new Date(s)
  if (isNaN(d.getTime())) return null
  return fechaLocal(ahoraEnMexico(d))
}

/**
 * El día del último contacto de cada cuenta, por `cuenta_id`.
 *
 * @param guardado  lo que trae `cuentas.ultimo_contacto`, por id. Se fusiona
 *                  con los seguimientos quedándose con la fecha mayor.
 */
/* ── CONTACTO ≠ ACTIVIDAD, y el tablero los estaba llamando igual ─────────
 *
 * Dirección, 6 oct 2026: «Los días sin contacto no coinciden. Sección Amarilla
 * aparece con 96 días en un lugar y 36 en otro. Tech People aparece como
 * "nunca contactada" y también con 46 días». Medido: 102 de las 192 cuentas
 * vivas daban distinto según la pantalla.
 *
 * No era un error de cálculo: eran DOS CONCEPTOS compartiendo nombre.
 *
 *   actividad  cualquier renglón del historial, notas y tickets incluidos.
 *              Dice hace cuánto que alguien TOCÓ la cuenta.
 *   contacto   una llamada, un correo, un WhatsApp o una reunión que además
 *              LLEGÓ al cliente. Dice hace cuánto que HABLAMOS con él.
 *
 * Y los dos campos ya existían con el nombre correcto —`dias_sin_actividad` y
 * `dias_sin_contacto`—; lo que pasaba es que se llenaban con lo mismo.
 *
 * De 445 seguimientos, 193 son `nota` y 38 `ticket`: actividad interna. De los
 * 212 que sí son canales, 49 no llegaron. Escribir una nota que dice «esta
 * cuenta está en riesgo» no es haber hablado con ella — y así se perdió
 * Biolaboratorio Sadat.
 *
 * Estas dos constantes son LA definición, y las importa también el motor de
 * alertas: mientras vivan en un solo sitio no pueden volver a divergir.
 */
export const CANALES_CONTACTO: ReadonlySet<string> = new Set([
  'llamada', 'whatsapp', 'email', 'correo', 'reunion', 'visita', 'videollamada',
])

const RX_NO_LLEGO = new RegExp([
  'sin[_ ]respuesta', 'sin[_ ]?[eé]xito', 'no contest', 'fuera de servicio',
  'buz[óo]n', 'no se (?:obtuvo|ha obtenido) respuesta', 'intentos? de contacto',
  'no (?:fue|ha sido) posible', 'se continuar[áa] intentando', 'pendiente de respuesta',
  'ya no (?:forma parte|labora|trabaja|est[áa] en)', 'dej[óo] de laborar',
].join('|'), 'i')

/** ¿Este seguimiento llegó al cliente? Sólo los canales, y sólo los que no
 *  declaran haber fallado. `resultado` no es un enum: junto a 'exitoso' hay
 *  frases escritas a mano, así que se define lo que NO llegó. */
export function llegoAlCliente(
  s: {
    tipo?: string | null; resultado?: string | null; descripcion?: string | null
    origen?: string | null
  },
): boolean {
  /* EL ORIGEN SE MIRA PRIMERO, y es deliberado que ésta —la función que todo
     el mundo llama— sea la ESTRICTA. Ver `esDeLaMesa` abajo. */
  if (!esDeLaMesa(s)) return false
  return alcanzoAlCliente(s)
}

/**
 * ¿LO ESCRIBIÓ LA MESA? · 9 dic 2026
 *
 * `seguimientos.origen` dice quién registró el contacto. **La ausencia es
 * `kam`**, y eso no es un valor por defecto cómodo: las 616 filas que existen
 * hoy son de la mesa —`asesor` sólo trae a Fátima, Claudia, Dan y Erick—, así
 * que tratarlas como KAM es el dato. Por eso esto da la respuesta correcta
 * tanto ANTES como DESPUÉS de correr la migración.
 */
export function esDeLaMesa(s: { origen?: string | null }): boolean {
  const o = String(s.origen ?? '').trim().toLowerCase()
  return o === '' || o === 'kam'
}

/**
 * ¿ALCANZÓ AL CLIENTE, lo escribiera quien lo escribiera?
 *
 * LA DISTINCIÓN QUE JUSTIFICA LAS DOS FUNCIONES, y es la misma que ya está
 * dibujada en el panel de comunicaciones de la ficha:
 *
 *   · ¿Habló ALGUIEN de Callpicker con el cliente?  → una llamada de Soporte
 *     SÍ cuenta. El asesor tiene que leerla antes de marcar.
 *   · ¿Habló LA MESA con el cliente?                → no cuenta, y por eso el
 *     reloj de silencio no se reinicia.
 *
 * POR QUÉ LA ESTRICTA SE QUEDA CON EL NOMBRE BONITO
 * -------------------------------------------------
 * Porque el fallo es silencioso. Si `llegoAlCliente` fuera la permisiva, el
 * próximo lector que se escriba la llamaría sin pensarlo y volvería a apagar
 * las alertas de silencio con registros de Soporte: ninguna prueba fallaría,
 * ninguna pantalla se rompería, y 55 cuentas saldrían de la lista de llamadas
 * sin que nadie las llamara. El valor por defecto de una función tiene que ser
 * el seguro; la excepción se pide por su nombre, y el nombre dice que es a
 * propósito. [[feedback-probar-al-reves]]
 *
 * Sólo la usan los DOS sitios que no deben filtrar: el bloque «qué cambió con
 * lo que capturamos» —un registro de Soporte sí es algo que pasó— y el
 * contexto de Atlas, donde esconder el origen es exactamente el hueco que
 * rellena inventando. [[feedback-contexto-ia-sin-huecos]]
 */
export function alcanzoAlCliente(
  s: { tipo?: string | null; resultado?: string | null; descripcion?: string | null },
): boolean {
  if (!CANALES_CONTACTO.has(String(s.tipo ?? '').toLowerCase())) return false
  const r = String(s.resultado ?? '').trim().toLowerCase()
  if (r === 'sin_respuesta') return false
  return !(RX_NO_LLEGO.test(r) || RX_NO_LLEGO.test(String(s.descripcion ?? '')))
}

/** Los seis valores que admite `seguimientos.origen`. Espejo del CHECK de
 *  `scripts/migracion-seguimientos-origen.sql`: si cambia allá, cambia aquí. */
export const ORIGENES_SEGUIMIENTO = [
  'kam', 'soporte', 'ventas', 'facturacion', 'provision', 'conector',
] as const
export type OrigenSeguimiento = typeof ORIGENES_SEGUIMIENTO[number]

/** Cómo se nombra cada origen en pantalla. Nunca se enseña el valor crudo. */
export const ETIQUETA_ORIGEN: Record<string, string> = {
  kam: 'la mesa de Customer Success',
  soporte: 'la mesa de ayuda',
  ventas: 'el equipo comercial',
  facturacion: 'facturación',
  provision: 'provisión',
  conector: 'el Registro de comunicaciones',
}

/* ── ¿EXISTE YA LA COLUMNA? ───────────────────────────────────────────────
 *
 * La migración es un paso MANUAL en Supabase, así que hay una ventana en la
 * que el código está desplegado y la columna no está. Pedir `origen` en ese
 * hueco devuelve 42703 y **tumba las nueve consultas que leen la tabla**: el
 * reloj de contacto, el detector de alertas, el score relacional, el radar y
 * la ficha. Un tablero caído por una migración pendiente.
 *
 * Así que se pregunta UNA vez por proceso y se recuerda. Si no está, se lee
 * sin la columna y todo queda en `kam` — que para las 616 filas de hoy es la
 * verdad, no un apaño.
 *
 * NO SE RECUERDA EL FALLO AJENO: si la sonda falla por otra cosa —red, permiso,
 * la base caída— se contesta «no hay columna» para esta llamada pero no se
 * guarda. Cachear un error transitorio dejaría el proceso entero leyendo sin
 * origen hasta el siguiente despliegue, que es justo el fallo silencioso que
 * esta columna existe para evitar. */
let _tieneOrigen: boolean | null = null

export async function seguimientosTienenOrigen(): Promise<boolean> {
  if (_tieneOrigen !== null) return _tieneOrigen
  const { error } = await supabaseAdmin.from('seguimientos').select('origen').limit(1)
  if (!error) { _tieneOrigen = true; return true }
  if (esColumnaInexistente(error)) { _tieneOrigen = false; return false }
  return false
}

/** La lista de columnas, con `origen` sólo si la base ya lo tiene. */
export async function columnasSeguimiento(base: string): Promise<string> {
  return (await seguimientosTienenOrigen()) ? `${base}, origen` : base
}

/** Sólo para las pruebas: olvida lo que se sondeó. */
export function olvidaSondaOrigen(): void { _tieneOrigen = null }

/**
 * Lo mismo, para una ACTIVIDAD SAC. La diferencia es cuál texto se juzga, y no
 * es un detalle: ignorarla dejó a 32 cuentas marcadas como nunca contactadas.
 *
 * En un `seguimiento`, `descripcion` es lo que ESCRIBIÓ la persona, así que
 * mirarla para decidir si la llamada llegó es correcto.
 *
 * En una `actividad`, `descripcion` es la PLANTILLA que generó el sistema — el
 * guion de lo que hay que preguntar. Y la plantilla de la llamada preventiva
 * dice literalmente «¿Existe algún ticket pendiente **sin respuesta**?», que
 * `RX_NO_LLEGO` reconoce como «el cliente no contestó». Resultado: la llamada
 * de ODONTOPREV cuyo resultado empieza «Se establece contacto con Guillermo
 * Cisneros, responsable de la cuenta» se descartaba por el texto de su propio
 * libreto.
 *
 * Medido el 8 oct 2026: de las 87 actividades cerradas de canal real, 36 se
 * caían SÓLO por la plantilla —las 36 por la misma frase— y con ellas 32
 * cuentas. Así que aquí se juzga únicamente el `resultado`, que es lo que la
 * asesora escribió de vuelta.
 */
export function llegoAlClienteActividad(
  a: { tipo?: string | null; resultado?: string | null },
): boolean {
  return llegoAlCliente({ tipo: a.tipo, resultado: a.resultado, descripcion: null })
}

/**
 * El último contacto que LLEGÓ al cliente, por cuenta.
 *
 * No mezcla `cuentas.ultimo_contacto`: esa columna la escribe el cierre de
 * cualquier actividad —incluidas las de `validacion`, que no hablan con
 * nadie—, así que revisar unos datos marcaba la cuenta como contactada.
 *
 * ── PERO `seguimientos` NO ES TODO, Y DARLO POR HECHO ACUSÓ A TRES PERSONAS ─
 *
 * Al soltar `ultimo_contacto` escribí que «esa misma ruta inserta SIEMPRE la
 * fila en `seguimientos` antes de tocar la columna, así que `seguimientos` es
 * un superconjunto». **Es falso**, y lo desmintió una auditoría del 7 oct 2026
 * que yo mismo lancé. Medido contra la base:
 *
 *   · 100 de las 192 cuentas vivas ($573,465) no tienen NI UN seguimiento de
 *     canal real, así que el motor las marcaba «nunca contactada».
 *   · De ésas, **QUINCE tienen una actividad SAC CERRADA de llamada o reunión**
 *     — ODONTOPREV, LOGYMEX, Medicall Expert, KW-Pedregal, JAZAK TRUCKS,
 *     REJAMEX, ESDIE, CH Desarrollos y siete más, $47,322 entre ellas.
 *
 * O sea: el tablero le decía a Claudia, a Dan y a Fátima que habían abandonado
 * cuentas a las que sí llamaron, y lo decía con una cifra de dinero al lado. Un
 * detector que acusa en falso se desactiva solo — dejan de creerle.
 *
 * `actividades` entra como TERCERA fuente. Una actividad de tipo llamada,
 * reunión o visita marcada `completada` es contacto real con fecha, exactamente
 * igual que un seguimiento del mismo canal. Lo que NO entra sigue sin entrar:
 * las de `validacion`, las de nota, y cualquiera sin cerrar.
 */
export async function ultimoContactoEfectivoPorCuenta(): Promise<Map<string, string>> {
  /* `origen` sólo si la base ya lo tiene; si no, todo queda en `kam`. Y el
     filtro no se pone en la consulta sino en `llegoAlCliente`: así el día que
     haya filas de Soporte, la lectura es la misma antes y después. */
  const colsSeg = await columnasSeguimiento('cuenta_id, fecha, tipo, resultado, descripcion')
  const [filas, acts] = await Promise.all([
    traerPorPaginas<{ cuenta_id: string; fecha: string
                      tipo: string | null; resultado: string | null
                      descripcion: string | null; origen?: string | null }>(
      /* `.returns<…>()` y no un `as`: con una lista de columnas que se arma en
         tiempo de ejecución, supabase-js no puede inferir la fila y la degrada
         a `GenericStringError[]`. Esto le dice la forma sin apagar el chequeo
         del resto de la consulta. */
      (desde, hasta) => supabaseAdmin
        .from('seguimientos')
        .select(colsSeg)
        .range(desde, hasta)
        .returns<Array<{ cuenta_id: string; fecha: string; tipo: string | null
                         resultado: string | null; descripcion: string | null
                         origen?: string | null }>>(),
    ),
    traerPorPaginas<{ cuenta_id: string | null; tipo: string | null
                      completada: boolean | null; completada_en: string | null
                      fecha_programada: string | null; resultado: string | null
                      descripcion: string | null }>(
      (desde, hasta) => supabaseAdmin
        .from('actividades')
        /* En UNA línea: ver `lib/alertas-estado.ts`. */
        .select('cuenta_id, tipo, completada, completada_en, fecha_programada, resultado, descripcion')
        .range(desde, hasta),
    ),
  ])

  const mapa = new Map<string, string>()
  const anotar = (id: string | null | undefined, dia: string | null) => {
    if (!id || !dia) return
    const previo = mapa.get(id)
    if (!previo || dia > previo) mapa.set(id, dia)
  }

  for (const f of filas) {
    if (!llegoAlCliente(f)) continue
    anotar(f.cuenta_id, diaDe(f.fecha))
  }

  for (const a of acts) {
    /* Sólo las CERRADAS: una actividad programada y no hecha no es un contacto,
       es una intención. Y el mismo filtro de canal y de «no llegó» que se aplica
       a un seguimiento — una llamada cerrada con resultado «no contestó» tampoco
       llegó al cliente, venga de donde venga. */
    if (!a.completada) continue
    /* `...Actividad`, no `llegoAlCliente`: aquí la `descripcion` es la plantilla
       del sistema y juzgarla descartaba 36 llamadas reales. Ver la función. */
    if (!llegoAlClienteActividad(a)) continue
    /* La fecha. `completada_en` sería la buena —cuándo se cerró es cuándo se
       habló— pero **está vacía en las 87 actividades cerradas de canal**, así que
       hoy la que manda siempre es `fecha_programada`. Es la semana en que tocaba
       hacerla, no el día exacto en que se hizo: para un reloj que cuenta en
       decenas de días la diferencia no cambia ninguna decisión, y es mejor que
       declarar «nunca» sobre una llamada que existió. Se intenta primero la
       buena por si algún día empieza a llenarse. */
    anotar(a.cuenta_id, diaDe(a.completada_en) ?? diaDe(a.fecha_programada))
  }

  /* ── `reuniones` ENTRA COMO CUARTA FUENTE (12 oct 2026) ─────────────────
   *
   * Es exactamente el mismo defecto que arregló la entrada de `actividades`,
   * repetido una vez más: hay DOS caminos para el hecho «hablamos con el
   * cliente» —un seguimiento de tipo `reunion` y el módulo Reuniones— y sólo
   * el primero contaba. El módulo Reuniones escribe en su propia tabla, que
   * este reloj nunca abría.
   *
   * MEDIDO el 12 oct 2026 con `scripts/mide-reunion-vs-silencio.py`:
   * 15 reuniones de tipo `cliente` sobre 11 cuentas, $597,111 al mes, con
   * fecha POSTERIOR al último contacto que este reloj reconocía. Siete de
   * esas cuentas traían una alerta de silencio que mentía:
   *
   *   GRUPO TORRES CORZO        «nunca contactada»  · Dan se sentó con ellos
   *                                                   hace 38 días
   *   ETICKET                   «nunca contactada»  · reunión hace 77
   *   REJAMEX, Cintas Cove,     «nunca contactada»  · reunión hace 27
   *     Supreme Resources
   *   Polak Grupo               «72 días»           · reunión hace 10
   *   KIVA                      «49 días»           · reunión hace 13
   *
   * Decirle a un ejecutivo que no ha contactado una cuenta con la que se
   * reunió, y que además capturó la reunión, es la forma más rápida de que
   * deje de creerle al tablero.
   *
   * ── SÓLO LAS DE TIPO `cliente` ─────────────────────────────────────────
   *
   * `esConElCliente` es la regla, y no es un tecnicismo: una junta de
   * estrategia SOBRE una cuenta es contexto real —vive en la ficha— pero el
   * cliente no estuvo en la sala, así que no es contacto. La primera medición
   * de esto no los separaba y contaba 18 reuniones sobre 12 cuentas; tres
   * eran internas, y una de ellas —Renault, que el tablero da por 84 días en
   * silencio— habría quedado marcada como contactada por una sesión nuestra.
   *
   * Y la cuenta tiene que estar vinculada: 54 de las 89 reuniones no lo
   * están, y ésas no alimentan nada aquí ni en ningún otro sitio.
   */
  let reuniones: Array<{ cuenta_id: string | null; fecha: string | null
                         tipo: string | null }> = []
  try {
    reuniones = await traerPorPaginas<{ cuenta_id: string | null
                                        fecha: string | null; tipo: string | null }>(
      (desde, hasta) => supabaseAdmin
        .from('reuniones')
        .select('cuenta_id, fecha, tipo')
        .range(desde, hasta),
    )
  } catch (e) {
    /* La tabla puede no existir todavía en un entorno recién migrado. Que
       falte NO puede tumbar el reloj entero: se sigue con las otras tres
       fuentes, que es exactamente lo que había hasta hoy. */
    if (!esTablaInexistente(e)) throw e
  }

  for (const r of reuniones) {
    if (!r.cuenta_id) continue
    if (!esConElCliente(r.tipo)) continue
    anotar(r.cuenta_id, diaDe(r.fecha))
  }

  return mapa
}

export async function ultimoContactoPorCuenta(
  guardado: Map<string, string | null> = new Map(),
): Promise<Map<string, string>> {
  const filas = await traerPorPaginas<{ cuenta_id: string; fecha: string }>(
    (desde, hasta) => supabaseAdmin
      .from('seguimientos')
      .select('cuenta_id, fecha')
      .range(desde, hasta),
  )

  const mapa = new Map<string, string>()
  const anotar = (id: string | null | undefined, valor: string | null | undefined) => {
    if (!id) return
    const d = diaDe(valor)
    if (!d) return
    const previo = mapa.get(id)
    if (!previo || d > previo) mapa.set(id, d)
  }

  for (const [id, valor] of guardado) anotar(id, valor)
  for (const f of filas) anotar(f.cuenta_id, f.fecha)
  return mapa
}

/**
 * Días desde el último contacto. **`null` = nunca se registró uno.**
 *
 * No devuelve 0 por no saber: un cero sin medición no es un cero, y aquí
 * significaría «hablamos hoy» sobre una cuenta que nadie ha tocado nunca.
 */
export function diasSinContacto(dia: string | null | undefined): number | null {
  if (!dia) return null
  const hoy = fechaLocal(ahoraEnMexico())
  const ms = Date.parse(`${hoy}T00:00:00Z`) - Date.parse(`${String(dia).slice(0, 10)}T00:00:00Z`)
  if (isNaN(ms)) return null
  return Math.max(0, Math.floor(ms / 86400000))
}

/** Cómo se escribe en pantalla, sin inventar un número donde no lo hay. */
export function textoSinContacto(dias: number | null): string {
  if (dias === null) return 'nunca'
  if (dias === 0) return 'hoy'
  return `${dias}d`
}
