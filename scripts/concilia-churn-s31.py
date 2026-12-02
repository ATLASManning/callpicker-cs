# -*- coding: utf-8 -*-
u"""Concilia el corte S31 de Analisis DATA (al 1 dic 2026) ANTES de publicarlo.

   Patron de `concilia-churn-s27.py` y `-s30.py`: las cifras del correo se
   transcriben aqui, se les exige que CIERREN, y **todo porcentaje se
   RECONSTRUYE dividiendo** — nunca se espejea. [[churn-analisis-data]]

   Y mira HACIA ATRAS (seccion 8): un corte puede publicar una rebanada y
   rotularla «el mes», asi que las cancelaciones y los downgrades se cruzan
   nombre por nombre contra los bloques YA ARCHIVADOS en `page.tsx` y contra el
   corte vigente. Eso fue lo que destapo que la S25 y la S26 publicaron un
   trozo de octubre llamandolo el mes.

   USO
       python -I scripts/concilia-churn-s31.py
"""
import io
import os
import re
import sys
import json

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8',
                              line_buffering=True)
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

fallas, avisos, abiertas = [], [], []


def ok(cond, que, detalle=u''):
    print(u'  %s %s%s' % (u'OK  ' if cond else u'FALLA', que,
                          u'' if not detalle else u'  — ' + detalle))
    if not cond:
        fallas.append(que)
    return cond


def aviso(que):
    print(u'  AVISO  %s' % que)
    avisos.append(que)


def abierta(que):
    print(u'  ABIERTA  %s' % que)
    abiertas.append(que)


def cierra(a, b, tol=0.01):
    return abs(a - b) < tol


def pc(num, den):
    return 0.0 if not den else 100.0 * num / den


# ════════════════════════════════════════════════════════════════════════
# EL CORREO, TRANSCRITO. Valeria Zepeda Hernandez, 2 dic 2026 10:42.
# «Analisis Seguimiento - Gross Revenue Churn · Semana 31».
# Datos de noviembre 2026 · corte: cierre del 1 dic 2026.
# ════════════════════════════════════════════════════════════════════════
VISTA = {'octubre': 2.8, 'noviembre': 5.0, 'acumulado_nov': 26.6}

# Resumen (tarjetas)
RES = {'pendiente': 158295.0, 'pendiente_n': 112,
       'cancelado': 25248.0,  'cancelado_n': 21,
       'downgrade': 60405.0,  'downgrade_n': 43,
       'pct_pendiente': 86, 'pct_cancelado': 14}

# Top 10 · pendientes de pago (importe = MRR al INICIO DEL CONTRATO)
TOP_PEND = [
    (u'Lineacel',                 u'Activo',       66, 37222.0),
    (u'COESPRO',                  u'Soft Suspend', 46,  9880.0),
    (u'MY NEXT STEP',             u'Activo',       38,  7293.0),
    (u'RANCH MART',               u'Activo',       38,  4771.0),
    (u'queplan',                  u'Soft Suspend', 41,  4310.0),
    (u'TAQUERIA EL PARIENTE',     u'Activo',       65,  3500.0),
    (u'Municipio de Teoloyucan',  u'Soft Suspend', 45,  3290.0),
    (u'Custodias RJ',             u'Hard Suspend', 55,  2920.0),
    (u'Hotel cumbres',            u'Hard Suspend', 51,  2779.0),
    (u'GeoUAV Suministros',       u'Activo',       63,  2599.0),
]
TOP_PEND_TOTAL = 78564.0
TOP_PEND_PCT = 50          # «Estos 10 concentran ... el 50% del total»
LINEACEL_PCT = 24          # «24% del total»

# Estatus de los pendientes. `medibles` = clientes CON fecha de corte, que son
# los unicos que entran al promedio de dias. El correo lo declara.
ESTATUS = [
    (u'Activo',       55, 52, 50, 104983.0, 66),
    (u'Soft Suspend', 33, 33, 48,  37084.0, 23),
    (u'Hard Suspend', 24, 18, 53,  16228.0, 10),
]

