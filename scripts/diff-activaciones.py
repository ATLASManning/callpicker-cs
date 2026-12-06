# -*- coding: utf-8 -*-
"""El .xlsx de Activaciones nuevo contra el que está en uso, antes de copiarlo.

   POR QUE EXISTE
   --------------
   `data/activaciones.xlsx` NO tiene generador: el archivo ES el dato, y
   actualizarlo es copiarlo encima. Eso quiere decir que un cambio de
   estructura en el origen rompe la pantalla **en silencio** — el módulo busca
   la hoja por nombre y las columnas por encabezado, así que un renombre deja
   la pantalla vacía sin un solo error.

   Las cuatro comprobaciones son las que pide la carga semanal:
     1. La hoja se sigue llamando igual.
     2. Las columnas, mismo nombre y mismo orden.
     3. Diff por `ID`: cuántos entran, cuántos salen, cuáles cambian.
     4. Que la calidad del dato NO empeore — y por eso se miden las anomalías
        en LOS DOS archivos, no sólo en el nuevo. Un número de anomalías sin
        su comparación no dice si vamos mejor o peor.

   Y una quinta que no es de estructura sino de alcance: cuántas filas pintaría
   de verdad el módulo con sus filtros (`ID` y `Cliente` no vacíos, `Año >=
   2020`), y cuántas son `demo`. Un demo no es una activación.

   USO
   ---
       python scripts/diff-activaciones.py
       python scripts/diff-activaciones.py "D:\\Archivos\\otro.xlsx"
"""
import io
import os
import sys
import datetime
import re
import unicodedata

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', line_buffering=True)


def norm(s):
    """Nombre de cliente comparable: sin acentos, sin espacios, minúsculas.

       Hace falta para no confundir dos cosas muy distintas. «Ambulancias
       Soporte Médico» y «AMBULANCIAS SOPORTE MEDICO» son el MISMO cliente
       escrito dos veces —quitar uno es dedupicar—; «promex» y
       «MULTIPOLIMEROS» son dos clientes que comparten ID por un dedazo, y
       quitar uno es perder una activación. Comparar en minúsculas a secas no
       distingue el primer caso del segundo.
    """
    s = unicodedata.normalize('NFD', str(s or ''))
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return ''.join(c for c in s.lower() if c.isalnum())


def plata(f):
    try:
        return float(f.get('1er Pago'))
    except (TypeError, ValueError):
        return 0.0

try:
    from openpyxl import load_workbook
except ImportError:
    print(u'  falta openpyxl: pip install openpyxl')
    sys.exit(1)

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NUEVO = sys.argv[1] if len(sys.argv) > 1 else r'D:\Archivos\Tablero de Activaciones 2.0.xlsx'
# El segundo argumento sirve para REHACER la medicion cuando ya se copio el
# archivo encima: se saca el anterior de git (`git show HEAD~1:data/...`) y se
# pasa aqui. Sin esto, un diff posterior a la copia compara el archivo consigo
# mismo y sale «0 cambios», que se lee como que el corte no traia nada.
EN_USO = sys.argv[2] if len(sys.argv) > 2 else os.path.join(RAIZ, 'data', 'activaciones.xlsx')
HOJA = 'Hoja1'          # el módulo la busca por NOMBRE
ANIO_MINIMO = 2020      # el filtro de `app/activaciones/page.tsx`

fallos = []


def exige(ok, que, detalle=''):
    print(u'  %s  %s%s' % (u'ok  ' if ok else u'FALLA', que,
                           (u'   — ' + detalle) if detalle else u''))
    if not ok:
        fallos.append(que)


