"""Imágenes que muestran WhatsApp y las redes al pegar un enlace.

Dibuja plantillas/caratula.html con el navegador instalado y guarda un PNG
junto a cada portada SVG. Se corre a mano, no hace falta para publicar.
"""
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

from jinja2 import Environment, FileSystemLoader

from .datos import RAIZ, todos

PORTADAS = RAIZ / "guia" / "plantillas" / "portadas"
MEDIDA = "1200,630"


def navegador():
    for nombre in ("msedge", "google-chrome", "chromium", "chrome"):
        if ruta := shutil.which(nombre):
            return ruta
    for base in ("PROGRAMFILES(X86)", "PROGRAMFILES", "LOCALAPPDATA"):
        for resto in ("Microsoft/Edge/Application/msedge.exe", "Google/Chrome/Application/chrome.exe"):
            ruta = Path(os.environ.get(base, "/no-existe")) / resto
            if ruta.exists():
                return str(ruta)
    raise SystemExit("Necesito Edge, Chrome o Chromium para dibujar las carátulas.")


def dibujar():
    plantilla = Environment(loader=FileSystemLoader(RAIZ / "guia" / "plantillas"), autoescape=True).get_template("caratula.html")
    caras = [{"portada": "trochas.svg", "titulo": "Trochas", "texto": "Viajes planeados entre todos"}]
    caras += [{"portada": v["portada"], "titulo": v["titulo"], "texto": v["fechas_texto"], "marca": True} for v in todos()]
    programa = navegador()
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as carpeta:
        for cara in caras:
            pagina = Path(carpeta) / "caratula.html"
            pagina.write_text(plantilla.render(**cara), encoding="utf-8")
            destino = PORTADAS / Path(cara["portada"]).with_suffix(".png")
            subprocess.run([programa, "--headless=new", "--disable-gpu", "--hide-scrollbars", f"--window-size={MEDIDA}",
                            "--virtual-time-budget=5000", f"--user-data-dir={carpeta}/perfil",
                            f"--screenshot={destino}", pagina.as_uri()], check=True, timeout=50, capture_output=True)
            print("Dibujada", destino.name)
