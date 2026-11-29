# -*- coding: utf-8 -*-
u"""Que /facturacion sirva el corte de GRC que esta en `data/`, no el anterior.

   POR QUE EXISTE
   --------------
   `data/grc-zoho.json` viaja con la lambda y no hay constante `VERSION` que
   delate el cambio. Si no llegara, la pantalla pintaria el corte viejo SIN UN
   SOLO ERROR. Lo unico que distingue un corte de otro son las CIFRAS.

   Y hay un antecedente que lo hace obligatorio: `/api/grc` leia el archivo con
   una ruta armada en tiempo de ejecucion y **devolvia vacio dentro de otra
   lambda** sin avisar, porque el trazador de Next no puede seguir una ruta que
   no es literal. El `catch` se tragaba el error y 48 cuentas salian en cero —
   que se leyo como un hallazgo cuando era la fuente que no cargaba.

   LAS EXPECTATIVAS SE CALCULAN, NO SE ESCRIBEN
   --------------------------------------------
   Salen del propio JSON, asi que la sonda no se pudre en la carga siguiente.

   USO
   ---
       python scripts/sonda-grc.py
       python scripts/sonda-grc.py --autoprueba
"""
import argparse
import base64
import gzip
import hashlib
import hmac
import io
import json
import os
import re
import sys
import time
import urllib.request

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', line_buffering=True)

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

ap = argparse.ArgumentParser()
ap.add_argument('--base', default='https://callpicker-cs.vercel.app')
ap.add_argument('--autoprueba', action='store_true')
args = ap.parse_args()

d = json.load(io.open(os.path.join(RAIZ, 'data', 'grc-zoho.json'), encoding='utf-8'))
serie = d.get('serie') or []
meta = d.get('meta') or {}
esp = {
    'filas':   len(d.get('filas') or []),
    'meses':   [m['mes'] for m in serie],
    'mesVivo': meta.get('mesVivo'),
    'origen':  meta.get('origen'),
}
vivo = next((m for m in serie if m['mes'] == esp['mesVivo']), None)
print(u'  el archivo dice: %d filas · %d meses · mes vivo «%s»'
      % (esp['filas'], len(esp['meses']), esp['mesVivo']))
print(u'  origen: %s' % esp['origen'])
if vivo:
    print(u'  %s: MRR inicio %s · perdida %s · GRC %.1f%%'
          % (vivo['mes'], format(int(vivo['mrrInicio']), ',d'),
             format(int(vivo['churn'] + vivo['downgrade']), ',d'), vivo['grcMensual']))

# ── LAS EXPECTATIVAS SE SACAN DEL ARCHIVO, NO SE TECLEAN ────────────────────
#
# Hasta el 16 nov 2026 esta sonda exigia `len(meses) == 10`, `mesVivo ==
# 'Octubre'` y `'Octubre' in meses`. Las tres se quedaron viejas el dia que el
# corte trajo noviembre, y la tercera era PEOR que vieja: la serie es
# acumulativa, asi que octubre existe siempre y la prueba se cumplia sola —
# seguia diciendo «ok, aparece OCTUBRE, que es lo que trajo este corte» con el
# corte de NOVIEMBRE cargado. El mismo vicio que ya se corrigio en
# `sonda-cortes.py`. Un verificador que concluye exito por defecto es peor que
# no tenerlo. [[feedback-verificar-antes-asegurar]]
#
# `juzga_meses` es la regla, y la usan la sonda Y su autoprueba.
def juzga_meses(declarados, servidos):
    u"""(ok, motivo) comparando lo que el archivo declara con lo que sirve la
       API. Exige el mes NUEVO y que no se pierda ninguno de los viejos: en una
       serie acumulativa, perder un mes cerrado es igual de grave."""
    if not declarados:
        return False, u'el archivo no declara ningun mes'
    if not servidos:
        return False, u'la API no sirve ningun mes'
    nuevo = declarados[-1]
    if nuevo not in servidos:
        return False, u'la API no sirve «%s», que es el mes mas nuevo del archivo' % nuevo
    faltan = [m for m in declarados if m not in servidos]
    if faltan:
        return False, u'la API pierde meses que el archivo declara: %s' % u', '.join(faltan)
    return True, u'los %d meses del archivo, con «%s» a la cabeza' % (len(declarados), nuevo)


def juzga_origen(declarado, servido):
    u"""(ok, motivo). Que la API sirva el corte que el archivo declara, no uno
       anterior. Es la UNICA sena de /api/grc que distingue dos cortes
       consecutivos: los meses y el mes vivo son identicos entre ellos."""
    if not declarado:
        return False, u'el archivo no declara origen'
    if not servido:
        return False, u'la API no declara origen'
    return (declarado == servido,
            u'la API dice «%s» y el archivo «%s»' % (servido, declarado))


