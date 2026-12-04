"""Genera data/analisis-llamadas.json para el apartado «Análisis de Llamadas».

   Es una agregación MÁS RICA que la de las fichas de cuenta. Allá se guardan
   solo los marginales de día y de hora —y se descartó el mapa de calor a
   propósito, porque con una cuenta sola la rejilla de 168 celdas repetía la
   misma silueta gastando 156px—. Aquí sí se cruza: con 148 cuentas y 4.2
   millones de llamadas el patrón día×hora es el hallazgo, no el adorno.

   Qué emite, por cuenta y en global:
     · serie por mes con los cuatro desenlaces
     · matriz día de la semana × hora (total y no contestadas)
     · serie diaria, para ver la tendencia fina y los huecos del archivo
     · destinos con contestadas, minutos y números distintos
     · ventana real por dirección

   Vive en data/ y lo lee el API del lado del servidor: 1.5 MB no tienen por
   qué viajar al navegador. Mismo patrón que data/cortes-facturacion.xlsx.

   Las seis fuentes y sus trampas están documentadas en
   scripts/gen-llamadas-data.py; aquí se reusan las mismas decisiones:
   la Parte 2 de salientes es copia de la Parte 1 y no se lee, las columnas se
   resuelven por NOMBRE, y las filas sin columna de destino van a un bucket
   propio que jamás se mezcla con «(sin destino registrado)».
"""
import sys, io, os, re, json, datetime, collections
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', line_buffering=True)
import openpyxl
# Los nombres llegan con la codificación rota desde el origen («Bit√°cora»).
# El mismo helper lo usa gen-llamadas-data.py: los dos paneles tienen que decir
# lo mismo del mismo destino.
from _texto_roto import arregla, reporte as reporteTexto
# `ruta()` ABORTA si no encuentra la fuente. Antes esto era un `print` más un
# `continue`, y así el generador emitía una salida completa construida con cero
# filas cuando movieron la carpeta. El motivo largo está en scripts/_fuentes.py.
from _fuentes import ruta

ARCH = r"D:\Archivos"
SALIDA = r"D:\Windows\Projects\callpicker-cs\data\analisis-llamadas.json"

# ── FUSIONA, NO REEMPLAZA ─────────────────────────────────────────────────
#
# Lo mismo que en `gen-llamadas-data.py`, y por el mismo motivo: los archivos
# de las entregas anteriores ya no estan en disco, asi que reescribir la
# salida borraria la lectura de 144 cuentas sin forma de recuperarla.
#
# Y aqui importa MAS que en el otro generador: este archivo lo lee
# `lib/llamadas-resumen.ts`, de donde sale `tieneLlamadas` — el campo que
# decide si el motor de alertas le pide al cliente su Excel de llamadas.
# Perderlo mandaria a 144 cuentas a pedir un archivo que ya tenemos, que es
# exactamente el defecto que direccion señalo en GRUPO FRISA el 12 oct 2026.
FUSIONA = True

# La lista de fuentes vive en `_fuentes_llamadas.py` porque la lee TAMBIEN
# `gen-llamadas-data.py`. Estuvo teclada en los dos; al entrar los exportes
# por cuenta de diciembre —con hoja y con CIDs que hay que saltar— esa copia
# dejo de poder mantenerse igual a mano. El motivo largo esta alla.
from _fuentes_llamadas import FUENTES, salta, hoja_de

SALTADAS = collections.Counter()

SIN_DESTINO = '(sin destino registrado)'
NO_EXPORTADO = '(destino no venía en el archivo)'
ALIAS = {
    'tipo': ['destination_type'], 'fecha': ['date'], 'cid': ['customer_id'],
    'empresa': ['empresa', 'Nombre Empresa', 'Nombre de Empresa'],
    'destino': ['destination_data_1'], 'caller': ['caller_id'], 'minutos': ['total_minutes'],
}
# Los cuatro desenlaces de una entrante, en el orden en que se apilan.
TIPOS_ENT = ['Redirected', 'Self_service', 'Voicemail', 'Lost']