# Cancelaciones · top 10 de 21 (segmento, meses como cliente, importe)
CANCELA = [
    (u'CENTRO DE ESTUDIOS DE POSGRADO', u'AAA', 12, 8875.0),
    (u'DESARROLLADORA ROAI',            u'AA',   1, 3349.0),
    (u'VERITest',                       u'A',   33, 1596.0),
    (u'Novahogar',                      u'A',   98, 1278.0),
    (u'ARIM',                           u'A',    2, 1029.0),
    (u'VEV Travels',                    u'A',    1, 1029.0),
    (u'Berri Inmobiliaria',             u'B',    6,  989.0),
    (u'Nanuk',                          u'B',   36,  989.0),
    (u'Ferjer soluciones',              u'B',    6,  989.0),
    (u'VRE México',                     u'B',   88,  979.0),
]
CANCELA_TOP_TOTAL = 21102.0
CANCELA_TOP_PCT = 84
POSGRADO_PCT = 35
CANCELA_NUEVOS = 7      # «7 tenian 3 meses o menos»

# Clientes nuevos (3 meses o menos) en churn · top 10 de 18
NUEVOS = [
    (u'DESARROLLADORA ROAI',             u'Cancelado',    1, 3349.0),
    (u'GeoUAV Suministros',              u'Activo',       2, 2599.0),
    (u'Maqsar',                          u'Activo',       3, 2029.0),
    (u'ZD - Chapur',                     u'Activo',       2, 1767.0),
    (u'Colibri Turquesa',                u'Activo',       0, 1029.0),
    (u'ARIM',                            u'Cancelado',    2, 1029.0),
    (u'VEV Travels',                     u'Cancelado',    1, 1029.0),
    (u'Datasafe',                        u'Hard Suspend', 3,  489.0),
    (u'GRUPO CGBS S A DE C V',           u'Activo',       1,  379.0),
    (u'Servicios Aduanales del Bajio',   u'Soft Suspend', 3,  359.0),
]
NUEVOS_TOP_TOTAL = 14058.0
NUEVOS_TOTAL = 15716.0
NUEVOS_N = 18
NUEVOS_CANCELADOS = 7
ROAI_PCT = 21

# Segmentos
SEG = [
    (u'AAA',  3, 53390.0, 29,  8875.0),
    (u'AA',   2,  7659.0,  4,  3349.0),
    (u'A',   39, 71239.0, 39,  4932.0),
    (u'B',   26, 30770.0, 17,  5267.0),
    (u'C',   63, 20485.0, 11,  2825.0),
]
SEG_TOTAL = 183543.0
SEG_N = 133
SEG_CANCELADO = 25248.0

# Downgrades · top 8 de 43
DOWN = [
    (u'Blueservices',       -75, 18399.0),
    (u'Hospital Santa Rosa', -43, 7824.0),
    (u'Ancona Autopartes',   -29, 7610.0),
    (u'CASTDIM',             -46, 4500.0),
    (u'Onilog',              -56, 3538.0),
    (u'Grupo Guía',          -30, 2400.0),
    (u'Grupo SPH',           -71, 2392.0),
    (u'DO ALL MEXICANA',     -22, 2392.0),
]
DOWN_TOP_TOTAL = 49055.0
DOWN_TOP_PCT = 81
BLUESERVICES_PCT = 30

# Productos que redujeron o cancelaron (SOLO del top 8 de clientes)
PROD = [
    (u'Agente CP Chat',        1, 2, 3),
    (u'Extensión VyC min IP',  1, 1, 2),
    (u'DiD Nacional',          1, 0, 1),
    (u'Extension CE',          0, 1, 1),
    (u'Extension Callcenter',  1, 0, 1),
    (u'Plan Celular',          1, 0, 1),
    (u'paquete Min Voicebot',  1, 0, 1),
    (u'paquete Min VyC',       1, 0, 1),
    (u'paquete PSTN Nacional', 0, 1, 1),
]
PROD_TOTALES = (7, 5, 12)


