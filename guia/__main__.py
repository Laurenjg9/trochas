"""Uso:
  python -m guia construir     genera el sitio en ./sitio
  python -m guia servir        construye y abre un servidor local
  python -m guia distancias    recalcula tiempos y rutas (necesita internet)
"""
import functools
import http.server
import sys

from .construir import SITIO, construir
from .distancias import actualizar


def servir(puerto=8123):
    construir()
    manejador = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(SITIO))
    print(f"Guía en http://localhost:{puerto}")
    http.server.ThreadingHTTPServer(("127.0.0.1", puerto), manejador).serve_forever()


ordenes = {"construir": construir, "servir": servir, "distancias": actualizar}
orden = sys.argv[1] if len(sys.argv) > 1 else "construir"
if orden not in ordenes:
    sys.exit(__doc__)
ordenes[orden]()
