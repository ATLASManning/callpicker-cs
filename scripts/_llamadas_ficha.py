# -*- coding: utf-8 -*-
u"""Lectura UNICA de `app/cuentas/llamadas-data.ts`.

   Dos guiones distintos tecleando el mismo parseo dejan de ser el mismo
   parseo: el segundo caso con `LLAMADAS_META` en vez de `LLAMADAS` —el prefijo
   es el mismo— y reviento. Un espejo tecleado a mano deja de ser espejo.
"""
import io
import json
import os
import re

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARCHIVO = os.path.join(RAIZ, 'app', 'cuentas', 'llamadas-data.ts')


def _sin_coma_final(s):
    # El generador emite TypeScript: coma antes de la llave de cierre, que es
    # valida alli e invalida en JSON.
    return re.sub(r',(\s*[}\]])', r'\1', s)


def carga():
    u"""Devuelve (META, LLAMADAS). Revienta si no encuentra el bloque: un
       diccionario vacio se leeria despues como «esta cuenta no tiene
       llamadas», que es un cero fabricado por el parseo."""
    tx = io.open(ARCHIVO, encoding='utf-8').read()
    mm = re.search(r'LLAMADAS_META: LlamadasMeta = (\{.*?\})\n', tx, re.S)
    if not mm:
        raise SystemExit(u'No se encontro LLAMADAS_META en %s' % ARCHIVO)
    meta = json.loads(_sin_coma_final(mm.group(1)))
    # OJO: `LLAMADAS_META` empieza igual que `LLAMADAS`. El patron tiene que
    # pedir el tipo, no solo el nombre.
    m = re.search(r'export const LLAMADAS: Record<string, LlamadasCuenta>\s*=\s*(\{.*)',
                  tx, re.S)
    if not m:
        raise SystemExit(u'No se encontro el objeto LLAMADAS en %s' % ARCHIVO)
    cru = m.group(1)
    fin = cru.rfind('\n}')
    if fin < 0:
        raise SystemExit(u'No se encontro el cierre del objeto LLAMADAS.')
    datos = json.loads(_sin_coma_final(cru[:fin + 2]))
    if not datos:
        raise SystemExit(u'El objeto LLAMADAS salio VACIO. Eso es un parseo '
                         u'roto, no una cartera sin llamadas.')
    return meta, datos
