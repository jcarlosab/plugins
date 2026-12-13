# ImgToComic

Pulsa **Buscar imágenes**, elige PDF o CBZ y marca las páginas que quieras. Mantén abierto el panel hasta que empiece la descarga. El orden es el de la página web, aunque desmarques y vuelvas a marcar imágenes.

- **PDF** crea una página A4 por imagen. Convierte el contenido a JPEG sobre blanco y limita el lado mayor a 4096 píxeles. En imágenes animadas se usa un fotograma.
- **CBZ** almacena los archivos originales en un ZIP sin recomprimir, con nombres numerados. Admite JPEG, PNG, GIF, WebP, AVIF y BMP. La compatibilidad final depende del lector.

La extensión busca etiquetas de imagen, descarta duplicados y omite miniaturas menores de 50 píxeles en ambos ejes. Desplázate por la página antes de buscar si hay carga diferida. Algunas imágenes protegidas, caducadas o en otros formatos pueden quedar fuera. El panel indica cuántas se han incluido.

## Acceso y procesamiento

El acceso a sitios permite leer imágenes alojadas en otros dominios. La extracción se inicia al pulsar el botón. El PDF o CBZ se construye en el navegador, sin servicios externos ni bibliotecas que haya que descargar a mano. Esta versión no altera las cabeceras de red de otras páginas.

## Instalación

Desde `chrome://extensions`, activa el modo de desarrollador, pulsa **Cargar descomprimida** y selecciona la carpeta `img-to-comic`. Consulta la [guía del repositorio](../README.md) para actualizar.

## Licencia

GNU GPLv3
