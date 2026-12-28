# mi-wrapped

Una skill de Claude Code para montar el resumen de tu año: una web que se recorre en horizontal, con una línea que sale del cero de 2026, va dibujando lo que pasó cada mes y acaba en el cero de 2027. También graba el vídeo, con música.

Todo se hace en tu ordenador. Si luego quieres publicarla, es una carpeta de ficheros normales que puedes subir donde te apetezca.

Este es el mío, y se puede recorrer entero en [borjaperezfrances.com/wrapped2026](https://borjaperezfrances.com/wrapped2026):

![Portada de mi wrapped: «2026» en grande, con el cero dibujado a línea](docs/portada.png)

![Mayo en mi wrapped: tuits con sus likes y los hitos marcados sobre la línea](docs/mayo.png)

El tuyo tendrá el mismo formato, con tus tuits y tus hitos de todo el año. Sale en blanco y negro, como el mío, y si quieres hay otros cinco aspectos o puedes poner tus colores y tu letra.

## Instalar

```bash
npx degit borjaperfra/mi-wrapped/skills/mi-wrapped ~/.claude/skills/mi-wrapped
```

Abre Claude Code en la carpeta donde quieras guardarlo y pídeselo:

```
Hazme el wrapped de mi año
```

Te preguntará tu usuario de X y qué no puede faltar, repasará el año mes a mes buscando tus tuits con más likes y tus hitos, y te enseñará la lista antes de montar nada. Tú decides qué entra.

## Qué necesitas

- Node 22 o superior. No hay que instalar ningún paquete.
- Chrome o Edge, para revisar la web y grabar el vídeo.
- ffmpeg, para el vídeo y para reducir las fotos y quitarles la ubicación. Sin él, la web funciona igual, pero las fotos se copian tal cual.

## De dónde salen los momentos

| Fuente | Cómo |
| --- | --- |
| X | Con el archivo de datos que X te deja descargar (lo más completo) o leyendo tu perfil en tu navegador |
| GitHub | Tus repos y sus estrellas |
| Fotos y notas | Lo que tú pongas en una carpeta |
| Tu memoria | A menudo, lo mejor del año no está publicado en ningún sitio |

Solo se usan tus cuentas. La skill no pide contraseñas ni guarda sesiones, y no abre tus mensajes privados.

## Verlo antes de hacer el tuyo

El repo trae un ejemplo para probar sin usar tus datos: el año de Lía Inventada, una ceramista que no existe. Las imágenes están hechas con código.

```bash
git clone https://github.com/borjaperfra/mi-wrapped
cd mi-wrapped/skills/mi-wrapped/scripts
node crear.mjs ~/wrapped-ejemplo --ejemplo
node generar.mjs ~/wrapped-ejemplo
node servir.mjs ~/wrapped-ejemplo
```

## Los scripts

| Script | Qué hace |
| --- | --- |
| `crear.mjs` | Prepara la carpeta, vacía o con el ejemplo |
| `archivo-x.mjs` | Lista tus tuits con más likes de cada mes a partir del archivo de X |
| `generar.mjs` | Monta la web desde `datos.json`. Avisa si una cita no coincide con el original o si el recorrido se hace largo |
| `servir.mjs` | Abre la web en tu ordenador |
| `revisar.mjs` | La recorre en escritorio y móvil, prueba rueda, teclado, dedo y dibujo, y guarda capturas |
| `grabar.mjs` | Graba el vídeo, horizontal o vertical, de unos 60 a 80 segundos |
| `musica.mjs` | Compone la música con código, así que no usa canciones de nadie |

## Antes de publicarlo

En tu año sale más gente. Pregunta a quien aparezca en una foto, sobre todo si hay menores, y no pongas capturas de mensajes privados sin permiso de la otra persona. Mira también el fondo de las fotos: direcciones, matrículas, pantallas.

La web carga la letra desde Google Fonts. Si prefieres que no haga peticiones fuera, en `referencias/datos.md` se explica cómo usar las letras de tu sistema.

## In English

A Claude Code skill that builds a horizontal, hand-drawn timeline of your year from your own posts, photos and repos, plus a video with generated music. It runs locally with Node 22+ and Chrome, and has no npm dependencies. The instructions are in Spanish, but Claude will talk to you in your language and the site itself can be in English (`"idioma": "en"`).

## Licencia

MIT. Haz con él lo que quieras.
