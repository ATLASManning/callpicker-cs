# -*- coding: utf-8 -*-
u"""MIDE EL TRABAJO DE UN ASESOR CONTRA LAS FUENTES VIVAS.

   Lo que un asesor DEBE hacer de forma preventiva esta repartido en nueve
   fuentes, y ninguna lo sabe entero. Este guion las barre todas y separa tres
   cosas que no son lo mismo:

     · LO QUE HIZO      — hay registro suyo.
     · LO QUE NO HIZO   — habia obligacion medible y no hay registro.
     · LO QUE NO SE PUEDE MEDIR — la fuente no existe o no lo guarda.

   La tercera NO se reporta como cero. Un hueco silencioso en un reporte de
   desempeno se lee como un reproche, y seria un reproche inventado.
   [[feedback-cero-sin-medicion]] [[feedback-contexto-ia-sin-huecos]]

   USO
       python scripts/mide-asesor.py Dan
"""
import collections
import datetime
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
HOY = datetime.date(2026, 12, 2)


def env(c):
    for l in io.open(os.path.join(RAIZ, '.env.local'), encoding='utf-8'):
        l = l.strip()
        if l.startswith(c + '='):
            return l.split('=', 1)[1].strip().strip('"').strip("'")


URL = env('NEXT_PUBLIC_SUPABASE_URL')
KEY = env('SUPABASE_SERVICE_ROLE_KEY') or env('SUPABASE_SERVICE_KEY')


def pide(tabla, consulta, esquema=None):
    u"""Trae TODAS las filas paginando: un `limit` por omision de PostgREST
       recorta en 1000 y el recorte se lee como «hay menos»."""
    out, desde = [], 0
    while True:
        cab = {'apikey': KEY, 'Authorization': 'Bearer ' + KEY,
               'Range-Unit': 'items',
               'Range': '%d-%d' % (desde, desde + 999)}
        if esquema:
            cab['Accept-Profile'] = esquema
        req = urllib.request.Request(
            u'%s/rest/v1/%s?%s' % (URL, tabla, consulta), headers=cab)
        try:
            filas = json.loads(urllib.request.urlopen(req, timeout=90)
                               .read().decode('utf-8'))
        except urllib.error.HTTPError as e:
            print(u'  *** %s · HTTP %s · %s'
                  % (tabla, e.code, e.read().decode('utf-8', 'replace')[:150]))
            return out
        out += filas
        if len(filas) < 1000:
            return out
        desde += 1000


def t(txt):
    print(u'\n' + u'═' * 78)
    print(u'  ' + txt)
    print(u'═' * 78)


def dias(iso):
    if not iso:
        return None
    try:
        return (HOY - datetime.date(*map(int, iso[:10].split('-')))).days
    except Exception:
        return None


