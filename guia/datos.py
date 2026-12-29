"""Lee y valida los archivos viaje.yaml."""
import datetime as dt
import re
from pathlib import Path

import yaml

RAIZ = Path(__file__).resolve().parent.parent
VIAJES = RAIZ / "viajes"
DIAS_SEMANA = {"lun", "mar", "mie", "jue", "vie", "sab", "dom", "fes", "todos"}
CERTEZAS = {"oficial", "tercero", "confirmar"}
HORA = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")


def errores(viaje):
    """Devuelve la lista de problemas del viaje. Vacía si todo está bien."""
    malos = []
    ids = [x["id"] for x in viaje["lugares"] + viaje["comodines"]]
    for repetido in {i for i in ids if ids.count(i) > 1}:
        malos.append(f"id repetido: {repetido}")
    for lugar in viaje["lugares"]:
        quien = lugar["id"]
        if lugar.get("certeza") not in CERTEZAS:
            malos.append(f"{quien}: certeza inválida")
        if lugar["precio"] is not None and len(lugar["precio"]) != 2:
            malos.append(f"{quien}: el precio es [adulto, niño]")
        if lugar["punto"] and not (-5 < lugar["punto"][0] < 14 and -80 < lugar["punto"][1] < -66):
            malos.append(f"{quien}: el punto cae fuera de Colombia")
        for dia, franjas in (lugar.get("horario") or {}).items():
            if dia not in DIAS_SEMANA:
                malos.append(f"{quien}: día desconocido {dia}")
            for abre, cierra in franjas:
                if not (HORA.match(abre) and HORA.match(cierra) and abre < cierra):
                    malos.append(f"{quien}: franja inválida {abre}-{cierra}")
    if viaje["presupuesto"]["origen"] not in viaje["origenes"]:
        malos.append("presupuesto: el origen no está en la lista de origenes")
    dias = {d["id"] for d in viaje["dias"]}
    for plan in viaje["planes"]:
        for dia, contenido in plan["dias"].items():
            if dia not in dias:
                malos.append(f"{plan['id']}: no existe el día {dia}")
            for parada in contenido["paradas"]:
                # Una parada es "id" o [id, minutos]
                parada = parada[0] if isinstance(parada, list) else parada
                if parada not in ids:
                    malos.append(f"{plan['id']}: no existe la parada {parada}")
    return malos


def leer(ruta):
    viaje = yaml.safe_load(ruta.read_text(encoding="utf-8"))
    if problemas := errores(viaje):
        raise SystemExit(f"{ruta}:\n  " + "\n  ".join(problemas))
    semana = ["lun", "mar", "mie", "jue", "vie", "sab", "dom"]
    for dia in viaje["dias"]:
        dia["semana"] = semana[dia["fecha"].weekday()]
    viaje["slug"] = ruta.parent.name
    return viaje


def todos():
    return [leer(ruta) for ruta in sorted(VIAJES.glob("*/viaje.yaml"))]


def a_json(valor):
    if isinstance(valor, dt.date):
        return valor.isoformat()
    raise TypeError(type(valor))
