import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CalendarCheck,
  CheckCircle2,
  FileSignature,
  FileText,
  FolderArchive,
  PenTool,
  Plus,
  QrCode,
  ShieldAlert,
  Trash2,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import {
  loadOrInitAttendanceSystem,
  recordQuickAttendanceLocal,
} from '../../../lib/attendanceQuickSync';
import type { FacilitySpaceRecord, FacilityType } from '../../../lib/instalacionesUtils';
import {
  computeDaysUntilISO,
  exportInstitutionalTableCSV,
  exportInstitutionalTablePDF,
} from '../../../lib/institutionalAdminPure';
import type {
  AdminModuleKey,
  DamageReportRecord,
  InstitutionalDocType,
  InstitutionalDocumentRecord,
} from '../../../types/institutionalAdmin';
import type { AdminSharedProps } from './adminViewProps';

const DOC_TYPES: InstitutionalDocType[] = [
  'Estatuto',
  'Contrato',
  'Convenio',
  'Acta',
  'Certificado',
  'Seguro',
  'Habilitación',
  'Normativa',
];

export const GroupOperacionesViews: React.FC<
  AdminSharedProps & {
    moduleKey: Extract<
      AdminModuleKey,
      | 'm11_instalaciones_patrimonio'
      | 'm12_documentacion'
      | 'm13_inscripciones_admisiones'
      | 'm14_asistencia_institucional'
    >;
  }
