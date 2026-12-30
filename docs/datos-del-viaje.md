# Datos del viaje

Todo lo editable está en `viajes/<carpeta>/viaje.yaml`. Los precios van en pesos, sin puntos.

Cuidado con dos cosas de YAML: los textos que llevan ` #` o `: ` van entre comillas, y la sangría es siempre con espacios.

## Partes del archivo

| Clave | Contenido |
|---|---|
| `titulo`, `subtitulo`, `resumen`, `fechas_texto`, `frase_portada` | Textos de la portada y de la vista previa del enlace. Si cambias el título o las fechas, corre `python -m guia caratulas` |
| `inicio` | Fecha y hora de salida, para la cuenta regresiva y el estado del viaje |
| `portada` | Archivo SVG en `guia/plantillas/portadas` |
| `centro` | Punto del pueblo. Cerca de él los trayectos cortos son a pie |
| `dias` | Un elemento por día. Al pasar el último, el viaje queda como terminado |
| `origenes` | Ciudades de salida, con km, horas y peajes hasta la escala |
| `ruta` | Ciudad de la escala, Bogotá y peajes del camino |
| `hospedaje` | Nombre, zona, punto aproximado y hora de entrada |
| `presupuesto` | Valores iniciales del grupo y de los costos |
| `lugares` | Sitios para visitar |
| `comodines` | Paradas sin lugar fijo, como almuerzo o descanso |
| `planes` | Itinerarios sugeridos |
| `avisos`, `pendientes`, `maleta` | Sección Antes de salir |
| `pico_placa` | Restricciones de Bogotá por día |

## Días

`tipo` define cómo se calcula el día:

| Tipo | Significado |
|---|---|
| `salida` | Del origen a la escala, sin paradas |
| `ida` | De la escala al hospedaje |
| `normal` | Empieza y termina en el hospedaje |
| `regreso` | Del hospedaje al origen |

`temporada: semana` usa `precio_semana` en los lugares que lo tengan. `festivo: true` usa el horario `fes`.

## Lugares

```yaml
- id: fosil                      # único, sin espacios, no lo cambies después
  nombre: Museo Comunitario El Fósil
  tipo: museo                    # museo, historia, naturaleza, aventura, arquitectura, arte o comida
  imperdible: true               # opcional
  punto: [5.63706, -73.55862]    # latitud, longitud. null si no se conoce
  zona: Vereda Monquirá
  minutos: 60                    # duración sugerida
  precio: [25000, 15000]         # adulto, niño. null si no se conoce
  horario: {todos: [["08:00", "18:00"]]}
  certeza: oficial               # oficial, tercero o confirmar
  descripcion: Qué es.
  consejo: Qué conviene saber.
  fuente: https://...
  perros: Solo afuera            # opcional
```

- **Horario:** los días son `lun mar mie jue vie sab dom fes` o `todos`. Un día que no aparece está cerrado. Sin `horario`, el sitio está siempre abierto. Si no se conoce, usa `horario_texto`.
- **Certeza:** marca `confirmar` cuando el dato sea dudoso. La página lo muestra.
- **Si agregas un lugar o cambias un punto**, corre `python -m guia distancias`. Un lugar nuevo sin distancias no deja construir el sitio, y un punto movido queda con los tiempos viejos.

## Planes

Cada parada es un `id` o `[id, minutos]` si la duración cambia. Las pruebas revisan que ningún plan sugerido llegue a un sitio cerrado y que todos incluyan los imperdibles.

```yaml
planes:
  - id: relajado
    nombre: Sin afán
    texto: Solo los imperdibles.
    dias:
      1: {hora: "07:00", paradas: [puente-boyaca, almuerzo, checkin, [descanso, 90]]}
```

## Presupuesto

- `cabanas.total` cubre todas las noches hasta `cabanas.incluye` personas.
- Cada persona de más suma `cabanas.adicional`, también por todas las noches.
- Cada perro suma `cabanas.perro_noche` por noche.
- `noche_ibague` y `comida` son por persona. Hoy son valores estimados.
- `imprevistos` es una fracción: `0.10` es 10 %.
