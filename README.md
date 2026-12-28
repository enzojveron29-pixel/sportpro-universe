# SPORTPRO UNIVERSE — uso local en Windows

1. Instala Node.js 22.12 o posterior si aún no lo tienes.
2. Abre `Abrir-SportPro.cmd` con doble clic.
3. Entra en http://localhost:3000. Mantén abierta la ventana del servidor mientras uses la app. Para detenerlo, presiona Ctrl+C.

La primera ejecución instala las dependencias y requiere conexión a Internet. También puedes ejecutar `npm install` y luego `npm run dev` desde esta carpeta.

La interfaz y el servidor se ejecutan en tu equipo. Las funciones conectadas a Firebase, Google y otros servicios externos siguen necesitando sus servicios y configuración correspondientes. El asistente local puede funcionar sin configurar Gemini u Ollama, según la configuración de la app.

## Sincronización con GitHub

Al ejecutar `Abrir-SportPro.cmd` o `npm run dev`, SPORTPRO inicia la sincronización del código con `origin/main`. Después de 30 segundos sin cambios, registra y envía los archivos del proyecto. La ventana debe permanecer abierta. Si hay cambios preparados manualmente, otra rama o un rechazo de GitHub, la sincronización se pausa o reintenta sin reemplazar cambios remotos.

GitHub guarda el código. Los datos de la aplicación se gestionan por separado en Firebase; consulta el panel **Nube** y `MIGRACION-CLOUD.md` para ver qué datos están pendientes.
