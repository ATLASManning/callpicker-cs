# -*- coding: utf-8 -*-
u"""IDENTIFICA QUE EXPORT DE GRC ES UN .xlsx. Solo lectura.

POR QUE EXISTE
--------------
Hay DOS exports del mismo tablero de Zoho y no alimentan lo mismo:

  * INSTITUCIONAL — trae los ~3,700 contratos de cada mes, «MRR estable»
    incluido. Alimenta los DOS modulos (Facturacion y Churn · GRC AAA) y es el
    unico con base de MRR.
  * FILTRADO POR MOVIMIENTO — solo las filas de perdida. Alimenta Churn · GRC
    AAA y nada mas. Correr `gen-grc-zoho.py` con el publicaria octubre al 73.0%
    en vez del 8.1%: numerador bueno entre un denominador que son migajas.

**EL NOMBRE DEL ARCHIVO NO LO DECIDE NUNCA.** `GRC (1)` era el filtrado y
`GRC (2)` el institucional; el institucional ha llegado llamandose `CRF.xlsx`.
Se decide MIDIENDO el vocabulario de la columna `Movimiento MRR`.

Y UN VEREDICTO QUE SALE DE UNA COLUMNA QUE NO SE ENCONTRO ES INVENTADO
----------------------------------------------------------------------
La columna se llama `Movimiento MRR`, no `movimiento`. Una version anterior de
esta medicion no la tenia entre sus candidatos, no leyo nada y CONCLUYO IGUAL
«0 MRR estable -> es el filtrado». Acerto por casualidad. Aqui, si la columna
no aparece, se sale con codigo 2 diciendo que columnas SI hay.
[[feedback-verificar-antes-asegurar]] · [[grc-fuente-zoho]]

EL SUFIJO ` (2)` DEL NAVEGADOR NO ES UN CORTE NUEVO
---------------------------------------------------
Windows numera las descargas repetidas, y al abrir el libro se pierde el ` (2)`:
dos cortes distintos han declarado `meta.origen` identico. Por eso esto imprime
el SHA-256 y, con varias rutas, dice si son el MISMO archivo byte a byte.

USO
---
    python scripts/identifica-grc.py "C:/ruta/GRC_AAA_2026 (2).xlsx"
    python scripts/identifica-grc.py "<nuevo>" "<anterior>"   # compara dos
    python scripts/identifica-grc.py --autoprueba
"""
import collections
import hashlib
import io
import os
import sys
import unicodedata

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', line_buffering=True)

COL_MOV = u'Movimiento MRR'
COL_MES = u'Mes Nombre'
COL_CLI = u'Cliente'
ESTABLE = u'mrr estable'
POR_CONFIRMAR = u'por confirmar'

MESES = [u'Enero', u'Febrero', u'Marzo', u'Abril', u'Mayo', u'Junio', u'Julio',
         u'Agosto', u'Septiembre', u'Octubre', u'Noviembre', u'Diciembre']


def plano(valor):
    u"""Minusculas sin acentos, para comparar etiquetas de Zoho."""
    texto = u'' if valor is None else u'%s' % valor
    texto = unicodedata.normalize('NFKD', texto.strip().lower())
    return u''.join(c for c in texto if not unicodedata.combining(c))


def veredicto(conteo):
    u"""De un {movimiento: n} al tipo de export.

    Institucional = trae filas «MRR estable» (la base de MRR). Filtrado = no.
    """
    estables = sum(n for mov, n in conteo.items() if plano(mov) == ESTABLE)
    if estables:
        return u'institucional', estables
    return u'filtrado', 0


def sha256(camino):
    h = hashlib.sha256()
    with open(camino, 'rb') as f:
        for trozo in iter(lambda: f.read(1 << 20), b''):
            h.update(trozo)
    return h.hexdigest()


def mide(camino):
    u"""Lee el libro y devuelve lo medido. Sale con 2 si falta la columna."""
    import openpyxl
    wb = openpyxl.load_workbook(camino, read_only=True, data_only=True)
    hoja = wb[wb.sheetnames[0]]
    it = hoja.iter_rows(values_only=True)
    cab = [u'' if c is None else u'%s' % c for c in next(it)]
    cab = [c.strip() for c in cab]
    if COL_MOV not in cab:
        print(u'')
        print(u'NO SE PUDO IDENTIFICAR: el libro no trae la columna "%s".' % COL_MOV)
        print(u'  columnas que SI trae: %s' % u' · '.join(c for c in cab if c))
        print(u'  Sin esa columna no hay veredicto. No se inventa uno.')
        raise SystemExit(2)
    iMov = cab.index(COL_MOV)
    iMes = cab.index(COL_MES) if COL_MES in cab else None
    iCli = cab.index(COL_CLI) if COL_CLI in cab else None

    conteo = collections.Counter()
    porMes = collections.Counter()
    clientes = set()
    confirmarPorMes = collections.Counter()
    filas = 0
    for fila in it:
        if fila is None or all(c is None for c in fila):
            continue
        filas += 1
        mov = fila[iMov] if iMov < len(fila) else None
        conteo[u'(vacio)' if mov in (None, u'') else u'%s' % mov] += 1
        mes = None
        if iMes is not None and iMes < len(fila):
            mes = u'%s' % (fila[iMes] or u'')
            porMes[mes] += 1
        if iCli is not None and iCli < len(fila) and fila[iCli]:
            clientes.add(u'%s' % fila[iCli])
        if mov and plano(mov).startswith(POR_CONFIRMAR):
            confirmarPorMes[mes or u'(sin mes)'] += 1
    wb.close()
    return {
        'cab': [c for c in cab if c], 'filas': filas, 'conteo': conteo,
        'porMes': porMes, 'clientes': clientes, 'confirmar': confirmarPorMes,
        'hojas': wb.sheetnames,
    }


