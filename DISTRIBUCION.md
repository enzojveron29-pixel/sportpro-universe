# SPORTPRO UNIVERSE para escritorio y Android

Los instaladores publicados aquí abren la aplicación alojada en Vercel. Necesitan conexión a internet; las cuentas y archivos nuevos se guardan en los servicios cloud configurados por la app.

- Windows x64: `release/windows/SPORTPRO-UNIVERSE-Windows-1.0.0-Setup.exe`.
- Android: `android/app-release-signed.apk` (Android 7.0 o posterior).
- Google Play: `android/app-release-bundle.aab`.

El archivo `public/.well-known/assetlinks.json` permite que Android verifique el dominio para mostrar la app sin la barra del navegador. La ruta debe quedar publicada en `https://sportpro-universe.vercel.app/.well-known/assetlinks.json`.

La clave de firma queda fuera del repositorio en `%USERPROFILE%\.bubblewrap\keys\sportpro-release.keystore`. Su contraseña está cifrada para la cuenta actual de Windows en `sportpro-password.dpapi`. Hay que conservar ambos archivos para firmar futuras actualizaciones. `npm run android:build` recompila la APK y el AAB en esta misma cuenta de Windows.

El instalador de Windows no tiene certificado comercial de firma, por lo que Windows puede mostrar el aviso de editor no identificado. Para publicar el AAB en Google Play, Play App Signing usará su propio certificado; habrá que agregar la huella que entregue Play al archivo `assetlinks.json`.
