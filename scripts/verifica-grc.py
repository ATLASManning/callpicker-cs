"""Comprueba el modulo Gross Revenue Churn: que el dato cierre y que no mienta.

   No hay Node en esta maquina y el dashboard esta tras login, asi que ninguna
   ruta se puede verificar por HTTP — /api/grc redirige a /acceso con 200. La
   sustitucion es replicar la logica del endpoint sobre EL MISMO
   data/grc-zoho.json que lee el servidor, y probar lo que tiene que ser cierto:

     1. el mes cierra: inicio - perdida - fraude + ganado = fin
     2. las tres canastas agotan el churn, y churn + downgrade agota la perdida
     3. TODO corte suma lo mismo que el mes (ningun top-N que tire filas)
     4. el GRC acumulado es la suma de los mensuales, como lo define Zoho
     5. la serie reproduce lo que publica el tablero en los meses cerrados
     6. ninguna cuenta desmentida se cuela en la perdida verificada
     7. el objetivo por rango reproduce el «tope de perdida» del tablero
     8. los meses cerrados NO declaran verificacion: su detalle no viene en el
        export, asi que no se cotejaron contra nada. Van en None, no en cero y
        no igualados al mensual.
     9. TODO corte cierra, incluido el de asesor con su bucket de lo que esta
        fuera de la cartera
"""
import sys, io, json, collections
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', line_buffering=True)

D = json.load(io.open(r'D:\Windows\Projects\callpicker-cs\data\grc-zoho.json', encoding='utf-8'))
M, SER, F = D['meta'], D['serie'], D['filas']
f_ = lambda n: '$' + format(round(n or 0), ',')
ok = lambda b: 'OK' if b else '** FALLA'
fallas = []
corridas = [0]


def prueba(etq, cond, detalle=''):
    corridas[0] += 1
    if not cond:
        fallas.append(etq)
    print('  %-58s %s %s' % (etq, ok(cond), detalle))


print('=== EL CORTE ===')
print('  mes vivo %s · origen %s' % (M['mesVivo'], M['origen']))
print('  filas %s · clientes %s · de la cartera %d'
      % (format(M['filas'], ','), format(M['clientes'], ','), M['enCartera']))

vivo = [m for m in SER if not m['cerrado']][0]
ini = sum(f['mrrIni'] for f in F)
fin = sum(f['mrrFin'] for f in F)
perArchivo = sum(f['perdida'] for f in F)
fra = sum(f['fraude'] for f in F)
gan = sum(f['ganado'] for f in F)

print()
print('=== 1 · ARITMETICA DEL MES ===')
# La aritmetica del mes usa la perdida COMPLETA del archivo, no la publicada:
# el MRR fin refleja todo lo que se fue, lo cuente el GRC o no.
calc = ini - perArchivo - fra + gan
prueba('inicio - perdida - fraude + ganado = fin', abs(calc - fin) < 1,
       'descuadre %.2f' % (calc - fin))

print()
print('=== 2 · LAS TRES CANASTAS ===')
# SOLO «Churn confirmado»: es como lo define el tablero institucional.
# Verificado contra sus nueve cifras publicadas — con esto cuadran el churn, el
# downgrade, el GRC mensual y el acumulado al centavo en los nueve meses.
esChurn = lambda f: (f['movimiento'] or '').startswith('Churn confirmado')
esDown = lambda f: (f['movimiento'] or '').startswith('Downgrade')
# Perdida real que el GRC NO cuenta: churn mensual y financiero.
esOtra = lambda f: not esChurn(f) and not esDown(f)
# `per` es lo que el modulo PUBLICA como perdida del mes: churn + downgrade.
per = sum(f['perdida'] for f in F if esChurn(f) or esDown(f))
S = lambda L: sum(x['perdida'] for x in L)
baja = S([f for f in F if esChurn(f) and f['verificacion'] == 'baja'])
viva = S([f for f in F if esChurn(f) and f['verificacion'] == 'sigue_viva'])
sinv = S([f for f in F if esChurn(f) and f['verificacion'] == 'sin_verificar'])
churn = S([f for f in F if esChurn(f)])
down = S([f for f in F if esDown(f)])
print('  baja verificada %14s · desmentida %14s · sin verificar %14s'
      % (f_(baja), f_(viva), f_(sinv)))