def informa(camino):
    m = mide(camino)
    tipo, estables = veredicto(m['conteo'])
    print(u'')
    print(u'=' * 72)
    print(u'%s' % os.path.basename(camino))
    print(u'  %s bytes · sha256 %s' % (u'{:,}'.format(os.path.getsize(camino)),
                                       sha256(camino)[:16]))
    print(u'  hojas: %s' % u', '.join(m['hojas']))
    print(u'  %s filas · %s clientes distintos · %d columnas'
          % (u'{:,}'.format(m['filas']), u'{:,}'.format(len(m['clientes'])),
             len(m['cab'])))
    meses = [x for x in MESES if m['porMes'].get(x)]
    otros = [x for x in m['porMes'] if x not in MESES]
    print(u'  meses: %d — %s' % (len(meses), u', '.join(
        u'%s %s' % (x, u'{:,}'.format(m['porMes'][x])) for x in meses) or u'(sin columna de mes)'))
    if otros:
        print(u'  ROTULOS DE MES QUE NO SON MESES: %s' % u', '.join(sorted(otros)[:8]))
    print(u'')
    print(u'  vocabulario de "%s":' % COL_MOV)
    for mov, n in m['conteo'].most_common():
        print(u'    %-40s %s' % (mov, u'{:,}'.format(n)))
    print(u'')
    if tipo == u'institucional':
        print(u'  VEREDICTO: INSTITUCIONAL — trae %s filas «MRR estable», o sea la'
              % u'{:,}'.format(estables))
        print(u'  base de MRR completa. Alimenta los DOS modulos.')
    else:
        print(u'  VEREDICTO: FILTRADO POR MOVIMIENTO — CERO filas «MRR estable».')
        print(u'  NO trae base de MRR. Solo sirve para Churn · GRC AAA, y ahi')
        print(u'  obliga a `gen-grc-data.py --conserva`. Correr `gen-grc-zoho.py`')
        print(u'  con este archivo publicaria un porcentaje inventado.')
    if m['confirmar']:
        print(u'')
        print(u'  «Por confirmar (corte de datos)»: %s filas — %s'
              % (u'{:,}'.format(sum(m['confirmar'].values())),
                 u', '.join(u'%s %s' % (k, u'{:,}'.format(v))
                            for k, v in m['confirmar'].most_common())))
        print(u'  NO dice que se perdio, dice que todavia no se sabe. Embarcarlo')
        print(u'  fabrica perdida con una ausencia de medicion.')
    print(u'')
    print(u'  LO QUE ESTO NO MIDE: si el corte esta truncado, si cuadra contra el')
    print(u'  tablero, ni si ya se cargo. Eso es `concilia-grc-aaa-xlsx.py` y')
    print(u'  `verifica-contra-tablero.py`.')
    return m


def autoprueba():
    fallos = []
    casos = [
        ({u'MRR estable': 10, u'Downgrade': 2}, u'institucional'),
        ({u'Mrr Estable': 1}, u'institucional'),          # acentos/caja
        ({u'Churn confirmado': 690, u'Downgrade': 512}, u'filtrado'),
        ({u'Churn confirmado + Fraude': 8}, u'filtrado'),
        ({}, u'filtrado'),
    ]
    for conteo, esperado in casos:
        tipo, _ = veredicto(collections.Counter(conteo))
        if tipo != esperado:
            fallos.append(u'%s -> %s, esperaba %s' % (sorted(conteo), tipo, esperado))
    # Control NEGATIVO: «MRR estable» como SUBCADENA no debe contar.
    tipo, _ = veredicto(collections.Counter({u'Sin MRR estable aplicable': 3}))
    if tipo != u'filtrado':
        fallos.append(u'una subcadena «MRR estable» conto como institucional')
    print(u'autoprueba: %d casos' % (len(casos) + 1))
    for f in fallos:
        print(u'  FALLA  %s' % f)
    print(u'  %s' % (u'6/6 bien' if not fallos else u'%d FALLOS' % len(fallos)))
    raise SystemExit(1 if fallos else 0)


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if '--autoprueba' in sys.argv[1:]:
        autoprueba()
    if not args:
        raise SystemExit(u'Falta la ruta del .xlsx. Ver la cabecera del guion.')
    firmas = {}
    for camino in args:
        if not os.path.exists(camino):
            raise SystemExit(u'No existe: %s' % camino)
        informa(camino)
        firmas.setdefault(sha256(camino), []).append(os.path.basename(camino))
    if len(args) > 1:
        print(u'')
        print(u'=' * 72)
        for firma, nombres in firmas.items():
            if len(nombres) > 1:
                print(u'EL MISMO ARCHIVO BYTE A BYTE: %s' % u' == '.join(nombres))
        if all(len(n) == 1 for n in firmas.values()):
            print(u'Los %d archivos son distintos byte a byte.' % len(args))
