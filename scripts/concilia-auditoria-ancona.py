# -*- coding: utf-8 -*-
u"""Concilia el reporte entregado de ANCONA AUTOPARTES (F4, CID 24924) ANTES
   de publicarlo.

   Por que este no se parece al de Posgrado
   ----------------------------------------
   Las 13 graficas de este documento son IMAGENES (data: URI base64), no SVG
   con `<title>` ni un `const D`. Eso quiere decir que **las cifras de las
   graficas no se pueden leer**: lo unico conciliable es la prosa y las
   tablas. No es lo mismo «cuadra» que «cuadra lo que se pudo medir», y la
   diferencia se DICE aqui en vez de dejar creer que se reviso todo.
   [[feedback-cero-sin-medicion]]

   Lo que si se mide:
     1. Que el desenlace de las entrantes sume el total y sus % salgan solos.
     2. Que la tabla de sucursales CIERRE contra ese total — y no cierra.
     3. Que cada porcentaje de la prosa se reconstruya de sus dos numeros.
     4. Que el denominador de cada tasa sea el que la frase dice que es.
     5. Que las fechas del documento sean coherentes con su fecha de emision.
     6. El cruce con NUESTRAS fuentes: GRC (MRR, movimiento) y las alertas.

   USO
   ---
       python -I scripts/concilia-auditoria-ancona.py [ruta.html]
"""
import io
import json
import os
import re
import sys
from datetime import date

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8',
                              line_buffering=True)

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(
    RAIZ, 'public', 'auditorias', 'Auditoria-Ancona-Autopartes-2026.html')

fallas, avisos = [], []


def ok(cond, etq, detalle=u''):
    print(u'  %-58s %s  %s' % (etq[:58], u'OK ' if cond else u'** NO CIERRA',
                               detalle))
    if not cond:
        fallas.append(etq)


def nm(etq, porque):
    print(u'  %-58s %s  %s' % (etq[:58], u'NO MEDIBLE', porque[:90]))
    avisos.append(u'%s — %s' % (etq, porque))


def cerca(a, b, tol=0.6):
    return abs(a - b) <= tol


def num(s):
    return int(re.sub(r'[^\d]', '', s))


print(u'\n  CONCILIACION · ANCONA AUTOPARTES (F4 · CID 24924)')
print(u'  ' + u'=' * 70)
print(u'  documento: %s' % DOC)

crudo = io.open(DOC, encoding='utf-8').read()

# LAS NOTAS SE RECORTAN ANTES DE BUSCAR. Una nota que avisa de «el plazo del
# 27 de noviembre ya vencio» CONTIENE esa fecha: sin recortarla, el detector
# se dispara para siempre y el candado deja de servir. Y si el documento es
# el PUBLICADO, las notas tienen que EXISTIR — borrarlas lo pone en rojo.
# [[auditoria-modulo]]
publicado = u'<!--PUBLICADO:SAC:' in crudo
n_notas = len(re.findall(r'<!--NOTA:INICIO-->', crudo))
html = re.sub(r'(?s)<!--NOTA:INICIO-->.*?<!--NOTA:FIN-->', u' ', crudo)
if publicado:
    # Dos: la de cabecera, que es el REGISTRO de todos los cambios, y la de
    # la tabla que no cierra. Las otras cuatro ediciones son de texto y su
    # registro vive en la de cabecera, no en su sitio.
    ok(n_notas >= 2, u'el documento publicado conserva sus notas de '
       u'conciliacion', u'%d' % n_notas)
else:
    print(u'  %-58s %s  %s' % (u'notas de conciliacion', u'(entregado)',
                               u'es el documento tal como lo entregaron: '
                               u'todavia no lleva notas.'))

# El texto sin maquetado: es donde viven las afirmaciones.
plano = re.sub(r'\s+', u' ', re.sub(r'<[^>]+>', u' ', html))

# ── 0 · LA MAQUETA ────────────────────────────────────────────────────────
for etq in ('div', 'table', 'tr'):
    a = len(re.findall(r'<%s[\s>]' % etq, html))
    c = len(re.findall(r'</%s>' % etq, html))
    ok(a == c, u'las etiquetas <%s> abren y cierran igual' % etq,
       u'%d / %d' % (a, c))