prueba('las tres canastas agotan el churn', abs(baja + viva + sinv - churn) < 0.01)
prueba('churn + downgrade es la perdida publicada', abs(churn + down - per) < 0.01)
otra = S([f for f in F if esOtra(f)])
prueba('churn + downgrade + otros agotan el archivo',
       abs(churn + down + otra - perArchivo) < 0.01,
       'otros (churn mensual y financiero): %s' % f_(otra))
prueba('ninguna fila de churn quedo sin clasificar',
       not [f for f in F if esChurn(f) and f['perdida'] > 0 and f['verificacion'] == 'na'])

print()
print('=== 3 · TODO CORTE TIENE QUE CERRAR ===')
for etq in ('porRango', 'porClasif', 'porMovimiento', 'porAsesor'):
    s = sum(x['perdida'] for x in D[etq])
    prueba('%-14s suma la perdida del mes' % etq, abs(s - per) < 0.01,
           '%s vs %s' % (f_(s), f_(per)))
    n = sum(x['n'] for x in D[etq])
    prueba('%-14s cuenta todas las filas' % etq, n == len(F), '%d vs %d' % (n, len(F)))

print()
print('=== 4 · EL GRC ACUMULADO ES SUMA DE LOS MENSUALES ===')
a = 0.0
malos = []
for m in SER:
    a += m['grcMensual']
    if abs(a - m['grcAcumulado']) > 0.01:
        malos.append(m['mes'])
prueba('acumulado = suma de mensuales en los %d meses' % len(SER), not malos, str(malos or ''))
ago = [m for m in SER if m['mes'] == 'Agosto'][0]
# 17.1% era lo que Zoho publicaba ANTES de la reexpresion del 11 oct 2026, y
# 17.0% tras ella. Con el corte del 16 nov (`GRF.xlsx`) cae a 16.8%: el churn
# de agosto baja -$3,884.28 (GVA Rep. Dominicana facturo) y julio baja
# -$2,246.87, y el acumulado arrastra las dos. Se mueve el contraste, no se
# afloja la tolerancia: ensanchar el margen para que «pase» es apagar la prueba.
#
# LO QUE ESTA PRUEBA VALE, Y HAY QUE SABERLO: hasta el 6 nov el numero venia de
# una captura del tablero de Zoho, asi que comparaba el repo contra la FUENTE.
# Con el corte del 16 nov no llego captura, asi que el 16.8% quedo CALCULADO
# del propio corte y durante seis dias detectaba que el .json se moviera por su
# cuenta, NO que el repo discrepara de Zoho.
#
# RE-ANCLADA el 22 nov 2026: la captura de ese dia imprime agosto acumulado
# 16.8%, el mismo valor. Que coincida no es casualidad afortunada — es que el
# numero calculado del corte era correcto— pero hasta hoy eso no estaba
# MEDIDO, y «resulto estar bien» no es lo mismo que «se comprobo».
# [[feedback-metricas-derivadas-origen]]
# 29 nov 2026: baja a 16.4%. NO es agosto el que se movio —su propio mes pasa
# de 2.0% a 1.9%—: el acumulado arrastra los SIETE meses anteriores, que se
# reexpresaron todos. Y esta vez el contraste es el bueno: la captura del
# tablero del 29 nov imprime agosto acumulado 16.4% y el corte lo CALCULA en
# 16.4%, dos origenes independientes. Se mueve el contraste, nunca la
# tolerancia. [[feedback-metricas-derivadas-origen]]
prueba('Agosto acumulado 16.4%% (17.1%% el 11 oct · 17.0%% el 6 nov · 16.8%% el 22 nov)',
       abs(ago['grcAcumulado'] - 16.4) < 0.1,
       '%.1f%%' % ago['grcAcumulado'])

