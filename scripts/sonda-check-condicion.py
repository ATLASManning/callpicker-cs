# -*- coding: utf-8 -*-
u"""
¿QUÉ VALORES DE `condicion` ACEPTA HOY `alertas_episodios`?
===========================================================

En el repositorio hay DOS migraciones escritas y sin señal de haberse corrido
(`migracion-condicion-mesa.sql`, `migracion-condicion-facturacion.sql`), y los
comentarios de `lib/alertas.ts` dicen una cosa y el `CREATE TABLE` otra. **Lo
que el CHECK acepta no se deduce leyendo: se pregunta.**

Y se pregunta AL REVÉS, que es la única forma de probar una validación: se
intenta meter cada valor y se mira el código de error. **23514 es el CHECK
rechazando.** Cualquier otro código dice que la fila de prueba está mal
armada, no que la base rechace el valor — y confundir las dos cosas haría
creer que una condición está bloqueada cuando lo que falla es la sonda.
[[feedback-probar-al-reves]]

La fila de prueba se borra siempre, incluso si la sonda revienta.

    python scripts/sonda-check-condicion.py

Salida 0 siempre: esto MIDE, no aprueba.
"""
from __future__ import print_function

import io
import json
import os
import sys
import urllib.error
import urllib.request

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Los ocho del CREATE TABLE + los cuatro que las migraciones pendientes añaden.
CANDIDATAS = ['medicion', 'consumo', 'contacto', 'radar', 'contactos', 'ficha',
              'trabajo', 'escrito', 'mesa', 'importe', 'atencion', 'facturacion']

CENTINELA = 'sonda-check-condicion'


def entorno():
    ruta = os.path.join(RAIZ, '.env.local')
    d = {}
    if not os.path.exists(ruta):
        return d
    for linea in io.open(ruta, encoding='utf-8'):
        linea = linea.strip()
        if not linea or linea.startswith('#') or '=' not in linea:
            continue
        k, v = linea.split('=', 1)
        d[k.strip()] = v.strip().strip('"').strip("'")
    return d


def pide(env, metodo, recurso, cuerpo=None, prefer=None):
    base = env.get('NEXT_PUBLIC_SUPABASE_URL', '').rstrip('/')
    llave = env.get('SUPABASE_SERVICE_ROLE_KEY')
    if not base or not llave:
        return None, None, u'faltan credenciales en .env.local'
    cab = {'apikey': llave, 'Authorization': 'Bearer %s' % llave,
           'Accept': 'application/json', 'Content-Type': 'application/json'}
    if prefer:
        cab['Prefer'] = prefer
    datos = json.dumps(cuerpo).encode('utf-8') if cuerpo is not None else None
    pet = urllib.request.Request('%s/rest/v1/%s' % (base, recurso),
                                 data=datos, headers=cab, method=metodo)
    try:
        with urllib.request.urlopen(pet, timeout=30) as r:
            crudo = r.read().decode('utf-8')
            return (json.loads(crudo) if crudo.strip() else []), None, None
    except urllib.error.HTTPError as e:
        crudo = e.read().decode('utf-8', 'replace')
        try:
            j = json.loads(crudo)
            return None, j.get('code'), j.get('message') or crudo[:200]
        except ValueError:
            return None, None, u'HTTP %s · %s' % (e.code, crudo[:200])
    except Exception as e:                                    # noqa: BLE001
        return None, None, u'%s' % e


