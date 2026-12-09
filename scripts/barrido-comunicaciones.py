# -*- coding: utf-8 -*-
u"""
EL BARRIDO DEL REGISTRO DE COMUNICACIONES — la lista de trabajo, y su control
=============================================================================

    python scripts/barrido-comunicaciones.py              # la lista de trabajo
    python scripts/barrido-comunicaciones.py --autoprueba # probar el detector

POR QUÉ EXISTE
--------------
El Registro de comunicaciones (el conector `com-contexto` de n8n) es la ÚNICA
fuente que este proyecto no puede leer solo: se abre con Google SSO de
@callpicker.com, que es sesión de navegador, y **no existe
`CONECTOR_COMUNICACIONES_TOKEN`**. Ver [[conector-comunicaciones]].

Así que el barrido lo hace un navegador con la sesión de una persona, cuenta
por cuenta. Este guion NO sale a la red: arma la lista de trabajo —qué CID,
de quién, en qué orden— y guarda lo leído conforme va entrando.

LA TRAMPA QUE JUSTIFICA EL `--autoprueba`
------------------------------------------
Sin sesión el conector devuelve **HTTP 200 con la pantalla de login**, y un
CID inexistente devuelve «No encontré nada». Las dos cosas se leen como una
página perfectamente normal. Si el barrido las cuenta como «esta cuenta no
tiene comunicaciones», fabrica 200 silencios y cada uno parece un dato.

    UNA CUENTA SIN PERMISO SE VE IGUAL QUE UNA CUENTA SIN ACTIVIDAD.

Por eso `clasifica()` tiene tres salidas y ninguna es «vacío»:

    'login'      → NO MEDIBLE. No hay sesión. No es un cero.
    'sin-datos'  → el conector respondió y dijo que no encontró ese CID.
    'ficha'      → hay ficha. Ésa es la única que se puede contar.

y el `--autoprueba` la ejercita con las tres, incluida la que más duele: una
ficha real que MENCIONA la palabra «Entrar» no es una pantalla de login.
[[feedback-cero-sin-medicion]] [[feedback-probar-al-reves]]
"""
from __future__ import print_function
import io
import json
import os
import sys
import unicodedata
import urllib.parse
import urllib.request

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', line_buffering=True)
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

CONECTOR = u'https://n8n-gtc.connectors.callpicker.com/webhook/com-contexto'

# El rótulo que SÓLO aparece en una ficha de verdad. Medido el 11 nov 2026 y
# vuelto a medir el 9 dic 2026: la pantalla de login pesa 745 bytes y no lo
# trae; la ficha de ABRL (CID 26654) pesaba 68,609 y sí.
ROTULO_FICHA = u'comunicaciones'


def plano(s):
    s = unicodedata.normalize('NFD', (s or u'').strip())
    return u''.join(c for c in s if unicodedata.category(c) != 'Mn').lower()


def clasifica(titulo, texto):
    u"""Qué es lo que devolvió el conector. NUNCA devuelve «vacío».

    El orden importa: se descarta el login ANTES de buscar la ficha, porque
    la pantalla de login también dice «Registro de comunicaciones» en su
    encabezado — o sea que el rótulo de ficha, solo, da un falso positivo.
    Eso lo encontró la autoprueba, no yo.
    """
    t = plano(titulo)
    cuerpo = plano(texto)

    # ① El título es el delator barato: la pantalla de login se llama «Entrar».
    if t == u'entrar' or u'entra con tu cuenta de google' in cuerpo:
        return u'login'

    # ② El conector contestó y dijo que no conoce ese identificador.
    if u'no encontre nada' in cuerpo:
        return u'sin-datos'

    # ③ Sólo ahora vale buscar el rótulo de ficha.
    if ROTULO_FICHA in cuerpo:
        return u'ficha'

    # Nada de lo anterior: no se adivina. Se dice que no se sabe.
    return u'desconocido'


def liga(cid):
    return u'%s?q=%s' % (CONECTOR, urllib.parse.quote(unicode_str(cid)))


def unicode_str(x):
    try:
        return x if isinstance(x, str) else str(x)
    except Exception:
        return u''


# ── AUTOPRUEBA ───────────────────────────────────────────────────────────────

def autoprueba():
    LOGIN = (u'Entrar', u'Registro de comunicaciones\n'
                        u'Entra con tu cuenta de Google de Callpicker '
                        u'(@callpicker.com).\nEntrar con Google')
    VACIO = (u'Registro de comunicaciones', u'No encontré nada para 999999999.')
    FICHA = (u'Registro de comunicaciones',
             u'ABRL SISTEMAS & PROYECTOS\nCUENTAS DE CALLPICKER\n'
             u'comunicaciones (14)\nTicket #4521 Pendiente')
    # La que de verdad importa: una ficha que CONTIENE la palabra «Entrar»
    # —un ticket titulado «No puede entrar al portal»— no es un login.
    TRAMPA = (u'Registro de comunicaciones',
              u'EURO STERN\ncomunicaciones (7)\n'
              u'Ticket: el cliente no puede Entrar con Google al portal')

    casos = [
        (u'login se detecta por titulo',          LOGIN,  u'login'),
        (u'sin-datos se detecta',                 VACIO,  u'sin-datos'),
        (u'ficha se detecta',                     FICHA,  u'ficha'),
        (u'ficha que MENCIONA Entrar sigue ficha', TRAMPA, u'ficha'),
    ]
    # Control negativo extra: un login cuyo titulo venga vacio todavia se
    # caza por el cuerpo. Si alguien "arregla" el titulo, esto lo sostiene.
    casos.append((u'login sin titulo se caza por el cuerpo',
                  (u'', LOGIN[1]), u'login'))

    ok = 0
    print(u'\n  AUTOPRUEBA DEL DETECTOR')
    print(u'  ' + u'─' * 68)
    for nombre, (tit, txt), esperado in casos:
        got = clasifica(tit, txt)
        bien = got == esperado
        ok += 1 if bien else 0
        print(u'  %s  %-42s esperado=%-10s dio=%s'
              % (u'ok  ' if bien else u'FALLA', nombre, esperado, got))
    print(u'  ' + u'─' * 68)
    print(u'  %d/%d' % (ok, len(casos)))
    return 0 if ok == len(casos) else 1


