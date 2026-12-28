# datos.json

## Lo general

| Campo | Qué es |
| --- | --- |
| `anio` | El año. El siguiente se calcula solo |
| `idioma` | `es` o `en`. Cambia los botones, los meses y las comillas |
| `nombre` | Sale arriba a la izquierda |
| `usuario`, `enlace` | El texto y el enlace del pie, al final |
| `entradilla` | La frase de la portada |
| `cierre` | La frase del final |
| `aspecto` | Colores y letra. Más abajo |
| `meses` | Lista de meses |
| `balance` | Una o dos piezas después del último mes, opcional |
| `garabatos` | Dibujos que salen al tocar el cero del final sin arrastrar. Por ejemplo, `["taza", "corazon"]` |
| `dibujos` | Trazos propios. Ver `trazos.md` |
| `textos` | Para cambiar cualquier texto de la interfaz, como `{"rueda": "Baja"}` |
| `titulo`, `descripcion` | Los de la pestaña y las redes, opcionales |

Cada mes:

```json
{ "mes": 3, "dibujo": "taza", "items": [] }
```

Un mes sin `items`, o que no aparezca, se convierte en una cuerda que suena al tocarla. Con `"texto"` cambias lo que dice. Los meses posteriores al último de la lista no salen.

Los hitos no cuentan para el límite de piezas por mes.

## Las piezas

Todas llevan `tipo`. Con `"dibujo"` cuelgas un trazo debajo de esa pieza en vez de dejar que se coloque solo, y con `"video": false` no sale en el vídeo.

**tuit**

```json
{ "tipo": "tuit", "texto": "Primera taza que [circulo|no pierde agua].", "original": "Primera taza que no pierde agua. La voy a enmarcar.",
  "enlace": "https://x.com/…", "fecha": "2026-03-09", "likes": 212, "img": "taza.jpg" }
```

- `[circulo|…]` y `[subraya|…]` marcan una palabra a mano. Úsalo una vez cada varios meses.
- `grande`: letra mayor, para dos o tres frases del año.
- `img`: imagen que aparece al pasar por encima. Con `"foto": true` se ve siempre, encima del texto (añade `alt`).
- `literal: false`: quita las comillas, para cuando no es una cita.
- `efecto: "dudas"`: el texto se escribe y se borra antes de quedarse. Una vez en todo el año.

El tamaño de los likes se calcula comparando con los demás tuits de la persona.

**tarjeta**: `etiqueta` (Artículo, Repo, Web), `titulo`, `img`, `enlace`, `likes` o `estrellas`, `fecha` o `fechaTexto`.

**foto**: `img`, `alt`, y si quieres `pie`, `enlace` y `borde`.

**texto**: `texto` y `grande`. Va sin comillas.

**hito**: `titulo`, `fecha`, `enlace`. Un mástil fino que sale de la línea, con el título y la fecha en pequeño. También aparece en la barra de abajo. Se coloca bajo la pieza de al lado, así que ponlo junto a la que lo explica.

**lista**: `titulo` y `puntos`, hasta seis. Cada punto es un texto o `{ "texto": "…", "hecho": true, "nota": "…" }`. Sin `hecho`, sale sin marca. Va bien para los propósitos en enero y su resultado en el balance.

**contador**: `texto` y `datos`, como `[["2026-05-12", 0], ["2026-05-20", 310]]`. La línea sube con las cifras reales. Uno por año.

**estrellas**: `numero`, hasta 400. Una estrella dibujada por cada una.

**sobre**: `cromos`, al menos cinco, con `nombre`, `img` y `rareza`. Un sobre que se abre. El primero de la lista sale siempre la primera vez.

`fechaTexto` cambia cómo se lee una fecha: `"a finales de abril"`.

## Aspecto

Empieza por una base y cambia lo que quieras:

```json
"aspecto": { "base": "riso", "fuente": "Work Sans", "titulos": "Fraunces", "claro": { "acento": "#00695c" } }
```

| Base | Cómo es |
| --- | --- |
| `original` | Blanco y negro con Inter. Es el que sale si no eliges otro |
| `riso` | Dos tintas, como un cartel en risografía |
| `periodico` | Papel y letra con remates |
| `noche` | Oscuro, con la línea amarilla |
| `cuaderno` | Letra de mano y tinta azul |
| `terminal` | Letra de máquina |

- `claro` y `oscuro` llevan `fondo`, `tinta` y `acento`, en `#rrggbb`. El acento pinta la línea, los corazones y las etiquetas. Con `trazo` la línea puede ir de otro color. `"oscuro": null` deja solo el modo claro.
- `modo`: `claro`, `oscuro` o `auto`.
- `fuente` y `titulos`: nombres de Google Fonts. `peso` es el de los títulos y tiene que existir en esa letra: si pides uno que no tiene, Google no la carga y verás la de reserva.
- `cero` es lo gordo que se ve el cero (0.08 es fino, 0.12 grueso). Ajústalo para que pegue con los números de la letra elegida.
- `grosor` multiplica el de la línea.
- `local: true` no carga nada de Google. En `fuente` pon una letra instalada, o deja que use la de `respaldo`.

El generador no deja pasar un texto que no se lea sobre el fondo.
