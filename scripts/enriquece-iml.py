# -*- coding: utf-8 -*-
u"""Escribe en la ficha de IML (F42, CID 79648) la investigacion externa.

   Mismo patron que `enriquece-impas.py`, `enriquece-odontoprev.py` y
   `enriquece-probemedic.py`: SIMULACRO por omision, antes/ahora campo por
   campo, y relectura tras aplicar.

   DE DONDE SALE CADA COSA
   -----------------------
   Jose Manuel entrego una ficha de investigacion en HTML (30 nov 2026) con
   sus fuentes citadas. DOS de sus afirmaciones cambian una decision, asi que
   NO se copiaron: se leyeron en el sitio vivo el 30 nov 2026.

     1. EL DECISOR. La ficha de `cuentas` decia «CEO Dr. Ibar Langle». El
        directorio publicado en iml.com.mx/nosotros dice que el Director
        General es **Dr. Juancarlos Langle Duarte**, y a Dr. Ibar Langle
        Trevino lo lista PRIMERO entre los especialistas pero SIN cargo.
        Es la clase de error de [[grupo-gtc-torres-corzo]]: entrar a una
        sesion creyendo que decide quien no decide.

     2. EL «24/7». La portada publica literalmente «24/7 (81) 24 74 7563» y
        DEBAJO «HORARIOS Lunes a Viernes 8:00 a.m. - 6:00 p.m. / Sabados 8:00
        a.m - 3:00 p.m.». Ese numero es NUESTRO DID etiquetado «Procto».

   LO QUE EL CRUCE CON `data/dids.json` DESTAPO — y es el hallazgo
   --------------------------------------------------------------
   Los CUATRO telefonos que IML publica para pacientes son los CUATRO
   nuestros. No es una coincidencia parcial: el 100% de su captacion
   telefonica publica pasa por Callpicker, asi que cada perdida es un
   paciente que no entro. Eso NO se teclea: el guion lo MIDE en cada corrida
   y se detiene si deja de ser cierto, porque la frase de `notas` lo afirma.

   Y al reves: de nuestros 16 DIDs, 12 NO estan publicados en ningun sitio
   suyo. Dos merecen mirada —«Available» con lada 33 (Guadalajara, donde no
   tienen sede) y «Rodilla Artikular», que no es coloproctologia ni varices—.

   LO QUE **NO** SE ESCRIBE, A PROPOSITO
   -------------------------------------
     · El «premios EY 2024» que la ficha le atribuia a Dr. Ibar Langle NO
       aparece en el sitio. No se borra en silencio: se conserva MARCADO como
       sin verificar, que es lo que es.
     · El horario y el «24/7» se escriben como lo que son —lo que el CLIENTE
       publica—, no como nuestra medicion de su operacion.
     · `grupo_empresarial` decia «Grupo Langle / Instituto Medico Langle
       Holdings». Ese «Holdings» no tiene fuente; se sustituye por la razon
       social del aviso de privacidad, con su procedencia.
     · `facturacion` NO se toca: ya coincide con el GRC ($11,779) y el MRR
       institucional es el del GRC y nada mas. [[grc-fuente-zoho]]
     · `estado`, `activo_desde` y los scores no son parte de esta correccion.

   USO
       python scripts/enriquece-iml.py            # SIMULACRO
       python scripts/enriquece-iml.py --aplica
"""
import io
import os
import re
import sys
import json
import urllib.request

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8',
                              line_buffering=True)
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APLICA = '--aplica' in sys.argv
CONS = 'F42'
CID = '79648'


def env(c):
    for l in io.open(os.path.join(RAIZ, '.env.local'), encoding='utf-8'):
        l = l.strip()
        if l.startswith(c + '='):
            return l.split('=', 1)[1].strip().strip('"').strip("'")


URL = env('NEXT_PUBLIC_SUPABASE_URL')
KEY = env('SUPABASE_SERVICE_ROLE_KEY') or env('SUPABASE_SERVICE_KEY')
CAB = {'apikey': KEY, 'Authorization': 'Bearer ' + KEY,
       'Content-Type': 'application/json', 'Prefer': 'return=representation'}

