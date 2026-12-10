/**
 * LA CADENCIA DEL REGISTRO DE COMUNICACIONES
 * ==========================================
 *
 * Dirección, 9 dic 2026: **«Cada primera semana de mes actualizamos el
 * apartado Comunicación, aplicando a todas las cuentas asignadas a los
 * asesores.»**
 *
 * Dos reglas en una frase, y las dos se miden aquí o cerca:
 *
 *   CUÁNDO   la primera semana de cada mes.
 *   SOBRE QUÉ todas las cuentas con asesor. La cobertura la mide
 *            `scripts/cobertura-comunicaciones.py`, que arranca de Supabase y
 *            no de la lista del barrido — un barrido que cierra sobre su
 *            propia lista puede dejar fuera media cartera sin que nada falle.
 *
 * ── POR QUÉ ESTO EXISTE, Y NO ES BUROCRACIA ───────────────────────────────
 *
 * La ficha ya publicaba la fecha del corte. Eso no basta: **una fecha no dice
 * si venció.** Un asesor que lee «corte del 2026-12-09» el 20 de enero ve una
 * fecha, no una advertencia, y toma por actual una foto de hace seis semanas.
 * Es la misma clase de fallo que un cero sin medición: el dato se ve bien y
 * es falso. [[feedback-cero-sin-medicion]]
 *
 * Y mientras el corte se refresque a mano —el conector no tiene credencial
 * server-to-server, ver lib/comunicaciones-conector.ts— esto es lo único que
 * avisa. El día que haya token, este mismo estado dice si el cron dejó de
 * correr, que es justo el fallo que un cron silencioso no sabe contar.
 *
 * ── LA DECISIÓN DE DISEÑO ─────────────────────────────────────────────────
 *
 * Lo que se compara es el MES, no «hace cuántos días». Un corte del 30 de
 * noviembre y uno del 2 de diciembre se llevan tres días y NO son lo mismo:
 * el segundo es el de este mes y el primero no. Contar días sueltos pondría
 * en verde un corte de noviembre durante la primera semana de diciembre,
 * que es exactamente la semana en la que hay que rehacerlo.
 */

/** Hasta qué día del mes se considera que «toca esta semana». */
export const DIA_LIMITE_PRIMERA_SEMANA = 7

/**
 * `ilegible` es un estado de primera clase y no un caso raro.
 *
 * La primera versión no lo tenía, y la prueba al revés la tumbó: un corte que
 * no se puede leer —`''`, `'no-es-fecha'`, `'2026-13'`— caía por omisión en
 * `al_dia`, que es **la única respuesta que apaga el aviso**. Un verificador
 * que concluye éxito cuando no entiende la entrada es peor que no tenerlo.
 * [[feedback-verificar-antes-asegurar]]
 *
 * Y no se mete dentro de `vencido` por una razón concreta: el texto de
 * `vencido` dice «lleva N meses sin rehacerse», y eso sería inventar un
 * número que nadie midió. Lo que no se sabe se dice con palabras.
 */
export type EstadoCorte = 'al_dia' | 'toca_ahora' | 'vencido' | 'ilegible'

export interface CadenciaCorte {
  estado: EstadoCorte
  /** El corte, `YYYY-MM-DD`. */
  corte: string
  /** Meses completos entre el corte y hoy. 0 = mismo mes. `null` si no se
   *  pudo leer la fecha: un hueco se marca, no se rellena con cero. */
  mesesAtras: number | null
  /** La frase que se enseña. Siempre lleva la fecha dentro. */
  mensaje: string
}

/** Una fecha que de verdad se puede comparar, no cualquier cadena. */
function fechaLegible(d: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d ?? ''))
  if (!m) return false
  const mes = Number(m[2]); const dia = Number(m[3])
  return mes >= 1 && mes <= 12 && dia >= 1 && dia <= 31
}

/** `YYYY-MM` de una fecha `YYYY-MM-DD`. */
function mesDe(dia: string): string { return String(dia ?? '').slice(0, 7) }

