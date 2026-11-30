# -*- coding: utf-8 -*-
u"""Publica el reporte de ANCONA AUTOPARTES aplicando las correcciones que el
   conciliador encontro. UN GENERADOR, no una edicion a mano.

   Cada sustitucion se ASERTA a aparecer el numero EXACTO de veces esperado.
   Si una no caza, no se escribe nada: una sustitucion que no se aplica se lee
   igual que una correccion hecha. [[auditoria-modulo]]

   Las notas van entre marcas `<!--NOTA:INICIO-->` / `<!--NOTA:FIN-->` para que
   el conciliador pueda RECORTARLAS antes de buscar — si no, la nota que avisa
   de un error CONTIENE el error y el detector se dispara para siempre.

   USO
   ---
       python -I scripts/publica-auditoria-ancona.py
"""
import io
import os
import re
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8',
                              line_buffering=True)

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORIGEN = r'D:\Archivos\Ancona_Autopartes_Auditoria_Llamadas.2026-11-30.html'
DESTINO = os.path.join(RAIZ, 'public', 'auditorias',
                       'Auditoria-Ancona-Autopartes-2026.html')


def nota(texto):
    return (u'<!--NOTA:INICIO--><p style="margin:10px 0;padding:10px 12px;'
            u'border-left:3px solid #d97706;background:#fffbeb;color:#78350f;'
            u'font-size:13px;line-height:1.6"><strong>Nota de '
            u'conciliaci\u00f3n (SAC, 30 nov 2026):</strong> %s</p>'
            u'<!--NOTA:FIN-->' % texto)


# (etiqueta, viejo, nuevo, veces_esperadas)
EDICIONES = [
    (u'\u00a73.6 \u00b7 el denominador de las salientes',
     u'equivalen a apenas 3.4% del volumen de llamadas entrantes contestadas.',
     u'equivalen a apenas 3.4% de las 158,385 interacciones telef\u00f3nicas '
     u'del periodo \u2014sobre las 76,984 entrantes contestadas son 7.0%, y '
     u'sobre las 153,014 entrantes, 3.5%\u2014.', 1),

    (u'\u00a76 \u00b7 el mismo denominador en el FODA',
     u'Actividad saliente marginal (3.4% del volumen entrante)',
     u'Actividad saliente marginal (3.4% del total de interacciones; 3.5% de '
     u'las entrantes)', 1),

    (u'\u00a71 \u00b7 el plazo ya vencido al emitir',
     u'Agendar y registrar una reuni\u00f3n con el cliente antes del 27 de '
     u'noviembre de 2026 \u2014 las 3 alertas GRC vencen en esa fecha y '
     u'comparten el mismo plazo.',
     u'Agendar y registrar una reuni\u00f3n con el cliente de inmediato. El '
     u'plazo que compart\u00edan las 3 alertas GRC era el 27 de noviembre de '
     u'2026 y ya venci\u00f3: a la fecha de este reporte las tres siguen '
     u'abiertas y vencidas, y el registro del contacto es lo que las cierra.',
     1),

    (u'\u00a79 \u00b7 el plazo ya vencido, en el plan',
     u'<strong>Registrar una reuni\u00f3n o seguimiento por canal real antes '
     u'del 27 de noviembre de 2026.</strong>',
     u'<strong>Registrar una reuni\u00f3n o seguimiento por canal real, de '
     u'inmediato.</strong> (El plazo del 27 de noviembre de 2026 ya '
     u'venci\u00f3.)', 1),

    (u'tabla de sucursales \u00b7 la nota de cierre',
     u'<tr><td>Otras 13 sucursales</td><td>2,340</td><td>1.5%</td>'
     u'<td>1,375</td><td>Variable (ver secci\u00f3n 3)</td></tr>\n</table>',
     u'<tr><td>Otras 13 sucursales</td><td>2,340</td><td>1.5%</td>'
     u'<td>1,375</td><td>Variable (ver secci\u00f3n 3)</td></tr>\n</table>'
     + nota(u'esta tabla no cierra contra el total del propio reporte y se '
            u'publica con la diferencia dicha. Sus filas suman 152,014 '
            u'entrantes contra las 153,014 del desglose \u2014faltan 1,000, '
            u'una cifra redonda que apunta a una fila agrupada de m\u00e1s, '
            u'no a un error d\u00edgito a d\u00edgito\u2014 y 77,034 '
            u'contestadas contra 76,984 \u2014sobran 50\u2014. Es el 0.65% '
            u'del volumen y no mueve ninguna conclusi\u00f3n del reporte, '
            u'pero \u00abOtras 13 sucursales\u00bb es un cubo \u00abotros\u00bb '
            u'y un cubo que no cuadra deja de serlo.'), 1),
]