def main():
    env = entorno()

    # ── 1. LO QUE YA ESTÁ GUARDADO ──────────────────────────────────────────
    filas, _, err = pide(env, 'GET', 'alertas_episodios?select=condicion&limit=10000')
    if err:
        print(u'NO SE PUDO LEER `alertas_episodios`: %s' % err)
        print(u'La sonda NO midio nada. Esto no es «no hay episodios».')
        return 0
    presentes = {}
    for f in filas or []:
        presentes[f['condicion']] = presentes.get(f['condicion'], 0) + 1

    print(u'')
    print(u'CONDICIONES CON EPISODIOS YA GUARDADOS')
    print(u'=' * 62)
    if presentes:
        for k in sorted(presentes, key=lambda x: -presentes[x]):
            print(u'  %-14s %5d' % (k, presentes[k]))
    else:
        print(u'  ninguna')
    print(u'')
    print(u'  OJO: que un valor NO aparezca aqui no prueba que la base lo')
    print(u'  rechace. Puede que simplemente nunca se haya dado el caso.')

    # ── 2. LA PRUEBA AL REVÉS ───────────────────────────────────────────────
    cuentas, _, err = pide(env, 'GET', 'cuentas?select=id&limit=5000')
    if err or not cuentas:
        print(u'')
        print(u'No se pudo tomar una cuenta de prueba (%s).' % (err or u'cero filas'))
        print(u'La prueba al reves NO se corrio: lo de arriba es lo unico medido.')
        return 0

    # HAY UN INDICE UNICO (cuenta_id, condicion) SOBRE LOS EPISODIOS ABIERTOS.
    # Usar una sola cuenta para las doce devolvia 23505 --clave duplicada-- en
    # las seis condiciones que esa cuenta ya tenia abiertas, y la sonda las
    # dejaba «sin concluir». No era el CHECK: era mi cuenta de prueba. Asi que
    # para cada condicion se elige una cuenta que NO la tenga abierta.
    abiertos, _, err = pide(
        env, 'GET', 'alertas_episodios?estado=eq.abierta&select=cuenta_id,condicion&limit=10000')
    if err:
        print(u'')
        print(u'No se pudieron leer los episodios abiertos: %s' % err)
        print(u'La prueba al reves NO se corrio.')
        return 0
    ocupadas = {}
    for f in abiertos or []:
        ocupadas.setdefault(f['condicion'], set()).add(f['cuenta_id'])
    todas = [c['id'] for c in cuentas]

    # ── LA FILA DE PRUEBA SE COPIA DE UNA REAL ──────────────────────────────
    # El primer intento la armaba a mano y fue una persecucion de NOT NULLs:
    # `severidad` (que no existe), `dueno`, `abierto_en`, `confirmada_el`...
    # Cada ronda devolvia doce «sin concluir». Copiar una fila que la base YA
    # acepto garantiza que lo UNICO que puede rechazarla es el campo que estoy
    # probando, que es justo lo que una prueba al reves necesita.
    modelo, _, err = pide(env, 'GET', 'alertas_episodios?select=*&limit=1')
    if err or not modelo:
        print(u'')
        print(u'No hay una fila que copiar (%s).' % (err or u'tabla vacia'))
        print(u'La prueba al reves NO se corrio.')
        return 0
    base_fila = dict(modelo[0])
    for k in ('id', 'creado_en', 'actualizado_en'):
        base_fila.pop(k, None)

    print(u'')
    print(u'PRUEBA AL REVES · se intenta INSERTAR cada valor')
    print(u'=' * 62)
    acepta, rechaza, raros = [], [], []
    for cond in CANDIDATAS:
        libre = next((c for c in todas if c not in ocupadas.get(cond, set())), None)
        if libre is None:
            raros.append((cond, None, u'todas las cuentas ya tienen esta condicion abierta'))
            print(u'  ?        %-13s sin cuenta libre para probar' % cond)
            continue
        fila = dict(base_fila)
        fila['cuenta_id'] = libre
        fila['condicion'] = cond
        fila['tipo'] = CENTINELA
        fila['tipo_apertura'] = CENTINELA
        _, codigo, msg = pide(env, 'POST', 'alertas_episodios', [fila],
                              prefer='return=representation')
        if codigo is None and msg is None:
            acepta.append(cond)
            print(u'  ACEPTA   %s' % cond)
        elif codigo == '23514':
            rechaza.append(cond)
            print(u'  RECHAZA  %-13s (23514 = el CHECK)' % cond)
        else:
            # NO se cuenta como rechazo: el fallo es de la sonda, no del CHECK.
            raros.append((cond, codigo, msg))
            print(u'  ?        %-13s codigo %s · %s' % (cond, codigo, (msg or u'')[:70]))

    # ── 3. LIMPIEZA, PASE LO QUE PASE ───────────────────────────────────────
    _, _, errb = pide(env, 'DELETE', 'alertas_episodios?tipo=eq.%s' % CENTINELA)
    print(u'')
    print(u'  limpieza de las filas centinela: %s' % (u'FALLO: %s' % errb if errb else u'ok'))

    print(u'')
    print(u'RESUMEN')
    print(u'  acepta : %s' % (u', '.join(acepta) or u'ninguna'))
    print(u'  rechaza: %s' % (u', '.join(rechaza) or u'ninguna'))
    if raros:
        print(u'  SIN CONCLUIR (la sonda fallo, no el CHECK): %s'
              % u', '.join(c for c, _, _ in raros))
    print(u'')
    return 0


if __name__ == '__main__':
    sys.exit(main())