# ── 1 · LO QUE NO SE PUEDE MEDIR, DICHO PRIMERO ───────────────────────────
print(u'\n  --- QUE PARTE DEL DOCUMENTO ES CONCILIABLE')
n_img = len(re.findall(r'data:image/[a-zA-Z+]+;base64,', html))
# Distintas, no menciones: la Grafica 1 se nombra dos veces (en su pie y en
# la guia del asesor), y contar menciones publicaba \u00ab14 graficas\u00bb donde hay 13.
n_graf = len(set(re.findall(r'Gr\u00e1fica\s+(\d+)', plano)))
ok(n_img > 0, u'el documento trae sus graficas como imagen', u'%d' % n_img)
nm(u'las cifras DENTRO de las %d graficas' % n_graf,
   u'son imagenes base64, no SVG ni `const D`: una cifra que solo existe '
   u'pintada no se puede recalcular. Lo conciliado es la prosa y las tablas; '
   u'las barras se creen o no se creen, no se comprueban.')

# ── 2 · EL DESENLACE DE LAS ENTRANTES ─────────────────────────────────────
print(u'\n  --- EL DESENLACE DE LAS ENTRANTES')
m = re.search(
    r'De las entrantes:\s*([\d,]+)\s*contestadas\s*\(([\d.]+)%\),\s*([\d,]+)\s*'
    r'perdidas\s*\(([\d.]+)%\),\s*([\d,]+)\s*abandonadas[^(]*\(([\d.]+)%[^)]*\)'
    r'\s*y\s*([\d,]+)\s*a\s*buz\u00f3n\s*\(([\d.]+)%\)', plano)
if not m:
    print(u'  *** no se encontro el desglose de desenlaces. Sin el no hay base.')
    raise SystemExit(1)
cont, p_cont = num(m.group(1)), float(m.group(2))
perd, p_perd = num(m.group(3)), float(m.group(4))
menu, p_menu = num(m.group(5)), float(m.group(6))
buz, p_buz = num(m.group(7)), float(m.group(8))

m_tot = re.search(r'([\d,]+)\s*llamadas entrantes y\s*([\d,]+)\s*llamadas '
                  r'salientes', plano)
TOT, SAL = num(m_tot.group(1)), num(m_tot.group(2))
print(u'      entrantes %s · salientes %s' % (format(TOT, ','), format(SAL, ',')))

ok(cont + perd + menu + buz == TOT,
   u'los cuatro desenlaces suman las entrantes, sin cubo «otros»',
   u'%s vs %s' % (format(cont + perd + menu + buz, ','), format(TOT, ',')))
malos = []
for etq, v, p in ((u'contestadas', cont, p_cont), (u'perdidas', perd, p_perd),
                  (u'menu', menu, p_menu), (u'buzon', buz, p_buz)):
    real = v / float(TOT) * 100
    if abs(real - p) > 0.06:
        malos.append(u'%s dice %.1f%% y mide %.2f%%' % (etq, p, real))
ok(not malos, u'y sus cuatro % salen de ese mismo denominador',
   u'; '.join(malos) or u'%.1f / %.1f / %.1f / %.1f'
   % (p_cont, p_perd, p_menu, p_buz))

m_glob = re.search(r'([\d.]+)%\s*Tasa de p\u00e9rdida global[^(]*\(([\d,]+) de '
                   r'([\d,]+)\)', plano)
if m_glob:
    ok(num(m_glob.group(2)) == perd and num(m_glob.group(3)) == TOT
       and cerca(round(perd / float(TOT) * 100, 1), float(m_glob.group(1)), 0.06),
       u'la tasa global de la portada es la misma cifra, no una parecida',
       u'%.2f%% sobre %s' % (perd / float(TOT) * 100, format(TOT, ',')))
else:
    nm(u'la tasa global de la portada', u'no se encontro la tarjeta.')

# ── 3 · LA TABLA DE SUCURSALES ────────────────────────────────────────────
print(u'\n  --- LA TABLA DE SUCURSALES')
filas = re.findall(r'<tr><td>([^<]+)</td><td>([\d,]+)</td><td>([\d.]+)%</td>'
                   r'<td>([\d,]+)</td><td>([^<]*)</td></tr>', html)
ok(len(filas) >= 8, u'la tabla de sucursales se leyo del documento',
   u'%d filas' % len(filas))

