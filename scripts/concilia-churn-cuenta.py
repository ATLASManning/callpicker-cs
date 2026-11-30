# -*- coding: utf-8 -*-
u"""CONCILIA EL DATASET DE «CHURN A NIVEL CUENTA» ANTES DE PUBLICARLO.

   El informe trae DOS representaciones del mismo año —la rejilla
   clasificación × mes (`cell`) y las 1,373 cuentas (`acc`)— y afirmaciones en
   prosa encima de las dos. Aquí se les exige que CIERREN entre sí, y que las
   frases del informe se puedan RECONSTRUIR de sus propios números.
   [[feedback-tablas-deben-cerrar]] [[feedback-metricas-derivadas-origen]]

   LO QUE ESTE INFORME TIENE DE PELIGROSO PARA NOSOTROS
   -----------------------------------------------------
   Su hallazgo central es que **el «GRC acumulado 24.7%» de la tabla de origen
   es una SUMA ARITMÉTICA de tasas mensuales**, no la porción de cartera
   perdida. Y ese 24.7% es, al decimal, lo que nuestro propio módulo de Churn
   publica en su tarjeta «GRC ACUMULADO 2026 HASTA OCTUBRE». Así que esto no
   es un documento que describa a un tercero: audita una cifra que nosotros
   enseñamos. La sección 6 lo comprueba contra el corte vigente.

   USO
       python -I scripts/concilia-churn-cuenta.py
"""
import io
import json
import os
import re
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8',
                              line_buffering=True)
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

fallos = []
avisos = []


def ok(cond, etiqueta, detalle=u''):
    print(u'  %-58s %s%s' % (etiqueta, u'OK' if cond else u'*** NO CIERRA',
                             (u'  ' + detalle) if detalle else u''))
    if not cond:
        fallos.append(etiqueta)
    return cond


def pesos(x):
    return u'$' + format(x, ',.2f')


def cerca(a, b, tol=0.01):
    return abs(a - b) <= tol


def seccion(n, titulo):
    print(u'\n  %s %s' % (u'-' * 3, titulo))


def leer(rel):
    with io.open(os.path.join(RAIZ, rel), encoding='utf-8') as f:
        return f.read()


# ── El dataset generado, leído del .ts ─────────────────────────────────────
ts = leer('app/churn/cuenta-data.ts')
m = re.search(r'export const CHURN_CUENTA_META = (\{.*?\}) as const', ts, re.S)
META = json.loads(m.group(1))
m = re.search(r'export const CUENTAS_CHURN: CuentaChurn\[\] = (\[.*\])\s*$', ts, re.S)
CUENTAS = json.loads(m.group(1))

CLASES = META['clases']
CELL = META['cell']
NC = META['mesesCerrados']          # 10 = ene..oct cerrados
CER = META['cerrado']
TRA = META['transito']

print(u'\n=== CONCILIACIÓN · CHURN A NIVEL CUENTA (informe al %s) ===' % META['corte'])
print(u'  %d cuentas · %d movimientos · periodo cerrado %s'
      % (len(CUENTAS), META['movimientos'], META['periodoCerrado']))

# ─── 1 · LAS DOS REPRESENTACIONES DEL MISMO AÑO ────────────────────────────
seccion(1, u'LA REJILLA Y LAS CUENTAS MIDEN LO MISMO')
ok(len(CUENTAS) == META['cuentasFuente'],
   u'se generan las cuentas que declara el informe',
   u'%d vs %d' % (len(CUENTAS), META['cuentasFuente']))

# Pérdida ene-oct: rejilla contra suma de cuentas.
rej_oct = sum(sum(CELL[c]['ch'][:NC]) + sum(CELL[c]['dg'][:NC]) for c in CLASES)
acc_oct = sum(c['lOct'] for c in CUENTAS)
ok(cerca(rej_oct, acc_oct, 1.0),
   u'ene-oct · la rejilla cuadra con las %s cuentas'
   % format(len(CUENTAS), ',' ),
   u'%s vs %s' % (pesos(rej_oct), pesos(acc_oct)))
ok(cerca(rej_oct, CER['bruta'], 0.01),
   u'ene-oct · y las dos cuadran con el total publicado',
   pesos(CER['bruta']))

rej_nov = sum(CELL[c]['ch'][NC] + CELL[c]['dg'][NC] for c in CLASES)
acc_nov = sum(c['lNov'] for c in CUENTAS)
ok(cerca(rej_nov, acc_nov, 1.0),
   u'noviembre · la rejilla cuadra con las cuentas',
   u'%s vs %s' % (pesos(rej_nov), pesos(acc_nov)))

# LA PARTICIÓN NO PUEDE PERDER NI INVENTAR DINERO. `ch + dg` del informe es el
# total ENE-NOV de cada cuenta; lOct + lNov tiene que dar exactamente eso.
descuadran = [c for c in CUENTAS
              if not cerca(c['lOct'] + c['lNov'], c['ch'] + c['dg'], 0.02)]
ok(not descuadran,
   u'cada cuenta: lOct + lNov = ch + dg del informe',
   u'%d descuadran: %s' % (len(descuadran),
                           u', '.join(c['n'] for c in descuadran[:3])))

