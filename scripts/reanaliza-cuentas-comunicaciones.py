# -*- coding: utf-8 -*-
u"""
REANÁLISIS — qué conclusión de cuenta CAMBIA al entrar el registro completo
===========================================================================

    python scripts/reanaliza-cuentas-comunicaciones.py

El barrido de comunicaciones no es un módulo nuevo: es una fuente que hasta
hoy no estaba en la mesa. Y el registro es de TODO Callpicker —Soporte,
Ventas, Facturación, Provisión—, no de SAC. Así que la pregunta que importa
no es «cuántos tickets hay»: es **en qué cuentas lo que el tablero concluye
hoy deja de sostenerse**.

Este guión no escribe nada. Sólo cruza y señala. Siete contradicciones, cada
una con su regla escrita:

  1. VERDE CON PETICIÓN DE BAJA ABIERTA
     Una cuenta sin alerta de riesgo cuyo ticket dice «Cancelación de
     servicio». Ninguna luz verde se sostiene con una petición de baja viva.
     [[alertas-cliente]]

  2. DORMIDA QUE SIGUE HABLANDO
     Una cuenta en `hibernacion` con comunicaciones recientes. Pasar a
     Dormida es nuestra forma de dar de baja: si el cliente sigue hablando
     con Callpicker, o la baja no ocurrió o alguien la está atendiendo sin
     saber que está dada de baja. [[churn-confirmado-direccion]]

  3. SILENCIO QUE NO ERA SILENCIO
     La alerta mide nuestros `seguimientos`, que son de la mesa KAM. Si el
     cliente habló con Soporte después de `condicion_desde`, la alerta sigue
     siendo verdad —el ASESOR no lo tocó— pero la frase «esta cuenta no
     habla con nosotros» es falsa. Las dos cosas se publican.

  4. CERO CONTACTOS CON INVOLUCRADOS EN LA FICHA
     `sin_contactos` dice «cero contactos capturados». El conector sabe con
     quién hablamos. No se importan solos —en GTC, Daniel Martínez es de
     Callpicker y el decisor es Christian Torres— pero la alerta deja de ser
     «no sabemos quién es» y pasa a ser «no lo hemos capturado».

  5. PETICIÓN DE BAJA SIN EPISODIO DE ALERTA
     Un ticket de baja o downgrade abierto y ninguna condición de riesgo
     abierta en `alertas_episodios`. Es el caso ALTERNET: pidió la baja por
     automatización e IA y la auditoría no lo mencionaba. [[alternet-c10]]

  6. DEFECTO DE PRODUCTO REPORTADO Y PARADO
     Tickets que describen una falla del servicio —llamadas que no suenan,
     cruzadas, agente IA que no responde, intermitencias— abiertos más de 15
     días. Eso no es una incidencia: es la razón por la que un cliente se va.

  7. FUERA DE CARTERA PERO HABLANDO
     Un CID con comunicaciones que no corresponde a ninguna cuenta de la
     tabla. O falta en cartera, o el CID está mal puesto.

NINGUNA de estas siete mueve `cuentas.estado`. Una comunicación abre un
indicio; una baja necesita autorización y se consuma pasando a Dormida con
`CHURN_CONFIRMADO_DIRECCION` diciendo por qué. Un expediente que escribe
«baja confirmada» documenta un riesgo, no consuma una baja.
[[polak-grupo-no-es-churn]] [[feedback-conciliacion-churn]]
"""

import io
import json
import os
import re
import sys
import urllib.request

reload_ = getattr(sys, 'setdefaultencoding', None)
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

BARRIDOS = [
    os.path.join(RAIZ, 'data', 'barrido-comunicaciones-2026-12-09.json'),
    os.path.join(RAIZ, 'data', 'barrido-comunicaciones-2026-12-09-lote2.json'),
    os.path.join(RAIZ, 'data', 'barrido-comunicaciones-2026-12-09-lote3.json'),
]
CORTE = '2026-12-09'

# Las mismas cinco clases de ruido del concentrador, y por la misma razón: si
# aquí entraran, «Perfiles y Aceros» tendría tres incidencias que son tres
# buzones de voz, y seis cuentas tendrían una «cancelación» que es un volcado
# del sistema de provisión.
RUIDO = re.compile(
    u'^(nuevo contacto callpicker|automatic reply|respuesta autom|'
    u'\\[service desk|\\[#\\d+\\] transcripci|tienes un buz|'
    u'(seguimiento de tu )?nuevo kam|contacto kam|kam callpicker)', re.I)