def cid_de(v):
    if v is None:
        return ''
    if isinstance(v, float) and float(v).is_integer():
        return str(int(v))
    s = str(v).strip()
    return '' if s.upper() == 'NULL' else s


def texto(v):
    s = str(v or '').strip()
    return '' if s.upper() == 'NULL' else s


def mins(v):
    s = str(v or '').strip()
    if not s or s.upper() == 'NULL':
        return 0.0
    try:
        return float(s)
    except Exception:
        return 0.0


def nueva():
    return {
        'empresa': collections.Counter(), 'corte': '',
        'ent': {'tipos': collections.Counter(),
                'meses': collections.defaultdict(collections.Counter),
                'dh': collections.Counter(), 'dhL': collections.Counter(),
                'dia': collections.Counter(), 'diaL': collections.Counter(),
                'dest': collections.defaultdict(lambda: {'l': 0, 'c': 0, 'm': 0.0, 'n': set(),
                                                           'redir': 0, 'ivr': 0, 'buzon': 0}),
                'desde': None, 'hasta': None, 'sinCol': 0},
        'sal': {'tipos': collections.Counter(),
                'meses': collections.defaultdict(collections.Counter),
                'dh': collections.Counter(), 'dhL': collections.Counter(),
                'dia': collections.Counter(), 'diaL': collections.Counter(),
                'desde': None, 'hasta': None},
    }


D = collections.defaultdict(nueva)

for arch, dire, corte, hoja, _hasta in FUENTES:
    # `ruta()` ABORTA si no encuentra el archivo. Antes esto era un `continue`
    # con un aviso impreso, y eso es la peor combinacion posible: al moverse las
    # fuentes a una subcarpeta el generador habria emitido un JSON construido con
    # cero filas, con su `meta` y su fecha, sin fallar. Un tablero leyendo eso
    # publica cero llamadas en toda la cartera y lo lee como hallazgo.
    camino = ruta(arch)
    if arch == 'Salientes Mayor consumo 40 Parte 2.xlsx':
        print('-- omitida (copia exacta de la Parte 1) %s' % arch)
        continue
    wb = openpyxl.load_workbook(camino, data_only=True, read_only=True)
    ws = hoja_de(wb, hoja, arch)
    it = ws.iter_rows(values_only=True)
    cab = [str(c).strip() if c is not None else '' for c in next(it)]
    ix = {k: next((cab.index(n) for n in ns if n in cab), None) for k, ns in ALIAS.items()}
    print('%-46s %s %s destino=%s' % (arch[:46], dire, corte, 'si' if ix['destino'] is not None else 'NO'))
    n = 0
    for r in it:
        n += 1
        if n % 500000 == 0:
            print('    ... %s' % format(n, ','))
        cid = cid_de(r[ix['cid']])
        if not cid:
            continue
        # Las cuentas con exporte propio de diciembre NO se leen de la entrega
        # de octubre: enero-octubre viene en los dos y se contaria dos veces.
        # Ver `_fuentes_llamadas.py`.
        if salta(cid, corte):
            SALTADAS[cid] += 1
            continue
        v = D[cid]
        v['corte'] = v['corte'] or corte
        if ix['empresa'] is not None:
            e = arregla(texto(r[ix['empresa']]))
            if e:
                v['empresa'][e] += 1
        t = texto(r[ix['tipo']]) or 'Desconocido'
        f = r[ix['fecha']]
        d = v[dire]
        d['tipos'][t] += 1
        esPerdida = (t == 'Lost') if dire == 'ent' else (t in ('Lost', 'Lost_by_agent'))

        if isinstance(f, datetime.datetime):
            iso, mes = f.strftime('%Y-%m-%d'), f.strftime('%Y-%m')
            d['meses'][mes][t] += 1
            d['meses'][mes]['total'] += 1
            k = f.weekday() * 24 + f.hour
            d['dh'][k] += 1
            d['dia'][iso] += 1
            if esPerdida:
                d['dhL'][k] += 1
                d['diaL'][iso] += 1
            if d['desde'] is None or iso < d['desde']:
                d['desde'] = iso
            if d['hasta'] is None or iso > d['hasta']:
                d['hasta'] = iso

        if dire == 'ent':
            if ix['destino'] is not None:
                # Se repara ANTES de usarlo como llave, para que «Bit√°cora 1»
                # y «Bitácora 1» dejen de ser dos destinos distintos.
                dest = arregla(texto(r[ix['destino']])) or SIN_DESTINO
            else:
                dest = NO_EXPORTADO
                d['sinCol'] += 1
            dd = d['dest'][dest]
            dd['m'] += mins(r[ix['minutos']]) if ix['minutos'] is not None else 0.0
            if esPerdida:
                dd['l'] += 1
                num = texto(r[ix['caller']]) if ix['caller'] is not None else ''
                if num:
                    dd['n'].add(num)
            else:
                dd['c'] += 1
                # El desglose DENTRO de «no perdidas», que hasta el 7 oct 2026
                # no se guardaba. Sin esto la tabla por destino sólo puede decir
                # «todo lo que no fue Lost» y ahí van juntas la que atendió una
                # persona, la que resolvió el menú y la que cayó al buzón.
                #
                # Lo del menú estaba declarado al pie de la pantalla; el buzón
                # no estaba declarado en ninguna parte, y es literalmente lo que
                # describió Daniel: «que te entre el buzón de voz y en
                # Callpicker aparezcan todas contestadas». Son 25,429 llamadas,
                # el 1.0% de las entrantes.
                #
                # Mientras no se regenere, los dos tableros rotulan la columna
                # «No perdidas», que es verdad con el dato viejo. Con estos
                # campos puede volver a llamarse «Atendidas» y ser cierto.
                if t == 'Voicemail':
                    dd['buzon'] += 1
                elif t == 'Self_service':
                    dd['ivr'] += 1
                else:
                    dd['redir'] += 1
    wb.close()
    print('    %s filas' % format(n, ','))

