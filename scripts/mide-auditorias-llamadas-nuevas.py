# -*- coding: utf-8 -*-
u"""Que ventana y que cifras traen las auditorias de llamadas cargadas, contra
   lo que publica la ficha de esa misma cuenta.

   Es el cruce de Agua Inmaculada: el documento y la ficha pueden cerrar cada
   uno por dentro y aun asi decir cosas distintas de lo mismo, porque miran
   ventanas distintas o definen «atendida» distinto. Eso solo se ve cruzando.

   Uso:  python scripts/mide-auditorias-llamadas-nuevas.py
"""
import collections
import io
import json
import os
import re
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8',
                              line_buffering=True)
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

DOCS = [
    (u'Ancona Autopartes', 'F4', '24924',
     u'/d/Archivos/Ancona_Autopartes_Auditoria_Llamadas.2026-11-30.html'),
    (u'IML · Instituto Medico Langle', 'F42', '79648',
     u'/d/Archivos/Auditoria_Llamadas_IML_CID79648.2026-11-30.html'),
    (u'Centro de Estudios de Posgrado', 'F63', '176567',
     u'/d/Archivos/Centro_Estudios_Posgrado_Auditoria_Llamadas.2026-11-30.html'),
]


def ruta(p):
    return p.replace('/d/', 'D:\\').replace('/', '\\')


# ── la ficha ────────────────────────────────────────────────────────────────
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _llamadas_ficha import carga          # noqa: E402

META, FICHA = carga()


def t(x):
    print(u'\n' + u'=' * 78 + u'\n  ' + x + u'\n' + u'=' * 78)


for nombre, cons, cid, p in DOCS:
    t(u'%s · %s · CID %s' % (nombre, cons, cid))
    pr = ruta(p)
    if not os.path.exists(pr):
        print(u'  *** NO ESTA EL ARCHIVO en %s. Esto no es «sin datos».' % pr)
        continue
    h = io.open(pr, encoding='utf-8', errors='replace').read()

    fechas = sorted(set(re.findall(r'20\d\d-\d\d-\d\d', h)))
    print(u'  EL DOCUMENTO')
    if fechas:
        print(u'      serie fechada: %s  →  %s  (%d fechas)'
              % (fechas[0], fechas[-1], len(fechas)))
    else:
        print(u'      sin fechas ISO; el documento las escribe en prosa.')
    meses = sorted(set(re.findall(r'20\d\d-\d\d(?!-)', h)))
    if meses:
        print(u'      meses citados: %s → %s' % (meses[0], meses[-1]))

    # como define «atendida» / «no atendida»
    for frase in (u'no atendida', u'no contestada', u'sin contestar',
                  u'perdida', u'atendida por un agente', u'buz', u'IVR',
                  u'autoservicio', u'men\xfa'):
        n = len(re.findall(frase, h, re.I))
        if n:
            print(u'      «%s» aparece %d vez(ces)' % (frase, n))

    f = FICHA.get(cid)
    print(u'  LA FICHA (app/cuentas/llamadas-data.ts)')
    if not f:
        print(u'      *** SIN LECTURA de llamadas para este CID. No es cero: '
              u'es que la entrega no lo trae.')
        continue
    e = f.get('ent') or {}
    s = f.get('sal') or {}
    print(u'      ventana hasta %s · mes cerrado %s · corte %s'
          % (f.get('hasta'), f.get('mesCerrado'), f.get('corte')))
    print(u'      entrantes %s · sin contestar %s (%.1f%%) · salientes %s'
          % (format(e.get('total', 0), ',d'), format(e.get('lost', 0), ',d'),
             100.0 * e.get('lost', 0) / e['total'] if e.get('total') else 0,
             format(s.get('total', 0), ',d')))
    mes = e.get('meses') or {}
    if mes:
        ult = sorted(mes)[-1]
        print(u'      ultimo mes con dato en la ficha: %s' % ult)

    # La pregunta que decide si hay contradiccion publicable:
    if fechas and f.get('hasta') and fechas[-1] > f['hasta']:
        print(u'  >>> EL DOCUMENTO LLEGA MAS LEJOS QUE LA FICHA '
              u'(%s contra %s). Las dos pantallas de la casa hablan de la '
              u'misma cuenta con ventanas distintas.' % (fechas[-1], f['hasta']))
    elif fechas:
        print(u'  >>> La ficha alcanza al documento.')
