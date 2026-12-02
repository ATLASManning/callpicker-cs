# -*- coding: utf-8 -*-
u"""SONDA 2: las columnas exactas de las tablas con las que se mide lo
   preventivo de un asesor. Sin esto, el reporte se escribe adivinando nombres
   de campo y un `select` que falla se lee como «no hay datos».
   [[feedback-cero-sin-medicion]]
"""
import io
import json
import os
import sys
import urllib.request
import urllib.error

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8',
                              line_buffering=True)
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def env(c):
    for l in io.open(os.path.join(RAIZ, '.env.local'), encoding='utf-8'):
        l = l.strip()
        if l.startswith(c + '='):
            return l.split('=', 1)[1].strip().strip('"').strip("'")


URL = env('NEXT_PUBLIC_SUPABASE_URL')
KEY = env('SUPABASE_SERVICE_ROLE_KEY') or env('SUPABASE_SERVICE_KEY')


def muestra(tabla, n=2):
    req = urllib.request.Request(
        u'%s/rest/v1/%s?select=*&limit=%d' % (URL, tabla, n),
        headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY})
    try:
        filas = json.loads(urllib.request.urlopen(req, timeout=60)
                           .read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        print(u'\n── %s ── NO SE PUDO · HTTP %s' % (tabla, e.code))
        return
    print(u'\n── %s ──' % tabla)
    if not filas:
        print(u'   VACIA')
        return
    for k in sorted(filas[0].keys()):
        v = filas[0][k]
        s = json.dumps(v, ensure_ascii=False) if not isinstance(v, str) else v
        print(u'   %-28s %s' % (k, (s or u'(vacío)')[:70]))


for t in ('seguimientos', 'actividades', 'reuniones', 'alertas_episodios',
          'alertas_sla', 'anexos', 'adopcion_producto', 'radar_respuestas',
          'uso_dashboard'):
    muestra(t)
