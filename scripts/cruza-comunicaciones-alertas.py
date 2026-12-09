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
BARRIDO = os.path.join(RAIZ, 'data', 'barrido-comunicaciones-2026-12-09.json')
HOY = '2026-12-09'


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
    if not os.path.exists(BARRIDO):
        print(u'  NO MEDIBLE: falta %s' % BARRIDO)
        return 2

    bar = json.load(io.open(BARRIDO, encoding='utf-8'))
    leido = {c['cid']: c for c in bar['cuentas']}

    cuentas = rest(URL, KEY, 'cuentas?select=id,cid,consecutivo,empresa,asesor,estado&limit=5000')
    porId = {c['id']: c for c in cuentas}
    al = rest(URL, KEY, 'alertas_episodios?select=*&limit=5000')
    sil = [a for a in al
           if a.get('estado') == 'abierta' and str(a.get('tipo', '')).startswith('silencio')]
    silPorCid = {}
    for a in sil:
        c = porId.get(a['cuenta_id'])
        if c and c.get('cid'):
            silPorCid[str(c['cid'])] = a

    A, B, C, sinAlerta = [], [], [], []
    for cid, d in leido.items():
        a = silPorCid.get(cid)
        if d.get('abiertos'):
            for t in d['abiertos']:
                C.append((d, t))
        if not a:
            sinAlerta.append(d)
            continue
        desde = a.get('condicion_desde')
        if d['n'] == 0:
            B.append((d, a))
        elif desde and d.get('ultima') and d['ultima'] > desde:
            A.append((d, a, dias(desde, d['ultima'])))
        else:
            sinAlerta.append(d)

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
    print(u'  El conector declara «Comunicaciones (0)». La alerta se REFUERZA.')
    B.sort(key=lambda x: -(x[1].get('mrr_actual') or 0))
    for d, a in B:
        print(u'  %-5s %-30s %-7s $%9s  %s desde %s  ·  CERO declarado' %
              (d['cons'], d['empresa'][:30], d['asesor'],
               format(a.get('mrr_actual') or 0, ',.0f'), a['tipo'], a.get('condicion_desde')))

    print(u'\n  C · TICKETS ABIERTOS / PENDIENTES QUE EL TABLERO NO MIDE  (%d)' % len(C))
    print(u'  ' + u'-' * 76)
    C.sort(key=lambda x: -dias(x[1][2], HOY))
    for d, t in C:
        print(u'  %4d d  %-5s %-24s #%-7s %-10s %s' %
              (dias(t[2], HOY), d['cons'], d['empresa'][:24], t[0], t[1], t[3][:52]))

    print(u'\n  TOTAL MRR de la clase A: $%s' %
          format(sum((a.get('mrr_actual') or 0) for _, a, _ in A), ',.2f'))
    print(u'  TOTAL MRR de la clase B: $%s' %
          format(sum((a.get('mrr_actual') or 0) for _, a in B), ',.2f'))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
