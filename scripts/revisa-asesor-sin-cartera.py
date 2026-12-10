# -*- coding: utf-8 -*-
u"""
UN ASESOR QUE YA NO LLEVA CARTERA, TECLEADO EN UN TEXTO DE PANTALLA
===================================================================

El 10 dic 2026 una pregunta sugerida de Atlas seguia diciendo «Muestrame las
cuentas en auditoria de Claudia» -- casi dos meses despues de que su cartera
pasara a Erick, el 15 oct 2026. No fallaba nada: era un literal, y un literal
sobrevive a la persona. Encima se le ofrecia al usuario como la pregunta que
debia hacer.

ESTE GUION CAZA LA CLASE, NO EL CASO.

Lee `ASESOR_CONFIG` de `lib/types.ts` -- los nombres NO se teclean aqui -- y
marca a los que tienen `conCartera: false`. Despues busca esos nombres dentro
de literales de cadena (no en comentarios) en el codigo de aplicacion.

LO QUE NO MIRA, Y POR QUE
-------------------------
`app/auditoria/**` queda fuera a proposito: ahi el nombre de un asesor que ya
no esta es un REGISTRO HISTORICO correcto --«la reunion del 2 jun la llevo
Claudia»-- y borrarlo seria falsear el expediente. Un detector que grita en
cada expediente deja de leerse, y un detector que no se lee no protege nada.

LA ESCOTILLA
------------
Un literal historico legitimo fuera de `app/auditoria/` se marca con
`@asesor-historico:` y una razon de 25 caracteres o mas, en la misma linea o
en la anterior. Pedir la razon es el punto: una escotilla sin justificacion
se usa para callar el guion, no para documentar una excepcion.

TAMBIEN COMPRUEBA LA BANDERA DE EJEMPLO
---------------------------------------
`ejemploEnTextos` la lleva EXACTAMENTE UNO, y ese uno tiene que llevar
cartera. Si alguien apaga su `conCartera` sin mover la bandera, los textos de
ejemplo nombrarian a quien ya no esta -- el bug original por la puerta de al
lado.

  python scripts/revisa-asesor-sin-cartera.py
"""
from __future__ import print_function
import io
import os
import re
import sys

RAIZ = os.path.dirname(os.path.abspath(os.path.join(__file__, '..')))
TYPES = os.path.join(RAIZ, 'lib', 'types.ts')

# Donde el nombre de un ex-asesor es un registro historico legitimo.
#
#   app/auditoria/  expedientes: «la reunion del 2 jun la llevo Claudia» es el
#                   dato, y borrarlo falsearia el expediente.
#   *-data.ts       CORTES GENERADOS. El nombre viene en una fila fechada del
#                   snapshot, y encima una escotilla escrita a mano la borraria
#                   la proxima generacion. Si el corte trae mal el asesor, eso
#                   se arregla en el generador, no aqui.
#   supabase/       guiones de importacion de un solo uso, no pantalla.
#   lib/types.ts    el padron mismo: ahi es donde el nombre DEBE estar.
EXENTOS = (
    os.path.join('app', 'auditoria') + os.sep,
    os.path.join('scripts') + os.sep,
    os.path.join('data') + os.sep,
    os.path.join('supabase') + os.sep,
    os.path.join('lib', 'types.ts'),
)
SUFIJOS_GENERADOS = ('-data.ts',)

HATCH = re.compile(r'@asesor-historico:\s*(.+)')


def lee(ruta):
    with io.open(ruta, 'r', encoding='utf-8') as f:
        return f.read()


def asesores_del_mapa():
    u"""Los nombres y sus banderas, leidos del mapa. Nada tecleado aqui."""
    txt = lee(TYPES)
    m = re.search(r"export const ASESOR_CONFIG[^=]*=\s*\{(.*?)\n\}", txt, re.S)
    if not m:
        print(u'  *** No se encontro ASESOR_CONFIG en lib/types.ts. El guion no')
        print(u'      puede derivar los nombres, asi que NO concluye que todo esta')
        print(u'      bien: falla. Un verificador sin fuente no verifica nada.')
        sys.exit(1)
    cuerpo = m.group(1)
    fuera, con_bandera, con_cartera = [], [], []
    for linea in cuerpo.split(u'\n'):
        mm = re.match(r"\s*'([^']+)':\s*\{(.*)", linea)
        if not mm:
            continue
        nombre, resto = mm.group(1), mm.group(2)
        tiene_cartera = u'conCartera: true' in resto
        if tiene_cartera:
            con_cartera.append(nombre)
        else:
            fuera.append(nombre)
        if u'ejemploEnTextos: true' in resto:
            con_bandera.append(nombre)
    return fuera, con_cartera, con_bandera


def exento(rel):
    if any(rel.startswith(e) or rel == e.rstrip(os.sep) for e in EXENTOS):
        return True
    return rel.endswith(SUFIJOS_GENERADOS)