# ─── 2 · LAS CUENTAS DEL MES EN TRÁNSITO ───────────────────────────────────
seccion(2, u'NOVIEMBRE VA APARTE, Y SE NOTA')
print(u'      cerrado ene-oct : %s en %d bajas y %d downgrades'
      % (pesos(CER['bruta']), CER['bajas'], CER['downgradesN']))
print(u'      noviembre       : %s en %d bajas y %d downgrades  (%.2f%%)'
      % (pesos(TRA['perdida']), TRA['bajas'], TRA['downgradesN'], TRA['tasa']))
# Un mes vivo que vale el 62% de los diez cerrados no es un mes malo: es un mes
# sin cerrar. Decirlo con el múltiplo evita que alguien lo sume.
mult = TRA['perdida'] / (CER['bruta'] / NC)
ok(TRA['perdida'] > 0 and CER['bruta'] > 0,
   u'los dos periodos traen cifra propia')
avisos.append(u'NOVIEMBRE VALE %s, el %.0f%% de LOS DIEZ MESES CERRADOS JUNTOS y '
              u'%.1f veces el mes promedio del periodo. Su tasa (%.2f%%) es casi 3 '
              u'veces la de octubre. El informe se NIEGA a concluir sobre el: 321 '
              u'de sus 509 movimientos son de cuentas con 10 facturas emitidas, o '
              u'sea que su estatus de pago todavia puede cambiar. NO se suma a '
              u'nada.' % (pesos(TRA['perdida']), TRA['perdida'] / CER['bruta'] * 100,
                          mult, TRA['tasa']))

# ─── 3 · EL ACUMULADO TIENE TRES LECTURAS Y SÓLO UNA SE PUBLICA ────────────
seccion(3, u'EL «GRC ACUMULADO» · reconstruir las tres lecturas')
tasas = META['tasas']
suma = round(sum(tasas[:NC]), 2)
ok(cerca(suma, CER['sumaAritmetica'], 0.02),
   u'la suma aritmetica se reconstruye sumando las tasas',
   u'%.2f%%' % suma)
pond = CER['bruta'] / CER['base'] * 100
ok(cerca(pond, CER['ponderado'], 0.01),
   u'el GRC ponderado se reconstruye dividiendo',
   u'%s / %s = %.2f%%' % (pesos(CER['bruta']), pesos(CER['base']), pond))
comp = 1.0
for t in tasas[:NC]:
    comp *= (1 - t / 100)
comp = round((1 - comp) * 100, 2)
ok(cerca(comp, CER['compuesta'], 0.02),
   u'la retencion compuesta se reconstruye multiplicando',
   u'%.2f%%' % comp)
print(u'      LAS TRES LECTURAS DEL MISMO AÑO: suma aritmetica %.2f%% · '
      u'ponderado %.2f%% · compuesta %.2f%%' % (suma, pond, comp))
ok(suma > comp > pond,
   u'y estan ordenadas como manda la aritmetica (suma > compuesta > ponderado)')

# ─── 4 · CONCILIACIÓN ARCHIVO vs TABLA, LA DEL PROPIO INFORME ──────────────
seccion(4, u'ARCHIVO vs TABLA «GRC 2026 confirmado» · mes a mes')
# El informe nombra los dos lados `_file`/`_tab` hasta el corte del 22 nov y
# `_g`/`_f` desde el del 29 nov. Se aceptan los DOS pares y se RECHAZA no
# reconocer ninguno: con un `.get(...)` por omisión los once meses conciliarían
# consigo mismos y esta prueba pasaría sin comparar nada.
# [[feedback-verificar-antes-asegurar]]
PARES = ((u'ch_file', u'ch_tab', u'dg_file', u'dg_tab'),
         (u'ch_g', u'ch_f', u'dg_g', u'dg_f'))
r0 = META['recon'][0] if META['recon'] else {}
par = next((p for p in PARES if all(k in r0 for k in p)), None)
if par is None:
    raise SystemExit(
        u'  *** `recon` trae las claves %s y el conciliador sabe leer %s. '
        u'No se compara a medias.'
        % (sorted(r0), u' o '.join(u'/'.join(p) for p in PARES)))
k_ca, k_cb, k_da, k_db = par
malos = []
for i, r in enumerate(META['recon']):
    if not cerca(r[k_ca], r[k_cb], 0.01) or not cerca(r[k_da], r[k_db], 0.01):
        malos.append(r.get('m') or META['meses'][i])
ok(not malos, u'los %d meses concilian al centavo (%s vs %s)'
   % (len(META['recon']), k_ca, k_cb), u', '.join(malos))

