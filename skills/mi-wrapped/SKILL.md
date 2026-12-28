---
name: mi-wrapped
description: Monta el resumen del año de una persona como una web horizontal que se recorre con la rueda o el dedo, con una línea dibujada a mano de enero a diciembre, y graba el vídeo con música. Úsala cuando alguien pida "mi wrapped", "el resumen de mi año", "un timeline de mi 2026", "my year in review", o quiera cambiar, revisar o grabar uno que ya hizo con esta skill.
---

# Mi wrapped

Cada persona cuenta su propio año, con sus tuits y sus hitos, en un formato común: la línea que sale del cero, los meses en horizontal, las citas con sus likes, los hitos marcados sobre la línea y el cero del año siguiente para dibujar. El formato se mantiene parecido. El contenido, los dibujos y las frases salen siempre de esa persona.

De referencia está https://borjaperezfrances.com/wrapped2026. Enséñasela si quiere ver cómo queda uno terminado, pero no copies sus textos, sus hitos ni sus chistes. Tampoco uses los de `ejemplo/`.

El resultado es una carpeta con `datos.json` (lo único que se edita), `img/` y la web en `web/`. Todo ocurre en el ordenador de la persona. No publiques nada ni subas ficheros a ningún sitio salvo que te lo pida.

Habla en el idioma de la persona. `SKILL` es la carpeta de este fichero.

## 1. Pregunta lo mínimo

En un solo mensaje:

- Qué año y dónde guardar la carpeta.
- De dónde sacar los momentos: X, GitHub, fotos, notas o lo que te cuente.
- Dos o tres cosas de su año que tienen que salir sí o sí.
- Su usuario de X y si tiene el archivo de datos.
- Si le vale el aspecto `original` (blanco y negro) o prefiere otro de `plantilla/aspectos.json`, o su propio color y letra. Si no dice nada, usa `original`.

```bash
node SKILL/scripts/crear.mjs <carpeta>
```

Pon el año en `datos.json`.

## 2. Recopila

Recorre el año entero, de enero al último mes, y saca dos listas: los tuits que más gustaron de cada mes y los hitos (trabajos, charlas, lanzamientos, mudanzas, gente que llega). Muchos hitos no están en X, así que pregunta por ellos mes a mes.

Lee `referencias/recopilar.md` antes de empezar. En resumen:

- Solo cuentas de la propia persona. Nunca pidas ni guardes contraseñas, cookies o tokens.
- Para X, mejor el archivo de datos. Si no lo tiene, su perfil en su navegador, con su sesión ya abierta.
- No abras mensajes privados.
- Guarda de cada tuit el texto completo, el enlace, la fecha y los likes. No los escribas de memoria.

Deja lo encontrado en `fuentes/`, que no se publica.

## 3. Elige y recorta

El error habitual es meterlo todo. Una persona que abre el enlace se cansa a las veinte pantallas, así que trabaja con esta medida:

| | Medida |
| --- | --- |
| Piezas por mes | 2 o 3. Hasta 4 en el mes más fuerte |
| Hitos en todo el año | Entre 8 y 10. Menos si el año no da para más |
| Recorrido | Unas 20 pantallas de escritorio |
| Balance final | 1 o 2 piezas |

Qué dejar dentro:

- Lo que cambió algo: un trabajo, una casa, un proyecto, una persona.
- Lo que más gustó a otros, con sus likes a la vista.
- Lo que solo entiende quien conoce a la persona. Uno o dos tuits tontos valen más que cinco anuncios.

Un mes sin nada también cuenta. Se queda vacío y la línea se convierte en una cuerda que se puede tocar.

**Enseña la propuesta antes de generar.** Una tabla con mes, piezas elegidas e hitos y, aparte, lo que has dejado fuera y por qué. Señala las dudas: fechas aproximadas, gente que sale en fotos, temas delicados (salud, dinero, una ruptura, un despido). Espera a que la persona lo confirme. No des nada por hito sin su visto bueno.

## 4. Rellena `datos.json`

El formato completo está en `referencias/datos.md` y hay un ejemplo en `ejemplo/datos.json`. Lo que más importa:

- Las comillas son para citas literales. Copia el tuit entero en `original` y en `texto` pon lo que se verá, recortado con `[…]` si hace falta. El generador comprueba que coincida. Si lo cuentas con otras palabras, usa `"literal": false`.
- La imagen de un tuit va en `img` y aparece al pasar por encima. Si la imagen es lo importante, añade `"foto": true`.
- Artículos, repos y webs van como `tarjeta`, con su `etiqueta`.
- Un dibujo por mes como mucho. Elígelo por lo que pasó y deja algún mes sin dibujo. El catálogo está en `referencias/trazos.md`; si no hay ninguno que encaje, dibuja uno nuevo o escribe una palabra con `palabra:hola`.
- La entradilla cuenta el año en una frase concreta. "Dejé la oficina y abrí un taller" sirve. "Un año de aprendizajes" no dice nada.

## 5. Genera

```bash
node SKILL/scripts/generar.mjs <carpeta>
node SKILL/scripts/servir.mjs <carpeta>
```

Si faltan datos o una cita no es literal, no genera y dice qué arreglar. Si el año se pasa de la medida, propone qué quitar, empezando por lo que menos gustó. Llévale esa propuesta a la persona. Usa `--largo` solo si lo pide ella.

`servir.mjs` se queda en marcha: lánzalo en segundo plano.

## 6. Revisa

```bash
node SKILL/scripts/revisar.mjs <carpeta>
```

Tarda uno o dos minutos. Prueba la rueda, el teclado, el dedo y el dibujo final, y deja hojas de capturas en `revision/`. **Ábrelas y míralas todas**, las de escritorio y las de móvil. El script no ve si una foto está mal recortada, si un texto queda raro o si dos cosas seguidas dicen lo mismo.

Después, que la persona lo recorra entero. Corrige `datos.json`, vuelve a generar y revisa otra vez.

## 7. Graba el vídeo

Pregunta si lo quiere horizontal, vertical o los dos. Primero, una captura por parada:

```bash
node SKILL/scripts/grabar.mjs <carpeta> --fotos
```

Míralas. Si algo sobra en el vídeo pero no en la web, ponle `"video": false`. Cuando estén bien:

```bash
node SKILL/scripts/grabar.mjs <carpeta>
node SKILL/scripts/grabar.mjs <carpeta> --vertical
```

Dura entre 60 y 80 segundos y tarda varios minutos en grabarse, así que lánzalo en segundo plano. Las opciones de música y duración están en `referencias/video.md`.

Antes de dar el vídeo por bueno, saca varios fotogramas con ffmpeg y míralos.

## 8. Entrega

Di dónde están la web y el vídeo, qué has comprobado y qué queda dudoso. Si quiere publicarla, basta con subir el contenido de `web/` a cualquier alojamiento. Antes, recuérdale dos cosas:

- Que haya preguntado a la gente que sale en las fotos. Las de menores, mejor fuera.
- Que en las capturas no se vean mensajes privados, direcciones ni correos.