if args.autoprueba:
    assert esp['filas'] > 0, 'no leyo ninguna fila'
    assert esp['meses'], 'el archivo no declara ningun mes'
    assert esp['mesVivo'] in esp['meses'], (
        'el mes vivo «%s» no esta en la serie' % esp['mesVivo'])
    # AL REVES: la regla tiene que RECHAZAR lo que no debe pasar.
    d = esp['meses']
    assert juzga_meses(d, d)[0], 'deberia aceptar la serie completa'
    assert not juzga_meses(d, d[:-1])[0], 'deberia rechazar que falte el mes NUEVO'
    assert not juzga_meses(d, d[1:])[0], 'deberia rechazar que falte un mes VIEJO'
    assert not juzga_meses([], d)[0], 'deberia rechazar que el archivo no declare meses'
    assert not juzga_meses(d, [])[0], 'deberia rechazar que la API no sirva nada'
    # Y la regla del corte, TAMBIEN al reves. Es la que faltaba el 29 nov 2026
    # y por eso la sonda dio verde con el corte anterior en produccion.
    assert juzga_origen('GRF (2).xlsx', 'GRF (2).xlsx')[0], (
        'deberia aceptar el mismo corte')
    assert not juzga_origen('GRF (2).xlsx', 'GRF.xlsx')[0], (
        'deberia rechazar el corte ANTERIOR, que es el caso real que se colo')
    assert not juzga_origen('GRF (2).xlsx', None)[0], (
        'deberia rechazar que la API no declare origen')
    assert not juzga_origen(None, 'GRF (2).xlsx')[0], (
        'deberia rechazar que el archivo no declare origen')
    print(u'\n  autoprueba: 9/9 — la regla de meses acepta la serie buena y')
    print(u'  rechaza que falte el mes nuevo, que falte uno viejo y los dos')
    print(u'  vacios; la del corte rechaza el corte ANTERIOR —el caso real que')
    print(u'  se colo el 29 nov 2026— y los dos origenes ausentes.')
    sys.exit(0)

E = {}
for l in io.open(os.path.join(RAIZ, '.env.local'), encoding='utf-8'):
    l = l.strip()
    if '=' in l and not l.startswith('#'):
        k, v = l.split('=', 1)
        E[k.strip()] = v.strip().strip('"')


def token():
    """El secreto se LEE del .env.local y no se imprime nunca."""
    b64 = lambda x: base64.urlsafe_b64encode(x).rstrip(b'=').decode()
    now = int(time.time())
    cab = b64(json.dumps({'alg': 'HS256', 'typ': 'JWT'}, separators=(',', ':')).encode())
    cue = b64(json.dumps({'email': 'josel@callpicker.com', 'nombre': 'JM', 'rol': 'admin',
                          'asesor_nombre': None, 'iat': now, 'exp': now + 3600},
                         separators=(',', ':')).encode())
    return cab + '.' + cue + '.' + b64(
        hmac.new(E['JWT_SECRET'].encode(), (cab + '.' + cue).encode(), hashlib.sha256).digest())


def api(ruta):
    r = urllib.request.Request(args.base + ruta)
    r.add_header('Cookie', 'cp_session=' + token())
    r.add_header('Accept-Encoding', 'gzip')
    r.add_header('Cache-Control', 'no-cache')
    with urllib.request.urlopen(r, timeout=600) as x:
        b = x.read()
        if (x.headers.get('Content-Encoding') or '').lower() == 'gzip':
            b = gzip.decompress(b)
    return json.loads(b.decode('utf-8', 'replace'))


fallos = []


def exige(ok, que, detalle=u''):
    print(u'  %s  %s%s' % (u'ok  ' if ok else u'FALLA', que,
                           (u'   — ' + detalle) if detalle else u''))
    if not ok:
        fallos.append(que)


print(u'')
v = api('/api/grc')
sv = v.get('serie') if isinstance(v, dict) else None
exige(isinstance(sv, list), u'la serie llega como lista',
      u'llego %s' % type(sv).__name__)
if isinstance(sv, list):
    meses = [m.get('mes') for m in sv]
    print(u'        la API publica %d meses: %s' % (len(meses), u', '.join(str(x) for x in meses)))
    exige(meses == esp['meses'], u'los meses de la API son los del archivo')
    ok, motivo = juzga_meses(esp['meses'], meses)
    exige(ok, u'sirve el mes mas nuevo y no pierde ninguno viejo', motivo)