suma_ent = sum(num(f[1]) for f in filas)
suma_con = sum(num(f[3]) for f in filas)
suma_pct = sum(float(f[2]) for f in filas)

# TODA TABLA AGREGADA DEBE CERRAR. Esta no cierra, y por eso existe este
# bloque: la diferencia se MIDE y se declara en el documento publicado, no se
# reparte entre las filas ni se calla. [[feedback-tablas-deben-cerrar]]
d_ent, d_con = TOT - suma_ent, cont - suma_con
if d_ent or d_con:
    avisos.append(
        u'LA TABLA DE SUCURSALES NO CIERRA CONTRA EL TOTAL DEL PROPIO '
        u'REPORTE. Sus filas suman %s entrantes contra las %s del desglose '
        u'(faltan %s, un numero REDONDO —lo que apunta a una fila omitida o '
        u'a un redondeo de la ultima linea, no a un error de captura dígito '
        u'a dígito—) y %s contestadas contra %s (sobran %s). Ninguna '
        u'conclusion del reporte depende de esas %s llamadas sobre %s, pero '
        u'la fila «Otras 13 sucursales» es un cubo «otros» y un cubo que no '
        u'cuadra deja de serlo. Se publica con la diferencia DICHA.'
        % (format(suma_ent, ','), format(TOT, ','), format(abs(d_ent), ','),
           format(suma_con, ','), format(cont, ','), format(abs(d_con), ','),
           format(abs(d_ent), ','), format(TOT, ',')))
    print(u'  %-58s %s  ent %+d · cont %+d'
          % (u'la tabla suma el total del reporte', u'NO CIERRA, Y EL DOC LO DIRA',
             -d_ent, -d_con))
else:
    ok(True, u'la tabla suma el total del reporte')

ok(cerca(suma_pct, 100.0, 1.0),
   u'y sus porcentajes del total suman ~100',
   u'%.1f%%' % suma_pct)

# El % del total de CADA fila, reconstruido.
malos_p = []
for rot, ent, pct, _c, _x in filas:
    real = num(ent) / float(TOT) * 100
    if abs(real - float(pct)) > 0.09:
        malos_p.append(u'%s dice %s%% y mide %.2f%%' % (rot[:16], pct, real))
ok(not malos_p, u'el «% del total» de cada fila sale de las entrantes',
   u'; '.join(malos_p) or u'%d filas' % len(filas))

# Las dos grandes, que son el argumento central.
dos = [f for f in filas if f[0].strip() in (u'CAM Talleres', u'CAM YUCAM')]
if len(dos) == 2:
    p2 = sum(float(f[2]) for f in dos)
    ok(cerca(round(p2), 83, 0.6),
       u'CAM Talleres + CAM YUCAM son el 83% que cita la prosa',
       u'%.1f%%' % p2)
else:
    nm(u'el 83% de las dos sucursales grandes', u'no se hallaron sus filas.')

# ── 4 · LOS PORCENTAJES DE LA PROSA ───────────────────────────────────────
print(u'\n  --- CADA PORCENTAJE DE LA PROSA, DE SUS DOS NUMEROS')
PCT = [
    (u'3.3 · «ejecutivo colgo, sin evaluacion»',
     r'([\d,]+)\s*\(([\d.]+)%\)\s*terminan con "Ejecutivo colg\u00f3', cont),
    (u'3.3 · «cliente colgo (sin encuesta)»',
     r'([\d,]+)\s*\(([\d.]+)%\)\s*con "Cliente colg\u00f3', cont),
    (u'3.3 · evaluacion positiva',
     r'([\d,]+)\s*\(([\d.]+)%\)\s*recibieron evaluaci\u00f3n positiva', cont),
    (u'3.5 · devoluciones exitosas sobre las perdidas',
     r'solo\s*([\d,]+)\s*\(([\d.]+)%\)\s*tuvieron una devoluci\u00f3n', perd),
]
for etq, patron, den in PCT:
    mm = re.search(patron, plano)
    if not mm:
        nm(etq, u'la frase no esta en el documento con la forma esperada.')
        continue
    v, p = num(mm.group(1)), float(mm.group(2))
    real = v / float(den) * 100
    ok(abs(real - p) <= 0.06, etq,
       u'%s de %s = %.2f%% (dice %.1f%%)'
       % (format(v, ','), format(den, ','), real, p))

