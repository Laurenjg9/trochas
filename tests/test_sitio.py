"""Revisa el sitio ya generado. Antes: python -m guia construir"""
import json
import re
import unittest
from pathlib import Path
from urllib.parse import urljoin, urlsplit

from guia.construir import RUTAS, SITIO, URL
from guia.datos import todos


def existe(ruta):
    destino = SITIO / ruta
    return (destino / "index.html").is_file() if ruta == "" or ruta.endswith("/") else destino.is_file()


class Sitio(unittest.TestCase):
    def setUp(self):
        self.paginas = {p.relative_to(SITIO).as_posix().removesuffix("index.html"): p.read_text(encoding="utf-8")
                        for p in SITIO.rglob("index.html")}

    def test_una_pagina_por_vista(self):
        esperadas = {""} | {f"{v['slug']}/{ruta}" for v in todos() for ruta in RUTAS.values()}
        self.assertEqual(set(self.paginas), esperadas)

    def test_los_enlaces_internos_existen(self):
        for pagina, html in self.paginas.items():
            for enlace in re.findall(r'(?:href|src)="([^"#]+)"', html):
                if not urlsplit(enlace).scheme:
                    ruta = urljoin(URL + pagina, enlace).removeprefix(URL)
                    self.assertTrue(existe(ruta), f"{pagina}: {enlace}")

    def test_cada_pagina_tiene_caratula(self):
        for pagina, html in self.paginas.items():
            imagen = re.search(r'property="og:image" content="([^"]+)"', html)[1]
            archivo = SITIO / urlsplit(imagen.removeprefix(URL)).path
            self.assertTrue(imagen.startswith(URL) and archivo.is_file(), pagina)
            self.assertLess(archivo.stat().st_size, 300_000, "WhatsApp puede ignorar imágenes pesadas")

    def test_la_lista_para_abrir_sin_senal_esta_completa(self):
        archivos = json.loads((SITIO / "archivos.json").read_text(encoding="utf-8"))
        self.assertEqual([x for x in archivos if not existe(x)], [])
        self.assertLessEqual(set(self.paginas), set(archivos))


if __name__ == "__main__":
    unittest.main()
