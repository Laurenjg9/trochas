"""Genera el sitio estático en ./sitio."""
import hashlib
import json
import shutil

from jinja2 import Environment, FileSystemLoader

from .datos import RAIZ, VIAJES, a_json, todos

SITIO = RAIZ / "sitio"
AQUI = RAIZ / "guia"
URL = "https://laurenjg9.github.io/trochas/"  # WhatsApp necesita la dirección completa de la carátula
VISTAS = {"itinerario": "Itinerario", "lugares": "Lugares", "presupuesto": "Presupuesto", "antes": "Antes de salir"}
RUTAS = {vista: "" if vista == "itinerario" else f"{vista}/" for vista in VISTAS}


def huella(contenido):
    return hashlib.sha256(contenido).hexdigest()[:8]


def copiar_caratula(portada, destino):
    """Copia el PNG de la portada y devuelve su dirección con versión."""
    imagen = (AQUI / "plantillas" / "portadas" / portada).with_suffix(".png")
    if not imagen.exists():
        raise SystemExit(f"Falta {imagen.name}. Corre: python -m guia caratulas")
    shutil.copy(imagen, SITIO / destino)
    return f"{destino}?v={huella(imagen.read_bytes())}"


def van(presupuesto):
    gente, perros = presupuesto["adultos"] + presupuesto["ninos"], presupuesto["perros"]
    texto = f"{gente} persona{'' if gente == 1 else 's'}"
    return texto + (f" y {perros} perro{'' if perros == 1 else 's'}" if perros else "")


def construir():
    if SITIO.exists():
        shutil.rmtree(SITIO)
    # Los archivos van en una carpeta con su versión. Así nunca se mezclan los de dos publicaciones.
    estaticos = [x for x in sorted((AQUI / "estatico").rglob("*")) if x.is_file()]
    version = huella(b"".join(x.read_bytes() for x in estaticos))
    propios = f"estatico/{version}/"
    shutil.copytree(AQUI / "estatico", SITIO / propios)
    shutil.move(SITIO / propios / "sw.js", SITIO / "sw.js")
    entorno = Environment(loader=FileSystemLoader(AQUI / "plantillas"), autoescape=True)
    entorno.globals |= {"url": URL, "vistas": VISTAS, "rutas": RUTAS}
    archivos = [propios + x.relative_to(AQUI / "estatico").as_posix() for x in estaticos if x.suffix in (".js", ".css", ".svg") and x.name != "sw.js"]

    viajes = todos()
    for viaje in viajes:
        distancias = json.loads((VIAJES / viaje["slug"] / "distancias.json").read_text(encoding="utf-8"))
        faltan = {x["id"] for x in viaje["lugares"] if x["punto"]} - set(distancias["matriz"])
        if faltan:
            raise SystemExit(f"Faltan distancias de {', '.join(sorted(faltan))}. Corre: python -m guia distancias")
        datos = json.dumps(viaje | distancias, ensure_ascii=False, default=a_json, separators=(",", ":")).replace("<", "\\u003c")
        (SITIO / viaje["slug"]).mkdir()
        viaje["caratula"] = copiar_caratula(viaje["portada"], f"{viaje['slug']}/caratula.png")
        viaje["van"] = van(viaje["presupuesto"])
        for vista, ruta in RUTAS.items():
            carpeta = SITIO / viaje["slug"] / ruta
            carpeta.mkdir(exist_ok=True)
            raiz = "../../" if ruta else "../"
            html = entorno.get_template(f"vistas/{vista}.html").render(
                viaje=viaje, datos=datos, vista=vista, raiz=raiz, casa="../" if ruta else "./", estatico=raiz + propios)
            (carpeta / "index.html").write_text(html, encoding="utf-8")
            archivos.append(f"{viaje['slug']}/{ruta}")
    inicio = entorno.get_template("inicio.html").render(viajes=viajes, estatico=propios, caratula=copiar_caratula("trochas.svg", "caratula.png"))
    (SITIO / "index.html").write_text(inicio, encoding="utf-8")
    # Lista que usa comun.js para guardar la guía y abrirla sin señal
    (SITIO / "archivos.json").write_text(json.dumps(["", *archivos]), encoding="utf-8")
    print(f"{len(viajes)} viaje(s) en {SITIO}")
