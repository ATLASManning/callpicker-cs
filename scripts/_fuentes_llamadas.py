# -*- coding: utf-8 -*-
u"""QUE ARCHIVOS DE LLAMADAS SE LEEN, en un solo sitio.

   POR QUE EXISTE. Hay DOS generadores que leen las mismas fuentes:

       gen-llamadas-data.py      -> app/cuentas/llamadas-data.ts   (la ficha)
       gen-analisis-llamadas.py  -> data/analisis-llamadas.json    (tieneLlamadas)

   La lista estaba teclada en los dos. Mientras fueron cinco archivos con la
   misma forma, costaba lo mismo copiarla; al entrar los exportes POR CUENTA de
   diciembre —hoja `Entrantes` y hoja `Salientes` dentro del mismo libro, mas
   un conjunto de CIDs que hay que SALTAR en la entrega de octubre para no
   contar sus llamadas dos veces— la copia dejo de ser copia. Si uno de los dos
   generadores se queda sin el salto, la ficha publica un volumen doblado y
   `tieneLlamadas` dice otra cosa; si se queda sin la hoja, revienta. Ninguno de
   los dos avisa de que el otro no esta igual.

   Asi que la lista vive aqui y los dos la importan. Un espejo tecleado a mano
   deja de ser espejo. [[feedback-verificar-antes-asegurar]]
"""

#: Cada fuente es `(archivo, direccion, corte, hoja, hasta)`.
#:
#: `hoja` es `None` cuando se lee la primera hoja del libro, y el nombre cuando
#: el libro trae varias.
#:
#: `hasta` es HASTA DONDE LLEGA ESA LECTURA, y viaja hasta el registro de la
#: cuenta. Antes se calculaba como el maximo global de la corrida y se le
#: estampaba a todas: mientras hubo una sola entrega por corrida daba igual,
#: pero al convivir la entrega de octubre con los exportes de noviembre, el
#: maximo global (2 dic) le habria inventado 51 dias de cobertura a las 64
#: cuentas de octubre — y el silencio se mide contra este campo, asi que las
#: habria callado justo cuando hay que verlas.
#:
#: La fecha NO es la del ultimo dato: es la de la EXPORTACION. Si un cliente no
#: recibio una sola llamada en sus ultimos catorce dias, su ultimo dato es del
#: dia 16 y su lectura llega al 30; poner el 16 borraria esos catorce dias de
#: silencio, que es precisamente el hallazgo. Centro de Estudios de Posgrado es
#: ese caso.
#:
#: Entrega de octubre 2026. Las anteriores —«Clientes AAA Poco Consumo» y
#: «Mayor consumo 40»— ya no estan en disco; sus cuentas sobreviven por la
#: fusion de cada generador.
#:
#: «Llamadas Salientes 3ra Parte (1).xlsx» NO entra: es copia byte a byte de la
#: «3ra Parte» —mismo sha1 `02d03a625c0b2bef`, mismas 840,939 filas, mismos 5
#: CIDs—. El «(1)» es el sufijo que pone Windows al descargar dos veces.
#: Sumarla habria duplicado cada llamada saliente de esos 5 CIDs.
FUENTES = [
    ('Llamadas Entrantes CIDs particulares.xlsx', 'ent', 'oct-2026', None, '2026-10-12'),
    ('Llamadas Salientes 1ra Parte.xlsx',         'sal', 'oct-2026', None, '2026-10-12'),
    ('Llamadas Salientes 2da Parte.xlsx',         'sal', 'oct-2026', None, '2026-10-12'),
    ('Llamadas Salientes 3ra Parte.xlsx',         'sal', 'oct-2026', None, '2026-10-12'),
    ('Llamadas Salientes 4ta Parte.xlsx',         'sal', 'oct-2026', None, '2026-10-12'),
]

