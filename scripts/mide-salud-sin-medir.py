# -*- coding: utf-8 -*-
u"""
UNA CUENTA SIN SALUD MEDIDA, Y TRES LECTORES QUE LE INVENTAN UNA DISTINTA
=========================================================================

`cuentas.health_score` puede venir NULL. Tres sitios lo rellenan solos, y no
con el mismo numero:

    lib/atlas-context.ts   `health_score ?? 100`  -> salud PERFECTA
    lib/supabase.ts        `health_score ?? 50`   -> amarillo
    app/api/facturacion/   `health_score ?? 50`   -> «2 - En riesgo»

O sea que LA MISMA cuenta sin medir sale a la vez sin riesgo para Atlas,
amarilla en el tablero de direccion y en riesgo en facturacion. La
contradiccion interna es el detector mas barato que hay, y aqui esta escrita
en el codigo.

EL PEOR ES EL `?? 100`. Es el que lee Atlas para la linea «Por asesor
(N cuentas, M en riesgo)» y para el TOP de riesgo: una cuenta sin medir nunca
cumple `< 40`, asi que NUNCA puede contarse en riesgo. Un verde que no se
puede perder no es un verde. [[feedback-cero-sin-medicion]]

ESTE GUION NO OPINA: CUENTA.

Pregunta a la tabla cuantas filas vivas traen `health_score` nulo y, si hay
alguna, dice que veredicto le da cada uno de los tres lectores. Si no hay
ninguna hoy, lo dice tambien -- y eso NO cierra el hueco: el dia que entre un
alta sin medir, los tres mienten en tres direcciones y nada falla.

  python scripts/mide-salud-sin-medir.py
"""
from __future__ import print_function
import io
import json
import os
import sys
import urllib.request

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', line_buffering=True)
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def env(clave):
    ruta = os.path.join(RAIZ, '.env.local')
    if not os.path.exists(ruta):
        return None
    for linea in io.open(ruta, encoding='utf-8'):
        linea = linea.strip()
        if linea.startswith(clave + '='):
            return linea.split('=', 1)[1].strip().strip('"').strip("'")
    return None


URL = env('NEXT_PUBLIC_SUPABASE_URL')
KEY = env('SUPABASE_SERVICE_ROLE_KEY') or env('SUPABASE_SERVICE_KEY')
if not URL or not KEY:
    print(u'')
    print(u'  *** Falta NEXT_PUBLIC_SUPABASE_URL o la llave de servicio en')
    print(u'      `.env.local`. SIN FUENTE NO SE CONCLUYE NADA: este guion falla')
    print(u'      en vez de decir que todo esta bien.')
    sys.exit(2)


def rest(consulta):
    pet = urllib.request.Request(
        URL + '/rest/v1/' + consulta,
        headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY})
    return json.loads(urllib.request.urlopen(pet, timeout=120).read().decode('utf-8'))


# Los tres lectores, tal como estan escritos hoy. Si alguien cambia uno, este
# guion deja de describir el codigo -- por eso la ruta va al lado.
def veredicto_atlas(hs):
    v = 100 if hs is None else hs
    return u'en riesgo' if v < 40 else u'SIN riesgo'


def veredicto_tablero(hs):
    v = 50 if hs is None else hs
    if v >= 80: return u'verde'
    if v >= 60: return u'azul'
    if v >= 40: return u'amarillo'
    if v >= 20: return u'naranja'
    return u'rojo'


def veredicto_facturacion(hs, estado):
    if estado == 'hibernacion': return u'4 - Dormido'
    v = 50 if hs is None else hs
    if v < 40: return u'3 - Irregular'
    if v < 60: return u'2 - En riesgo'
    return u'1 - Regular'


print(u'')
print(u'  CUENTAS SIN SALUD MEDIDA')
print(u'  ' + u'=' * 72)

filas = rest('cuentas?select=consecutivo,empresa,asesor,estado,health_score'
             '&order=consecutivo')
vivas = [f for f in filas if f.get('estado') != 'cancelado']
sin = [f for f in vivas if f.get('health_score') is None]

print(u'  %d cuentas en la tabla · %d vivas · **%d sin `health_score`**'
      % (len(filas), len(vivas), len(sin)))
print(u'')

if not sin:
    print(u'  Hoy no hay ninguna. El hueco SIGUE ABIERTO: los tres respaldos')
    print(u'  estan en el codigo y el dia que entre un alta sin medir, la misma')
    print(u'  cuenta saldra sin riesgo para Atlas, amarilla en el tablero y en')
    print(u'  riesgo en facturacion. Que hoy no muerda no es que este cerrado.')
    print(u'')
    print(u'  Comprobacion con un caso de prueba (health_score = None):')
    print(u'    Atlas        -> %s' % veredicto_atlas(None))
    print(u'    Tablero      -> %s' % veredicto_tablero(None))
    print(u'    Facturacion  -> %s' % veredicto_facturacion(None, 'activo'))
    print(u'')
    print(u'  Los tres difieren, que es justo el defecto.')
    sys.exit(0)

print(u'  %-10s %-34s %-9s %-11s %-9s %s'
      % (u'CONSEC', u'EMPRESA', u'ASESOR', u'ATLAS', u'TABLERO', u'FACTURACION'))
print(u'  ' + u'-' * 86)
for f in sin:
    print(u'  %-10s %-34s %-9s %-11s %-9s %s' % (
        (f.get('consecutivo') or u'—')[:10],
        (f.get('empresa') or u'—')[:34],
        (f.get('asesor') or u'—')[:9],
        veredicto_atlas(None),
        veredicto_tablero(None),
        veredicto_facturacion(None, f.get('estado'))))

print(u'')
print(u'  *** %d cuenta(s) reciben TRES veredictos distintos del mismo dato'
      % len(sin))
print(u'      ausente. Ninguna puede contarse «en riesgo» para Atlas.')
sys.exit(1)
