// ── Enums ───────────────────────────────────────────────────────────────────
/* `Erick` entra el 15 oct 2026 al sustituir a Claudia Hernández; ella se
   queda en el tipo porque el histórico sigue nombrándola —episodios de alerta
   abiertos a su nombre, tickets que atendió, expedientes que la citan— y esas
   pantallas tienen que poder pintarla. Quién ENTRA al tablero no lo decide
   este tipo, lo decide la lista blanca de `lib/auth.ts`. */
export type Asesor = 'Fátima' | 'Dan' | 'Erick' | 'Claudia'
/** Los cinco niveles de SALUD. Solo aplican a una cuenta que sigue viva. */
export type SemaforoSalud = 'verde' | 'azul' | 'amarillo' | 'naranja' | 'rojo'

/**
 * `inactivo` NO es un nivel de salud: es la ausencia de cuenta viva. Una cuenta
 * cancelada o dormida no tiene semáforo, porque ya no hay servicio que cuidar.
 *
 * Se mantiene FUERA de `SemaforoSalud` a propósito: así las distribuciones y
 * conteos que solo tienen sentido sobre cartera viva (`{verde..rojo}`) siguen
 * siendo exhaustivos y el compilador avisa si alguien intenta meter una cuenta
 * muerta en un reparto de salud. Ver getSemaforoCuenta.
 */
export type Semaforo = SemaforoSalud | 'inactivo'
export type EstadoCuenta = 'activo' | 'en_riesgo' | 'hibernacion' | 'cancelado'
/* `solicitud_cancelacion` (2 nov 2026) no es un canal como los otros ocho: dice
   que el cliente pidió irse o bajar de plan. Arrastra el formato oficial y la
   acción de retención, y NO cuenta como contacto — ver lib/seguimiento-tipos.ts
   y `CANALES_CONTACTO` en lib/contacto-cuenta.ts. */
export type TipoSeguimiento = 'llamada' | 'whatsapp' | 'email' | 'reunion' | 'ticket' | 'nota' | 'demo' | 'upsell' | 'solicitud_cancelacion'
export type TipoOportunidad = 'upsell' | 'crossell'
export type EstadoOportunidad = 'identificada' | 'en_proceso' | 'ganada' | 'perdida' | 'descartada'
export type PrioridadTicket = 'critica' | 'alta' | 'normal' | 'baja'
export type EstadoTicket = 'abierto' | 'en_proceso' | 'resuelto' | 'cerrado'

// ── Ticket stats enriquecidos (viene de la API, no de Supabase) ──────────────
export interface ZohoTicketStats {
  total:  number
  fallas: number
  ultima: string | null
}

// ── Contacto / Servicio (para listas dinámicas) ──────────────────────────────
export interface ContactoCuenta {
  nombre: string
  cargo:  string
  email:  string
  tel:    string
}

export interface ServicioCuenta {
  nombre:      string
  descripcion: string
}

// ── Main Cuenta type ────────────────────────────────────────────────────────
export interface Cuenta {
  id: string
  consecutivo: string
  cid: string | null
  empresa: string
  asesor: Asesor
  facturacion: number
  mrr_zoho?: number | null
  factura_mensual_zoho?: number | null
  semaforo_zoho?: string | null
  segmento_zoho?: string | null

  /* Bloqueo comercial — lo calcula /api/cuentas en el SERVIDOR cruzando los
   * datasets de Churn, para que esos datasets no viajen al navegador.
   *
   * Regla de dirección (9-sep-2026): "si una cuenta está con Churn Confirmado
   * o cancelada debe estar en el apartado Dormidas, pero no se debe eliminar".
   * Estas banderas son TRUE aunque `estado` siga diciendo activo — las fuentes
   * de Churn mandan sobre la columna, que se desactualiza (incidente 24-ago). */
  churn_confirmado?: boolean
  cancelacion_reportada?: boolean
  bloqueo_sac?: boolean
  bloqueo_motivos?: string[]

  servicio: string | null
  activo_desde: string | null

  contacto_nombre: string | null
  contacto_email: string | null
  contacto_tel: string | null
  contacto_cargo: string | null

  tamano_empresa: string | null
  giro: string | null
  total_empleados: string | null
  num_oficinas: string | null
  direccion_fiscal: string | null
  pagina_web: string | null
  zoho_link: string | null
  grupo_empresarial: string | null

  score_actividad: number
  score_adopcion: number
  score_pago: number
  score_relacional: number
  health_score: number

  dias_sin_actividad: number
  llamadas_cambio_pct: number
  llamadas_atendidas_pct: number

