import type { BulkImportModuleId, BulkImportModuleSchema } from './types';

export const BULK_IMPORT_SCHEMAS: Record<BulkImportModuleId, BulkImportModuleSchema> = {
  padron_central: {
    id: 'padron_central',
    title: 'Padrón Central Unificado',
    shortLabel: 'Padrón Central',
    description:
      'Importa deportistas, cuerpo técnico, personal, directivos y familias con clasificación multi-disciplina, asignación de categorías y vinculación automática al dossier y pasaporte.',
    domainGroup: 'Personas & Familias',
    supportsMixedDisciplines: true,
    dedupeKeys: ['dni', 'email', 'legajoCode', 'fullName+category'],
    relationTargets: ['Padrón Central', 'Dossier Privado', 'Grupo Familiar', 'Categoría & Disciplina'],
    fields: [
      { key: 'fullName', label: 'Nombre y Apellido', required: true, type: 'text', synonyms: ['nombre', 'apellido y nombre', 'nombre completo', 'persona', 'apellidoynombre', 'full name', 'nombre y apellido'], exampleValue: 'Mateo Fernández' },
      { key: 'dni', label: 'DNI / Documento', required: true, type: 'dni', synonyms: ['dni', 'documento', 'nro documento', 'doc', 'cedula', 'pasaporte', 'id documento'], exampleValue: '46123456' },
      { key: 'birthDateISO', label: 'Fecha de Nacimiento', type: 'date', synonyms: ['fecha de nacimiento', 'nacimiento', 'fecha nac', 'f nac', 'dob', 'birth date'], exampleValue: '2009-05-14' },
      { key: 'phone', label: 'Teléfono', type: 'phone', synonyms: ['telefono', 'celular', 'cel', 'tel', 'whatsapp', 'movil', 'phone'], exampleValue: '+54 9 11 5555-1200' },
      { key: 'email', label: 'Email', type: 'email', synonyms: ['email', 'correo', 'mail', 'e-mail', 'correo electronico'], exampleValue: 'mateo.fernandez@club.ar' },
      { key: 'profileKind', label: 'Directorio / Perfil', type: 'enum', enumValues: ['Deportista', 'Socio Gym', 'Cuerpo Técnico', 'Staff Salud', 'Directivo / Admin', 'Padre/Tutor'], synonyms: ['directorio', 'perfil', 'tipo perfil', 'profile kind', 'segmento', 'tipo persona'], exampleValue: 'Deportista' },
      { key: 'roleTag', label: 'Rol Institucional', type: 'catalog_role', catalogTarget: 'role', synonyms: ['rol', 'rol institucional', 'funcion', 'cargo', 'role', 'perfil ax02'], exampleValue: 'Atleta/Deportista' },
      { key: 'legajoCode', label: 'Matrícula / Legajo', type: 'text', synonyms: ['matricula', 'legajo', 'codigo', 'nro socio', 'carnet', 'id socio'], exampleValue: 'ATH-2401' },
      { key: 'sedeName', label: 'Sede / Sucursal', type: 'catalog_sede', catalogTarget: 'sede', synonyms: ['sede', 'sucursal', 'filial', 'branch', 'predio'], exampleValue: 'Sede Central' },
      { key: 'status', label: 'Estado Operativo', type: 'enum', enumValues: ['Habilitado', 'Activo', 'Rehabilitación', 'Diferenciado', 'Lesionado', 'Suspendido', 'Inactivo'], synonyms: ['estado', 'estado operativo', 'situacion', 'status'], exampleValue: 'Habilitado' },
      { key: 'expiresAtISO', label: 'Vencimiento de Acceso', type: 'date', synonyms: ['vencimiento', 'vencimiento acceso', 'expira', 'vigencia hasta', 'vencimiento credencial'], exampleValue: '2026-12-31' },
      { key: 'primaryDiscipline', label: 'Disciplina', type: 'catalog_discipline', catalogTarget: 'discipline', synonyms: ['disciplina', 'deporte', 'actividad', 'rama', 'sport'], exampleValue: 'Fútbol' },
      { key: 'categoryName', label: 'Categoría', type: 'catalog_category', catalogTarget: 'category', synonyms: ['categoria', 'division', 'plantel', 'nivel', 'category'], exampleValue: 'Sub-17' },
      { key: 'groupName', label: 'Grupo / Equipo', type: 'catalog_group', catalogTarget: 'group', synonyms: ['grupo', 'equipo', 'comision', 'subgrupo', 'escuelita'], exampleValue: 'Equipo A' },
      { key: 'positionOrSpecialty', label: 'Posición / Especialidad', type: 'text', synonyms: ['posicion', 'especialidad', 'puesto', 'cargo tecnico'], exampleValue: 'Volante Central' },
      { key: 'jerseyNumber', label: 'Dorsal / Camiseta', type: 'text', synonyms: ['dorsal', 'camiseta', 'numero', 'nro camiseta'], exampleValue: '8' },
      { key: 'guardianName', label: 'Responsable Legal / Tutor', type: 'text', synonyms: ['responsable', 'responsable legal', 'tutor', 'padre', 'madre', 'apoderado'], exampleValue: 'Laura Fernández' },
      { key: 'guardianDni', label: 'DNI Responsable', type: 'dni', synonyms: ['dni tutor', 'dni responsable', 'documento tutor'], exampleValue: '28445123' },
      { key: 'guardianPhone', label: 'Teléfono Responsable', type: 'phone', synonyms: ['telefono tutor', 'tel responsable', 'celular tutor'], exampleValue: '+54 9 11 4444-8900' },
      { key: 'guardianEmail', label: 'Email Responsable', type: 'email', synonyms: ['email tutor', 'correo tutor', 'mail responsable'], exampleValue: 'laura.f@mail.com' },
      { key: 'guardianRelation', label: 'Parentesco', type: 'text', synonyms: ['parentesco', 'vinculo', 'relacion'], exampleValue: 'Madre' },
      { key: 'address', label: 'Domicilio', type: 'text', synonyms: ['domicilio', 'direccion', 'calle', 'barrio'], exampleValue: 'Av. Libertador 1450' },
      { key: 'medicalBadge', label: 'Estado Apto Médico', type: 'enum', enumValues: ['Vigente', 'Próximo a vencer', 'Vencido', 'Pendiente'], synonyms: ['apto', 'apto medico', 'estado medico', 'salud'], exampleValue: 'Vigente' },
      { key: 'feeStatus', label: 'Estado Cuota', type: 'enum', enumValues: ['Al día', 'Próxima a vencer', 'Vence hoy', 'Pendiente', 'Becado'], synonyms: ['cuota', 'estado cuota', 'tesoreria', 'arancel'], exampleValue: 'Al día' },
      { key: 'bloodType', label: 'Grupo Sanguíneo', type: 'text', synonyms: ['grupo sanguineo', 'sangre', 'factor'], exampleValue: 'O+' },
      { key: 'medicalInsurance', label: 'Obra Social / Prepaga', type: 'text', synonyms: ['obra social', 'prepaga', 'cobertura', 'seguro medico'], exampleValue: 'OSDE' },
      { key: 'allergies', label: 'Alergias / Observaciones Médicas', type: 'text', synonyms: ['alergias', 'observaciones medicas', 'antecedentes'], exampleValue: 'Ninguna conocida' },
    ],
  },

  deportistas: {
    id: 'deportistas',
    title: 'Plantel y Deportistas',
    shortLabel: 'Deportistas',
    description:
      'Alta y actualización masiva de deportistas clasificados automáticamente por disciplina, categoría, grupo, sede y responsable legal si son menores.',
    domainGroup: 'Personas & Familias',
    supportsMixedDisciplines: true,
    dedupeKeys: ['dni', 'email', 'legajoCode', 'fullName+category'],
    relationTargets: ['Padrón Central (Deportista)', 'Categoría & Grupo', 'Tutor Legal'],
    fields: [
      { key: 'fullName', label: 'Nombre y Apellido', required: true, type: 'text', synonyms: ['nombre', 'deportista', 'atleta', 'jugador', 'nombre completo', 'nombre y apellido'], exampleValue: 'Lucía Gómez' },
      { key: 'dni', label: 'DNI', required: true, type: 'dni', synonyms: ['dni', 'documento', 'doc', 'cedula'], exampleValue: '47321987' },
      { key: 'birthDateISO', label: 'Fecha de Nacimiento', type: 'date', synonyms: ['fecha nacimiento', 'nacimiento', 'f nac', 'dob'], exampleValue: '2011-08-22' },
      { key: 'primaryDiscipline', label: 'Disciplina', required: true, type: 'catalog_discipline', catalogTarget: 'discipline', synonyms: ['disciplina', 'deporte', 'actividad', 'sport'], exampleValue: 'Hockey' },
      { key: 'categoryName', label: 'Categoría', required: true, type: 'catalog_category', catalogTarget: 'category', synonyms: ['categoria', 'division', 'edad', 'plantel'], exampleValue: 'Sub-15' },
      { key: 'groupName', label: 'Grupo / Equipo', type: 'catalog_group', catalogTarget: 'group', synonyms: ['grupo', 'equipo', 'tira', 'comision'], exampleValue: 'Tira A' },
      { key: 'sedeName', label: 'Sede', type: 'catalog_sede', catalogTarget: 'sede', synonyms: ['sede', 'sucursal', 'predio'], exampleValue: 'Sede Norte' },
      { key: 'positionOrSpecialty', label: 'Posición', type: 'text', synonyms: ['posicion', 'puesto', 'rol en cancha'], exampleValue: 'Delantera' },
      { key: 'jerseyNumber', label: 'Dorsal', type: 'text', synonyms: ['dorsal', 'camiseta', 'numero'], exampleValue: '11' },
      { key: 'squadRole', label: 'Rol Deportivo', type: 'enum', enumValues: ['Titular', 'Rotación / Suplente', 'Capitán', 'Reserva / Juvenil'], synonyms: ['rol deportivo', 'condicion', 'jerarquia'], exampleValue: 'Titular' },
      { key: 'legajoCode', label: 'Matrícula / Legajo', type: 'text', synonyms: ['matricula', 'legajo', 'nro socio'], exampleValue: 'DEP-1089' },
      { key: 'status', label: 'Estado Deportivo', type: 'enum', enumValues: ['Habilitado', 'Activo', 'Rehabilitación', 'Diferenciado', 'Lesionado', 'Suspendido', 'Inactivo'], synonyms: ['estado', 'estado deportivo', 'habilitacion'], exampleValue: 'Habilitado' },
      { key: 'phone', label: 'Teléfono', type: 'phone', synonyms: ['telefono', 'celular', 'whatsapp'], exampleValue: '+54 9 11 6677-1122' },
      { key: 'email', label: 'Email', type: 'email', synonyms: ['email', 'correo'], exampleValue: 'lucia.gomez@club.ar' },
      { key: 'guardianName', label: 'Responsable / Tutor', type: 'text', synonyms: ['tutor', 'responsable', 'padre', 'madre'], exampleValue: 'Martín Gómez' },
      { key: 'guardianPhone', label: 'Teléfono Tutor', type: 'phone', synonyms: ['tel tutor', 'telefono responsable'], exampleValue: '+54 9 11 5500-2200' },
      { key: 'medicalBadge', label: 'Apto Médico', type: 'enum', enumValues: ['Vigente', 'Próximo a vencer', 'Vencido', 'Pendiente'], synonyms: ['apto medico', 'apto', 'certificado medico'], exampleValue: 'Vigente' },
    ],
  },

  familias: {
    id: 'familias',
    title: 'Familias, Integrantes y Responsables',
    shortLabel: 'Familias',
    description:
      'Crea o vincula grupos familiares, responsables/tutores, integrantes menores, domicilios, contactos de retiro y enlaces automáticos al Padrón Central.',
    domainGroup: 'Personas & Familias',
    supportsMixedDisciplines: true,
    dedupeKeys: ['guardianDni+dependentDni', 'familyTitle+guardianDni', 'guardianEmail'],
    relationTargets: ['Grupo Familiar', 'Responsable / Tutor', 'Integrantes en Padrón', 'Autorizados Retiro'],
    fields: [
      { key: 'familyTitle', label: 'Grupo Familiar', required: true, type: 'text', synonyms: ['grupo familiar', 'familia', 'apellido familia', 'nucleo familiar'], exampleValue: 'Familia Fernández' },
      { key: 'guardianName', label: 'Responsable / Tutor', required: true, type: 'text', synonyms: ['responsable', 'tutor', 'padre', 'madre', 'nombre tutor', 'apoderado'], exampleValue: 'Laura Fernández' },
      { key: 'guardianDni', label: 'DNI Responsable', required: true, type: 'dni', synonyms: ['dni responsable', 'dni tutor', 'documento tutor'], exampleValue: '28445123' },
      { key: 'relation', label: 'Parentesco', type: 'text', synonyms: ['parentesco', 'relacion', 'vinculo'], exampleValue: 'Madre' },
      { key: 'guardianPhone', label: 'Teléfono Responsable', type: 'phone', synonyms: ['telefono', 'telefono tutor', 'celular', 'whatsapp'], exampleValue: '+54 9 11 4444-8900' },
      { key: 'guardianEmail', label: 'Email Responsable', type: 'email', synonyms: ['email', 'email tutor', 'correo'], exampleValue: 'laura.f@mail.com' },
      { key: 'address', label: 'Domicilio', type: 'text', synonyms: ['domicilio', 'direccion', 'calle'], exampleValue: 'Av. Libertador 1450' },
      { key: 'dependentName', label: 'Integrante / Deportista a Cargo', required: true, type: 'catalog_person', catalogTarget: 'person', synonyms: ['integrante', 'hijo', 'hija', 'menor', 'deportista', 'a cargo', 'integrante familiar'], exampleValue: 'Mateo Fernández' },
      { key: 'dependentDni', label: 'DNI Integrante', type: 'dni', synonyms: ['dni integrante', 'dni hijo', 'dni menor', 'dni deportista'], exampleValue: '46123456' },
      { key: 'dependentBirthDate', label: 'Fecha Nac. Integrante', type: 'date', synonyms: ['fecha nacimiento integrante', 'nacimiento hijo', 'nacimiento menor'], exampleValue: '2010-03-19' },
      { key: 'dependentDiscipline', label: 'Disciplina Integrante', type: 'catalog_discipline', catalogTarget: 'discipline', synonyms: ['disciplina', 'deporte integrante'], exampleValue: 'Fútbol' },
      { key: 'dependentCategory', label: 'Categoría Integrante', type: 'catalog_category', catalogTarget: 'category', synonyms: ['categoria', 'categoria integrante'], exampleValue: 'Sub-15' },
      { key: 'pickupName', label: 'Autorizado Retiro', type: 'text', synonyms: ['autorizado retiro', 'retira', 'tercero autorizado'], exampleValue: 'Carlos Pérez' },
      { key: 'pickupDni', label: 'DNI Autorizado Retiro', type: 'dni', synonyms: ['dni retiro', 'dni autorizado'], exampleValue: '30112233' },
      { key: 'pickupPhone', label: 'Tel. Autorizado Retiro', type: 'phone', synonyms: ['telefono retiro', 'tel autorizado'], exampleValue: '+54 9 11 3322-4455' },
    ],
  },

  documentacion_pasaporte: {
    id: 'documentacion_pasaporte',
    title: 'Documentación y Pasaporte Institucional',
    shortLabel: 'Documentación',
    description:
      'Registra documentos en los legajos y pasaportes digitales de cada persona vinculada al Padrón Central, actualizando alertas y vencimientos.',
    domainGroup: 'Personas & Familias',
    supportsMixedDisciplines: false,
    dedupeKeys: ['personDni+docType+title', 'personName+docType+title'],
    relationTargets: ['Persona Titular en Padrón', 'Dossier Privado', 'Pasaporte Digital'],
    fields: [
      { key: 'personName', label: 'Persona Titular', required: true, type: 'catalog_person', catalogTarget: 'person', synonyms: ['persona', 'titular', 'nombre', 'deportista', 'socio'], exampleValue: 'Mateo Fernández' },
      { key: 'personDni', label: 'DNI Titular', type: 'dni', synonyms: ['dni', 'documento', 'dni titular'], exampleValue: '46123456' },
      { key: 'docType', label: 'Tipo de Documento', required: true, type: 'enum', enumValues: ['DNI', 'Apto Médico', 'Autorización', 'Contrato', 'Pase', 'Seguro', 'Otro'], synonyms: ['tipo documento', 'tipo', 'documento', 'clase'], exampleValue: 'Apto Médico' },
      { key: 'title', label: 'Título / Descripción Documento', required: true, type: 'text', synonyms: ['titulo', 'descripcion', 'nombre documento', 'observacion'], exampleValue: 'Apto Médico Anual 2026' },
      { key: 'docNumber', label: 'Número / Código Documental', type: 'text', synonyms: ['numero', 'nro', 'codigo', 'identificacion', 'matricula medica'], exampleValue: 'AM-2026-8841' },
      { key: 'issuedAtISO', label: 'Fecha de Emisión', type: 'date', synonyms: ['emision', 'fecha emision', 'emitido'], exampleValue: '2026-03-01' },
      { key: 'expiresAtISO', label: 'Fecha de Vencimiento', type: 'date', synonyms: ['vencimiento', 'fecha vencimiento', 'expira', 'vigencia'], exampleValue: '2027-03-01' },
      { key: 'verified', label: 'Estado Verificado', type: 'enum', enumValues: ['Verificado', 'Pendiente', 'Vencido', 'Observado'], synonyms: ['estado', 'verificado', 'validacion'], exampleValue: 'Verificado' },
      { key: 'fileRef', label: 'Archivo / Enlace Documental', type: 'text', synonyms: ['archivo', 'url', 'ruta', 'adjunto', 'file'], exampleValue: 'doc://apto_2026_mateo.pdf' },
      { key: 'notes', label: 'Observaciones', type: 'text', synonyms: ['observaciones', 'notas', 'detalle'], exampleValue: 'Emitido por cardiología del club' },
    ],
  },

  inscripciones: {
    id: 'inscripciones',
    title: 'Inscripciones y Matrículas',
    shortLabel: 'Inscripciones',
    description:
      'Procesa inscripciones masivas asociando persona, disciplina, categoría, plan/período y sincronización automática con Padrón y Familias.',
    domainGroup: 'Operación Diaria',
    supportsMixedDisciplines: true,
    dedupeKeys: ['dni+discipline+category', 'email+discipline'],
    relationTargets: ['Legajo Inscripción', 'Padrón Central', 'Grupo Familiar', 'Plan de Cuota'],
    fields: [
      { key: 'fullName', label: 'Persona / Inscripto', required: true, type: 'text', synonyms: ['persona', 'nombre', 'inscripto', 'deportista', 'nombre y apellido'], exampleValue: 'Sofía Martínez' },
      { key: 'dni', label: 'DNI', required: true, type: 'dni', synonyms: ['dni', 'documento'], exampleValue: '48221334' },
      { key: 'birthDateISO', label: 'Fecha de Nacimiento', type: 'date', synonyms: ['nacimiento', 'fecha nacimiento'], exampleValue: '2012-07-09' },
      { key: 'email', label: 'Email', type: 'email', synonyms: ['email', 'correo'], exampleValue: 'sofia.m@mail.com' },
      { key: 'phone', label: 'Teléfono', type: 'phone', synonyms: ['telefono', 'celular', 'whatsapp'], exampleValue: '+54 9 11 6611-2233' },
      { key: 'discipline', label: 'Disciplina / Actividad', required: true, type: 'catalog_discipline', catalogTarget: 'discipline', synonyms: ['disciplina', 'actividad', 'deporte'], exampleValue: 'Natación' },
      { key: 'category', label: 'Categoría', required: true, type: 'catalog_category', catalogTarget: 'category', synonyms: ['categoria', 'nivel', 'division'], exampleValue: 'Infantiles' },
      { key: 'groupName', label: 'Grupo / Turno', type: 'catalog_group', catalogTarget: 'group', synonyms: ['grupo', 'turno', 'horario', 'comision'], exampleValue: 'Turno Tarde' },
      { key: 'planName', label: 'Plan / Período', type: 'catalog_plan', catalogTarget: 'plan', synonyms: ['plan', 'periodo', 'ciclo', 'arancel'], exampleValue: 'Mensual' },
      { key: 'season', label: 'Temporada', type: 'text', synonyms: ['temporada', 'anio', 'ciclo lectivo'], exampleValue: '2026' },
      { key: 'status', label: 'Estado de Inscripción', type: 'enum', enumValues: ['Habilitado', 'Pendiente Documentación', 'Revisión Médica', 'Borrador', 'Becado / Bonificado'], synonyms: ['estado', 'estado inscripcion'], exampleValue: 'Habilitado' },
      { key: 'enrollmentDateISO', label: 'Fecha de Inscripción', type: 'date', synonyms: ['fecha inscripcion', 'fecha alta', 'fecha'], exampleValue: '2026-03-10' },
      { key: 'tutorName', label: 'Tutor / Responsable', type: 'text', synonyms: ['tutor', 'responsable', 'padre', 'madre'], exampleValue: 'Andrea Martínez' },
      { key: 'tutorPhone', label: 'Tel. Tutor', type: 'phone', synonyms: ['telefono tutor', 'tel responsable'], exampleValue: '+54 9 11 4455-7788' },
    ],
  },

  asistencias: {
    id: 'asistencias',
    title: 'Asistencias y Presentismo',
    shortLabel: 'Asistencias',
    description:
      'Registra listas masivas de asistencia por fecha, horario, disciplina, categoría y estado, vinculando cada marca con el deportista real.',
    domainGroup: 'Operación Diaria',
    supportsMixedDisciplines: true,
    dedupeKeys: ['personName+dateISO+discipline', 'dni+dateISO+discipline'],
    relationTargets: ['Planilla de Asistencia', 'Padrón Central'],
    fields: [
      { key: 'personName', label: 'Persona / Deportista', required: true, type: 'catalog_person', catalogTarget: 'person', synonyms: ['persona', 'nombre', 'deportista', 'alumno', 'jugador'], exampleValue: 'Mateo Fernández' },
      { key: 'dni', label: 'DNI / Legajo', type: 'dni', synonyms: ['dni', 'documento', 'legajo', 'codigo'], exampleValue: '46123456' },
      { key: 'discipline', label: 'Actividad / Disciplina', required: true, type: 'catalog_discipline', catalogTarget: 'discipline', synonyms: ['actividad', 'disciplina', 'deporte'], exampleValue: 'Fútbol' },
      { key: 'category', label: 'Categoría / Grupo', type: 'catalog_category', catalogTarget: 'category', synonyms: ['categoria', 'grupo', 'division'], exampleValue: 'Sub-17' },
      { key: 'dateISO', label: 'Fecha', required: true, type: 'date', synonyms: ['fecha', 'dia', 'fecha asistencia'], exampleValue: '2026-03-18' },
      { key: 'turnSlot', label: 'Horario / Turno', type: 'text', synonyms: ['horario', 'turno', 'hora', 'franja'], exampleValue: '18:00 - 19:30' },
      { key: 'mark', label: 'Estado de Asistencia', required: true, type: 'enum', enumValues: ['P', 'A', 'T', 'J', 'Presente', 'Ausente', 'Tardanza', 'Justificado'], synonyms: ['estado', 'asistencia', 'presente', 'marca'], exampleValue: 'Presente' },
      { key: 'professorName', label: 'Profesor / DT', type: 'text', synonyms: ['profesor', 'entrenador', 'dt', 'docente'], exampleValue: 'Carlos Bianchi' },
      { key: 'notes', label: 'Observaciones', type: 'text', synonyms: ['observaciones', 'notas', 'motivo'], exampleValue: 'Sesión completa' },
    ],
  },

  cuerpo_tecnico_rrhh: {
    id: 'cuerpo_tecnico_rrhh',
    title: 'Cuerpo Técnico, Profesionales y RRHH',
    shortLabel: 'RRHH y Staff',
    description:
      'Importa entrenadores, preparadores físicos, médicos, kinesiólogos y personal administrativo, creando su ficha RRHH y perfil en Padrón Central.',
    domainGroup: 'Personas & Familias',
    supportsMixedDisciplines: true,
    dedupeKeys: ['dni', 'email', 'cuil', 'legajoCode'],
    relationTargets: ['Legajo RRHH', 'Padrón Central (Staff)', 'Disciplina / Categoría'],
    fields: [
      { key: 'fullName', label: 'Nombre y Apellido', required: true, type: 'text', synonyms: ['nombre', 'nombre y apellido', 'profesional', 'empleado', 'staff'], exampleValue: 'Diego Latorre' },
      { key: 'dni', label: 'DNI', required: true, type: 'dni', synonyms: ['dni', 'documento'], exampleValue: '24556677' },
      { key: 'cuil', label: 'CUIL / CUIT', type: 'text', synonyms: ['cuil', 'cuit'], exampleValue: '20-24556677-4' },
      { key: 'roleTitle', label: 'Función / Puesto', required: true, type: 'catalog_role', catalogTarget: 'role', synonyms: ['funcion', 'puesto', 'rol', 'especialidad', 'cargo'], exampleValue: 'Entrenador / DT' },
      { key: 'department', label: 'Área / Departamento', type: 'enum', enumValues: ['Cuerpo Técnico', 'Salud & Ciencias', 'Gimnasio & Sala', 'Administración', 'Infraestructura & Seguridad'], synonyms: ['area', 'departamento', 'sector'], exampleValue: 'Cuerpo Técnico' },
      { key: 'discipline', label: 'Disciplina', type: 'catalog_discipline', catalogTarget: 'discipline', synonyms: ['disciplina', 'deporte'], exampleValue: 'Fútbol' },
      { key: 'assignedCategories', label: 'Categorías / Grupos Asignados', type: 'catalog_category', catalogTarget: 'category', synonyms: ['categoria', 'categorias', 'grupos', 'divisiones'], exampleValue: 'Sub-17, Sub-20' },
      { key: 'sedeName', label: 'Sede', type: 'catalog_sede', catalogTarget: 'sede', synonyms: ['sede', 'sucursal'], exampleValue: 'Sede Central' },
      { key: 'professionalLicense', label: 'Matrícula / Registro', type: 'text', synonyms: ['matricula', 'registro', 'licencia'], exampleValue: 'ATFA-4412' },
      { key: 'contractType', label: 'Modalidad Contractual', type: 'enum', enumValues: ['Relación de Dependencia', 'Monotributo / Honorarios', 'Por Hora Cátedra', 'Ad Honorem'], synonyms: ['contrato', 'modalidad'], exampleValue: 'Monotributo / Honorarios' },
      { key: 'status', label: 'Estado Institucional', type: 'enum', enumValues: ['Activo', 'En Licencia', 'Guardia Activa', 'Inactivo'], synonyms: ['estado'], exampleValue: 'Activo' },
      { key: 'email', label: 'Email', type: 'email', synonyms: ['email', 'correo'], exampleValue: 'diego.l@club.ar' },
      { key: 'phone', label: 'Teléfono', type: 'phone', synonyms: ['telefono', 'celular'], exampleValue: '+54 9 11 4000-1100' },
      { key: 'hireDateISO', label: 'Fecha de Ingreso', type: 'date', synonyms: ['fecha ingreso', 'alta'], exampleValue: '2025-02-01' },
    ],
  },

  disciplinas: {
    id: 'disciplinas',
    title: 'Disciplinas Deportivas',
    shortLabel: 'Disciplinas',
    description:
      'Crea o actualiza disciplinas deportivas institucionales con coordinador, modalidad, sede principal y cuota base.',
    domainGroup: 'Estructura Deportiva',
    supportsMixedDisciplines: false,
    dedupeKeys: ['code', 'name'],
    relationTargets: ['Catálogo de Disciplinas'],
    fields: [
      { key: 'name', label: 'Nombre de Disciplina', required: true, type: 'text', synonyms: ['disciplina', 'nombre', 'deporte', 'actividad'], exampleValue: 'Básquetbol' },
      { key: 'code', label: 'Código', type: 'text', synonyms: ['codigo', 'sigla', 'abreviatura'], exampleValue: 'BSQ' },
      { key: 'modality', label: 'Modalidad', type: 'enum', enumValues: ['Competitivo', 'Formativo', 'Alto Rendimiento', 'Recreativo / Salud'], synonyms: ['modalidad', 'tipo'], exampleValue: 'Competitivo' },
      { key: 'coordinator', label: 'Coordinador', type: 'text', synonyms: ['coordinador', 'responsable'], exampleValue: 'Juan Manuel' },
      { key: 'mainVenue', label: 'Sede / Espacio Principal', type: 'catalog_sede', catalogTarget: 'sede', synonyms: ['sede', 'cancha', 'espacio'], exampleValue: 'Microestadio Norte' },
      { key: 'defaultMonthlyFeeARS', label: 'Cuota Mensual Base', type: 'number', synonyms: ['cuota', 'arancel', 'precio', 'valor'], exampleValue: '28000' },
      { key: 'description', label: 'Descripción', type: 'text', synonyms: ['descripcion', 'detalle'], exampleValue: 'Disciplina federada formativa y superior' },
    ],
  },

  categorias: {
    id: 'categorias',
    title: 'Categorías y Divisiones',
    shortLabel: 'Categorías',
    description:
      'Carga masiva de categorías vinculadas automáticamente a su disciplina real, rango de edades, horarios, cupo máximo y profesor a cargo.',
    domainGroup: 'Estructura Deportiva',
    supportsMixedDisciplines: true,
    dedupeKeys: ['disciplineId+name', 'code'],
    relationTargets: ['Disciplina Real', 'Categoría / División'],
    fields: [
      { key: 'disciplineName', label: 'Disciplina', required: true, type: 'catalog_discipline', catalogTarget: 'discipline', synonyms: ['disciplina', 'deporte'], exampleValue: 'Fútbol' },
      { key: 'name', label: 'Nombre de Categoría', required: true, type: 'text', synonyms: ['categoria', 'nombre', 'division', 'nombre categoria'], exampleValue: 'Sub-17' },
      { key: 'code', label: 'Código', type: 'text', synonyms: ['codigo', 'id'], exampleValue: 'FUT-S17' },
      { key: 'level', label: 'Nivel', type: 'enum', enumValues: ['Inicial / Escuelita', 'Formativo', 'Competitivo', 'Alto Rendimiento', 'Libre / Fitness'], synonyms: ['nivel', 'etapa'], exampleValue: 'Competitivo' },
      { key: 'birthYearRange', label: 'Rango Años / Edades', type: 'text', synonyms: ['edades', 'anos', 'rango', 'cohorte'], exampleValue: '2009-2010' },
      { key: 'gender', label: 'Rama', type: 'enum', enumValues: ['Masculino', 'Femenino', 'Mixto'], synonyms: ['rama', 'sexo', 'genero'], exampleValue: 'Masculino' },
      { key: 'headCoach', label: 'Entrenador / Profesor / DT', type: 'text', synonyms: ['entrenador', 'profesor', 'dt', 'director tecnico'], exampleValue: 'Marcelo Gallardo' },
      { key: 'fitnessCoach', label: 'Preparador Físico', type: 'text', synonyms: ['preparador fisico', 'pf', 'fisico'], exampleValue: 'Pablo Dolce' },
      { key: 'assistantCoach', label: 'Ayudante Técnico', type: 'text', synonyms: ['ayudante', 'ayudante tecnico', 'asistente', 'asistente tecnico'], exampleValue: 'Matías Biscay' },
      { key: 'technicalStaff', label: 'Cuerpo Técnico Completo', type: 'text', synonyms: ['cuerpo tecnico', 'staff', 'kinesiologo', 'auxiliar', 'profesores'], exampleValue: 'Juan Pérez (DT); Ana Ruiz (Kinesiólogo); Luis Paz (Auxiliar)' },
      { key: 'scheduleSummary', label: 'Días y Horarios', type: 'text', synonyms: ['horarios', 'dias', 'cronograma'], exampleValue: 'Mar y Jue 18:00 hs' },
      { key: 'maxCapacity', label: 'Cupo Máximo', type: 'number', synonyms: ['cupo', 'capacidad', 'maximo'], exampleValue: '30' },
      { key: 'monthlyFeeARS', label: 'Arancel Mensual', type: 'number', synonyms: ['arancel', 'cuota', 'precio'], exampleValue: '32000' },
      { key: 'status', label: 'Estado', type: 'enum', enumValues: ['Abierta', 'Cupo Completo', 'En Pretemporada', 'Cerrada'], synonyms: ['estado'], exampleValue: 'Abierta' },
    ],
  },

  grupos: {
    id: 'grupos',
    title: 'Grupos, Tiras y Subcomisiones',
    shortLabel: 'Grupos',
    description:
      'Crea grupos operativos dentro de categorías y disciplinas existentes (ej. Equipo A, Turno Mañana, Tira B) con cupo y entrenador.',
    domainGroup: 'Estructura Deportiva',
    supportsMixedDisciplines: true,
    dedupeKeys: ['categoryId+name'],
    relationTargets: ['Disciplina Real', 'Categoría Real', 'Grupo / Subgrupo'],
    fields: [
      { key: 'disciplineName', label: 'Disciplina', required: true, type: 'catalog_discipline', catalogTarget: 'discipline', synonyms: ['disciplina', 'deporte'], exampleValue: 'Hockey' },
      { key: 'categoryName', label: 'Categoría', required: true, type: 'catalog_category', catalogTarget: 'category', synonyms: ['categoria', 'division'], exampleValue: 'Sub-15' },
      { key: 'name', label: 'Nombre del Grupo', required: true, type: 'text', synonyms: ['grupo', 'nombre grupo', 'equipo', 'tira', 'comision'], exampleValue: 'Tira A' },
      { key: 'level', label: 'Nivel', type: 'text', synonyms: ['nivel'], exampleValue: 'Competitivo' },
      { key: 'schedule', label: 'Horario', type: 'text', synonyms: ['horario', 'dias'], exampleValue: 'Lun/Mié 17:30' },
      { key: 'coach', label: 'Entrenador / Responsable', type: 'text', synonyms: ['entrenador', 'profesor', 'coach'], exampleValue: 'Luciana Aymar' },
      { key: 'maxAthletes', label: 'Cupo Máximo', type: 'number', synonyms: ['cupo', 'capacidad'], exampleValue: '24' },
      { key: 'notes', label: 'Observaciones', type: 'text', synonyms: ['notas', 'observaciones'], exampleValue: 'Cancha Sintético 1' },
    ],
  },

  sedes_sucursales: {
    id: 'sedes_sucursales',
    title: 'Sedes y Sucursales',
    shortLabel: 'Sedes',
    description:
      'Registra nuevas sedes o sucursales dentro de la institución activa con dirección, teléfono y estado operativo.',
    domainGroup: 'Estructura Deportiva',
    supportsMixedDisciplines: false,
    dedupeKeys: ['name'],
    relationTargets: ['Sedes de la Institución'],
    fields: [
      { key: 'name', label: 'Nombre de Sede', required: true, type: 'text', synonyms: ['sede', 'sucursal', 'nombre', 'predio', 'filial'], exampleValue: 'Predio Anexo Sur' },
      { key: 'address', label: 'Dirección', required: true, type: 'text', synonyms: ['direccion', 'domicilio', 'ubicacion'], exampleValue: 'Ruta 9 Km 42' },
      { key: 'phone', label: 'Teléfono', type: 'phone', synonyms: ['telefono', 'contacto'], exampleValue: '+54 11 4789-0010' },
      { key: 'isMain', label: 'Es Sede Principal', type: 'boolean', synonyms: ['principal', 'central'], exampleValue: 'No' },
    ],
  },

  equipos_convocatorias: {
    id: 'equipos_convocatorias',
    title: 'Equipos y Convocatorias',
    shortLabel: 'Convocatorias',
    description:
      'Crea convocatorias y nóminas de equipos vinculando disciplina, categoría, rival, sede y listado de citados.',
    domainGroup: 'Estructura Deportiva',
    supportsMixedDisciplines: true,
    dedupeKeys: ['title+matchDateISO+category'],
    relationTargets: ['Convocatorias', 'Categoría Real', 'Deportistas Citados'],
    fields: [
      { key: 'title', label: 'Título / Partido / Competencia', required: true, type: 'text', synonyms: ['titulo', 'partido', 'torneo', 'evento'], exampleValue: 'Fecha 5 vs Racing' },
      { key: 'discipline', label: 'Disciplina', type: 'catalog_discipline', catalogTarget: 'discipline', synonyms: ['disciplina', 'deporte'], exampleValue: 'Fútbol' },
      { key: 'category', label: 'Categoría / Equipo', required: true, type: 'catalog_category', catalogTarget: 'category', synonyms: ['categoria', 'equipo', 'division'], exampleValue: 'Sub-17' },
      { key: 'matchDateISO', label: 'Fecha', required: true, type: 'date', synonyms: ['fecha', 'dia'], exampleValue: '2026-04-04' },
      { key: 'matchTime', label: 'Hora', type: 'text', synonyms: ['hora', 'horario'], exampleValue: '10:30' },
      { key: 'opponent', label: 'Rival', type: 'text', synonyms: ['rival', 'contrincante'], exampleValue: 'Racing Club' },
      { key: 'venue', label: 'Sede / Cancha', type: 'catalog_sede', catalogTarget: 'sede', synonyms: ['sede', 'cancha', 'estadio'], exampleValue: 'Predio Tita' },
      { key: 'playerNames', label: 'Jugadores Citados (separados por coma)', type: 'text', synonyms: ['citados', 'jugadores', 'lista', 'deportistas'], exampleValue: 'Mateo Fernández, Lucas Pérez' },
    ],
  },

  contratos: {
    id: 'contratos',
    title: 'Contratos y Fichajes',
    shortLabel: 'Contratos',
    description: 'Carga masiva de contratos de deportistas o cuerpo técnico vinculados al padrón.',
    domainGroup: 'Gestión & Finanzas',
    supportsMixedDisciplines: true,
    dedupeKeys: ['dni+contractType+startDateISO', 'code'],
    relationTargets: ['Contratos', 'Persona en Padrón'],
    fields: [
      { key: 'personName', label: 'Persona / Titular', required: true, type: 'catalog_person', catalogTarget: 'person', synonyms: ['persona', 'nombre', 'jugador', 'titular'], exampleValue: 'Mateo Fernández' },
      { key: 'dni', label: 'DNI', required: true, type: 'dni', synonyms: ['dni', 'documento'], exampleValue: '46123456' },
      { key: 'code', label: 'Código Contrato', type: 'text', synonyms: ['codigo', 'nro contrato'], exampleValue: 'CTR-2026-01' },
      { key: 'contractType', label: 'Tipo de Contrato', required: true, type: 'enum', enumValues: ['Profesional', 'Formativo / Juvenil', 'Préstamo / Cesión', 'Cuerpo Técnico', 'Convenio / Beca'], synonyms: ['tipo', 'tipo contrato'], exampleValue: 'Formativo / Juvenil' },
      { key: 'discipline', label: 'Disciplina', type: 'catalog_discipline', catalogTarget: 'discipline', synonyms: ['disciplina'], exampleValue: 'Fútbol' },
      { key: 'category', label: 'Categoría', type: 'catalog_category', catalogTarget: 'category', synonyms: ['categoria'], exampleValue: 'Primera' },
      { key: 'roleOrPosition', label: 'Posición / Rol', type: 'text', synonyms: ['posicion', 'rol', 'puesto'], exampleValue: 'Mediocampista' },
      { key: 'startDateISO', label: 'Inicio', required: true, type: 'date', synonyms: ['inicio', 'fecha inicio', 'desde'], exampleValue: '2026-01-01' },
      { key: 'endDateISO', label: 'Vencimiento', required: true, type: 'date', synonyms: ['vencimiento', 'fin', 'hasta'], exampleValue: '2027-12-31' },
      { key: 'currency', label: 'Moneda', type: 'enum', enumValues: ['ARS', 'USD', 'EUR'], synonyms: ['moneda'], exampleValue: 'ARS' },
      { key: 'monthlyCompensation', label: 'Remuneración Mensual', type: 'number', synonyms: ['sueldo', 'monto', 'remuneracion'], exampleValue: '350000' },
      { key: 'status', label: 'Estado', type: 'enum', enumValues: ['Vigente', 'Por Vencer', 'En Renovación', 'Suspendido', 'Finalizado'], synonyms: ['estado'], exampleValue: 'Vigente' },
    ],
  },

  scouting: {
    id: 'scouting',
    title: 'Scouting y Captación',
    shortLabel: 'Scouting',
    description: 'Importación masiva de prospectos y futbolistas/atletas observados en pruebas.',
    domainGroup: 'Estructura Deportiva',
    supportsMixedDisciplines: true,
    dedupeKeys: ['dni', 'fullName+birthYear+currentClub'],
    relationTargets: ['Base de Prospectos', 'Disciplina & Categoría Objetivo'],
    fields: [
      { key: 'fullName', label: 'Nombre y Apellido', required: true, type: 'text', synonyms: ['nombre', 'prospecto', 'jugador'], exampleValue: 'Tomás Rojas' },
      { key: 'dni', label: 'DNI', type: 'dni', synonyms: ['dni', 'documento'], exampleValue: '49112233' },
      { key: 'birthYear', label: 'Año Nacimiento', required: true, type: 'number', synonyms: ['ano', 'categoria', 'nacimiento'], exampleValue: '2010' },
      { key: 'discipline', label: 'Disciplina', type: 'catalog_discipline', catalogTarget: 'discipline', synonyms: ['disciplina'], exampleValue: 'Fútbol' },
      { key: 'primaryPosition', label: 'Posición Principal', required: true, type: 'text', synonyms: ['posicion', 'puesto'], exampleValue: 'Extremo Izquierdo' },
      { key: 'currentClub', label: 'Club Actual', type: 'text', synonyms: ['club', 'club origen'], exampleValue: 'Defensores FC' },
      { key: 'cityOrOrigin', label: 'Localidad / Origen', type: 'text', synonyms: ['ciudad', 'localidad', 'origen'], exampleValue: 'Rosario' },
      { key: 'targetCategory', label: 'Categoría Objetivo', type: 'catalog_category', catalogTarget: 'category', synonyms: ['categoria objetivo', 'categoria'], exampleValue: 'Sub-17' },
      { key: 'stage', label: 'Etapa', type: 'enum', enumValues: ['Identificado', 'En Seguimiento', 'Citado a Prueba', 'Aprobado / Fichar', 'Descartado'], synonyms: ['etapa', 'estado'], exampleValue: 'Citado a Prueba' },
      { key: 'priority', label: 'Prioridad', type: 'enum', enumValues: ['Prioritario A+', 'Alto Potencial', 'Seguimiento', 'Reserva'], synonyms: ['prioridad'], exampleValue: 'Alto Potencial' },
      { key: 'tutorContact', label: 'Contacto / Tutor', type: 'phone', synonyms: ['contacto', 'telefono', 'tutor'], exampleValue: '+54 9 341 555-8800' },
    ],
  },

  habilitaciones_pases: {
    id: 'habilitaciones_pases',
    title: 'Habilitaciones y Pases',
    shortLabel: 'Habilitaciones',
    description: 'Carga masiva de carnets federativos, habilitaciones médicas/seguro y estado documental.',
    domainGroup: 'Gestión & Finanzas',
    supportsMixedDisciplines: true,
    dedupeKeys: ['dni+licenseNumber', 'personName+discipline'],
    relationTargets: ['Habilitaciones Federativas', 'Persona en Padrón'],
    fields: [
      { key: 'personName', label: 'Deportista', required: true, type: 'catalog_person', catalogTarget: 'person', synonyms: ['deportista', 'nombre', 'persona'], exampleValue: 'Mateo Fernández' },
      { key: 'dni', label: 'DNI', required: true, type: 'dni', synonyms: ['dni', 'documento'], exampleValue: '46123456' },
      { key: 'discipline', label: 'Disciplina', required: true, type: 'catalog_discipline', catalogTarget: 'discipline', synonyms: ['disciplina'], exampleValue: 'Fútbol' },
      { key: 'category', label: 'Categoría', type: 'catalog_category', catalogTarget: 'category', synonyms: ['categoria'], exampleValue: 'Sub-17' },
      { key: 'licenseNumber', label: 'N° Carnet / Licencia', required: true, type: 'text', synonyms: ['carnet', 'licencia', 'comet', 'nro pase'], exampleValue: 'AFA-998812' },
      { key: 'status', label: 'Estado Habilitación', type: 'enum', enumValues: ['Habilitado', 'Condicional / Observado', 'Pendiente Documental', 'Suspendido', 'Vencido'], synonyms: ['estado'], exampleValue: 'Habilitado' },
      { key: 'licenseExpiryISO', label: 'Vto. Licencia', type: 'date', synonyms: ['vto licencia', 'vencimiento'], exampleValue: '2026-12-31' },
      { key: 'medicalExpiryISO', label: 'Vto. Apto Médico', type: 'date', synonyms: ['vto medico', 'apto medico'], exampleValue: '2026-11-30' },
    ],
  },

  turnos_reservas: {
    id: 'turnos_reservas',
    title: 'Turnos, Clases y Reservas',
    shortLabel: 'Turnos',
    description: 'Importación masiva de franjas horarias, cupos de instalaciones o reservas de socios.',
    domainGroup: 'Operación Diaria',
    supportsMixedDisciplines: false,
    dedupeKeys: ['facilityName+dateISO+startTime'],
    relationTargets: ['Espacio / Instalación', 'Agenda de Turnos'],
    fields: [
      { key: 'activityTitle', label: 'Actividad / Turno', required: true, type: 'text', synonyms: ['actividad', 'titulo', 'clase', 'turno'], exampleValue: 'Entrenamiento Funcional' },
      { key: 'facilityName', label: 'Instalación / Cancha', required: true, type: 'text', synonyms: ['instalacion', 'cancha', 'sala', 'espacio'], exampleValue: 'Sala Smart Gym 1' },
      { key: 'zone', label: 'Zona', type: 'enum', enumValues: ['Canchas & Campos', 'Salas & Smart Gym', 'Clases Grupales', 'Consultorios & Salud'], synonyms: ['zona', 'area'], exampleValue: 'Salas & Smart Gym' },
      { key: 'dateISO', label: 'Fecha', required: true, type: 'date', synonyms: ['fecha', 'dia'], exampleValue: '2026-03-20' },
      { key: 'startTime', label: 'Hora Inicio', required: true, type: 'text', synonyms: ['inicio', 'hora inicio', 'desde'], exampleValue: '19:00' },
      { key: 'endTime', label: 'Hora Fin', required: true, type: 'text', synonyms: ['fin', 'hora fin', 'hasta'], exampleValue: '20:00' },
      { key: 'coachName', label: 'Profesor / Responsable', type: 'text', synonyms: ['profesor', 'coach', 'responsable'], exampleValue: 'Prof. Gómez' },
      { key: 'capacity', label: 'Cupo', type: 'number', synonyms: ['cupo', 'capacidad'], exampleValue: '20' },
      { key: 'price', label: 'Tarifa ARS$', type: 'number', synonyms: ['precio', 'tarifa', 'valor'], exampleValue: '0' },
    ],
  },

  eventos: {
    id: 'eventos',
    title: 'Eventos y Clínicas',
    shortLabel: 'Eventos',
    description: 'Carga masiva de eventos institucionales, clínicas, campus y jornadas.',
    domainGroup: 'Operación Diaria',
    supportsMixedDisciplines: false,
    dedupeKeys: ['title+dateISO'],
    relationTargets: ['Agenda de Eventos'],
    fields: [
      { key: 'title', label: 'Título del Evento', required: true, type: 'text', synonyms: ['titulo', 'evento', 'nombre'], exampleValue: 'Clínica de Técnica Individual' },
      { key: 'category', label: 'Tipo de Evento', type: 'enum', enumValues: ['Torneo Interno', 'Jornada & Clínica', 'Peña & Recaudación', 'Acto Institucional', 'Campus Intensivo', 'Encuentro Social'], synonyms: ['tipo', 'categoria'], exampleValue: 'Jornada & Clínica' },
      { key: 'dateISO', label: 'Fecha', required: true, type: 'date', synonyms: ['fecha'], exampleValue: '2026-04-12' },
      { key: 'startTime', label: 'Inicio', type: 'text', synonyms: ['inicio', 'hora'], exampleValue: '09:30' },
      { key: 'endTime', label: 'Fin', type: 'text', synonyms: ['fin'], exampleValue: '13:00' },
      { key: 'venue', label: 'Sede / Lugar', type: 'catalog_sede', catalogTarget: 'sede', synonyms: ['lugar', 'sede', 'cancha'], exampleValue: 'Sede Central' },
      { key: 'coordinator', label: 'Coordinador', type: 'text', synonyms: ['coordinador', 'responsable'], exampleValue: 'Coordinación Deportiva' },
      { key: 'capacity', label: 'Cupo', type: 'number', synonyms: ['cupo', 'capacidad'], exampleValue: '80' },
    ],
  },

  calendario: {
    id: 'calendario',
    title: 'Calendario Institucional',
    shortLabel: 'Calendario',
    description: 'Importa entrenamientos, partidos, evaluaciones y actividades en el calendario maestro.',
    domainGroup: 'Operación Diaria',
    supportsMixedDisciplines: true,
    dedupeKeys: ['title+dateISO+startTime+facility'],
    relationTargets: ['Calendario Maestro', 'Categoría Real'],
    fields: [
      { key: 'title', label: 'Título', required: true, type: 'text', synonyms: ['titulo', 'actividad', 'detalle'], exampleValue: 'Entrenamiento Táctico Sub-17' },
      { key: 'type', label: 'Tipo', type: 'enum', enumValues: ['Entrenamiento', 'Partido', 'Turno Gimnasio', 'Evaluación Médica', 'Evento Club', 'Viaje / Gira'], synonyms: ['tipo'], exampleValue: 'Entrenamiento' },
      { key: 'dateISO', label: 'Fecha', required: true, type: 'date', synonyms: ['fecha', 'dia'], exampleValue: '2026-03-24' },
      { key: 'startTime', label: 'Hora Inicio', required: true, type: 'text', synonyms: ['inicio', 'hora inicio'], exampleValue: '17:30' },
      { key: 'endTime', label: 'Hora Fin', required: true, type: 'text', synonyms: ['fin', 'hora fin'], exampleValue: '19:00' },
      { key: 'facility', label: 'Instalación / Cancha', type: 'text', synonyms: ['cancha', 'instalacion', 'espacio', 'sede'], exampleValue: 'Cancha 2' },
      { key: 'category', label: 'Categoría', type: 'catalog_category', catalogTarget: 'category', synonyms: ['categoria'], exampleValue: 'Sub-17' },
      { key: 'professor', label: 'Responsable / Profesor', type: 'text', synonyms: ['profesor', 'responsable'], exampleValue: 'DT Principal' },
      { key: 'status', label: 'Estado', type: 'enum', enumValues: ['Programado', 'Confirmado', 'Completado', 'Reprogramado', 'Cancelado'], synonyms: ['estado'], exampleValue: 'Programado' },
    ],
  },

  partidos: {
    id: 'partidos',
    title: 'Partidos y Competencias',
    shortLabel: 'Partidos',
    description: 'Importa fixture de partidos oficiales o amistosos por categoría, rival, sede y horario.',
    domainGroup: 'Operación Diaria',
    supportsMixedDisciplines: true,
    dedupeKeys: ['dateISO+category+opponent'],
    relationTargets: ['Planilla de Partidos', 'Categoría Real'],
    fields: [
      { key: 'tournament', label: 'Torneo / Liga', type: 'text', synonyms: ['torneo', 'liga', 'competencia'], exampleValue: 'Torneo Apertura' },
      { key: 'roundLabel', label: 'Fecha / Jornada', type: 'text', synonyms: ['jornada', 'fecha nro', 'ronda'], exampleValue: 'Fecha 3' },
      { key: 'category', label: 'Categoría', required: true, type: 'catalog_category', catalogTarget: 'category', synonyms: ['categoria', 'division'], exampleValue: 'Sub-17' },
      { key: 'opponent', label: 'Rival', required: true, type: 'text', synonyms: ['rival', 'contrincante', 'equipo rival'], exampleValue: 'Vélez Sarsfield' },
      { key: 'venueType', label: 'Condición', type: 'enum', enumValues: ['Local', 'Visitante', 'Neutral'], synonyms: ['condicion', 'localia'], exampleValue: 'Local' },
      { key: 'dateISO', label: 'Fecha Partido', required: true, type: 'date', synonyms: ['fecha', 'dia'], exampleValue: '2026-04-05' },
      { key: 'time', label: 'Horario', type: 'text', synonyms: ['hora', 'horario'], exampleValue: '10:00' },
      { key: 'stadium', label: 'Sede / Estadio', type: 'text', synonyms: ['cancha', 'estadio', 'sede'], exampleValue: 'Predio Central' },
    ],
  },

  instalaciones_inventario: {
    id: 'instalaciones_inventario',
    title: 'Instalaciones, Gimnasio e Inventario',
    shortLabel: 'Instalaciones',
    description: 'Carga masiva de materiales deportivos, equipamiento de inventario, botiquín o espacios.',
    domainGroup: 'Gestión & Finanzas',
    supportsMixedDisciplines: false,
    dedupeKeys: ['sku', 'name+warehouse'],
    relationTargets: ['Inventario e Instalaciones'],
    fields: [
      { key: 'sku', label: 'SKU / Código', required: true, type: 'text', synonyms: ['sku', 'codigo', 'id'], exampleValue: 'INV-BAL-01' },
      { key: 'name', label: 'Nombre / Elemento', required: true, type: 'text', synonyms: ['nombre', 'articulo', 'elemento', 'material'], exampleValue: 'Pelotas N°5 Oficiales' },
      { key: 'category', label: 'Rubro', type: 'enum', enumValues: ['Campo', 'Tecnología', 'Físico', 'Gimnasio', 'Médico / Botiquín'], synonyms: ['rubro', 'categoria'], exampleValue: 'Campo' },
      { key: 'qty', label: 'Cantidad / Stock', required: true, type: 'number', synonyms: ['cantidad', 'stock', 'unidades'], exampleValue: '30' },
      { key: 'minStock', label: 'Stock Mínimo', type: 'number', synonyms: ['minimo', 'stock minimo'], exampleValue: '10' },
      { key: 'warehouse', label: 'Depósito / Sede', type: 'catalog_sede', catalogTarget: 'sede', synonyms: ['deposito', 'sede', 'ubicacion'], exampleValue: 'Utilería Central' },
      { key: 'holder', label: 'Responsable', type: 'text', synonyms: ['responsable', 'encargado'], exampleValue: 'Utilería' },
      { key: 'status', label: 'Estado', type: 'enum', enumValues: ['Disponible', 'Prestado', 'Mantenimiento', 'Stock Bajo'], synonyms: ['estado'], exampleValue: 'Disponible' },
    ],
  },

  finanzas_cuotas: {
    id: 'finanzas_cuotas',
    title: 'Finanzas, Cuotas, Proveedores y Becas',
    shortLabel: 'Finanzas',
    description: 'Importa movimientos contables, cuotas de socios, proveedores o becas institucionales.',
    domainGroup: 'Gestión & Finanzas',
    supportsMixedDisciplines: false,
    dedupeKeys: ['receiptCode', 'dateISO+concept+amount'],
    relationTargets: ['Libro Financiero', 'Padrón de Socios'],
    fields: [
      { key: 'dateISO', label: 'Fecha', required: true, type: 'date', synonyms: ['fecha', 'dia'], exampleValue: '2026-03-15' },
      { key: 'type', label: 'Tipo Movimiento', required: true, type: 'enum', enumValues: ['Ingreso', 'Egreso'], synonyms: ['tipo', 'direccion'], exampleValue: 'Ingreso' },
      { key: 'category', label: 'Rubro / Cuenta', required: true, type: 'text', synonyms: ['rubro', 'categoria', 'cuenta'], exampleValue: 'Cuotas Sociales' },
      { key: 'concept', label: 'Concepto / Detalle', required: true, type: 'text', synonyms: ['concepto', 'detalle', 'descripcion'], exampleValue: 'Cuota Marzo - Mateo Fernández' },
      { key: 'paymentMethod', label: 'Medio de Pago', type: 'enum', enumValues: ['Efectivo', 'Transferencia', 'MercadoPago QR', 'Tarjeta'], synonyms: ['medio', 'forma de pago', 'metodo'], exampleValue: 'Transferencia' },
      { key: 'amount', label: 'Monto', required: true, type: 'number', synonyms: ['monto', 'importe', 'valor', 'total'], exampleValue: '32000' },
      { key: 'status', label: 'Estado', type: 'enum', enumValues: ['Cobrado', 'Pagado', 'Pendiente'], synonyms: ['estado'], exampleValue: 'Cobrado' },
      { key: 'receiptCode', label: 'N° Comprobante', type: 'text', synonyms: ['comprobante', 'recibo', 'factura'], exampleValue: 'REC-2026-0144' },
    ],
  },

  ejercicios_planificaciones: {
    id: 'ejercicios_planificaciones',
    title: 'Ejercicios y Planificaciones',
    shortLabel: 'Ejercicios',
    description: 'Importa ejercicios a la biblioteca técnica institucional vinculados a disciplinas y categorías.',
    domainGroup: 'Rendimiento & General',
    supportsMixedDisciplines: true,
    dedupeKeys: ['code', 'name+discipline'],
    relationTargets: ['Biblioteca de Ejercicios', 'Disciplina & Categoría Real'],
    fields: [
      { key: 'name', label: 'Nombre del Ejercicio', required: true, type: 'text', synonyms: ['nombre', 'ejercicio', 'titulo'], exampleValue: 'Sentadilla Búlgara con Mancuernas' },
      { key: 'code', label: 'Código', type: 'text', synonyms: ['codigo', 'id'], exampleValue: 'EJ-FUE-021' },
      { key: 'discipline', label: 'Disciplina', type: 'catalog_discipline', catalogTarget: 'discipline', synonyms: ['disciplina', 'deporte'], exampleValue: 'Fútbol' },
      { key: 'category', label: 'Categoría', type: 'catalog_category', catalogTarget: 'category', synonyms: ['categoria'], exampleValue: 'Sub-17' },
      { key: 'blockType', label: 'Bloque Metodológico', type: 'enum', enumValues: ['Activación / Movilidad', 'Fuerza & Potencia', 'Metabólico / Resistencia', 'Técnico-Táctico', 'ABP / Balón Parado', 'Recuperación'], synonyms: ['bloque', 'tipo bloque'], exampleValue: 'Fuerza & Potencia' },
      { key: 'muscleGroup', label: 'Grupo Muscular / Foco', type: 'text', synonyms: ['musculo', 'foco', 'zona'], exampleValue: 'Cuádriceps / Glúteo' },
      { key: 'difficulty', label: 'Nivel', type: 'enum', enumValues: ['Inicial', 'Intermedio', 'Avanzado'], synonyms: ['nivel', 'dificultad'], exampleValue: 'Intermedio' },
      { key: 'defaultDurationMin', label: 'Duración (min)', type: 'number', synonyms: ['duracion', 'minutos'], exampleValue: '15' },
      { key: 'defaultRpe', label: 'RPE Objetivo', type: 'number', synonyms: ['rpe', 'intensidad'], exampleValue: '7' },
      { key: 'equipment', label: 'Equipamiento', type: 'text', synonyms: ['equipamiento', 'material'], exampleValue: 'Mancuernas + Banco' },
      { key: 'instructions', label: 'Indicaciones Técnicas', type: 'text', synonyms: ['indicaciones', 'instrucciones', 'descripcion'], exampleValue: 'Mantener tronco estable y rodilla alineada' },
    ],
  },

  registros_operacionales: {
    id: 'registros_operacionales',
    title: 'Registros Operacionales del Módulo',
    shortLabel: 'Registros',
    description: 'Importación masiva adaptada de ítems operacionales, tareas, controles o registros del módulo activo.',
    domainGroup: 'Rendimiento & General',
    supportsMixedDisciplines: false,
    dedupeKeys: ['title+category'],
    relationTargets: ['Repositorio del Módulo Activo'],
    fields: [
      { key: 'title', label: 'Título / Registro', required: true, type: 'text', synonyms: ['titulo', 'nombre', 'registro', 'descripcion', 'item'], exampleValue: 'Control de Equipamiento Semanal' },
      { key: 'subtitle', label: 'Detalle / Responsable', type: 'text', synonyms: ['detalle', 'subtitulo', 'responsable', 'observacion'], exampleValue: 'Coordinación Central' },
      { key: 'category', label: 'Categoría / Área', type: 'text', synonyms: ['categoria', 'area', 'sector'], exampleValue: 'Operaciones' },
      { key: 'metric', label: 'Métrica / Valor', type: 'text', synonyms: ['metrica', 'valor', 'cantidad', 'monto'], exampleValue: '100%' },
      { key: 'status', label: 'Estado', type: 'enum', enumValues: ['Activo', 'Pendiente', 'Completado', 'En Revisión'], synonyms: ['estado'], exampleValue: 'Activo' },
    ],
  },
};

