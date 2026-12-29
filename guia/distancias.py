"""Tiempos entre lugares, calculados una vez con OSRM (OpenStreetMap)."""
import json
import math
import urllib.request

from .datos import VIAJES, todos

OSRM = "https://router.project-osrm.org"
CAMINABLE_KM = 1.2
RADIO_CENTRO_KM = 1.5  # fuera del pueblo se va en carro aunque esté cerca
TRAFICO_LARGO = 1.25   # vía nacional en puente festivo, con parada corta
TRAFICO_LOCAL = 1.15


def pedir(url):
    solicitud = urllib.request.Request(url, headers={"User-Agent": "guia-viajes/1.0"})
    with urllib.request.urlopen(solicitud, timeout=30) as respuesta:
        return json.load(respuesta)


def linea_recta(a, b):
    lat1, lon1, lat2, lon2 = map(math.radians, (*a, *b))
    h = math.sin((lat2 - lat1) / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))


def coords(puntos):
    return ";".join(f"{lon},{lat}" for lat, lon in puntos)


def tramo(a, b, segundos, metros, centro):
    """Devuelve [minutos, km, a_pie]."""
    recta = linea_recta(a, b)
    if recta < CAMINABLE_KM and max(linea_recta(a, centro), linea_recta(b, centro)) < RADIO_CENTRO_KM:
        km = recta * 1.3
        return [max(2, round(km / 4.5 * 60)), round(km, 1), 1]
    km = metros / 1000
    minutos = segundos / 60 * (TRAFICO_LARGO if km > 60 else TRAFICO_LOCAL) + (0 if km > 60 else 3)
    return [round(minutos), round(km, 1), 0]


def trazo(puntos):
    ruta = pedir(f"{OSRM}/route/v1/driving/{coords(puntos)}?overview=simplified&geometries=geojson")
    return [[round(lat, 4), round(lon, 4)] for lon, lat in ruta["routes"][0]["geometry"]["coordinates"]]


def calcular(viaje):
    nodos = {"hospedaje": viaje["hospedaje"]["punto"]}
    nodos |= {x["id"]: x["punto"] for x in viaje["lugares"] if x["punto"]}
    nodos |= {"escala": viaje["ruta"]["escala"]["punto"], "bogota": viaje["ruta"]["bogota"]["punto"]}
    nombres = list(nodos)
    tabla = pedir(f"{OSRM}/table/v1/driving/{coords(nodos.values())}?annotations=duration,distance")
    matriz = {
        a: {
            b: tramo(nodos[a], nodos[b], tabla["durations"][i][j], tabla["distances"][i][j], viaje["centro"])
            for j, b in enumerate(nombres) if a != b
        }
        for i, a in enumerate(nombres)
    }
    # Entre la escala y Boyacá siempre se pasa por Bogotá, igual que los peajes
    for n in nombres:
        if n in ("escala", "bogota"):
            continue
        for a, b in (("escala", n), (n, "escala")):
            uno, dos = matriz[a]["bogota"], matriz["bogota"][b]
            matriz[a][b] = [uno[0] + dos[0], round(uno[1] + dos[1], 1), 0]
    escala, bogota = viaje["ruta"]["escala"]["punto"], viaje["ruta"]["bogota"]["punto"]
    trazos = {k: trazo([o["punto"], escala]) for k, o in viaje["origenes"].items()}
    trazos["principal"] = trazo([escala, bogota, nodos["puente-boyaca"], nodos["hospedaje"]]
                                if "puente-boyaca" in nodos else [escala, bogota, nodos["hospedaje"]])
    return {"matriz": matriz, "trazos": trazos}


def actualizar():
    for viaje in todos():
        destino = VIAJES / viaje["slug"] / "distancias.json"
        destino.write_text(json.dumps(calcular(viaje), separators=(",", ":")), encoding="utf-8")
        print("Actualizado", destino)