print()
print('=== 5 · LA SERIE CONTRA EL CORTE VIGENTE (candado de regresion) ===')
# Desde el 2 oct 2026 la serie se CALCULA del export institucional de 9 meses,
# asi que esta tabla ya no es «lo que publica el tablero»: es el corte vigente,
# congelado. Si un export futuro mueve un mes cerrado, esto falla — que es
# justo lo que se quiere: enterarse, no que cambie en silencio.
# ── REEXPRESION DEL 11-OCT-2026 (export `Gross_Revenue_Facturación.xlsx`) ──
# El export trajo OCTUBRE y de paso reescribio los NUEVE meses cerrados. El
# delta quedo EXPLICADO al centavo con `concilia-grc-zoho.py` antes de tocar
# esta tabla — que es la condicion que el propio conciliador exige.
#
# Que se movio, y por que:
#   · MRR inicio: +$250 de enero a abril, +$700 de mayo a agosto y +$1,225.33
#     en septiembre. Zoho reexpresa la base de toda la compania.
#   · Agosto churn -$4,745.00 y downgrade -$125.33.
#   · Septiembre churn -$50,422.00 y downgrade +$200.00. Es el mes que mas se
#     mueve, y sigue la patologia de siempre: contratos marcados «Churn
#     confirmado» que desde entonces facturaron. Ver [[regla-churn-mes-vencido]].
#
# Instruccion de direccion (2 oct): «esta es la ultima informacion de la
# herramienta institucional, no puede haber dos cifras; si cambio simplemente
# cambio. En todo caso solo haz una nota y colocala dentro de la informacion».
# Los valores ANTERIORES quedan abajo para que el cambio sea auditable y no una
# correccion silenciosa.
PUB_ANTES_2026_10_11 = {
       'Enero': (4650020.89, 74083.11, 20848.01),
       'Febrero': (4696696.10, 65589.19, 34216.37),
       'Marzo': (4776920.30, 82546.00, 25734.97),
       'Abril': (4857171.51, 58214.06, 26413.59),
       'Mayo': (5075866.09, 32586.00, 42283.26),
       'Junio': (5103295.12, 87260.00, 81522.81),
       'Julio': (4943564.29, 69086.46, 25576.75),
       'Agosto': (5013222.60, 60957.78, 49977.17),
       'Septiembre': (4949144.17, 129905.96, 55073.67)}

# ── REEXPRESION DEL 24-OCT-2026 (export `GRC.xlsx`) ───────────────────────
# NO trae mes nuevo: son los MISMOS diez meses (Ene-Oct) refrescados, con 3,635
# contratos por mes contra 3,635 — o sea un refresco puro, que es justo el caso
# donde la reescritura de meses cerrados pasa mas desapercibida.
#
# Se movieron DOS meses cerrados, y poco:
#   · Agosto     churn      -$3,013.50
#   · Septiembre MRR inicio +$2,227.50  y  churn -$8,554.00
#
# El delta quedo EXPLICADO con `concilia-grc-zoho.py` ANTES de tocar esta tabla,
# que es la condicion que el propio conciliador exige: cierra al centavo contra
# el delta de perdida, y la causa es la de siempre — 885 lineas que estaban
# marcadas como perdida y DESDE ENTONCES FACTURARON (-$1,657,439.00 sobre el
# total del corte). [[regla-churn-mes-vencido]]
#
# Lo anterior queda abajo para que el cambio sea auditable y no una correccion
# silenciosa.
PUB_ANTES_2026_10_24 = {
       'Agosto': (5013922.60, 56212.78, 49851.84),
       'Septiembre': (4950369.50, 79483.96, 55273.67)}

