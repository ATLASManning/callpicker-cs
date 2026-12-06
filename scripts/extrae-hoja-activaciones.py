# -*- coding: utf-8 -*-
u"""Saca la PRIMERA HOJA del libro de Activaciones a un .xlsx de una sola hoja.

   POR QUE EXISTE
   --------------
   `data/activaciones.xlsx` no tiene generador: el archivo ES el dato, y el
   modulo (`app/activaciones/page.tsx`) busca la hoja por el NOMBRE `Hoja1`.
   Hasta el 29 nov 2026 el origen llegaba ya asi, como el export de una sola
   pestania.

   El 6 dic 2026 llego el LIBRO ENTERO: 33 hojas —`Registros`, `Salud del
   cliente`, `pulso`, `Dashboard 2026`, `Calc_Data`…— y 5.58 MB contra los 504
   KB de siempre. Copiarlo tal cual hace dos danios a la vez:

     1. No hay ninguna hoja llamada `Hoja1`, asi que la pantalla queda VACIA
        sin un solo error. `diff-activaciones.py` lo bloqueo.
     2. Mete 32 hojas internas al repositorio y a la lambda de Vercel. Lo que
        hay dentro de ellas no se ha mirado, y `data/` viaja con el despliegue.

   Asi que de ese libro se toma SOLO LA PRIMERA HOJA y se escribe un .xlsx de
   una hoja llamada `Hoja1`, que es el contrato que el modulo ya tiene. El resto
   no se tira en silencio: se nombra una por una.

   NO DECIDE NADA MAS. No filtra filas, no corrige celdas, no reordena
   columnas: solo cambia el envoltorio. Si la primera hoja trae una estructura
   distinta, eso lo tiene que ver `diff-activaciones.py` sobre la salida, que es
   su trabajo — este guion no se lo puede tapar.

   USO
       python scripts/extrae-hoja-activaciones.py [origen.xlsx] [destino.xlsx]

   Por defecto lee `D:\\Archivos\\Tablero de Activaciones 2.0.xlsx` y escribe
   `D:\\Archivos\\activaciones-hoja1.xlsx`, que es lo que luego se le pasa al
   diff y se copia a `data/`.
"""
import io
import os
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8',
                              line_buffering=True)

try:
    import openpyxl
except ImportError:
    raise SystemExit(u'Falta openpyxl. No se extrae a ciegas.')

ORIGEN = (sys.argv[1] if len(sys.argv) > 1
          else r'D:\Archivos\Tablero de Activaciones 2.0.xlsx')
DESTINO = (sys.argv[2] if len(sys.argv) > 2
           else r'D:\Archivos\activaciones-hoja1.xlsx')
HOJA_DESTINO = 'Hoja1'          # el modulo la busca por NOMBRE

if not os.path.exists(ORIGEN):
    raise SystemExit(u'NO ENCONTRE "%s". Eso no es «sin datos nuevos».' % ORIGEN)

print(u'  ORIGEN  %s  (%.2f MB)'
      % (ORIGEN, os.path.getsize(ORIGEN) / 1024.0 / 1024.0))

# `data_only=True` da el valor CALCULADO. Si el libro trajera formulas sin
# valor en cache, aqui saldrian None en bloque — por eso al final se cuenta
# cuantas celdas quedaron vacias por columna y se dice.
wb = openpyxl.load_workbook(ORIGEN, data_only=True)
primera = wb.sheetnames[0]
print(u'  hojas en el libro: %d' % len(wb.sheetnames))
print(u'  SE TOMA la primera: «%s»' % primera)
if len(wb.sheetnames) > 1:
    print(u'  NO entran las otras %d (quedan en el origen, no se tocan):'
          % (len(wb.sheetnames) - 1))
    for h in wb.sheetnames[1:]:
        print(u'      «%s»' % h)

ws = wb[primera]
filas = list(ws.iter_rows())
if not filas:
    raise SystemExit(u'La hoja «%s» esta VACIA. Eso es un origen roto, no un '
                     u'tablero sin activaciones.' % primera)

cab = [c.value for c in filas[0]]
print()
print(u'  %d fila(s) con encabezado · %d columna(s)' % (len(filas), len(cab)))

sal = openpyxl.Workbook()
hs = sal.active
hs.title = HOJA_DESTINO
for fila in filas:
    for c in fila:
        d = hs.cell(row=c.row, column=c.column, value=c.value)
        # El formato de numero viaja con la celda. Sin el, una fecha de verdad
        # se escribe como numero pelado y SheetJS la lee como serial: el modulo
        # la aguanta, pero la celda deja de decir lo que es y la siguiente
        # lectura ya no puede distinguir una fecha de un importe.
        if c.number_format:
            d.number_format = c.number_format
sal.save(DESTINO)
sal.close()
wb.close()

# ── LA COMPROBACION, sobre lo ESCRITO y no sobre lo que se penso escribir ───
rel = openpyxl.load_workbook(DESTINO, read_only=True, data_only=True)
if rel.sheetnames != [HOJA_DESTINO]:
    raise SystemExit(u'El destino quedo con las hojas %s en vez de solo «%s».'
                     % (rel.sheetnames, HOJA_DESTINO))
rw = rel[HOJA_DESTINO]
it = rw.iter_rows(values_only=True)
cab2 = list(next(it))
n = 1
vacias = [0] * len(cab2)
for r in it:
    n += 1
    for i in range(min(len(r), len(vacias))):
        if r[i] is None or (isinstance(r[i], str) and not r[i].strip()):
            vacias[i] += 1
rel.close()

fallos = []
if cab2 != cab:
    fallos.append(u'el encabezado escrito no es el leido')
if n != len(filas):
    fallos.append(u'se escribieron %d filas y la hoja traia %d' % (n, len(filas)))

datos = max(n - 1, 1)
llenas = [i for i, v in enumerate(vacias) if v < datos]
print(u'  escrito %s (%.2f MB) · hoja «%s» · %d fila(s) · %d columna(s) con '
      u'algun dato de %d'
      % (DESTINO, os.path.getsize(DESTINO) / 1024.0 / 1024.0, HOJA_DESTINO,
         n, len(llenas), len(cab2)))
if not llenas:
    fallos.append(u'TODAS las columnas salieron vacias: el libro trae formulas '
                  u'sin valor en cache y lo extraido no es dato')

print()
for f in fallos:
    print(u'  *** %s' % f)
if fallos:
    print(u'  *** %d problema(s). NO copiar.' % len(fallos))
    sys.exit(1)
print(u'  la extraccion es fiel: mismo encabezado, mismas filas, una sola hoja.')
print(u'  NO MEDIDO aqui: si la ESTRUCTURA sigue siendo la que el modulo espera '
      u'ni si el contenido empeoro. Eso es diff-activaciones.py sobre este '
      u'archivo, y hay que correrlo.')