def main():
    quien = sys.argv[1] if len(sys.argv) > 1 else u'Dan'
    q = urllib.parse.quote(quien)

    # ── IDENTIDAD ──────────────────────────────────────────────────────────
    t(u'0 · IDENTIDAD')
    us = pide('usuarios', u'select=*&asesor_nombre=eq.%s' % q)
    correos = []
    for u in us:
        correos.append(u.get('email'))
        print(u'  %s · rol %s · activo %s · alta %s'
              % (u.get('email'), u.get('rol'), u.get('activo'),
                 (u.get('created_at') or u'?')[:10]))
    if not us:
        print(u'  *** no hay usuario con asesor_nombre = %s' % quien)

    # ── CARTERA HOY ────────────────────────────────────────────────────────
    t(u'1 · CARTERA HOY')
    # OJO: la columna de alta se llama `created_at`, NO `creado_en`. Pedir una
    # columna que no existe devuelve 400 y PostgREST tumba la consulta ENTERA:
    # la cartera salía en 0, y con ella los tickets, las fichas y las cuentas
    # huérfanas. Un error de un nombre de campo se leía como «no tiene cuentas».
    # [[feedback-cero-sin-medicion]]
    cta = pide('cuentas', u'select=id,consecutivo,empresa,cid,estado,asesor,'
                          u'facturacion,notas,observaciones_kam,contactos_json,'
                          u'created_at,activo_desde,ultimo_contacto,'
                          u'proximo_contacto,health_score,dias_sin_actividad'
                          u'&asesor=eq.%s' % q)
    if not cta:
        print(u'  *** SIN CARTERA. Si arriba hay un HTTP 400, esto NO es un '
              u'cero: es una consulta que falló. No se interpreta.')
        sys.exit(1)
    print(u'  cuentas asignadas: %d' % len(cta))
    por_estado = collections.Counter(c.get('estado') or u'(sin estado)'
                                     for c in cta)
    for e, n in por_estado.most_common():
        print(u'      %-16s %3d' % (e, n))
    ids = set(c['id'] for c in cta)
    cids = set(str(c.get('cid') or '').strip() for c in cta) - {''}
    print(u'  con CID: %d de %d  (sin CID no cruzan con tickets ni GRC)'
          % (len(cids), len(cta)))

    # TOP, con la regla de la casa
    try:
        sys.path.insert(0, os.path.join(RAIZ, 'scripts'))
        import re as _re
        txt = io.open(os.path.join(RAIZ, 'lib', 'cuenta-top.ts'),
                      encoding='utf-8').read()
        extra = set(_re.findall(r"'([A-Z]\d+)'", txt))
    except Exception:
        extra = set()
    def es_top(cons):
        m = __import__('re').match(r'^([FDC])(\d+)$', (cons or '').strip())
        if not m:
            return (cons or '').strip() in extra
        L, n = m.group(1), int(m.group(2))
        return (L == 'F' and n <= 46) or (L == 'D' and n <= 38) or \
               (L == 'C' and n <= 43) or (cons or '').strip() in extra
    tops = [c for c in cta if es_top(c.get('consecutivo'))]
    print(u'  de ésas, TOP (regla isTopCustomer): %d' % len(tops))

    # ── MRR ────────────────────────────────────────────────────────────────
    t(u'2 · FACTURACIÓN (MRR)')
    snap = pide('snapshot_semanal',
                u'select=*&asesor=eq.%s' % q, esquema='prediccion')
    semanas = sorted(set(s.get('semana') for s in snap if s.get('semana')))
    print(u'  snapshot_semanal: %d fila(s) en %d semana(s)'
          % (len(snap), len(semanas)))
    if semanas:
        print(u'      de %s a %s' % (semanas[0], semanas[-1]))
    ult = [s for s in snap if s.get('semana') == semanas[-1]] if semanas else []
    med = [s for s in ult if s.get('mrr_medible')]
    nomed = [s for s in ult if not s.get('mrr_medible')]
    suma = sum(float(s.get('mrr') or 0) for s in med)
    print(u'  ÚLTIMA SEMANA (%s): %d cuenta(s)'
          % (semanas[-1] if semanas else u'—', len(ult)))
    print(u'      MRR MEDIBLE  %d cuenta(s) · $%s'
          % (len(med), format(round(suma, 2), ',.2f')))
    print(u'      MRR NO MEDIBLE %d cuenta(s) — NO son $0, es que la fuente '
          u'no lo trae' % len(nomed))
    orig = collections.Counter(s.get('mrr_origen') for s in ult)
    for o, n in orig.most_common():
        print(u'      origen %-22s %3d' % (o, n))

    # Evolución de la cartera: al inicio vs hoy
    t(u'3 · CUÁNTAS TENÍA AL INICIO Y CUÁNTAS HOY')
    porsem = collections.OrderedDict()
    for s in snap:
        porsem.setdefault(s.get('semana'), []).append(s)
    for sem in semanas:
        f = porsem[sem]
        m = [x for x in f if x.get('mrr_medible')]
        print(u'      %-12s %3d cuenta(s) · MRR medible $%s (%d cuenta(s))'
              % (sem, len(f), format(round(sum(float(x.get('mrr') or 0)
                                               for x in m), 2), ',.2f'), len(m)))
    print(u'  OJO: el snapshot guarda las 25 de CADA asesor, no la cartera '
          u'completa. Para la cartera entera, la fuente es `cuentas`.')

    # ── TICKETS Y FALLAS ───────────────────────────────────────────────────
    t(u'4 · TICKETS Y FALLAS DE SERVICIO')
    try:
        tk = json.load(io.open(os.path.join(RAIZ, 'lib', 'tickets-data.json'),
                               encoding='utf-8'))
    except Exception as e:
        tk = []
        print(u'  *** no pude leer lib/tickets-data.json: %s' % e)
    mios = [x for x in tk if str(x.get('cid') or '').strip() in cids]
    fallas = [x for x in mios if (x.get('es_falla') or '').strip().lower()
              in ('si', 'sí', 'yes', 'true')]
    print(u'  tickets del universo: %d · de la cartera de %s: %d'
          % (len(tk), quien, len(mios)))
    print(u'  de ésos, FALLAS DE SERVICIO: %d' % len(fallas))
    print(u'  ESTA FUENTE SÓLO TRAE TICKETS CERRADOS: «abiertos» NO ES '
          u'MEDIBLE aquí.')
    cuentas_falla = collections.Counter(x.get('empresa') for x in fallas)
    for e, n in cuentas_falla.most_common(10):
        print(u'      %-42s %2d falla(s)' % ((e or u'?')[:42], n))
    cat = collections.Counter(x.get('categoria') for x in mios)
    print(u'  categorías más frecuentes:')
    for c, n in cat.most_common(6):
        print(u'      %-42s %3d' % ((c or u'?')[:42], n))
    horas = [float(x.get('duracion_hrs') or 0) for x in mios
             if x.get('duracion_hrs')]
    if horas:
        print(u'  duración de cierre: promedio %.1f h · mediana %.1f h · '
              u'máximo %.1f h (medido sobre %d de %d)'
              % (sum(horas) / len(horas), sorted(horas)[len(horas) // 2],
                 max(horas), len(horas), len(mios)))

    # ── USO DE LA HERRAMIENTA ──────────────────────────────────────────────
    t(u'5 · USO DE LA HERRAMIENTA')
    uso = []
    for correo in correos:
        if correo:
            uso += pide('uso_dashboard',
                        u'select=*&email=eq.%s' % urllib.parse.quote(correo))
    print(u'  registros (PAGEVIEWS, no logins): %d' % len(uso))
    print(u'  la tabla se creó el 30 ago 2026: antes de esa fecha NO HAY DATO, '
          u'y eso no es «no entró».')
    if uso:
        marcas = sorted(x['created_at'] for x in uso if x.get('created_at'))
        print(u'  primer registro %s · último %s'
              % (marcas[0][:16], marcas[-1][:16]))
        dias_dist = sorted(set(m[:10] for m in marcas))
        print(u'  días distintos con actividad: %d' % len(dias_dist))
        # sesiones: corte por hueco de 30 min
        ses, prev = 1, None
        for m in marcas:
            cur = datetime.datetime.strptime(m[:19], '%Y-%m-%dT%H:%M:%S')
            if prev and (cur - prev).total_seconds() > 1800:
                ses += 1
            prev = cur
        print(u'  SESIONES derivadas (corte por hueco de 30 min): %d' % ses)
        ini = datetime.datetime.strptime(marcas[0][:10], '%Y-%m-%d').date()
        span = max(1, (HOY - ini).days)
        semanas_n = max(1, span / 7.0)
        print(u'      ventana medida: %d día(s) · %.1f entrada(s) por semana'
              % (span, ses / semanas_n))
        print(u'      %.1f día(s) con actividad por semana (de 5 hábiles)'
              % (len(dias_dist) / semanas_n))
        dur = [int(x['duracion_seg']) for x in uso
               if x.get('duracion_seg') not in (None, '')]
        if dur:
            print(u'  permanencia por vista: promedio %.0f s · mediana %.0f s '
                  u'(medida en %d de %d vistas)'
                  % (sum(dur) / len(dur), sorted(dur)[len(dur) // 2],
                     len(dur), len(uso)))
        else:
            print(u'  permanencia: NO MEDIBLE (ninguna vista trae duración)')
        sec = collections.Counter(x.get('seccion') for x in uso)
        print(u'  secciones más visitadas:')
        for s, n in sec.most_common(10):
            print(u'      %-30s %4d  (%.0f%%)'
                  % ((s or u'?')[:30], n, 100.0 * n / len(uso)))
        # El asesor que NO se registró
        sin_asesor = sum(1 for x in uso if not x.get('asesor'))
        print(u'  vistas sin columna `asesor` rellena: %d de %d — por eso se '
              u'mide por EMAIL, no por `asesor`' % (sin_asesor, len(uso)))

    # ── LO QUE REGISTRÓ ────────────────────────────────────────────────────
    t(u'6 · LO QUE REGISTRÓ ÉL')
    seg = pide('seguimientos', u'select=*&asesor=eq.%s' % q)
    act = pide('actividades', u'select=*&asesor=eq.%s' % q)
    print(u'  seguimientos: %d' % len(seg))
    ts = collections.Counter(x.get('tipo') for x in seg)
    for k, n in ts.most_common():
        print(u'      tipo %-22s %3d' % (k or u'?', n))
    rs = collections.Counter(x.get('resultado') for x in seg)
    for k, n in rs.most_common():
        print(u'      resultado %-17s %3d' % (k or u'(sin resultado)', n))
    cub = set(x.get('cuenta_id') for x in seg) & ids
    print(u'  cuentas DE SU CARTERA con al menos un seguimiento: %d de %d'
          % (len(cub), len(cta)))
    ult_seg = {}
    for x in seg:
        cid_ = x.get('cuenta_id')
        f = (x.get('fecha') or x.get('created_at') or '')[:10]
        if cid_ and f and f > ult_seg.get(cid_, ''):
            ult_seg[cid_] = f

    print(u'\n  actividades: %d' % len(act))
    ea = collections.Counter(x.get('estado') for x in act)
    for k, n in ea.most_common():
        print(u'      estado %-20s %3d' % (k or u'?', n))
    comp = [x for x in act if x.get('completada')]
    print(u'      completadas: %d de %d (%.0f%%)'
          % (len(comp), len(act), 100.0 * len(comp) / len(act) if act else 0))
    venc = [x for x in act if not x.get('completada')
            and (x.get('fecha_vencimiento') or '') < HOY.isoformat()
            and x.get('fecha_vencimiento')]
    print(u'      VENCIDAS sin completar: %d' % len(venc))
    tm = [int(x.get('tiempo_medido_min') or 0) for x in act]
    print(u'      tiempo medido declarado: %d min en total; %d actividad(es) '
          u'con 0 min' % (sum(tm), sum(1 for x in tm if x == 0)))

    # Reuniones: se cruzan por cuenta
    reu = pide('reuniones', u'select=*')
    mias = [r for r in reu if r.get('cuenta_id') in ids]
    print(u'\n  reuniones ligadas a cuentas suyas: %d (de %d en total)'
          % (len(mias), len(reu)))
    part = [r for r in reu if quien.lower() in (r.get('participantes') or '').lower()]
    print(u'  reuniones donde aparece como participante: %d' % len(part))
    print(u'  cuentas suyas CON reunión: %d de %d'
          % (len(set(r.get('cuenta_id') for r in mias) & ids), len(cta)))

    anx = pide('anexos', u'select=*')
    print(u'  anexos en cuentas suyas: %d de %d'
          % (len([a for a in anx if a.get('cuenta_id') in ids]), len(anx)))

    rad = pide('radar_respuestas', u'select=*&asesor=eq.%s' % q)
    print(u'  respuestas de radar: %d' % len(rad))

    # Fichas: qué tan llenas están
    sin_notas = [c for c in cta if not (c.get('notas') or '').strip()]
    sin_kam = [c for c in cta if not (c.get('observaciones_kam') or '').strip()]
    sin_con = [c for c in cta
               if not (c.get('contactos_json') or [])]
    print(u'\n  FICHAS DE SU CARTERA')
    print(u'      sin `notas`:             %3d de %d' % (len(sin_notas), len(cta)))
    print(u'      sin `observaciones_kam`: %3d de %d' % (len(sin_kam), len(cta)))
    print(u'      sin contactos:           %3d de %d' % (len(sin_con), len(cta)))

    # ── LO PREVENTIVO ──────────────────────────────────────────────────────
    t(u'7 · LO PREVENTIVO: ALERTAS')
    epi = pide('alertas_episodios', u'select=*')
    mis_epi = [e for e in epi if e.get('cuenta_id') in ids]
    abiertos = [e for e in mis_epi if e.get('estado') == 'abierta']
    print(u'  episodios en cuentas suyas: %d · ABIERTOS hoy: %d'
          % (len(mis_epi), len(abiertos)))
    fam = collections.Counter(e.get('familia') for e in abiertos)
    for f, n in fam.most_common():
        print(u'      familia %-18s %3d' % (f or u'?', n))
    sev = collections.Counter(e.get('severidad_actual') for e in abiertos)
    for s, n in sev.most_common():
        print(u'      severidad %-16s %3d' % (s or u'?', n))
    edades = [dias(e.get('abierto_en')) for e in abiertos]
    edades = [x for x in edades if x is not None]
    if edades:
        print(u'      antigüedad: promedio %.0f días · la más vieja %d días'
              % (sum(edades) / float(len(edades)), max(edades)))
        print(u'      abiertos hace más de 30 días: %d'
              % sum(1 for x in edades if x > 30))
    mrr_riesgo = sum(float(e.get('mrr_actual') or 0) for e in abiertos)
    print(u'      MRR bajo alerta abierta: $%s'
          % format(round(mrr_riesgo, 2), ',.2f'))

    t(u'8 · LO PREVENTIVO: COMPROMISOS SLA')
    sla = pide('alertas_sla', u'select=*')
    mis_sla = [s for s in sla if s.get('cuenta_id') in ids]
    print(u'  compromisos SLA en cuentas suyas: %d' % len(mis_sla))
    est = collections.Counter(s.get('estado') for s in mis_sla)
    for e, n in est.most_common():
        print(u'      estado %-20s %3d' % (e or u'?', n))
    atendidas = [s for s in mis_sla if s.get('fecha_atendida')]
    a_tiempo = [s for s in atendidas
                if s.get('fecha_limite')
                and s['fecha_atendida'][:10] <= s['fecha_limite'][:10]]
    print(u'  ATENDIDAS: %d de %d · dentro del límite: %d'
          % (len(atendidas), len(mis_sla), len(a_tiempo)))
    vencidas = [s for s in mis_sla
                if not s.get('fecha_atendida') and s.get('fecha_limite')
                and s['fecha_limite'][:10] < HOY.isoformat()]
    print(u'  VENCIDAS SIN ATENDER: %d' % len(vencidas))
    escal = [s for s in mis_sla if s.get('escalada_en')]
    print(u'  ESCALADAS: %d' % len(escal))
    for s in sorted(vencidas,
                    key=lambda x: x.get('fecha_limite') or '')[:12]:
        print(u'      %-5s %-32s %-12s límite %s (%s días)'
              % (s.get('consecutivo') or u'?', (s.get('empresa') or u'?')[:32],
                 s.get('condicion') or u'?', (s.get('fecha_limite') or u'?')[:10],
                 dias(s.get('fecha_limite'))))

    t(u'9 · CUENTAS SIN RASTRO DE TRABAJO')
    con_reunion = set(r.get('cuenta_id') for r in mias)
    con_act = set(a.get('cuenta_id') for a in act)
    huerfanas = [c for c in cta
                 if c['id'] not in ult_seg and c['id'] not in con_reunion
                 and c['id'] not in con_act]
    print(u'  cuentas SIN seguimiento, SIN reunión y SIN actividad: %d de %d'
          % (len(huerfanas), len(cta)))
    for c in huerfanas[:25]:
        print(u'      %-5s %-44s %s'
              % (c.get('consecutivo') or u'?', (c.get('empresa') or u'?')[:44],
                 c.get('estado')))
    if len(huerfanas) > 25:
        print(u'      … y %d más' % (len(huerfanas) - 25))

    # Las que tienen alerta abierta Y nada registrado
    criticas = [c for c in huerfanas
                if any(e.get('cuenta_id') == c['id'] for e in abiertos)]
    print(u'\n  DE ÉSAS, CON ALERTA ABIERTA: %d' % len(criticas))
    for c in criticas:
        e = [x for x in abiertos if x.get('cuenta_id') == c['id']]
        print(u'      %-5s %-38s %s · %d alerta(s) · $%s'
              % (c.get('consecutivo') or u'?', (c.get('empresa') or u'?')[:38],
                 c.get('estado'), len(e),
                 format(round(sum(float(x.get('mrr_actual') or 0) for x in e), 2),
                        ',.2f')))

    t(u'10 · LO QUE ESTE REPORTE NO PUEDE MEDIR')
    print(u'  · TICKETS ABIERTOS. La fuente (export de Zoho Desk) sólo trae')
    print(u'    cerrados. La tabla `tickets` de Supabase está VACÍA.')
    print(u'  · LOGINS. `uso_dashboard` guarda vistas de página, no sesiones;')
    print(u'    las «entradas» de arriba son DERIVADAS por hueco de 30 min.')
    print(u'  · NADA ANTERIOR AL 30 AGO 2026 en uso de la herramienta: la')
    print(u'    tabla no existía y cada inserción fallaba en silencio.')
    print(u'  · LLAMADAS Y CORREOS AL CLIENTE fuera del dashboard: no hay')
    print(u'    fuente. Lo que no se registró aquí no se puede distinguir de')
    print(u'    lo que no se hizo.')
    print(u'  · `oportunidades` está vacía y `tareas_hueco` no existe.')
    print()


if __name__ == '__main__':
    main()