def main():
    fuera, con_cartera, con_bandera = asesores_del_mapa()

    print(u'')
    print(u'  ASESORES SIN CARTERA, TECLEADOS EN PANTALLA')
    print(u'  ' + u'-' * 72)
    if not fuera:
        print(u'  Nadie en el mapa esta sin cartera: no hay nada que cazar.')
    else:
        print(u'  Sin cartera: ' + u', '.join(fuera))
    print(u'  Con cartera: ' + (u', '.join(con_cartera) or u'NINGUNO'))
    print(u'')

    fallan = 0

    # ── 1. La bandera de ejemplo ──────────────────────────────────────────
    if len(con_bandera) != 1:
        print(u'  *** `ejemploEnTextos` la llevan %d asesores, y tiene que llevarla'
              % len(con_bandera))
        print(u'      EXACTAMENTE UNO: %s' % (u', '.join(con_bandera) or u'ninguno'))
        print(u'      Con cero, `ASESOR_DE_EJEMPLO` cae al respaldo sin avisar.')
        fallan += 1
    elif con_bandera[0] not in con_cartera:
        print(u'  *** %s lleva `ejemploEnTextos` y NO lleva cartera.' % con_bandera[0])
        print(u'      Los textos de ejemplo estarian nombrando a quien ya no esta.')
        fallan += 1
    else:
        print(u'  ejemploEnTextos: %s (con cartera) ok' % con_bandera[0])

    if not con_cartera:
        print(u'  *** NADIE lleva cartera en el mapa. `ASESOR_DE_EJEMPLO` saldria')
        print(u'      `undefined` y los textos de ejemplo saldrian rotos.')
        fallan += 1

    # ── 2. El barrido ─────────────────────────────────────────────────────
    revisados = 0
    hallados = 0
    escotillas = 0
    for base, dirs, files in os.walk(RAIZ):
        dirs[:] = [d for d in dirs if d not in
                   ('node_modules', '.next', '.git', 'public', 'docs')]
        for f in files:
            if not f.endswith(('.ts', '.tsx')):
                continue
            ruta = os.path.join(base, f)
            rel = os.path.relpath(ruta, RAIZ)
            if exento(rel):
                continue
            revisados += 1
            lineas = lee(ruta).split(u'\n')
            # El estado del comentario de bloque se ARRASTRA linea a linea.
            # Mirar linea suelta ya fallo una vez: la linea 345 de
            # `lib/supabase.ts` esta dentro de un /* */ y no empieza por `*`,
            # asi que se denunciaba una medicion documentada como si fuera
            # pantalla. Un detector con falsos positivos deja de leerse.
            en_bloque = False
            for i, linea in enumerate(lineas):
                sin_com, resto, j = u'', linea, 0
                while j < len(resto):
                    if en_bloque:
                        k = resto.find(u'*/', j)
                        if k < 0:
                            j = len(resto)
                        else:
                            j = k + 2
                            en_bloque = False
                            resto, j = resto[j:], 0
                            continue
                    else:
                        a = resto.find(u'/*', j)
                        b = resto.find(u'//', j)
                        if b >= 0 and (a < 0 or b < a):
                            sin_com += resto[j:b]
                            j = len(resto)
                        elif a >= 0:
                            sin_com += resto[j:a]
                            en_bloque = True
                            j = a + 2
                        else:
                            sin_com += resto[j:]
                            j = len(resto)
                if en_bloque and not sin_com.strip():
                    continue
                for nombre in fuera:
                    if nombre not in sin_com:
                        continue
                    # ¿Esta dentro de una cadena?
                    if not re.search(r"""['"`][^'"`]*%s""" % re.escape(nombre), sin_com):
                        continue
                    # Las CINCO lineas de arriba, no una: una razon que
                    # explica de verdad no cabe en un renglon, y exigir que
                    # quepa empuja a escribir una excusa corta.
                    contexto = u'\n'.join(lineas[max(0, i - 5):i + 1])
                    mh = HATCH.search(contexto)
                    if mh and len(mh.group(1).strip()) >= 25:
                        escotillas += 1
                        continue
                    if mh:
                        print(u'  *** %s:%d  escotilla SIN razon suficiente' % (rel, i + 1))
                        print(u'      `@asesor-historico:` pide 25 caracteres o mas.')
                        fallan += 1
                        hallados += 1
                        continue
                    print(u'  *** %s:%d  nombra a «%s», que ya no lleva cartera'
                          % (rel, i + 1, nombre))
                    print(u'      %s' % linea.strip()[:100])
                    fallan += 1
                    hallados += 1

    print(u'')
    print(u'  %d archivo(s) de aplicacion barridos · %d hallazgo(s) · %d escotilla(s)'
          % (revisados, hallados, escotillas))
    print(u'')
    if fallan:
        print(u'  *** %d problema(s). ***' % fallan)
        print(u'  El nombre de un asesor NO se teclea en un texto de pantalla: sale')
        print(u'  de `ASESOR_DE_EJEMPLO` o de `ASESORES_CON_CARTERA` (lib/types.ts).')
        print(u'  Si es un registro historico legitimo, marcalo con')
        print(u'  `@asesor-historico:` y una razon de 25 caracteres o mas.')
        return 1
    print(u'  Ningun texto de pantalla nombra a un asesor sin cartera.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