mv = (v.get('meta') or {}).get('mesVivo') if isinstance(v, dict) else None
exige(mv == esp['mesVivo'], u'el mes vivo de la API es «%s»' % esp['mesVivo'],
      u'la API dice «%s»' % mv)

# ── QUE SEA EL CORTE DE HOY, NO SOLO «UN» CORTE ─────────────────────────────
#
# 29 nov 2026: esta sonda dio TODO VERDE mientras produccion servia el corte
# ANTERIOR. No fallo nada porque no podia: la lista de meses, el mes vivo y el
# cruce por CID son IDENTICOS entre dos cortes consecutivos —la serie es
# acumulativa y el mes vivo tarda semanas en rotar—, asi que ninguna de esas
# comprobaciones distingue el corte de hoy del de la semana pasada. Se vio por
# casualidad, leyendo el `origen` que la sonda imprimia pero NO comparaba.
#
# El `origen` del meta SI distingue, y es la unica sena de este endpoint que
# lo hace. Sin esto la sonda confirmaba el despliegue por omision, que es la
# misma trampa del login de `sonda-grc-aaa-vivo.py`, dos horas antes y en otro
# disfraz. [[feedback-verificar-antes-asegurar]]
#
# Si falla, lo mas probable es la ventana de propagacion de Vercel: se
# reintenta antes de concluir, y por eso el detalle lo dice con palabras en
# vez de gritar un descuadre que no se ha medido.
og = (v.get('meta') or {}).get('origen') if isinstance(v, dict) else None
ok_og, motivo_og = juzga_origen(esp['origen'], og)
exige(ok_og, u'la API sirve el corte de HOY, no uno anterior',
      motivo_og + (u'' if ok_og
                   else u' — si el push es de hace un momento, es la ventana '
                        u'de propagacion de Vercel: reintentar antes de '
                        u'concluir fallo'))

# EL ANTECEDENTE: la fuente cargando VACIA sin avisar. Si el mapa por cuenta
# viene en cero para todas, no es un hallazgo — es el archivo que no llego.
c = api('/api/grc?mode=cuenta&cid=178812')
print(u'\n  /api/grc?mode=cuenta&cid=178812 -> %s'
      % json.dumps(c, ensure_ascii=False)[:220])
exige(isinstance(c, dict) and (c.get('mrrFin') is not None or c.get('filas')),
      u'el cruce por CID responde con datos (no vacio en silencio)')

# ── EL MODULO AAA TAMBIEN, QUE ES EL OTRO LADO DE LA MISMA CARGA ────────────
#
# Hasta el 16 nov 2026 esta sonda miraba SOLO /api/grc, que sirve
# `data/grc-zoho.json` (Facturacion). El otro destino del mismo corte —
# `app/churn/aaa-grc-data.ts`, que alimenta Churn · GRC AAA — no tenia NINGUNA
# comprobacion en produccion: se cargaba, se desplegaba y se daba por bueno.
# Son dos archivos distintos que se mueven juntos y pueden desincronizarse.
#
# `/churn` es 'use client', asi que no se puede leer del HTML. Pero
# `/api/cuentas/downgrade` declara `cobertura.grcAaaMeses` desde el mismo .ts,
# del lado del servidor: eso SI se puede preguntar. [[feedback-verificar-antes-asegurar]]
RX_MES_TS = re.compile(r"mes:\s*'([^']+)'")
ts = io.open(os.path.join(RAIZ, 'app', 'churn', 'aaa-grc-data.ts'),
             encoding='utf-8').read()
meses_ts = RX_MES_TS.findall(ts)
print(u'\n  app/churn/aaa-grc-data.ts declara %d meses, el ultimo «%s»'
      % (len(meses_ts), meses_ts[-1] if meses_ts else u'—'))

d2 = api('/api/cuentas/downgrade')
ma = ((d2.get('cobertura') or {}).get('grcAaaMeses')
      if isinstance(d2, dict) else None)
exige(isinstance(ma, list), u'/api/cuentas/downgrade declara los meses del AAA',
      u'llego %s' % type(ma).__name__)
if isinstance(ma, list):
    print(u'        la API publica %d: %s' % (len(ma), u', '.join(str(x) for x in ma)))
    ok, motivo = juzga_meses(meses_ts, ma)
    exige(ok, u'el AAA sirve el mes mas nuevo del .ts y no pierde ninguno', motivo)

print()
if fallos:
    print(u'  *** %d comprobacion(es) fallan: la pantalla NO sirve el corte de data/.'
          % len(fallos))
    sys.exit(1)
print(u'  /facturacion sirve el corte de data/grc-zoho.json y el modulo AAA')
print(u'  sirve los meses de app/churn/aaa-grc-data.ts.')
