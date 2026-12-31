# Mundo: cómo se rehacen los datos
`mundo/datos.js` y `mundo/banderas/` salen de `construir.js` (world-countries, world-atlas 1:50m, flag-icons).
Correcciones a mano (capitales en español, notas, idiomas oficiales, nombres) en `capitales.js`.

    cd herramientas/mundo && npm i && node construir.js ../../mundo

Después de cambiar algo del juego: subir `VERSION` en mundo/app.js y `V` en mundo/sw.js.
