# -*- coding: utf-8 -*-
u"""Concilia el reporte entregado de IML · Instituto Medico Langle (F42,
   CID 79648) ANTES de publicarlo.

   Por que existe
   --------------
   El reporte trae su rejilla EMBEBIDA en un `const D = {...}` y Chart.js
   dibuja TODAS las graficas y TODAS las tablas desde ahi. Eso significa que
   las tablas cierran por construccion y que lo unico que puede mentir es la
   PROSA: los rotulos, los superlativos y los porcentajes que alguien tecleo.
   Aqui se recalcula cada afirmacion contra la serie.
   [[feedback-metricas-derivadas-origen]]

   Y hay una segunda mitad que ninguna suma del archivo caza: el estado de la
   cuenta vive en NUESTRAS fuentes. Dos alertas abiertas, 15 tickets cerrados,
   la adopcion medida y —sobre todo— una cuenta de Chatwoot que el origen no
   pudo leer. El reporte llama «debilidad» al chat con 42 mensajes sin decir
   que la cuenta que carga el volumen no se pudo medir.
   [[callpicker-chat-fuente]] · [[alertas-cliente]]

   USO
   ---
       python -I scripts/concilia-auditoria-iml.py [ruta.html]

   Acepta una ruta para poder PROBAR que sabe fallar sobre una copia rota, sin
   tocar el documento publicado. [[feedback-probar-al-reves]]
"""
import io
import json
import os
import re
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8',
                              line_buffering=True)

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(
    RAIZ, 'public', 'auditorias', 'Auditoria-IML-2026.html')

fallas = []
avisos = []


def ok(cond, etq, detalle=u''):
    print(u'  %-58s %s  %s' % (etq[:58], u'OK ' if cond else u'** NO CIERRA',
                               detalle))
    if not cond:
        fallas.append(etq)


def nm(etq, porque):
    print(u'  %-58s %s  %s' % (etq[:58], u'NO MEDIBLE', porque))
    avisos.append(u'NO MEDIBLE · %s — %s' % (etq, porque))


def cerca(a, b, tol=0.6):
    return abs(a - b) <= tol


def exige_nota(marca, etq):
    u"""Un hallazgo que nace de los DATOS (una tabla que no cuadra, una
       lectura que fallo en el origen) no desaparece al corregir el texto: se
       declara en una nota. Asi que en el documento PUBLICADO la ausencia de
       esa nota no es un aviso pendiente, es una REGRESION — alguien volvio a
       publicar el entregado y el documento afirma otra vez lo que no cierra,
       sin decirlo. Se mira sobre el texto SIN recortar.
       [[auditoria-modulo]]"""
    if not publicado:
        return False
    ok(marca in crudo, u'el publicado conserva la nota de %s' % etq,
       u'' if marca in crudo else u'LA NOTA DESAPARECIO')
    return True


