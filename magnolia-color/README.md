# Magnolia Color

Extensión de Chrome para personalizar Magnolia AdminCentral. Incluye seis paletas, acento personalizado, modo oscuro y vista previa. Conserva la barra superior y el fondo general de Magnolia.

## Instalación

1. Clona este repositorio o descarga y descomprime el ZIP de GitHub.
2. Abre `chrome://extensions` y activa el modo de desarrollador.
3. Pulsa **Cargar descomprimida** y selecciona la carpeta `magnolia-color` que contiene `manifest.json`.
4. Entra en AdminCentral, abre Magnolia Color, elige una paleta y pulsa **Aplicar tema**.

Para actualizar, recarga la extensión y después la pestaña de AdminCentral. La versión instalada aparece junto al nombre de la extensión.

## Permisos y preferencias

Al aplicar el tema, Chrome puede pedir acceso al sitio de Magnolia. El permiso se concede para el host, por ejemplo `localhost`, y puede abarcar varios puertos. La extensión lo usa para volver a aplicar el tema automáticamente. Guarda las preferencias en el navegador por origen y ruta, sin incluir la consulta ni el fragmento de la URL.

Pulsa **Restaurar Magnolia original** para eliminar el tema de ese entorno. Cuando ya no quedan temas guardados para el mismo protocolo y host, la extensión solicita retirar el permiso opcional.

## Compatibilidad

Chrome 102 o posterior. Probado en Chromium con páginas de ensayo que usan los estilos de Magnolia 6.4.12. La apariencia puede variar con otras versiones o temas personalizados.