# ── REEXPRESION DEL 2-NOV-2026 (export `GRC (2).xlsx`, institucional) ─────
# Los MISMOS diez meses, 3,644 contratos por mes (antes 3,635). Se movieron
# SEIS meses cerrados, todos poco salvo septiembre:
#   · Marzo      MRR inicio   +$490.00
#   · Junio      MRR inicio +$2,398.00  y  downgrade  +$295.00
#   · Julio      MRR inicio   -$295.00  y  downgrade  -$295.00
#   · Agosto     MRR inicio   +$966.00
#   · Septiembre MRR inicio +$3,326.62 · churn -$2,057.00 · downgrade +$452.41
#
# Los $295.00 de junio y julio son el mismo downgrade cambiando de mes: sale de
# julio y entra en junio. No es plata nueva.
#
# El delta quedo EXPLICADO con `concilia-grc-zoho.py` ANTES de tocar esta tabla:
# cierra al centavo, y la causa vuelve a ser la de siempre — 317 lineas que
# estaban marcadas «Churn confirmado» y desde el corte anterior FACTURARON
# (-$435,510.10, casi todo en el mes vivo). [[regla-churn-mes-vencido]]
#
# Las nueve filas de abajo estan COTEJADAS CELDA POR CELDA contra la captura
# del tablero que mando direccion el 2 nov 2026, no copiadas de lo que calcula
# el repo — ver `verifica-contra-tablero.py`, que es donde vive ese contraste.
PUB_ANTES_2026_11_02 = {
       'Marzo': (4777170.30, 82546.00, 25734.97),
       'Junio': (5103995.12, 87260.00, 81522.81),
       'Julio': (4944264.29, 69086.46, 25576.75),
       'Agosto': (5013922.60, 53199.28, 49851.84),
       'Septiembre': (4952597.00, 70929.96, 55273.67)}

# ── REEXPRESION DEL 6-NOV-2026 (export institucional `CRF.xlsx`) ──────────
# Trae MES NUEVO: noviembre. Con el, OCTUBRE DEJA DE SER EL MES VIVO y pasa a
# cerrado, asi que entra a esta tabla por primera vez.
#
# Se movieron los NUEVE meses cerrados anteriores, todos en la base:
#   · +$169.00 exactos en Enero, Febrero, Marzo, Abril, Mayo, Junio y Agosto.
#     El mismo importe en siete meses distintos NO es redondeo; de donde sale
#     NO ESTA MEDIDO y no se inventa aqui.
#   · Julio      +$2,564.00
#   · Septiembre +$26,763.00
# Y un movimiento que no es de base: Junio downgrade 81,817.81 -> 84,212.81
# (+$2,395.00), la reclasificacion de TROQUELADOS MODULARES de «Churn mensual»
# a «Downgrade». El GRC no cuenta el churn mensual y SI el downgrade, asi que
# la perdida REAL de junio baja lo mismo que sube la contada. [[grc-fuente-zoho]]
#
# OCTUBRE entra con churn $301,885.55, no con los $351,054.00 del corte
# anterior: -$49,168.45 porque 27 clientes marcados «Churn confirmado»
# facturaron. CUARTA vez que un mes «cerrado» se corrige a la baja.
# [[regla-churn-mes-vencido]]
#
# El delta quedo EXPLICADO con `concilia-grc-zoho.py` ANTES de tocar esta tabla
# —cierra al centavo contra el delta de perdida— que es la condicion que el
# propio conciliador exige.
#
# Las diez filas de abajo estan COTEJADAS CELDA POR CELDA contra la captura del
# tablero que mando Jose Manuel el 6 nov 2026, no copiadas de lo que calcula el
# repo — ver `verifica-contra-tablero.py`, que es donde vive ese contraste.
PUB_ANTES_2026_11_06 = {
       'Enero': (4650270.89, 74083.11, 20848.01),
       'Febrero': (4696946.10, 65589.19, 34216.37),
       'Marzo': (4777660.30, 82546.00, 25734.97),
       'Abril': (4857421.51, 58214.06, 26413.59),
       'Mayo': (5076566.09, 32586.00, 42283.26),
       'Junio': (5106393.12, 87260.00, 81817.81),
       'Julio': (4943969.29, 69086.46, 25281.75),
       'Agosto': (5014888.60, 53199.28, 49851.84),
       'Septiembre': (4955923.62, 68872.96, 55726.08)}

PUB_ANTES_2026_11_16 = {
       'Enero': (4650439.89, 74083.11, 20848.01),
       'Febrero': (4697115.10, 65589.19, 34216.37),
       'Marzo': (4777829.30, 82546.00, 25734.97),
       'Abril': (4857590.51, 58214.06, 26413.59),
       'Mayo': (5076735.09, 32586.00, 42283.26),
       'Junio': (5106562.12, 87260.00, 84212.81),
       'Julio': (4946533.29, 69086.46, 25281.75),
       'Agosto': (5015057.60, 53199.28, 49851.84),
       'Septiembre': (4982686.62, 68872.96, 55726.08),
       'Octubre': (4917285.57, 301885.55, 37083.82)}

