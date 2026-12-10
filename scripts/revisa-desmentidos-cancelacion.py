# -*- coding: utf-8 -*-
u"""¿SIGUE EN PIE CADA DESMENTIDO DE LA PUERTA DATA?
   ================================================

   `data/churn-cancelados-desmentidos.json` retira del gate de cancelaciones
   nombres que un reporte semanal declaro y el GRC contradice. Es un override
   manual sobre una fuente, y un override que nadie vuelve a medir es como se
   fabrica el error que vino a corregir: asi quedo Polak Grupo mal en cinco
   sitios. Este guion lo vuelve a medir.

   Por cada desmentido exige TRES cosas, y falla nombrando la que no cumple:

     1. QUE SIGA HACIENDO FALTA — el nombre tiene que seguir en
        `CLIENTES_CANCELADOS`. Si el reporte ya no lo lista, el desmentido es
        ruido y toca retirarlo.
     2. QUE EL GRC LO ENCUENTRE — sin renglon en el GRC no hay con que
        desmentir. Un desmentido que no se puede probar no se queda «por si
        acaso».
     3. QUE EL GRC SIGA CONTRADICIENDO LA BAJA — MRR final > 0 y movimiento
        que no sea de churn. Si el GRC se pone de acuerdo con la cancelacion,
        el desmentido esta OBSOLETO y hay que quitarlo: seguir aplicandolo
        taparia una baja real.

   Se mide contra el GRC VIGENTE, no contra la lectura guardada en `medido`:
   comparar el archivo consigo mismo no prueba nada. `medido` queda como
   constancia de con que se escribio.

   PROBADO EN LOS DOS SENTIDOS, que es la unica forma de saber si una regla
   regla. Con el JSON bueno da 0. Y cada condicion se vio morder con datos
   reales: (1) con un nombre que el gate no lista, dice que el desmentido
   sobra; (2) con un nombre del gate ausente de la lista que se le dio, dice
   que no hay con que probar —asi salio el bug de la clave `filas` de abajo—;
   (3) con ALFAPROM, que el GRC trae en churn, dice OBSOLETO.

     python scripts/revisa-desmentidos-cancelacion.py
"""
import io
import json
import os
import re
import sys
import unicodedata

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', line_buffering=True)
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Movimientos del GRC que SI respaldan una cancelacion. Si el renglon trae uno
# de estos, el desmentido ya no tiene de donde agarrarse.
MOV_DE_BAJA = (u'churn', u'desactivado', u'cancelad')


def norm(s):
    u"""El mismo normalizarNombre de lib/elegibilidad.ts: NFD, sin diacriticos,
    minusculas, solo [a-z0-9]. Si las dos normalizaciones se separan, el cruce
    de este guion deja de hablar del mismo Set que la aplicacion."""
    s = unicodedata.normalize('NFD', unicode(s) if str is bytes else str(s))
    s = u''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]', '', s.lower())


def carga_json(rel):
    with io.open(os.path.join(RAIZ, rel), encoding='utf-8') as f:
        return json.load(f)


def nombres_cancelados():
    u"""Los nombres del gate, leidos del .ts GENERADO. Se parsea en vez de
    reimplementarse: teclear la lista a mano aqui la volveria un espejo, y un
    espejo tecleado a mano deja de ser espejo."""
    p = os.path.join(RAIZ, 'lib', 'churn-cancelados-data.ts')
    with io.open(p, encoding='utf-8') as f:
        txt = f.read()
    return set(norm(m) for m in re.findall(r"\{\s*cliente:\s*'((?:[^'\\]|\\.)*)'", txt))


