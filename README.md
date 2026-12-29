# Trochas

https://laurenjg9.github.io/trochas/

Guías interactivas para planear viajes en familia y con amigos. Python genera un sitio estático y GitHub Actions lo publica en GitHub Pages.

## Usarla en el computador

```powershell
pip install -r requirements.txt
python -m guia servir
```

Abre http://localhost:8123.

## Cambiar algo del viaje

Todo está en `viajes/villa-de-leyva-2027/viaje.yaml`: lugares, precios, horarios, planes y listas. Al subir el cambio a `main`, la página se actualiza sola.

Si agregas un lugar o mueves un punto, recalcula los tiempos antes de subir:

```powershell
python -m guia distancias
```

## Agregar otro viaje

1. Copia la carpeta `viajes/villa-de-leyva-2027` con otro nombre y edita su `viaje.yaml`.
2. Pon una ilustración SVG en `guia/plantillas/portadas` y escribe su nombre en `portada`.
3. Corre `python -m guia distancias`.

El formato supone un viaje por carretera con una escala, pasando por Bogotá.

## Pruebas

```powershell
python -m guia construir
python -m unittest discover tests
node --test tests/motor.test.mjs
```

## Privacidad

El repositorio y la página son públicos. No escribas en los archivos la dirección exacta del hospedaje, placas ni datos personales. La dirección se escribe en el botón Compartir y viaja solo dentro del enlace.

Los mapas son de OpenStreetMap y los tiempos se calculan con OSRM.
