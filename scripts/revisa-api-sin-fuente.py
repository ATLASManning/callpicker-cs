# -*- coding: utf-8 -*-
u"""
UN ENDPOINT QUE SIRVE CIFRAS ESCRITAS A MANO
=============================================

El 10 dic 2026 habia TRES rutas vivas sirviendo datos inventados. La peor,
`/api/facturacion-excel`, publicaba «Ingresos Recurrentes (MRR) $245,689» y
«Total Facturacion $2,456,892» -- escritos a mano, de un orden de magnitud lo
bastante cercano al real para que alguien los citara sin sospechar. El MRR
institucional es el del GRC y nada mas.

Ninguna pantalla las llamaba. Daba igual: estaban servidas y en la lista de
permisos, asi que bastaba pedirlas.

QUE MARCA ESTE GUION
--------------------
Un `app/api/**/route.ts` que:

  1. no lee NINGUNA fuente -- ni `fs`, ni un `import` de `@/data` o `@/lib`,
     ni Supabase, ni un `fetch` -- y
  2. devuelve un objeto literal con numeros o cadenas de dinero/porcentaje.

O sea: una ruta cuyo cuerpo ES el dato. Eso no es un endpoint, es una cifra
publicada sin medicion.

NO MARCA una ruta que escribe, que valida, que devuelve `{ ok: true }` o un
error: esas no publican cifras.

LA ESCOTILLA
------------
`@api-sin-fuente:` con 25 caracteres o mas de razon, en las 5 lineas de
arriba. Pedir la razon es el punto: una escotilla sin justificacion se usa
para callar el guion.

  python scripts/revisa-api-sin-fuente.py
"""
from __future__ import print_function
import io
import os
import re
import sys

RAIZ = os.path.dirname(os.path.abspath(os.path.join(__file__, '..')))
API = os.path.join(RAIZ, 'app', 'api')

HATCH = re.compile(r'@api-sin-fuente:\s*(.+)')

# Senales de que la ruta LEE algo de fuera en vez de inventarlo.
FUENTE = (
    'supabase', 'readFile', 'readFileSync', 'fs.', "from 'fs'", 'from "fs"',
    'fetch(', 'require(', 'process.env', 'XLSX', 'request.json', 'req.json',
    'searchParams', 'cookies(', 'headers(',
)

# Una cifra publicada: un numero suelto, o una cadena de dinero/porcentaje.
CIFRA = re.compile(r""":\s*'?\$[\d,]|:\s*'\d+(\.\d+)?%'|:\s*-?\d[\d_]*(\.\d+)?\s*[,}\n]""")


def lee(ruta):
    with io.open(ruta, 'r', encoding='utf-8') as f:
        return f.read()


def main():
    if not os.path.isdir(API):
        print(u'  *** No existe app/api. El guion no puede barrer nada, asi que')
        print(u'      NO concluye que todo esta bien: falla.')
        return 1

    print(u'')
    print(u'  ENDPOINTS QUE PUBLICAN CIFRAS SIN FUENTE')
    print(u'  ' + u'-' * 72)

    revisados, marcados, escotillas = 0, 0, 0
    for base, dirs, files in os.walk(API):
        for f in files:
            if f != 'route.ts':
                continue
            ruta = os.path.join(base, f)
            rel = os.path.relpath(ruta, RAIZ)
            revisados += 1
            txt = lee(ruta)

            # ¿Lee algo de fuera? Entonces no inventa: fuera del barrido.
            if any(s in txt for s in FUENTE):
                continue
            # ¿Importa dato del propio repo? Tambien es una fuente.
            if re.search(r"import\s+[^\n]*from\s+'@/(data|lib)/", txt):
                continue

            # Las cifras que publica, fuera de comentarios.
            cuerpo = re.sub(r'/\*.*?\*/', u'', txt, flags=re.S)
            cuerpo = re.sub(r'//.*$', u'', cuerpo, flags=re.M)
            halladas = CIFRA.findall(cuerpo)
            if len(halladas) < 3:
                continue   # un `status: 500` suelto no es publicar cifras

            mh = HATCH.search(txt)
            if mh and len(mh.group(1).strip()) >= 25:
                escotillas += 1
                continue
            if mh:
                print(u'  *** %s  escotilla SIN razon suficiente (25+ caracteres)' % rel)
            else:
                print(u'  *** %s  publica ~%d cifras y no lee ninguna fuente'
                      % (rel, len(halladas)))
            marcados += 1

    print(u'')
    print(u'  %d route.ts barridos · %d marcado(s) · %d escotilla(s)'
          % (revisados, marcados, escotillas))
    print(u'')
    if marcados:
        print(u'  *** %d endpoint(s) publican cifras escritas a mano. ***' % marcados)
        print(u'  Una ruta cuyo cuerpo ES el dato no es un endpoint: es una cifra')
        print(u'  sin medicion, servida. Conectala a su fuente o retirala. Si hay')
        print(u'  una razon, escribela con `@api-sin-fuente:` (25+ caracteres).')
        return 1
    print(u'  Ninguna ruta publica cifras que no haya leido de algun lado.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