  tiene_chat_activo: boolean
  tiene_integracion_api: boolean
  tiene_pago_automatico: boolean
  tiene_ia_voz: boolean
  tiene_ia_chat: boolean
  dashboard_revisado: boolean

  pagos_al_corriente: boolean
  incidencias_pago: number

  /**
   * OBSOLETAS LAS DOS. No decidir nada con ellas (24 Sep 2026).
   *
   * `tickets_abiertos` vale 0 en las 222 cuentas: se siembra al alta y nadie la
   * sincroniza, y aunque se recalcule del export de Zoho sigue dando 0, porque
   * ese export solo trae tickets CERRADOS. Un cero sin medición no es un cero.
   *
   * `tiene_ticket_reincidente` está en `false` en las 222, y tampoco tiene quien
   * la actualice — mientras la auditoría de Finsus documenta 35 tickets del
   * mismo trámite en 8 meses.
   *
   * La fuente viva es `lib/soporte-cuenta.ts`, que cruza el export con los
   * cortes de la mesa de ayuda. Los campos de abajo la transportan hasta la UI.
   */
  tickets_abiertos: number
  tiene_ticket_reincidente: boolean

  /** Tickets FUERA DE SLA en el último corte de la mesa. Esto sí se mide. */
  tickets_vencidos?: number
  /** Días de atraso del peor folio vencido. */
  peor_dias_sla?: number | null
  /** Reincidencia medida: 3+ cortes de la ventana con vencidos. */
  reincide_mesa?: boolean
  /** Fecha del corte del que salen los tres campos anteriores. Un dato sin
   *  fecha se lee como si fuera de hoy, y puede ser del viernes pasado. */
  fecha_corte_mesa?: string | null

  dias_como_cliente: number

  upsell_producto: string | null
  crossell_producto: string | null
  valor_upsell_estimado: number | null

  ultimo_contacto: string | null
  /** Dias desde el ultimo contacto, DERIVADO en `getCuentas` a partir de
   *  `seguimientos` y de la propia columna guardada, quedandose con la fecha
   *  mayor. **`null` = nunca se registro un contacto**, que no es lo mismo que
   *  cero: son 63 de las 192 cuentas vivas. No confundir con
   *  `dias_sin_actividad`, que vale 0 en las 222 y no la actualiza nadie. */
  dias_sin_contacto?: number | null
  proximo_contacto: string | null
  fecha_ultima_llamada: string | null
  nps_score: number | null

  estado: EstadoCuenta
  notas: string | null
  observaciones_kam: string | null

  // Listas dinámicas (JSONB en DB)
  contactos_json: ContactoCuenta[] | null
  servicios_json: ServicioCuenta[] | null

  // Enriquecido por la API (no almacenado en Supabase)
  zoho_tickets?: ZohoTicketStats

  created_at: string
  updated_at: string
}

// ── Seguimiento ──────────────────────────────────────────────────────────────
export interface Seguimiento {
  id: string
  cuenta_id: string
  fecha: string
  tipo: TipoSeguimiento
  descripcion: string | null
  resultado: string | null
  asesor: string | null
  duracion_min: number | null
  created_at: string

  /**
   * QUIÉN REGISTRÓ EL CONTACTO · 9 dic 2026
   *
   * `kam` | `soporte` | `ventas` | `facturacion` | `provision` | `conector`.
   * Opcional en el tipo porque la migración es un paso manual en Supabase y
   * el código tiene que funcionar igual antes y después: la AUSENCIA vale
   * `kam`, y para las 616 filas de hoy eso es el dato, no un apaño.
   *
   * **Sólo `kam` reinicia el reloj de silencio del asesor.** Lo demás son
   * contactos reales con el cliente que el asesor debe leer antes de llamar,
   * pero que no son gestión suya. Ver `esDeLaMesa` en lib/contacto-cuenta.ts
   * y scripts/migracion-seguimientos-origen.sql.
   */
  origen?: string | null