# ── LO QUE EL CLIENTE PUBLICA ────────────────────────────────────────────
# Leido en el sitio vivo el 30 nov 2026: iml.com.mx (portada) y /contacto.
# El sitio los rotula los cuatro como «Celular & Whatsapp».
PUBLICADAS = [
    (u'81 2474 7563', u'Proctologia Monterrey', u'portada + /contacto · es la que lleva el rotulo «24/7»'),
    (u'81 1107 1675', u'Varices Monterrey',     u'/contacto'),
    (u'899 171 0083', u'Proctologia Reynosa',   u'/contacto'),
    (u'833 454 0615', u'Proctologia Tampico',   u'/contacto'),
]
# El del aviso de privacidad, que NO es nuestro: es su linea administrativa.
TEL_AVISO = u'81 2872 9690'


def digitos(s):
    return re.sub(r'\D', '', s or u'')[-10:]


# ── EL CRUCE, MEDIDO ─────────────────────────────────────────────────────
dids = json.load(io.open(os.path.join(RAIZ, 'data', 'dids.json'),
                         encoding='utf-8'))['porCid'].get(CID) or []
mios = {}
for d in dids:
    mios[digitos(d.get('n'))] = (d.get('e') or u'').strip()

print(u'\n  ══ EL CRUCE: LO QUE PUBLICA vs LO QUE LE FACTURAMOS ═══════')
print(u'  %d DID(s) nuestros en el CID %s\n' % (len(dids), CID))
casadas, sueltas = [], []
for tel, etq, donde in PUBLICADAS:
    e = mios.get(digitos(tel))
    if e is None:
        sueltas.append((tel, etq))
        print(u'  %-14s %-24s *** NO ESTA EN NUESTROS DIDs' % (tel, etq))
    else:
        casadas.append((tel, etq, e))
        print(u'  %-14s %-24s ES NUESTRO · etiqueta «%s»' % (tel, etq, e))
print(u'  %-14s %-24s %s' % (
    TEL_AVISO, u'Aviso de privacidad',
    u'ES NUESTRO (!)' if mios.get(digitos(TEL_AVISO))
    else u'no es nuestro — linea administrativa'))

# EL CANDADO. `notas` afirma que el 100% de su captacion publica pasa por
# nosotros. Si una de las cuatro deja de ser nuestra, la frase se vuelve
# falsa y el guion NO debe escribirla. [[feedback-verificar-antes-asegurar]]
if sueltas:
    print(u'\n  *** EL CRUCE YA NO SE SOSTIENE: %d de las %d lineas publicadas'
          % (len(sueltas), len(PUBLICADAS)))
    print(u'      no son nuestras. La redaccion de `notas` da por hecho que')
    print(u'      las CUATRO lo son. Revisar antes de volver a correr esto.')
    sys.exit(1)
if mios.get(digitos(TEL_AVISO)):
    print(u'\n  *** el telefono del aviso de privacidad SI es nuestro ahora:')
    print(u'      `notas` dice lo contrario. Revisar la redaccion.')
    sys.exit(1)

publicados = set(digitos(t) for t, _e, _d in PUBLICADAS)
sin_publicar = sorted((e, n) for n, e in mios.items() if n not in publicados)
print(u'\n  ══ NUESTROS DIDs QUE EL CLIENTE **NO** PUBLICA (%d) ═══════'
      % len(sin_publicar))
for e, n in sin_publicar:
    print(u'  %-34s %s' % (e or u'(sin etiqueta)', n))

