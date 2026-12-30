// Institution scoped browser stores supported by cloud synchronization.
const PREFIXES = [
  'sportpro_entity_media_v1_',
  'sportpro_ultra_media_v3_',
  'sportpro_attendance_sys_v3_', 'sportpro_tv_schedule_', 'sp_competencias_store_v1_',
  'sportpro_enrollment_doc_templates_v1_', 'sportpro_enrollment_emitted_docs_v1_',
  'sportpro_enrollment_v2_', 'sportpro_eval_fisica_pro_v2_', 'sportpro_exercise_pro_v1_',
  'sportpro_facilities_pro_v1_', 'sportpro_bookings_v2_', 'sportpro_gym_hub_v1_',
  'sportpro_partidos_sheets_v1_', 'sportpro_planning_media_v1_',
  'sportpro_planning_media_folders_v1_', 'sportpro_categories_v2_', 'sportpro_exercises_v2_',
  'sportpro_planning_pro_v1_', 'sportpro_planning_hub_v3_', 'sportpro_tactical_arena_v2_',
  'sportpro_cuaderno_dt_v2_', 'sp_torneos_pro_v2_', 'sportpro_training_lab_v1_',
  'sportpro_planning_v2_', 'sportpro_videolab_pro_v3_', 'sportpro_hr_v2_',
  'sportpro_finanzas_v2_', 'sportpro_instalaciones_v2_', 'sportpro_analitica_v2_',
  'sportpro_arbitraje_v2_', 'sportpro_calendar_v2_', 'sportpro_campus_v2_',
  'sportpro_centro_dt_v2_', 'sportpro_clearances_v2_', 'sportpro_comunidad_v2_',
  'sportpro_contracts_v2_', 'sportpro_emergency_v2_', 'sportpro_events_v2_',
  'sportpro_families_v2_', 'sportpro_fan_engagement_v2_', 'sportpro_giras_v2_',
  'sportpro_helpdesk_v2_', 'sportpro_rewards_v2_', 'sportpro_scouting_v2_',
  'sportpro_salud_v2_', 'sportpro_disciplina_v2_', 'sportpro_tv_config_',
  'sportpro_central_personas_v1_', 'sportpro_convocatorias_v2_',
  'sportpro_bulk_equiv_v1_', 'sportpro_bulk_history_v1_',
  ...Array.from({ length: 18 }, (_, i) => `athlonix_stage${i + 3}_records_v1_`),
  ...Array.from({ length: 18 }, (_, i) => `athlonix_stage${i + 3}_records_`),
];

export function isCloudDataKey(key: string, institutionId: string): boolean {
  return Boolean(institutionId && institutionId !== 'default' && PREFIXES.some((prefix) => key === prefix + institutionId));
}