print(u'\n╔═══════════════════════════════════════════════════════════════╗')
print(u'║  1 · EL RESUMEN CIERRA CONTRA SUS DOS MITADES                 ║')
print(u'╚═══════════════════════════════════════════════════════════════╝')
suma_churn = RES['pendiente'] + RES['cancelado']
ok(cierra(suma_churn, SEG_TOTAL),
   u'pendiente + cancelado = el total de la tabla de segmentos',
   u'%0.2f vs %0.2f' % (suma_churn, SEG_TOTAL))
ok(RES['pendiente_n'] + RES['cancelado_n'] == SEG_N,
   u'112 pendientes + 21 cancelados = 133 clientes',
   u'%d' % (RES['pendiente_n'] + RES['cancelado_n']))
# El % se RECONSTRUYE, no se espejea. [[feedback-metricas-derivadas-origen]]
p_pend = pc(RES['pendiente'], SEG_TOTAL)
p_canc = pc(RES['cancelado'], SEG_TOTAL)
ok(round(p_pend) == RES['pct_pendiente'],
   u'el 86%% de «aun no cancela» se reconstruye', u'%0.2f%%' % p_pend)
ok(round(p_canc) == RES['pct_cancelado'],
   u'el 14%% de cancelado se reconstruye', u'%0.2f%%' % p_canc)

print(u'\n╔═══════════════════════════════════════════════════════════════╗')
print(u'║  2 · PENDIENTES DE PAGO: TOP 10, ESTATUS Y SUS DENOMINADORES  ║')
print(u'╚═══════════════════════════════════════════════════════════════╝')
s = sum(x[3] for x in TOP_PEND)
ok(cierra(s, TOP_PEND_TOTAL), u'las 10 filas del top suman su total declarado',
   u'%0.2f vs %0.2f' % (s, TOP_PEND_TOTAL))
ok(round(pc(s, RES['pendiente'])) == TOP_PEND_PCT,
   u'el top 10 es el 50%% del total', u'%0.2f%%' % pc(s, RES['pendiente']))
ok(round(pc(TOP_PEND[0][3], RES['pendiente'])) == LINEACEL_PCT,
   u'Lineacel es el 24%% del pendiente',
   u'%0.2f%%' % pc(TOP_PEND[0][3], RES['pendiente']))

s = sum(x[4] for x in ESTATUS)
n = sum(x[1] for x in ESTATUS)
ok(cierra(s, RES['pendiente']), u'los tres estatus suman el pendiente total',
   u'%0.2f vs %0.2f' % (s, RES['pendiente']))
ok(n == RES['pendiente_n'], u'los tres estatus suman 112 clientes', u'%d' % n)
for etq, nc, med, dias, imp, pct in ESTATUS:
    ok(round(pc(imp, RES['pendiente'])) == pct,
       u'el %% de %s se reconstruye' % etq,
       u'%0.2f%% declarado %d%%' % (pc(imp, RES['pendiente']), pct))

# LOS PROMEDIOS DE DIAS NO MIDEN A TODOS, Y EL CORREO LO DICE.
# [[feedback-cero-sin-medicion]]: un promedio sin denominador completo se
# publica CON su cobertura, nunca a secas.
tot_med = sum(x[2] for x in ESTATUS)
print(u'')
for etq, nc, med, dias, imp, pct in ESTATUS:
    if med < nc:
        aviso(u'«%d dias» de %s es el promedio de %d de %d clientes (%0.0f%%): '
              u'a %d no se les ha registrado fecha de corte'
              % (dias, etq, med, nc, pc(med, nc), nc - med))
ok(tot_med == 103 and tot_med < RES['pendiente_n'],
   u'el promedio de dias mide 103 de 112 clientes (92.0%)',
   u'%d de %d' % (tot_med, RES['pendiente_n']))
aviso(u'el corte declara sus definiciones de Activo/Soft/Hard como '
      u'«provisionales, por confirmar con Dani»: no citarlas como firmes')