CONTACTOS = [
    # ── Los que el equipo YA usa: se conservan tal cual. ──
    {'nombre': u'Laura Ricarte - Contacto Comercial',
     'cargo': u'Directora de Marketing', 'tel': u'8124012801',
     'email': u'marketing@nolanpraxis.com'},
    {'nombre': u'David Avalos', 'cargo': u'Contact Center', 'tel': u'',
     'email': u'migueldavalos@iml.com.mx'},
    # ── EL DECISOR, corregido contra el directorio publicado. ──
    {'nombre': u'Dr. Juancarlos Langle Duarte',
     'cargo': u'DIRECTOR GENERAL — el decisor, según el directorio publicado '
              u'en iml.com.mx/nosotros (leído el 30 nov 2026). La ficha decía '
              u'«CEO Dr. Ibar Langle» y eso NO es lo que publica el cliente.',
     'tel': u'', 'email': u''},
    {'nombre': u'Dr. Ibar Langle Treviño',
     'cargo': u'Equipo médico — aparece PRIMERO en el directorio pero SIN '
              u'cargo. Fundador presumible (la clínica abre en 1999 «la '
              u'familia Langle»), no confirmado. NO es el Director General.',
     'tel': u'', 'email': u''},
    {'nombre': u'Dr. César Andrés Fernández Duarte',
     'cargo': u'Director del Centro de Várices (fundado en 2017) — el dueño '
              u'de la línea de várices, que es una de las dos que publican',
     'tel': u'', 'email': u''},
    {'nombre': u'Dr. José Jorge Espinosa Loera',
     'cargo': u'Cirugía general, coloproctología y endoscopía. La ficha de '
              u'investigación lo da como «responsable sanitario»; el '
              u'directorio del sitio no usa ese término — por confirmar.',
     'tel': u'', 'email': u''},
    # ── Líneas institucionales publicadas. ──
    {'nombre': u'Atención general (institucional)',
     'cargo': u'Correo general publicado en el sitio alterno',
     'tel': u'', 'email': u'contacto@iml.com.mx'},
    {'nombre': u'Línea del aviso de privacidad (institucional)',
     'cargo': u'Teléfono administrativo/legal. NO es un DID nuestro: es la '
              u'única vía publicada que no pasa por Callpicker.',
     'tel': TEL_AVISO, 'email': u''},
    {'nombre': u'PENDIENTES DE IDENTIFICAR',
     'cargo': u'Dirección de Operaciones, responsable de TI y responsable del '
              u'Contact Center. Ninguno tiene nombre, teléfono ni correo '
              u'público confirmado — y el Contact Center es justo donde se '
              u'decide la pérdida de llamadas.',
     'tel': u'', 'email': u''},
]

# `num_oficinas` es varchar(255): los domicilios completos NO caben y van en
# `notas`, que si es texto largo. Aqui queda el resumen con sus plazas.
SEDES = (u'3 SUCURSALES: Monterrey NL (sede, Mozart 717 col. Obispado) | '
         u'Reynosa Tamps | Tampico Tamps — domicilios completos en las notas')

