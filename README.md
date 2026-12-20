# Apps Fare

Apps personales de Juan (no son de marcas). Desde el 20-dic-2026 se publican en Cloudflare (https://apps-fare.pages.dev/) con .github/workflows/apps-fare.yml; ya no en GitHub Pages. Las webs de Faresight y Kairos pasaron al repo Faresight.

- `seigh/`: Seigh (antes Audio Fare), reproductor de música personal. Las canciones se guardan solo en el teléfono de quien la usa; nada se sube a este repositorio ni a ningún servidor.

## Armario Fare

`armario-fare/`: app para administrar la ropa (prendas, conjuntos posibles, cuántas veces se ha puesto cada prenda y qué toca lavar). Los datos se guardan en el teléfono. Para publicar una versión nueva: subir a `main` y cambiar la versión de caché en `armario-fare/sw.js`.

## Armario Fare Beta

`armario-fare-beta/`: versión de prueba de Armario Fare (https://apps-fare.pages.dev/armario-fare-beta/), enfocada en ver la ropa y no repetir prendas por error: avisa qué te pusiste en los últimos días (3 por defecto, se cambia en Ajustes) y pide confirmar si vas a repetir. Logo discreto (Logo sombra de fondo, sin logo en la barra). Comparte los datos con la oficial porque viven en el mismo sitio. Pasa a `armario-fare/` solo cuando Juan lo revise. Para publicar: subir a `main` y cambiar la versión de caché en `armario-fare-beta/sw.js`.

## Seigh (antes Audio Fare) Beta

`seigh-beta/`: versión de prueba de Seigh (antes Audio Fare) (https://apps-fare.pages.dev/seigh-beta/). Todo cambio va primero aquí; pasa a `seigh/` solo cuando Juan lo revise. Comparte la música y los ajustes con la oficial porque viven en el mismo sitio. Para publicar: subir a `main` y cambiar la versión de caché en `audio-fare-beta/sw.js`.