# ── LA LISTA DE TRABAJO ──────────────────────────────────────────────────────

def env(clave):
    ruta = os.path.join(RAIZ, '.env.local')
    if not os.path.exists(ruta):
        return None
    for linea in io.open(ruta, encoding='utf-8'):
        linea = linea.strip()
        if linea.startswith(clave + '='):
            return linea.split('=', 1)[1].strip().strip('"').strip("'")
    return None


def rest(url, key, consulta):
    pet = urllib.request.Request(
        url + '/rest/v1/' + consulta,
        headers={'apikey': key, 'Authorization': 'Bearer ' + key})
    return json.loads(urllib.request.urlopen(pet, timeout=120).read().decode('utf-8'))


def lista_de_trabajo():
    URL = env('NEXT_PUBLIC_SUPABASE_URL')
    KEY = env('SUPABASE_SERVICE_ROLE_KEY') or env('SUPABASE_SERVICE_KEY')
    if not URL or not KEY:
        print(u'\n  NO MEDIBLE: falta NEXT_PUBLIC_SUPABASE_URL o la llave de '
              u'servicio en .env.local.')
        print(u'  No se inventa una lista de cuentas. Sin credencial no hay '
              u'universo que barrer.')
        return 2

    cuentas = rest(URL, KEY,
                   'cuentas?select=id,cid,consecutivo,empresa,asesor,estado'
                   '&limit=5000')

    con_cid, sin_cid = [], []
    for c in cuentas:
        cid = unicode_str(c.get('cid') or u'').strip()
        asesor = (c.get('asesor') or u'').strip()
        fila = {
            'id': c.get('id'),
            'cid': cid,
            'consecutivo': (c.get('consecutivo') or u'').strip(),
            'empresa': (c.get('empresa') or u'').strip(),
            'asesor': asesor or u'(sin asesor)',
            'estado': (c.get('estado') or u'(sin estado)'),
            'liga': liga(cid) if cid else None,
        }
        (con_cid if cid else sin_cid).append(fila)

    print(u'\n  LISTA DE TRABAJO · Registro de comunicaciones')
    print(u'  ' + u'═' * 68)
    print(u'  %d cuentas en la tabla' % len(cuentas))
    print(u'  %d con CID  →  se pueden consultar' % len(con_cid))
    if sin_cid:
        print(u'  %d SIN CID  →  NO se pueden consultar. El cruce va por CID; '
              u'por nombre' % len(sin_cid))
        print(u'              se mezclan cuentas. Quedan fuera y se dice.')

    por_asesor = {}
    for f in con_cid:
        por_asesor.setdefault(f['asesor'], []).append(f)

    print(u'\n  por asesor')
    for a in sorted(por_asesor, key=lambda x: -len(por_asesor[x])):
        filas = por_asesor[a]
        estados = {}
        for f in filas:
            estados[f['estado']] = estados.get(f['estado'], 0) + 1
        det = u', '.join(u'%s %d' % (k, v)
                         for k, v in sorted(estados.items(), key=lambda x: -x[1]))
        print(u'    %-16s %4d   %s' % (a, len(filas), det))

    if sin_cid:
        print(u'\n  las que quedan fuera por no tener CID')
        for f in sorted(sin_cid, key=lambda x: x['empresa'])[:40]:
            print(u'    %-6s %-38s %s'
                  % (f['consecutivo'], f['empresa'][:38], f['asesor']))

    destino = os.path.join(RAIZ, 'data', 'barrido-comunicaciones-lista.json')
    with io.open(destino, 'w', encoding='utf-8') as fh:
        fh.write(json.dumps({
            'generado_por': 'scripts/barrido-comunicaciones.py',
            'cuentas_en_tabla': len(cuentas),
            'con_cid': len(con_cid),
            'sin_cid': len(sin_cid),
            'nota': (u'Lista de trabajo. NO contiene lecturas: el conector '
                     u'sólo se abre con sesión de navegador.'),
            'trabajo': sorted(con_cid, key=lambda f: (f['asesor'], f['empresa'])),
            'fuera_por_falta_de_cid': sorted(sin_cid, key=lambda f: f['empresa']),
        }, ensure_ascii=False, indent=2))
    print(u'\n  escrito  %s' % destino)
    return 0


if __name__ == '__main__':
    if '--autoprueba' in sys.argv:
        raise SystemExit(autoprueba())
    raise SystemExit(lista_de_trabajo())
