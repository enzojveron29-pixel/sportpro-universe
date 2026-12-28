import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  BellRing,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Handshake,
  HardDriveDownload,
  Headphones,
  Megaphone,
  Play,
  Printer,
  Shield,
  Sliders,
  Trash2,
  Upload,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import { SYSTEM_MODULES } from '../../../data/catalog';
import {
  exportInstitutionalExcel,
  exportInstitutionalTableCSV,
  exportInstitutionalTablePDF,
} from '../../../lib/institutionalAdminPure';
import type {
  AdminAutomationRule,
  AdminModuleKey,
  AgreementPartnerRecord,
  InstitutionalAdminBundle,
  MemberServiceRecord,
  SecurityIncidentRecord,
} from '../../../types/institutionalAdmin';
import { AdminSharedProps, getSemaforoColor } from './adminViewProps';

export const GroupRelacionesYControlViews: React.FC<
  AdminSharedProps & {
    moduleKey: Extract<
      AdminModuleKey,
      | 'm15_comunicacion'
      | 'm16_convenios_relaciones'
      | 'm17_atencion_miembro'
      | 'm18_seguridad_auditoria'
      | 'm19_indicadores_supervision'
      | 'm20_configuracion_automatizaciones'
    >;
  }
> = ({
  moduleKey,
  isDark,
  bundle,
  identity,
  saveRecord,
  removeRecord,
  replaceEntireBundle,
  finanzas,
  hr,
  instalaciones,
  registry,
  semaforo,
  decisions,
  averageAttendancePct,
  cardCls,
  subCardCls,
  inputCls,
  btnPrimaryCls,
  btnSecondaryCls,
  textPrimary,
  textMuted,
}) => {
  const {
    activeInstitution,
    user,
    moduleItems,
    createModuleItem,
    auditLogs,
    logAudit,
    addNotification,
    requestDoubleConfirm,
    disabledModuleIds,
    toggleGlobalModule,
    navigateTo,
  } = useSportPro();

  // M15 Communication state
  const [commForm, setCommForm] = useState({
    category: 'Circular Oficial',
    title: '',
    description: '',
    urgent: false,
  });

  // M16 Agreements state
  const [agrForm, setAgrForm] = useState({
    partnerType: 'Club Asociado' as AgreementPartnerRecord['partnerType'],
    entityName: '',
    contactName: '',
    contactEmail: '',
    purpose: '',
    benefits: '',
    monthlyContributionARS: 0,
    renewalDateISO: `${new Date().getFullYear() + 1}-03-01`,
  });

  // M17 Member Service state
  const [srvForm, setSrvForm] = useState({
    requestType: 'Turno Administrativo' as MemberServiceRecord['requestType'],
    memberName: '',
    dni: '',
    subject: '',
    scheduledDateISO: new Date().toISOString().slice(0, 10),
    detail: '',
    retentionOffer: 'Bonificación 20% por 3 meses / Congelamiento temporal',
  });

  // M18 Security & Backup state
  const [secForm, setSecForm] = useState({
    kind: 'Incidente Operativo' as SecurityIncidentRecord['kind'],
    title: '',
    actorOrDevice: '',
    severity: 'Advertencia' as SecurityIncidentRecord['severity'],
    detail: '',
  });
  const [auditFilter, setAuditFilter] = useState('');

  // M20 Automation Rule state
  const [autoForm, setAutoForm] = useState({
    name: '',
    triggerEvent: 'Cuota vencida > 10 días',
    conditionText: 'Estado = Mora',
    actionSummary: 'Emitir aviso institucional y tarea de seguimiento',
    channel: 'Notificación App' as AdminAutomationRule['channel'],
    frequency: 'Diario' as AdminAutomationRule['frequency'],
  });
  const [retentionDaysDraft, setRetentionDaysDraft] = useState(identity.retentionDays || 90);

  // ============================================================================
  // M15: COMUNICACIÓN INSTITUCIONAL
  // ============================================================================
  if (moduleKey === 'm15_comunicacion') {
    const comms = useMemo(
      () =>
        moduleItems.filter(
          (i) =>
            !i.deleted &&
            i.institutionId === activeInstitution.id &&
            (i.moduleId === 'noticias_internas' || i.moduleId === 'email_oficial')
        ),
      [moduleItems, activeInstitution.id]
    );

    const handlePublishComm = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!commForm.title.trim()) return;
      await createModuleItem({
        moduleId: 'noticias_internas',
        areaId: 'area_comunidad',
        title: `[${commForm.category}] ${commForm.title.trim()}`,
        subtitle: commForm.description.trim() || commForm.category,
        category: commForm.category,
        status: commForm.urgent ? 'Urgente' : 'Publicado',
      });
      addNotification({
        title: commForm.category,
        body: commForm.title.trim(),
        level: commForm.urgent ? 'warning' : 'info',
        moduleId: 'administracion_institucional',
      });
      logAudit('Comunicado Oficial', 'Comunicación', `${commForm.category} — ${commForm.title.trim()}`);
      setCommForm({ category: 'Circular Oficial', title: '', description: '', urgent: false });
    };

    return (
      <div className="space-y-4">
        <div className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className={`text-base font-bold ${textPrimary}`}>
                15. Comunicación Institucional, Circulares y Avisos Oficiales
              </h3>
              <p className={`text-xs ${textMuted}`}>
                Comunicados, boletines, circulares oficiales, convocatorias y canal de emergencias.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => navigateTo('noticias_internas')} className={btnSecondaryCls}>Noticias</button>
              <button type="button" onClick={() => navigateTo('email_oficial')} className={btnSecondaryCls}>Email Oficial</button>
              <button type="button" onClick={() => navigateTo('chat')} className={btnSecondaryCls}>Chat Interno</button>
              <button type="button" onClick={() => navigateTo('emergencias')} className={btnSecondaryCls}>Emergencias 112</button>
            </div>
          </div>

          <form onSubmit={handlePublishComm} className={`${subCardCls} grid grid-cols-1 md:grid-cols-5 gap-2.5 mb-4 items-end`}>
            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Formato</label>
              <select className={inputCls} value={commForm.category} onChange={(e) => setCommForm((p) => ({ ...p, category: e.target.value }))}>
                <option value="Circular Oficial">Circular Oficial</option>
                <option value="Comunicado Directiva">Comunicado Directiva</option>
                <option value="Boletín Institucional">Boletín Institucional</option>
                <option value="Convocatoria General">Convocatoria General</option>
                <option value="Aviso de Emergencia">Aviso de Emergencia</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Título del Comunicado</label>
              <input className={inputCls} value={commForm.title} onChange={(e) => setCommForm((p) => ({ ...p, title: e.target.value }))} required />
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Resumen / Cuerpo</label>
              <input className={inputCls} value={commForm.description} onChange={(e) => setCommForm((p) => ({ ...p, description: e.target.value }))} />
            </div>
            <div className="flex items-center gap-2">
              <label className={`flex items-center gap-1 text-xs ${textMuted}`}>
                <input type="checkbox" checked={commForm.urgent} onChange={(e) => setCommForm((p) => ({ ...p, urgent: e.target.checked }))} />
                <span>Urgente</span>
              </label>
              <button type="submit" className={btnPrimaryCls}>
                <Megaphone className="w-3.5 h-3.5" />
                <span>Publicar</span>
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {comms.map((c) => (
              <div key={c.id} className={subCardCls}>
                <div className="flex items-center justify-between gap-2">
                  <p className={`text-sm font-bold ${textPrimary}`}>{c.title}</p>
                  <span className={`text-xs font-semibold ${c.status === 'Urgente' ? 'text-red-400' : 'text-emerald-500'}`}>
                    {c.status}
                  </span>
                </div>
                <p className={`text-xs mt-1 ${textMuted}`}>{c.subtitle || 'Sin descripción adicional'}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // M16: CONVENIOS Y RELACIONES INSTITUCIONALES
  // ============================================================================
  if (moduleKey === 'm16_convenios_relaciones') {
    const handleAddAgreement = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!agrForm.entityName.trim()) return;
      const item: AgreementPartnerRecord = {
        id: `agr_${Date.now()}`,
        institutionId: activeInstitution.id,
        partnerType: agrForm.partnerType,
        entityName: agrForm.entityName.trim(),
        contactName: agrForm.contactName.trim(),
        contactPhone: '',
        contactEmail: agrForm.contactEmail.trim(),
        purpose: agrForm.purpose.trim(),
        benefits: agrForm.benefits.trim(),
        monthlyContributionARS: Number(agrForm.monthlyContributionARS) || 0,
        startDateISO: new Date().toISOString().slice(0, 10),
        renewalDateISO: agrForm.renewalDateISO,
        status: 'Vigente',
        updatedAtISO: new Date().toISOString(),
      };
      await saveRecord('agreement', `${item.partnerType}: ${item.entityName}`, item.status, item, (prev) => ({
        ...prev,
        agreements: [item, ...prev.agreements],
      }));
      logAudit('Nuevo Convenio', 'Convenios y Relaciones', `${item.entityName} (${item.partnerType})`);
      addNotification({ title: 'Convenio Registrado', body: `Convenio con "${item.entityName}" registrado`, level: 'info', moduleId: 'administracion_institucional' });
      setAgrForm((p) => ({ ...p, entityName: '', contactName: '', contactEmail: '', purpose: '', benefits: '', monthlyContributionARS: 0 }));
    };

    return (
      <div className="space-y-4">
        <div className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className={`text-base font-bold ${textPrimary}`}>
                16. Convenios, Federaciones, Escuelas y Patrocinios ({bundle.agreements.length + finanzas.sponsors.length})
              </h3>
              <p className={`text-xs ${textMuted}`}>
                Clubes asociados, federaciones, municipios, escuelas, empresas, sponsors, beneficios mutuos y renovaciones.
              </p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => navigateTo('patrocinios_sponsors')} className={btnSecondaryCls}>Sponsors ARS$</button>
              <button type="button" onClick={() => navigateTo('federacion_afiliaciones_clubes')} className={btnSecondaryCls}>Federación</button>
            </div>
          </div>

          <form onSubmit={(e) => void handleAddAgreement(e)} className={`${subCardCls} grid grid-cols-1 md:grid-cols-6 gap-2.5 mb-4 items-end`}>
            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Tipo de Alianza</label>
              <select className={inputCls} value={agrForm.partnerType} onChange={(e) => setAgrForm((p) => ({ ...p, partnerType: e.target.value as AgreementPartnerRecord['partnerType'] }))}>
                <option value="Club Asociado">Club Asociado</option>
                <option value="Federación">Federación / Liga</option>
                <option value="Municipio">Municipio / Organismo</option>
                <option value="Escuela / Colegio">Escuela / Colegio</option>
                <option value="Empresa / Sponsor">Empresa / Sponsor</option>
                <option value="Institución Médica">Institución Médica</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Entidad / Organización</label>
              <input className={inputCls} value={agrForm.entityName} onChange={(e) => setAgrForm((p) => ({ ...p, entityName: e.target.value }))} required />
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Beneficio / Objeto</label>
              <input className={inputCls} value={agrForm.purpose} onChange={(e) => setAgrForm((p) => ({ ...p, purpose: e.target.value }))} />
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Renovación</label>
              <input type="date" className={inputCls} value={agrForm.renewalDateISO} onChange={(e) => setAgrForm((p) => ({ ...p, renewalDateISO: e.target.value }))} />
            </div>
            <button type="submit" className={btnPrimaryCls}>
              <Handshake className="w-3.5 h-3.5" />
              <span>Registrar</span>
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {bundle.agreements.map((a) => (
              <div key={a.id} className={subCardCls}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold text-[#8B5CF6]">{a.partnerType}</span>
                    <h4 className={`text-sm font-bold ${textPrimary}`}>{a.entityName}</h4>
                    <p className={`text-xs mt-0.5 ${textMuted}`}>{a.purpose || 'Acuerdo marco de cooperación'}</p>
                    <p className={`text-[11px] mt-1 ${textMuted}`}>Renueva: {a.renewalDateISO} · Contacto: {a.contactName || 'A confirmar'}</p>
                  </div>
                  <button type="button" onClick={() => void removeRecord(a.id, (prev) => ({ ...prev, agreements: prev.agreements.filter((x) => x.id !== a.id) }))} className="text-red-400">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // M17: ATENCIÓN AL MIEMBRO, CONSTANCIAS Y RETENCIÓN DE BAJAS
  // ============================================================================
  if (moduleKey === 'm17_atencion_miembro') {
    const handleAddService = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!srvForm.memberName.trim() || !srvForm.subject.trim()) return;
      const item: MemberServiceRecord = {
        id: `msrv_${Date.now()}`,
        institutionId: activeInstitution.id,
        requestType: srvForm.requestType,
        memberName: srvForm.memberName.trim(),
        dni: srvForm.dni.trim(),
        subject: srvForm.subject.trim(),
        scheduledDateISO: srvForm.scheduledDateISO,
        detail: srvForm.detail.trim(),
        retentionOffer: srvForm.requestType === 'Solicitud de Baja' ? srvForm.retentionOffer : undefined,
        status: 'Pendiente',
        updatedAtISO: new Date().toISOString(),
      };
      await saveRecord('member_service', `${item.requestType}: ${item.memberName}`, item.status, item, (prev) => ({
        ...prev,
        memberServices: [item, ...prev.memberServices],
      }));
      logAudit('Atención al Miembro', 'Atención', `Registró ${item.requestType} para ${item.memberName}`);
      addNotification({ title: 'Trámite Registrado', body: `Trámite "${item.requestType}" registrado`, level: 'info', moduleId: 'administracion_institucional' });
      setSrvForm((p) => ({ ...p, memberName: '', dni: '', subject: '', detail: '' }));
    };

    const updateServiceStatus = async (s: MemberServiceRecord, status: MemberServiceRecord['status']) => {
      const updated: MemberServiceRecord = { ...s, status, updatedAtISO: new Date().toISOString() };
      await saveRecord('member_service', `${updated.requestType}: ${updated.memberName}`, updated.status, updated, (prev) => ({
        ...prev,
        memberServices: prev.memberServices.map((x) => (x.id === updated.id ? updated : x)),
      }));
      if (s.requestType === 'Emisión de Constancia' && status === 'Resuelto') {
        exportInstitutionalTablePDF({
          institutionName: identity.legalName || activeInstitution.name,
          title: 'CONSTANCIA INSTITUCIONAL DE MEMBRESÍA ACTIVA',
          subtitle: `Emitido el ${new Date().toLocaleDateString('es-AR')} para presentar ante quien corresponda.`,
          headers: ['Titular', 'Documento', 'Concepto', 'Institución', 'Estado'],
          rows: [[s.memberName, s.dni || 'S/D', s.subject, identity.legalName || activeInstitution.name, 'Socio / Miembro Activo']],
          filenamePrefix: `constancia_${s.memberName.replace(/\s+/g, '_').toLowerCase()}`,
        });
      }
      addNotification({ title: 'Atención Actualizada', body: `Gestión marcada como ${status}`, level: 'info', moduleId: 'administracion_institucional' });
    };

    return (
      <div className="space-y-4">
        <div className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className={`text-base font-bold ${textPrimary}`}>
                17. Atención al Miembro, Turnos, Constancias PDF y Retención
              </h3>
              <p className={`text-xs ${textMuted}`}>
                Reclamos, consultas, turnos administrativos, emisión de constancias, flujo de retención de bajas y encuestas.
              </p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => navigateTo('mesa_ayuda')} className={btnSecondaryCls}>Mesa de Ayuda</button>
              <button type="button" onClick={() => navigateTo('encuestas')} className={btnSecondaryCls}>Encuestas NPS</button>
            </div>
          </div>

          <form onSubmit={(e) => void handleAddService(e)} className={`${subCardCls} grid grid-cols-1 md:grid-cols-6 gap-2.5 mb-4 items-end`}>
            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Tipo de Trámite</label>
              <select className={inputCls} value={srvForm.requestType} onChange={(e) => setSrvForm((p) => ({ ...p, requestType: e.target.value as MemberServiceRecord['requestType'] }))}>
                <option value="Turno Administrativo">Turno Administrativo</option>
                <option value="Emisión de Constancia">Emisión de Constancia PDF</option>
                <option value="Solicitud de Baja">Solicitud de Baja (Retención)</option>
                <option value="Actualización de Datos">Actualización de Datos</option>
                <option value="Encuesta / Sugerencia">Reclamo / Sugerencia</option>
              </select>
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Miembro / Socio</label>
              <input className={inputCls} value={srvForm.memberName} onChange={(e) => setSrvForm((p) => ({ ...p, memberName: e.target.value }))} required />
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>DNI</label>
              <input className={inputCls} value={srvForm.dni} onChange={(e) => setSrvForm((p) => ({ ...p, dni: e.target.value }))} />
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Asunto / Motivo</label>
              <input className={inputCls} value={srvForm.subject} onChange={(e) => setSrvForm((p) => ({ ...p, subject: e.target.value }))} required />
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Fecha Turno / Detalle</label>
              <input type="date" className={inputCls} value={srvForm.scheduledDateISO} onChange={(e) => setSrvForm((p) => ({ ...p, scheduledDateISO: e.target.value }))} />
            </div>
            <button type="submit" className={btnPrimaryCls}>
              <Headphones className="w-3.5 h-3.5" />
              <span>Crear Gestión</span>
            </button>
          </form>

          <div className="space-y-2">
            {bundle.memberServices.map((s) => (
              <div key={s.id} className={`${subCardCls} flex flex-wrap items-center justify-between gap-2 text-xs`}>
                <div>
                  <span className="font-bold text-[#8B5CF6]">{s.requestType}</span>
                  <p className={`text-sm font-bold ${textPrimary}`}>{s.memberName} — {s.subject}</p>
                  {s.retentionOffer && <p className="text-amber-500">Propuesta retención: {s.retentionOffer}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`font-bold ${s.status === 'Retenido' || s.status === 'Resuelto' ? 'text-emerald-500' : 'text-amber-500'}`}>
                    {s.status}
                  </span>
                  {s.status === 'Pendiente' && (
                    <>
                      {s.requestType === 'Solicitud de Baja' ? (
                        <>
                          <button type="button" onClick={() => void updateServiceStatus(s, 'Retenido')} className={btnPrimaryCls}>Marcar Retenido</button>
                          <button type="button" onClick={() => void updateServiceStatus(s, 'Baja Confirmada')} className={btnSecondaryCls}>Confirmar Baja</button>
                        </>
                      ) : (
                        <button type="button" onClick={() => void updateServiceStatus(s, 'Resuelto')} className={btnPrimaryCls}>
                          {s.requestType === 'Emisión de Constancia' ? 'Emitir Constancia PDF' : 'Resolver'}
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // M18: SEGURIDAD, AUDITORÍA Y BACKUP INSTITUCIONAL
  // ============================================================================
  if (moduleKey === 'm18_seguridad_auditoria') {
    const filteredLogs = auditLogs.filter((l) => {
      if (!auditFilter.trim()) return true;
      const q = auditFilter.trim().toLowerCase();
      return (
        l.action.toLowerCase().includes(q) ||
        l.moduleId.toLowerCase().includes(q) ||
        l.actorName.toLowerCase().includes(q) ||
        l.details.toLowerCase().includes(q)
      );
    });

    const handleAddIncident = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!secForm.title.trim()) return;
      const item: SecurityIncidentRecord = {
        id: `sec_${Date.now()}`,
        institutionId: activeInstitution.id,
        kind: secForm.kind,
        title: secForm.title.trim(),
        actorOrDevice: secForm.actorOrDevice.trim() || user?.email || 'Terminal Central',
        locationOrIp: 'Red Institucional',
        severity: secForm.severity,
        dateISO: new Date().toISOString().slice(0, 10),
        detail: secForm.detail.trim(),
        status: 'Activo',
        updatedAtISO: new Date().toISOString(),
      };
      await saveRecord('security_incident', `${item.kind}: ${item.title}`, item.status, item, (prev) => ({
        ...prev,
        securityIncidents: [item, ...prev.securityIncidents],
      }));
      logAudit('Registro Seguridad', 'Seguridad y Auditoría', `${item.kind}: ${item.title}`);
      addNotification({ title: 'Seguridad', body: 'Evento de seguridad registrado.', level: 'info', moduleId: 'administracion_institucional' });
      setSecForm((p) => ({ ...p, title: '', actorOrDevice: '', detail: '' }));
    };

    const handleDownloadBackup = async () => {
      const payload = {
        exportedAtISO: new Date().toISOString(),
        institutionId: activeInstitution.id,
        institutionName: activeInstitution.name,
        adminBundle: bundle,
        finanzas,
        hr,
        instalaciones,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup_institucional_${activeInstitution.code}_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      const bkpRecord: SecurityIncidentRecord = {
        id: `bkp_${Date.now()}`,
        institutionId: activeInstitution.id,
        kind: 'Backup Institucional',
        title: `Respaldo completo JSON (${new Date().toLocaleDateString('es-AR')})`,
        actorOrDevice: user?.displayName || 'Administrador',
        locationOrIp: 'Descarga local verificada',
        severity: 'Info',
        dateISO: new Date().toISOString().slice(0, 10),
        detail: `${bundle.documents.length} docs, ${bundle.authorities.length} autoridades, ${bundle.risks.length} riesgos.`,
        status: 'Completado',
        updatedAtISO: new Date().toISOString(),
      };
      await saveRecord('security_incident', bkpRecord.title, 'Completado', bkpRecord, (prev) => ({
        ...prev,
        securityIncidents: [bkpRecord, ...prev.securityIncidents],
      }));
      logAudit('Backup Institucional', 'Seguridad', 'Descargó copia de seguridad JSON completa');
      addNotification({ title: 'Backup Institucional', body: 'Copia de seguridad descargada.', level: 'info', moduleId: 'administracion_institucional' });
    };

    const handleRestoreBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result)) as { adminBundle?: InstitutionalAdminBundle };
          if (!parsed.adminBundle || !Array.isArray(parsed.adminBundle.authorities)) {
            addNotification({ title: 'Respaldo inválido', body: 'El archivo JSON no corresponde a un respaldo válido de Administración Institucional.', level: 'critical', moduleId: 'administracion_institucional' });
            return;
          }
          requestDoubleConfirm({
            title: 'Restaurar respaldo institucional completo',
            description: `Se restaurarán los registros de ${file.name} para ${activeInstitution.name}.`,
            confirmLabel: 'Restaurar ahora',
            onConfirm: () => {
              replaceEntireBundle(parsed.adminBundle!);
              logAudit('Restauración Backup', 'Seguridad', `Restauró respaldo desde ${file.name}`);
              addNotification({ title: 'Respaldo restaurado', body: 'Respaldo institucional restaurado correctamente.', level: 'info', moduleId: 'administracion_institucional' });
            },
          });
        } catch {
          addNotification({ title: 'Error de lectura', body: 'Error leyendo archivo JSON de respaldo.', level: 'critical', moduleId: 'administracion_institucional' });
        }
      };
      reader.readAsText(file);
    };

    return (
      <div className="space-y-4">
        <div className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className={`text-base font-bold ${textPrimary}`}>
                18. Seguridad, Auditoría Trazable, Incidentes y Backups
              </h3>
              <p className={`text-xs ${textMuted}`}>
                Historial inmutable de acciones, control de sesiones, alertas de seguridad, incidentes y respaldos descargables.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => void handleDownloadBackup()} className={btnPrimaryCls}>
                <HardDriveDownload className="w-3.5 h-3.5" />
                <span>Descargar Backup JSON</span>
              </button>
              <label className={`${btnSecondaryCls} cursor-pointer`}>
                <Upload className="w-3.5 h-3.5" />
                <span>Restaurar JSON</span>
                <input type="file" accept=".json" onChange={handleRestoreBackup} className="hidden" />
              </label>
              <button type="button" onClick={() => navigateTo('papelera')} className={btnSecondaryCls}>
                Papelera Segura
              </button>
            </div>
          </div>

          <form onSubmit={(e) => void handleAddIncident(e)} className={`${subCardCls} grid grid-cols-1 md:grid-cols-5 gap-2.5 mb-4 items-end`}>
            <select className={inputCls} value={secForm.kind} onChange={(e) => setSecForm((p) => ({ ...p, kind: e.target.value as SecurityIncidentRecord['kind'] }))}>
              <option value="Sesión Activa">Sesión Activa / Dispositivo</option>
              <option value="Intento Fallido">Intento Fallido</option>
              <option value="Alerta de Seguridad">Alerta de Seguridad</option>
              <option value="Incidente Operativo">Incidente Operativo</option>
            </select>
            <input className={inputCls} placeholder="Título / Evento" value={secForm.title} onChange={(e) => setSecForm((p) => ({ ...p, title: e.target.value }))} required />
            <input className={inputCls} placeholder="Usuario / Dispositivo" value={secForm.actorOrDevice} onChange={(e) => setSecForm((p) => ({ ...p, actorOrDevice: e.target.value }))} />
            <select className={inputCls} value={secForm.severity} onChange={(e) => setSecForm((p) => ({ ...p, severity: e.target.value as SecurityIncidentRecord['severity'] }))}>
              <option value="Info">Info</option>
              <option value="Advertencia">Advertencia</option>
              <option value="Crítica">Crítica</option>
            </select>
            <button type="submit" className={btnSecondaryCls}>
              <Shield className="w-3.5 h-3.5" />
              <span>Registrar Evento</span>
            </button>
          </form>

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <input
              className={`${inputCls} max-w-md`}
              placeholder="Filtrar registro de auditoría por acción, módulo o actor..."
              value={auditFilter}
              onChange={(e) => setAuditFilter(e.target.value)}
            />
            <button
              type="button"
              onClick={() =>
                exportInstitutionalTableCSV(
                  'auditoria_institucional',
                  ['FechaHora', 'Actor', 'Módulo', 'Acción', 'Detalle'],
                  filteredLogs.map((l) => [l.createdAt, l.actorName, l.moduleId, l.action, l.details])
                )
              }
              className={btnSecondaryCls}
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar Auditoría</span>
            </button>
          </div>

          <div className="overflow-x-auto max-h-72 overflow-y-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className={`border-b text-left ${isDark ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                  <th className="py-2 pr-3 font-semibold">Fecha/Hora</th>
                  <th className="py-2 pr-3 font-semibold">Actor</th>
                  <th className="py-2 pr-3 font-semibold">Módulo</th>
                  <th className="py-2 pr-3 font-semibold">Acción</th>
                  <th className="py-2 font-semibold">Detalle</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-white/10' : 'divide-slate-200'}`}>
                {filteredLogs.slice(0, 60).map((l) => (
                  <tr key={l.id}>
                    <td className={`py-2 pr-3 tabular-nums ${textMuted}`}>{l.createdAt.slice(0, 19).replace('T', ' ')}</td>
                    <td className={`py-2 pr-3 font-semibold ${textPrimary}`}>{l.actorName}</td>
                    <td className={`py-2 pr-3 ${textMuted}`}>{l.moduleId}</td>
                    <td className="py-2 pr-3 font-semibold text-[#3B7DDD]">{l.action}</td>
                    <td className={`py-2 ${textPrimary}`}>{l.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // M19: INDICADORES Y SUPERVISIÓN EJECUTIVA
  // ============================================================================
  if (moduleKey === 'm19_indicadores_supervision') {
    const activeMembers = registry.persons.filter((p) => p.status === 'Habilitado').length;
    const paidPct =
      registry.persons.length > 0
        ? Math.round(
            (registry.persons.filter((p) => p.feeStatus === 'Al día' || p.feeStatus === 'Becado').length /
              registry.persons.length) *
              100
          )
        : 100;
    const occupancyTotal = instalaciones.spaces.reduce((a, b) => a + b.capacity, 0);
    const occupancyUsed = instalaciones.spaces.reduce((a, b) => a + b.occupied, 0);
    const occupancyPct = occupancyTotal > 0 ? Math.round((occupancyUsed / occupancyTotal) * 100) : 0;

    return (
      <div className="space-y-4">
        <div className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className={`text-base font-bold ${textPrimary}`}>
                19. Indicadores Ejecutivos y Supervisión Integral
              </h3>
              <p className={`text-xs ${textMuted}`}>
                Consolidado de actividad institucional, cobranza, ocupación, cumplimiento y reportes descargables.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  exportInstitutionalTablePDF({
                    institutionName: identity.legalName || activeInstitution.name,
                    title: 'Reporte Ejecutivo de Indicadores y Supervisión',
                    headers: ['Dimensión', 'Estado', 'Índice %', 'Diagnóstico'],
                    rows: semaforo.map((s) => [s.label, s.status.toUpperCase(), `${s.scorePct}%`, s.summary]),
                    filenamePrefix: 'supervision_ejecutiva',
                  })
                }
                className={btnSecondaryCls}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>PDF Ejecutivo</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  void exportInstitutionalExcel({
                    institutionName: identity.legalName || activeInstitution.name,
                    sheetTitle: 'Indicadores',
                    headers: ['Dimensión', 'Estado', 'Índice %', 'Resumen'],
                    rows: semaforo.map((s) => [s.label, s.status, s.scorePct, s.summary]),
                    filenamePrefix: 'kpi_institucionales',
                  })
                }
                className={btnSecondaryCls}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Excel</span>
              </button>
              <button type="button" onClick={() => window.print()} className={btnPrimaryCls}>
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
            <div className={subCardCls}>
              <span className={`text-xs ${textMuted}`}>Tasa Socios Habilitados</span>
              <p className={`text-2xl font-bold tabular-nums mt-1 ${textPrimary}`}>{activeMembers} / {registry.persons.length}</p>
            </div>
            <div className={subCardCls}>
              <span className={`text-xs ${textMuted}`}>Cumplimiento de Cuotas</span>
              <p className="text-2xl font-bold tabular-nums mt-1 text-emerald-500">{paidPct}%</p>
            </div>
            <div className={subCardCls}>
              <span className={`text-xs ${textMuted}`}>Asistencia Global</span>
              <p className="text-2xl font-bold tabular-nums mt-1 text-[#3B7DDD]">{Math.round(averageAttendancePct)}%</p>
            </div>
            <div className={subCardCls}>
              <span className={`text-xs ${textMuted}`}>Uso de Capacidad Edilicia</span>
              <p className={`text-2xl font-bold tabular-nums mt-1 ${textPrimary}`}>{occupancyPct}%</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {semaforo.map((dim) => (
              <div key={dim.key} className={subCardCls}>
                <div className="flex items-center justify-between">
                  <span className={`text-sm font-bold ${textPrimary}`}>{dim.label}</span>
                  <span className="text-sm font-bold tabular-nums" style={{ color: getSemaforoColor(dim.status) }}>
                    {dim.scorePct}% · {dim.status.toUpperCase()}
                  </span>
                </div>
                <p className={`text-xs mt-1 ${textMuted}`}>{dim.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // M20: CONFIGURACIÓN, MÓDULOS ACTIVOS Y AUTOMATIZACIONES EJECUTABLES
  // ============================================================================
  const handleAddAutomation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!autoForm.name.trim()) return;
    const item: AdminAutomationRule = {
      id: `auto_${Date.now()}`,
      institutionId: activeInstitution.id,
      name: autoForm.name.trim(),
      triggerEvent: autoForm.triggerEvent,
      conditionText: autoForm.conditionText,
      actionSummary: autoForm.actionSummary,
      channel: autoForm.channel,
      frequency: autoForm.frequency,
      runCount: 0,
      active: true,
      updatedAtISO: new Date().toISOString(),
    };
    await saveRecord('automation_rule', item.name, 'Activa', item, (prev) => ({
      ...prev,
      automations: [item, ...prev.automations],
    }));
    logAudit('Alta Automatización', 'Configuración', `Creó regla "${item.name}"`);
    addNotification({ title: 'Automatización Activa', body: `Automatización "${item.name}" activada`, level: 'info', moduleId: 'administracion_institucional' });
    setAutoForm((p) => ({ ...p, name: '' }));
  };

  const handleRunAutomationNow = async (rule: AdminAutomationRule) => {
    const updated: AdminAutomationRule = {
      ...rule,
      lastRunISO: new Date().toISOString(),
      runCount: rule.runCount + 1,
      updatedAtISO: new Date().toISOString(),
    };
    await saveRecord('automation_rule', updated.name, 'Activa', updated, (prev) => ({
      ...prev,
      automations: prev.automations.map((r) => (r.id === updated.id ? updated : r)),
    }));
    addNotification({ title: 'Automatización Ejecutada', body: `[Automatización: ${rule.name}] ${rule.actionSummary} (${decisions.length} elementos en cola)`, level: 'info', moduleId: 'administracion_institucional' });
    logAudit('Ejecutó Automatización', 'Automatizaciones', `Disparó manualmente "${rule.name}"`);
  };

  const handleSaveRetention = async () => {
    const nextId = { ...identity, retentionDays: retentionDaysDraft, updatedAtISO: new Date().toISOString() };
    await saveRecord('identity_profile', nextId.legalName, 'Vigente', nextId, (prev) => ({
      ...prev,
      identity: nextId,
    }));
    addNotification({ title: 'Retención Actualizada', body: `Política de retención fijada en ${retentionDaysDraft} días`, level: 'info', moduleId: 'administracion_institucional' });
  };

  return (
    <div className="space-y-4">
      <div className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className={`text-base font-bold ${textPrimary}`}>
              20. Configuración Institucional, Módulos Activos y Automatizaciones
            </h3>
            <p className={`text-xs ${textMuted}`}>
              Reglas automáticas ejecutables, habilitación de módulos de plataforma, campos personalizados y retención de datos.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => navigateTo('campos_personalizados')} className={btnSecondaryCls}>Campos Dinámicos</button>
            <button type="button" onClick={() => navigateTo('qr_hub')} className={btnSecondaryCls}>QR Hub</button>
            <button type="button" onClick={() => navigateTo('configuracion')} className={btnSecondaryCls}>Ajustes Sistema</button>
          </div>
        </div>

        <form onSubmit={(e) => void handleAddAutomation(e)} className={`${subCardCls} grid grid-cols-1 md:grid-cols-5 gap-2.5 mb-4 items-end`}>
          <input className={inputCls} placeholder="Nombre de regla (ej: Alerta Vencimientos)" value={autoForm.name} onChange={(e) => setAutoForm((p) => ({ ...p, name: e.target.value }))} required />
          <input className={inputCls} placeholder="Disparador" value={autoForm.triggerEvent} onChange={(e) => setAutoForm((p) => ({ ...p, triggerEvent: e.target.value }))} />
          <input className={inputCls} placeholder="Acción automática" value={autoForm.actionSummary} onChange={(e) => setAutoForm((p) => ({ ...p, actionSummary: e.target.value }))} />
          <select className={inputCls} value={autoForm.frequency} onChange={(e) => setAutoForm((p) => ({ ...p, frequency: e.target.value as AdminAutomationRule['frequency'] }))}>
            <option value="Tiempo Real">Tiempo Real</option>
            <option value="Diario">Diario</option>
            <option value="Semanal">Semanal</option>
            <option value="Mensual">Mensual</option>
          </select>
          <button type="submit" className={btnPrimaryCls}>
            <Sliders className="w-3.5 h-3.5" />
            <span>Crear Regla</span>
          </button>
        </form>

        <div className="space-y-2 mb-5">
          {bundle.automations.map((r) => (
            <div key={r.id} className={`${subCardCls} flex flex-wrap items-center justify-between gap-2 text-xs`}>
              <div>
                <p className={`text-sm font-bold ${textPrimary}`}>{r.name} · {r.frequency}</p>
                <p className={textMuted}>Cuando: {r.triggerEvent} → {r.actionSummary} (Ejecuciones: {r.runCount})</p>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => void handleRunAutomationNow(r)} className={btnPrimaryCls}>
                  <Play className="w-3.5 h-3.5" />
                  <span>Ejecutar Ahora</span>
                </button>
                <button type="button" onClick={() => void removeRecord(r.id, (prev) => ({ ...prev, automations: prev.automations.filter((x) => x.id !== r.id) }))} className="text-red-400 p-1">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className={subCardCls}>
            <h4 className={`text-sm font-bold mb-2 ${textPrimary}`}>Política de Retención y Papelera</h4>
            <div className="flex items-center gap-2">
              <input type="number" min={30} max={365} className={`${inputCls} w-28`} value={retentionDaysDraft} onChange={(e) => setRetentionDaysDraft(Number(e.target.value))} />
              <span className={`text-xs ${textMuted}`}>días antes de purga definitiva</span>
              <button type="button" onClick={() => void handleSaveRetention()} className={btnSecondaryCls}>Guardar Política</button>
            </div>
          </div>

          <div className={subCardCls}>
            <h4 className={`text-sm font-bold mb-2 ${textPrimary}`}>Activación Rápida de Módulos Institucionales</h4>
            <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
              {SYSTEM_MODULES.filter((m) =>
                ['finanzas', 'personas', 'recursos_humanos', 'instalaciones', 'asistencia', 'inscripcion_integral', 'compras_proveedores', 'becas_beneficios'].includes(m.id)
              ).map((mod) => {
                const disabled = disabledModuleIds.includes(mod.id);
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => toggleGlobalModule(mod.id)}
                    className={`px-2.5 py-1 rounded text-xs border ${
                      disabled
                        ? 'border-red-500/40 bg-red-500/10 text-red-400'
                        : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500 font-semibold'
                    }`}
                  >
                    {mod.shortTitle}: {disabled ? 'Desactivado' : 'Activo'}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