aviso(u'«Activo» aqui significa «sigue usando la plataforma, en corte '
      u'esperando pago» — 55 clientes y $104,983, el 66%: es el grueso del '
      u'churn de noviembre y NO esta suspendido ni cancelado')

print(u'\n╔═══════════════════════════════════════════════════════════════╗')
print(u'║  3 · CANCELACIONES                                            ║')
print(u'╚═══════════════════════════════════════════════════════════════╝')
s = sum(x[3] for x in CANCELA)
ok(cierra(s, CANCELA_TOP_TOTAL), u'las 10 filas suman su total declarado',
   u'%0.2f vs %0.2f' % (s, CANCELA_TOP_TOTAL))
ok(round(pc(s, RES['cancelado'])) == CANCELA_TOP_PCT,
   u'el top 10 es el 84%% de lo cancelado', u'%0.2f%%' % pc(s, RES['cancelado']))
ok(round(pc(CANCELA[0][3], RES['cancelado'])) == POSGRADO_PCT,
   u'Posgrado es el 35%% de lo cancelado',
   u'%0.2f%%' % pc(CANCELA[0][3], RES['cancelado']))
resto_canc = RES['cancelado'] - s
ok(resto_canc > 0,
   u'las %d cancelaciones no desglosadas valen %0.2f'
   % (RES['cancelado_n'] - len(CANCELA), resto_canc))

print(u'\n╔═══════════════════════════════════════════════════════════════╗')
print(u'║  4 · SEGMENTOS, Y EL CRUCE QUE NADIE PIDIO                    ║')
print(u'╚═══════════════════════════════════════════════════════════════╝')
s = sum(x[2] for x in SEG)
n = sum(x[1] for x in SEG)
c = sum(x[4] for x in SEG)
ok(cierra(s, SEG_TOTAL), u'los segmentos suman el total', u'%0.2f' % s)
ok(n == SEG_N, u'los segmentos suman 133 clientes', u'%d' % n)
ok(cierra(c, SEG_CANCELADO), u'«ya cancelado» de los segmentos suma $25,248',
   u'%0.2f' % c)
for etq, nc, imp, pct, canc in SEG:
    ok(round(pc(imp, SEG_TOTAL)) == pct, u'el %% del segmento %s se reconstruye' % etq,
       u'%0.2f%% declarado %d%%' % (pc(imp, SEG_TOTAL), pct))

# EL CRUCE FINO: «ya cancelado» por segmento contra la lista de cancelaciones.
# Si cierra, prueba que el top 10 y la tabla de segmentos hablan del mismo
# hecho — y dice EXACTAMENTE donde estan las 11 que no se desglosan.
print(u'')
por_seg = {}
for cli, seg, mes, imp in CANCELA:
    por_seg[seg] = por_seg.get(seg, 0.0) + imp
for etq, nc, imp, pct, canc in SEG:
    visto = por_seg.get(etq, 0.0)
    falta = canc - visto
    estado = u'completo' if cierra(falta, 0) else u'faltan %0.2f' % falta
    print(u'      %-4s cancelado declarado %10.2f · en el top 10 %10.2f · %s'
          % (etq, canc, visto, estado))
oculto = sum(x[4] for x in SEG) - sum(por_seg.values())
ok(cierra(oculto, resto_canc),
   u'lo cancelado que NO se desglosa cuadra por segmento con el residuo',
   u'%0.2f vs %0.2f' % (oculto, resto_canc))
segs_ocultos = [x[0] for x in SEG if not cierra(x[4] - por_seg.get(x[0], 0.0), 0)]
ok(segs_ocultos == [u'B', u'C'],
   u'las 11 cancelaciones sin nombre estan SOLO en B y C',
   u'segmentos con residuo: %s' % u', '.join(segs_ocultos))
aviso(u'AAA son 3 clientes y el 29%% del churn ($53,390) con UNA sola '
      u'cancelacion ($8,875): los otros $44,515 son pendiente de pago')

