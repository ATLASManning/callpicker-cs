# -*- coding: utf-8 -*-
u"""Que lo publicado coincida con el TABLERO OFICIAL de Zoho, celda por celda.

   POR QUE EXISTE
   --------------
   `verifica-grc.py` comprueba que el archivo generado sea coherente CONSIGO
   MISMO: que las canastas agoten la perdida, que el acumulado sea la suma de
   los mensuales, que ninguna desmentida se cuele. Todo eso puede cuadrar
   perfectamente y aun asi no ser lo que el tablero institucional publica.

   Esto es lo otro: el contraste contra la FUENTE OFICIAL. Las cifras de abajo
   estan transcritas del tablero «DASHBOARD GROSS REVENUE CHURN (%) - 2025 Y
   2026», pestaña «GRC 2026», tabla «Gross Revenue Churn - 2026 confirmado»,
   compartido por direccion el 11 oct 2026.

   LAS CIFRAS SE TRANSCRIBEN, NO SE CALCULAN
   -----------------------------------------
   Es a proposito: si se derivaran del mismo archivo que se quiere comprobar,
   la prueba cerraria por construccion y no probaria nada. Ver
   [[feedback-metricas-derivadas-origen]].

   Lo que SI se recalcula aqui es el «Resumen amplio», porque el tablero lo
   publica y eso permite comprobar que la transcripcion de las diez filas es
   correcta: si al sumarlas no da el resumen que el propio tablero imprime, es
   que me equivoque copiando.

   Es de SOLO LECTURA.

   USO
   ---
       python scripts/verifica-contra-tablero.py
"""
import io
import json
import os
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', line_buffering=True)

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CENT = 0.005

# CUANDO SE COPIO EL TABLERO. Va en una constante y se imprime al fallar,
# porque un desajuste contra una transcripcion vieja se lee como «el dato esta
# mal» cuando lo viejo es la REFERENCIA. El 24 oct 2026 el export se refresco y
# los seis desajustes que salieron eran todos contra esta copia del dia 11: lo
# que hay que actualizar es ella, mirando Zoho, no las cifras calculadas.
#
# Y lo que NO se hace nunca: mover estos numeros para que cuadren con lo que el
# repo calcula. Eso es hacer que la prueba le de la razon al codigo y deja de
# comprobar nada. Se copian del tablero o no se tocan.
FECHA_TRANSCRIPCION = '6 dic 2026'

# EL CORTE CONTRA EL QUE SE COPIO. Sin esto, la prueba no sabe distinguir «el
# repo discrepa de Zoho» de «la transcripcion se quedo vieja», y cuando el
# segundo caso dura varios dias deja diecisiete alarmas encendidas que hay que
# ignorar para trabajar. Una alarma permanentemente encendida ensena a ignorar
# la pantalla — es el mismo motivo por el que se retiro GRC_VERIFICACION del
# modulo el 11 oct 2026.
#
# Si el corte vigente NO es este, la comparacion NO APLICA: se dice con
# palabras y se pide la captura, en vez de gritar un descuadre que no se ha
# medido. Lo que NUNCA se hace es rellenarla con lo que calcula el repo.
#
# 29 nov 2026 — EL GUARDIA SOLO MIRABA EN UN SENTIDO, y hoy el desajuste va al
# contrario. Se escribio suponiendo que la TRANSCRIPCION se queda vieja y el
# corte avanza; hoy llego captura nueva del tablero y el corte institucional
# que alimentan las secciones 2 y 3 (`data/grc-zoho.json` y `GRC_BASE_MRR`) es
# el del 22 nov, porque el archivo que llego esta semana es el export FILTRADO
# del GRC —el que come `gen-grc-data.py`— y ese no trae «MRR estable», asi que
# no puede regenerar ni el json ni la base.
#
# Si dejara aqui «GRF.xlsx / 3675» el guardia concluiria «mismo corte, la
# comparacion APLICA» y sacaria los desajustes como si el repo discrepara de
# Zoho. No discrepa: lo que falta es RECARGAR el institucional. Se declara con
# palabras cual de los dos lados va atras, que es justo lo que el guardia hace
# en el otro sentido. [[feedback-contexto-ia-sin-huecos]]
#
# MISMO 29 nov, MAS TARDE: llego el institucional y las dos señas vuelven a
# apuntar a un archivo real, asi que la comparacion VUELVE A APLICAR y las
# tres secciones se contrastan de verdad. El sentinel de arriba duro unas
# horas, que es lo que tenia que durar.
#
# 6 dic 2026 — EL GUARDIA PASA A SER POR SECCION. Hoy los dos lados NO van a
# la vez: se cargo el modulo AAA (lo que direccion pidio) y se recalculo
# `GRC_BASE_MRR` del institucional de la MISMA extraccion, pero Facturacion
# (`data/grc-zoho.json`) sigue en el corte del 29 nov. Con una sola seña el
# guion habria declarado «no aplica» las TRES secciones y habria tapado una
# seccion 3 que si se hizo y cuadra al centavo en los once meses. Ver el
# bloque `fallos_por_seccion` mas abajo.
#
# EL NOMBRE QUE VA AQUI ES EL QUE EL GENERADOR GUARDA, no el que trae el
# navegador. El institucional del 6 dic se descargo como `GRF (3).xlsx` y se
# archivo en `D:/Archivos/` como `GRF.2026-12-06.xlsx`, que es el basename que
# `meta.origen` acabo declarando. Archivar con FECHA en vez de con el ` (n)`
# del navegador es lo que hace que dos cortes no puedan rotularse igual —el
# problema que obligo a inventar `FILAS_TRANSCRITAS`—, asi que se mantiene.
CORTE_TRANSCRITO = 'GRF.2026-12-06.xlsx'