# La agente con la tasa fuera de rango: 298/1,211 y 494/5,203.
for etq, patron in (
        (u'3.4 · Josefina 24.6% (298 de 1,211)',
         r'([\d.]+)%\s*de evaluaciones negativas\s*\(([\d,]+)\s*de\s*([\d,]+)'),
        (u'3.4 · Alex Adrian 9.5% (494 de 5,203)',
         r'Montalvo con\s*([\d.]+)%\s*\(([\d,]+)\s*de\s*([\d,]+)\)')):
    mm = re.search(patron, plano)
    if not mm:
        nm(etq, u'la frase no esta con la forma esperada.')
        continue
    p, v, d = float(mm.group(1)), num(mm.group(2)), num(mm.group(3))
    ok(abs(v / float(d) * 100 - p) <= 0.06, etq,
       u'%d/%d = %.2f%%' % (v, d, v / float(d) * 100))

# LA MISMA CIFRA, REPETIDA, TIENE QUE SER LA MISMA. El 24.6% de Josefina sale
# en el resumen ejecutivo, en el 3.4, en el FODA y en el plan; solo uno de
# esos sitios trae la division que lo sostiene. Hasta ahora, cambiar el del
# resumen dejaba el guion en verde — lo enseño la prueba al reves. Una cifra
# con dos valores en el mismo documento se le nota al cliente.
# [[feedback-auditorias-verificar]]
repetida = set(re.findall(r'([\d.]+)%\s*de evaluaciones negativas', plano))
repetida |= set(re.findall(r'tasa de evaluación negativa\s*\(([\d.]+)%\)',
                           plano))
n_sitios = len(re.findall(r'evaluación(?:es)? negativa', plano))
ok(len(repetida) == 1,
   u'3.4 · el %% de Josefina dice LO MISMO en sus %d sitios' % n_sitios,
   u', '.join(sorted(repetida)) + u'%')

# EL DENOMINADOR DE LAS SALIENTES. La frase dice «% del volumen de llamadas
# entrantes contestadas» y la cifra NO sale de ese denominador: sale del total
# de interacciones. Un porcentaje correcto con el denominador equivocado es
# una frase falsa que cuadra. [[feedback-metricas-derivadas-origen]]
m_int = re.search(r'De\s*([\d,]+)\s*interacciones telef\u00f3nicas totales', plano)
m_34 = re.search(r'([\d,]+)\s*llamadas salientes en 11 meses equivalen a apenas'
                 r'\s*([\d.]+)%\s*(del volumen de llamadas entrantes '
                 r'contestadas|de las ([\d,]+) interacciones)', plano)
if m_int and m_34:
    INTER = num(m_int.group(1))
    v, p = num(m_34.group(1)), float(m_34.group(2))
    sobre_cont = v / float(cont) * 100
    sobre_inter = v / float(INTER) * 100
    sobre_ent = v / float(TOT) * 100
    print(u'      %s salientes: %.1f%% de las contestadas · %.1f%% de las '
          u'entrantes · %.1f%% de las interacciones'
          % (format(v, ','), sobre_cont, sobre_ent, sobre_inter))
    # EL DENOMINADOR QUE LA FRASE DECLARA ES EL QUE SE COMPRUEBA. El documento
    # puede estar en dos estados —el entregado, que atribuia el 3.4% a las
    # contestadas, o el publicado, que lo atribuye a las interacciones— y la
    # comprobacion es la MISMA en los dos: que la division declarada de ese
    # numero. Asi el candado sigue vivo despues de la correccion, en vez de
    # quedarse buscando una frase que ya no existe.
    corregido = m_34.group(3).startswith(u'de las ')
    den = INTER if corregido else cont
    den_etq = u'las interacciones' if corregido else u'las contestadas'
    if corregido:
        ok(num(m_34.group(4)) == INTER,
           u'3.6 · la frase cita el total de interacciones correcto',
           u'%s' % format(INTER, ','))
    cuadra = abs(v / float(den) * 100 - p) <= 0.1
    ok(cuadra, u'3.6 · el %s%% sale del denominador que la frase declara (%s)'
       % (m_34.group(2), den_etq), u'mide %.1f%%' % (v / float(den) * 100))
    # EN EL ENTREGADO ESTO ES UN HALLAZGO QUE SE CORRIGE AL PUBLICAR; EN EL
    # PUBLICADO ES UNA REGRESION Y SE QUEDA EN ROJO. La primera version
    # degradaba el fallo a aviso siempre, asi que reintroducir el error en el
    # documento ya publicado devolvia exito: lo demostro la prueba al reves.
    # [[feedback-probar-al-reves]]
    if not cuadra and not publicado:
        fallas.pop()
        avisos.append(
            u'EL 3.4%% DE LAS SALIENTES LLEVA EL DENOMINADOR EQUIVOCADO EN DOS '
            u'SITIOS. La seccion 3.6 dice «%s%% del volumen de llamadas '
            u'entrantes contestadas» y la seccion 7 «del volumen entrante»; '
            u'sobre las contestadas son %.1f%% y sobre las entrantes %.1f%%. '
            u'El %s%% sale de las %s interacciones TOTALES, que es un tercer '
            u'denominador. La cifra no esta mal calculada: esta mal '
            u'atribuida, y asi un lector que rehaga la division no llega al '
            u'mismo numero. Se corrige el texto, no se anota al pie: vive en '
            u'una frase que el cliente lee sola.'
            % (m_34.group(2), sobre_cont, sobre_ent, m_34.group(2),
               format(INTER, ',')))
        print(u'  %-58s %s' % (u'   -> y es un denominador, no un calculo',
                               u'SE CORRIGE EL TEXTO'))