print(u'\n╔═══════════════════════════════════════════════════════════════╗')
print(u'║  5 · CLIENTES NUEVOS (<=3 MESES)                              ║')
print(u'╚═══════════════════════════════════════════════════════════════╝')
s = sum(x[3] for x in NUEVOS)
ok(cierra(s, NUEVOS_TOP_TOTAL), u'las 10 filas suman su total declarado',
   u'%0.2f' % s)
ok(round(pc(NUEVOS[0][3], NUEVOS_TOTAL)) == ROAI_PCT,
   u'ROAI es el 21%% de los nuevos', u'%0.2f%%' % pc(NUEVOS[0][3], NUEVOS_TOTAL))
ncanc = len([1 for x in NUEVOS if x[1] == u'Cancelado'])
ok(ncanc == 3 and NUEVOS_CANCELADOS == CANCELA_NUEVOS,
   u'los «7 ya cancelaron» de nuevos cuadran con los «7 de 3 meses o menos» '
   u'del bloque de cancelaciones',
   u'en el top 10 se ven %d de los 7' % ncanc)
# CONTAR LO QUE VA AL TEXTO, que es donde se cuela el error de bulto.
cero_meses = [x[0] for x in NUEVOS if x[2] == 0]
ok(len(cero_meses) == 1,
   u'clientes con CERO meses de vida en el top de nuevos: %s'
   % u', '.join(cero_meses))
aviso(u'los 18 clientes nuevos ($15,716) son un SUBCONJUNTO de los 133: '
      u'7 estan en cancelados y 11 en pendientes de pago. NO se suman aparte')

print(u'\n╔═══════════════════════════════════════════════════════════════╗')
print(u'║  6 · DOWNGRADES Y SUS PRODUCTOS                               ║')
print(u'╚═══════════════════════════════════════════════════════════════╝')
s = sum(x[2] for x in DOWN)
ok(cierra(s, DOWN_TOP_TOTAL), u'las 8 filas suman su total declarado',
   u'%0.2f' % s)
ok(round(pc(s, RES['downgrade'])) == DOWN_TOP_PCT,
   u'el top 8 es el 81%% del total', u'%0.2f%%' % pc(s, RES['downgrade']))
ok(round(pc(DOWN[0][2], RES['downgrade'])) == BLUESERVICES_PCT,
   u'Blueservices es el 30%% del total',
   u'%0.2f%%' % pc(DOWN[0][2], RES['downgrade']))
resto_down = RES['downgrade'] - s
ok(resto_down > 0, u'los %d downgrades no desglosados valen %0.2f'
   % (RES['downgrade_n'] - len(DOWN), resto_down))

red = sum(x[1] for x in PROD)
can = sum(x[2] for x in PROD)
tot = sum(x[3] for x in PROD)
ok((red, can, tot) == PROD_TOTALES,
   u'la tabla de productos cierra en sus tres columnas',
   u'redujo %d · cancelo %d · total %d' % (red, can, tot))
ok(red + can == tot, u'redujo + cancelo = total de movimientos', u'%d' % tot)
for art, r, c2, t in PROD:
    ok(r + c2 == t, u'la fila «%s» cierra' % art, u'%d + %d = %d' % (r, c2, t))
aviso(u'la tabla de productos es del TOP 8 de clientes, no del mes: 12 '
      u'movimientos sobre 8 clientes de los 43 que bajaron. Y el corte dice '
      u'que NO incluye los productos que aumentaron, o sea que es BRUTA')

print(u'\n╔═══════════════════════════════════════════════════════════════╗')
print(u'║  7 · LA VISTA GENERAL, RECONSTRUIDA                           ║')
print(u'╚═══════════════════════════════════════════════════════════════╝')
# Lecturas previas de octubre, de los cortes ya publicados.
OCT_PREVIAS = [(u'S29/S30 anterior', 6.1), (u'S30', 5.5), (u'S31', VISTA['octubre'])]
print(u'      octubre lleva %d lecturas: %s' % (
    len(OCT_PREVIAS), u' → '.join(u'%0.1f%%' % v for _k, v in OCT_PREVIAS)))
