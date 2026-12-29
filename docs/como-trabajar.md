# Cómo trabajar en el proyecto

## Preparar el computador

1. Instala Python 3.13, git y, para las pruebas de JavaScript, Node 22.
2. Clona el repositorio y corre `pip install -r requirements.txt`.
3. Corre `python -m guia servir` y abre http://localhost:8123.

## Órdenes

| Orden | Qué hace |
|---|---|
| `python -m guia construir` | Genera el sitio en `sitio/` |
| `python -m guia servir` | Construye y abre el servidor local |
| `python -m guia distancias` | Recalcula tiempos y rutas. Necesita internet |
| `python -m guia caratulas` | Redibuja las vistas previas de los enlaces. Necesita internet y Edge, Chrome o Chromium |

## Probar

```powershell
python -m guia construir
```

```powershell
python -m unittest discover tests
```

```powershell
node --test tests/motor.test.mjs
```

Construye siempre antes de probar, porque las pruebas leen el sitio generado. Después mira la página en tamaño de celular, que es donde más se usa.

## Publicar

1. Crea una rama: `git switch -c nombre-del-cambio`.
2. Haz el cambio, prueba y guarda con `git commit`.
3. Sube la rama y abre un pull request. GitHub corre las pruebas sin publicar.
4. Al unirlo a `main`, la página se actualiza en uno o dos minutos.

El resultado se ve en la pestaña Actions del repositorio. Si una prueba falla, no se publica y el sitio anterior sigue en línea.

Para devolver un cambio publicado, usa `git revert <commit>` y súbelo a `main`.

## Agregar un viaje

1. Copia `viajes/villa-de-leyva-2027` con otro nombre, en minúsculas y con guiones.
2. Edita su `viaje.yaml`. La guía de cada campo está en [datos-del-viaje.md](datos-del-viaje.md).
3. Dibuja una portada SVG en `guia/plantillas/portadas` y pon su nombre en `portada`. Usa `class="escena"` y `viewBox="0 0 1600 900"`, como la que ya existe. Los `id` de adentro no se pueden repetir entre portadas.
4. Corre `python -m guia distancias` y `python -m guia caratulas`.
5. Prueba y publica.

El cálculo supone un viaje por carretera con una noche de escala y paso por Bogotá. Para otro tipo de viaje hay que cambiar `calcularDia` en `motor.js` y `calcular` en `distancias.py`. Las pruebas de `motor.test.mjs` usan valores de Villa de Leyva.

## Problemas frecuentes

| Qué pasa | Qué hacer |
|---|---|
| "Faltan distancias de…" | Corre `python -m guia distancias` |
| "Falta … .png" | Corre `python -m guia caratulas` |
| WhatsApp muestra una carátula vieja o ninguna | La guarda por un tiempo. Prueba en otro chat o agrega `?1` al final de la dirección |
| Un texto de `viaje.yaml` sale cortado | Tiene ` #`. Ponlo entre comillas |
| No se ve un cambio en el computador | Reinicia `python -m guia servir` y recarga con `Ctrl+F5` |
| No se ve un cambio en la página publicada | Revisa la pestaña Actions y espera hasta 10 minutos, porque GitHub guarda copias |
| La publicación falla con error 404 | En Settings, Pages, la fuente debe ser GitHub Actions |
| La página muestra valores viejos en un dispositivo | Son los que guardó esa persona. Se cambian en Presupuesto o borrando los datos del sitio |
