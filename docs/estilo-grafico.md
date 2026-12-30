# Estilo gráfico

Cómo se ve y cómo habla Trochas, para que lo nuevo parezca parte de lo mismo. Los valores salen de `guia/estatico/guia.css`. Si cambias uno allá, cámbialo también aquí y en `imagenes/paleta.svg`.

![Carátula de Trochas](../guia/plantillas/portadas/trochas.png)

## La idea

Trochas parece un cartel de viaje ilustrado: montañas al atardecer, barro, mar y formas planas. La ilustración pone el ánimo y lo demás se mantiene sobrio, porque la gente consulta la guía de afán y desde el celular.

- **La ilustración va en las portadas.** Dentro de las páginas mandan los datos.
- **Un color fuerte por pantalla.** El rojo barro es para la acción principal.
- **Primero el celular.** Todo se diseña a 375 px de ancho y luego se acomoda al computador.

## Color

![Paleta](imagenes/paleta.svg)

### Variables

Cada una cambia sola entre modo claro y oscuro con `light-dark()`.

| Variable | Claro | Oscuro | Uso |
|---|---|---|---|
| `--bg` | `#ffffff` | `#0c1a1f` | Fondo de la página, campos y botones |
| `--ink` | `#12272e` | `#eaf3f2` | Texto |
| `--suave` | `#4c626a` | `#a9bec2` | Texto secundario y notas |
| `--linea` | `#d5dfe0` | `#2a4048` | Bordes y separadores |
| `--panel` | `#f2f7f6` | `#13262d` | Tarjetas y paradas |
| `--arena` | `#ffe6d3` | `#33201a` | Fondo de Lugares y de los avisos |
| `--barro` | `#b5371f` | `#ff9a7a` | Enlaces y alertas |
| `--boton` | `#b5371f` | `#b5371f` | Acción principal, siempre con texto blanco |
| `--mar` | `#0b4f5e` | `#0b4f5e` | Menú, Presupuesto y opción elegida |

`--ok` está declarada y hoy no se usa.

### Colores fijos

| Color | Uso |
|---|---|
| `#0f4c6b` | Azul de cielo: fondo de portadas y encabezado de las páginas internas |
| `#ffb48c` | Durazno: barras del presupuesto y recuadro de lo que falta |
| `#cfe8e8` | Texto secundario sobre `--mar` |
| `#ffc9a8` | Enlaces sobre `--mar` |
| `#ffd9a8` | La palabra Trochas sobre una portada |
| `#19a7a8` | Borde del elemento enfocado con el teclado |

### Un color por día

Cada día tiene el suyo en `viaje.yaml`, en `dias[].color`. Lo llevan su pestaña, los números de las paradas, la ruta del mapa y los botones de día en Lugares. Los de Villa de Leyva son:

| Día | Color |
|---|---|
| Jueves | `#3a3f7d` |
| Viernes | `#c2412d` |
| Sábado | `#a8590a` |
| Domingo | `#0b7285` |
| Lunes | `#2f6b3c` |

Para otro viaje, elige tonos que se distingan entre sí y se lean con texto blanco encima.

### Estado del viaje

| Estado | Color |
|---|---|
| Próximo | `--mar` |
| Trocheando | `#1f6b4a` |
| Terminado | `#5c7178` |

### Contraste

Todo texto debe tener un contraste mínimo de 4,5 a 1 con su fondo. Las combinaciones de texto y fondo liso de esta guía lo cumplen: la más baja está en 5,0, los enlaces sobre arena en modo claro. Revisa cualquier color nuevo en los dos modos.

**Texto sobre una ilustración:** lleva algo oscuro detrás, porque el blanco solo llega a 2,9 en la franja `#d9806a` del atardecer. En la portada del viaje, `.titulo::before` pone un velo azul noche que se apaga hacia abajo y, en computador, hacia la derecha. La frase de abajo tiene su propio fondo. Con eso todo queda en 4,5 o más, medido de 320 a 1920 px. Si cambias la portada o el velo, vuelve a medir.

El color nunca va solo. Las alertas llevan texto, los estados llevan nombre y los días llevan fecha.

## Letra

