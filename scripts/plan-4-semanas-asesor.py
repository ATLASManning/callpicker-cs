# -*- coding: utf-8 -*-
u"""LAS TRES CANASTAS DE UN PLAN DE 4 SEMANAS para un asesor.

   El plan no se arma por criterio: se arma midiendo. Tres canastas, cada una
   con su propia pregunta:

     A. BRECHA PLAN vs CONSUMO: paga mucho y usa poco. Es el downgrade que
        todavia no pidio. OJO: el % es CIEGO al downgrade ya aplicado, asi que
        se publica junto al MRR, no solo. [[brecha-plan-consumo]]
     B. JAMAS TOCADAS: ni seguimiento, ni reunion, ni actividad. No es «nunca
        hablo con ellas»: es que no hay registro. La diferencia se dice con
        palabras. [[feedback-cero-sin-medicion]]
     C. FALLAS DE SERVICIO: tickets marcados como falla, por cuenta y por mes.
        El universo son los tickets CERRADOS: los abiertos NO son medibles.
        [[tickets-fuente]]

   Uso:  python scripts/plan-4-semanas-asesor.py Dan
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
            except Exception as e:
                if i == 3:
                    raise
                print(u'  (reintento %d en %s: %s)' % (i + 1, tabla, e))
        out += filas
        if len(filas) < 1000:
            return out
        desde += 1000


def t(x):
    print(u'\n' + u'=' * 78 + u'\n  ' + x + u'\n' + u'=' * 78)


def pesos(v):
    return u'$' + format(round(float(v or 0), 0), ',.0f')


q = urllib.parse.quote(QUIEN)
cta = pide('cuentas', u'select=id,consecutivo,empresa,cid,estado,asesor,'
                      u'health_score&asesor=eq.%s' % q)
if not cta:
    print(u'  *** SIN CARTERA. Si arriba hay un HTTP 400, esto NO es un cero: '
          u'es una consulta que fallo. No se interpreta.')
    sys.exit(1)
ids = set(c['id'] for c in cta)
porid = {c['id']: c for c in cta}
print(u'Cartera de %s: %d cuentas' % (QUIEN, len(cta)))

# ---- snapshot de la ultima semana: MRR, consumo, contacto, alertas ----------
snap = pide('snapshot_semanal', u'select=*&asesor=eq.%s' % q,
            esquema='prediccion')
sem = sorted(set(s['semana'] for s in snap if s.get('semana')))
ULT = sem[-1] if sem else None
ult = [s for s in snap if s.get('semana') == ULT]
# OJO: `snapshot_semanal` NO tiene columna `consecutivo`: la llave es
# `cuenta_id`. Cruzar por consecutivo devolvia vacio en TODAS las filas y eso
# se imprimia como «no medible» y como «$0 con 0 alertas» — un cero fabricado
# por un join roto, no un dato. [[feedback-cero-sin-medicion]]
porcons = {}
for s in ult:
    c = porid.get(s.get('cuenta_id'))
    if c and c.get('consecutivo'):
        porcons[c['consecutivo']] = s
        s['consecutivo'] = c['consecutivo']
print(u'Semana del snapshot: %s  (%d cuentas, %d cruzadas con la cartera)'
      % (ULT, len(ult), len(porcons)))
if len(porcons) < len(ult):
    print(u'  OJO: %d fila(s) del snapshot no cruzaron con `cuentas`.'
          % (len(ult) - len(porcons)))

t(u'A - BRECHA PLAN vs CONSUMO: paga mucho, usa poco')
cand = [s for s in ult if s.get('consumo_medible')
        and s.get('mrr_medible')
        and float(s.get('consumo_pct') or 0) < 60]
cand.sort(key=lambda s: -(float(s.get('mrr') or 0)))
print(u'  medible en %d de %d cuentas del snapshot; %d por debajo del 60%% de '
      u'consumo' % (sum(1 for s in ult if s.get('consumo_medible')), len(ult),
                    len(cand)))
print(u'  %-7s %-34s %12s %8s %7s %9s' % (u'cons', u'empresa', u'MRR',
                                          u'consumo', u'HS', u'alertas'))
for s in cand[:16]:
    print(u'  %-7s %-34s %12s %6.1f%% %7s %9s'
          % (s.get('consecutivo') or u'?', (s.get('empresa') or u'?')[:34],
             pesos(s.get('mrr')), float(s.get('consumo_pct') or 0),
             s.get('health_score') if s.get('health_score') is not None
             else u'n/d', s.get('alertas_abiertas')))
print(u'  MRR de los %d candidatos: %s'
      % (len(cand), pesos(sum(float(s.get('mrr') or 0) for s in cand))))
nomed = [s for s in ult if not s.get('consumo_medible')]
print(u'  NO MEDIBLE en %d cuenta(s): sin lectura de consumo. Eso no es '
      u'«consumo cero».' % len(nomed))

t(u'B - JAMAS TOCADAS: sin seguimiento, sin reunion, sin actividad')
seg = pide('seguimientos', u'select=cuenta_id,asesor,fecha,created_at')
act = pide('actividades', u'select=cuenta_id,asesor,creado_en')
reu = pide('reuniones', u'select=cuenta_id')
# DOS definiciones que NO miden lo mismo, y confundirlas cambia la cifra:
#   - «sin registro DE DAN»: lo que sirve para evaluarlo a el (son 14).
#   - «que NADIE ha tocado»: el riesgo real de la cuenta (son 12).
# La diferencia son cuentas con registro de otra persona, no de el.
tocadas_dan = (set(x['cuenta_id'] for x in seg
                   if x.get('cuenta_id') and x.get('asesor') == QUIEN)
               | set(x['cuenta_id'] for x in act
                     if x.get('cuenta_id') and x.get('asesor') == QUIEN)
               | set(x['cuenta_id'] for x in reu if x.get('cuenta_id')))
tocadas_quien_sea = (set(x['cuenta_id'] for x in seg if x.get('cuenta_id'))
                     | set(x['cuenta_id'] for x in act if x.get('cuenta_id'))
                     | set(x['cuenta_id'] for x in reu if x.get('cuenta_id')))
virgenes = [c for c in cta if c['id'] not in tocadas_dan]
nadie = [c for c in cta if c['id'] not in tocadas_quien_sea]
print(u'  sin registro de %s: %d de %d' % (QUIEN, len(virgenes), len(cta)))
print(u'  que NADIE ha tocado:  %d de %d' % (len(nadie), len(cta)))
otros = [c for c in virgenes if c['id'] in tocadas_quien_sea]
print(u'  con registro de OTRA persona (la diferencia): %s'
      % (u', '.join(u'%s %s' % (c.get('consecutivo'), c.get('empresa'))
                     for c in otros) or u'ninguna'))
print(u'  %-7s %-32s %-12s %12s %9s' % (u'cons', u'empresa', u'estado',
                                        u'MRR', u'alertas'))
tot, conal = 0.0, 0
for c in sorted(virgenes, key=lambda c: -(float(
        (porcons.get(c.get('consecutivo')) or {}).get('mrr') or 0))):
    s = porcons.get(c.get('consecutivo')) or {}
    mrr = float(s.get('mrr') or 0) if s.get('mrr_medible') else None
    al = s.get('alertas_abiertas') or 0
    if mrr:
        tot += mrr
    if al:
        conal += 1
    print(u'  %-7s %-32s %-12s %12s %9s'
          % (c.get('consecutivo') or u'?', (c.get('empresa') or u'?')[:32],
             c.get('estado') or u'?',
             pesos(mrr) if mrr is not None else u'no medible', al))
print(u'  MRR medible de las jamas tocadas: %s · con alerta abierta: %d'
      % (pesos(tot), conal))

t(u'C - FALLAS DE SERVICIO por cuenta (tickets CERRADOS)')
tk = json.load(io.open(os.path.join(RAIZ, 'lib', 'tickets-data.json'),
                       encoding='utf-8'))
cids = {}
for c in cta:
    k = str(c.get('cid') or '').strip()
    if k:
        cids[k] = c
mios = [x for x in tk if str(x.get('cid') or '').strip() in cids]
fall = [x for x in mios
        if (x.get('es_falla') or '').strip().lower() in ('si', u'sí')]
porcta = collections.Counter(str(x.get('cid')).strip() for x in fall)
nov = collections.Counter(str(x.get('cid')).strip() for x in fall
                          if (x.get('fecha') or '')[:7] == '2026-11')
print(u'  %d fallas en %d cuentas · universo de la base: %d'
      % (len(fall), len(porcta),
         sum(1 for x in tk if (x.get('es_falla') or '').strip().lower()
             in ('si', u'sí'))))
print(u'  %-7s %-32s %7s %7s %12s %9s' % (u'cons', u'empresa', u'fallas',
                                          u'nov', u'MRR', u'tickets'))
tkcta = collections.Counter(str(x.get('cid')).strip() for x in mios)
for cid, n in porcta.most_common(14):
    c = cids[cid]
    s = porcons.get(c.get('consecutivo')) or {}
    print(u'  %-7s %-32s %7d %7d %12s %9d'
          % (c.get('consecutivo') or u'?', (c.get('empresa') or u'?')[:32],
             n, nov.get(cid, 0),
             pesos(s.get('mrr')) if s.get('mrr_medible') else u'no medible',
             tkcta.get(cid, 0)))
print(u'  Tickets ABIERTOS: NO MEDIBLES. La fuente solo trae cerrados, asi que '
      u'«0 abiertos» no existe aqui.')

t(u'D - CRUCE: cuentas que caen en MAS DE UNA canasta')
ca = set(s.get('consecutivo') for s in cand[:16] if s.get('consecutivo'))
cb = set(c.get('consecutivo') for c in virgenes if c.get('consecutivo'))
cc = set(cids[cid].get('consecutivo') for cid, n in porcta.most_common(14)
         if cids[cid].get('consecutivo'))
for cons in sorted((ca | cb | cc)):
    en = [n for n, g in ((u'plan sobrado', ca), (u'jamas tocada', cb),
                         (u'fallas', cc)) if cons in g]
    if len(en) > 1:
        s = porcons.get(cons) or {}
        print(u'  %-7s %-32s %12s   %s'
              % (cons, (s.get('empresa') or u'?')[:32],
                 pesos(s.get('mrr')) if s.get('mrr_medible') else u'no medible',
                 u' + '.join(en)))

t(u'E - CONTACTO: las mas abandonadas de la cartera')
cm = [s for s in ult if s.get('contacto_medible')]
cm.sort(key=lambda s: -(int(s.get('dias_sin_contacto') or 0)))
print(u'  %-7s %-32s %12s %7s %9s' % (u'cons', u'empresa', u'MRR', u'dias',
                                      u'alertas'))
for s in cm[:12]:
    print(u'  %-7s %-32s %12s %7s %9s'
          % (s.get('consecutivo') or u'?', (s.get('empresa') or u'?')[:32],
             pesos(s.get('mrr')) if s.get('mrr_medible') else u'no medible',
             s.get('dias_sin_contacto'), s.get('alertas_abiertas')))
print(u'  medible en %d de %d · NO medible en %d'
      % (len(cm), len(ult), len(ult) - len(cm)))

t(u'F - CARTERA COMPLETA, por MRR (para cerrar nombres y cifras)')
print(u'  %-7s %-36s %-12s %12s %8s %7s %8s'
      % (u'cons', u'empresa', u'estado', u'MRR', u'consumo', u'dias', u'alertas'))
orden = sorted(cta, key=lambda c: -(float(
    (porcons.get(c.get('consecutivo')) or {}).get('mrr') or 0)))
for c in orden:
    s = porcons.get(c.get('consecutivo')) or {}
    print(u'  %-7s %-36s %-12s %12s %8s %7s %8s'
          % (c.get('consecutivo') or u'?', (c.get('empresa') or u'?')[:36],
             c.get('estado') or u'?',
             pesos(s.get('mrr')) if s.get('mrr_medible') else u'no medible',
             (u'%.1f%%' % float(s.get('consumo_pct') or 0))
             if s.get('consumo_medible') else u'n.m.',
             s.get('dias_sin_contacto') if s.get('contacto_medible')
             else u'n.m.',
             s.get('alertas_abiertas') if s else u'—'))
print(u'  «n.m.» = no medible. No es un cero.')