def desempata(cab):
    u"""Encabezados únicos, como los desempata SheetJS: `X`, `X_1`, `X_2`…

       LA HOJA TIENE DOS COLUMNAS LLAMADAS IGUAL, Y NO SON LO MISMO.
       Medido el 6 dic 2026: «Apertura Ticket» está en la posición 6 con la
       FECHA (`2026-11-26`) y otra vez en la 13 con el NOMBRE DEL MES
       («November»); «Cierre Ticket» igual, fecha en la 26 y mes en la 27. Son
       2,853 y 2,775 filas en las que las dos difieren.

       Construir el dict con `{nombre: valor}` se queda con la ÚLTIMA, o sea
       con el mes, y tira la fecha. Y `/api/activaciones/detalle` lee justo esas
       dos columnas — pero por SheetJS, que renombra la segunda a
       `Apertura Ticket_1`, así que el módulo recibe la FECHA. O sea que el
       comparador y la pantalla no estaban mirando la misma celda: el diff
       reportaba los cambios del mes y los de la fecha no existían para él.

       Un espejo tecleado a mano deja de ser espejo; aquí era peor, porque no
       fallaba: contestaba de menos. Ver [[feedback-verificar-antes-asegurar]].
    """
    vistos, out = {}, []
    for c in cab:
        if c in vistos:
            vistos[c] += 1
            out.append(u'%s_%d' % (c, vistos[c]))
        else:
            vistos[c] = 0
            out.append(c)
    return out


def lee(ruta):
    """(encabezados, filas como dicts). `data_only` para traer el VALOR de las
       fórmulas y no su texto; sin eso una columna calculada llega como
       '=A1+B1' y el filtro la descarta sin decir por qué."""
    wb = load_workbook(ruta, data_only=True, read_only=True)
    if HOJA not in wb.sheetnames:
        return None, None, wb.sheetnames
    ws = wb[HOJA]
    it = ws.iter_rows(values_only=True)
    crudo = [str(c).strip() if c is not None else '' for c in next(it)]
    cab = desempata(crudo)
    filas = []
    for r in it:
        if all(v is None or str(v).strip() == '' for v in r):
            continue
        filas.append({cab[i]: r[i] for i in range(min(len(cab), len(r)))})
    wb.close()
    return cab, filas, wb.sheetnames


print(u'  EN USO  %s' % EN_USO)
print(u'  NUEVO   %s\n' % NUEVO)
for p in (EN_USO, NUEVO):
    if not os.path.exists(p):
        print(u'  no existe: %s' % p)
        sys.exit(1)

cab_v, filas_v, hojas_v = lee(EN_USO)
cab_n, filas_n, hojas_n = lee(NUEVO)

# ── 1 · la hoja ──────────────────────────────────────────────────────────
exige(cab_n is not None, u'el archivo nuevo tiene la hoja «%s»' % HOJA,
      u'' if cab_n is not None else u'trae %s' % hojas_n)
if cab_n is None:
    sys.exit(1)
exige(cab_v is not None, u'el archivo en uso tiene la hoja «%s»' % HOJA)
if cab_v is None:
    sys.exit(1)

# ── 2 · las columnas ─────────────────────────────────────────────────────
print()
exige(cab_v == cab_n, u'las columnas son las mismas y en el mismo orden',
      u'%d en uso · %d nuevas' % (len(cab_v), len(cab_n)))
if cab_v != cab_n:
    faltan = [c for c in cab_v if c not in cab_n]
    sobran = [c for c in cab_n if c not in cab_v]
    if faltan:
        print(u'        DESAPARECEN: %s' % ', '.join(faltan))
    if sobran:
        print(u'        APARECEN:    %s' % ', '.join(sobran))
    movidas = [(i, a, b) for i, (a, b) in enumerate(zip(cab_v, cab_n)) if a != b]
    for i, a, b in movidas[:8]:
        print(u'        posicion %2d: «%s» -> «%s»' % (i, a, b))

print(u'\n  filas: %d en uso · %d nuevas  (%+d)'
      % (len(filas_v), len(filas_n), len(filas_n) - len(filas_v)))


# ── 3 · el diff por ID ───────────────────────────────────────────────────
def clave(f):
    v = f.get('ID')
    return '' if v is None else str(v).strip()


idx_v = {}
idx_n = {}
for f in filas_v:
    k = clave(f)
    if k:
        idx_v.setdefault(k, []).append(f)
for f in filas_n:
    k = clave(f)
    if k:
        idx_n.setdefault(k, []).append(f)

nuevos = sorted(set(idx_n) - set(idx_v))
idos = sorted(set(idx_v) - set(idx_n))
print(u'\n  ── DIFF POR ID ───────────────────────────────────────────────')
print(u'      %d IDs nuevos · %d que desaparecen' % (len(nuevos), len(idos)))
for k in nuevos[:12]:
    f = idx_n[k][0]
    print(u'        + %-10s %-30s %s' % (k, str(f.get('Cliente') or '')[:30],
                                         f.get('Mes 1er Pago') or ''))
