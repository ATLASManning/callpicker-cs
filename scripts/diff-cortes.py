# -*- coding: utf-8 -*-
"""Compara el Informe de Cortes recien cargado contra el de git HEAD.

   POR QUE EXISTE
   --------------
   `carga-semanal.py` ya vigila la ESTRUCTURA: si una columna aparece, desaparece
   o se mueve, se planta y no carga. Esto vigila el CONTENIDO, que falla distinto
   y en silencio:

   1. QUE NADA DESAPAREZCA. El informe es acumulativo —cada semana suma el corte
      nuevo—, asi que un CID+fecha que estaba y ya no esta significa que el export
      cambio de criterio o se perdio algo. Es la misma trampa que mordio con GRC,
      donde un export nuevo REESCRIBIO meses cerrados (-$70,150 en mayo-agosto).

   2. QUE NINGUN PLAN NUEVO SE QUEDE SIN BASE DE MINUTOS. Es el fallo mas caro y
      el mas callado. `lib/plan-minutos.ts` decide contra que se mide el consumo:
      1,500 min por extension cuando el plan las declara, la bolsa del archivo
      cuando es plausible, y «sin medicion» cuando no hay nada que medir. Si
      llega un plan con un nombre que las reglas no contemplan, su consumo se
      mide contra nada y la pantalla lo pinta 0%.
      Ya paso: hasta el 18 sep 2026 la prueba de «sin voz» corria primero y
      mandaba 89 cortes CON consumo a «sin medicion». El sintoma no es un error:
      es un 0% que parece un cliente que dejo de usar el servicio.

   3. QUE NINGUNA COLUMNA DEJE DE CAPTURARSE. `carga-semanal.py` vigila que la
      columna EXISTA; esto vigila que venga LLENA. «Clasificacion» venia
      completa hasta marzo 2026 y esta vacia al 100% desde septiembre: la
      columna sigue en su sitio, la estructura no cambio, y el Resumen pintaba
      el hueco como un segmento «—» con los 2,195 cortes del mes dentro.

   4. QUE EL % DEL ARCHIVO SIGA SIENDO BASURA. La columna «% Consumo» divide
      entre 1 en los planes por extensiones y publica cosas como 3,417,300%. Si
      algun dia deja de serlo, hay que enterarse.

   Es de SOLO LECTURA.

   USO
   ---
       python scripts/diff-cortes.py            # trabajo vs HEAD
       python scripts/diff-cortes.py HEAD~1
"""
import io
import os
import re
import subprocess
import sys
from collections import Counter, defaultdict
from datetime import datetime, timedelta

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', line_buffering=True)
import openpyxl

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REL = 'data/cortes-facturacion.xlsx'

# ── La regla se IMPORTA, no se copia ─────────────────────────────────
# Esta copia estaba al dia el 21 nov 2026 —se comprobo contra la autoritativa
# sobre las 25,310 filas y daba lo mismo—, pero era la TERCERA copia en Python
# de la misma regla, y la hermana de `verifica-plan-minutos.py` ya se habia
# separado sin que nada fallara. Una copia que hoy coincide es una copia que
# puede dejar de coincidir mañana, y este guion es el que BLOQUEA la carga.
# [[feedback-verificar-antes-asegurar]]
from plan_minutos_py import base_minutos as _base_minutos


def base_minutos(plan, incl):
    """(base, extensiones, origen) — `ext` se conserva por la forma del TS."""
    base, origen = _base_minutos(plan, incl)
    return base, None, origen


def num(v):
    if isinstance(v, (int, float)):
        return float(v)
    try:
        return float(str(v).replace(',', '').strip())
    except (TypeError, ValueError):
        return 0.0


def mes_de(v):
    """«Fecha de corte» llega como serial de Excel o como fecha."""
    if isinstance(v, datetime):
        return v.strftime('%Y-%m')
    if isinstance(v, (int, float)):
        return (datetime(1899, 12, 30) + timedelta(days=float(v))).strftime('%Y-%m')
    return str(v or '')[:7]


