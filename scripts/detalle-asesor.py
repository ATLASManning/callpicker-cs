# -*- coding: utf-8 -*-
u"""DETALLE FINAL para el reporte de un asesor: ritmo en el tiempo, cartera
   ordenada por MRR, y el contexto que da escala (incluida Claudia, que ya no
   tiene cartera pero si tiene historial y sin ella Erick parece tener cero).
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


def pide(tabla, consulta, esquema=None):
    out, desde = [], 0
    while True:
        cab = {'apikey': KEY, 'Authorization': 'Bearer ' + KEY,
               'Range-Unit': 'items', 'Range': '%d-%d' % (desde, desde + 999)}
        if esquema:
            cab['Accept-Profile'] = esquema
        req = urllib.request.Request(
            u'%s/rest/v1/%s?%s' % (URL, tabla, consulta), headers=cab)
        for i in range(4):
            try:
                filas = json.loads(urllib.request.urlopen(req, timeout=90)
                                   .read().decode('utf-8'))
                break
            except Exception:
                if i == 3:
                    raise
        out += filas
        if len(filas) < 1000:
            return out
        desde += 1000


def t(x):
    print(u'\n' + u'═' * 78 + u'\n  ' + x + u'\n' + u'═' * 78)


q = urllib.parse.quote(QUIEN)
cta = pide('cuentas', u'select=id,consecutivo,empresa,cid,estado,asesor,'
                      u'created_at,activo_desde,ultimo_contacto,health_score,'
                      u'dias_sin_actividad&asesor=eq.%s' % q)
ids = set(c['id'] for c in cta)

t(u'1 · DESDE CUÁNDO TIENE ESTAS CUENTAS')
altas = sorted((c.get('created_at') or '')[:10] for c in cta if c.get('created_at'))
print(u'  alta más antigua en el sistema: %s' % (altas[0] if altas else u'—'))
print(u'  alta más reciente:              %s' % (altas[-1] if altas else u'—'))
pormes = collections.Counter(a[:7] for a in altas)
for m in sorted(pormes):
    print(u'      %s  %2d cuenta(s) dadas de alta' % (m, pormes[m]))
print(u'  OJO: `created_at` es cuándo entró la FILA al sistema, no cuándo se '
      u'le asignó la cuenta a %s. La reasignación no deja fecha.' % QUIEN)

t(u'2 · RITMO DE REGISTRO EN EL TIEMPO')
seg = pide('seguimientos', u'select=*&asesor=eq.%s' % q)
act = pide('actividades', u'select=*&asesor=eq.%s' % q)
sm = collections.Counter((x.get('fecha') or x.get('created_at') or '')[:7]
                         for x in seg)
am = collections.Counter((x.get('creado_en') or '')[:7] for x in act)
meses = sorted(set(list(sm.keys()) + list(am.keys())) - {''})
print(u'  %-10s %12s %12s' % (u'mes', u'seguimientos', u'actividades'))
for m in meses:
    print(u'  %-10s %12d %12d' % (m, sm.get(m, 0), am.get(m, 0)))

t(u'3 · CARTERA ORDENADA POR MRR (última semana del snapshot)')
snap = pide('snapshot_semanal', u'select=*&asesor=eq.%s' % q,
            esquema='prediccion')
sem = sorted(set(s['semana'] for s in snap if s.get('semana')))
ult = [s for s in snap if s.get('semana') == (sem[-1] if sem else None)]
ult.sort(key=lambda s: -(float(s.get('mrr') or 0)))
print(u'  %-6s %-34s %10s %6s %7s %9s %7s'
      % (u'cons', u'empresa', u'MRR', u'HS', u'consumo', u'sin cont.', u'alertas'))
for s in ult[:20]:
    print(u'  %-6s %-34s %10s %6s %7s %9s %7s'
          % (s.get('consecutivo') or u'?', (s.get('empresa') or u'?')[:34],
             format(round(float(s.get('mrr') or 0), 2), ',.0f')
             if s.get('mrr_medible') else u'no med.',
             s.get('health_score') if s.get('health_score') is not None else u'n/d',
             (u'%s%%' % s.get('consumo_pct')) if s.get('consumo_medible')
             else u'no med.',
             s.get('dias_sin_contacto') if s.get('contacto_medible') else u'no med.',
             s.get('alertas_abiertas')))
print(u'  (se listan 20 de %d)' % len(ult))

t(u'4 · CONTACTO: CUÁNTO LLEVA SIN HABLARLES')
cm = [s for s in ult if s.get('contacto_medible')]
nm = [s for s in ult if not s.get('contacto_medible')]
if cm:
    d = sorted(int(s.get('dias_sin_contacto') or 0) for s in cm)
    print(u'  medible en %d de %d cuentas' % (len(cm), len(ult)))
    print(u'      mediana %d días · peor %d días' % (d[len(d) // 2], d[-1]))
    for corte in (30, 60, 90):
        print(u'      más de %d días sin contacto: %d cuenta(s)'
              % (corte, sum(1 for x in d if x > corte)))
print(u'  NO MEDIBLE en %d cuenta(s): no hay registro de contacto, que no es '
      u'lo mismo que «nunca contactó».' % len(nm))

t(u'5 · ESCALA: HISTORIAL DE TODOS, INCLUIDA CLAUDIA')
tod_seg = pide('seguimientos', u'select=asesor,fecha,created_at')
tod_act = pide('actividades', u'select=asesor,completada,creado_en')
nombres = sorted(set([x.get('asesor') for x in tod_seg if x.get('asesor')]
                     + [x.get('asesor') for x in tod_act if x.get('asesor')]))
print(u'  %-14s %12s %12s %10s' % (u'asesor', u'seguimientos', u'actividades',
                                    u'% compl.'))
for n in nombres:
    s = [x for x in tod_seg if x.get('asesor') == n]
    a = [x for x in tod_act if x.get('asesor') == n]
    co = sum(1 for x in a if x.get('completada'))
    print(u'  %-14s %12d %12d %9s'
          % (n, len(s), len(a),
             (u'%.0f%%' % (100.0 * co / len(a))) if a else u'n/d'))
print(u'  Claudia salió el 15 oct 2026 y sus cuentas pasaron a Erick: su '
      u'historial sigue a su nombre, así que Erick arranca casi de cero.')

t(u'6 · FALLAS DE SERVICIO: SOBRE CUÁNTAS CUENTAS')
tk = json.load(io.open(os.path.join(RAIZ, 'lib', 'tickets-data.json'),
                       encoding='utf-8'))
cids = set(str(c.get('cid') or '').strip() for c in cta) - {''}
mios = [x for x in tk if str(x.get('cid') or '').strip() in cids]
fall = [x for x in mios
        if (x.get('es_falla') or '').strip().lower() in ('si', 'sí')]
print(u'  %d falla(s) repartidas en %d cuenta(s) de %d'
      % (len(fall), len(set(x.get('cid') for x in fall)), len(cta)))
pm = collections.Counter((x.get('fecha') or '')[:7] for x in fall)
for m in sorted(pm):
    print(u'      %s  %2d' % (m, pm[m]))
print(u'  universo de fallas en TODA la base: %d'
      % sum(1 for x in tk if (x.get('es_falla') or '').strip().lower()
            in ('si', 'sí')))
