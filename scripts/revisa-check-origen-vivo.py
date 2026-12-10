# -*- coding: utf-8 -*-
u"""El CHECK de `seguimientos.origen`, preguntado a la base EN LOS DOS SENTIDOS.

   Un CHECK que acepta todo no es un CHECK, y eso no se lee: se prueba. Aqui
   se comprueban las dos mitades, y la segunda es la que suele faltar:

     1. que ACEPTE los seis valores del catalogo;
     2. que RECHACE lo que no esta en el, con el codigo 23514.

   Si el paso 2 pasara en verde porque la base acepta cualquier cosa, la
   columna no estaria protegiendo nada: alguien escribiria `soport` con una
   errata y esa fila dejaria de ser de la mesa sin dejar de parecerlo — con la
   diferencia de que NADIE se enteraria, porque el reloj de silencio la leeria
   como de otra area y la alerta seguiria encendida sin motivo.
   [[feedback-probar-al-reves]]

   HERMANO DE `revisa-check-condicion-vivo.py`, que hace lo mismo para
   `alertas_episodios.condicion`. Son dos porque prueban tablas distintas y
   direcciones distintas —aquel mira que no RECHACE lo que el codigo emite,
   este que si RECHACE lo que nadie deberia escribir—. Si algun dia hace falta
   un tercero, generalizar estos dos antes de escribirlo: este guion ya tuvo
   un triplicado una vez (ver `544bf6c` y la retirada de
   `sonda-check-condicion.py` el 9 dic 2026).

   LA PRECAUCION QUE NO ES OPCIONAL
   --------------------------------
   Para probar la aceptacion hay que INSERTAR en `seguimientos`, que es una
   tabla viva, y luego borrar. Si el borrado fallara, quedarian filas falsas
   en la cuenta de prueba.

   Por eso las filas de prueba van con `tipo = 'nota'`: aunque el borrado
   fallase, una nota NO es canal de contacto, asi que `llegoAlCliente` la
   descarta y no mueve el reloj de nadie. La seguridad es una propiedad de la
   fila, no una confianza en el borrado. Y al final se comprueba que no quedo
   ninguna.

   Credenciales de `.env.local`, y NO se imprimen.

     python scripts/revisa-check-origen-vivo.py
"""
import io
import os
import re
import sys
import json
import urllib.request
import urllib.error

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', line_buffering=True)
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MARCA = 'PRUEBA_CHECK_ORIGEN'


def env(clave):
    for linea in io.open(os.path.join(RAIZ, '.env.local'), encoding='utf-8'):
        linea = linea.strip()
        if linea.startswith(clave + '='):
            return linea.split('=', 1)[1].strip().strip('"').strip("'")
    return None


URL = env('NEXT_PUBLIC_SUPABASE_URL')
KEY = env('SUPABASE_SERVICE_ROLE_KEY') or env('SUPABASE_SERVICE_KEY')
if not URL or not KEY:
    print(u'  *** faltan credenciales en .env.local'); sys.exit(2)

CAB = {'apikey': KEY, 'Authorization': 'Bearer ' + KEY,
       'Content-Type': 'application/json', 'Prefer': 'return=representation'}
SOLO_LEER = {'apikey': KEY, 'Authorization': 'Bearer ' + KEY}

# Los seis valores se LEEN del codigo, no se teclean: un espejo tecleado a mano
# deja de ser espejo el dia que alguien añada el septimo.
src = io.open(os.path.join(RAIZ, 'lib', 'contacto-cuenta.ts'), encoding='utf-8').read()
m = re.search(r'export const ORIGENES_SEGUIMIENTO\s*=\s*\[([\s\S]*?)\]\s*as const', src)
if not m:
    print(u'  *** no encuentro ORIGENES_SEGUIMIENTO en lib/contacto-cuenta.ts')
    sys.exit(2)
ORIGENES = re.findall(r"'([a-z_]+)'", m.group(1))
if not ORIGENES:
    print(u'  *** lei la constante pero sin valores dentro: la prueba no '
          u'significaria nada'); sys.exit(2)
print(u'\n  el codigo declara %d origenes: %s' % (len(ORIGENES), u', '.join(ORIGENES)))


def una_cuenta():
    r = urllib.request.Request(URL + '/rest/v1/cuentas?select=id&limit=1',
                               headers=SOLO_LEER)
    return json.loads(urllib.request.urlopen(r, timeout=30).read())[0]['id']


try:
    CUENTA = una_cuenta()
except Exception as e:
    print(u'  *** no pude leer una cuenta de prueba: %s' % e); sys.exit(2)