> = ({
  moduleKey,
  isDark,
  bundle,
  identity,
  saveRecord,
  removeRecord,
  hr,
  instalaciones,
  updateInstalaciones,
  registry,
  categoryRegistry,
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
    logAudit,
    addNotification,
    setSignaturePadOpen,
    lastSignatureDataUrl,
    setLastSignatureDataUrl,
    navigateTo,
  } = useSportPro();

  // M11 Facilities & Damage state
  const [facTab, setFacTab] = useState<'espacios' | 'danos' | 'inventario'>('espacios');
  const [spaceForm, setSpaceForm] = useState({
    name: '',
    venue: activeInstitution.branches?.[0]?.name || 'Sede Central',
    type: 'Campo / Cancha' as FacilityType,
    capacity: 30,
    manager: 'Encargado de Predio',
  });
  const [dmgForm, setDmgForm] = useState({
    sedeName: activeInstitution.branches?.[0]?.name || 'Sede Central',
    spaceName: instalaciones.spaces[0]?.name || 'Sector Principal',
    assetName: '',
    severity: 'Media' as DamageReportRecord['severity'],
    estimatedCostARS: 0,
    description: '',
  });

  // M12 Document Vault state
  const [docFilterType, setDocFilterType] = useState<string>('Todos');
  const [docForm, setDocForm] = useState({
    docType: 'Contrato' as InstitutionalDocType,
    title: '',
    entityOrCounterparty: '',
    expiresAtISO: '',
    sedeName: activeInstitution.branches?.[0]?.name || 'Sede Central',
    bodyText: '',
  });

  // M14 Quick Attendance state
  const [attRefreshTick, setAttRefreshTick] = useState(0);
  const [quickPersonName, setQuickPersonName] = useState('');
  const [quickRoleType, setQuickRoleType] = useState<'Socio/Atleta' | 'Personal RRHH'>('Socio/Atleta');
  const [quickMark, setQuickMark] = useState<'P' | 'T' | 'J' | 'A'>('P');

  const attSystem = useMemo(
    () => loadOrInitAttendanceSystem(activeInstitution.id, user?.displayName),
    [activeInstitution.id, user?.displayName, attRefreshTick]
  );

  // ============================================================================
  // M11: INSTALACIONES, PATRIMONIO Y REPORTES DE DAÑOS
  // ============================================================================
  if (moduleKey === 'm11_instalaciones_patrimonio') {
    const handleAddSpace = (e: React.FormEvent) => {
      e.preventDefault();
      if (!spaceForm.name.trim()) return;
      const item: FacilitySpaceRecord = {
        id: `sp_${Date.now()}`,
        code: `ESP-${String(instalaciones.spaces.length + 1).padStart(2, '0')}`,
        name: spaceForm.name.trim(),
        venue: spaceForm.venue,
        type: spaceForm.type,
        capacity: Number(spaceForm.capacity) || 20,
        occupied: 0,
        status: 'Operativa',
        surface: 'Estándar',
        manager: spaceForm.manager,
        hourlyRate: 0,
        nextSlot: 'Disponible',
      };
      updateInstalaciones((prev) => ({ ...prev, spaces: [item, ...prev.spaces] }));
      logAudit('Alta de Espacio', 'Instalaciones', `${item.name} (${item.venue})`);
      addNotification({ title: 'Espacio Creado', body: `Espacio "${item.name}" creado`, level: 'info', moduleId: 'administracion_institucional' });
      setSpaceForm((p) => ({ ...p, name: '' }));
    };

    const handleAddDamage = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!dmgForm.assetName.trim()) return;
      const item: DamageReportRecord = {
        id: `dmg_${Date.now()}`,
        institutionId: activeInstitution.id,
        code: `DMG-${String(bundle.damageReports.length + 1).padStart(3, '0')}`,
        sedeName: dmgForm.sedeName,
        spaceName: dmgForm.spaceName,
        assetName: dmgForm.assetName.trim(),
        severity: dmgForm.severity,
        reportedBy: user?.displayName || 'Operaciones',
        reportedAtISO: new Date().toISOString().slice(0, 10),
        estimatedCostARS: Number(dmgForm.estimatedCostARS) || 0,
        description: dmgForm.description.trim(),
        status: 'Reportado',
        updatedAtISO: new Date().toISOString(),
      };
      await saveRecord('damage_report', `${item.code}: ${item.assetName}`, item.status, item, (prev) => ({
        ...prev,
        damageReports: [item, ...prev.damageReports],
      }));
      logAudit('Reporte de Daño', 'Instalaciones', `${item.code} en ${item.spaceName}: ${item.assetName}`);
      addNotification({ title: 'Reporte de Daño', body: `Reporte ${item.code} registrado`, level: 'warning', moduleId: 'administracion_institucional' });
      setDmgForm((p) => ({ ...p, assetName: '', estimatedCostARS: 0, description: '' }));
    };

    const resolveDamage = async (r: DamageReportRecord) => {
      const updated: DamageReportRecord = { ...r, status: 'Resuelto', updatedAtISO: new Date().toISOString() };
      await saveRecord('damage_report', `${updated.code}: ${updated.assetName}`, updated.status, updated, (prev) => ({
        ...prev,
        damageReports: prev.damageReports.map((x) => (x.id === updated.id ? updated : x)),
      }));
      addNotification({ title: 'Daño Resuelto', body: `${r.code} marcado como resuelto`, level: 'info', moduleId: 'administracion_institucional' });
    };

    return (
      <div className="space-y-4">
        <div className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className={`text-base font-bold ${textPrimary}`}>
                11. Instalaciones, Patrimonio, Inventario y Reportes de Daños
              </h3>
              <p className={`text-xs ${textMuted}`}>
                Sedes, canchas, gimnasios, vestuarios, inventario, mantenimiento preventivo y reportes de roturas.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setFacTab('espacios')} className={facTab === 'espacios' ? btnPrimaryCls : btnSecondaryCls}>
                Espacios ({instalaciones.spaces.length})
              </button>
              <button type="button" onClick={() => setFacTab('danos')} className={facTab === 'danos' ? btnPrimaryCls : btnSecondaryCls}>
                Reportes de Daños ({bundle.damageReports.length})
              </button>
              <button type="button" onClick={() => setFacTab('inventario')} className={facTab === 'inventario' ? btnPrimaryCls : btnSecondaryCls}>
                Inventario ({instalaciones.inventoryItems.length})
              </button>
              <button type="button" onClick={() => navigateTo('instalaciones')} className={btnSecondaryCls}>
                <span>Abrir Instalaciones</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {facTab === 'espacios' && (
            <div className="space-y-4">
              <form onSubmit={handleAddSpace} className={`${subCardCls} grid grid-cols-1 md:grid-cols-5 gap-2.5 items-end`}>
                <input className={inputCls} placeholder="Nombre cancha / salón / pileta" value={spaceForm.name} onChange={(e) => setSpaceForm((p) => ({ ...p, name: e.target.value }))} required />
                <input className={inputCls} placeholder="Sede" value={spaceForm.venue} onChange={(e) => setSpaceForm((p) => ({ ...p, venue: e.target.value }))} />
                <select className={inputCls} value={spaceForm.type} onChange={(e) => setSpaceForm((p) => ({ ...p, type: e.target.value as FacilityType }))}>
                  <option value="Campo / Cancha">Campo / Cancha</option>
                  <option value="Sala Indoor">Sala Indoor / Gimnasio</option>
                  <option value="Acuático">Acuático / Piscina</option>
                  <option value="Recuperación / Médico">Vestuario / Oficina / Médico</option>
                </select>
                <input type="number" className={inputCls} placeholder="Capacidad" value={spaceForm.capacity} onChange={(e) => setSpaceForm((p) => ({ ...p, capacity: Number(e.target.value) }))} />
                <button type="submit" className={btnPrimaryCls}>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Crear Espacio</span>
                </button>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {instalaciones.spaces.map((sp) => (
                  <div key={sp.id} className={subCardCls}>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono text-[#3B7DDD]">{sp.code} · {sp.type}</span>
                      <span className={`text-xs font-bold ${sp.status === 'Operativa' ? 'text-emerald-500' : 'text-amber-500'}`}>{sp.status}</span>
                    </div>
                    <h4 className={`text-sm font-bold mt-1 ${textPrimary}`}>{sp.name}</h4>
                    <p className={`text-xs mt-0.5 ${textMuted}`}>
                      {sp.venue} · Aforo: {sp.occupied}/{sp.capacity} · Enc.: {sp.manager}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {facTab === 'danos' && (
            <div className="space-y-4">
              <form onSubmit={(e) => void handleAddDamage(e)} className={`${subCardCls} grid grid-cols-1 md:grid-cols-6 gap-2.5 items-end`}>
                <input className={inputCls} placeholder="Sector / Espacio" value={dmgForm.spaceName} onChange={(e) => setDmgForm((p) => ({ ...p, spaceName: e.target.value }))} />
                <input className={inputCls} placeholder="Equipo / Elemento dañado" value={dmgForm.assetName} onChange={(e) => setDmgForm((p) => ({ ...p, assetName: e.target.value }))} required />
                <select className={inputCls} value={dmgForm.severity} onChange={(e) => setDmgForm((p) => ({ ...p, severity: e.target.value as DamageReportRecord['severity'] }))}>
                  <option value="Baja">Baja</option>
                  <option value="Media">Media</option>
                  <option value="Alta">Alta</option>
                  <option value="Crítica">Crítica</option>
                </select>
                <input type="number" className={inputCls} placeholder="Costo est. reparación" value={dmgForm.estimatedCostARS || ''} onChange={(e) => setDmgForm((p) => ({ ...p, estimatedCostARS: Number(e.target.value) }))} />
                <input className={inputCls} placeholder="Detalle" value={dmgForm.description} onChange={(e) => setDmgForm((p) => ({ ...p, description: e.target.value }))} />
                <button type="submit" className={btnPrimaryCls}>
                  <Wrench className="w-3.5 h-3.5" />
                  <span>Reportar Daño</span>
                </button>
              </form>

              <div className="space-y-2">
                {bundle.damageReports.map((r) => (
                  <div key={r.id} className={`${subCardCls} flex flex-wrap items-center justify-between gap-2 text-xs`}>
                    <div>
                      <span className="font-bold text-[#C83246]">{r.code} · {r.severity}</span>
                      <p className={`font-semibold text-sm ${textPrimary}`}>{r.assetName} — {r.spaceName} ({r.sedeName})</p>
                      <p className={textMuted}>{r.description} · Costo est.: {activeInstitution.currency} {r.estimatedCostARS.toLocaleString('es-AR')}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`font-bold ${r.status === 'Resuelto' ? 'text-emerald-500' : 'text-amber-500'}`}>{r.status}</span>
                      {r.status !== 'Resuelto' && (
                        <button type="button" onClick={() => void resolveDamage(r)} className={btnSecondaryCls}>Resolver</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {facTab === 'inventario' && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className={`border-b text-left ${isDark ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                    <th className="py-2 pr-3 font-semibold">SKU</th>
                    <th className="py-2 pr-3 font-semibold">Elemento</th>
                    <th className="py-2 pr-3 font-semibold">Categoría</th>
                    <th className="py-2 pr-3 font-semibold">Depósito</th>
                    <th className="py-2 pr-3 font-semibold text-right">Stock</th>
                    <th className="py-2 font-semibold">Estado</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDark ? 'divide-white/10' : 'divide-slate-200'}`}>
                  {instalaciones.inventoryItems.map((it) => (
                    <tr key={it.id}>
                      <td className={`py-2 pr-3 font-mono ${textMuted}`}>{it.sku}</td>
                      <td className={`py-2 pr-3 font-semibold ${textPrimary}`}>{it.name}</td>
                      <td className={`py-2 pr-3 ${textMuted}`}>{it.category}</td>
                      <td className={`py-2 pr-3 ${textMuted}`}>{it.warehouse}</td>
                      <td className={`py-2 pr-3 text-right tabular-nums ${textPrimary}`}>{it.qty}</td>
                      <td className="py-2 font-semibold text-emerald-500">{it.status}</td>
                    </tr>
                  ))}
                  {instalaciones.inventoryItems.length === 0 && (
                    <tr>
                      <td colSpan={6} className={`py-6 text-center ${textMuted}`}>
                        Sin ítems cargados en patrimonio aún. Gestiona el inventario completo desde Instalaciones & Inventario.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ============================================================================
  // M12: DOCUMENTACIÓN INSTITUCIONAL, VENCIMIENTOS, VERSIONADO Y FIRMA
  // ============================================================================
  if (moduleKey === 'm12_documentacion') {
    const visibleDocs = bundle.documents.filter((d) =>
      docFilterType === 'Todos' ? true : d.docType === docFilterType
    );

    const handleAddDoc = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!docForm.title.trim()) return;
      const days = computeDaysUntilISO(docForm.expiresAtISO);
      const computedStatus: InstitutionalDocumentRecord['status'] =
        days !== null && days < 0 ? 'Vencido' : days !== null && days <= 30 ? 'Por Vencer' : 'Vigente';

      const item: InstitutionalDocumentRecord = {
        id: `idoc_${Date.now()}`,
        institutionId: activeInstitution.id,
        docType: docForm.docType,
        code: `DOC-${String(bundle.documents.length + 1).padStart(4, '0')}`,
        title: docForm.title.trim(),
        entityOrCounterparty: docForm.entityOrCounterparty.trim() || identity.legalName,
        version: '1.0',
        issuedAtISO: new Date().toISOString().slice(0, 10),
        expiresAtISO: docForm.expiresAtISO || undefined,
        sedeName: docForm.sedeName,
        ownerName: user?.displayName || 'Secretaría General',
        bodyText: docForm.bodyText.trim(),
        signatureDataUrl: lastSignatureDataUrl || undefined,
        status: computedStatus,
        versions: [{ version: '1.0', dateISO: new Date().toISOString().slice(0, 10), note: 'Registro inicial' }],
        updatedAtISO: new Date().toISOString(),
      };
      await saveRecord('institutional_doc', `${item.code}: ${item.title}`, item.status, item, (prev) => ({
        ...prev,
        documents: [item, ...prev.documents],
      }));
      if (lastSignatureDataUrl) setLastSignatureDataUrl(null);
      logAudit('Archivo Documental', 'Documentación', `Cargó ${item.docType} ${item.code}: ${item.title}`);
      addNotification({ title: 'Documento Archivado', body: `Documento "${item.title}" archivado`, level: 'info', moduleId: 'administracion_institucional' });
      setDocForm((p) => ({ ...p, title: '', entityOrCounterparty: '', expiresAtISO: '', bodyText: '' }));
    };

    const handleAttachSignature = async (docItem: InstitutionalDocumentRecord) => {
      if (!lastSignatureDataUrl) {
        setSignaturePadOpen(true);
        addNotification({ title: 'Firma Digital', body: 'Firma en el lienzo y vuelve a pulsar "Estampar Firma"', level: 'info', moduleId: 'administracion_institucional' });
        return;
      }
      const updated: InstitutionalDocumentRecord = {
        ...docItem,
        signatureDataUrl: lastSignatureDataUrl,
        versions: [
          { version: `${docItem.version}-F`, dateISO: new Date().toISOString().slice(0, 10), note: `Firmado digitalmente por ${user?.displayName || 'Dirección'}` },
          ...docItem.versions,
        ],
        updatedAtISO: new Date().toISOString(),
      };
      await saveRecord('institutional_doc', `${updated.code}: ${updated.title}`, updated.status, updated, (prev) => ({
        ...prev,
        documents: prev.documents.map((d) => (d.id === updated.id ? updated : d)),
      }));
      setLastSignatureDataUrl(null);
      logAudit('Firma Digital Documento', 'Documentación', `Firmó ${updated.code}: ${updated.title}`);
      addNotification({ title: 'Firma Aplicada', body: `Firma digital aplicada a ${updated.code}`, level: 'info', moduleId: 'administracion_institucional' });
    };

    return (
      <div className="space-y-4">
        <div className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className={`text-base font-bold ${textPrimary}`}>
                12. Bóveda Documental Institucional, Firma Digital y Vencimientos
              </h3>
              <p className={`text-xs ${textMuted}`}>
                Estatutos, contratos, convenios, actas, certificados, seguros, habilitaciones municipales, firma digital y alertas de caducidad.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setSignaturePadOpen(true)} className={btnSecondaryCls}>
                <PenTool className="w-3.5 h-3.5" />
                <span>{lastSignatureDataUrl ? 'Firma Lista ✓' : 'Abrir Firma Digital'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  exportInstitutionalTablePDF({
                    institutionName: identity.legalName || activeInstitution.name,
                    title: 'Archivo Maestro Documental y Vencimientos',
                    headers: ['Código', 'Tipo', 'Título', 'Contraparte', 'Emisión', 'Vence', 'Estado'],
                    rows: visibleDocs.map((d) => [d.code, d.docType, d.title, d.entityOrCounterparty, d.issuedAtISO, d.expiresAtISO || 'Sin venc.', d.status]),
                    filenamePrefix: 'archivo_documental',
                  })
                }
                className={btnSecondaryCls}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Exportar PDF</span>
              </button>
              <button type="button" onClick={() => navigateTo('documentos')} className={btnSecondaryCls}>
                <span>Biblioteca Docs</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <form onSubmit={(e) => void handleAddDoc(e)} className={`${subCardCls} grid grid-cols-1 md:grid-cols-6 gap-2.5 mb-4 items-end`}>
            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Tipo Documental</label>
              <select className={inputCls} value={docForm.docType} onChange={(e) => setDocForm((p) => ({ ...p, docType: e.target.value as InstitutionalDocType }))}>
                {DOC_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Título / Asunto</label>
              <input className={inputCls} placeholder="Ej: Habilitación Municipal Bomberos 2026" value={docForm.title} onChange={(e) => setDocForm((p) => ({ ...p, title: e.target.value }))} required />
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Entidad / Contraparte</label>
              <input className={inputCls} value={docForm.entityOrCounterparty} onChange={(e) => setDocForm((p) => ({ ...p, entityOrCounterparty: e.target.value }))} />
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Vencimiento</label>
              <input type="date" className={inputCls} value={docForm.expiresAtISO} onChange={(e) => setDocForm((p) => ({ ...p, expiresAtISO: e.target.value }))} />
            </div>
            <button type="submit" className={btnPrimaryCls}>
              <FolderArchive className="w-3.5 h-3.5" />
              <span>Archivar</span>
            </button>
          </form>

          <div className="flex flex-wrap gap-1.5 mb-3">
            {['Todos', ...DOC_TYPES].map((t) => (
              <button key={t} type="button" onClick={() => setDocFilterType(t)} className={docFilterType === t ? btnPrimaryCls : btnSecondaryCls}>
                {t}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {visibleDocs.map((d) => {
              const days = computeDaysUntilISO(d.expiresAtISO);
              return (
                <div key={d.id} className={subCardCls}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold text-[#3B7DDD]">{d.code} · {d.docType} · v{d.version}</span>
                      <h4 className={`text-sm font-bold mt-0.5 ${textPrimary}`}>{d.title}</h4>
                      <p className={`text-xs ${textMuted}`}>
                        {d.entityOrCounterparty} · Sede: {d.sedeName}
                        {d.expiresAtISO ? ` · Vence: ${d.expiresAtISO}${days !== null ? ` (${days} días)` : ''}` : ''}
                      </p>
                    </div>
                    <span className={`text-xs font-bold ${d.status === 'Vigente' ? 'text-emerald-500' : d.status === 'Por Vencer' ? 'text-amber-500' : 'text-red-400'}`}>
                      {d.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-3 pt-2 border-t border-white/10 text-xs">
                    <span className={d.signatureDataUrl ? 'text-emerald-500 font-semibold' : textMuted}>
                      {d.signatureDataUrl ? 'Firmado Digitalmente ✓' : 'Sin firma digital estampada'}
                    </span>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => void handleAttachSignature(d)} className={btnSecondaryCls}>
                        <FileSignature className="w-3.5 h-3.5" />
                        <span>{lastSignatureDataUrl ? 'Estampar Firma' : 'Firmar'}</span>
                      </button>
                      <button type="button" onClick={() => void removeRecord(d.id, (prev) => ({ ...prev, documents: prev.documents.filter((x) => x.id !== d.id) }))} className="text-red-400 p-1">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // M13: INSCRIPCIONES Y ADMISIONES
  // ============================================================================
  if (moduleKey === 'm13_inscripciones_admisiones') {
    const waitlistEntries = categoryRegistry.categories.flatMap((cat) =>
      (cat.waitlist || []).map((w) => ({ ...w, categoryName: cat.name }))
    );

    const handleApproveJoin = async (id: string, fullName: string, decision: 'Aprobado' | 'Rechazado') => {
      await registry.reviewJoinRequest(id, decision);
      logAudit('Admisión Institucional', 'Inscripciones', `${fullName} → ${decision}`);
      addNotification({ title: 'Admisión Procesada', body: `Solicitud de ${fullName}: ${decision}`, level: 'info', moduleId: 'administracion_institucional' });
    };

    return (
      <div className="space-y-4">
        <div className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className={`text-base font-bold ${textPrimary}`}>
                13. Inscripciones, Admisiones, Lista de Espera y Credenciales QR
              </h3>
              <p className={`text-xs ${textMuted}`}>
                Aprobación directa de solicitudes, validaciones de aptos, listas de espera por cupo y carnets QR.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => navigateTo('aprobacion_usuarios')} className={btnSecondaryCls}>
                Aprobaciones Alta
              </button>
              <button type="button" onClick={() => navigateTo('inscripcion_integral')} className={btnSecondaryCls}>
                Inscripción Integral
              </button>
              <button type="button" onClick={() => navigateTo('generador_credenciales')} className={btnPrimaryCls}>
                <QrCode className="w-3.5 h-3.5" />
                <span>Generar Credenciales</span>
              </button>
            </div>
          </div>

          <h4 className={`text-sm font-bold mb-2 ${textPrimary}`}>
            Solicitudes de Alta y Admisión ({registry.joinRequests.length})
          </h4>
          <div className="space-y-2 mb-5">
            {registry.joinRequests.map((jr) => (
              <div key={jr.id} className={`${subCardCls} flex flex-wrap items-center justify-between gap-2 text-xs`}>
                <div>
                  <p className={`font-bold text-sm ${textPrimary}`}>{jr.fullName} (DNI {jr.dni})</p>
                  <p className={textMuted}>
                    Rol: {jr.requestedRole} · {jr.discipline} ({jr.categoryName}) · Sede: {jr.sedeName || 'Central'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`font-bold ${jr.status === 'Aprobado' ? 'text-emerald-500' : jr.status === 'Pendiente' ? 'text-amber-500' : 'text-red-400'}`}>
                    {jr.status}
                  </span>
                  {jr.status === 'Pendiente' && (
                    <>
                      <button type="button" onClick={() => void handleApproveJoin(jr.id, jr.fullName, 'Aprobado')} className={btnPrimaryCls}>
                        Aprobar Alta
                      </button>
                      <button type="button" onClick={() => void handleApproveJoin(jr.id, jr.fullName, 'Rechazado')} className={btnSecondaryCls}>
                        Rechazar
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
            {registry.joinRequests.length === 0 && (
              <p className={`text-xs py-4 text-center ${textMuted}`}>No hay solicitudes de admisión pendientes.</p>
            )}
          </div>

          <h4 className={`text-sm font-bold mb-2 ${textPrimary}`}>
            Lista de Espera por Cupos de Categorías ({waitlistEntries.length})
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {waitlistEntries.map((w) => (
              <div key={w.id} className={subCardCls}>
                <p className={`text-xs font-bold ${textPrimary}`}>{w.fullName}</p>
                <p className={`text-[11px] ${textMuted}`}>Categoría: {w.categoryName} · Tel.: {w.phone}</p>
              </div>
            ))}
            {waitlistEntries.length === 0 && (
              <p className={`text-xs ${textMuted}`}>Sin postulantes en lista de espera actualmente.</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // M14: ASISTENCIA INSTITUCIONAL (SOCIOS + PERSONAL)
  // ============================================================================
  const handleQuickAttendance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickPersonName.trim()) return;
    const res = recordQuickAttendanceLocal({
      institutionId: activeInstitution.id,
      fullName: quickPersonName.trim(),
      code: `${quickRoleType === 'Personal RRHH' ? 'EMP' : 'USR'}-${Math.floor(100 + Math.random() * 899)}`,
      sportName: quickRoleType,
      categoryName: quickRoleType,
      mark: quickMark,
      actorName: user?.displayName || 'Control Institucional',
      method: 'Manual Staff',
    });
    setAttRefreshTick((t) => t + 1);
    logAudit('Asistencia Institucional', 'Asistencia', `${res.player.fullName} marcado ${quickMark} (${res.checkInTime})`);
    addNotification({ title: 'Asistencia Registrada', body: `Asistencia (${quickMark}) registrada para ${res.player.fullName}`, level: 'info', moduleId: 'administracion_institucional' });
    setQuickPersonName('');
  };

  return (
    <div className="space-y-4">
      <div className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className={`text-base font-bold ${textPrimary}`}>
              14. Control de Asistencia Institucional (Miembros y Personal)
            </h3>
            <p className={`text-xs ${textMuted}`}>
              Control diario/mensual, llegadas tarde, ausencias justificadas y auditoría en vivo conectada a Planilla Central.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                exportInstitutionalTableCSV(
                  'asistencia_institucional',
                  ['Fecha / Hora', 'Persona', 'Código', 'Detalle', 'Método'],
                  attSystem.auditEntries.map((a) => [a.timestamp, a.playerName, a.playerCode, a.detail, a.method])
                )
              }
              className={btnSecondaryCls}
            >
              Exportar CSV
            </button>
            <button type="button" onClick={() => navigateTo('asistencia')} className={btnPrimaryCls}>
              <CalendarCheck className="w-3.5 h-3.5" />
              <span>Planilla Completa</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleQuickAttendance} className={`${subCardCls} grid grid-cols-1 md:grid-cols-5 gap-2.5 mb-4 items-end`}>
          <div className="md:col-span-2">
            <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Socio / Deportista / Personal</label>
            <input
              className={inputCls}
              list="att-people-list"
              placeholder="Escribe o selecciona persona..."
              value={quickPersonName}
              onChange={(e) => setQuickPersonName(e.target.value)}
              required
            />
            <datalist id="att-people-list">
              {registry.persons.map((p) => <option key={p.id} value={p.fullName} />)}
              {hr.staff.map((s) => <option key={s.id} value={s.fullName} />)}
            </datalist>
          </div>
          <div>
            <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Ámbito</label>
            <select className={inputCls} value={quickRoleType} onChange={(e) => setQuickRoleType(e.target.value as 'Socio/Atleta' | 'Personal RRHH')}>
              <option value="Socio/Atleta">Socio / Atleta</option>
              <option value="Personal RRHH">Personal / Staff RRHH</option>
            </select>
          </div>
          <div>
            <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Marca</label>
            <select className={inputCls} value={quickMark} onChange={(e) => setQuickMark(e.target.value as 'P' | 'T' | 'J' | 'A')}>
              <option value="P">Presente (P)</option>
              <option value="T">Llegada Tarde (T)</option>
              <option value="J">Ausencia Justificada (J)</option>
              <option value="A">Ausente (A)</option>
            </select>
          </div>
          <button type="submit" className={btnPrimaryCls}>
            <UserCheck className="w-3.5 h-3.5" />
            <span>Registrar Asistencia</span>
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className={`border-b text-left ${isDark ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                <th className="py-2 pr-3 font-semibold">Fecha/Hora</th>
                <th className="py-2 pr-3 font-semibold">Persona</th>
                <th className="py-2 pr-3 font-semibold">Código</th>
                <th className="py-2 pr-3 font-semibold">Detalle</th>
                <th className="py-2 font-semibold">Responsable</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-white/10' : 'divide-slate-200'}`}>
              {attSystem.auditEntries.slice(0, 20).map((a) => (
                <tr key={a.id}>
                  <td className={`py-2 pr-3 tabular-nums ${textMuted}`}>{a.timestamp}</td>
                  <td className={`py-2 pr-3 font-semibold ${textPrimary}`}>{a.playerName}</td>
                  <td className={`py-2 pr-3 font-mono ${textMuted}`}>{a.playerCode}</td>
                  <td className={`py-2 pr-3 ${textPrimary}`}>{a.detail}</td>
                  <td className={`py-2 ${textMuted}`}>{a.actor}</td>
                </tr>
              ))}
              {attSystem.auditEntries.length === 0 && (
                <tr>
                  <td colSpan={5} className={`py-6 text-center ${textMuted}`}>
                    Aún no hay marcaciones registradas hoy. Registra asistencia arriba o usa el escáner QR/Facial.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