else:
    nm(u'3.6 · el denominador de las salientes',
       u'no se hallaron las dos frases que lo fijan.')

# ── 5 · LAS FECHAS CONTRA LA FECHA DE EMISION ─────────────────────────────
print(u'\n  --- LAS FECHAS DEL DOCUMENTO CONTRA SU PROPIA EMISION')
m_em = re.search(r'Fecha de emisi\u00f3n:\s*(\d+)\s*de\s*(\w+)\s*de\s*(\d{4})',
                 plano)
MESES = {u'enero': 1, u'febrero': 2, u'marzo': 3, u'abril': 4, u'mayo': 5,
         u'junio': 6, u'julio': 7, u'agosto': 8, u'septiembre': 9,
         u'octubre': 10, u'noviembre': 11, u'diciembre': 12}
if not m_em:
    nm(u'la fecha de emision', u'no aparece en el documento.')
else:
    emision = date(int(m_em.group(3)), MESES[m_em.group(2).lower()],
                   int(m_em.group(1)))
    print(u'      emitido el %s' % emision.isoformat())
    # UN PLAZO QUE YA PASO EL DIA QUE SE EMITE EL DOCUMENTO NO ES UN PLAZO.
    # Se buscan TODOS los «antes del <fecha>», no el primero: una correccion
    # que arregla uno y deja el otro se lee igual de bien desde fuera.
    plazos = [date(int(a), MESES[mes.lower()], int(d))
              for d, mes, a in
              re.findall(r'antes del\s*(\d+)\s*de\s*(\w+)\s*de\s*(\d{4})', plano)
              if mes.lower() in MESES]
    vencidos = [p for p in plazos if p < emision]
    ok(not vencidos, u'ningun «antes del ...» que recomienda ya habia vencido',
       u'%d plazo(s) citados%s' % (len(plazos),
                                   u'' if not vencidos else u', vencido: '
                                   + u', '.join(p.isoformat() for p in vencidos)))
    if vencidos and not publicado:
        plazo = vencidos[0]
        if True:
            fallas.pop()
            avisos.append(
                u'EL DOCUMENTO PIDE ACTUAR ANTES DE UNA FECHA QUE YA PASO '
                u'CUANDO SE EMITIO. Recomienda «agendar y registrar una '
                u'reunion antes del %s» y esta fechado el %s: son %d dias '
                u'tarde. El propio reporte dice en otra parte que las 3 '
                u'alertas estan VENCIDAS, asi que se contradice solo. La '
                u'recomendacion sigue siendo la correcta —registrar el '
                u'contacto es lo que cierra esas alertas— pero se publica sin '
                u'plazo pasado, porque un asesor que lee una fecha vencida '
                u'concluye que ya no hay nada que hacer.'
                % (plazo.isoformat(), emision.isoformat(),
                   (emision - plazo).days))
            print(u'  %-58s %s' % (u'   -> el plazo esta vencido al emitir',
                                   u'SE CORRIGE EL TEXTO'))

