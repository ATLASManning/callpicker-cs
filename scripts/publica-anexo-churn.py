# -*- coding: utf-8 -*-
u"""PUBLICA EL HTML DE UN CORTE DE CHURN EN `public/docs/`, Y LO REVISA.

   El correo semanal llega ahora tambien en HTML. Publicarlo tal cual tiene dos
   riesgos, y los dos se comprueban aqui:

   1. `public/` se sirve sin pasar por el componente, asi que un documento con
      nombres e importes de cliente SOLO puede ir a `/docs/` o `/auditorias/`,
      que es lo unico que el middleware cubre (`esDocumento`, middleware.ts:46)
      y lo unico excluido del precache del PWA (next.config.js `publicExcludes`).
      [[pwa-documentos-cliente]]
   2. El HTML de la semana 31 traia una liga al tablero de Zoho con DOS CEROS
      DE MENOS: `2454430007094051` contesta 404. Publicar un documento con una
      liga muerta es publicar un dato falso. Se corrige Y SE DECLARA en el
      propio documento — corregir en silencio es otro error.
      [[feedback-auditorias-verificar]]

   El original NO se toca: se lee de donde este y se escribe la copia.

   USO
       python scripts/publica-anexo-churn.py <origen.html> <destino.html> [--simulacro]
"""
import io
import os
import re
import sys
import urllib.request
import urllib.error

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8',
                              line_buffering=True)
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DESTINO_DIR = os.path.join(RAIZ, 'public', 'docs')

# Ligas que ya se midieron en esta sesion. No se re-piden a la red salvo que
# aparezca una nueva.
SUSTITUCIONES = [
    (u'https://marketingplus.zoho.com/reports/open-view/2454430007094051',
     u'https://marketingplus.zoho.com/reports/open-view/245443000007094051',
     u'el enlace al tablero de Zoho venía con dos ceros de menos y contestaba '
     u'404'),
]

# OJO: este texto LO LEE una persona dentro del documento publicado. Va con
# acentos — la primera versión los perdió y se publicó «venia… contestaba…
# corrigio… envio». [[feedback-emails-calidad]]
AVISO = (
    u'<p class="note" style="border-left:3px solid #d64545;padding-left:10px;'
    u'margin-top:14px">'
    u'<b>Nota de Customer Success al publicar este documento:</b> %s. '
    u'Se corrigió el enlace; el resto del documento es el que envió el equipo '
    u'Data, sin cambios.</p>'
)


def mide(url):
    u"""Devuelve el codigo HTTP, o 0 si no se pudo preguntar.

       CON GET, NO CON HEAD. Zoho contesta 400 a un HEAD de las dos ligas —la
       buena y la rota por igual—, asi que medir con HEAD daba el MISMO codigo
       para las dos y no distinguia nada. El guardia lo caza porque exige que
       la de reemplazo responda bien, no porque compare las dos.
    """
    try:
        return urllib.request.urlopen(url, timeout=25).getcode()
    except urllib.error.HTTPError as e:
        return e.code
    except Exception:
        return 0


def main():
    if len(sys.argv) < 3:
        print(u'  uso: python scripts/publica-anexo-churn.py '
              u'<origen.html> <destino.html> [--simulacro]')
        sys.exit(2)
    origen = sys.argv[1]
    destino = os.path.join(DESTINO_DIR, os.path.basename(sys.argv[2]))
    simulacro = '--simulacro' in sys.argv

    if not os.path.exists(origen):
        print(u'  *** no existe el origen: %s' % origen)
        sys.exit(2)
    html = io.open(origen, encoding='utf-8').read()
    print(u'\n  ORIGEN  %s (%d caracteres)' % (origen, len(html)))

    # ── 1. CORREGIR LAS LIGAS MEDIDAS ──────────────────────────────────────
    notas = []
    for malo, bueno, porque in SUSTITUCIONES:
        if malo in html:
            c_malo, c_bueno = mide(malo), mide(bueno)
            print(u'  medido: la del documento -> HTTP %s · la corregida -> HTTP %s'
                  % (c_malo, c_bueno))
            if c_bueno >= 400 or c_bueno == 0:
                print(u'  *** la liga de reemplazo NO responde bien. No escribo nada.')
                sys.exit(1)
            html = html.replace(malo, bueno)
            notas.append(porque)
            print(u'  corregida: %s' % porque)

    # ── 2. LAS DEMAS LIGAS EXTERNAS SE MIDEN, NO SE SUPONEN ────────────────
    externas = sorted(set(re.findall(r'href="(https?://[^"]+)"', html)))
    for u in externas:
        print(u'  liga externa: HTTP %-3s  %s' % (mide(u), u))

    # ── 3. DECLARAR LA CORRECCION DENTRO DEL DOCUMENTO ─────────────────────
    if notas:
        marca = AVISO % (u'; '.join(notas))
        if marca not in html:
            html = html.replace(u'<footer>', marca + u'\n<footer>', 1)
            print(u'  aviso de correccion insertado sobre el pie del documento')

    if simulacro:
        print(u'\n  (simulacro: no se escribio nada)\n')
        return
    if not os.path.isdir(DESTINO_DIR):
        os.makedirs(DESTINO_DIR)
    io.open(destino, 'w', encoding='utf-8', newline='').write(html)
    print(u'\n  escrito en %s' % destino)
    print(u'  se sirve en /docs/%s, detras del middleware.\n'
          % os.path.basename(destino))


if __name__ == '__main__':
    main()