# EL NOMBRE NO BASTA PARA IDENTIFICAR UN CORTE, y lo descubri el 22 nov 2026.
# El corte del 16 nov y el del 22 nov son archivos DISTINTOS —se descargan como
# `GRF.xlsx` y `GRF (1).xlsx`— pero `gen-grc-zoho.py` guarda el basename y el
# navegador quita el « (1)» al abrirlo, asi que los DOS declaran `meta.origen =
# GRF.xlsx`. Con solo el nombre, este guardia habria dicho «mismo corte, la
# comparacion APLICA» con una transcripcion de otro dia, y entonces miente en
# la direccion peligrosa: declara hecho el contraste contra la fuente cuando no
# se hizo. Se le anade el conteo de filas, que si distingue (3,670 -> 3,675).
# [[churn-analisis-data]] — el rotulo manda, pero un rotulo que se repite no
# rotula nada.
FILAS_TRANSCRITAS = 3679

# LAS DOS SEÑAS DEL INSTITUCIONAL QUE PRODUJO `GRC_BASE_MRR` (seccion 3). Van
# aparte de las de `data/grc-zoho.json` (seccion 2) porque los dos lados no
# avanzan a la vez: el modulo AAA se carga con el export FILTRADO y la base se
# recalcula del institucional, mientras Facturacion puede quedarse semanas
# atras. Si estas dos no coinciden con la transcripcion, la seccion 3 tampoco
# aplica y se dice. Se escriben a mano, pero no fabrican ningun resultado: la
# seccion 3 compara cifras CALCULADAS del archivo contra cifras COPIADAS de la
# captura, y una seña mal puesta solo etiqueta mal, nunca hace pasar un fallo.
CORTE_BASE_MRR = 'GRF.2026-12-06.xlsx'
FILAS_BASE_MRR = 3679

