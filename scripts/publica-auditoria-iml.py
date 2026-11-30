# -*- coding: utf-8 -*-
u"""Publica el reporte de IML \u00b7 INSTITUTO MEDICO LANGLE (F42, CID 79648)
   aplicando las correcciones que el conciliador encontro. UN GENERADOR, no
   una edicion a mano.

   Cada sustitucion se ASERTA a aparecer el numero EXACTO de veces esperado.
   Si una no caza, no se escribe nada: una sustitucion que no se aplica se lee
   igual que una correccion hecha. [[auditoria-modulo]]

   Las notas van entre marcas `<!--NOTA:INICIO-->` / `<!--NOTA:FIN-->` para que
   el conciliador pueda RECORTARLAS antes de buscar — si no, la nota que avisa
   de un error CONTIENE el error y el detector se dispara para siempre.

   USO
   ---
       python -I scripts/publica-auditoria-iml.py
"""
import io
import os
import re
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8',
                              line_buffering=True)

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORIGEN = r'D:\Archivos\Auditoria_Llamadas_IML_CID79648.2026-11-30.html'
DESTINO = os.path.join(RAIZ, 'public', 'auditorias',
                       'Auditoria-IML-2026.html')


def nota(texto):
    return (u'<!--NOTA:INICIO--><p style="margin:10px 0;padding:10px 12px;'
            u'border-left:3px solid #d97706;background:#fffbeb;color:#78350f;'
            u'font-size:13px;line-height:1.6"><strong>Nota de '
            u'conciliaci\u00f3n (SAC, 30 nov 2026):</strong> %s</p>'
            u'<!--NOTA:FIN-->' % texto)


