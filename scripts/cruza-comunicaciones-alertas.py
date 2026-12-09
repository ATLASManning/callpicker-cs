# -*- coding: utf-8 -*-
u"""
EL CRUCE QUE NADIE HABÍA HECHO: LA ALERTA MIDE AL ASESOR, EL CONECTOR AL CLIENTE
=================================================================================

    python scripts/cruza-comunicaciones-alertas.py

LO QUE ESTE GUION **NO** CONCLUYE
---------------------------------
No concluye que las alertas de silencio sean falsas. Se verificó la fórmula
antes de afirmarlo, y no lo son.

`lib/alertas-detectar.ts` calcula `silencio_30` / `silencio_60` a partir de
`seguimientos`, `actividades` y `reuniones` — **registros internos de lo que
hizo el ASESOR** — filtrados por `llegoAlCliente()` de `lib/contacto-cuenta.ts`.
El conector, en cambio, ve CUATRO canales de lo que hizo EL CLIENTE con
cualquiera de nosotros: correo, WhatsApp, chat y tickets, casi todo atendido
por SAC.

    LA ALERTA MIDE AL ASESOR. EL CONECTOR MIDE AL CLIENTE.

Son dos cosas distintas y las dos son ciertas a la vez. Espejear una sobre la
otra sería exactamente el error de [[feedback-metricas-derivadas-origen]]:
copiar una cifra sin reconstruir su denominador.

LO QUE SÍ CONCLUYE: TRES CLASES QUE PIDEN TRES COSAS DISTINTAS
---------------------------------------------------------------
  A · CLIENTE ACTIVO, ASESOR AUSENTE
      Hay tráfico vivo DESPUÉS de la fecha en que la alerta dice que empezó
      el silencio. La alerta es correcta —el asesor no registró nada— pero
      «cliente callado» es la lectura equivocada: el cliente SÍ habla, con
      SAC, y su KAM no se entera. Es la clase más peligrosa porque la
      pantalla invita a archivar la alerta por falta de señal.

  B · SILENCIO REAL, CONFIRMADO POR SEGUNDA FUENTE
      El conector declara «Comunicaciones (0)». No es que no sepamos: es que
      la fuente dice cero con todas sus letras. La alerta se REFUERZA.

  C · TICKETS ABIERTOS QUE NO MEDIMOS
      `lib/tickets-data.json` trae 7,916 filas con fecha de cierre el 100% y
      ni un campo `estado`, así que «abiertos» hoy es NO MEDIBLE
      [[tickets-fuente]]. El conector los trae como Abierto/Pendiente.

EL CERO QUE NO ES CERO
----------------------
Una cuenta ausente de `data/barrido-comunicaciones-2026-12-09.json` no vale
cero: vale NO BARRIDA, y se imprime aparte. Son 207 de 227.
[[feedback-cero-sin-medicion]]
"""
from __future__ import print_function
import io
import json
import os
import sys
import urllib.request

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', line_buffering=True)
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BARRIDOS = [os.path.join(RAIZ, 'data', 'barrido-comunicaciones-2026-12-09.json'),
            os.path.join(RAIZ, 'data', 'barrido-comunicaciones-2026-12-09-lote2.json')]
HOY = '2026-12-09'

# ── EL RUIDO QUE NO ES UN TICKET ─────────────────────────────────────────────
#
# Una condición de alerta construida sobre «tickets abiertos» a secas se
# dispara con basura. Medido en las 73 cuentas de este barrido: de 86 tickets
# abiertos, 31 son avisos que el propio sistema genera y nadie cierra.
#
#   «Nuevo contacto Callpicker 5550140326»  — un número que llamó. Colegio
#       Newland tiene NUEVE, cinco de ellos del mismo teléfono y el mismo día.
#   «Automatic reply:» / «Respuesta automática:» — el fuera-de-oficina del
#       cliente contestándole a un aviso nuestro.
#   «[Service Desk #…] Fulano resolvió» / «Transcripción de la conversación»
#       — notificaciones de otro sistema.
#
# Se separan, no se borran: un conteo que esconde lo que descartó es el mismo
# problema por el otro lado. [[feedback-tablas-deben-cerrar]]
import re
RUIDO = re.compile(
    u'^(nuevo contacto callpicker|automatic reply|respuesta autom|'
    u'\\[service desk|\\[#\\d+\\] transcripci)', re.I)