NOTAS = (
    u'IML · INSTITUTO MÉDICO LANGLE. Clínica privada de coloproctología '
    u'(hemorroides sin cirugía, método propio HALT®), colonoscopia y '
    u'endoscopia, más un Centro de Várices fundado en 2017 (método Venofoam®). '
    u'Fundada en 1999 por la familia Langle. Razón social publicada en su '
    u'aviso de privacidad: «Instituto Médico Láser, S.A. de C.V.» — la ficha '
    u'decía «Grupo Langle / Instituto Médico Langle Holdings», y ese '
    u'«Holdings» no tiene fuente.\n\n'
    u'EL DECISOR ES OTRO DEL QUE DECÍA LA FICHA. El directorio publicado da '
    u'como DIRECTOR GENERAL al Dr. Juancarlos Langle Duarte. El Dr. Ibar '
    u'Langle Treviño aparece primero entre los especialistas pero SIN cargo. '
    u'La ficha afirmaba «CEO Dr. Ibar Langle es innovador tecnológico con '
    u'premios EY 2024»: el cargo es incorrecto y el premio NO aparece en '
    u'ninguna fuente consultada — queda SIN VERIFICAR, no confirmado.\n\n'
    u'LO QUE MÁS IMPORTA — LOS {n_cas} TELÉFONOS QUE PUBLICA PARA PACIENTES SON '
    u'LOS {n_cas} NUESTROS. Medido contra data/dids.json: {detalle}. O sea que '
    u'el 100% de su captación telefónica pública pasa por Callpicker, y cada '
    u'llamada perdida es un paciente que no entró. La única vía publicada que '
    u'NO es nuestra es el teléfono del aviso de privacidad ({t_aviso}), que es '
    u'administrativo. El sitio rotula las cuatro como «Celular & Whatsapp».\n\n'
    u'Y PUBLICA 24/7 SOBRE UNA LÍNEA NUESTRA QUE NO ESTÁ ATENDIDA 24/7. La '
    u'portada de iml.com.mx dice literalmente «24/7 (81) 24 74 7563» —nuestro '
    u'DID etiquetado «Procto»— y DEBAJO publica su horario: lunes a viernes '
    u'8:00–18:00 y sábados 8:00–15:00. Es una promesa pública que su propio '
    u'horario contradice, y cae exactamente donde la auditoría F42 midió la '
    u'pérdida (noche, domingo y fuera de la ventana de 7 h). Para la sesión '
    u'eso cambia el encuadre: extender el asistente no es un upsell, es '
    u'sostener algo que el cliente ya prometió.\n\n'
    u'DE NUESTROS {n_dids} DIDs, {n_sin} NO ESTÁN PUBLICADOS EN NINGÚN SITIO SUYO '
    u'({sin_pub}). Dos piden explicación: «Available» con lada 33 '
    u'—Guadalajara, donde NO tienen sede— y «Rodilla Artikular», que no es '
    u'coloproctología ni várices y puede ser otra unidad de negocio que no '
    u'está en el giro declarado. Hay además un número de EE. UU. (McAllen, '
    u'Texas), coherente con que atiendan «pacientes de todo México y el '
    u'extranjero».\n\n'
    u'DOMICILIOS PUBLICADOS DE LAS TRES SEDES:\n'
    u'· Monterrey (sede) — Mozart 717, col. Obispado, C.P. 64060, Monterrey, N.L.\n'
    u'· Reynosa — Calle Guerrero 1601, col. del Prado, C.P. 88650, Reynosa, Tamps.\n'
    u'· Tampico — Emilio Azcárraga 109, col. Campbell, C.P. 89260, Tampico, Tamps.\n\n'
    u'OPORTUNIDAD, de la nota anterior y sigue vigente: alta rotación de '
    u'pacientes, candidato a expansión de DIDs por sede, Asistente Virtual '
    u'para agendamiento y CRM Integration con su sistema médico.\n\n'
    u'Canales digitales: iml.com.mx · institutomedicolangle.com · LinkedIn, '
    u'Facebook, Instagram y YouTube como «institutomedicolangle». '
    u'(imlhemorroides.com.mx venía en la ficha y no se corroboró en esta '
    u'consulta.)\n\n'
    u'Investigación de dirección en HTML, 30 nov 2026; el directorio, el '
    u'horario y el «24/7» releídos en el sitio vivo ese mismo día. El cruce '
    u'de teléfonos lo mide scripts/enriquece-iml.py en cada corrida.'
).format(
    n_cas=len(casadas),
    n_dids=len(dids),
    n_sin=len(sin_publicar),
    t_aviso=TEL_AVISO,
    detalle=u'; '.join(u'%s = «%s»' % (t, e) for t, _q, e in casadas),
    sin_pub=u', '.join(u'«%s»' % (e or u'sin etiqueta') for e, _n in sin_publicar),
)

