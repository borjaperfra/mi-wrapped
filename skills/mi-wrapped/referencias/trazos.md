# Los dibujos de la línea

Abre `plantilla/catalogo.html` en el navegador para verlos todos.

`lio` · `micro` · `gafas` · `taza` · `corazon` · `estrella` · `perro` · `ballena` · `montana` · `casa` · `avion` · `libro` · `camara` · `bici` · `tarta` · `nota` · `barco` · `maleta` · `cohete`

También puedes escribir una palabra corta con la propia línea: `"palabra:adiós"`. Vale el alfabeto en minúsculas, con ñ y tildes.

Con `"anima"` el dibujo se mueve: `late` para el corazón, `tiembla` para una palabra o cualquier otro.

## Hacer uno nuevo

Va en `dibujos`, dentro de `datos.json`, y se usa por su nombre:

```json
"dibujos": {
  "bandera": {
    "ancho": 30,
    "puntos": [[0, 0], [8, 0, 1], [8, -34, 1], [28, -28], [8, -20, 1], [8, 0, 1], [30, 0]],
    "extras": [{ "p": [[12, -29], [18, -27]], "g": 0.8 }]
  }
}
```

- La línea entra por la izquierda en `[0, 0]` y sale por la derecha en `[ancho, 0]`. Hacia arriba es negativo.
- Los puntos se unen con curvas suaves. Un `1` en tercer lugar hace una esquina.
- Es un solo trazo. Para llegar a otra parte del dibujo hay que volver por encima de lo dibujado.
- `extras` son trazos sueltos para lo que no se pueda unir, como un ojo o el humo. `g` es el grosor y `ondula: true` los mueve.
- Medidas que funcionan: entre 30 y 70 de ancho y entre 25 y 50 de alto.

Para verlo en el catálogo mientras lo ajustas, copia `plantilla/catalogo.html` y `plantilla/trazos.js` a una carpeta temporal y crea al lado un `propios.js` con `window.PROPIOS = { "bandera": { … } }`. Míralo siempre: con los números delante no se nota que un perro parece una vaca.
