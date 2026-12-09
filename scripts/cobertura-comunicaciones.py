# -*- coding: utf-8 -*-
u"""
¿EL CORTE DE COMUNICACIONES CUBRE TODAS LAS CUENTAS ASIGNADAS?
==============================================================

La pregunta no es «cuántas barrí» —ésa la contesta el propio corte y siempre
cierra consigo misma—. Es **cuántas cuentas tienen asesor y cuántas de ésas
NO están en el corte**. Un barrido que cierra sobre su propia lista puede
dejar fuera media cartera sin que nada reviente: la lista de entrada era
corta, no el barrido.

Por eso este guión arranca de SUPABASE, no del JSON. Y por eso declara el
hueco con nombre y apellidos, para que se pueda barrer.

    python scripts/cobertura-comunicaciones.py            # resumen
    python scripts/cobertura-comunicaciones.py --faltan   # + la lista

Salida 0 siempre: esto MIDE, no aprueba. Un verificador que concluye éxito
por defecto es peor que no tenerlo. [[feedback-verificar-antes-asegurar]]
"""
from __future__ import print_function

import io
import json
import os
import sys
import urllib.error
import urllib.request

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

LOTES = (
    'barrido-comunicaciones-2026-12-09.json',
    'barrido-comunicaciones-2026-12-09-lote2.json',
    'barrido-comunicaciones-2026-12-09-lote3.json',
)


def entorno():
    ruta = os.path.join(RAIZ, '.env.local')
    if not os.path.exists(ruta):
        return {}
    d = {}
    for linea in io.open(ruta, encoding='utf-8'):
        linea = linea.strip()
        if not linea or linea.startswith('#') or '=' not in linea:
            continue
        k, v = linea.split('=', 1)
        d[k.strip()] = v.strip().strip('"').strip("'")
    return d


def rest(env, tabla, consulta):
    base = env.get('NEXT_PUBLIC_SUPABASE_URL', '').rstrip('/')
    llave = env.get('SUPABASE_SERVICE_ROLE_KEY') or env.get('NEXT_PUBLIC_SUPABASE_ANON_KEY')
    if not base or not llave:
        return None, u'faltan credenciales en .env.local'
    url = u'%s/rest/v1/%s?%s' % (base, tabla, consulta)
    pet = urllib.request.Request(url, headers={
        'apikey': llave, 'Authorization': 'Bearer %s' % llave, 'Accept': 'application/json'})
    try:
        with urllib.request.urlopen(pet, timeout=30) as r:
            return json.loads(r.read().decode('utf-8')), None
    except urllib.error.HTTPError as e:
        return None, u'HTTP %s · %s' % (e.code, e.read().decode('utf-8', 'replace')[:160])
    except Exception as e:                                    # noqa: BLE001
        return None, u'%s' % e


def main():
    ver_faltan = '--faltan' in sys.argv

    # ── EL CORTE ────────────────────────────────────────────────────────────
    cids_corte = set()
    for nombre in LOTES:
        ruta = os.path.join(RAIZ, 'data', nombre)
        if not os.path.exists(ruta):
            print(u'FALTA el lote %s — la cobertura medida seria FALSA por lo bajo' % nombre)
            return 0
        for c in json.load(io.open(ruta, encoding='utf-8'))['cuentas']:
            cids_corte.add(unicode(c['cid']) if sys.version_info[0] == 2 else str(c['cid']))

    # ── LA CARTERA ──────────────────────────────────────────────────────────
    env = entorno()
    filas, err = rest(env, 'cuentas',
                      'select=id,cid,consecutivo,empresa,asesor,estado&limit=5000')
    if err:
        # NO se concluye nada. Un error de lectura que se imprime como «0
        # faltantes» diria que la cobertura es total.
        print(u'NO SE PUDO LEER `cuentas`: %s' % err)
        print(u'La cobertura NO se midio. Esto no es un cero.')
        return 0
    if not filas:
        print(u'`cuentas` devolvio CERO filas sin declarar error.')
        print(u'La cobertura NO se midio: un cruce contra una tabla vacia')
        print(u'diria que ninguna cuenta esta cubierta, y eso seria mentira.')
        return 0

    asignadas = [f for f in filas if (f.get('asesor') or '').strip()]
    sin_asesor = len(filas) - len(asignadas)

    con_cid = [f for f in asignadas if str(f.get('cid') or '').strip()]
    sin_cid = [f for f in asignadas if not str(f.get('cid') or '').strip()]

    cubiertas = [f for f in con_cid if str(f['cid']).strip() in cids_corte]
    faltan = [f for f in con_cid if str(f['cid']).strip() not in cids_corte]

    # Por estado, porque «asignada» no quiere decir viva.
    def por_estado(xs):
        d = {}
        for f in xs:
            d[f.get('estado') or 'sin estado'] = d.get(f.get('estado') or 'sin estado', 0) + 1
        return d

    print(u'')
    print(u'COBERTURA DEL CORTE DE COMUNICACIONES (9 dic 2026)')
    print(u'=' * 66)
    print(u'  filas en `cuentas`                   %4d' % len(filas))
    print(u'  CON asesor asignado                  %4d   (sin asesor: %d)'
          % (len(asignadas), sin_asesor))
    print(u'  ...de esas, con CID                  %4d   (SIN CID: %d)'
          % (len(con_cid), len(sin_cid)))
    print(u'')
    print(u'  CUBIERTAS por el corte               %4d' % len(cubiertas))
    print(u'  NO barridas                          %4d' % len(faltan))
    if con_cid:
        print(u'  cobertura                          %5.1f%%'
              % (100.0 * len(cubiertas) / len(con_cid)))
    print(u'')
    print(u'  CIDs en el corte que NO son de una cuenta asignada: %d'
          % len(cids_corte - set(str(f['cid']).strip() for f in con_cid)))

    if faltan:
        print(u'')
        print(u'  Las NO barridas, por estado: %s'
              % (u', '.join(u'%s %d' % (k, v) for k, v in sorted(por_estado(faltan).items()))))
    if sin_cid:
        print(u'')
        print(u'  SIN CID (no se pueden barrir: el conector pregunta por CID): %s'
              % (u', '.join(u'%s %s' % (f.get('consecutivo') or '?', f.get('empresa') or '?')
                            for f in sin_cid[:12])))
        if len(sin_cid) > 12:
            print(u'    y %d mas' % (len(sin_cid) - 12))

    if ver_faltan and faltan:
        print(u'')
        print(u'  LISTA DE LO QUE FALTA POR BARRER')
        print(u'  ' + u'-' * 62)
        for f in sorted(faltan, key=lambda x: (x.get('asesor') or '', x.get('consecutivo') or '')):
            print(u'  %-8s %-5s %-40s %s'
                  % (f.get('asesor') or '?', f.get('consecutivo') or '?',
                     (f.get('empresa') or '?')[:40], f.get('cid')))

    print(u'')
    return 0


if __name__ == '__main__':
    sys.exit(main())