# ── 6 · EL CRUCE CON NUESTRAS FUENTES ─────────────────────────────────────
print(u'\n  --- EL CRUCE CON LA FUENTE, QUE NO ES OPCIONAL')
grc = json.load(io.open(os.path.join(RAIZ, 'data', 'grc-zoho.json'),
                        encoding='utf-8'))
fila = next((r for r in grc.get('filas', []) if str(r.get('cid')) == '24924'),
            None)
if fila is None:
    nm(u'el MRR institucional', u'el CID 24924 no esta en este corte del GRC.')
else:
    print(u'      GRC %s · %s · MRR %s → %s · %s · perdida %s'
          % (fila.get('consecutivo'), fila.get('clasif'),
             format(fila.get('mrrIni') or 0, ',.0f'),
             format(fila.get('mrrFin') or 0, ',.0f'), fila.get('movimiento'),
             format(fila.get('perdida') or 0, ',.0f')))
    m_mrr = re.search(r'MRR:\s*\$([\d,]+)/mes', plano)
    ok(m_mrr is not None and num(m_mrr.group(1)) == int(fila['mrrFin']),
       u'el MRR del reporte es el del GRC, no el de la ficha',
       u'%s vs %s' % (m_mrr.group(1) if m_mrr else u'?',
                      format(int(fila['mrrFin']), ',')))
    ok(fila.get('asesor') == u'F\u00e1tima' and fila.get('consecutivo') == 'F4',
       u'el asesor y el consecutivo del GRC son los del reporte',
       u'%s · %s' % (fila.get('asesor'), fila.get('consecutivo')))

    # LOS $16,350 CONTRA LA PERDIDA QUE EL GRC REGISTRA. No es un error del
    # reporte: la cifra es NUESTRA, sale literal de la alerta de downgrade.
    # Pero el GRC registra otra cosa, y las dos van juntas o la frase engaña.
    m_dg = re.search(r'\$([\d,]+)\s*de MRR que el cliente dej\u00f3 de pagar',
                     plano)
    if m_dg:
        gross = num(m_dg.group(1))
        neto = int((fila.get('mrrIni') or 0) - (fila.get('mrrFin') or 0))
        print(u'      downgrade: el texto cita $%s · el GRC registra $%s netos'
              % (format(gross, ','), format(neto, ',')))
        if gross != neto:
            avisos.append(
                u'LOS $%s DE DOWNGRADE SON BRUTOS Y EL GRC REGISTRA $%s '
                u'NETOS. La cifra del reporte NO es suya: sale literal de '
                u'nuestra propia alerta de «facturacion a la baja», que suma '
                u'las CAIDAS de marzo, abril, agosto y septiembre. El GRC '
                u'—la fuente institucional— mide el ano entero: de $%s a $%s, '
                u'o sea $%s. Las dos son ciertas y miden cosas distintas, '
                u'pero puestas al lado de «sobre los $%s que paga hoy» un '
                u'lector concluye que la cuenta se cayo un %.0f%%, y lo que '
                u'cayo es el %.0f%%. La diferencia es que en el mismo ano '
                u'SUBIO por el Asistente de Voz, cosa que el propio KAM dejo '
                u'escrita el 1 oct. Va dicho en el expediente Y dentro del '
                u'documento publicado, en una nota DENTRO del mismo '
                u'`alert-card` que junta las dos cifras: un aviso aqui no '
                u'protege a quien abre el HTML.'
                % (format(gross, ','), format(neto, ','),
                   format(int(fila['mrrIni']), ','),
                   format(int(fila['mrrFin']), ','), format(neto, ','),
                   format(int(fila['mrrFin']), ','),
                   gross / float(fila['mrrFin']) * 100,
                   neto / float(fila['mrrIni']) * 100))

nm(u'las alertas abiertas de la cuenta',
   u'viven en Supabase: medidas el 30 nov 2026 son CUATRO abiertas (3 '
   u'criticas + 1 media «silencio_30»), y el reporte solo nombra las 3 '
   u'criticas. Es exacto, no un error, y queda escrito para que nadie lea '
   u'«3» como «todas».')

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
print(u'  lo conciliable cuadra; lo que no se pudo medir esta dicho arriba.')