| Letra | Uso | Peso |
|---|---|---|
| [Caprasimo](https://fonts.google.com/specimen/Caprasimo) | Trochas, títulos de página y el valor por persona | 400 |
| [Figtree](https://fonts.google.com/specimen/Figtree) | Todo lo demás | 400, 600 y 700 |

Caprasimo solo va en tamaños grandes, de 24 px en adelante. No la uses en botones, párrafos ni tablas. Si no cargan, las reemplazan Georgia y la letra del sistema.

| Elemento | Tamaño |
|---|---|
| Título de la portada | 46 a 104 px, según la pantalla |
| Título de sección (`h2`) | 32 a 46 px |
| Subtítulo (`h3`) | 20 px |
| Introducción | 17 px |
| Texto | 16 px, interlineado de 1,55 |
| Notas y datos secundarios | 14 px |
| Mínimo | 13 px, salvo los números de las paradas, de 12 px |

Las horas y los precios en columna usan `font-variant-numeric: tabular-nums` para quedar alineados.

## Espacio y forma

- **Ancho máximo:** 1240 px. Los lados dejan 5 % de la pantalla, mínimo 16 px.
- **Entre secciones:** 36 a 72 px, con la clase `banda`.
- **Dentro de una tarjeta:** 12 a 24 px.
- **Zona para tocar:** 44 px de alto como mínimo en botones y campos.

| Elemento | Esquina |
|---|---|
| Botones y campos | 10 px |
| Paradas y mensajes | 12 px |
| Fichas, avisos y mapa | 14 px |
| Ventana de Compartir y formulario del presupuesto | 16 a 18 px |
| Tarjeta de un viaje | 20 px |
| Etiquetas | Redondas |

Las tarjetas se separan del fondo por color. No llevan sombra; solo la tienen los pines del mapa, para verse sobre cualquier fondo.

## Componentes

| Componente | Clase | Cuándo usarlo |
|---|---|---|
| Botón principal | `fuerte` | Una sola acción por zona, como Compartir |
| Botón normal | Ninguna | El resto de acciones. Lleva borde y fondo de página |
| Opción elegida | `aria-pressed`, `aria-selected` o `aria-current` | Filtros, planes, días y menú. El estilo sale del atributo |
| Etiqueta | `marca` | Imperdible. Con `duda` para Por confirmar y con `idea` para Idea extra |
| Estado | `estado` | En la tarjeta del viaje |
| Alerta | `alerta` | Problema de horario o de ruta en una parada |
| Mensaje corto | `recado()` en `comun.js` | Confirmar una acción. Si se puede revertir, lleva Deshacer |
| Nota | `nota` | Aclaraciones al final de una sección |

Estados que todo control debe tener: normal, al pasar el cursor, enfocado con teclado, elegido y desactivado.

## Celular y computador

| Ancho | Qué cambia |
|---|---|
| Más de 860 px | Itinerario y mapa en dos columnas |
| Hasta 860 px | Una columna, con el mapa arriba |
| Hasta 720 px | El menú pasa a dos filas. Al bajar solo queda fija la de secciones |
| Hasta 480, 380 y 340 px | Ajustes de tamaño para que nada se corte |

Ninguna página debe moverse hacia los lados. Las filas largas, como los días, se deslizan dentro de su propio espacio.

## Ilustraciones

![Carátula de Villa de Leyva](../guia/plantillas/portadas/villa-de-leyva.png)

Cada viaje tiene la suya, dibujada en SVG:

- **Formas planas**, sin contornos ni texturas. El volumen se logra con un segundo tono más oscuro.
- **Degradado solo en cielo y agua.** El cielo va de `#0f4c6b` a `#d9806a` y `#ffc58a`.
- **Capas de lejos a cerca:** cielo, sol, montañas moradas, tierra y primer plano.
- **Un detalle propio del lugar.** Villa de Leyva tiene el pueblo arriba y, abajo, el mar antiguo con su reptil y sus amonitas.
- **Sin texto dentro del dibujo.** El título lo pone la página y necesita libre la esquina superior izquierda.
- **Lo importante hacia el centro y abajo**, porque los lados y el cielo se recortan según la pantalla.

| Colores base | Valores |
|---|---|
| Montañas | `#8c5a6d` y `#6d4157` |
| Tierra | `#c9764a`, `#b2613b` y `#8d4a2c` |
| Muros | `#fff6ec`, con sombra `#e9cdbb` |
| Techos | `#a83c22`, con sombra `#7c2917` |
| Verde | `#1f6b4a`, con sombra `#174f38` |
| Agua | De `#19a7a8` a `#073f4f` |

Medidas y pasos para agregar una portada: [como-trabajar.md](como-trabajar.md).

### Vista previa del enlace

Mide 1200 × 630 px y pesa menos de 300 KB. Lleva la ilustración, "Trochas" en durazno, el nombre del viaje y las fechas. El diseño está en `guia/plantillas/caratula.html` y se genera con `python -m guia caratulas`.

### Ícono

<img src="../guia/estatico/icono.svg" width="72" alt="Ícono de Trochas: una amonita durazno sobre azul mar">

Una amonita `#f2b48a` sobre `#0b4f5e`. No le agregues texto, porque se ve muy pequeño en la pestaña del navegador.

Los íconos de la interfaz son de línea simple, en SVG y con `currentColor`. No se usan emojis.

## Movimiento

Casi nada se mueve: el desplazamiento suave y las paradas al arrastrarlas. El desplazamiento suave se apaga si la persona pidió menos movimiento en su dispositivo.

## Cómo hablamos

- **De ustedes**, porque el plan es del grupo: "Armen el itinerario".
- **Frases cortas y concretas.** "Cierra a las 4:00 p. m." en lugar de "Horario no disponible".
- **Los botones dicen la acción:** Compartir, Agregar, Archivar viaje.
- **Lo que no se sabe se dice:** "Por confirmar", "Estimado", "Falta el valor".
- **Los errores explican qué hacer:** "El enlace llegó incompleto. Pidan que lo envíen otra vez."
- **Formato colombiano:** `$1.188.000`, `3:00 p. m.`, `42,4 km`.
- **Palabras propias:** Trochas es el sitio, una trocha es un viaje y Trocheando es estar en camino.

## Antes de publicar algo nuevo

- [ ] Se ve bien a 375 px y en computador
- [ ] Se lee en modo claro y en modo oscuro
- [ ] Usa las variables de color
- [ ] Todo se alcanza con el teclado y el foco se ve
- [ ] Hay un solo botón rojo en cada zona
- [ ] Los textos siguen el tono de esta guía