# ── TRANSCRIPCION DEL TABLERO (6 dic 2026) ──────────────────────────────────
# Copiada de la captura que mando Jose Manuel el 6 dic 2026, celda por celda.
#
# ES LA QUE DECIDIO QUE EL EXPORT MANDA, y hacia falta. `concilia-grc-aaa-
# xlsx.py` salio con 1: cuatro meses no cuadraban contra lo publicado, mayo y
# noviembre GANABAN filas y 125 filas ya publicadas ($261,781.56) no aparecian
# en ningun mes del export. Con los tres rasgos no se podia descartar un corte
# truncado. Lo zanjo esta captura: el export reproduce sus ONCE pérdidas AL
# CENTAVO —94,931.12 · 99,807.94 · 110,418.47 · 82,973.65 · 57,530.49 ·
# 164,408.11 · 90,780.65 · 92,117.82 · 123,050.30 · 137,955.85 · 176,243.19—,
# dos extracciones distintas con el mismo centavo. Era MADURACION.
#
# NOVIEMBRE SE DESINFLA OTRA VEZ, de $423,219.49 a $176,243.19 de perdida, y
# es lo esperado del mes VIVO: cartera entrando, no baja consumada. Tercera
# lectura a la baja consecutiva. [[regla-churn-mes-vencido]]
#
# OCTUBRE, mes CERRADO, baja de $143,136.19 a $137,955.85 (-$5,180.34).
# OCTAVA correccion a la baja de un mes cerrado. Y NO es monotono: mayo SUBE
# $489.00 de churn (DINERIA) y noviembre SUBE $8,251.92 de downgrade mientras
# pierde $255,228.22 de churn. «Todo se corrige a la baja» seria falso.
#
# LA BASE SI SE PUDO RECALCULAR esta vez aunque el corte del AAA fuera el
# filtrado: el institucional de la misma extraccion (`GRF (3).xlsx`) llego un
# minuto despues. Se calculo con `mide-base-mrr.py --ts` y da EXACTAMENTE la
# columna «MRR inicio» de esta captura en los once meses, por dos caminos que
# no se tocan. Eso es lo que hace que la seccion 3 pruebe algo.
#
# DICIEMBRE NO ESTA, ni en el filtrado ni en el institucional: los dos traen
# ENE–NOV. No es que diciembre vaya en cero — es que este corte no lo mide.
#
# LOS ONCE MESES SE MOVIERON, base incluida. Y esta vez el contraste contra el
# ARCHIVO ya esta hecho: el export `GRC_AAAA_2026.xlsx` del 29 nov reproduce
# estas once filas de churn y downgrade AL CENTAVO, las once. Dos extracciones
# distintas —la captura agregada y el detalle fila por fila— con el mismo
# centavo en 22 celdas. Eso es lo que decidio que el export MANDA y no era un
# corte truncado, aunque `concilia-grc-aaa-xlsx.py` saliera con 1 porque 478
# filas ya publicadas ($653,531.05) no aparecen en ningun mes del export.
#
# NOVIEMBRE SE DESINFLA A LA MITAD, y es lo esperado: de $757,283.43 de churn
# a $371,066.69. No es que se recuperara nada en una semana; es cartera
# entrando sobre el mes vivo. [[regla-churn-mes-vencido]]
#
# OCTUBRE, mes CERRADO, baja de $235,976.53 a $102,812.84 (-$133,163.69).
# SEPTIMA vez que un mes cerrado se corrige a la baja, misma causa de siempre.
# Marzo y mayo suben de churn (+$1,158.00 y +$2,702.00) mientras mayo pierde
# $18,873.77 de downgrade: el movimiento NO es monotono, se reclasifica en los
# dos sentidos. Las tres cuentas que el generador descarto por reclasificacion
# —Diprosa, Valdi abogados, Alpez— pasaron de «Churn mensual» a «Downgrade» y
# Alpez cierra exacto ($4,200.00 -> $750.00 + $3,450.00).
#
# LA BASE SE MOVIO EN LOS ONCE MESES y NO se puede recalcular con este archivo:
# `GRC_BASE_MRR` se suma de «MRR Inicio Contrato» sobre TODAS las filas del mes
# —las 3,675 del institucional—, y el export filtrado solo trae las de
# movimiento. Copiar aqui las bases del tablero a mano convertiria la seccion 3
# en una tautologia, que es exactamente lo que el encabezado de
# `mide-base-mrr.py` prohibe. Se queda vieja DECLARADA, no corregida a ojo.
# RE-ANCLA la prueba: desde el 16 nov estaba SIN HACER, porque con aquel corte
# no llego captura y esta transcripcion seguia siendo la del 6 nov. Una prueba
# que no aplica no es una prueba que pase.
#
# NOVIEMBRE SE DESTAPA. En la copia del 6 nov el tablero lo imprimia con churn
# $0.00 y seis dias de vida; ahora trae $757,283.43 de churn y $56,065.33 de
# downgrade — $813,348.76, el 17.1% de su propia base. No es que noviembre se
# haya hundido en dos semanas: es el mes VIVO llenandose, que es cartera por
# cobrar y no baja consumada. [[regla-churn-mes-vencido]]
#
# OCTUBRE, que ya es mes cerrado, baja de $301,885.55 a $235,976.53 de churn
# (-$65,909.02) y su perdida queda en $273,060.63. SEXTA vez que un mes
# «cerrado» se corrige A LA BAJA, y la causa es la de siempre: `concilia-grc-
# zoho.py` explica el delta ENTERO —cierra al centavo— con 479 lineas que
# estaban marcadas como perdida y DESDE ENTONCES FACTURARON (-$657,417.52),
# mas 13 que cambiaron de monto y 2 que entraron.
#
# Y las bases BAJAN, que es lo contrario de las seis reexpresiones anteriores:
# -$1,656.00 exactos en marzo, abril y mayo (el mismo importe en tres meses no
# es redondeo; de donde sale NO ESTA MEDIDO y no se inventa aqui) y +$1,175.00
# en septiembre. Mayo se lleva ademas -$1,656.00 de downgrade.
#
# ESTO CONFIRMA LO QUE SE PUBLICO AYER. El corte AAA del 21 nov dejo octubre en
# $273,060.63 de perdida y el acumulado cerrado en $1,215,274.49; el tablero
# oficial imprime hoy exactamente esas dos cifras. Eran dos archivos distintos
# de extracciones distintas y coinciden al centavo.
#   mes: (MRR inicio, Churn, Downgrade, Perdida, GRC mensual %, GRC acum %)
TABLERO = [
    (u'Enero',      4651828.89,  74083.11, 20848.01,   94931.12, 2.0,  2.0),
    (u'Febrero',    4688453.10,  65589.19, 34218.75,   99807.94, 2.1,  4.2),
    (u'Marzo',      4713560.29,  83704.00, 26714.47,  110418.47, 2.3,  6.5),
    (u'Abril',      4781912.71,  57056.06, 25917.59,   82973.65, 1.7,  8.2),
    (u'Mayo',       4994911.06,  35777.00, 21753.49,   57530.49, 1.2,  9.4),
    (u'Junio',      5037419.93,  86516.31, 77891.80,  164408.11, 3.3, 12.7),
    (u'Julio',      4881959.57,  67262.15, 23518.50,   90780.65, 1.9, 14.5),
    (u'Agosto',     4962547.39,  49084.00, 43033.82,   92117.82, 1.9, 16.4),
    (u'Septiembre', 4948554.79,  69250.96, 53799.34,  123050.30, 2.5, 18.9),
    (u'Octubre',    4925167.46,  99591.50, 38364.35,  137955.85, 2.8, 21.7),
    (u'Noviembre',  4899253.70, 115838.47, 60404.72,  176243.19, 3.6, 25.3),
]
# La fila «Resumen amplio» que el propio tablero imprime al pie.
RESUMEN = {'mrr': 53485568.89, 'churn': 803752.75,
           'down': 426464.84, 'perdida': 1230217.59, 'grc': 2.3}

