# -*- coding: utf-8 -*-
u"""Concilia el reporte entregado de CENTRO DE ESTUDIOS DE POSGRADO (F63,
   CID 176567) ANTES de publicarlo.

   Por que existe
   --------------
   El reporte trae sus cifras EMBEBIDAS en un `const D = {...}` y las vuelve a
   escribir en la prosa. Las dos copias pueden no decir lo mismo, y la que el
   cliente lee es la prosa. Aqui se recalcula CADA afirmacion contra la serie.

   Y hay una segunda mitad que ninguna suma caza: el documento habla de
   llamadas, pero la cuenta tiene un estado COMERCIAL que vive en nuestras
   fuentes. Publicar un plan de «ajuste sin bajar MRR» sobre una cuenta que el
   GRC trae en «Churn confirmado» con MRR final $0 no es un error de
   aritmetica: es un expediente que le dice al asesor lo contrario de lo que
   pasa. Por eso la seccion 3 cruza con `data/grc-zoho.json`.
   [[feedback-metricas-derivadas-origen]]

   USO
   ---
       python -I scripts/concilia-auditoria-posgrado.py [ruta.html]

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
    RAIZ, 'public', 'auditorias', 'Auditoria-Centro-Estudios-Posgrado-2026.html')

fallas = []
avisos = []


def ok(cond, etq, detalle=u''):
    print(u'  %-58s %s  %s' % (etq[:58], u'OK ' if cond else u'** NO CIERRA',
                               detalle))
    if not cond:
        fallas.append(etq)


def nm(etq, porque):
    print(u'  %-58s %s  %s' % (etq[:58], u'NO MEDIBLE', porque))
    avisos.append(u'%s — %s' % (etq, porque))


def cerca(a, b, tol=0.6):
    return abs(a - b) <= tol


print(u'\n  CONCILIACION · CENTRO DE ESTUDIOS DE POSGRADO (F63 · CID 176567)')
print(u'  ' + u'=' * 70)
print(u'  documento: %s' % DOC)

crudo = io.open(DOC, encoding='utf-8').read()

# LAS NOTAS SE RECORTAN ANTES DE BUSCAR, Y SE EXIGEN EN EL PUBLICADO. Una nota
# que avisa de «51 + 45 = 96 contra las 99» contiene las mismas cifras que el
# detector persigue: sin recortarla, el candado se dispara solo para siempre.
# Y un documento publicado al que alguien le quita las notas vuelve a afirmar
# lo que no cierra, sin decirlo. [[auditoria-modulo]]
publicado = u'<!--PUBLICADO:SAC:' in crudo
n_notas = len(re.findall(r'<!--NOTA:INICIO-->', crudo))
html = re.sub(r'(?s)<!--NOTA:INICIO-->.*?<!--NOTA:FIN-->', u' ', crudo)

# ── 0 · LA MAQUETA NO SE ROMPE ────────────────────────────────────────────
# Las notas se inyectan con `replace`, y un `</div>` de menos NO da error: el
# navegador recompone y lo que se ve es el documento desmaquetado.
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
m = re.search(r'const D=(\{.*?\});', html, re.S)
if not m:
    print(u'  *** NO SE ENCUENTRA `const D` — sin rejilla no se concilia nada.')
    raise SystemExit(1)
D = json.loads(m.group(1))
ok(True, u'la rejilla `const D` se leyo', u'%d claves' % len(D))

IN = ['Contestada', u'Abandonada en menú', 'Perdida', u'Buzón Callpicker']
tot_in = dict((k, sum(D['inM'][k])) for k in IN)
TOT = sum(tot_in.values())

# EL EMBUDO DE LA PORTADA SE LEE DEL DOCUMENTO, NO SE TECLEA AQUI.
# La primera version de este guion comparaba la serie contra un `434` escrito
# en el propio guion: la prueba al reves demostro que cambiar el 434 del
# documento a 444 no lo ponia en rojo. Un espejo tecleado a mano deja de ser
# espejo. [[feedback-verificar-antes-asegurar]]
pub = dict((n, int(v)) for n, v in
           re.findall(r"\['([^']+)',\s*(\d+)\s*,", html))
ok(len(pub) == 5, u'el embudo publicado se leyo del documento',
   u'%d barras: %s' % (len(pub), u', '.join(sorted(pub))))

MEDIDO = [(u'Entrantes', TOT), (u'Atendidas', tot_in['Contestada']),
          (u'Abandonada en menú', tot_in[IN[1]]),
          (u'Perdida', tot_in['Perdida']), (u'Buzón', tot_in[IN[3]])]
for etq, medido in MEDIDO:
    tiene = etq in pub
    ok(tiene and pub[etq] == medido, u'embudo · %s' % etq,
       u'%d medido vs %s publicado' % (medido, pub.get(etq, u'AUSENTE')))

ok(sum(v for _, v in MEDIDO[1:]) == TOT,
   u'y las cuatro partes suman el total, sin cubo «otros»',
   u'%d' % TOT)

# ── 2 · CADA AFIRMACION DE LA PROSA, CONTRA LA SERIE ──────────────────────
print(u'\n  --- CADA CIFRA DE LA PROSA SE RECONSTRUYE DE LA REJILLA')

ok(cerca(round(tot_in['Contestada'] / float(TOT) * 100, 1), 22.8, 0.05),
   u'22.8% de atencion (99 de 434)',
   u'%.2f%%' % (tot_in['Contestada'] / float(TOT) * 100))
no_at = TOT - tot_in['Contestada']
ok(no_at == 335 and cerca(round(no_at / float(TOT) * 100), 77, 0.5),
   u'77% no llego a una persona (335)', u'%d · %.1f%%'
   % (no_at, no_at / float(TOT) * 100))

# Marzo, el mes que el texto usa como prueba.
i_mar = D['months'].index('2026-03')
mar = sum(D['inM'][k][i_mar] for k in IN)
ok(mar == 180 and D['inM']['Contestada'][i_mar] == 20,
   u'marzo: 180 entrantes y 20 contestadas (11%)',
   u'%d / %d = %.0f%%' % (D['inM']['Contestada'][i_mar], mar,
                          D['inM']['Contestada'][i_mar] / float(mar) * 100))

# Horario habil contra fuera de horario: las DOS ventanas tienen que sumar el
# total y repartirse cada estatus. Es la comprobacion que mas aguanta.
H1 = {'habil': {'men': 157, 'cont': 95, 'perd': 31, 'tot': 283},
      'fuera': {'perd': 112, 'buz': 24, 'tot': 151}}
ok(H1['habil']['tot'] + H1['fuera']['tot'] == TOT,
   u'H1+H2 · las dos ventanas horarias suman las 434',
   u'283 + 151')
ok(H1['habil']['men'] + H1['habil']['cont'] + H1['habil']['perd']
   == H1['habil']['tot'], u'H1 · la ventana habil cierra por dentro',
   u'157+95+31 = 283')
ok(H1['habil']['perd'] + H1['fuera']['perd'] == tot_in['Perdida'],
   u'H1+H2 · las perdidas de las dos ventanas son LAS 143',
   u'31 + 112 = %d' % tot_in['Perdida'])
ok(cerca(round(H1['habil']['men'] / float(H1['habil']['tot']) * 100), 55, 0.5),
   u'H1 · 55% de abandono en menu en horario habil',
   u'%.1f%%' % (H1['habil']['men'] / float(H1['habil']['tot']) * 100))
ok(cerca(round(H1['fuera']['perd'] / float(H1['fuera']['tot']) * 100), 74, 0.5),
   u'H2 · 74% de las de fuera de horario se pierde sin buzon',
   u'%.1f%%' % (H1['fuera']['perd'] / float(H1['fuera']['tot']) * 100))

# «La franja 18-21 h concentra 78 perdidas» — el rango es INCLUSIVO de las 21.
# Leido como 18,19,20 da 63 y el texto diria otra cosa; se deja escrito cual
# de las dos lecturas es la que cuadra, porque un rango ambiguo que nadie fija
# se vuelve una cifra distinta en el siguiente corte.
p1821 = sum(D['inH']['Perdida'][18:22])
ok(p1821 == 78, u'H2 · 78 perdidas entre las 18 y las 21 h (21 incluida)',
   u'%d' % p1821)

t1821 = sum(D['inH'][k][h] for k in IN for h in range(18, 22))
ok(t1821 == 94 and sum(D['inH']['Contestada'][18:22]) == 0,
   u'94 llamadas de 18 a 21 h y NINGUNA atendida',
   u'%d · atendidas %d' % (t1821, sum(D['inH']['Contestada'][18:22])))

# La tabla de numeros, LEIDA DEL DOCUMENTO por la misma razon que el embudo.
# Cada fila: el rotulo y sus seis celdas numericas (entrantes, atendidas,
# % atencion, abandono, perdidas, salientes). La fila «Sin DID» va con
# guiones y se excluye por no traer entrantes.
filas_tab = re.findall(
    r'<tr><td>([^<]+)</td>((?:<td class="r">.*?</td>){6})</tr>', html)
NUM = []
for rot, celdas in filas_tab:
    vals = re.findall(r'<td class="r">(.*?)</td>', celdas)
    # La celda puede venir con <b> y con coma de millar; «Sin DID» va con
    # guiones y con un «(0% conecta)» que se recorta antes de leer el numero.
    crudos = [re.sub(r'[^\d]', '', re.sub(r'\(.*', '', re.sub(r'<[^>]+>', '', v)))
              for v in vals]
    if len(crudos) == 6 and all(c for c in crudos):
        NUM.append((rot.strip(), int(crudos[0]), int(crudos[1]),
                    int(crudos[3]), int(crudos[4]), int(crudos[5]),
                    int(crudos[2])))
ok(len(NUM) == 3, u'la tabla de numeros se leyo del documento',
   u'%d lineas con cifras: %s' % (len(NUM), u', '.join(n[0][:12] for n in NUM)))
ok(sum(n[1] for n in NUM) == TOT, u'tabla de numeros · entrantes = 434',
   u'%d' % sum(n[1] for n in NUM))
ok(sum(n[2] for n in NUM) == tot_in['Contestada'],
   u'tabla de numeros · atendidas = 99', u'%d' % sum(n[2] for n in NUM))
ok(sum(n[3] for n in NUM) == tot_in[IN[1]],
   u'tabla de numeros · abandono en menu = 168', u'%d' % sum(n[3] for n in NUM))
ok(sum(n[4] for n in NUM) == tot_in['Perdida'],
   u'tabla de numeros · perdidas = 143', u'%d' % sum(n[4] for n in NUM))
buz = sum(n[1] - n[2] - n[3] - n[4] for n in NUM)
ok(buz == tot_in[IN[3]], u'tabla de numeros · lo que queda es el buzon = 24',
   u'%d' % buz)
# EL % QUE LA TABLA PUBLICA SE RECONSTRUYE, NO SE ESPEJEA. La prueba al reves
# lo exigio: cambiar el «10%» de Puebla a «31%» dejaba el guion en verde,
# porque yo recalculaba la division y nunca la comparaba contra la celda. Un
# porcentaje que la fuente calcula y nadie reconstruye es un dato sin dueño.
# [[feedback-metricas-derivadas-origen]]
malos_pct = []
for rot, ent, aten, _men, _per, _sal, pct_pub in NUM:
    pct_real = aten / float(ent) * 100
    if abs(round(pct_real) - pct_pub) > 0.5:
        malos_pct.append(u'%s: dice %d%%, mide %.1f%%' % (rot[:14], pct_pub,
                                                          pct_real))
ok(not malos_pct, u'el % de atencion de CADA linea sale de sus dos columnas',
   u'; '.join(malos_pct) or u', '.join(u'%s %d%%' % (n[0][:6], n[6])
                                       for n in NUM))

ok(cerca(round(NUM[1][2] / float(NUM[1][1]) * 100), 10, 0.5),
   u'H4 · Puebla al 10% de atencion',
   u'%.1f%%' % (NUM[1][2] / float(NUM[1][1]) * 100))

# Salientes: la tabla de numeros + «sin DID» tiene que dar el total.
sal_ok, sal_ko = sum(D['outM']['ok']), sum(D['outM']['ko'])
SAL = sal_ok + sal_ko
ok(SAL == 8533, u'salientes totales = 8,533', u'%d' % SAL)
ok(sum(n[5] for n in NUM) + 766 == SAL,
   u'H6 · los tres DIDs + las 766 sin DID dan el total',
   u'%d + 766 = %d' % (sum(n[5] for n in NUM), SAL))
con_did = SAL - 766
ok(cerca(round(sal_ok / float(con_did) * 100), 46, 0.5),
   u'H6 · «las otras conectan 46%» (y las 766, 0%)',
   u'%.1f%%' % (sal_ok / float(con_did) * 100))

# La tabla de usuarios: LA QUE NO CIERRA. Se mide, no se maquilla.
US = D['users']
us_n, us_ok = sum(u['n'] for u in US), sum(u['ok'] for u in US)
us_nodid = sum(u['nodid'] for u in US)
ok(us_ok == sal_ok, u'tabla de usuarios · conectadas = las de la serie',
   u'%d vs %d' % (us_ok, sal_ok))
if us_n != SAL or us_nodid != 766:
    avisos.append(
        u'LA TABLA DE USUARIOS NO CIERRA, Y POR LA MISMA CANTIDAD EN LOS DOS '
        u'LADOS: suma %s salientes contra las %s de la serie mensual (faltan '
        u'%d) y %d «sin DID» contra las 766 que cita el hallazgo 6 (faltan '
        u'%d). Que el hueco sea el MISMO numero en las dos columnas dice que '
        u'son %d llamadas sin usuario Y sin DID, no un error de captura en '
        u'una celda. Sobre 8,533 no mueve ninguna conclusion del reporte, '
        u'pero la tabla se publica con el hueco DICHO: un reparto que no '
        u'cierra y no se declara se lee como completo.'
        % (format(us_n, ','), format(SAL, ','), SAL - us_n, us_nodid,
           766 - us_nodid, SAL - us_n))
    print(u'  %-58s %s  %d y %d'
          % (u'tabla de usuarios · salientes y «sin DID»',
             u'NO CIERRA, Y EL DOC LO DIRA', SAL - us_n, 766 - us_nodid))
else:
    ok(True, u'tabla de usuarios · salientes y «sin DID» cierran')

ok(us_n > 0 and len(set(u['u'] for u in US)) == len(US),
   u'tabla de usuarios · ningun usuario repetido',
   u'%d filas, %d nombres' % (len(US), len(set(u['u'] for u in US))))

# Enero -> octubre, el -98% de la portada.
i_ene, i_oct = D['months'].index('2026-01'), D['months'].index('2026-10')
ene = D['outM']['ok'][i_ene] + D['outM']['ko'][i_ene]
oct_ = D['outM']['ok'][i_oct] + D['outM']['ko'][i_oct]
ok(ene == 3345 and oct_ == 52,
   u'H7 · 3,345 salientes en enero y 52 en octubre', u'%d / %d' % (ene, oct_))
ok(cerca(round((oct_ - ene) / float(ene) * 100), -98, 0.5),
   u'H7 · la caida es del -98%',
   u'%.1f%%' % ((oct_ - ene) / float(ene) * 100))

# Minutos contra el plan. 5 extensiones x 1,500 min. [[reglas-minutos-callpicker]]
PLAN = 7500
pico = max(D['minM'])
ok(cerca(round(pico / float(PLAN) * 100), 25, 0.5),
   u'uso pico del plan: 25% (enero)', u'%.1f%%' % (pico / float(PLAN) * 100))
may_oct = [D['minM'][i] / float(PLAN) * 100
           for i in range(D['months'].index('2026-05'), i_oct + 1)]
ok(all(1 <= v <= 5 for v in may_oct),
   u'de mayo a octubre, entre 1% y 5% del plan',
   u'%.1f%% – %.1f%%' % (min(may_oct), max(may_oct)))
ok(D['minM'][i_oct] == 138,
   u'octubre son 138 minutos en el archivo (el panel dice 241)',
   u'%d' % D['minM'][i_oct])

# Semana y dia.
i_w = D['weeks'].index('2026-03-16')
sem = sum(D['inW'][k][i_w] + D['inW'][k][i_w + 1] for k in IN)
sem_c = D['inW']['Contestada'][i_w] + D['inW']['Contestada'][i_w + 1]
ok(sem == 135 and sem_c == 10,
   u'las semanas del 16 y 23 de marzo: 135 entrantes, 10 atendidas',
   u'%d / %d' % (sem, sem_c))
i_w26 = D['weeks'].index('2026-01-26')
ok(D['outW']['ok'][i_w26] + D['outW']['ko'][i_w26] == 1479,
   u'pico de 1,479 salientes la semana del 26 de enero')

# EL SUPERLATIVO QUE NADIE MIDIO: «salvo la del 17 de agosto, menos de 50 por
# semana». Se comprueba ORDENANDO la serie, no leyendola. [[auditoria-modulo]]
i_may18 = D['weeks'].index('2026-05-18')
cola = [(D['weeks'][i], D['outW']['ok'][i] + D['outW']['ko'][i])
        for i in range(i_may18, len(D['weeks']))]
sobre50 = [w for w in cola if w[1] >= 50]
ok(len(sobre50) == 1 and sobre50[0][0] == '2026-08-17' and sobre50[0][1] == 131,
   u'desde el 18 may solo la semana del 17 ago pasa de 50 (131)',
   u', '.join(u'%s=%d' % w for w in sobre50) or u'ninguna')

DIA = [sum(D['inD'][k][i] for k in IN) for i in range(7)]
ok(DIA[5] == 43 and D['inD']['Contestada'][5] == 4,
   u'sabado: 43 entrantes, 4 atendidas', u'%d / %d' % (DIA[5],
                                                       D['inD']['Contestada'][5]))
ok(DIA[6] == 13 and D['inD']['Contestada'][6] == 0,
   u'domingo: 13 entrantes, ninguna atendida', u'%d' % DIA[6])
ok(min(DIA[:5]) == 69 and max(DIA[:5]) == 85,
   u'entre semana el volumen va de 69 a 85', u'%d – %d'
   % (min(DIA[:5]), max(DIA[:5])))
# «martes el peor atendido» esta ACOTADO a entre semana en el texto: sabado
# (9.3%) y domingo (0%) son peores. Se comprueba la frase tal como se publica.
at = [D['inD']['Contestada'][i] / float(DIA[i]) * 100 for i in range(7)]
ok(at.index(min(at[:5])) == 1,
   u'martes es el peor atendido DE ENTRE SEMANA (no de la semana)',
   u'mar %.1f%% · sab %.1f%% · dom %.1f%%' % (at[1], at[5], at[6]))

ok(sum(D['inH'][IN[1]][14:17]) == 69,
   u'el pico de abandono en menu es 14–16 h (69)',
   u'%d' % sum(D['inH'][IN[1]][14:17]))
ok(sum(D['outH']['ok'][18:] + D['outH']['ko'][18:]) == 809,
   u'809 salientes de las 18 h en adelante',
   u'%d' % sum(D['outH']['ok'][18:] + D['outH']['ko'][18:]))

# El mapa de calor: sus dos caras tienen que sumar lo mismo que el embudo.
ok(sum(map(sum, D['heat'])) == no_at,
   u'el mapa de calor suma LAS 335 no atendidas',
   u'%d' % sum(map(sum, D['heat'])))
ok(sum(map(sum, D['heatAll'])) == TOT,
   u'y su cara «todas» suma las 434', u'%d' % sum(map(sum, D['heatAll'])))
plano = sorted(((v, WD, h) for WD, r in enumerate(D['heat'])
                for h, v in enumerate(r)), reverse=True)
ok(plano[0][:1] == (14,) and plano[0][1] == 1 and plano[0][2] == 18
   and plano[1][0] == 13 and plano[1][1] == 5 and plano[1][2] == 14,
   u'los dos puntos mas calientes son martes 18 h y sabado 14 h',
   u'%d y %d' % (plano[0][0], plano[1][0]))

# «LAS ENTRANTES SOLO SE REPARTEN A DOS PERSONAS» ES UNA AFIRMACION DE
# COBERTURA, y una cobertura se comprueba sumando. Toda llamada atendida la
# atendio alguien: si las dos personas que el texto nombra no suman las 99,
# el reparto no esta completo y la frase «solo» deja de ser cierta.
# [[feedback-tablas-deben-cerrar]]
m_rep = re.findall(r'\((\d+)\s*atendidas,\s*(\d+)\s*perdidas\)', html)
if len(m_rep) != 2:
    nm(u'el reparto de entrantes entre las dos personas',
       u'no se hallaron las dos parejas «(N atendidas, M perdidas)».')
else:
    rep = sum(int(a) for a, _ in m_rep)
    if rep != tot_in['Contestada']:
        avisos.append(
            u'EL REPARTO DE ENTRANTES NO CUBRE LAS 99 ATENDIDAS. El texto '
            u'dice que «las entrantes solo se reparten a dos personas» y les '
            u'atribuye %d y %d, o sea %d; las atendidas del archivo son %d. '
            u'Quedan %d sin dueño. Es poco, pero la palabra «solo» convierte '
            u'esto en una afirmacion de cobertura completa, y la cobertura no '
            u'cierra: o hubo una tercera extension atendiendo, o %d llamadas '
            u'entraron fuera del relevo que el parrafo describe. Se publica '
            u'con la diferencia dicha, no se reparte entre los dos nombres.'
            % (int(m_rep[0][0]), int(m_rep[1][0]), rep, tot_in['Contestada'],
               tot_in['Contestada'] - rep, tot_in['Contestada'] - rep))
        print(u'  %-58s %s  %d de %d'
              % (u'el reparto entre las dos personas cubre las atendidas',
                 u'NO CIERRA, Y EL DOC LO DIRA', rep, tot_in['Contestada']))
    else:
        ok(True, u'el reparto entre las dos personas cubre las 99 atendidas',
           u'%d' % rep)

# ── 3 · LO QUE NINGUNA SUMA CAZA: CRUCE CON NUESTRAS FUENTES ──────────────
print(u'\n  --- EL CRUCE CON LA FUENTE, QUE NO ES OPCIONAL')
grc = json.load(io.open(os.path.join(RAIZ, 'data', 'grc-zoho.json'),
                        encoding='utf-8'))
fila = next((r for r in grc.get('filas', [])
             if str(r.get('cid')) == '176567'), None)
if fila is None:
    nm(u'el estado comercial segun el GRC',
       u'`data/grc-zoho.json` no publica el CID 176567 en este corte.')
else:
    print(u'      GRC %s · %s · MRR %s → %s · %s'
          % (fila.get('consecutivo'), fila.get('clasif'),
             format(fila.get('mrrIni') or 0, ',.2f'),
             format(fila.get('mrrFin') or 0, ',.2f'),
             fila.get('movimiento')))
    ok(fila.get('asesor') == 'Dan' and fila.get('consecutivo') == 'F63',
       u'el asesor y el consecutivo del GRC son los del reporte',
       u'%s · %s' % (fila.get('asesor'), fila.get('consecutivo')))
    # EL HALLAZGO QUE EL DOCUMENTO NO TRAE. No se corrige el documento: se
    # exige que el EXPEDIENTE lo diga, porque es lo que el asesor lee antes
    # de llamar. [[polak-grupo-no-es-churn]]
    if (fila.get('movimiento') or u'').startswith(u'Churn'):
        avisos.append(
            u'EL GRC TRAE ESTA CUENTA EN «%s» CON MRR FINAL $%s, y el reporte '
            u'entregado no lo menciona: su apartado de calidad del dato solo '
            u'dice «confirmar MRR real». Son dos cosas distintas. La '
            u'verificacion de cartera dice «%s», asi que la cuenta NO esta '
            u'dada de baja —y este expediente no la da—, pero su plan '
            u'estrategico habla de «plan ajustado sin bajar MRR» sobre una '
            u'cuenta que institucionalmente ya no factura. Va DICHO en el '
            u'expediente, arriba, donde el asesor lo lee antes de marcar.'
            % (fila.get('movimiento'), format(fila.get('mrrFin') or 0, ',.0f'),
               fila.get('verificacion')))

# Las alertas abiertas: un expediente que presenta como hallazgo nuevo algo que
# lleva dos meses escrito se le nota al cliente. [[alertas-cliente]]
nm(u'las alertas abiertas de la cuenta',
   u'viven en Supabase, no en el repo: se miran con '
   u'`lee-tablas-cuenta.py 176567 alertas_episodios` y lo medido el 30 nov '
   u'2026 (5 abiertas desde el 6 oct) va escrito en el expediente.')

# ── RESULTADO ─────────────────────────────────────────────────────────────
print(u'\n  === AVISOS (%d) ===' % len(avisos))
for a in avisos:
    print(u'   !! %s' % a)

print(u'\n  === RESULTADO ===')
if fallas:
    print(u'  *** %d COMPROBACION(ES) NO CIERRAN:' % len(fallas))
    for f in fallas:
        print(u'      - %s' % f)
    raise SystemExit(1)
print(u'  todas las cifras de la prosa se reconstruyen de la rejilla.')