if len(nuevos) > 12:
    print(u'        + … y %d más' % (len(nuevos) - 12))
for k in idos:
    f = idx_v[k][0]
    print(u'        - %-10s %-30s' % (k, str(f.get('Cliente') or '')[:30]))

# ── UN ID NUEVO NO ES NECESARIAMENTE NEGOCIO ────────────────────────────
#
# El corte del 9 oct 2026 trajo 29 IDs nuevos con sólo +6 filas netas, y leer
# eso como «29 activaciones» habría sido falso: 5 eran clientes que YA estaban
# y cambiaron de número —3 de ellos porque compartían ID con otro—. La
# diferencia entre negocio y limpieza no se ve en el conteo.
norms_v = {}
for f in filas_v:
    norms_v.setdefault(norm(f.get('Cliente')), []).append(clave(f))

# QUE EL NOMBRE YA ESTUVIERA NO BASTA PARA LLAMARLO RENUMERACION. Renumerar es
# que el ID VIEJO DESAPAREZCA y el nuevo ocupe su lugar; si el viejo sigue en el
# archivo, lo que hay es un SEGUNDO registro del mismo cliente — y si ese
# registro es `pagada` con importe, es NEGOCIO, no limpieza.
# Lo probo el corte del 31 oct: «Colibri Turquesa» entro como 190410, pagada,
# $1,029 de octubre, mientras su 189895 —un demo de septiembre— seguia en el
# archivo. Esto lo archivaba como arreglo de numeracion y se comia la
# conversion de un demo en cliente que paga, que es justo lo que SAC quiere
# ver. El error del 9 oct era inflar el mes; este es deflactarlo.
#
# Y NI SIQUIERA ESO BASTA SI EL «ID NUEVO» NO ES UN NUMERO. El corte del 13 nov
# 2026 trajo la fila de IT SOLUCIONES OAXACA con «Cuenta demo, suspendida.» en
# la celda del ID: desde aqui se veia igual que una renumeracion —aparece una
# clave nueva, desaparece la vieja, mismo cliente— y se archivaba como limpieza.
# No lo es: el CID 190521 se PERDIO. Va a su propia categoria.
renum, segundo, negocio, rotos = [], [], [], []
for kk in nuevos:
    f = idx_n[kk][0]
    previos = norms_v.get(norm(f.get('Cliente')), [])
    vivos = [p for p in previos if p in idx_n]      # el ID viejo sigue en el archivo
    if not str(kk).isdigit():
        rotos.append((kk, f, [p for p in previos if p not in idx_n]))
    elif not previos:
        negocio.append((kk, f, previos))
    elif len(vivos) < len(previos):
        renum.append((kk, f, [p for p in previos if p not in idx_n]))
    else:
        segundo.append((kk, f, vivos))

print(u'\n      de los %d IDs nuevos:' % len(nuevos))
if rotos:
    print(u'        %d NO SON UN ID — alguien escribio texto sobre el CID' % len(rotos))
    for kk, f, previos in rotos:
        print(u'          «%s»' % str(kk)[:44])
        print(u'            %-28s  el CID que se perdio: %s'
              % (str(f.get('Cliente') or '')[:28],
                 ', '.join(previos[:3]) if previos else u'no se sabe'))
        print(u'            NO es una renumeracion: no hay numero nuevo que ocupe')
        print(u'            el lugar del viejo. Hay que devolverlo en la hoja.')
print(u'        %d son renumeraciones — el ID viejo YA NO esta (limpieza)' % len(renum))
for kk, f, previos in renum:
    print(u'          %-10s %-28s antes %s'
          % (kk, str(f.get('Cliente') or '')[:28], ', '.join(previos[:3])))