export function resolveBulkImportModuleForAppModule(
  appModuleId: string,
  personasTab?: string
): BulkImportModuleId {
  if (appModuleId === 'personas') {
    if (personasTab === 'pasaporte') return 'documentacion_pasaporte';
    if (personasTab === 'familias') return 'familias';
    if (personasTab === 'categorias') return 'categorias';
    return 'padron_central';
  }
  switch (appModuleId) {
    case 'pasaporte_socio':
      return 'documentacion_pasaporte';
    case 'portal_familias':
      return 'familias';
    case 'deportistas':
      return 'deportistas';
    case 'inscripcion_integral':
      return 'inscripciones';
    case 'asistencia':
      return 'asistencias';
    case 'recursos_humanos':
      return 'cuerpo_tecnico_rrhh';
    case 'categorias':
      return 'categorias';
    case 'convocatorias_citaciones':
      return 'equipos_convocatorias';
    case 'contratos_fichajes':
      return 'contratos';
    case 'scouting':
      return 'scouting';
    case 'habilitaciones_pases':
      return 'habilitaciones_pases';
    case 'turnos':
      return 'turnos_reservas';
    case 'eventos':
      return 'eventos';
    case 'calendario':
      return 'calendario';
    case 'partidos':
    case 'competencias':
    case 'torneos_fixture':
      return 'partidos';
    case 'ejercicios':
    case 'planificaciones':
    case 'entrenamientos':
      return 'ejercicios_planificaciones';
    case 'superadmin':
    case 'multi_sede':
    case 'sedes':
      return 'sedes_sucursales';
    default:
      if (
        appModuleId.includes('instalacion') ||
        appModuleId.includes('gimnasio') ||
        appModuleId.includes('inventario')
      ) {
        return 'instalaciones_inventario';
      }
      if (
        appModuleId.includes('finanzas') ||
        appModuleId.includes('cuotas') ||
        appModuleId.includes('proveedores') ||
        appModuleId.includes('becas')
      ) {
        return 'finanzas_cuotas';
      }
      return 'registros_operacionales';
  }
}

export function getAllBulkImportSchemas(): BulkImportModuleSchema[] {
  return Object.values(BULK_IMPORT_SCHEMAS);
}
