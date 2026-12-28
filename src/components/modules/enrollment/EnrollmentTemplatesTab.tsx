import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  CopyPlus,
  FilePlus2,
  ImageUp,
  Plus,
  Save,
  ShieldCheck,
  Sliders,
  Trash2,
} from 'lucide-react';
import { Institution, SportProRole } from '../../../types/sportpro';
import { EnrollmentRecord } from '../../../lib/enrollmentUtils';
import {
  EnrollmentDocumentTemplate,
  TemplateAccentMode,
  TemplateCustomAuthorizationDef,
  TemplateCustomFieldDef,
  TemplateLayoutProfile,
  createTemplatePreset,
  pushTemplateToFirestore,
  saveTemplatesLocal,
  uploadInstitutionLogoToServer,
} from '../../../lib/enrollmentDocumentsStore';
import { EnrollmentSheetDocument } from './EnrollmentSheetDocument';

interface EnrollmentTemplatesTabProps {
  institution: Institution;
  templates: EnrollmentDocumentTemplate[];
  onChangeTemplates: (next: EnrollmentDocumentTemplate[]) => void;
  onUpdateInstitutionLogo: (logoUrl: string | undefined) => void;
  sampleRecord: EnrollmentRecord | null;
  actorRole: SportProRole | string;
  isStaff: boolean;
  isDark: boolean;
  onToast: (msg: string) => void;
  onAuditLog: (action: string, moduleId: string, detail: string) => void;
}

const LAYOUT_PROFILES: TemplateLayoutProfile[] = [
  'Club Deportivo',
  'Gimnasio',
  'Academia',
  'Institución Multideportiva',
];

