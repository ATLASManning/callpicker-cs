/**
 * MIDE LAS PASTILLAS DE EDAD DE LA MESA DE COMUNICACIÓN
 * =====================================================
 *
 *   npm run mide:pastillas-comunicacion
 *
 * Usa las funciones REALES de `lib/contraste.ts`, no una réplica, porque lo
 * que se quiere probar es lo que la pantalla pinta.
 *
 * ── POR QUÉ ESTE GUIÓN EXISTE ─────────────────────────────────────────────
 *
 * `pastillaClara()` calcula el tono asumiendo tarjeta BLANCA con el tinte de
 * la pastilla encima. La mesa lo usa en dos sitios con fondos DISTINTOS:
 *
 *   1. las filas de la tabla   → `#FFFFFF` + tinte 0.12  ← el caso de diseño
 *   2. la tira de resumen      → `#F5F8FB` SIN tinte     ← otro fondo
 *
 * El segundo es el que se mide aquí a propósito: es exactamente el error de
 * la 8ª ronda del contraste —calcular con `tonoSobreClaro`, que asume blanco,
 * y pintar sobre una caja tintada—, sólo que al revés. Dos décimas deciden si
 * pasa AA, y a ojo no se distingue.
 *
 * Y mide el caso de control: el ámbar y el verde de marca A SECAS, que es lo
 * que se habría puesto sin calcular. Si el guión no enseñara que ésos fallan,
 * nadie sabría para qué sirve el cálculo.
 * Ver [[atlas-dashboard-contrast-architecture]] y [[feedback-kpi-con-fuente]].
 */

import { pastillaClara, componeSobre } from '../lib/contraste'

/** Luminancia relativa de WCAG. */
function lum(hex: string): number {
  const h = hex.replace('#', '')
  const c = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
    .map(v => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)))
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}

function ratio(a: string, b: string): number {
  const [x, y] = [lum(a), lum(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

const BLANCO = '#FFFFFF'
const FONDO  = '#F5F8FB'   // app/globals.css:11 y lib/contraste.ts FONDO_PAGINA
const ALFA   = 0.12

const TONOS: Array<[string, string]> = [
  ['viejo  (> 30 d)', '#DC2626'],
  ['medio  (> 15 d)', '#D97706'],
  ['nuevo  (<= 15 d)', '#0F766E'],
]

let fallos = 0
const mide = (que: string, letra: string, fondo: string, objetivo: number) => {
  const r = ratio(letra, fondo)
  const ok = r >= objetivo
  if (!ok) fallos++
  console.log(`  ${ok ? 'ok  ' : 'FALLA'} ${que.padEnd(46)} ${letra} sobre ${fondo} = ${r.toFixed(2)}:1  (pide ${objetivo})`)
}

console.log('\n1 · LAS PASTILLAS EN SU FILA — tarjeta blanca con el tinte encima')
for (const [nombre, hex] of TONOS) {
  const p = pastillaClara(hex, ALFA)
  /* El fondo REAL de la letra no es `#FFFFFF`: es el blanco con el tinte de la
     propia pastilla compuesto encima. Medirlo contra blanco a pelo da un
     número que no existe en pantalla.
     OJO con la firma: `componeSobre(hex, alfa, fondo)` toma el tono LIMPIO y el
     alfa por separado. Pasarle el `p.background` de 8 dígitos —que ya lleva el
     alfa pegado— devuelve NaN y el guión da tres FALLAS que no son del diseño
     sino de la llamada. Pasó aquí mismo. */
  const real = componeSobre(hex, ALFA, BLANCO)
  mide(`${nombre} en la fila`, p.color, real, 4.5)
}

console.log('\n2 · EL MISMO TONO EN LA TIRA DE RESUMEN — sobre #F5F8FB SIN tinte')
console.log('    Es el caso que motivó este guión: tono calculado para un fondo,')
console.log('    pintado sobre otro. Si falla, el arreglo es calcularlo aparte.')
for (const [nombre, hex] of TONOS) {
  const p = pastillaClara(hex, ALFA)
  mide(`${nombre} en la tira`, p.color, FONDO, 4.5)
}

console.log('\n3 · CONTROL NEGATIVO — los colores de marca A SECAS, sin calcular')
console.log('    Tienen que FALLAR. Si pasaran, el cálculo no estaría haciendo nada')
console.log('    y este guión sería decorativo.')
let controlPasa = 0
for (const [nombre, hex] of [
  ['ámbar  #F59E0B', '#F59E0B'],
  ['verde  #22C55E', '#22C55E'],
  ['rojo   #EF4444', '#EF4444'],
] as Array<[string, string]>) {
  const r = ratio(hex, BLANCO)
  const pasa = r >= 4.5
  if (pasa) controlPasa++
  console.log(`  ${pasa ? 'OJO ' : 'ok  '} ${nombre.padEnd(46)} sobre blanco = ${r.toFixed(2)}:1  ${pasa ? '← PASA, el control no sirve' : '← falla, como debe'}`)
}
if (controlPasa > 0) {
  console.log('\n  *** El control negativo no se cumple: revisar el guión antes de creerle. ***')
  fallos++
}

console.log(`\n${fallos === 0 ? 'TODO OK' : `${fallos} FALLAS`} — ${fallos === 0 ? 'las pastillas de la mesa miden AA en los dos fondos' : 'NO publicar'}\n`)
process.exit(fallos === 0 ? 0 : 1)
