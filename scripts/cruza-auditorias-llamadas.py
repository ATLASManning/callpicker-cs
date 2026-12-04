# -*- coding: utf-8 -*-
u"""CRUCE: las auditorias que hablan de llamadas contra lo que publica la FICHA.

   La clase de error de Agua Inmaculada: tres documentos de la misma cuenta
   publicaron tres cifras de «llamadas no atendidas» porque cada uno definia
   «atendida» distinto, y la aritmetica de cada uno cerraba por dentro. Eso no
   se caza sumando: se caza CRUZANDO con la fuente.

   Aqui se cruza, por cuenta:
     - lo que publica la ficha  (`app/cuentas/llamadas-data.ts`)
     - lo que publica su auditoria (`app/auditoria/<id>-data.ts`)
   y se listan las cuentas con auditoria de llamadas cuya ficha va en una
   aniada mas vieja, que es donde las dos pantallas pueden contradecirse.

   Uso:  python scripts/cruza-auditorias-llamadas.py [consecutivo|cid]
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
FILTRO = sys.argv[1] if len(sys.argv) > 1 else None

# ── la ficha ────────────────────────────────────────────────────────────────
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _llamadas_ficha import carga          # noqa: E402

META, FICHA = carga()
print(u'FICHA · corte %s · mes cerrado %s · %d cuentas'
      % (META.get('corte'), META.get('mesCerrado'), len(FICHA)))

# ── el registro de auditorias ───────────────────────────────────────────────
reg = io.open(os.path.join(RAIZ, 'app', 'auditoria', 'registry.ts'),
              encoding='utf-8').read()
REFS = []
for mm in re.finditer(
        r"\{\s*id:\s*'([^']+)',\s*nombre:\s*'((?:[^'\\]|\\.)*)',\s*"
        r"consecutivos:\s*\[([^\]]*)\]", reg):
    cons = re.findall(r"'([^']+)'", mm.group(3))
    REFS.append({'id': mm.group(1), 'nombre': mm.group(2), 'cons': cons})
print(u'REGISTRO · %d auditorias' % len(REFS))

# ── cuentas: consecutivo -> cid ─────────────────────────────────────────────
# OJO: el CID NO se saca del archivo de la auditoria. Ese patron no existe ahi
# y un regex que no casa devuelve vacio, que luego se imprime como «SIN
# LECTURA» — un cero fabricado por el cruce, no un hallazgo. Viene de `cuentas`.
import urllib.request


def env(c):
    for l in io.open(os.path.join(RAIZ, '.env.local'), encoding='utf-8'):
        l = l.strip()
        if l.startswith(c + '='):
            return l.split('=', 1)[1].strip().strip('"').strip("'")


URL = env('NEXT_PUBLIC_SUPABASE_URL')
KEY = env('SUPABASE_SERVICE_ROLE_KEY') or env('SUPABASE_SERVICE_KEY')
req = urllib.request.Request(
    u'%s/rest/v1/cuentas?select=consecutivo,empresa,cid,asesor,estado'
    % URL, headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY,
                    'Range-Unit': 'items', 'Range': '0-999'})
CTA = json.loads(urllib.request.urlopen(req, timeout=90).read().decode('utf-8'))
PORCONS = {}
for c in CTA:
    if c.get('consecutivo'):
        PORCONS[c['consecutivo']] = c
print(u'CUENTAS · %d en cartera' % len(CTA))


PALABRAS = (u'llamada', u'entrante', u'saliente', u'perdida', u'no contestada',
            u'sin contestar', u'buzon', u'buzón', u'ivr', u'contestada',
            u'atendida')


def mide_auditoria(aid):
    """Que dice de llamadas el archivo de la auditoria."""
    ruta = os.path.join(RAIZ, 'app', 'auditoria', aid + '-data.ts')
    if not os.path.exists(ruta):
        return None
    t = io.open(ruta, encoding='utf-8').read()
    bajo = t.lower()
    menciones = sum(bajo.count(p) for p in PALABRAS)
    # ventanas de fecha que declara el documento
    fechas = sorted(set(re.findall(r'20\d\d-\d\d(?:-\d\d)?', t)))
    # cifras grandes con formato de miles, candidatas a totales de llamadas
    return {'menciones': menciones, 'fechas': fechas, 'bytes': len(t)}


print(u'\n' + u'=' * 78)
print(u'  AUDITORIAS QUE HABLAN DE LLAMADAS, Y LA ANIADA DE SU FICHA')
print(u'=' * 78)
print(u'  %-26s %-7s %-9s %9s %-12s %-12s'
      % (u'auditoria', u'cons', u'cid', u'menciones', u'ficha hasta',
         u'mes cerrado'))

filas = []
for r in REFS:
    a = mide_auditoria(r['id'])
    if not a or a['menciones'] < 5:
        continue
    for c in r['cons']:
        cta = PORCONS.get(c)
        cid = str(cta.get('cid')).strip() if cta and cta.get('cid') else None
        f = FICHA.get(cid) if cid else None
        filas.append((r['id'], c, cid, a['menciones'], f, a))

filas.sort(key=lambda x: (x[4] or {}).get('hasta') or u'zzz')
for aid, cons, cid, men, f, a in filas:
    if FILTRO and FILTRO not in (cons, str(cid)):
        continue
    if f:
        print(u'  %-26s %-7s %-9s %9d %-12s %-12s'
              % (aid[:26], cons, cid, men, f.get('hasta'), f.get('mesCerrado')))
    else:
        print(u'  %-26s %-7s %-9s %9d %-12s %-12s'
              % (aid[:26], cons, cid or u'sin cid', men,
                 u'SIN LECTURA', u'—'))

porAniada = collections.Counter(
    (x[4].get('hasta') if x[4] else u'SIN LECTURA') for x in filas)
print(u'\n  aniada de la ficha: %s'
      % u' · '.join(u'%s=%d' % kv for kv in sorted(porAniada.items())))
print(u'  NO MEDIDO aqui: si las CIFRAS coinciden. Esto solo dice que las dos '
      u'pantallas miran ventanas distintas, que es donde se contradicen.')

# ── EL PEDIDO ──────────────────────────────────────────────────────────────
#
# Lo que falta no se arregla desde aqui: hace falta el exporte de llamadas de
# esas cuentas. Asi que la salida termina en una lista que se puede reenviar
# tal cual, en vez de en un diagnostico que alguien tendria que traducir.
# El formato es el de los doce que ya entraron:
# `Detalle_llamadas_<CID>_<nombre>_2026.xlsx`, hojas `Entrantes` y `Salientes`.
AL_DIA = ('2026-11-26', '2026-11-30', '2026-12-01', '2026-12-02')
pedir = [x for x in filas if not x[4] or x[4].get('hasta') not in AL_DIA]
if pedir:
    print(u'\n' + u'=' * 78)
    print(u'  EXPORTES QUE HACEN FALTA · %d cuenta(s) con auditoria de '
          u'llamadas cuya ficha va mas atras que la auditoria' % len(pedir))
    print(u'=' * 78)
    for aid, cons, cid, men, f, a in sorted(pedir, key=lambda x: x[1] or u''):
        cta = PORCONS.get(cons) or {}
        print(u'  %-7s %-9s %s'
              % (cons, cid or u'(sin cid)', (cta.get('empresa') or aid)[:46]))
    print(u'\n  Formato: Detalle_llamadas_<CID>_<nombre>_2026.xlsx, con hojas '
          u'`Entrantes` y `Salientes`, del 1 ene 2026 al dia del exporte.')

# ── detalle de una cuenta ───────────────────────────────────────────────────
if FILTRO:
    print(u'\n' + u'=' * 78)
    print(u'  DETALLE DE LA FICHA')
    print(u'=' * 78)
    cand = [k for k, v in FICHA.items()
            if k == FILTRO or (v.get('empresa') or '').lower().find(
                FILTRO.lower()) >= 0]
    for k in cand[:3]:
        v = FICHA[k]
        e, s = v.get('ent') or {}, v.get('sal') or {}
        print(u'  CID %s · %s' % (k, v.get('empresa') or u'(sin nombre)'))
        print(u'      hasta %s · mes cerrado %s · corte %s'
              % (v.get('hasta'), v.get('mesCerrado'), v.get('corte')))
        print(u'      entrantes %s (sin contestar %s) · salientes %s'
              % (format(e.get('total', 0), ',d'),
                 format(e.get('lost', 0), ',d'),
                 format(s.get('total', 0), ',d')))