export const EnrollmentTemplatesTab: React.FC<EnrollmentTemplatesTabProps> = ({
  institution,
  templates,
  onChangeTemplates,
  onUpdateInstitutionLogo,
  sampleRecord,
  actorRole,
  isStaff,
  isDark,
  onToast,
  onAuditLog,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    () => templates.find((t) => t.isDefault)?.id || templates[0]?.id || ''
  );
  const [newPresetProfile, setNewPresetProfile] = useState<TemplateLayoutProfile>('Club Deportivo');
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldSection, setNewFieldSection] = useState<'personal' | 'sports' | 'family'>('sports');
  const [newFieldType, setNewFieldType] = useState<'text' | 'select' | 'checkbox'>('text');
  const [newFieldOptions, setNewFieldOptions] = useState('');
  const [newAuthLabel, setNewAuthLabel] = useState('');
  const [newAuthText, setNewAuthText] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const activeTemplate = useMemo(
    () => templates.find((t) => t.id === selectedId) || templates[0],
    [templates, selectedId]
  );

  const cardSurface = isDark ? 'sp-neon-card text-slate-100' : 'sp-neon-card text-slate-900';
  const subtleSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-200'
    : 'bg-slate-50 border-slate-200 text-slate-800';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500';

  if (!activeTemplate) return null;

  const commitTemplates = (next: EnrollmentDocumentTemplate[], updatedTpl?: EnrollmentDocumentTemplate) => {
    onChangeTemplates(next);
    saveTemplatesLocal(institution.id, next);
    if (updatedTpl) {
      void pushTemplateToFirestore(institution.id, updatedTpl);
    }
  };

  const patchActive = (updater: (tpl: EnrollmentDocumentTemplate) => EnrollmentDocumentTemplate) => {
    if (!isStaff) {
      onToast('Solo personal autorizado puede modificar plantillas institucionales.');
      return;
    }
    let edited: EnrollmentDocumentTemplate | undefined;
    const next = templates.map((t) => {
      if (t.id !== activeTemplate.id) return t;
      edited = { ...updater(t), updatedAtISO: new Date().toISOString() };
      return edited;
    });
    commitTemplates(next, edited);
  };

  const handleSetDefault = (id: string) => {
    if (!isStaff) return;
    const next = templates.map((t) => ({ ...t, isDefault: t.id === id }));
    commitTemplates(next, next.find((t) => t.id === id));
    onToast('Plantilla predeterminada actualizada para esta institución.');
  };

  const handleCreateTemplate = () => {
    if (!isStaff) return;
    const created = createTemplatePreset(institution, newPresetProfile, {
      id: `tpl_${institution.id}_${Date.now()}`,
      name: `${newPresetProfile} — Personalizada`,
      isDefault: false,
    });
    const next = [...templates, created];
    commitTemplates(next, created);
    setSelectedId(created.id);
    onAuditLog('Plantilla Ficha Creada', 'inscripcion_integral', `${created.name} (${institution.name})`);
    onToast(`Plantilla "${created.name}" creada.`);
  };

  const handleDuplicateTemplate = () => {
    if (!isStaff) return;
    const copy: EnrollmentDocumentTemplate = {
      ...activeTemplate,
      id: `tpl_${institution.id}_${Date.now()}`,
      name: `${activeTemplate.name} (Copia)`,
      isDefault: false,
      updatedAtISO: new Date().toISOString(),
    };
    commitTemplates([...templates, copy], copy);
    setSelectedId(copy.id);
    onToast(`Plantilla duplicada: ${copy.name}`);
  };

  const handleDeleteTemplate = () => {
    if (!isStaff || templates.length <= 1) {
      onToast('Debe permanecer al menos una plantilla activa por institución.');
      return;
    }
    const remaining = templates.filter((t) => t.id !== activeTemplate.id);
    if (!remaining.some((t) => t.isDefault) && remaining[0]) {
      remaining[0] = { ...remaining[0], isDefault: true };
    }
    commitTemplates(remaining);
    setSelectedId(remaining[0].id);
    onToast('Plantilla eliminada.');
  };

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !isStaff) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      setUploadingLogo(true);
      try {
        const uploaded = await uploadInstitutionLogoToServer({
          institutionId: institution.id,
          actorRole: String(actorRole),
          dataUrl,
          fileName: file.name,
        });
        patchActive((tpl) => ({ ...tpl, showLogo: true, customLogoUrl: uploaded.url }));
        onUpdateInstitutionLogo(uploaded.url);
        onToast('Escudo oficial cargado y vinculado a esta institución.');
      } catch (err) {
        onToast(err instanceof Error ? err.message : 'Error cargando el escudo.');
      } finally {
        setUploadingLogo(false);
        if (logoInputRef.current) logoInputRef.current.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddCustomField = () => {
    if (!newFieldLabel.trim() || !isStaff) return;
    const def: TemplateCustomFieldDef = {
      id: `cf_${Date.now()}`,
      section: newFieldSection,
      label: newFieldLabel.trim(),
      type: newFieldType,
      options:
        newFieldType === 'select'
          ? newFieldOptions
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : undefined,
    };
    patchActive((tpl) => ({ ...tpl, customFields: [...tpl.customFields, def] }));
    setNewFieldLabel('');
    setNewFieldOptions('');
    onToast(`Campo personalizado "${def.label}" agregado a la plantilla y al asistente.`);
  };

  const handleAddCustomAuthorization = () => {
    if (!newAuthLabel.trim() || !newAuthText.trim() || !isStaff) return;
    const def: TemplateCustomAuthorizationDef = {
      id: `ca_${Date.now()}`,
      label: newAuthLabel.trim(),
      text: newAuthText.trim(),
    };
    patchActive((tpl) => ({
      ...tpl,
      customAuthorizations: [...tpl.customAuthorizations, def],
    }));
    setNewAuthLabel('');
    setNewAuthText('');
    onToast(`Autorización "${def.label}" agregada a esta plantilla.`);
  };

  return (
    <div className="space-y-4 text-xs">
      {/* Top Selector Bar */}
      <div className={`p-4 flex flex-wrap items-center justify-between gap-3 ${cardSurface}`}>
        <div className="space-y-0.5">
          <h2 className="text-base font-display font-bold flex items-center gap-2">
            <Sliders className="w-4 h-4 text-rose-500" />
            <span>Plantillas de Documentos — {institution.name}</span>
          </h2>
          <p className={mutedText}>
            Configuración independiente por institución: logotipo, bloques visibles, textos legales versionados y campos personalizados.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={newPresetProfile}
            onChange={(e) => setNewPresetProfile(e.target.value as TemplateLayoutProfile)}
            className={`px-2.5 py-1.5 rounded-lg border ${subtleSurface}`}
          >
            {LAYOUT_PROFILES.map((p) => (
              <option key={p} value={p}>
                Preset: {p}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!isStaff}
            onClick={handleCreateTemplate}
            className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>Nueva Plantilla</span>
          </button>
          <button
            type="button"
            disabled={!isStaff}
            onClick={handleDuplicateTemplate}
            className={`px-3 py-1.5 rounded-lg border font-medium flex items-center gap-1.5 cursor-pointer ${subtleSurface}`}
          >
            <CopyPlus className="w-3.5 h-3.5" />
            <span>Duplicar</span>
          </button>
        </div>
      </div>

      {/* Template Pills / Tabs */}
      <div className={`p-3 flex flex-wrap items-center gap-2 ${cardSurface}`}>
        {templates.map((tpl) => {
          const active = tpl.id === activeTemplate.id;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => setSelectedId(tpl.id)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-2 cursor-pointer transition-colors ${
                active
                  ? 'bg-rose-600 border-rose-500 text-white'
                  : subtleSurface
              }`}
            >
              <span>{tpl.name}</span>
              {tpl.isDefault && (
                <span className="text-[10px] font-mono uppercase opacity-90">[Predeterminada]</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Split Editor (Left 6 Cols) + Live A4 Preview (Right 6 Cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className={`xl:col-span-6 p-5 space-y-5 ${cardSurface}`}>
          {/* General & Header */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-white/10">
              <h3 className="font-bold text-sm">1. Encabezado, Escudo & Estilo Institucional</h3>
              <div className="flex items-center gap-2">
                {!activeTemplate.isDefault && (
                  <button
                    type="button"
                    disabled={!isStaff}
                    onClick={() => handleSetDefault(activeTemplate.id)}
                    className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold cursor-pointer"
                  >
                    Marcar Predeterminada
                  </button>
                )}
                <button
                  type="button"
                  disabled={!isStaff || templates.length <= 1}
                  onClick={handleDeleteTemplate}
                  className="p-1.5 rounded text-slate-400 hover:text-red-500 cursor-pointer disabled:opacity-30"
                  title="Eliminar plantilla"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={`block mb-1 font-medium ${mutedText}`}>Nombre de la plantilla</label>
                <input
                  type="text"
                  value={activeTemplate.name}
                  onChange={(e) => patchActive((t) => ({ ...t, name: e.target.value }))}
                  className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 font-medium ${mutedText}`}>Perfil de diseño</label>
                <select
                  value={activeTemplate.layoutProfile}
                  onChange={(e) =>
                    patchActive((t) => ({
                      ...t,
                      layoutProfile: e.target.value as TemplateLayoutProfile,
                    }))
                  }
                  className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                >
                  {LAYOUT_PROFILES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block mb-1 font-medium ${mutedText}`}>Título del documento</label>
                <input
                  type="text"
                  value={activeTemplate.documentTitle}
                  onChange={(e) => patchActive((t) => ({ ...t, documentTitle: e.target.value }))}
                  className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 font-medium ${mutedText}`}>Subtítulo</label>
                <input
                  type="text"
                  value={activeTemplate.documentSubtitle}
                  onChange={(e) => patchActive((t) => ({ ...t, documentSubtitle: e.target.value }))}
                  className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                />
              </div>
            </div>

            {/* Institutional Logo Upload / Typographic Mode */}
            <div className={`p-3.5 rounded-xl border space-y-2.5 ${subtleSurface}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold">Escudo / Logotipo de {institution.name}</p>
                  <p className={`text-[11px] ${mutedText}`}>
                    Si no se carga un escudo real, el documento usa un encabezado tipográfico elegante sin inventar logotipos.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={handleLogoFileChange}
                  />
                  <button
                    type="button"
                    disabled={!isStaff || uploadingLogo}
                    onClick={() => logoInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <ImageUp className="w-3.5 h-3.5" />
                    <span>{uploadingLogo ? 'Subiendo...' : 'Cargar Escudo'}</span>
                  </button>
                  {(activeTemplate.customLogoUrl || institution.logoUrl) && (
                    <button
                      type="button"
                      disabled={!isStaff}
                      onClick={() => {
                        patchActive((t) => ({ ...t, customLogoUrl: undefined }));
                        onUpdateInstitutionLogo(undefined);
                        onToast('Escudo quitado: la ficha usará encabezado tipográfico.');
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-red-500/40 text-red-400 cursor-pointer"
                    >
                      Quitar
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeTemplate.showLogo}
                    onChange={(e) => patchActive((t) => ({ ...t, showLogo: e.target.checked }))}
                    className="accent-rose-500"
                  />
                  <span>Mostrar escudo si existe</span>
                </label>
                <div>
                  <label className={`block text-[11px] ${mutedText}`}>
                    Tamaño logo ({activeTemplate.logoSizePx}px)
                  </label>
                  <input
                    type="range"
                    min={40}
                    max={76}
                    value={activeTemplate.logoSizePx}
                    onChange={(e) =>
                      patchActive((t) => ({ ...t, logoSizePx: Number(e.target.value) }))
                    }
                    className="w-full accent-rose-500"
                  />
                </div>
                <div>
                  <label className={`block text-[11px] ${mutedText}`}>Modo de color impresión</label>
                  <select
                    value={activeTemplate.accentColorMode}
                    onChange={(e) =>
                      patchActive((t) => ({
                        ...t,
                        accentColorMode: e.target.value as TemplateAccentMode,
                      }))
                    }
                    className={`w-full px-2.5 py-1.5 rounded border ${subtleSurface}`}
                  >
                    <option value="institution">Color institucional</option>
                    <option value="monochrome">Monocromo (B&N nitidez)</option>
                    <option value="custom">Color personalizado</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-1 text-[11px]">
                {(
                  [
                    ['showCommercialName', 'Nombre comercial'],
                    ['showInstitutionType', 'Tipo institución'],
                    ['showAddress', 'Dirección'],
                    ['showPhone', 'Teléfono'],
                    ['showEmail', 'Correo'],
                    ['showTaxId', 'CUIT / Registro'],
                    ['showExtraContact', 'Contacto adicional'],
                    ['showAthletePhoto', 'Foto deportista'],
                    ['keepEmptyPhotoBox', 'Recuadro foto vacío si falta'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(activeTemplate[key])}
                      onChange={(e) =>
                        patchActive((t) => ({ ...t, [key]: e.target.checked }))
                      }
                      className="accent-emerald-500"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Sections & Field Visibility */}
          <div className="space-y-2.5">
            <h3 className="font-bold text-sm pb-1 border-b border-slate-200 dark:border-white/10">
              2. Bloques y Campos Visibles en la Ficha
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              {(
                [
                  ['showEnrollmentType', 'Tipo inscripción'],
                  ['showPersonalData', 'Datos personales'],
                  ['showFamilyData', 'Datos familiares'],
                  ['showSportsData', 'Datos deportivos/gym'],
                  ['showMedicalData', 'Ficha médica'],
                  ['showAuthorizations', 'Autorizaciones'],
                  ['showSignatures', 'Firmas'],
                  ['showAdminPayments', 'Admin. y pagos'],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer ${subtleSurface}`}
                >
                  <input
                    type="checkbox"
                    checked={Boolean(activeTemplate[key])}
                    onChange={(e) => patchActive((t) => ({ ...t, [key]: e.target.checked }))}
                    className="accent-emerald-500"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Custom Fields Builder */}
          <div className="space-y-2.5">
            <h3 className="font-bold text-sm pb-1 border-b border-slate-200 dark:border-white/10">
              3. Campos Adicionales Personalizados
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input
                type="text"
                value={newFieldLabel}
                onChange={(e) => setNewFieldLabel(e.target.value)}
                placeholder="Nombre campo (ej: Posición / Objetivo)"
                className={`sm:col-span-2 px-3 py-1.5 rounded-lg border ${subtleSurface}`}
              />
              <select
                value={newFieldSection}
                onChange={(e) =>
                  setNewFieldSection(e.target.value as 'personal' | 'sports' | 'family')
                }
                className={`px-2.5 py-1.5 rounded-lg border ${subtleSurface}`}
              >
                <option value="sports">Bloque Deportivo/Gym</option>
                <option value="personal">Bloque Personal</option>
                <option value="family">Bloque Familiar</option>
              </select>
              <select
                value={newFieldType}
                onChange={(e) => setNewFieldType(e.target.value as 'text' | 'select' | 'checkbox')}
                className={`px-2.5 py-1.5 rounded-lg border ${subtleSurface}`}
              >
                <option value="text">Texto</option>
                <option value="select">Lista opciones</option>
                <option value="checkbox">Casilla Sí/No</option>
              </select>
            </div>
            {newFieldType === 'select' && (
              <input
                type="text"
                value={newFieldOptions}
                onChange={(e) => setNewFieldOptions(e.target.value)}
                placeholder="Opciones separadas por coma (ej: Mañana, Tarde, Noche)"
                className={`w-full px-3 py-1.5 rounded-lg border ${subtleSurface}`}
              />
            )}
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {activeTemplate.customFields.map((cf) => (
                  <span
                    key={cf.id}
                    className={`inline-flex items-center gap-1.5 px-2 py-1 rounded border text-[11px] ${subtleSurface}`}
                  >
                    <span>
                      {cf.label} ({cf.section})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        patchActive((t) => ({
                          ...t,
                          customFields: t.customFields.filter((x) => x.id !== cf.id),
                        }))
                      }
                      className="text-red-400 hover:text-red-300 cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <button
                type="button"
                disabled={!isStaff || !newFieldLabel.trim()}
                onClick={handleAddCustomField}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold flex items-center gap-1 cursor-pointer shrink-0 disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar Campo</span>
              </button>
            </div>
          </div>

          {/* Legal Texts & Versioning */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between pb-1 border-b border-slate-200 dark:border-white/10">
              <h3 className="font-bold text-sm flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>4. Textos Legales y Versión Vigente</span>
              </h3>
              <input
                type="text"
                value={activeTemplate.legalDocVersion}
                onChange={(e) => patchActive((t) => ({ ...t, legalDocVersion: e.target.value }))}
                className={`w-28 px-2.5 py-1 rounded border font-mono text-center ${subtleSurface}`}
                title="Versión del documento legal"
              />
            </div>

            {(
              [
                ['privacyText', 'Política de privacidad'],
                ['dataProcessingText', 'Tratamiento de datos'],
                ['regulationText', 'Reglamento institucional'],
                ['participationText', 'Participación en actividades'],
                ['photoVideoText', 'Fotografías y videos'],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label className={`block text-[11px] font-medium mb-1 ${mutedText}`}>{label}</label>
                <textarea
                  rows={2}
                  value={activeTemplate[key]}
                  onChange={(e) => patchActive((t) => ({ ...t, [key]: e.target.value }))}
                  className={`w-full px-3 py-1.5 rounded-lg border text-[11px] ${subtleSurface}`}
                />
              </div>
            ))}

            {/* Custom Authorizations */}
            <div className={`p-3 rounded-xl border space-y-2 ${subtleSurface}`}>
              <p className="font-semibold text-[11px]">Agregar cláusula / autorización adicional</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={newAuthLabel}
                  onChange={(e) => setNewAuthLabel(e.target.value)}
                  placeholder="Título (ej: Salida sin acompañante)"
                  className={`px-2.5 py-1.5 rounded border ${subtleSurface}`}
                />
                <input
                  type="text"
                  value={newAuthText}
                  onChange={(e) => setNewAuthText(e.target.value)}
                  placeholder="Texto exacto de la cláusula..."
                  className={`sm:col-span-2 px-2.5 py-1.5 rounded border ${subtleSurface}`}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {activeTemplate.customAuthorizations.map((ca) => (
                    <span
                      key={ca.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 text-[10.5px]"
                    >
                      <span>{ca.label}</span>
                      <button
                        type="button"
                        onClick={() =>
                          patchActive((t) => ({
                            ...t,
                            customAuthorizations: t.customAuthorizations.filter((x) => x.id !== ca.id),
                          }))
                        }
                        className="text-red-400 cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={!isStaff || !newAuthLabel.trim() || !newAuthText.trim()}
                  onClick={handleAddCustomAuthorization}
                  className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold cursor-pointer disabled:opacity-40"
                >
                  + Añadir Cláusula
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className={`text-[11px] flex items-center gap-1 ${mutedText}`}>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                Cambios guardados automáticamente para {institution.name}
              </span>
              <button
                type="button"
                onClick={() => {
                  commitTemplates(templates, activeTemplate);
                  onToast(`Plantilla "${activeTemplate.name}" sincronizada.`);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Guardar y Sincronizar</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right 6 Cols: Live A4 Preview */}
        <div className={`xl:col-span-6 p-4 space-y-3 ${cardSurface}`}>
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm">Vista Previa en Vivo (Formato A4)</h3>
            <span className={`text-[11px] font-mono ${mutedText}`}>
              {sampleRecord ? `Datos de prueba: ${sampleRecord.legajoCode}` : 'Ficha en blanco'}
            </span>
          </div>
          <div className="rounded-xl bg-stone-200/80 dark:bg-slate-950 p-3 max-h-[820px] overflow-y-auto">
            <EnrollmentSheetDocument
              record={sampleRecord}
              institution={institution}
              template={activeTemplate}
              recipientMode="administrativa"
              isBlank={!sampleRecord}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