def lee(fuente):
    """Devuelve (cabecera, filas, indices_de_columna_sin_un_solo_dato).

    El tercer valor hace falta para `recorta_cola_vacia`: una columna sin
    encabezado NO se puede mirar desde `filas`, porque `idx` mete todas las
    sin nombre bajo la misma clave `''` y se pisan entre si. Se mide aqui, en
    la misma pasada, sobre la fila cruda.
    """
    wb = openpyxl.load_workbook(fuente, data_only=True, read_only=True)
    ws = wb[wb.sheetnames[0]]
    it = ws.iter_rows(values_only=True)
    try:
        cab = [str(c).strip() if c is not None else '' for c in next(it)]
    except StopIteration:
        wb.close()
        return [], [], set()
    idx = {c: i for i, c in enumerate(cab)}
    con_dato = set()
    filas = []
    for r in it:
        if all(c is None or str(c).strip() == '' for c in r):
            continue
        for i in range(min(len(cab), len(r))):
            if r[i] is not None and str(r[i]).strip() != '':
                con_dato.add(i)
        filas.append({c: (r[i] if i < len(r) else None) for c, i in idx.items()})
    wb.close()
    return cab, filas, set(range(len(cab))) - con_dato


def recorta_cola_vacia(cab, vacias):
    """Quita del FINAL las columnas que no tienen ni encabezado ni un dato.

    Excel arrastra columnas fantasma al final de una hoja: sin nombre y sin una
    sola celda llena. Cuando el export deja de traerlas, la cabecera cambia y
    el chequeo de columnas se planta — con razon, porque no sabe que son
    fantasma. Pero plantarse ahi es plantarse por nada: **ningun modulo puede
    leer una columna que no tiene nombre**, todos piden por `Nombre del Plan`,
    `Minutos Incluidos` y demas.

    Tres condiciones, y las tres hacen falta:
      - sin encabezado — si tiene nombre, algo puede pedirla;
      - sin un solo dato en todo el archivo — si trae algo, se pierde;
      - al FINAL — una columna fantasma EN MEDIO corre a todas las de su
        derecha, y eso si cambia la forma de la hoja.

    Lo que se recorta se imprime. Un recorte silencioso convertiria este
    guardia en un interruptor.
    """
    n = len(cab)
    while n > 0 and cab[n - 1] == '' and (n - 1) in vacias:
        n -= 1
    return cab[:n], len(cab) - n


def autoprueba_recorte():
    """Lo que el recorte NO debe tragarse. Sin esto es un interruptor.

    Un relajamiento solo esta probado por los casos que tiene que seguir
    bloqueando, no por el que vino a permitir.
    """
    CASOS = [
        # (rotulo, cabecera, indices sin dato, cuantas debe recortar)
        (u'el caso real: 8 fantasma al final',
         ['CID', 'Monto'] + [''] * 8, set(range(2, 10)), 8),
        (u'una sin nombre pero CON dato NO se recorta',
         ['CID', 'Monto', ''], {1}, 0),
        (u'una sin nombre EN MEDIO no se recorta (correria las de su derecha)',
         ['CID', '', 'Monto'], {1}, 0),
        (u'una columna CON nombre y vacia tampoco: algo puede pedirla',
         ['CID', 'Monto', 'Sesiones'], {2}, 0),
        (u'mezcla: recorta solo la cola, no la de en medio',
         ['CID', '', 'Monto', '', ''], {1, 3, 4}, 2),
        (u'una hoja sin columnas no revienta', [], set(), 0),
    ]
    fallos = 0
    print(u'  AUTOPRUEBA DEL RECORTE — lo que debe seguir bloqueando:')
    for rotulo, cab, vacias, esperado in CASOS:
        _, quitadas = recorta_cola_vacia(list(cab), vacias)
        ok = quitadas == esperado
        fallos += 0 if ok else 1
        print(u'    %s %s  (recorta %d, se esperaba %d)'
              % (u'ok  ' if ok else u'***', rotulo, quitadas, esperado))
    # Y la prueba que de verdad importa: que un cambio REAL de columnas siga
    # siendo distinto despues de recortar las dos cabeceras.
    a, _ = recorta_cola_vacia(['CID', 'Monto del plan', ''], {2})
    b, _ = recorta_cola_vacia(['CID', 'Monto', ''], {2})
    ok = a != b
    fallos += 0 if ok else 1
    print(u'    %s un nombre de columna que cambia SIGUE siendo distinto tras recortar'
          % (u'ok  ' if ok else u'***'))
    print(u'  %s' % (u'autoprueba en verde.' if not fallos
                     else u'*** %d caso(s) fallan: el recorte no sirve.' % fallos))
    return 1 if fallos else 0


