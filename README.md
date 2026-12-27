# Ovillo

App gratuita de crochet desde cero. Funciona sin internet.

**Abrir:** [encuaderna.github.io/ovillo](https://encuaderna.github.io/ovillo/)

## Qué incluye

| Sección | Para qué sirve |
|---|---|
| Leer patrón | Sube un patrón en PDF, Word, foto o texto. Reconoce si está en inglés de EE. UU. (US), inglés británico (UK), japonés o español, lo pasa a español y verifica el recuento de cada vuelta. |
| Tejer línea por línea | Tacha cada vuelta, marca repeticiones, anota y retoma donde quedaste. |
| Tapices | Dibuja un gráfico de colores para intarsia, o ármalo desde un patrón escrito, una imagen o un gráfico cuadriculado. Al tejer, marcas tramo por tramo y la app indica hacia dónde leer y qué hebra unir. Incluye medidas según tu muestra y una guía breve. |
| Calculadoras | Calcula la lana que necesitas y adapta las cuentas a tu tensión, tu lana y tu talla. |
| Patrones | Patrones para seguir paso a paso. |
| Freeform | Ideas para tejer de forma libre. |
| Diagramas | Diagramas de puntos. |
| Mis patrones y Mis lanas | Guarda tus propios patrones y tu inventario de lanas. |
| Referencias | Fuentes y material de consulta. |

## Usarla sin internet

Abre la app una vez con conexión. Después funciona sin internet. El lector de PDF y el de fotos se descargan la primera vez que los usas; desde ahí también funcionan sin internet. Desde el menú del navegador puedes agregarla a la pantalla de inicio de tu teléfono o computador.

Lo que guardas queda solo en tu dispositivo. Si borras los datos del navegador, se pierde.

## Antes de usar esta app

**No escribas datos personales.** La app no te pide nombre, correo, teléfono, RUT, dirección ni contraseñas. Si alguna página te los pide, no los entregues.

**Descarga solo desde aquí.** La dirección oficial es github.com/encuaderna/ovillo. Si encuentras esta app en otra página, puede ser una copia modificada.

**No instales programas.** La app se abre en el navegador. Si un archivo te pide instalar algo o termina en .exe, no lo abras.

**Uso bajo tu responsabilidad.** La app se comparte tal como está, sin garantía. Es una ayuda para aprender y no reemplaza una clase o un taller.

**¿Dudas o problemas?** Escribe en la sección Issues de este repositorio. Lo que publiques ahí es visible para todos, así que no incluyas datos personales.

## Límites del lector

Lee instrucciones escritas y tablas de puntos. No interpreta gráficos de símbolos: para un gráfico japonés, anota los puntos de cada vuelta y Ovillo escribe las instrucciones. La lectura de fotos puede tener errores; revisa las líneas marcadas antes de tejer. Los patrones que subes no salen de tu dispositivo.

## Para modificar la app

| Archivo | Contenido |
|---|---|
| `index.html` | Páginas, estilos, calculadoras, editor y copia de seguridad |
| `lector.js` | Detección de nomenclatura, traducción y recuento |
| `leer.js` | Subir archivos y revisar la lectura |
| `tapiz.js` | Cálculos de los gráficos de color: tramos, hebras, medidas y lectura de filas por color |
| `tapices.js` | Sección Tapices: editor, conversión de imágenes y seguimiento |
| `tejer.js` | Vista para tejer y avance |
| `lib/` | pdf.js y Tesseract.js, con sus licencias (Apache 2.0) |

Después de un cambio: `node herramientas/probar_lector.js`, `node herramientas/probar_tapiz.js` y `python3 herramientas/armar.py`, que actualiza la versión de `sw.js`.

## Licencia

[Creative Commons Atribución 4.0 Internacional (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/deed.es). Puedes compartir y adaptar esta app, también con fines comerciales, siempre que cites la fuente: Ovillo, de encuaderna (github.com/encuaderna/ovillo).

Más apps: [github.com/encuaderna/Crochet](https://github.com/encuaderna/Crochet)