# ── EL CANAL QUE SÍ SE LEE ───────────────────────────────────────────────
# `notas` NO se pinta en la ficha: `app/cuentas/[id]/page.tsx` sólo la pasa a
# `relacionamientoDeCuenta` (suma +2 por estar rellena) y el lector la ve
# unicamente si abre el formulario de edicion. Lo que tiene que leer Fatima
# va en `observaciones_kam`, que SI se pinta. Es la leccion de Ancona: la
# correccion va donde esta el lector, no donde es comodo escribirla.
# [[auditoria-modulo]] · [[feedback-verificar-antes-asegurar]]
#
# Y VA ARRIBA. La bitacora de esta cuenta esta ordenada de MAS NUEVO a mas
# viejo («2026-10-02 · Semana 40» y debajo «sin fecha · anterior a la
# bitacora»): anadir al final pone la nota del 30 nov en el sitio de la mas
# antigua. El bloque se REEMPLAZA por su marca, asi que se puede reescribir
# sin duplicar ni pisar las entradas de los asesores.
MARCA_KAM = u'━━ 2026-11-30 · investigación institucional ━━'
NOTA_KAM = (
    u'{marca}\n'
    u'CUATRO COSAS QUE LA FICHA NO DECÍA, Y DOS QUE DECÍA MAL.\n\n'
    u'1) EL DECISOR NO ES QUIEN DECÍA LA FICHA. El Director General '
    u'publicado en iml.com.mx/nosotros es el Dr. Juancarlos Langle Duarte. '
    u'El Dr. Ibar Langle Treviño —a quien esta ficha llamaba «CEO» más '
    u'abajo— aparece primero entre los especialistas pero SIN cargo. Antes '
    u'de la sesión, confirmar con quién se habla.\n\n'
    u'2) Y EL «PREMIO EY 2024» QUE ESTA MISMA FICHA LE ATRIBUYE NO TIENE '
    u'FUENTE. No aparece en el sitio ni en el directorio. Queda SIN '
    u'VERIFICAR: no citarlo en una sesión hasta confirmarlo.\n\n'
    u'3) TODA SU CAPTACIÓN TELEFÓNICA PÚBLICA ES NUESTRA. Los {n_cas} '
    u'teléfonos que publica para pacientes son {n_cas} DIDs nuestros '
    u'({detalle}). El sitio los rotula «Celular & Whatsapp». No hay vía '
    u'alterna por la que entren pacientes —la única línea publicada que no '
    u'es nuestra es la del aviso de privacidad ({t_aviso}), administrativa—, '
    u'así que la tasa de atención de esta cuenta ES su embudo comercial y '
    u'cada llamada perdida es un paciente que no entró.\n\n'
    u'4) PROMETE 24/7 Y PUBLICA HORARIO DE 8 A 18. Su portada dice literal '
    u'«24/7 (81) 24 74 7563» —nuestro DID «Procto»— y debajo publica lunes a '
    u'viernes 8:00–18:00 y sábados 8:00–15:00. Es una promesa pública que su '
    u'propio horario contradice, y cae exactamente donde la auditoría F42 '
    u'midió la pérdida: noche, domingo y fuera de la ventana de 7 h. '
    u'Extender el asistente virtual no es un upsell: es sostener algo que el '
    u'cliente ya prometió.\n\n'
    u'5) DE NUESTROS {n_dids} DIDs, {n_sin} NO ESTÁN PUBLICADOS EN NINGÚN '
    u'SITIO SUYO. Dos piden explicación en la sesión: «Available» con lada '
    u'33 (Guadalajara, donde NO tienen sede) y «Rodilla Artikular», que no '
    u'es coloproctología ni várices y puede ser una unidad de negocio que no '
    u'conocemos. Puede ser un número que paga sin usar, o cartera que no '
    u'sabíamos que tiene.\n\n'
    u'6) SEDES, con domicilio publicado: Monterrey (sede) Mozart 717 col. '
    u'Obispado C.P. 64060 · Reynosa Calle Guerrero 1601 col. del Prado C.P. '
    u'88650 · Tampico Emilio Azcárraga 109 col. Campbell C.P. 89260. '
    u'Fundada en 1999; el Centro de Várices, en 2017. Razón social del aviso '
    u'de privacidad: Instituto Médico Láser, S.A. de C.V.\n\n'
    u'Fuente: investigación de dirección en HTML del 30 nov 2026; el '
    u'directorio, el horario y el «24/7» releídos en el sitio vivo ese día. '
    u'El cruce de teléfonos lo vuelve a medir scripts/enriquece-iml.py en '
    u'cada corrida y se detiene si deja de ser cierto.'
).format(
    marca=MARCA_KAM,
    n_cas=len(casadas),
    n_dids=len(dids),
    n_sin=len(sin_publicar),
    t_aviso=TEL_AVISO,
    detalle=u'; '.join(u'%s = «%s»' % (t, e) for t, _q, e in casadas),
)