# ── REEXPRESION DEL 16-NOV-2026 (export institucional `GRF.xlsx`) ─────────
# ONCE meses (Ene-Nov) con 3,670 contratos por mes, contra 3,654 del corte
# anterior. No trae mes nuevo —noviembre ya existia— pero reexpresa OCHO meses
# cerrados. Los dos grandes:
#   · Octubre  churn $301,885.55 -> $268,639.55  (-$33,246.00)
#   · Agosto   churn  $53,199.28 ->  $49,315.00   (-$3,884.28, GVA Rep. Dom.)
#     y MRR inicio +$2,242.94, el mayor movimiento de base del corte.
# Mas Julio (churn -$1,825.00, SENTIAL · downgrade -$421.87), Septiembre
# (churn -$1,077.00 · downgrade -$1,926.74, CiberZion), Junio (base -$1,154.99,
# downgrade -$7.99), Abril (base -$1,476.00, downgrade -$7.00) y Mayo
# (base -$1,469.00).
#
# QUINTA vez que un mes «cerrado» se corrige a la baja, y la causa es la de
# siempre: `concilia-grc-zoho.py` explica el delta entero —CIERRA al centavo—
# con 625 lineas que estaban marcadas como perdida y DESDE ENTONCES FACTURARON
# (-$1,458,171.51). [[regla-churn-mes-vencido]]
#
# CUADRA CON EL OTRO MODULO, que es la comprobacion que de verdad vale: el
# corte AAA del mismo dia (`GRC_AAA_2026.xlsx`) mide octubre en $268,639.55 y
# septiembre en -$1,077.00 / -$1,926.74, exactamente lo mismo. Son dos archivos
# distintos de la misma extraccion y coinciden al centavo.
#
# LO QUE **NO** SE HIZO, y hay que decirlo: estas diez filas NO estan cotejadas
# celda por celda contra una captura del tablero de Zoho, como si lo estaban
# las del 2 y el 6 de noviembre. Con este export no llego ninguna captura. Van
# calculadas del propio corte, asi que esta comprobacion vale lo que vale —
# detecta que el .json cambie por su cuenta, NO que el repo discrepe de Zoho.
# Ese contraste vive en `verifica-contra-tablero.py` y sigue con la
# transcripcion del 6 nov. [[feedback-metricas-derivadas-origen]]
PUB_ANTES_2026_11_22 = {
       'Marzo': (4777829.30, 82546.00, 25734.97),
       'Abril': (4856114.51, 58214.06, 26406.59),
       'Mayo': (5075266.09, 32586.00, 42283.26),
       'Agosto': (5017300.54, 49315.00, 49851.84),
       'Septiembre': (4984993.16, 67795.96, 53799.34),
       'Octubre': (4921518.85, 268639.55, 37083.82)}

