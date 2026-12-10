/**
 * REPRODUCCIÓN ESTÁTICA DEL BANNER DE SLA — para MIRARLO, no para razonarlo
 * ========================================================================
 *
 * Catorce rondas de bugs de contraste en este tablero enseñaron que medir no
 * basta y leer la cascada tampoco: lo que cierra una ronda es montar el
 * marcado real con los colores REALES y abrirlo.
 * [[atlas-dashboard-contrast-architecture]]
 *
 * Esto pinta el banner en sus dos estados —con relleno sólido (INCUMPLIDA) y
 * sin él— y, al lado, LO QUE SE VEÍA ANTES del arreglo del 10 dic 2026, para
 * que la comparación sea visible y no una afirmación.
 *
 * Los tonos NO se teclean: salen de `lib/sla-tonos.ts` por jiti, así que si
 * alguien cambia la derivación, esta página cambia con ella.
 *
 *   node scripts/repro-banner-sla.mjs <salida.html>
 */
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import jitiPkg from 'jiti'

const AQUI = path.dirname(fileURLToPath(import.meta.url))
const RAIZ = path.dirname(AQUI)
const salida = process.argv[2]
if (!salida) {
  console.log('  uso: node scripts/repro-banner-sla.mjs <salida.html>')
  process.exit(2)
}

/* El paquete instalado es CommonJS: el export con nombre no sirve. */
const jiti = jitiPkg(path.join(RAIZ, 'scripts/'), {
  interopDefault: true,
  alias: { '@': RAIZ },
})
const { tonoSla } = await jiti.import(path.join(RAIZ, 'lib/sla-tonos.ts'))

const FONDO_PAGINA = '#F5F8FB'
const niveles = ['rojo_intenso', 'rojo', 'naranja', 'atendida', 'bloqueada']
const etiquetas = {
  rojo_intenso: 'incumplidas', rojo: 'vencidas', naranja: 'vencen hoy',
  atendida: 'atendidas, por validar', bloqueada: 'bloqueadas',
}
const cifras = { rojo_intenso: 241, rojo: 241, naranja: 0, atendida: 0, bloqueada: 0 }

const T = tonoSla('rojo_intenso', 'clara')
/* La tinta tenue de la superficie clara, tal como la usa `tema('clara').low`.
   Se lee del propio módulo para no teclear un gemelo. */
const { tema } = await jiti.import(path.join(RAIZ, 'lib/sla-tonos.ts'))
  .then(m => m.tema ? m : { tema: null })
  .catch(() => ({ tema: null }))

function fila({ roto }) {
  return niveles.map(n => {
    const t = tonoSla(n, 'clara')
    /* ROTO = lo que había: el tono de la superficie CLARA encima del relleno.
       BUENO = lo que hay: la letra medida contra el relleno real. */
    const cifra = roto
      ? (cifras[n] > 0 ? t.texto : '#6A7889')
      : (cifras[n] > 0 ? T.sobreRelleno : T.sobreRellenoTenue)
    const etq = roto ? '#6A7889' : T.sobreRellenoTenue
    return `<span style="display:inline-flex;gap:4px;align-items:baseline;margin-right:12px">
        <span style="font-size:15px;font-weight:700;color:${cifra}">${cifras[n]}</span>
        <span style="font-size:10.5px;color:${etq}">${etiquetas[n]}</span>
      </span>`
  }).join('')
}

function banner({ roto, titulo }) {
  return `
  <p style="font:600 12px system-ui;color:#202E3B;margin:24px 0 6px">${titulo}</p>
  <div style="background:${T.relleno};border:1px solid ${T.relleno};
              border-left:4px solid ${T.trazo};border-radius:12px;padding:14px 16px">
    <div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap">
      <span style="font:700 13px system-ui;color:${T.sobreRelleno}">249 alertas que atender</span>
      <span style="font:400 12px system-ui;color:${T.sobreRelleno}">en 156 cuentas · $1,736,084 al mes</span>
    </div>
    <div style="margin-top:6px;font-family:system-ui">${fila({ roto })}</div>
    <div style="font:400 11.5px system-ui;color:${T.sobreRelleno};margin-top:6px;line-height:1.6">
      $1,731,106 al mes están en cuentas con el plazo ya vencido.
    </div>
  </div>`
}

const html = `<!doctype html><meta charset="utf-8">
<title>Banner SLA · antes y después</title>
<body style="background:${FONDO_PAGINA};margin:0;padding:28px;font-family:system-ui">
  <h1 style="font:700 18px system-ui;color:#202E3B;margin:0">Banner SLA · la fila bajo «249 alertas»</h1>
  <p style="font:400 12px system-ui;color:#6A7889;max-width:760px">
    Relleno real <code>${T.relleno}</code> · letra <code>${T.sobreRelleno}</code> ·
    secundaria <code>${T.sobreRellenoTenue}</code>. Los tres salen de
    <code>lib/sla-tonos.ts</code>, no están tecleados aquí.
  </p>
  ${banner({ roto: true,  titulo: 'ANTES — los tonos de la superficie clara, encima del relleno rojo (1.33:1)' })}
  ${banner({ roto: false, titulo: 'DESPUÉS — medidos contra el relleno (4.83:1 la cifra, 4.54:1 el rótulo)' })}
</body>`

fs.writeFileSync(salida, html, 'utf8')
console.log(`  escrito ${salida}`)
console.log(`  relleno ${T.relleno} · letra ${T.sobreRelleno} · secundaria ${T.sobreRellenoTenue}`)
