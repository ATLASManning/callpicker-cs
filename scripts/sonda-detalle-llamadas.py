# -*- coding: utf-8 -*-
u"""SONDA de un export `Detalle_llamadas_<CID>_<nombre>_2026.xlsx`.

   Es una TERCERA forma de la fuente de llamadas, distinta de las dos que ya
   conocemos (la detallada de 0-40% y la amplia de mayor consumo). Antes de
   dejar que toque la ficha hay que saber: que columnas trae, que ventana
   cubre, y si `destination_type` usa el mismo vocabulario. Suponerlo es como
   dar por hecho que un archivo nuevo significa lo mismo que el viejo.

   Uso:  python -I scripts/sonda-detalle-llamadas.py <ruta.xlsx> [...]
"""
import collections
import io
import os
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8',
                              line_buffering=True)

try:
    from openpyxl import load_workbook
except ImportError:
    raise SystemExit(u'Falta openpyxl. No se sondea a ciegas.')

RAPIDO = '--rapido' in sys.argv
ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
if not ARGS:
    raise SystemExit(u'Falta la ruta del .xlsx')

for ruta in ARGS:
    print(u'\n' + u'=' * 78)
    print(u'  ' + os.path.basename(ruta))
    print(u'=' * 78)
    if not os.path.exists(ruta):
        print(u'  *** NO EXISTE. Esto no es «sin datos».')
        continue
    wb = load_workbook(ruta, read_only=True, data_only=True)
    for hoja in wb.sheetnames:
        ws = wb[hoja]
        filas = ws.iter_rows(values_only=True)
        try:
            cab = next(filas)
        except StopIteration:
            print(u'  hoja «%s»: VACIA' % hoja)
            continue
        cab = [u'' if c is None else str(c).strip() for c in cab]
        print(u'  hoja «%s» · %s filas declaradas · %d columnas'
              % (hoja, ws.max_row, len(cab)))
        print(u'      columnas: %s' % u' | '.join(cab))

        # Indices de lo que nos importa, por nombre, sin suponer el orden
        def idx(*nombres):
            for n in nombres:
                for i, c in enumerate(cab):
                    if c.lower() == n.lower():
                        return i
            return None

        i_dt = idx('destination_type', 'tipo_destino', 'destino')
        i_dir = idx('direction', 'direccion', 'dirección', 'tipo')
        i_f = idx('date', 'fecha', 'start_time', 'call_date', 'datetime')
        i_min = idx('total_minutes', 'minutos', 'duration', 'duracion')
        print(u'      destination_type=%s · direction=%s · fecha=%s · minutos=%s'
              % (i_dt, i_dir, i_f, i_min))

        if RAPIDO:
            # Solo cabecera: para comprobar que DOCE archivos tienen la misma
            # forma sin leer 50 MB. Lo que no se midio no se afirma.
            print(u'      (--rapido: no se leyeron las filas, asi que ni la '
                  u'ventana ni el reparto estan medidos aqui)')
            continue

        dt = collections.Counter()
        dr = collections.Counter()
        fechas = []
        n = 0
        for f in filas:
            n += 1
            if i_dt is not None and i_dt < len(f):
                dt[f[i_dt]] += 1
            if i_dir is not None and i_dir < len(f):
                dr[f[i_dir]] += 1
            if i_f is not None and i_f < len(f) and f[i_f] is not None:
                fechas.append(str(f[i_f])[:10])
        print(u'      filas leidas: %s' % format(n, ',d'))
        if fechas:
            fechas.sort()
            print(u'      ventana: %s  →  %s' % (fechas[0], fechas[-1]))
        else:
            print(u'      SIN columna de fecha reconocida: la ventana NO se '
                  u'pudo medir aqui.')
        if dr:
            print(u'      direction: %s' % dict(dr.most_common(8)))
        if dt:
            print(u'      destination_type: %s' % dict(dt.most_common(10)))
        else:
            print(u'      SIN destination_type reconocido. El reparto '
                  u'atendida/menu/buzon NO se puede calcular con este archivo.')
    wb.close()