# La nota de cabecera: el REGISTRO de lo que cambio. Las correcciones
# silenciosas son otro error, asi que las que no dejan nota visible en su
# sitio se enumeran aqui. El conteo se CALCULA, no se teclea.
ANCLA_CABECERA = (u'SEVERIDAD CR\u00cdTICA \u2014 con el hist\u00f3rico '
                  u'completo de 11 meses')


def main():
    if not os.path.exists(ORIGEN):
        raise SystemExit(u'no esta el entregado: %s' % ORIGEN)
    t = io.open(ORIGEN, encoding='utf-8').read()
    original = t

    con_nota = sum(1 for e in EDICIONES if u'<!--NOTA:INICIO-->' in e[2])
    sin_nota = len(EDICIONES) - con_nota

    cabecera = nota(
        u'este documento se public\u00f3 con %d cambios sobre el entregado. '
        u'%d llevan su propia nota donde ocurren; los otros %d son '
        u'correcciones de texto y se enumeran aqu\u00ed para que ninguna '
        u'quede silenciosa: (a) el \u00ab3.4%%\u00bb de llamadas salientes '
        u'se atribu\u00eda en \u00a73.6 a las entrantes contestadas y en '
        u'\u00a76 a las entrantes; es el 3.4%% de las interacciones totales, '
        u'y sobre esos otros dos denominadores son 7.0%% y 3.5%%. (b) Las '
        u'recomendaciones de \u00a71 y \u00a79 ped\u00edan actuar \u00abantes '
        u'del 27 de noviembre de 2026\u00bb en un documento emitido el 30 de '
        u'noviembre: el plazo ya hab\u00eda vencido. La recomendaci\u00f3n no '
        u'cambia, solo deja de citar una fecha pasada. Ninguna cifra de '
        u'llamadas se modific\u00f3.' % (len(EDICIONES), con_nota, sin_nota))

    todas = EDICIONES + [(u'cabecera \u00b7 el registro de los cambios',
                          ANCLA_CABECERA, cabecera + ANCLA_CABECERA, 1)]

    for etq, viejo, nuevo, veces in todas:
        hay = t.count(viejo)
        if hay != veces:
            print(u'  *** NO SE APLICA: %s \u2014 el patron aparece %d '
                  u'vez/veces y se esperaban %d. No se escribe NADA.'
                  % (etq, hay, veces))
            raise SystemExit(1)
        t = t.replace(viejo, nuevo, veces)
        print(u'  ok  %s' % etq)

    t = t.replace(u'</body>', u'<!--PUBLICADO:SAC:2026-11-30--></body>', 1)

    io.open(DESTINO, 'w', encoding='utf-8', newline='').write(t)
    print(u'\n  publicado: %s' % DESTINO)
    print(u'  %s -> %s caracteres · %d notas visibles · %d ediciones'
          % (format(len(original), ','), format(len(t), ','),
             len(re.findall(r'<!--NOTA:INICIO-->', t)), len(todas)))


if __name__ == '__main__':
    main()