# (etiqueta, viejo, nuevo, veces_esperadas)
EDICIONES = [
    # ── (a) El promedio que no sale de ninguna de las dos lecturas ────────
    (u'(a) \u00a72 \u00b7 el promedio del periodo cerrado',
     u'Promedio del periodo cerrado: 17.0%.',
     u'Promedio del periodo cerrado: 16.9%.', 1),

    # ── (b) El promedio jul-oct ───────────────────────────────────────────
    (u'(b) H7 \u00b7 el promedio jul\u2013oct',
     u'contra 1,049/mes en jul\u2013oct',
     u'contra 1,090/mes en jul\u2013oct', 1),

    # ── (c) El piso del rango de minutos ──────────────────────────────────
    # SE PUBLICA EL RANGO EXACTO, NO OTRO APROXIMADO. El \u00ab\u2248\u00bb invita a no
    # comprobar; dos cifras exactas se pueden recalcular contra la tabla
    # mensual del propio documento. [[feedback-verificar-antes-asegurar]]
    (u'(c) H10 \u00b7 el rango de minutos entrantes, exacto',
     u'(\u22482,400\u20133,000/mes en entrantes)',
     u'(2,208\u20133,007/mes en entrantes)', 1),

    # ── (d) El superlativo que hay que ordenar para comprobar ─────────────
    (u'(d) \u00a73 \u00b7 el superlativo de la semana del 23 de marzo',
     u'23 mar (24.5%, la semana de mayor volumen del a\u00f1o con 82 '
     u'perdidas)',
     u'23 mar (24.5%, la semana con M\u00c1S PERDIDAS del a\u00f1o: 82)', 1),

    # ── (e) El dia mal rotulado ───────────────────────────────────────────
    (u'(e) \u00a74 \u00b7 el dia del que arranca la subida',
     u'La p\u00e9rdida sube de martes a s\u00e1bado (13.6% \u2192 20.3%)',
     u'La p\u00e9rdida sube de mi\u00e9rcoles a s\u00e1bado (13.6% \u2192 '
     u'20.3%)', 1),

    # ── (f) La convencion mezclada en una sola frase ──────────────────────
    (u'(f) \u00a71 \u00b7 «(14 de 87)» sin decir de qu\u00e9',
     u'Rodilla Artikular (14 de 87)',
     u'Rodilla Artikular (14 contestadas de 87)', 1),

    # ── (g) El bullet de Fortalezas con el mismo % de los asistentes ──────
    (u'(g) FODA \u00b7 el % de los asistentes, en Fortalezas',
     u'buen desempe\u00f1o (2.9% de p\u00e9rdida)',
     u'buen desempe\u00f1o (4.2% de p\u00e9rdida)', 1),

    # ── (h) El bullet de Debilidades: adopcion medida + el chat no leido ──
    # SE REESCRIBE DONDE ESTA EL DA\u00d1O. El bullet dice dos cosas y las dos
    # estan mal: la adopcion la contradice el propio documento dos parrafos
    # antes, y el -52% del chat se mide sobre la cuenta pequena mientras la
    # que carga el volumen no se pudo leer. [[callpicker-chat-fuente]]
    (u'(h) FODA \u00b7 el bullet de adopcion y chat, reescrito',
     u'<li>Adopci\u00f3n: 1 de 6 m\u00f3dulos activos; chat con \u221252% y '
     u'16 bandejas con error de medici\u00f3n.</li>',
     u'<li>Adopci\u00f3n: <b>tres m\u00f3dulos en nivel medio o alto</b> '
     u'seg\u00fan la medici\u00f3n del 2 sep 2026 \u2014Voz VyC medio (31.4% '
     u'del plan), Integraci\u00f3n API medio y Panel Administrador alto; Voz '
     u'CE no aplica porque un CID tiene un solo plan de voz\u2014, no uno. '
     u'El chat s\u00ed cae \u221252%, pero eso es <b>una de sus dos cuentas '
     u'de Chatwoot</b>: la otra no se pudo leer en el corte de octubre '
     u'\u201416 de sus 22 bandejas devolvieron error\u2014 y su \u00faltimo '
     u'dato fiable son <b>75,237 mensajes en el corte de agosto</b>. Ese cero '
     u'es de la lectura, no del cliente, as\u00ed que el chat no se puede '
     u'presentar al cliente como debilidad.</li>', 1),

    # ── (i) El plan: la queja que el cliente escalo ───────────────────────
    (u'(i) plan \u00b7 el ticket de queja en el primer punto de la agenda',
     u'Abrir la sesi\u00f3n reconociendo las 2 fallas (8 oct voz, 15 ago '
     u'chat) y su resoluci\u00f3n.',
     u'Abrir la sesi\u00f3n reconociendo las 2 fallas (8 oct voz, 15 ago '
     u'chat) y su resoluci\u00f3n, <b>y el ticket de «Queja o Sugerencia» de '
     u'prioridad alta que estuvo abierto del 2 oct al 6 nov</b> (36 '
     u'd\u00edas).', 1),

    # ── NOTA 1 · la tabla de destinos, donde el lector tiene las columnas ─
    (u'nota \u00b7 \u00a79 la tabla de destinos no cierra',
     u'Destinos con \u00abAsistente\u00bb en el nombre atienden 641 llamadas '
     u'con 2.9% de p\u00e9rdida y 3.8\u20135.4 min promedio.</div>',
     u'Destinos con \u00abAsistente\u00bb en el nombre atienden 641 llamadas '
     u'con 4.2% de p\u00e9rdida y 3.8\u20135.4 min promedio.</div>'
     + nota(u'esta tabla <strong>no cierra contra los totales del propio '
            u'reporte en tres columnas</strong>, y se publica con la '
            u'diferencia dicha. Suma 27,443 minutos contra los 27,552 del '
            u'resumen (faltan 109), 5,725 salientes contra las 5,742 (faltan '
            u'17) y 434 evaluaciones positivas y 43 negativas contra las 435 '
            u'y 44 del apartado de encuesta (faltan 2). Las contestadas '
            u'<strong>s\u00ed cuadran exactamente</strong> (10,021), as\u00ed '
            u'que no falta un destino: son llamadas con desenlace registrado '
            u'y sin destino asignado, lo mismo que el hallazgo H5 cuenta como '
            u'las 797 perdidas sin destino. Es menos del 0.5% en cada columna '
            u'y no mueve ninguna conclusi\u00f3n, pero un reparto que no '
            u'cierra y no se declara se lee como completo.'), 1),

    # ── NOTA 2 · el mapa de calor, pegada a su propia leyenda ─────────────
    (u'nota \u00b7 \u00a76 la columna «Total» del mapa es ventana parcial',
     u'<div class="legendbar">0% <span class="sw"></span> 60%+ \u00b7 celda '
     u'atenuada = menos de 10 llamadas</div>',
     u'<div class="legendbar">0% <span class="sw"></span> 60%+ \u00b7 celda '
     u'atenuada = menos de 10 llamadas</div>'
     + nota(u'la columna <strong>\u00abTotal\u00bb de esta tabla no es el '
            u'total del d\u00eda</strong>: suma solo las horas que la tabla '
            u'dibuja, de 6 a 22 h, y deja fuera las de 23 a 5 h. Por eso el '
            u'domingo aparece aqu\u00ed con 50% y en la gr\u00e1fica del '
            u'\u00a74 con 51.3%. Ninguno de los dos est\u00e1 mal \u2014miden '
            u'ventanas distintas\u2014, pero sin decirlo un lector que los '
            u'compare concluye que uno de los dos miente.'), 1),

    # ── NOTA 3 · el metodo, donde vive la cifra que se contradice ─────────
    (u'nota \u00b7 \u00a714 las 86 llamadas excluidas eran 24',
     u'86 llamadas sin n\u00famero identificable quedan fuera del '
     u'an\u00e1lisis de recuperaci\u00f3n. El indicador \u00abDevoluci\u00f3n '
     u'exitosa\u00bb de la plataforma coincide con nuestro cruce en 98% de '
     u'los casos.</li>',
     u'24 llamadas sin n\u00famero identificable quedan fuera del '
     u'an\u00e1lisis de recuperaci\u00f3n. El indicador \u00abDevoluci\u00f3n '
     u'exitosa\u00bb de la plataforma coincide con nuestro cruce en 98% de '
     u'los casos.'
     + nota(u'este apartado dec\u00eda <strong>86</strong> llamadas excluidas '
            u'y la cifra correcta es <strong>24</strong>. Se mide dentro del '
            u'propio reporte: son las 2,095 perdidas menos las 2,071 que el '
            u'\u00a77 declara identificables, y coinciden exactamente con las '
            u'24 perdidas del n\u00famero \u00ab(sin n\u00famero)\u00bb de la '
            u'tabla del \u00a78. Las dos cifras estaban en el mismo documento '
            u'hablando de la misma exclusi\u00f3n, as\u00ed que una sobraba. '
            u'Ning\u00fan porcentaje de recuperaci\u00f3n cambia: el '
            u'an\u00e1lisis ya usaba las 2,071.') + u'</li>', 1),

    # ── NOTA 4 · H9, donde la cifra defiende la recomendacion ─────────────
    (u'nota \u00b7 H9 el % de los asistentes era 4.2, no 2.9',
     u'atienden 641 llamadas con 2.9% de p\u00e9rdida; \u00abIML July '
     u'Asistente\u00bb pas\u00f3 de 35 llamadas en enero a 61 en octubre. '
     u'Existe un ticket de soporte de abril sobre \u00abAgente Virtual '
     u'(voz)\u00bb.</p>',
     u'atienden 641 llamadas con 4.2% de p\u00e9rdida; \u00abIML July '
     u'Asistente\u00bb pas\u00f3 de 35 llamadas en enero a 61 en octubre. '
     u'Existe un ticket de soporte de abril sobre \u00abAgente Virtual '
     u'(voz)\u00bb.</p>'
     + nota(u'la p\u00e9rdida de estos cinco destinos dec\u00eda '
            u'<strong>2.9%</strong> en tres lugares del reporte y mide '
            u'<strong>4.2%</strong>: son 28 perdidas sobre 669 ofrecidas. El '
            u'conjunto es el correcto \u2014las 641 contestadas lo pinchan '
            u'exactamente\u2014 y la conclusi\u00f3n no se mueve: 4.2% sigue '
            u'siendo cuatro veces mejor que el 16.9% de la cuenta, y la '
            u'recomendaci\u00f3n de <strong>extender</strong> el asistente a '
            u'las 7 h, la noche y el domingo se sostiene igual. Se corrige en '
            u'los tres lugares porque es la cifra con la que se defiende esa '
            u'recomendaci\u00f3n, y porque la tabla de destinos de arriba '
            u'permite recalcularla.'), 1),
]