aviso(u'OCTUBRE SE REEXPRESA A LA MITAD: 5.5%% (S30) → 2.8%% (S31). Es la '
      u'TERCERA lectura del mismo mes cerrado (6.1 → 5.5 → 2.8) y no se '
      u'compara con las anteriores sin decirlo')
aviso(u'NOVIEMBRE BAJA DE 15.5%% (S30, al 24 nov) A 5.0%% (S31, al 1 dic). No '
      u'es que mejorara el churn: el mes vivo mide cartera por cobrar y los '
      u'clientes pagaron. [[regla-churn-mes-vencido]]')

# EL ACUMULADO ES UNA SUMA DE TASAS, no un ponderado. [[churn-nivel-cuenta]]
# Se intenta reconstruir con la base ene-sep que declaro la S30 (19.2%).
BASE_ENE_SEP = 19.2
recon = BASE_ENE_SEP + VISTA['octubre'] + VISTA['noviembre']
print(u'      reconstruccion del acumulado: ene-sep %0.1f + oct %0.1f + nov '
      u'%0.1f = %0.1f · declarado %0.1f (dif %0.1f)'
      % (BASE_ENE_SEP, VISTA['octubre'], VISTA['noviembre'], recon,
         VISTA['acumulado_nov'], recon - VISTA['acumulado_nov']))
abierta(u'el acumulado declarado (%0.1f%%) NO cuadra con la suma de tasas '
        u'(%0.1f%%) por %0.1f puntos: o la base ene-sep tambien se reexpreso, '
        u'o el acumulado no es la suma simple. Preguntarlo antes de citarlo'
        % (VISTA['acumulado_nov'], recon, recon - VISTA['acumulado_nov']))
abierta(u'el «26.6%% acumulado hasta Noviembre» INCLUYE el mes vivo (5.0%% que '
        u'es cartera por cobrar), asi que NO es comparable con el 24.7%% '
        u'«hasta Octubre» de la S30, que era de meses cerrados')
aviso(u'el correo dice «el valor tachado es el de la revision anterior» y el '
      u'texto recibido NO conserva el tachado: si una de las dos cifras de la '
      u'vista general traia valor anterior, se perdio al copiar. No se inventa')

print(u'\n╔═══════════════════════════════════════════════════════════════╗')
print(u'║  8 · MIRAR HACIA ATRAS: ¿ES EL MES O UNA REBANADA?            ║')
print(u'╚═══════════════════════════════════════════════════════════════╝')
# Se extraen los nombres e importes ya publicados en los bloques archivados
# (page.tsx) y en el corte vigente (reporte-actual.ts).
publicado = {}
for rel in ('app/churn/page.tsx', 'app/churn/reporte-actual.ts'):
    txt = io.open(os.path.join(RAIZ, rel), encoding='utf-8').read()
    for m in re.finditer(
            r"cliente:\s*'((?:[^'\\]|\\.){1,160}?)'[^}]*?"
            r"(?:mrr|monto|perdida|importe):\s*([\d.]+)", txt):
        nom = m.group(1)
        if nom.startswith(u'+') or len(nom) > 60:
            continue   # cubos de cierre y filas que describen tramos
        # Los cortes anteriores PREFIJAN con emoji las filas que ellos mismos
        # marcaron como sospechosas (⚠️ Grupo Guia, 🔴 Blueservices). Saltarlas
        # dejaba ciego al detector justo en las filas que ya habian levantado
        # la mano: hay que QUITAR la marca, no descartar la fila.
        nom = re.sub(r'^[^0-9A-Za-zÁÉÍÓÚÑáéíóúñ]+', u'', nom).strip()
        if not nom:
            continue
        publicado.setdefault(nom.lower(), []).append(float(m.group(2)))

print(u'      %d nombre(s) distintos ya publicados en cortes anteriores'
      % len(publicado))