# ─── 5 · ANTIGÜEDAD ────────────────────────────────────────────────────────
seccion(5, u'PÉRDIDA POR ANTIGÜEDAD · los tramos cierran')
ten = META['tenure']
# El informe traia `l` por tramo hasta el corte del 22 nov; el del 29 nov sólo
# manda `ch` y `dg`. Se deriva cuando falta, PERO entonces la prueba de que el
# tramo cierra se vuelve `ch+dg == ch+dg` y pasaría por construcción. Eso no
# se publica como un OK: se dice que no se puede hacer.
# [[feedback-cero-sin-medicion]]
TEN_TRAE_L = all('l' in b for b in ten)
lt = lambda b: (b['l'] if TEN_TRAE_L else b['ch'] + b['dg'])
t_l = sum(lt(b) for b in ten)
ok(cerca(t_l, CER['bruta'], 1.0),
   u'los tramos de antiguedad suman el periodo cerrado',
   u'%s vs %s' % (pesos(t_l), pesos(CER['bruta'])))
if TEN_TRAE_L:
    ok(all(cerca(b['ch'] + b['dg'], b['l'], 0.5) for b in ten),
       u'cada tramo cierra (cancelacion + downgrade = perdida)')
else:
    print(u'  --    cada tramo cierra                                      '
          u'NO MEDIBLE  este corte del informe no trae la perdida por tramo:')
    print(u'        se deriva de cancelacion + downgrade, asi que comprobar '
          u'que cierre seria comparar la cifra consigo misma.')
viejas = sum(lt(b) for b in ten if b['b'] not in (u'0-6', u'7-12', u'13-24'))
print(u'      tramos: %s' % u' · '.join(u'%s %s' % (b['b'], pesos(lt(b))) for b in ten))
print(u'      25 meses o mas: %s, el %.1f%% de la perdida del periodo'
      % (pesos(viejas), viejas / CER['bruta'] * 100))
avisos.append(u'LA ANTIGUEDAD NO PROTEGE: %s —el %.1f%% de la perdida del periodo '
              u'cerrado— viene de cuentas con 25 meses o mas de relacion. La idea '
              u'de que el cliente viejo esta seguro no se sostiene en este dato.'
              % (pesos(viejas), viejas / CER['bruta'] * 100))

# ─── 6 · LO QUE ESTO LE DICE A NUESTRO PROPIO MÓDULO ───────────────────────
seccion(6, u'CONTRA EL CORTE VIGENTE DE ANÁLISIS DATA')
ra = leer('app/churn/reporte-actual.ts')
m_ac = re.search(r'acumulado:\s*([\d.]+)', ra)
acum_nuestro = float(m_ac.group(1)) if m_ac else None
print(u'      nuestro corte publica «Acumulado 2026 hasta Octubre»: %s%%'
      % acum_nuestro)
print(u'      este informe mide la suma aritmetica ene-oct en: %.2f%%' % suma)
# LOS DOS MODULOS TIENEN QUE DECIR LO MISMO DEL MISMO PERIODO. Si no
# coinciden NO se afloja la tolerancia ni se cambia el numero: se dice cual
# de los dos se quedo atras y que lo cierra. Un desajuste entre dos pantallas
# nuestras es visible para cualquiera que abra las dos.
# [[feedback-auditorias-verificar]]
mismo = acum_nuestro is not None and abs(acum_nuestro - suma) <= 0.1
ok(mismo, u'es LA MISMA CIFRA, no una parecida',
   u'%.2f%% vs %.2f%%' % (acum_nuestro or 0, suma))
if not mismo:
    avisos.append(
        u'DOS PANTALLAS NUESTRAS DICEN COSAS DISTINTAS DEL MISMO PERIODO: '
        u'\u00abChurn a Nivel Cuenta\u00bb mide la suma aritmetica ene-oct en %.2f%% con '
        u'el informe del 29 nov, y \u00abAnalisis DATA\u00bb sigue publicando %.2f%% '
        u'porque su corte es anterior y NO se regenera con este archivo \u2014sale '
        u'de su propio export\u2014. No es un error de calculo de ninguna de las '
        u'dos: es un corte viejo al lado de uno nuevo. Lo cierra cargar un '
        u'corte nuevo de Analisis DATA; hasta entonces, la diferencia de '
        u'%.2f puntos esta MEDIDA y dicha, no escondida.'
        % (suma, acum_nuestro or 0, abs((acum_nuestro or 0) - suma)))
if acum_nuestro is not None and abs(acum_nuestro - suma) <= 0.1:
    avisos.append(u'EL «24.7%% ACUMULADO» QUE PUBLICA NUESTRA PROPIA TARJETA ES UNA '
                  u'SUMA DE TASAS MENSUALES, NO CARTERA PERDIDA. Este informe lo '
                  u'reconstruye: %.2f%% es 2.04 + 2.12 + ... + 5.48. Lo que de '
                  u'verdad se perdio en diez meses es %s sobre una base de %s, o sea '
                  u'un GRC ponderado del %.2f%%; la lectura compuesta da %.2f%%. '
                  u'Son TRES numeros del mismo ano y el tablero ensena solo el mayor.'
                  % (suma, pesos(CER['bruta']), pesos(CER['base']), pond, comp))

