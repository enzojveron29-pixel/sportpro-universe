import React, { useEffect, useState } from 'react';
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import {
  Activity,
  BarChart3,
  BookOpen,
  Building2,
  CreditCard,
  Download,
  Globe,
  History,
  Layers,
  Lock,
  Settings,
  Shield,
  Sliders,
  Sparkles,
  Users,
} from 'lucide-react';
import { ALL_ROLES, SYSTEM_AREAS, SYSTEM_MODULES, UNIVERSAL_GESTIONES } from '../../data/catalog';
import { useSportPro } from '../../context/SportProContext';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { SportProRole } from '../../types/sportpro';
import { SuperadminOverviewAndNetwork } from './superadmin/SuperadminOverviewAndNetwork';
import { SuperadminGovernanceAndSystem } from './superadmin/SuperadminGovernanceAndSystem';
import { SuperadminSplashCustomizer } from './superadmin/SuperadminSplashCustomizer';
import { UltraControlCenter } from './UltraControlCenter';
import { fetchAdminPlatformUsers } from '../../lib/registrationClient';
import {
  PlanConfigItem,
  PlatformRulesState,
  PlatformUserRow,
  SectorTemplate,
} from './superadmin/types';

interface SectionGroup {
  groupTitle: string;
  items: Array<{
    id: string;
    label: string;
    icon: React.ReactNode;
  }>;
}

const SUPERADMIN_NAV_GROUPS: SectionGroup[] = [
  {
    groupTitle: 'Ultra Live App Editor 3.0',
    items: [
      { id: 'ultra_center', label: 'Centro de Control Ultra 3.0', icon: <Sparkles className="w-4 h-4" /> },
    ],
  },
  {
    groupTitle: 'Resumen & Analítica',
    items: [
      { id: 'global_dash', label: 'Dashboard Global', icon: <Activity className="w-4 h-4" /> },
      { id: 'reports', label: 'Reportes & Estadísticas', icon: <BarChart3 className="w-4 h-4" /> },
      { id: 'audit', label: 'Auditoría & Actividad', icon: <History className="w-4 h-4" /> },
    ],
  },
  {
    groupTitle: 'Red Multi-Sede',
    items: [
      { id: 'insts', label: 'Instituciones Registradas', icon: <Building2 className="w-4 h-4" /> },
      { id: 'inst_types', label: 'Tipos de Instituciones', icon: <Layers className="w-4 h-4" /> },
      { id: 'admins', label: 'Administradores de Sede', icon: <Shield className="w-4 h-4" /> },
    ],
  },
  {
    groupTitle: 'Acceso & Catálogo',
    items: [
      { id: 'users_dir', label: 'Usuarios de Plataforma', icon: <Users className="w-4 h-4" /> },
      { id: 'rbac', label: 'Roles, Permisos & RBAC', icon: <Lock className="w-4 h-4" /> },
      { id: 'sidebar_role', label: 'Barra Lateral por Rol', icon: <Sliders className="w-4 h-4" /> },
      { id: 'sys_mods', label: 'Módulos del Sistema', icon: <Globe className="w-4 h-4" /> },
    ],
  },
  {
    groupTitle: 'Comercial & Sistema',
    items: [
      { id: 'plans', label: 'Planes & Suscripciones', icon: <CreditCard className="w-4 h-4" /> },
      { id: 'params', label: 'Parámetros Globales', icon: <Settings className="w-4 h-4" /> },
      { id: 'splash_customizer', label: 'Pantalla de Inicio & Boot', icon: <Sparkles className="w-4 h-4" /> },
      { id: 'manual', label: 'Manual Interactivo (ⓘ)', icon: <BookOpen className="w-4 h-4" /> },
    ],
  },
];

const ALL_NAV_ITEMS = SUPERADMIN_NAV_GROUPS.flatMap((g) => g.items);

export const SUPERADMIN_MODULE_TO_SECTION: Record<string, string> = {
  superadmin: 'global_dash',
  superadmin_ultra: 'ultra_center',
  superadmin_insts: 'insts',
  superadmin_inst_types: 'inst_types',
  superadmin_admins: 'admins',
  superadmin_users: 'users_dir',
  superadmin_rbac: 'rbac',
  superadmin_sidebar_role: 'sidebar_role',
  superadmin_sys_mods: 'sys_mods',
  superadmin_plans: 'plans',
  superadmin_reports: 'reports',
  superadmin_audit: 'audit',
  superadmin_params: 'params',
  superadmin_splash: 'splash_customizer',
  superadmin_manual: 'manual',
};

