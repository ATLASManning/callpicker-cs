# -*- coding: utf-8 -*-
u"""CONCILIADOR DEL CORTE S32 — Radar de Churn, Diciembre 2026
   ==========================================================

   Corre ANTES de publicar. Transcribe las cifras del HTML que mando el equipo
   Data y les exige que CIERREN. Lo que no cierra no se publica callando: se
   publica diciendo que no cierra.

   SIETE secciones, y la 8 es la que de verdad encuentra cosas:

     1. Noviembre · el reparto por estatus cierra contra el total
     2. Noviembre · el comparativo 2 dic vs 8 dic
     3. Noviembre · los movimientos cuadran con la poblacion anterior
     4. Noviembre · el top 10
     5. Diciembre · el resumen y el reparto por estatus
     6. Diciembre · cancelaciones y downgrades
     7. Los porcentajes se RECONSTRUYEN dividiendo, nunca se espejean
     8. HACIA ATRAS: contra la S31 ya publicada, cliente por cliente

   La 8 existe porque un corte puede publicar una rebanada y rotularla «el
   mes» (ver la S25/S26 de octubre). Cuadrar el correo consigo mismo no lo
   detecta: hay que mirar lo que ya se publico.

     python scripts/concilia-churn-s32.py
"""
import io
import os
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', line_buffering=True)
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

fallos = []
avisos = []


def ok(t):
    print(u'    ok    · %s' % t)


def falla(t):
    fallos.append(t)
    print(u'    FALLA · %s' % t)


def aviso(t):
    avisos.append(t)
    print(u'    OJO   · %s' % t)


def cierra(etiqueta, filas, declarado, tolerancia=0):
    s = sum(filas)
    d = s - declarado
    if abs(d) <= tolerancia:
        ok(u'%s: %s renglones suman $%s = declarado' % (etiqueta, len(filas), format(s, ',')))
        return True
    falla(u'%s: los renglones suman $%s y el corte declara $%s (dif $%s)'
          % (etiqueta, format(s, ','), format(declarado, ','), format(d, ',')))
    return False


def pct(parte, total):
    return 0.0 if not total else round(parte * 100.0 / total, 2)


print(u'\n  CONCILIADOR S32 · Radar de Churn Diciembre 2026')
print(u'  corte declarado: 8 dic 2026, 4:00 p.m.')
print(u'  ' + u'=' * 68)

# ── 1. NOVIEMBRE · reparto por estatus ──────────────────────────────────────
print(u'\n  1. NOVIEMBRE · el reparto por estatus\n')
NOV_TOTAL = 106554
NOV_CLIENTES = 90
NOV_ESTATUS = [
    (u'Activo',        7746,  5,  7),
    (u'Soft Suspend',  38898, 26, 37),
    (u'Hard Suspend',  38637, 32, 36),
    (u'Ya cancelaron', 21273, 27, 20),
]
cierra(u'noviembre por estatus', [m for _, m, _, _ in NOV_ESTATUS], NOV_TOTAL)
nclis = sum(c for _, _, c, _ in NOV_ESTATUS)
if nclis == NOV_CLIENTES:
    ok(u'clientes: %d = los %d declarados' % (nclis, NOV_CLIENTES))
else:
    falla(u'clientes: las filas suman %d y declara %d' % (nclis, NOV_CLIENTES))

# Los % se reconstruyen dividiendo. NUNCA se espejean.
for nombre, monto, _, declarado in NOV_ESTATUS:
    real = pct(monto, NOV_TOTAL)
    if abs(round(real) - declarado) <= 1:
        ok(u'%s: %s%% declarado, %.2f%% reconstruido' % (nombre, declarado, real))
    else:
        falla(u'%s: declara %s%% y la division da %.2f%%' % (nombre, declarado, real))
suma_pct = sum(d for _, _, _, d in NOV_ESTATUS)
if suma_pct == 100:
    ok(u'los cuatro porcentajes suman 100')
else:
    aviso(u'los porcentajes suman %d, no 100 (redondeo declarado)' % suma_pct)

