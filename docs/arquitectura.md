# Arquitectura

## Cómo funciona

```mermaid
flowchart LR
  A[viaje.yaml<br>datos del viaje] --> C[Python<br>valida y genera]
  B[distancias.json<br>tiempos y rutas] --> C
  D[plantillas y archivos estáticos] --> C
  C --> E[sitio/<br>HTML, CSS y JS]
  E --> F[GitHub Pages]
  F --> G[Navegador<br>calcula horas y costos]
```

Python solo trabaja al construir el sitio. Las horas, los avisos y el presupuesto los calcula JavaScript en el navegador, y por eso cada persona puede cambiar el plan sin un servidor.

## Lenguajes y herramientas

| Herramienta | Versión | Para qué |
|---|---|---|
| Python | 3.13 | Leer los datos, validarlos y generar el sitio |
| Jinja2 | 3 | Plantillas HTML |
| PyYAML | 6 | Leer `viaje.yaml` |
| JavaScript, módulos ES | Sin compilar | Itinerario, presupuesto, mapa y enlaces |
| CSS | Sin compilar | Estilos, con modo claro y oscuro |
| Leaflet | 1.9.4 | Mapa. Va incluido en `vendor/` |
| SortableJS | 1.15.6 | Arrastrar paradas. Va incluido en `vendor/` |
| Node | 22 | Solo para probar `motor.js` |
| GitHub Actions y Pages | | Probar y publicar |

Servicios externos, todos gratuitos y sin clave:

| Servicio | Cuándo se usa | Si falla |
|---|---|---|
| OpenStreetMap | Fondo del mapa, al abrir la página | El mapa queda sin fondo, lo demás funciona |
| OSRM | Solo al correr `python -m guia distancias` | No se pueden recalcular tiempos, el sitio sigue igual |
| Google Fonts | Al abrir la página | Se ven las letras del sistema |

## Carpetas

```text
.github/workflows/publicar.yml   Prueba y publica en cada cambio a main
docs/                            Esta documentación
guia/                            El programa que genera el sitio
  __main__.py                    Órdenes: construir, servir, distancias
  datos.py                       Lee y valida viaje.yaml
  distancias.py                  Pide tiempos y rutas a OSRM
  construir.py                   Une datos y plantillas en sitio/
  plantillas/                    HTML con Jinja2
    inicio.html                  Lista de viajes
    viaje.html                   Página de un viaje
    portadas/                    Una ilustración SVG por viaje
  estatico/                      Lo que se copia tal cual al sitio
    motor.js                     Cálculos, sin tocar la página
    guia.js                      Pinta la página y atiende los botones
    guia.css                     Estilos
    sw.js                        Permite abrir la guía sin señal
    vendor/                      Leaflet y SortableJS con sus licencias
tests/                           Pruebas de Python y de JavaScript
viajes/                          Una carpeta por viaje
  villa-de-leyva-2027/
    viaje.yaml                   Todo lo editable del viaje
    distancias.json              Generado, no editar a mano
sitio/                           Resultado, no se sube a git
```

El nombre de la carpeta del viaje es su dirección: `viajes/villa-de-leyva-2027` se publica en `/villa-de-leyva-2027/`.

## El motor de cálculo

`guia/estatico/motor.js` no toca la página, así se puede probar con Node. Sus funciones principales:

| Función | Qué hace |
|---|---|
| `estadoDePlan` | Arma el estado inicial con los valores de `viaje.yaml` |
| `calcularDia` | Convierte las paradas de un día en horas, traslados y avisos |
| `presupuesto` | Suma hospedaje, comida, gasolina, peajes, entradas e imprevistos |
| `codificar` y `decodificar` | Pasan el plan a un enlace y lo leen de vuelta |
| `limpiar` | Revisa todo lo que llega de un enlace o del navegador |

## Dónde se guarda lo que cambia cada persona

| Clave de `localStorage` | Contenido |
|---|---|
| `viaje:<carpeta>` | Plan, grupo, precios, autor, dirección y dígito de placa |
| `viaje:<carpeta>:listas` | Casillas marcadas en Antes de salir |

El enlace compartido lleva el plan después de `#p=`. Esa parte de la dirección no se envía a ningún servidor. El dígito de la placa no se incluye.

El formato del enlace tiene un número de versión. Si cambias lo que guarda, sube ese número en `codificar` y conserva la lectura de las versiones anteriores en `decodificar`, porque hay enlaces ya enviados.
