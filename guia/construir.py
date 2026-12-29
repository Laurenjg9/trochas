"""Genera el sitio estático en ./sitio."""
import hashlib
import json
import shutil

from jinja2 import Environment, FileSystemLoader

from .datos import RAIZ, VIAJES, a_json, todos

SITIO = RAIZ / "sitio"
AQUI = RAIZ / "guia"


def construir():
    if SITIO.exists():
        shutil.rmtree(SITIO)
    shutil.copytree(AQUI / "estatico", SITIO / "estatico")
    shutil.move(SITIO / "estatico" / "sw.js", SITIO / "sw.js")
    firma = hashlib.sha256()
    for archivo in sorted((AQUI / "estatico").rglob("*")):
        if archivo.is_file():
            firma.update(archivo.read_bytes())
    entorno = Environment(loader=FileSystemLoader(AQUI / "plantillas"), autoescape=True)
    entorno.globals["version"] = firma.hexdigest()[:8]

    viajes = todos()
    for viaje in viajes:
        distancias = json.loads((VIAJES / viaje["slug"] / "distancias.json").read_text(encoding="utf-8"))
        faltan = {x["id"] for x in viaje["lugares"] if x["punto"]} - set(distancias["matriz"])
        if faltan:
            raise SystemExit(f"Faltan distancias de {', '.join(sorted(faltan))}. Corre: python -m guia distancias")
        datos = json.dumps(viaje | distancias, ensure_ascii=False, default=a_json, separators=(",", ":"))
        carpeta = SITIO / viaje["slug"]
        carpeta.mkdir()
        html = entorno.get_template("viaje.html").render(viaje=viaje, datos=datos.replace("<", "\\u003c"))
        (carpeta / "index.html").write_text(html, encoding="utf-8")
    (SITIO / "index.html").write_text(entorno.get_template("inicio.html").render(viajes=viajes), encoding="utf-8")
    print(f"{len(viajes)} viaje(s) en {SITIO}")
