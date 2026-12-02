# -*- coding: utf-8 -*-
u"""CONTROL: ¿de quien son las fallas de NOVIEMBRE?

   El reporte de desempeno afirmaba «noviembre: 22 fallas, 19 de ellas de GTC».
   19 es el TOTAL DEL ANIO de GTC, no su noviembre. Confundir un acumulado con
   un mes convierte una cuenta en culpable de un mes que no causo.
   [[feedback-metricas-derivadas-origen]] [[feedback-auditorias-verificar]]

   Uso:  python scripts/verifica-fallas-noviembre.py Dan
"""
import collections
import io
import json
import os
import sys
import urllib.parse
import urllib.request

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8',
                              line_buffering=True)
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QUIEN = sys.argv[1] if len(sys.argv) > 1 else u'Dan'


def env(c):
    for l in io.open(os.path.join(RAIZ, '.env.local'), encoding='utf-8'):
        l = l.strip()
        if l.startswith(c + '='):
            return l.split('=', 1)[1].strip().strip('"').strip("'")


URL = env('NEXT_PUBLIC_SUPABASE_URL')
KEY = env('SUPABASE_SERVICE_ROLE_KEY') or env('SUPABASE_SERVICE_KEY')
req = urllib.request.Request(
    u'%s/rest/v1/cuentas?select=consecutivo,empresa,cid&asesor=eq.%s'
    % (URL, urllib.parse.quote(QUIEN)),
    headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY})
cta = json.loads(urllib.request.urlopen(req, timeout=90).read().decode('utf-8'))
cids = {}
for c in cta:
    k = str(c.get('cid') or '').strip()
    if k:
        cids[k] = c

tk = json.load(io.open(os.path.join(RAIZ, 'lib', 'tickets-data.json'),
                       encoding='utf-8'))
fall = [x for x in tk
        if (x.get('es_falla') or '').strip().lower() in ('si', u'sí')
        and str(x.get('cid') or '').strip() in cids]
print(u'Fallas en la cartera de %s: %d' % (QUIEN, len(fall)))

print(u'\n-- NOVIEMBRE 2026: quien puso las fallas del mes --')
nov = [x for x in fall if (x.get('fecha') or '')[:7] == '2026-11']
cn = collections.Counter(str(x.get('cid')).strip() for x in nov)
print(u'  total de noviembre: %d' % len(nov))
for cid, n in cn.most_common(20):
    c = cids[cid]
    print(u'  %-6s %-36s %3d' % (c.get('consecutivo'),
                                 (c.get('empresa') or u'?')[:36], n))

print(u'\n-- GTC (D1): su serie mensual, para separar el anio del mes --')
d1 = [c for c in cta if c.get('consecutivo') == 'D1']
if d1:
    cid1 = str(d1[0].get('cid')).strip()
    serie = collections.Counter((x.get('fecha') or '')[:7]
                                for x in fall
                                if str(x.get('cid')).strip() == cid1)
    print(u'  CID %s · %s' % (cid1, d1[0].get('empresa')))
    for m in sorted(serie):
        print(u'      %s  %2d' % (m, serie[m]))
    print(u'  TOTAL del anio: %d · NOVIEMBRE: %d'
          % (sum(serie.values()), serie.get('2026-11', 0)))
else:
    print(u'  D1 no esta en la cartera consultada. Esto NO es un cero.')

print(u'\n-- Nombres que la fuente usa para esos CID (por si hay dos etiquetas) --')
etq = collections.defaultdict(collections.Counter)
for x in fall:
    etq[str(x.get('cid')).strip()][x.get('cuenta') or u'(sin etiqueta)'] += 1
for cid, n in cn.most_common(6):
    print(u'  %-6s %s' % (cids[cid].get('consecutivo'), dict(etq[cid])))
