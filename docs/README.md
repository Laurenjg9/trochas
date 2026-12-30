# Documentación de Trochas

Trochas es un sitio web para planear viajes en grupo. Cada viaje tiene itinerario por horas, mapa, lugares, presupuesto y listas. Quien lo abre puede cambiar el plan y enviar su versión por un enlace.

Está publicado en https://laurenjg9.github.io/trochas/.

## Qué leer

| Si quieres | Lee |
|---|---|
| Entender cómo está hecho y para qué sirve cada carpeta | [arquitectura.md](arquitectura.md) |
| Cambiar precios, horarios, lugares o planes | [datos-del-viaje.md](datos-del-viaje.md) |
| Instalar, probar, publicar, agregar un viaje o resolver un problema | [como-trabajar.md](como-trabajar.md) |
| Diseñar algo nuevo que combine con lo que ya existe | [estilo-grafico.md](estilo-grafico.md) |
| Saber por qué se hizo así antes de cambiarlo | [decisiones.md](decisiones.md) |

## Primeros pasos

Necesitas Python 3.13 y git. Node 22 solo hace falta para las pruebas de JavaScript.

```powershell
git clone https://github.com/Laurenjg9/trochas.git
cd trochas
pip install -r requirements.txt
python -m guia servir
```

Abre http://localhost:8123. Para ver un cambio, detén el servidor con `Ctrl+C` y vuelve a correrlo, porque el sitio se construye al arrancar.

## Lo que hay que saber antes de tocar algo

1. **El repositorio es público.** No subas direcciones exactas, placas, teléfonos personales ni nombres completos.
2. **Todo lo que llega a `main` se publica solo**, si pasan las pruebas.
3. **No hay servidor ni base de datos.** Lo que cambia cada persona queda en su navegador y viaja en el enlace que comparte.
4. **La carpeta `sitio/` se borra y se genera de nuevo** cada vez. No edites nada ahí.