# ── REEXPRESION DEL 22-NOV-2026 (export institucional, 3,675 filas) ───────
# NO trae mes nuevo —noviembre ya existia— pero reexpresa SEIS meses cerrados,
# y por primera vez las bases BAJAN:
#   · Marzo, Abril y Mayo  MRR inicio -$1,656.00 EXACTOS cada uno. El mismo
#     importe en tres meses distintos NO es redondeo; de donde sale NO ESTA
#     MEDIDO y no se inventa aqui. Mayo ademas downgrade -$1,656.00.
#   · Septiembre  MRR inicio +$1,175.00  y  churn -$2,497.00
#   · Agosto      churn -$489.00
#   · Octubre     churn $268,639.55 -> $235,976.53 (-$32,663.02) y downgrade
#     +$0.28. SEXTA vez que un mes «cerrado» se corrige A LA BAJA.
#
# El delta quedo EXPLICADO con `concilia-grc-zoho.py` ANTES de tocar esta tabla
# —CIERRA al centavo contra el delta de perdida, -$689,843.90— y la causa es la
# de siempre: 479 lineas marcadas como perdida que DESDE ENTONCES FACTURARON
# (-$657,417.52), 13 que cambiaron de monto y 2 que entraron.
# [[regla-churn-mes-vencido]]
#
# ESTA VEZ SI HAY CAPTURA, y eso cambia lo que vale esta tabla. Las del 16 nov
# iban CALCULADAS del propio corte —detectaban que el .json se moviera solo, no
# que el repo discrepara de Zoho—. Estas diez filas estan COTEJADAS CELDA POR
# CELDA contra la captura del tablero que mando Jose Manuel el 22 nov 2026, y
# el contraste completo vive en `verifica-contra-tablero.py`, que vuelve a
# APLICAR despues de seis dias sin hacerse. [[feedback-metricas-derivadas-origen]]
PUB_ANTES_2026_11_29 = {
       'Enero': (4650439.89, 74083.11, 20848.01),
       'Febrero': (4697115.10, 65589.19, 34216.37),
       'Marzo': (4776173.30, 82546.00, 25734.97),
       'Abril': (4854458.51, 58214.06, 26406.59),
       'Mayo': (5073610.09, 32586.00, 40627.26),
       'Junio': (5105407.13, 87260.00, 84204.82),
       'Julio': (4945057.29, 67261.46, 24859.88),
       'Agosto': (5017300.54, 48826.00, 49851.84),
       'Septiembre': (4986168.16, 65298.96, 53799.34),
       'Octubre': (4921518.85, 235976.53, 37084.10)}

# ── REEXPRESION DEL 29-NOV-2026 (export institucional `GRF (2).xlsx`) ─────
# SE MUEVEN LOS DIEZ meses cerrados, los diez. No habia pasado: las
# reexpresiones anteriores tocaban dos, tres o seis. Y las bases bajan en
# ocho de los diez —mayo -$79,188.03 es la mayor— mientras octubre y enero
# suben. El movimiento NO es monotono ni en base ni en churn: marzo
# (+$1,158.00), mayo (+$2,702.00), agosto (+$258.00) y septiembre
# (+$3,952.00) SUBEN de churn mientras mayo pierde $18,873.77 de downgrade.
# Leerlo como «todo se corrige a la baja» seria falso.
#
#   · Octubre  churn $235,976.53 -> $102,812.84 (-$133,163.69). SEPTIMA vez
#     que un mes ya cerrado se corrige a la baja.
#
# El delta quedo EXPLICADO con `concilia-grc-zoho.py` ANTES de tocar esta
# tabla, que es la condicion que el propio conciliador exige: CIERRA al
# centavo contra el delta de perdida, -$390,129.27 = 336 lineas que estaban
# marcadas como perdida y DESDE ENTONCES FACTURARON (-$496,189.52) + 45 que
# pasaron a serlo (+$107,750.81) + 3 de monto + 2 clientes que desaparecieron
# (-$1,198.00). [[regla-churn-mes-vencido]]
#
# CINCO CLIENTES DESAPARECIERON del export —ZD - Avagic ($1,029.00),
# promovedades ($169.00) y tres sin perdida—. El conciliador lo llama «la otra
# trampa» y con razon, pero las fuentes son un SNAPSHOT semanal: una fila que
# falta hoy puede volver el viernes. Queda medido y fechado aqui, no escalado.
# [[feedback-fuentes-semanales-snapshot]]
#
# LO QUE HACE FUERTE A ESTA TABLA: las diez filas coinciden con DOS origenes
# independientes —la captura del tablero del 29 nov que mando Jose Manuel, y
# la serie que `gen-grc-zoho.py` CALCULA fila por fila del archivo—. No es que
# una se copiara de la otra: el contraste completo lo corre
# `verifica-contra-tablero.py`, que con este corte vuelve a APLICAR y pasa en
# sus tres secciones. [[feedback-metricas-derivadas-origen]]
#
# ── 6 DIC 2026 · `GRF.2026-12-06.xlsx` ───────────────────────────────────────
# 40,469 filas = 3,679 por mes x 11 (eran 3,689: -10 clientes). Se movieron
# CINCO meses y SOLO cinco —mayo, junio, julio, octubre y noviembre—, al reves
# de la semana pasada que movio los once.
#
#   · Mayo     base y churn +$489.00 (DINERIA)
#   · Junio    base +$195.00, churn y downgrade quietos
#   · Julio    base -$3,252.00 y downgrade -$2,352.00 (SYCA)
#   · Octubre  churn $102,812.84 -> $99,591.50 y downgrade -$1,959.00.
#     OCTAVA vez que un mes ya cerrado se corrige a la baja, y la mas pequena
#     de las ocho: -$5,180.34.
#
# NO ES MONOTONO, otra vez: mayo SUBE de churn y noviembre SUBE $8,251.92 de
# downgrade mientras pierde $255,228.22 de churn.
#
# El delta quedo EXPLICADO con `concilia-grc-zoho.py` ANTES de tocar esta
# tabla: CIERRA al centavo, -$185,569.52 = 68 lineas que facturaron
# (-$172,933.24) + 4 de monto (-$13,125.28) + 1 que paso a perdida (+$489.00).
#
# CUATRO CLIENTES DESAPARECIERON del export —M LACS GRUP, Bebiendo, Alterra -
# Terra Park y GWEP (Cumbres Herradura)—, los CUATRO con perdida $0.00. Queda
# medido y fechado, no escalado: las fuentes son un snapshot semanal.
# [[feedback-fuentes-semanales-snapshot]]
#
# Y LO QUE HACE FUERTE A ESTA TABLA HOY SON TRES ORIGENES, no dos: la captura
# del tablero del 6 dic, esta serie que el generador calcula del institucional,
# y el export FILTRADO del AAA cargado por la manana, que reproduce las once
# perdidas al centavo. Tres extracciones, el mismo centavo.
PUB = {
       'Enero': (4651828.89, 74083.11, 20848.01),
       'Febrero': (4688453.10, 65589.19, 34218.75),
       'Marzo': (4713560.29, 83704.00, 26714.47),
       'Abril': (4781912.71, 57056.06, 25917.59),
       'Mayo': (4994911.06, 35777.00, 21753.49),
       'Junio': (5037419.93, 86516.31, 77891.80),
       'Julio': (4881959.57, 67262.15, 23518.50),
       'Agosto': (4962547.39, 49084.00, 43033.82),
       'Septiembre': (4948554.79, 69250.96, 53799.34),
       'Octubre': (4925167.46, 99591.50, 38364.35)}