fallos = []
# LOS FALLOS SE GUARDAN POR SECCION, y no es cosmetica.
#
# El guardia de aplicabilidad era UNO SOLO para las tres secciones, y se leia
# de `data/grc-zoho.json`. El 6 dic 2026 eso se quedo corto: llego captura
# nueva, se recargo `GRC_BASE_MRR` del institucional de esa misma extraccion
# (seccion 3 APLICA y cuadra al centavo) pero NO se recargo Facturacion
# (seccion 2 va contra el corte anterior). Con un guardia unico, el guion
# habria dicho «esta comprobacion NO APLICA HOY» tapando una seccion 3 que si
# se hizo y si paso — el mismo pecado que ya cometio al reves: declarar hecho
# un contraste que no se hizo. Aqui se dice de cada seccion lo suyo.
# [[feedback-contexto-ia-sin-huecos]] · [[feedback-cero-sin-medicion]]
SECCION = 1
fallos_por_seccion = {1: [], 2: [], 3: []}


def exige(ok, que, detalle=u''):
    print(u'  %s  %s%s' % (u'ok  ' if ok else u'FALLA', que,
                           (u'\n          ' + detalle) if detalle else u''))
    if not ok:
        fallos.append(que)
        fallos_por_seccion[SECCION].append(que)