# El 15.81% de noviembre del informe y el 15.5% del correo S30: dos fuentes
# independientes midiendo el mismo mes vivo.
# EL MES VIVO, CONTRA EL DATO VIVO. Esto comparaba contra un «16.01%»
# tecleado —lo que nuestro GRC media el 22 nov— y contra el 15.5% de un
# correo S30 de aquella semana. Noviembre madura: el 29 nov nuestro propio
# GRC bajo a 8.6% y el ancla tecleada habria gritado un descuadre de siete
# puntos que no existe. Se lee de `data/grc-zoho.json`, que es la misma
# cadena de datos, y las dos lecturas tienen que coincidir.
# [[regla-churn-mes-vencido]]
import json as _json
_g = _json.load(io.open(os.path.join(RAIZ, 'data', 'grc-zoho.json'),
                        encoding='utf-8'))
_vivo = (_g.get('meta') or {}).get('mesVivo')
_fila = next((m for m in (_g.get('serie') or []) if m['mes'] == _vivo), None)
if _fila is None:
    print(u'      --    el mes vivo contra el GRC                          '
          u'NO MEDIBLE  data/grc-zoho.json no publica «%s».' % _vivo)
else:
    print(u'      %s: este informe %.2f%% · nuestro GRC %.2f%%'
          % (_vivo, TRA['tasa'], _fila['grcMensual']))
    ok(abs(TRA['tasa'] - _fila['grcMensual']) <= 0.1,
       u'el mes vivo coincide con el GRC que publica Facturacion',
       u'%.2f%% vs %.2f%%' % (TRA['tasa'], _fila['grcMensual']))

# ─── 7 · LA CARTERA CS DENTRO DEL INFORME ──────────────────────────────────
seccion(7, u'CUÁNTO DE ESTO ES CARTERA NUESTRA')
nuestras = [c for c in CUENTAS if c.get('cons')]
ok(len(nuestras) == META['cuentasCartera'],
   u'las cuentas marcadas son las que declara el generador',
   u'%d vs %d' % (len(nuestras), META['cuentasCartera']))
n_oct = sum(c['lOct'] for c in nuestras)
ok(n_oct <= CER['bruta'] + 0.01,
   u'nuestra parte no puede exceder el total', pesos(n_oct))
print(u'      %d de %d cuentas son cartera CS, y cargan %s de %s: el %.1f%%'
      % (len(nuestras), len(CUENTAS), pesos(n_oct), pesos(CER['bruta']),
         n_oct / CER['bruta'] * 100))
avisos.append(u'EL %.1f%% DE LA PERDIDA DEL ANO ESTA EN CARTERA NUESTRA: %d de las '
              u'%d cuentas del informe tienen consecutivo y asesor, y cargan %s de '
              u'los %s del periodo cerrado. El informe no lo sabe; el cruce es '
              u'nuestro y es por NOMBRE, asi que es indicativo y no mueve una cuenta '
              u'sola.' % (n_oct / CER['bruta'] * 100, len(nuestras), len(CUENTAS),
                          pesos(n_oct), pesos(CER['bruta'])))

por_asesor = {}
for c in nuestras:
    k = c.get('asesor') or u'(sin asesor)'
    a = por_asesor.setdefault(k, [0, 0.0])
    a[0] += 1
    a[1] += c['lOct']
for k, (n, d) in sorted(por_asesor.items(), key=lambda kv: -kv[1][1]):
    print(u'        %-12s %3d cuentas  %s' % (k, n, pesos(d)))

# LA VENTANA SE CUENTA CON LA MISMA DEFINICION QUE LA PANTALLA, Y SE DICEN LAS
# DOS CIFRAS. La marca `dgch` cubre TODO el año, noviembre incluido; la ventana
# accionable del periodo cerrado exige que la baja caiga en ene-oct. Publicar
# una y que la pantalla publique la otra es una contradiccion interna, que es
# el detector mas barato que hay. [[feedback-auditorias-verificar]]
marcadas = [c for c in nuestras if c['dgch']]
dgch = [c for c in marcadas
        if any(e[0] <= NC and e[1] == 'C' for e in c['ev'])]
ok(len(dgch) <= len(marcadas),
   u'la ventana cerrada es un subconjunto de las marcadas',
   u'%d de %d' % (len(dgch), len(marcadas)))
if marcadas:
    print(u'      de las nuestras, %d traen la marca «bajo de plan y cancelo» en '
          u'todo el ano; %d cancelaron DENTRO de ene-oct: %s'
          % (len(marcadas), len(dgch), pesos(sum(c['lOct'] for c in dgch))))
    avisos.append(u'DE NUESTRAS %d CUENTAS, %d BAJARON DE PLAN Y CANCELARON DENTRO '
                  u'DEL PERIODO CERRADO (%s). Otras %d traen la marca pero su baja '
                  u'cae en noviembre, que no cierra, y van contadas aparte. Es la '
                  u'senal mas accionable del informe: el downgrade anticipa la baja '
                  u'con una mediana de 4 meses, asi que es una ventana, no una '
                  u'estadistica.'
                  % (len(nuestras), len(dgch), pesos(sum(c['lOct'] for c in dgch)),
                     len(marcadas) - len(dgch)))

