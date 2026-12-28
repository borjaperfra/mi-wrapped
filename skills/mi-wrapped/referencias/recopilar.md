# Reunir los momentos del año

Solo de cuentas y ficheros de la propia persona. Si pide el wrapped de otra, dile que esta skill no recopila datos de terceros.

## X, con el archivo de datos (recomendado)

Es lo más completo y no depende de que la web de X cargue bien.

1. La persona lo pide en X, en Configuración, Tu cuenta, Descargar un archivo de tus datos. X tarda en prepararlo, normalmente un día o más.
2. Descarga el ZIP y lo descomprime **fuera** de la carpeta del wrapped. Contiene mensajes privados, teléfono y correo, así que no debe acabar publicado.
3. Ejecuta:

```bash
node SKILL/scripts/archivo-x.mjs <archivo descomprimido> <carpeta> --anio 2026 --usuario su_usuario
```

Deja en `fuentes/tuits.json` los tuits con más likes de cada mes, sin retuits ni respuestas a otros (con `--respuestas` las incluye). Solo lee los ficheros de tuits y sus imágenes. No abras tú los demás.

Para llevar a `img/` las imágenes de los que elijáis:

```bash
node SKILL/scripts/archivo-x.mjs <archivo descomprimido> <carpeta> --copia 123,456
```

Los likes son los del día en que X preparó el archivo.

## X, con el navegador

Sirve si no quiere esperar al archivo y tienes una herramienta que maneja su navegador, como Claude en Chrome.

- Pide permiso y usa la sesión que ya tenga abierta. Si no ha entrado, que entre la persona. Tú no escribas la contraseña.
- Busca mes a mes en su perfil: `from:usuario since:2026-03-01 until:2026-04-01 -filter:replies`, en la pestaña Destacados.
- Ve despacio y lee lo justo. Si X avisa de un límite o pide una comprobación, para y pasa al archivo de datos.
- No des likes, no publiques y no entres en los mensajes.
- Anota el texto exacto, el enlace, la fecha y los likes de cada tuit. Si un texto sale cortado, abre el tuit.

## GitHub

Con `gh` instalado y la sesión de la persona:

```bash
gh repo list --source --visibility public --limit 100 --json name,description,url,createdAt,stargazerCount
```

Quédate con los creados ese año. No incluyas repos privados sin preguntar.

## Fotos y notas

Pide que copie las que quiera en una carpeta y te dé la ruta. No rebusques en su galería ni en su disco. Ten en cuenta:

- Las fotos del móvil suelen llevar la ubicación. Con ffmpeg instalado, `generar.mjs` la quita de las copias que van a `web/`. Los originales de `img/` se quedan como estaban.
- Los HEIC del iPhone pueden no abrirse. Conviértelos a JPG.
- Si sale otra persona, pregunta si le parece bien. Con menores, propón otra foto.

## Capturas de conversaciones

Un mensaje privado también es de quien lo escribió. Úsalo solo si la persona confirma que tiene permiso, y aun así tapa nombres, fotos y teléfonos.

## Lo que no está publicado

Pregunta por los meses vacíos antes de darlos por vacíos. Suele bastar con "¿qué pasó en abril?". Lo que cuente va como `texto`, sin comillas.
