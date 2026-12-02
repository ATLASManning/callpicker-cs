# -*- coding: utf-8 -*-
u"""CONTROL DEL MEDIDOR DE ASESOR: probar al reves antes de acusar a nadie.

   Tres cifras de `mide-asesor.py` no se pueden publicar sin control:

   1. «MRR bajo alerta abierta $3.3M» es MAYOR que el MRR institucional
      completo. Una cuenta con cinco alertas suma su MRR cinco veces.
   2. «0 de 71 compromisos SLA atendidos» solo significa algo si OTROS
      asesores si tienen `fecha_atendida`. Si NADIE la tiene, el campo no se
      escribe y la cifra mide el sistema, no a la persona.
   3. La antiguedad de las alertas tiene un piso: el modulo arranco en octubre
      de 2026, asi que «abierta hace 57 dias» puede ser la edad del modulo.

   Una regla solo se prueba con lo que NO deberia entrar.
   [[feedback-probar-al-reves]] [[feedback-metricas-derivadas-origen]]
"""
import collections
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


def pide(tabla, consulta):
    out, desde = [], 0
    while True:
        req = urllib.request.Request(
            u'%s/rest/v1/%s?%s' % (URL, tabla, consulta),
            headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY,
                     'Range-Unit': 'items',
                     'Range': '%d-%d' % (desde, desde + 999)})
        # Reintento: un corte de TLS a mitad de la paginacion tiraba el guion
        # entero y dejaba el control a medias. Un control que no termina no es
        # un control que aprueba. [[feedback-verificar-antes-asegurar]]
        for intento in range(4):
            try:
                filas = json.loads(urllib.request.urlopen(req, timeout=90)
                                   .read().decode('utf-8'))
                break
            except Exception as e:
                if intento == 3:
                    raise
                print(u'  (reintento %d en %s: %s)' % (intento + 1, tabla, e))
        out += filas
        if len(filas) < 1000:
            return out
        desde += 1000


def t(x):
    print(u'\n' + u'═' * 78 + u'\n  ' + x + u'\n' + u'═' * 78)


cta = pide('cuentas', u'select=id,consecutivo,empresa,asesor,estado')
porcta = {c['id']: c for c in cta}
asesores = sorted(set(c['asesor'] for c in cta if c.get('asesor')))

t(u'A · ¿EL CAMPO `fecha_atendida` SE ESCRIBE ALGUNA VEZ?')
sla = pide('alertas_sla', u'select=*')
print(u'  compromisos SLA en total: %d' % len(sla))
con_fecha = [s for s in sla if s.get('fecha_atendida')]
print(u'  con `fecha_atendida` rellena, EN TODA LA TABLA: %d' % len(con_fecha))
if not con_fecha:
    print(u'  >>> EL CAMPO NO SE ESCRIBE NUNCA. «0 atendidas» mide el SISTEMA,')
    print(u'      no a la persona. NO se puede usar para evaluar a nadie.')
else:
    por_as = collections.Counter(
        porcta.get(s.get('cuenta_id'), {}).get('asesor') for s in con_fecha)
    for a, n in por_as.most_common():
        print(u'      %-12s %3d' % (a or u'?', n))
print(u'  otros campos de cierre, en toda la tabla:')
for campo in ('fecha_cerrada', 'evidencia_resumen', 'evidencia_tipo',
              'cierre_motivo', 'evidencia_id'):
    n = sum(1 for s in sla if s.get(campo))
    print(u'      %-20s %3d de %d' % (campo, n, len(sla)))
print(u'  estados presentes: %s'
      % dict(collections.Counter(s.get('estado') for s in sla)))

t(u'B · SLA POR ASESOR (para que la cifra tenga escala)')
print(u'  %-12s %6s %8s %9s %9s' % (u'asesor', u'cuentas', u'SLA', u'vencidas',
                                     u'escaladas'))