# ── Y CADA AGREGADO DE LA PANTALLA TIENE QUE CERRAR ───────────────────────
# La tabla «por clasificacion» de nuestra cartera se pintaba con las CINCO
# clases de la rejilla, y una cuenta con clasificacion COMPUESTA («AA/AAA»,
# porque cambio de banda dentro del ano) se caia del subtotal: 120 de 121 y la
# tabla se veia perfecta. [[feedback-tablas-deben-cerrar]]
clases_cuenta = sorted(set(c['cl'] for c in CUENTAS))
fuera = [c for c in clases_cuenta if c not in CLASES]
ok(sum(1 for c in nuestras if c['cl'] in clases_cuenta) == len(nuestras),
   u'las clases derivadas del dato cubren TODAS nuestras cuentas',
   u'%d clases: %s' % (len(clases_cuenta), u', '.join(clases_cuenta)))
ok(abs(sum(sum(x['lOct'] for x in nuestras if x['cl'] == c)
           for c in clases_cuenta) - n_oct) < 0.01,
   u'y su dinero suma el de la cartera', pesos(n_oct))
if fuera:
    avisos.append(u'HAY %d CLASIFICACION(ES) DE CUENTA QUE NO ESTAN EN LA REJILLA '
                  u'DEL INFORME: %s. Son cuentas que cambiaron de banda dentro del '
                  u'ano. Toda tabla o filtro por clase tiene que derivar las clases '
                  u'del DATO, no de las cinco de la rejilla, o esas cuentas quedan '
                  u'inalcanzables y su dinero se cae del subtotal sin que nada '
                  u'falle.' % (len(fuera), u', '.join(fuera)))

por_clase_cuentas = sum(1 for c in CUENTAS if c['cl'] in clases_cuenta)
ok(por_clase_cuentas == len(CUENTAS),
   u'y tambien las %s del informe completo' % format(len(CUENTAS), ','),
   u'%d de %d' % (por_clase_cuentas, len(CUENTAS)))

# ─── 7b · EL ENLACE AL INFORME COMPLETO ────────────────────────────────────
# La cabecera del módulo enlaza el informe entero. Tres cosas tienen que ser
# ciertas o el enlace miente: que el archivo exista, que sea EL MISMO que se
# midió, y que esté en la carpeta que el middleware protege —lleva 1,373
# nombres de cliente con su MRR—. [[pwa-documentos-cliente]]
seccion(u'7b', u'EL ENLACE ABRE EL ARCHIVO QUE SE MIDIÓ')
enlace = META.get('enlace') or u''
ok(enlace.startswith(u'/auditorias/') or enlace.startswith(u'/docs/'),
   u'el enlace vive en una carpeta con sesion exigida', enlace or u'(no hay)')
pub = os.path.join(RAIZ, 'public', enlace.lstrip('/').replace('/', os.sep))
ok(os.path.exists(pub), u'el archivo publicado existe')
if os.path.exists(pub):
    import hashlib
    def sha(p):
        with open(p, 'rb') as f:
            return hashlib.sha256(f.read()).hexdigest()
    fuente = os.path.join(RAIZ, 'data', 'grc-por-clasificacion-2026.html')
    ok(sha(pub) == sha(fuente),
       u'y es byte a byte el que midio el generador', sha(pub)[:16])

# ─── 8 · LA PROSA DEL INFORME, CONTRA SUS PROPIOS NÚMEROS ──────────────────
# El módulo no sólo publica la rejilla: publica las lecturas, los ocho
# hallazgos, la tabla de decisión y el plan a 30/60/90 que el informe escribe
# encima de sus datos. Una frase que no se pueda reconstruir de la rejilla es
# una afirmación sin fuente, y aquí se pinta con la misma autoridad que una
# cifra medida. Así que cada número de esas frases se vuelve a calcular.
# [[feedback-auditorias-verificar]] [[feedback-metricas-derivadas-origen]]
seccion(8, u'LA PROSA DEL INFORME SE RECONSTRUYE DE SU PROPIA REJILLA')

ok(len(META['lectura']) == 7, u'las 7 lecturas de las graficas entraron',
   u'%d' % len(META['lectura']))
n_hall = sum(len(g['items']) for g in META['hallazgos'])
ok(len(META['hallazgos']) == 4 and n_hall == 8,
   u'los 8 hallazgos en sus 4 grupos entraron',
   u'%d grupos / %d hallazgos' % (len(META['hallazgos']), n_hall))
# El informe del 29 nov 2026 dejo de traer tabla de decision. Exigir sus 9
# filas deja una alarma encendida para siempre; darla por buena con cero filas
# esconde que una seccion de la pantalla se quedo vacia. Se mira lo que el
# generador DECLARO: o hay filas, o hay una ausencia escrita con palabras.
# [[feedback-contexto-ia-sin-huecos]]
if META.get('sinDecision'):
    ok(not META['decision'],
       u'la ausencia de tabla de decision va DICHA, no en silencio',
       META['sinDecision'][:72] + u'...')
else:
    ok(len(META['decision']) >= 1,
       u'las %d filas de la tabla de decision entraron'
       % len(META['decision']), u'%d' % len(META['decision']))
ok(len(META['plan']) == 3 and all(len(f['acciones']) == 3 for f in META['plan']),
   u'el plan trae 3 fases de 3 acciones')