# ── 2. NOVIEMBRE · comparativo ──────────────────────────────────────────────
print(u'\n  2. NOVIEMBRE · comparativo 2 dic vs 8 dic\n')
PREV_PEND, PREV_PEND_N = 158295, 112
PREV_CANC, PREV_CANC_N = 25248,  21
HOY_PEND,  HOY_PEND_N  = 85281,  63
HOY_CANC,  HOY_CANC_N  = 21273,  27
cierra(u'total 2 dic', [PREV_PEND, PREV_CANC], 183543)
cierra(u'total 8 dic', [HOY_PEND, HOY_CANC], NOV_TOTAL)
for et, a, b, dec in [(u'pendiente', PREV_PEND, HOY_PEND, -73014),
                      (u'cancelados', PREV_CANC, HOY_CANC, -3975),
                      (u'total', 183543, NOV_TOTAL, -76989)]:
    if (b - a) == dec:
        ok(u'cambio %s: %s = declarado' % (et, format(b - a, ',')))
    else:
        falla(u'cambio %s: calculado %s, declarado %s' % (et, b - a, dec))

# La barra del grafico declara 58.05% de la del 2 dic.
barra = pct(NOV_TOTAL, 183543)
if abs(barra - 58.05) < 0.05:
    ok(u'la barra del 8 dic (58.05%%) reconstruye: %.2f%%' % barra)
else:
    falla(u'la barra declara 58.05%% y la division da %.2f%%' % barra)

# ── 3. NOVIEMBRE · movimientos ──────────────────────────────────────────────
print(u'\n  3. NOVIEMBRE · ¿cuadran los movimientos con la poblacion anterior?\n')
MOV = [
    (u'Siguen pendientes',                 20, 16293, 'pend'),
    (u'Siguen pendientes, cambio estatus', 41, 59625, 'pend'),
    (u'Cancelaron',                         9,  6667, 'canc'),
    (u'Estaban cancelados -> pendiente',    2,  9364, 'pend'),
    (u'Ya pagaron',                        41, 75575, 'fuera'),
]
# El corte YA declara este descuadre de $1. Se comprueba que sea ese y no otro.
pend_filas = [m for _, _, m, k in MOV if k == 'pend']
suma_pend = sum(pend_filas)
if suma_pend - HOY_PEND == 1:
    ok(u'el descuadre de $1 que el corte DECLARA es exactamente $1 '
       u'($%s vs $%s)' % (format(suma_pend, ','), format(HOY_PEND, ',')))
else:
    falla(u'el corte declara $1 de descuadre y hay $%s' % (suma_pend - HOY_PEND))

n_pend_mov = sum(c for _, c, _, k in MOV if k == 'pend')
if n_pend_mov == HOY_PEND_N:
    ok(u'los movimientos pendientes son %d = los %d declarados' % (n_pend_mov, HOY_PEND_N))
else:
    falla(u'movimientos pendientes %d vs %d declarados' % (n_pend_mov, HOY_PEND_N))

# De donde sale cada cliente: los 2 «volvieron a pendiente» venian de CANCELADOS.
desde_pend = sum(c for _, c, _, k in MOV if k in ('pend', 'canc')) - 2 + 41
# = 20 + 41 + 9 + 41 (los que venian de la poblacion de pendientes)
desde_pend = 20 + 41 + 9 + 41
if desde_pend == PREV_PEND_N:
    ok(u'los %d pendientes del 2 dic estan todos explicados' % PREV_PEND_N)
else:
    aviso(u'de los %d pendientes del 2 dic, los movimientos explican %d: '
          u'faltan %d por nombrar. El corte dice que algunos se EXCLUYEN al '
          u'cruzar con el admin (vencimiento posterior al corte), pero no dice '
          u'cuantos: ese hueco no se rellena, se pregunta.'
          % (PREV_PEND_N, desde_pend, PREV_PEND_N - desde_pend))

canc_esperado = PREV_CANC_N - 2 + 9
if canc_esperado == HOY_CANC_N:
    ok(u'cancelados: %d - 2 + 9 = %d = declarado' % (PREV_CANC_N, HOY_CANC_N))
else:
    aviso(u'cancelados: del 2 dic habia %d, volvieron 2 a pendiente y '
          u'cancelaron 9 -> %d, pero el corte declara %d. Diferencia de %d '
          u'cliente(s) sin explicar en el propio documento.'
          % (PREV_CANC_N, canc_esperado, HOY_CANC_N, HOY_CANC_N - canc_esperado))

