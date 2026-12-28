# SPORTPRO y Firebase

El proyecto configurado es `sportpro-universe`. Firestore `(default)` está creado en `southamerica-east1` (São Paulo).

## Datos de la aplicación

El panel **Nube** de la aplicación muestra el estado de la sesión Firebase, los errores y las copias locales pendientes. Cuando hay una sesión Firebase y la lectura de la nube está disponible, los módulos conectados guardan cambios por institución en `local_data_v1`. Cada copia se escribe por partes y se publica con una revisión para detectar cambios simultáneos.

Las copias locales preexistentes requieren elegir su destino en el panel. **Subir áreas sin copia en la nube** solo importa áreas nuevas. Si ambas copias difieren, el panel permite elegir una; usar la nube conserva una copia local anterior. Después de elegir la nube, la página se recarga para que las vistas lean los datos importados.

El puente cubre las claves de institución enumeradas en `src/lib/cloudLocalStorage.ts`. Los módulos que ya tienen integración propia con Firestore conservan sus funciones existentes. No hay sincronización en vivo de todas las vistas abiertas: al entrar de nuevo se recuperan las copias disponibles.

## Pendiente

- Las nuevas cargas de VideoLab están preparadas para Firebase Storage. La consola del proyecto indica que Storage requiere el plan Blaze con facturación por uso. Hasta activarlo y contar con una sesión Firebase, estas cargas no funcionarán. No se activó facturación.
- Los videos existentes y otros archivos que `server.ts` guarda en disco todavía no se migraron. Los módulos que usan almacenamiento local como alternativa siguen dependiendo de ese almacenamiento. El puente de Firestore limita cada copia a 6 MB.
- Quedan datos locales fuera de las claves conectadas, incluidas preferencias personales y borradores. No se suben mediante este puente.
- La disponibilidad del guardado depende de la sesión y del acceso que tenga la aplicación al proyecto Firebase. Si falla, el panel muestra el error y conserva la copia local.
- No se han migrado datos reales ni activado facturación desde esta sesión.
