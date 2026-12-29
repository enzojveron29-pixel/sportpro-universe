/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { SYSTEM_MODULES } from './data/catalog';
import { ALL_PLATFORM_FUNCTIONS } from './lib/platformCatalogExplorer';
import { FocusedFunctionWorkbench } from './components/modules/shared/FocusedFunctionWorkbench';
import { SportProProvider, useSportPro } from './context/SportProContext';
import { CloudDataBoundary } from './components/CloudDataBoundary';
import { UltraEditorProvider, useUltraEditor } from './context/UltraEditorContext';
import { HelpCenterProvider } from './context/HelpCenterContext';
import { ContextualHelpPopover } from './components/help/ContextualHelpPopover';
import { GuidedTutorialOverlay } from './components/help/GuidedTutorialOverlay';
import { ContextualAutoHintBar } from './components/help/ContextualAutoHintBar';
import { DynamicCustomModuleRenderer } from './components/modules/DynamicCustomModuleRenderer';
import { StandaloneLoginView } from './components/StandaloneLoginView';
import { SportProWelcomeLanding } from './components/welcome/SportProWelcomeLanding';
import { SmartQRContextPage } from './components/SmartQRContextPage';
import { QrAttendancePortalView } from './components/QrAttendancePortalView';
import { SplashScreen } from './components/startup/SplashScreen';
import { ErrorBoundary } from './components/ErrorBoundary';
import { appInitializer } from './lib/startup/AppInitializer';
import { readCachedSplashConfig } from './lib/startup/SplashConfigService';
import type { InitSnapshot } from './types/startup';
import { Navbar } from './components/Navbar';
import { CrestCommandHub } from './components/CrestCommandHub';
import { SportProAICentralView } from './components/ai/SportProAICentralView';
import { RightCommandSidebar } from './components/RightCommandSidebar';
import { MobileNav } from './components/MobileNav';
import { OfflineIndicator } from './components/PWAInstallBanner';
import { GlobalMediaEngine } from './components/GlobalMediaEngine';
import { UltraLivePageInspector } from './components/UltraLivePageInspector';
import {
  FloatingSpeedDialAndScroll,
  PersistentMusicBar,
  ScreenBreadcrumbHeader,
} from './components/WorkspaceChrome';
import {
  CriticalActionDoubleConfirmModal,
  GlobalChatCallOverlay,
  GlobalEmergencyAlertModal,
  PendingApprovalsPopupBanner,
  PostLoginFeeAlertModal,
} from './components/GlobalEmergencyAndCallOverlays';
import {
  AICopilotDrawer,
  CommandPaletteModal,
  ConfigAndSystemModals,
  GlobalQuickActionModals,
  GymScreenTVModal,
  Jornada360Modal,
  ModuleHubModal,
  QRScannerModal,
  QuickCommandDrawer,
  SignaturePadModal,
  SportScienceCalculatorsModal,
} from './components/GlobalToolsModals';
import { LiveMechanicsStudioModal } from './components/LiveMechanicsStudioModal';
import { SuperadminConsole } from './components/modules/SuperadminConsole';
import { DashboardAndHomeModules } from './components/modules/DashboardAndHomeModules';
import { AlertCenterModule } from './components/modules/AlertCenterModule';
import { DataQualityModule } from './components/modules/DataQualityModule';
import { ContingencyModule, CapacitySimulatorModule, SyncMonitorModule } from './components/modules/OperationsToolsModules';
import { AthletePortalModule } from './components/modules/AthletePortalModule';
import { LivePulseModule } from './components/modules/LivePulseModule';
import { UniversalOperationsModule } from './components/modules/UniversalOperationsModule';
import { CentroAyudaModule } from './components/modules/CentroAyudaModule';
import { RewardsModule } from './components/modules/RewardsModule';
import { MusicAndTVModule } from './components/modules/MusicAndTVModule';
import { AttendanceModule } from './components/modules/AttendanceModule';
import { CalendarModule } from './components/modules/CalendarModule';
import { BookingsModule } from './components/modules/BookingsModule';
import { EventsModule } from './components/modules/EventsModule';
import { EmergencyModule } from './components/modules/EmergencyModule';
import { EnrollmentModule } from './components/modules/EnrollmentModule';
import { HelpDeskModule } from './components/modules/HelpDeskModule';
import { PersonasModule } from './components/modules/PersonasModule';
import { CategoriesModule } from './components/modules/CategoriesModule';
import { FamiliesPortalModule } from './components/modules/FamiliesPortalModule';
import { HRModule } from './components/modules/HRModule';
import { ScoutingModule } from './components/modules/ScoutingModule';
import { ContractsModule } from './components/modules/ContractsModule';
import { ClearancesModule } from './components/modules/ClearancesModule';
import { FanEngagementModule } from './components/modules/FanEngagementModule';
import { PlanificacionesModule } from './components/modules/PlanificacionesModule';
import { TrainingsModule } from './components/modules/TrainingsModule';
import { CuadernoDTModule } from './components/modules/CuadernoDTModule';
import { CentroMetodologicoDTModule } from './components/modules/CentroMetodologicoDTModule';
import { TacticalStudioModules } from './components/modules/TacticalStudioModules';
import { SportsScienceModules } from './components/modules/SportsScienceModules';
import { FacilitiesAndGymModules } from './components/modules/FacilitiesAndGymModules';
import { GymHubModule } from './components/modules/gymhub/GymHubModule';
import { isGymHubModule, type GymHubModuleId } from './lib/gymHubStore';
import { recordPrincipalAreaUsage } from './lib/principalAreaSort';
import { FinanceSuiteModules } from './components/modules/FinanceSuiteModules';
import { InstitutionalAdminModule } from './components/modules/InstitutionalAdminModule';
import { InstitutionInvitations } from './components/InstitutionInvitations';
import { CommunityAndCommsModules } from './components/modules/CommunityAndCommsModules';
import { AnalyticsSuiteModules } from './components/modules/AnalyticsSuiteModules';
import { StrategicIntelligenceModule } from './components/modules/StrategicIntelligenceModule';
import { CommunicationAndDriveModules } from './components/modules/CommunicationAndDriveModules';
import { OperationalModuleRenderer } from './components/modules/OperationalModuleRenderer';
import { PartidosModule } from './components/modules/PartidosModule';
import { ConvocatoriasModule } from './components/modules/ConvocatoriasModule';
import { ScoutingRivalesModule } from './components/modules/ScoutingRivalesModule';
import { CompetenciasModule } from './components/modules/CompetenciasModule';
import { TorneosFixtureModule } from './components/modules/TorneosFixtureModule';
import { CampusClinicasModule } from './components/modules/CampusClinicasModule';
import { ArbitrajeModule } from './components/modules/ArbitrajeModule';
import { TribunalDisciplinaModule } from './components/modules/TribunalDisciplinaModule';
import { GirasLogisticaModule } from './components/modules/GirasLogisticaModule';
import { UniverseDesignerModule } from './components/modules/UniverseDesignerModule';
import { ExtendedFunctionModules } from './components/modules/ExtendedFunctionModules';
import { AREA_EXTENDED_MODULE_IDS, AreaExtendedModules } from './components/modules/AreaExtendedModules';
import {
  SPORTPRO_EXPANSION_MODULE_IDS,
  SportProExpansionModules,
} from './components/modules/SportProExpansionModules';
import {
  FinanceExpansionModuleRenderer,
  isFinanceExpansionModule,
} from './components/modules/domains/DomainFinanceExpansionModules';
import {
  StrategicAreasExpansionModuleRenderer,
  isStrategicAreasExpansionModule,
} from './components/modules/domains/DomainStrategicAreasExpansionModules';
import {
  CommunityUtilityExpansionModuleRenderer,
  isCommunityUtilityExpansionModule,
} from './components/modules/domains/DomainCommunityUtilityExpansionModules';