def pinta_plata(titulo, grupo, cola=u''):
    ndemo = [x for x in grupo if str(x[1].get('Tipo') or '').strip().lower() != 'demo']
    print(u'        %d %s — %d de ellos no-demo, $%s de 1er pago%s'
          % (len(grupo), titulo, len(ndemo),
             format(int(sum(plata(f) for _, f, _ in ndemo)), ',d'), cola))
    for kk, f, extra in ndemo:
        print(u'          %-10s %-28s %-9s $%-8s %-9s %s'
              % (kk, str(f.get('Cliente') or '')[:28], str(f.get('Tipo') or ''),
                 format(int(plata(f)), ',d'), f.get('Mes 1er Pago') or 'sin mes',
                 (u'ya tenia ' + ', '.join(extra[:2])) if extra else u''))
    return ndemo


nd_neg = pinta_plata(u'son clientes nuevos', negocio)
nd_seg = pinta_plata(u'son OTRO registro de un cliente que ya estaba', segundo,
                     u' — el ID viejo sigue ahi')
if nd_seg:
    print(u'        Esos cuentan como activacion igual que los nuevos: el cliente')
    print(u'        ya existia, el cobro no. En total el corte trae %d activacion(es)'
          % (len(nd_neg) + len(nd_seg)))
    print(u'        no-demo por $%s.'
          % format(int(sum(plata(f) for _, f, _ in nd_neg + nd_seg)), ',d'))

# UN ID QUE DESAPARECE TAMPOCO ES NEUTRO. Puede ser un dedazo corregido —ya
# pasó con `189867]`, con un corchete pegado— o un registro perdido.
if idos:
    print(u'\n      ¿alguno de los idos sobrevive con otro ID?')
    norms_n = {}
    for f in filas_n:
        norms_n.setdefault(norm(f.get('Cliente')), []).append(clave(f))
    for k in idos:
        f = idx_v[k][0]
        gemelos = norms_n.get(norm(f.get('Cliente')), [])
        print(u'        %-10s %-26s %-9s $%-8s -> %s'
              % (k, str(f.get('Cliente') or '')[:26], str(f.get('Tipo') or ''),
                 format(int(plata(f)), ',d'),
                 ', '.join(gemelos) if gemelos else u'NO reaparece'))

# ── LOS DUPLICADOS RESUELTOS, UNO POR UNO ───────────────────────────────
#
# Que `ids_dup` baje a 0 se lee como una buena noticia, y a veces lo es. Pero
# un par puede ser el mismo cliente dos veces (quitar uno dedupica) o DOS
# clientes compartiendo ID (quitar uno borra una activación). El conteo no las
# distingue; el nombre normalizado, sí.
dup_v = sorted(kk for kk, lst in idx_v.items() if len(lst) > 1)
if dup_v:
    print(u'\n  ── LOS %d IDs DUPLICADOS DEL ARCHIVO EN USO ───────────────' % len(dup_v))
    mismos, distintos = [], []
    for kk in dup_v:
        a, b = idx_v[kk][0], idx_v[kk][1]
        (mismos if norm(a.get('Cliente')) == norm(b.get('Cliente'))
         else distintos).append((kk, a, b))
    print(u'      %d son el MISMO cliente escrito distinto; %d son dos clientes'
          % (len(mismos), len(distintos)))

    pierde_pago = []
    for kk, a, b in mismos:
        viejo = max(plata(a), plata(b))
        nuevo = max((plata(x) for x in idx_n.get(kk, [])), default=0.0)
        if nuevo < viejo - 0.5:
            pierde_pago.append((kk, str(a.get('Cliente') or ''), viejo, nuevo))
    exige(not pierde_pago, u'ningún duplicado del mismo cliente pierde su primer pago',
          u'' if not pierde_pago
          else u', '.join('%s $%d->$%d' % (x[0], x[2], x[3]) for x in pierde_pago))

    huerfanas = []
    for kk, a, b in distintos:
        for f in (a, b):
            if norm(f.get('Cliente')) not in {norm(x.get('Cliente')) for x in filas_n}:
                huerfanas.append((kk, f))
    if huerfanas:
        nd = [(kk, f) for kk, f in huerfanas
              if str(f.get('Tipo') or '').strip().lower() != 'demo']
        print(u'\n      %d cliente(s) de esos pares DESAPARECEN, %d no-demo:'
              % (len(huerfanas), len(nd)))
        for kk, f in huerfanas:
            # ¿El superviviente trae el MISMO importe y el mismo mes? Si sí, era
            # la misma activación con dos nombres y no se perdió nada.
            sup = idx_n.get(kk, [])
            igual = any(abs(plata(x) - plata(f)) < 0.5
                        and str(x.get('Mes 1er Pago') or '') == str(f.get('Mes 1er Pago') or '')
                        for x in sup)
            print(u'        %-10s %-26s %-11s $%-8s %-9s  %s'
                  % (kk, str(f.get('Cliente') or '')[:26], str(f.get('Tipo') or ''),
                     format(int(plata(f)), ',d'), f.get('Mes 1er Pago') or 'sin mes',
                     u'el que queda trae el mismo importe y mes: era la misma'
                     if igual else u'*** REVISAR: importe o mes distintos'))