# La nota de cabecera: el REGISTRO de lo que cambio. Las correcciones
# silenciosas son otro error, asi que las que no dejan nota visible en su
# sitio se enumeran aqui. El conteo se CALCULA, no se teclea.
ANCLA_CABECERA = u'<div class="thesis">'


def main():
    if not os.path.exists(ORIGEN):
        raise SystemExit(u'no esta el entregado: %s' % ORIGEN)
    t = io.open(ORIGEN, encoding='utf-8').read()
    original = t

    con_nota = sum(1 for e in EDICIONES if u'<!--NOTA:INICIO-->' in e[2])
    sin_nota = len(EDICIONES) - con_nota

    cabecera = nota(
        u'este documento se public\u00f3 con %d cambios sobre el entregado. '
        u'%d llevan su propia nota donde ocurren; los otros %d son '
        u'correcciones y reescrituras de texto, y se enumeran aqu\u00ed para '
        u'que ninguna quede silenciosa. <strong>Ninguna cifra de llamadas del '
        u'archivo se modific\u00f3</strong>; lo que se corrigi\u00f3 son '
        u'cuentas hechas sobre ellas. '
        u'<strong>(a)</strong> El \u00abpromedio del periodo cerrado\u00bb del '
        u'\u00a72 dec\u00eda 17.0%% y mide 16.9%% por las dos lecturas '
        u'posibles (ponderado 16.91%%, promedio simple de las diez tasas '
        u'16.86%%), que '
        u'adem\u00e1s es lo que ya dice el KPI de la portada. '
        u'<strong>(b)</strong> El promedio jul\u2013oct de H7 dec\u00eda '
        u'1,049/mes y los cuatro meses (1,213 + 1,094 + 1,091 + 961) dan '
        u'1,090. <strong>(c)</strong> El rango de minutos entrantes de H10 '
        u'dec\u00eda \u00ab\u22482,400\u20133,000\u00bb y el periodo cerrado '
        u'mide 2,208 (octubre) a 3,007 (marzo); se publica exacto, para que se '
        u'pueda recalcular contra la tabla mensual. '
        u'<strong>(d)</strong> El \u00a73 llamaba a la semana del 23 de marzo '
        u'\u00abla de mayor volumen del a\u00f1o\u00bb: la de mayor volumen es '
        u'la del 16 de febrero (352 contra 335). Lo que esa semana s\u00ed es '
        u'\u2014y es lo que el p\u00e1rrafo quer\u00eda decir\u2014 es la de '
        u'm\u00e1s perdidas del a\u00f1o: 82, el m\u00e1ximo de las 49. '
        u'<strong>(e)</strong> El \u00a74 dec\u00eda que la p\u00e9rdida sube '
        u'\u00abde martes a s\u00e1bado (13.6%% \u2192 20.3%%)\u00bb y el '
        u'13.6%% es mi\u00e9rcoles; martes mide 15.5%% y est\u00e1 por '
        u'encima, as\u00ed '
        u'que la serie sube de mi\u00e9rcoles a s\u00e1bado. Importa porque el '
        u'r\u00f3tulo pintaba al martes como el d\u00eda bueno cuando es el '
        u'tercero peor entre semana. <strong>(f)</strong> El \u00a71 '
        u'enumeraba los n\u00fameros sin atenci\u00f3n mezclando dos '
        u'convenciones \u2014\u00ab89/89 perdidas\u00bb y \u00ab14 de '
        u'87\u00bb\u2014; ahora dice de qu\u00e9. <strong>(g)</strong> El '
        u'bullet de Fortalezas llevaba el mismo 2.9%% de los asistentes que '
        u'corrige la nota del hallazgo H9. <strong>(h)</strong> El bullet de '
        u'Debilidades afirmaba \u00ab1 de 6 m\u00f3dulos activos\u00bb, que el '
        u'propio documento contradice dos p\u00e1rrafos antes, y presentaba la '
        u'ca\u00edda del chat sin decir que la cuenta de Chatwoot que carga el '
        u'volumen no se pudo leer: se reescribi\u00f3 con la medici\u00f3n. '
        u'<strong>(i)</strong> El plan de acci\u00f3n abr\u00eda la sesi\u00f3n '
        u'reconociendo \u00ablas 2 fallas\u00bb y no inclu\u00eda el ticket de '
        u'queja de prioridad alta que estuvo abierto 36 d\u00edas.'
        % (len(EDICIONES), con_nota, sin_nota))

    todas = EDICIONES + [(u'cabecera \u00b7 el registro de los cambios',
                          ANCLA_CABECERA, cabecera + ANCLA_CABECERA, 1)]

    for etq, viejo, nuevo, veces in todas:
        hay = t.count(viejo)
        if hay != veces:
            print(u'  *** NO SE APLICA: %s \u2014 el patron aparece %d '
                  u'vez/veces y se esperaban %d. No se escribe NADA.'
                  % (etq, hay, veces))
            raise SystemExit(1)
        t = t.replace(viejo, nuevo, veces)
        print(u'  ok  %s' % etq)

    t = t.replace(u'</body>', u'<!--PUBLICADO:SAC:2026-11-30--></body>', 1)

    io.open(DESTINO, 'w', encoding='utf-8', newline='').write(t)
    print(u'\n  publicado: %s' % DESTINO)
    print(u'  %s -> %s caracteres \u00b7 %d notas visibles \u00b7 %d ediciones'
          % (format(len(original), ','), format(len(t), ','),
             len(re.findall(r'<!--NOTA:INICIO-->', t)), len(todas)))


if __name__ == '__main__':
    main()