def mira_atras(etq, filas, idx_nom, idx_imp):
    repes = []
    for f in filas:
        nom = f[idx_nom].strip().lower()
        if nom in publicado:
            imp = f[idx_imp]
            iguales = [v for v in publicado[nom] if cierra(v, imp)]
            repes.append((f[idx_nom], imp, bool(iguales), publicado[nom]))
    if not repes:
        print(u'      %s: ningun nombre repite de cortes anteriores' % etq)
        return
    for nom, imp, igual, previos in repes:
        if igual:
            # OJO: NO se afirma doble conteo. El corte anterior (S30) tambien
            # rotulaba «Noviembre», asi que un nombre que repite al centavo es
            # el MISMO caso re-medido, no un arrastre. Lo que el dato dice es
            # cuantas revisiones lleva el caso abierto sin resolverse.
            aviso(u'%s · «%s» ($%0.2f) ya se habia publicado AL MISMO IMPORTE '
                  u'en un corte anterior: el caso lleva al menos dos '
                  u'revisiones abierto. Si los dos cortes rotulan el mismo '
                  u'mes es la misma poblacion re-medida, no doble conteo'
                  % (etq, nom, imp))
        else:
            abierta(u'%s · «%s» repite de un corte anterior con OTRO importe '
                    u'($%0.2f ahora, antes %s): no se decide contando'
                    % (etq, nom, imp,
                       u', '.join(u'$%0.2f' % v for v in previos)))


mira_atras(u'cancelaciones', CANCELA, 0, 3)
mira_atras(u'downgrades',    DOWN,    0, 2)
mira_atras(u'pendientes',    TOP_PEND, 0, 3)

print(u'\n╔═══════════════════════════════════════════════════════════════╗')
print(u'║  9 · CRUCE CON LA CARTERA (indicativo: el correo no trae CID)  ║')
print(u'╚═══════════════════════════════════════════════════════════════╝')


def norm(s):
    s = s.lower()
    for a, b in ((u'á', u'a'), (u'é', u'e'), (u'í', u'i'), (u'ó', u'o'),
                 (u'ú', u'u'), (u'ñ', u'n')):
        s = s.replace(a, b)
    return re.sub(r'[^a-z0-9]', '', s)


def env(c):
    for l in io.open(os.path.join(RAIZ, '.env.local'), encoding='utf-8'):
        l = l.strip()
        if l.startswith(c + '='):
            return l.split('=', 1)[1].strip().strip('"').strip("'")


import urllib.request, urllib.error

# `churn_confirmado` y `cancelacion_reportada` NO son columnas: el API las
# DERIVA en app/api/cuentas/route.ts:78 a partir de `bloqueo.codigos`, y pedirlas
# al REST devuelve 400. Las dos listas que si viven en codigo se leen de ahi.
MARCADAS_DIRECCION = set()
m = re.search(r'CHURN_CONFIRMADO_DIRECCION[^=]*=\s*\[(.*?)\n\]',
              io.open(os.path.join(RAIZ, 'lib', 'elegibilidad.ts'),
                      encoding='utf-8').read(), re.S)
if m:
    MARCADAS_DIRECCION = set(norm(x) for x in re.findall(r"nombre:\s*'([^']+)'",
                                                         m.group(1)))
YA_CANCELADAS = set(
    norm(x) for x in re.findall(
        r"cliente:\s*'((?:[^'\\]|\\.)+?)'",
        io.open(os.path.join(RAIZ, 'lib', 'churn-cancelados-data.ts'),
                encoding='utf-8').read()))
print(u'      %d nombre(s) en CHURN_CONFIRMADO_DIRECCION, %d en '
      u'CLIENTES_CANCELADOS (la puerta DATA de Dormidas)'
      % (len(MARCADAS_DIRECCION), len(YA_CANCELADAS)))
print(u'      NO MEDIDO aqui: NOMBRES_CHURN_GRC, que se calcula del GRC AAA '
      u'2026 en tiempo de ejecucion. Un hueco en esta salida no es un limpio.')

