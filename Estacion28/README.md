# Estación 28 · Android 0.6 y base para iOS

Una carta que se abre al terminar un viaje en tren. Incluye tres paradas interactivas, un álbum con 16 postales y un taller para escribir al reverso de cada una. Una tarjeta opcional ocupa el lugar 17.

**Esta carpeta funciona de forma independiente.** La rama pública incluye una demostración con paisajes vectoriales, textos ficticios y un icono de sobre. La edición personal se genera por separado, en tu equipo.

## Probar la demostración

Desde la carpeta `Estacion28`, con Python 3.9 o posterior, sin dependencias adicionales:

```sh
python3 preparar.py
python3 comprobar.py
```

Abre `Estacion28-Album.html` en un navegador. Para editar un reverso o la carta, abre `Taller-Recuerdos.html`. El botón para continuar lleva a la primera postal sin texto. El modo de movimiento reducido salta los trayectos animados.

## Recuperar una edición personal

Si descargaste el respaldo completo, la carpeta `personal/` ya está junto a `preparar.py`. Si clonaste esta rama, copia únicamente esa carpeta desde tu respaldo. Luego ejecuta:

```sh
python3 preparar.py --personal
python3 comprobar.py
```

La misma orden prepara los dos HTML, el proyecto de Android y el recurso que usa Xcode. Ejecutar de nuevo sin `--personal` sustituye los archivos generados por la demostración. Los originales de `personal/` se conservan. Haz una copia de tus cambios antes de regenerar.

- **Cambiar una historia**. Edita `personal/historia.json` o usa el taller y guarda el viaje. El JSON exportado por el taller puede reemplazar a `personal/historia.json` tras respaldar la versión anterior. Vuelve a generar los archivos para incluir los cambios en la compilación.
- **Cambiar una foto**. Sustituye el mismo número en `personal/album/` y `personal/mini/` en formato JPG. Los nombres van de `01.jpg` a `16.jpg`. Actualiza su fila en `personal/fotos.txt` con los campos `archivo|fecha|hora|título`.
- **Cambiar la experiencia**. El diseño general está en `web/base.html`. El tren se dibuja en `web/tren.js`, las paradas en `web/viaje.js` y el visor en `web/album.js` y `web/album.css`. Los rótulos de la demostración están en `web/rotulos.json` y los personales en `personal/rotulos.json`.

El JSON de un viaje sirve para trasladar cambios entre copias que ya contienen las mismas fotos. No reemplaza el respaldo de las 16 imágenes. El HTML de regalo y los paquetes compilados sí incorporan el contenido usado al generarlos.

## Android

La portada nativa tiene tres accesos. **Álbum** y **Carta** muestran la edición incluida sin activar el navegador. **Viaje interactivo** abre la experiencia completa, donde puedes importar un JSON, jugar, ver la tarjeta opcional y escuchar una nota de voz. Si Android detiene el proceso de WebView, la aplicación intenta volver a la portada nativa.

El lector directo abre los textos y las 16 imágenes originales de la compilación. Para ver las ediciones importadas posteriormente, entra en el viaje. Para actualizar también la lectura directa, incorpora tu JSON al respaldo, vuelve a generar los recursos y compila. En la demo, el lector directo muestra un título por postal. Los paisajes vectoriales se ven en el modo interactivo.

1. Genera los archivos antes de abrir la carpeta en Android Studio. La configuración usa SDK 35, JDK 17 y el complemento de Android 8.8.2. Para compilar por terminal, usa Gradle 8.10.2 instalado localmente. Este proyecto no incluye el wrapper.
2. Ejecuta `gradle :app:assembleDebug`. Encontrarás la prueba local en `app/build/outputs/apk/debug/app-debug.apk`. Puedes verificar sus recursos con `python3 comprobar.py app/build/outputs/apk/debug/app-debug.apk`.
3. Prueba las tres estaciones, la foto enfocada, el sobre y la importación del JSON sin conexión. La aplicación usa WebView y requiere Android 9 o posterior con WebView actualizado.
4. Para distribuir una compilación propia, elige tu identificador y conserva la clave de firma y sus contraseñas fuera de Git. Una firma distinta puede impedir instalarla encima de otra versión. Guarda tu viaje antes de desinstalar.

La demo usa un identificador terminado en `.demo`. Tras cambiar de modo, sincroniza Gradle antes de volver a compilar.

## iPhone y iPad

La carpeta `apple/` contiene un proyecto de Xcode con SwiftUI y WebKit. Lee el HTML local generado y confirma las sustituciones de datos mediante un diálogo nativo. El destino inicial es iOS y iPadOS 16 o posterior. La compilación y validación en Xcode quedan pendientes.

1. Genera la edición deseada. Abre `apple/Estacion28.xcodeproj` en tu Mac. Elige el esquema Estacion28 y un simulador de iPhone o iPad.
2. Ejecuta la app y revisa ambas orientaciones, la importación desde Archivos, el audio, el guardado y el regreso desde segundo plano.
3. Para un dispositivo físico configura tu equipo de desarrollo y un identificador de app propio en Signing & Capabilities. El identificador propuesto no está reservado.
4. Para distribuir, utiliza material autorizado y sin datos personales de terceros. Revisa la funcionalidad, la privacidad y los requisitos actuales antes de archivar y validar la app en Xcode. La subida a App Store Connect y la revisión de Apple son pasos independientes.

Consulta la [guía de distribución de Apple](https://developer.apple.com/documentation/xcode/distributing-your-app-for-beta-testing-and-releases) y la [sección 4.2 de las reglas de revisión](https://developer.apple.com/app-store/review/guidelines/#minimum-functionality).

## Privacidad

`.gitignore` excluye la carpeta privada, el contenido generado, viajes, archivos de firma y paquetes. Antes de publicar, revisa `git status --short` y `git diff --cached --stat`. Evita añadir archivos con la opción de forzar. Cualquier persona con los HTML, el APK o el ZIP personales puede ver sus contenidos. Las tipografías se distribuyen con las licencias OFL de `web/`.
