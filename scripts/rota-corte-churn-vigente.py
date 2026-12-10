# -*- coding: utf-8 -*-
u"""REAPUNTA LAS REFERENCIAS DEL CORTE VIGENTE DE CHURN, Y LAS CUENTA.

   El corte vigente lo leen DOS archivos: `app/churn/page.tsx` (cliente) y
   `lib/atlas-context.ts` (servidor). Si uno se queda apuntando al anterior, la
   pantalla y Atlas dicen cosas distintas del mismo mes — que es exactamente lo
   que `verifica-corte-churn.py` vino a cazar.

   Reemplazar a mano son siete sitios con el mismo nombre repetido, y el
   archivado deja el nombre viejo VIVO a proposito (es la const archivada mas su
   entrada en `allReportes`), asi que un «buscar y reemplazar todo» rompe el
   archivo. Por eso cada sustitucion es su propio patron, y al final se CUENTA:
   si el conteo no cuadra, no se escribe nada.

   [[churn-analisis-data]] [[feedback-verificar-antes-asegurar]]

   USO
       python scripts/rota-corte-churn-vigente.py S30_NOV_2026 S31_NOV_2026 --simulacro
       python scripts/rota-corte-churn-vigente.py S30_NOV_2026 S31_NOV_2026
"""
import io
import os
import re
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8',
                              line_buffering=True)
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main():
    if len(sys.argv) < 3:
        print(u'  uso: python scripts/rota-corte-churn-vigente.py '
              u'<SUFIJO_VIEJO> <SUFIJO_NUEVO> [--simulacro]')
        sys.exit(2)
    viejo = 'REPORTE_' + sys.argv[1]
    nuevo = 'REPORTE_' + sys.argv[2]
    simulacro = '--simulacro' in sys.argv

    # (ruta relativa, cuantas referencias al NUEVO debe haber al terminar)
    objetivo = [
        (os.path.join('app', 'churn', 'page.tsx'), 5),
        (os.path.join('lib', 'atlas-context.ts'),  2),
    ]

    # Cada patron es un SITIO distinto. Ninguno es un reemplazo global.
    reglas = [
        (u"import { %s } from './reporte-actual'",
         u"import { %s } from './reporte-actual'"),
        (u"import { %s } from '@/app/churn/reporte-actual'",
         u"import { %s } from '@/app/churn/reporte-actual'"),
        (u"useState<string>(%s.id)",       u"useState<string>(%s.id)"),
        (u"?? %s",                         u"?? %s"),
        (u"setSelectedId(%s.id)",          u"setSelectedId(%s.id)"),
        (u"const rep = %s",                u"const rep = %s"),
    ]

    escritos = []
    for rel, esperados in objetivo:
        ruta = os.path.join(RAIZ, rel)
        txt = io.open(ruta, encoding='utf-8').read()
        original = txt

        for pat_v, pat_n in reglas:
            txt = txt.replace(pat_v % viejo, pat_n % nuevo)

        # `REPORTES_INTEGRADOS` es el unico sitio donde el viejo SE QUEDA: el
        # corte archivado sigue en la lista y el nuevo se agrega detras, que es
        # de donde la pantalla deriva cual es el vigente (el ULTIMO del
        # arreglo). El ancla era `%s, ...userReportes]`, pero el 10 dic 2026 el
        # spread de los reportes capturados salio de ese arreglo a uno propio:
        # el patron dejo de casar y la rotacion se habria quedado sin agregar
        # el corte nuevo al selector. No paso callando porque el conteo de
        # abajo exige los 5 sitios -- un reemplazo que no encuentra su sitio
        # tiene que FALLAR, no seguir.
        txt = txt.replace(u'%s]' % viejo, u'%s, %s]' % (viejo, nuevo))

        n = len(re.findall(re.escape(nuevo), txt))
        marca = u'ok' if n == esperados else u'** NO CUADRA'
        print(u'  %-22s %s -> %d referencia(s) a %s, esperadas %d'
              % (os.path.basename(rel), marca, n, nuevo, esperados))
        if n != esperados:
            print(u'\n  *** no se escribio NADA. Revisa los patrones.')
            sys.exit(1)
        if txt != original:
            escritos.append((ruta, txt))

    print(u'\n  lo que QUEDA del corte anterior (debe ser solo la const '
          u'archivada y su entrada en el selector):')
    for ruta, txt in escritos:
        for linea in txt.splitlines():
            if viejo in linea:
                print(u'      %-18s %s'
                      % (os.path.basename(ruta), linea.strip()[:100]))

    if simulacro:
        print(u'\n  (simulacro: no se escribio nada)\n')
        return
    for ruta, txt in escritos:
        io.open(ruta, 'w', encoding='utf-8', newline='').write(txt)
    print(u'\n  escritos %d archivo(s)\n' % len(escritos))


if __name__ == '__main__':
    main()