def mediana(xs):
    s = sorted(xs)
    n = len(s)
    return s[n // 2] if n % 2 else (s[n // 2 - 1] + s[n // 2]) / 2.0


print(u'\n  CONCILIACION · IML · INSTITUTO MEDICO LANGLE (F42 · CID 79648)')
print(u'  ' + u'=' * 70)
print(u'  documento: %s' % DOC)

crudo = io.open(DOC, encoding='utf-8').read()

# LAS NOTAS SE RECORTAN ANTES DE BUSCAR, Y SE EXIGEN EN EL PUBLICADO. Una nota
# que avisa de «dice martes y mide miercoles» contiene las dos palabras que el
# detector persigue: sin recortarla, el candado se dispara solo para siempre.
publicado = u'<!--PUBLICADO:SAC:' in crudo
n_notas = len(re.findall(r'<!--NOTA:INICIO-->', crudo))
html = re.sub(r'(?s)<!--NOTA:INICIO-->.*?<!--NOTA:FIN-->', u' ', crudo)

# ── 0 · LA MAQUETA NO SE ROMPE ────────────────────────────────────────────
if publicado:
    ok(n_notas >= 3, u'el documento publicado conserva sus notas de '
       u'conciliacion', u'%d' % n_notas)
else:
    print(u'  %-58s %s  %s' % (u'notas de conciliacion', u'(entregado)',
                               u'es el documento tal como lo entregaron.'))

for etq in ('div', 'section', 'table'):
    a = len(re.findall(r'<%s[\s>]' % etq, html))
    c = len(re.findall(r'</%s>' % etq, html))
    ok(a == c, u'las etiquetas <%s> abren y cierran igual' % etq,
       u'%d / %d' % (a, c))

# ── 1 · LA REJILLA EMBEBIDA ───────────────────────────────────────────────
print(u'\n  --- LO QUE EL ARCHIVO TRAE DENTRO')
m = re.search(r'const D = (\{.*?\});\s*$', html, re.S | re.M)
if not m:
    print(u'  *** NO SE ENCUENTRA `const D` — sin rejilla no se concilia nada.')
    raise SystemExit(1)
# El origen escribe `NaN` en una celda (un destino con 0 ofrecidas): es JS
# valido y Python lo acepta, pero se deja dicho para que nadie lo "arregle".
D = json.loads(m.group(1))
ok(True, u'la rejilla `const D` se leyo', u'%d claves' % len(D))

M = D['month']
TOT = sum(M['n'])
CONT, PERD = sum(M['cont']), sum(M['perd'])
MENU, BUZ = sum(M['menu']), sum(M['buz'])
MINS, SAL, SALC = sum(M['mins']), sum(M['sn']), sum(M['sc'])

# ── LOS CUATRO DESENLACES CIERRAN ─────────────────────────────────────────
print(u'\n  --- EL EMBUDO: LAS CUATRO PARTES CONTRA EL TOTAL')
ok(TOT == 12378, u'entrantes = 12,378 (cabecera y KPI)', u'%d' % TOT)
ok(CONT + PERD + MENU + BUZ == TOT,
   u'contestadas + perdidas + menu + buzon = las entrantes',
   u'%d+%d+%d+%d = %d' % (CONT, PERD, MENU, BUZ, TOT))
ok(CONT == 10021 and cerca(CONT / float(TOT) * 100, 81.0, 0.05),
   u'KPI · 81.0% contestadas (10,021)',
   u'%d · %.2f%%' % (CONT, CONT / float(TOT) * 100))
ok(PERD == 2095 and cerca(CONT and PERD / float(TOT) * 100, 16.9, 0.05),
   u'KPI · 16.9% perdidas (2,095)',
   u'%d · %.2f%%' % (PERD, PERD / float(TOT) * 100))
ok(MENU == 183 and BUZ == 79, u'KPI · +183 abandono en menu, +79 buzon',
   u'%d / %d' % (MENU, BUZ))
ok(MINS == 27552, u'KPI · 27,552 minutos de conversacion entrante',
   u'%d' % MINS)
ok(SAL == 5742, u'cabecera · 5,742 salientes', u'%d' % SAL)
ok(cerca(SALC / float(SAL) * 100, 61.1, 0.05),
   u'§10 · 61.1% de salientes conectadas',
   u'%.2f%%' % (SALC / float(SAL) * 100))

# ── 2 · MES ───────────────────────────────────────────────────────────────
print(u'\n  --- MES')
i_ene, i_feb = M['m'].index('2026-01'), M['m'].index('2026-02')
i_mar, i_oct = M['m'].index('2026-03'), M['m'].index('2026-10')
cerr = range(i_ene, i_oct + 1)          # ene–oct: el periodo CERRADO

tasas = [M['perd'][i] / float(M['n'][i]) * 100 for i in cerr]
ok(cerca(min(tasas), 13.8, 0.05) and cerca(max(tasas), 19.7, 0.05),
   u'§2 · rango ene-oct de 13.8% (oct) a 19.7% (may)',
   u'%.2f%% – %.2f%%' % (min(tasas), max(tasas)))
ok(tasas.index(min(tasas)) == i_oct and tasas.index(max(tasas))
   == M['m'].index('2026-05'),
   u'§2 · y el minimo ES octubre y el maximo ES mayo')

# EL PROMEDIO DEL PERIODO CERRADO, POR LAS DOS LECTURAS. Un promedio de tasas
# y una tasa del agregado no son lo mismo, y aqui NINGUNA de las dos da el
# 17.0% que el documento publica. [[feedback-cero-sin-medicion]]
pond = sum(M['perd'][i] for i in cerr) / float(sum(M['n'][i] for i in cerr)) * 100
simple = sum(tasas) / len(tasas)
pub_prom = re.search(r'Promedio del periodo cerrado: ([\d.]+)%', html)
pub_prom = float(pub_prom.group(1)) if pub_prom else None
if pub_prom is None:
    nm(u'el promedio del periodo cerrado', u'no se halla en el documento.')
elif not (cerca(pub_prom, pond, 0.05) or cerca(pub_prom, simple, 0.05)):
    avisos.append(
        u'EL «PROMEDIO DEL PERIODO CERRADO» DICE %.1f%% Y MIDE %.1f%%. Las dos '
        u'lecturas posibles dan lo mismo y ninguna es la publicada: ponderado '
        u'(perdidas/entrantes de ene-oct) %.2f%% y promedio simple de las diez '
        u'tasas %.2f%%. Ademas el KPI de la portada ya dice 16.9%% para el '
        u'periodo completo, asi que el documento se contradice consigo mismo '
        u'por una decima. Se corrige el texto a 16.9%%.'
        % (pub_prom, pond, pond, simple))
    print(u'  %-58s %s  dice %.1f, mide %.2f'
          % (u'§2 · promedio del periodo cerrado', u'SE CORRIGE',
             pub_prom, pond))
else:
    ok(True, u'§2 · promedio del periodo cerrado',
       u'%.2f%%' % pond)

ok(M['n'][i_mar] == 1420 and M['n'][i_oct] == 961,
   u'H7 · 1,420 entrantes en marzo y 961 en octubre',
   u'%d / %d' % (M['n'][i_mar], M['n'][i_oct]))
ok(cerca(round((M['n'][i_oct] - M['n'][i_mar]) / float(M['n'][i_mar]) * 100),
         -32, 0.5), u'H7 · la caida mar-oct es del -32%',
   u'%.1f%%' % ((M['n'][i_oct] - M['n'][i_mar]) / float(M['n'][i_mar]) * 100))

# LOS DOS PROMEDIOS DE H7: el primero cuadra, el segundo no.
pr1 = sum(M['n'][i] for i in range(i_ene, i_mar + 1)) / 3.0
pr2 = sum(M['n'][i] for i in range(M['m'].index('2026-07'), i_oct + 1)) / 4.0
ok(cerca(round(pr1), 1290, 0.5), u'H7 · promedio ene-mar de 1,290/mes',
   u'%.1f' % pr1)
pub_pr2 = re.search(r'contra ([\d,]+)/mes en jul–oct', html)
pub_pr2 = int(pub_pr2.group(1).replace(',', '')) if pub_pr2 else None
if pub_pr2 is None:
    nm(u'H7 · el promedio jul-oct', u'no se halla en el documento.')
elif abs(pub_pr2 - pr2) > 1:
    avisos.append(
        u'H7 · EL PROMEDIO JUL-OCT DICE %s/MES Y MIDE %.0f/MES. Los '
        u'cuatro meses son %s, suman %d y dan %.2f. La conclusion (el volumen '
        u'baja) no se mueve, pero la cifra que la sostiene esta %.0f llamadas '
        u'por debajo de lo que dice la rejilla. Se corrige a %.0f.'
        % (format(pub_pr2, ','), pr2,
           u' + '.join(str(M['n'][i]) for i in
                       range(M['m'].index('2026-07'), i_oct + 1)),
           sum(M['n'][i] for i in range(M['m'].index('2026-07'), i_oct + 1)),
           pr2, pr2 - pub_pr2, pr2))
    print(u'  %-58s %s  dice %s, mide %.0f'
          % (u'H7 · promedio jul-oct', u'SE CORRIGE',
             format(pub_pr2, ','), pr2))
else:
    ok(True, u'H7 · promedio jul-oct', u'%.1f' % pr2)

# Salientes feb→oct y entrantes feb→oct, los dos -% del §10.
sal_feb, sal_oct = M['sn'][i_feb], M['sn'][i_oct]
ok(sal_feb == 950 and sal_oct == 258,
   u'§10 · salientes 950 (feb) → 258 (oct)',
   u'%d / %d' % (sal_feb, sal_oct))
ok(cerca(round((sal_oct - sal_feb) / float(sal_feb) * 100), -73, 0.5),
   u'§10 · la saliente cae -73%',
   u'%.1f%%' % ((sal_oct - sal_feb) / float(sal_feb) * 100))
ok(M['n'][i_feb] == 1264 and cerca(
    round((M['n'][i_oct] - M['n'][i_feb]) / float(M['n'][i_feb]) * 100),
    -24, 0.5), u'§10 · y las entrantes solo -24% (1,264 → 961)',
   u'%.1f%%' % ((M['n'][i_oct] - M['n'][i_feb]) / float(M['n'][i_feb]) * 100))

# El rango de minutos entrantes que H10 contrapone al consumo facturado.
mn_c = [M['mins'][i] for i in cerr]
# El `≈` es OPCIONAL: el publicado cambia el rango aproximado por el
# exacto y lo pierde. Un candado que lo exige deja de medir justo cuando la
# cifra pasa a ser comprobable.
pub_min = re.search(r'≈?([\d,]+)–([\d,]+)/mes en entrantes', html)
if pub_min is None:
    nm(u'H10 · el rango de minutos entrantes', u'no se halla.')
else:
    lo, hi = (int(x.replace(',', '')) for x in pub_min.groups())
    dentro = lo <= min(mn_c) and max(mn_c) <= hi
    if not dentro:
        avisos.append(
            u'H10 · EL RANGO DE MINUTOS ENTRANTES DICE ≈%s–%s Y '
            u'MIDE %s–%s en el periodo cerrado (octubre son %d, por debajo '
            u'del piso publicado). El punto de H10 —que los minutos del '
            u'detalle no son los que descuenta la bolsa— no cambia; la '
            u'cifra se ajusta al archivo.'
            % (format(lo, ','), format(hi, ','), format(min(mn_c), ','),
               format(max(mn_c), ','), M['mins'][i_oct]))
        print(u'  %-58s %s  %s-%s medido'
              % (u'H10 · rango de minutos entrantes', u'SE CORRIGE',
                 format(min(mn_c), ','), format(max(mn_c), ',')))
    else:
        ok(True, u'H10 · rango de minutos entrantes',
           u'%s–%s' % (format(min(mn_c), ','), format(max(mn_c), ',')))

# ── 3 · SEMANA ────────────────────────────────────────────────────────────
print(u'\n  --- SEMANA')
W = D['week']
ok(len(W['wk']) == 49, u'§3 · 49 semanas', u'%d' % len(W['wk']))
ok(sum(W['n']) == TOT and sum(W['perd']) == PERD,
   u'§3 · las semanas suman las entrantes y las perdidas',
   u'%d / %d' % (sum(W['n']), sum(W['perd'])))
malr = [W['wk'][i] for i in range(len(W['wk']))
        if abs(W['r'][i] - W['perd'][i] / float(W['n'][i])) > 0.0051]
ok(not malr, u'§3 · el % de CADA semana sale de sus dos columnas',
   u', '.join(malr) or u'49 de 49')

med = mediana([r * 100 for r in W['r']])
pub_med = re.search(r'mediana semanal ([\d.]+)%', html)
ok(pub_med is not None and cerca(float(pub_med.group(1)), med, 0.05),
   u'§3 · la mediana semanal publicada es la mediana real',
   u'%.2f%% medido' % med)

for fecha, pct, perd in (('2026-09-14', 30.1, 71), ('2026-11-23', 24.7, None),
                         ('2026-03-23', 24.5, 82)):
    i = W['wk'].index(fecha)
    cond = cerca(W['r'][i] * 100, pct, 0.05)
    if perd is not None:
        cond = cond and W['perd'][i] == perd
    ok(cond, u'§3 · semana del %s: %.1f%%%s'
       % (fecha, pct, u' y %d perdidas' % perd if perd else u''),
       u'%.2f%% · %d perdidas' % (W['r'][i] * 100, W['perd'][i]))

# EL SUPERLATIVO QUE HAY QUE ORDENAR PARA COMPROBAR. El documento llama a la
# semana del 23 de marzo «la de mayor volumen del año»; es la de MAS PERDIDAS.
# [[auditoria-modulo]]
i_vol = W['n'].index(max(W['n']))
i_per = W['perd'].index(max(W['perd']))
ok(i_per == W['wk'].index('2026-03-23'),
   u'§3 · el 23 mar SI es la semana con mas perdidas (82)',
   u'%s = %d' % (W['wk'][i_per], W['perd'][i_per]))
# EL AVISO SE DISPARA POR EL TEXTO, NO POR EL DATO. Medir que el maximo esta
# en otra semana es cierto para siempre; lo que hay que detectar es que el
# DOCUMENTO siga llamandola «la de mayor volumen». Un candado que no lee el
# documento se queda en rojo despues de la correccion y se aprende a ignorar.
dice_vol = u'la semana de mayor volumen del año' in html
if dice_vol and i_vol != W['wk'].index('2026-03-23'):
    avisos.append(
        u'§3 · «LA SEMANA DE MAYOR VOLUMEN DEL AÑO» NO ES LA DEL '
        u'23 DE MARZO. Esa semana trae %d entrantes; la de mayor volumen es la '
        u'del %s con %d. Lo que el 23 de marzo SI es, y es lo que el parrafo '
        u'queria decir, es la semana con MAS PERDIDAS del año: %d, el '
        u'maximo de las 49. Se corrige el rotulo, no la cifra.'
        % (W['n'][W['wk'].index('2026-03-23')], W['wk'][i_vol], W['n'][i_vol],
           W['perd'][i_per]))
    print(u'  %-58s %s  %s=%d gana a 2026-03-23=%d'
          % (u'§3 · «la semana de mayor volumen del año»',
             u'SE CORRIGE', W['wk'][i_vol], W['n'][i_vol],
             W['n'][W['wk'].index('2026-03-23')]))

i_w1 = W['wk'].index('2025-12-29')
ok(cerca(W['r'][i_w1] * 100, 31, 0.6) and W['n'][i_w1] == 108,
   u'§3 · la primera semana llega a 31% con volumen bajo (108)',
   u'%.1f%% · %d' % (W['r'][i_w1] * 100, W['n'][i_w1]))

# ── 4 · DIA DE LA SEMANA ──────────────────────────────────────────────────
print(u'\n  --- DIA DE LA SEMANA')
Dw = D['dow']
DIAS = [u'lunes', u'martes', u'miércoles', u'jueves', u'viernes',
        u'sabado', u'domingo']
ok(sum(Dw['n']) == TOT and sum(Dw['perd']) == PERD,
   u'§4 · los siete dias suman las entrantes y las perdidas',
   u'%d / %d' % (sum(Dw['n']), sum(Dw['perd'])))
tas_d = [Dw['perd'][i] / float(Dw['n'][i]) * 100 for i in range(7)]
ok(Dw['n'][0] == max(Dw['n']) and Dw['n'][0] == 2667
   and cerca(tas_d[0], 14.2, 0.05),
   u'§4 · lunes es el mayor volumen (2,667) con 14.2%',
   u'%.2f%%' % tas_d[0])
ok(Dw['n'][6] == 310 and Dw['perd'][6] == 159 and cerca(tas_d[6], 51.3, 0.05),
   u'§4 · domingo: 51.3% sobre 310 (159 perdidas)',
   u'%.2f%%' % tas_d[6])

# EL ROTULO DEL DIA. «Sube de martes a sabado (13.6% -> 20.3%)»: el 13.6% es
# MIERCOLES, y de martes a sabado la serie NO es monotona (martes 15.5 cae a
# 13.6 el miercoles). Desde miercoles si sube sin tropiezos.
i_lo = tas_d.index(min(tas_d[:6]))
mono = all(tas_d[i] < tas_d[i + 1] for i in range(i_lo, 5))
ok(mono, u'§4 · desde el minimo de la semana la perdida sube sin '
   u'tropiezos', u'%s → sabado' % DIAS[i_lo])
pub_dia = re.search(r'La pérdida sube de (\w+) a sábado '
                    r'\(([\d.]+)% → ([\d.]+)%\)', html)
if pub_dia is None:
    nm(u'§4 · el dia donde arranca la subida', u'no se halla.')
else:
    dicho, p0, p1 = pub_dia.group(1).lower(), float(pub_dia.group(2)), \
        float(pub_dia.group(3))
    bien = (DIAS[i_lo].startswith(dicho[:4]) and cerca(p0, tas_d[i_lo], 0.05)
            and cerca(p1, tas_d[5], 0.05))
    if not bien:
        avisos.append(
            u'§4 · EL DÍA DEL QUE ARRANCA LA SUBIDA ESTÁ MAL '
            u'ROTULADO: el texto dice «de %s a sábado (%.1f%% → '
            u'%.1f%%)» y el %.1f%% es **%s**, no %s. Martes mide %.2f%% y está '
            u'POR ENCIMA del miércoles, asi que la serie no sube de martes a '
            u'sabado: sube de miércoles a sabado (%.2f%% → %.2f%%), y '
            u'eso si es monotono. Importa porque el rotulo pinta al martes como '
            u'el dia bueno de la semana cuando es el tercero peor entre semana. '
            u'Se corrige la palabra.'
            % (dicho, p0, p1, p0, DIAS[i_lo], dicho, tas_d[1], tas_d[i_lo],
               tas_d[5]))
        print(u'  %-58s %s  dice %s, el %.1f%% es %s'
              % (u'§4 · el dia del que arranca la subida',
                 u'SE CORRIGE', dicho, p0, DIAS[i_lo]))
    else:
        ok(True, u'§4 · el dia del que arranca la subida', dicho)

nm(u'§4 · «202 del domingo a la linea Procto (97 perdidas)»',
   u'la rejilla no cruza DID por dia; va como dato del origen.')

# ── 5 · HORA ──────────────────────────────────────────────────────────────
print(u'\n  --- HORA')
H = D['hour']
ok(sum(H['n']) == TOT and sum(H['perd']) == PERD,
   u'§5 · las 24 horas suman las entrantes y las perdidas',
   u'%d / %d' % (sum(H['n']), sum(H['perd'])))
ok(H['n'][7] == 310 and H['perd'][7] == 226
   and cerca(H['perd'][7] / float(H['n'][7]) * 100, 72.9, 0.05),
   u'KPI/H3 · las 7 h: 226 perdidas de 310 (72.9%)',
   u'%.2f%%' % (H['perd'][7] / float(H['n'][7]) * 100))
valle = [H['perd'][h] / float(H['n'][h]) * 100 for h in range(9, 16)]
ok(cerca(min(valle), 9.7, 0.05) and cerca(max(valle), 12.7, 0.05),
   u'§5 · valle 9-15 h entre 9.7% y 12.7%',
   u'%.2f%% – %.2f%%' % (min(valle), max(valle)))
for h, p in ((17, 20.1), (18, 24.1), (19, 27.1), (20, 40.1), (21, 47.7)):
    ok(cerca(H['perd'][h] / float(H['n'][h]) * 100, p, 0.05),
       u'§5 · punta de las %d h al %.1f%%' % (h, p),
       u'%.2f%%' % (H['perd'][h] / float(H['n'][h]) * 100))
p2022 = sum(H['perd'][20:23]) / float(sum(H['n'][20:23])) * 100
ok(p2022 > 40, u'H4 · de 20 a 22 h la perdida supera 40%',
   u'%.1f%%' % p2022)
nm(u'H3 · «Reynosa 99 de 104 a las 7 h; Procto 66 de 127»',
   u'la rejilla no cruza DID por hora; va como dato del origen.')
nm(u'H3 · «10 llamadas a las 7 h en enero, 52 en agosto»',
   u'la rejilla no cruza hora por mes; va como dato del origen.')
nm(u'§5/H3 · «la primera contestada en mediana a las 8:20 h»',
   u'no hay serie de primeras llamadas en la rejilla.')

# ── 6 · MAPA DE CALOR ─────────────────────────────────────────────────────
print(u'\n  --- MAPA DE CALOR')
N, P = D['hm_n'], D['hm_p']
ok(sum(map(sum, N)) == TOT, u'§6 · el mapa suma las 12,378',
   u'%d' % sum(map(sum, N)))
ok(sum(map(sum, P)) == PERD, u'§6 · y sus perdidas son LAS 2,095',
   u'%d' % sum(map(sum, P)))
for d in range(7):
    ok(sum(N[d]) == Dw['n'][d] and sum(P[d]) == Dw['perd'][d],
       u'§6 · la fila de %s cuadra con el dia' % DIAS[d],
       u'%d / %d' % (sum(N[d]), sum(P[d])))

# LA COLUMNA «TOTAL» DEL MAPA SOLO SUMA LAS HORAS QUE SE DIBUJAN (6-22). Es
# correcto y es invisible: un lector que compare esa columna con la grafica
# del dia encuentra dos numeros distintos para lo mismo.
VENT = range(6, 23)
brechas = []
for d in range(7):
    vn = sum(N[d][h] for h in VENT)
    vp = sum(P[d][h] for h in VENT)
    if vn:
        brechas.append((DIAS[d], vp / float(vn) * 100, tas_d[d]))
peor = max(brechas, key=lambda b: abs(b[1] - b[2]))
if abs(peor[1] - peor[2]) >= 0.5 and not exige_nota(
        u'no es el total del día', u'la columna «Total» del mapa'):
    avisos.append(
        u'§6 · LA COLUMNA «TOTAL» DEL MAPA DE CALOR NO ES EL TOTAL '
        u'DEL DÍA: suma solo las horas que la tabla dibuja (6 a 22 h), asi '
        u'que deja fuera las de 23 a 5 h. En %s la diferencia llega a %.1f '
        u'puntos (%.1f%% en la tabla contra %.1f%% en la grafica del §4). '
        u'Ninguno de los dos esta mal; lo que falta es decir cual es cual, '
        u'porque un lector que los compare concluye que uno miente.'
        % (peor[0], abs(peor[1] - peor[2]), peor[1], peor[2]))
    print(u'  %-58s %s  %s %.1f vs %.1f'
          % (u'§6 · la columna «Total» del mapa',
             u'VENTANA PARCIAL, EL DOC LO DIRA', peor[0], peor[1], peor[2]))
else:
    ok(True, u'§6 · la columna «Total» del mapa coincide con el dia')

h7 = [P[d][7] / float(N[d][7]) * 100 for d in range(6) if N[d][7]]
ok(cerca(min(h7), 57, 0.6) and cerca(max(h7), 82, 0.6),
   u'§6 · la columna de las 7 h, lunes a sabado: 57-82%',
   u'%.1f%% – %.1f%%' % (min(h7), max(h7)))
ok(cerca(P[6][8] / float(N[6][8]) * 100, 73, 0.6)
   and cerca(P[6][9] / float(N[6][9]) * 100, 95, 0.6),
   u'§6 · domingo 73% a las 8 h y 95% a las 9 h',
   u'%.1f%% / %.1f%%' % (P[6][8] / float(N[6][8]) * 100,
                         P[6][9] / float(N[6][9]) * 100))
sab_noche = sum(P[5][21:23]) / float(sum(N[5][21:23])) * 100
ok(sab_noche > 80, u'§6 · el sabado por la noche supera 80%',
   u'%.1f%%' % sab_noche)

# ── 7 · RECUPERACION ──────────────────────────────────────────────────────
print(u'\n  --- RECUPERACION')
ok(D['lostid'] == 2071 and sum(M['ln']) == D['lostid'],
   u'§7 · 2,071 perdidas identificables, y los meses las suman',
   u'%d / %d' % (D['lostid'], sum(M['ln'])))
ok(D['norec7'] == 1000 and sum(M['norec']) == D['norec7'],
   u'KPI/H1 · 1,000 no recuperadas a 7 dias, y los meses las suman',
   u'%d / %d' % (D['norec7'], sum(M['norec'])))
ok(cerca(D['norec7'] / float(D['lostid']) * 100, 48.3, 0.05),
   u'KPI/H1 · 48.3% de las identificables',
   u'%.2f%%' % (D['norec7'] / float(D['lostid']) * 100))

# LA EXCLUSION QUE EL METODO CUENTA MAL. Si las perdidas son 2,095 y las
# identificables 2,071, las que quedan fuera son 24, no 86.
fuera = PERD - D['lostid']
pub_fuera = re.search(r'(\d+) llamadas sin número identificable quedan '
                      r'fuera', html)
if pub_fuera is None:
    nm(u'§14 · las llamadas excluidas del analisis', u'no se halla.')
elif int(pub_fuera.group(1)) != fuera:
    avisos.append(
        u'§14 · EL MÉTODO DICE QUE QUEDAN FUERA %s LLAMADAS SIN '
        u'NÚMERO IDENTIFICABLE Y LA REJILLA DICE %d. Son las 2,095 '
        u'perdidas menos las 2,071 que el propio analisis declara '
        u'identificables, y coinciden exactamente con las %d perdidas del DID '
        u'«(sin número)». Las dos cifras estan en el mismo documento y '
        u'hablan de la misma exclusion, asi que una sobra: la que el analisis '
        u'uso es %d. Se corrige el metodo.'
        % (pub_fuera.group(1), fuera, fuera, fuera))
    print(u'  %-58s %s  dice %s, mide %d'
          % (u'§14 · llamadas excluidas del analisis', u'SE CORRIGE',
             pub_fuera.group(1), fuera))
else:
    ok(True, u'§14 · las llamadas excluidas del analisis',
       u'%d' % fuera)
exige_nota(u'decía <strong>86</strong> llamadas excluidas',
           u'las 86 llamadas que eran 24')

ok(cerca(D['rec_15'][2] * 100, 28, 0.6), u'§7 · a los 15 min, 28%',
   u'%.1f%%' % (D['rec_15'][2] * 100))
ok(cerca(D['rec_1440'][2] * 100, 48, 0.6), u'§7 · a las 24 h, 48%',
   u'%.1f%%' % (D['rec_1440'][2] * 100))
ok(cerca(D['rec_60'][0] * 100, 24, 0.6),
   u'§1 · 24% con devolucion conectada en la primera hora',
   u'%.1f%%' % (D['rec_60'][0] * 100))
for k in ('rec_15', 'rec_60', 'rec_240', 'rec_1440'):
    ok(D[k][2] >= max(D[k][0], D[k][1]) and D[k][2] <= D[k][0] + D[k][1],
       u'§7 · «cualquiera» esta entre el maximo y la suma (%s)' % k,
       u'%.3f vs %.3f+%.3f' % (D[k][2], D[k][0], D[k][1]))

i_abr, i_jun = M['m'].index('2026-04'), M['m'].index('2026-06')
ok(cerca(M['rec7'][i_abr] * 100, 63, 0.6)
   and cerca(M['rec7'][i_jun] * 100, 63, 0.6)
   and cerca(M['rec7'][i_oct] * 100, 37, 0.6),
   u'§7/H1 · recuperacion a 7 dias 63% (abr y jun) → 37% (oct)',
   u'%.1f / %.1f / %.1f' % (M['rec7'][i_abr] * 100, M['rec7'][i_jun] * 100,
                            M['rec7'][i_oct] * 100))
ok(cerca(M['cb1h'][i_abr] * 100, 35, 0.6)
   and cerca(M['cb1h'][i_oct] * 100, 13.5, 0.05),
   u'§7 · devolucion <=1 h: 35% (abr) → 13.5% (oct)',
   u'%.1f / %.1f' % (M['cb1h'][i_abr] * 100, M['cb1h'][i_oct] * 100))

nm(u'§7 · «58% nunca recibe intento de devolucion en 24 h»',
   u'la rejilla trae devoluciones CONECTADAS, no intentos: no se reconstruye.')
nm(u'§7 · «mediana de 12 min a la primera devolucion»',
   u'no hay serie de tiempos en la rejilla.')
nm(u'§7 · reintentos 1,773 / 105 pacientes 3+ / 1,556 unicos',
   u'son cifras por numero de paciente, que la rejilla no trae.')
nm(u'§7 · «Devolucion exitosa»: 119 en marzo → 20 en octubre',
   u'es el indicador propio de la plataforma, fuera de la rejilla.')
nm(u'KPI · 8,359 numeros distintos', u'la rejilla no trae el padron.')

# ── 8 · DIDs ──────────────────────────────────────────────────────────────
print(u'\n  --- NUMEROS (DID)')
did = D['did']
nom = [x.strip() for x in did['descripcion_numero']]
ok(sum(did['n']) == TOT, u'§8 · los DIDs suman las entrantes',
   u'%d' % sum(did['n']))
for col, tot, etq in (('cont', CONT, u'contestadas'), ('perd', PERD, u'perdidas'),
                      ('menu', MENU, u'menu'), ('buz', BUZ, u'buzon')):
    ok(sum(did[col]) == tot, u'§8 · y sus %s son las del embudo' % etq,
       u'%d / %d' % (sum(did[col]), tot))

reales = [i for i, k in enumerate(nom) if k != u'(sin número)']
ok(len(reales) == 16, u'§8 · 16 numeros activos (sin contar «(sin '
   u'número)»)', u'%d' % len(reales))
top6 = sorted(did['n'], reverse=True)[:6]
ok(cerca(sum(top6) / float(TOT) * 100, 95, 0.6),
   u'§8 · seis numeros concentran el 95% del trafico',
   u'%.2f%%' % (sum(top6) / float(TOT) * 100))

MUERTOS = [u'julieta', u'varices', u'Linea Doctor Gilberto', u'McAllen; Texas',
           u'facturacion', u'Rodilla Artikular']
idx = [nom.index(k) for k in MUERTOS]
mn_ = sum(did['n'][i] for i in idx)
mc_ = sum(did['cont'][i] for i in idx)
ok(mn_ == 481 and mc_ == 30,
   u'KPI/H2 · los seis sin atencion: 481 llamadas, 30 contestadas',
   u'%d / %d · %.1f%%' % (mn_, mc_, mc_ / float(mn_) * 100))
for k, c, n in ((u'julieta', 0, 89), (u'varices', 0, 67),
                (u'Linea Doctor Gilberto', 1, 22), (u'McAllen; Texas', 0, 8),
                (u'facturacion', 15, 208), (u'Rodilla Artikular', 14, 87)):
    i = nom.index(k)
    ok(did['cont'][i] == c and did['n'][i] == n,
       u'H2 · %s: %d contestadas de %d' % (k, c, n),
       u'%d / %d' % (did['cont'][i], did['n'][i]))
ok(did['buz'][nom.index(u'facturacion')] == 74,
   u'H2 · facturacion manda 74 a buzon',
   u'%d' % did['buz'][nom.index(u'facturacion')])
# Las dos primeras del resumen se citan como «perdidas/total»; Gilberto como
# 21/22. Se comprueba la OTRA lectura del mismo parentesis.
ok(did['perd'][nom.index(u'julieta')] == 89
   and did['perd'][nom.index(u'varices')] == 67
   and did['perd'][nom.index(u'Linea Doctor Gilberto')] == 21,
   u'§1 · julieta 89/89, varices 67/67, Gilberto 21/22 perdidas')
nm(u'H2 · «aportan 270 de las 1,000 no recuperadas»',
   u'la rejilla no cruza DID con recuperacion.')

# ── 9 · DESTINOS ──────────────────────────────────────────────────────────
print(u'\n  --- DESTINOS Y EXTENSIONES')
A = D['agents']
dest = A['destination_data_1']
ok(sum(A['ans']) == CONT,
   u'§9 · los destinos suman LAS 10,021 contestadas',
   u'%d' % sum(A['ans']))

# LAS TRES COLUMNAS QUE NO CIERRAN. Se miden y se declaran; no se maquillan.
sin_dest = PERD - sum(A['lost'])
ok(sin_dest == 797 and cerca(sin_dest / float(PERD) * 100, 38, 0.6),
   u'H5 · 797 perdidas sin destino = 2,095 - las de los destinos (38%)',
   u'%d · %.1f%%' % (sin_dest, sin_dest / float(PERD) * 100))
huecos = []
if sum(A['mins']) != MINS:
    huecos.append(u'%s minutos contra los %s del embudo (faltan %d)'
                  % (format(int(sum(A['mins'])), ','), format(MINS, ','),
                     MINS - int(sum(A['mins']))))
if sum(A['out']) != SAL:
    huecos.append(u'%s salientes contra las %s (faltan %d)'
                  % (format(int(sum(A['out'])), ','), format(SAL, ','),
                     SAL - int(sum(A['out']))))
pub_ev = re.search(r'De ellas, (\d+) positivas \(([\d.]+)%\) y (\d+) negativas',
                   html)
pub_tot_ev = re.search(r'Solo <b>(\d+) de ([\d,]+) contestadas \(([\d.]+)%\)',
                       html)
ev_pos, ev_neg = int(sum(A['pos'])), int(sum(A['neg']))
if pub_ev and (int(pub_ev.group(1)) != ev_pos
               or int(pub_ev.group(3)) != ev_neg):
    huecos.append(u'%d evaluaciones positivas y %d negativas contra las %s y %s '
                  u'que cita el texto (faltan %d en total)'
                  % (ev_pos, ev_neg, pub_ev.group(1), pub_ev.group(3),
                     int(pub_ev.group(1)) + int(pub_ev.group(3))
                     - ev_pos - ev_neg))
if huecos and not exige_nota(
        u'no cierra contra los totales del propio reporte en tres columnas',
        u'la tabla de destinos'):
    avisos.append(
        u'§9 · LA TABLA DE DESTINOS NO CIERRA EN TRES COLUMNAS, Y SE '
        u'PUBLICA CON LA DIFERENCIA DICHA: suma %s. Las contestadas SI cuadran '
        u'exactamente (%s), asi que no es un destino que falte: son llamadas '
        u'con desenlace registrado y sin destino asignado, lo mismo que H5 '
        u'cuenta como las 797 perdidas sin destino. Es menos del 0.5%% en cada '
        u'columna y no mueve ninguna conclusion, pero un reparto que no cierra '
        u'y no se declara se lee como completo.'
        % (u'; '.join(huecos), format(CONT, ',')))
    print(u'  %-58s %s  %d columna(s)'
          % (u'§9 · la tabla de destinos', u'NO CIERRA, EL DOC LO DIRA',
             len(huecos)))
else:
    ok(True, u'§9 · la tabla de destinos cierra en todas sus columnas')

i_h = dest.index('Humberto')
ok(A['ans'][i_h] == 4196 and cerca(A['ans'][i_h] / float(CONT) * 100, 42, 0.6),
   u'H6 · Humberto: 4,196 contestadas (42%)',
   u'%.2f%%' % (A['ans'][i_h] / float(CONT) * 100))
ok(cerca(A['mins'][i_h] / float(MINS) * 100, 40, 0.6),
   u'H6 · 10,936 minutos, el 40% del tiempo',
   u'%.1f%%' % (A['mins'][i_h] / float(MINS) * 100))
ok(A['out'][i_h] == 2870 and cerca(A['out'][i_h] / float(SAL) * 100, 50, 0.6),
   u'H6 · 2,870 de las 5,742 salientes (50%)',
   u'%.2f%%' % (A['out'][i_h] / float(SAL) * 100))
ok(cerca(A['lost'][i_h] / float(A['offered'][i_h]) * 100, 5.8, 0.05),
   u'H6 · y su tasa de perdida es 5.8%',
   u'%.2f%%' % (A['lost'][i_h] / float(A['offered'][i_h]) * 100))
ok(cerca(min(D['hum_share']) * 100, 33, 0.6)
   and cerca(max(D['hum_share']) * 100, 47, 0.6)
   and D['hum_share'].index(min(D['hum_share'])) == 0
   and D['hum_share'].index(max(D['hum_share'])) == 10,
   u'§9 · su participacion va de 33% (enero) a 47% (noviembre)',
   u'%.1f%% – %.1f%%' % (min(D['hum_share']) * 100,
                              max(D['hum_share']) * 100))
ok(cerca(A['ejc'][i_h] / float(A['ans'][i_h]) * 100, 87, 0.6),
   u'§9 · «ejecutivo colgo» en 87% de las de Humberto',
   u'%.1f%%' % (A['ejc'][i_h] / float(A['ans'][i_h]) * 100))

i_ap = dest.index(u'Atención al paciente')
ok(A['lost'][i_ap] == 253 and A['offered'][i_ap] == 895
   and cerca(A['lost'][i_ap] / float(A['offered'][i_ap]) * 100, 28.3, 0.05),
   u'H4 · «Atencion al paciente» pierde 28.3% (253 de 895)',
   u'%.2f%%' % (A['lost'][i_ap] / float(A['offered'][i_ap]) * 100))

i_v = dest.index('Valeria')
ok(A['neg'][i_v] == 14 and A['pos'][i_v] + A['neg'][i_v] == 38,
   u'§9 · Valeria: 14 negativas de 38 calificaciones',
   u'%.0f%%' % (A['neg'][i_v] / (A['pos'][i_v] + A['neg'][i_v]) * 100))
ok(A['pos'][dest.index('Michell')] == 97
   and A['pos'][dest.index('Mariana')] == 69,
   u'§9 · Michell 97 positivas y Mariana 69')
ok(cerca(sum(A['ejc']) / float(CONT) * 100, 59.6, 0.05),
   u'§9 · 59.6% termina en «ejecutivo colgo, sin evaluacion»',
   u'%.2f%%' % (sum(A['ejc']) / float(CONT) * 100))
if pub_tot_ev:
    ok(cerca(float(pub_tot_ev.group(3)),
             int(pub_tot_ev.group(1)) / float(CONT) * 100, 0.05),
       u'§9 · la cobertura de encuesta sale de sus dos cifras',
       u'%s de %s = %.2f%%' % (pub_tot_ev.group(1), pub_tot_ev.group(2),
                               int(pub_tot_ev.group(1)) / float(CONT) * 100))

# LOS ASISTENTES: el conjunto esta bien pinchado por las 641 contestadas, y el
# PORCENTAJE que lo acompaña no sale de ninguna division de ese conjunto.
ast = [i for i, k in enumerate(dest) if u'Asistente' in k]
a_ans, a_lost = sum(A['ans'][i] for i in ast), sum(A['lost'][i] for i in ast)
a_off = sum(A['offered'][i] for i in ast)
ok(len(ast) == 5 and a_ans == 641,
   u'H9 · cinco destinos «Asistente» que atienden 641 llamadas',
   u'%d destinos · %d' % (len(ast), a_ans))
a_real = a_lost / float(a_off) * 100
# EL PATRON VA ANCLADO. Un `([\d.]+)% de pérdida` suelto caza siete frases del
# documento que hablan de OTROS porcentajes, y el guion acaba corrigiendo el
# 14.2% de los lunes. Se buscan los tres sitios de los asistentes y nada mas.
pub_ast = (re.findall(r'641 llamadas con ([\d.]+)% de pérdida', html)
           + re.findall(r'buen desempeño \(([\d.]+)% de pérdida\)',
                        html))
ok(len(pub_ast) == 3, u'H9 · los tres sitios que publican esa perdida',
   u'%d: %s' % (len(pub_ast), u', '.join(pub_ast)))
malos_ast = [p for p in pub_ast if not cerca(float(p), a_real, 0.05)]
if malos_ast:
    avisos.append(
        u'H9/§9/FODA · LA PÉRDIDA DE LOS ASISTENTES DICE %s%% EN '
        u'%d LUGARES Y MIDE %.1f%%. El conjunto es el correcto —las 641 '
        u'contestadas lo pinchan exactamente— y la cuenta es %d perdidas '
        u'sobre %d ofrecidas. La conclusion no se mueve: %.1f%% sigue siendo '
        u'cuatro veces mejor que el 16.9%% de la cuenta, y la recomendacion de '
        u'EXTENDER el asistente a las 7 h, la noche y el domingo se sostiene '
        u'igual. Pero es la cifra con la que se defiende esa recomendacion y '
        u'estaba %.1f puntos por debajo de lo real. Se corrige en los tres '
        u'lugares.'
        % (malos_ast[0], len(malos_ast), a_real, a_lost, a_off, a_real,
           a_real - float(malos_ast[0])))
    print(u'  %-58s %s  dice %s%%, mide %.2f%% (%d sitios)'
          % (u'H9 · la perdida de los destinos «Asistente»', u'SE CORRIGE',
             malos_ast[0], a_real, len(malos_ast)))
else:
    ok(True, u'H9 · la perdida de los destinos «Asistente»',
       u'%.2f%%' % a_real)
exige_nota(u'decía <strong>2.9%</strong> en tres lugares',
           u'la perdida corregida de los asistentes')
ok(min(A['aht'][i] for i in ast) >= 3.8
   and max(A['aht'][i] for i in ast) <= 5.5,
   u'§9 · y su AHT va de 3.8 a 5.4 min',
   u'%.1f – %.1f' % (min(A['aht'][i] for i in ast),
                          max(A['aht'][i] for i in ast)))
nm(u'H9 · «IML July Asistente pasa de 35 (ene) a 61 (oct)»',
   u'la rejilla trae los asistentes AGREGADOS por mes (48 → 78), no uno '
   u'a uno.')
nm(u'H4 · «Atencion al paciente opera casi solo de 16 a 22 h»',
   u'la rejilla no cruza destino por hora.')
nm(u'§10 · «1,330 salientes entre 8 y 9 h, 55% conecta»',
   u'la rejilla no trae salientes por hora.')
nm(u'§10 · «Alexa, Mariana y Cindy bajan desde mayo»',
   u'la rejilla no trae salientes por destino y mes.')
nm(u'FODA · «339 llamadas desde numeros +1»',
   u'la rejilla no trae el prefijo del llamante.')

# LA OPORTUNIDAD DE LAS 584: una union de franjas que se SOLAPAN, y cierra.
p_h7 = sum(P[d][7] for d in range(7))
p_noche = sum(P[d][h] for d in range(7) for h in list(range(20, 24)) + list(range(0, 7)))
p_dom_fuera = sum(P[6][h] for h in range(7, 20) if h != 7)
ok(p_h7 + p_noche + p_dom_fuera == 584,
   u'FODA · las 584 perdidas de 7 h + noche + domingo (sin solapar)',
   u'%d + %d + %d' % (p_h7, p_noche, p_dom_fuera))

# ── 10 · EL CRUCE CON NUESTRAS FUENTES ────────────────────────────────────
print(u'\n  --- EL CRUCE CON LA FUENTE, QUE NO ES OPCIONAL')
grc = json.load(io.open(os.path.join(RAIZ, 'data', 'grc-zoho.json'),
                        encoding='utf-8'))
fila = next((r for r in grc.get('filas', [])
             if str(r.get('cid')) == '79648'), None)
if fila is None:
    nm(u'el MRR institucional', u'el GRC no publica el CID 79648 en este corte.')
else:
    print(u'      GRC %s · %s · MRR %s → %s · %s'
          % (fila.get('consecutivo'), fila.get('clasif'),
             format(fila.get('mrrIni') or 0, ',.2f'),
             format(fila.get('mrrFin') or 0, ',.2f'), fila.get('movimiento')))
    ok(fila.get('asesor') == u'Fátima'
       and fila.get('consecutivo') == 'F42',
       u'el asesor y el consecutivo del GRC son los del reporte',
       u'%s · %s' % (fila.get('asesor'), fila.get('consecutivo')))
    mrr = int(round(fila.get('mrrFin') or 0))
    # NO VALE UN `in html`. La prueba al reves lo demostro: cambiar el MRR de
    # la CABECERA por el $10,299 de la ficha dejaba el guion en verde, porque
    # el FODA cita la misma cifra mas abajo y la pertenencia se cumplia igual.
    # Se LOCALIZA cada sitio que publica el MRR y se exige que todos sean el
    # del GRC. [[feedback-verificar-antes-asegurar]] · [[grc-fuente-zoho]]
    sitios = ([(u'cabecera', v) for v in re.findall(
        r'<b>Facturación mensual</b>\$([\d,]+)', html)]
        + [(u'MRR en prosa', v) for v in re.findall(
            r'MRR de \$([\d,]+)', html)])
    ok(len(sitios) >= 2, u'se localizaron los sitios que publican el MRR',
       u'%d: %s' % (len(sitios), u', '.join(u'%s=$%s' % s for s in sitios)))
    malos = [s for s in sitios if int(s[1].replace(',', '')) != mrr]
    ok(not malos, u'y TODOS publican el MRR del GRC, no el de la ficha',
       u'; '.join(u'%s dice $%s' % m for m in malos)
       or u'$%s en %d sitio(s)' % (format(mrr, ','), len(sitios)))
    ok((fila.get('movimiento') or u'') == u'MRR estable',
       u'el GRC no trae movimiento de churn ni de downgrade',
       fila.get('movimiento'))

dd = json.load(io.open(os.path.join(RAIZ, 'data', 'dids.json'),
                       encoding='utf-8'))
mios = dd['porCid'].get('79648') or []
ok(len(mios) == 16, u'nuestra fuente de DIDs tambien trae 16 numeros',
   u'%d' % len(mios))
# LA CLAVE NO SE NORMALIZA. Todo el hallazgo es que «varices» y «Varices» son
# dos numeros distintos: bajar la etiqueta a minusculas los colapsa en una sola
# clave y el candado se cae solo. Se indexa por la etiqueta TAL CUAL.
porn = dict((x['e'].strip(), x['n']) for x in mios)
v_min = [n for e, n in porn.items() if e == e.lower() and 'arices' in e]
v_may = [n for e, n in porn.items() if e != e.lower() and 'arices' in e]
ok(v_min == ['528124748822'] and v_may == ['528111071675'],
   u'§8 · «varices» y «Varices» SON dos numeros distintos',
   u'%s / %s' % (v_min, v_may))
ok(any(x['n'].startswith('1') and 'McAllen' in x['e'] for x in mios),
   u'FODA · McAllen es un numero de EE. UU.',
   next((x['n'] for x in mios if 'McAllen' in x['e']), u'?'))

tk = json.load(io.open(os.path.join(RAIZ, 'lib', 'tickets-data.json'),
                       encoding='utf-8'))
mis_tk = [t for t in tk if str(t.get('cid')) == '79648']
fallas_tk = [t for t in mis_tk if t.get('es_falla') == 'Si']
ok(len(fallas_tk) == 2,
   u'H/plan · las 2 fallas de servicio son las de nuestra fuente',
   u'; '.join(u'%s %s' % (t['apertura'][:10], t['subcategoria'])
              for t in sorted(fallas_tk, key=lambda t: t['apertura'])))
ok(any('Agente Virtual' in (t.get('subcategoria') or '')
       and t['apertura'][:7] == '2026-04' for t in mis_tk),
   u'H9 · el ticket de abril sobre «Agente Virtual (voz)» existe')
quejas = [t for t in mis_tk if 'Queja' in (t.get('subcategoria') or '')]
if quejas and not exige_nota(u'Queja o Sugerencia',
                             u'el ticket de queja en el plan de accion'):
    q = quejas[0]
    avisos.append(
        u'EL REPORTE NO MENCIONA EL TICKET QUE EL CLIENTE ESCALO. Zoho Desk '
        u'trae %d tickets de esta cuenta en 2026 y uno es «%s», prioridad %s, '
        u'abierto el %s y cerrado el %s: %s de vida. El plan de accion propone '
        u'abrir la sesion reconociendo «las 2 fallas», y la queja no esta en '
        u'esa lista. Importa por una razon de fondo: el FODA llama a esto una '
        u'«relacion delgada — 59 dias sin contacto», y con %d tickets en '
        u'el año el silencio es NUESTRO, no del cliente. (El propietario '
        u'del ticket es %s, asi que la fuente no permite decir si lo abrio el '
        u'cliente o la asesora: eso se mira en Zoho.)'
        % (len(mis_tk), q['subcategoria'], q['prioridad'], q['apertura'][:10],
           q['cierre'][:10], q['duracion'], len(mis_tk), q['propietario']))
    print(u'  %-58s %s  %s %s'
          % (u'el ticket de queja que el reporte no nombra',
             u'FALTA, VA EN EL EXPEDIENTE', q['apertura'][:10],
             q['prioridad']))
print(u'      tickets 2026 del CID: %d (todos cerrados: la fuente no trae '
      u'abiertos)' % len(mis_tk))
nm(u'los tickets ABIERTOS de la cuenta',
   u'la fuente Zoho Desk solo trae cerrados; «0 abiertos» no es un cero.')

# EL CHAT: la mitad que el reporte llamo «debilidad». Se PARSEA el arreglo, no
# se regexea: la cuenta que importa es la SEGUNDA del CID, y un `re.search`
# sobre el bloque entero devuelve los campos de la primera —que son los de la
# cuenta que SI se leyo— y convierte el hallazgo en lo contrario.
chat = io.open(os.path.join(RAIZ, 'app', 'callpicker-chat', 'chat-data.ts'),
               encoding='utf-8').read()
m_chat = re.search(r'export const CHAT_CLIENTES: ChatCliente\[\] = (\[.*?\n\])',
                   chat, re.S)
cli = None
if m_chat:
    arr = json.loads(re.sub(r',(\s*\])\s*$', r'\1', m_chat.group(1)))
    cli = next((c for c in arr if str(c.get('cid')) == '79648'), None)
if cli is None:
    nm(u'el chat de la cuenta', u'el CID no aparece en `chat-data.ts`.')
else:
    ok(cli.get('inboxesConError') == 16,
       u'FODA · las «16 bandejas con error de medicion» son las nuestras',
       u'%s de %s bandejas' % (cli.get('inboxesConError'),
                               cli.get('inboxesObservados')))
    cts = cli.get('cuentas') or []
    buena = next((c for c in cts if not c.get('lecturaRota')), None)
    rota = next((c for c in cts if c.get('lecturaRota')), None)
    ok(buena is not None
       and cerca(buena.get('crecimientoPct') or 0, -52, 0.4),
       u'FODA · y el -52% del chat es el de la cuenta que SI se leyo',
       u'%s · %s%%' % (buena and buena.get('cuenta'),
                            buena and buena.get('crecimientoPct')))
    ok(len(cts) == 2, u'el CID tiene DOS cuentas de Chatwoot, no una',
       u', '.join(u'%s (%s)' % (c.get('cuenta'), c.get('estado'))
                  for c in cts))
    rb = rota.get('respaldoMensajes') if rota is not None else None
    if rota is not None and not exige_nota(
            format(rb, ',') if rb else u'###',
            u'la cuenta de chat que no se pudo leer'):
        rp = rota.get('respaldoPeriodo')
        pct = (buena.get('mensajes') or 0) / float(
            (buena.get('mensajes') or 0) + (rb or 0)) * 100
        avisos.append(
            u'EL CHAT NO ES UNA DEBILIDAD MEDIDA: ES UNA LECTURA QUE FALLÓ. '
            u'IML tiene DOS cuentas de Chatwoot. La que el reporte describe '
            u'—«%s»— se leyo bien y trae %s mensajes con %s%%. La '
            u'otra, «%s» (cuentaId %s), vino en `%s` con `lecturaRota: true`, '
            u'y su ultimo dato fiable son %s mensajes en el corte del %s. El '
            u'origen lo dice con sus propias palabras: «el cero de origen es '
            u'de la lectura, no del cliente». Asi que el FODA publica el '
            u'%s%% como debilidad sobre el %.2f%% del trafico conocido, '
            u'mientras la cuenta que lo carga no se pudo medir. Y toca la '
            u'hipotesis central del reporte —que IML se mudo a '
            u'WhatsApp—: no la confirma, pero es la evidencia mas fuerte '
            u'que hay y estaba del otro lado del argumento. '
            u'[[callpicker-chat-fuente]]'
            % (buena.get('cuenta'), buena.get('mensajes'),
               buena.get('crecimientoPct'), rota.get('cuenta'),
               rota.get('cuentaId'), rota.get('estado'),
               format(rb, ',') if rb else u'?', rp or u'?',
               buena.get('crecimientoPct'), pct))
        print(u'  %-58s %s  %s en %s'
              % (u'la segunda cuenta de chat no se pudo leer',
                 u'VA EN EL EXPEDIENTE', format(rb, ',') if rb else u'?',
                 rp or u'?'))

# LA ADOPCION, QUE EL FODA CUENTA MAL CONTRA NUESTRA PROPIA MEDICION.
nm(u'la adopcion por modulo y las alertas abiertas',
   u'viven en Supabase: se miran con `lee-tablas-cuenta.py 79648 '
   u'adopcion_producto alertas_episodios`. Lo medido el 30 nov 2026 '
   u'(3 modulos en medio/alto y 2 alertas abiertas) va en el expediente.')
exige_nota(u'tres módulos en nivel medio o alto',
           u'la adopcion medida en el FODA')
pub_ad = re.search(r'Adopción: (\d+) de (\d+) módulos activos', html)
if pub_ad:
    avisos.append(
        u'EL FODA DICE «ADOPCIÓN: %s DE %s MÓDULOS ACTIVOS» Y EL '
        u'DOCUMENTO SE CONTRADICE A SÍ MISMO DOS PÁRRAFOS ANTES: sus '
        u'Fortalezas citan «uso alto del Panel Administrador» y sus '
        u'Oportunidades, «Integracion API en adopcion media». Nuestra propia '
        u'medicion (`adopcion_producto`, 2 sep 2026) trae tres modulos en '
        u'medio o alto —Voz VyC medio (31.4%% del plan), Integracion API '
        u'medio, Panel Administrador alto— y Voz CE en no_aplica porque un '
        u'CID tiene un solo plan de voz. Mas el chat, que existe. Es la misma '
        u'clase de contradiccion que la ficha de Ancona. Se corrige el bullet.'
        % pub_ad.groups())
    print(u'  %-58s %s  dice %s de %s'
          % (u'FODA · «1 de 6 modulos activos»', u'SE CORRIGE',
             pub_ad.group(1), pub_ad.group(2)))

# ── RESULTADO ─────────────────────────────────────────────────────────────
solo_nm = [a for a in avisos if a.startswith(u'NO MEDIBLE')]
reales_av = [a for a in avisos if not a.startswith(u'NO MEDIBLE')]
print(u'\n  === NO MEDIBLE (%d) ===' % len(solo_nm))
for a in solo_nm:
    print(u'   .. %s' % a[13:])
print(u'\n  === AVISOS (%d) ===' % len(reales_av))
for a in reales_av:
    print(u'   !! %s\n' % a)

print(u'  === RESULTADO ===')
if fallas:
    print(u'  *** %d COMPROBACION(ES) NO CIERRAN:' % len(fallas))
    for f in fallas:
        print(u'      - %s' % f)
    raise SystemExit(1)
print(u'  todas las cifras reconstruibles de la prosa salen de la rejilla.')
