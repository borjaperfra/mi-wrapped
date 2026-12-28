# El vídeo

`grabar.mjs` abre la web en un Chrome aparte y la fotografía fotograma a fotograma, con un reloj propio. Por eso sale fluido aunque el ordenador vaya justo. El guion también sale solo: junta lo que cabe en pantalla y calcula cuánto se tarda en leerlo.

| Opción | Qué cambia |
| --- | --- |
| `--vertical` | 1080 × 1920. Sin ella, 1920 × 1080 |
| `--fotos` | Una captura por parada, sin grabar |
| `--segundos 70` | Duración aproximada. Sin ella, entre 60 y 80 en horizontal; el vertical puede alargarse un poco, porque cabe menos en pantalla |
| `--fps 60` | El doble de fotogramas y de espera. Por defecto, 30 |
| `--musica tranquila` | `alegre` (por defecto), `tranquila`, `nocturna` o `no` |
| `--semilla 12` | Otra melodía con el mismo carácter |
| `--audio pista.mp3` | Tu propia música. Comprueba que tienes permiso para publicarla |
| `--procesos 2` | Cuántos Chromes graban a la vez. Baja el número si el ordenador se atasca |

La música se compone con código. Los hitos suenan y los meses vacíos se tocan como una cuerda, a la vez que se ven.

Para escuchar una pista sin grabar: `node SKILL/scripts/musica.mjs prueba.wav --caracter tranquila --semilla 12`.

Si el script avisa de que no da tiempo a leer, quita piezas con `"video": false` antes que alargar.

## Comprobarlo

```bash
ffprobe -v error -show_entries format=duration:stream=codec_name,width,height <vídeo>
ffmpeg -i <vídeo> -vf "fps=1/4,scale=480:-1,tile=4x5" -frames:v 1 hoja.png
```

Mira la hoja. Fíjate en que los textos se lean, en que nada salga cortado y en el final, cuando el cero dibuja solo.
