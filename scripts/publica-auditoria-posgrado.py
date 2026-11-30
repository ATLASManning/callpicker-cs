# -*- coding: utf-8 -*-
u"""Publica el reporte de CENTRO DE ESTUDIOS DE POSGRADO (F63, CID 176567)
   con lo que el conciliador encontro y con lo que nuestras fuentes saben y
   el documento no.

   Cada sustitucion se ASERTA a aparecer EXACTAMENTE UNA VEZ. Si una no caza,
   no se escribe nada. [[auditoria-modulo]]

   Lo que se anade no es cosmetico: el documento cierra su apartado de calidad
   del dato con «VACIO: confirmar MRR real antes de la sesion», y ese vacio YA
   SE PUEDE LLENAR — el GRC trae la cuenta en «Churn confirmado» con MRR final
   $0. Dejarlo como vacio cuando la respuesta existe es un hueco que alguien
   rellena con lo que supone. [[feedback-contexto-ia-sin-huecos]]

   USO
   ---
       python -I scripts/publica-auditoria-posgrado.py
"""
import io
import json
import os
import re
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8',
                              line_buffering=True)

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORIGEN = r'D:\Archivos\Centro_Estudios_Posgrado_Auditoria_Llamadas.2026-11-30.html'
DESTINO = os.path.join(RAIZ, 'public', 'auditorias',
                       'Auditoria-Centro-Estudios-Posgrado-2026.html')


def nota(texto):
    # Sin formateo `%`: el propio estilo lleva un \u00ab7%\u00bb literal y el formateo
    # lo tomaba por marcador. Concatenar no tiene ese filo.
    return (u'<!--NOTA:INICIO--><p class="note" style="border-left:3px solid '
            u'#d97706;background:color-mix(in srgb,#d97706 7%,transparent);'
            u'padding:10px 12px"><strong>Nota de conciliaci\u00f3n (SAC, '
            u'30 nov 2026):</strong> ' + texto + u'</p><!--NOTA:FIN-->')


