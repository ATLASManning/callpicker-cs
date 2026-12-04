# -*- coding: utf-8 -*-
u"""Que la VENTANA de cada cuenta sea coherente con lo que la ficha va a decir.

   `llamadas-data.ts` lleva tres campos por cuenta que deciden el texto y la
   grafica del panel de llamadas:

       hasta       hasta cuando se miro        -> dias de silencio, mes parcial
       mesCerrado  su ultimo mes COMPLETO      -> «en <mes> quedaron sin contestar N»
       baseFin     hasta donde llega su base   -> «su propia base de ene a <mes>»

   Con una sola entrega por corrida los tres eran globales y daba igual. Desde
   el 4 dic 2026 conviven CINCO cortes (14 sep, 12 oct, 26 y 30 nov, 1 y 2 dic),
   y cada combinacion mal armada produce una frase falsa que no revienta nada:

     1. `mesCerrado` adelantado -> `cerrado` sale vacio y la ficha publica
        «sin registro de entrantes en noviembre» de una cuenta que nunca se
        miro en noviembre. Un cero fabricado por el corte ajeno.
     2. `baseFin` >= `mesCerrado` -> la base incluye el mes que se esta
        comparando y se compara contra si misma.
     3. `baseFin` que no cuadra con `mesCerrado` -> el texto nombra una ventana
        distinta de la que se sumo.
     4. `hasta` anterior a la ultima llamada -> dias de silencio negativos.

   Esto NO mide si las cifras son correctas: mide que la ventana que se publica
   sea la que se leyo. Las cifras las cierra `verifica-fusion-llamadas.py`.

   Uso:  python scripts/revisa-ventanas-llamadas.py
"""
import collections
import io
import os
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8',
                              line_buffering=True)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _llamadas_ficha import carga          # noqa: E402

META, FICHA = carga()
MESES = META['meses']
print(u'corte global %s · mes cerrado %s · base hasta %s · %d cuentas'
      % (META.get('corte'), META.get('mesCerrado'), META.get('baseFin'),
         len(FICHA)))
print(u'eje de meses: %s → %s' % (MESES[0], MESES[-1]))

fallos = []
ceros = []
reparto = collections.Counter()

for cid, d in sorted(FICHA.items()):
    emp = d.get('empresa') or u'(sin nombre en la fuente)'
    hasta = d.get('hasta') or META.get('corte')
    cerr = d.get('mesCerrado') or META.get('mesCerrado')
    bfin = d.get('baseFin') or META.get('baseFin')
    reparto[hasta] += 1
    ent = d.get('ent') or {}
    meses = ent.get('meses') or {}

    # 1 · el mes cerrado tiene que estar DENTRO de la ventana
    if cerr and cerr > hasta[:7]:
        fallos.append(u'CID %s (%s): mesCerrado %s va mas alla de hasta %s'
                      % (cid, emp, cerr, hasta))
    # Un mes cerrado SIN FILAS no es un fallo si ese mes se leyo: es un CERO
    # MEDIDO, y de los que valen. Lo que seria un fallo es confundirlo con un
    # hueco, y eso se decide comparando contra `hasta` —lo que hace el bloque
    # de arriba—, no contra la existencia de la fila. Se listan aparte porque
    # cada uno es una cuenta que un mes entero no recibio una sola llamada.
    if ent.get('total') and cerr and cerr not in meses:
        ceros.append((cid, emp, cerr, ent['total'], hasta))

    # 2 y 3 · la base termina ANTES del mes cerrado, y en el mes de al lado
    if bfin and cerr:
        if bfin >= cerr:
            fallos.append(u'CID %s (%s): baseFin %s no es anterior a '
                          u'mesCerrado %s: la base se compara contra si misma'
                          % (cid, emp, bfin, cerr))
        elif cerr in MESES and bfin in MESES:
            if MESES.index(cerr) - MESES.index(bfin) != 1:
                fallos.append(u'CID %s (%s): entre baseFin %s y mesCerrado %s '
                              u'queda un hueco: el texto nombra una ventana '
                              u'que no es la que se sumo'
                              % (cid, emp, bfin, cerr))

    # 4 · no se puede haber mirado ANTES de la ultima llamada
    ult = d.get('ultima')
    if ult and ult > hasta:
        fallos.append(u'CID %s (%s): su ultima llamada es del %s y la lectura '
                      u'dice llegar solo al %s' % (cid, emp, ult, hasta))

print()
print(u'cuentas por corte:')
for k, v in sorted(reparto.items()):
    print(u'    %s   %3d' % (k, v))

if ceros:
    print()
    print(u'CEROS MEDIDOS · su mes cerrado se leyo completo y no entro ni una '
          u'llamada. No es un hueco, y la ficha tiene que decirlo con esas '
          u'palabras:')
    for cid, emp, cerr, tot, hasta in sorted(ceros, key=lambda x: -x[3])[:12]:
        print(u'    CID %-8s %-34s %s cerrado · %s entrantes en toda su '
              u'ventana (hasta %s)'
              % (cid, emp[:34], cerr, format(tot, ',d'), hasta))
    if len(ceros) > 12:
        print(u'    ... y %d mas' % (len(ceros) - 12))

print()
if fallos:
    for f in fallos:
        print(u'  *** %s' % f)
    print(u'  *** %d problema(s) de ventana' % len(fallos))
else:
    print(u'  las %d ventanas son coherentes: ningun mes cerrado fuera de su '
          u'lectura, ninguna base que se compare consigo misma, ninguna '
          u'llamada posterior al corte.' % len(FICHA))
print(u'  NO MEDIDO aqui: si las CIFRAS son correctas. Eso es '
      u'verifica-fusion-llamadas.py.')
sys.exit(1 if fallos else 0)