for a in asesores:
    ids = set(c['id'] for c in cta if c.get('asesor') == a)
    mios = [s for s in sla if s.get('cuenta_id') in ids]
    venc = [s for s in mios if not s.get('fecha_atendida')
            and (s.get('fecha_limite') or '')[:10] < '2026-12-02']
    esc = [s for s in mios if s.get('escalada_en')]
    print(u'  %-12s %6d %8d %9d %9d'
          % (a, len(ids), len(mios), len(venc), len(esc)))

t(u'C · MRR BAJO ALERTA: CON Y SIN DUPLICAR POR CUENTA')
epi = pide('alertas_episodios', u'select=*')
ab = [e for e in epi if e.get('estado') == 'abierta']
print(u'  %-12s %8s %8s %16s %16s'
      % (u'asesor', u'cuentas', u'episod.', u'MRR sumando', u'MRR por cuenta'))
for a in asesores:
    ids = set(c['id'] for c in cta if c.get('asesor') == a)
    mios = [e for e in ab if e.get('cuenta_id') in ids]
    crudo = sum(float(e.get('mrr_actual') or 0) for e in mios)
    unico = {}
    for e in mios:
        unico[e['cuenta_id']] = max(unico.get(e['cuenta_id'], 0.0),
                                    float(e.get('mrr_actual') or 0))
    print(u'  %-12s %8d %8d %16s %16s'
          % (a, len(set(e['cuenta_id'] for e in mios)), len(mios),
             format(round(crudo, 2), ',.2f'),
             format(round(sum(unico.values()), 2), ',.2f')))
print(u'  >>> La columna «sumando» cuenta el MRR de una cuenta tantas veces')
print(u'      como alertas tenga. La buena es la de la derecha.')

t(u'D · ¿DESDE CUÁNDO EXISTEN LAS ALERTAS? (piso de la antigüedad)')
fechas = sorted(e.get('abierto_en') for e in epi if e.get('abierto_en'))
print(u'  episodio más antiguo de TODA la tabla: %s' % (fechas[0] if fechas else u'—'))
print(u'  episodio más reciente:                 %s' % (fechas[-1] if fechas else u'—'))
cuenta_por_dia = collections.Counter(f for f in fechas)
print(u'  los 5 días con más aperturas (una carga masiva se ve aquí):')
for d, n in cuenta_por_dia.most_common(5):
    print(u'      %s  %4d episodio(s)' % (d, n))

t(u'E · ESCALA: LO MISMO PARA TODOS LOS ASESORES')
seg = pide('seguimientos', u'select=asesor,cuenta_id,fecha,created_at')
act = pide('actividades', u'select=asesor,completada,fecha_vencimiento,cuenta_id')
uso = pide('uso_dashboard', u'select=email,asesor,created_at')
reu = pide('reuniones', u'select=cuenta_id')
print(u'  %-12s %7s %7s %7s %9s %8s %9s'
      % (u'asesor', u'cuentas', u'segui.', u'activ.', u'% compl.', u'vistas',
         u'c/reunión'))
for a in asesores:
    ids = set(c['id'] for c in cta if c.get('asesor') == a)
    s = [x for x in seg if x.get('asesor') == a]
    ac = [x for x in act if x.get('asesor') == a]
    co = sum(1 for x in ac if x.get('completada'))
    us = [x for x in uso if x.get('asesor') == a]
    cr = len(set(r['cuenta_id'] for r in reu if r.get('cuenta_id') in ids))
    print(u'  %-12s %7d %7d %7d %8s%% %8d %9d'
          % (a, len(ids), len(s), len(ac),
             (u'%.0f' % (100.0 * co / len(ac))) if ac else u'  n/d',
             len(us), cr))
print(u'\n  `uso_dashboard` por `asesor`: si una fila no lo trae, no cuenta '
      u'aquí. Total de filas en la tabla: %d' % len(uso))
sin = sum(1 for x in uso if not x.get('asesor'))
print(u'  filas sin `asesor`: %d (%.0f%%)'
      % (sin, 100.0 * sin / len(uso) if uso else 0))