# Los que cambian de contenido, campo por campo.
cambios = []
for k in sorted(set(idx_v) & set(idx_n)):
    a, b = idx_v[k][0], idx_n[k][0]
    difs = [c for c in cab_n
            if str(a.get(c) if a.get(c) is not None else '')
            != str(b.get(c) if b.get(c) is not None else '')]
    if difs:
        cambios.append((k, str(b.get('Cliente') or '')[:26], difs))
print(u'\n      %d ID(s) con algún campo distinto' % len(cambios))
porCampo = {}
for _, _, difs in cambios:
    for c in difs:
        porCampo[c] = porCampo.get(c, 0) + 1
for c, n in sorted(porCampo.items(), key=lambda kv: -kv[1])[:10]:
    print(u'        %-28s %4d' % (c[:28], n))


# ── UN RELOJ NO ES UNA EDICIÓN ──────────────────────────────────────────────
#
# El corte del 6 dic 2026 trajo 84 IDs «con algún campo distinto» y CERO
# activaciones nuevas. 84 de esos cambios eran «Días Transcurridos», que la
# hoja calcula contra la fecha de hoy: para un registro abierto, ese número
# sube solo cada día que pasa. No es nadie corrigiendo nada.
#
# Importa porque este bloque listaba SEIS IDs y punto, elegidos por orden de
# clave. Con 84 filas de reloj delante, los 7 cambios de «Vendedor» y los 7 de
# «Estatus» —que sí son alguien arreglando la hoja, y es justo lo que hay que
# revisar y lo que va en el aviso a dirección— no aparecían en pantalla.
#
# El reloj no se reconoce por el NOMBRE de la columna: se MIDE. Una columna se
# comporta como reloj si todos sus cambios son numéricos y el salto es EL MISMO
# en todos y hacia arriba — los días que pasaron entre los dos archivos. El día
# que una de esas celdas se edite a mano, el salto deja de ser único y la
# columna vuelve sola a la lista de ediciones. Nada queda fuera en silencio.
def num(x):
    try:
        return float(str(x).strip())
    except (TypeError, ValueError):
        return None


porCampoPares = {}
for k, nom, difs in cambios:
    for c in difs:
        porCampoPares.setdefault(c, []).append(
            (k, nom, idx_v[k][0].get(c), idx_n[k][0].get(c)))

# Se mide el salto de CADA fila, no «todas iguales o nada». Un contador puede
# llevar 83 filas corriendo los mismos 7 dias y UNA tocada a mano: esa una es
# justo la que hay que ver, y la regla todo-o-nada la enterraba junto con las
# otras 83. Asi que el salto dominante se declara reloj y las excepciones se
# quedan en la lista de ediciones, nombradas.
relojes, ediciones = {}, {}
for c, pares in porCampoPares.items():
    saltos = {}
    for p in pares:
        na, nb = num(p[2]), num(p[3])
        saltos.setdefault((nb - na) if (na is not None and nb is not None)
                          else None, []).append(p)
    dom = max(saltos, key=lambda k: len(saltos[k]))
    # Reloj: el salto dominante es un numero positivo y se lleva la mayoria.
    if dom is not None and dom > 0 and len(saltos[dom]) > len(pares) / 2.0:
        relojes[c] = (dom, saltos[dom])
        resto = [p for k, v in saltos.items() if k != dom for p in v]
        if resto:
            ediciones[c + u' (fuera del contador)'] = resto
    else:
        ediciones[c] = pares