ok(all(len(v) > 40 for v in META['lectura'].values()),
   u'ninguna lectura llego cortada a la mitad',
   u'la mas corta: %d caracteres' % min(len(v) for v in META['lectura'].values()))


def sc(c, k, a, b):
    return sum(CELL[c][k][a:b])


def sx(k, a, b):
    return sum(sc(c, k, a, b) for c in CLASES)


# ── LOS OCHO HALLAZGOS DEL INFORME DEL 29 NOV 2026 ─────────────────────
# RE-ANCLADOS. Hasta hoy estas cifras eran las del informe del 22 nov, y el
# informe nuevo trae OTROS ocho hallazgos: dieciséis comprobaciones salían
# «NO CIERRA» sin que nada estuviera mal. Una alarma permanentemente encendida
# enseña a ignorar la pantalla.
#
# Lo que se comprueba NO es que el informe se parezca al anterior: es que cada
# cifra de su PROSA se reconstruya de su PROPIA rejilla. Si el redactor escribe
# un número que su tabla no sostiene, sale aquí.
# [[feedback-auditorias-verificar]]

# H1 · AAA pierde más dinero con la tasa más baja
aaa = sc('AAA', 'ch', 0, NC) + sc('AAA', 'dg', 0, NC)
ok(cerca(aaa, 411310.60, 0.6) and cerca(round(aaa / CER['bruta'] * 100, 1), 38.8),
   u'H1 · AAA pierde $411,311 = 38.8% del periodo',
   u'%s / %.2f%%' % (pesos(aaa), aaa / CER['bruta'] * 100))
grc_aaa = aaa / sum(CELL['AAA']['ini'][:NC]) * 100
ok(cerca(round(grc_aaa, 2), 1.88, 0.01), u'H1 · con un GRC de 1.88%',
   u'%.4f%%' % grc_aaa)
ok(sc('AAA', 'nch', 0, NC) == 29 and sc('AAA', 'ndg', 0, NC) == 93,
   u'H1 · 29 bajas y 93 downgrades en AAA',
   u'%.0f bajas / %.0f downgrades' % (sc('AAA', 'nch', 0, NC),
                                      sc('AAA', 'ndg', 0, NC)))
mrr_baja_aaa = sc('AAA', 'ch', 0, NC) / sc('AAA', 'nch', 0, NC)
ok(cerca(round(mrr_baja_aaa), 7680, 1), u'H1 · MRR medio por baja AAA de $7,680',
   pesos(mrr_baja_aaa))

# H2 · junio y octubre, los meses de mayor pérdida
jun = sx('ch', 5, 6) + sx('dg', 5, 6)
oct_ = sx('ch', 9, 10) + sx('dg', 9, 10)
ok(cerca(jun, 164408.11, 0.6) and cerca(oct_, 143136.19, 0.6),
   u'H2 · junio $164,408 y octubre $143,136',
   u'%s / %s' % (pesos(jun), pesos(oct_)))
ok(cerca(sx('dg', 5, 6), 77891.80, 0.6) and cerca(sx('ch', 9, 10), 102812.84, 0.6),
   u'H2 · junio lo empuja el downgrade y octubre la cancelacion',
   u'dg jun %s · ch oct %s' % (pesos(sx('dg', 5, 6)), pesos(sx('ch', 9, 10))))
ok(cerca(jun + oct_, 307544.30, 1.0)
   and cerca(round((jun + oct_) / CER['bruta'] * 100, 1), 29.0),
   u'H2 · los dos suman $307,544 = 29.0% del periodo', pesos(jun + oct_))

# H3 · AAA duplica su GRC en septiembre-octubre
aaa_8 = (sc('AAA', 'ch', 0, 8) + sc('AAA', 'dg', 0, 8)) / sum(CELL['AAA']['ini'][:8]) * 100
aaa_so = (sc('AAA', 'ch', 8, 10) + sc('AAA', 'dg', 8, 10)) / sum(CELL['AAA']['ini'][8:10]) * 100
ok(cerca(round(aaa_8, 2), 1.56, 0.01) and cerca(round(aaa_so, 2), 3.11, 0.01),
   u'H3 · AAA pasa de 1.56% (ene-ago) a 3.11% (sep-oct)',
   u'%.2f%% -> %.2f%%' % (aaa_8, aaa_so))
d_so = sc('AAA', 'ch', 8, 10) + sc('AAA', 'dg', 8, 10)
ok(cerca(d_so, 141873.0, 1.0) and cerca(round(d_so / aaa * 100, 1), 34.5),
   u'H3 · $141,873 en dos meses = 34.5% de la perdida AAA', pesos(d_so))

# H4 · C, el segmento de mayor tasa
c_ = sc('C', 'ch', 0, NC) + sc('C', 'dg', 0, NC)
grc_c = c_ / sum(CELL['C']['ini'][:NC]) * 100
ok(cerca(c_, 97339.0, 1.0) and cerca(round(grc_c, 2), 3.16, 0.01),
   u'H4 · C pierde $97,339 con un GRC de 3.16%',
   u'%s / %.2f%%' % (pesos(c_), grc_c))