def intenta(origen):
    u"""Devuelve ('acepta', id) | ('rechaza', None) | ('sin_concluir', motivo).

       `sin_concluir` NO es un aprobado. Si la insercion falla por una razon
       que no es el CHECK de origen —una columna obligatoria, un permiso, la
       red— este guion no ha medido nada, y decirlo es la unica salida honesta.
       Contar ese fallo como «rechaza» inventaria una proteccion que no se ha
       comprobado."""
    fila = {
        'cuenta_id': CUENTA,
        'fecha': '2000-01-01',
        # `nota` a proposito: ver la cabecera. Si el borrado fallara, esta fila
        # no puede mover el reloj de contacto de nadie.
        'tipo': 'nota',
        'descripcion': MARCA + u' — borrar si aparece',
        'asesor': MARCA,
        'origen': origen,
    }
    req = urllib.request.Request(URL + '/rest/v1/seguimientos',
                                 data=json.dumps([fila]).encode('utf-8'),
                                 headers=CAB, method='POST')
    try:
        creada = json.loads(urllib.request.urlopen(req, timeout=30).read())
        return ('acepta', creada[0]['id'])
    except urllib.error.HTTPError as e:
        cuerpo = e.read().decode('utf-8', 'replace')
        try:
            j = json.loads(cuerpo)
        except Exception:
            j = {}
        codigo = j.get('code', '')
        if codigo == '23514' and 'origen' in cuerpo:
            return ('rechaza', None)
        return ('sin_concluir', u'%s %s' % (codigo, j.get('message', cuerpo[:90])))
    except Exception as e:
        return ('sin_concluir', unicode(e) if sys.version_info[0] < 3 else str(e))


def borra(id_):
    d = urllib.request.Request(URL + '/rest/v1/seguimientos?id=eq.' + id_,
                               headers=CAB, method='DELETE')
    urllib.request.urlopen(d, timeout=30).read()


fallos = []
sin_concluir = []

print(u'\n  LOS SEIS DEL CATALOGO — el CHECK tiene que ACEPTARLOS')
print(u'  ' + u'─' * 62)
for o in ORIGENES:
    estado, dato = intenta(o)
    if estado == 'acepta':
        print(u'    %-14s ok' % o)
        try:
            borra(dato)
        except Exception as e:
            fallos.append(u'no pude borrar la fila de prueba de `%s`: %s' % (o, e))
    elif estado == 'rechaza':
        print(u'    %-14s *** EL CHECK LO RECHAZA' % o)
        fallos.append(u'`%s` esta en el codigo y la base no lo admite' % o)
    else:
        print(u'    %-14s sin concluir: %s' % (o, dato))
        sin_concluir.append(o)

print(u'\n  LO QUE NO DEBE ENTRAR — el CHECK tiene que RECHAZARLO')
print(u'  ' + u'─' * 62)
BASURA = [
    (u'soport', u'una errata de `soporte`'),
    (u'KAM', u'mayusculas: el CHECK distingue y el codigo normaliza antes'),
    (u'', u'la cadena vacia'),
    (u'mesa', u'un sinonimo que nadie definio'),
    (u'kam; drop table', u'texto arbitrario'),
]
for valor, porque in BASURA:
    estado, dato = intenta(valor)
    etiqueta = valor if valor else u'(vacio)'
    if estado == 'rechaza':
        print(u'    %-16s rechazado — %s' % (etiqueta, porque))
    elif estado == 'acepta':
        print(u'    %-16s *** LO ACEPTA — %s' % (etiqueta, porque))
        fallos.append(u'el CHECK admite `%s`: no esta protegiendo nada' % etiqueta)
        try:
            borra(dato)
        except Exception as e:
            fallos.append(u'y encima no pude borrar esa fila: %s' % e)
    else:
        print(u'    %-16s sin concluir: %s' % (etiqueta, dato))
        sin_concluir.append(etiqueta)

# ── NO QUEDA NINGUNA FILA DE PRUEBA ─────────────────────────────────────────
print(u'')
try:
    r = urllib.request.Request(
        URL + '/rest/v1/seguimientos?select=id&asesor=eq.' + MARCA,
        headers=SOLO_LEER)
    quedan = json.loads(urllib.request.urlopen(r, timeout=30).read())
    if quedan:
        print(u'  *** QUEDAN %d FILAS DE PRUEBA EN `seguimientos`. Borralas:' % len(quedan))
        print(u'      delete from seguimientos where asesor = \'%s\';' % MARCA)
        fallos.append(u'%d filas de prueba sin borrar' % len(quedan))
    else:
        print(u'  la tabla quedo limpia: 0 filas de prueba.')
except Exception as e:
    print(u'  *** no pude comprobar si quedaron filas de prueba: %s' % e)
    fallos.append(u'no pude comprobar la limpieza')

print(u'')
if sin_concluir:
    print(u'  *** SIN CONCLUIR en %d caso(s): %s' % (len(sin_concluir),
                                                     u', '.join(sin_concluir)))
    print(u'      La sonda fallo por algo que NO es el CHECK, asi que no ha')
    print(u'      medido nada. No es un aprobado.')
    sys.exit(1)
if fallos:
    for f in fallos:
        print(u'  *** %s' % f)
    sys.exit(1)
print(u'  OK — el CHECK acepta los seis del catalogo y rechaza todo lo demas.')
