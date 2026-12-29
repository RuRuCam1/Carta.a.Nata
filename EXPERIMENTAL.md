# Carta.a.Nata · 2.0 experimental

Rama local `experimental/2.0` basada en `2cd3a9d`. El desarrollo se limitó a la web. La versión de consola es independiente. No hubo publicación, despliegue ni cambios en `main`.

## Cómo abrir la carta

Conserva las carpetas y archivos juntos. Puedes abrir `index.html` en un navegador que admita archivos locales o servir la carpeta del ZIP desde una terminal con `python3 -m http.server 3000 --bind 127.0.0.1` y visitar `http://127.0.0.1:3000/`. La aplicación no requiere instalación, compilación ni recursos externos.

La carta sigue siendo un sitio estático. Los datos de `contenido.js` llegan al navegador. Las preguntas y la clave forman parte de la experiencia y no protegen esos datos frente a quien tenga los archivos. Conserva el ZIP en privado.

## Cambios

- La introducción se muestra al cargar la página. Al tocar el sobre, el sello y la solapa giran, el papel sale del bolsillo y la escena da paso al formulario. «Omitir» sigue disponible durante la apertura. Al reintentar desde el modo invitada se vuelve directamente al formulario.
- El día 28 de cada mes se activa una iluminación cálida con destellos y una dedicatoria de aniversario. La cabecera de la carta muestra la duración en años, meses y días y conserva el contador total de días. El cálculo utiliza el calendario de Ciudad de México, incluso en equipos configurados en otra zona horaria. Se actualiza a medianoche y al regresar a la pestaña.
- La fecha se toma del campo existente `CONTENIDO.fechaAniversario` en formato `AAAA-MM-DD`. Una fecha vacía, inválida o futura oculta la duración sin impedir la celebración del 28. Los aniversarios de meses cortos se ajustan al último día del mes cuando hace falta.
- Las ilustraciones WebP, las piezas SVG del sobre y las fuentes Great Vibes y Quicksand se sirven localmente. Las licencias de las fuentes están en `fuentes/`. Los fondos cambian con las proporciones de pantalla. La interfaz utiliza controles táctiles, foco de teclado y tarjetas translúcidas.
- Las partículas reutilizan un conjunto fijo de elementos. Las ráfagas tienen un máximo de 48 corazones simultáneos. La página pausa animaciones al ocultarse y respeta la preferencia de movimiento reducido, incluida la navegación. La música sigue siendo opcional y requiere interacción. No se añadió ni se sustituyó audio.
- Se verificó con Git que `contenido.js` y `cpp/carta.cpp` son idénticos a los de la base. Los textos personales, las preguntas, las respuestas y la configuración siguen intactos.

## Pruebas realizadas

| Entorno | Resultado |
| --- | --- |
| Node.js 24.22.3 | 5 de 5 pruebas de calendario en cada una de tres zonas del equipo, Ciudad de México, Tokio y Los Ángeles. Sintaxis válida de los tres scripts de la aplicación. |
| Chromium 156 y WebKit 26.5 | 4 de 4 escenarios en cada motor. Sin excepciones JavaScript ni errores de consola observados. |
| 320 × 568 | Día 27, omisión, movimiento reducido, errores de acceso y pistas automáticas. |
| 390 × 844 | Día 28, apertura animada, celebración y pistas manuales. |
| 820 × 1180 | Día 28, apertura inmediata con movimiento reducido. |
| 844 × 390 | Apertura con teclado, omisión durante la animación, cambios 27 → 28 → 29 sin recargar, duración con fecha ficticia y controles de audio simulados. |
| Linux con GCC 14.2, C++17 | Compilación sin advertencias y recorrido de acceso, contador visible, cinco secciones, secreto, corazón, opción inválida y salida. |

En los tres primeros escenarios se comprobó el modo invitada y su reintento, la normalización de respuestas, las secciones, el desbloqueo secreto, el final interactivo y el ancho del contenido. El calendario se probó con cambios de mes, año bisiesto, fechas no válidas, medianoche y retorno de una pestaña oculta. Se corrigió un desbordamiento del título detectado en WebKit y se repitió la suite.

La vista previa HTTP se verificó también en Chromium. Las capturas de acceso y lectura utilizan ejemplos sustituidos en memoria para evitar exponer datos personales.

### Repetir las pruebas desde el repositorio

Se necesitan Node.js 24 y Python con Playwright y los navegadores instalados solo para ejecutar las pruebas.

```sh
node tests/calendario.test.js
python tests/interfaz.py chromium
python tests/interfaz.py webkit
```

El script utiliza Chromium del sistema si existe y admite la variable opcional `WEBKIT_EXECUTABLE_PATH`. En este entorno WebKit se ejecutó con bibliotecas locales de prueba.

La emulación táctil no sustituye pruebas físicas en iOS o Android. No se midieron batería ni rendimiento en teléfonos reales. No se reprodujo música. Para la consola no se validaron Windows ni la exactitud del contador.

## Trabajo en paralelo

Un subagente implementó el calendario y sus pruebas. Otro desarrolló la regresión web y verificó los flujos originales en Chromium. Un tercero comprobó la consola y habilitó WebKit en el entorno de pruebas. La integración, el diseño, las animaciones, las pruebas adicionales, las capturas y la revisión final se realizaron en la rama experimental.