def de_git(rev):
    r = subprocess.run(['git', 'show', '%s:%s' % (rev, REL)], cwd=RAIZ,
                       capture_output=True, timeout=180)
    if r.returncode != 0:
        return None, None, None
    return lee(io.BytesIO(r.stdout))


def clave(f):
    return (str(f.get('CID') or '').strip(), mes_de(f.get('Fecha de corte')))


def main():
    if '--autoprueba-recorte' in sys.argv:
        return autoprueba_recorte()
    rev = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else 'HEAD'
    cabN, nuevo, vaciasN = lee(os.path.join(RAIZ, REL))
    cabV, viejo, vaciasV = de_git(rev)
    if viejo is None:
        print('  no se pudo leer %s en %s.' % (REL, rev))
        return 0

    # CONTROL NEGATIVO. Un chequeo que solo se ha visto en verde no esta
    # probado: se le vacia a mano una columna que HOY viene llena en el ultimo
    # mes y tiene que bloquear. Si sale exit 0 con esto, el chequeo no sirve.
    if '--prueba-colapso' in sys.argv:
        COL, MES = 'Sesiones', max(mes_de(f.get('Fecha de corte')) for f in nuevo)
        tocadas = 0
        for f in nuevo:
            if mes_de(f.get('Fecha de corte')) == MES:
                f[COL] = None
                tocadas += 1
        print('  [prueba] vaciadas %d filas de «%s» en %s — DEBE bloquear.'
              % (tocadas, COL, MES))

    print('=' * 76)
    print('  INFORME DE CORTES — %s  ->  archivo nuevo' % rev)
    print('=' * 76)
    print()
    print('  filas: %s  ->  %s   (%+d)' % (format(len(viejo), ','), format(len(nuevo), ','),
                                           len(nuevo) - len(viejo)))
    problemas = 0

    # Las columnas fantasma de Excel se recortan ANTES de comparar, y se dice.
    cabV, fueraV = recorta_cola_vacia(cabV, vaciasV)
    cabN, fueraN = recorta_cola_vacia(cabN, vaciasN)
    if fueraV or fueraN:
        print('  (al final de la hoja habia columnas sin encabezado y sin un solo dato:')
        print('   %d en %s y %d en el archivo nuevo. No se comparan porque ningun'
              % (fueraV, rev, fueraN))
        print('   modulo puede pedir una columna que no tiene nombre.)')

    if cabV != cabN:
        problemas += 1
        print('  *** LAS COLUMNAS CAMBIARON. Los modulos leen por nombre: se planta aqui.')
        for i in range(max(len(cabV), len(cabN))):
            a = cabV[i] if i < len(cabV) else '(falta)'
            b = cabN[i] if i < len(cabN) else '(falta)'
            if a != b:
                print('      col %d: «%s» -> «%s»' % (i, a, b))
        return 1
    print('  columnas: las mismas %d' % len(cabN))

    # ── 1. Nada debe desaparecer ──────────────────────────────────────
    kv = Counter(clave(f) for f in viejo)
    kn = Counter(clave(f) for f in nuevo)
    bajas = [k for k in kv if k not in kn]
    altas = [k for k in kn if k not in kv]
    print('  claves CID+mes: %s -> %s   (%d nuevas, %d DESAPARECIDAS)'
          % (format(len(kv), ','), format(len(kn), ','), len(altas), len(bajas)))
    if bajas:
        problemas += 1
        print()
        print('  *** %d CORTES DESAPARECIERON. El informe deberia ser acumulativo.' % len(bajas))
        for k in bajas[:10]:
            print('      CID %-9s %s' % k)
        if len(bajas) > 10:
            print('      ... y %d mas' % (len(bajas) - 10))

    # ── 2. Que periodo se agrego ──────────────────────────────────────
    mv = Counter(mes_de(f.get('Fecha de corte')) for f in viejo)
    mn = Counter(mes_de(f.get('Fecha de corte')) for f in nuevo)
    print()
    print('  POR MES DE CORTE')
    print('    %-9s %9s %9s %9s' % ('MES', 'ANTES', 'AHORA', 'CAMBIO'))
    for m in sorted(set(mv) | set(mn)):
        a, b = mv.get(m, 0), mn.get(m, 0)
        print('    %-9s %9s %9s %9s'
              % (m, format(a, ','), format(b, ','), ('%+d' % (b - a)) if b != a else '='))

    # ── 3. Que una columna no deje de capturarse ──────────────────────
    #
    # `carga-semanal.py` vigila que la columna EXISTA; esto vigila que venga
    # LLENA, que es otro fallo y mas callado: la columna sigue en su sitio, el
    # diff estructural pasa, y la pantalla publica el hueco COMO SI FUERA UN
    # VALOR. Ya paso con «Clasificacion»: completa hasta marzo 2026, 17 huecos
    # en junio, 1,792 de 2,027 en agosto, vacia al 100% desde septiembre — y el
    # Resumen pintaba el cubo vacio como un segmento «—» con los 2,195 cortes
    # del mes y sus $2.6M dentro.
    #
    # Como el chequeo de consumo de abajo, solo FALLA por lo que ESTA carga
    # introduce: un colapso que ya venia se informa y no tumba el despliegue,
    # porque un guion que grita lo mismo cada semana deja de leerse.
    LLENA, HUECO = 0.90, 0.50

    def llenado(filas):
        """{columna: {mes: [llenas, total]}}  — un hueco es None o cadena vacia."""
        d = defaultdict(lambda: defaultdict(lambda: [0, 0]))
        for f in filas:
            m = mes_de(f.get('Fecha de corte'))
            for c in cabN:
                par = d[c][m]
                par[1] += 1
                v = f.get(c)
                if v is not None and str(v).strip() != '':
                    par[0] += 1
        return d

    lv, ln = llenado(viejo), llenado(nuevo)

    def tasa(d, c, m):
        p = d.get(c, {}).get(m)
        return (float(p[0]) / p[1]) if p and p[1] else None

    # UN COLAPSO MIRA HACIA ATRAS, NO AL TECHO. La primera version de esto
    # marcaba vacia toda columna que llegara al 90% en CUALQUIER mes, y asi
    # acusaba a siete columnas —Contactos, Cuenta, Sesiones...— que estaban
    # vacias hasta junio y se capturan al 100% desde julio. Eso no es una
    # columna que se apaga: es una que ENCIENDE, y se informa en una linea.
    nuevos_vacios, viejos_vacios, altas_col = [], [], []
    for c in cabN:
        meses = sorted(ln.get(c, {}))
        for i, m in enumerate(meses):
            t = tasa(ln, c, m)
            if t is None:
                continue
            previas = [x for x in (tasa(ln, c, p) for p in meses[:i]) if x is not None]
            if t < HUECO and previas and max(previas) >= LLENA:
                antes = tasa(lv, c, m)
                destino = (viejos_vacios if (antes is not None and antes < HUECO)
                           else nuevos_vacios)
                destino.append((c, m, t, antes))
            elif t >= LLENA and previas and max(previas) < HUECO:
                altas_col.append((c, m))

    print()
    print('  COLUMNAS QUE DEJAN DE CAPTURARSE — la columna esta, el dato no')

    def pinta_col(casos):
        for c, m, t, antes in sorted(casos):
            llenas, total = ln[c][m]
            print('      %-24s %s  %5s de %-6s llenas (%3.0f%%)%s'
                  % (c[:24], m, format(llenas, ','), format(total, ','), 100 * t,
                     '' if antes is None else '   antes era %.0f%%' % (100 * antes)))

    afectadas = sorted({c for c, _, _, _ in nuevos_vacios + viejos_vacios})
    if nuevos_vacios:
        problemas += 1
        print('    *** NUEVOS con esta carga: %d mes(es) en %d columna(s)'
              % (len(nuevos_vacios), len({c for c, _, _, _ in nuevos_vacios})))
        pinta_col(nuevos_vacios)
        print('    Eso NO se arregla en el tablero: la hoja de origen dejo de')
        print('    capturarlo. Lo que si toca aqui es que la pantalla lo diga con')
        print('    palabras —«sin clasificar»— y no pinte el hueco como un valor.')
    else:
        print('    nuevas con esta carga: ninguna.')
    if viejos_vacios:
        print('    (ya venian vacias antes de esta carga — no bloquean)')
        pinta_col(viejos_vacios)
    for c in afectadas:
        serie = ' '.join('%s:%.0f%%' % (m, 100 * tasa(ln, c, m))
                         for m in sorted(ln[c]) if tasa(ln, c, m) is not None)
        print('      historia de «%s»:' % c)
        print('        %s' % serie)
    if altas_col:
        por_col = defaultdict(list)
        for c, m in altas_col:
            por_col[c].append(m)
        print('    (al contrario: %d columna(s) EMPIEZAN a capturarse — no es un fallo)'
              % len(por_col))
        for c in sorted(por_col):
            print('      %-24s desde %s' % (c[:24], min(por_col[c])))

    # ── 4. Planes nuevos ──────────────────────────────────────────────
    pv = {str(f.get('Nombre del Plan') or '').strip() for f in viejo}
    pn = Counter(str(f.get('Nombre del Plan') or '').strip() for f in nuevo)
    planes_nuevos = sorted(set(pn) - pv)
    print()
    print('  PLANES: %d distintos -> %d   (%d nuevos)' % (len(pv), len(pn), len(planes_nuevos)))
    for p in planes_nuevos:
        b, ext, origen = base_minutos(p, 0)
        print('    NUEVO  %-52s %d corte(s)' % (p[:52], pn[p]))
        print('           base por nombre: %s (%s)' % (b if b is not None else 'sin medicion', origen))

    # ── 5. EL CHEQUEO QUE IMPORTA: consumo sin base contra la cual medir ──
    #
    # Se calcula sobre AMBOS archivos y solo FALLA por lo que esta carga
    # introduce. Un caso preexistente se informa, pero no tumba el despliegue:
    # si cada semana gritara por los mismos dos cortes de diciembre, en dos
    # semanas nadie leeria la salida — y el dia que apareciera uno de verdad
    # nuevo, tampoco.
    def sin_base_de(filas):
        fuera, origenes = {}, Counter()
        for f in filas:
            plan = str(f.get('Nombre del Plan') or '').strip()
            incl = num(f.get('Minutos Incluidos'))
            cons = num(f.get('Minutos Consumidos'))
            b, ext, origen = base_minutos(plan, incl)
            origenes[origen] += 1
            if b is None and cons > 0:
                fuera[clave(f)] = (plan, incl, cons)
        return fuera, origenes

    fuera_n, por_origen = sin_base_de(nuevo)
    fuera_v, _ = sin_base_de(viejo)
    nuevos_fuera = {k: v for k, v in fuera_n.items() if k not in fuera_v}
    viejos_fuera = {k: v for k, v in fuera_n.items() if k in fuera_v}

    print()
    print('  CONSUMO SIN BASE — cortes que gastan minutos y no se pueden medir')
    print('    origen de la base: %s' % dict(por_origen))

    def pinta(titulo, casos):
        agrupado = defaultdict(list)
        for (cid, mes), (plan, incl, cons) in casos.items():
            agrupado[plan].append((cid, mes, incl, cons))
        print('    %s: %d corte(s) en %d plan(es)' % (titulo, len(casos), len(agrupado)))
        for plan, filas in sorted(agrupado.items(), key=lambda x: -len(x[1]))[:8]:
            ej = sorted(filas)[0]
            print('      %-42s %4d corte(s)  ej: CID %s %s, incl %g, cons %g'
                  % (plan[:42], len(filas), ej[0], ej[1], ej[2], ej[3]))

    if nuevos_fuera:
        problemas += 1
        pinta('*** NUEVOS con esta carga', nuevos_fuera)
        print('    Eso se pinta como 0%% de consumo, que se lee como cliente que dejo de')
        print('    usar el servicio. Revisar RX_SIN_VOZ / BOLSA_MINIMA en plan-minutos.ts.')
    else:
        print('    nuevos con esta carga: ninguno.')
    if viejos_fuera:
        print('    (preexistentes, ya estaban antes de esta carga — no bloquean)')
        pinta('    conocidos', viejos_fuera)

    # ── 5. El % del archivo sigue siendo basura ───────────────────────
    absurdos = 0
    for f in nuevo:
        p = num(f.get('% Consumo'))
        if p > 1000:
            absurdos += 1
    print()
    print('  «%% Consumo» del archivo: %d corte(s) por encima de 1,000%%.' % absurdos)
    print('    Sigue siendo inservible, como se documento. El modulo lo recalcula.')

    # ── Cierre ────────────────────────────────────────────────────────
    print()
    if len(altas) - len(bajas) != len(kn) - len(kv):
        print('  *** el reparto de claves no cuadra.')
        problemas += 1
    else:
        print('  CUADRA: %d altas - %d bajas = %+d claves.'
              % (len(altas), len(bajas), len(kn) - len(kv)))
    if problemas:
        print()
        print('  *** %d problema(s). NO desplegar sin resolverlos.' % problemas)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