def main():
    if not os.path.exists(ORIGEN):
        raise SystemExit(u'no esta el entregado: %s' % ORIGEN)
    t = io.open(ORIGEN, encoding='utf-8').read()
    original = t

    # El estado comercial se LEE del GRC, no se teclea: si el proximo corte lo
    # cambia, esta nota cambia con el. [[feedback-fuente-unica-cuentas]]
    grc = json.load(io.open(os.path.join(RAIZ, 'data', 'grc-zoho.json'),
                            encoding='utf-8'))
    f = next((r for r in grc['filas'] if str(r.get('cid')) == '176567'), None)
    if f is None:
        raise SystemExit(u'el CID 176567 no esta en el corte del GRC: la nota '
                         u'de facturacion no se puede escribir medida.')
    corte = (grc.get('meta') or {}).get('origen', u'?')

    EDICIONES = [
        (u'el reparto de entrantes que no cubre las 99',
         u'<p class="note">Las entrantes solo se reparten a dos personas:',
         nota(u'este p\u00e1rrafo dice \u00absolo\u00bb y su reparto no cubre '
              u'el total: 51 + 45 = 96 llamadas atendidas contra las 99 del '
              u'archivo. Quedan 3 sin due\u00f1o. Son pocas y no mueven '
              u'ninguna conclusi\u00f3n, pero \u00absolo dos personas\u00bb es '
              u'una afirmaci\u00f3n de cobertura completa: o hubo una tercera '
              u'extensi\u00f3n atendiendo, o 3 llamadas entraron fuera del '
              u'relevo que se describe. No se reparten entre los dos nombres.')
         + u'<p class="note">Las entrantes solo se reparten a dos personas:',
         1),

        (u'la tabla de usuarios, con su hueco dicho',
         u'<h3 style="margin-top:26px">Usuarios que marcan (salientes)</h3>',
         u'<h3 style="margin-top:26px">Usuarios que marcan (salientes)</h3>'
         + nota(u'esta tabla suma 8,531 de las 8,533 llamadas salientes y 764 '
                u'de las 766 \u00absin DID\u00bb. El hueco es el MISMO en las '
                u'dos columnas, lo que dice que son 2 llamadas sin usuario Y '
                u'sin DID, no un error de captura. Se deja visible en lugar '
                u'de cuadrarla a mano.'), 1),

        (u'la facturacion: el vacio que YA se puede llenar',
         u'<li><b>Facturaci\u00f3n:</b> la ficha muestra $7,417/mes, Zoho '
         u'$12,898 en 2 subcuentas y \u00abFactura mensual $0\u00bb. '
         u'<span class="tag X">VAC\u00cdO: confirmar MRR real antes de la '
         u'sesi\u00f3n</span></li>',
         u'<li><b>Facturaci\u00f3n \u2014 resuelto el 30 nov 2026:</b> la '
         u'ficha muestra $7,417/mes y Zoho $12,898 en 2 subcuentas, pero la '
         u'fuente institucional es el Gross Revenue, y su corte vigente '
         u'(%s) trae esta cuenta as\u00ed: MRR inicial $%s, <strong>MRR final '
         u'$%s</strong>, movimiento <strong>\u00ab%s\u00bb</strong>, %d '
         u'facturas en %d meses. El \u00abFactura mensual $0\u00bb de la '
         u'ficha no era un dato faltante: era el dato. La verificaci\u00f3n '
         u'de cartera dice \u00ab%s\u00bb, as\u00ed que la cuenta <strong>no '
         u'est\u00e1 dada de baja</strong> y este reporte no la da \u2014pero '
         u'cualquier propuesta de \u00abplan ajustado sin bajar MRR\u00bb '
         u'tiene que partir de ah\u00ed, no de $7,417. '
         u'<span class="tag V">VERIFICADO contra el GRC</span></li>'
         % (corte, format(f.get('mrrIni') or 0, ',.0f'),
            format(f.get('mrrFin') or 0, ',.0f'), f.get('movimiento'),
            f.get('facturas') or 0, f.get('meses') or 0,
            f.get('verificacion')), 1),

        (u'las alertas abiertas, que el reporte no nombra',
         u'<li><b>Fuentes con dato:</b>',
         u'<li><b>Alertas abiertas que este reporte no nombra:</b> la cuenta '
         u'tiene <strong>5 alertas abiertas desde el 6 de octubre de 2026</strong> '
         u'(medido el 30 nov): \u00abnunca contactada\u00bb (cr\u00edtica, cero '
         u'contactos por un canal real), \u00absin radar\u00bb (0 de 12 '
         u'preguntas), \u00absin contactos\u00bb, \u00absin datos '
         u'auditables\u00bb (la ficha no tiene giro ni servicio contratado) y '
         u'\u00abuso bajo\u00bb (nunca pas\u00f3 del 6% de su plan en 5 '
         u'meses). Varias dicen lo mismo que este reporte descubre por su '
         u'cuenta: conviene saber que llevan casi dos meses escritas, para no '
         u'present\u00e1rselas al cliente como un hallazgo de esta semana. '
         u'<span class="tag V">VERIFICADO</span></li>\n'
         u'  <li><b>Fuentes con dato:</b>', 1),
    ]

    con_nota = sum(1 for e in EDICIONES if u'<!--NOTA:INICIO-->' in e[2])
    cabecera = nota(
        u'este documento se public\u00f3 con %d a\u00f1adidos sobre el '
        u'entregado y <strong>sin cambiar una sola cifra de llamadas</strong>: '
        u'%d notas donde una tabla no cierra, y %d apartados nuevos en '
        u'\u00abCalidad del dato\u00bb \u2014el estado de facturaci\u00f3n '
        u'seg\u00fan el Gross Revenue, que el entregado dejaba como vac\u00edo, '
        u'y las 5 alertas que la cuenta tiene abiertas desde octubre\u2014. '
        u'Todas las cifras del reporte se reconstruyeron de su propia rejilla '
        u'antes de publicarlo.' % (len(EDICIONES), con_nota,
                                   len(EDICIONES) - con_nota))
    ANCLA = u'<section class="band" id="hallazgos"><div class="wrap">'

    todas = EDICIONES + [(u'cabecera \u00b7 el registro de los cambios',
                          ANCLA, ANCLA + cabecera, 1)]

    for etq, viejo, nuevo, veces in todas:
        hay = t.count(viejo)
        if hay != veces:
            print(u'  *** NO SE APLICA: %s \u2014 el patron aparece %d '
                  u'vez/veces y se esperaba(n) %d. No se escribe NADA.'
                  % (etq, hay, veces))
            raise SystemExit(1)
        t = t.replace(viejo, nuevo, veces)
        print(u'  ok  %s' % etq)

    t = t.replace(u'</body>', u'<!--PUBLICADO:SAC:2026-11-30--></body>', 1)
    io.open(DESTINO, 'w', encoding='utf-8', newline='').write(t)
    print(u'\n  publicado: %s' % DESTINO)
    print(u'  %s -> %s caracteres · %d notas visibles · %d ediciones'
          % (format(len(original), ','), format(len(t), ','),
             len(re.findall(r'<!--NOTA:INICIO-->', t)), len(todas)))


if __name__ == '__main__':
    main()