# ── Entrega de diciembre 2026: un archivo POR CUENTA ───────────────────────
#
# Son los exportes con los que se construyeron las auditorias de llamadas de
# noviembre. Cada libro trae `Entrantes` y `Salientes` como HOJAS —no como
# archivos— y una hoja `Resumen` que NO se lee: son indicadores ya calculados
# por el origen, y espejear un porcentaje ajeno sin reconstruir su formula es
# publicar la cifra de otro con nuestra cara.
# [[feedback-metricas-derivadas-origen]]
#
# Las columnas son las mismas que ya conocen los dos generadores (`date`,
# `customer_id`, `destination_type`, `destination_data_1`, `total_minutes`) con
# el mismo vocabulario de destino. Comprobado en los doce con
# `scripts/sonda-detalle-llamadas.py --rapido` antes de conectarlos.
#
# Las fechas estan a mano y no leidas del disco a proposito: copiar los doce
# `.xlsx` a `D:\Archivos` les puso fecha de modificacion de hoy, asi que el
# disco ya no sabe cuando se bajo cada uno.
DETALLE_DIC2026 = [
    ('Detalle_llamadas_122421_ALTERNET_2026.xlsx',                       '2026-11-26'),
    ('Detalle_llamadas_134907_Gas_Economico_Metropolitano_2026.xlsx',    '2026-12-01'),
    ('Detalle_llamadas_147935_EHI_Global_2026.xlsx',                     '2026-11-26'),
    ('Detalle_llamadas_164518_Mint_Cargo_2026.xlsx',                     '2026-12-02'),
    ('Detalle_llamadas_17297_Sanson_Cocitec_2026.xlsx',                  '2026-11-26'),
    ('Detalle_llamadas_176567_CENTRO_DE_ESTUDIOS_DE_POSGRADO_2026.xlsx', '2026-11-30'),
    ('Detalle_llamadas_24924_Ancona_Autopartes_2026.xlsx',               '2026-11-30'),
    ('Detalle_llamadas_31044_EASO_2026.xlsx',                            '2026-11-26'),
    ('Detalle_llamadas_38444_CAMPESTRE_LOS_VIVEROS_2026.xlsx',           '2026-11-26'),
    ('Detalle_llamadas_43584_Sellomatic_Impresores_2026.xlsx',           '2026-11-26'),
    ('Detalle_llamadas_79648_IML_2026.xlsx',                             '2026-11-30'),
    ('Detalle_llamadas_81735_HOSPITAL_SANTA_ROSA_DE_VITERBO_2026.xlsx',  '2026-11-26'),
]
for _arch, _hasta in DETALLE_DIC2026:
    FUENTES.append((_arch, 'ent', 'dic-2026', 'Entrantes', _hasta))
    FUENTES.append((_arch, 'sal', 'dic-2026', 'Salientes', _hasta))

# ── LA SUMA DE DOS ENTREGAS QUE SE PISAN ───────────────────────────────────
#
# Los exportes por cuenta de diciembre cubren ENE-NOV completo, y la entrega de
# octubre cubre ENE-12 OCT. Para una cuenta que esta en las dos, las llamadas
# de enero a octubre vienen DOS VECES, y los generadores suman todo lo que leen:
# no deduplican llamada por llamada porque las filas no traen folio.
#
# Medido el 4 dic 2026: ALTERNET paso de 11,687 entrantes a 24,483 (x2.09),
# SANSON de 8,514 a 18,243 (x2.14) y Centro de Estudios de 433 a 867 (x2.00).
# Ninguna reventó. Un porcentaje de atencion calculado asi hasta parece
# razonable —numerador y denominador se doblan juntos—, pero el VOLUMEN se
# publica, y «24,483 llamadas» de una cuenta que recibio 12,796 es una cifra
# inventada. Lo cazo `verifica-fusion-llamadas.py` al comparar contra el
# respaldo; por eso ese guion corre SIEMPRE y compara contra el estado anterior
# de verdad, no contra uno clavado.
#
# Manda el exporte por cuenta, que es superconjunto: llega mes y medio mas
# lejos y trae las mismas columnas. De las fuentes de octubre se SALTAN las
# filas de estos CIDs, y cada generador DICE cuantas salto — un filtro
# silencioso es indistinguible de una fuente que no traia el dato.
CIDS_DIC2026 = set(a.split('_')[2] for a, _ in DETALLE_DIC2026)


def salta(cid, corte):
    u"""¿Esta fila es de una cuenta que ya tiene exporte propio de diciembre?"""
    return corte != 'dic-2026' and cid in CIDS_DIC2026


def hoja_de(wb, hoja, arch):
    u"""La hoja pedida, o se muere diciendo cuales hay.

    No cae a la primera hoja: en estos libros la primera es `Entrantes`, asi
    que un nombre mal escrito pasaria por salientes sin que nada falle y
    dejaria las salientes contadas como entrantes.
    """
    if not hoja:
        return wb[wb.sheetnames[0]]
    if hoja not in wb.sheetnames:
        raise SystemExit(u'%s: no trae la hoja "%s". Tiene: %s'
                         % (arch, hoja, u', '.join(wb.sheetnames)))
    return wb[hoja]
