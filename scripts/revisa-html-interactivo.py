# -*- coding: utf-8 -*-
u"""VERIFICADOR del seguimiento interactivo de un HTML autocontenido.

   Que la pantalla pinte no prueba que el guion corra. Este verificador revisa
   lo que SI se puede comprobar sin navegador, y FALLA en vez de concluir que
   todo esta bien:

     1. Cada `data-id` de tarea existe una sola vez y su checkbox tiene el
        mismo `id` que el `for` de su etiqueta (si no, el clic en el texto no
        marca nada y el bug es invisible).
     2. Cada `data-ev` corresponde a una tarea existente.
     3. Los `id` que el JS busca por `getElementById` existen en el HTML.
     4. El conteo de tareas que el HTML anuncia ("0 de N") es el real.
     5. El bloque <script> pasa `node --check`.

   Uso:  python scripts/revisa-html-interactivo.py <ruta.html>
"""
import io
import os
import re
import subprocess
import sys
import tempfile

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8',
                              line_buffering=True)
if len(sys.argv) < 2:
    print(u'Falta la ruta del HTML.')
    sys.exit(2)
RUTA = sys.argv[1]
H = io.open(RUTA, encoding='utf-8').read()
fallas, avisos = [], []

ids_tarea = re.findall(r'class="task" data-id="([^"]+)"', H)
print(u'Tareas con data-id: %d' % len(ids_tarea))
dup = set(x for x in ids_tarea if ids_tarea.count(x) > 1)
if dup:
    fallas.append(u'data-id repetido: %s' % u', '.join(sorted(dup)))

for tid in ids_tarea:
    bloque = re.search(
        r'class="task" data-id="%s".*?(?=<div class="task"|</div>\s*</div>\s*\n\s*<div class="wk"|<div class="ctrl")'
        % re.escape(tid), H, re.S)
    frag = bloque.group(0) if bloque else u''
    if ('id="%s"' % tid) not in frag:
        fallas.append(u'%s: el checkbox no tiene id="%s"' % (tid, tid))
    if ('for="%s"' % tid) not in frag:
        fallas.append(u'%s: la etiqueta no apunta con for="%s"' % (tid, tid))

ids_ev = re.findall(r'data-ev="([^"]+)"', H)
for e in ids_ev:
    if e not in ids_tarea:
        fallas.append(u'data-ev="%s" no corresponde a ninguna tarea' % e)
sin_ev = [t for t in ids_tarea if t not in ids_ev]
if sin_ev:
    avisos.append(u'tareas sin campo de evidencia: %s' % u', '.join(sin_ev))

script = re.search(r'<script>(.*?)</script>', H, re.S)
if not script:
    fallas.append(u'NO hay bloque <script>: el seguimiento no es interactivo.')
    js = u''
else:
    js = script.group(1)

for gid in sorted(set(re.findall(r"getElementById\('([^']+)'\)", js))):
    if ('id="%s"' % gid) not in H:
        fallas.append(u'el JS busca #%s y ese id no existe en el HTML' % gid)
    else:
        print(u'  #%-12s existe' % gid)

anuncio = re.search(r'>(\d+) de (\d+) tareas<', H)
if anuncio:
    n = int(anuncio.group(2))
    print(u'El HTML anuncia %s tareas; hay %d' % (n, len(ids_tarea)))
    if n != len(ids_tarea):
        fallas.append(u'el texto dice %d tareas y hay %d' % (n, len(ids_tarea)))
else:
    avisos.append(u'no se encontro el contador "N de M tareas"')

if js:
    tmp = os.path.join(tempfile.gettempdir(), 'revisa-html-interactivo.js')
    io.open(tmp, 'w', encoding='utf-8').write(js)
    try:
        r = subprocess.run(['node', '--check', tmp], capture_output=True)
        if r.returncode == 0:
            print(u'node --check: sintaxis correcta')
        else:
            fallas.append(u'node --check fallo: %s'
                          % r.stderr.decode('utf-8', 'replace').strip()[:400])
    except OSError as e:
        avisos.append(u'no se pudo correr node --check (%s). La sintaxis del '
                      u'JS NO quedo verificada.' % e)
    finally:
        try:
            os.remove(tmp)
        except OSError:
            pass

print(u'\n' + u'-' * 70)
for a in avisos:
    print(u'AVISO  %s' % a)
if fallas:
    for f in fallas:
        print(u'FALLA  %s' % f)
    print(u'\n%d FALLA(S). El seguimiento NO esta verificado.' % len(fallas))
    sys.exit(1)
print(u'Sin fallas en lo que este verificador SI mide.')
print(u'NO MEDIDO aqui: que el navegador ejecute el guion, que localStorage '
      u'persista y que las barras se muevan. Eso solo se prueba abriendolo.')
