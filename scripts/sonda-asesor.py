# -*- coding: utf-8 -*-
u"""SONDA: que se puede medir de verdad de un asesor, y que NO.

   Paso previo al reporte. No concluye nada: dice que tablas responden, que
   columnas traen y cuantas filas hay para el asesor pedido. Lo que no se pueda
   medir tiene que salir aqui CON PALABRAS, porque un hueco silencioso en un
   reporte de desempeno se lee como un cero.
   [[feedback-cero-sin-medicion]] [[feedback-barrer-la-herramienta]]

   USO
       python scripts/sonda-asesor.py Dan
"""
import io
import json
import os
import sys
import urllib.parse
import urllib.request
import urllib.error

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8',
                              line_buffering=True)
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def env(clave):
    for linea in io.open(os.path.join(RAIZ, '.env.local'), encoding='utf-8'):
        linea = linea.strip()
        if linea.startswith(clave + '='):
            return linea.split('=', 1)[1].strip().strip('"').strip("'")
    return None


URL = env('NEXT_PUBLIC_SUPABASE_URL')
KEY = env('SUPABASE_SERVICE_ROLE_KEY') or env('SUPABASE_SERVICE_KEY')
if not URL or not KEY:
    print(u'  *** faltan credenciales en .env.local')
    sys.exit(2)


def pide(tabla, consulta=u'select=*&limit=1', esquema=None):
    u"""Devuelve (filas, total, error). `total` sale de Content-Range."""
    cab = {'apikey': KEY, 'Authorization': 'Bearer ' + KEY,
           'Prefer': 'count=exact'}
    if esquema:
        cab['Accept-Profile'] = esquema
    req = urllib.request.Request(
        u'%s/rest/v1/%s?%s' % (URL, tabla, consulta), headers=cab)
    try:
        r = urllib.request.urlopen(req, timeout=60)
        cuerpo = json.loads(r.read().decode('utf-8'))
        rango = r.headers.get('Content-Range', '')
        total = rango.split('/')[-1] if '/' in rango else u'?'
        return cuerpo, total, None
    except urllib.error.HTTPError as e:
        return None, None, u'HTTP %s · %s' % (
            e.code, e.read().decode('utf-8', 'replace')[:180])
    except Exception as e:
        return None, None, u'%s' % e


def titulo(t):
    print(u'\n' + u'═' * 74)
    print(u'  ' + t)
    print(u'═' * 74)


def columnas(tabla, esquema=None):
    filas, total, err = pide(tabla, u'select=*&limit=1', esquema)
    if err:
        print(u'  %-26s NO SE PUDO LEER · %s' % (tabla, err))
        return []
    cols = sorted(filas[0].keys()) if filas else []
    print(u'  %-26s %6s fila(s) · %d columna(s)' % (tabla, total, len(cols)))
    if not filas:
        print(u'      la tabla EXISTE pero esta VACIA — eso no es un cero de '
              u'negocio, es ausencia de registro')
    return cols


def main():
    quien = sys.argv[1] if len(sys.argv) > 1 else u'Dan'
    q = urllib.parse.quote(quien)

    titulo(u'1 · ¿QUIEN ES «%s» EN LOS DATOS?' % quien)
    for tabla, campo in ((u'usuarios', u'asesor_nombre'),
                         (u'usuarios', u'nombre')):
        filas, _t, err = pide(
            tabla, u'select=*&%s=ilike.*%s*' % (campo, q))
        if err:
            print(u'  usuarios.%-14s NO SE PUDO LEER · %s' % (campo, err))
            continue
        for f in (filas or []):
            print(u'  usuarios.%-14s -> %s' % (campo, json.dumps(
                {k: v for k, v in f.items()
                 if k in ('email', 'nombre', 'asesor_nombre', 'rol',
                          'activo', 'created_at')},
                ensure_ascii=False)))
        if not filas:
            print(u'  usuarios.%-14s sin coincidencias' % campo)

    titulo(u'2 · COLUMNAS DE CADA FUENTE (y si responde)')
    tablas = ['cuentas', 'reuniones', 'seguimientos', 'actividades',
              'alertas_episodios', 'alertas_sla', 'anexos', 'tickets',
              'uso_dashboard', 'adopcion_producto', 'health_score_historial',
              'oportunidades', 'atlas_bitacora', 'buzon_cliente',
              'tareas_hueco', 'radar_respuestas']
    cols = {}
    for t in tablas:
        cols[t] = columnas(t)

    titulo(u'3 · ¿QUE TABLAS SABEN DE UN ASESOR, Y POR QUE CAMPO?')
    pistas = ('asesor', 'asesor_nombre', 'usuario', 'email', 'creado_por',
              'responsable', 'autor', 'registrado_por')
    for t in tablas:
        hay = [c for c in cols.get(t, []) if c in pistas]
        print(u'  %-26s %s' % (t, u', '.join(hay) if hay
                               else u'— ninguno directo (se cruza por cuenta)'))

    titulo(u'4 · CUANTO HAY DE «%s» EN CADA UNA' % quien)
    for t in tablas:
        for c in [x for x in cols.get(t, []) if x in pistas]:
            filas, total, err = pide(
                t, u'select=%s&%s=ilike.*%s*&limit=1' % (c, c, q))
            if err:
                print(u'  %-26s %-16s NO SE PUDO · %s' % (t, c, err[:60]))
            else:
                print(u'  %-26s %-16s %s fila(s)' % (t, c, total))

    titulo(u'5 · EL ESQUEMA `prediccion` (snapshot semanal)')
    for t in ('snapshot_semanal',):
        filas, total, err = pide(t, u'select=*&limit=1', esquema='prediccion')
        if err:
            print(u'  prediccion.%-18s NO SE PUDO LEER · %s' % (t, err))
        else:
            print(u'  prediccion.%-18s %s fila(s) · columnas: %s'
                  % (t, total, u', '.join(sorted(filas[0].keys()))
                     if filas else u'(vacia)'))

    print(u'\n  Lo que esta sonda NO contesta se dice en el reporte con '
          u'palabras, no con un cero.\n')


if __name__ == '__main__':
    main()