# ── 4. NOVIEMBRE · top 10 ───────────────────────────────────────────────────
print(u'\n  4. NOVIEMBRE · top 10 de pendientes\n')
NOV_TOP = [
    (u'COESPRO', 9880, 21), (u'CENTRO DE ESTUDIOS DE POSGRADO', 8875, 5),
    (u'MY NEXT STEP', 7293, 13), (u'RANCH MART', 4771, 13),
    (u'TAQUERIA EL PARIENTE', 3500, 10), (u'GeoUAV Suministros', 2599, 8),
    (u'Nano Care America', 2357, 13), (u'KW Andares', 2280, 18),
    (u'Electronicos y Mas', 2189, 19), (u'Maqsar', 2029, 10),
]
cierra(u'top 10 noviembre', [m for _, m, _ in NOV_TOP], 45773)
p = pct(9880, HOY_PEND)
if abs(round(p) - 12) <= 1:
    ok(u'COESPRO declara 12%% del total y la division da %.2f%%' % p)
else:
    falla(u'COESPRO declara 12%% y la division da %.2f%%' % p)
resto_nov = HOY_PEND - 45773
print(u'    · cubo de cierre: $%s en %d clientes (los 63 menos el top 10)'
      % (format(resto_nov, ','), HOY_PEND_N - 10))

# ── 5. DICIEMBRE · resumen y estatus ────────────────────────────────────────
print(u'\n  5. DICIEMBRE · resumen y reparto por estatus\n')
DIC_PEND, DIC_PEND_N = 317615, 169
DIC_CANC, DIC_CANC_N = 6173, 8
cierra(u'churn de diciembre', [DIC_PEND, DIC_CANC], 323788)
if DIC_PEND_N + DIC_CANC_N == 177:
    ok(u'clientes: 169 + 8 = 177 = declarado')
else:
    falla(u'clientes de diciembre no suman 177')

DIC_ESTATUS = [(u'Activo', 290009, 152, 4, 91), (u'Soft Suspend', 7423, 14, 12, 2),
               (u'Hard Suspend', 20183, 3, 29, 6)]
cierra(u'diciembre por estatus', [m for _, m, _, _, _ in DIC_ESTATUS], DIC_PEND)
if sum(c for _, _, c, _, _ in DIC_ESTATUS) == DIC_PEND_N:
    ok(u'clientes por estatus: 152 + 14 + 3 = 169 = declarado')
else:
    falla(u'los clientes por estatus no suman 169')
for nombre, monto, _, _, declarado in DIC_ESTATUS:
    real = pct(monto, DIC_PEND)
    if abs(round(real) - declarado) <= 1:
        ok(u'%s: %s%% declarado, %.2f%% reconstruido' % (nombre, declarado, real))
    else:
        falla(u'%s: declara %s%% y da %.2f%%' % (nombre, declarado, real))
sp = sum(d for _, _, _, _, d in DIC_ESTATUS)
if sp != 100:
    aviso(u'los porcentajes de diciembre suman %d%%, no 100 — el corte avisa '
          u'que estan redondeados, asi que es el redondeo y no un hueco' % sp)

# ── 6. DICIEMBRE · top 10, cancelaciones y downgrades ───────────────────────
print(u'\n  6. DICIEMBRE · top 10, cancelaciones y downgrades\n')
DIC_TOP = [(u'Ancona Autopartes', 18516, 3), (u'Universidad UniverMilenium', 18514, 39),
           (u'Finsus Cross Selling', 17335, 44), (u'FabricAir Latin America', 16154, 14),
           (u'Cintas Cove', 13560, 7), (u'ALARMAS GUARDIAN', 11324, 7),
           (u'GRUPO 2711', 10048, 3), (u'Medicall Expert', 8067, 7),
           (u'Linden', 6522, 1), (u'HumanSmart Consulting', 5968, 2)]
cierra(u'top 10 diciembre', [m for _, m, _ in DIC_TOP], 126008)
p = pct(126008, DIC_PEND)
if abs(round(p) - 40) <= 1:
    ok(u'el top 10 declara 40%% del total y la division da %.2f%%' % p)
else:
    falla(u'el top 10 declara 40%% y da %.2f%%' % p)
p = pct(18516, DIC_PEND)
if abs(round(p) - 6) <= 1:
    ok(u'Ancona declara 6%% del total y da %.2f%%' % p)
else:
    falla(u'Ancona declara 6%% y da %.2f%%' % p)