  /* ── LA EVIDENCIA DE UN COMPROMISO DE ATENCIÓN (25 nov 2026) ─────────────
   *
   * Opcionales, y lo son de verdad: de los nueve tipos de seguimiento, los que
   * no son canal de contacto no cierran ninguna alerta y no traen nada de
   * esto. Las columnas son NULLABLE en la base por la misma razón — un NOT NULL
   * habría roto los 445 seguimientos que ya están y los formularios que los
   * escriben. La exigencia la aplica el SERVIDOR cuando viene `alerta_sla_id`,
   * no el esquema: ver `validaSeguimiento` en `lib/alertas-sla.ts`.
   *
   * POR QUÉ SON COLUMNAS Y NO TEXTO DENTRO DE `descripcion`. El patrón de
   * `componerSolicitud` —etiquetas fijas dentro de la prosa— sirve para leer una
   * ficha, y para las métricas de cumplimiento no: «¿cuántas gestiones quedaron
   * sin próximo paso?» sobre prosa es un LIKE, y este repositorio ya midió tres
   * sitios donde un `slice` sobre esa misma prosa publicaba fontanería en vez
   * de contenido. */
  alerta_sla_id?: string | null
  /** Con quién se habló. Una gestión sin interlocutor no es una gestión. */
  contacto_nombre?: string | null
  contacto_puesto?: string | null
  proximo_paso?: string | null
  /** `date`: el próximo paso sin fecha es una intención. */
  proximo_paso_fecha?: string | null
}

// ── Health Score Historial ───────────────────────────────────────────────────
export interface HealthScoreHistorial {
  id: string
  cuenta_id: string
  fecha: string
  health_score: number
  score_actividad: number | null
  score_adopcion: number | null
  score_pago: number | null
  score_relacional: number | null
  semaforo: Semaforo | null
  created_at: string
}

// ── Oportunidad ──────────────────────────────────────────────────────────────
export interface Oportunidad {
  id: string
  cuenta_id: string
  tipo: TipoOportunidad
  producto: string | null
  valor_estimado: number | null
  estado: EstadoOportunidad
  notas: string | null
  fecha_identificacion: string
  fecha_cierre: string | null
  created_at: string
  updated_at: string
}

// ── Ticket ───────────────────────────────────────────────────────────────────
export interface Ticket {
  id: string
  cuenta_id: string
  titulo: string
  descripcion: string | null
  tipo: string | null
  prioridad: PrioridadTicket
  estado: EstadoTicket
  reincidente: boolean
  dias_abierto: number
  created_at: string
  updated_at: string
}

// ── Chat ─────────────────────────────────────────────────────────────────────
export interface ChatMensaje {
  id: string
  cuenta_id: string | null
  rol: 'user' | 'assistant' | 'system'
  contenido: string
  fecha: string
}

// ── Vista Semáforo por Asesor ────────────────────────────────────────────────
export interface SemaforoAsesor {
  asesor: Asesor
  verde: number
  azul: number
  amarillo: number
  naranja: number
  rojo: number
  total: number
  facturacion_total: number
  facturacion_en_riesgo: number
}

// ── Helpers ──────────────────────────────────────────────────────────────────
/**
 * Semáforo por Health Score puro. NO conoce el estatus de la cuenta.
 *
 * Preferir SIEMPRE `getSemaforoCuenta` cuando se tenga la cuenta completa: el
 * Health Score de una cuenta cancelada sigue siendo el último calculado y pinta
 * verde, que es exactamente el error que reportó Claudia el 9-sep-2026 —
 * "Bliss crédito libre" aparecía como *Estable* estando cancelada (HS 70).
 */
export function getSemaforo(score: number): SemaforoSalud {
  if (score >= 80) return 'verde'
  if (score >= 60) return 'azul'
  if (score >= 40) return 'amarillo'
  if (score >= 20) return 'naranja'
  return 'rojo'
}

/** Cuenta viva = sigue siendo cliente. Solo éstas tienen semáforo de salud. */
export function esCuentaViva(estado: string | null | undefined): boolean {
  const e = String(estado ?? '').trim()
  return e === 'activo' || e === 'en_riesgo'
}

/** Estatus que significan, sin ambigüedad, que ya no hay servicio vigente. */
const ESTADOS_SIN_SERVICIO: ReadonlySet<string> = new Set(['hibernacion', 'cancelado'])

/**
 * ¿La cuenta está EXPLÍCITAMENTE fuera de servicio?
 *
 * Ojo con la diferencia respecto a `!esCuentaViva()`: una cuenta con `estado`
 * vacío o desconocido NO está viva, pero tampoco se puede afirmar que esté
 * muerta. Usar la negación de esCuentaViva para ocultar filas haría desaparecer
 * en silencio a cualquier cuenta mal capturada de la cartera de su asesor —
 * perder una cuenta es peor que mostrarla. Por eso las listas ocultan solo lo
 * que este predicado confirma, y un estatus faltante se sigue viendo (y se nota
 * como dato incompleto).
 */
export function esCuentaSinServicio(estado: string | null | undefined): boolean {
  return ESTADOS_SIN_SERVICIO.has(String(estado ?? '').trim())
}

