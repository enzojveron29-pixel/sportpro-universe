import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileText,
  MapPin,
  MessageCircle,
  PhoneCall,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { ALL_ROLES } from '../../../data/catalog';
import { useSportPro } from '../../../context/SportProContext';
import { useUltraEditor } from '../../../context/UltraEditorContext';
import {
  detectDuplicateContacts,
  isValidExternalOrActionUrl,
  validateContactBeforeSave,
} from '../../../lib/ultraEditorEngine';
import {
  UltraContactCategory,
  UltraContactItem,
  UltraInstitutionalDocument,
} from '../../../types/ultraEditor';
import { SportProRole } from '../../../types/sportpro';

const CONTACT_CATEGORIES: UltraContactCategory[] = [
  'Emergencias',
  'Policía',
  'Bomberos',
  'Ambulancias',
  'Hospitales',
  'Centros Médicos',
  'Institucional',
  'Administradores',
  'Coordinadores',
  'Otro',
];

const DOC_CATEGORIES: UltraInstitutionalDocument['category'][] = [
  'Reglamento',
  'Comunicado',
  'Formulario',
  'Política',
  'Manual',
  'Aviso',
  'Descargable',
];

export const UltraContactsAndDocsTab: React.FC = () => {
  const { institutions, activeInstitution, theme, user } = useSportPro();
  const { draftBundle, updateDraft, sendQuickToast } = useUltraEditor();
  const isDark = theme === 'dark';

  const [subTab, setSubTab] = useState<'contacts' | 'docs'>('contacts');
  const [searchQ, setSearchQ] = useState('');
  const [filterCat, setFilterCat] = useState<string>('Todas');

  // Contact editor state
  const [selectedContactId, setSelectedContactId] = useState<string>(
    draftBundle.contacts[0]?.id ?? ''
  );
  const [contactErrors, setContactErrors] = useState<string[]>([]);

  // Document editor state
  const [selectedDocId, setSelectedDocId] = useState<string>(
    draftBundle.documents[0]?.id ?? ''
  );

  const cardSurface = isDark
    ? 'bg-[#0E131D] border-white/[0.08] text-slate-100'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-xs';
  const inputCls = isDark
    ? 'bg-[#090C12] border-white/[0.1] text-slate-100 placeholder:text-slate-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400';

  const duplicates = useMemo(
    () => detectDuplicateContacts(draftBundle.contacts),
    [draftBundle.contacts]
  );

  const filteredContacts = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    return [...draftBundle.contacts]
      .sort((a, b) => a.priorityOrder - b.priorityOrder)
      .filter((c) => {
        if (filterCat !== 'Todas' && c.category !== filterCat) return false;
        if (!q) return true;
        return (
          c.label.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q) ||
          (c.address ?? '').toLowerCase().includes(q)
        );
      });
  }, [draftBundle.contacts, searchQ, filterCat]);

  const selectedContact =
    draftBundle.contacts.find((c) => c.id === selectedContactId) ??
    filteredContacts[0] ??
    null;

  const selectedDoc =
    draftBundle.documents.find((d) => d.id === selectedDocId) ??
    draftBundle.documents[0] ??
    null;

  const createNewContact = () => {
    const nowISO = new Date().toISOString();
    const id = `cnt_${Date.now()}`;
    const newItem: UltraContactItem = {
      id,
      category: 'Institucional',
      label: 'Nuevo Contacto Institucional',
      roleOrDept: 'Secretaría / Guardia',
      phone: '+54 11 4800-0000',
      whatsapp: '+54 9 11 4800-0000',
      email: '',
      address: activeInstitution.address,
      coordinates: '',
      mapsUrl: '',
      description: 'Descripción operativa o de emergencia.',
      iconName: 'PhoneCall',
      institutionIds: [activeInstitution.id],
      visible: true,
      priorityOrder: draftBundle.contacts.length + 1,
      updatedAtISO: nowISO,
    };
    updateDraft((prev) => ({ ...prev, contacts: [...prev.contacts, newItem] }));
    setSelectedContactId(id);
    setContactErrors([]);
    sendQuickToast('Contacto agregado al borrador.');
  };

  const patchContact = (id: string, patch: Partial<UltraContactItem>) => {
    const candidate = draftBundle.contacts.find((c) => c.id === id);
    if (!candidate) return;
    const merged: UltraContactItem = {
      ...candidate,
      ...patch,
      updatedAtISO: new Date().toISOString(),
    };
    const errs = validateContactBeforeSave(merged);
    setContactErrors(errs);
    updateDraft((prev) => ({
      ...prev,
      contacts: prev.contacts.map((c) => (c.id === id ? merged : c)),
    }));
  };

  const toggleContactInst = (id: string, instId: string) => {
    const item = draftBundle.contacts.find((c) => c.id === id);
    if (!item) return;
    if (instId === '*') {
      patchContact(id, { institutionIds: ['*'] });
      return;
    }
    const base = item.institutionIds.filter((x) => x !== '*');
    const next = base.includes(instId)
      ? base.filter((x) => x !== instId)
      : [...base, instId];
    patchContact(id, { institutionIds: next.length ? next : ['*'] });
  };

  const deleteContact = (id: string) => {
    updateDraft((prev) => ({
      ...prev,
      contacts: prev.contacts.filter((c) => c.id !== id),
    }));
    sendQuickToast('Contacto eliminado del borrador.');
  };

  const createNewDoc = () => {
    const nowISO = new Date().toISOString();
    const id = `udoc_${Date.now()}`;
    const docItem: UltraInstitutionalDocument = {
      id,
      title: 'Nuevo Documento o Comunicado Oficial',
      category: 'Comunicado',
      summary: 'Resumen visible en la cartelera institucional.',
      content: 'Contenido oficial completo aprobado por administración.',
      downloadUrl: '',
      institutionIds: [activeInstitution.id],
      allowedRoles: ['Superadmin', 'Presidente', 'Administrador', 'Atleta/Deportista'],
      visible: true,
      publishDateISO: nowISO.slice(0, 10),
      updatedAtISO: nowISO,
      updatedBy: user?.displayName ?? 'Superadmin',
    };
    updateDraft((prev) => ({ ...prev, documents: [docItem, ...prev.documents] }));
    setSelectedDocId(id);
    sendQuickToast('Documento creado en el borrador.');
  };

  const patchDoc = (id: string, patch: Partial<UltraInstitutionalDocument>) => {
    updateDraft((prev) => ({
      ...prev,
      documents: prev.documents.map((d) =>
        d.id === id
          ? {
              ...d,
              ...patch,
              updatedAtISO: new Date().toISOString(),
              updatedBy: user?.displayName ?? 'Superadmin',
            }
          : d
      ),
    }));
  };

  const toggleDocRole = (docId: string, role: SportProRole) => {
    const d = draftBundle.documents.find((x) => x.id === docId);
    if (!d) return;
    const next = d.allowedRoles.includes(role)
      ? d.allowedRoles.filter((r) => r !== role)
      : [...d.allowedRoles, role];
    patchDoc(docId, { allowedRoles: next.length ? next : ['Superadmin'] });
  };

  const deleteDoc = (docId: string) => {
    updateDraft((prev) => ({
      ...prev,
      documents: prev.documents.filter((d) => d.id !== docId),
    }));
    sendQuickToast('Documento eliminado del borrador.');
  };

  return (
    <div className="space-y-4">
      <div className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${cardSurface}`}>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('contacts')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              subTab === 'contacts'
                ? 'bg-emerald-600 text-white'
                : isDark
                ? 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <PhoneCall className="w-4 h-4" />
            <span>Emergencias, Teléfonos & Sedes ({draftBundle.contacts.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('docs')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              subTab === 'docs'
                ? 'bg-emerald-600 text-white'
                : isDark
                ? 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Documentos & Avisos Oficiales ({draftBundle.documents.length})</span>
          </button>
        </div>

        <button
          type="button"
          onClick={subTab === 'contacts' ? createNewContact : createNewDoc}
          className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{subTab === 'contacts' ? 'Nuevo Contacto' : 'Nuevo Documento / Aviso'}</span>
        </button>
      </div>

      {subTab === 'contacts' && (
        <div className="space-y-4">
          {duplicates.length > 0 && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  Duplicados detectados: {duplicates.length} número(s) repetido(s) en el directorio.
                </p>
                <p className="text-amber-300/80 mt-0.5">
                  {duplicates
                    .map((d) => `${d.key}: ${d.items.map((x) => x.label).join(' / ')}`)
                    .join(' · ')}
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            {/* Contacts list */}
            <div className={`xl:col-span-5 rounded-2xl border p-4 space-y-3 ${cardSurface}`}>
              <div className="flex flex-wrap gap-2">
                <div className="relative flex-1 min-w-[160px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQ}
                    onChange={(e) => setSearchQ(e.target.value)}
                    placeholder="Buscar teléfono, hospital, dirección..."
                    className={`w-full pl-8 pr-3 py-2 rounded-xl border text-xs ${inputCls}`}
                  />
                </div>
                <select
                  value={filterCat}
                  onChange={(e) => setFilterCat(e.target.value)}
                  className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                >
                  <option value="Todas">Todas las categorías</option>
                  {CONTACT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
                {filteredContacts.map((c) => {
                  const active = selectedContact?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedContactId(c.id);
                        setContactErrors(validateContactBeforeSave(c));
                      }}
                      className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'border-emerald-500 bg-emerald-500/10'
                          : isDark
                          ? 'border-white/[0.06] bg-white/[0.02] hover:border-white/[0.14]'
                          : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-xs truncate">{c.label}</span>
                        <span className="font-mono text-xs font-bold text-emerald-500 tabular-nums shrink-0">
                          {c.phone}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                        {c.category} · {c.institutionIds.includes('*') ? 'Todas las sedes' : `${c.institutionIds.length} sede(s)`} ·{' '}
                        {c.visible ? 'Visible' : 'Oculto'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Contact editor */}
            <div className={`xl:col-span-7 rounded-2xl border p-4 space-y-4 ${cardSurface}`}>
              {selectedContact ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-white/[0.08] pb-3">
                    <div>
                      <h3 className="text-sm font-bold">{selectedContact.label}</h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Se sincroniza automáticamente con Emergencias, SOS rápido y Directorio de Sedes.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedContact.visible}
                          onChange={(e) => patchContact(selectedContact.id, { visible: e.target.checked })}
                        />
                        <span>Visible</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => deleteContact(selectedContact.id)}
                        className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                        aria-label="Eliminar contacto"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {contactErrors.length > 0 && (
                    <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300 space-y-1">
                      {contactErrors.map((err, idx) => (
                        <p key={idx}>• {err}</p>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                        Nombre / Servicio
                      </label>
                      <input
                        type="text"
                        value={selectedContact.label}
                        onChange={(e) => patchContact(selectedContact.id, { label: e.target.value })}
                        className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                        Categoría
                      </label>
                      <select
                        value={selectedContact.category}
                        onChange={(e) =>
                          patchContact(selectedContact.id, { category: e.target.value as UltraContactCategory })
                        }
                        className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                      >
                        {CONTACT_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                        Teléfono Directo (Llamada 1-Toque)
                      </label>
                      <input
                        type="text"
                        value={selectedContact.phone}
                        onChange={(e) => patchContact(selectedContact.id, { phone: e.target.value })}
                        className={`w-full px-3 py-2 rounded-xl border text-xs font-mono ${inputCls}`}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                        WhatsApp (wa.me)
                      </label>
                      <input
                        type="text"
                        value={selectedContact.whatsapp ?? ''}
                        onChange={(e) => patchContact(selectedContact.id, { whatsapp: e.target.value })}
                        placeholder="+54 9 11..."
                        className={`w-full px-3 py-2 rounded-xl border text-xs font-mono ${inputCls}`}
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                        Cargo / Departamento / Guardia
                      </label>
                      <input
                        type="text"
                        value={selectedContact.roleOrDept ?? ''}
                        onChange={(e) => patchContact(selectedContact.id, { roleOrDept: e.target.value })}
                        className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                        Correo Electrónico
                      </label>
                      <input
                        type="email"
                        value={selectedContact.email ?? ''}
                        onChange={(e) => patchContact(selectedContact.id, { email: e.target.value })}
                        className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                        Dirección Física
                      </label>
                      <input
                        type="text"
                        value={selectedContact.address ?? ''}
                        onChange={(e) => patchContact(selectedContact.id, { address: e.target.value })}
                        className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                        Coordenadas GPS (Lat, Lng)
                      </label>
                      <input
                        type="text"
                        value={selectedContact.coordinates ?? ''}
                        onChange={(e) => patchContact(selectedContact.id, { coordinates: e.target.value })}
                        placeholder="-34.5582, -58.4421"
                        className={`w-full px-3 py-2 rounded-xl border text-xs font-mono ${inputCls}`}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                        Enlace Google Maps (https://...)
                      </label>
                      <input
                        type="url"
                        value={selectedContact.mapsUrl ?? ''}
                        onChange={(e) => patchContact(selectedContact.id, { mapsUrl: e.target.value })}
                        placeholder="https://maps.google.com/?q=..."
                        className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                        Instrucciones / Descripción Operativa
                      </label>
                      <textarea
                        rows={2}
                        value={selectedContact.description}
                        onChange={(e) => patchContact(selectedContact.id, { description: e.target.value })}
                        className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                        Prioridad de Orden
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={999}
                        value={selectedContact.priorityOrder}
                        onChange={(e) =>
                          patchContact(selectedContact.id, { priorityOrder: Number(e.target.value) || 1 })
                        }
                        className={`w-full px-3 py-2 rounded-xl border text-xs tabular-nums ${inputCls}`}
                      />
                    </div>
                  </div>

                  {/* Institution assignment */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      Instituciones donde aparece
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleContactInst(selectedContact.id, '*')}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer ${
                          selectedContact.institutionIds.includes('*')
                            ? 'bg-emerald-600 border-emerald-500 text-white'
                            : isDark
                            ? 'border-white/[0.08] text-slate-300'
                            : 'border-slate-200 text-slate-700'
                        }`}
                      >
                        Todas las instituciones
                      </button>
                      {institutions.map((inst) => {
                        const checked =
                          !selectedContact.institutionIds.includes('*') &&
                          selectedContact.institutionIds.includes(inst.id);
                        return (
                          <button
                            key={inst.id}
                            type="button"
                            onClick={() => toggleContactInst(selectedContact.id, inst.id)}
                            className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer ${
                              checked
                                ? 'bg-sky-600 border-sky-500 text-white'
                                : isDark
                                ? 'border-white/[0.08] text-slate-300'
                                : 'border-slate-200 text-slate-700'
                            }`}
                          >
                            {inst.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Direct Test Links */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-white/[0.08]">
                    <a
                      href={`tel:${selectedContact.phone.replace(/\s+/g, '')}`}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600/15 text-emerald-500 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      <span>Probar Llamada</span>
                    </a>
                    {selectedContact.whatsapp && (
                      <a
                        href={`https://wa.me/${selectedContact.whatsapp.replace(/[^0-9]/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-green-600/15 text-green-500 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Probar WhatsApp</span>
                      </a>
                    )}
                    {(selectedContact.mapsUrl || selectedContact.address) && (
                      <a
                        href={
                          selectedContact.mapsUrl && isValidExternalOrActionUrl(selectedContact.mapsUrl)
                            ? selectedContact.mapsUrl
                            : `https://maps.google.com/?q=${encodeURIComponent(selectedContact.address ?? '')}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-sky-600/15 text-sky-400 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        <span>Probar Mapa</span>
                      </a>
                    )}
                    {contactErrors.length === 0 && (
                      <span className="ml-auto text-[11px] text-emerald-500 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Validado sin errores
                      </span>
                    )}
                  </div>
                </>
              ) : (
                <p className="text-xs text-slate-500">Selecciona o crea un contacto.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {subTab === 'docs' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className={`xl:col-span-5 rounded-2xl border p-4 space-y-2.5 ${cardSurface}`}>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Documentos, Reglamentos & Comunicados
            </h3>
            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
              {draftBundle.documents.map((docItem) => {
                const active = selectedDoc?.id === docItem.id;
                return (
                  <button
                    key={docItem.id}
                    type="button"
                    onClick={() => setSelectedDocId(docItem.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'border-emerald-500 bg-emerald-500/10'
                        : isDark
                        ? 'border-white/[0.06] bg-white/[0.02] hover:border-white/[0.14]'
                        : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold truncate">{docItem.title}</span>
                      <span className="text-[11px] text-emerald-500 shrink-0">
                        {docItem.visible ? 'Activo' : 'Oculto'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                      {docItem.category} · {docItem.publishDateISO} · {docItem.allowedRoles.length} rol(es)
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className={`xl:col-span-7 rounded-2xl border p-4 space-y-4 ${cardSurface}`}>
            {selectedDoc ? (
              <>
                <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-white/[0.08] pb-3">
                  <div>
                    <h3 className="text-sm font-bold">{selectedDoc.title}</h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Actualizado por {selectedDoc.updatedBy} · {selectedDoc.publishDateISO}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedDoc.visible}
                        onChange={(e) => patchDoc(selectedDoc.id, { visible: e.target.checked })}
                      />
                      <span>Visible</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => deleteDoc(selectedDoc.id)}
                      className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      aria-label="Eliminar documento"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Título del Documento / Aviso
                    </label>
                    <input
                      type="text"
                      value={selectedDoc.title}
                      onChange={(e) => patchDoc(selectedDoc.id, { title: e.target.value })}
                      className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Categoría
                    </label>
                    <select
                      value={selectedDoc.category}
                      onChange={(e) =>
                        patchDoc(selectedDoc.id, {
                          category: e.target.value as UltraInstitutionalDocument['category'],
                        })
                      }
                      className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                    >
                      {DOC_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Fecha de Vigencia / Publicación
                    </label>
                    <input
                      type="date"
                      value={selectedDoc.publishDateISO}
                      onChange={(e) => patchDoc(selectedDoc.id, { publishDateISO: e.target.value })}
                      className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Enlace Descargable / PDF (https://...)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="url"
                        value={selectedDoc.downloadUrl ?? ''}
                        onChange={(e) => patchDoc(selectedDoc.id, { downloadUrl: e.target.value })}
                        placeholder="https://drive.google.com/... o ruta /..."
                        className={`flex-1 px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                      />
                      {selectedDoc.downloadUrl && isValidExternalOrActionUrl(selectedDoc.downloadUrl) && (
                        <a
                          href={selectedDoc.downloadUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-2 rounded-xl border border-emerald-500/40 text-emerald-500 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Abrir</span>
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Resumen Corto
                    </label>
                    <input
                      type="text"
                      value={selectedDoc.summary}
                      onChange={(e) => patchDoc(selectedDoc.id, { summary: e.target.value })}
                      className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Contenido Completo
                    </label>
                    <textarea
                      rows={4}
                      value={selectedDoc.content}
                      onChange={(e) => patchDoc(selectedDoc.id, { content: e.target.value })}
                      className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                    />
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Roles autorizados a visualizarlo
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_ROLES.map((r) => {
                      const active = selectedDoc.allowedRoles.includes(r);
                      return (
                        <button
                          key={r}
                          type="button"
                          onClick={() => toggleDocRole(selectedDoc.id, r)}
                          className={`px-2 py-1 rounded-lg border text-[11px] cursor-pointer ${
                            active
                              ? 'bg-emerald-600 border-emerald-500 text-white'
                              : isDark
                              ? 'border-white/[0.08] text-slate-400'
                              : 'border-slate-200 text-slate-600'
                          }`}
                        >
                          {r}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-500">Crea o selecciona un documento oficial.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