DIC_CANCS = [(u'Instal Mexico', 2725, 91, u'AAA'), (u'Grupo SPH', 979, 14, u'A'),
             (u'Remax Platino', 734, 80, u'A'), (u'Depelle', 489, 111, u'B'),
             (u'Dr. Foot', 489, 61, u'B')]
cierra(u'las 5 cancelaciones listadas', [m for _, m, _, _ in DIC_CANCS], 5416)
p = pct(5416, DIC_CANC)
if abs(round(p) - 88) <= 1:
    ok(u'las 5 declaran el 88%% del importe y la division da %.2f%%' % p)
else:
    falla(u'las 5 declaran 88%% y dan %.2f%%' % p)
p = pct(2725, DIC_CANC)
if abs(round(p) - 44) <= 1:
    ok(u'Instal Mexico declara 44%% y da %.2f%%' % p)
else:
    falla(u'Instal Mexico declara 44%% y da %.2f%%' % p)
meses = [m for _, _, m, _ in DIC_CANCS]
if min(meses) > 3:
    ok(u'«dos tenian tres meses o menos» NO son de las 5 listadas (minimo %d '
       u'meses): estan en las 3 que el corte no nombra' % min(meses))

print(u'')
DG_TABLERO, DG_TABLERO_N = 26841, 18
DG_CONFIRMADO, DG_CONFIRMADO_N = 7440, 1
aviso(u'DOWNGRADES: el tablero reporta %d clientes / $%s y la validacion '
      u'semanal confirma %d / $%s. La diferencia ($%s en %d casos) NO es un '
      u'cubo de cierre: el corte dice que esos adquirieron productos antes de '
      u'su corte de facturacion, o sea que NO son downgrades. Derivar una fila '
      u'«resto» aqui FABRICARIA $%s de perdida que el propio corte niega.'
      % (DG_TABLERO_N, format(DG_TABLERO, ','), DG_CONFIRMADO_N,
         format(DG_CONFIRMADO, ','), format(DG_TABLERO - DG_CONFIRMADO, ','),
         DG_TABLERO_N - DG_CONFIRMADO_N, format(DG_TABLERO - DG_CONFIRMADO, ',')))

# ── 7. LA TRAMPA DE LA S31, OTRA VEZ ────────────────────────────────────────
print(u'\n  7. ¿Los suspendidos son poblacion aparte o desglose?\n')
susp = 7423 + 20183
if sum(c for _, _, c, _, _ in DIC_ESTATUS) == DIC_PEND_N:
    aviso(u'LOS SUSPENDIDOS ESTAN DENTRO DE LOS PENDIENTES: 152 Activo + 14 '
          u'Soft + 3 Hard = los 169 pendientes. Llenar el slot `suspendidos` '
          u'contaria $%s DOS VECES, porque «Total en riesgo» suma pendientes '
          u'+ downgrades + suspendidos. Misma trampa que la S31 y la S24.'
          % format(susp, ','))

# ── 8. HACIA ATRAS: contra la S31 ya publicada ──────────────────────────────
print(u'\n  8. HACIA ATRAS · contra la S31 que ya publicamos\n')
# La S31 (corte del 1 dic) es la columna «2 dic · semana previa» de este corte.
S31_PEND_TOTAL, S31_PEND_N = 158295, 112
S31_CANC_TOTAL, S31_CANC_N = 25248, 21
if (PREV_PEND, PREV_PEND_N) == (S31_PEND_TOTAL, S31_PEND_N):
    ok(u'la columna «semana previa» de pendientes es AL PESO nuestra S31: '
       u'$%s en %d clientes' % (format(S31_PEND_TOTAL, ','), S31_PEND_N))
else:
    falla(u'la «semana previa» dice $%s/%d y nuestra S31 publico $%s/%d'
          % (PREV_PEND, PREV_PEND_N, S31_PEND_TOTAL, S31_PEND_N))
if (PREV_CANC, PREV_CANC_N) == (S31_CANC_TOTAL, S31_CANC_N):
    ok(u'y la de cancelados tambien: $%s en %d clientes'
       % (format(S31_CANC_TOTAL, ','), S31_CANC_N))
else:
    falla(u'cancelados previos: corte $%s/%d vs nuestra S31 $%s/%d'
          % (PREV_CANC, PREV_CANC_N, S31_CANC_TOTAL, S31_CANC_N))