def mx(n):
    return u'$%s' % format(round(n, 2), ',.2f')


# ── 1 · ¿Copié bien? El resumen del tablero valida mi transcripción ─────────
print(u'\n  1 · LA TRANSCRIPCIÓN, contra el «Resumen amplio» del propio tablero\n')
for k, i in ((u'mrr', 1), (u'churn', 2), (u'down', 3), (u'perdida', 4)):
    s = sum(f[i] for f in TABLERO)
    exige(abs(s - RESUMEN[k]) < CENT,
          u'las %d filas suman el resumen en «%s»' % (len(TABLERO), k),
          u'%s contra %s que imprime el tablero' % (mx(s), mx(RESUMEN[k])))

# El % del resumen se RECONSTRUYE, no se espeja.
g = 100.0 * RESUMEN['perdida'] / RESUMEN['mrr']
exige(abs(g - RESUMEN['grc']) < 0.05,
      u'el GRC del resumen se reconstruye (%.2f%%)' % g,
      u'el tablero publica %.1f%%' % RESUMEN['grc'])

# Y cada fila: perdida = churn + downgrade, y el % contra su propia base.
print(u'')
for mes, mrr, ch, dw, pe, pct, acum in TABLERO:
    exige(abs((ch + dw) - pe) < CENT, u'%-11s churn + downgrade = pérdida' % mes,
          u'%s + %s = %s' % (mx(ch), mx(dw), mx(pe)))
print(u'')
for mes, mrr, ch, dw, pe, pct, acum in TABLERO:
    c = 100.0 * pe / mrr
    exige(abs(c - pct) < 0.05, u'%-11s el %% mensual se reconstruye (%.2f%%)' % (mes, c),
          u'el tablero publica %.1f%%' % pct)

# El acumulado es la suma corrida de los mensuales — verificado en el pivote.
#
# SE SUMAN LOS EXACTOS, NO LOS REDONDEADOS. Sumar los porcentajes ya
# redondeados que el tablero imprime (2.0 + 2.1 + …) arrastra una décima de
# error y da falsos fallos en seis de diez meses. El tablero suma los exactos
# y redondea al final; esta prueba hace lo mismo.
print(u'')
a = 0.0
for mes, mrr, ch, dw, pe, pct, acum in TABLERO:
    a += 100.0 * pe / mrr
    exige(abs(a - acum) < 0.06, u'%-11s el acumulado es la suma corrida (%.2f%%)' % (mes, a),
          u'el tablero publica %.1f%%' % acum)

# ── 2 · Contra lo que PUBLICAMOS ────────────────────────────────────────────
SECCION = 2
print(u'\n  2 · CONTRA `data/grc-zoho.json`, que es lo que sirve la pantalla\n')
d = json.load(io.open(os.path.join(RAIZ, 'data', 'grc-zoho.json'), encoding='utf-8'))
serie = {m['mes']: m for m in (d.get('serie') or [])}
exige(len(serie) == len(TABLERO),
      u'publicamos los %d meses del tablero' % len(TABLERO),
      u'hay %d: %s' % (len(serie), u', '.join(serie)))

for mes, mrr, ch, dw, pe, pct, acum in TABLERO:
    m = serie.get(mes)
    if not m:
        exige(False, u'%-11s está publicado' % mes)
        continue
    exige(abs(m['mrrInicio'] - mrr) < 1, u'%-11s MRR inicio' % mes,
          u'publicado %s · tablero %s' % (mx(m['mrrInicio']), mx(mrr)))
    exige(abs(m['churn'] - ch) < 1, u'%-11s churn' % mes,
          u'publicado %s · tablero %s' % (mx(m['churn']), mx(ch)))
    exige(abs(m['downgrade'] - dw) < 1, u'%-11s downgrade' % mes,
          u'publicado %s · tablero %s' % (mx(m['downgrade']), mx(dw)))

# ── 3 · Contra `GRC_BASE_MRR`, el denominador que usa el módulo Churn ───────
SECCION = 3
print(u'\n  3 · CONTRA `GRC_BASE_MRR` de app/churn/grc-reporte.ts')
print(u'      (calculado de «%s», %s filas, con `mide-base-mrr.py`)\n'
      % (CORTE_BASE_MRR, format(FILAS_BASE_MRR, ',')))