def env(clave):
    ruta = os.path.join(RAIZ, '.env.local')
    if not os.path.exists(ruta):
        return None
    for linea in io.open(ruta, encoding='utf-8'):
        linea = linea.strip()
        if linea.startswith(clave + '='):
            return linea.split('=', 1)[1].strip().strip('"').strip("'")
    return None


def rest(url, key, consulta):
    pet = urllib.request.Request(
        url + '/rest/v1/' + consulta,
        headers={'apikey': key, 'Authorization': 'Bearer ' + key})
    return json.loads(urllib.request.urlopen(pet, timeout=120).read().decode('utf-8'))


def dias(a, b):
    u"""Días entre dos fechas ISO, sin dependencias."""
    import datetime
    f = lambda s: datetime.date(int(s[0:4]), int(s[5:7]), int(s[8:10]))
    return (f(b) - f(a)).days


def main():
    URL, KEY = env('NEXT_PUBLIC_SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY')
    if not URL or not KEY:
        print(u'  NO MEDIBLE: falta la credencial de Supabase en .env.local.')
        return 2
    leido = {}
    for ruta in BARRIDOS:
        if not os.path.exists(ruta):
            print(u'  NO MEDIBLE: falta %s' % ruta)
            return 2
        for c in json.load(io.open(ruta, encoding='utf-8'))['cuentas']:
            leido[c['cid']] = c

    cuentas = rest(URL, KEY, 'cuentas?select=id,cid,consecutivo,empresa,asesor,estado&limit=5000')
    porId = {c['id']: c for c in cuentas}
    porCid = {str(c['cid']): c for c in cuentas if c.get('cid')}

    # cons/empresa/asesor NUNCA se transcriben a mano: se rellenan de la tabla.
    for cid, d in leido.items():
        c = porCid.get(cid, {})
        d.setdefault('cons', c.get('consecutivo') or u'?')
        d.setdefault('empresa', c.get('empresa') or u'(fuera de cartera)')
        d.setdefault('asesor', c.get('asesor') or u'(sin asesor)')
    al = rest(URL, KEY, 'alertas_episodios?select=*&limit=5000')
    sil = [a for a in al
           if a.get('estado') == 'abierta' and str(a.get('tipo', '')).startswith('silencio')]
    silPorCid = {}
    for a in sil:
        c = porId.get(a['cuenta_id'])
        if c and c.get('cid'):
            silPorCid[str(c['cid'])] = a

    A, B, C, ruido, sinAlerta = [], [], [], [], []
    for cid, d in leido.items():
        a = silPorCid.get(cid)
        for t in d.get('abiertos') or []:
            (ruido if RUIDO.match(t[3] or u'') else C).append((d, t))
        if not a:
            sinAlerta.append(d)
            continue
        desde = a.get('condicion_desde')
        if d['n'] == 0:
            B.append((d, a, u'cero declarado'))
        elif not desde:
            # La alerta no dice desde cuándo. No se clasifica a ojo.
            B.append((d, a, u'*** la alerta no trae condicion_desde ***'))
        elif d.get('ultima') and d['ultima'] > desde:
            A.append((d, a, dias(desde, d['ultima'])))
        else:
            B.append((d, a, u'nada desde %s · la última es %s'
                            % (desde, d.get('ultima') or u'nunca')))

    print(u'\n  CRUCE · Registro de comunicaciones contra alertas de silencio')
    print(u'  ' + u'=' * 76)
    print(u'  barridas %d de %d cuentas de cartera · las otras %d NO son cero, son NO BARRIDAS'
          % (len(leido), len(cuentas), len(cuentas) - len(leido)))
    print(u'  alertas de silencio abiertas en total: %d' % len(sil))

    print(u'\n  A · CLIENTE ACTIVO, ASESOR AUSENTE  (%d)' % len(A))
    print(u'  ' + u'-' * 76)
    print(u'  La alerta acierta: el asesor no registró contacto. Pero el cliente SÍ habla.')
    A.sort(key=lambda x: -(x[1].get('mrr_actual') or 0))
    for d, a, _ in A:
        tope = u' (TECHO)' if d.get('techo') else u''
        print(u'  %-5s %-30s %-7s $%9s  %s desde %s' %
              (d['cons'], d['empresa'][:30], d['asesor'],
               format(a.get('mrr_actual') or 0, ',.0f'), a['tipo'], a.get('condicion_desde')))
        print(u'        el conector ve %d comunicaciones%s · la última %s (hace %d días)'
              % (d['n'], tope, d['ultima'], dias(d['ultima'], HOY)))

    print(u'\n  B · SILENCIO REAL, CONFIRMADO POR SEGUNDA FUENTE  (%d)' % len(B))
    print(u'  ' + u'-' * 76)
    print(u'  El conector NO ve nada nuevo tampoco. La alerta se REFUERZA.')
    B.sort(key=lambda x: -(x[1].get('mrr_actual') or 0))
    for d, a, por in B:
        print(u'  %-5s %-30s %-7s $%9s  %-11s  %s' %
              (d['cons'], d['empresa'][:30], d['asesor'],
               format(a.get('mrr_actual') or 0, ',.0f'), a['tipo'], por))

    print(u'\n  C · TICKETS ABIERTOS / PENDIENTES QUE EL TABLERO NO MIDE  (%d reales'
          u' + %d de ruido)' % (len(C), len(ruido)))
    print(u'  ' + u'-' * 76)
    C.sort(key=lambda x: -dias(x[1][2], HOY))
    for d, t in C:
        print(u'  %4d d  %-5s %-24s #%-7s %-10s %s' %
              (dias(t[2], HOY), d['cons'], d['empresa'][:24], t[0], t[1], t[3][:52]))

    print(u'\n  ruido descartado (avisos que genera el propio sistema), por cuenta:')
    porCuentaRuido = {}
    for d, t in ruido:
        porCuentaRuido[d['cons']] = porCuentaRuido.get(d['cons'], 0) + 1
    print(u'    ' + u' · '.join(u'%s %d' % (k, v) for k, v in
                                sorted(porCuentaRuido.items(), key=lambda x: -x[1])))

    # El umbral se MIDE, no se elige: la distribución de edades de los reales.
    edades = sorted(dias(t[2], HOY) for _, t in C)
    if edades:
        def pct(p):
            return edades[min(len(edades) - 1, int(len(edades) * p))]
        print(u'\n  distribución de edad de los %d tickets reales (días):' % len(edades))
        print(u'    mín %d · p25 %d · mediana %d · p75 %d · máx %d'
              % (edades[0], pct(.25), pct(.50), pct(.75), edades[-1]))
        for u_ in (15, 30, 45, 60, 90):
            n = sum(1 for e in edades if e > u_)
            print(u'    umbral > %2d d  dispararía en %2d de %d tickets (%d%%)'
                  % (u_, n, len(edades), round(100.0 * n / len(edades))))

    print(u'\n  TOTAL MRR de la clase A: $%s' %
          format(sum((a.get('mrr_actual') or 0) for _, a, _ in A), ',.2f'))
    print(u'  TOTAL MRR de la clase B: $%s' %
          format(sum((a.get('mrr_actual') or 0) for _, a, _ in B), ',.2f'))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