const ModuleViewport: React.FC = React.memo(() => {
  const {
    activeModuleId,
    isModuleAllowed,
    transitionMode,
    studioMode,
    effectiveRole,
    activeInstitution,
    moduleHandoff,
    navigateTo,
    logout,
    theme,
  } = useSportPro();
  const {
    liveBundle,
    effectiveVisual,
    effectiveMenus,
    activeMaintenanceBlock,
    isSessionRevokedForCurrentUser,
    executeUltraButton,
    sendQuickToast,
  } = useUltraEditor();

  const isCustomMod = activeModuleId.startsWith('dynamic_custom_');
  const effectiveModuleId = isModuleAllowed(activeModuleId) ? activeModuleId : 'dashboard';
  const mod = useMemo(
    () => SYSTEM_MODULES.find((m) => m.id === effectiveModuleId) ?? SYSTEM_MODULES[0],
    [effectiveModuleId]
  );

  useEffect(() => {
    if (mod?.areaId) {
      recordPrincipalAreaUsage(mod.areaId);
    }
  }, [mod?.areaId]);

  const activePlatformFn = useMemo(() => {
    if (!moduleHandoff?.subareaId || moduleHandoff.targetModuleId !== effectiveModuleId) {
      return null;
    }
    return (
      ALL_PLATFORM_FUNCTIONS.find(
        (f) => f.code === moduleHandoff.subareaId || f.id === moduleHandoff.subareaId
      ) ?? null
    );
  }, [moduleHandoff, effectiveModuleId]);

  const isHiddenByMenuOrMaint =
    effectiveRole !== 'Superadmin' &&
    effectiveModuleId !== 'dashboard' &&
    (effectiveMenus.hiddenModuleIds.includes(effectiveModuleId) ||
      activeMaintenanceBlock.disabledModules.includes(effectiveModuleId));

  const quickBarButtons = liveBundle.buttons.filter(
    (b) =>
      b.visible &&
      (b.position === 'quick_bar' || b.position === 'toolbar' || b.position === 'floating') &&
      (b.institutionIds.includes('*') || b.institutionIds.includes(activeInstitution.id)) &&
      (effectiveRole === 'Superadmin' || b.allowedRoles.includes(effectiveRole))
  );

  if (isSessionRevokedForCurrentUser) {
    return (
      <main className="flex-1 min-w-0 p-6 flex items-center justify-center">
        <div className="sp-card max-w-md p-6 text-center space-y-3 border-rose-500/40">
          <h2 className="font-display text-lg font-bold text-rose-500">Sesión Suspendida</h2>
          <p className="text-xs text-slate-400">
            El Superadministrador ha revocado o suspendido temporalmente el acceso para esta cuenta desde el Centro de Seguridad Ultra.
          </p>
          <button
            type="button"
            onClick={() => void logout()}
            className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
          >
            Cerrar Sesión
          </button>
        </div>
      </main>
    );
  }

  if (activeMaintenanceBlock.blocked) {
    return (
      <main className="flex-1 min-w-0 p-6 flex items-center justify-center">
        <div className="sp-card max-w-lg p-7 text-center space-y-3 border-amber-500/40">
          <p className="font-mono text-[11px] uppercase tracking-wider text-amber-500">
            Modo Mantenimiento Activo
          </p>
          <h2 className="font-display text-xl font-bold">{activeInstitution.name}</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            {activeMaintenanceBlock.message}
          </p>
        </div>
      </main>
    );
  }

  const renderModule = () => {
    if (isHiddenByMenuOrMaint) {
      return (
        <div className="sp-card max-w-lg mx-auto mt-10 p-6 text-center space-y-3">
          <h2 className="font-display text-lg font-bold text-amber-500">Módulo Oculto o en Mantenimiento</h2>
          <p className="text-xs text-slate-400">
            Este módulo fue ocultado temporalmente para tu rol o institución desde el Centro de Control Ultra.
          </p>
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
          >
            Ir al Panel Principal
          </button>
        </div>
      );
    }
    if (isCustomMod && effectiveModuleId.startsWith('dynamic_custom_')) {
      return <DynamicCustomModuleRenderer moduleId={effectiveModuleId} />;
    }
    if (activePlatformFn) {
      return <FocusedFunctionWorkbench key={activePlatformFn.id} fn={activePlatformFn} />;
    }
    if (mod.areaId === 'area_superadmin') return <SuperadminConsole moduleId={effectiveModuleId} />;
    if (effectiveModuleId === 'emergencias') return <EmergencyModule />;
    if (effectiveModuleId === 'alertas') return <AlertCenterModule />;
    if (effectiveModuleId === 'calidad_registros') return <DataQualityModule />;
    if (effectiveModuleId === 'planes_contingencia') return <ContingencyModule />;
    if (effectiveModuleId === 'simulador_aforo') return <CapacitySimulatorModule />;
    if (effectiveModuleId === 'monitor_sincronizacion') return <SyncMonitorModule />;
    if (effectiveModuleId === 'portal_deportista') return <AthletePortalModule />;
    if (effectiveModuleId === 'pulso_vivo') return <LivePulseModule mode="pulso" />;
    if (effectiveModuleId === 'comando_vivo') return <LivePulseModule mode="comando" />;
    if (effectiveModuleId === 'gestion_universal') return <UniversalOperationsModule />;
    if (effectiveModuleId === 'centro_ayuda') return <CentroAyudaModule />;
    if (effectiveModuleId === 'rewards') return <RewardsModule />;
    if (effectiveModuleId === 'musica') return <MusicAndTVModule />;
    if (effectiveModuleId === 'asistencia') return <AttendanceModule />;
    if (effectiveModuleId === 'calendario') return <CalendarModule />;
    if (effectiveModuleId === 'turnos') return <BookingsModule />;
    if (effectiveModuleId === 'eventos') return <EventsModule />;
    if (effectiveModuleId === 'mesa_ayuda') return <HelpDeskModule />;
    if (effectiveModuleId === 'inscripcion_integral') return <EnrollmentModule />;
    if (effectiveModuleId === 'personas') return <PersonasModule initialTab="padron" />;
    if (effectiveModuleId === 'pasaporte_socio') return <PersonasModule initialTab="pasaporte" />;
    if (effectiveModuleId === 'aprobacion_usuarios') return <PersonasModule initialTab="solicitudes" />;
    if (effectiveModuleId === 'categorias') return <CategoriesModule />;
    if (effectiveModuleId === 'portal_familias') return <FamiliesPortalModule />;
    if (effectiveModuleId === 'recursos_humanos') return <HRModule />;
    if (effectiveModuleId === 'scouting') return <ScoutingModule />;
    if (effectiveModuleId === 'contratos_fichajes') return <ContractsModule />;
    if (effectiveModuleId === 'habilitaciones_pases') return <ClearancesModule />;
    if (effectiveModuleId === 'fan_engagement') return <FanEngagementModule />;
    if (effectiveModuleId === 'planificaciones') return <PlanificacionesModule />;
    if (effectiveModuleId === 'entrenamientos') return <TrainingsModule />;
    if (effectiveModuleId === 'cuaderno_dt') return <CuadernoDTModule />;
    if (effectiveModuleId === 'centro_dt') return <CentroMetodologicoDTModule />;
    if (effectiveModuleId === 'partidos') return <PartidosModule />;
    if (effectiveModuleId === 'convocatorias_citaciones') return <ConvocatoriasModule />;
    if (effectiveModuleId === 'scouting_rivales') return <ScoutingRivalesModule />;
    if (effectiveModuleId === 'competencias') return <CompetenciasModule />;
    if (effectiveModuleId === 'torneos_fixture') return <TorneosFixtureModule />;
    if (effectiveModuleId === 'campus_clinicas') return <CampusClinicasModule />;
    if (effectiveModuleId === 'arbitraje_oficiales') return <ArbitrajeModule />;
    if (effectiveModuleId === 'tribunal_disciplina') return <TribunalDisciplinaModule />;
    if (effectiveModuleId === 'giras_logistica') return <GirasLogisticaModule />;
    if (effectiveModuleId === 'personalizacion') return <UniverseDesignerModule />;
    if (
      [
        'generador_rutinas',
        'reservas_transporte',
        'check_in_facial_rfid',
        'billetera_virtual',
        'streaming_vivo',
        'objetivos_habitos',
      ].includes(effectiveModuleId)
    ) {
      return <ExtendedFunctionModules moduleId={effectiveModuleId} />;
    }
    if ((AREA_EXTENDED_MODULE_IDS as readonly string[]).includes(effectiveModuleId)) {
      return <AreaExtendedModules moduleId={effectiveModuleId} />;
    }
    if ((SPORTPRO_EXPANSION_MODULE_IDS as readonly string[]).includes(effectiveModuleId)) {
      return <SportProExpansionModules moduleId={effectiveModuleId} />;
    }

    if (effectiveModuleId === 'sportpro_ai_central') {
      return <SportProAICentralView mode="full" />;
    }

    if (['dashboard', 'favoritos'].includes(effectiveModuleId)) {
      return <DashboardAndHomeModules moduleId={effectiveModuleId} />;
    }

    if (
      ['tactica', 'abp_balon_parado', 'videolab', 'experiencia_interactiva', 'gemelo_digital_simulador'].includes(
        effectiveModuleId
      )
    ) {
      return <TacticalStudioModules moduleId={effectiveModuleId} />;
    }

    if (mod.areaId === 'area_salud' || effectiveModuleId === 'ejercicios') {
      return <SportsScienceModules moduleId={effectiveModuleId} />;
    }

    if (mod.areaId === 'area_instalaciones') {
      return <FacilitiesAndGymModules moduleId={effectiveModuleId} />;
    }

    if (effectiveModuleId === 'administracion_institucional') {
      return <InstitutionalAdminModule />;
    }

    if (isFinanceExpansionModule(effectiveModuleId)) {
      return <FinanceExpansionModuleRenderer moduleId={effectiveModuleId} isDark={theme === 'dark'} />;
    }

    if (isStrategicAreasExpansionModule(effectiveModuleId)) {
      return <StrategicAreasExpansionModuleRenderer moduleId={effectiveModuleId} isDark={theme === 'dark'} />;
    }

    if (isCommunityUtilityExpansionModule(effectiveModuleId)) {
      return <CommunityUtilityExpansionModuleRenderer moduleId={effectiveModuleId} isDark={theme === 'dark'} />;
    }

    if (isGymHubModule(effectiveModuleId)) {
      return <GymHubModule moduleId={effectiveModuleId as GymHubModuleId} />;
    }

    if (mod.areaId === 'area_finanzas') {
      return <FinanceSuiteModules moduleId={effectiveModuleId} />;
    }

    if (mod.areaId === 'area_comunidad' || ['cursos', 'documentos'].includes(effectiveModuleId)) {
      return <CommunityAndCommsModules moduleId={effectiveModuleId} />;
    }

    if (effectiveModuleId === 'inteligencia_estrategica') {
      return <StrategicIntelligenceModule />;
    }

    if (mod.areaId === 'area_analitica') {
      return <AnalyticsSuiteModules moduleId={effectiveModuleId} />;
    }

    if (['mi_google_drive', 'qr_hub'].includes(effectiveModuleId)) {
      return <CommunicationAndDriveModules moduleId={effectiveModuleId} />;
    }

    return <OperationalModuleRenderer moduleId={effectiveModuleId} />;
  };

  const transitionAnimClass =
    transitionMode === 'none'
      ? ''
      : transitionMode === 'cube3d'
      ? 'sp-anim-cube3d'
      : transitionMode === 'flip3d'
      ? 'sp-anim-flip3d'
      : transitionMode === 'slide'
      ? 'sp-anim-slide'
      : 'sp-anim-depth';

  return (
    <main
      id="ultra-main-viewport"
      key={mod.areaId === 'area_superadmin' && !isCustomMod ? 'area_superadmin' : effectiveModuleId}
      className={`flex-1 min-w-0 ${studioMode ? 'p-2 lg:p-4' : 'p-4 lg:p-6 pb-24 lg:pb-16'} ${transitionAnimClass}`}
    >
      {effectiveModuleId === 'dashboard' && quickBarButtons.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {quickBarButtons.map((btn) => (
            <button
              key={btn.id}
              type="button"
              data-ultra-button-id={btn.id}
              onClick={() => {
                const res = executeUltraButton(btn);
                if (!res.ok) sendQuickToast(res.message);
              }}
              style={{
                backgroundColor: btn.color || effectiveVisual.primaryColor,
                borderRadius: `${effectiveVisual.buttonRadiusPx}px`,
              }}
              className={`px-3.5 py-2 text-white font-semibold shadow-xs hover:brightness-110 transition cursor-pointer whitespace-nowrap shrink-0 ${
                btn.size === 'lg' ? 'text-sm' : btn.size === 'sm' ? 'text-[11px] py-1.5 px-2.5' : 'text-xs'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      )}



      <InstitutionInvitations />
      {renderModule()}

      {!studioMode && effectiveModuleId !== 'superadmin_ultra' && (
        <footer
          data-ultra-id="page-footer"
          className={`mt-8 pt-4 border-t text-[11px] flex flex-wrap items-center justify-between gap-2 ${
            theme === 'dark' ? 'border-white/[0.06] text-slate-500' : 'border-slate-200/80 text-slate-500'
          }`}
        >
          <span>{effectiveVisual.footerText}</span>
          <span className="font-mono text-[10px]">
            {activeInstitution.name} · v{liveBundle.version}
          </span>
        </footer>
      )}
    </main>
  );
});

const SPLASH_SESSION_FLAG = 'sportpro_splash_played';

const SportProShell: React.FC = () => {
  const {
    user,
    authLoading,
    activeSmartQR,
    activeInstitution,
    studioMode,
    theme,
    lightAppearance,
    effectiveRole,
    canEditContent,
    navigateTo,
  } = useSportPro();
  const { editorMode, setEditorMode, publishDraft, effectiveVisual, liveBundle } = useUltraEditor();
  const [showLoginScreen, setShowLoginScreen] = useState<boolean>(
    () => typeof window !== 'undefined' && (window.location.hash === '#login' || window.location.hash === '#acceder')
  );
  const [qrAttendanceParams, setQrAttendanceParams] = useState<{
    active: boolean;
    inst?: string;
    code?: string;
  }>(() => {
    if (typeof window === 'undefined') return { active: false };
    const sp = new URLSearchParams(window.location.search);
    if (sp.get('qr_asistencia') === '1') {
      return {
        active: true,
        inst: sp.get('inst') || undefined,
        code: sp.get('code') || undefined,
      };
    }
    return { active: false };
  });
  const [initSnapshot, setInitSnapshot] = useState<InitSnapshot>(() => appInitializer.getSnapshot());
  const [splashActive, setSplashActive] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const cached = readCachedSplashConfig();
    if (!cached.enabled) return false;
    if (cached.behavior.playOncePerSession && window.sessionStorage.getItem(SPLASH_SESSION_FLAG) === '1') {
      return false;
    }
    return true;
  });

  // Subscribe & boot intelligent startup initialization once per full app load / F5
  useEffect(() => {
    const unsub = appInitializer.subscribe(setInitSnapshot);
    void appInitializer.initialize();
    return () => unsub();
  }, []);

  // Bridge real SportProContext auth, role, institution, and bundle metrics into initialization engine
  useEffect(() => {
    appInitializer.syncExternalContext({
      authLoading,
      authenticated: Boolean(user),
      role: effectiveRole,
      institutionId: activeInstitution?.id ?? null,
      customModulesCount: liveBundle.customModules.length,
      bannerImageUrl: effectiveVisual.bannerImageUrl,
    });
  }, [
    authLoading,
    user,
    effectiveRole,
    activeInstitution?.id,
    liveBundle.customModules.length,
    effectiveVisual.bannerImageUrl,
  ]);

  // If Superadmin disabled splash in published Firestore config, dismiss automatically once ready
  useEffect(() => {
    if (
      splashActive &&
      !initSnapshot.config.enabled &&
      (initSnapshot.status === 'READY' || initSnapshot.status === 'PARTIALLY_READY')
    ) {
      setSplashActive(false);
    }
  }, [splashActive, initSnapshot.config.enabled, initSnapshot.status]);

  useEffect(() => {
    const syncFromLocation = () => {
      const h = window.location.hash;
      setShowLoginScreen(h === '#login' || h === '#acceder');
      const sp = new URLSearchParams(window.location.search);
      if (sp.get('qr_asistencia') === '1') {
        setQrAttendanceParams({
          active: true,
          inst: sp.get('inst') || undefined,
          code: sp.get('code') || undefined,
        });
      }
    };
    const onOpenQrAttendance = (ev: Event) => {
      const detail = (ev as CustomEvent<{ institutionId?: string; code?: string }>).detail;
      setQrAttendanceParams({
        active: true,
        inst: detail?.institutionId,
        code: detail?.code,
      });
    };
    window.addEventListener('hashchange', syncFromLocation);
    window.addEventListener('popstate', syncFromLocation);
    window.addEventListener('sportpro-open-qr-attendance', onOpenQrAttendance);
    return () => {
      window.removeEventListener('hashchange', syncFromLocation);
      window.removeEventListener('popstate', syncFromLocation);
      window.removeEventListener('sportpro-open-qr-attendance', onOpenQrAttendance);
    };
  }, []);

  useEffect(() => {
    if (user) {
      setShowLoginScreen(false);
      if (typeof window !== 'undefined' && (window.location.hash === '#login' || window.location.hash === '#acceder')) {
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
      }
    }
  }, [user]);

  const handleEnterSplash = () => {
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(SPLASH_SESSION_FLAG, '1');
      } catch {
        // Non-blocking storage restriction
      }
    }
    setSplashActive(false);
  };

  const handleOpenLogin = () => {
    if (typeof window !== 'undefined') {
      if (window.location.hash !== '#acceder') {
        window.history.pushState(null, '', `${window.location.pathname}${window.location.search}#acceder`);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setShowLoginScreen(true);
  };

  const handleCloseQrAttendance = () => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      if (sp.has('qr_asistencia') || sp.has('inst') || sp.has('code')) {
        sp.delete('qr_asistencia');
        sp.delete('inst');
        sp.delete('code');
        const nextSearch = sp.toString() ? `?${sp.toString()}` : '';
        window.history.replaceState(null, '', `${window.location.pathname}${nextSearch}${window.location.hash}`);
      }
    }
    setQrAttendanceParams({ active: false });
  };

  if (qrAttendanceParams.active) {
    return (
      <QrAttendancePortalView
        institutionId={qrAttendanceParams.inst}
        institutionCode={qrAttendanceParams.code}
        onClose={handleCloseQrAttendance}
        onGoToRegister={() => {
          handleCloseQrAttendance();
          handleOpenLogin();
        }}
      />
    );
  }

  if (activeSmartQR) {
    return <SmartQRContextPage />;
  }

  if (splashActive) {
    return (
      <SplashScreen
        snapshot={initSnapshot}
        onEnter={handleEnterSplash}
        onRetry={() => void appInitializer.initialize({ forceRetry: true })}
      />
    );
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#050505] text-[#FFFFFF] flex items-center justify-center text-xs font-mono tracking-[0.2em] uppercase">
        Cargando entorno...
      </div>
    );
  }

  if (!user) {
    if (!showLoginScreen) {
      return <SportProWelcomeLanding onOpenLogin={handleOpenLogin} />;
    }
    return <StandaloneLoginView />;
  }

  const lightBgClass =
    lightAppearance.surfaceTone === 'cool'
      ? 'bg-[#EEF2F6]'
      : lightAppearance.surfaceTone === 'alabaster'
      ? 'bg-[#F8F8F7]'
      : 'bg-[#F4F6F9]';

  const hasCustomBannerBg =
    Boolean(effectiveVisual.bannerImageUrl) && effectiveVisual.bannerImageUrl !== '__SOLID__';

  return (
    <div
      id="ultra-app-root"
      data-sp-readonly={!canEditContent ? 'true' : undefined}
      className={`min-h-screen relative isolate ${
        theme === 'dark'
          ? 'bg-[var(--ultra-surface-bg,#0F172A)] text-[var(--sp-text)]'
          : `${lightBgClass} bg-[var(--ultra-surface-bg,#F4F6F9)] text-[var(--sp-text)]`
      } flex flex-col`}
    >
      {/* Clean Enterprise Main Canvas (renders custom image only when explicitly configured) */}
      {hasCustomBannerBg && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          <img
            src={effectiveVisual.bannerImageUrl}
            alt=""
            decoding="async"
            style={{
              opacity:
                typeof effectiveVisual.bgImageOpacity === 'number'
                  ? Math.min(0.28, effectiveVisual.bgImageOpacity)
                  : 0.14,
            }}
            className="w-full h-full object-cover object-center select-none"
          />
          <div
            className={`absolute inset-0 ${
              theme === 'dark' ? 'bg-[#0F172A]/85' : 'bg-[#F4F6F9]/88'
            }`}
          />
        </div>
      )}

      {effectiveRole === 'Superadmin' && editorMode !== 'edit' && (
        <div className="relative z-40 bg-amber-500 text-slate-950 px-4 py-1.5 text-xs font-semibold flex flex-wrap items-center justify-between gap-2 no-print">
          <span>
            ULTRA LIVE EDITOR 3.0 · Modo {editorMode === 'preview' ? 'Vista Previa de Borrador' : 'Prueba Segura en Vivo'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEditorMode('edit');
                navigateTo('superadmin_ultra');
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-950 text-white text-[11px] font-semibold cursor-pointer"
            >
              Volver al Editor
            </button>
            <button
              type="button"
              onClick={() => void publishDraft({ label: 'Publicación desde Vista Previa' })}
              className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer"
            >
              Publicar en Vivo
            </button>
          </div>
        </div>
      )}

      {!studioMode && <Navbar />}

      {!canEditContent && (
        <div
          role="status"
          className={`relative z-30 border-b px-4 py-1.5 text-center text-xs font-medium no-print ${
            theme === 'dark'
              ? 'border-white/[0.10] bg-slate-900/90 text-slate-200'
              : 'border-slate-300 bg-slate-100 text-slate-800'
          }`}
        >
          Modo solo lectura · Puedes visualizar todo el contenido sin crear, editar ni eliminar registros.
        </div>
      )}

      <div className="relative flex flex-1 min-h-0">
        {!studioMode && <CrestCommandHub />}

        <div className="flex-1 flex flex-col min-w-0">
          <ScreenBreadcrumbHeader />
          <ContextualAutoHintBar />
          <ModuleViewport />
        </div>

        {!studioMode && <RightCommandSidebar />}
      </div>

      {/* Mobile Bottom Navigation & Drawer */}
      <MobileNav />

      {/* Floating Speed Dial & Persistent Music */}
      {!studioMode && <FloatingSpeedDialAndScroll />}
      <PersistentMusicBar />

      {/* Global Overlays & Transversal Tools */}
      <GlobalEmergencyAlertModal />
      <GlobalChatCallOverlay />
      <PendingApprovalsPopupBanner />
      <PostLoginFeeAlertModal />
      <CriticalActionDoubleConfirmModal />
      <ModuleHubModal />
      <CommandPaletteModal />
      <Jornada360Modal />
      <QuickCommandDrawer />
      <AICopilotDrawer />
      <SportScienceCalculatorsModal />
      <LiveMechanicsStudioModal />
      <SignaturePadModal />
      <QRScannerModal />
      <GymScreenTVModal />
      <GlobalMediaEngine />
      <ConfigAndSystemModals />
      <GlobalQuickActionModals />
      <OfflineIndicator />
      <UltraLivePageInspector />
      <ContextualHelpPopover />
      <GuidedTutorialOverlay />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <SportProProvider>
        <UltraEditorProvider>
          <HelpCenterProvider>
            <CloudDataBoundary><SportProShell /></CloudDataBoundary>
          </HelpCenterProvider>
        </UltraEditorProvider>
      </SportProProvider>
    </ErrorBoundary>
  );
}
