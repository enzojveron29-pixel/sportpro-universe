# SPORTPRO en Supabase y Vercel

La app conserva el modo local. Si el servidor recibe `SUPABASE_DATABASE_URL` o `POSTGRES_URL`, usa PostgreSQL para instituciones, inscripciones, planes, asistencia, pantalla inicial, equivalencias e historial de importaciones.

Las copias de los almacenes de áreas compatibles se sincronizan con Supabase por usuario e institución. Las copias anteriores de Firebase o del navegador quedan pendientes de elección en el menú **Nube**. Esta sincronización guarda copias personales; la colaboración de algunos módulos sigue usando sus integraciones anteriores.

Los nuevos archivos de planificación y VideoLab se guardan por fragmentos en Supabase, con un límite de 50 MB por archivo. Se abren desde la misma cuenta que los subió. El espacio utilizado cuenta para la cuota de la base de datos. El chat compartido, algunos registros directos de Firestore y otros archivos todavía requieren adaptación para Vercel.

## Preparar la base

1. En el proyecto de Supabase, obtené la cadena de conexión PostgreSQL del panel de conexión. Guardala como `SUPABASE_DATABASE_URL` en un archivo `.env` local. No la pegues en el chat ni la subas a GitHub.
2. Ejecutá `npm run supabase:setup` para crear las tablas de SPORTPRO.
3. Si querés copiar los cinco archivos existentes de `.registration_data` a Supabase, ejecutá `npm run supabase:setup -- --import-local`. Esto envía sus datos al proyecto configurado. Las copias que ya existan en Supabase se conservan. Los archivos locales no se eliminan.
4. Para usar Supabase en el servidor local, iniciá la app después de preparar la base. Sin la variable, continúa usando los archivos locales.

## Vercel

Importá `enzojveron29-pixel/sportpro-universe` desde GitHub como proyecto Vite. En las variables de entorno del proyecto agregá `SUPABASE_DATABASE_URL` con la misma conexión. Luego desplegá desde `main`. No uses un nombre con prefijo `VITE_` para esa variable.

La integración oficial de Supabase con Vercel también puede proporcionar `POSTGRES_URL`; SPORTPRO reconoce esa variable si no está definida `SUPABASE_DATABASE_URL`.

Los planes gratuitos tienen límites de uso y condiciones propias. Supabase puede pausar proyectos gratuitos con poca actividad. Vercel Hobby está sujeto a sus condiciones de uso; revisá si tu uso es elegible antes de publicar. No se activan planes pagos desde este código.

La publicación de la interfaz no migra automáticamente las copias locales de cada navegador ni los archivos multimedia. Las funciones que dependen de ellos pueden no funcionar en una instalación alojada hasta completar su adaptación.
# Publicación automática desde esta PC

Al abrir SPORTPRO localmente, `scripts/vercel-sync.mjs` consulta la rama `main` de GitHub y publica sus cambios en el proyecto `sportpro-universe-app` de Vercel. Usa la sesión de Vercel de esta PC. Solo publica archivos del commit remoto.

La publicación funciona mientras el proceso esté abierto y esta PC tenga conexión. El enlace directo de Vercel con GitHub sigue pendiente porque Vercel no reconoce acceso de escritura al repositorio.