/** Cuántos meses completos van de `a` a `b`, ambos `YYYY-MM`. */
function mesesEntre(a: string, b: string): number {
  const [ay, am] = a.split('-').map(Number)
  const [by, bm] = b.split('-').map(Number)
  if (!ay || !am || !by || !bm) return 0
  return (by - ay) * 12 + (bm - am)
}

/**
 * En qué punto de la cadencia está el corte.
 *
 * @param corte  el día del corte, `YYYY-MM-DD`.
 * @param hoy    el día de hoy, `YYYY-MM-DD`. Se pasa SIEMPRE y no se lee del
 *               reloj aquí dentro: una función que mira la hora no se puede
 *               probar, y ésta tiene que probarse con el calendario en la
 *               mano. Quien la llama usa `hoyEnMexico()`, porque Vercel corre
 *               en UTC. [[feedback-fechas-zona-mexico]]
 */
export function cadenciaDelCorte(corte: string, hoy: string): CadenciaCorte {
  /* PRIMERO, ¿SE PUEDE LEER? Si no, se dice — y se dice fuerte. La respuesta
     por omisión no puede ser la que apaga el aviso. */
  if (!fechaLegible(corte) || !fechaLegible(hoy)) {
    return {
      estado: 'ilegible', corte: String(corte ?? ''), mesesAtras: null,
      mensaje: 'NO SE PUDO LEER LA FECHA DEL CORTE'
        + (corte ? ` («${corte}»)` : ' (viene vacía)')
        + '. No se sabe de cuándo es lo que dice este bloque, así que no se '
        + 'puede dar por actual. El registro se rehace la primera semana de '
        + 'cada mes: comprueba cuándo fue la última vez.',
    }
  }

  const mCorte = mesDe(corte)
  const mHoy = mesDe(hoy)
  const mesesAtras = mesesEntre(mCorte, mHoy)
  const dia = Number(String(hoy).slice(8, 10)) || 1

  if (mesesAtras <= 0) {
    return {
      estado: 'al_dia', corte, mesesAtras: 0,
      mensaje: `Corte del ${corte}, de este mes. Se rehace la primera semana `
        + 'de cada mes sobre todas las cuentas con asesor.',
    }
  }

  if (mesesAtras === 1 && dia <= DIA_LIMITE_PRIMERA_SEMANA) {
    return {
      estado: 'toca_ahora', corte, mesesAtras,
      mensaje: `TOCA REHACERLO ESTA SEMANA. El corte es del ${corte}, del mes `
        + 'pasado, y el registro se actualiza la primera semana de cada mes.',
    }
  }

  /* VENCIDO. El texto dice la cifra que hay que desconfiar —cuánto lleva— y
     qué hacer, porque un aviso que sólo alarma se aprende a ignorar. */
  const cuanto = mesesAtras === 1 ? 'un mes' : `${mesesAtras} meses`
  return {
    estado: 'vencido', corte, mesesAtras,
    mensaje: `CORTE VENCIDO: es del ${corte} y lleva ${cuanto} sin rehacerse. `
      + 'Todo lo que este bloque dice es de esa fecha, no de hoy: un ticket '
      + 'abierto puede estar cerrado y puede haber conversaciones que no '
      + 'aparecen. Se actualiza la primera semana de cada mes.',
  }
}

/** Para Atlas: una línea que NUNCA puede faltar cuando el corte venció. */
export function avisoParaIA(c: CadenciaCorte): string {
  if (c.estado === 'al_dia') return ''
  if (c.estado === 'ilegible') {
    return 'AVISO IMPORTANTE: no se pudo leer la fecha del corte de '
      + 'comunicaciones. NO digas de cuando es ese dato, porque no se sabe, y '
      + 'no afirmes que sea el estado de hoy.'
  }
  return c.estado === 'toca_ahora'
    ? `AVISO: el corte de comunicaciones es del ${c.corte}, del mes pasado, y `
      + 'toca rehacerlo esta semana. Lo que sigue puede estar incompleto.'
    : `AVISO IMPORTANTE: el corte de comunicaciones VENCIO. Es del ${c.corte} `
      + `y lleva ${c.mesesAtras} mes(es) sin rehacerse. NO afirmes que algo de `
      + 'este bloque sea el estado de hoy: di la fecha del corte cada vez que '
      + 'cites una cifra suya.'
}