# Lo saltado se DICE. Un filtro callado es indistinguible de una fuente que no
# traia el dato, y aqui lo que se filtra son llamadas de clientes que facturan.
if SALTADAS:
    print()
    print('filas de la entrega de octubre SALTADAS por tener exporte propio de '
          'diciembre (ese exporte es superconjunto):')
    for cid, k in sorted(SALTADAS.items(), key=lambda x: -x[1]):
        print('    CID %-8s %s filas' % (cid, format(k, ',')))

# ── Volcado ─────────────────────────────────────────────────────────────────
def matriz(cnt):
    """168 celdas (7 días × 24 horas) en una lista plana. 0 donde no hubo nada."""
    return [cnt.get(i, 0) for i in range(168)]


TOP_DESTINOS = 14


def destinos_de(e):
    """Los destinos de una cuenta SIN perder nada en el camino.

       Antes esto era `sorted(...)[:14]` a secas, y mentía de tres formas a la
       vez: la tabla del panel no sumaba el KPI de su propia cabecera (quedaban
       fuera 19,320 no contestadas y 281,919 contestadas de la cartera); un
       destino visible publicaba solo las cuentas donde alcanzó a entrar en su
       top-14, así que «Ventas» mostraba menos de lo que el archivo tenía; y
       como el orden del agregado se calcula sobre esas sumas mutiladas, el
       orden mismo podía salir mal.

       El generador de la ficha de cuenta ya resolvía esto bien
       (gen-llamadas-data.py:243-247). Aquí se aplica lo mismo: lo que no entra
       al top se acumula en «otros destinos» y el assert obliga a que cierre.
       Cerrar es la parte que importa — el bucket sin la verificación vuelve a
       permitir que algo se pierda en silencio.

       Los dos buckets de calidad de dato no compiten por las 14 ranuras: no
       son destinos que el cliente haya configurado, son huecos del archivo.
    """
    dest, vistos = [], set()
    for especial in (SIN_DESTINO, NO_EXPORTADO):
        x = e['dest'].get(especial)
        if x:
            dest.append({'d': especial, 'l': x['l'], 'c': x['c'],
                         'min': round(x['m']), 'n': len(x['n']), 'redir': x['redir'], 'ivr': x['ivr'], 'buzon': x['buzon']})
            vistos.add(especial)
    conNombre = sorted(((d, x) for d, x in e['dest'].items() if d not in vistos),
                       key=lambda p: -p[1]['l'])
    for d, x in conNombre[:TOP_DESTINOS]:
        dest.append({'d': d, 'l': x['l'], 'c': x['c'],
                     'min': round(x['m']), 'n': len(x['n']), 'redir': x['redir'], 'ivr': x['ivr'], 'buzon': x['buzon']})
    resto = conNombre[TOP_DESTINOS:]
    if resto:
        # n va en -1 a propósito: son conjuntos de números DISTINTOS por cada
        # destino y no se pueden unir sumándolos. Publicar «no se sabe» es
        # correcto; sumarlos sería inventar un conteo de distintos que nadie
        # calculó.
        dest.append({'d': 'otros destinos',
                     'l': sum(x['l'] for _, x in resto),
                     'c': sum(x['c'] for _, x in resto),
                     'min': round(sum(x['m'] for _, x in resto)),
                     'redir': sum(x['redir'] for _, x in resto), 'ivr': sum(x['ivr'] for _, x in resto), 'buzon': sum(x['buzon'] for _, x in resto), 
                     'n': -1, 'otros': len(resto)})
    return dest