/**
 * Semáforo REAL de una cuenta: el estatus manda sobre el Health Score.
 *
 * Una cuenta cancelada o dormida se pinta `inactivo` sin importar su HS. El
 * número se conserva (es el histórico), pero deja de leerse como salud: no se
 * puede estar "Saludable" y cancelado a la vez.
 */
export function getSemaforoCuenta(
  c: { health_score: number; estado?: string | null },
): Semaforo {
  // Solo un estatus que CONFIRMA la baja apaga el semáforo. Con el estatus
  // vacío o desconocido se mantiene el color por Health Score: pintar gris
  // "Sin servicio" una cuenta que quizá sí está activa sería el mismo error de
  // origen, nada más que al revés.
  if (esCuentaSinServicio(c.estado)) return 'inactivo'
  return getSemaforo(c.health_score)
}

export const SEMAFORO_CONFIG: Record<Semaforo, { label: string; color: string; bg: string; border: string }> = {
  verde:    { label: 'Saludable',    color: '#22C55E', bg: 'bg-verde/10',    border: 'border-verde' },
  azul:     { label: 'Estable',      color: '#3B82F6', bg: 'bg-azul/10',     border: 'border-azul' },
  amarillo: { label: 'Observación',  color: '#EAB308', bg: 'bg-amarillo/10', border: 'border-amarillo' },
  naranja:  { label: 'En Riesgo',    color: '#F97316', bg: 'bg-naranja/10',  border: 'border-naranja' },
  rojo:     { label: 'Riesgo Alto',  color: '#EF4444', bg: 'bg-rojo/10',     border: 'border-rojo' },
  // `bg` va VACÍO a propósito: Tailwind solo genera las clases que encuentra
  // literales en sus rutas de `content` (pages, components, app) y lib/ NO está
  // ahí, así que un 'bg-textLow/10' escrito aquí nunca se emitiría y el badge
  // saldría sin fondo. SemaforoBadge pinta el fondo con estilo en línea cuando
  // `bg` está vacío. No se tocan las otras cinco entradas para no alterar su
  // apariencia actual.
  inactivo: { label: 'Sin servicio', color: '#64748B', bg: '', border: 'border-textLow' },
}

/**
 * Etiquetas de estatus de cuenta. Existen para que ninguna vista tenga que
 * inventar su propia traducción de `hibernacion` — la palabra que el negocio
 * usa es "Dormida", y "cancelado" debe decirse Cancelada, no omitirse.
 */
export const ESTADO_CUENTA_CONFIG: Record<string, { label: string; color: string; viva: boolean }> = {
  activo:      { label: 'Activa',    color: '#16A34A', viva: true  },
  en_riesgo:   { label: 'En riesgo', color: '#EA580C', viva: true  },
  hibernacion: { label: 'Dormida',   color: '#64748B', viva: false },
  cancelado:   { label: 'Cancelada', color: '#DC2626', viva: false },
}

export function getEstadoCuentaConfig(estado: string | null | undefined) {
  const e = String(estado ?? '').trim()
  return ESTADO_CUENTA_CONFIG[e] ?? { label: e || 'Sin estatus', color: '#64748B', viva: false }
}

export const ASESOR_CONFIG: Record<Asesor, {
  color: string; initial: string
  fullName: string; ext: string; email: string; tel?: string
  /**
   * ¿LLEVA CARTERA HOY? Es lo único que distingue a quien sigue en la mesa de
   * quien sólo vive en el histórico, y hacía falta decirlo con un dato.
   *
   * Sin esta bandera, «¿quién es asesor?» se contestaba leyendo las claves del
   * mapa — y el mapa guarda a los que ya no están a propósito, para que el
   * histórico no reviente. De ahí salió que una pregunta sugerida de Atlas
   * siguiera diciendo «las cuentas en auditoría de Claudia» dos meses después
   * de que su cartera pasara a Erick. [[erick-sustituye-a-claudia]]
   */
  conCartera: boolean
  /**
   * El asesor que se NOMBRA en los textos de ejemplo de la aplicación
   * (preguntas sugeridas de Atlas, marcadores de posición, plantillas).
   *
   * Lleva bandera en vez de salir por orden alfabético —que daría «Dan»—
   * porque el ejemplo que importa es el de quien heredó la cartera grande:
   * las auditorías por las que alguien pregunta son las 71 que pasaron de
   * Claudia a Erick el 15 oct 2026. Exactamente UNO lo lleva, y tiene que
   * llevar cartera; `scripts/revisa-asesor-sin-cartera.py` comprueba las dos
   * cosas y falla si alguien apaga su `conCartera` sin mover esto.
   */
  ejemploEnTextos?: boolean
}> = {
  'Fátima':  { color: '#A855F7', initial: 'F', fullName: 'Fátima González',   ext: '457', email: 'fatima@callpicker.com', conCartera: true },
  'Dan':     { color: '#0EA5E9', initial: 'D', fullName: 'Dan Domínguez',     ext: '450', email: 'dominguez.dan@callpicker.com', conCartera: true },
  /* Erick Sánchez sustituye a Claudia Hernández — 15 oct 2026. Su cartera, las
     71 cuentas, ya está a su nombre en `cuentas.asesor`. Correo dado por
     dirección el 16 oct 2026. La EXTENSIÓN sigue sin darse: queda en «—» y no
     se hereda la 452 de Claudia — un número de teléfono equivocado se marca. */
  'Erick':   { color: '#1D6CAA', initial: 'E', fullName: 'Erick Sánchez',     ext: '—',   email: 'erick@callpicker.com', conCartera: true, ejemploEnTextos: true },
  /* Claudia se queda en el mapa, sin cartera. Su nombre sigue escrito en el
     histórico —episodios de alerta abiertos a su nombre, tickets que atendió,
     expedientes que la citan— y ese histórico se muestra: si la quitamos de
     aquí, esas pantallas vuelven a quedarse sin `initial` y revientan igual.
     No tiene acceso: eso lo decide la lista blanca de `lib/auth.ts`. */
  'Claudia': { color: '#F97316', initial: 'C', fullName: 'Claudia Hernández', ext: '452', email: 'claudia@callpicker.com', tel: '442 454 0355', conCartera: false },
}

