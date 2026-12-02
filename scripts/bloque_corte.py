# -*- coding: utf-8 -*-
u"""DELIMITA EL OBJETO DE UN CORTE DE CHURN. Una sola definicion, dos scripts.

   `mide-total-downgrades.py` y `mide-conteo-cancelados.py` necesitan leer un
   campo declarado (`downgradeTotalReal`, `canceladosCasosReal`) que puede ir
   ANTES o DESPUES del array que miden. Los dos lo buscaban en una ventana de
   400-600 caracteres hacia atras, asi que un corte que lo declara detras del
   array se media como «no declarado» — y el aviso del script afirmaba entonces
   lo contrario de la verdad.

   El primer arreglo fue peor que el bug: ampliar la ventana al «id mas cercano»
   hacia los dos lados hace que un bloque herede el campo declarado del bloque
   vecino. Se vio al medir — nueve cortes que no declaraban total pasaron a cero
   de golpe, que es lo que delata una fuga, no un arreglo.

   El limite de verdad es el OBJETO: desde `const REPORTE_x: ChurnReporte = {`
   hasta la linea que lo cierra con `}` en la columna cero. Eso es lo que mide
   esta funcion, y por eso vive en un solo sitio.
   [[feedback-verificar-antes-asegurar]] [[churn-analisis-data]]
"""
import re

RX_ABRE = re.compile(r'^(?:export )?const REPORTE_\w+: ChurnReporte = \{',
                     re.M)
RX_CIERRA = re.compile(r'^\}\s*$', re.M)


def bloque_del_corte(texto, pos):
    u"""El texto del objeto `ChurnReporte` que contiene la posicion `pos`.

       Si `pos` no cae dentro de ningun objeto —por ejemplo un array suelto en
       un archivo de pruebas— devuelve None, y quien llame debe tratarlo como
       «no medible», nunca como «no declarado».
    """
    abres = [m for m in RX_ABRE.finditer(texto) if m.start() <= pos]
    if not abres:
        return None
    ini = abres[-1].start()
    cierre = RX_CIERRA.search(texto, abres[-1].end())
    fin = cierre.end() if cierre else len(texto)
    if pos >= fin:
        return None
    return texto[ini:fin]