cuentas = {}
for cid, v in D.items():
    e, s = v['ent'], v['sal']
    dest = destinos_de(v['ent']) if v['ent']['tipos'] else []
    if dest:
        lost = e['tipos'].get('Lost', 0)
        total = sum(e['tipos'].values())
        assert sum(x['l'] for x in dest) == lost, \
            'destinos no cierran en no contestadas, CID %s' % cid
        assert sum(x['c'] for x in dest) == total - lost, \
            'destinos no cierran en contestadas, CID %s' % cid
        # Los tres campos nuevos, cada uno contra SU tipo. Comprobar sólo que
        # `redir + ivr + buzon == c` no sirve de nada: el bucle incrementa `c` y
        # exactamente uno de los tres en la misma rama, así que esa igualdad
        # cierra por construcción y pase lo que pase da verde. El corte que de
        # verdad puede romperse es éste — un destino que se quede fuera del top
        # sin entrar en «otros», o un tipo nuevo en el archivo que caiga en
        # `redir` por descarte. Aquí sí se nota.
        for campo, tipo in (('redir', 'Redirected'), ('ivr', 'Self_service'),
                            ('buzon', 'Voicemail')):
            suma = sum(x[campo] for x in dest)
            assert suma == e['tipos'].get(tipo, 0), \
                ('destinos no cierran en %s, CID %s: suma %d y el tipo %s trae %d'
                 % (campo, cid, suma, tipo, e['tipos'].get(tipo, 0)))
    cuentas[cid] = {
        'cid': cid,
        'empresa': v['empresa'].most_common(1)[0][0] if v['empresa'] else '',
        'corte': v['corte'],
        'ent': {
            'total': sum(e['tipos'].values()), 'tipos': dict(e['tipos']),
            'meses': {m: dict(c) for m, c in sorted(e['meses'].items())},
            'dh': matriz(e['dh']), 'dhL': matriz(e['dhL']),
            'dia': dict(sorted(e['dia'].items())), 'diaL': dict(sorted(e['diaL'].items())),
            'dest': dest,
            'desde': e['desde'], 'hasta': e['hasta'], 'sinCol': e['sinCol'],
        } if e['tipos'] else None,
        'sal': {
            'total': sum(s['tipos'].values()), 'tipos': dict(s['tipos']),
            'meses': {m: dict(c) for m, c in sorted(s['meses'].items())},
            'dh': matriz(s['dh']), 'dhL': matriz(s['dhL']),
            'dia': dict(sorted(s['dia'].items())), 'diaL': dict(sorted(s['diaL'].items())),
            'desde': s['desde'], 'hasta': s['hasta'],
        } if s['tipos'] else None,
    }