# Lo anterior, para que el cambio sea auditable. Solo los CINCO que se movieron
# (noviembre no esta en PUB: es el mes vivo).
PUB_ANTES_2026_12_06 = {
       'Mayo': (4994422.06, 35288.00, 21753.49),
       'Junio': (5037224.93, 86516.31, 77891.80),
       'Julio': (4885211.57, 67262.15, 25870.50),
       'Octubre': (4925167.46, 102812.84, 40323.35)}
for m in SER:
    p = PUB.get(m['mes'])
    if not p:
        continue
    prueba('%-11s MRR inicio' % m['mes'], abs(m['mrrInicio'] - p[0]) < 1, f_(m['mrrInicio']))
    if p[1] is not None:
        prueba('%-11s churn' % m['mes'], abs(m['churn'] - p[1]) < 1, f_(m['churn']))
    prueba('%-11s downgrade' % m['mes'], abs(m['downgrade'] - p[2]) < 1, f_(m['downgrade']))

print()
print('=== 6 · NINGUNA DESMENTIDA DENTRO DE LO VERIFICADO ===')
coladas = [f for f in F if f['verificacion'] == 'baja'
           and f['enCartera'] and f['estadoBase'] in ('activo', 'en_riesgo') and f['firma']]
prueba('ninguna cuenta viva con la firma cuenta como baja', not coladas, '%d' % len(coladas))
bajas = [f for f in F if f['verificacion'] == 'baja' and esChurn(f)]
print('  las %d bajas verificadas, una por una:' % len(bajas))
for f in sorted(bajas, key=lambda x: -x['perdida']):
    print('    %-8s %-34s %-12s %3d meses  %s'
          % (f['consecutivo'] or '—', f['cliente'][:34], f['estadoBase'], f['meses'], f_(f['perdida'])))