if relojes:
    print()
    for c, (d, pares) in sorted(relojes.items(), key=lambda kv: -len(kv[1][1])):
        print(u'      CONTADOR · «%s» subió %+d en %d fila(s): es el reloj de '
              u'la hoja corriendo, no una edición.' % (c, int(d), len(pares)))

if ediciones:
    tot = sum(len(v) for v in ediciones.values())
    print()
    print(u'      EDICIONES DE VERDAD · %d cambio(s) en %d columna(s). Esto es '
          u'alguien tocando la hoja, y es lo que hay que revisar:'
          % (tot, len(ediciones)))
    for c, pares in sorted(ediciones.items(), key=lambda kv: -len(kv[1])):
        print(u'        %s  (%d)' % (c, len(pares)))
        for k, nom, a, b in pares[:8]:
            def vis(x):
                s = u'(vacío)' if x is None or str(x).strip() == '' else str(x)
                return s[:30]
            print(u'            %-10s %-26s %-30s → %s'
                  % (k, nom[:26], vis(a), vis(b)))
        if len(pares) > 8:
            print(u'            ... y %d más en esta columna' % (len(pares) - 8))


# ── 4 · la calidad, en LOS DOS ───────────────────────────────────────────
def anomalias(filas, cab):
    a = {}
    a['filas'] = len(filas)
    a['anio_1899'] = sum(1 for f in filas if str(f.get('Año') or '').strip() == '1899')
    a['sin_id'] = sum(1 for f in filas if not clave(f))
    # UN ID QUE NO ES UN NUMERO NO ES UN ID.
    #
    # El corte del 13 nov 2026 trajo una fila cuya celda de ID decia «Cuenta
    # demo, suspendida.»: alguien escribio una nota encima del CID y el 190521
    # desaparecio como identificador. Y esto se le colaba a TODO el guion:
    # `sin_id` no lo ve —la celda no esta vacia—, el filtro del modulo tampoco,
    # asi que la fila se pinta con una frase por ID; y el diff lo leia como un
    # ID nuevo mas el viejo desaparecido, que es justo la forma de una
    # renumeracion. La fila quedaba archivada como limpieza.
    #
    # Se mide aparte porque el remedio es distinto: no es dedupicar ni
    # completar, es DEVOLVER EL CID, y sin el esa cuenta no cruza con ninguna
    # otra fuente. [[dids-fuente]]
    a['id_no_numerico'] = sum(1 for f in filas
                              if clave(f) and not clave(f).isdigit())
    a['sin_cliente'] = sum(1 for f in filas
                           if not str(f.get('Cliente') or '').strip())
    ids = [clave(f) for f in filas if clave(f)]
    a['ids_dup'] = len(ids) - len(set(ids))
    a['nombre_sucio'] = sum(
        1 for f in filas
        if str(f.get('Cliente') or '') != str(f.get('Cliente') or '').strip())
    col = 'Fecha 1er Pago'
    if col in cab:
        a['pago_texto'] = sum(1 for f in filas
                              if isinstance(f.get(col), str) and f.get(col).strip())
    return a


av, an = anomalias(filas_v, cab_v), anomalias(filas_n, cab_n)
print(u'\n  ── CALIDAD DEL DATO, en los DOS archivos ─────────────────────')
print(u'      %-26s %8s %8s %8s' % (u'anomalía', u'en uso', u'nuevo', u'delta'))
peor = []
for k in ('anio_1899', 'sin_id', 'id_no_numerico', 'sin_cliente', 'ids_dup',
          'nombre_sucio', 'pago_texto'):
    if k not in av and k not in an:
        continue
    x, y = av.get(k, 0), an.get(k, 0)
    d = y - x
    if d > 0:
        peor.append(u'%s (+%d)' % (k, d))
    print(u'      %-26s %8d %8d %+8d' % (k, x, y, d))
