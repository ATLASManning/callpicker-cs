# -*- coding: utf-8 -*-
u"""QUE LA PANTALLA DE CHURN SIRVA EL CORTE NUEVO, no que el push entrara.

   POR QUE EXISTE
   --------------
   `verifica-despliegue-vivo.py` prueba que el BUILD entro (el `dpl_` cambio).
   `verifica-resumen-cerrados.py` prueba que el repo es coherente CONSIGO
   MISMO. Ninguno de los dos prueba que la pantalla este imprimiendo las
   cifras nuevas: «lo desplegue» no es «lo estan viendo».
   [[incidente-atlas-oscuro]]

   EL AGUJERO QUE ESTO TAPA, medido el 29 nov 2026
   -----------------------------------------------
   `/churn` responde HTTP 200 con el LOGIN. Bytes identicos a `/acceso`
   —47,668 los dos—, y el login trae en su menu las palabras «Churn» y «Gross
   Revenue». Asi que:

     · una sonda que busque palabras clave PASA sobre el login;
     · y una sonda de controles negativos —«la cifra vieja ya no aparece»—
       pasa TAMBIEN, porque en un login no aparece ninguna de las dos.

   Eso es un verificador que concluye exito por defecto, que es peor que no
   tenerlo: da la tranquilidad sin el trabajo.
   [[feedback-verificar-antes-asegurar]]

   POR ESO EL PRIMER CONTROL ES POSITIVO Y ES UNA PUERTA: si lo servido es el
   login, esto NO dice «ok» ni dice «falla» — dice NO MEDIBLE con palabras y
   sale con 2. Un cero sin medicion no es un cero.
   [[feedback-cero-sin-medicion]]

   LAS CIFRAS SE LEEN DEL REPO, NO SE TECLEAN
   ------------------------------------------
   Las anclas salen de `GRC_RESUMEN_CERRADOS` y de `aaa-grc-data.ts`. Un
   espejo tecleado a mano deja de ser espejo en cuanto la fuente se mueve, y
   aqui se mueve CADA SEMANA. [[feedback-metricas-derivadas-origen]]

   USO
   ---
       python scripts/sonda-grc-aaa-vivo.py
       python scripts/sonda-grc-aaa-vivo.py --base http://localhost:3000
       python scripts/sonda-grc-aaa-vivo.py --cookie "<cabecera Cookie>"

   La cookie la pega Jose Manuel desde su propio navegador cuando quiera el
   contraste completo; yo no inicio sesion en su nombre.

   Salidas: 0 todo cuadra · 1 discrepa · 2 NO MEDIBLE (sin sesion).
   Es de SOLO LECTURA.
"""
import io
import os
import re
import sys
import urllib.error
import urllib.request

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', line_buffering=True)

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def arg(nombre, omision=None):
    if nombre in sys.argv:
        i = sys.argv.index(nombre)
        if i + 1 < len(sys.argv):
            return sys.argv[i + 1]
    return omision


BASE = (arg('--base', 'https://callpicker-cs.vercel.app') or '').rstrip('/')
COOKIE = arg('--cookie')


def mx(n):
    return format(round(float(n), 2), ',.2f')


# ── Las anclas, LEIDAS DEL REPO ─────────────────────────────────────────────
rep = io.open(os.path.join(RAIZ, 'app', 'churn', 'grc-reporte.ts'),
              encoding='utf-8').read()
m = re.search(r'export const GRC_RESUMEN_CERRADOS\s*=\s*\{(.*?)\n\}', rep, re.S)
if not m:
    raise SystemExit(u'  *** no se pudo leer GRC_RESUMEN_CERRADOS. '
                     u'Eso es un fallo, no un «todo bien».')
cuerpo = m.group(1)
res = {}
for k in ('base', 'churn', 'downgrade', 'perdida'):
    v = re.search(r'\b%s:\s*([0-9.]+)' % k, cuerpo)
    if not v:
        raise SystemExit(u'  *** falta «%s» en GRC_RESUMEN_CERRADOS.' % k)
    res[k] = float(v.group(1))

# Y el churn de los dos ultimos meses del .ts, sumado por la MISMA regla que
# lee la pantalla: movimiento que empieza por «Churn confirmado».
ts = io.open(os.path.join(RAIZ, 'app', 'churn', 'aaa-grc-data.ts'),
             encoding='utf-8').read()