import re
txt = io.open(os.path.join(RAIZ, 'app', 'churn', 'grc-reporte.ts'), encoding='utf-8').read()
m = re.search(r'export const GRC_BASE_MRR[^=]*=\s*\{([^}]*)\}', txt)
base = {}
if m:
    for k, v in re.findall(r'(\w+)\s*:\s*([0-9.]+)', m.group(1)):
        base[k] = float(v)
for mes, mrr, ch, dw, pe, pct, acum in TABLERO:
    b = base.get(mes)
    if b is None:
        exige(False, u'%-11s está en GRC_BASE_MRR' % mes)
        continue
    # AL CENTAVO, no «aproximadamente». Un denominador redondeado da un
    # porcentaje que no es el del tablero.
    exige(abs(b - mrr) < CENT, u'%-11s la base coincide AL CENTAVO' % mes,
          u'repo %s · tablero %s' % (mx(b), mx(mrr)))

print(u'\n  ═══════════════════════════════════════════════════════════')
corte_vigente = (d.get('meta') or {}).get('origen') or '(sin declarar)'
filas_vigentes = (d.get('meta') or {}).get('filas')
# DOS señas, no una: el nombre se repite entre cortes distintos (ver
# FILAS_TRANSCRITAS). Si cualquiera de las dos no coincide, es otro corte.
mismo_corte = (corte_vigente == CORTE_TRANSCRITO
               and filas_vigentes == FILAS_TRANSCRITAS)
# La sección 3 tiene su PROPIO corte: `GRC_BASE_MRR` se recalcula del
# institucional aunque Facturación se quede atrás, y entonces sí aplica.
aplica3 = (CORTE_BASE_MRR == CORTE_TRANSCRITO
           and FILAS_BASE_MRR == FILAS_TRANSCRITAS)

# UN FALLO DE LA SECCIÓN 1 NUNCA SE EXCUSA: no compara contra ningún corte,
# comprueba que la captura se copió bien. Si falla, me equivoqué tecleando y
# todo lo de abajo está midiendo contra una referencia inventada.
reales = list(fallos_por_seccion[1])
if mismo_corte:
    reales += fallos_por_seccion[2]
if aplica3:
    reales += fallos_por_seccion[3]
excusados = ((0 if mismo_corte else len(fallos_por_seccion[2]))
             + (0 if aplica3 else len(fallos_por_seccion[3])))

print(u'  QUÉ SE CONTRASTÓ DE VERDAD, sección por sección:')
print(u'    1 · la transcripción contra el «Resumen amplio»  — %s'
      % (u'%d FALLO(S)' % len(fallos_por_seccion[1])
         if fallos_por_seccion[1] else u'cuadra'))
print(u'    2 · `data/grc-zoho.json` (Facturación)           — %s'
      % ((u'%d FALLO(S)' % len(fallos_por_seccion[2])
          if fallos_por_seccion[2] else u'cuadra') if mismo_corte
         else u'NO APLICA: sirve «%s» de %s filas, no «%s»'
              % (corte_vigente,
                 format(filas_vigentes, ',') if filas_vigentes else u'?',
                 CORTE_TRANSCRITO)))
print(u'    3 · `GRC_BASE_MRR` (denominador del Churn)       — %s'
      % ((u'%d FALLO(S)' % len(fallos_por_seccion[3])
          if fallos_por_seccion[3] else u'cuadra AL CENTAVO en los %d meses'
          % len(TABLERO)) if aplica3
         else u'NO APLICA: calculado de «%s», no de «%s»'
              % (CORTE_BASE_MRR, CORTE_TRANSCRITO)))
print(u'')

if reales:
    print(u'  *** %d comprobación(es) fallan contra el tablero oficial, y esas'
          % len(reales))
    print(u'      SÍ son un descuadre real: su sección contrasta contra el mismo')
    print(u'      corte «%s» que transcribe la captura del %s.'
          % (CORTE_TRANSCRITO, FECHA_TRANSCRIPCION))
    if excusados:
        print(u'      (otras %d quedan fuera: su sección no aplica, ver arriba)'
              % excusados)
    print(u'      Mirarlas una por una.')
    sys.exit(1)