CAMBIOS = {
    'contactos_json': CONTACTOS,
    'giro': u'Salud — clínica privada de coloproctología (hemorroides sin '
            u'cirugía, método HALT®), colonoscopia y endoscopia, y Centro de '
            u'Várices (Venofoam®, desde 2017)',
    'grupo_empresarial': u'Instituto Médico Láser, S.A. de C.V. (razón social '
                         u'del aviso de privacidad) · fundada en 1999 por la '
                         u'familia Langle',
    'num_oficinas': SEDES,
    'total_empleados': u'11 especialistas en el directorio publicado (nov '
                       u'2026). Plantilla total SIN cifra verificada — la '
                       u'ficha decía «50 a 100 (estimado)», sin fuente.',
    'tamano_empresa': u'Mediana — clínica privada especializada, 3 sucursales '
                      u'en 2 estados (N.L. y Tamaulipas)',
    'pagina_web': u'www.iml.com.mx | www.institutomedicolangle.com | '
                  u'LinkedIn/Facebook/Instagram/YouTube: institutomedicolangle',
    'contacto_email': u'marketing@nolanpraxis.com',
    'notas': NOTAS,
}


def trae(ruta):
    r = urllib.request.Request(URL + '/rest/v1/' + ruta, headers=CAB)
    return json.loads(urllib.request.urlopen(r, timeout=90).read().decode('utf-8'))


fila = trae('cuentas?select=*&consecutivo=eq.' + CONS)
if not fila:
    print(u'\n  *** no encontre el consecutivo %s' % CONS)
    sys.exit(1)
c = fila[0]
if str(c.get('cid')) != CID:
    print(u'\n  *** %s no es el CID %s sino %s. No escribo nada.'
          % (CONS, CID, c.get('cid')))
    sys.exit(1)
print(u'\n  ══ %s · %s ══' % (CONS, c.get('empresa')))
print(u'  id %s · CID %s' % (c['id'], c.get('cid')))

# Se REEMPLAZA el bloque propio por su marca —de la marca al siguiente
# encabezado «━━ »— y se vuelve a poner ARRIBA. Asi la nota se puede
# reescribir sin duplicarla y sin tocar las entradas de los asesores.
FRASE_PROPIA = u'investigación institucional'
kam = (c.get('observaciones_kam') or u'').strip()
# Se trocea la bitacora por sus encabezados y se tiran los bloques NUESTROS,
# cualquiera que sea su rotulo. Buscar la marca exacta no basta: una version
# anterior de este guion firmo el bloque de otra forma y habria quedado el
# contenido DOS veces, con dos redacciones distintas de lo mismo — que es
# justo el defecto que perseguimos en los documentos.
piezas = re.split(r'(?m)^(━━ .*? ━━)\s*$', kam)
if len(piezas) > 1:
    cabeza, resto = piezas[0].strip(), piezas[1:]
    bloques = [(resto[k], resto[k + 1]) for k in range(0, len(resto) - 1, 2)]
    quitados = [h for h, _b in bloques if FRASE_PROPIA in h]
    ajenos = [(h + u'\n' + b.strip()).strip()
              for h, b in bloques if FRASE_PROPIA not in h]
    kam = (u'\n\n'.join(([cabeza] if cabeza else []) + ajenos)).strip()
    if quitados:
        print(u'\n  quito %d bloque(s) propio(s) previo(s) para no duplicar:'
              % len(quitados))
        for h in quitados:
            print(u'      %s' % h)
CAMBIOS['observaciones_kam'] = (NOTA_KAM + u'\n\n' + kam).strip() if kam \
    else NOTA_KAM


def corto(v, n=116):
    s = json.dumps(v, ensure_ascii=False) if isinstance(v, (list, dict)) else str(v)
    return s.replace('\n', u' ⏎ ')[:n] + (u' …' if len(str(s)) > n else u'')


def igual(a, b):
    if isinstance(a, (list, dict)) or isinstance(b, (list, dict)):
        return json.dumps(a, ensure_ascii=False, sort_keys=True) == \
               json.dumps(b, ensure_ascii=False, sort_keys=True)
    if a is None or b is None:
        return a is None and b is None
    return str(a) == str(b)