cabs = list(re.finditer(r"^\s*mes:\s*'([^']+)'", ts, re.M))
porMes = []
for i, c in enumerate(cabs):
    ini, fin = c.end(), (cabs[i + 1].start() if i + 1 < len(cabs) else len(ts))
    tot = 0.0
    for ln in ts[ini:fin].split('\n'):
        mv = re.search(r"movimiento:\s*'([^']*)'", ln)
        pd = re.search(r'perdido:\s*(-?[0-9.]+)', ln)
        if mv and pd and mv.group(1).startswith(u'Churn confirmado'):
            tot += float(pd.group(1))
    porMes.append((c.group(1), tot))

ANCLAS = [(u'resumen cerrados · pérdida',   mx(res['perdida'])),
          (u'resumen cerrados · churn',     mx(res['churn'])),
          (u'resumen cerrados · downgrade', mx(res['downgrade']))]
for mes, tot in porMes[-2:]:
    ANCLAS.append((u'%s · churn del mes' % mes, mx(tot)))

print(u'\n  SONDA · GRC AAA EN VIVO     %s/churn\n' % BASE)
print(u'  anclas leidas del repo (no tecleadas):')
for et, s in ANCLAS:
    print(u'    %-32s $%s' % (et, s))

# ── La peticion ─────────────────────────────────────────────────────────────
cab = {'User-Agent': 'sonda-grc-aaa-vivo'}
if COOKIE:
    cab['Cookie'] = COOKIE
try:
    r = urllib.request.urlopen(
        urllib.request.Request(BASE + '/churn', headers=cab), timeout=90)
    html = r.read().decode('utf-8', 'replace')
    codigo = r.status
except urllib.error.HTTPError as e:
    html, codigo = e.read().decode('utf-8', 'replace'), e.code
except Exception as e:
    print(u'\n  *** no se pudo pedir la pagina: %r' % (e,))
    raise SystemExit(1)

# Las tres clases de normalizacion que rompen un ancla sin que nada falle:
# el salto real, el `\n` escapado del payload de Next, y el separador
# `<!-- -->` que React mete entre dos nodos de texto contiguos.
plano = re.sub(r'(?:\\[nrt]|\s)+', ' ', html.replace('<!-- -->', ' '))

print(u'\n  servido: HTTP %s · %s bytes' % (codigo, format(len(html), ',')))