# UN DUPLICADO NO ES SIEMPRE EL MISMO DUPLICADO, y tratarlos igual convierte
# este guion en una alarma que hay que ignorar para poder trabajar.
#
#   · MISMO CLIENTE dos veces (misma fecha, mismo importe, mismo mes): es una
#     captura repetida. El modulo se queda con la fila mas completa y no se
#     pierde nada. Paso con los seis IDs del corte del 16 oct 2026.
#   · DOS CLIENTES compartiendo ID: ahi si, quedarse con uno BORRA una
#     activacion de verdad. Eso es lo que hay que parar.
#
# Se separan, y solo el segundo caso falla. El primero se dice y se sigue.
def dups_por_tipo(filas):
    porId = {}
    for f in filas:
        k = clave(f)
        if not k:
            continue
        porId.setdefault(k, []).append(f)
    mismos, distintos = [], []
    for k, fs in porId.items():
        if len(fs) < 2:
            continue
        nombres = set(norm(str(f.get('Cliente') or '')) for f in fs)
        (mismos if len(nombres) == 1 else distintos).append((k, fs))
    return mismos, distintos


dup_mismo_n, dup_distinto_n = dups_por_tipo(filas_n)
dup_mismo_v, dup_distinto_v = dups_por_tipo(filas_v)
if dup_mismo_n or dup_distinto_n:
    print()
    print(u'      de los IDs repetidos del archivo NUEVO:')
    print(u'        %d son el MISMO cliente apuntado dos veces (el modulo funde'
          % len(dup_mismo_n))
    print(u'          la fila mas completa: no se pierde nada)')
    for k, fs in dup_mismo_n[:8]:
        print(u'            %-10s %s' % (k, str(fs[0].get('Cliente') or '')[:40]))
    print(u'        %d son DOS CLIENTES compartiendo ID (quedarse con uno BORRA'
          % len(dup_distinto_n))
    print(u'          una activacion — esto si hay que resolverlo en la hoja)')
    for k, fs in dup_distinto_n[:8]:
        print(u'            %-10s %s' % (k, u' | '.join(
            str(f.get('Cliente') or '')[:28] for f in fs)))

# Un ID que no es un numero NO se resume en un contador: hay que poder ir a
# buscarlo, porque el remedio es devolver el CID y para eso hace falta saber de
# quien era la fila.
malos_n = [f for f in filas_n if clave(f) and not clave(f).isdigit()]
malos_v = set(clave(f) for f in filas_v if clave(f) and not clave(f).isdigit())
if malos_n:
    print()
    print(u'      ID(s) que NO son un numero en el archivo NUEVO:')
    for f in malos_n[:10]:
        viejo = clave(f) in malos_v
        print(u'        «%s»%s' % (str(clave(f))[:46],
                                   u'   (ya venia asi)' if viejo else u'   NUEVO'))
        print(u'          cliente %-34s tipo %-11s 1er pago %s'
              % (str(f.get('Cliente') or u'—')[:34],
                 str(f.get('Tipo') or u'—'), f.get('1er Pago')))
        print(u'          Esa fila se PINTA (ID y Cliente no estan vacios) pero')
        print(u'          su CID se perdio: no cruza con facturacion, ni con DIDs,')
        print(u'          ni con la cartera. Hay que devolver el numero en la hoja.')
        if viejo:
            # Uno que lleva semanas asi no es el mismo aviso que uno que
            # aparecio hoy: puede ser un demo que nunca llego a tener cuenta,
            # y entonces no hay numero que devolver sino una pregunta que
            # hacer. Decirlo evita pedir lo mismo todas las semanas.
            print(u'          Lleva asi desde antes de este corte: antes de pedir el')
            print(u'          numero, preguntar si esa cuenta llego a existir.')

# El conteo crudo deja de fallar por si solo: lo que falla es el caso que pierde
# dato. `peor` conserva el resto de anomalias.
peor = [p for p in peor if not p.startswith('ids_dup')]
exige(not peor, u'la calidad del dato no empeora',
      u'' if not peor else u'empeora en: ' + ', '.join(peor))
exige(len(dup_distinto_n) <= len(dup_distinto_v),
      u'ningun ID NUEVO reparte dos clientes distintos',
      u'en uso %d · nuevo %d' % (len(dup_distinto_v), len(dup_distinto_n)))