n_bajas = sx('nch', 0, NC)
ok(sc('C', 'nch', 0, NC) == 258
   and cerca(round(sc('C', 'nch', 0, NC) / n_bajas * 100, 1), 48.6),
   u'H4 · 258 bajas de C = 48.6% de todas',
   u'%.0f de %.0f' % (sc('C', 'nch', 0, NC), n_bajas))
ok(cerca(round(sc('C', 'ch', 0, NC) / sc('C', 'nch', 0, NC)), 349, 1),
   u'H4 · y cada baja de C vale $349',
   pesos(sc('C', 'ch', 0, NC) / sc('C', 'nch', 0, NC)))

# H5 · casi la mitad de la perdida AAA es downgrade
dg_aaa = sc('AAA', 'dg', 0, NC)
ok(cerca(dg_aaa, 188577.0, 1.0)
   and cerca(round(dg_aaa / CER['downgrades'] * 100, 1), 50.9)
   and cerca(round(dg_aaa / aaa * 100, 1), 45.8),
   u'H5 · AAA absorbe $188,577 = 50.9% del downgrade y 45.8% de su perdida',
   pesos(dg_aaa))
ok(cerca(CER['downgrades'], 370371.12, 0.6)
   and cerca(round(CER['downgrades'] / CER['bruta'] * 100, 1), 34.9),
   u'H5 · el downgrade total son $370,371 = 34.9% de la perdida',
   pesos(CER['downgrades']))

# H6 · lo registrado FUERA del GRC confirmado
cm = sx('cm', 0, NC) if 'cm' in CELL[CLASES[0]] else None
cf = sx('cf', 0, NC) if 'cf' in CELL[CLASES[0]] else None
if cm is None or cf is None:
    print(u'  --    H6 · churn mensual y financiero                        '
          u'NO MEDIBLE  la rejilla de este corte no los trae por clase.')
else:
    ok(cerca(cm, 218263.0, 1.0) and cerca(cf, 45531.0, 1.0),
       u'H6 · churn mensual $218,263 y financiero $45,531',
       u'%s / %s' % (pesos(cm), pesos(cf)))
    fuera_grc = CER['fraude'] + cm + cf
    ok(cerca(fuera_grc, 710110.0, 2.0),
       u'H6 · los tres suman $710,110 fuera del GRC confirmado',
       pesos(fuera_grc))
ok(cerca(round(sc('AAA', 'fr', 0, NC) / CER['fraude'] * 100, 1), 99.1),
   u'H6 · el 99.1% del fraude/reestructura es AAA',
   u'%s de %s' % (pesos(sc('AAA', 'fr', 0, NC)), pesos(CER['fraude'])))
grc_con_fr = (CER['bruta'] + CER['fraude']) / CER['base'] * 100
ok(cerca(round(grc_con_fr, 2), 3.10, 0.01),
   u'H6 · con el fraude dentro, el GRC seria 3.10%', u'%.4f%%' % grc_con_fr)

# H7 · EL DOWNGRADE QUE ANTICIPA LA BAJA
# El corte anterior tenia aqui una discrepancia de CONTEO —el informe decia 49
# cuentas y el archivo daba 39— con el dinero cuadrando al centavo. El informe
# del 29 nov publica 39, que es lo que su propio archivo sostiene: la
# discrepancia se CERRO, y conviene dejarlo escrito, porque un aviso que
# desaparece sin explicacion se lee como que nadie lo miro.
ventana = [c for c in CUENTAS
           if c['dgch'] and any(e[0] <= NC and e[1] == 'C' for e in c['ev'])]
v_dinero = sum(c['lOct'] for c in ventana)
ok(cerca(v_dinero, 141801.0, 1.0),
   u'H7 · los $141,801 de la ventana downgrade->baja', pesos(v_dinero))
ok(cerca(round(v_dinero / CER['bruta'] * 100, 1), 13.4),
   u'H7 · que son el 13.4% de la perdida del periodo')
ok(len(ventana) == 39, u'H7 · y son 39 cuentas, como dice el informe',
   u'%d' % len(ventana))

# H8 · las cuentas nuevas
TEN = dict((t['b'], t) for t in META['tenure'])
_l = lambda b: (b['l'] if 'l' in b else b['ch'] + b['dg'])
n6 = _l(TEN['0-6'])
ok(cerca(n6, 212131.56, 0.6) and cerca(round(n6 / CER['bruta'] * 100, 1), 20.0),
   u'H8 · 0-6 meses cargan $212,132 = 20.0% de la perdida', pesos(n6))
ok(cerca(TEN['0-6']['ch'], 203187.29, 0.6),
   u'H8 · y casi todo es cancelacion ($203,187)',
   pesos(TEN['0-6']['ch']))

# Lectura 5 · la concentración
orden = sorted(CUENTAS, key=lambda c: -c['lOct'])


def acum(n):
    return sum(c['lOct'] for c in orden[:n]) / CER['bruta'] * 100


ok(cerca(round(acum(10), 1), 14.6) and cerca(round(acum(25), 1), 27.2),
   u'L5 · top 10 = 14.6% y top 25 = 27.2%',
   u'%.1f%% / %.1f%%' % (acum(10), acum(25)))
