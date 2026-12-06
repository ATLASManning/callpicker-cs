# -*- coding: utf-8 -*-
u"""QUIEN SALIO DEL CHURN EN ESTE CORTE, y cual de esos es cliente NUESTRO.

POR QUE EXISTE
--------------
`concilia-grc-export.py` prueba que el delta CIERRE al centavo: su trabajo es
que no se pierda dinero entre dos cortes. Pero imprime cientos de lineas de
nombres sueltos, y en el corte del 6 dic 2026 eran 125 filas por $261,781.56.
Ahi dentro puede haber una cuenta de la cartera que llevaba semanas contada
como perdida y que **acaba de facturar**, y nadie se entera: el conciliador
mira pesos, no duenos.

Esto mira lo otro. De las filas que DESAPARECEN del churn entre dos cortes,
cuales cruzan con `cuentas` — con su consecutivo, su asesor y su estado.

UNA SALIDA DEL CHURN NO ES UNA RESURRECCION, Y HAY QUE DECIRLO
---------------------------------------------------------------
Que una linea salga del churn significa que la fuente dejo de contarla como
perdida ese mes — normalmente porque facturo. NO significa que la cuenta este
sana, y **menos aun autoriza a tocar su `estado`**: ninguna baja ni ninguna
alta de estatus sin autorizacion. Esto MIDE y nombra; no escribe nada.
[[feedback-conciliacion-churn]] · [[regla-churn-mes-vencido]]

Y lo contrario tambien se imprime: las que ENTRAN. Una cuenta viva que entra
al churn de un mes CERRADO es la que hay que mirar primero.

USO
---
    python scripts/mide-salidas-churn-grc.py <ts_anterior> [<ts_nuevo>]

`<ts_nuevo>` por omision es `app/churn/aaa-grc-data.ts`. Solo lectura.
Sale 0 siempre: esto informa, no juzga.
"""
import collections
import io
import json
import os
import re
import sys
import unicodedata
import urllib.parse
import urllib.request

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', line_buffering=True)
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

FILA = re.compile(
    r"\{ cliente: '(.*?)', clas: '([^']*)',.*?"
    r"movimiento: '([^']*)', perdido: ([-\d.]+), perdido2: ([-\d.]+)")
MES = re.compile(r"mes:\s*'([^']*)'")


def norma(s):
    s = unicodedata.normalize('NFD', str(s or ''))
    s = u''.join(c for c in s if unicodedata.category(c) != 'Mn').lower()
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()


def lee(camino):
    u"""{(mes, cliente_normalizado): [(cliente, movimiento, perdido)]}"""
    txt = io.open(camino, encoding='utf-8').read()
    fuera = collections.defaultdict(list)
    mes = None
    for linea in txt.split('\n'):
        m = MES.search(linea)
        if m and 'cliente:' not in linea:
            mes = m.group(1)
        f = FILA.search(linea)
        if f and mes:
            fuera[(mes, norma(f.group(1)))].append(
                (f.group(1), f.group(3), float(f.group(4)) + float(f.group(5))))
    return fuera


def env():
    e = {}
    for nombre in ('.env.local', '.env'):
        p = os.path.join(RAIZ, nombre)
        if not os.path.exists(p):
            continue
        for linea in io.open(p, encoding='utf-8'):
            if '=' in linea and not linea.strip().startswith('#'):
                k, v = linea.split('=', 1)
                e.setdefault(k.strip(), v.strip().strip('"').strip("'"))
    return e


def cartera():
    u"""{nombre normalizado: (consecutivo, estado, asesor)}. Sin credenciales, vacio."""
    E = env()
    if not E.get('NEXT_PUBLIC_SUPABASE_URL') or not E.get('SUPABASE_SERVICE_ROLE_KEY'):
        return None
    q = urllib.parse.urlencode({'select': 'consecutivo,empresa,estado,asesor',
                                'limit': '5000'})
    H = {'apikey': E['SUPABASE_SERVICE_ROLE_KEY'],
         'Authorization': 'Bearer ' + E['SUPABASE_SERVICE_ROLE_KEY'],
         'Accept': 'application/json'}
    req = urllib.request.Request(
        E['NEXT_PUBLIC_SUPABASE_URL'] + '/rest/v1/cuentas?' + q, headers=H)
    filas = json.loads(urllib.request.urlopen(req, timeout=120).read().decode())
    return {norma(c.get('empresa')): (c.get('consecutivo'), c.get('estado'),
                                      c.get('asesor')) for c in filas if c.get('empresa')}


def main():
    if len(sys.argv) < 2:
        raise SystemExit(u'  uso: python scripts/mide-salidas-churn-grc.py '
                         u'<ts_anterior> [<ts_nuevo>]')
    antes = lee(sys.argv[1])
    nuevo = sys.argv[2] if len(sys.argv) > 2 else os.path.join(
        RAIZ, 'app', 'churn', 'aaa-grc-data.ts')
    ahora = lee(nuevo)

    salen = {k: v for k, v in antes.items() if k not in ahora}
    entran = {k: v for k, v in ahora.items() if k not in antes}
    print(u'\n  %s filas salieron del churn · %s entraron'
          % (u'{:,}'.format(sum(len(v) for v in salen.values())),
             u'{:,}'.format(sum(len(v) for v in entran.values()))))

    cart = cartera()
    if cart is None:
        print(u'\n  *** NO MEDIBLE contra la cartera: faltan credenciales en')
        print(u'      `.env.local`. Lo de arriba es el conteo crudo y nada mas;')
        print(u'      quien de esos es cliente nuestro queda SIN MEDIR.')
        return 0
    print(u'  cartera: %s cuentas' % u'{:,}'.format(len(cart)))

    for titulo, grupo, nota in (
        (u'SALEN DEL CHURN y son cuentas NUESTRAS', salen,
         u'La fuente dejo de contarlas como perdida ese mes — normalmente '
         u'porque facturaron.\n      NO es un alta de estatus: no se toca '
         u'`estado` sin autorizacion.'),
        (u'ENTRAN AL CHURN y son cuentas NUESTRAS', entran,
         u'Si alguna esta VIVA en la base, es la que hay que mirar primero.'),
    ):
        filas = []
        for (mes, clave), regs in grupo.items():
            if clave in cart:
                cons, estado, asesor = cart[clave]
                for nombre, mov, perd in regs:
                    filas.append((perd, mes, nombre, mov, cons, estado, asesor))
        filas.sort(reverse=True)
        print(u'\n  ' + u'=' * 86)
        print(u'  %s — %d' % (titulo, len(filas)))
        print(u'  ' + nota)
        if not filas:
            print(u'      ninguna')
            continue
        print(u'      %-11s %-32s %-20s %-5s %-12s %s'
              % (u'MES', u'CLIENTE (GRC)', u'MOVIMIENTO', u'CONS', u'ESTADO', u'IMPORTE'))
        for perd, mes, nombre, mov, cons, estado, asesor in filas:
            print(u'      %-11s %-32s %-20s %-5s %-12s $%s  %s'
                  % (mes, nombre[:32], mov[:20], cons or u'—', estado or u'—',
                     u'{:,.2f}'.format(perd), asesor or u''))
    print(u'')
    print(u'  LO QUE ESTO NO MIDE: por que salio cada una. Que una linea deje de')
    print(u'  aparecer no distingue «facturo» de «la fuente dejo de traerla».')
    print(u'  Eso lo separa el contraste contra el tablero, no este conteo.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