# ── CONTROL POSITIVO, y es una PUERTA ───────────────────────────────────────
# El login responde 200 y trae «Churn» y «Gross Revenue» en el menu, asi que
# no sirven de senal. Lo que SOLO esta en el login es el campo de contrasena.
es_login = ('type="password"' in html) or (u'type=\\"password\\"' in html)
if es_login:
    print(u'''
  *** NO MEDIBLE: lo servido es el LOGIN, no el modulo.

      La pagina responde HTTP 200 y su menu dice «Churn» y «Gross
      Revenue», asi que una sonda por palabra clave pasaria aqui, y
      una de controles negativos TAMBIEN —en un login no aparece ni
      la cifra nueva ni la vieja—. Por eso esto no concluye nada.

      El contraste contra la pantalla queda SIN HACER, que no es lo
      mismo que estar bien. Para hacerlo hace falta la cabecera
      Cookie de una sesion:

        python scripts/sonda-grc-aaa-vivo.py --cookie "<Cookie>"

      No se inicia sesion en nombre de nadie.

      Lo que SI esta probado sin sesion: que el build entro
      (`verifica-despliegue-vivo.py`) y que el repo cuadra al centavo
      (`verifica-resumen-cerrados.py`). Y lo de abajo.''')
    # LO QUE SI SE PUEDE MEDIR SIN SESION: que la cifra viaje DENTRO del
    # build compilado, con su control negativo —que la anterior ya NO este—.
    # No prueba que la pantalla la pinte, pero descarta la causa mas comun de
    # «lo desplegue y no se ve»: que el .ts nuevo no entrara en la compilacion.
    chunks = os.path.join(RAIZ, '.next', 'server')
    if not os.path.isdir(chunks):
        print(u'\n      (sin `.next/server` local no se puede ni eso: '
              u'correr `npm run build` antes)')
        raise SystemExit(2)
    crudo = res['perdida']
    # EL CONTROL NEGATIVO SALE DE GIT, NO DE LA PROSA DEL COMENTARIO. La
    # primera version lo raspaba del parrafo de arriba con una expresion
    # regular y un salto de linea la rompio sin que nada fallara: la linea
    # simplemente no se imprimia y el control desaparecia en silencio. El
    # valor ANTERIOR de la constante esta en el commit anterior que toco
    # ESTE archivo, que esta definido en cualquier momento del futuro —no
    # en HEAD~1, que depende de cuantos commits haya habido despues—.
    viejo = None
    try:
        import subprocess
        antes = subprocess.check_output(
            ['git', '-C', RAIZ, 'log', '-1', '--skip=1', '--format=%H',
             '--', 'app/churn/grc-reporte.ts'],
            stderr=subprocess.DEVNULL).decode().strip()
        if antes:
            prev = subprocess.check_output(
                ['git', '-C', RAIZ, 'show',
                 '%s:app/churn/grc-reporte.ts' % antes],
                stderr=subprocess.DEVNULL).decode('utf-8', 'replace')
            b = re.search(r'export const GRC_RESUMEN_CERRADOS\s*=\s*\{(.*?)\n\}',
                          prev, re.S)
            if b:
                p = re.search(r'\bperdida:\s*([0-9.]+)', b.group(1))
                if p and abs(float(p.group(1)) - crudo) > 0.005:
                    viejo = p.group(1)
    except Exception:
        viejo = None
    if viejo is None:
        print(u'\n      (sin control negativo: no se pudo leer de git el valor')
        print(u'       anterior de GRC_RESUMEN_CERRADOS.perdida. Eso DEBILITA')
        print(u'       la comprobacion y por eso se dice, no se omite.)')
    hay = set()
    for d, _, fs in os.walk(chunks):
        for f in fs:
            if not f.endswith('.js'):
                continue
            try:
                t = io.open(os.path.join(d, f), encoding='utf-8',
                            errors='replace').read()
            except Exception:
                continue
            if ('%.2f' % crudo) in t:
                hay.add('nueva')
            if viejo and viejo in t:
                hay.add('vieja')
    print(u'\n      EN EL BUILD COMPILADO (`.next/server`):')
    print(u'        la perdida NUEVA  $%s   %s'
          % (mx(crudo), u'presente' if 'nueva' in hay else u'*** NO ESTA'))
    if viejo:
        print(u'        la perdida VIEJA  $%s   %s   (control negativo)'
              % (mx(float(viejo)),
                 u'*** SIGUE' if 'vieja' in hay else u'ya no esta'))
    if 'nueva' not in hay or 'vieja' in hay:
        print(u'\n      *** el build NO lleva el corte nuevo: eso si es un fallo.')
        raise SystemExit(1)
    print(u'\n      El corte nuevo SI esta compilado. Lo que falta es ver la')
    print(u'      pantalla, y eso necesita sesion.')
    raise SystemExit(2)

# Segundo control positivo: ya que no es el login, que sea LA pantalla.
marco = [s for s in (u'Resumen amplio', u'Meses cerrados', u'MRR inicio')
         if s in plano]
if not marco:
    print(u'\n  *** NO MEDIBLE: no es el login, pero tampoco reconozco la')
    print(u'      pantalla de Churn (ninguno de sus rotulos). No se concluye.')
    raise SystemExit(2)
print(u'  ok   es la pantalla de Churn   — rotulos: %s' % u', '.join(marco))

mal = []
print(u'\n  LO NUEVO, tiene que ESTAR:')
for et, s in ANCLAS:
    ok = s in plano
    if not ok:
        mal.append(et)
    print(u'    %-32s $%-14s %s' % (et, s, u'ok' if ok else u'*** NO APARECE'))

print(u'\n  ' + u'=' * 57)
if mal:
    print(u'  *** %d anclas no estan en lo servido. Puede ser la ventana de' % len(mal))
    print(u'      propagacion de Vercel: reintentar antes de concluir fallo.')
    raise SystemExit(1)
print(u'  LA PANTALLA ESTA SIRVIENDO EL CORTE NUEVO, cifra por cifra.')