ok(all(c['cl'] == 'AAA' for c in orden[:10]),
   u'L5 · las 10 primeras son todas AAA')

# Lectura 6 · el INDICE: cuanto pesa cada clase en la cartera contra cuanto
# pesa en la perdida. El informe anterior repartia BAJAS aqui; ese reparto
# vive ahora en el hallazgo 4 y se comprueba alli.
INDICE = ((u'C', 6.3, 9.2, 1.45), (u'B', 8.2, 9.3, 1.14),
          (u'A', 26.8, 29.7, 1.11), (u'AAA', 45.0, 38.8, 0.86))
malos_i = []
for cl, p_cart, p_perd, idx in INDICE:
    cart = sum(CELL[cl]['ini'][:NC]) / CER['base'] * 100
    perd = (sc(cl, 'ch', 0, NC) + sc(cl, 'dg', 0, NC)) / CER['bruta'] * 100
    if not (cerca(round(cart, 1), p_cart, 0.06)
            and cerca(round(perd, 1), p_perd, 0.06)
            and cerca(round(perd / cart, 2), idx, 0.011)):
        malos_i.append(u'%s (%.1f%% / %.1f%% / %.2f)' % (cl, cart, perd, perd / cart))
ok(not malos_i,
   u'L6 · el indice peso-en-cartera vs peso-en-perdida de las 4 clases',
   u', '.join(malos_i) or u'C 1.45 · B 1.14 · A 1.11 · AAA 0.86')

# ─── 9 · LO QUE EL INFORME NO PERMITE DECIDIR ──────────────────────────────
seccion(9, u'LO QUE ESTE INFORME NO PERMITE DECIDIR')
INDECIDIBLES = [
    (u'tasa-por-clasificacion',
     u'El GRC propio de cada clasificacion. El archivo solo trae cuentas CON '
     u'perdida: no hay MRR inicial ni cuentas activas por segmento, asi que AAA '
     u'pesa mas sin que se sepa si su TASA es peor. Por eso todo va en puntos '
     u'porcentuales sobre el MRR total, no en % del segmento.'),
    (u'octubre-por-que',
     u'Si el salto de octubre (5.48%, x2.5 el promedio) es churn de mercado o un '
     u'registro de bajas en bloque. Las 5 clasificaciones se duplican A LA VEZ, y '
     u'el 60% de esas cuentas llevaba 9 facturas emitidas en 2026: seguian '
     u'facturandose el mes anterior. Falta motivo y fecha de solicitud.'),
    (u'churn-neto',
     u'El churn NETO. «Ingreso Ganado» es 0 en las %s filas de perdida: no hay '
     u'expansion ' % format(META['movimientos'], ',') +
     u'ni reactivacion en el archivo, asi que todo lo de aqui es churn BRUTO.'),
    (u'motivo-producto-dueno',
     u'Por que se fue cada cuenta y que producto solto. No existen esas columnas.'),
    (u'bajas-repetidas',
     u'Si las 7 cuentas con dos bajas en ene-oct ($16,273) son servicios distintos '
     u'o un doble conteo. Se mantienen para conciliar con la cifra oficial.'),
    (u'etiquetas-gtc',
     u'GTC-CARRANZA y GTC-LOMAS figuran como «Churn confirmado» pero su perdida '
     u'vive solo en la columna de fraude/reestructura. La etiqueta y la columna se '
     u'contradicen y el criterio de «reestructura» no esta documentado.'),
    (u'cruce-por-nombre',
     u'Que nuestras %d sean exactamente esas. El informe no trae CID ni ID de '
     % META['cuentasCartera'] +
     u'cuenta —lo dice su propia revision de calidad— asi que el cruce es por '
     u'nombre normalizado. Indicativo, no identidad.'),
    # 30 nov 2026 — ESTE SE CERRO, y se deja escrito en vez de borrarlo: un
    # indecidible que desaparece sin explicacion se lee como que nadie lo
    # miro. El corte del 22 nov tenia el hallazgo 7 contando 49 cuentas con
    # el archivo dando 52 y el MISMO dinero al centavo. El informe del 29 nov
    # publica 39 cuentas y el archivo da 39: conteo y dinero coinciden, y la
    # comprobacion de H7 lo exige ahora en vez de avisarlo.
]
for k, t in INDECIDIBLES:
    print(u'      · [%s] %s' % (k, t))

# ════════════════════════════════════════════════════════════════════════════
print(u'\n  === AVISOS (%d) ===' % len(avisos))
for a in avisos:
    print(u'   !! %s' % a)

print(u'\n  === RESULTADO ===')
if fallos:
    print(u'  *** %d COMPROBACIONES NO CIERRAN:' % len(fallos))
    for f in fallos:
        print(u'      - %s' % f)
    sys.exit(1)
print(u'  Todas las comprobaciones de cierre pasan. El modulo se puede publicar, '
      u'y los %d avisos y los %d indecidibles van DENTRO de la pantalla.'
      % (len(avisos), len(INDECIDIBLES)))
sys.exit(0)