# ── 5 · lo que el módulo PINTARÍA ────────────────────────────────────────
#
# ESTA SIMULACION TIENE QUE SEGUIR AL MODULO, o deja de servir para las dos
# cosas que hace: avisar de lo que se cae, y no gritar por lo que ya no se cae.
# Desde el 17 oct 2026 `app/activaciones/page.tsx` hace DOS cosas mas antes de
# filtrar por año, y aqui se replican:
#   1. funde las filas que comparten ID, quedandose con la mas completa
#   2. si la casilla «Año» esta vacia, saca el año de `Fecha 1er Pago`
# Si el modulo cambia y esto no, el guion da verde sobre una perdida real.
def anio_de_fecha(v):
    """El año de `Fecha 1er Pago`, venga como venga. Espejo de lib/fecha-xlsx.ts."""
    if isinstance(v, datetime.datetime) or isinstance(v, datetime.date):
        return v.year
    if isinstance(v, (int, float)) and v > 0:
        try:
            return (datetime.datetime(1899, 12, 30)
                    + datetime.timedelta(days=float(v))).year
        except (ValueError, OverflowError):
            return None
    if isinstance(v, str):
        s = v.strip()
        m = re.match(r'^(\d{4})-\d{2}-\d{2}', s)
        if m:
            return int(m.group(1))
        m = re.match(r'^\d{1,2}-[A-Za-z]{3}-(\d{4})', s)
        if m:
            return int(m.group(1))
    return None


def anio_efectivo(f):
    try:
        a = int(str(f.get('Año') or '0').strip() or 0)
    except ValueError:
        a = 0
    if a:
        return a
    return anio_de_fecha(f.get('Fecha 1er Pago')) or 0


def llenos(f):
    return sum(1 for v in f.values()
               if v is not None and str(v).strip() != '')


def pintables(filas):
    # 1 · fundir por ID, la mas completa gana
    porId = {}
    for f in filas:
        k = clave(f)
        if not k:
            continue
        if not str(f.get('Cliente') or '').strip():
            continue
        if k not in porId or llenos(f) > llenos(porId[k]):
            porId[k] = f
    # 2 · año efectivo (casilla, o fecha de pago)
    return [f for f in porId.values() if anio_efectivo(f) >= ANIO_MINIMO]


pv, pn = pintables(filas_v), pintables(filas_n)
pn_por_id = {clave(f): f for f in pn}


def demos(filas):
    return [f for f in filas if str(f.get('Tipo') or '').strip().lower() == 'demo']


print(u'\n  ── LO QUE SE PINTARÍA (ID y Cliente, y Año >= %d) ────────────' % ANIO_MINIMO)
print(u'      %-26s %8s %8s' % (u'', u'en uso', u'nuevo'))
print(u'      %-26s %8d %8d' % (u'filas que pasan el filtro', len(pv), len(pn)))
print(u'      %-26s %8d %8d' % (u'de ellas, demo', len(demos(pv)), len(demos(pn))))
print(u'      %-26s %8d %8d' % (u'activaciones reales',
                                len(pv) - len(demos(pv)), len(pn) - len(demos(pn))))
descartadas = len(filas_n) - len(pn)
print(u'\n      %d fila(s) del archivo nuevo NO se pintan.' % descartadas)
if descartadas:
    print(u'      Por qué, una por una — un descarte silencioso es una')
    print(u'      activación real que nadie ve (ya pasó con GAMP, ID 189924):')
    for f in filas_n:
        if f in pn:
            continue
        por = []
        if not clave(f):
            por.append('sin ID')
        if not str(f.get('Cliente') or '').strip():
            por.append('sin Cliente')
        if anio_efectivo(f) < ANIO_MINIMO:
            por.append('sin Año y sin Fecha 1er Pago')
        elif clave(f) and f is not pn_por_id.get(clave(f)):
            por.append('ID repetido — se queda la fila mas completa')
        try:
            pass
        except ValueError:
            por.append('Año no numérico (%s)' % (f.get('Año'),))
        print(u'        %-10s %-28s %-10s %s'
              % (clave(f) or '—', str(f.get('Cliente') or '')[:28],
                 str(f.get('Tipo') or ''), ', '.join(por)))

print()
if fallos:
    print(u'  *** %d comprobación(es) fallan. NO copiar todavía.' % len(fallos))
    sys.exit(1)
print(u'  estructura y calidad en orden: se puede copiar encima de data/activaciones.xlsx')