# ── LA FUSION ─────────────────────────────────────────────────────────────
#
# Lo que esta corrida no vio se conserva tal cual. Sus ventanas ya van por
# cuenta en `ent.hasta` / `sal.hasta`, asi que no hace falta sellarlas: cada
# registro conservado ya dice hasta cuando se le miro, y `META['corte']` se
# deriva del maximo, que a partir de hoy es el de la entrega nueva.
conservados = 0
if FUSIONA and os.path.exists(SALIDA):
    try:
        anterior = json.load(io.open(SALIDA, encoding='utf-8'))
    except ValueError:
        raise SystemExit('%s existe pero no es JSON valido. No se fusiona a '
                         'ciegas: revisalo o borralo a proposito.' % SALIDA)
    for cid, reg in (anterior.get('cuentas') or {}).items():
        if cid in cuentas:
            continue       # la entrega nueva manda: su ventana es mas ancha
        cuentas[cid] = reg
        conservados += 1
    print('\nfusion: %d cuenta(s) conservadas de la entrega anterior '
          '(corte %s)' % (conservados, (anterior.get('meta') or {}).get('corte')))

todas = [x for c in cuentas.values() for d in (c['ent'], c['sal']) if d for x in (d['desde'], d['hasta']) if x]
meses = sorted({m for c in cuentas.values() for d in (c['ent'], c['sal']) if d for m in d['meses']})
META = {
    'corte': max(todas), 'desde': min(todas), 'meses': meses, 'cuentas': len(cuentas),
    'entTotal': sum(c['ent']['total'] for c in cuentas.values() if c['ent']),
    'salTotal': sum(c['sal']['total'] for c in cuentas.values() if c['sal']),
    'entLost': sum(c['ent']['tipos'].get('Lost', 0) for c in cuentas.values() if c['ent']),
    'salNoCon': sum(c['sal']['tipos'].get('Lost', 0) + c['sal']['tipos'].get('Lost_by_agent', 0)
                    for c in cuentas.values() if c['sal']),
    'sinCol': sum(c['ent']['sinCol'] for c in cuentas.values() if c['ent']),
    'tiposEnt': TIPOS_ENT,
    'generado': max(todas),
}

os.makedirs(os.path.dirname(SALIDA), exist_ok=True)
with io.open(SALIDA, 'w', encoding='utf-8') as f:
    json.dump({'meta': META, 'cuentas': cuentas}, f, ensure_ascii=False, separators=(',', ':'))

print()
print('escrito %s (%.1f MB)' % (SALIDA, os.path.getsize(SALIDA) / 1048576))
print('  cuentas   : %d' % META['cuentas'])
print('  ventana   : %s → %s (%d meses)' % (META['desde'], META['corte'], len(meses)))
print('  entrantes : %s · sin contestar %s (%.1f%%)'
      % (format(META['entTotal'], ','), format(META['entLost'], ','),
         100 * META['entLost'] / max(META['entTotal'], 1)))
print('  salientes : %s · no conecto %s (%.1f%%)'
      % (format(META['salTotal'], ','), format(META['salNoCon'], ','),
         100 * META['salNoCon'] / max(META['salTotal'], 1)))
print('  entrantes sin columna de destino: %s (%.1f%%)'
      % (format(META['sinCol'], ','), 100 * META['sinCol'] / max(META['entTotal'], 1)))
reporteTexto('nombres con codificación reparada')