RUIDO_DENTRO = re.compile(u'\\]:\\s*canceled,\\s*tags', re.I)

# Lo que el cliente está PIDIENDO, no lo que nosotros opinamos de él.
BAJA = re.compile(
    u'(cancelaci[oó]n|cancelar|baja (del|de) (servicio|l[ií]nea)|baja de l[ií]neas|'
    u'solicitud de baja|dar de baja|ajuste de plan|cambio de plan|downgrade|'
    u'reducci[oó]n de (plan|l[ií]neas|extensiones))', re.I)

# Una falla del producto descrita por el cliente. No es «un ticket»: es la
# razón por la que después pide la baja.
DEFECTO = re.compile(
    u'(llamadas? (perdidas?|cruzadas?|que no (sonaron|suena))|no (suena|repica|entra)|'
    u'problema con|problemas con|intermitencia|no funciona|falla|no responde|'
    u'no (se )?escucha|audio|no recibe|no llegan|error|ca[ií]da|'
    u'no ofreci[oó]|no transfiere|se corta)', re.I)


def env(clave, archivo='.env.local'):
    u"""La credencial se LEE aquí dentro y no se imprime nunca."""
    ruta = os.path.join(RAIZ, archivo)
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
    return json.loads(urllib.request.urlopen(pet, timeout=180).read().decode('utf-8'))


def dias(a, b):
    import datetime
    if not a or not b:
        return None
    f = lambda s: datetime.date(int(s[0:4]), int(s[5:7]), int(s[8:10]))
    try:
        return (f(b) - f(a)).days
    except Exception:
        return None


def titulo(n, t, regla):
    print(u'\n  %d · %s  (%d)' % (n, t, regla))