const SECTION_TO_SUPERADMIN_MODULE: Record<string, string> = Object.fromEntries(
  Object.entries(SUPERADMIN_MODULE_TO_SECTION).map(([modId, secId]) => [secId, modId])
);

const OVERVIEW_SECTIONS = new Set(['global_dash', 'insts', 'inst_types', 'admins', 'users_dir']);

export const SuperadminConsole: React.FC<{ moduleId?: string }> = ({ moduleId = 'superadmin' }) => {
  const {
    institutions,
    activeInstitution,
    platformOrgProfiles,
    logAudit,
    navigateTo,
    theme,
  } = useSportPro();

  const isDark = theme === 'dark';
  const [section, setSection] = useState<string>(
    () => SUPERADMIN_MODULE_TO_SECTION[moduleId] ?? 'global_dash'
  );
  const [selectedRole, setSelectedRole] = useState<SportProRole>(ALL_ROLES[4]);
  const [exportingDocx, setExportingDocx] = useState(false);

  useEffect(() => {
    const mapped = SUPERADMIN_MODULE_TO_SECTION[moduleId];
    if (mapped) {
      setSection(mapped);
    }
  }, [moduleId]);

  const [sectorTemplates, setSectorTemplates] = useState<SectorTemplate[]>([
    {
      id: 'tpl_club',
      name: 'Club Polideportivo',
      gestionesCount: 360,
      active: true,
      description: 'Cobertura integral para múltiples disciplinas, torneos, planteles y tesorería.',
    },
    {
      id: 'tpl_gym',
      name: 'Gimnasio Inteligente & CrossFit',
      gestionesCount: 240,
      active: true,
      description: 'Control de accesos, máquinas Smart QR, membresías, lockers y turnos de sala.',
    },
    {
      id: 'tpl_acad',
      name: 'Academia Formativa & Tenis/Pádel',
      gestionesCount: 280,
      active: true,
      description: 'Reservas de canchas, evaluaciones técnicas, campus y portal de familias.',
    },
    {
      id: 'tpl_rehab',
      name: 'Centro de Kinesiología & Salud',
      gestionesCount: 190,
      active: true,
      description: 'Historia clínica deportiva, rehabilitación RTP, antropometría y bienestar.',
    },
  ]);

  const [platformUsers, setPlatformUsers] = useState<PlatformUserRow[]>([]);

  useEffect(() => {
    let active = true;
    const loadUsers = async () => {
      try {
        const list = await fetchAdminPlatformUsers();
        if (!active || list.length === 0) return;
        const mapped: PlatformUserRow[] = list.map((reg) => ({
          uid: reg.id,
          officialId: reg.officialId,
          name: reg.fullName,
          email: reg.email,
          role: reg.role,
          instId: reg.institutionId,
          disciplines: reg.disciplines,
          assignedProfessorName: reg.assignedProfessorName,
          memberships: [
            {
              institutionId: reg.institutionId,
              role: reg.role,
              ax02RoleCode: reg.ax02RoleCode,
              professionalLicense: reg.professionalLicense,
              expiresAtISO: reg.membershipExpiresAtISO || undefined,
              sedeName: reg.sedeName,
            },
          ],
          status: 'Activo',
        }));
        setPlatformUsers((prev) => {
          const map = new Map<string, PlatformUserRow>();
          prev.forEach((u) => map.set(u.uid, u));
          mapped.forEach((u) => {
            const existing = map.get(u.uid);
            map.set(u.uid, existing ? { ...existing, ...u } : u);
          });
          return Array.from(map.values());
        });
      } catch {
        // ignore network error
      }
    };
    void loadUsers();
    const onRegUpdate = () => void loadUsers();
    window.addEventListener('sportpro-registrations-updated', onRegUpdate);
    return () => {
      active = false;
      window.removeEventListener('sportpro-registrations-updated', onRegUpdate);
    };
  }, []);

  const [planConfigs, setPlanConfigs] = useState<PlanConfigItem[]>([
    {
      plan: 'Pro Club',
      audience: 'Para clubes en crecimiento con planteles competitivos',
      priceArs: 89000,
      maxSeats: 600,
      autoRenew: true,
    },
    {
      plan: 'Smart Gym',
      audience: 'Para gimnasios, boxes y centros de fuerza conectados',
      priceArs: 74000,
      maxSeats: 450,
      autoRenew: true,
    },
    {
      plan: 'Academia Elite',
      audience: 'Para academias formativas y tecnificación por turnos',
      priceArs: 62000,
      maxSeats: 300,
      autoRenew: true,
    },
    {
      plan: 'Universe Enterprise',
      audience: 'Para instituciones polideportivas multi-disciplina',
      priceArs: 165000,
      maxSeats: 3000,
      autoRenew: true,
    },
  ]);

  const [platformRules, setPlatformRules] = useState<PlatformRulesState>({
    maintenanceMode: false,
    requireDniOnJoin: true,
    defaultAiQuota: 15,
    retentionDays: 90,
  });

  const handleSelectSection = (secId: string) => {
    setSection(secId);
    const targetModId = SECTION_TO_SUPERADMIN_MODULE[secId];
    if (targetModId && targetModId !== moduleId) {
      navigateTo(targetModId);
    }
  };

  const exportManualDocx = async () => {
    setExportingDocx(true);
    try {
      const doc = new Document({
        sections: [
          {
            children: [
              new Paragraph({
                text: 'SPORTPRO UNIVERSE — Manual Oficial e Interactivo de Plataforma',
                heading: HeadingLevel.HEADING_1,
              }),
              new Paragraph({
                children: [
                  new TextRun({
                    text: `Generado el ${new Date().toLocaleDateString('es-AR')} · ${SYSTEM_AREAS.length} Áreas · ${SYSTEM_MODULES.length} Módulos · ${UNIVERSAL_GESTIONES.length} Gestiones Configurables.`,
                  }),
                ],
              }),
              new Paragraph({
                text: 'Fórmulas Oficiales de Ciencias del Deporte',
                heading: HeadingLevel.HEADING_2,
              }),
              new Paragraph({ text: '• VAM (km/h) = (Distancia_m / 1000) / (Tiempo_min / 60)' }),
              new Paragraph({
                text: '• ACWR = Carga Aguda (7 días) / Carga Crónica (28 días) · Rango óptimo: 0.80 - 1.30',
              }),
              new Paragraph({ text: '• 1RM (Epley) = Carga_kg * (1 + Repeticiones / 30)' }),
              new Paragraph({ text: '• Reposición Hídrica = (Peso_pre - Peso_post) * 1500 ml' }),
              new Paragraph({
                text: 'Catálogo de Áreas del Sistema',
                heading: HeadingLevel.HEADING_2,
              }),
              ...SYSTEM_AREAS.map(
                (a) =>
                  new Paragraph({
                    text: `${a.name}: ${a.description}`,
                  })
              ),
            ],
          },
        ],
      });
      const blob = await Packer.toBlob(doc);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'SPORTPRO_UNIVERSE_Manual_Oficial.docx';
      a.click();
      URL.revokeObjectURL(url);
      logAudit('Exportación Manual', 'superadmin', 'Manual interactivo exportado a Word (.docx).');
    } finally {
      setExportingDocx(false);
    }
  };

  const exportConsolidadoCsv = () => {
    const rows = [
      ['Sede', 'Código', 'Rubro', 'Plan', 'Estado Cuota', 'Moneda'],
      ...institutions.map((i) => [
        i.name,
        i.code,
        i.rubro,
        i.plan,
        i.feeStatus,
        i.currency,
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sportpro_consolidado_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeNavItem = ALL_NAV_ITEMS.find((i) => i.id === section) ?? ALL_NAV_ITEMS[0];

  const getSectionCounter = (id: string): string | null => {
    if (id === 'insts') return String(institutions.length);
    if (id === 'inst_types') return String(platformOrgProfiles.length);
    if (id === 'users_dir') return String(platformUsers.length);
    if (id === 'sys_mods') return String(SYSTEM_MODULES.length);
    if (id === 'plans') return String(planConfigs.length);
    return null;
  };

  return (
    <div className="space-y-5">
      {/* Executive Header Bar */}
      <header
        className={`rounded-2xl border px-5 py-4 flex flex-wrap items-center justify-between gap-4 ${
          isDark
            ? 'bg-[#0E131D] border-white/[0.08] text-slate-100'
            : 'bg-white border-slate-200/90 text-slate-900 shadow-xs'
        }`}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#B8142E] to-[#7A0C1D] text-white flex items-center justify-center shrink-0 shadow-sm shadow-rose-600/25">
            <Shield className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Administración de Plataforma</span>
              <span aria-hidden="true">/</span>
              <span className="text-rose-500 font-medium truncate">{activeNavItem.label}</span>
            </div>
            <h1 className="font-display text-lg sm:text-xl font-extrabold tracking-tight flex items-center gap-2 min-w-0">
              <span className="truncate">Consola Global Superadmin</span>
              <HelpInfoButton
                helpId={SECTION_TO_SUPERADMIN_MODULE[section] === 'superadmin' ? 'superadmin_insts' : (SECTION_TO_SUPERADMIN_MODULE[section] || 'superadmin_insts')}
                label={activeNavItem.label}
                size="sm"
              />
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pr-2">
            <span>Sede en foco:</span>
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {activeInstitution.name}
            </span>
          </div>

          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={exportConsolidadoCsv}
              className={`px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                isDark
                  ? 'bg-[#090C12] border-white/[0.1] text-slate-200 hover:border-rose-500/45'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Download className="w-3.5 h-3.5 text-slate-400" />
              <span>CSV Sedes</span>
            </button>
            <HelpInfoButton helpId="superadmin.btn_csv" label="Exportar CSV Sedes" size="xs" />
          </div>

          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => void exportManualDocx()}
              disabled={exportingDocx}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold text-xs inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 shadow-sm shadow-rose-600/25"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{exportingDocx ? 'Generando .docx...' : 'Exportar Manual (.docx)'}</span>
            </button>
            <HelpInfoButton helpId="superadmin_manual" label="Manual Interactivo (.docx)" size="xs" />
          </div>
        </div>
      </header>

      {/* Mobile / Tablet Quick Section Selector */}
      <div className="lg:hidden">
        <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
          Sección de Consola Global
        </label>
        <select
          value={section}
          onChange={(e) => handleSelectSection(e.target.value)}
          className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-semibold ${
            isDark
              ? 'bg-[#0E131D] border-white/[0.1] text-slate-100'
              : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          {SUPERADMIN_NAV_GROUPS.map((group) => (
            <optgroup key={group.groupTitle} label={group.groupTitle}>
              {group.items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="flex flex-col lg:flex-row items-start gap-5">
        {/* Left Grouped Governance Rail */}
        <aside
          className={`hidden lg:block w-64 shrink-0 rounded-2xl border p-3.5 space-y-5 sticky top-20 ${
            isDark
              ? 'bg-[#0E131D] border-white/[0.08] text-slate-200'
              : 'bg-white border-slate-200/90 text-slate-800 shadow-xs'
          }`}
        >
          {SUPERADMIN_NAV_GROUPS.map((group) => (
            <div key={group.groupTitle} className="space-y-1">
              <p className="px-2.5 pb-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                {group.groupTitle}
              </p>
              {group.items.map((item) => {
                const active = section === item.id;
                const count = getSectionCounter(item.id);
                const mappedModId = SECTION_TO_SUPERADMIN_MODULE[item.id];
                const helpTarget = mappedModId && mappedModId !== 'superadmin' ? mappedModId : 'superadmin_insts';
                return (
                  <div key={item.id} className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleSelectSection(item.id)}
                      className={`flex-1 min-w-0 px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-rose-600 text-white shadow-sm shadow-rose-600/25 font-semibold'
                          : isDark
                          ? 'text-slate-300 hover:bg-white/[0.05] hover:text-white'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className={active ? 'text-white shrink-0' : 'text-rose-500 shrink-0'}>
                          {item.icon}
                        </span>
                        <span className="truncate">{item.label}</span>
                      </span>
                      {count !== null && (
                        <span
                          className={`font-mono text-[11px] tabular-nums shrink-0 ${
                            active ? 'text-rose-100' : 'text-slate-400'
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                    <HelpInfoButton helpId={helpTarget} label={item.label} size="xs" />
                  </div>
                );
              })}
            </div>
          ))}
        </aside>

        {/* Right Active Section Viewport */}
        <div className="flex-1 min-w-0 w-full">
          {section === 'ultra_center' ? (
            <UltraControlCenter />
          ) : section === 'splash_customizer' ? (
            <SuperadminSplashCustomizer />
          ) : OVERVIEW_SECTIONS.has(section) ? (
            <SuperadminOverviewAndNetwork
              section={section}
              platformUsers={platformUsers}
              setPlatformUsers={setPlatformUsers}
              sectorTemplates={sectorTemplates}
              setSectorTemplates={setSectorTemplates}
              onNavigateSection={handleSelectSection}
            />
          ) : (
            <SuperadminGovernanceAndSystem
              section={section}
              selectedRole={selectedRole}
              setSelectedRole={setSelectedRole}
              planConfigs={planConfigs}
              setPlanConfigs={setPlanConfigs}
              platformRules={platformRules}
              setPlatformRules={setPlatformRules}
              onExportDocx={() => void exportManualDocx()}
              exportingDocx={exportingDocx}
              onExportCsv={exportConsolidadoCsv}
            />
          )}
        </div>
      </div>
    </div>
  );
};