print()
print('=== 8 · LOS MESES CERRADOS NO DECLARAN VERIFICACION ===')
cerr = [m for m in SER if m['cerrado']]
prueba('ningun mes cerrado declara grcVerificado',
       all(m['grcVerificado'] is None for m in cerr),
       '%d meses' % len(cerr))
prueba('ningun mes cerrado declara canastas en cero',
       all(m['churnBaja'] is None and m['churnViva'] is None
           and m['churnSinVerificar'] is None for m in cerr))
prueba('el mes vivo SI declara verificacion', vivo['grcVerificado'] is not None,
       '%.1f%%' % vivo['grcVerificado'])

print()
print('=== 9 · EL CORTE POR ASESOR CIERRA ===')
fuera = [x for x in D['porAsesor'] if x.get('fueraDeCartera')]
prueba('existe el renglon de lo que esta fuera de la cartera', len(fuera) == 1,
       '%s filas por %s' % (format(fuera[0]['n'], ',') if fuera else '?',
                            f_(fuera[0]['perdida']) if fuera else '?'))
prueba('ningun renglon quedo con la etiqueta cruda «(sin dato)»',
       not [x for x in D['porAsesor'] if x['clave'] == '(sin dato)'])

print()
print('=== 7 · EL OBJETIVO POR RANGO REPRODUCE EL TOPE ===')
for r in D['porRango']:
    if r['objetivo'] is None:
        continue
    esperado = r['mrrInicio'] * r['objetivo'] / 100.0
    prueba('%-21s tope = MRR x objetivo' % r['clave'], abs(esperado - r['montoMaximo']) < 0.01,
           f_(r['montoMaximo']))

print()
print('=== 10 · LAS DOCE COLUMNAS DEL EXPORT LLEGAN AL DETALLE ===')
# El detalle es el archivo que compartio direccion. Si una columna del export no
# viaja hasta la fila, la pestana «Detalle» deja de ser el detalle y vuelve a ser
# un resumen — que es justo lo que este modulo vino a dejar de ser.
DOCE = [('Cliente', 'cliente'), ('clasificacion_cliente', 'clasif'),
        ('Facturas_2026', 'facturas'), ('Meses Activo', 'meses'),
        ('Importe Acumulado Recurrente', 'acumulado'),
        ('MRR Inicio Contrato (BCY)', 'mrrIni'), ('MRR Fin Contrato (BCY)', 'mrrFin'),
        ('Ingreso Ganado Contrato (BCY)', 'ganado'), ('Movimiento MRR', 'movimiento'),
        ('Ingreso Perdido Contrato (BCY) Real', 'perdida'),
        ('Ingreso Perdido Contrato (BCY) Fraude-Reestructura', 'fraude'),
        ('Rango MRR Fin Contrato', 'rango')]
for etq, k in DOCE:
    presentes = sum(1 for f in F if k in f)
    conDato = sum(1 for f in F if f.get(k) not in (None, ''))
    prueba('%-50s en las %s filas' % (etq, format(len(F), ',')), presentes == len(F),
           '%s con dato' % format(conDato, ','))
prueba('el detalle NO se recorta: van las %s filas' % format(len(F), ','), len(F) == M['filas'])

print()
print('=== LO QUE VERA LA PANTALLA ===')
print('  MRR inicio            %14s' % f_(ini))
print('  GRC publicado         %13.1f%%   (%s de perdida)' % (vivo['grcMensual'], f_(per)))
print('  GRC sin desmentidas   %13.1f%%' % vivo['grcSinDesmentidas'])
print('  GRC verificado        %13.1f%%   (%s)' % (vivo['grcVerificado'], f_(baja + down)))
print('  promedio historico    %13.1f%%   (%d meses cerrados)'
      % (sum(m['grcMensual'] for m in cerr) / len(cerr), len(cerr)))

print()
if fallas:
    print('*** %d de %d PRUEBAS FALLARON ***' % (len(fallas), corridas[0]))
    for x in fallas:
        print('    -', x)
    raise SystemExit(1)
print('=== LAS %d PRUEBAS PASAN ===' % corridas[0])
