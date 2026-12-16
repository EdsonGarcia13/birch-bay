# Birch Bay · Archipiélago

Juego original de construcción en primera y tercera persona. Funciona en el navegador y como aplicación local para Android. La publicación de Sites conserva su propio control de acceso.

## Cómo jugar

- Mueve el círculo izquierdo y arrastra el paisaje con otro dedo para mirar. Toca Volar para explorar desde arriba.
- En Mochila elige entre 52 materiales ilimitados y superficies de 1×1, 3×3 o 5×5. Mantén pulsado Poner o Picar para repetir. Puedes deshacer las últimas 80 acciones durante la sesión.
- En Monturas y barcos puedes elegir caballo, zorro, tigre, oso polar, venado, panda, llama o dragón. Al invocarlo, ya vas montado. También puedes montar animales cercanos de esas especies.
- Invoca un bote, un velero o una lancha para salir al mar. Desliza el dedo para girar, usa el control izquierdo para avanzar y desembarca junto a la costa.
- El mapa permite viajar a nueve destinos. Explora un mundo de 321 × 321 bloques con 14 estrellas. Las construcciones llegan al nivel 96.
- En computadora usa WASD, espacio, Mayús, F, E, Q y R. Escape abre o cierra los menús.
- En Monturas y barcos abre Aventura y herramientas para invocar criaturas de fantasía. Al elegir un bloque vuelves a construir.

Los cambios y las estrellas se guardan localmente. Se mantienen las claves de guardado web anteriores. El espacio depende del dispositivo. El APK tiene su propio mundo, separado de los datos del navegador. Las monturas invocadas duran una sesión. Borrar los datos de la app o desinstalarla elimina su partida.

## Desarrollo

Con Node.js 22 o superior y npm ejecuta en este orden

```sh
npm ci
npm test
npm run dev
```

Para generar la web y el paquete sin conexión ejecuta `npm run build`.

## Android

El APK incluye la compilación web completa. Requiere Android 8 o posterior y Android System WebView actualizado. No solicita permisos de red, archivos ni ubicación.

Para compilar en Windows usa PowerShell 7.4 o posterior, JDK 21, Android SDK Platform 35 y Build Tools 35.0.0. Tras compilar la web, configura JAVA_HOME y ANDROID_HOME. Elige una ruta privada fuera del repositorio para la clave y conserva la contraseña para futuras actualizaciones.

```powershell
$env:BIRCH_SIGNING_PASSWORD = Read-Host 'Contraseña de firma' -MaskInput
./android/build.ps1 -Tools "$env:ANDROID_HOME/build-tools/35.0.0" -AndroidJar "$env:ANDROID_HOME/platforms/android-35/android.jar" -KeyStore "C:/claves/birchbay.p12" -Apk "$PWD/Birch-Bay.apk"
```

El script crea la clave si hace falta, comprueba el contenido y verifica la firma. Para instalar sobre una versión anterior se necesita la misma clave.