/**
 * Los asesores que LLEVAN CARTERA hoy, derivados del mapa.
 *
 * Cualquier texto de pantalla que necesite nombrar a un asesor —una pregunta
 * de ejemplo, un marcador de posición, una plantilla— sale de aquí y NUNCA se
 * teclea: un nombre tecleado sobrevive a la persona y se queda ahí meses
 * después, que es justo lo que pasó con la sugerencia de Atlas.
 * `scripts/revisa-asesor-sin-cartera.py` caza los que queden.
 */
export const ASESORES_CON_CARTERA: Asesor[] =
  (Object.keys(ASESOR_CONFIG) as Asesor[]).filter(a => ASESOR_CONFIG[a].conCartera)

/**
 * El asesor que se nombra en los textos de EJEMPLO de la aplicación.
 *
 * El respaldo NO es «el primero del mapa»: si nadie lleva la bandera, el
 * respaldo es el primero CON CARTERA, y si tampoco hubiera ninguno esto sería
 * `undefined` y el texto saldría roto — que es preferible a nombrar en
 * pantalla a quien ya no está. Un respaldo que coincide con un dato malo es
 * peor que no tenerlo. [[erick-sustituye-a-claudia]]
 */
export const ASESOR_DE_EJEMPLO: Asesor =
  ASESORES_CON_CARTERA.find(a => ASESOR_CONFIG[a].ejemploEnTextos)
  ?? ASESORES_CON_CARTERA[0]

/**
 * EL ACCESO AL MAPA, A PRUEBA DE UN NOMBRE QUE NO ESTÉ.
 *
 * ── LO QUE PASÓ EL 15 OCT 2026 ────────────────────────────────────────────
 * Al pasar la cartera de Claudia a Erick, `cuentas.asesor` empezó a decir
 * «Erick» y este mapa no lo tenía. Los componentes hacen
 * `ASESOR_CONFIG[asesor].initial` dentro de un `.map()`, así que el acceso
 * devolvió `undefined` y la portada entera murió con
 * «Cannot read properties of undefined (reading 'initial')» — el tablero
 * completo en blanco, sin poder navegar.
 *
 * El fallo real no fue olvidar un nombre: fue que un dato de la BASE pueda
 * tumbar la interfaz. Un asesor nuevo, una alta, un nombre escrito distinto —
 * cualquiera de las tres lo repite.
 *
 * `configAsesor()` devuelve una ficha neutra en vez de `undefined`: la
 * pantalla muestra la inicial del nombre y sigue funcionando. Usar SIEMPRE
 * esto en vez de indexar el mapa a pelo.
 */
export function configAsesor(asesor: string | null | undefined) {
  const k = String(asesor ?? '').trim()
  const hit = (ASESOR_CONFIG as Record<string, typeof ASESOR_CONFIG[Asesor]>)[k]
  if (hit) return hit
  return {
    color: '#6A7889',
    initial: (k[0] || '?').toUpperCase(),
    fullName: k || 'Sin asesor',
    ext: '—',
    email: '',
  }
}

export function formatMXN(amount: number): string {
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(amount)
}