print(u'\n  ══ LO QUE CAMBIA ══════════════════════════════════════════')
reales = {}
for k in sorted(CAMBIOS):
    nuevo = CAMBIOS[k]
    if igual(c.get(k), nuevo):
        print(u'  %-18s SIN CAMBIO' % k)
        continue
    reales[k] = nuevo
    print(u'  %s' % k)
    print(u'      antes: %s' % corto(c.get(k)))
    print(u'      ahora: %s' % corto(nuevo))

print(u'\n  ══ LO QUE **NO** SE TOCA, A PROPOSITO ═════════════════════')
print(u'  facturacion         ya coincide con el GRC ($11,779). El MRR')
print(u'                      institucional es el del GRC y nada mas.')
print(u'  premios EY 2024     no se borra en silencio: queda MARCADO como sin')
print(u'                      verificar en `observaciones_kam`, que es el campo')
print(u'                      que la ficha SI pinta, y tambien en `notas`.')
print(u'  contacto_nombre/tel Laura Ricarte sigue siendo la titular; los')
print(u'                      dos contactos del equipo se conservan.')
print(u'  direccion_fiscal    ya traia el domicilio de la sede, completo.')
print(u'  estado/activo_desde/scores   fuera de esta correccion.')

if not reales:
    print(u'\n  nada que escribir.')
    sys.exit(0)

# ── CONTROL PREVIO DE LONGITUD ───────────────────────────────────────────
# Varias columnas de `cuentas` son varchar(255) y PostgREST contesta un 400
# con «value too long» SIN decir cual. Se mide aqui, antes de enviar, para
# que el fallo nombre el campo. `notas` y `observaciones_kam` son texto
# largo —ya guardan miles de caracteres— y quedan fuera del limite.
LARGAS = ('notas', 'observaciones_kam')
pasadas = [(k, len(v)) for k, v in reales.items()
           if isinstance(v, str) and k not in LARGAS and len(v) > 255]
if pasadas:
    print(u'\n  *** NO ENVIO NADA: %d campo(s) pasan de varchar(255):'
          % len(pasadas))
    for k, n in pasadas:
        print(u'      %-20s %d caracteres' % (k, n))
    sys.exit(1)

if not APLICA:
    print(u'\n  ══ SIMULACRO — no se escribio nada ════════════════════════')
    print(u'  %d campo(s) listos. Para aplicar:' % len(reales))
    print(u'      python scripts/enriquece-iml.py --aplica')
    sys.exit(0)

req = urllib.request.Request(
    URL + '/rest/v1/cuentas?consecutivo=eq.' + CONS,
    data=json.dumps(reales, ensure_ascii=False).encode('utf-8'),
    headers=CAB, method='PATCH')
try:
    res = json.loads(urllib.request.urlopen(req, timeout=90).read().decode('utf-8'))
except urllib.error.HTTPError as e:
    # UN GUION QUE SE TRAGA EL MOTIVO DEL SERVIDOR NO SIRVE. PostgREST
    # devuelve en el cuerpo QUE columna o restriccion se quejo; sin eso, un
    # 400 obliga a adivinar. [[feedback-verificar-antes-asegurar]]
    cuerpo = e.read().decode('utf-8', 'replace')
    print(u'\n  *** HTTP %s al escribir. Lo que dice el servidor:' % e.code)
    print(u'  %s' % cuerpo)
    print(u'\n  campos enviados: %s' % u', '.join(sorted(reales)))
    sys.exit(1)
print(u'\n  ══ APLICADO ═══════════════════════════════════════════════')
print(u'  %d fila(s) actualizadas.' % len(res))
v = trae('cuentas?select=*&consecutivo=eq.' + CONS)[0]
fallos = [k for k, esp in reales.items() if not igual(v.get(k), esp)]
for k in sorted(reales):
    print(u'  %-20s %s' % (k, u'OK' if k not in fallos else u'** NO COINCIDE'))
print(u'\n  contactos en la ficha: %d' % len(v.get('contactos_json') or []))
print(u'  %s' % (u'todo escrito y comprobado.' if not fallos
                 else u'*** NO coinciden: %s' % u', '.join(fallos)))
sys.exit(1 if fallos else 0)