if excusados:
    print(u'  LAS SECCIONES QUE APLICAN CUADRAN. Lo que queda SIN HACER son las')
    print(u'  %d comprobación(es) de una sección que contrasta contra otro corte,'
          % excusados)
    print(u'  y por eso no sale con error.')
    print(u'')
    print(u'      transcripción copiada del tablero: %s, corte «%s»%s'
          % (FECHA_TRANSCRIPCION, CORTE_TRANSCRITO,
             (u' de %s filas' % format(FILAS_TRANSCRITAS, ','))
             if FILAS_TRANSCRITAS is not None else u''))
    print(u'      corte que sirve la pantalla AHORA:  «%s» de %s filas'
          % (corte_vigente,
             format(filas_vigentes, ',') if filas_vigentes else '?'))
    print(u'')
    print(u'  Son cortes distintos, así que esos desajustes NO dicen que el repo')
    print(u'  discrepe de Zoho. Pero HAY DOS MANERAS de que los cortes no')
    print(u'  coincidan, y confundirlas manda a buscar el archivo equivocado,')
    print(u'  así que se dice cuál de los dos lados va atrás:')
    print(u'')
    if aplica3 or FILAS_TRANSCRITAS is None:
        # LA CAPTURA VA DELANTE. La transcripcion es nueva y el corte que
        # alimenta la seccion 2 es anterior. Lo que falta NO es una captura: es
        # RECARGAR Facturacion con el institucional de esta misma extraccion.
        print(u'  *** VA ATRÁS EL CORTE, NO LA CAPTURA. La transcripción es del')
        print(u'      %s y `data/grc-zoho.json` todavía sirve' % FECHA_TRANSCRIPCION)
        print(u'      «%s» de %s filas, anterior a ella.'
              % (corte_vigente,
                 format(filas_vigentes, ',') if filas_vigentes else '?'))
        print(u'')
        print(u'      Lo que hace falta es correr `gen-grc-zoho.py` con el EXPORT')
        print(u'      INSTITUCIONAL de esa misma fecha —el de los CINCO')
        print(u'      movimientos, con las filas «MRR estable»—. El export')
        print(u'      FILTRADO del GRC no sirve: sin «MRR estable» la base son')
        print(u'      migajas y el porcentaje que publicaría es inventado.')
        print(u'')
        print(u'      Hasta que se corra, Facturación contrasta contra un corte')
        print(u'      VIEJO — declarado, no corregido a ojo. Teclear aquí las')
        print(u'      cifras del tablero haría pasar la sección por construcción')
        print(u'      y dejaría de comprobar nada.')
    else:
        print(u'  *** FALTA UNA CAPTURA NUEVA DEL TABLERO. Hasta que llegue, el')
        print(u'      contraste contra la fuente oficial está SIN HACER — que no')
        print(u'      es lo mismo que estar bien.')
        print(u'')
        print(u'      Lo que hace falta es la TABLA AGREGADA tal como el tablero la')
        print(u'      imprime: «Gross Revenue Churn - 2026 confirmado», pestaña')
        print(u'      «GRC 2026», sus %d renglones de mes y el renglón «Resumen'
              % len(TABLERO))
        print(u'      amplio» del pie, que es lo que valida que se copió bien.')
        print(u'')
        print(u'      NO es «Ver datos subyacentes»: eso abre el detalle fila por')
        print(u'      fila y es el camino del export semanal que consume')
        print(u'      `gen-grc-zoho.py`. El detalle NO trae estas cifras ya')
        print(u'      agregadas, así que por ahí la comprobación se queda sin')
        print(u'      hacer igual.')
    print(u'')
    print(u'      Mejor que una imagen: el enlace de la vista. Con el viewId')
    print(u'      se lee por el API de Analytics y se transcribe al centavo')
    print(u'      sin teclear — un espejo tecleado a mano deja de ser espejo.')
    print(u'')
    print(u'      Y NUNCA se rellena copiando lo que calcula el repo: eso es')
    print(u'      hacer que la prueba le dé la razón al código.')
    sys.exit(0)
print(u'  LO PUBLICADO ES LO QUE DICE EL TABLERO OFICIAL, celda por celda.')