def main():
    fallos = []
    print(u'\n  DESMENTIDOS DE LA PUERTA DATA · ¿siguen en pie?')
    print(u'  ' + u'=' * 68)

    desm = carga_json('data/churn-cancelados-desmentidos.json').get('desmentidos') or []
    if not desm:
        print(u'\n  No hay desmentidos. Nada que revisar — y eso es un cero medido,\n'
              u'  no un cero por omision: el archivo se leyo y venia vacio.\n')
        return 0

    grc = carga_json('data/grc-zoho.json')
    # LA CLAVE SE EXIGE, NO SE ADIVINA. `filas` es la poblacion (3,679 en el
    # corte del 6 dic); `detallePerdida` son 11 renglones de detalle de
    # perdida. La primera version de este guion tomaba `detallePerdida`, y de
    # respaldo «la primera lista que traiga clientes»: midio una REBANADA y
    # concluyo que el GRC no conocia a la cuenta. Es la misma clase de error
    # que publicar una rebanada rotulandola «el mes». Si la clave no esta, se
    # falla; no se busca otra parecida. [[churn-analisis-data]]
    filas = grc.get('filas')
    if not isinstance(filas, list) or not filas:
        print(u'\n  *** EL GRC NO TRAE LA CLAVE `filas`. Sin la poblacion no se puede\n'
              u'  medir ningun desmentido, y declararlos buenos «porque no pude\n'
              u'  mirar» es el error que este guion existe para no cometer.\n')
        return 2

    meta = grc.get('meta') or {}
    corte = meta.get('origen') or u'(sin rotulo)'
    print(u'  GRC vigente: %s · mes vivo %s · %d renglones de `filas`'
          % (corte, meta.get('mesVivo') or u'?', len(filas)))
    if meta.get('filas') and int(meta['filas']) != len(filas):
        print(u'  OJO   · `meta.filas` dice %d y la lista trae %d'
              % (int(meta['filas']), len(filas)))

    por_nombre = {}
    for r in filas:
        por_nombre.setdefault(norm(r.get('cliente')), []).append(r)
    en_gate = nombres_cancelados()
    print(u'  gate DATA (lib/churn-cancelados-data.ts): %d nombres' % len(en_gate))
    print(u'  desmentidos a revisar: %d\n' % len(desm))

    for d in desm:
        nombre = d.get('nombre') or u'(sin nombre)'
        n = norm(nombre)
        print(u'  · %s' % nombre)

        # 1. ¿sigue haciendo falta?
        if n not in en_gate:
            fallos.append(u'%s: el gate DATA ya NO la lista. El desmentido sobra '
                          u'y hay que retirarlo del JSON.' % nombre)
            print(u'      FALLA · el gate ya no la lista: el desmentido sobra')
            continue
        print(u'      ok    · el gate DATA todavia la lista, asi que hace falta')

        # 2. ¿el GRC la encuentra?
        rs = por_nombre.get(n) or []
        if not rs:
            fallos.append(u'%s: el GRC vigente NO tiene renglon con ese nombre. '
                          u'Sin eso no hay con que desmentir.' % nombre)
            print(u'      FALLA · sin renglon en el GRC: no se puede probar')
            continue

        # 3. ¿el GRC sigue contradiciendo la baja?
        vivos = []
        for r in rs:
            mov = str(r.get('movimiento') or '')
            mrr_fin = float(r.get('mrrFin') or 0)
            de_baja = any(k in norm(mov) for k in (norm(x) for x in MOV_DE_BAJA))
            if mrr_fin > 0 and not de_baja:
                vivos.append((r, mov, mrr_fin))
        if not vivos:
            detalle = u' · '.join(u'%s: mrrFin $%s, mov «%s»'
                                  % (r.get('cliente'), format(int(float(r.get('mrrFin') or 0)), ','),
                                     r.get('movimiento'))
                                  for r in rs)
            fallos.append(u'%s: el GRC ya NO la contradice (%s). El desmentido esta '
                          u'OBSOLETO: quitarlo, porque esta tapando una baja que la '
                          u'fuente institucional ya respalda.' % (nombre, detalle))
            print(u'      FALLA · el GRC ya no la contradice: desmentido OBSOLETO')
            continue
        r, mov, mrr_fin = vivos[0]
        print(u'      ok    · el GRC la sigue contradiciendo: mrrFin $%s, '
              u'movimiento «%s», perdida $%s, %s factura(s)'
              % (format(int(mrr_fin), ','), mov,
                 format(int(float(r.get('perdida') or 0)), ','), r.get('facturas')))

        # Constancia: lo guardado en `medido` frente a lo que dice el GRC hoy.
        med = d.get('medido') or {}
        if med.get('mrrFin') is not None and abs(float(med['mrrFin']) - mrr_fin) > 0.5:
            print(u'      OJO   · `medido` guardo mrrFin $%s y hoy el GRC dice $%s. '
                  u'El desmentido sigue en pie, pero el importe se movio: vale '
                  u'actualizar la constancia.'
                  % (format(int(float(med['mrrFin'])), ','), format(int(mrr_fin), ',')))

    print(u'\n  ' + u'=' * 68)
    if fallos:
        print(u'  %d DESMENTIDO(S) QUE NO SE SOSTIENEN:\n' % len(fallos))
        for f in fallos:
            print(u'    · %s' % f)
        print(u'')
        return 1
    print(u'  Los %d desmentido(s) se sostienen contra el GRC vigente.\n' % len(desm))
    return 0


if __name__ == '__main__':
    sys.exit(main())
