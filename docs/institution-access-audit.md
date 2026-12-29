# Instituciones y accesos

## Inventario

Ejecutar `npm run access:audit` desde la raíz regenera [el inventario](platform-access-inventory.json). Incluye 409 módulos del catálogo, 100 perfiles institucionales y 100 perfiles de rol. Registra las comparaciones directas que despachan módulos, funciones y controles de interfaz por archivo, llamadas a datos y rutas del servidor con sus líneas. Los identificadores y descripciones provienen del código de la plataforma.

El análisis es estático: 257 módulos tienen despacho directo localizado; otros usan listas, renderizadores compartidos o rutas dinámicas. Los controles están asociados al archivo, no necesariamente a un módulo individual. No se puede inferir de forma fiable el significado de todos los controles dinámicos. El inventario no contiene datos personales de producción. El directorio público consultado durante esta revisión devolvió cero instituciones; no hubo una sesión administrativa de producción para auditar usuarios privados. La propuesta del panel consulta las inscripciones aprobadas de la institución seleccionada con autorización del servidor.

## Hallazgos

* `SportProContext` resolvía roles, perfiles AX-02 y excepciones en el navegador; la visibilidad de módulos no constituye autorización de datos.
* El catálogo institucional AX-01 y el catálogo AX-02 ya describen perfiles, sectores, ámbitos y restricciones clínicas. Se reutilizan para preparar propuestas de migración.
* Las copias de `cloudDocuments` son documentos completos por usuario e institución. No permiten aplicar permisos por registro dentro del documento; una autorización de almacén completo es independiente de los permisos de función.
* Evaluación Física PRO usa perfiles, protocolos y evaluaciones. Con política activa, el servidor controla lectura, creación, edición, exportación y alcance por registro; conserva versiones y registra consultas y exportaciones. Sin política activa mantiene el transporte anterior.
* Otros módulos todavía usan combinaciones de Firestore directo, almacenamiento local y rutas heredadas. Las reglas antiguas no interpretan la nueva política. La navegación y las copias de nube sí consultan la política, pero esto **no garantiza** aislamiento granular de esos datos por sus vías anteriores. No activar políticas para datos sensibles en esos módulos hasta completar su migración y cerrar las vías anteriores. Los almacenes sin correspondencia y los medios sin ámbito se rechazan en la API de copias cuando hay política activa.

## Uso y migración

1. Abrir Administración Institucional 360° → Institución y permisos. El superadministrador puede consultar el directorio; los administradores institucionales gestionan su institución.
2. Revisar la actividad detectada, las actividades secundarias, departamentos y módulos. Se pueden guardar plantillas sin usuarios y cargar sus roles en un borrador.
3. Revisar los roles y sus acciones, usuarios, excepciones y alcances. La denegación explícita prevalece. Los roles de salud y finanzas no reciben acceso sensible automáticamente. Los permisos de almacén completo requieren una autorización separada.
4. Revisar la navegación simulada por usuario, los cambios y las advertencias. Aprobar con un motivo crea una versión. No se modifica la configuración anterior antes de la aprobación. La restauración prepara otra versión para revisar y aprobar.
5. Una invitación queda pendiente hasta que la persona accede con su cuenta y la acepta. El panel no crea contraseñas ni envía correos. Un usuario puede tener roles distintos en varias instituciones.
6. Para Evaluación Física PRO, asignar permisos de `perfiles`, `pruebas` y `protocolos` según corresponda. La importación del historial anterior requiere permisos de lectura y creación y una sesión Firebase autorizada. Se omiten conflictos y se conservan los originales.

## Límites de alcance

Los registros físicos actuales contienen identificadores de persona y recurso. Un alcance por equipo, departamento u otra dimensión que el registro no contiene se deniega. Para habilitarlo se debe vincular el registro con un directorio institucional confiable.

La integración de permisos por acción en cada pantalla y ruta heredada sigue pendiente. Antes de activar una política en producción, revisar las dependencias del inventario, comprobar las operaciones reales y migrar los datos de los módulos necesarios. La activación puede retirar navegación o bloquear escrituras de copias anteriores. No hay migración automática de datos privados ni de archivos multimedia.

## Verificación

`npx tsx --test tests/institutionAccess.test.ts tests/institutionAccessApi.test.ts` cubre propuestas para club, fútbol, dirección técnica, gimnasio y finanzas; acciones, denegaciones, alcance, aislamiento entre instituciones, invitaciones, conflictos, versiones y acceso a registros físicos. Las pruebas usan un directorio temporal y una API local. `npm run lint` comprueba tipos; `npm run build` compila la interfaz.