def main():
    URL, KEY = env('NEXT_PUBLIC_SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY')
    if not URL or not KEY:
        print(u'  NO MEDIBLE: falta la credencial de Supabase en .env.local.')
        return 2

    # ── el corte ──────────────────────────────────────────────────────────
    leido = {}
    for ruta in BARRIDOS:
        if not os.path.exists(ruta):
            print(u'  NO MEDIBLE: falta %s' % os.path.basename(ruta))
            return 2
        for c in json.load(io.open(ruta, encoding='utf-8'))['cuentas']:
            leido[str(c['cid'])] = c

    # ── la tabla ──────────────────────────────────────────────────────────
    cuentas = rest(URL, KEY, 'cuentas?select=id,cid,consecutivo,empresa,asesor,'
                             'estado,contactos_json&limit=5000')
    porCid = {}
    for c in cuentas:
        if c.get('cid'):
            porCid.setdefault(str(c['cid']), c)

    # OJO CON TRES COSAS, Y LAS TRES YA ESTUVIERON MAL EN ESTE GUIÓN:
    #
    # 1. `estado` es 'abierta', NO 'abierto'. La primera versión filtraba por
    #    'abierto', no casaba con nada, y el guión corrió con CERO alertas sin
    #    fallar: todas las cuentas parecían «sin alerta». Un filtro que no casa
    #    es indistinguible de una ausencia real. [[feedback-cero-sin-medicion]]
    #
    # 2. La alerta concreta vive en `tipo` ('silencio_60', 'sin_contactos'),
    #    no en `condicion`, que es el grupo del motor ('contacto', 'radar').
    #    Y lo que la hace de riesgo es `familia = 'riesgo'`.
    #
    # 3. `cuentas.facturacion` NO es el MRR. Medido aquí: a Not Just le da $0
    #    mientras el motor dice $5,628. El importe bueno es `mrr_actual`, que
    #    el motor resuelve con `importeDeCuenta()` sobre el GRC. Se toma de
    #    ahí y de ningún otro lado. [[grc-fuente-zoho]]
    eps = rest(URL, KEY, 'alertas_episodios?select=cuenta_id,condicion,tipo,'
                         'familia,estado,condicion_desde,abierto_en,mrr_actual'
                         '&limit=30000')
    abiertasPorId, mrrPorId = {}, {}
    for e in eps:
        if e.get('estado') == 'abierta':
            abiertasPorId.setdefault(e['cuenta_id'], []).append(e)
        v = e.get('mrr_actual')
        if v is not None:
            # El más alto de sus episodios: todos salen del mismo
            # `importeDeCuenta`, y el más reciente puede venir de un episodio
            # cerrado hace meses.
            mrrPorId[e['cuenta_id']] = max(mrrPorId.get(e['cuenta_id'], 0), float(v))

    print(u'\n' + u'=' * 78)
    print(u'  REANÁLISIS DE CUENTA CONTRA EL REGISTRO COMPLETO DE CALLPICKER')
    print(u'  corte del %s · 227 cuentas barridas · lectura manual con sesión' % CORTE)
    print(u'=' * 78)

    c1, c2, c3, c4, c5, c6, c7 = [], [], [], [], [], [], []

    for cid, d in leido.items():
        c = porCid.get(cid)
        # NO MEDIBLE no entra a ninguna contradicción: no se concluye sobre
        # una cuenta que el conector no supo leer.
        if d.get('nd') or d.get('login') or d.get('n') is None:
            continue

        reales, bajas, defectos = [], [], []
        for t in (d.get('abiertos') or []):
            folio, estado, fecha, asunto = t[0], t[1], t[2], (t[3] or u'')
            if RUIDO.match(asunto) or RUIDO_DENTRO.search(asunto):
                continue
            ed = dias(fecha, CORTE)
            fila = (folio, estado, fecha, asunto, ed)
            reales.append(fila)
            if BAJA.search(asunto):
                bajas.append(fila)
            elif DEFECTO.search(asunto):
                defectos.append(fila)

        if not c:
            if (d.get('n') or 0) > 0 or reales:
                c7.append((cid, d, reales))
            continue

        ab = abiertasPorId.get(c['id'], [])
        riesgo = [e for e in ab if e.get('familia') == 'riesgo']
        # `None` NO es cero: una cuenta sin episodio nunca tuvo importe medido
        # por el motor, y escribir «$0» diría que no vale nada.
        mrr = mrrPorId.get(c['id'])

        # 1 · verde con petición de baja abierta
        if bajas and not riesgo:
            c1.append((c, d, bajas, mrr))

        # 2 · dormida que sigue hablando
        if c.get('estado') == 'hibernacion':
            dd = dias(d.get('ultima'), CORTE)
            if dd is not None and dd <= 60:
                c2.append((c, d, dd, reales))

        # 3 · silencio que no era silencio
        for e in ab:
            if not str(e.get('tipo') or '').startswith('silencio'):
                continue
            desde = e.get('condicion_desde')
            if desde and d.get('ultima') and d['ultima'] > desde:
                c3.append((c, d, desde, dias(desde, d['ultima'])))
                break

        # 4 · cero contactos con involucrados en la ficha
        cj = c.get('contactos_json')
        vacio = not cj or (isinstance(cj, list) and len(cj) == 0)
        if vacio and (d.get('n') or 0) > 0:
            c4.append((c, d))

        # 5 · petición de baja sin episodio de riesgo de baja
        tieneBaja = any(e['condicion'] in ('indicio_baja', 'indicio_downgrade',
                                           'solicitud_cancelacion',
                                           'churn_confirmado') for e in ab)
        if bajas and not tieneBaja:
            c5.append((c, d, bajas, mrr))

        # 6 · defecto de producto reportado
        #
        # El primer corte de esto filtraba a >15 días y daba UN caso. Pero
        # cuatro defectos se abrieron el 1 de diciembre —llamadas que no
        # suenan, cruzadas, agente IA que no responde, intermitencias— y el
        # umbral los escondía. Un defecto de producto recién reportado no es
        # menos grave: es más fácil de arreglar. Salen TODOS con su edad.
        if defectos:
            c6.append((c, d, defectos, mrr))

    fmt = lambda c: u'%-5s %-26s %-9s' % (c.get('consecutivo') or u'?',
                                          (c.get('empresa') or u'?')[:26],
                                          (c.get('asesor') or u'—')[:9])
    def dinero(v):
        if v is None:
            return u'sin importe medido'
        return u'$%s' % format(int(round(v)), ',d')

    def total(filas):
        u"""Suma SÓLO lo medido, y declara lo que dejó fuera. Un total que
        trata un no-medido como cero miente hacia abajo."""
        con = [x for x in filas if x[3] is not None]
        s = sum(x[3] for x in con)
        falta = len(filas) - len(con)
        return u'$%s en %d cuentas%s' % (
            format(int(round(s)), ',d'), len(con),
            u' · %d más sin importe medido' % falta if falta else u'')

    titulo(1, u'VERDE CON PETICIÓN DE BAJA ABIERTA', len(c1))
    print(u'      Ninguna luz verde se sostiene con una petición de baja viva.')
    for c, d, bajas, mrr in sorted(c1, key=lambda x: -(x[3] or 0)):
        print(u'    %s %10s' % (fmt(c), dinero(mrr)))
        for f in bajas:
            print(u'          #%s  %-10s %4s d  «%s»' % (f[0], f[1], f[4], f[3][:52]))
    print(u'      MRR en riesgo sin una sola alerta de riesgo: %s' % total(c1))

    titulo(2, u'DORMIDA QUE SIGUE HABLANDO CON CALLPICKER', len(c2))
    print(u'      Pasar a Dormida es nuestra forma de dar de baja.')
    for c, d, dd, reales in sorted(c2, key=lambda x: x[2]):
        print(u'    %s última hace %s d · %s comunicaciones%s'
              % (fmt(c), dd, d.get('n'), u' (TECHO)' if d.get('techo') else u''))
        for f in reales[:3]:
            print(u'          #%s  %-10s %4s d  «%s»' % (f[0], f[1], f[4], f[3][:52]))

    titulo(3, u'SILENCIO QUE NO ERA SILENCIO', len(c3))
    print(u'      La alerta sigue siendo verdad: el ASESOR no la tocó. Lo falso')
    print(u'      es la frase «esta cuenta no habla con nosotros».')
    for c, d, desde, sep in sorted(c3, key=lambda x: -(x[3] or 0))[:20]:
        print(u'    %s alerta desde %s · Callpicker habló %s d después (%s)'
              % (fmt(c), desde, sep, d.get('ultima')))
    if len(c3) > 20:
        print(u'      … y %d más. NO se truncan en el conteo, sólo en pantalla.'
              % (len(c3) - 20))

    titulo(4, u'CERO CONTACTOS CAPTURADOS, PERO SABEMOS CON QUIÉN HABLAMOS', len(c4))
    print(u'      NO se importan solos: en GTC «Daniel Martínez» es de Callpicker.')
    for c, d in sorted(c4, key=lambda x: -(x[1].get('n') or 0))[:15]:
        print(u'    %s %3s comunicaciones en el registro' % (fmt(c), d.get('n')))
    if len(c4) > 15:
        print(u'      … y %d más.' % (len(c4) - 15))

    titulo(5, u'PETICIÓN DE BAJA SIN EPISODIO DE RIESGO DE BAJA', len(c5))
    print(u'      El caso ALTERNET: pidió la baja y la auditoría no lo mencionaba.')
    for c, d, bajas, mrr in sorted(c5, key=lambda x: -(x[3] or 0)):
        print(u'    %s %10s' % (fmt(c), dinero(mrr)))
        for f in bajas:
            print(u'          #%s  %-10s %4s d  «%s»' % (f[0], f[1], f[4], f[3][:52]))

    titulo(6, u'DEFECTO DE PRODUCTO REPORTADO POR EL CLIENTE', len(c6))
    print(u'      No es una incidencia: es la razón por la que un cliente se va.')
    for c, d, viejos, mrr in sorted(
            c6, key=lambda x: -max((f[4] or 0) for f in x[2])):
        print(u'    %s %10s' % (fmt(c), dinero(mrr)))
        for f in viejos:
            print(u'          #%s  %-10s %4s d  «%s»' % (f[0], f[1], f[4], f[3][:52]))

    titulo(7, u'CID CON COMUNICACIONES QUE NO ESTÁ EN CARTERA', len(c7))
    print(u'      O falta en la tabla, o el CID está mal puesto.')
    for cid, d, reales in c7:
        print(u'    CID %-9s %-30s %3s comunicaciones · %s tickets reales'
              % (cid, (d.get('titulo_zoho') or u'(sin título)')[:30],
                 d.get('n'), len(reales)))

    print(u'\n' + u'=' * 78)
    print(u'  %d cuentas con al menos una contradicción' % len(set(
        [c['id'] for c, _, _, _ in c1] + [c['id'] for c, _, _, _ in c2] +
        [c['id'] for c, _, _, _ in c3] + [c['id'] for c, _ in c4] +
        [c['id'] for c, _, _, _ in c5] + [c['id'] for c, _, _, _ in c6])))
    print(u'  ESTE GUIÓN NO ESCRIBE NADA. Ni estado, ni alertas, ni contactos.')
    print(u'=' * 78 + u'\n')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