# Los mismos clientes, los mismos importes... y los DIAS al reves.
print(u'')
S31_DIAS = {u'COESPRO': (9880, 46), u'MY NEXT STEP': (7293, 38),
            u'RANCH MART': (4771, 38), u'TAQUERIA EL PARIENTE': (3500, 65),
            u'GeoUAV Suministros': (2599, 63)}
bajan = []
for nombre, monto, dias in NOV_TOP:
    if nombre in S31_DIAS:
        m31, d31 = S31_DIAS[nombre]
        if m31 == monto and dias < d31:
            bajan.append((nombre, d31, dias))
if len(bajan) >= 3:
    aviso(u'«DIAS SIN PAGAR» NO ES COMPARABLE ENTRE LA S31 Y LA S32. %d '
          u'clientes repiten AL PESO y a todos les BAJAN los dias:'
          % len(bajan))
    for n, a, b in bajan:
        print(u'           %-32s %3d -> %3d dias (mismo importe)' % (n, a, b))
    print(u'           La S32 declara que los cuenta «desde el vencimiento en '
          u'el admin»;\n'
          u'           la S31 los contaba de otra forma. Mismo rotulo, otra '
          u'medida: no\n'
          u'           se comparan y no se dice que «mejoraron».')

# Cuentas que cambian de cubo entre cortes: eso NO es ruido.
print(u'')
aviso(u'CENTRO DE ESTUDIOS DE POSGRADO cambia de cubo: la S31 la publico como '
      u'la MAYOR CANCELACION de noviembre ($8,875, segmento AAA) y la S32 la '
      u'trae como PENDIENTE DE PAGO de noviembre ($8,875, Hard Suspend, 5 '
      u'dias). Mismo importe, cubo contrario. Es la cuenta F63 de Dan, que la '
      u'base tiene en «en_riesgo». No se da por cancelada.')
aviso(u'ANCONA AUTOPARTES cambia de cubo: la S31 la publico como el 3er '
      u'DOWNGRADE de noviembre ($7,610 netos, 29%) y la S32 la trae como el '
      u'MAYOR PENDIENTE DE PAGO de diciembre ($18,516, Activo, 3 dias). Son '
      u'dos hechos distintos del mismo cliente, no una correccion.')
aviso(u'GRUPO SPH aparece por CUARTA vez y ahora CANCELADA ($979, 14 meses, '
      u'segmento A). Venia como downgrade de $2,392 al 71%% en tres cortes '
      u'seguidos. La escalera termino en baja.')

# ── 9. EL ACUMULADO Y LA LECTURA DEL MES ────────────────────────────────────
print(u'\n  9. El acumulado y las lecturas de noviembre\n')
aviso(u'NOVIEMBRE VA EN SU TERCERA LECTURA: 15.5%% (S30) -> 5.0%% (S31) -> '
      u'3.3%% (S32). No mejoro tres veces: es el mes vivo y los clientes '
      u'pagaron. El propio corte lo rotula «mes corriendo, no definitivo» y '
      u'dice que se define al cierre de diciembre.')
aviso(u'EL ACUMULADO 25.0%% NO ES COMPARABLE con el 26.6%% de la S31: aquel '
      u'incluia el mes vivo y este se rotula «hasta noviembre». Y es una SUMA '
      u'DE TASAS MENSUALES, no una tasa ponderada — nuestra propia tarjeta ya '
      u'cometio ese error con el 24.7%%. Lleva etiqueta propia.')
aviso(u'LA TASA ANTERIOR NO VIENE: el corte dice literalmente «La tasa de la '
      u'revision anterior queda sin dato en el material recibido». El campo '
      u'`anterior` se deja SIN definir. No se arrastra el 24.7%% de la S31: '
      u'seria inventar que el corte lo dijo.')

# ── CIERRE ──────────────────────────────────────────────────────────────────
print(u'\n  ' + u'=' * 68)
print(u'  %d FALLA(S) · %d AVISO(S)' % (len(fallos), len(avisos)))
if fallos:
    print(u'\n  NO SE PUBLICA hasta resolver:')
    for f in fallos:
        print(u'    · %s' % f)
    sys.exit(1)
print(u'\n  La aritmetica del corte CIERRA. Los avisos son hallazgos que')
print(u'  tienen que viajar al modulo, no motivos para no publicar.\n')