URL = env('NEXT_PUBLIC_SUPABASE_URL')
KEY = env('SUPABASE_SERVICE_ROLE_KEY') or env('SUPABASE_SERVICE_KEY')
req = urllib.request.Request(
    URL + '/rest/v1/cuentas?select=consecutivo,empresa,asesor,estado,cid',
    headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY})
try:
    cartera = json.loads(
        urllib.request.urlopen(req, timeout=90).read().decode('utf-8'))
except urllib.error.HTTPError as e:
    print(u'\n  *** HTTP %s pidiendo la cartera. Lo que dice el servidor:'
          % e.code)
    print(u'  %s' % e.read().decode('utf-8', 'replace'))
    sys.exit(1)
idx = {}
for c in cartera:
    idx[norm(c.get('empresa') or u'')] = c
print(u'      %d cuentas en cartera' % len(cartera))

TODOS = ([(u'cancelacion', x[0], x[3]) for x in CANCELA]
         + [(u'downgrade', x[0], x[2]) for x in DOWN]
         + [(u'pendiente', x[0], x[3]) for x in TOP_PEND])
for tipo, nom, imp in TODOS:
    c = idx.get(norm(nom))
    if not c:
        continue
    marca = u''
    if norm(nom) in MARCADAS_DIRECCION:
        marca += u' [direccion ya la marco]'
    if norm(nom) in YA_CANCELADAS:
        marca += u' [ya en la puerta DATA]'
    print(u'      %-12s %-32s %-5s %-8s %-12s$%10.2f%s'
          % (tipo, nom, c.get('consecutivo'), c.get('asesor'),
             c.get('estado'), imp, marca))
    if tipo == u'cancelacion' and c.get('estado') in ('activo', 'en_riesgo'):
        abierta(u'«%s» ($%0.2f) la CANCELA el correo y nuestra base la tiene '
                u'en «%s» (%s, %s): CANDIDATA a Dormidas, no baja. Nada se '
                u'mueve sin autorizacion de direccion'
                % (nom, imp, c.get('estado'), c.get('consecutivo'),
                   c.get('asesor')))

print(u'\n╔═══════════════════════════════════════════════════════════════╗')
print(u'║  10 · LO QUE CRUZA CON NUESTRO PROPIO TRABAJO                 ║')
print(u'╚═══════════════════════════════════════════════════════════════╝')
# Ancona: la auditoria v2.0 del 30 nov corrigio el impacto a $7,610 netos y
# 29%. Si DATA publica lo mismo, son dos fuentes independientes.
anc = [x for x in DOWN if x[0] == u'Ancona Autopartes']
if anc:
    _n, pctn, imp = anc[0]
    ok(cierra(imp, 7610.0) and pctn == -29,
       u'DATA confirma la correccion de Ancona de la auditoria v2.0 '
       u'($7,610 netos, 29%)', u'$%0.2f y %d%%' % (imp, pctn))
pos = [x for x in CANCELA if x[0].startswith(u'CENTRO DE ESTUDIOS')]
if pos:
    aviso(u'Centro de Estudios de Posgrado es la MAYOR cancelacion del mes '
          u'($8,875, AAA, 12 meses) y su expediente se cargo el 30 nov: ahi '
          u'su «factura mensual $0» era el dato. Los $8,875 son MRR AL INICIO '
          u'DEL CONTRATO, no la factura vigente — las dos cifras son ciertas')

print(u'\n╔═══════════════════════════════════════════════════════════════╗')
print(u'║  RESUMEN                                                      ║')
print(u'╚═══════════════════════════════════════════════════════════════╝')
print(u'  %d comprobacion(es) FALLIDA(s)' % len(fallas))
for f in fallas:
    print(u'      · %s' % f)
print(u'  %d aviso(s) que tienen que ir EN LAS NOTAS del corte' % len(avisos))
print(u'  %d pregunta(s) ABIERTA(s) que el corte no permite decidir' % len(abiertas))
print(u'\n  Un aviso que se queda en la consola es un aviso que nadie leyo.')
sys.exit(1 if fallas else 0)
