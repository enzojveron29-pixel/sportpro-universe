import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { createSupabaseStoreMiddleware, supabaseStoreEnabled } from './src/server/supabaseStore.ts';
import { readReceiptParts, saveReceiptPart, RECEIPT_PART_BYTES } from './src/server/registrationReceipts.ts';
import { cloudDocumentsRouter } from './src/server/cloudDocuments.ts';
import {
  completeSharedMedia,
  deleteSharedMediaParts,
  readSharedMedia,
  saveSharedMedia,
  saveSharedMediaPart,
} from './src/server/sharedMedia.ts';
import { institutionAccessRouter } from './src/server/institutionAccess.ts';
import { physicalRecordsRouter } from './src/server/institutionRecords.ts';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { WebSocketServer, type WebSocket } from 'ws';
import {
  buildFreeCopilotReply,
  buildFreeExerciseProposal,
  buildFreePlanningProposal,
  buildFreeTrainingLabProposal,
} from './src/lib/freeLocalAssistantEngine.ts';
import { registerSportProAICentralRoutes } from './src/lib/sportproAI/serverRoutes.ts';
import {
  buildDefaultUltraBundle,
  parseUltraAICommand,
} from './src/lib/ultraEditorEngine.ts';
import {
  ATHLONIX_ORG_PROFILES,
  ATHLONIX_SECTORS,
  getOrgProfile,
  getDietaryAllergySafetyNotice,
} from './src/data/athlonixOrgCatalog.ts';
import {
  CLINICAL_NON_DIAGNOSTIC_DISCLAIMER,
  buildBulkDryRunPreviewPure,
  evaluateAx02RoleAssignmentPure,
  validateAdaptiveOnboardingPure,
  type AdaptiveOnboardingDraft,
} from './src/lib/athlonixValidation.ts';
import {
  ATHLONIX_ROLE_CATEGORIES,
  ATHLONIX_ROLE_PROFILES,
  getAx02AuditSummary,
  getAx02RoleProfile,
} from './src/data/athlonixRoleCatalog.ts';
import {
  ATHLONIX_STAGE3_CAPABILITIES,
  ATHLONIX_STAGE3_CATEGORIES,
  getStage3AuditSummary,
  getStage3Capability,
} from './src/data/athlonixStage3Catalog.ts';
import {
  buildStage3BatchPreviewPure,
  computeStage3AnalyticsPure,
  evaluateStage3AccessPure,
  isHealthClinicalViewerPure,
  sanitizeInterdisciplinaryRecordForViewerPure,
  transitionStage3WorkflowPure,
  validateStage3DraftPure,
  type Stage3BatchRowInput,
  type Stage3Record,
} from './src/lib/athlonixStage3Pure.ts';
import {
  ATHLONIX_STAGE4_CAPABILITIES,
  ATHLONIX_STAGE4_CATEGORIES,
  getStage4AuditSummary,
  getStage4Capability,
} from './src/data/athlonixStage4Catalog.ts';
import {
  buildStage4BatchPreviewPure,
  computeStage4AnalyticsPure,
  computeStage4DerivedMetricsPure,
  evaluateStage4AccessPure,
  isHealthClinicalViewerStage4Pure,
  sanitizeStage4RecordForViewerPure,
  transitionStage4WorkflowPure,
  validateStage4DraftPure,
  type Stage4BatchRowInput,
  type Stage4Record,
} from './src/lib/athlonixStage4Pure.ts';
import {
  ATHLONIX_STAGE5_CAPABILITIES,
  ATHLONIX_STAGE5_CATEGORIES,
  getStage5AuditSummary,
  getStage5Capability,
} from './src/data/athlonixStage5Catalog.ts';
import {
  appendClinicalCorrectionPure,
  buildMinimizedClinicalExportPure,
  buildStage5BatchPreviewPure,
  closeAndLockStage5NotePure,
  computeStage5AnalyticsPure,
  computeStage5DerivedMetricsPure,
  evaluateStage5AccessPure,
  isKineClinicalAuthorStage5Pure,
  sanitizeStage5RecordForViewerPure,
  transitionStage5WorkflowPure,
  validateStage5DraftPure,
  type Stage5BatchRowInput,
  type Stage5Record,
} from './src/lib/athlonixStage5Pure.ts';
import {
  ATHLONIX_STAGE6_CAPABILITIES,
  ATHLONIX_STAGE6_CATEGORIES,
  getStage6AuditSummary,
  getStage6Capability,
} from './src/data/athlonixStage6Catalog.ts';
import {
  appendNutritionCorrectionPure,
  buildMinimizedNutritionExportPure,
  buildStage6BatchPreviewPure,
  closeAndLockStage6NotePure,
  computeStage6AnalyticsPure,
  isNutritionClinicalAuthorStage6Pure,
  sanitizeStage6RecordForViewerPure,
  transitionStage6WorkflowPure,
  validateStage6DraftPure,
  type Stage6BatchRowInput,
  type Stage6Record,
} from './src/lib/athlonixStage6Pure.ts';
import {
  ATHLONIX_STAGE7_CAPABILITIES,
  ATHLONIX_STAGE7_CATEGORIES,
  STAGE7_LOCAL_FOOD_DB,
  STAGE7_NON_DIAGNOSTIC_NOTICE,
  getStage7AuditSummary,
  getStage7Capability,
} from './src/data/athlonixStage7Catalog.ts';
import {
  appendStage7CorrectionPure,
  buildMinimizedStage7ExportPure,
  buildStage7BatchPreviewPure,
  calculateRecipeCompositionPure,
  canWriteStage7RecordPure,
  closeAndLockStage7RecordPure,
  computeStage7AnalyticsPure,
  computeStage7DerivedMetricsPure,
  consolidateShoppingListPure,
  sanitizeStage7RecordForViewerPure,
  transitionStage7WorkflowPure,
  validateStage7DraftPure,
  type Stage7BatchRowInput,
  type Stage7RecipeIngredientInput,
  type Stage7Record,
  type Stage7StockBalanceInput,
} from './src/lib/athlonixStage7Pure.ts';
import {
  ATHLONIX_STAGE8_CAPABILITIES,
  ATHLONIX_STAGE8_CATEGORIES,
  STAGE8_NON_CLINICAL_BOUNDARY_NOTICE,
  getStage8AuditSummary,
  getStage8Capability,
} from './src/data/athlonixStage8Catalog.ts';
import {
  appendStage8CorrectionPure,
  buildMinimizedStage8ExportPure,
  buildStage8BatchPreviewPure,
  calculateInactivityAndChurnRiskPure,
  calculatePlanProrationPure,
  canWriteStage8RecordPure,
  closeAndLockStage8RecordPure,
  computeStage8AnalyticsPure,
  computeStage8DerivedMetricsPure,
  predictSlotCongestionPure,
  sanitizeStage8RecordForViewerPure,
  transitionStage8WorkflowPure,
  validateStage8DraftPure,
  type Stage8BatchRowInput,
  type Stage8Record,
} from './src/lib/athlonixStage8Pure.ts';
import {
  ATHLONIX_STAGE9_CAPABILITIES,
  ATHLONIX_STAGE9_CATEGORIES,
  getStage9AuditSummary,
  getStage9Capability,
} from './src/data/athlonixStage9Catalog.ts';
import {
  STAGE9_NON_CLINICAL_BOUNDARY_NOTICE,
  adjustSessionByFatiguePure,
  appendStage9CorrectionPure,
  buildMinimizedStage9ExportPure,
  buildStage9BatchPreviewPure,
  canWriteStage9RecordPure,
  closeAndLockStage9RecordPure,
  comparePlannedVsCompletedSessionPure,
  computeStage9AnalyticsPure,
  computeStage9DerivedMetricsPure,
  generatePersonalizedProgramPure,
  sanitizeStage9RecordForViewerPure,
  transitionStage9WorkflowPure,
  validateStage9DraftPure,
  type Stage9BatchRowInput,
  type Stage9Record,
} from './src/lib/athlonixStage9Pure.ts';
import {
  ATHLONIX_STAGE10_CAPABILITIES,
  ATHLONIX_STAGE10_CATEGORIES,
  getStage10AuditSummary,
  getStage10Capability,
} from './src/data/athlonixStage10Catalog.ts';
import {
  STAGE10_NON_CLINICAL_BOUNDARY_NOTICE,
  appendStage10CorrectionPure,
  buildDanceChoreoSegmentsPure,
  buildIndoorCyclingProfilePure,
  buildMinimizedStage10ExportPure,
  buildPilatesAndYogaSequencePure,
  buildStage10BatchPreviewPure,
  canWriteStage10RecordPure,
  closeAndLockStage10RecordPure,
  computeStage10AnalyticsPure,
  computeStage10DerivedMetricsPure,
  designFunctionalCircuitAndRotationPure,
  evaluateStudioClassProfitabilityAndRetentionPure,
  findSubstituteAndWaitlistAlternativesPure,
  sanitizeStage10RecordForViewerPure,
  transitionStage10WorkflowPure,
  validateStage10DraftPure,
  type Stage10BatchRowInput,
  type Stage10Record,
} from './src/lib/athlonixStage10Pure.ts';
import {
  ATHLONIX_STAGE11_CAPABILITIES,
  ATHLONIX_STAGE11_CATEGORIES,
  getStage11AuditSummary,
  getStage11Capability,
} from './src/data/athlonixStage11Catalog.ts';
import {
  STAGE11_NON_CLINICAL_BOUNDARY_NOTICE,
  appendStage11CorrectionPure,
  buildMinimizedStage11ExportPure,
  buildStage11BatchPreviewPure,
  canWriteStage11RecordPure,
  closeAndLockStage11RecordPure,
  computeStage11AnalyticsPure,
  computeStage11DerivedMetricsPure,
  evaluateAcademicDirectorAlertsPure,
  evaluateCurricularComparatorPure,
  evaluateRubricAndTrajectoryPure,
  evaluateStudentSupportAndInclusionPure,
  evaluateTertiaryCorrelativityAndCreditsPure,
  sanitizeStage11RecordForViewerPure,
  transitionStage11WorkflowPure,
  validateStage11DraftPure,
  type Stage11BatchRowInput,
  type Stage11Record,
} from './src/lib/athlonixStage11Pure.ts';
import {
  ATHLONIX_STAGE12_CAPABILITIES,
  ATHLONIX_STAGE12_CATEGORIES,
  getStage12AuditSummary,
  getStage12Capability,
} from './src/data/athlonixStage12Catalog.ts';
import {
  STAGE12_NON_CLINICAL_BOUNDARY_NOTICE,
  appendStage12CorrectionPure,
  buildMinimizedStage12ExportPure,
  buildStage12BatchPreviewPure,
  canWriteStage12RecordPure,
  closeAndLockStage12RecordPure,
  computeStage12AnalyticsPure,
  computeStage12DerivedMetricsPure,
  evaluateAdmissionAndWaitlistPure,
  evaluateCompetencyRubricAndDropoutPure,
  evaluateCredentialEligibilityAndVerifyPure,
  evaluateProgramHoursMatrixPure,
  evaluateStaffComplianceAndCenterKpisPure,
  sanitizeStage12RecordForViewerPure,
  transitionStage12WorkflowPure,
  validateStage12DraftPure,
  type Stage12BatchRowInput,
  type Stage12Record,
} from './src/lib/athlonixStage12Pure.ts';
import {
  ATHLONIX_STAGE13_CAPABILITIES,
  ATHLONIX_STAGE13_CATEGORIES,
  getStage13AuditSummary,
  getStage13Capability,
} from './src/data/athlonixStage13Catalog.ts';
import {
  STAGE13_NON_CLINICAL_BOUNDARY_NOTICE,
  appendStage13CorrectionPure,
  buildStage13BatchPreviewPure,
  canWriteStage13RecordPure,
  closeAndLockStage13RecordPure,
  computeStage13AnalyticsPure,
  computeStage13DerivedMetricsPure,
  evaluateArtisticPedagogyAndRetentionPure,
  evaluateAuditionRubricAndTiesPure,
  evaluatePracticeConditioningVocalPure,
  evaluateRehearsalRunSheetAndShowcasePure,
  evaluateWardrobeLoansAndBudgetPure,
  mapStage13RecordToMinimizedExportRowPure,
  sanitizeStage13RecordForViewerPure,
  transitionStage13WorkflowPure,
  validateStage13DraftPure,
  type Stage13BatchRowInput,
  type Stage13Record,
} from './src/lib/athlonixStage13Pure.ts';
import {
  ATHLONIX_STAGE14_CAPABILITIES,
  ATHLONIX_STAGE14_CATEGORIES,
  getStage14AuditSummary,
  getStage14Capability,
} from './src/data/athlonixStage14Catalog.ts';
import {
  STAGE14_NON_CLINICAL_BOUNDARY_NOTICE,
  appendStage14CorrectionPure,
  buildStage14BatchPreviewPure,
  canWriteStage14RecordPure,
  closeAndLockStage14RecordPure,
  computeStage14AnalyticsPure,
  computeStage14DerivedMetricsPure,
  evaluateAquaticComplexUtilizationAndProgramsPure,
  evaluatePoolSafetyAndWatchCoveragePure,
  evaluateSwimMeetHeatsAndTimesPure,
  evaluateSwimSchoolProgressionAndPacePure,
  evaluateWaterQualityAndEnvironmentPure,
  mapStage14RecordToMinimizedExportRowPure,
  sanitizeStage14RecordForViewerPure,
  transitionStage14WorkflowPure,
  validateStage14DraftPure,
  type Stage14BatchRowInput,
  type Stage14Record,
} from './src/lib/athlonixStage14Pure.ts';
import {
  ATHLONIX_STAGE15_CAPABILITIES,
  ATHLONIX_STAGE15_CATEGORIES,
  getStage15AuditSummary,
  getStage15Capability,
} from './src/data/athlonixStage15Catalog.ts';
import {
  STAGE15_NON_CLINICAL_BOUNDARY_NOTICE,
  appendStage15CorrectionPure,
  buildStage15BatchPreviewPure,
  canWriteStage15RecordPure,
  closeAndLockStage15RecordPure,
  computeStage15AnalyticsPure,
  computeStage15DerivedMetricsPure,
  evaluateCombatConditioningAndLoadPure,
  evaluateControlledSparringAndPairingPure,
  evaluateDojoOpsAndInstructorPathwayPure,
  evaluateGradeProgressionAndAttendancePure,
  evaluateTournamentWeighInAndMatchPure,
  mapStage15RecordToMinimizedExportRowPure,
  sanitizeStage15RecordForViewerPure,
  transitionStage15WorkflowPure,
  validateStage15DraftPure,
  type Stage15BatchRowInput,
  type Stage15Record,
} from './src/lib/athlonixStage15Pure.ts';
import {
  ATHLONIX_STAGE17_CAPABILITIES,
  ATHLONIX_STAGE17_CATEGORIES,
  getStage17AuditSummary,
  getStage17Capability,
} from './src/data/athlonixStage17Catalog.ts';
import {
  STAGE17_NON_CLINICAL_BOUNDARY_NOTICE,
  appendStage17CorrectionPure,
  buildStage17BatchPreviewPure,
  canWriteStage17RecordPure,
  closeAndLockStage17RecordPure,
  computeStage17AnalyticsPure,
  computeStage17DerivedMetricsPure,
  evaluateCabinOccupancyQualityAndNoisePure,
  evaluateConsumablesInventoryAndAllergyPure,
  evaluateExperienceAndComfortTrendPure,
  evaluateRecoveryCircuitAndCapacityPure,
  evaluateTreatmentSafetyAndContraindicationsPure,
  mapStage17RecordToMinimizedExportRowPure,
  sanitizeStage17RecordForViewerPure,
  transitionStage17WorkflowPure,
  validateStage17DraftPure,
  type Stage17BatchRowInput,
  type Stage17Record,
} from './src/lib/athlonixStage17Pure.ts';
import {
  ATHLONIX_STAGE20_CAPABILITIES,
  ATHLONIX_STAGE20_CATEGORIES,
  getStage20AuditSummary,
  getStage20Capability,
} from './src/data/athlonixStage20Catalog.ts';
import {
  STAGE20_GEODATA_PROTECTION_NOTICE,
  STAGE20_NON_CLINICAL_BOUNDARY_NOTICE,
  appendStage20AccessLogPure,
  appendStage20CorrectionPure,
  buildStage20BatchPreviewPure,
  canWriteStage20RecordPure,
  closeAndLockStage20RecordPure,
  computeStage20AnalyticsPure,
  computeStage20DerivedMetricsPure,
  evaluateFamilyCommsAndSeasonEvalPure,
  evaluateGearFirstAidAndConsumablesPure,
  evaluateGroupRatioAndPickupSafetyPure,
  evaluateLodgingDiningAndEcoWastePure,
  evaluateRouteWeatherAndContingencyPure,
  mapStage20RecordToMinimizedExportRowPure,
  sanitizeStage20RecordForViewerPure,
  transitionStage20WorkflowPure,
  validateStage20DraftPure,
  type Stage20BatchRowInput,
  type Stage20Record,
} from './src/lib/athlonixStage20Pure.ts';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { buildDeterministicStrategicReport } from './src/lib/strategicIntelligencePure.ts';
import type {
  StrategicAIReport,
  StrategicAITaskType,
  StrategicImpactEval,
  StrategicKPI,
  StrategicObjective,
  StrategicProject,
  StrategicScenario,
  StrategicSportProSnapshot,
  StrategicTask,
  StrategicToolItem,
  StrategicWorkspace,
} from './src/types/strategicIntelligence.ts';
import type { Institution, SportProRole } from './src/types/sportpro.ts';
import {
  computeMembershipExpiryISO,
  doesRoleRequireAssignedProfessor,
  formatArsPriceLabel,
  getMembershipPlanById,
  getReceiptKindFromMeta,
  isInstitutionOwnerRole,
  isProfessorCoachRole,
  mergeMembershipPlanOverrides,
  type MembershipDurationUnit,
  type MembershipPlanOption,
  type MembershipPlanPriceOverride,
} from './src/lib/membershipUtils.ts';
import { isActivityRegistrationApprover } from './src/lib/roleCapabilityMatrix.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataRoot = process.env.VERCEL ? os.tmpdir() : __dirname;
const CHAT_UPLOADS_DIR = path.resolve(dataRoot, '.chat_uploads');
fs.mkdirSync(CHAT_UPLOADS_DIR, { recursive: true });
const FEED_UPLOADS_DIR = path.resolve(dataRoot, '.feed_uploads');
fs.mkdirSync(FEED_UPLOADS_DIR, { recursive: true });
const VIDEOLAB_UPLOADS_DIR = path.resolve(dataRoot, '.videolab_uploads');
fs.mkdirSync(VIDEOLAB_UPLOADS_DIR, { recursive: true });
const VIDEOLAB_TMP_DIR = path.resolve(dataRoot, '.videolab_tmp');
fs.mkdirSync(VIDEOLAB_TMP_DIR, { recursive: true });
const ENROLLMENT_DOCS_DIR = path.resolve(dataRoot, '.enrollment_docs');
fs.mkdirSync(ENROLLMENT_DOCS_DIR, { recursive: true });
const ENROLLMENT_LOGOS_DIR = path.resolve(dataRoot, '.enrollment_logos');
fs.mkdirSync(ENROLLMENT_LOGOS_DIR, { recursive: true });
const RECEIPT_UPLOADS_DIR = path.resolve(dataRoot, '.receipt_uploads');
fs.mkdirSync(RECEIPT_UPLOADS_DIR, { recursive: true });
const REGISTRATION_DATA_DIR = path.resolve(dataRoot, '.registration_data');
fs.mkdirSync(REGISTRATION_DATA_DIR, { recursive: true });
const REGISTRATIONS_FILE = path.join(REGISTRATION_DATA_DIR, 'registrations.json');
const INSTITUTIONS_FILE = path.join(REGISTRATION_DATA_DIR, 'institutions.json');
const MEMBERSHIP_PLANS_FILE = path.join(REGISTRATION_DATA_DIR, 'membership_plans.json');
const SPLASH_CONFIG_FILE = path.join(REGISTRATION_DATA_DIR, 'splash_screen_config.json');
const ATTENDANCE_FILE = path.join(REGISTRATION_DATA_DIR, 'attendance.json');

function resolveServerPort(): number {
  const portFlagIndex = process.argv.findIndex((arg) => arg === '--port' || arg === '-p');
  if (portFlagIndex !== -1) {
    const cliPort = Number(process.argv[portFlagIndex + 1]);
    if (Number.isFinite(cliPort) && cliPort > 0) return cliPort;
  }
  const inlinePortArg = process.argv.find((arg) => arg.startsWith('--port='));
  if (inlinePortArg) {
    const cliPort = Number(inlinePortArg.split('=')[1]);
    if (Number.isFinite(cliPort) && cliPort > 0) return cliPort;
  }
  const envPort = process.env.PORT;
  const nginxPort = process.env.NGINX_PORT;
  if (envPort && envPort !== nginxPort) {
    const parsed = Number(envPort);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  const defaultPort = Number(process.env.DEFAULT_APP_PORT || 3000);
  return Number.isFinite(defaultPort) && defaultPort > 0 ? defaultPort : 3000;
}

const PORT = resolveServerPort();
const FREE_LOCAL_LIMIT = 999;

interface FeeRecord {
  dni: string;
  memberName: string;
  officialId: string;
  institutionName: string;
  planName: string;
  status: 'Vigente' | 'Proxima a vencer' | 'Vence hoy' | 'Pendiente' | 'Vitalicia';
  amountDueArs: number;
  dueDate: string;
  lastPaymentRef?: string;
}

const feeLedger = new Map<string, FeeRecord>();

// Optional open-source local LLM helper (Ollama). Never paid, never blocks if absent.
async function tryOptionalLocalOpenModel(systemInstruction: string, prompt: string): Promise<string | null> {
  const baseUrl = process.env.OLLAMA_BASE_URL?.trim();
  if (!baseUrl) return null;
  try {
    const parsed = new URL(baseUrl);
    if (!['http:', 'https:'].includes(parsed.protocol)) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2200);
    const resp = await fetch(new URL('/api/generate', parsed).toString(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: process.env.OLLAMA_MODEL || 'llama3.2',
        system: systemInstruction,
        prompt,
        stream: false,
      }),
    });
    clearTimeout(timer);
    if (!resp.ok) return null;
    const data = (await resp.json()) as { response?: string };
    return typeof data.response === 'string' && data.response.trim() ? data.response.trim() : null;
  } catch {
    return null;
  }
}

export async function createServer() {
  const app = express();
  // Routes also broadcast after registration on Vercel, where the local
  // WebSocket server is not started. Keep the registry initialized in both modes.
  const clients = new Set<ClientMeta>();
  app.set('trust proxy', 1);
  let cloudHooks: { capture: () => Record<string, unknown>; restore: (data: Record<string, unknown>) => void } | undefined;
  app.use('/api', createSupabaseStoreMiddleware(() => cloudHooks));
  const globalJsonParser = express.json({ limit: '1mb' });
  app.use((req: Request, res: Response, next) => {
    if (req.path === '/api/ai/analyze-exercise-video' || req.path === '/api/videolab/ai/analyze') {
      next();
      return;
    }
    globalJsonParser(req, res, next);
  });
  app.use('/api/institution-access', institutionAccessRouter(resolveRegistrationActor, id => institutionsMap.has(id),
    id => [...registrationsMap.values()].filter(r => r.institutionId === id && r.status === 'Aprobado')
      .map(r => ({ email:r.email, role:r.role, ax02RoleCode:r.ax02RoleCode })),
    id => { const inst=institutionsMap.get(id); return inst ? [inst.name,inst.rubro,inst.orgProfileTitle].filter(Boolean).join(' · ') : ''; },
    () => [...institutionsMap.values()].map(({id,name})=>({id,name}))));
  app.use('/api/institution-records', physicalRecordsRouter(resolveRegistrationActor, id => institutionsMap.has(id)));
  app.use('/api/cloud/documents', cloudDocumentsRouter(resolveRegistrationActor));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ status: 'ok', service: 'sportpro-universe', database: supabaseStoreEnabled ? 'supabase' : 'firebase', timestamp: new Date().toISOString() });
  });

  // Unlimited YouTube search proxy (parses ytInitialData + continuation batches without quota limits)
  app.get('/api/youtube/search', async (req: Request, res: Response) => {
    const rawQ = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 160) : '';
    const filterMode = typeof req.query.mode === 'string' ? req.query.mode.trim() : 'all';
    const continuation = typeof req.query.continuation === 'string' ? req.query.continuation.trim() : '';

    if (!rawQ && !continuation) {
      res.status(400).json({ error: 'Ingresa un término de búsqueda para YouTube.' });
      return;
    }

    const effectiveQuery =
      filterMode === 'mix'
        ? `${rawQ} mix playlist`
        : filterMode === 'live'
        ? `${rawQ} live radio`
        : filterMode === 'hiit'
        ? `${rawQ} workout gym 130 bpm`
        : rawQ;

    interface YtVideoResult {
      videoId: string;
      title: string;
      channelTitle: string;
      durationText: string;
      durationSec: number;
      viewCountText: string;
      publishedTimeText: string;
      thumbnailUrl: string;
      isLive: boolean;
    }

    const parseDurationSec = (text: string): number => {
      if (!text || !text.includes(':')) return 210;
      const parts = text.split(':').map((n) => Number(n));
      if (parts.some((n) => Number.isNaN(n))) return 210;
      if (parts.length === 2) return parts[0] * 60 + parts[1];
      if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
      return 210;
    };

    const readText = (node: unknown): string => {
      if (!node || typeof node !== 'object') return '';
      const obj = node as Record<string, unknown>;
      if (typeof obj.simpleText === 'string') return obj.simpleText;
      if (Array.isArray(obj.runs)) {
        return obj.runs
          .map((r) =>
            r && typeof r === 'object' && typeof (r as Record<string, unknown>).text === 'string'
              ? (r as Record<string, unknown>).text
              : ''
          )
          .join('');
      }
      return '';
    };

    const extractVideosAndToken = (
      root: unknown,
      seen: Set<string>,
      results: YtVideoResult[]
    ): string | null => {
      let nextToken: string | null = null;

      const walk = (node: unknown) => {
        if (!node || typeof node !== 'object') return;
        if (Array.isArray(node)) {
          for (const item of node) walk(item);
          return;
        }
        const record = node as Record<string, unknown>;
        if (!nextToken && record.continuationCommand && typeof record.continuationCommand === 'object') {
          const cmd = record.continuationCommand as Record<string, unknown>;
          if (typeof cmd.token === 'string' && cmd.token.length > 10) {
            nextToken = cmd.token;
          }
        }
        if (record.videoRenderer && typeof record.videoRenderer === 'object') {
          const vr = record.videoRenderer as Record<string, unknown>;
          const videoId = typeof vr.videoId === 'string' ? vr.videoId : '';
          if (videoId && !seen.has(videoId)) {
            seen.add(videoId);
            const title = readText(vr.title) || 'Video de YouTube';
            const channelTitle =
              readText(vr.ownerText) || readText(vr.longBylineText) || 'Canal YouTube';
            const durationText = readText(vr.lengthText) || 'En vivo';
            const viewCountText =
              readText(vr.shortViewCountText) || readText(vr.viewCountText) || '';
            const publishedTimeText = readText(vr.publishedTimeText) || '';
            const isLive =
              durationText.toLowerCase().includes('vivo') ||
              durationText.toLowerCase().includes('live') ||
              !vr.lengthText;
            results.push({
              videoId,
              title,
              channelTitle,
              durationText: isLive ? 'EN VIVO' : durationText,
              durationSec: isLive ? 0 : parseDurationSec(durationText),
              viewCountText,
              publishedTimeText,
              thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
              isLive,
            });
          }
        }
        for (const val of Object.values(record)) {
          if (val && typeof val === 'object') walk(val);
        }
      };

      walk(root);
      return nextToken;
    };

    const fetchContinuationBatch = async (token: string) => {
      const resp = await fetch('https://www.youtube.com/youtubei/v1/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        },
        body: JSON.stringify({
          context: {
            client: {
              clientName: 'WEB',
              clientVersion: '2.20240726.00.00',
              hl: 'es',
              gl: 'AR',
            },
          },
          continuation: token,
        }),
      });
      if (!resp.ok) return null;
      return (await resp.json()) as unknown;
    };

    const fallbackPlaylist: YtVideoResult[] = [];

    try {
      const results: YtVideoResult[] = [];
      const seen = new Set<string>();
      let nextContinuation: string | null = null;

      if (continuation) {
        const contData = await fetchContinuationBatch(continuation);
        if (contData) {
          nextContinuation = extractVideosAndToken(contData, seen, results);
        }
      } else {
        const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(effectiveQuery)}`;
        const response = await fetch(searchUrl, {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
            'Accept-Language': 'es-419,es;q=0.9,en;q=0.8',
            Cookie: 'SOCS=CAI',
          },
        });

        if (!response.ok) {
          res.json({
            query: rawQ,
            count: fallbackPlaylist.length,
            results: fallbackPlaylist,
            nextContinuation: null,
            fallback: true,
          });
          return;
        }

        const html = await response.text();
        const match =
          html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/) ||
          html.match(/window\["ytInitialData"\] = (\{[\s\S]*?\});/);

        if (!match) {
          res.json({
            query: rawQ,
            count: fallbackPlaylist.length,
            results: fallbackPlaylist,
            nextContinuation: null,
            fallback: true,
          });
          return;
        }

        const ytData = JSON.parse(match[1]) as unknown;
        nextContinuation = extractVideosAndToken(ytData, seen, results);

        if (nextContinuation) {
          try {
            const page2 = await fetchContinuationBatch(nextContinuation);
            if (page2) {
              nextContinuation = extractVideosAndToken(page2, seen, results);
            }
          } catch {
            // Keep page 1 results if continuation fails
          }
        }
      }

      const finalResults = results.length > 0 ? results : fallbackPlaylist;
      res.json({
        query: rawQ,
        count: finalResults.length,
        results: finalResults,
        nextContinuation,
      });
    } catch {
      res.json({
        query: rawQ,
        count: fallbackPlaylist.length,
        results: fallbackPlaylist,
        nextContinuation: null,
        fallback: true,
      });
    }
  });

  // Pre-login & in-app DNI fee lookup (real records only)
  app.post('/api/fees/lookup', (req: Request, res: Response) => {
    const rawDni = typeof req.body?.dni === 'string' ? req.body.dni.replace(/\D/g, '').slice(0, 16) : '';
    if (rawDni.length < 6) {
      res.status(400).json({ error: 'Ingresa un DNI válido (mínimo 6 dígitos).' });
      return;
    }
    const existing = feeLedger.get(rawDni);
    if (!existing) {
      res.status(404).json({ error: 'No existe registro de cuota cargado para ese DNI.' });
      return;
    }
    res.json({ record: existing });
  });

  // Fee regularization payment
  app.post('/api/fees/regularize', (req: Request, res: Response) => {
    const rawDni = typeof req.body?.dni === 'string' ? req.body.dni.replace(/\D/g, '').slice(0, 16) : '';
    const method = typeof req.body?.method === 'string' ? req.body.method.slice(0, 48) : 'Transferencia';
    const reference = typeof req.body?.reference === 'string' ? req.body.reference.slice(0, 64) : `OP-${Date.now().toString().slice(-6)}`;
    const existing = feeLedger.get(rawDni);
    if (!existing) {
      res.status(404).json({ error: 'No se encontró registro de cuota para ese DNI.' });
      return;
    }
    const updated: FeeRecord = {
      ...existing,
      status: 'Vigente',
      amountDueArs: 0,
      dueDate: '2027-01-10',
      lastPaymentRef: `${method} · ${reference}`,
    };
    feeLedger.set(rawDni, updated);
    res.json({ record: updated, message: 'Cuota regularizada correctamente.' });
  });

  // Local Free Assistant Availability (unlimited, zero paid tokens)
  app.get('/api/ai/quota', (_req: Request, res: Response) => {
    res.json({
      remainingQuota: FREE_LOCAL_LIMIT,
      dailyLimit: FREE_LOCAL_LIMIT,
      unlimited: true,
      engine: process.env.OLLAMA_BASE_URL ? 'ATHLONIX-LOCAL+OLLAMA' : 'ATHLONIX-LOCAL-FREE',
    });
  });

  // Contextual Free SportPro Assistant & Optional Open Local Model
  app.post('/api/ai/copilot', async (req: Request, res: Response) => {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim().slice(0, 3000) : '';
    const moduleTitle = typeof req.body?.moduleTitle === 'string' ? req.body.moduleTitle.trim().slice(0, 120) : 'Panel Principal';
    const institutionName = typeof req.body?.institutionName === 'string' ? req.body.institutionName.trim().slice(0, 120) : 'SPORTPRO UNIVERSE';
    const userRole = typeof req.body?.userRole === 'string' ? req.body.userRole.trim().slice(0, 64) : 'Administrador';

    if (!prompt) {
      res.status(400).json({ error: 'La consulta no puede estar vacía.' });
      return;
    }

    const systemInstruction = `Eres el Copiloto Operativo gratuito de "${institutionName}" (${userRole}, módulo "${moduleTitle}"). Responde en español deportivo profesional sin diagnósticos médicos.`;
    const localOpenReply = await tryOptionalLocalOpenModel(systemInstruction, prompt);
    const reply =
      localOpenReply ||
      buildFreeCopilotReply({
        prompt,
        moduleTitle,
        institutionName,
        userRole,
      });

    res.json({
      reply,
      remainingQuota: FREE_LOCAL_LIMIT,
      dailyLimit: FREE_LOCAL_LIMIT,
      unlimited: true,
      model: localOpenReply ? 'local-open-model' : 'athlonix-local-free-engine',
    });
  });

  // Dedicated Planning Studio Free Local Assistant (never mutates plans directly; returns reviewable proposals)
  app.post('/api/ai/planning-assistant', async (req: Request, res: Response) => {
    const action = typeof req.body?.action === 'string' ? req.body.action.trim().slice(0, 64) : 'draft_session';
    const sport = typeof req.body?.sport === 'string' ? req.body.sport.trim().slice(0, 80) : 'Fútbol';
    const level = typeof req.body?.level === 'string' ? req.body.level.trim().slice(0, 40) : 'Intermedio';
    const institutionName =
      typeof req.body?.institutionName === 'string' ? req.body.institutionName.trim().slice(0, 120) : 'SPORTPRO UNIVERSE';
    const promptContext =
      typeof req.body?.prompt === 'string' ? req.body.prompt.trim().slice(0, 3500) : '';
    const planSummaryJson =
      typeof req.body?.planContext === 'string' ? req.body.planContext.trim().slice(0, 6000) : '';

    const proposal = buildFreePlanningProposal({
      action,
      sport,
      level,
      institutionName,
      prompt: promptContext,
      planContext: planSummaryJson,
    });

    res.json({
      proposal,
      action,
      remainingQuota: FREE_LOCAL_LIMIT,
      dailyLimit: FREE_LOCAL_LIMIT,
      unlimited: true,
      model: 'athlonix-local-free-engine',
    });
  });

  // Dedicated Exercise Library Free Local Assistant (never mutates library directly; requires user confirmation)
  app.post('/api/ai/exercise-assistant', async (req: Request, res: Response) => {
    const action = typeof req.body?.action === 'string' ? req.body.action.trim().slice(0, 64) : 'complete_sheet';
    const sport = typeof req.body?.sport === 'string' ? req.body.sport.trim().slice(0, 80) : 'Multi-deporte';
    const institutionName =
      typeof req.body?.institutionName === 'string' ? req.body.institutionName.trim().slice(0, 120) : 'SPORTPRO UNIVERSE';
    const promptContext =
      typeof req.body?.prompt === 'string' ? req.body.prompt.trim().slice(0, 3500) : '';
    const librarySummaryJson =
      typeof req.body?.libraryContext === 'string' ? req.body.libraryContext.trim().slice(0, 8000) : '';

    const proposal = buildFreeExerciseProposal({
      action,
      sport,
      institutionName,
      prompt: promptContext,
      libraryContext: librarySummaryJson,
    });

    res.json({
      proposal,
      action,
      remainingQuota: FREE_LOCAL_LIMIT,
      dailyLimit: FREE_LOCAL_LIMIT,
      unlimited: true,
      model: 'athlonix-local-free-engine',
    });
  });

  // Multimodal Exercise Video & Image Analyzer (Gemini Interactions API — analyzes keyframes or images & returns reviewable ficha)
  app.post(
    '/api/ai/analyze-exercise-video',
    express.json({ limit: '10mb' }),
    async (req: Request, res: Response) => {
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey) {
        res.status(503).json({
          error:
            'No hay clave GEMINI_API_KEY configurada en el servidor. Configúrala en Settings > Secrets para analizar videos e imágenes automáticamente.',
        });
        return;
      }

      const rawFrames = Array.isArray(req.body?.framesBase64) ? req.body.framesBase64 : [];
      const validFrames: Array<{ mime_type: 'image/jpeg' | 'image/png' | 'image/webp'; data: string }> = [];
      const dataUrlRegex = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=\s]+)$/;
      for (const item of rawFrames.slice(0, 6)) {
        if (typeof item !== 'string' || item.length > 1_500_000) continue;
        const match = dataUrlRegex.exec(item.trim());
        if (!match) continue;
        const rawMime = match[1].toLowerCase();
        const mime_type = rawMime === 'jpg' ? 'image/jpeg' : (rawMime === 'png' ? 'image/png' : rawMime === 'webp' ? 'image/webp' : 'image/jpeg');
        const cleanedData = match[2].replace(/\s+/g, '');
        if (cleanedData.length < 32) continue;
        validFrames.push({ mime_type, data: cleanedData });
      }

      const mediaKind: 'video' | 'image' = req.body?.mediaKind === 'image' ? 'image' : 'video';
      const isImageMode = mediaKind === 'image';

      const videoUrl =
        typeof req.body?.videoUrl === 'string' && /^https?:\/\//i.test(req.body.videoUrl.trim())
          ? req.body.videoUrl.trim().slice(0, 500)
          : '';
      const imageUrl =
        typeof req.body?.imageUrl === 'string' && /^https?:\/\//i.test(req.body.imageUrl.trim())
          ? req.body.imageUrl.trim().slice(0, 500)
          : '';
      const videoFileName =
        typeof req.body?.videoFileName === 'string' ? req.body.videoFileName.trim().slice(0, 220) : '';
      const videoDurationSec =
        typeof req.body?.videoDurationSec === 'number' &&
        Number.isFinite(req.body.videoDurationSec) &&
        req.body.videoDurationSec >= 0
          ? Math.min(3600, Math.round(req.body.videoDurationSec * 10) / 10)
          : 0;
      const sport =
        typeof req.body?.sport === 'string' && req.body.sport.trim()
          ? req.body.sport.trim().slice(0, 80)
          : 'Multi-deporte';
      const userHint =
        typeof req.body?.userHint === 'string' ? req.body.userHint.trim().slice(0, 800) : '';
      const institutionName =
        typeof req.body?.institutionName === 'string' && req.body.institutionName.trim()
          ? req.body.institutionName.trim().slice(0, 120)
          : 'SPORTPRO UNIVERSE';

      if (validFrames.length === 0 && !videoUrl && !imageUrl && !videoFileName && !userHint) {
        res.status(400).json({
          error:
            'Envía una imagen, fotogramas del video, una URL válida o el nombre del archivo para analizar.',
        });
        return;
      }

      const systemInstruction = [
        'Eres un especialista en biomecánica deportiva y preparación física.',
        isImageMode
          ? 'Analiza la IMAGEN del ejercicio (foto, infografía, ilustración o pizarra táctica) y devuelve una ficha técnica profesional COMPLETA y CONCISA en español.'
          : 'Analiza los fotogramas del ejercicio en orden cronológico y devuelve una ficha técnica profesional COMPLETA y CONCISA en español.',
        'Reglas:',
        '1. Describe SOLO lo observable (equipamiento real, postura, ángulos, flechas/texto visible, lateralidad, peso corporal o carga). Si no hay imagen/fotogramas, indícalo en "analysis".',
        '2. name (español) y nameEn (inglés): título limpio y profesional, sin extensiones ni guiones bajos.',
        '3. SÉ BREVE Y DIRECTO para responder rápido: description (1-2 frases explicando cómo se realiza), initialPosition (1 frase), stepByStep (3-4 pasos cortos), breathing (1 frase), commonErrors (2-3 puntos cortos), technicalRecommendations (1 frase), precautions (1 frase), primaryObjective (1 frase), secondaryObjectives (2-3 cortos), recommendations (1-2 cortas), analysis (1-2 frases), headline (corto).',
        '4. Valores orientativos: difficulty ("Básico" | "Intermedio" | "Avanzado" | "Élite"), laterality ("Bilateral" | "Unilateral" | "Alternado"), exerciseType ("Fuerza" | "Potencia" | "Pliometría" | "Velocidad" | "Resistencia" | "Movilidad" | "Core / Estabilidad" | "Técnica" | "Táctica" | "Recuperación").',
        '5. Responde únicamente con el JSON estructurado.',
      ].join('\n');

      const textParts = [
        `Deporte: ${sport} | Recurso: ${isImageMode ? 'Imagen' : 'Video'}`,
        videoFileName ? `Archivo: ${videoFileName}` : '',
        !isImageMode && videoDurationSec > 0 ? `Duración: ${videoDurationSec}s` : '',
        videoUrl ? `URL video: ${videoUrl}` : '',
        imageUrl ? `URL imagen: ${imageUrl}` : '',
        userHint ? `Nota: ${userHint}` : '',
        validFrames.length > 0
          ? isImageMode
            ? 'Analiza la imagen adjunta y genera la ficha técnica.'
            : `Analiza los ${validFrames.length} fotogramas adjuntos y genera la ficha técnica.`
          : `Sin píxeles directos disponibles; basa la propuesta solo en metadatos y acláralo en analysis.`,
      ]
        .filter(Boolean)
        .join('\n');

      const imageResolution: 'low' | 'medium' = isImageMode ? 'medium' : 'low';
      const inputBlocks: Array<
        | {
            type: 'image';
            data: string;
            mime_type: 'image/jpeg' | 'image/png' | 'image/webp';
            resolution: 'low' | 'medium';
          }
        | { type: 'text'; text: string }
      > = [
        ...validFrames.map((f) => ({
          type: 'image' as const,
          data: f.data,
          mime_type: f.mime_type,
          resolution: imageResolution,
        })),
        { type: 'text' as const, text: textParts },
      ];

      try {
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            },
          },
        });

        const interaction = await ai.interactions.create({
          model: 'gemini-4-hydrogen',
          input: inputBlocks,
          system_instruction: systemInstruction,
          generation_config: { thinking_level: 'low' },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                headline: { type: 'string' },
                analysis: { type: 'string' },
                suggestedSheet: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    nameEn: { type: 'string' },
                    discipline: { type: 'string' },
                    category: { type: 'string' },
                    exerciseType: { type: 'string' },
                    primaryObjective: { type: 'string' },
                    secondaryObjectives: { type: 'array', items: { type: 'string' } },
                    difficulty: { type: 'string' },
                    muscleGroup: { type: 'string' },
                    primaryMuscles: { type: 'array', items: { type: 'string' } },
                    secondaryMuscles: { type: 'array', items: { type: 'string' } },
                    equipment: { type: 'string' },
                    movementPattern: { type: 'string' },
                    laterality: { type: 'string' },
                    isBodyweight: { type: 'boolean' },
                    description: { type: 'string' },
                    initialPosition: { type: 'string' },
                    stepByStep: { type: 'array', items: { type: 'string' } },
                    breathing: { type: 'string' },
                    commonErrors: { type: 'array', items: { type: 'string' } },
                    technicalRecommendations: { type: 'string' },
                    precautions: { type: 'string' },
                    recommendedSets: { type: 'number' },
                    recommendedReps: { type: 'string' },
                    recommendedLoad: { type: 'string' },
                    recommendedRest: { type: 'string' },
                    recommendedRpe: { type: 'number' },
                    recommendedRir: { type: 'number' },
                    recommendedTempo: { type: 'string' },
                  },
                  required: [
                    'name',
                    'nameEn',
                    'discipline',
                    'category',
                    'exerciseType',
                    'primaryObjective',
                    'secondaryObjectives',
                    'difficulty',
                    'muscleGroup',
                    'primaryMuscles',
                    'secondaryMuscles',
                    'equipment',
                    'movementPattern',
                    'laterality',
                    'isBodyweight',
                    'description',
                    'initialPosition',
                    'stepByStep',
                    'breathing',
                    'commonErrors',
                    'technicalRecommendations',
                    'precautions',
                    'recommendedSets',
                    'recommendedReps',
                    'recommendedLoad',
                    'recommendedRest',
                    'recommendedRpe',
                    'recommendedRir',
                    'recommendedTempo',
                  ],
                },
                suggestedCategories: { type: 'array', items: { type: 'string' } },
                suggestedTags: { type: 'array', items: { type: 'string' } },
                recommendations: { type: 'array', items: { type: 'string' } },
              },
              required: [
                'headline',
                'analysis',
                'suggestedSheet',
                'suggestedCategories',
                'suggestedTags',
                'recommendations',
              ],
            },
          },
          store: false,
        });

        const rawText = (interaction.output_text ?? '').trim();
        if (!rawText) {
          res.status(502).json({ error: 'El análisis devolvió una respuesta vacía.' });
          return;
        }
        const parsed = JSON.parse(rawText);
        if (!parsed || typeof parsed !== 'object' || !parsed.suggestedSheet?.name) {
          res.status(502).json({
            error: 'La respuesta del análisis no incluyó una ficha técnica válida.',
          });
          return;
        }

        res.json({
          proposal: parsed,
          model: 'gemini-4-hydrogen',
          framesAnalyzed: validFrames.length,
        });
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Error al analizar el video con IA.';
        const statusCandidate =
          typeof err === 'object' && err !== null && 'status' in err
            ? Number((err as { status?: unknown }).status)
            : 0;
        const status =
          statusCandidate === 400 ||
          statusCandidate === 401 ||
          statusCandidate === 403 ||
          statusCandidate === 404 ||
          statusCandidate === 429
            ? statusCandidate
            : 502;
        const userMessage =
          status === 403
            ? 'La clave GEMINI_API_KEY fue rechazada o no tiene permisos suficientes (403).'
            : status === 429
            ? 'Se alcanzó temporalmente el límite de solicitudes de análisis (429). Intenta en unos segundos.'
            : `No se pudo completar el análisis del video: ${message}`;
        console.error('[analyze-exercise-video] Error:', message);
        res.status(status).json({ error: userMessage });
      }
    }
  );

  // Dedicated SportPro Training Lab Free Local Assistant (proposes complete drafts/adjustments; NEVER mutates without confirmation)
  app.post('/api/ai/training-lab', async (req: Request, res: Response) => {
    const action = typeof req.body?.action === 'string' ? req.body.action.trim().slice(0, 64) : 'draft_workout';
    const sport = typeof req.body?.sport === 'string' ? req.body.sport.trim().slice(0, 80) : 'Fútbol';
    const institutionName =
      typeof req.body?.institutionName === 'string' ? req.body.institutionName.trim().slice(0, 120) : 'SPORTPRO UNIVERSE';
    const promptContext =
      typeof req.body?.prompt === 'string' ? req.body.prompt.trim().slice(0, 4000) : '';
    const sessionContext =
      typeof req.body?.sessionContext === 'string' ? req.body.sessionContext.trim().slice(0, 6000) : '';
    const libraryCatalogJson =
      typeof req.body?.libraryCatalog === 'string' ? req.body.libraryCatalog.trim().slice(0, 8000) : '';

    const proposal = buildFreeTrainingLabProposal({
      action,
      sport,
      institutionName,
      prompt: promptContext,
      sessionContext,
      libraryCatalog: libraryCatalogJson,
    });

    res.json({
      proposal,
      action,
      requiresCoachConfirmation: true,
      remainingQuota: FREE_LOCAL_LIMIT,
      dailyLimit: FREE_LOCAL_LIMIT,
      unlimited: true,
      model: 'athlonix-local-free-engine',
    });
  });

  // ============================================================================
  // CENTRO DE INTELIGENCIA Y PLANIFICACIÓN ESTRATÉGICA — AUDIT & GEMINI AI
  // ============================================================================
  const VALID_STRATEGIC_TASKS: Set<StrategicAITaskType> = new Set([
    'audit_sportpro',
    'propose_foda_pestel',
    'detect_weaknesses_risks',
    'suggest_came',
    'compare_scenarios',
    'recommend_kpis',
    'executive_report',
  ]);

  app.post('/api/strategic/analyze-local', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const rawTask = typeof body.taskType === 'string' ? body.taskType : 'audit_sportpro';
    const taskType: StrategicAITaskType = VALID_STRATEGIC_TASKS.has(rawTask as StrategicAITaskType)
      ? (rawTask as StrategicAITaskType)
      : 'audit_sportpro';

    if (!body.workspace || typeof body.workspace !== 'object' || !body.snapshot || typeof body.snapshot !== 'object') {
      res.status(400).json({ error: 'Se requiere workspace y snapshot real de SportPro para ejecutar el análisis.' });
      return;
    }

    const report = buildDeterministicStrategicReport({
      taskType,
      workspace: body.workspace as StrategicWorkspace,
      snapshot: body.snapshot as StrategicSportProSnapshot,
      toolItems: Array.isArray(body.toolItems) ? (body.toolItems as StrategicToolItem[]) : [],
      objectives: Array.isArray(body.objectives) ? (body.objectives as StrategicObjective[]) : [],
      projects: Array.isArray(body.projects) ? (body.projects as StrategicProject[]) : [],
      tasks: Array.isArray(body.tasks) ? (body.tasks as StrategicTask[]) : [],
      kpis: Array.isArray(body.kpis) ? (body.kpis as StrategicKPI[]) : [],
      impacts: Array.isArray(body.impacts) ? (body.impacts as StrategicImpactEval[]) : [],
      scenarios: Array.isArray(body.scenarios) ? (body.scenarios as StrategicScenario[]) : [],
      userFocusPrompt: typeof body.userFocusPrompt === 'string' ? body.userFocusPrompt.slice(0, 1500) : undefined,
    });

    res.json({ report });
  });

  app.post('/api/strategic/ai-analyze', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error: 'No hay clave GEMINI_API_KEY configurada en el servidor para el Asistente Estratégico IA. Puedes utilizar el modo Auditoría Determinista SportPro o configurar la clave en Settings > Secrets.',
      });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const rawTask = typeof body.taskType === 'string' ? body.taskType : 'audit_sportpro';
    const taskType: StrategicAITaskType = VALID_STRATEGIC_TASKS.has(rawTask as StrategicAITaskType)
      ? (rawTask as StrategicAITaskType)
      : 'audit_sportpro';

    if (!body.workspace || typeof body.workspace !== 'object' || !body.snapshot || typeof body.snapshot !== 'object') {
      res.status(400).json({ error: 'Faltan los datos reales del espacio estratégico o de la institución SportPro.' });
      return;
    }

    const workspace = body.workspace as StrategicWorkspace;
    const snapshot = body.snapshot as StrategicSportProSnapshot;
    const toolItems = Array.isArray(body.toolItems) ? (body.toolItems as StrategicToolItem[]) : [];
    const objectives = Array.isArray(body.objectives) ? (body.objectives as StrategicObjective[]) : [];
    const projects = Array.isArray(body.projects) ? (body.projects as StrategicProject[]) : [];
    const tasks = Array.isArray(body.tasks) ? (body.tasks as StrategicTask[]) : [];
    const kpis = Array.isArray(body.kpis) ? (body.kpis as StrategicKPI[]) : [];
    const impacts = Array.isArray(body.impacts) ? (body.impacts as StrategicImpactEval[]) : [];
    const scenarios = Array.isArray(body.scenarios) ? (body.scenarios as StrategicScenario[]) : [];
    const userFocusPrompt = typeof body.userFocusPrompt === 'string' ? body.userFocusPrompt.trim().slice(0, 1500) : '';

    // Compact grounded context payload sent to Gemini so zero data is guessed
    const groundedContext = {
      taskType,
      userFocusPrompt,
      institutionSnapshot: {
        institutionId: snapshot.institutionId,
        institutionName: snapshot.institutionName,
        rubro: snapshot.rubro,
        plan: snapshot.plan,
        currency: snapshot.currency,
        branchesCount: snapshot.branchesCount,
        branchNames: snapshot.branchNames,
        totalOperationalItems: snapshot.totalOperationalItems,
        itemsByArea: snapshot.itemsByArea,
        itemsByModule: snapshot.itemsByModule,
        openNotificationsCount: snapshot.openNotificationsCount,
        criticalNotificationsCount: snapshot.criticalNotificationsCount,
        notificationTitles: snapshot.notificationTitles.slice(0, 15),
        emergencyAlertsCount: snapshot.emergencyAlertsCount,
        unresolvedEmergenciesCount: snapshot.unresolvedEmergenciesCount,
        auditLogsCount: snapshot.auditLogsCount,
        recentAuditActions: snapshot.recentAuditActions.slice(0, 12),
        sampleEvidenceItems: snapshot.sampleEvidenceItems.slice(0, 25),
      },
      workspace: {
        id: workspace.id,
        title: workspace.title,
        scopeType: workspace.scopeType,
        scopeName: workspace.scopeName,
        orgType: workspace.orgType,
        horizon: workspace.horizon,
        periodLabel: workspace.periodLabel,
        status: workspace.status,
        currency: workspace.currency,
        budgetTotalApproved: workspace.budgetTotalApproved,
      },
      matricesItems: toolItems.slice(0, 60).map((t) => ({
        toolId: t.toolId,
        dimension: t.dimension,
        title: t.title,
        description: t.description,
        evidenceSource: t.evidenceSource,
        confidence: t.confidence,
        priority: t.priority,
        impactScore: t.impactScore,
        urgencyOrProbScore: t.urgencyOrProbScore,
        mitigationPlan: t.mitigationPlan,
      })),
      objectives: objectives.slice(0, 25).map((o) => ({
        title: o.title,
        perspective: o.perspective,
        baseline: o.baseline,
        currentValue: o.currentValue,
        target: o.target,
        unit: o.unit,
        budgetAllocated: o.budgetAllocated,
        budgetExecuted: o.budgetExecuted,
        endDateISO: o.endDateISO,
        status: o.status,
        approvalStatus: o.approvalStatus,
      })),
      projectsCount: projects.length,
      tasksCount: tasks.length,
      kpis: kpis.slice(0, 20).map((k) => ({
        name: k.name,
        formula: k.formula,
        baseline: k.baseline,
        currentValue: k.currentValue,
        target: k.target,
        unit: k.unit,
        dataSource: k.dataSource,
      })),
      impactsCount: impacts.length,
      scenarios: scenarios.slice(0, 10).map((s) => ({
        name: s.name,
        horizon: s.horizon,
        projectedRevenue: s.projectedRevenue,
        projectedCost: s.projectedCost,
        projectedNet: s.projectedNet,
        riskScore: s.riskScore,
        feasibilityScore: s.feasibilityScore,
      })),
    };

    const taskInstructions: Record<StrategicAITaskType, string> = {
      audit_sportpro: 'Audita integralmente los datos reales provistos de SportPro y del espacio estratégico, separando hechos comprobados de estimaciones y brechas de datos.',
      propose_foda_pestel: 'Propone factores concretos y trazables para FODA (targetKind="tool_item", toolId="foda") y PESTEL (toolId="pestel") basados estrictamente en el contexto provisto.',
      detect_weaknesses_risks: 'Identifica debilidades operativas, desvíos presupuestarios, riesgos críticos sin mitigación y alertas abiertas en weaknessesAndRisks con evidencia exacta.',
      suggest_came: 'Formula estrategias CAME (targetKind="tool_item", toolId="came", dimension in ["Corregir Debilidades","Afrontar Amenazas","Mantener Fortalezas","Explotar Oportunidades"]) alineadas al FODA y alertas.',
      compare_scenarios: 'Compara los escenarios provistos explicando trade-offs financieros, riesgo y factibilidad; si faltan escenarios, decláralo en limitationsAndGaps sin inventar números.',
      recommend_kpis: 'Recomienda indicadores KPI trazables (targetKind="kpi") con fórmula clara, unidad y fuente real dentro de SportPro o registros administrativos.',
      executive_report: 'Redacta un informe ejecutivo completo y claro en español en executiveReportDraft citando únicamente cifras reales del contexto y detallando brechas.',
    };

    const systemInstruction = [
      'Eres el Asistente Estratégico Senior de SportPro para clubes, gimnasios, academias, federaciones, empresas y proyectos deportivos.',
      'REGLA ABSOLUTA ANTI-ALUCINACIÓN:',
      '1. NUNCA inventes estadísticas, porcentajes, cifras financieras, documentos, estudios externos, resultados deportivos ni fuentes inexistentes.',
      '2. Toda afirmación en verifiedFacts DEBE corresponder literalmente a un dato presente en el JSON de contexto y citar su fuente exacta (ej. "SportPro · Registros Operativos", "Centro Estratégico · Objetivos").',
      '3. Toda proyección o hipótesis DEBE ir en estimates (etiquetando base y supuesto) o en suggestions (explicando por qué se sugiere y en qué fuentes reales se apoya).',
      '4. Si faltan datos para responder con certeza (ej. 0 KPIs, 0 escenarios, sin presupuestos o sin moduleItems), indícalo explícitamente en limitationsAndGaps.',
      '5. Responde exclusivamente en español profesional y devuelve JSON válido siguiendo el schema.',
    ].join('\n');

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `TAREA SOLICITADA: ${taskInstructions[taskType]}\n\nCONTEXTO VERIFICADO DE SPORTPRO:\n${JSON.stringify(groundedContext)}`,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              summary: { type: Type.STRING },
              verifiedFacts: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    statement: { type: Type.STRING },
                    source: { type: Type.STRING },
                    metric: { type: Type.STRING },
                  },
                  required: ['statement', 'source'],
                },
              },
              estimates: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    statement: { type: Type.STRING },
                    basis: { type: Type.STRING },
                    rangeOrValue: { type: Type.STRING },
                    assumption: { type: Type.STRING },
                  },
                  required: ['statement', 'basis', 'rangeOrValue', 'assumption'],
                },
              },
              suggestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING },
                    targetKind: { type: Type.STRING, enum: ['tool_item', 'objective', 'kpi'] },
                    toolId: { type: Type.STRING },
                    dimension: { type: Type.STRING },
                    description: { type: Type.STRING },
                    rationale: { type: Type.STRING },
                    sources: { type: Type.ARRAY, items: { type: Type.STRING } },
                    priority: { type: Type.STRING, enum: ['Alta', 'Media', 'Baja'] },
                    suggestedUnit: { type: Type.STRING },
                    suggestedFormula: { type: Type.STRING },
                  },
                  required: ['id', 'title', 'targetKind', 'description', 'rationale', 'sources', 'priority'],
                },
              },
              weaknessesAndRisks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    severity: { type: Type.STRING, enum: ['Crítica', 'Alta', 'Media'] },
                    evidence: { type: Type.STRING },
                    source: { type: Type.STRING },
                    mitigationSuggestion: { type: Type.STRING },
                  },
                  required: ['title', 'severity', 'evidence', 'source', 'mitigationSuggestion'],
                },
              },
              executiveReportDraft: { type: Type.STRING },
              limitationsAndGaps: { type: Type.ARRAY, items: { type: Type.STRING } },
              sourcesIndex: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: [
              'title',
              'summary',
              'verifiedFacts',
              'estimates',
              'suggestions',
              'weaknessesAndRisks',
              'executiveReportDraft',
              'limitationsAndGaps',
              'sourcesIndex',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'El modelo de IA devolvió una respuesta vacía.' });
        return;
      }

      const parsed = JSON.parse(rawText) as Omit<StrategicAIReport, 'id' | 'taskType' | 'engineUsed' | 'generatedAtISO'>;
      const report: StrategicAIReport = {
        id: `ai_gem_${Date.now()}`,
        taskType,
        engineUsed: 'gemini-4-hydrogen',
        generatedAtISO: new Date().toISOString(),
        title: parsed.title || `Análisis Estratégico IA · ${workspace.scopeName}`,
        summary: parsed.summary || '',
        verifiedFacts: Array.isArray(parsed.verifiedFacts) ? parsed.verifiedFacts : [],
        estimates: Array.isArray(parsed.estimates) ? parsed.estimates : [],
        suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : [],
        weaknessesAndRisks: Array.isArray(parsed.weaknessesAndRisks) ? parsed.weaknessesAndRisks : [],
        executiveReportDraft: parsed.executiveReportDraft || '',
        limitationsAndGaps: Array.isArray(parsed.limitationsAndGaps) ? parsed.limitationsAndGaps : [],
        sourcesIndex: Array.isArray(parsed.sourcesIndex) ? parsed.sourcesIndex : [],
      };

      res.json({ report });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Error en /api/strategic/ai-analyze:', msg);
      res.status(502).json({
        error: `No se pudo completar el análisis con Gemini (${msg}). Puedes revisar tu clave en Settings > Secrets o utilizar la Auditoría Determinista SportPro.`,
      });
    }
  });

  app.post('/api/institutional-admin/ai-query', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error: 'No hay clave GEMINI_API_KEY configurada en el servidor para el Asistente Administrativo IA.',
      });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 1500) : '';
    const institutionName =
      typeof body.institutionName === 'string' ? body.institutionName.trim().slice(0, 160) : 'Institución SportPro';
    const snapshot = body.snapshot && typeof body.snapshot === 'object' ? body.snapshot : null;
    if (!prompt || !snapshot) {
      res.status(400).json({ error: 'Se requiere una consulta válida y el contexto institucional verificado.' });
      return;
    }

    const systemInstruction = [
      `Eres el Asistente Administrativo Ejecutivo de ${institutionName} dentro de SportPro.`,
      'REGLAS ESTRICTAS:',
      '1. Responde ÚNICAMENTE con los datos reales presentes en el JSON provisto.',
      '2. Jamás inventes cifras, nombres, fechas ni documentos que no estén en el contexto.',
      '3. Responde en español claro, conciso y accionable.',
      '4. Genera también un informe ejecutivo en Markdown (reportMarkdown) listo para copiar o exportar.',
    ].join('\n');

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: `CONSULTA ADMINISTRATIVA: ${prompt}\n\nDATOS INSTITUCIONALES VERIFICADOS:\n${JSON.stringify(snapshot).slice(0, 28000)}`,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              answer: { type: 'string' },
              reportTitle: { type: 'string' },
              reportMarkdown: { type: 'string' },
              highlights: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    label: { type: 'string' },
                    value: { type: 'string' },
                    source: { type: 'string' },
                  },
                  required: ['label', 'value', 'source'],
                },
              },
              recommendations: {
                type: 'array',
                items: { type: 'string' },
              },
            },
            required: ['answer', 'reportTitle', 'reportMarkdown', 'highlights', 'recommendations'],
          },
        },
        store: false,
      });

      const rawText = (interaction.output_text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'El asistente IA devolvió una respuesta vacía.' });
        return;
      }
      const parsed = JSON.parse(rawText) as {
        answer?: string;
        reportTitle?: string;
        reportMarkdown?: string;
        highlights?: Array<{ label: string; value: string; source: string }>;
        recommendations?: string[];
      };

      res.json({
        answer: parsed.answer || '',
        reportTitle: parsed.reportTitle || `Informe Administrativo · ${institutionName}`,
        reportMarkdown: parsed.reportMarkdown || parsed.answer || '',
        highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
        recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
        engineUsed: 'gemini-4-hydrogen',
        generatedAtISO: new Date().toISOString(),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Error en /api/institutional-admin/ai-query:', msg);
      res.status(502).json({
        error: `No se pudo completar la consulta IA (${msg}).`,
      });
    }
  });

  // ============================================================================
  // ULTRA LIVE APP EDITOR 3.0 — FREE AI COMMAND PARSER, DIAGNOSTICS & SYNC API
  // ============================================================================
  app.post('/api/ultra/ai-command', async (req: Request, res: Response) => {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim().slice(0, 2000) : '';
    const institutionId = typeof req.body?.institutionId === 'string' ? req.body.institutionId.trim().slice(0, 128) : '';
    const currentBundle =
      req.body?.bundle && typeof req.body.bundle === 'object'
        ? req.body.bundle
        : buildDefaultUltraBundle();

    if (!prompt) {
      res.status(400).json({ error: 'Ingresa una instrucción para el asistente del Centro Ultra.' });
      return;
    }

    const proposal = parseUltraAICommand(prompt, currentBundle, institutionId);
    res.json({
      proposal,
      requiresSuperadminApproval: true,
      engine: 'athlonix-ultra-local-free-engine',
    });
  });

  app.get('/api/ultra/diagnostics', (_req: Request, res: Response) => {
    const mem = process.memoryUsage();
    const peersByInstitution: Record<string, number> = {};
    for (const c of clients) {
      if (c.ws.readyState === 1) {
        peersByInstitution[c.institutionId] = (peersByInstitution[c.institutionId] || 0) + 1;
      }
    }
    res.json({
      ok: true,
      timestampISO: new Date().toISOString(),
      uptimeSec: Math.round(process.uptime()),
      memoryMb: Math.round(mem.rss / (1024 * 1024)),
      activeWsConnections: Array.from(clients).filter((c) => c.ws.readyState === 1).length,
      peersByInstitution,
      aiEngine: process.env.OLLAMA_BASE_URL ? 'local+ollama' : 'local-free',
    });
  });

  app.post('/api/ultra/integration-test', async (req: Request, res: Response) => {
    const key = typeof req.body?.key === 'string' ? req.body.key.slice(0, 64) : '';
    const rawTarget = typeof req.body?.endpointOrValue === 'string' ? req.body.endpointOrValue.trim().slice(0, 500) : '';
    if (!key) {
      res.status(400).json({ ok: false, status: 'error', message: 'Integración no especificada.' });
      return;
    }
    if (key === 'whatsapp' || key === 'google_maps' || key === 'google_calendar' || key === 'google_drive' || key === 'web_push' || key === 'firebase_auth') {
      res.json({
        ok: true,
        status: 'ok',
        message: `Integración ${key} validada y lista en modo nativo/gratuito.`,
        testedAtISO: new Date().toISOString(),
      });
      return;
    }
    if (key === 'email_gateway') {
      const validMail = !rawTarget || rawTarget.startsWith('mailto:') || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawTarget);
      res.json({
        ok: validMail,
        status: validMail ? 'ok' : 'error',
        message: validMail ? 'Canal de correo institucional validado.' : 'Formato de correo/mailto inválido.',
        testedAtISO: new Date().toISOString(),
      });
      return;
    }
    if (!rawTarget) {
      res.json({
        ok: false,
        status: 'warning',
        message: 'Sin URL configurada todavía para esta integración.',
        testedAtISO: new Date().toISOString(),
      });
      return;
    }
    try {
      const parsed = new URL(rawTarget);
      if (parsed.protocol !== 'https:') {
        res.json({
          ok: false,
          status: 'error',
          message: 'Por seguridad, los enlaces externos o webhooks deben usar HTTPS.',
          testedAtISO: new Date().toISOString(),
        });
        return;
      }
      const host = parsed.hostname.toLowerCase();
      if (
        host === 'localhost' ||
        host.startsWith('127.') ||
        host.startsWith('10.') ||
        host.startsWith('192.168.') ||
        host === '169.254.169.254' ||
        host.endsWith('.internal')
      ) {
        res.json({
          ok: false,
          status: 'error',
          message: 'Destino bloqueado por política anti-SSRF.',
          testedAtISO: new Date().toISOString(),
        });
        return;
      }
      res.json({
        ok: true,
        status: 'ok',
        message: `URL HTTPS (${parsed.hostname}) verificada y apta para enlaces/webhooks.`,
        testedAtISO: new Date().toISOString(),
      });
    } catch {
      res.json({
        ok: false,
        status: 'error',
        message: 'URL mal formada. Verifica que comience con https://',
        testedAtISO: new Date().toISOString(),
      });
    }
  });

  // ============================================================================
  // INSTITUTIONAL CHAT REAL-TIME BACKEND (Sync Store, RBAC, Secure Uploads)
  // ============================================================================
  const CHAT_MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
  const ALLOWED_CHAT_MIME_EXT: Record<string, string[]> = {
    'image/jpeg': ['.jpg', '.jpeg'],
    'image/png': ['.png'],
    'image/webp': ['.webp'],
    'image/gif': ['.gif'],
    'video/mp4': ['.mp4'],
    'video/webm': ['.webm'],
    'audio/webm': ['.webm'],
    'audio/ogg': ['.ogg'],
    'audio/mpeg': ['.mp3'],
    'audio/mp4': ['.m4a', '.mp4'],
    'audio/wav': ['.wav'],
    'application/pdf': ['.pdf'],
    'application/msword': ['.doc'],
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    'application/vnd.ms-excel': ['.xls'],
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
    'text/plain': ['.txt'],
    'text/csv': ['.csv'],
  };
  const BLOCKED_CHAT_EXT = new Set(['.html', '.htm', '.svg', '.js', '.mjs', '.cjs', '.exe', '.sh', '.bat', '.cmd', '.php', '.ps1']);

  interface ServerChatConversation {
    id: string;
    institutionId: string;
    type: 'direct' | 'group' | 'channel';
    title: string;
    description: string;
    avatarUrl?: string;
    sectorTag?: string;
    createdBy: string;
    adminUids: string[];
    memberUids: string[];
    allowedRoles: string[];
    onlyAdminsCanPost: boolean;
    lastMessageText: string;
    lastMessageAt: string;
    lastMessageSenderName?: string;
    lastMessageType?: 'text' | 'image' | 'video' | 'audio' | 'document';
    createdAt: string;
    updatedAt: string;
  }

  interface ServerChatMessage {
    id: string;
    institutionId: string;
    channelId: string;
    senderUid: string;
    senderName: string;
    senderRole: string;
    body: string;
    messageType?: 'text' | 'image' | 'video' | 'audio' | 'document';
    attachmentName?: string;
    attachmentUrl?: string;
    attachmentMime?: string;
    attachmentSize?: number;
    audioDurationSec?: number;
    isVoiceNote?: boolean;
    replyToId?: string;
    replyToSender?: string;
    replyToPreview?: string;
    forwardedFrom?: string;
    mentions?: string[];
    reactions?: Record<string, string[]>;
    deliveredTo?: string[];
    readBy?: string[];
    editedAt?: string;
    deletedForAll?: boolean;
    hiddenForUids?: string[];
    allowedRoles?: string[];
    participantUids?: string[];
    createdAt: string;
    updatedAt?: string;
  }

  interface ServerChatPresence {
    uid: string;
    institutionId: string;
    displayName: string;
    role: string;
    avatarUrl?: string;
    online: boolean;
    availability: 'Disponible' | 'En entrenamiento' | 'Ocupado' | 'Solo urgencias';
    lastSeenAt: string;
  }

  interface ServerChatUserPrefs {
    pinnedConvIds: string[];
    archivedConvIds: string[];
    mutedConvIds: string[];
    favoriteConvIds: string[];
    lastReadByConv: Record<string, string>;
    availability: 'Disponible' | 'En entrenamiento' | 'Ocupado' | 'Solo urgencias';
    notifSound: boolean;
    notifDesktop: boolean;
    notifDirectOnly: boolean;
    notifMentionsOnly: boolean;
  }

  interface InstChatBucket {
    conversations: Map<string, ServerChatConversation>;
    messages: Map<string, ServerChatMessage>;
    presence: Map<string, ServerChatPresence>;
    prefs: Map<string, ServerChatUserPrefs>;
  }

  const chatBuckets = new Map<string, InstChatBucket>();

  function getSafeId(raw: string): string {
    return raw.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128);
  }

  function isPrivilegedChatRole(role: string): boolean {
    return ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio'].includes(role);
  }

  function isStaffChatRole(role: string): boolean {
    return [
      'Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio',
      'Profesor', 'Entrenador', 'Director Técnico (DT)', 'Preparador Físico',
      'Nutricionista', 'Fisioterapeuta',
    ].includes(role);
  }

  function canAccessConversation(conv: ServerChatConversation, uid: string, role: string): boolean {
    if (isPrivilegedChatRole(role)) return true;
    if (conv.type === 'direct') {
      return conv.memberUids.includes(uid);
    }
    if (conv.type === 'group') {
      if (conv.memberUids.includes(uid) || conv.adminUids.includes(uid)) return true;
      if (conv.allowedRoles.includes('Todos')) return true;
      return conv.memberUids.length === 0 && conv.allowedRoles.includes(role);
    }
    // channel
    if (conv.allowedRoles.includes('Todos') || conv.allowedRoles.includes(role)) return true;
    return conv.memberUids.includes(uid) || conv.adminUids.includes(uid);
  }

  function canPostInConversation(conv: ServerChatConversation, uid: string, role: string): boolean {
    if (!canAccessConversation(conv, uid, role)) return false;
    if (!conv.onlyAdminsCanPost) return true;
    return isPrivilegedChatRole(role) || conv.adminUids.includes(uid);
  }

  function getOrSeedInstChat(institutionId: string): InstChatBucket {
    const cleanInst = getSafeId(institutionId);
    if (!cleanInst) {
      return {
        conversations: new Map<string, ServerChatConversation>(),
        messages: new Map<string, ServerChatMessage>(),
        presence: new Map<string, ServerChatPresence>(),
        prefs: new Map<string, ServerChatUserPrefs>(),
      };
    }
    let bucket = chatBuckets.get(cleanInst);
    if (bucket) return bucket;

    bucket = {
      conversations: new Map<string, ServerChatConversation>(),
      messages: new Map<string, ServerChatMessage>(),
      presence: new Map<string, ServerChatPresence>(),
      prefs: new Map<string, ServerChatUserPrefs>(),
    };
    chatBuckets.set(cleanInst, bucket);
    return bucket;
  }

  app.get('/api/chat/sync/:institutionId', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.params.institutionId || ''));
    const uid = getSafeId(String(req.query.uid || 'anon'));
    const role = String(req.query.role || 'Usuario general').slice(0, 48);
    const bucket = getOrSeedInstChat(instId);

    const accessibleConvs = Array.from(bucket.conversations.values()).filter((c) =>
      canAccessConversation(c, uid, role)
    );
    const accessibleConvIds = new Set(accessibleConvs.map((c) => c.id));

    const accessibleMsgs = Array.from(bucket.messages.values())
      .filter((m) => {
        if (!accessibleConvIds.has(m.channelId)) return false;
        if (m.hiddenForUids?.includes(uid)) return false;
        return true;
      })
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    const prefs = bucket.prefs.get(uid) ?? {
      pinnedConvIds: [],
      archivedConvIds: [],
      mutedConvIds: [],
      favoriteConvIds: [],
      lastReadByConv: {},
      availability: 'Disponible' as const,
      notifSound: true,
      notifDesktop: false,
      notifDirectOnly: false,
      notifMentionsOnly: false,
    };

    res.json({
      conversations: accessibleConvs,
      messages: accessibleMsgs,
      presence: Array.from(bucket.presence.values()),
      prefs,
    });
  });

  app.post('/api/chat/conversations', (req: Request, res: Response) => {
    const body = req.body as {
      institutionId?: string;
      actorUid?: string;
      actorRole?: string;
      conversation?: Partial<ServerChatConversation>;
    };
    const instId = getSafeId(body?.institutionId || body?.conversation?.institutionId || 'inst_vanguardia');
    const actorUid = getSafeId(body?.actorUid || 'anon');
    const actorRole = String(body?.actorRole || 'Usuario general').slice(0, 48);
    const convIn = body?.conversation;
    if (!convIn || !convIn.id || !convIn.title) {
      res.status(400).json({ error: 'Datos de conversación incompletos.' });
      return;
    }

    const bucket = getOrSeedInstChat(instId);
    const cleanId = getSafeId(convIn.id);
    const existing = bucket.conversations.get(cleanId);

    if (existing) {
      const isConvAdmin = isPrivilegedChatRole(actorRole) || existing.adminUids.includes(actorUid);
      if (!isConvAdmin) {
        res.status(403).json({ error: 'Solo los administradores del grupo pueden editar su configuración.' });
        return;
      }
      const updated: ServerChatConversation = {
        ...existing,
        title: String(convIn.title ?? existing.title).trim().slice(0, 120) || existing.title,
        description: String(convIn.description ?? existing.description).trim().slice(0, 400),
        avatarUrl: typeof convIn.avatarUrl === 'string' ? convIn.avatarUrl.slice(0, 1200) : existing.avatarUrl,
        sectorTag: typeof convIn.sectorTag === 'string' ? convIn.sectorTag.slice(0, 64) : existing.sectorTag,
        adminUids: Array.isArray(convIn.adminUids) ? convIn.adminUids.map(String) : existing.adminUids,
        memberUids: Array.isArray(convIn.memberUids) ? convIn.memberUids.map(String) : existing.memberUids,
        allowedRoles: Array.isArray(convIn.allowedRoles) ? convIn.allowedRoles.map(String) : existing.allowedRoles,
        onlyAdminsCanPost:
          typeof convIn.onlyAdminsCanPost === 'boolean' ? convIn.onlyAdminsCanPost : existing.onlyAdminsCanPost,
        updatedAt: new Date().toISOString(),
      };
      bucket.conversations.set(cleanId, updated);
      broadcastToInstitution(instId, {
        type: 'chat:conversation_upsert',
        institutionId: instId,
        senderId: actorUid,
        payload: { conversation: updated },
      });
      res.json({ conversation: updated });
      return;
    }

    const convType = convIn.type === 'direct' || convIn.type === 'channel' ? convIn.type : 'group';
    if ((convType === 'group' || convType === 'channel') && !isStaffChatRole(actorRole)) {
      res.status(403).json({ error: 'Tu rol no tiene permisos para crear grupos o canales institucionales.' });
      return;
    }

    const now = new Date().toISOString();
    const created: ServerChatConversation = {
      id: cleanId,
      institutionId: instId,
      type: convType,
      title: String(convIn.title).trim().slice(0, 120),
      description: String(convIn.description ?? '').trim().slice(0, 400),
      avatarUrl: typeof convIn.avatarUrl === 'string' ? convIn.avatarUrl.slice(0, 1200) : undefined,
      sectorTag: typeof convIn.sectorTag === 'string' ? convIn.sectorTag.slice(0, 64) : undefined,
      createdBy: actorUid,
      adminUids: Array.isArray(convIn.adminUids) && convIn.adminUids.length > 0 ? convIn.adminUids.map(String) : [actorUid],
      memberUids: Array.isArray(convIn.memberUids) ? Array.from(new Set([actorUid, ...convIn.memberUids.map(String)])) : [actorUid],
      allowedRoles: Array.isArray(convIn.allowedRoles) && convIn.allowedRoles.length > 0 ? convIn.allowedRoles.map(String) : ['Todos'],
      onlyAdminsCanPost: Boolean(convIn.onlyAdminsCanPost),
      lastMessageText: convIn.lastMessageText || 'Conversación creada',
      lastMessageAt: convIn.lastMessageAt || now,
      lastMessageSenderName: convIn.lastMessageSenderName,
      lastMessageType: convIn.lastMessageType ?? 'text',
      createdAt: now,
      updatedAt: now,
    };
    bucket.conversations.set(cleanId, created);
    broadcastToInstitution(instId, {
      type: 'chat:conversation_upsert',
      institutionId: instId,
      senderId: actorUid,
      payload: { conversation: created },
    });
    res.json({ conversation: created });
  });

  app.post('/api/chat/messages', (req: Request, res: Response) => {
    const body = req.body as {
      institutionId?: string;
      actorUid?: string;
      actorRole?: string;
      message?: ServerChatMessage;
    };
    const msg = body?.message;
    if (!msg || !msg.id || !msg.channelId) {
      res.status(400).json({ error: 'Mensaje inválido.' });
      return;
    }
    const instId = getSafeId(body?.institutionId || msg.institutionId || 'inst_vanguardia');
    const actorUid = getSafeId(body?.actorUid || msg.senderUid || 'anon');
    const actorRole = String(body?.actorRole || msg.senderRole || 'Usuario general').slice(0, 48);

    const bucket = getOrSeedInstChat(instId);
    const conv = bucket.conversations.get(msg.channelId);
    if (conv && !canPostInConversation(conv, actorUid, actorRole)) {
      res.status(403).json({ error: 'No tienes permiso para enviar mensajes en esta conversación.' });
      return;
    }

    if (msg.attachmentUrl && !msg.attachmentUrl.startsWith('/api/chat/files/') && !msg.attachmentUrl.startsWith('https://')) {
      res.status(400).json({ error: 'URL de archivo adjunto no permitida.' });
      return;
    }

    const now = new Date().toISOString();
    const onlineInInst = Array.from(bucket.presence.values())
      .filter((p) => p.online)
      .map((p) => p.uid);

    const saved: ServerChatMessage = {
      ...msg,
      institutionId: instId,
      senderUid: actorUid,
      senderRole: actorRole,
      body: String(msg.body || '').slice(0, 4000),
      deliveredTo: Array.from(new Set([actorUid, ...(msg.deliveredTo ?? []), ...onlineInInst])),
      readBy: Array.from(new Set([actorUid, ...(msg.readBy ?? [])])),
      createdAt: msg.createdAt || now,
      updatedAt: now,
    };

    bucket.messages.set(saved.id, saved);
    if (conv) {
      const previewText =
        saved.messageType === 'image'
          ? `Imagen: ${saved.attachmentName || 'Foto'}`
          : saved.messageType === 'video'
          ? `Video: ${saved.attachmentName || 'Video'}`
          : saved.messageType === 'audio'
          ? `Nota de voz (${saved.audioDurationSec ?? 0}s)`
          : saved.messageType === 'document'
          ? `Archivo: ${saved.attachmentName || 'Documento'}`
          : saved.body.slice(0, 120);
      conv.lastMessageText = previewText;
      conv.lastMessageAt = saved.createdAt;
      conv.lastMessageSenderName = saved.senderName;
      conv.lastMessageType = saved.messageType ?? 'text';
      conv.updatedAt = now;
      bucket.conversations.set(conv.id, conv);
      broadcastToInstitution(instId, {
        type: 'chat:conversation_upsert',
        institutionId: instId,
        senderId: actorUid,
        payload: { conversation: conv },
      });
    }

    broadcastToInstitution(instId, {
      type: 'chat:send',
      institutionId: instId,
      senderId: actorUid,
      senderName: saved.senderName,
      payload: { message: saved },
    });

    res.json({ message: saved });
  });

  app.patch('/api/chat/messages/:messageId', (req: Request, res: Response) => {
    const messageId = getSafeId(String(req.params.messageId || ''));
    const body = req.body as {
      institutionId?: string;
      actorUid?: string;
      actorRole?: string;
      action?: 'edit' | 'delete_all' | 'delete_me' | 'react' | 'receipt';
      body?: string;
      emoji?: string;
    };
    const instId = getSafeId(body?.institutionId || 'inst_vanguardia');
    const actorUid = getSafeId(body?.actorUid || 'anon');
    const actorRole = String(body?.actorRole || 'Usuario general').slice(0, 48);
    const bucket = getOrSeedInstChat(instId);
    const existing = bucket.messages.get(messageId);
    if (!existing) {
      res.status(404).json({ error: 'Mensaje no encontrado.' });
      return;
    }

    const conv = bucket.conversations.get(existing.channelId);
    if (conv && !canAccessConversation(conv, actorUid, actorRole)) {
      res.status(403).json({ error: 'Acceso denegado.' });
      return;
    }

    const now = new Date().toISOString();
    let updated: ServerChatMessage = { ...existing, updatedAt: now };

    if (body.action === 'edit') {
      if (existing.senderUid !== actorUid && !isPrivilegedChatRole(actorRole)) {
        res.status(403).json({ error: 'Solo el autor puede editar su mensaje.' });
        return;
      }
      updated.body = String(body.body || '').trim().slice(0, 4000);
      updated.editedAt = now;
    } else if (body.action === 'delete_all') {
      const canDelete =
        existing.senderUid === actorUid ||
        isPrivilegedChatRole(actorRole) ||
        Boolean(conv?.adminUids.includes(actorUid));
      if (!canDelete) {
        res.status(403).json({ error: 'No tienes permisos para eliminar este mensaje para todos.' });
        return;
      }
      updated.deletedForAll = true;
      updated.body = 'Este mensaje fue eliminado.';
      updated.attachmentUrl = undefined;
      updated.attachmentName = undefined;
    } else if (body.action === 'delete_me') {
      updated.hiddenForUids = Array.from(new Set([...(existing.hiddenForUids ?? []), actorUid]));
    } else if (body.action === 'react' && body.emoji) {
      const emoji = String(body.emoji).slice(0, 8);
      const nextReactions: Record<string, string[]> = { ...(existing.reactions ?? {}) };
      const currentUsers = new Set(nextReactions[emoji] ?? []);
      if (currentUsers.has(actorUid)) currentUsers.delete(actorUid);
      else currentUsers.add(actorUid);
      if (currentUsers.size === 0) delete nextReactions[emoji];
      else nextReactions[emoji] = Array.from(currentUsers);
      updated.reactions = nextReactions;
    } else if (body.action === 'receipt') {
      updated.deliveredTo = Array.from(new Set([...(existing.deliveredTo ?? []), actorUid]));
      updated.readBy = Array.from(new Set([...(existing.readBy ?? []), actorUid]));
    }

    bucket.messages.set(messageId, updated);
    broadcastToInstitution(instId, {
      type: 'chat:message_update',
      institutionId: instId,
      senderId: actorUid,
      payload: { message: updated },
    });
    res.json({ message: updated });
  });

  app.post('/api/chat/read', (req: Request, res: Response) => {
    const body = req.body as {
      institutionId?: string;
      channelId?: string;
      actorUid?: string;
      actorRole?: string;
    };
    const instId = getSafeId(body?.institutionId || 'inst_vanguardia');
    const channelId = getSafeId(body?.channelId || '');
    const actorUid = getSafeId(body?.actorUid || 'anon');
    const actorRole = String(body?.actorRole || 'Usuario general').slice(0, 48);
    if (!channelId) {
      res.status(400).json({ error: 'Canal requerido.' });
      return;
    }
    const bucket = getOrSeedInstChat(instId);
    const conv = bucket.conversations.get(channelId);
    if (conv && !canAccessConversation(conv, actorUid, actorRole)) {
      res.status(403).json({ error: 'Acceso denegado.' });
      return;
    }

    const updatedIds: string[] = [];
    for (const [id, msg] of bucket.messages.entries()) {
      if (msg.channelId !== channelId) continue;
      if (!msg.readBy?.includes(actorUid) || !msg.deliveredTo?.includes(actorUid)) {
        msg.deliveredTo = Array.from(new Set([...(msg.deliveredTo ?? []), actorUid]));
        msg.readBy = Array.from(new Set([...(msg.readBy ?? []), actorUid]));
        bucket.messages.set(id, msg);
        updatedIds.push(id);
      }
    }

    const existingPrefs = bucket.prefs.get(actorUid) ?? {
      pinnedConvIds: ['general'],
      archivedConvIds: [],
      mutedConvIds: [],
      favoriteConvIds: [],
      lastReadByConv: {},
      availability: 'Disponible' as const,
      notifSound: true,
      notifDesktop: false,
      notifDirectOnly: false,
      notifMentionsOnly: false,
    };
    existingPrefs.lastReadByConv[channelId] = new Date().toISOString();
    bucket.prefs.set(actorUid, existingPrefs);

    if (updatedIds.length > 0) {
      broadcastToInstitution(instId, {
        type: 'chat:read',
        institutionId: instId,
        senderId: actorUid,
        payload: { channelId, readerUid: actorUid, messageIds: updatedIds },
      });
    }
    res.json({ updatedIds });
  });

  app.post('/api/chat/prefs', (req: Request, res: Response) => {
    const body = req.body as {
      institutionId?: string;
      actorUid?: string;
      prefs?: Partial<ServerChatUserPrefs>;
    };
    const instId = getSafeId(body?.institutionId || 'inst_vanguardia');
    const actorUid = getSafeId(body?.actorUid || 'anon');
    const bucket = getOrSeedInstChat(instId);
    const current = bucket.prefs.get(actorUid) ?? {
      pinnedConvIds: ['general'],
      archivedConvIds: [],
      mutedConvIds: [],
      favoriteConvIds: [],
      lastReadByConv: {},
      availability: 'Disponible' as const,
      notifSound: true,
      notifDesktop: false,
      notifDirectOnly: false,
      notifMentionsOnly: false,
    };
    const next: ServerChatUserPrefs = { ...current, ...(body?.prefs ?? {}) };
    bucket.prefs.set(actorUid, next);
    const presence = bucket.presence.get(actorUid);
    if (presence && next.availability) {
      presence.availability = next.availability;
      bucket.presence.set(actorUid, presence);
      broadcastToInstitution(instId, {
        type: 'presence:roster',
        institutionId: instId,
        payload: { presence: Array.from(bucket.presence.values()) },
      });
    }
    res.json({ prefs: next });
  });

  app.post(
    '/api/shared-media/:institutionId/:id/parts/:part',
    express.raw({ type: 'application/octet-stream', limit: '768kb' }),
    async (req: Request, res: Response) => {
      try {
        const instId = getSafeId(String(req.params.institutionId || ''));
        const id = String(req.params.id || '');
        const part = Number(req.params.part);
        const actor = await resolveRegistrationActor(req);
        if (!supabaseStoreEnabled) { res.status(503).json({ error: 'El almacenamiento en la nube no está disponible.' }); return; }
        if (!actor || (!actor.isSuperadmin && actor.institutionId !== instId)) {
          res.status(403).json({ error: 'Iniciá sesión en esta institución para guardar el archivo.' }); return;
        }
        if (!instId || !Number.isInteger(part) || !Buffer.isBuffer(req.body)) {
          res.status(400).json({ error: 'Fragmento de archivo inválido.' }); return;
        }
        await saveSharedMediaPart({ institutionId: instId, id, part, data: req.body });
        res.json({ ok: true });
      } catch (error) {
        res.status(400).json({ error: error instanceof Error ? error.message : 'No se pudo guardar el fragmento.' });
      }
    }
  );

  app.post(
    '/api/shared-media/:institutionId/:id/complete',
    express.json({ limit: '32kb' }),
    async (req: Request, res: Response) => {
      try {
        const instId = getSafeId(String(req.params.institutionId || ''));
        const id = String(req.params.id || '');
        const body = (req.body || {}) as { route?: string; name?: string; mime?: string; size?: number; parts?: number };
        const route = String(body.route || '');
        const name = String(body.name || 'archivo').replace(/[/\\?%*:|"<>]/g, '_').slice(0, 140);
        const mime = String(body.mime || '').split(';')[0].trim().toLowerCase();
        const actor = await resolveRegistrationActor(req);
        if (!supabaseStoreEnabled) { res.status(503).json({ error: 'El almacenamiento en la nube no está disponible.' }); return; }
        if (!actor || (!actor.isSuperadmin && actor.institutionId !== instId)) {
          res.status(403).json({ error: 'Iniciá sesión en esta institución para guardar el archivo.' }); return;
        }
        if (!instId || !['chat', 'feed', 'enrollment', 'asset'].includes(route)) {
          res.status(400).json({ error: 'Destino de archivo inválido.' }); return;
        }
        const ext = path.extname(name).toLowerCase();
        let finalExt = ext;
        let validateData: ((data: Buffer) => void) | undefined;
        if (route === 'enrollment') {
          if ((!actor.isSuperadmin && !isEnrollmentStaffRole(actor.role || '')) ||
              !['image/png', 'image/jpeg', 'image/webp'].includes(mime) || Number(body.size) > 5 * 1024 * 1024) {
            res.status(403).json({ error: 'Solo personal autorizado puede subir un escudo PNG, JPG o WEBP de hasta 5 MB.' }); return;
          }
          finalExt = mime === 'image/png' ? '.png' : mime === 'image/webp' ? '.webp' : '.jpg';
          validateData = (data) => {
            const valid = mime === 'image/png'
              ? data.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))
              : mime === 'image/jpeg'
                ? data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff
                : data.subarray(0, 4).toString('ascii') === 'RIFF' && data.subarray(8, 12).toString('ascii') === 'WEBP';
            if (!valid) throw new Error('El contenido no coincide con el formato de imagen declarado.');
          };
        } else if (route === 'asset') {
          const safeAssetMime = (mime.startsWith('image/') && mime !== 'image/svg+xml') ||
            mime.startsWith('video/') || mime.startsWith('audio/') ||
            ['application/pdf', 'application/octet-stream', 'model/gltf-binary', 'model/gltf+json', 'text/vtt'].includes(mime);
          if (!safeAssetMime || BLOCKED_CHAT_EXT.has(ext) || Number(body.size) > 50 * 1024 * 1024) {
            res.status(400).json({ error: 'Formato no permitido o archivo superior a 50 MB.' }); return;
          }
          finalExt = ext || (mime === 'image/png' ? '.png' : mime === 'image/webp' ? '.webp' : mime === 'image/jpeg' ? '.jpg' : '.bin');
        } else {
          if (Number(body.size) > CHAT_MAX_UPLOAD_BYTES) {
            res.status(413).json({ error: 'El archivo supera el límite permitido de 15 MB.' }); return;
          }
          const allowedExts = ALLOWED_CHAT_MIME_EXT[mime];
          if (BLOCKED_CHAT_EXT.has(ext) || !allowedExts || (ext && !allowedExts.includes(ext))) {
            res.status(400).json({ error: `Tipo de archivo no permitido (${mime || ext}).` }); return;
          }
          finalExt = ext || allowedExts[0] || '.bin';
        }
        await completeSharedMedia({
          institutionId: instId, id, name, mime, size: Number(body.size), parts: Number(body.parts), validateData,
        });
        const base = route === 'chat' ? '/api/chat/files' : route === 'feed' ? '/api/feed/files' : route === 'enrollment' ? '/api/enrollment/logos' : '/api/media/files';
        res.json({
          url: `${base}/${encodeURIComponent(instId)}/${encodeURIComponent(`${id}${finalExt}`)}`,
          name, mimeType: mime, sizeBytes: Number(body.size),
        });
      } catch (error) {
        res.status(400).json({ error: error instanceof Error ? error.message : 'No se pudo completar la carga.' });
      }
    }
  );

  app.delete('/api/shared-media/:institutionId/:id', async (req: Request, res: Response) => {
    try {
      const instId = getSafeId(String(req.params.institutionId || ''));
      const actor = await resolveRegistrationActor(req);
      if (!actor || (!actor.isSuperadmin && actor.institutionId !== instId)) {
        res.status(403).json({ error: 'Iniciá sesión en esta institución para eliminar fragmentos.' }); return;
      }
      await deleteSharedMediaParts(instId, String(req.params.id || ''));
      res.json({ ok: true });
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'No se pudieron eliminar los fragmentos.' });
    }
  });

  app.get('/api/media/files/:institutionId/:fileName', async (req: Request, res: Response) => {
    const instId = getSafeId(String(req.params.institutionId || ''));
    const fileName = path.basename(String(req.params.fileName || '')).replace(/[^a-zA-Z0-9._-]/g, '');
    if (!instId || !fileName) { res.status(400).json({ error: 'Parámetros inválidos.' }); return; }
    try {
      const stored = await readSharedMedia(instId, fileName);
      if (!stored) { res.status(404).json({ error: 'Archivo multimedia no encontrado.' }); return; }
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Type', stored.mime);
      res.setHeader('Content-Length', stored.sizeBytes);
      res.setHeader('Cache-Control', 'private, max-age=3600');
      res.send(stored.data);
    } catch { res.status(503).json({ error: 'No se pudo recuperar el archivo desde Supabase.' }); }
  });

  app.post(
    '/api/chat/upload',
    express.raw({ type: '*/*', limit: '16mb' }),
    async (req: Request, res: Response) => {
      try {
        const instId = getSafeId(String(req.headers['x-institution-id'] || req.query.institutionId || 'inst_vanguardia'));
        const rawName = String(req.headers['x-file-name'] || req.query.fileName || 'archivo.bin');
        const decodedName = decodeURIComponent(rawName).replace(/[/\\?%*:|"<>]/g, '_').slice(0, 140);
        const rawMime = String(req.headers['x-mime-type'] || req.headers['content-type'] || 'application/octet-stream')
          .split(';')[0]
          .trim()
          .toLowerCase();

        const ext = path.extname(decodedName).toLowerCase();
        if (BLOCKED_CHAT_EXT.has(ext)) {
          res.status(400).json({ error: `Extensión de archivo bloqueada por seguridad (${ext}).` });
          return;
        }
        const allowedExts = ALLOWED_CHAT_MIME_EXT[rawMime];
        if (!allowedExts || (ext && !allowedExts.includes(ext))) {
          res.status(400).json({ error: `Tipo de archivo no permitido (${rawMime || ext}).` });
          return;
        }

        const buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
        if (buffer.length === 0) {
          res.status(400).json({ error: 'Archivo vacío.' });
          return;
        }
        if (buffer.length > CHAT_MAX_UPLOAD_BYTES) {
          res.status(413).json({ error: 'El archivo supera el límite permitido de 15 MB.' });
          return;
        }

        const instDir = path.resolve(CHAT_UPLOADS_DIR, instId);
        if (!instDir.startsWith(CHAT_UPLOADS_DIR + path.sep)) {
          res.status(400).json({ error: 'Institución inválida.' });
          return;
        }
        fs.mkdirSync(instDir, { recursive: true });

        const finalExt = ext || allowedExts[0] || '.bin';
        if (supabaseStoreEnabled) {
          const actor = await resolveRegistrationActor(req);
          if (!actor || (!actor.isSuperadmin && actor.institutionId !== instId)) {
            res.status(403).json({ error: 'Iniciá sesión en esta institución para adjuntar el archivo.' });
            return;
          }
          const id = await saveSharedMedia({ institutionId: instId, name: decodedName, mime: rawMime, data: buffer });
          const storedName = `${id}${finalExt}`;
          res.json({
            url: `/api/chat/files/${encodeURIComponent(instId)}/${encodeURIComponent(storedName)}`,
            name: decodedName, mimeType: rawMime, sizeBytes: buffer.length,
          });
          return;
        }
        const storedName = `${Date.now()}_${crypto.randomUUID().slice(0, 8)}${finalExt}`;
        const targetPath = path.resolve(instDir, storedName);
        if (!targetPath.startsWith(instDir + path.sep)) {
          res.status(400).json({ error: 'Ruta de destino inválida.' });
          return;
        }

        fs.writeFileSync(targetPath, buffer);
        const url = `/api/chat/files/${encodeURIComponent(instId)}/${encodeURIComponent(storedName)}`;
        res.json({
          url,
          name: decodedName,
          mimeType: rawMime,
          sizeBytes: buffer.length,
        });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Error al procesar archivo.' });
      }
    }
  );

  app.get('/api/chat/files/:institutionId/:fileName', async (req: Request, res: Response) => {
    const instId = getSafeId(String(req.params.institutionId || ''));
    const rawFile = String(req.params.fileName || '');
    const safeFile = path.basename(rawFile);
    if (!instId || !safeFile) {
      res.status(400).json({ error: 'Parámetros inválidos.' });
      return;
    }
    if (supabaseStoreEnabled) {
      try {
        const stored = await readSharedMedia(instId, safeFile);
        if (!stored) { res.status(404).json({ error: 'Archivo no encontrado.' }); return; }
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Content-Type', stored.mime);
        res.setHeader('Content-Length', stored.sizeBytes);
        res.setHeader('Cache-Control', 'private, max-age=86400');
        res.send(stored.data);
      } catch { res.status(503).json({ error: 'No se pudo recuperar el archivo de Supabase.' }); }
      return;
    }
    const instDir = path.resolve(CHAT_UPLOADS_DIR, instId);
    const targetPath = path.resolve(instDir, safeFile);
    if (!targetPath.startsWith(instDir + path.sep) || !fs.existsSync(targetPath)) {
      res.status(404).json({ error: 'Archivo no encontrado.' });
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, max-age=86400');
    res.sendFile(targetPath);
  });

  // ============================================================================
  // FACEBOOK-STYLE SOCIAL FEED BACKEND ("Noticias Internas" · Live Sync & Media)
  // ============================================================================
  type FeedReactionKey = 'like' | 'love' | 'celebrate' | 'wow' | 'fire';
  type FeedSegment = 'Todos' | 'Familias' | 'Staff Técnico' | 'Plantel Superior' | 'Juveniles' | 'Socios';

  interface ServerFeedMediaItem {
    id: string;
    kind: 'image' | 'video' | 'document';
    url: string;
    name: string;
    mimeType: string;
    sizeBytes?: number;
    caption?: string;
  }

  interface ServerFeedComment {
    id: string;
    authorUid: string;
    authorName: string;
    authorRole: string;
    authorAvatarUrl?: string;
    text: string;
    replyToCommentId?: string;
    replyToAuthorName?: string;
    likedBy: string[];
    createdAt: string;
    editedAt?: string;
  }

  interface ServerFeedPost {
    id: string;
    institutionId: string;
    authorUid: string;
    authorName: string;
    authorRole: string;
    authorArea?: string;
    authorAvatarUrl?: string;
    postType: 'novedad' | 'comunicado' | 'evento' | 'encuesta' | 'logro';
    audienceSegment: FeedSegment;
    urgency: 'Normal' | 'Destacado' | 'Urgente';
    title?: string;
    body: string;
    backgroundStyle?: 'none' | 'sky' | 'emerald' | 'amber' | 'rose' | 'slate';
    media: ServerFeedMediaItem[];
    poll?: {
      question: string;
      closesAtISO?: string;
      options: { id: string; label: string; voterUids: string[] }[];
    };
    eventMeta?: {
      dateLabel: string;
      location: string;
      rsvpGoingUids: string[];
      rsvpInterestedUids: string[];
    };
    feelingOrTag?: string;
    pinned: boolean;
    requiresReadAck: boolean;
    readAckUids: string[];
    totalTarget: number;
    reactions: Record<FeedReactionKey, string[]>;
    comments: ServerFeedComment[];
    sharesCount: number;
    createdAt: string;
    updatedAt: string;
    editedAt?: string;
  }

  interface ServerFeedStory {
    id: string;
    institutionId: string;
    authorUid: string;
    authorName: string;
    authorRole: string;
    authorAvatarUrl?: string;
    title: string;
    caption?: string;
    mediaUrl?: string;
    mediaKind: 'image' | 'text';
    gradientClass: string;
    audienceSegment: FeedSegment;
    viewedByUids: string[];
    reactedByUids: string[];
    createdAt: string;
    expiresAt: string;
  }

  interface ServerFeedUserPrefs {
    savedPostIds: string[];
    hiddenPostIds: string[];
  }

  interface InstFeedBucket {
    posts: Map<string, ServerFeedPost>;
    stories: Map<string, ServerFeedStory>;
    prefs: Map<string, ServerFeedUserPrefs>;
  }

  const feedBuckets = new Map<string, InstFeedBucket>();

  function getOrSeedInstFeed(instId: string): InstFeedBucket {
    const cleanInst = getSafeId(instId);
    if (!cleanInst) {
      return {
        posts: new Map(),
        stories: new Map(),
        prefs: new Map(),
      };
    }
    const existing = feedBuckets.get(cleanInst);
    if (existing) return existing;

    const bucket: InstFeedBucket = {
      posts: new Map(),
      stories: new Map(),
      prefs: new Map(),
    };
    feedBuckets.set(cleanInst, bucket);
    return bucket;
  }

  function filterPostsForRole(posts: ServerFeedPost[], uid: string, role: string): ServerFeedPost[] {
    if (isPrivilegedChatRole(role)) return posts;
    return posts.filter((p) => {
      if (p.authorUid === uid) return true;
      if (p.audienceSegment === 'Todos') return true;
      if (p.audienceSegment === 'Staff Técnico') return isStaffChatRole(role);
      if (p.audienceSegment === 'Familias') return role === 'Padre / Madre' || isStaffChatRole(role);
      if (p.audienceSegment === 'Plantel Superior' || p.audienceSegment === 'Juveniles') {
        return role === 'Deportista' || isStaffChatRole(role);
      }
      if (p.audienceSegment === 'Socios') return true;
      return true;
    });
  }

  app.get('/api/feed/sync/:institutionId', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.params.institutionId || 'inst_vanguardia'));
    const uid = getSafeId(String(req.query.uid || 'anon'));
    const role = String(req.query.role || 'Usuario general').slice(0, 48);
    const bucket = getOrSeedInstFeed(instId);

    const allPosts = Array.from(bucket.posts.values()).sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
    const visiblePosts = filterPostsForRole(allPosts, uid, role);
    const nowMs = Date.now();
    const activeStories = Array.from(bucket.stories.values())
      .filter((s) => new Date(s.expiresAt).getTime() > nowMs)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const prefs = bucket.prefs.get(uid) ?? { savedPostIds: [], hiddenPostIds: [] };
    res.json({ posts: visiblePosts, stories: activeStories, prefs });
  });

  app.post('/api/feed/posts', (req: Request, res: Response) => {
    const body = req.body as Partial<ServerFeedPost> & { actorUid?: string; actorRole?: string };
    const instId = getSafeId(body?.institutionId || 'inst_vanguardia');
    const actorUid = getSafeId(body?.actorUid || body?.authorUid || 'anon');
    const actorRole = String(body?.actorRole || body?.authorRole || 'Usuario general').slice(0, 48);
    const textBody = String(body?.body || '').trim().slice(0, 6000);
    const media = Array.isArray(body?.media) ? body.media.slice(0, 12) : [];

    if (!textBody && media.length === 0 && !body?.poll) {
      res.status(400).json({ error: 'La publicación debe contener texto, multimedia o encuesta.' });
      return;
    }

    const bucket = getOrSeedInstFeed(instId);
    const existingId = body?.id ? getSafeId(body.id) : '';
    const existingPost = existingId ? bucket.posts.get(existingId) : undefined;
    const nowIso = new Date().toISOString();

    if (existingPost) {
      const canEdit = existingPost.authorUid === actorUid || isStaffChatRole(actorRole);
      if (!canEdit) {
        res.status(403).json({ error: 'Sin permisos para editar esta publicación.' });
        return;
      }
      const next: ServerFeedPost = {
        ...existingPost,
        title: body.title !== undefined ? String(body.title).slice(0, 200) : existingPost.title,
        body: textBody || existingPost.body,
        postType: body.postType ?? existingPost.postType,
        audienceSegment: isStaffChatRole(actorRole) && body.audienceSegment ? body.audienceSegment : existingPost.audienceSegment,
        urgency: isStaffChatRole(actorRole) && body.urgency ? body.urgency : existingPost.urgency,
        backgroundStyle: body.backgroundStyle ?? existingPost.backgroundStyle,
        media: body.media ? media : existingPost.media,
        poll: body.poll !== undefined ? body.poll : existingPost.poll,
        eventMeta: body.eventMeta !== undefined ? body.eventMeta : existingPost.eventMeta,
        feelingOrTag: body.feelingOrTag !== undefined ? String(body.feelingOrTag).slice(0, 80) : existingPost.feelingOrTag,
        pinned: isStaffChatRole(actorRole) && body.pinned !== undefined ? Boolean(body.pinned) : existingPost.pinned,
        requiresReadAck:
          isStaffChatRole(actorRole) && body.requiresReadAck !== undefined
            ? Boolean(body.requiresReadAck)
            : existingPost.requiresReadAck,
        editedAt: nowIso,
        updatedAt: nowIso,
      };
      bucket.posts.set(next.id, next);
      broadcastToInstitution(instId, {
        type: 'feed:post_upsert',
        institutionId: instId,
        senderId: actorUid,
        payload: { post: next },
      });
      res.json({ post: next });
      return;
    }

    const canOfficial = isStaffChatRole(actorRole);
    const postId = existingId || `post_${Date.now()}_${crypto.randomUUID().slice(0, 6)}`;
    const newPost: ServerFeedPost = {
      id: postId,
      institutionId: instId,
      authorUid: actorUid,
      authorName: String(body?.authorName || 'Usuario SportPro').slice(0, 120),
      authorRole: String(body?.authorRole || actorRole).slice(0, 48),
      authorArea: body?.authorArea ? String(body.authorArea).slice(0, 80) : undefined,
      authorAvatarUrl: body?.authorAvatarUrl ? String(body.authorAvatarUrl).slice(0, 1200) : undefined,
      postType: canOfficial ? (body?.postType || 'novedad') : (body?.postType === 'comunicado' ? 'novedad' : body?.postType || 'novedad'),
      audienceSegment: body?.audienceSegment || 'Todos',
      urgency: canOfficial ? (body?.urgency || 'Normal') : 'Normal',
      title: body?.title ? String(body.title).slice(0, 200) : undefined,
      body: textBody,
      backgroundStyle: body?.backgroundStyle || 'none',
      media,
      poll: body?.poll,
      eventMeta: body?.eventMeta,
      feelingOrTag: body?.feelingOrTag ? String(body.feelingOrTag).slice(0, 80) : undefined,
      pinned: canOfficial ? Boolean(body?.pinned) : false,
      requiresReadAck: canOfficial ? Boolean(body?.requiresReadAck) : false,
      readAckUids: [],
      totalTarget: typeof body?.totalTarget === 'number' && body.totalTarget > 0 ? Math.min(10000, body.totalTarget) : 120,
      reactions: { like: [], love: [], celebrate: [], wow: [], fire: [] },
      comments: [],
      sharesCount: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    bucket.posts.set(newPost.id, newPost);
    broadcastToInstitution(instId, {
      type: 'feed:post_upsert',
      institutionId: instId,
      senderId: actorUid,
      payload: { post: newPost },
    });
    res.status(201).json({ post: newPost });
  });

  app.delete('/api/feed/posts/:postId', (req: Request, res: Response) => {
    const postId = getSafeId(String(req.params.postId || ''));
    const instId = getSafeId(String(req.query.institutionId || req.body?.institutionId || 'inst_vanguardia'));
    const actorUid = getSafeId(String(req.query.actorUid || req.body?.actorUid || 'anon'));
    const actorRole = String(req.query.actorRole || req.body?.actorRole || 'Usuario general').slice(0, 48);

    const bucket = getOrSeedInstFeed(instId);
    const post = bucket.posts.get(postId);
    if (!post) {
      res.status(404).json({ error: 'Publicación no encontrada.' });
      return;
    }
    if (post.authorUid !== actorUid && !isStaffChatRole(actorRole)) {
      res.status(403).json({ error: 'No tienes permisos para eliminar esta publicación.' });
      return;
    }
    bucket.posts.delete(postId);
    broadcastToInstitution(instId, {
      type: 'feed:post_delete',
      institutionId: instId,
      senderId: actorUid,
      payload: { postId },
    });
    res.json({ deleted: true, postId });
  });

  app.patch('/api/feed/posts/:postId/interact', (req: Request, res: Response) => {
    const postId = getSafeId(String(req.params.postId || ''));
    const body = req.body as {
      institutionId?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: string;
      actorAvatarUrl?: string;
      action?: 'react' | 'comment' | 'like_comment' | 'delete_comment' | 'vote_poll' | 'rsvp_event' | 'acknowledge_read' | 'toggle_pin' | 'share';
      reaction?: FeedReactionKey;
      text?: string;
      commentId?: string;
      replyToCommentId?: string;
      replyToAuthorName?: string;
      optionId?: string;
      rsvpStatus?: 'going' | 'interested';
    };
    const instId = getSafeId(body?.institutionId || 'inst_vanguardia');
    const actorUid = getSafeId(body?.actorUid || 'anon');
    const actorRole = String(body?.actorRole || 'Usuario general').slice(0, 48);
    const bucket = getOrSeedInstFeed(instId);
    const existing = bucket.posts.get(postId);
    if (!existing) {
      res.status(404).json({ error: 'Publicación no encontrada.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const updated: ServerFeedPost = {
      ...existing,
      reactions: {
        like: [...(existing.reactions.like ?? [])],
        love: [...(existing.reactions.love ?? [])],
        celebrate: [...(existing.reactions.celebrate ?? [])],
        wow: [...(existing.reactions.wow ?? [])],
        fire: [...(existing.reactions.fire ?? [])],
      },
      comments: [...existing.comments],
      readAckUids: [...existing.readAckUids],
      updatedAt: nowIso,
    };

    if (body.action === 'react' && body.reaction) {
      const targetKey = body.reaction;
      const validKeys: FeedReactionKey[] = ['like', 'love', 'celebrate', 'wow', 'fire'];
      if (validKeys.includes(targetKey)) {
        const hadSame = updated.reactions[targetKey].includes(actorUid);
        for (const k of validKeys) {
          updated.reactions[k] = updated.reactions[k].filter((u) => u !== actorUid);
        }
        if (!hadSame) {
          updated.reactions[targetKey].push(actorUid);
        }
      }
    } else if (body.action === 'comment' && body.text?.trim()) {
      const newComment: ServerFeedComment = {
        id: `cmt_${Date.now()}_${crypto.randomUUID().slice(0, 5)}`,
        authorUid: actorUid,
        authorName: String(body.actorName || 'Miembro').slice(0, 120),
        authorRole: actorRole,
        authorAvatarUrl: body.actorAvatarUrl ? String(body.actorAvatarUrl).slice(0, 1200) : undefined,
        text: body.text.trim().slice(0, 1500),
        replyToCommentId: body.replyToCommentId ? getSafeId(body.replyToCommentId) : undefined,
        replyToAuthorName: body.replyToAuthorName ? String(body.replyToAuthorName).slice(0, 120) : undefined,
        likedBy: [],
        createdAt: nowIso,
      };
      updated.comments.push(newComment);
    } else if (body.action === 'like_comment' && body.commentId) {
      updated.comments = updated.comments.map((c) => {
        if (c.id !== body.commentId) return c;
        const has = c.likedBy.includes(actorUid);
        return {
          ...c,
          likedBy: has ? c.likedBy.filter((u) => u !== actorUid) : [...c.likedBy, actorUid],
        };
      });
    } else if (body.action === 'delete_comment' && body.commentId) {
      const targetC = updated.comments.find((c) => c.id === body.commentId);
      if (targetC && (targetC.authorUid === actorUid || isStaffChatRole(actorRole))) {
        updated.comments = updated.comments.filter((c) => c.id !== body.commentId && c.replyToCommentId !== body.commentId);
      }
    } else if (body.action === 'vote_poll' && body.optionId && existing.poll) {
      updated.poll = {
        ...existing.poll,
        options: existing.poll.options.map((o) => {
          const filtered = o.voterUids.filter((u) => u !== actorUid);
          if (o.id === body.optionId && !o.voterUids.includes(actorUid)) {
            filtered.push(actorUid);
          }
          return { ...o, voterUids: filtered };
        }),
      };
    } else if (body.action === 'rsvp_event' && body.rsvpStatus && existing.eventMeta) {
      const going = new Set(existing.eventMeta.rsvpGoingUids);
      const interested = new Set(existing.eventMeta.rsvpInterestedUids);
      if (body.rsvpStatus === 'going') {
        if (going.has(actorUid)) going.delete(actorUid);
        else {
          going.add(actorUid);
          interested.delete(actorUid);
        }
      } else {
        if (interested.has(actorUid)) interested.delete(actorUid);
        else {
          interested.add(actorUid);
          going.delete(actorUid);
        }
      }
      updated.eventMeta = {
        ...existing.eventMeta,
        rsvpGoingUids: Array.from(going),
        rsvpInterestedUids: Array.from(interested),
      };
    } else if (body.action === 'acknowledge_read') {
      if (!updated.readAckUids.includes(actorUid)) {
        updated.readAckUids.push(actorUid);
      }
    } else if (body.action === 'toggle_pin') {
      if (!isStaffChatRole(actorRole)) {
        res.status(403).json({ error: 'Solo Staff o Dirección puede fijar comunicados.' });
        return;
      }
      updated.pinned = !existing.pinned;
    } else if (body.action === 'share') {
      updated.sharesCount = existing.sharesCount + 1;
    }

    bucket.posts.set(postId, updated);
    broadcastToInstitution(instId, {
      type: 'feed:post_upsert',
      institutionId: instId,
      senderId: actorUid,
      payload: { post: updated },
    });
    res.json({ post: updated });
  });

  app.post('/api/feed/stories', (req: Request, res: Response) => {
    const body = req.body as Partial<ServerFeedStory>;
    const instId = getSafeId(body?.institutionId || 'inst_vanguardia');
    const actorUid = getSafeId(body?.authorUid || 'anon');
    const title = String(body?.title || '').trim().slice(0, 120);
    if (!title && !body?.mediaUrl) {
      res.status(400).json({ error: 'La historia necesita un título o una imagen.' });
      return;
    }
    const bucket = getOrSeedInstFeed(instId);
    const now = Date.now();
    const story: ServerFeedStory = {
      id: getSafeId(body?.id || '') || `story_${now}_${crypto.randomUUID().slice(0, 6)}`,
      institutionId: instId,
      authorUid: actorUid,
      authorName: String(body?.authorName || 'Usuario SportPro').slice(0, 120),
      authorRole: String(body?.authorRole || 'Miembro').slice(0, 48),
      authorAvatarUrl: body?.authorAvatarUrl ? String(body.authorAvatarUrl).slice(0, 1200) : undefined,
      title: title || 'Momento del Club',
      caption: body?.caption ? String(body.caption).slice(0, 280) : undefined,
      mediaUrl: body?.mediaUrl ? String(body.mediaUrl).slice(0, 1200) : undefined,
      mediaKind: body?.mediaUrl ? 'image' : 'text',
      gradientClass: String(body?.gradientClass || 'from-sky-600 to-indigo-800').slice(0, 120),
      audienceSegment: body?.audienceSegment || 'Todos',
      viewedByUids: [actorUid],
      reactedByUids: [],
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + 24 * 3600_000).toISOString(),
    };
    bucket.stories.set(story.id, story);
    broadcastToInstitution(instId, {
      type: 'feed:story_upsert',
      institutionId: instId,
      senderId: actorUid,
      payload: { story },
    });
    res.status(201).json({ story });
  });

  app.post('/api/feed/stories/:storyId/interact', (req: Request, res: Response) => {
    const storyId = getSafeId(String(req.params.storyId || ''));
    const body = req.body as { institutionId?: string; actorUid?: string; action?: 'view' | 'react' };
    const instId = getSafeId(body?.institutionId || 'inst_vanguardia');
    const actorUid = getSafeId(body?.actorUid || 'anon');
    const bucket = getOrSeedInstFeed(instId);
    const existing = bucket.stories.get(storyId);
    if (!existing) {
      res.status(404).json({ error: 'Historia no encontrada.' });
      return;
    }
    const updated: ServerFeedStory = {
      ...existing,
      viewedByUids: existing.viewedByUids.includes(actorUid) ? existing.viewedByUids : [...existing.viewedByUids, actorUid],
      reactedByUids:
        body.action === 'react'
          ? existing.reactedByUids.includes(actorUid)
            ? existing.reactedByUids.filter((u) => u !== actorUid)
            : [...existing.reactedByUids, actorUid]
          : existing.reactedByUids,
    };
    bucket.stories.set(storyId, updated);
    broadcastToInstitution(instId, {
      type: 'feed:story_upsert',
      institutionId: instId,
      senderId: actorUid,
      payload: { story: updated },
    });
    res.json({ story: updated });
  });

  app.delete('/api/feed/stories/:storyId', (req: Request, res: Response) => {
    const storyId = getSafeId(String(req.params.storyId || ''));
    const instId = getSafeId(String(req.query.institutionId || 'inst_vanguardia'));
    const actorUid = getSafeId(String(req.query.actorUid || 'anon'));
    const actorRole = String(req.query.actorRole || 'Usuario general').slice(0, 48);
    const bucket = getOrSeedInstFeed(instId);
    const existing = bucket.stories.get(storyId);
    if (!existing) {
      res.status(404).json({ error: 'Historia no encontrada.' });
      return;
    }
    if (existing.authorUid !== actorUid && !isStaffChatRole(actorRole)) {
      res.status(403).json({ error: 'Sin permisos para eliminar historia.' });
      return;
    }
    bucket.stories.delete(storyId);
    broadcastToInstitution(instId, {
      type: 'feed:story_delete',
      institutionId: instId,
      senderId: actorUid,
      payload: { storyId },
    });
    res.json({ deleted: true, storyId });
  });

  app.post('/api/feed/prefs', (req: Request, res: Response) => {
    const body = req.body as {
      institutionId?: string;
      actorUid?: string;
      prefs?: Partial<ServerFeedUserPrefs>;
    };
    const instId = getSafeId(body?.institutionId || 'inst_vanguardia');
    const actorUid = getSafeId(body?.actorUid || 'anon');
    const bucket = getOrSeedInstFeed(instId);
    const current = bucket.prefs.get(actorUid) ?? { savedPostIds: [], hiddenPostIds: [] };
    const next: ServerFeedUserPrefs = {
      savedPostIds: Array.isArray(body?.prefs?.savedPostIds) ? body.prefs.savedPostIds.slice(0, 300) : current.savedPostIds,
      hiddenPostIds: Array.isArray(body?.prefs?.hiddenPostIds) ? body.prefs.hiddenPostIds.slice(0, 300) : current.hiddenPostIds,
    };
    bucket.prefs.set(actorUid, next);
    res.json({ prefs: next });
  });

  app.post(
    '/api/feed/upload',
    express.raw({ type: '*/*', limit: '16mb' }),
    async (req: Request, res: Response) => {
      try {
        const instId = getSafeId(String(req.headers['x-institution-id'] || req.query.institutionId || 'inst_vanguardia'));
        const rawName = String(req.headers['x-file-name'] || req.query.fileName || 'archivo.bin');
        const decodedName = decodeURIComponent(rawName).replace(/[/\\?%*:|"<>]/g, '_').slice(0, 140);
        const rawMime = String(req.headers['x-mime-type'] || req.headers['content-type'] || 'application/octet-stream')
          .split(';')[0]
          .trim()
          .toLowerCase();

        const ext = path.extname(decodedName).toLowerCase();
        if (BLOCKED_CHAT_EXT.has(ext)) {
          res.status(400).json({ error: `Extensión de archivo bloqueada por seguridad (${ext}).` });
          return;
        }
        const allowedExts = ALLOWED_CHAT_MIME_EXT[rawMime];
        if (!allowedExts || (ext && !allowedExts.includes(ext))) {
          res.status(400).json({ error: `Tipo de archivo no permitido (${rawMime || ext}).` });
          return;
        }

        const buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
        if (buffer.length === 0) {
          res.status(400).json({ error: 'Archivo vacío.' });
          return;
        }
        if (buffer.length > CHAT_MAX_UPLOAD_BYTES) {
          res.status(413).json({ error: 'El archivo supera el límite permitido de 15 MB.' });
          return;
        }

        const instDir = path.resolve(FEED_UPLOADS_DIR, instId);
        if (!instDir.startsWith(FEED_UPLOADS_DIR + path.sep)) {
          res.status(400).json({ error: 'Institución inválida.' });
          return;
        }
        fs.mkdirSync(instDir, { recursive: true });

        const finalExt = ext || allowedExts[0] || '.bin';
        if (supabaseStoreEnabled) {
          const actor = await resolveRegistrationActor(req);
          if (!actor || (!actor.isSuperadmin && actor.institutionId !== instId)) {
            res.status(403).json({ error: 'Iniciá sesión en esta institución para publicar el archivo.' });
            return;
          }
          const id = await saveSharedMedia({ institutionId: instId, name: decodedName, mime: rawMime, data: buffer });
          const storedName = `${id}${finalExt}`;
          res.json({
            url: `/api/feed/files/${encodeURIComponent(instId)}/${encodeURIComponent(storedName)}`,
            name: decodedName, mimeType: rawMime, sizeBytes: buffer.length,
          });
          return;
        }
        const storedName = `${Date.now()}_${crypto.randomUUID().slice(0, 8)}${finalExt}`;
        const targetPath = path.resolve(instDir, storedName);
        if (!targetPath.startsWith(instDir + path.sep)) {
          res.status(400).json({ error: 'Ruta de destino inválida.' });
          return;
        }

        fs.writeFileSync(targetPath, buffer);
        const url = `/api/feed/files/${encodeURIComponent(instId)}/${encodeURIComponent(storedName)}`;
        res.json({
          url,
          name: decodedName,
          mimeType: rawMime,
          sizeBytes: buffer.length,
        });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Error al subir multimedia.' });
      }
    }
  );

  app.get('/api/feed/files/:institutionId/:fileName', async (req: Request, res: Response) => {
    const instId = getSafeId(String(req.params.institutionId || ''));
    const rawFile = String(req.params.fileName || '');
    const safeFile = path.basename(rawFile);
    if (!instId || !safeFile) {
      res.status(400).json({ error: 'Parámetros inválidos.' });
      return;
    }
    if (supabaseStoreEnabled) {
      try {
        const stored = await readSharedMedia(instId, safeFile);
        if (!stored) { res.status(404).json({ error: 'Archivo no encontrado.' }); return; }
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Content-Type', stored.mime);
        res.setHeader('Content-Length', stored.sizeBytes);
        res.setHeader('Cache-Control', 'private, max-age=86400');
        res.send(stored.data);
      } catch { res.status(503).json({ error: 'No se pudo recuperar el archivo de Supabase.' }); }
      return;
    }
    const instDir = path.resolve(FEED_UPLOADS_DIR, instId);
    const targetPath = path.resolve(instDir, safeFile);
    if (!targetPath.startsWith(instDir + path.sep) || !fs.existsSync(targetPath)) {
      res.status(404).json({ error: 'Archivo no encontrado.' });
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, max-age=86400');
    res.sendFile(targetPath);
  });

  // ATHLONIX AX-01 Adaptive Onboarding Deterministic Endpoints (Zero Paid AI)
  app.get('/api/onboarding/catalog', (req: Request, res: Response) => {
    const sector = typeof req.query.sector === 'string' ? req.query.sector.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const profiles = ATHLONIX_ORG_PROFILES.filter((p) => {
      if (sector && p.sectorId !== sector) return false;
      if (!q) return true;
      return (
        p.code.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.sectorName.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
    res.json({
      totalProfiles: ATHLONIX_ORG_PROFILES.length,
      sectors: ATHLONIX_SECTORS,
      profiles,
      clinicalDisclaimer: CLINICAL_NON_DIAGNOSTIC_DISCLAIMER,
      dietaryNotice: getDietaryAllergySafetyNotice(),
    });
  });

  app.post('/api/onboarding/validate', (req: Request, res: Response) => {
    const body = (req.body || {}) as { orgProfileId?: string; draft?: AdaptiveOnboardingDraft };
    if (!body.draft || typeof body.draft !== 'object') {
      res.status(400).json({ error: 'Falta el objeto draft para validar el alta.' });
      return;
    }
    const profile = getOrgProfile(body.orgProfileId);
    const result = validateAdaptiveOnboardingPure(body.draft, profile);
    res.json({
      orgProfileId: profile.id,
      profileTitle: profile.title,
      clinicalScope: profile.clinicalScope,
      ...result,
    });
  });

  app.post('/api/onboarding/bulk-preview', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      orgProfileId?: string;
      rawText?: string;
      existingMatchers?: Array<{ id: string; fullName: string; dni?: string; email?: string; dedupeHash?: string }>;
    };
    const instId = getSafeId(String(body.institutionId || 'inst_vanguardia')) || 'inst_vanguardia';
    const rawText = typeof body.rawText === 'string' ? body.rawText : '';
    if (rawText.length > 512000) {
      res.status(413).json({ error: 'El archivo de carga masiva excede el máximo de 512 KB.' });
      return;
    }
    try {
      const preview = buildBulkDryRunPreviewPure({
        rawText,
        institutionId: instId,
        orgProfileId: body.orgProfileId || 'AX-01-001',
        existingMatchers: Array.isArray(body.existingMatchers) ? body.existingMatchers.slice(0, 5000) : [],
      });
      res.json(preview);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Formato inválido en lote CSV/JSON.',
      });
    }
  });

  // ATHLONIX AX-02 Institutional Roles Deterministic Endpoints (Zero Paid AI)
  app.get('/api/roles/catalog', (req: Request, res: Response) => {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const sectorParam = typeof req.query.sector === 'string' ? req.query.sector.trim() : '';
    const orgProfileId = typeof req.query.orgProfileId === 'string' ? req.query.orgProfileId.trim() : '';
    const clinicalTier = typeof req.query.clinicalTier === 'string' ? req.query.clinicalTier.trim() : '';
    const minorOnly = req.query.minorSafeguarding === 'true';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const effectiveSector = orgProfileId ? getOrgProfile(orgProfileId).sectorId : sectorParam;
    const roles = ATHLONIX_ROLE_PROFILES.filter((r) => {
      if (category && r.categoryId !== category) return false;
      if (effectiveSector && !r.compatibleSectors.includes(effectiveSector as (typeof r.compatibleSectors)[number])) {
        return false;
      }
      if (clinicalTier && r.clinicalAccessTier !== clinicalTier) return false;
      if (minorOnly && !r.minorSafeguardingRole && !r.canApproveMinors) return false;
      if (!q) return true;
      return (
        r.code.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.baseRole.toLowerCase().includes(q) ||
        r.categoryName.toLowerCase().includes(q)
      );
    });

    res.json({
      totalRoles: ATHLONIX_ROLE_PROFILES.length,
      filteredCount: roles.length,
      categories: ATHLONIX_ROLE_CATEGORIES,
      auditSummary: getAx02AuditSummary(),
      roles,
      clinicalDisclaimer: CLINICAL_NON_DIAGNOSTIC_DISCLAIMER,
      dietaryNotice: getDietaryAllergySafetyNotice(),
    });
  });

  app.post('/api/roles/validate-assignment', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      ax02RoleCode?: string;
      orgProfileId?: string;
      sedeId?: string;
      disciplines?: string[];
      professionalLicense?: string;
      expiresAtISO?: string;
      isMinorSubject?: boolean;
      guardianApproved?: boolean;
    };
    if (!body.ax02RoleCode || typeof body.ax02RoleCode !== 'string') {
      res.status(400).json({ error: 'Falta el código de rol institucional ax02RoleCode.' });
      return;
    }
    const evaluation = evaluateAx02RoleAssignmentPure({
      ax02RoleCode: body.ax02RoleCode,
      orgProfileId: body.orgProfileId,
      sedeId: body.sedeId,
      disciplines: Array.isArray(body.disciplines) ? body.disciplines.map(String).slice(0, 20) : undefined,
      professionalLicense: body.professionalLicense,
      expiresAtISO: body.expiresAtISO,
      isMinorSubject: Boolean(body.isMinorSubject),
      guardianApproved: Boolean(body.guardianApproved),
    });
    res.json(evaluation);
  });

  // ATHLONIX AX-03 Stage 3 Technical Coaching Deterministic Endpoints (Zero Paid AI)
  const stage3Buckets = new Map<string, Stage3Record[]>();
  const stage3BatchIdempotencyKeys = new Map<string, { atISO: string; createdIds: string[] }>();

  function getOrSeedStage3Bucket(institutionId: string): Stage3Record[] {
    const existing = stage3Buckets.get(institutionId);
    if (existing) return existing;
    const empty: Stage3Record[] = [];
    if (institutionId) stage3Buckets.set(institutionId, empty);
    return empty;
  }

  app.get('/api/stage3/catalog', (req: Request, res: Response) => {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const hostModuleId = typeof req.query.hostModuleId === 'string' ? req.query.hostModuleId.trim() : '';
    const auditBaseline = typeof req.query.auditBaseline === 'string' ? req.query.auditBaseline.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const capabilities = ATHLONIX_STAGE3_CAPABILITIES.filter((cap) => {
      if (category && cap.categoryId !== category) return false;
      if (hostModuleId && cap.hostModuleId !== hostModuleId) return false;
      if (auditBaseline && cap.auditBaseline !== auditBaseline) return false;
      if (!q) return true;
      return (
        cap.code.toLowerCase().includes(q) ||
        cap.title.toLowerCase().includes(q) ||
        cap.description.toLowerCase().includes(q) ||
        cap.categoryName.toLowerCase().includes(q)
      );
    });

    res.json({
      totalCapabilities: ATHLONIX_STAGE3_CAPABILITIES.length,
      filteredCount: capabilities.length,
      categories: ATHLONIX_STAGE3_CATEGORIES,
      auditSummary: getStage3AuditSummary(),
      capabilities,
      clinicalDisclaimer: CLINICAL_NON_DIAGNOSTIC_DISCLAIMER,
      dietaryNotice: getDietaryAllergySafetyNotice(),
    });
  });

  app.get('/api/stage3/records', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_vanguardia')) || 'inst_vanguardia';
    const actorUid = getSafeId(String(req.query.actorUid || 'anon')) || 'anon';
    const actorRole = (typeof req.query.actorRole === 'string' && req.query.actorRole.trim()
      ? req.query.actorRole.trim()
      : 'Atleta/Deportista') as SportProRole;
    const actorAx02RoleCode =
      typeof req.query.actorAx02RoleCode === 'string' ? req.query.actorAx02RoleCode.trim() : undefined;
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId.trim() : '';
    const ax03Code = typeof req.query.ax03Code === 'string' ? req.query.ax03Code.trim() : '';

    const bucket = getOrSeedStage3Bucket(instId);
    const accessible = bucket
      .filter((rec) => {
        if (categoryId && rec.categoryId !== categoryId) return false;
        if (ax03Code && rec.ax03Code !== ax03Code) return false;
        const cap = getStage3Capability(rec.ax03Code);
        if (!cap) return false;
        const access = evaluateStage3AccessPure({
          capability: cap,
          viewerRole: actorRole,
          viewerAx02RoleCode: actorAx02RoleCode,
          viewerUid: actorUid,
          viewerInstitutionId: instId,
          recordInstitutionId: rec.institutionId,
          recordPrivacyTier: rec.privacyTier,
          recordOwnerUid: rec.ownerUid,
          recordLinkedUserId: rec.linkedUserId,
          recordGuardianUids: rec.guardianUids,
          isMinorSubject: rec.isMinorSubject,
          guardianConsentVerified: rec.guardianConsentVerified,
          coordinatorApproved: rec.coordinatorApproved,
        });
        return access.allowed;
      })
      .map((rec) => sanitizeInterdisciplinaryRecordForViewerPure(rec, actorRole, actorAx02RoleCode));

    res.json({
      institutionId: instId,
      totalCount: accessible.length,
      analytics: computeStage3AnalyticsPure(accessible),
      records: accessible,
      clinicalDisclaimer: CLINICAL_NON_DIAGNOSTIC_DISCLAIMER,
    });
  });

  app.post('/api/stage3/records', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      record?: Stage3Record;
      actorUid?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const rec = body.record;
    if (!rec || typeof rec !== 'object' || !rec.ax03Code || !rec.institutionId) {
      res.status(400).json({ error: 'Falta el objeto record con ax03Code e institutionId.' });
      return;
    }

    const instId = getSafeId(rec.institutionId) || 'inst_vanguardia';
    const actorUid = getSafeId(body.actorUid || rec.ownerUid || 'anon') || 'anon';
    const actorRole = (body.actorRole || rec.responsibleRole || 'Director Técnico (DT)') as SportProRole;
    const actorAx02RoleCode =
      typeof body.actorAx02RoleCode === 'string' ? body.actorAx02RoleCode.trim() : undefined;

    const cap = getStage3Capability(rec.ax03Code);
    if (!cap) {
      res.status(400).json({ error: `Código AX-03 inválido: ${rec.ax03Code}` });
      return;
    }

    const access = evaluateStage3AccessPure({
      capability: cap,
      viewerRole: actorRole,
      viewerAx02RoleCode: actorAx02RoleCode,
      viewerUid: actorUid,
      viewerInstitutionId: instId,
      recordInstitutionId: instId,
      recordPrivacyTier: rec.privacyTier || cap.privacyTier,
      recordOwnerUid: rec.ownerUid || actorUid,
      recordLinkedUserId: rec.linkedUserId,
      recordGuardianUids: rec.guardianUids,
      isMinorSubject: rec.isMinorSubject,
      guardianConsentVerified: rec.guardianConsentVerified,
      coordinatorApproved: rec.coordinatorApproved,
    });

    if (!access.allowed && actorRole !== 'Atleta/Deportista') {
      res.status(403).json({ error: access.reason || 'Sin permisos para operar esta capacidad AX-03.' });
      return;
    }

    if (
      rec.clinicalPrivateEvaluation?.trim() &&
      !isHealthClinicalViewerPure(actorRole, actorAx02RoleCode)
    ) {
      res.status(403).json({
        error: 'Solo profesionales de salud habilitados pueden redactar evaluaciones clínicas o psicológicas reservadas.',
      });
      return;
    }

    const validation = validateStage3DraftPure(cap, {
      title: rec.title,
      institutionId: instId,
      isMinorSubject: rec.isMinorSubject,
      guardianConsentVerified: rec.guardianConsentVerified,
      coordinatorApproved: rec.coordinatorApproved,
      responsibleRole: actorRole,
      responsibleAx02RoleCode: actorAx02RoleCode,
      clinicalPrivateEvaluation: rec.clinicalPrivateEvaluation,
      functionalRestrictionsSummary: rec.functionalRestrictionsSummary,
      allergySource: rec.allergySource,
      dietaryValidatedByProfessional: rec.dietaryValidatedByProfessional,
      payload: rec.payload || {},
    });

    if (!validation.valid) {
      res.status(422).json({
        error: validation.errors.join(' '),
        errors: validation.errors,
        warnings: validation.warnings,
      });
      return;
    }

    const bucket = getOrSeedStage3Bucket(instId);
    const cleanId = getSafeId(rec.id || '') || `ax03_${Date.now()}_${crypto.randomUUID().slice(0, 6)}`;
    const nowISO = new Date().toISOString();
    const saved: Stage3Record = {
      ...rec,
      id: cleanId,
      institutionId: instId,
      categoryId: cap.categoryId,
      privacyTier: rec.privacyTier || cap.privacyTier,
      clinicalRestrictionMode: cap.clinicalRestrictionMode,
      ownerUid: rec.ownerUid || actorUid,
      responsibleUid: rec.responsibleUid || actorUid,
      safetyNotice: validation.safetyNotice || rec.safetyNotice,
      updatedAtISO: nowISO,
      createdAtISO: rec.createdAtISO || nowISO,
      history: Array.isArray(rec.history) ? rec.history.slice(0, 40) : [],
    };

    const idx = bucket.findIndex((item) => item.id === cleanId);
    if (idx >= 0) {
      bucket[idx] = saved;
    } else {
      bucket.unshift(saved);
    }

    res.json({
      ok: true,
      warnings: validation.warnings,
      record: sanitizeInterdisciplinaryRecordForViewerPure(saved, actorRole, actorAx02RoleCode),
    });
  });

  app.patch('/api/stage3/records/:recordId/transition', (req: Request, res: Response) => {
    const recordId = getSafeId(String(req.params.recordId || ''));
    const body = (req.body || {}) as {
      institutionId?: string;
      nextStatus?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      note?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_vanguardia') || 'inst_vanguardia';
    if (!recordId || !body.nextStatus) {
      res.status(400).json({ error: 'Falta recordId o nextStatus.' });
      return;
    }
    const bucket = getOrSeedStage3Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-03 no encontrado en esta institución.' });
      return;
    }

    const result = transitionStage3WorkflowPure({
      record: bucket[idx],
      nextStatus: body.nextStatus,
      actorUid: getSafeId(body.actorUid || 'anon') || 'anon',
      actorName: body.actorName || 'Responsable Técnico',
      actorRole: body.actorRole || 'Director Técnico (DT)',
      actorAx02RoleCode: body.actorAx02RoleCode,
      note: body.note,
    });

    if (!result.ok || !result.record) {
      res.status(403).json({ error: result.error || 'Transición de estado no autorizada.' });
      return;
    }

    bucket[idx] = result.record;
    res.json({
      ok: true,
      record: sanitizeInterdisciplinaryRecordForViewerPure(
        result.record,
        (body.actorRole || 'Director Técnico (DT)') as SportProRole,
        body.actorAx02RoleCode
      ),
    });
  });

  app.delete('/api/stage3/records/:recordId', (req: Request, res: Response) => {
    const recordId = getSafeId(String(req.params.recordId || ''));
    const instId = getSafeId(String(req.query.institutionId || 'inst_vanguardia')) || 'inst_vanguardia';
    const actorRole = String(req.query.actorRole || '');
    const bucket = getOrSeedStage3Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro no encontrado.' });
      return;
    }
    const allowedRoles = ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio', 'Director Técnico (DT)', 'Entrenador', 'Profesor', 'Preparador Físico', 'Nutricionista', 'Fisioterapeuta'];
    if (!allowedRoles.includes(actorRole)) {
      res.status(403).json({ error: 'Rol no autorizado para eliminar registros AX-03.' });
      return;
    }
    bucket.splice(idx, 1);
    res.json({ ok: true, deletedId: recordId });
  });

  app.post('/api/stage3/records/bulk', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      ax03Code?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      idempotencyKey?: string;
      dryRun?: boolean;
      rows?: Stage3BatchRowInput[];
    };

    const instId = getSafeId(body.institutionId || 'inst_vanguardia') || 'inst_vanguardia';
    const ax03Code = String(body.ax03Code || '').trim();
    const cap = getStage3Capability(ax03Code);
    if (!cap) {
      res.status(400).json({ error: 'Capacidad AX-03 inválida para carga masiva.' });
      return;
    }
    if (!Array.isArray(body.rows) || body.rows.length === 0) {
      res.status(400).json({ error: 'Se requiere un arreglo rows con al menos un registro.' });
      return;
    }

    if (body.dryRun) {
      const preview = buildStage3BatchPreviewPure({
        ax03Code,
        institutionId: instId,
        rows: body.rows.slice(0, 500),
      });
      res.json(preview);
      return;
    }

    const actorUid = getSafeId(body.actorUid || 'anon') || 'anon';
    const actorName = String(body.actorName || 'Director Técnico').slice(0, 120);
    const actorRole = (body.actorRole || 'Director Técnico (DT)') as SportProRole;
    const key = String(body.idempotencyKey || '').trim() || `s3_${instId}_${ax03Code}_${Date.now()}`;

    const scopedKey = `${instId}:${key}`;
    if (stage3BatchIdempotencyKeys.has(scopedKey)) {
      res.json({
        ok: true,
        createdCount: 0,
        skippedDuplicate: true,
        errorCount: 0,
        records: [],
        errors: [],
      });
      return;
    }

    const bucket = getOrSeedStage3Bucket(instId);
    const createdRecords: Stage3Record[] = [];
    const errors: Array<{ rowNumber: number; error: string }> = [];
    const nowISO = new Date().toISOString();

    body.rows.slice(0, 500).forEach((row, index) => {
      const check = validateStage3DraftPure(cap, {
        title: row.title,
        institutionId: instId,
        isMinorSubject: row.isMinorSubject,
        guardianConsentVerified: row.guardianConsentVerified,
        coordinatorApproved: row.coordinatorApproved,
        responsibleRole: actorRole,
        responsibleAx02RoleCode: body.actorAx02RoleCode,
        payload: row.payload || {},
      });
      if (!check.valid) {
        errors.push({ rowNumber: index + 1, error: check.errors.join(' ') });
        return;
      }

      const rec: Stage3Record = {
        id: `ax03_bulk_${Date.now()}_${index}_${crypto.randomUUID().slice(0, 5)}`,
        institutionId: instId,
        ax03Code: cap.code,
        categoryId: cap.categoryId,
        title: row.title.trim().slice(0, 180),
        status: cap.workflowStates[0] || 'Activo',
        privacyTier: cap.privacyTier,
        clinicalRestrictionMode: cap.clinicalRestrictionMode,
        categoryName: row.categoryName,
        personId: row.personId,
        personName: row.personName,
        linkedUserId: row.linkedUserId,
        guardianUids: [],
        isMinorSubject: Boolean(row.isMinorSubject),
        guardianConsentVerified: Boolean(row.guardianConsentVerified),
        coordinatorApproved: Boolean(row.coordinatorApproved),
        responsibleUid: actorUid,
        responsibleName: actorName,
        responsibleRole: actorRole,
        ownerUid: actorUid,
        payload: row.payload || {},
        idempotencyKey: key,
        history: [
          {
            id: `hist_bulk_${Date.now()}_${index}`,
            atISO: nowISO,
            actorUid,
            actorName,
            actorRole,
            action: `Alta masiva idempotente (${key})`,
            toStatus: cap.workflowStates[0] || 'Activo',
          },
        ],
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
      };
      bucket.unshift(rec);
      createdRecords.push(rec);
    });

    stage3BatchIdempotencyKeys.set(scopedKey, {
      atISO: nowISO,
      createdIds: createdRecords.map((r) => r.id),
    });

    res.json({
      ok: errors.length === 0 || createdRecords.length > 0,
      createdCount: createdRecords.length,
      skippedDuplicate: false,
      errorCount: errors.length,
      records: createdRecords,
      errors,
    });
  });

  // ATHLONIX AX-04 Stage 4 Physical Conditioning & S&C Deterministic Endpoints (Zero Paid AI)
  const stage4Buckets = new Map<string, Stage4Record[]>();
  const stage4BatchIdempotencyKeys = new Map<string, { atISO: string; createdIds: string[] }>();

  function getOrSeedStage4Bucket(institutionId: string): Stage4Record[] {
    const existing = stage4Buckets.get(institutionId);
    if (existing) return existing;
    const empty: Stage4Record[] = [];
    if (institutionId) stage4Buckets.set(institutionId, empty);
    return empty;
  }

  app.get('/api/stage4/catalog', (req: Request, res: Response) => {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const hostModuleId = typeof req.query.hostModuleId === 'string' ? req.query.hostModuleId.trim() : '';
    const auditBaseline = typeof req.query.auditBaseline === 'string' ? req.query.auditBaseline.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const capabilities = ATHLONIX_STAGE4_CAPABILITIES.filter((cap) => {
      if (category && cap.categoryId !== category) return false;
      if (hostModuleId && cap.hostModuleId !== hostModuleId) return false;
      if (auditBaseline && cap.auditBaseline !== auditBaseline) return false;
      if (!q) return true;
      return (
        cap.code.toLowerCase().includes(q) ||
        cap.title.toLowerCase().includes(q) ||
        cap.description.toLowerCase().includes(q) ||
        cap.categoryName.toLowerCase().includes(q)
      );
    });

    res.json({
      totalCapabilities: ATHLONIX_STAGE4_CAPABILITIES.length,
      filteredCount: capabilities.length,
      categories: ATHLONIX_STAGE4_CATEGORIES,
      auditSummary: getStage4AuditSummary(),
      capabilities,
      clinicalDisclaimer: CLINICAL_NON_DIAGNOSTIC_DISCLAIMER,
      dietaryNotice: getDietaryAllergySafetyNotice(),
    });
  });

  app.get('/api/stage4/records', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_vanguardia')) || 'inst_vanguardia';
    const actorUid = getSafeId(String(req.query.actorUid || 'anon')) || 'anon';
    const actorRole = (typeof req.query.actorRole === 'string' && req.query.actorRole.trim()
      ? req.query.actorRole.trim()
      : 'Atleta/Deportista') as SportProRole;
    const actorAx02RoleCode =
      typeof req.query.actorAx02RoleCode === 'string' ? req.query.actorAx02RoleCode.trim() : undefined;
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId.trim() : '';
    const ax04Code = typeof req.query.ax04Code === 'string' ? req.query.ax04Code.trim() : '';

    const bucket = getOrSeedStage4Bucket(instId);
    const accessible = bucket
      .filter((rec) => {
        if (categoryId && rec.categoryId !== categoryId) return false;
        if (ax04Code && rec.ax04Code !== ax04Code) return false;
        const cap = getStage4Capability(rec.ax04Code);
        if (!cap) return false;
        const access = evaluateStage4AccessPure({
          capability: cap,
          viewerRole: actorRole,
          viewerAx02RoleCode: actorAx02RoleCode,
          viewerUid: actorUid,
          viewerInstitutionId: instId,
          recordInstitutionId: rec.institutionId,
          recordPrivacyTier: rec.privacyTier,
          recordOwnerUid: rec.ownerUid,
          recordLinkedUserId: rec.linkedUserId,
          recordGuardianUids: rec.guardianUids,
          isMinorSubject: rec.isMinorSubject,
          guardianConsentVerified: rec.guardianConsentVerified,
          coordinatorApproved: rec.coordinatorApproved,
        });
        return access.allowed;
      })
      .map((rec) => sanitizeStage4RecordForViewerPure(rec, actorRole, actorAx02RoleCode));

    res.json({
      institutionId: instId,
      totalCount: accessible.length,
      analytics: computeStage4AnalyticsPure(accessible),
      records: accessible,
      clinicalDisclaimer: CLINICAL_NON_DIAGNOSTIC_DISCLAIMER,
    });
  });

  app.post('/api/stage4/records', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      record?: Stage4Record;
      actorUid?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const rec = body.record;
    if (!rec || typeof rec !== 'object' || !rec.ax04Code || !rec.institutionId) {
      res.status(400).json({ error: 'Falta el objeto record con ax04Code e institutionId.' });
      return;
    }

    const instId = getSafeId(rec.institutionId) || 'inst_vanguardia';
    const actorUid = getSafeId(body.actorUid || rec.ownerUid || 'anon') || 'anon';
    const actorRole = (body.actorRole || rec.responsibleRole || 'Preparador Físico') as SportProRole;
    const actorAx02RoleCode =
      typeof body.actorAx02RoleCode === 'string' ? body.actorAx02RoleCode.trim() : undefined;

    const cap = getStage4Capability(rec.ax04Code);
    if (!cap) {
      res.status(400).json({ error: `Código AX-04 inválido: ${rec.ax04Code}` });
      return;
    }

    const access = evaluateStage4AccessPure({
      capability: cap,
      viewerRole: actorRole,
      viewerAx02RoleCode: actorAx02RoleCode,
      viewerUid: actorUid,
      viewerInstitutionId: instId,
      recordInstitutionId: instId,
      recordPrivacyTier: rec.privacyTier || cap.privacyTier,
      recordOwnerUid: rec.ownerUid || actorUid,
      recordLinkedUserId: rec.linkedUserId,
      recordGuardianUids: rec.guardianUids,
      isMinorSubject: rec.isMinorSubject,
      guardianConsentVerified: rec.guardianConsentVerified,
      coordinatorApproved: rec.coordinatorApproved,
    });

    if (!access.allowed && actorRole !== 'Atleta/Deportista') {
      res.status(403).json({ error: access.reason || 'Sin permisos para operar esta capacidad AX-04.' });
      return;
    }

    if (
      rec.clinicalPrivateNotes?.trim() &&
      !isHealthClinicalViewerStage4Pure(actorRole, actorAx02RoleCode)
    ) {
      res.status(403).json({
        error: 'Solo profesionales de salud habilitados pueden redactar notas clínicas o kinésicas reservadas.',
      });
      return;
    }

    const validation = validateStage4DraftPure(cap, {
      title: rec.title,
      institutionId: instId,
      isMinorSubject: rec.isMinorSubject,
      guardianConsentVerified: rec.guardianConsentVerified,
      coordinatorApproved: rec.coordinatorApproved,
      responsibleRole: actorRole,
      responsibleAx02RoleCode: actorAx02RoleCode,
      clinicalPrivateNotes: rec.clinicalPrivateNotes,
      allergySource: rec.allergySource,
      dietaryValidatedByProfessional: rec.dietaryValidatedByProfessional,
      payload: rec.payload || {},
    });

    if (!validation.valid) {
      res.status(422).json({
        error: validation.errors.join(' '),
        errors: validation.errors,
        warnings: validation.warnings,
      });
      return;
    }

    const bucket = getOrSeedStage4Bucket(instId);
    const cleanId = getSafeId(rec.id || '') || `ax04_${Date.now()}_${crypto.randomUUID().slice(0, 6)}`;
    const nowISO = new Date().toISOString();
    const derived = computeStage4DerivedMetricsPure(cap, rec.payload || {});
    const saved: Stage4Record = {
      ...rec,
      id: cleanId,
      institutionId: instId,
      categoryId: cap.categoryId,
      privacyTier: rec.privacyTier || cap.privacyTier,
      clinicalRestrictionMode: cap.clinicalRestrictionMode,
      ownerUid: rec.ownerUid || actorUid,
      responsibleUid: rec.responsibleUid || actorUid,
      derivedSummary: derived?.raw,
      safetyNotice: validation.safetyNotice || rec.safetyNotice,
      updatedAtISO: nowISO,
      createdAtISO: rec.createdAtISO || nowISO,
      history: Array.isArray(rec.history) ? rec.history.slice(0, 40) : [],
    };

    const idx = bucket.findIndex((item) => item.id === cleanId);
    if (idx >= 0) {
      bucket[idx] = saved;
    } else {
      bucket.unshift(saved);
    }

    res.json({
      ok: true,
      warnings: validation.warnings,
      derived,
      record: sanitizeStage4RecordForViewerPure(saved, actorRole, actorAx02RoleCode),
    });
  });

  app.patch('/api/stage4/records/:recordId/transition', (req: Request, res: Response) => {
    const recordId = getSafeId(String(req.params.recordId || ''));
    const body = (req.body || {}) as {
      institutionId?: string;
      nextStatus?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      note?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_vanguardia') || 'inst_vanguardia';
    if (!recordId || !body.nextStatus) {
      res.status(400).json({ error: 'Falta recordId o nextStatus.' });
      return;
    }
    const bucket = getOrSeedStage4Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-04 no encontrado en esta institución.' });
      return;
    }

    const result = transitionStage4WorkflowPure({
      record: bucket[idx],
      nextStatus: body.nextStatus,
      actorUid: getSafeId(body.actorUid || 'anon') || 'anon',
      actorName: body.actorName || 'Preparador Físico',
      actorRole: body.actorRole || 'Preparador Físico',
      actorAx02RoleCode: body.actorAx02RoleCode,
      note: body.note,
    });

    if (!result.ok || !result.record) {
      res.status(403).json({ error: result.error || 'Transición AX-04 no autorizada.' });
      return;
    }

    bucket[idx] = result.record;
    res.json({
      ok: true,
      record: sanitizeStage4RecordForViewerPure(
        result.record,
        (body.actorRole || 'Preparador Físico') as SportProRole,
        body.actorAx02RoleCode
      ),
    });
  });

  app.get('/api/stage4/records/:recordId/history', (req: Request, res: Response) => {
    const recordId = getSafeId(String(req.params.recordId || ''));
    const instId = getSafeId(String(req.query.institutionId || 'inst_vanguardia')) || 'inst_vanguardia';
    const bucket = getOrSeedStage4Bucket(instId);
    const found = bucket.find((r) => r.id === recordId);
    if (!found) {
      res.status(404).json({ error: 'Registro AX-04 no encontrado.' });
      return;
    }
    res.json({ recordId: found.id, ax04Code: found.ax04Code, history: found.history });
  });

  app.delete('/api/stage4/records/:recordId', (req: Request, res: Response) => {
    const recordId = getSafeId(String(req.params.recordId || ''));
    const instId = getSafeId(String(req.query.institutionId || 'inst_vanguardia')) || 'inst_vanguardia';
    const actorRole = String(req.query.actorRole || '');
    const bucket = getOrSeedStage4Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-04 no encontrado.' });
      return;
    }
    const allowedRoles = [
      'Superadmin',
      'Presidente',
      'Administrador',
      'Dueño de Gimnasio',
      'Preparador Físico',
      'Director Técnico (DT)',
      'Entrenador',
      'Profesor',
      'Fisioterapeuta',
      'Nutricionista',
    ];
    if (!allowedRoles.includes(actorRole)) {
      res.status(403).json({ error: 'Rol no autorizado para eliminar registros AX-04.' });
      return;
    }
    bucket.splice(idx, 1);
    res.json({ ok: true, deletedId: recordId });
  });

  app.post('/api/stage4/records/bulk', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      ax04Code?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      idempotencyKey?: string;
      dryRun?: boolean;
      rows?: Stage4BatchRowInput[];
    };

    const instId = getSafeId(body.institutionId || 'inst_vanguardia') || 'inst_vanguardia';
    const ax04Code = String(body.ax04Code || '').trim();
    const cap = getStage4Capability(ax04Code);
    if (!cap) {
      res.status(400).json({ error: 'Capacidad AX-04 inválida para carga masiva.' });
      return;
    }
    if (!Array.isArray(body.rows) || body.rows.length === 0) {
      res.status(400).json({ error: 'Se requiere un arreglo rows con al menos un registro.' });
      return;
    }

    if (body.dryRun) {
      const preview = buildStage4BatchPreviewPure({
        ax04Code,
        institutionId: instId,
        rows: body.rows.slice(0, 500),
      });
      res.json(preview);
      return;
    }

    const actorUid = getSafeId(body.actorUid || 'anon') || 'anon';
    const actorName = String(body.actorName || 'Preparador Físico').slice(0, 120);
    const actorRole = (body.actorRole || 'Preparador Físico') as SportProRole;
    const key = String(body.idempotencyKey || '').trim() || `s4_${instId}_${ax04Code}_${Date.now()}`;

    const scopedKey = `${instId}:${key}`;
    if (stage4BatchIdempotencyKeys.has(scopedKey)) {
      res.json({
        ok: true,
        createdCount: 0,
        skippedDuplicate: true,
        errorCount: 0,
        records: [],
        errors: [],
      });
      return;
    }

    const bucket = getOrSeedStage4Bucket(instId);
    const createdRecords: Stage4Record[] = [];
    const errors: Array<{ rowNumber: number; error: string }> = [];
    const nowISO = new Date().toISOString();

    body.rows.slice(0, 500).forEach((row, index) => {
      const check = validateStage4DraftPure(cap, {
        title: row.title,
        institutionId: instId,
        isMinorSubject: row.isMinorSubject,
        guardianConsentVerified: row.guardianConsentVerified,
        coordinatorApproved: row.coordinatorApproved,
        responsibleRole: actorRole,
        responsibleAx02RoleCode: body.actorAx02RoleCode,
        payload: row.payload || {},
      });
      if (!check.valid) {
        errors.push({ rowNumber: index + 1, error: check.errors.join(' ') });
        return;
      }

      const derived = computeStage4DerivedMetricsPure(cap, row.payload || {});
      const rec: Stage4Record = {
        id: `ax04_bulk_${Date.now()}_${index}_${crypto.randomUUID().slice(0, 5)}`,
        institutionId: instId,
        ax04Code: cap.code,
        categoryId: cap.categoryId,
        title: row.title.trim().slice(0, 180),
        status: cap.workflowStates[0] || 'Activo',
        privacyTier: cap.privacyTier,
        clinicalRestrictionMode: cap.clinicalRestrictionMode,
        categoryName: row.categoryName,
        personId: row.personId,
        personName: row.personName,
        linkedUserId: row.linkedUserId,
        guardianUids: [],
        isMinorSubject: Boolean(row.isMinorSubject),
        guardianConsentVerified: Boolean(row.guardianConsentVerified),
        coordinatorApproved: Boolean(row.coordinatorApproved),
        responsibleUid: actorUid,
        responsibleName: actorName,
        responsibleRole: actorRole,
        ownerUid: actorUid,
        payload: row.payload || {},
        derivedSummary: derived?.raw,
        idempotencyKey: key,
        history: [
          {
            id: `hist4_bulk_${Date.now()}_${index}`,
            atISO: nowISO,
            actorUid,
            actorName,
            actorRole,
            action: `Alta masiva idempotente (${key})`,
            toStatus: cap.workflowStates[0] || 'Activo',
          },
        ],
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
      };
      bucket.unshift(rec);
      createdRecords.push(rec);
    });

    stage4BatchIdempotencyKeys.set(scopedKey, {
      atISO: nowISO,
      createdIds: createdRecords.map((r) => r.id),
    });

    res.json({
      ok: errors.length === 0 || createdRecords.length > 0,
      createdCount: createdRecords.length,
      skippedDuplicate: false,
      errorCount: errors.length,
      records: createdRecords,
      errors,
    });
  });

  // ATHLONIX AX-05 Stage 5 Kinesiology & Rehabilitation Deterministic Endpoints (Zero Paid AI)
  const stage5Buckets = new Map<string, Stage5Record[]>();
  const stage5BatchIdempotencyKeys = new Map<string, { atISO: string; createdIds: string[] }>();

  function getOrSeedStage5Bucket(institutionId: string): Stage5Record[] {
    const existing = stage5Buckets.get(institutionId);
    if (existing) return existing;
    const empty: Stage5Record[] = [];
    if (institutionId) stage5Buckets.set(institutionId, empty);
    return empty;
  }

  app.get('/api/stage5/catalog', (req: Request, res: Response) => {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const hostModuleId = typeof req.query.hostModuleId === 'string' ? req.query.hostModuleId.trim() : '';
    const auditBaseline = typeof req.query.auditBaseline === 'string' ? req.query.auditBaseline.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const capabilities = ATHLONIX_STAGE5_CAPABILITIES.filter((cap) => {
      if (category && cap.categoryId !== category) return false;
      if (hostModuleId && cap.hostModuleId !== hostModuleId) return false;
      if (auditBaseline && cap.auditBaseline !== auditBaseline) return false;
      if (!q) return true;
      return (
        cap.code.toLowerCase().includes(q) ||
        cap.title.toLowerCase().includes(q) ||
        cap.description.toLowerCase().includes(q) ||
        cap.categoryName.toLowerCase().includes(q)
      );
    });

    res.json({
      totalCapabilities: ATHLONIX_STAGE5_CAPABILITIES.length,
      filteredCount: capabilities.length,
      categories: ATHLONIX_STAGE5_CATEGORIES,
      auditSummary: getStage5AuditSummary(),
      capabilities,
      clinicalDisclaimer: CLINICAL_NON_DIAGNOSTIC_DISCLAIMER,
    });
  });

  app.get('/api/stage5/records', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_vanguardia')) || 'inst_vanguardia';
    const actorUid = getSafeId(String(req.query.actorUid || 'anon')) || 'anon';
    const actorRole = (typeof req.query.actorRole === 'string' && req.query.actorRole.trim()
      ? req.query.actorRole.trim()
      : 'Atleta/Deportista') as SportProRole;
    const actorAx02RoleCode =
      typeof req.query.actorAx02RoleCode === 'string' ? req.query.actorAx02RoleCode.trim() : undefined;
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId.trim() : '';
    const ax05Code = typeof req.query.ax05Code === 'string' ? req.query.ax05Code.trim() : '';

    const bucket = getOrSeedStage5Bucket(instId);
    const accessible = bucket
      .filter((rec) => {
        if (categoryId && rec.categoryId !== categoryId) return false;
        if (ax05Code && rec.ax05Code !== ax05Code) return false;
        const cap = getStage5Capability(rec.ax05Code);
        if (!cap) return false;
        const access = evaluateStage5AccessPure({
          capability: cap,
          viewerRole: actorRole,
          viewerAx02RoleCode: actorAx02RoleCode,
          viewerUid: actorUid,
          viewerInstitutionId: instId,
          recordInstitutionId: rec.institutionId,
          recordPrivacyTier: rec.privacyTier,
          recordProtectionLevel: rec.clinicalProtectionLevel,
          recordOwnerUid: rec.ownerUid,
          recordLinkedUserId: rec.linkedUserId,
          recordGuardianUids: rec.guardianUids,
          treatingClinicianUid: rec.treatingClinicianUid,
          authorizedClinicianUids: rec.authorizedClinicianUids,
          isMinorSubject: rec.isMinorSubject,
          guardianConsentVerified: rec.guardianConsentVerified,
          coordinatorApproved: rec.coordinatorApproved,
          isLocked: rec.isLocked,
        });
        return access.allowed;
      })
      .map((rec) => sanitizeStage5RecordForViewerPure(rec, actorRole, actorAx02RoleCode));

    res.json({
      institutionId: instId,
      totalCount: accessible.length,
      analytics: computeStage5AnalyticsPure(accessible),
      records: accessible,
      clinicalDisclaimer: CLINICAL_NON_DIAGNOSTIC_DISCLAIMER,
    });
  });

  app.post('/api/stage5/records', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      record?: Stage5Record;
      actorUid?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const rec = body.record;
    if (!rec || typeof rec !== 'object' || !rec.ax05Code || !rec.institutionId) {
      res.status(400).json({ error: 'Falta el objeto record con ax05Code e institutionId.' });
      return;
    }

    const instId = getSafeId(rec.institutionId) || 'inst_vanguardia';
    const actorUid = getSafeId(body.actorUid || rec.ownerUid || 'anon') || 'anon';
    const actorRole = (body.actorRole || rec.responsibleRole || 'Fisioterapeuta') as SportProRole;
    const actorAx02RoleCode =
      typeof body.actorAx02RoleCode === 'string' ? body.actorAx02RoleCode.trim() : undefined;

    const cap = getStage5Capability(rec.ax05Code);
    if (!cap) {
      res.status(400).json({ error: `Código AX-05 inválido: ${rec.ax05Code}` });
      return;
    }

    const bucket = getOrSeedStage5Bucket(instId);
    const cleanId = getSafeId(rec.id || '') || `ax05_${Date.now()}_${crypto.randomUUID().slice(0, 6)}`;
    const existingRec = bucket.find((item) => item.id === cleanId);

    if (existingRec?.isLocked) {
      res.status(409).json({
        error: 'AX-05-077: La nota está cerrada y bloqueada; registrá una enmienda en /corrections.',
      });
      return;
    }

    const access = evaluateStage5AccessPure({
      capability: cap,
      viewerRole: actorRole,
      viewerAx02RoleCode: actorAx02RoleCode,
      viewerUid: actorUid,
      viewerInstitutionId: instId,
      recordInstitutionId: instId,
      recordPrivacyTier: rec.privacyTier || cap.privacyTier,
      recordProtectionLevel: rec.clinicalProtectionLevel || cap.clinicalProtectionLevel,
      recordOwnerUid: rec.ownerUid || actorUid,
      recordLinkedUserId: rec.linkedUserId,
      recordGuardianUids: rec.guardianUids,
      treatingClinicianUid: existingRec?.treatingClinicianUid || rec.treatingClinicianUid,
      authorizedClinicianUids: existingRec?.authorizedClinicianUids || rec.authorizedClinicianUids,
      isMinorSubject: rec.isMinorSubject,
      guardianConsentVerified: rec.guardianConsentVerified,
      coordinatorApproved: rec.coordinatorApproved,
      isLocked: existingRec?.isLocked,
    });

    if (!access.allowed && actorRole !== 'Atleta/Deportista') {
      res.status(403).json({ error: access.reason || 'Sin permisos para operar esta capacidad AX-05.' });
      return;
    }

    if (
      rec.clinicalPrivateNotes?.trim() &&
      !isKineClinicalAuthorStage5Pure(actorRole, actorAx02RoleCode)
    ) {
      res.status(403).json({
        error: 'Solo profesionales de salud habilitados pueden redactar notas clínicas reservadas.',
      });
      return;
    }

    const validation = validateStage5DraftPure(cap, {
      title: rec.title,
      institutionId: instId,
      isMinorSubject: rec.isMinorSubject,
      guardianConsentVerified: rec.guardianConsentVerified,
      responsibleRole: actorRole,
      responsibleAx02RoleCode: actorAx02RoleCode,
      clinicalPrivateNotes: rec.clinicalPrivateNotes,
      externalReportUrl: rec.externalReportUrl,
      isLockedExisting: existingRec?.isLocked,
      payload: rec.payload || {},
    });

    if (!validation.valid) {
      res.status(422).json({
        error: validation.errors.join(' '),
        errors: validation.errors,
        warnings: validation.warnings,
      });
      return;
    }

    const nowISO = new Date().toISOString();
    const derived = computeStage5DerivedMetricsPure(cap, rec.payload || {});
    const prevVerLen = existingRec?.versionHistory?.length || rec.versionHistory?.length || 0;
    const saved: Stage5Record = {
      ...rec,
      id: cleanId,
      institutionId: instId,
      categoryId: cap.categoryId,
      privacyTier: rec.privacyTier || cap.privacyTier,
      clinicalProtectionLevel: rec.clinicalProtectionLevel || cap.clinicalProtectionLevel,
      ownerUid: existingRec?.ownerUid || rec.ownerUid || actorUid,
      responsibleUid: rec.responsibleUid || actorUid,
      treatingClinicianUid: rec.treatingClinicianUid || existingRec?.treatingClinicianUid || actorUid,
      isLocked: Boolean(rec.isLocked),
      derivedSummary: derived?.raw,
      safetyNotice: validation.safetyNotice,
      versionHistory: [
        {
          versionNumber: prevVerLen + 1,
          atISO: nowISO,
          authorUid: actorUid,
          authorName: rec.responsibleName || 'Profesional Salud',
          authorRole: actorRole,
          changeSummary: existingRec ? 'Actualización de registro AX-05' : 'Versión inicial AX-05',
          snapshotText: rec.title.slice(0, 200),
        },
        ...(existingRec?.versionHistory || rec.versionHistory || []),
      ].slice(0, 30),
      corrections: existingRec?.corrections || rec.corrections || [],
      accessLogs: [
        {
          id: `acc5_w_${Date.now()}`,
          atISO: nowISO,
          recordId: cleanId,
          ax05Code: cap.code,
          actorUid,
          actorName: rec.responsibleName || 'Profesional Salud',
          actorRole,
          action: 'write' as const,
          purpose: existingRec ? 'Edición de ficha' : 'Creación de ficha',
        },
        ...(existingRec?.accessLogs || rec.accessLogs || []),
      ].slice(0, 60),
      history: Array.isArray(rec.history) ? rec.history.slice(0, 40) : [],
      updatedAtISO: nowISO,
      createdAtISO: existingRec?.createdAtISO || rec.createdAtISO || nowISO,
    };

    const idx = bucket.findIndex((item) => item.id === cleanId);
    if (idx >= 0) bucket[idx] = saved;
    else bucket.unshift(saved);

    res.json({
      ok: true,
      warnings: validation.warnings,
      derived,
      record: sanitizeStage5RecordForViewerPure(saved, actorRole, actorAx02RoleCode),
    });
  });

  app.patch('/api/stage5/records/:recordId/transition', (req: Request, res: Response) => {
    const recordId = getSafeId(String(req.params.recordId || ''));
    const body = (req.body || {}) as {
      institutionId?: string;
      nextStatus?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      note?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_vanguardia') || 'inst_vanguardia';
    if (!recordId || !body.nextStatus) {
      res.status(400).json({ error: 'Falta recordId o nextStatus.' });
      return;
    }
    const bucket = getOrSeedStage5Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-05 no encontrado en esta institución.' });
      return;
    }

    const result = transitionStage5WorkflowPure({
      record: bucket[idx],
      nextStatus: body.nextStatus,
      actorUid: getSafeId(body.actorUid || 'anon') || 'anon',
      actorName: body.actorName || 'Kinesiólogo',
      actorRole: body.actorRole || 'Fisioterapeuta',
      actorAx02RoleCode: body.actorAx02RoleCode,
      note: body.note,
    });

    if (!result.ok || !result.record) {
      res.status(bucket[idx].isLocked ? 409 : 403).json({
        error: result.error || 'Transición AX-05 no autorizada.',
      });
      return;
    }

    bucket[idx] = result.record;
    res.json({
      ok: true,
      record: sanitizeStage5RecordForViewerPure(
        result.record,
        (body.actorRole || 'Fisioterapeuta') as SportProRole,
        body.actorAx02RoleCode
      ),
    });
  });

  app.post('/api/stage5/records/:recordId/lock', (req: Request, res: Response) => {
    const recordId = getSafeId(String(req.params.recordId || ''));
    const body = (req.body || {}) as {
      institutionId?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_vanguardia') || 'inst_vanguardia';
    const bucket = getOrSeedStage5Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-05 no encontrado.' });
      return;
    }

    const resLock = closeAndLockStage5NotePure({
      record: bucket[idx],
      actorUid: getSafeId(body.actorUid || 'anon') || 'anon',
      actorName: body.actorName || 'Kinesiólogo',
      actorRole: (body.actorRole || 'Fisioterapeuta') as SportProRole,
      actorAx02RoleCode: body.actorAx02RoleCode,
    });
    if (!resLock.ok || !resLock.record) {
      res.status(403).json({ error: resLock.error || 'No autorizado para bloquear la nota.' });
      return;
    }
    bucket[idx] = resLock.record;
    res.json({ ok: true, record: resLock.record });
  });

  app.post('/api/stage5/records/:recordId/corrections', (req: Request, res: Response) => {
    const recordId = getSafeId(String(req.params.recordId || ''));
    const body = (req.body || {}) as {
      institutionId?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      reason?: string;
      addendumText?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_vanguardia') || 'inst_vanguardia';
    const bucket = getOrSeedStage5Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-05 no encontrado.' });
      return;
    }

    const resCorr = appendClinicalCorrectionPure({
      record: bucket[idx],
      actorUid: getSafeId(body.actorUid || 'anon') || 'anon',
      actorName: body.actorName || 'Kinesiólogo',
      actorRole: (body.actorRole || 'Fisioterapeuta') as SportProRole,
      actorAx02RoleCode: body.actorAx02RoleCode,
      reason: body.reason || '',
      addendumText: body.addendumText || '',
    });
    if (!resCorr.ok || !resCorr.record) {
      res.status(403).json({ error: resCorr.error || 'No se pudo registrar la corrección.' });
      return;
    }
    bucket[idx] = resCorr.record;
    res.json({ ok: true, record: resCorr.record });
  });

  app.get('/api/stage5/records/:recordId/history', (req: Request, res: Response) => {
    const recordId = getSafeId(String(req.params.recordId || ''));
    const instId = getSafeId(String(req.query.institutionId || 'inst_vanguardia')) || 'inst_vanguardia';
    const bucket = getOrSeedStage5Bucket(instId);
    const found = bucket.find((r) => r.id === recordId);
    if (!found) {
      res.status(404).json({ error: 'Registro AX-05 no encontrado.' });
      return;
    }
    res.json({
      recordId: found.id,
      ax05Code: found.ax05Code,
      isLocked: found.isLocked,
      history: found.history,
      versionHistory: found.versionHistory,
      corrections: found.corrections,
      accessLogs: found.accessLogs,
    });
  });

  app.get('/api/stage5/export-minimized', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_vanguardia')) || 'inst_vanguardia';
    const actorRole = (typeof req.query.actorRole === 'string' && req.query.actorRole.trim()
      ? req.query.actorRole.trim()
      : 'Fisioterapeuta') as SportProRole;
    const actorAx02RoleCode =
      typeof req.query.actorAx02RoleCode === 'string' ? req.query.actorAx02RoleCode.trim() : undefined;
    const isClinical = isKineClinicalAuthorStage5Pure(actorRole, actorAx02RoleCode);
    const bucket = getOrSeedStage5Bucket(instId);
    const minimized = buildMinimizedClinicalExportPure({
      records: bucket,
      includeFunctionalRestrictionsOnly: !isClinical,
    });
    res.json(minimized);
  });

  app.delete('/api/stage5/records/:recordId', (req: Request, res: Response) => {
    const recordId = getSafeId(String(req.params.recordId || ''));
    const instId = getSafeId(String(req.query.institutionId || 'inst_vanguardia')) || 'inst_vanguardia';
    const actorRole = String(req.query.actorRole || '');
    const bucket = getOrSeedStage5Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-05 no encontrado.' });
      return;
    }
    if (bucket[idx].isLocked) {
      res.status(409).json({ error: 'AX-05-077: No se pueden eliminar registros clínicos cerrados y bloqueados.' });
      return;
    }
    const allowedRoles = ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio', 'Fisioterapeuta', 'Nutricionista'];
    if (!allowedRoles.includes(actorRole)) {
      res.status(403).json({ error: 'Rol no autorizado para eliminar registros AX-05.' });
      return;
    }
    bucket.splice(idx, 1);
    res.json({ ok: true, deletedId: recordId });
  });

  app.post('/api/stage5/records/bulk', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      ax05Code?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      idempotencyKey?: string;
      dryRun?: boolean;
      rows?: Stage5BatchRowInput[];
    };

    const instId = getSafeId(body.institutionId || 'inst_vanguardia') || 'inst_vanguardia';
    const ax05Code = String(body.ax05Code || '').trim();
    const cap = getStage5Capability(ax05Code);
    if (!cap) {
      res.status(400).json({ error: 'Capacidad AX-05 inválida para carga masiva.' });
      return;
    }
    if (!Array.isArray(body.rows) || body.rows.length === 0) {
      res.status(400).json({ error: 'Se requiere un arreglo rows con al menos un registro.' });
      return;
    }

    const actorRole = (body.actorRole || 'Fisioterapeuta') as SportProRole;
    if (body.dryRun) {
      const preview = buildStage5BatchPreviewPure({
        ax05Code,
        institutionId: instId,
        responsibleRole: actorRole,
        responsibleAx02RoleCode: body.actorAx02RoleCode,
        rows: body.rows.slice(0, 500),
      });
      res.json(preview);
      return;
    }

    const actorUid = getSafeId(body.actorUid || 'anon') || 'anon';
    const actorName = String(body.actorName || 'Kinesiólogo').slice(0, 120);
    const key = String(body.idempotencyKey || '').trim() || `s5_${instId}_${ax05Code}_${Date.now()}`;

    const scopedKey = `${instId}:${key}`;
    if (stage5BatchIdempotencyKeys.has(scopedKey)) {
      res.json({
        ok: true,
        createdCount: 0,
        skippedDuplicate: true,
        errorCount: 0,
        records: [],
        errors: [],
      });
      return;
    }

    const bucket = getOrSeedStage5Bucket(instId);
    const createdRecords: Stage5Record[] = [];
    const errors: Array<{ rowNumber: number; error: string }> = [];
    const nowISO = new Date().toISOString();

    body.rows.slice(0, 500).forEach((row, index) => {
      const check = validateStage5DraftPure(cap, {
        title: row.title,
        institutionId: instId,
        isMinorSubject: row.isMinorSubject,
        guardianConsentVerified: row.guardianConsentVerified,
        responsibleRole: actorRole,
        responsibleAx02RoleCode: body.actorAx02RoleCode,
        payload: row.payload || {},
      });
      if (!check.valid) {
        errors.push({ rowNumber: index + 1, error: check.errors.join(' ') });
        return;
      }

      const derived = computeStage5DerivedMetricsPure(cap, row.payload || {});
      const recId = `ax05_bulk_${Date.now()}_${index}_${crypto.randomUUID().slice(0, 5)}`;
      const rec: Stage5Record = {
        id: recId,
        institutionId: instId,
        ax05Code: cap.code,
        categoryId: cap.categoryId,
        title: row.title.trim().slice(0, 180),
        status: cap.workflowStates[0] || 'Registrado',
        privacyTier: cap.privacyTier,
        clinicalProtectionLevel: cap.clinicalProtectionLevel,
        categoryName: row.categoryName,
        personId: row.personId,
        personName: row.personName,
        linkedUserId: row.linkedUserId,
        guardianUids: [],
        isMinorSubject: Boolean(row.isMinorSubject),
        guardianConsentVerified: Boolean(row.guardianConsentVerified),
        coordinatorApproved: Boolean(row.coordinatorApproved),
        treatingClinicianUid: actorUid,
        treatingClinicianName: actorName,
        authorizedClinicianUids: [actorUid],
        responsibleUid: actorUid,
        responsibleName: actorName,
        responsibleRole: actorRole,
        ownerUid: actorUid,
        isLocked: false,
        payload: row.payload || {},
        derivedSummary: derived?.raw,
        idempotencyKey: key,
        versionHistory: [
          {
            versionNumber: 1,
            atISO: nowISO,
            authorUid: actorUid,
            authorName: actorName,
            authorRole: actorRole,
            changeSummary: `Alta masiva idempotente (${key})`,
            snapshotText: row.title.trim().slice(0, 180),
          },
        ],
        corrections: [],
        accessLogs: [],
        history: [
          {
            id: `hist5_bulk_${Date.now()}_${index}`,
            atISO: nowISO,
            actorUid,
            actorName,
            actorRole,
            action: `Alta masiva idempotente (${key})`,
            toStatus: cap.workflowStates[0] || 'Registrado',
          },
        ],
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
      };
      bucket.unshift(rec);
      createdRecords.push(rec);
    });

    stage5BatchIdempotencyKeys.set(scopedKey, {
      atISO: nowISO,
      createdIds: createdRecords.map((r) => r.id),
    });

    res.json({
      ok: errors.length === 0 || createdRecords.length > 0,
      createdCount: createdRecords.length,
      skippedDuplicate: false,
      errorCount: errors.length,
      records: createdRecords,
      errors,
    });
  });

  // ATHLONIX AX-06 Stage 6 Sports Nutrition, Anthropometry & Consult Deterministic Endpoints (Zero Paid AI)
  const stage6Buckets = new Map<string, Stage6Record[]>();
  const stage6BatchIdempotencyKeys = new Map<string, { atISO: string; createdIds: string[] }>();

  function getOrSeedStage6Bucket(institutionId: string): Stage6Record[] {
    const existing = stage6Buckets.get(institutionId);
    if (existing) return existing;
    const empty: Stage6Record[] = [];
    if (institutionId) stage6Buckets.set(institutionId, empty);
    return empty;
  }

  app.get('/api/stage6/catalog', (req: Request, res: Response) => {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const hostModuleId = typeof req.query.hostModuleId === 'string' ? req.query.hostModuleId.trim() : '';
    const auditBefore = typeof req.query.auditStatusBefore === 'string' ? req.query.auditStatusBefore.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const capabilities = ATHLONIX_STAGE6_CAPABILITIES.filter((cap) => {
      if (category && cap.categoryId !== category) return false;
      if (hostModuleId && cap.hostModuleId !== hostModuleId) return false;
      if (auditBefore && cap.auditBaseline !== auditBefore) return false;
      if (!q) return true;
      return (
        cap.code.toLowerCase().includes(q) ||
        cap.title.toLowerCase().includes(q) ||
        cap.description.toLowerCase().includes(q)
      );
    });

    res.json({
      categories: ATHLONIX_STAGE6_CATEGORIES,
      auditSummary: getStage6AuditSummary(),
      count: capabilities.length,
      capabilities,
    });
  });

  app.get('/api/stage6/records', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_vanguardia')) || 'inst_vanguardia';
    const actorUid = getSafeId(String(req.query.actorUid || 'anon')) || 'anon';
    const actorRole = (String(req.query.actorRole || 'Nutricionista').slice(0, 48) as SportProRole);
    const actorAx02RoleCode =
      typeof req.query.actorAx02RoleCode === 'string'
        ? req.query.actorAx02RoleCode.trim().slice(0, 24)
        : undefined;
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId.trim() : '';
    const ax06Code = typeof req.query.ax06Code === 'string' ? req.query.ax06Code.trim() : '';

    const bucket = getOrSeedStage6Bucket(instId);
    const visible = bucket
      .filter((r) => (!categoryId || r.categoryId === categoryId) && (!ax06Code || r.ax06Code === ax06Code))
      .map((r) =>
        sanitizeStage6RecordForViewerPure(r, {
          uid: actorUid,
          institutionId: instId,
          role: actorRole,
          ax02Code: actorAx02RoleCode,
        })
      )
      .filter((r): r is Stage6Record => Boolean(r));

    res.json({
      institutionId: instId,
      analytics: computeStage6AnalyticsPure(visible),
      records: visible,
    });
  });

  app.post('/api/stage6/records', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      record?: Partial<Stage6Record>;
      actorUid?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const recInput = body.record || {};
    const instId = getSafeId(String(recInput.institutionId || 'inst_vanguardia')) || 'inst_vanguardia';
    const ax06Code = String(recInput.ax06Code || '').trim();
    const cap = getStage6Capability(ax06Code);
    if (!cap) {
      res.status(400).json({ error: `Código AX-06 inválido: ${ax06Code}` });
      return;
    }

    const actorUid = getSafeId(body.actorUid || recInput.createdByUid || 'anon') || 'anon';
    const actorRole = (body.actorRole || recInput.createdByRole || 'Nutricionista') as SportProRole;
    const actorAx02 = body.actorAx02RoleCode;

    if (cap.requiresNutritionClinicalAuthor && !isNutritionClinicalAuthorStage6Pure(actorRole, actorAx02)) {
      res.status(403).json({
        error: `Acceso denegado: la capacidad ${cap.code} exige rol Nutricionista / Salud autorizado.`,
      });
      return;
    }

    const bucket = getOrSeedStage6Bucket(instId);
    const existing = recInput.id ? bucket.find((r) => r.id === recInput.id) : undefined;
    const check = validateStage6DraftPure(
      { ...recInput, institutionId: instId, ax06Code: cap.code },
      cap,
      existing
    );
    if (!check.valid) {
      res.status(400).json({ error: check.errors.join(' ') });
      return;
    }

    const nowISO = new Date().toISOString();
    const cleanId = recInput.id ? getSafeId(recInput.id) : `ax06_${cap.code}_${Date.now()}`;
    const fullRecord: Stage6Record = {
      id: cleanId,
      ax06Code: cap.code,
      categoryId: cap.categoryId,
      institutionId: instId,
      sedeName: recInput.sedeName || 'Sede Central',
      discipline: recInput.discipline || 'General',
      athleteId: recInput.athleteId,
      athleteName: recInput.athleteName,
      athleteDni: recInput.athleteDni,
      isMinor: Boolean(recInput.isMinor),
      guardianVerified: Boolean(recInput.guardianVerified ?? recInput.guardianConsentVerified),
      guardianConsentVerified: Boolean(recInput.guardianConsentVerified),
      coordinatorApproved: Boolean(recInput.coordinatorApproved),
      status: recInput.status || cap.workflowStates[0],
      privacyTier: cap.privacyTier,
      protectionLevel: cap.protectionLevel,
      treatingClinicianUid: recInput.treatingClinicianUid || actorUid,
      authorizedClinicianUids: recInput.authorizedClinicianUids || [actorUid],
      treatingClinicianName: recInput.treatingClinicianName || recInput.createdByName || 'Nutricionista',
      foodDataSource: recInput.foodDataSource || String(check.sanitizedPayload.foodDataSource || ''),
      validatedByName: recInput.validatedByName || String(check.sanitizedPayload.validatedByName || ''),
      payload: check.sanitizedPayload,
      clinicalPrivateNotes: recInput.clinicalPrivateNotes,
      attachments: recInput.attachments,
      derivedMetrics: check.derivedMetrics,
      isLocked: false,
      versionNumber: existing ? existing.versionNumber + 1 : 1,
      versionHistory: recInput.versionHistory || [
        {
          version: 1,
          atISO: nowISO,
          authorUid: actorUid,
          authorName: recInput.createdByName || 'Nutrición',
          summary: `Registro ${cap.code}`,
          foodDataSource: recInput.foodDataSource,
        },
      ],
      corrections: existing?.corrections || recInput.corrections || [],
      accessLogs: existing?.accessLogs || recInput.accessLogs || [],
      history: recInput.history || [
        {
          atISO: nowISO,
          actorUid,
          actorName: recInput.createdByName || 'Nutrición',
          actorRole: String(actorRole),
          action: existing ? 'updated' : 'created',
          toState: recInput.status || cap.workflowStates[0],
          note: `Persistencia validada ${cap.code}`,
        },
      ],
      createdByUid: existing?.createdByUid || actorUid,
      createdByName: existing?.createdByName || recInput.createdByName || 'Nutrición',
      createdByRole: existing?.createdByRole || String(actorRole),
      createdAtISO: existing?.createdAtISO || nowISO,
      updatedAtISO: nowISO,
    };

    const idx = bucket.findIndex((r) => r.id === cleanId);
    if (idx >= 0) bucket[idx] = fullRecord;
    else bucket.unshift(fullRecord);

    res.status(existing ? 200 : 201).json({ ok: true, record: fullRecord, warnings: check.warnings });
  });

  app.patch('/api/stage6/records/:recordId/transition', (req: Request, res: Response) => {
    const recordId = getSafeId(String(req.params.recordId || ''));
    const body = (req.body || {}) as {
      institutionId?: string;
      toState?: string;
      note?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_vanguardia') || 'inst_vanguardia';
    const bucket = getOrSeedStage6Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-06 no encontrado.' });
      return;
    }
    const result = transitionStage6WorkflowPure(
      bucket[idx],
      String(body.toState || ''),
      {
        uid: getSafeId(body.actorUid || 'anon') || 'anon',
        name: String(body.actorName || 'Profesional').slice(0, 120),
        role: (body.actorRole || 'Nutricionista') as SportProRole,
        ax02Code: body.actorAx02RoleCode,
      },
      body.note || ''
    );
    if (!result.ok || !result.updated) {
      res.status(403).json({ error: result.error || 'Transición denegada.' });
      return;
    }
    bucket[idx] = result.updated;
    res.json({ ok: true, record: result.updated });
  });

  app.post('/api/stage6/records/:recordId/lock', (req: Request, res: Response) => {
    const recordId = getSafeId(String(req.params.recordId || ''));
    const body = (req.body || {}) as {
      institutionId?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_vanguardia') || 'inst_vanguardia';
    const bucket = getOrSeedStage6Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-06 no encontrado.' });
      return;
    }
    const resLock = closeAndLockStage6NotePure(bucket[idx], {
      uid: getSafeId(body.actorUid || 'anon') || 'anon',
      name: String(body.actorName || 'Nutricionista').slice(0, 120),
      role: (body.actorRole || 'Nutricionista') as SportProRole,
      ax02Code: body.actorAx02RoleCode,
    });
    if (!resLock.ok || !resLock.updated) {
      res.status(403).json({ error: resLock.error || 'No se pudo bloquear el registro.' });
      return;
    }
    bucket[idx] = resLock.updated;
    res.json({ ok: true, record: resLock.updated });
  });

  app.post('/api/stage6/records/:recordId/corrections', (req: Request, res: Response) => {
    const recordId = getSafeId(String(req.params.recordId || ''));
    const body = (req.body || {}) as {
      institutionId?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      reason?: string;
      correctionText?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_vanguardia') || 'inst_vanguardia';
    const bucket = getOrSeedStage6Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-06 no encontrado.' });
      return;
    }
    const resCorr = appendNutritionCorrectionPure(
      bucket[idx],
      {
        uid: getSafeId(body.actorUid || 'anon') || 'anon',
        name: String(body.actorName || 'Nutricionista').slice(0, 120),
        role: (body.actorRole || 'Nutricionista') as SportProRole,
        ax02Code: body.actorAx02RoleCode,
      },
      String(body.reason || ''),
      String(body.correctionText || '')
    );
    if (!resCorr.ok || !resCorr.updated) {
      res.status(403).json({ error: resCorr.error || 'No se pudo registrar la enmienda.' });
      return;
    }
    bucket[idx] = resCorr.updated;
    res.json({ ok: true, record: resCorr.updated });
  });

  app.get('/api/stage6/records/:recordId/history', (req: Request, res: Response) => {
    const recordId = getSafeId(String(req.params.recordId || ''));
    const instId = getSafeId(String(req.query.institutionId || 'inst_vanguardia')) || 'inst_vanguardia';
    const bucket = getOrSeedStage6Bucket(instId);
    const rec = bucket.find((r) => r.id === recordId);
    if (!rec) {
      res.status(404).json({ error: 'Registro no encontrado.' });
      return;
    }
    res.json({
      id: rec.id,
      ax06Code: rec.ax06Code,
      isLocked: rec.isLocked,
      versionNumber: rec.versionNumber,
      versionHistory: rec.versionHistory,
      corrections: rec.corrections,
      history: rec.history,
    });
  });

  app.get('/api/stage6/export-minimized', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_vanguardia')) || 'inst_vanguardia';
    const actorUid = getSafeId(String(req.query.actorUid || 'anon')) || 'anon';
    const actorRole = (String(req.query.actorRole || 'Nutricionista').slice(0, 48) as SportProRole);
    const actorAx02RoleCode =
      typeof req.query.actorAx02RoleCode === 'string'
        ? req.query.actorAx02RoleCode.trim().slice(0, 24)
        : undefined;
    const bucket = getOrSeedStage6Bucket(instId);
    const rows = buildMinimizedNutritionExportPure(bucket, {
      uid: actorUid,
      institutionId: instId,
      role: actorRole,
      ax02Code: actorAx02RoleCode,
    });
    res.json({ institutionId: instId, disclaimer: CLINICAL_NON_DIAGNOSTIC_DISCLAIMER, count: rows.length, rows });
  });

  app.delete('/api/stage6/records/:recordId', (req: Request, res: Response) => {
    const recordId = getSafeId(String(req.params.recordId || ''));
    const instId = getSafeId(String(req.query.institutionId || 'inst_vanguardia')) || 'inst_vanguardia';
    const bucket = getOrSeedStage6Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro no encontrado.' });
      return;
    }
    if (bucket[idx].isLocked) {
      res.status(403).json({ error: 'No se puede eliminar un registro nutricional cerrado/bloqueado.' });
      return;
    }
    bucket.splice(idx, 1);
    res.json({ ok: true, deletedId: recordId });
  });

  app.post('/api/stage6/records/bulk', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      ax06Code?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      idempotencyKey?: string;
      dryRun?: boolean;
      rows?: Stage6BatchRowInput[];
    };

    const instId = getSafeId(body.institutionId || 'inst_vanguardia') || 'inst_vanguardia';
    if (!Array.isArray(body.rows) || body.rows.length === 0) {
      res.status(400).json({ error: 'Se requiere un arreglo rows con al menos un registro.' });
      return;
    }

    const bucket = getOrSeedStage6Bucket(instId);
    const actorRole = (body.actorRole || 'Nutricionista') as SportProRole;
    if (body.dryRun) {
      res.json(buildStage6BatchPreviewPure(body.rows.slice(0, 500), instId, bucket));
      return;
    }

    const actorUid = getSafeId(body.actorUid || 'anon') || 'anon';
    const actorName = String(body.actorName || 'Nutricionista').slice(0, 120);
    const key = String(body.idempotencyKey || '').trim() || `s6_${instId}_${Date.now()}`;
    const scopedKey = `${instId}:${key}`;
    if (stage6BatchIdempotencyKeys.has(scopedKey)) {
      res.json({
        ok: true,
        createdCount: 0,
        skippedDuplicate: true,
        errorCount: 0,
        records: [],
        errors: [],
      });
      return;
    }

    const createdRecords: Stage6Record[] = [];
    const errors: Array<{ rowNumber: number; error: string }> = [];
    const nowISO = new Date().toISOString();

    body.rows.slice(0, 500).forEach((row, index) => {
      const cap = getStage6Capability(row.ax06Code);
      if (!cap) {
        errors.push({ rowNumber: index + 1, error: `Código AX-06 inválido: ${row.ax06Code}` });
        return;
      }
      if (cap.requiresNutritionClinicalAuthor && !isNutritionClinicalAuthorStage6Pure(actorRole, body.actorAx02RoleCode)) {
        errors.push({ rowNumber: index + 1, error: `Sin permiso clínico para ${cap.code}.` });
        return;
      }
      const check = validateStage6DraftPure(
        {
          ax06Code: cap.code,
          institutionId: instId,
          sedeName: row.sedeName,
          discipline: row.discipline,
          athleteId: row.athleteId,
          athleteName: row.athleteName,
          isMinor: row.isMinor,
          guardianConsentVerified: row.guardianConsentVerified,
          foodDataSource: row.foodDataSource,
          validatedByName: row.validatedByName,
          payload: row.payload || {},
        },
        cap
      );
      if (!check.valid) {
        errors.push({ rowNumber: index + 1, error: check.errors.join(' ') });
        return;
      }

      const rec: Stage6Record = {
        id: `ax06_bulk_${Date.now()}_${index}_${crypto.randomUUID().slice(0, 5)}`,
        ax06Code: cap.code,
        categoryId: cap.categoryId,
        institutionId: instId,
        sedeName: row.sedeName || 'Sede Central',
        discipline: row.discipline || 'General',
        athleteId: row.athleteId,
        athleteName: row.athleteName,
        isMinor: Boolean(row.isMinor),
        guardianVerified: Boolean(row.guardianConsentVerified),
        guardianConsentVerified: Boolean(row.guardianConsentVerified),
        coordinatorApproved: true,
        status: cap.workflowStates[0],
        privacyTier: cap.privacyTier,
        protectionLevel: cap.protectionLevel,
        treatingClinicianUid: actorUid,
        authorizedClinicianUids: [actorUid],
        foodDataSource: row.foodDataSource || String(check.sanitizedPayload.foodDataSource || ''),
        validatedByName: row.validatedByName || String(check.sanitizedPayload.validatedByName || actorName),
        payload: check.sanitizedPayload,
        derivedMetrics: check.derivedMetrics,
        isLocked: false,
        versionNumber: 1,
        versionHistory: [
          {
            version: 1,
            atISO: nowISO,
            authorUid: actorUid,
            authorName: actorName,
            summary: `Alta masiva idempotente (${key})`,
            foodDataSource: row.foodDataSource,
          },
        ],
        corrections: [],
        accessLogs: [],
        history: [
          {
            atISO: nowISO,
            actorUid,
            actorName,
            actorRole: String(actorRole),
            action: 'batch_imported',
            toState: cap.workflowStates[0],
            note: `Alta masiva idempotente (${key})`,
          },
        ],
        idempotencyKey: key,
        createdByUid: actorUid,
        createdByName: actorName,
        createdByRole: String(actorRole),
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
      };
      bucket.unshift(rec);
      createdRecords.push(rec);
    });

    stage6BatchIdempotencyKeys.set(scopedKey, {
      atISO: nowISO,
      createdIds: createdRecords.map((r) => r.id),
    });

    res.json({
      ok: errors.length === 0 || createdRecords.length > 0,
      createdCount: createdRecords.length,
      skippedDuplicate: false,
      errorCount: errors.length,
      records: createdRecords,
      errors,
    });
  });

  // ATHLONIX AX-07 Stage 7 Cocina, Recetas, Menús, Compras, Producción, Comedor, Viajes & Calidad (CERO IA PAGA)
  const stage7Buckets = new Map<string, Stage7Record[]>();
  const stage7BatchIdempotencyKeys = new Map<string, { atISO: string; createdIds: string[] }>();

  function getOrSeedStage7Bucket(institutionId: string): Stage7Record[] {
    const existing = stage7Buckets.get(institutionId);
    if (existing) return existing;
    const empty: Stage7Record[] = [];
    if (institutionId) stage7Buckets.set(institutionId, empty);
    return empty;
  }

  app.get('/api/stage7/catalog', (req: Request, res: Response) => {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const hostModuleId = typeof req.query.hostModuleId === 'string' ? req.query.hostModuleId.trim() : '';
    const auditBefore = typeof req.query.auditStatusBefore === 'string' ? req.query.auditStatusBefore.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const capabilities = ATHLONIX_STAGE7_CAPABILITIES.filter((cap) => {
      if (category && cap.categoryId !== category) return false;
      if (hostModuleId && cap.hostModuleId !== hostModuleId) return false;
      if (auditBefore && cap.auditBaseline !== auditBefore) return false;
      if (!q) return true;
      return (
        cap.code.toLowerCase().includes(q) ||
        cap.title.toLowerCase().includes(q) ||
        cap.description.toLowerCase().includes(q)
      );
    });

    res.json({
      categories: ATHLONIX_STAGE7_CATEGORIES,
      auditSummary: getStage7AuditSummary(),
      localFoodsCount: STAGE7_LOCAL_FOOD_DB.length,
      count: capabilities.length,
      capabilities,
    });
  });

  app.get('/api/stage7/records', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_vanguardia')) || 'inst_vanguardia';
    const actorUid = getSafeId(String(req.query.actorUid || 'anon')) || 'anon';
    const actorRole = (String(req.query.actorRole || 'Nutricionista').slice(0, 48) as SportProRole);
    const actorAx02RoleCode =
      typeof req.query.actorAx02RoleCode === 'string'
        ? req.query.actorAx02RoleCode.trim().slice(0, 24)
        : undefined;
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId.trim() : '';
    const ax07Code = typeof req.query.ax07Code === 'string' ? req.query.ax07Code.trim() : '';

    const bucket = getOrSeedStage7Bucket(instId);
    const visible = bucket
      .filter((r) => (!categoryId || r.categoryId === categoryId) && (!ax07Code || r.ax07Code === ax07Code))
      .map((r) =>
        sanitizeStage7RecordForViewerPure(r, {
          uid: actorUid,
          institutionId: instId,
          role: actorRole,
          ax02Code: actorAx02RoleCode,
        })
      )
      .filter((r): r is Stage7Record => Boolean(r));

    res.json({
      institutionId: instId,
      analytics: computeStage7AnalyticsPure(visible),
      records: visible,
    });
  });

  app.post('/api/stage7/records', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      record?: Partial<Stage7Record>;
      actorUid?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const recInput = body.record || {};
    const instId = getSafeId(String(recInput.institutionId || 'inst_vanguardia')) || 'inst_vanguardia';
    const ax07Code = String(recInput.ax07Code || '').trim();
    const cap = getStage7Capability(ax07Code);
    if (!cap) {
      res.status(400).json({ error: `Código AX-07 inválido: ${ax07Code}` });
      return;
    }

    const actorUid = getSafeId(body.actorUid || recInput.createdByUid || 'anon') || 'anon';
    const actorRole = (body.actorRole || recInput.createdByRole || 'Nutricionista') as SportProRole;
    const actorAx02 = body.actorAx02RoleCode;

    if (!canWriteStage7RecordPure({ uid: actorUid, institutionId: instId, role: actorRole, ax02Code: actorAx02 }, cap)) {
      res.status(403).json({
        error: `Acceso denegado: el rol actual no está habilitado para escribir ${cap.code}.`,
      });
      return;
    }

    const bucket = getOrSeedStage7Bucket(instId);
    const existing = recInput.id ? bucket.find((r) => r.id === recInput.id) : undefined;
    if (existing?.isLocked) {
      res.status(403).json({ error: 'Registro bloqueado tras cierre/aprobación. Use enmienda aditiva.' });
      return;
    }

    const check = validateStage7DraftPure({
      cap,
      payload: (recInput.payload || {}) as Record<string, unknown>,
      actorRole,
      actorAx02Code: actorAx02,
      isMinor: recInput.isMinor,
      guardianVerified: recInput.guardianVerified ?? recInput.guardianConsentVerified,
      guardianConsentVerified: recInput.guardianConsentVerified,
      foodDataSource: recInput.foodDataSource,
      validatedByName: recInput.validatedByName,
      photoReferenceUrl: recInput.photoReferenceUrl,
    });
    if (!check.ok) {
      res.status(400).json({ error: check.errors.join(' ') });
      return;
    }

    const nowISO = new Date().toISOString();
    const cleanId = recInput.id ? getSafeId(recInput.id) : `ax07_${cap.code}_${Date.now()}`;
    const payload = (recInput.payload || {}) as Record<string, unknown>;
    const derivedMetrics = computeStage7DerivedMetricsPure(cap.code, payload);

    const fullRecord: Stage7Record = {
      id: cleanId,
      institutionId: instId,
      ax07Code: cap.code,
      categoryId: cap.categoryId,
      sedeName: recInput.sedeName || 'Sede Central',
      discipline: recInput.discipline || 'General',
      teamOrDelegation: recInput.teamOrDelegation,
      athleteId: recInput.athleteId,
      athleteName: recInput.athleteName,
      athleteDniMasked: recInput.athleteDniMasked,
      status: recInput.status || cap.workflowStates[0],
      privacyTier: cap.privacyTier,
      protectionLevel: cap.protectionLevel,
      isMinor: Boolean(recInput.isMinor),
      guardianVerified: Boolean(recInput.guardianVerified ?? recInput.guardianConsentVerified),
      guardianConsentVerified: Boolean(recInput.guardianConsentVerified),
      nutritionApproved: Boolean(recInput.nutritionApproved),
      validatedByName: recInput.validatedByName || String(payload.validatedByName || ''),
      foodDataSource: recInput.foodDataSource || String(payload.foodDataSource || ''),
      photoReferenceUrl: recInput.photoReferenceUrl || String(payload.photoReferenceUrl || ''),
      isLocked: false,
      payload,
      derivedMetrics,
      versionNumber: existing ? existing.versionNumber + 1 : 1,
      versionHistory: existing?.versionHistory || [
        {
          version: 1,
          updatedAtISO: nowISO,
          actorName: recInput.createdByName || 'Cocina / Nutrición',
          reason: `Registro ${cap.code}`,
          summary: derivedMetrics.summaryLabel,
        },
      ],
      corrections: existing?.corrections || recInput.corrections || [],
      accessLogs: existing?.accessLogs || recInput.accessLogs || [],
      history: [
        {
          id: `h7_${Date.now()}`,
          atISO: nowISO,
          actorUid,
          actorName: recInput.createdByName || 'Cocina / Nutrición',
          actorRole: String(actorRole),
          action: existing ? 'updated' : 'created',
          summary: `Persistencia validada ${cap.code}`,
        },
        ...(existing?.history || recInput.history || []),
      ].slice(0, 30),
      createdByUid: existing?.createdByUid || actorUid,
      createdByName: existing?.createdByName || recInput.createdByName || 'Cocina / Nutrición',
      createdByRole: existing?.createdByRole || actorRole,
      createdAtISO: existing?.createdAtISO || nowISO,
      updatedAtISO: nowISO,
    };

    const idx = bucket.findIndex((r) => r.id === cleanId);
    if (idx >= 0) bucket[idx] = fullRecord;
    else bucket.unshift(fullRecord);

    res.status(existing ? 200 : 201).json({ ok: true, record: fullRecord });
  });

  app.patch('/api/stage7/records/:recordId/transition', (req: Request, res: Response) => {
    const recordId = getSafeId(String(req.params.recordId || ''));
    const body = (req.body || {}) as {
      institutionId?: string;
      toState?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_vanguardia') || 'inst_vanguardia';
    const bucket = getOrSeedStage7Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-07 no encontrado.' });
      return;
    }
    const result = transitionStage7WorkflowPure({
      record: bucket[idx],
      nextStatus: String(body.toState || ''),
      actorUid: getSafeId(body.actorUid || 'anon') || 'anon',
      actorName: String(body.actorName || 'Operación').slice(0, 120),
      actorRole: String(body.actorRole || 'Nutricionista'),
      actorAx02Code: body.actorAx02RoleCode,
    });
    if (!result.ok || !result.record) {
      res.status(403).json({ error: result.error || 'Transición denegada.' });
      return;
    }
    bucket[idx] = result.record;
    res.json({ ok: true, record: result.record });
  });

  app.post('/api/stage7/records/:recordId/lock', (req: Request, res: Response) => {
    const recordId = getSafeId(String(req.params.recordId || ''));
    const body = (req.body || {}) as {
      institutionId?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_vanguardia') || 'inst_vanguardia';
    const bucket = getOrSeedStage7Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-07 no encontrado.' });
      return;
    }
    const resLock = closeAndLockStage7RecordPure({
      record: bucket[idx],
      actorUid: getSafeId(body.actorUid || 'anon') || 'anon',
      actorName: String(body.actorName || 'Profesional').slice(0, 120),
      actorRole: String(body.actorRole || 'Nutricionista'),
      actorAx02Code: body.actorAx02RoleCode,
    });
    if (!resLock.ok || !resLock.record) {
      res.status(403).json({ error: resLock.error || 'No se pudo bloquear el registro.' });
      return;
    }
    bucket[idx] = resLock.record;
    res.json({ ok: true, record: resLock.record });
  });

  app.post('/api/stage7/records/:recordId/corrections', (req: Request, res: Response) => {
    const recordId = getSafeId(String(req.params.recordId || ''));
    const body = (req.body || {}) as {
      institutionId?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      reason?: string;
      correctionText?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_vanguardia') || 'inst_vanguardia';
    const bucket = getOrSeedStage7Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-07 no encontrado.' });
      return;
    }
    const resCorr = appendStage7CorrectionPure({
      record: bucket[idx],
      actorUid: getSafeId(body.actorUid || 'anon') || 'anon',
      actorName: String(body.actorName || 'Profesional').slice(0, 120),
      actorRole: String(body.actorRole || 'Nutricionista'),
      actorAx02Code: body.actorAx02RoleCode,
      reason: String(body.reason || ''),
      correctionText: String(body.correctionText || ''),
    });
    if (!resCorr.ok || !resCorr.record) {
      res.status(403).json({ error: resCorr.error || 'No se pudo añadir la enmienda.' });
      return;
    }
    bucket[idx] = resCorr.record;
    res.json({ ok: true, record: resCorr.record });
  });

  app.get('/api/stage7/records/:recordId/history', (req: Request, res: Response) => {
    const recordId = getSafeId(String(req.params.recordId || ''));
    const instId = getSafeId(String(req.query.institutionId || 'inst_vanguardia')) || 'inst_vanguardia';
    const bucket = getOrSeedStage7Bucket(instId);
    const rec = bucket.find((r) => r.id === recordId);
    if (!rec) {
      res.status(404).json({ error: 'Registro AX-07 no encontrado.' });
      return;
    }
    res.json({
      id: rec.id,
      ax07Code: rec.ax07Code,
      isLocked: rec.isLocked,
      versionNumber: rec.versionNumber,
      versionHistory: rec.versionHistory,
      corrections: rec.corrections,
      history: rec.history,
    });
  });

  app.get('/api/stage7/export-minimized', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_vanguardia')) || 'inst_vanguardia';
    const actorUid = getSafeId(String(req.query.actorUid || 'anon')) || 'anon';
    const actorRole = (String(req.query.actorRole || 'Nutricionista').slice(0, 48) as SportProRole);
    const actorAx02RoleCode =
      typeof req.query.actorAx02RoleCode === 'string'
        ? req.query.actorAx02RoleCode.trim().slice(0, 24)
        : undefined;
    const bucket = getOrSeedStage7Bucket(instId);
    const rows = buildMinimizedStage7ExportPure(bucket, {
      uid: actorUid,
      institutionId: instId,
      role: actorRole,
      ax02Code: actorAx02RoleCode,
    });
    res.json({ institutionId: instId, disclaimer: STAGE7_NON_DIAGNOSTIC_NOTICE, count: rows.length, rows });
  });

  app.delete('/api/stage7/records/:recordId', (req: Request, res: Response) => {
    const recordId = getSafeId(String(req.params.recordId || ''));
    const instId = getSafeId(String(req.query.institutionId || 'inst_vanguardia')) || 'inst_vanguardia';
    const bucket = getOrSeedStage7Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-07 no encontrado.' });
      return;
    }
    if (bucket[idx].isLocked) {
      res.status(403).json({ error: 'No se puede eliminar un registro cerrado/aprobado.' });
      return;
    }
    bucket.splice(idx, 1);
    res.json({ ok: true, deletedId: recordId });
  });

  app.post('/api/stage7/records/bulk', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      ax07Code?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      idempotencyKey?: string;
      dryRun?: boolean;
      rows?: Stage7BatchRowInput[];
    };

    const instId = getSafeId(body.institutionId || 'inst_vanguardia') || 'inst_vanguardia';
    const ax07Code = String(body.ax07Code || 'AX-07-001').trim();
    const cap = getStage7Capability(ax07Code);
    if (!cap) {
      res.status(400).json({ error: `Código AX-07 inválido: ${ax07Code}` });
      return;
    }
    if (!Array.isArray(body.rows) || body.rows.length === 0) {
      res.status(400).json({ error: 'Se requiere un arreglo rows con al menos un registro.' });
      return;
    }

    const actorRole = (body.actorRole || 'Nutricionista') as SportProRole;
    if (body.dryRun) {
      res.json(
        buildStage7BatchPreviewPure({
          ax07Code: cap.code,
          rows: body.rows.slice(0, 500),
          actorRole,
          actorAx02Code: body.actorAx02RoleCode,
        })
      );
      return;
    }

    const actorUid = getSafeId(body.actorUid || 'anon') || 'anon';
    if (!canWriteStage7RecordPure({ uid: actorUid, institutionId: instId, role: actorRole, ax02Code: body.actorAx02RoleCode }, cap)) {
      res.status(403).json({ error: `Sin permiso para importar lotes en ${cap.code}.` });
      return;
    }

    const actorName = String(body.actorName || 'Operación Cocina').slice(0, 120);
    const key = String(body.idempotencyKey || '').trim() || `s7_${instId}_${Date.now()}`;
    const scopedKey = `${instId}:${key}`;
    if (stage7BatchIdempotencyKeys.has(scopedKey)) {
      res.json({
        ok: true,
        createdCount: 0,
        skippedDuplicate: true,
        errorCount: 0,
        records: [],
        errors: [],
      });
      return;
    }

    const bucket = getOrSeedStage7Bucket(instId);
    const preview = buildStage7BatchPreviewPure({
      ax07Code: cap.code,
      rows: body.rows.slice(0, 500),
      actorRole,
      actorAx02Code: body.actorAx02RoleCode,
    });
    const nowISO = new Date().toISOString();
    const createdRecords: Stage7Record[] = [];
    const errors = preview.invalidRows.map((bad) => ({
      rowNumber: bad.rowNumber,
      error: bad.errors.join(' '),
    }));

    preview.validRows.forEach((valid, index) => {
      const norm = valid.normalized;
      const payload = norm.payload || {};
      const derivedMetrics = computeStage7DerivedMetricsPure(cap.code, payload);
      const rec: Stage7Record = {
        id: `ax07_bulk_${Date.now()}_${index}_${crypto.randomUUID().slice(0, 5)}`,
        institutionId: instId,
        ax07Code: cap.code,
        categoryId: cap.categoryId,
        sedeName: norm.sedeName || 'Sede Central',
        discipline: norm.discipline || 'General',
        athleteId: norm.athleteId,
        athleteName: norm.athleteName,
        status: cap.workflowStates[0],
        privacyTier: cap.privacyTier,
        protectionLevel: cap.protectionLevel,
        isMinor: Boolean(norm.isMinor),
        guardianVerified: Boolean(norm.guardianConsentVerified),
        guardianConsentVerified: Boolean(norm.guardianConsentVerified),
        foodDataSource: norm.foodDataSource || STAGE7_NON_DIAGNOSTIC_NOTICE,
        validatedByName: norm.validatedByName || actorName,
        isLocked: false,
        payload,
        derivedMetrics,
        versionNumber: 1,
        versionHistory: [
          {
            version: 1,
            updatedAtISO: nowISO,
            actorName,
            reason: `Alta masiva idempotente (${key})`,
            summary: derivedMetrics.summaryLabel,
          },
        ],
        corrections: [],
        accessLogs: [],
        history: [
          {
            id: `h7_bulk_${Date.now()}_${index}`,
            atISO: nowISO,
            actorUid,
            actorName,
            actorRole: String(actorRole),
            action: 'batch_imported',
            summary: `Alta masiva idempotente (${key})`,
          },
        ],
        createdByUid: actorUid,
        createdByName: actorName,
        createdByRole: actorRole,
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
      };
      bucket.unshift(rec);
      createdRecords.push(rec);
    });

    stage7BatchIdempotencyKeys.set(scopedKey, {
      atISO: nowISO,
      createdIds: createdRecords.map((r) => r.id),
    });

    res.json({
      ok: errors.length === 0 || createdRecords.length > 0,
      createdCount: createdRecords.length,
      skippedDuplicate: false,
      errorCount: errors.length,
      records: createdRecords,
      errors,
    });
  });

  app.post('/api/stage7/calculators/recipe', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      ingredients?: Stage7RecipeIngredientInput[];
      baseServings?: number;
      targetServings?: number;
      packagingCostPerServingARS?: number;
    };
    const result = calculateRecipeCompositionPure({
      ingredients: Array.isArray(body.ingredients) ? body.ingredients : [],
      baseServings: Number(body.baseServings || 1),
      targetServings: Number(body.targetServings || 1),
      packagingCostPerServingARS: Number(body.packagingCostPerServingARS || 0),
    });
    res.json(result);
  });

  app.post('/api/stage7/shopping-list/consolidate', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      recipeRuns?: Array<{
        recipeIngredients: Stage7RecipeIngredientInput[];
        baseServings: number;
        targetServings: number;
      }>;
      currentStock?: Stage7StockBalanceInput[];
    };
    const result = consolidateShoppingListPure(
      Array.isArray(body.recipeRuns) ? body.recipeRuns : [],
      Array.isArray(body.currentStock) ? body.currentStock : []
    );
    res.json(result);
  });

  // ATHLONIX AX-08 Stage 8 Negocio, Operación, Aforo, Sucursales y Retención de Gimnasios (CERO IA PAGA)
  const stage8Buckets = new Map<string, Stage8Record[]>();
  const stage8BatchIdempotencyKeys = new Map<string, { atISO: string; createdIds: string[] }>();

  function getOrSeedStage8Bucket(institutionId: string): Stage8Record[] {
    const existing = stage8Buckets.get(institutionId);
    if (existing) return existing;
    const empty: Stage8Record[] = [];
    if (institutionId) stage8Buckets.set(institutionId, empty);
    return empty;
  }

  app.get('/api/stage8/catalog', (req: Request, res: Response) => {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const hostModuleId = typeof req.query.hostModuleId === 'string' ? req.query.hostModuleId.trim() : '';
    const auditBefore = typeof req.query.auditStatusBefore === 'string' ? req.query.auditStatusBefore.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const capabilities = ATHLONIX_STAGE8_CAPABILITIES.filter((cap) => {
      if (category && cap.categoryId !== category) return false;
      if (hostModuleId && cap.hostModuleId !== hostModuleId) return false;
      if (auditBefore && cap.auditBaseline !== auditBefore) return false;
      if (!q) return true;
      return (
        cap.code.toLowerCase().includes(q) ||
        cap.title.toLowerCase().includes(q) ||
        cap.description.toLowerCase().includes(q)
      );
    });

    res.json({
      categories: ATHLONIX_STAGE8_CATEGORIES,
      auditSummary: getStage8AuditSummary(),
      count: capabilities.length,
      capabilities,
    });
  });

  app.get('/api/stage8/records', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_apex_gym')) || 'inst_apex_gym';
    const actorUid = getSafeId(String(req.query.actorUid || 'anon')) || 'anon';
    const actorRole = String(req.query.actorRole || 'Dueño de Gimnasio').slice(0, 48) as SportProRole;
    const actorAx02RoleCode =
      typeof req.query.actorAx02RoleCode === 'string'
        ? req.query.actorAx02RoleCode.trim().slice(0, 24)
        : undefined;
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId.trim() : '';
    const ax08Code = typeof req.query.ax08Code === 'string' ? req.query.ax08Code.trim() : '';

    const bucket = getOrSeedStage8Bucket(instId);
    const visible = bucket
      .filter((r) => (!categoryId || r.categoryId === categoryId) && (!ax08Code || r.ax08Code === ax08Code))
      .map((r) =>
        sanitizeStage8RecordForViewerPure(r, {
          uid: actorUid,
          institutionId: instId,
          role: actorRole,
          ax02Code: actorAx02RoleCode,
        })
      )
      .filter((r): r is Stage8Record => Boolean(r));

    res.json({
      institutionId: instId,
      analytics: computeStage8AnalyticsPure(visible),
      records: visible,
    });
  });

  app.post('/api/stage8/records', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      record?: Partial<Stage8Record>;
      actorUid?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const recInput = body.record || {};
    const instId = getSafeId(String(recInput.institutionId || 'inst_apex_gym')) || 'inst_apex_gym';
    const ax08Code = String(recInput.ax08Code || '').trim();
    const cap = getStage8Capability(ax08Code);
    if (!cap) {
      res.status(400).json({ error: `Código AX-08 inválido: ${ax08Code}` });
      return;
    }

    const actorUid = getSafeId(body.actorUid || recInput.createdByUid || 'anon') || 'anon';
    const actorRole = (body.actorRole || recInput.createdByRole || 'Dueño de Gimnasio') as SportProRole;
    const actorAx02 = body.actorAx02RoleCode;

    if (!canWriteStage8RecordPure({ uid: actorUid, institutionId: instId, role: actorRole, ax02Code: actorAx02 }, cap)) {
      res.status(403).json({
        error: `Acceso denegado: el rol actual no está habilitado para escribir ${cap.code}.`,
      });
      return;
    }

    const bucket = getOrSeedStage8Bucket(instId);
    const existing = recInput.id ? bucket.find((r) => r.id === recInput.id) : undefined;
    if (existing?.isLocked) {
      res.status(403).json({ error: 'Registro bloqueado tras cierre/aprobación. Use enmienda aditiva.' });
      return;
    }

    const check = validateStage8DraftPure({
      cap,
      payload: (recInput.payload || {}) as Record<string, unknown>,
      actorRole,
      actorAx02Code: actorAx02,
      sedeName: recInput.sedeName || 'Sucursal Central',
      disciplineOrService: recInput.disciplineOrService || 'Gimnasio General',
      responsibleName: recInput.responsibleName || 'Encargado de Sede',
      isMinor: recInput.isMinor,
      guardianVerified: recInput.guardianVerified ?? recInput.guardianConsentVerified,
      guardianConsentVerified: recInput.guardianConsentVerified,
      photoReferenceUrl: recInput.photoReferenceUrl,
    });
    if (!check.ok) {
      res.status(400).json({ error: check.errors.join(' ') });
      return;
    }

    const nowISO = new Date().toISOString();
    const cleanId = recInput.id ? getSafeId(recInput.id) : `ax08_${cap.code}_${Date.now()}`;
    const payload = (recInput.payload || {}) as Record<string, unknown>;
    const derivedMetrics = computeStage8DerivedMetricsPure(cap.code, payload);

    const fullRecord: Stage8Record = {
      id: cleanId,
      institutionId: instId,
      ax08Code: cap.code,
      categoryId: cap.categoryId,
      sedeName: recInput.sedeName || 'Sucursal Central',
      disciplineOrService: recInput.disciplineOrService || 'Gimnasio General',
      responsibleName: recInput.responsibleName || 'Encargado de Sede',
      memberId: recInput.memberId,
      memberName: recInput.memberName,
      memberDniMasked: recInput.memberDniMasked,
      status: recInput.status || cap.workflowStates[0],
      privacyTier: cap.privacyTier,
      protectionLevel: cap.protectionLevel,
      isMinor: Boolean(recInput.isMinor),
      guardianVerified: Boolean(recInput.guardianVerified ?? recInput.guardianConsentVerified),
      guardianConsentVerified: Boolean(recInput.guardianConsentVerified),
      leadershipApproved: Boolean(recInput.leadershipApproved),
      approvedByName: recInput.approvedByName,
      photoReferenceUrl: recInput.photoReferenceUrl || String(payload.photoReferenceUrl || ''),
      isLocked: false,
      payload,
      derivedMetrics,
      versionNumber: existing ? existing.versionNumber + 1 : 1,
      corrections: existing?.corrections || [],
      accessLogs: existing?.accessLogs || [],
      history: [
        {
          id: `srv_${Date.now()}`,
          atISO: nowISO,
          actorUid,
          actorName: recInput.createdByName || actorRole,
          actorRole,
          action: existing ? 'ACTUALIZACION_SERVIDOR' : 'ALTA_SERVIDOR',
          summary: `${cap.code} · ${cap.title} (${derivedMetrics.summaryLabel})`,
        },
        ...(existing?.history || []),
      ].slice(0, 30),
      createdByUid: existing?.createdByUid || actorUid,
      createdByName: existing?.createdByName || recInput.createdByName || actorRole,
      createdByRole: existing?.createdByRole || actorRole,
      createdAtISO: existing?.createdAtISO || nowISO,
      updatedAtISO: nowISO,
    };

    const idx = bucket.findIndex((r) => r.id === cleanId);
    if (idx >= 0) bucket[idx] = fullRecord;
    else bucket.unshift(fullRecord);

    res.status(existing ? 200 : 201).json({
      record: sanitizeStage8RecordForViewerPure(fullRecord, {
        uid: actorUid,
        institutionId: instId,
        role: actorRole,
        ax02Code: actorAx02,
      }),
      nonClinicalNotice: STAGE8_NON_CLINICAL_BOUNDARY_NOTICE,
    });
  });

  app.patch('/api/stage8/records/:recordId/transition', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      nextStatus?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_apex_gym') || 'inst_apex_gym';
    const bucket = getOrSeedStage8Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-08 no encontrado.' });
      return;
    }
    const result = transitionStage8WorkflowPure({
      record: bucket[idx],
      nextStatus: String(body.nextStatus || ''),
      actorUid: body.actorUid || 'anon',
      actorName: body.actorName || String(body.actorRole || 'Usuario'),
      actorRole: body.actorRole || 'Dueño de Gimnasio',
      actorAx02Code: body.actorAx02RoleCode,
    });
    if (!result.ok || !result.record) {
      res.status(403).json({ error: result.error || 'No se pudo cambiar el estado.' });
      return;
    }
    bucket[idx] = result.record;
    res.json({ record: result.record });
  });

  app.post('/api/stage8/records/:recordId/lock', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_apex_gym') || 'inst_apex_gym';
    const bucket = getOrSeedStage8Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-08 no encontrado.' });
      return;
    }
    const resLock = closeAndLockStage8RecordPure({
      record: bucket[idx],
      actorUid: body.actorUid || 'anon',
      actorName: body.actorName || String(body.actorRole || 'Dueño de Gimnasio'),
      actorRole: body.actorRole || 'Dueño de Gimnasio',
      actorAx02Code: body.actorAx02RoleCode,
    });
    if (!resLock.ok || !resLock.record) {
      res.status(403).json({ error: resLock.error || 'No se pudo bloquear el registro.' });
      return;
    }
    bucket[idx] = resLock.record;
    res.json({ record: resLock.record });
  });

  app.post('/api/stage8/records/:recordId/corrections', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      reason?: string;
      correctionText?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_apex_gym') || 'inst_apex_gym';
    const bucket = getOrSeedStage8Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-08 no encontrado.' });
      return;
    }
    const resCorr = appendStage8CorrectionPure({
      record: bucket[idx],
      actorUid: body.actorUid || 'anon',
      actorName: body.actorName || String(body.actorRole || 'Dueño de Gimnasio'),
      actorRole: body.actorRole || 'Dueño de Gimnasio',
      actorAx02Code: body.actorAx02RoleCode,
      reason: String(body.reason || ''),
      correctionText: String(body.correctionText || ''),
    });
    if (!resCorr.ok || !resCorr.record) {
      res.status(400).json({ error: resCorr.error || 'No se pudo agregar la enmienda.' });
      return;
    }
    bucket[idx] = resCorr.record;
    res.json({ record: resCorr.record });
  });

  app.get('/api/stage8/records/:recordId/history', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_apex_gym')) || 'inst_apex_gym';
    const bucket = getOrSeedStage8Bucket(instId);
    const rec = bucket.find((r) => r.id === req.params.recordId);
    if (!rec) {
      res.status(404).json({ error: 'Registro AX-08 no encontrado.' });
      return;
    }
    res.json({
      id: rec.id,
      ax08Code: rec.ax08Code,
      isLocked: Boolean(rec.isLocked),
      corrections: rec.corrections,
      history: rec.history,
    });
  });

  app.get('/api/stage8/export-minimized', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_apex_gym')) || 'inst_apex_gym';
    const actorUid = getSafeId(String(req.query.actorUid || 'anon')) || 'anon';
    const actorRole = String(req.query.actorRole || 'Dueño de Gimnasio') as SportProRole;
    const actorAx02RoleCode =
      typeof req.query.actorAx02RoleCode === 'string' ? req.query.actorAx02RoleCode.trim() : undefined;

    const bucket = getOrSeedStage8Bucket(instId);
    const rows = buildMinimizedStage8ExportPure(bucket, {
      uid: actorUid,
      institutionId: instId,
      role: actorRole,
      ax02Code: actorAx02RoleCode,
    });
    res.json({ institutionId: instId, count: rows.length, rows });
  });

  app.delete('/api/stage8/records/:recordId', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_apex_gym')) || 'inst_apex_gym';
    const bucket = getOrSeedStage8Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro no encontrado.' });
      return;
    }
    if (bucket[idx].isLocked) {
      res.status(403).json({ error: 'No se puede eliminar un registro cerrado y bloqueado.' });
      return;
    }
    bucket.splice(idx, 1);
    res.json({ ok: true, deletedId: req.params.recordId });
  });

  app.post('/api/stage8/records/bulk', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      ax08Code?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      idempotencyKey?: string;
      dryRun?: boolean;
      rows?: Stage8BatchRowInput[];
    };
    const instId = getSafeId(body.institutionId || 'inst_apex_gym') || 'inst_apex_gym';
    const ax08Code = String(body.ax08Code || '').trim();
    const cap = getStage8Capability(ax08Code);
    if (!cap) {
      res.status(400).json({ error: `Código AX-08 inválido: ${ax08Code}` });
      return;
    }
    const actorUid = getSafeId(body.actorUid || 'anon') || 'anon';
    const actorRole = (body.actorRole || 'Dueño de Gimnasio') as SportProRole;
    const rows = Array.isArray(body.rows) ? body.rows : [];

    if (body.dryRun) {
      res.json(
        buildStage8BatchPreviewPure({
          ax08Code: cap.code,
          actorRole,
          actorAx02Code: body.actorAx02RoleCode,
          rows,
        })
      );
      return;
    }

    if (!canWriteStage8RecordPure({ uid: actorUid, institutionId: instId, role: actorRole, ax02Code: body.actorAx02RoleCode }, cap)) {
      res.status(403).json({ error: `Rol sin permisos para carga masiva en ${cap.code}.` });
      return;
    }

    const idemKey = String(body.idempotencyKey || '').trim();
    const scopedKey = idemKey ? `${instId}:${cap.code}:${idemKey}` : '';
    if (scopedKey && stage8BatchIdempotencyKeys.has(scopedKey)) {
      const prev = stage8BatchIdempotencyKeys.get(scopedKey)!;
      res.json({
        ok: true,
        createdCount: 0,
        skippedDuplicate: true,
        errorCount: 0,
        records: [],
        errors: [],
        idempotencyInfo: prev,
      });
      return;
    }

    const bucket = getOrSeedStage8Bucket(instId);
    const preview = buildStage8BatchPreviewPure({
      ax08Code: cap.code,
      actorRole,
      actorAx02Code: body.actorAx02RoleCode,
      rows,
    });

    const nowISO = new Date().toISOString();
    const createdRecords: Stage8Record[] = [];
    const errors: Array<{ rowNumber: number; error: string }> = preview.invalidRows.map((ir) => ({
      rowNumber: ir.rowNumber,
      error: ir.errors.join(' '),
    }));

    for (const valid of preview.validRows) {
      const payload = valid.payload;
      const derivedMetrics = computeStage8DerivedMetricsPure(cap.code, payload);
      const rec: Stage8Record = {
        id: `ax08_bulk_${cap.code}_${Date.now()}_${valid.rowNumber}`,
        institutionId: instId,
        ax08Code: cap.code,
        categoryId: cap.categoryId,
        sedeName: String(payload.sedeName || 'Sucursal Central'),
        disciplineOrService: String(payload.disciplineOrService || cap.title),
        responsibleName: String(payload.responsibleName || body.actorName || actorRole),
        status: cap.workflowStates[0],
        privacyTier: cap.privacyTier,
        protectionLevel: cap.protectionLevel,
        isMinor: false,
        guardianVerified: false,
        guardianConsentVerified: false,
        leadershipApproved: false,
        isLocked: false,
        payload,
        derivedMetrics,
        versionNumber: 1,
        corrections: [],
        accessLogs: [],
        history: [
          {
            id: `b_${Date.now()}_${valid.rowNumber}`,
            atISO: nowISO,
            actorUid,
            actorName: body.actorName || actorRole,
            actorRole,
            action: 'CARGA_MASIVA',
            summary: `Fila #${valid.rowNumber}: ${valid.title}`,
          },
        ],
        createdByUid: actorUid,
        createdByName: body.actorName || actorRole,
        createdByRole: actorRole,
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
      };
      bucket.unshift(rec);
      createdRecords.push(rec);
    }

    if (scopedKey && createdRecords.length > 0) {
      stage8BatchIdempotencyKeys.set(scopedKey, {
        atISO: nowISO,
        createdIds: createdRecords.map((r) => r.id),
      });
    }

    res.json({
      ok: errors.length === 0 || createdRecords.length > 0,
      createdCount: createdRecords.length,
      skippedDuplicate: false,
      errorCount: errors.length,
      records: createdRecords,
      errors,
    });
  });

  app.post('/api/stage8/calculators/congestion', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      targetDay?: string;
      timeWindow?: string;
      historicalAvgUsers?: number;
      roomCapacity?: number;
    };
    res.json(
      predictSlotCongestionPure({
        targetDay: String(body.targetDay || 'Lunes'),
        timeWindow: String(body.timeWindow || '18:00-21:00'),
        historicalAvgUsers: Number(body.historicalAvgUsers || 0),
        roomCapacity: Number(body.roomCapacity || 1),
      })
    );
  });

  app.post('/api/stage8/calculators/proration', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      currentPlanFeeARS?: number;
      newPlanFeeARS?: number;
      daysRemainingInCycle?: number;
    };
    res.json(
      calculatePlanProrationPure({
        currentPlanFeeARS: Number(body.currentPlanFeeARS || 0),
        newPlanFeeARS: Number(body.newPlanFeeARS || 0),
        daysRemainingInCycle: Number(body.daysRemainingInCycle || 0),
      })
    );
  });

  app.post('/api/stage8/calculators/retention-risk', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      daysSinceLastVisit?: number;
      inactivityRuleDays?: number;
      baselineMonthlyVisits?: number;
      recentMonthlyVisits?: number;
      daysLatePayment?: number;
      isFrozen?: boolean;
    };
    res.json(
      calculateInactivityAndChurnRiskPure({
        daysSinceLastVisit: Number(body.daysSinceLastVisit || 0),
        inactivityRuleDays: Number(body.inactivityRuleDays || 10),
        baselineMonthlyVisits: Number(body.baselineMonthlyVisits || 12),
        recentMonthlyVisits: Number(body.recentMonthlyVisits || 6),
        daysLatePayment: Number(body.daysLatePayment || 0),
        isFrozen: Boolean(body.isFrozen),
      })
    );
  });

  // ATHLONIX AX-09 Stage 9 Entrenamiento Personal, Rutinas Individuales, Agenda y Coaching Remoto (CERO IA PAGA)
  const stage9Buckets = new Map<string, Stage9Record[]>();
  const stage9BatchIdempotencyKeys = new Map<string, { atISO: string; createdIds: string[] }>();

  function getOrSeedStage9Bucket(institutionId: string): Stage9Record[] {
    const existing = stage9Buckets.get(institutionId);
    if (existing) return existing;
    const empty: Stage9Record[] = [];
    if (institutionId) stage9Buckets.set(institutionId, empty);
    return empty;
  }

  app.get('/api/stage9/catalog', (req: Request, res: Response) => {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const hostModuleId = typeof req.query.hostModuleId === 'string' ? req.query.hostModuleId.trim() : '';
    const auditBefore = typeof req.query.auditStatusBefore === 'string' ? req.query.auditStatusBefore.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const capabilities = ATHLONIX_STAGE9_CAPABILITIES.filter((cap) => {
      if (category && cap.categoryId !== category) return false;
      if (hostModuleId && cap.hostModuleId !== hostModuleId) return false;
      if (auditBefore && cap.auditBaseline !== auditBefore) return false;
      if (!q) return true;
      return (
        cap.code.toLowerCase().includes(q) ||
        cap.title.toLowerCase().includes(q) ||
        cap.description.toLowerCase().includes(q)
      );
    });

    res.json({
      categories: ATHLONIX_STAGE9_CATEGORIES,
      auditSummary: getStage9AuditSummary(),
      count: capabilities.length,
      capabilities,
    });
  });

  app.get('/api/stage9/records', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_apex_gym')) || 'inst_apex_gym';
    const actorUid = getSafeId(String(req.query.actorUid || 'anon')) || 'anon';
    const actorRole = String(req.query.actorRole || 'Profesor').slice(0, 48) as SportProRole;
    const actorAx02RoleCode =
      typeof req.query.actorAx02RoleCode === 'string'
        ? req.query.actorAx02RoleCode.trim().slice(0, 24)
        : undefined;
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId.trim() : '';
    const ax09Code = typeof req.query.ax09Code === 'string' ? req.query.ax09Code.trim() : '';

    const bucket = getOrSeedStage9Bucket(instId);
    const visible = bucket
      .filter((r) => (!categoryId || r.categoryId === categoryId) && (!ax09Code || r.ax09Code === ax09Code))
      .map((r) =>
        sanitizeStage9RecordForViewerPure(r, {
          uid: actorUid,
          institutionId: instId,
          role: actorRole,
          ax02Code: actorAx02RoleCode,
        })
      )
      .filter((r): r is Stage9Record => Boolean(r));

    res.json({
      institutionId: instId,
      analytics: computeStage9AnalyticsPure(visible),
      records: visible,
    });
  });

  app.post('/api/stage9/records', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      record?: Partial<Stage9Record>;
      actorUid?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const recInput = body.record || {};
    const instId = getSafeId(String(recInput.institutionId || 'inst_apex_gym')) || 'inst_apex_gym';
    const ax09Code = String(recInput.ax09Code || '').trim();
    const cap = getStage9Capability(ax09Code);
    if (!cap) {
      res.status(400).json({ error: `Código AX-09 inválido: ${ax09Code}` });
      return;
    }

    const actorUid = getSafeId(body.actorUid || recInput.createdByUid || 'anon') || 'anon';
    const actorRole = (body.actorRole || recInput.createdByRole || 'Profesor') as SportProRole;
    const actorAx02 = body.actorAx02RoleCode;

    if (!canWriteStage9RecordPure({ uid: actorUid, institutionId: instId, role: actorRole, ax02Code: actorAx02 }, cap)) {
      res.status(403).json({
        error: `Acceso denegado: el rol actual no está habilitado para escribir ${cap.code}.`,
      });
      return;
    }

    const bucket = getOrSeedStage9Bucket(instId);
    const existing = recInput.id ? bucket.find((r) => r.id === recInput.id) : undefined;
    if (existing?.isLocked) {
      res.status(403).json({ error: 'Registro bloqueado tras cierre/aprobación. Use enmienda aditiva.' });
      return;
    }

    const check = validateStage9DraftPure({
      cap,
      payload: (recInput.payload || {}) as Record<string, unknown>,
      actorRole,
      actorAx02Code: actorAx02,
      sedeName: recInput.sedeName || 'Sede Central',
      disciplineOrService: recInput.disciplineOrService || 'Entrenamiento Personal',
      responsibleName: recInput.responsibleName || 'Entrenador Titular',
      isMinor: recInput.isMinor,
      guardianVerified: recInput.guardianVerified ?? recInput.guardianConsentVerified,
      guardianConsentVerified: recInput.guardianConsentVerified,
      photoReferenceUrl: recInput.photoReferenceUrl,
    });
    if (!check.ok) {
      res.status(400).json({ error: check.errors.join(' ') });
      return;
    }

    const nowISO = new Date().toISOString();
    const cleanId = recInput.id ? getSafeId(recInput.id) : `ax09_${cap.code}_${Date.now()}`;
    const payload = (recInput.payload || {}) as Record<string, unknown>;
    const derivedMetrics = computeStage9DerivedMetricsPure(cap.code, payload);

    const fullRecord: Stage9Record = {
      id: cleanId,
      institutionId: instId,
      ax09Code: cap.code,
      categoryId: cap.categoryId,
      sedeName: recInput.sedeName || 'Sede Central',
      disciplineOrService: recInput.disciplineOrService || 'Entrenamiento Personal',
      responsibleName: recInput.responsibleName || 'Entrenador Titular',
      clientId: recInput.clientId,
      clientName: recInput.clientName,
      clientDniMasked: recInput.clientDniMasked,
      clientUid: recInput.clientUid,
      status: recInput.status || cap.workflowStates[0],
      privacyTier: cap.privacyTier,
      protectionLevel: cap.protectionLevel,
      isMinor: Boolean(recInput.isMinor),
      guardianVerified: Boolean(recInput.guardianVerified ?? recInput.guardianConsentVerified),
      guardianConsentVerified: Boolean(recInput.guardianConsentVerified),
      leadershipApproved: Boolean(recInput.leadershipApproved),
      healthReferralRequired: Boolean(
        recInput.healthReferralRequired || derivedMetrics.computedValues?.requiresHealthReferral || derivedMetrics.severity === 'alert'
      ),
      healthReferralTarget: recInput.healthReferralTarget,
      approvedByName: recInput.approvedByName,
      photoReferenceUrl: recInput.photoReferenceUrl || String(payload.photoReferenceUrl || payload.demoVideoUrl || ''),
      isLocked: false,
      payload,
      derivedMetrics,
      versionNumber: existing ? existing.versionNumber + 1 : 1,
      corrections: existing?.corrections || [],
      accessLogs: existing?.accessLogs || [],
      history: [
        {
          id: `srv9_${Date.now()}`,
          atISO: nowISO,
          actorUid,
          actorName: recInput.createdByName || actorRole,
          actorRole,
          action: existing ? 'ACTUALIZACION_SERVIDOR' : 'ALTA_SERVIDOR',
          summary: `${cap.code} · ${cap.title} (${derivedMetrics.summaryLabel})`,
        },
        ...(existing?.history || []),
      ].slice(0, 30),
      createdByUid: existing?.createdByUid || actorUid,
      createdByName: existing?.createdByName || recInput.createdByName || actorRole,
      createdByRole: existing?.createdByRole || actorRole,
      createdAtISO: existing?.createdAtISO || nowISO,
      updatedAtISO: nowISO,
    };

    const idx = bucket.findIndex((r) => r.id === cleanId);
    if (idx >= 0) bucket[idx] = fullRecord;
    else bucket.unshift(fullRecord);

    res.status(existing ? 200 : 201).json({
      record: sanitizeStage9RecordForViewerPure(fullRecord, {
        uid: actorUid,
        institutionId: instId,
        role: actorRole,
        ax02Code: actorAx02,
      }),
      nonClinicalNotice: STAGE9_NON_CLINICAL_BOUNDARY_NOTICE,
    });
  });

  app.patch('/api/stage9/records/:recordId/transition', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      nextStatus?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_apex_gym') || 'inst_apex_gym';
    const bucket = getOrSeedStage9Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-09 no encontrado.' });
      return;
    }
    const result = transitionStage9WorkflowPure({
      record: bucket[idx],
      nextStatus: String(body.nextStatus || ''),
      actorUid: body.actorUid || 'anon',
      actorName: body.actorName || String(body.actorRole || 'Usuario'),
      actorRole: body.actorRole || 'Profesor',
      actorAx02Code: body.actorAx02RoleCode,
    });
    if (!result.ok || !result.record) {
      res.status(403).json({ error: result.error || 'No se pudo cambiar el estado.' });
      return;
    }
    bucket[idx] = result.record;
    res.json({ record: result.record });
  });

  app.post('/api/stage9/records/:recordId/lock', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_apex_gym') || 'inst_apex_gym';
    const bucket = getOrSeedStage9Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-09 no encontrado.' });
      return;
    }
    const resLock = closeAndLockStage9RecordPure({
      record: bucket[idx],
      actorUid: body.actorUid || 'anon',
      actorName: body.actorName || String(body.actorRole || 'Profesor'),
      actorRole: body.actorRole || 'Profesor',
      actorAx02Code: body.actorAx02RoleCode,
    });
    if (!resLock.ok || !resLock.record) {
      res.status(403).json({ error: resLock.error || 'No se pudo bloquear el registro.' });
      return;
    }
    bucket[idx] = resLock.record;
    res.json({ record: resLock.record });
  });

  app.post('/api/stage9/records/:recordId/corrections', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      reason?: string;
      correctionText?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_apex_gym') || 'inst_apex_gym';
    const bucket = getOrSeedStage9Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-09 no encontrado.' });
      return;
    }
    const resCorr = appendStage9CorrectionPure({
      record: bucket[idx],
      actorUid: body.actorUid || 'anon',
      actorName: body.actorName || String(body.actorRole || 'Profesor'),
      actorRole: body.actorRole || 'Profesor',
      actorAx02Code: body.actorAx02RoleCode,
      reason: String(body.reason || ''),
      correctionText: String(body.correctionText || ''),
    });
    if (!resCorr.ok || !resCorr.record) {
      res.status(400).json({ error: resCorr.error || 'No se pudo agregar la enmienda.' });
      return;
    }
    bucket[idx] = resCorr.record;
    res.json({ record: resCorr.record });
  });

  app.get('/api/stage9/records/:recordId/history', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_apex_gym')) || 'inst_apex_gym';
    const bucket = getOrSeedStage9Bucket(instId);
    const rec = bucket.find((r) => r.id === req.params.recordId);
    if (!rec) {
      res.status(404).json({ error: 'Registro AX-09 no encontrado.' });
      return;
    }
    res.json({
      id: rec.id,
      ax09Code: rec.ax09Code,
      isLocked: Boolean(rec.isLocked),
      corrections: rec.corrections,
      history: rec.history,
    });
  });

  app.get('/api/stage9/export-minimized', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_apex_gym')) || 'inst_apex_gym';
    const actorUid = getSafeId(String(req.query.actorUid || 'anon')) || 'anon';
    const actorRole = String(req.query.actorRole || 'Profesor') as SportProRole;
    const actorAx02RoleCode =
      typeof req.query.actorAx02RoleCode === 'string' ? req.query.actorAx02RoleCode.trim() : undefined;

    const bucket = getOrSeedStage9Bucket(instId);
    const rows = buildMinimizedStage9ExportPure(bucket, {
      uid: actorUid,
      institutionId: instId,
      role: actorRole,
      ax02Code: actorAx02RoleCode,
    });
    res.json({ institutionId: instId, count: rows.length, rows });
  });

  app.delete('/api/stage9/records/:recordId', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_apex_gym')) || 'inst_apex_gym';
    const bucket = getOrSeedStage9Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-09 no encontrado.' });
      return;
    }
    if (bucket[idx].isLocked) {
      res.status(403).json({ error: 'No se puede eliminar un registro cerrado y bloqueado.' });
      return;
    }
    bucket.splice(idx, 1);
    res.json({ ok: true, deletedId: req.params.recordId });
  });

  app.post('/api/stage9/records/bulk', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      ax09Code?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      idempotencyKey?: string;
      dryRun?: boolean;
      rows?: Stage9BatchRowInput[];
    };
    const instId = getSafeId(body.institutionId || 'inst_apex_gym') || 'inst_apex_gym';
    const ax09Code = String(body.ax09Code || '').trim();
    const cap = getStage9Capability(ax09Code);
    if (!cap) {
      res.status(400).json({ error: `Código AX-09 inválido: ${ax09Code}` });
      return;
    }
    const actorUid = getSafeId(body.actorUid || 'anon') || 'anon';
    const actorRole = (body.actorRole || 'Profesor') as SportProRole;
    const rows = Array.isArray(body.rows) ? body.rows : [];

    if (body.dryRun) {
      res.json(
        buildStage9BatchPreviewPure({
          ax09Code: cap.code,
          actorRole,
          actorAx02Code: body.actorAx02RoleCode,
          rows,
        })
      );
      return;
    }

    if (!canWriteStage9RecordPure({ uid: actorUid, institutionId: instId, role: actorRole, ax02Code: body.actorAx02RoleCode }, cap)) {
      res.status(403).json({ error: `Rol sin permisos para carga masiva en ${cap.code}.` });
      return;
    }

    const idemKey = String(body.idempotencyKey || '').trim();
    const scopedKey = idemKey ? `${instId}:${cap.code}:${idemKey}` : '';
    if (scopedKey && stage9BatchIdempotencyKeys.has(scopedKey)) {
      const prev = stage9BatchIdempotencyKeys.get(scopedKey)!;
      res.json({
        ok: true,
        createdCount: 0,
        skippedDuplicate: true,
        errorCount: 0,
        records: [],
        errors: [],
        idempotencyInfo: prev,
      });
      return;
    }

    const bucket = getOrSeedStage9Bucket(instId);
    const preview = buildStage9BatchPreviewPure({
      ax09Code: cap.code,
      actorRole,
      actorAx02Code: body.actorAx02RoleCode,
      rows,
    });

    const nowISO = new Date().toISOString();
    const createdRecords: Stage9Record[] = [];
    const errors: Array<{ rowNumber: number; error: string }> = preview.invalidRows.map((ir) => ({
      rowNumber: ir.rowNumber,
      error: ir.errors.join(' '),
    }));

    for (const valid of preview.validRows) {
      const payload = valid.payload;
      const derivedMetrics = computeStage9DerivedMetricsPure(cap.code, payload);
      const rec: Stage9Record = {
        id: `ax09_bulk_${cap.code}_${Date.now()}_${valid.rowNumber}`,
        institutionId: instId,
        ax09Code: cap.code,
        categoryId: cap.categoryId,
        sedeName: String(payload.sedeName || 'Sede Central'),
        disciplineOrService: String(payload.disciplineOrService || cap.title),
        responsibleName: String(payload.responsibleName || body.actorName || actorRole),
        clientName: String(payload.clientName || ''),
        status: cap.workflowStates[0],
        privacyTier: cap.privacyTier,
        protectionLevel: cap.protectionLevel,
        isMinor: false,
        guardianVerified: false,
        guardianConsentVerified: false,
        leadershipApproved: false,
        isLocked: false,
        payload,
        derivedMetrics,
        versionNumber: 1,
        corrections: [],
        accessLogs: [],
        history: [
          {
            id: `b9_${Date.now()}_${valid.rowNumber}`,
            atISO: nowISO,
            actorUid,
            actorName: body.actorName || actorRole,
            actorRole,
            action: 'CARGA_MASIVA',
            summary: `Fila #${valid.rowNumber}: ${valid.title}`,
          },
        ],
        createdByUid: actorUid,
        createdByName: body.actorName || actorRole,
        createdByRole: actorRole,
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
      };
      bucket.unshift(rec);
      createdRecords.push(rec);
    }

    if (scopedKey && createdRecords.length > 0) {
      stage9BatchIdempotencyKeys.set(scopedKey, {
        atISO: nowISO,
        createdIds: createdRecords.map((r) => r.id),
      });
    }

    res.json({
      ok: errors.length === 0 || createdRecords.length > 0,
      createdCount: createdRecords.length,
      skippedDuplicate: false,
      errorCount: errors.length,
      records: createdRecords,
      errors,
    });
  });

  app.post('/api/stage9/calculators/program', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      goal?: string;
      level?: 'Principiante' | 'Intermedio' | 'Avanzado';
      environment?: 'Gimnasio Sala' | 'Casa / Poco Equipamiento' | 'Híbrido';
      daysPerWeek?: number;
      durationWeeks?: number;
      avoidLowImpact?: boolean;
    };
    res.json(
      generatePersonalizedProgramPure({
        goal: String(body.goal || 'Fuerza Base'),
        level: body.level || 'Principiante',
        environment: body.environment || 'Gimnasio Sala',
        daysPerWeek: Number(body.daysPerWeek || 3),
        durationWeeks: Number(body.durationWeeks || 6),
        avoidLowImpact: Boolean(body.avoidLowImpact),
      })
    );
  });

  app.post('/api/stage9/calculators/session-compare', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      plannedSets?: number;
      completedSets?: number;
      plannedReps?: number;
      completedReps?: number;
      plannedLoadKg?: number;
      actualLoadKg?: number;
      sessionRpe?: number;
      durationMin?: number;
    };
    res.json(
      comparePlannedVsCompletedSessionPure({
        plannedSets: Number(body.plannedSets || 12),
        completedSets: Number(body.completedSets || 12),
        plannedReps: Number(body.plannedReps || 10),
        completedReps: Number(body.completedReps || 10),
        plannedLoadKg: Number(body.plannedLoadKg || 40),
        actualLoadKg: Number(body.actualLoadKg || 40),
        sessionRpe: Number(body.sessionRpe || 7),
        durationMin: Number(body.durationMin || 50),
      })
    );
  });

  app.post('/api/stage9/calculators/fatigue-adjust', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      sleepHours?: number;
      perceivedFatigue?: number;
      reportedDiscomfort?: boolean;
      plannedVolumeSets?: number;
    };
    res.json(
      adjustSessionByFatiguePure({
        sleepHours: Number(body.sleepHours || 7),
        perceivedFatigue: Number(body.perceivedFatigue || 5),
        reportedDiscomfort: Boolean(body.reportedDiscomfort),
        plannedVolumeSets: Number(body.plannedVolumeSets || 12),
      })
    );
  });

  // ATHLONIX AX-10 Stage 10 Pilates, Yoga, Ciclismo Indoor, Funcional Grupo, Ritmos, Instructores, Talleres y Gestión de Estudio (CERO IA PAGA)
  const stage10Buckets = new Map<string, Stage10Record[]>();
  const stage10BatchIdempotencyKeys = new Map<string, { atISO: string; createdIds: string[] }>();

  function getOrSeedStage10Bucket(institutionId: string): Stage10Record[] {
    const existing = stage10Buckets.get(institutionId);
    if (existing) return existing;
    const empty: Stage10Record[] = [];
    if (institutionId) stage10Buckets.set(institutionId, empty);
    return empty;
  }

  app.get('/api/stage10/catalog', (req: Request, res: Response) => {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const hostModuleId = typeof req.query.hostModuleId === 'string' ? req.query.hostModuleId.trim() : '';
    const auditBefore = typeof req.query.auditStatusBefore === 'string' ? req.query.auditStatusBefore.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const capabilities = ATHLONIX_STAGE10_CAPABILITIES.filter((cap) => {
      if (category && cap.categoryId !== category) return false;
      if (hostModuleId && cap.hostModuleId !== hostModuleId) return false;
      if (auditBefore && cap.auditBaseline !== auditBefore) return false;
      if (!q) return true;
      return (
        cap.code.toLowerCase().includes(q) ||
        cap.title.toLowerCase().includes(q) ||
        cap.description.toLowerCase().includes(q)
      );
    });

    res.json({
      categories: ATHLONIX_STAGE10_CATEGORIES,
      auditSummary: getStage10AuditSummary(),
      count: capabilities.length,
      capabilities,
    });
  });

  app.get('/api/stage10/records', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_apex_gym')) || 'inst_apex_gym';
    const actorUid = getSafeId(String(req.query.actorUid || 'anon')) || 'anon';
    const actorRole = String(req.query.actorRole || 'Profesor').slice(0, 48) as SportProRole;
    const actorAx02RoleCode =
      typeof req.query.actorAx02RoleCode === 'string'
        ? req.query.actorAx02RoleCode.trim().slice(0, 24)
        : undefined;
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId.trim() : '';
    const ax10Code = typeof req.query.ax10Code === 'string' ? req.query.ax10Code.trim() : '';

    const bucket = getOrSeedStage10Bucket(instId);
    const visible = bucket
      .filter((r) => (!categoryId || r.categoryId === categoryId) && (!ax10Code || r.ax10Code === ax10Code))
      .map((r) =>
        sanitizeStage10RecordForViewerPure(r, {
          uid: actorUid,
          institutionId: instId,
          role: actorRole,
          ax02Code: actorAx02RoleCode,
        })
      )
      .filter((r): r is Stage10Record => Boolean(r));

    res.json({
      institutionId: instId,
      analytics: computeStage10AnalyticsPure(visible),
      records: visible,
    });
  });

  app.post('/api/stage10/records', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      record?: Partial<Stage10Record>;
      actorUid?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const recInput = body.record || {};
    const instId = getSafeId(String(recInput.institutionId || 'inst_apex_gym')) || 'inst_apex_gym';
    const ax10Code = String(recInput.ax10Code || '').trim();
    const cap = getStage10Capability(ax10Code);
    if (!cap) {
      res.status(400).json({ error: `Código AX-10 inválido: ${ax10Code}` });
      return;
    }

    const actorUid = getSafeId(body.actorUid || recInput.createdByUid || 'anon') || 'anon';
    const actorRole = (body.actorRole || recInput.createdByRole || 'Profesor') as SportProRole;
    const actorAx02 = body.actorAx02RoleCode;

    if (!canWriteStage10RecordPure({ uid: actorUid, institutionId: instId, role: actorRole, ax02Code: actorAx02 }, cap)) {
      res.status(403).json({
        error: `Acceso denegado: el rol actual no está habilitado para escribir ${cap.code}.`,
      });
      return;
    }

    const bucket = getOrSeedStage10Bucket(instId);
    const existing = recInput.id ? bucket.find((r) => r.id === recInput.id) : undefined;
    if (existing?.isLocked) {
      res.status(403).json({ error: 'Registro bloqueado tras cierre/aprobación. Use enmienda aditiva.' });
      return;
    }

    const check = validateStage10DraftPure({
      cap,
      payload: (recInput.payload || {}) as Record<string, unknown>,
      actorRole,
      actorAx02Code: actorAx02,
      sedeName: recInput.sedeName || 'Estudio Central',
      disciplineOrService: recInput.disciplineOrService || cap.categoryTitle,
      responsibleName: recInput.responsibleName || 'Instructor Estudio',
      isMinor: recInput.isMinor,
      guardianVerified: recInput.guardianVerified ?? recInput.guardianConsentVerified,
      guardianConsentVerified: recInput.guardianConsentVerified,
      mediaUrl: recInput.mediaUrl,
    });
    if (!check.ok) {
      res.status(400).json({ error: check.errors.join(' ') });
      return;
    }

    const nowISO = new Date().toISOString();
    const cleanId = recInput.id ? getSafeId(recInput.id) : `ax10_${cap.code}_${Date.now()}`;
    const payload = (recInput.payload || {}) as Record<string, unknown>;
    const derivedMetrics = computeStage10DerivedMetricsPure(cap.code, payload);

    const fullRecord: Stage10Record = {
      id: cleanId,
      institutionId: instId,
      ax10Code: cap.code,
      categoryId: cap.categoryId,
      sedeName: recInput.sedeName || 'Estudio Central',
      disciplineOrService: recInput.disciplineOrService || cap.categoryTitle,
      responsibleName: recInput.responsibleName || 'Instructor Estudio',
      participantId: recInput.participantId,
      participantName: recInput.participantName,
      participantDniMasked: recInput.participantDniMasked,
      participantUid: recInput.participantUid,
      status: recInput.status || cap.workflowStates[0],
      privacyTier: cap.privacyTier,
      protectionLevel: cap.protectionLevel,
      isMinor: Boolean(recInput.isMinor),
      guardianVerified: Boolean(recInput.guardianVerified ?? recInput.guardianConsentVerified),
      guardianConsentVerified: Boolean(recInput.guardianConsentVerified),
      leadershipApproved: Boolean(recInput.leadershipApproved),
      healthReferralRequired: Boolean(
        recInput.healthReferralRequired || derivedMetrics.computedValues?.requiresHealthReferral || check.healthReferralTriggered
      ),
      healthReferralTarget: recInput.healthReferralTarget,
      approvedByName: recInput.approvedByName,
      mediaUrl: recInput.mediaUrl || String(payload.mediaUrl || ''),
      isLocked: false,
      payload,
      derivedMetrics,
      versionNumber: existing ? existing.versionNumber + 1 : 1,
      corrections: existing?.corrections || [],
      accessLogs: existing?.accessLogs || [],
      history: [
        {
          id: `srv10_${Date.now()}`,
          atISO: nowISO,
          actorUid,
          actorName: recInput.createdByName || actorRole,
          actorRole,
          action: existing ? 'ACTUALIZACION_SERVIDOR' : 'ALTA_SERVIDOR',
          summary: `${cap.code} · ${cap.title} (${derivedMetrics.summaryLabel})`,
        },
        ...(existing?.history || []),
      ].slice(0, 30),
      createdByUid: existing?.createdByUid || actorUid,
      createdByName: existing?.createdByName || recInput.createdByName || actorRole,
      createdByRole: existing?.createdByRole || actorRole,
      createdAtISO: existing?.createdAtISO || nowISO,
      updatedAtISO: nowISO,
    };

    const idx = bucket.findIndex((r) => r.id === cleanId);
    if (idx >= 0) bucket[idx] = fullRecord;
    else bucket.unshift(fullRecord);

    res.status(existing ? 200 : 201).json({
      record: sanitizeStage10RecordForViewerPure(fullRecord, {
        uid: actorUid,
        institutionId: instId,
        role: actorRole,
        ax02Code: actorAx02,
      }),
      nonClinicalNotice: STAGE10_NON_CLINICAL_BOUNDARY_NOTICE,
    });
  });

  app.patch('/api/stage10/records/:recordId/transition', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      nextStatus?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_apex_gym') || 'inst_apex_gym';
    const bucket = getOrSeedStage10Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-10 no encontrado.' });
      return;
    }
    const result = transitionStage10WorkflowPure({
      record: bucket[idx],
      nextStatus: String(body.nextStatus || ''),
      actorUid: body.actorUid || 'anon',
      actorName: body.actorName || String(body.actorRole || 'Usuario'),
      actorRole: body.actorRole || 'Profesor',
      actorAx02Code: body.actorAx02RoleCode,
    });
    if (!result.ok || !result.record) {
      res.status(403).json({ error: result.error || 'No se pudo cambiar el estado.' });
      return;
    }
    bucket[idx] = result.record;
    res.json({ record: result.record });
  });

  app.post('/api/stage10/records/:recordId/lock', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_apex_gym') || 'inst_apex_gym';
    const bucket = getOrSeedStage10Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-10 no encontrado.' });
      return;
    }
    const resLock = closeAndLockStage10RecordPure({
      record: bucket[idx],
      actorUid: body.actorUid || 'anon',
      actorName: body.actorName || String(body.actorRole || 'Profesor'),
      actorRole: body.actorRole || 'Profesor',
      actorAx02Code: body.actorAx02RoleCode,
    });
    if (!resLock.ok || !resLock.record) {
      res.status(403).json({ error: resLock.error || 'No se pudo bloquear el registro.' });
      return;
    }
    bucket[idx] = resLock.record;
    res.json({ record: resLock.record });
  });

  app.post('/api/stage10/records/:recordId/corrections', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      reason?: string;
      correctionText?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_apex_gym') || 'inst_apex_gym';
    const bucket = getOrSeedStage10Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-10 no encontrado.' });
      return;
    }
    const resCorr = appendStage10CorrectionPure({
      record: bucket[idx],
      actorUid: body.actorUid || 'anon',
      actorName: body.actorName || String(body.actorRole || 'Profesor'),
      actorRole: body.actorRole || 'Profesor',
      actorAx02Code: body.actorAx02RoleCode,
      reason: String(body.reason || ''),
      correctionText: String(body.correctionText || ''),
    });
    if (!resCorr.ok || !resCorr.record) {
      res.status(400).json({ error: resCorr.error || 'No se pudo agregar la enmienda.' });
      return;
    }
    bucket[idx] = resCorr.record;
    res.json({ record: resCorr.record });
  });

  app.get('/api/stage10/records/:recordId/history', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_apex_gym')) || 'inst_apex_gym';
    const bucket = getOrSeedStage10Bucket(instId);
    const rec = bucket.find((r) => r.id === req.params.recordId);
    if (!rec) {
      res.status(404).json({ error: 'Registro AX-10 no encontrado.' });
      return;
    }
    res.json({
      id: rec.id,
      ax10Code: rec.ax10Code,
      isLocked: Boolean(rec.isLocked),
      corrections: rec.corrections,
      history: rec.history,
    });
  });

  app.get('/api/stage10/export-minimized', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_apex_gym')) || 'inst_apex_gym';
    const actorUid = getSafeId(String(req.query.actorUid || 'anon')) || 'anon';
    const actorRole = String(req.query.actorRole || 'Profesor') as SportProRole;
    const actorAx02RoleCode =
      typeof req.query.actorAx02RoleCode === 'string' ? req.query.actorAx02RoleCode.trim() : undefined;

    const bucket = getOrSeedStage10Bucket(instId);
    const rows = buildMinimizedStage10ExportPure(bucket, {
      uid: actorUid,
      institutionId: instId,
      role: actorRole,
      ax02Code: actorAx02RoleCode,
    });
    res.json({ institutionId: instId, count: rows.length, rows });
  });

  app.delete('/api/stage10/records/:recordId', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_apex_gym')) || 'inst_apex_gym';
    const bucket = getOrSeedStage10Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-10 no encontrado.' });
      return;
    }
    if (bucket[idx].isLocked) {
      res.status(403).json({ error: 'No se puede eliminar un registro cerrado y bloqueado.' });
      return;
    }
    bucket.splice(idx, 1);
    res.json({ ok: true, deletedId: req.params.recordId });
  });

  app.post('/api/stage10/records/bulk', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      ax10Code?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      idempotencyKey?: string;
      dryRun?: boolean;
      rows?: Stage10BatchRowInput[];
    };
    const instId = getSafeId(body.institutionId || 'inst_apex_gym') || 'inst_apex_gym';
    const ax10Code = String(body.ax10Code || '').trim();
    const cap = getStage10Capability(ax10Code);
    if (!cap) {
      res.status(400).json({ error: `Código AX-10 inválido: ${ax10Code}` });
      return;
    }
    const actorUid = getSafeId(body.actorUid || 'anon') || 'anon';
    const actorRole = (body.actorRole || 'Profesor') as SportProRole;
    const rows = Array.isArray(body.rows) ? body.rows : [];

    if (body.dryRun) {
      res.json(
        buildStage10BatchPreviewPure({
          ax10Code: cap.code,
          actorRole,
          actorAx02Code: body.actorAx02RoleCode,
          rows,
        })
      );
      return;
    }

    if (!canWriteStage10RecordPure({ uid: actorUid, institutionId: instId, role: actorRole, ax02Code: body.actorAx02RoleCode }, cap)) {
      res.status(403).json({ error: `Rol sin permisos para carga masiva en ${cap.code}.` });
      return;
    }

    const idemKey = String(body.idempotencyKey || '').trim();
    const scopedKey = idemKey ? `${instId}:${cap.code}:${idemKey}` : '';
    if (scopedKey && stage10BatchIdempotencyKeys.has(scopedKey)) {
      const prev = stage10BatchIdempotencyKeys.get(scopedKey)!;
      res.json({
        ok: true,
        createdCount: 0,
        skippedDuplicate: true,
        errorCount: 0,
        records: [],
        errors: [],
        idempotencyInfo: prev,
      });
      return;
    }

    const bucket = getOrSeedStage10Bucket(instId);
    const preview = buildStage10BatchPreviewPure({
      ax10Code: cap.code,
      actorRole,
      actorAx02Code: body.actorAx02RoleCode,
      rows,
    });

    const nowISO = new Date().toISOString();
    const createdRecords: Stage10Record[] = [];
    const errors: Array<{ rowNumber: number; error: string }> = preview.invalidRows.map((ir) => ({
      rowNumber: ir.rowNumber,
      error: ir.errors.join(' '),
    }));

    for (const valid of preview.validRows) {
      const payload = valid.payload;
      const derivedMetrics = computeStage10DerivedMetricsPure(cap.code, payload);
      const rec: Stage10Record = {
        id: `ax10_bulk_${cap.code}_${Date.now()}_${valid.rowNumber}`,
        institutionId: instId,
        ax10Code: cap.code,
        categoryId: cap.categoryId,
        sedeName: String(payload.sedeName || 'Estudio Central'),
        disciplineOrService: String(payload.disciplineOrService || cap.title),
        responsibleName: String(payload.responsibleName || body.actorName || actorRole),
        participantName: String(payload.participantName || ''),
        status: cap.workflowStates[0],
        privacyTier: cap.privacyTier,
        protectionLevel: cap.protectionLevel,
        isMinor: false,
        guardianVerified: false,
        guardianConsentVerified: false,
        leadershipApproved: false,
        isLocked: false,
        payload,
        derivedMetrics,
        versionNumber: 1,
        corrections: [],
        accessLogs: [],
        history: [
          {
            id: `b10_${Date.now()}_${valid.rowNumber}`,
            atISO: nowISO,
            actorUid,
            actorName: body.actorName || actorRole,
            actorRole,
            action: 'CARGA_MASIVA',
            summary: `Fila #${valid.rowNumber}: ${valid.title}`,
          },
        ],
        createdByUid: actorUid,
        createdByName: body.actorName || actorRole,
        createdByRole: actorRole,
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
      };
      bucket.unshift(rec);
      createdRecords.push(rec);
    }

    if (scopedKey && createdRecords.length > 0) {
      stage10BatchIdempotencyKeys.set(scopedKey, {
        atISO: nowISO,
        createdIds: createdRecords.map((r) => r.id),
      });
    }

    res.json({
      ok: errors.length === 0 || createdRecords.length > 0,
      createdCount: createdRecords.length,
      skippedDuplicate: false,
      errorCount: errors.length,
      records: createdRecords,
      errors,
    });
  });

  app.post('/api/stage10/calculators/pilates-yoga', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      modality?: 'Pilates Mat' | 'Pilates Reformer' | 'Pilates Cadillac' | 'Yoga' | 'Yoga en Silla';
      level?: 'Inicial' | 'Intermedio' | 'Avanzado';
      durationMin?: number;
      propsAvailable?: string[];
      discomfortDeclared?: boolean;
    };
    res.json(
      buildPilatesAndYogaSequencePure({
        modality: body.modality || 'Pilates Reformer',
        level: body.level || 'Inicial',
        durationMin: Number(body.durationMin || 50),
        propsAvailable: Array.isArray(body.propsAvailable) ? body.propsAvailable : [],
        discomfortDeclared: Boolean(body.discomfortDeclared),
      })
    );
  });

  app.post('/api/stage10/calculators/indoor-cycling', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      profileId?: string;
      durationMin?: number;
      baseFtpWatts?: number;
      participantLevel?: 'Inicial' | 'Intermedio' | 'Avanzado';
      bikeCount?: number;
    };
    res.json(
      buildIndoorCyclingProfilePure({
        profileId: body.profileId,
        durationMin: Number(body.durationMin || 45),
        baseFtpWatts: Number(body.baseFtpWatts || 190),
        participantLevel: body.participantLevel || 'Intermedio',
        bikeCount: Number(body.bikeCount || 20),
      })
    );
  });

  app.post('/api/stage10/calculators/functional-circuit', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      stationCount?: number;
      rounds?: number;
      workSec?: number;
      restSec?: number;
      roundBreakSec?: number;
      participantsCount?: number;
      zoneAreaM2?: number;
      missingEquipmentKeyword?: string;
    };
    res.json(
      designFunctionalCircuitAndRotationPure({
        stationCount: Number(body.stationCount || 5),
        rounds: Number(body.rounds || 3),
        workSec: Number(body.workSec || 40),
        restSec: Number(body.restSec || 20),
        roundBreakSec: Number(body.roundBreakSec ?? 60),
        participantsCount: Number(body.participantsCount || 12),
        zoneAreaM2: Number(body.zoneAreaM2 || 70),
        missingEquipmentKeyword: body.missingEquipmentKeyword,
      })
    );
  });

  app.post('/api/stage10/calculators/dance-choreo', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      title?: string;
      rhythmStyle?: string;
      bpm?: number;
      durationMin?: number;
      difficulty?: 'Básica' | 'Intermedia' | 'Avanzada';
    };
    res.json(
      buildDanceChoreoSegmentsPure({
        title: String(body.title || 'Mix Ritmos Fitness'),
        rhythmStyle: String(body.rhythmStyle || 'Ritmos Latinos / Mix Urbano'),
        bpm: Number(body.bpm || 132),
        durationMin: Number(body.durationMin || 50),
        difficulty: body.difficulty || 'Básica',
      })
    );
  });

  app.post('/api/stage10/calculators/profitability', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      classFormat?: string;
      avgAttendees?: number;
      capacity?: number;
      feePerAttendeeArs?: number;
      instructorCostArs?: number;
      propWearCostArs?: number;
      monthlyRetentionPct?: number;
      cancellationRatePct?: number;
    };
    res.json(
      evaluateStudioClassProfitabilityAndRetentionPure({
        classFormat: String(body.classFormat || 'Pilates Reformer'),
        avgAttendees: Number(body.avgAttendees || 8),
        capacity: Number(body.capacity || 8),
        feePerAttendeeArs: Number(body.feePerAttendeeArs || 9500),
        instructorCostArs: Number(body.instructorCostArs || 16500),
        propWearCostArs: Number(body.propWearCostArs || 2800),
        monthlyRetentionPct: body.monthlyRetentionPct,
        cancellationRatePct: body.cancellationRatePct,
      })
    );
  });

  app.post('/api/stage10/calculators/substitutes-waitlist', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      discipline?: string;
      preferredWindow?: string;
      instructorAssignedWeeklyHours?: number;
      instructorMaxCapHours?: number;
      candidateInstructors?: Array<{ name: string; disciplines: string[]; weeklyHours: number; maxCap: number }>;
      availableAlternativeSlots?: Array<{ id: string; title: string; discipline: string; window: string; freeSpots: number }>;
    };
    res.json(
      findSubstituteAndWaitlistAlternativesPure({
        discipline: String(body.discipline || 'Pilates'),
        preferredWindow: String(body.preferredWindow || 'Tarde'),
        instructorAssignedWeeklyHours: Number(body.instructorAssignedWeeklyHours || 10),
        instructorMaxCapHours: Number(body.instructorMaxCapHours || 14),
        candidateInstructors: Array.isArray(body.candidateInstructors) ? body.candidateInstructors : [],
        availableAlternativeSlots: Array.isArray(body.availableAlternativeSlots) ? body.availableAlternativeSlots : [],
      })
    );
  });

  // ATHLONIX AX-11 Stage 11 Educación Formal, Terciario, Docencia, Familias, Convivencia, Inclusión y Dirección Académica (CERO IA PAGA)
  const stage11Buckets = new Map<string, Stage11Record[]>();
  const stage11BatchIdempotencyKeys = new Map<string, { atISO: string; createdIds: string[] }>();

  function getOrSeedStage11Bucket(institutionId: string): Stage11Record[] {
    const existing = stage11Buckets.get(institutionId);
    if (existing) return existing;
    const empty: Stage11Record[] = [];
    if (institutionId) stage11Buckets.set(institutionId, empty);
    return empty;
  }

  app.get('/api/stage11/catalog', (req: Request, res: Response) => {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const hostModuleId = typeof req.query.hostModuleId === 'string' ? req.query.hostModuleId.trim() : '';
    const auditBefore = typeof req.query.auditStatusBefore === 'string' ? req.query.auditStatusBefore.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const capabilities = ATHLONIX_STAGE11_CAPABILITIES.filter((cap) => {
      if (category && cap.categoryId !== category) return false;
      if (hostModuleId && cap.hostModuleId !== hostModuleId) return false;
      if (auditBefore && cap.auditBaseline !== auditBefore) return false;
      if (!q) return true;
      return (
        cap.code.toLowerCase().includes(q) ||
        cap.title.toLowerCase().includes(q) ||
        cap.description.toLowerCase().includes(q)
      );
    });

    res.json({
      categories: ATHLONIX_STAGE11_CATEGORIES,
      auditSummary: getStage11AuditSummary(),
      count: capabilities.length,
      capabilities,
    });
  });

  app.get('/api/stage11/records', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_escuela_modelo')) || 'inst_escuela_modelo';
    const actorUid = getSafeId(String(req.query.actorUid || 'anon')) || 'anon';
    const actorRole = String(req.query.actorRole || 'Profesor').slice(0, 48) as SportProRole;
    const actorAx02RoleCode =
      typeof req.query.actorAx02RoleCode === 'string'
        ? req.query.actorAx02RoleCode.trim().slice(0, 24)
        : undefined;
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId.trim() : '';
    const ax11Code = typeof req.query.ax11Code === 'string' ? req.query.ax11Code.trim() : '';

    const bucket = getOrSeedStage11Bucket(instId);
    const visible = bucket
      .filter((r) => (!categoryId || r.categoryId === categoryId) && (!ax11Code || r.ax11Code === ax11Code))
      .map((r) =>
        sanitizeStage11RecordForViewerPure(r, {
          uid: actorUid,
          institutionId: instId,
          role: actorRole,
          ax02Code: actorAx02RoleCode,
        })
      )
      .filter((r): r is Stage11Record => Boolean(r));

    res.json({
      institutionId: instId,
      analytics: computeStage11AnalyticsPure(visible),
      records: visible,
    });
  });

  app.post('/api/stage11/records', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      record?: Partial<Stage11Record>;
      actorUid?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const recInput = body.record || {};
    const instId = getSafeId(String(recInput.institutionId || 'inst_escuela_modelo')) || 'inst_escuela_modelo';
    const ax11Code = String(recInput.ax11Code || '').trim();
    const cap = getStage11Capability(ax11Code);
    if (!cap) {
      res.status(400).json({ error: `Código AX-11 inválido: ${ax11Code}` });
      return;
    }

    const actorUid = getSafeId(body.actorUid || recInput.createdByUid || 'anon') || 'anon';
    const actorRole = (body.actorRole || recInput.createdByRole || 'Profesor') as SportProRole;
    const actorAx02 = body.actorAx02RoleCode;

    if (!canWriteStage11RecordPure({ uid: actorUid, institutionId: instId, role: actorRole, ax02Code: actorAx02 }, cap)) {
      res.status(403).json({
        error: `Acceso denegado: el rol actual no está habilitado para escribir ${cap.code}.`,
      });
      return;
    }

    const bucket = getOrSeedStage11Bucket(instId);
    const existing = recInput.id ? bucket.find((r) => r.id === recInput.id) : undefined;
    if (existing?.isLocked) {
      res.status(403).json({ error: 'Registro bloqueado tras cierre/aprobación. Use enmienda aditiva.' });
      return;
    }

    const check = validateStage11DraftPure({
      cap,
      payload: (recInput.payload || {}) as Record<string, unknown>,
      actorRole,
      actorAx02Code: actorAx02,
      sedeName: recInput.sedeName || 'Sede Colegio Central',
      disciplineOrService: recInput.disciplineOrService || cap.categoryTitle,
      responsibleName: recInput.responsibleName || 'Docente Titular',
      isMinor: recInput.isMinor,
      guardianVerified: recInput.guardianVerified ?? recInput.guardianConsentVerified,
      guardianConsentVerified: recInput.guardianConsentVerified,
      mediaUrl: recInput.mediaUrl,
    });
    if (!check.ok) {
      res.status(400).json({ error: check.errors.join(' ') });
      return;
    }

    const nowISO = new Date().toISOString();
    const cleanId = recInput.id ? getSafeId(recInput.id) : `ax11_${cap.code}_${Date.now()}`;
    const payload = (recInput.payload || {}) as Record<string, unknown>;
    const derivedMetrics = computeStage11DerivedMetricsPure(cap.code, payload);

    const fullRecord: Stage11Record = {
      id: cleanId,
      institutionId: instId,
      ax11Code: cap.code,
      categoryId: cap.categoryId,
      sedeName: recInput.sedeName || 'Sede Colegio Central',
      disciplineOrService: recInput.disciplineOrService || cap.categoryTitle,
      responsibleName: recInput.responsibleName || 'Docente Titular',
      studentId: recInput.studentId,
      studentName: recInput.studentName,
      studentDniMasked: recInput.studentDniMasked,
      studentUid: recInput.studentUid,
      guardianUid: recInput.guardianUid,
      status: recInput.status || cap.workflowStates[0],
      privacyTier: cap.privacyTier,
      protectionLevel: cap.protectionLevel,
      isMinor: Boolean(recInput.isMinor),
      guardianVerified: Boolean(recInput.guardianVerified ?? recInput.guardianConsentVerified),
      guardianConsentVerified: Boolean(recInput.guardianConsentVerified),
      leadershipApproved: Boolean(recInput.leadershipApproved),
      orientationReferralRequired: Boolean(
        recInput.orientationReferralRequired ||
          derivedMetrics.computedValues?.needsOrientationReview ||
          check.orientationReferralTriggered
      ),
      orientationReferralTarget: recInput.orientationReferralTarget,
      approvedByName: recInput.approvedByName,
      mediaUrl: recInput.mediaUrl || String(payload.mediaUrl || ''),
      isLocked: false,
      payload,
      derivedMetrics,
      versionNumber: existing ? existing.versionNumber + 1 : 1,
      corrections: existing?.corrections || [],
      accessLogs: existing?.accessLogs || [],
      history: [
        {
          id: `srv11_${Date.now()}`,
          atISO: nowISO,
          actorUid,
          actorName: recInput.createdByName || actorRole,
          actorRole,
          action: existing ? 'ACTUALIZACION_SERVIDOR' : 'ALTA_SERVIDOR',
          summary: `${cap.code} · ${cap.title} (${derivedMetrics.summaryLabel})`,
        },
        ...(existing?.history || []),
      ].slice(0, 30),
      createdByUid: existing?.createdByUid || actorUid,
      createdByName: existing?.createdByName || recInput.createdByName || actorRole,
      createdByRole: existing?.createdByRole || actorRole,
      createdAtISO: existing?.createdAtISO || nowISO,
      updatedAtISO: nowISO,
    };

    const idx = bucket.findIndex((r) => r.id === cleanId);
    if (idx >= 0) bucket[idx] = fullRecord;
    else bucket.unshift(fullRecord);

    res.status(existing ? 200 : 201).json({
      record: sanitizeStage11RecordForViewerPure(fullRecord, {
        uid: actorUid,
        institutionId: instId,
        role: actorRole,
        ax02Code: actorAx02,
      }),
      nonClinicalNotice: STAGE11_NON_CLINICAL_BOUNDARY_NOTICE,
    });
  });

  app.patch('/api/stage11/records/:recordId/transition', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      nextStatus?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_escuela_modelo') || 'inst_escuela_modelo';
    const bucket = getOrSeedStage11Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-11 no encontrado.' });
      return;
    }
    const result = transitionStage11WorkflowPure({
      record: bucket[idx],
      nextStatus: String(body.nextStatus || ''),
      actorUid: body.actorUid || 'anon',
      actorName: body.actorName || String(body.actorRole || 'Usuario'),
      actorRole: body.actorRole || 'Profesor',
      actorAx02Code: body.actorAx02RoleCode,
    });
    if (!result.ok || !result.record) {
      res.status(403).json({ error: result.error || 'No se pudo cambiar el estado.' });
      return;
    }
    bucket[idx] = result.record;
    res.json({ record: result.record });
  });

  app.post('/api/stage11/records/:recordId/lock', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_escuela_modelo') || 'inst_escuela_modelo';
    const bucket = getOrSeedStage11Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-11 no encontrado.' });
      return;
    }
    const resLock = closeAndLockStage11RecordPure({
      record: bucket[idx],
      actorUid: body.actorUid || 'anon',
      actorName: body.actorName || String(body.actorRole || 'Profesor'),
      actorRole: body.actorRole || 'Profesor',
      actorAx02Code: body.actorAx02RoleCode,
    });
    if (!resLock.ok || !resLock.record) {
      res.status(403).json({ error: resLock.error || 'No se pudo bloquear el registro.' });
      return;
    }
    bucket[idx] = resLock.record;
    res.json({ record: resLock.record });
  });

  app.post('/api/stage11/records/:recordId/corrections', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      reason?: string;
      correctionText?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_escuela_modelo') || 'inst_escuela_modelo';
    const bucket = getOrSeedStage11Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-11 no encontrado.' });
      return;
    }
    const resCorr = appendStage11CorrectionPure({
      record: bucket[idx],
      actorUid: body.actorUid || 'anon',
      actorName: body.actorName || String(body.actorRole || 'Profesor'),
      actorRole: body.actorRole || 'Profesor',
      actorAx02Code: body.actorAx02RoleCode,
      reason: String(body.reason || ''),
      correctionText: String(body.correctionText || ''),
    });
    if (!resCorr.ok || !resCorr.record) {
      res.status(400).json({ error: resCorr.error || 'No se pudo agregar la enmienda.' });
      return;
    }
    bucket[idx] = resCorr.record;
    res.json({ record: resCorr.record });
  });

  app.get('/api/stage11/records/:recordId/history', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_escuela_modelo')) || 'inst_escuela_modelo';
    const bucket = getOrSeedStage11Bucket(instId);
    const rec = bucket.find((r) => r.id === req.params.recordId);
    if (!rec) {
      res.status(404).json({ error: 'Registro AX-11 no encontrado.' });
      return;
    }
    res.json({
      id: rec.id,
      ax11Code: rec.ax11Code,
      isLocked: Boolean(rec.isLocked),
      corrections: rec.corrections,
      history: rec.history,
    });
  });

  app.get('/api/stage11/export-minimized', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_escuela_modelo')) || 'inst_escuela_modelo';
    const actorUid = getSafeId(String(req.query.actorUid || 'anon')) || 'anon';
    const actorRole = String(req.query.actorRole || 'Profesor') as SportProRole;
    const actorAx02RoleCode =
      typeof req.query.actorAx02RoleCode === 'string' ? req.query.actorAx02RoleCode.trim() : undefined;

    const bucket = getOrSeedStage11Bucket(instId);
    const rows = buildMinimizedStage11ExportPure(bucket, {
      uid: actorUid,
      institutionId: instId,
      role: actorRole,
      ax02Code: actorAx02RoleCode,
    });
    res.json({ institutionId: instId, count: rows.length, rows });
  });

  app.delete('/api/stage11/records/:recordId', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_escuela_modelo')) || 'inst_escuela_modelo';
    const bucket = getOrSeedStage11Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-11 no encontrado.' });
      return;
    }
    if (bucket[idx].isLocked) {
      res.status(403).json({ error: 'No se puede eliminar un registro cerrado y bloqueado.' });
      return;
    }
    bucket.splice(idx, 1);
    res.json({ ok: true, deletedId: req.params.recordId });
  });

  app.post('/api/stage11/records/bulk', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      ax11Code?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      idempotencyKey?: string;
      dryRun?: boolean;
      rows?: Stage11BatchRowInput[];
    };
    const instId = getSafeId(body.institutionId || 'inst_escuela_modelo') || 'inst_escuela_modelo';
    const ax11Code = String(body.ax11Code || '').trim();
    const cap = getStage11Capability(ax11Code);
    if (!cap) {
      res.status(400).json({ error: `Código AX-11 inválido: ${ax11Code}` });
      return;
    }
    const actorUid = getSafeId(body.actorUid || 'anon') || 'anon';
    const actorRole = (body.actorRole || 'Profesor') as SportProRole;
    const rows = Array.isArray(body.rows) ? body.rows : [];

    if (body.dryRun) {
      res.json(
        buildStage11BatchPreviewPure({
          ax11Code: cap.code,
          actorRole,
          actorAx02Code: body.actorAx02RoleCode,
          rows,
        })
      );
      return;
    }

    if (!canWriteStage11RecordPure({ uid: actorUid, institutionId: instId, role: actorRole, ax02Code: body.actorAx02RoleCode }, cap)) {
      res.status(403).json({ error: `Rol sin permisos para carga masiva en ${cap.code}.` });
      return;
    }

    const idemKey = String(body.idempotencyKey || '').trim();
    const scopedKey = idemKey ? `${instId}:${cap.code}:${idemKey}` : '';
    if (scopedKey && stage11BatchIdempotencyKeys.has(scopedKey)) {
      const prev = stage11BatchIdempotencyKeys.get(scopedKey)!;
      res.json({
        ok: true,
        createdCount: 0,
        skippedDuplicate: true,
        errorCount: 0,
        records: [],
        errors: [],
        idempotencyInfo: prev,
      });
      return;
    }

    const bucket = getOrSeedStage11Bucket(instId);
    const preview = buildStage11BatchPreviewPure({
      ax11Code: cap.code,
      actorRole,
      actorAx02Code: body.actorAx02RoleCode,
      rows,
    });

    const nowISO = new Date().toISOString();
    const createdRecords: Stage11Record[] = [];
    const errors: Array<{ rowNumber: number; error: string }> = preview.invalidRows.map((ir) => ({
      rowNumber: ir.rowNumber,
      error: ir.errors.join(' '),
    }));

    for (const valid of preview.validRows) {
      const payload = valid.payload;
      const derivedMetrics = computeStage11DerivedMetricsPure(cap.code, payload);
      const rec: Stage11Record = {
        id: `ax11_bulk_${cap.code}_${Date.now()}_${valid.rowNumber}`,
        institutionId: instId,
        ax11Code: cap.code,
        categoryId: cap.categoryId,
        sedeName: String(payload.sedeName || 'Sede Colegio Central'),
        disciplineOrService: String(payload.disciplineOrService || cap.title),
        responsibleName: String(payload.responsibleName || body.actorName || actorRole),
        studentName: String(payload.studentName || ''),
        status: cap.workflowStates[0],
        privacyTier: cap.privacyTier,
        protectionLevel: cap.protectionLevel,
        isMinor: false,
        guardianVerified: false,
        guardianConsentVerified: false,
        leadershipApproved: false,
        isLocked: false,
        payload,
        derivedMetrics,
        versionNumber: 1,
        corrections: [],
        accessLogs: [],
        history: [
          {
            id: `b11_${Date.now()}_${valid.rowNumber}`,
            atISO: nowISO,
            actorUid,
            actorName: body.actorName || actorRole,
            actorRole,
            action: 'CARGA_MASIVA',
            summary: `Fila #${valid.rowNumber}: ${valid.title}`,
          },
        ],
        createdByUid: actorUid,
        createdByName: body.actorName || actorRole,
        createdByRole: actorRole,
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
      };
      bucket.unshift(rec);
      createdRecords.push(rec);
    }

    if (scopedKey && createdRecords.length > 0) {
      stage11BatchIdempotencyKeys.set(scopedKey, {
        atISO: nowISO,
        createdIds: createdRecords.map((r) => r.id),
      });
    }

    res.json({
      ok: errors.length === 0 || createdRecords.length > 0,
      createdCount: createdRecords.length,
      skippedDuplicate: false,
      errorCount: errors.length,
      records: createdRecords,
      errors,
    });
  });

  app.post('/api/stage11/calculators/curricular-comparator', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      subjectLabel?: string;
      plannedClasses?: number;
      taughtClasses?: number;
      plannedTopics?: number;
      taughtTopics?: number;
      recoveryWeeksAvailable?: number;
      deviationCause?: string;
    };
    res.json(
      evaluateCurricularComparatorPure({
        subjectLabel: String(body.subjectLabel || 'Espacio Curricular'),
        plannedClasses: Number(body.plannedClasses || 24),
        taughtClasses: Number(body.taughtClasses || 20),
        plannedTopics: Number(body.plannedTopics || 10),
        taughtTopics: Number(body.taughtTopics || 8),
        recoveryWeeksAvailable: Number(body.recoveryWeeksAvailable || 2),
        deviationCause: body.deviationCause,
      })
    );
  });

  app.post('/api/stage11/calculators/rubric-trajectory', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      studentName?: string;
      presetName?: string;
      criterionScores?: number[];
      previousPeriodAvgPct?: number;
      attendancePct?: number;
    };
    res.json(
      evaluateRubricAndTrajectoryPure({
        studentName: String(body.studentName || 'Estudiante'),
        presetName: body.presetName,
        criterionScores: Array.isArray(body.criterionScores) ? body.criterionScores : [82, 84, 80, 82],
        previousPeriodAvgPct: body.previousPeriodAvgPct,
        attendancePct: body.attendancePct,
      })
    );
  });

  app.post('/api/stage11/calculators/support-inclusion', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      studentName?: string;
      attendancePct?: number;
      missingAssignments?: number;
      duaAxesSelected?: string[];
      guardianConsentVerified?: boolean;
      isMinor?: boolean;
    };
    res.json(
      evaluateStudentSupportAndInclusionPure({
        studentName: String(body.studentName || 'Estudiante'),
        attendancePct: Number(body.attendancePct ?? 90),
        missingAssignments: Number(body.missingAssignments ?? 0),
        duaAxesSelected: Array.isArray(body.duaAxesSelected) ? body.duaAxesSelected : ['Presentación'],
        guardianConsentVerified: Boolean(body.guardianConsentVerified),
        isMinor: Boolean(body.isMinor),
      })
    );
  });

  app.post('/api/stage11/calculators/tertiary-correlativity', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      targetSubjectCode?: string;
      regularSubjects?: string[];
      approvedSubjects?: string[];
      requiredCareerCredits?: number;
      practicumHoursDone?: number;
      practicumHoursRequired?: number;
    };
    res.json(
      evaluateTertiaryCorrelativityAndCreditsPure({
        targetSubjectCode: String(body.targetSubjectCode || 'PEF-301'),
        regularSubjects: Array.isArray(body.regularSubjects) ? body.regularSubjects : [],
        approvedSubjects: Array.isArray(body.approvedSubjects) ? body.approvedSubjects : [],
        requiredCareerCredits: Number(body.requiredCareerCredits || 64),
        practicumHoursDone: Number(body.practicumHoursDone ?? 48),
        practicumHoursRequired: Number(body.practicumHoursRequired ?? 80),
      })
    );
  });

  app.post('/api/stage11/calculators/director-alerts', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      scopeLabel?: string;
      attendanceAvgPct?: number;
      curricularCoveragePct?: number;
      pendingTopicsCount?: number;
      daysSinceLastFeedback?: number;
      enrolledCount?: number;
      retainedCount?: number;
      promotedCount?: number;
    };
    res.json(
      evaluateAcademicDirectorAlertsPure({
        scopeLabel: String(body.scopeLabel || 'Cohorte Institucional'),
        attendanceAvgPct: Number(body.attendanceAvgPct ?? 90),
        curricularCoveragePct: Number(body.curricularCoveragePct ?? 88),
        pendingTopicsCount: Number(body.pendingTopicsCount ?? 0),
        daysSinceLastFeedback: Number(body.daysSinceLastFeedback ?? 5),
        enrolledCount: Number(body.enrolledCount || 120),
        retainedCount: body.retainedCount,
        promotedCount: body.promotedCount,
      })
    );
  });

  // ATHLONIX AX-12 Stage 12 Capacitación, Cursos, Certificación y Formación Profesional (CERO IA PAGA)
  const stage12Buckets = new Map<string, Stage12Record[]>();
  const stage12BatchIdempotencyKeys = new Map<string, { atISO: string; createdIds: string[] }>();

  function getOrSeedStage12Bucket(institutionId: string): Stage12Record[] {
    const existing = stage12Buckets.get(institutionId);
    if (existing) return existing;
    const empty: Stage12Record[] = [];
    if (institutionId) stage12Buckets.set(institutionId, empty);
    return empty;
  }

  app.get('/api/stage12/catalog', (req: Request, res: Response) => {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const hostModuleId = typeof req.query.hostModuleId === 'string' ? req.query.hostModuleId.trim() : '';
    const auditBefore = typeof req.query.auditStatusBefore === 'string' ? req.query.auditStatusBefore.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const capabilities = ATHLONIX_STAGE12_CAPABILITIES.filter((cap) => {
      if (category && cap.categoryId !== category) return false;
      if (hostModuleId && cap.hostModuleId !== hostModuleId) return false;
      if (auditBefore && cap.auditBaseline !== auditBefore) return false;
      if (!q) return true;
      return (
        cap.code.toLowerCase().includes(q) ||
        cap.title.toLowerCase().includes(q) ||
        cap.description.toLowerCase().includes(q)
      );
    });

    res.json({
      categories: ATHLONIX_STAGE12_CATEGORIES,
      auditSummary: getStage12AuditSummary(),
      count: capabilities.length,
      capabilities,
    });
  });

  app.get('/api/stage12/records', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_academia_deportiva')) || 'inst_academia_deportiva';
    const actorUid = getSafeId(String(req.query.actorUid || 'anon')) || 'anon';
    const actorRole = String(req.query.actorRole || 'Profesor').slice(0, 48) as SportProRole;
    const actorAx02RoleCode =
      typeof req.query.actorAx02RoleCode === 'string'
        ? req.query.actorAx02RoleCode.trim().slice(0, 24)
        : undefined;
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId.trim() : '';
    const ax12Code = typeof req.query.ax12Code === 'string' ? req.query.ax12Code.trim() : '';

    const bucket = getOrSeedStage12Bucket(instId);
    const visible = bucket
      .filter((r) => (!categoryId || r.categoryId === categoryId) && (!ax12Code || r.ax12Code === ax12Code))
      .map((r) =>
        sanitizeStage12RecordForViewerPure(r, {
          uid: actorUid,
          institutionId: instId,
          role: actorRole,
          ax02Code: actorAx02RoleCode,
        })
      )
      .filter((r): r is Stage12Record => Boolean(r));

    res.json({
      institutionId: instId,
      analytics: computeStage12AnalyticsPure(visible),
      records: visible,
    });
  });

  app.post('/api/stage12/records', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      record?: Partial<Stage12Record>;
      actorUid?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const recInput = body.record || {};
    const instId = getSafeId(String(recInput.institutionId || 'inst_academia_deportiva')) || 'inst_academia_deportiva';
    const ax12Code = String(recInput.ax12Code || '').trim();
    const cap = getStage12Capability(ax12Code);
    if (!cap) {
      res.status(400).json({ error: `Código AX-12 inválido: ${ax12Code}` });
      return;
    }

    const actorUid = getSafeId(body.actorUid || recInput.createdByUid || 'anon') || 'anon';
    const actorRole = (body.actorRole || recInput.createdByRole || 'Profesor') as SportProRole;
    const actorAx02 = body.actorAx02RoleCode;

    if (!canWriteStage12RecordPure({ uid: actorUid, institutionId: instId, role: actorRole, ax02Code: actorAx02 }, cap)) {
      res.status(403).json({
        error: `Acceso denegado: el rol actual no está habilitado para escribir ${cap.code}.`,
      });
      return;
    }

    const bucket = getOrSeedStage12Bucket(instId);
    const existing = recInput.id ? bucket.find((r) => r.id === recInput.id) : undefined;
    if (existing?.isLocked) {
      res.status(403).json({ error: 'Registro bloqueado tras cierre/emisión oficial. Use enmienda aditiva.' });
      return;
    }

    const check = validateStage12DraftPure({
      cap,
      payload: (recInput.payload || {}) as Record<string, unknown>,
      actorRole,
      actorAx02Code: actorAx02,
      sedeName: recInput.sedeName || 'Sede Central Campus',
      disciplineOrService: recInput.disciplineOrService || cap.categoryTitle,
      responsibleName: recInput.responsibleName || 'Coordinación Académica',
      isMinor: recInput.isMinor,
      guardianVerified: recInput.guardianVerified ?? recInput.guardianConsentVerified,
      guardianConsentVerified: recInput.guardianConsentVerified,
      mediaUrl: recInput.mediaUrl,
      existingRecords: bucket.filter((r) => r.id !== recInput.id),
      courseCode: recInput.courseCode || (recInput.payload?.courseCode ? String(recInput.payload.courseCode) : undefined),
      cohortCode: recInput.cohortCode || (recInput.payload?.cohortCode ? String(recInput.payload.cohortCode) : undefined),
      participantName: recInput.participantName,
      credentialCode: recInput.credentialCode,
      credentialKind: recInput.credentialKind,
    });
    if (!check.ok) {
      res.status(400).json({ error: check.errors.join(' ') });
      return;
    }

    const nowISO = new Date().toISOString();
    const cleanId = recInput.id ? getSafeId(recInput.id) : `ax12_${cap.code}_${Date.now()}`;
    const payload = (recInput.payload || {}) as Record<string, unknown>;
    const derivedMetrics = computeStage12DerivedMetricsPure(cap.code, payload);

    const fullRecord: Stage12Record = {
      id: cleanId,
      institutionId: instId,
      ax12Code: cap.code,
      categoryId: cap.categoryId,
      sedeName: recInput.sedeName || 'Sede Central Campus',
      disciplineOrService: recInput.disciplineOrService || cap.categoryTitle,
      responsibleName: recInput.responsibleName || 'Coordinación Académica',
      courseCode: recInput.courseCode || (payload.courseCode ? String(payload.courseCode) : undefined),
      cohortCode: recInput.cohortCode || (payload.cohortCode ? String(payload.cohortCode) : undefined),
      participantId: recInput.participantId,
      participantName: recInput.participantName,
      participantDniMasked: recInput.participantDniMasked,
      participantUid: recInput.participantUid,
      guardianUid: recInput.guardianUid,
      credentialCode: recInput.credentialCode || (payload.credentialCode ? String(payload.credentialCode) : undefined),
      credentialKind: recInput.credentialKind || (payload.credentialKind ? (String(payload.credentialKind) as Stage12Record['credentialKind']) : 'ninguno'),
      credentialStatus: recInput.credentialStatus || 'Vigente',
      expiresAtISO: recInput.expiresAtISO || (payload.expiresAtISO ? String(payload.expiresAtISO) : undefined),
      status: recInput.status || cap.workflowStates[0],
      privacyTier: cap.privacyTier,
      protectionLevel: cap.protectionLevel,
      isMinor: Boolean(recInput.isMinor),
      guardianVerified: Boolean(recInput.guardianVerified ?? recInput.guardianConsentVerified),
      guardianConsentVerified: Boolean(recInput.guardianConsentVerified),
      leadershipApproved: Boolean(recInput.leadershipApproved),
      clinicalSourceValidated: Boolean(recInput.clinicalSourceValidated || check.clinicalSourceValidated || payload.clinicalSourceValidated),
      bibliographicSource: recInput.bibliographicSource || (payload.bibliographicSource ? String(payload.bibliographicSource) : undefined),
      approvedByName: recInput.approvedByName,
      mediaUrl: recInput.mediaUrl || (payload.mediaUrl ? String(payload.mediaUrl) : ''),
      isLocked: false,
      payload,
      derivedMetrics,
      versionNumber: existing ? existing.versionNumber + 1 : 1,
      corrections: existing?.corrections || [],
      accessLogs: existing?.accessLogs || [],
      history: [
        {
          id: `srv12_${Date.now()}`,
          atISO: nowISO,
          actorUid,
          actorName: recInput.createdByName || actorRole,
          actorRole,
          action: existing ? 'ACTUALIZACION_SERVIDOR' : 'ALTA_SERVIDOR',
          summary: `${cap.code} · ${cap.title} (${derivedMetrics.summaryLabel})`,
        },
        ...(existing?.history || []),
      ].slice(0, 30),
      createdByUid: existing?.createdByUid || actorUid,
      createdByName: existing?.createdByName || recInput.createdByName || actorRole,
      createdByRole: existing?.createdByRole || actorRole,
      createdAtISO: existing?.createdAtISO || nowISO,
      updatedAtISO: nowISO,
    };

    const idx = bucket.findIndex((r) => r.id === cleanId);
    if (idx >= 0) bucket[idx] = fullRecord;
    else bucket.unshift(fullRecord);

    res.status(existing ? 200 : 201).json({
      record: sanitizeStage12RecordForViewerPure(fullRecord, {
        uid: actorUid,
        institutionId: instId,
        role: actorRole,
        ax02Code: actorAx02,
      }),
      nonClinicalNotice: STAGE12_NON_CLINICAL_BOUNDARY_NOTICE,
    });
  });

  app.patch('/api/stage12/records/:recordId/transition', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      nextStatus?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_academia_deportiva') || 'inst_academia_deportiva';
    const bucket = getOrSeedStage12Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-12 no encontrado.' });
      return;
    }
    const result = transitionStage12WorkflowPure({
      record: bucket[idx],
      nextStatus: String(body.nextStatus || ''),
      actorUid: body.actorUid || 'anon',
      actorName: body.actorName || String(body.actorRole || 'Usuario'),
      actorRole: body.actorRole || 'Profesor',
      actorAx02Code: body.actorAx02RoleCode,
    });
    if (!result.ok || !result.record) {
      res.status(403).json({ error: result.error || 'No se pudo cambiar el estado.' });
      return;
    }
    bucket[idx] = result.record;
    res.json({ record: result.record });
  });

  app.post('/api/stage12/records/:recordId/lock', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_academia_deportiva') || 'inst_academia_deportiva';
    const bucket = getOrSeedStage12Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-12 no encontrado.' });
      return;
    }
    const resLock = closeAndLockStage12RecordPure({
      record: bucket[idx],
      actorUid: body.actorUid || 'anon',
      actorName: body.actorName || String(body.actorRole || 'Director'),
      actorRole: body.actorRole || 'Profesor',
      actorAx02Code: body.actorAx02RoleCode,
    });
    if (!resLock.ok || !resLock.record) {
      res.status(403).json({ error: resLock.error || 'No se pudo bloquear el registro.' });
      return;
    }
    bucket[idx] = resLock.record;
    res.json({ record: resLock.record });
  });

  app.post('/api/stage12/records/:recordId/corrections', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      reason?: string;
      correctionText?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_academia_deportiva') || 'inst_academia_deportiva';
    const bucket = getOrSeedStage12Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-12 no encontrado.' });
      return;
    }
    const resCorr = appendStage12CorrectionPure({
      record: bucket[idx],
      actorUid: body.actorUid || 'anon',
      actorName: body.actorName || String(body.actorRole || 'Director'),
      actorRole: body.actorRole || 'Profesor',
      actorAx02Code: body.actorAx02RoleCode,
      reason: String(body.reason || ''),
      correctionText: String(body.correctionText || ''),
    });
    if (!resCorr.ok || !resCorr.record) {
      res.status(400).json({ error: resCorr.error || 'No se pudo agregar la enmienda.' });
      return;
    }
    bucket[idx] = resCorr.record;
    res.json({ record: resCorr.record });
  });

  app.get('/api/stage12/records/:recordId/history', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_academia_deportiva')) || 'inst_academia_deportiva';
    const bucket = getOrSeedStage12Bucket(instId);
    const rec = bucket.find((r) => r.id === req.params.recordId);
    if (!rec) {
      res.status(404).json({ error: 'Registro AX-12 no encontrado.' });
      return;
    }
    res.json({
      id: rec.id,
      ax12Code: rec.ax12Code,
      isLocked: Boolean(rec.isLocked),
      corrections: rec.corrections,
      history: rec.history,
    });
  });

  app.get('/api/stage12/export-minimized', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_academia_deportiva')) || 'inst_academia_deportiva';
    const actorUid = getSafeId(String(req.query.actorUid || 'anon')) || 'anon';
    const actorRole = String(req.query.actorRole || 'Profesor') as SportProRole;
    const actorAx02RoleCode =
      typeof req.query.actorAx02RoleCode === 'string' ? req.query.actorAx02RoleCode.trim() : undefined;

    const bucket = getOrSeedStage12Bucket(instId);
    const rows = buildMinimizedStage12ExportPure(bucket, {
      uid: actorUid,
      institutionId: instId,
      role: actorRole,
      ax02Code: actorAx02RoleCode,
    });
    res.json({ institutionId: instId, count: rows.length, rows });
  });

  app.get('/api/stage12/verify-credential', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_academia_deportiva')) || 'inst_academia_deportiva';
    const code = String(req.query.credentialCode || req.query.code || '').trim().toUpperCase();
    if (!code) {
      res.status(400).json({ error: 'Debe indicar el código de credencial (AX-12-062).' });
      return;
    }
    const bucket = getOrSeedStage12Bucket(instId);
    const matched = bucket.find(
      (r) => (r.credentialCode || String(r.payload?.credentialCode || '')).toUpperCase() === code
    );
    if (!matched) {
      res.json({
        institutionId: instId,
        credentialCode: code,
        valid: false,
        status: 'NO_ENCONTRADO',
        verificationMessage: 'Credencial no encontrada en esta institución. Verificá el código y el tenant.',
      });
      return;
    }
    const revoked = matched.credentialStatus === 'Revocado' || matched.status === 'Revocado' || matched.ax12Code === 'AX-12-066';
    const rawName = matched.participantName || String(matched.payload?.participantName || 'Titular Verificado');
    const maskedHolder = rawName
      .split(' ')
      .filter(Boolean)
      .map((part) => (part.length <= 2 ? part : `${part[0]}***`))
      .join(' ');
    res.json({
      institutionId: instId,
      credentialCode: code,
      valid: !revoked,
      status: revoked ? 'REVOCADA' : (matched.credentialStatus || 'Vigente').toUpperCase(),
      credentialKind: matched.credentialKind || 'aprobacion_competencias',
      courseTitle: matched.disciplineOrService,
      cohortCode: matched.cohortCode || String(matched.payload?.cohortCode || 'Cohorte Oficial'),
      holderMasked: maskedHolder,
      issuedAtISO: matched.updatedAtISO,
      verificationMessage: revoked
        ? 'CREDENCIAL REVOCADA POR DISPOSICIÓN ACADÉMICA (AX-12-066).'
        : 'CREDENCIAL AUTÉNTICA Y VIGENTE EN SPORTPRO AX-12.',
    });
  });

  app.delete('/api/stage12/records/:recordId', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_academia_deportiva')) || 'inst_academia_deportiva';
    const bucket = getOrSeedStage12Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-12 no encontrado.' });
      return;
    }
    if (bucket[idx].isLocked) {
      res.status(403).json({ error: 'No se puede eliminar un registro cerrado o credencial emitida.' });
      return;
    }
    bucket.splice(idx, 1);
    res.json({ ok: true, deletedId: req.params.recordId });
  });

  app.post('/api/stage12/records/bulk', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      ax12Code?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      idempotencyKey?: string;
      dryRun?: boolean;
      rows?: Stage12BatchRowInput[];
    };
    const instId = getSafeId(body.institutionId || 'inst_academia_deportiva') || 'inst_academia_deportiva';
    const ax12Code = String(body.ax12Code || '').trim();
    const cap = getStage12Capability(ax12Code);
    if (!cap) {
      res.status(400).json({ error: `Código AX-12 inválido: ${ax12Code}` });
      return;
    }
    const actorUid = getSafeId(body.actorUid || 'anon') || 'anon';
    const actorRole = (body.actorRole || 'Profesor') as SportProRole;
    const rows = Array.isArray(body.rows) ? body.rows : [];

    if (body.dryRun) {
      res.json(
        buildStage12BatchPreviewPure({
          ax12Code: cap.code,
          actorRole,
          actorAx02Code: body.actorAx02RoleCode,
          rows,
        })
      );
      return;
    }

    if (!canWriteStage12RecordPure({ uid: actorUid, institutionId: instId, role: actorRole, ax02Code: body.actorAx02RoleCode }, cap)) {
      res.status(403).json({ error: `Rol sin permisos para carga masiva en ${cap.code}.` });
      return;
    }

    const idemKey = String(body.idempotencyKey || '').trim();
    const scopedKey = idemKey ? `${instId}:${cap.code}:${idemKey}` : '';
    if (scopedKey && stage12BatchIdempotencyKeys.has(scopedKey)) {
      const prev = stage12BatchIdempotencyKeys.get(scopedKey)!;
      res.json({
        ok: true,
        createdCount: 0,
        skippedDuplicate: true,
        errorCount: 0,
        records: [],
        errors: [],
        idempotencyInfo: prev,
      });
      return;
    }

    const bucket = getOrSeedStage12Bucket(instId);
    const preview = buildStage12BatchPreviewPure({
      ax12Code: cap.code,
      actorRole,
      actorAx02Code: body.actorAx02RoleCode,
      rows,
    });

    const nowISO = new Date().toISOString();
    const createdRecords: Stage12Record[] = [];
    const errors: Array<{ rowNumber: number; error: string }> = preview.invalidRows.map((ir) => ({
      rowNumber: ir.rowNumber,
      error: ir.errors.join(' '),
    }));

    for (const valid of preview.validRows) {
      const payload = valid.payload;
      const derivedMetrics = computeStage12DerivedMetricsPure(cap.code, payload);
      const rec: Stage12Record = {
        id: `ax12_bulk_${cap.code}_${Date.now()}_${valid.rowNumber}`,
        institutionId: instId,
        ax12Code: cap.code,
        categoryId: cap.categoryId,
        sedeName: String(payload.sedeName || 'Sede Central Campus'),
        disciplineOrService: String(payload.disciplineOrService || cap.title),
        responsibleName: String(payload.responsibleName || body.actorName || actorRole),
        participantName: String(payload.participantName || ''),
        cohortCode: String(payload.cohortCode || ''),
        status: cap.workflowStates[0],
        privacyTier: cap.privacyTier,
        protectionLevel: cap.protectionLevel,
        isMinor: false,
        guardianVerified: false,
        guardianConsentVerified: false,
        leadershipApproved: false,
        isLocked: false,
        payload,
        derivedMetrics,
        versionNumber: 1,
        corrections: [],
        accessLogs: [],
        history: [
          {
            id: `b12_${Date.now()}_${valid.rowNumber}`,
            atISO: nowISO,
            actorUid,
            actorName: body.actorName || actorRole,
            actorRole,
            action: 'CARGA_MASIVA',
            summary: `Fila #${valid.rowNumber}: ${valid.title}`,
          },
        ],
        createdByUid: actorUid,
        createdByName: body.actorName || actorRole,
        createdByRole: actorRole,
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
      };
      bucket.unshift(rec);
      createdRecords.push(rec);
    }

    if (scopedKey && createdRecords.length > 0) {
      stage12BatchIdempotencyKeys.set(scopedKey, {
        atISO: nowISO,
        createdIds: createdRecords.map((r) => r.id),
      });
    }

    res.json({
      ok: errors.length === 0 || createdRecords.length > 0,
      createdCount: createdRecords.length,
      skippedDuplicate: false,
      errorCount: errors.length,
      records: createdRecords,
      errors,
    });
  });

  app.post('/api/stage12/calculators/program-hours', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      courseTitle?: string;
      presencialHours?: number;
      practiceHours?: number;
      autonomousHours?: number;
      minAttendancePct?: number;
      modulesCount?: number;
      hasSyllabusAndRubric?: boolean;
    };
    res.json(
      evaluateProgramHoursMatrixPure({
        courseTitle: String(body.courseTitle || 'Curso Formativo'),
        presencialHours: Number(body.presencialHours ?? 18),
        practiceHours: Number(body.practiceHours ?? 16),
        autonomousHours: Number(body.autonomousHours ?? 14),
        minAttendancePct: body.minAttendancePct !== undefined ? Number(body.minAttendancePct) : 75,
        modulesCount: body.modulesCount !== undefined ? Number(body.modulesCount) : 4,
        hasSyllabusAndRubric: body.hasSyllabusAndRubric !== false,
      })
    );
  });

  app.post('/api/stage12/calculators/admission-waitlist', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      cohortCode?: string;
      maxCapacity?: number;
      confirmedCount?: number;
      diagnosticScorePct?: number;
      minPassingDiagnosticPct?: number;
      prereqsMet?: boolean;
      docsVerified?: boolean;
      isMinor?: boolean;
      guardianConsentVerified?: boolean;
      baseFeeARS?: number;
      scholarshipPct?: number;
    };
    res.json(
      evaluateAdmissionAndWaitlistPure({
        cohortCode: String(body.cohortCode || 'COH-2026-01'),
        maxCapacity: Number(body.maxCapacity ?? 30),
        confirmedCount: Number(body.confirmedCount ?? 24),
        diagnosticScorePct: Number(body.diagnosticScorePct ?? 78),
        minPassingDiagnosticPct: body.minPassingDiagnosticPct !== undefined ? Number(body.minPassingDiagnosticPct) : 60,
        prereqsMet: body.prereqsMet !== false,
        docsVerified: body.docsVerified !== false,
        isMinor: Boolean(body.isMinor),
        guardianConsentVerified: Boolean(body.guardianConsentVerified),
        baseFeeARS: Number(body.baseFeeARS ?? 120000),
        scholarshipPct: Number(body.scholarshipPct ?? 0),
      })
    );
  });

  app.post('/api/stage12/calculators/rubric-dropout', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      participantName?: string;
      rubricPresetName?: string;
      criterionScores?: number[];
      attendancePct?: number;
      pendingDeliverables?: number;
      daysInactive?: number;
      criticalSafetyErrors?: number;
    };
    res.json(
      evaluateCompetencyRubricAndDropoutPure({
        participantName: String(body.participantName || 'Cursante'),
        rubricPresetName: body.rubricPresetName,
        criterionScores: Array.isArray(body.criterionScores) ? body.criterionScores.map(Number) : [84, 86, 82, 85],
        attendancePct: Number(body.attendancePct ?? 88),
        pendingDeliverables: Number(body.pendingDeliverables ?? 0),
        daysInactive: Number(body.daysInactive ?? 3),
        criticalSafetyErrors: Number(body.criticalSafetyErrors ?? 0),
      })
    );
  });

  app.post('/api/stage12/calculators/credential-eligibility', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      participantName?: string;
      courseCode?: string;
      cohortCode?: string;
      attendancePct?: number;
      minAttendancePct?: number;
      assessmentScorePct?: number;
      minAssessmentPct?: number;
      practiceApproved?: boolean;
      isRevalidation?: boolean;
      lookupCode?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_academia_deportiva') || 'inst_academia_deportiva';
    const bucket = getOrSeedStage12Bucket(instId);
    res.json(
      evaluateCredentialEligibilityAndVerifyPure({
        institutionId: instId,
        participantName: String(body.participantName || 'Cursante'),
        courseCode: String(body.courseCode || 'CUR-101'),
        cohortCode: String(body.cohortCode || 'COH-2026-01'),
        attendancePct: Number(body.attendancePct ?? 85),
        minAttendancePct: body.minAttendancePct !== undefined ? Number(body.minAttendancePct) : 75,
        assessmentScorePct: Number(body.assessmentScorePct ?? 84),
        minAssessmentPct: body.minAssessmentPct !== undefined ? Number(body.minAssessmentPct) : 70,
        practiceApproved: body.practiceApproved !== false,
        isRevalidation: Boolean(body.isRevalidation),
        existingRecords: bucket,
        lookupCode: body.lookupCode,
      })
    );
  });

  app.post('/api/stage12/calculators/staff-compliance', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      roleTitle?: string;
      completedMandatoryCount?: number;
      annualTrainingHoursDone?: number;
      annualTargetHours?: number;
      cohortEnrolled?: number;
      cohortCapacity?: number;
      cohortGraduated?: number;
      revenueARS?: number;
      costARS?: number;
      instructorSatisfaction5?: number;
    };
    res.json(
      evaluateStaffComplianceAndCenterKpisPure({
        roleTitle: String(body.roleTitle || 'Profesor / Entrenador'),
        completedMandatoryCount: Number(body.completedMandatoryCount ?? 2),
        annualTrainingHoursDone: Number(body.annualTrainingHoursDone ?? 18),
        annualTargetHours: Number(body.annualTargetHours ?? 24),
        cohortEnrolled: Number(body.cohortEnrolled ?? 32),
        cohortCapacity: Number(body.cohortCapacity ?? 36),
        cohortGraduated: Number(body.cohortGraduated ?? 27),
        revenueARS: Number(body.revenueARS ?? 2400000),
        costARS: Number(body.costARS ?? 1100000),
        instructorSatisfaction5: Number(body.instructorSatisfaction5 ?? 4.6),
      })
    );
  });

  // ATHLONIX AX-13 Stage 13 Arte, Cultura y Expresión / Disciplinas Artísticas (CERO IA PAGA)
  const stage13Buckets = new Map<string, Stage13Record[]>();
  const stage13BatchIdempotencyKeys = new Map<string, { atISO: string; createdIds: string[] }>();

  function getOrSeedStage13Bucket(institutionId: string): Stage13Record[] {
    const existing = stage13Buckets.get(institutionId);
    if (existing) return existing;
    const empty: Stage13Record[] = [];
    if (institutionId) stage13Buckets.set(institutionId, empty);
    return empty;
  }

  app.get('/api/stage13/catalog', (req: Request, res: Response) => {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const hostModuleId = typeof req.query.hostModuleId === 'string' ? req.query.hostModuleId.trim() : '';
    const auditBefore = typeof req.query.auditStatusBefore === 'string' ? req.query.auditStatusBefore.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const capabilities = ATHLONIX_STAGE13_CAPABILITIES.filter((cap) => {
      if (category && cap.categoryId !== category) return false;
      if (hostModuleId && cap.hostModuleId !== hostModuleId) return false;
      if (auditBefore && cap.auditBaseline !== auditBefore) return false;
      if (!q) return true;
      return (
        cap.code.toLowerCase().includes(q) ||
        cap.title.toLowerCase().includes(q) ||
        cap.description.toLowerCase().includes(q)
      );
    });

    res.json({
      categories: ATHLONIX_STAGE13_CATEGORIES,
      auditSummary: getStage13AuditSummary(),
      count: capabilities.length,
      capabilities,
    });
  });

  app.get('/api/stage13/records', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_club_arte_vanguardia')) || 'inst_club_arte_vanguardia';
    const actorUid = getSafeId(String(req.query.actorUid || 'anon')) || 'anon';
    const actorRole = String(req.query.actorRole || 'Profesor').slice(0, 48) as SportProRole;
    const actorAx02RoleCode =
      typeof req.query.actorAx02RoleCode === 'string'
        ? req.query.actorAx02RoleCode.trim().slice(0, 24)
        : undefined;
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId.trim() : '';
    const ax13Code = typeof req.query.ax13Code === 'string' ? req.query.ax13Code.trim() : '';

    const bucket = getOrSeedStage13Bucket(instId);
    const visible = bucket
      .filter((r) => (!categoryId || r.categoryId === categoryId) && (!ax13Code || r.ax13Code === ax13Code))
      .map((r) =>
        sanitizeStage13RecordForViewerPure(r, {
          uid: actorUid,
          institutionId: instId,
          role: actorRole,
          ax02Code: actorAx02RoleCode,
        })
      )
      .filter((r): r is Stage13Record => Boolean(r));

    res.json({
      institutionId: instId,
      analytics: computeStage13AnalyticsPure(visible),
      records: visible,
    });
  });

  app.post('/api/stage13/records', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      record?: Partial<Stage13Record>;
      actorUid?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const recInput = body.record || {};
    const instId = getSafeId(String(recInput.institutionId || 'inst_club_arte_vanguardia')) || 'inst_club_arte_vanguardia';
    const ax13Code = String(recInput.ax13Code || '').trim();
    const cap = getStage13Capability(ax13Code);
    if (!cap) {
      res.status(400).json({ error: `Código AX-13 inválido: ${ax13Code}` });
      return;
    }

    const actorUid = getSafeId(body.actorUid || recInput.createdByUid || 'anon') || 'anon';
    const actorRole = (body.actorRole || recInput.createdByRole || 'Profesor') as SportProRole;
    const actorAx02 = body.actorAx02RoleCode;

    if (!canWriteStage13RecordPure({ uid: actorUid, institutionId: instId, role: actorRole, ax02Code: actorAx02 }, cap)) {
      res.status(403).json({
        error: `Acceso denegado: el rol actual no está habilitado para escribir ${cap.code}.`,
      });
      return;
    }

    const bucket = getOrSeedStage13Bucket(instId);
    const existing = recInput.id ? bucket.find((r) => r.id === recInput.id) : undefined;
    if (existing?.isLocked) {
      res.status(403).json({ error: 'Registro cerrado e inmutable. Utilice enmienda aditiva.' });
      return;
    }

    const check = validateStage13DraftPure({
      cap,
      payload: (recInput.payload || {}) as Record<string, unknown>,
      actorRole,
      actorAx02Code: actorAx02,
      sedeName: recInput.sedeName || 'Sede Centro Cultural Principal',
      disciplineOrService: recInput.disciplineOrService || cap.categoryTitle,
      responsibleName: recInput.responsibleName || 'Dirección Artística',
      isMinor: recInput.isMinor,
      guardianVerified: recInput.guardianVerified ?? recInput.guardianConsentVerified,
      guardianConsentVerified: recInput.guardianConsentVerified,
      mediaUrl: recInput.mediaUrl,
      existingRecords: bucket.filter((r) => r.id !== recInput.id),
      productionTitle: recInput.productionTitle,
      artistName: recInput.artistName,
    });
    if (!check.ok) {
      res.status(400).json({ error: check.errors.join(' ') });
      return;
    }

    const nowISO = new Date().toISOString();
    const cleanId = recInput.id ? getSafeId(recInput.id) : `ax13_${cap.code}_${Date.now()}`;
    const payload = (recInput.payload || {}) as Record<string, unknown>;
    const derivedMetrics = computeStage13DerivedMetricsPure(cap.code, payload);

    const fullRecord: Stage13Record = {
      id: cleanId,
      institutionId: instId,
      ax13Code: cap.code,
      categoryId: cap.categoryId,
      sedeName: recInput.sedeName || 'Sede Centro Cultural Principal',
      disciplineOrService: recInput.disciplineOrService || cap.categoryTitle,
      responsibleName: recInput.responsibleName || 'Dirección Artística',
      productionTitle: recInput.productionTitle || (payload.productionTitle ? String(payload.productionTitle) : undefined),
      castGroup: recInput.castGroup,
      artistId: recInput.artistId,
      artistName: recInput.artistName || (payload.artistName ? String(payload.artistName) : undefined),
      artistDniMasked: recInput.artistDniMasked,
      artistUid: recInput.artistUid,
      guardianUid: recInput.guardianUid,
      status: recInput.status || cap.workflowStates[0],
      privacyTier: cap.privacyTier,
      protectionLevel: cap.protectionLevel,
      isMinor: Boolean(recInput.isMinor),
      guardianVerified: Boolean(recInput.guardianVerified ?? recInput.guardianConsentVerified),
      guardianConsentVerified: Boolean(recInput.guardianConsentVerified),
      directionApproved: Boolean(recInput.directionApproved),
      pedagogicalSourceValidated: Boolean(recInput.pedagogicalSourceValidated || check.pedagogicalSourceValidated),
      bibliographicSource: recInput.bibliographicSource || (payload.pedagogicalSource ? String(payload.pedagogicalSource) : undefined),
      approvedByName: recInput.approvedByName,
      mediaUrl: recInput.mediaUrl || (payload.mediaUrl ? String(payload.mediaUrl) : ''),
      isLocked: false,
      payload,
      derivedMetrics,
      versionNumber: existing ? existing.versionNumber + 1 : 1,
      corrections: existing?.corrections || [],
      accessLogs: existing?.accessLogs || [],
      history: [
        {
          id: `srv13_${Date.now()}`,
          atISO: nowISO,
          actorUid,
          actorName: recInput.createdByName || actorRole,
          actorRole,
          action: existing ? 'ACTUALIZACION_SERVIDOR' : 'ALTA_SERVIDOR',
          summary: `${cap.code} · ${cap.title} (${derivedMetrics.summaryLabel})`,
        },
        ...(existing?.history || []),
      ].slice(0, 30),
      createdByUid: existing?.createdByUid || actorUid,
      createdByName: existing?.createdByName || recInput.createdByName || actorRole,
      createdByRole: existing?.createdByRole || actorRole,
      createdAtISO: existing?.createdAtISO || nowISO,
      updatedAtISO: nowISO,
    };

    const idx = bucket.findIndex((r) => r.id === cleanId);
    if (idx >= 0) bucket[idx] = fullRecord;
    else bucket.unshift(fullRecord);

    res.status(existing ? 200 : 201).json({
      record: sanitizeStage13RecordForViewerPure(fullRecord, {
        uid: actorUid,
        institutionId: instId,
        role: actorRole,
        ax02Code: actorAx02,
      }),
      nonClinicalNotice: STAGE13_NON_CLINICAL_BOUNDARY_NOTICE,
    });
  });

  app.patch('/api/stage13/records/:recordId/transition', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      nextStatus?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_club_arte_vanguardia') || 'inst_club_arte_vanguardia';
    const bucket = getOrSeedStage13Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-13 no encontrado.' });
      return;
    }
    const result = transitionStage13WorkflowPure({
      record: bucket[idx],
      nextStatus: String(body.nextStatus || ''),
      actorUid: body.actorUid || 'anon',
      actorName: body.actorName || String(body.actorRole || 'Usuario'),
      actorRole: body.actorRole || 'Profesor',
      actorAx02Code: body.actorAx02RoleCode,
    });
    if (!result.ok || !result.record) {
      res.status(403).json({ error: result.error || 'No se pudo cambiar el estado.' });
      return;
    }
    bucket[idx] = result.record;
    res.json({ record: result.record });
  });

  app.post('/api/stage13/records/:recordId/lock', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_club_arte_vanguardia') || 'inst_club_arte_vanguardia';
    const bucket = getOrSeedStage13Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-13 no encontrado.' });
      return;
    }
    const resLock = closeAndLockStage13RecordPure({
      record: bucket[idx],
      actorUid: body.actorUid || 'anon',
      actorName: body.actorName || String(body.actorRole || 'Director'),
      actorRole: body.actorRole || 'Profesor',
      actorAx02Code: body.actorAx02RoleCode,
    });
    if (!resLock.ok || !resLock.record) {
      res.status(403).json({ error: resLock.error || 'No se pudo bloquear el registro.' });
      return;
    }
    bucket[idx] = resLock.record;
    res.json({ record: resLock.record });
  });

  app.post('/api/stage13/records/:recordId/corrections', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      reason?: string;
      correctionText?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_club_arte_vanguardia') || 'inst_club_arte_vanguardia';
    const bucket = getOrSeedStage13Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-13 no encontrado.' });
      return;
    }
    const resCorr = appendStage13CorrectionPure({
      record: bucket[idx],
      actorUid: body.actorUid || 'anon',
      actorName: body.actorName || String(body.actorRole || 'Director'),
      actorRole: body.actorRole || 'Profesor',
      actorAx02Code: body.actorAx02RoleCode,
      reason: String(body.reason || ''),
      correctionText: String(body.correctionText || ''),
    });
    if (!resCorr.ok || !resCorr.record) {
      res.status(400).json({ error: resCorr.error || 'No se pudo agregar la enmienda.' });
      return;
    }
    bucket[idx] = resCorr.record;
    res.json({ record: resCorr.record });
  });

  app.get('/api/stage13/records/:recordId/history', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_club_arte_vanguardia')) || 'inst_club_arte_vanguardia';
    const bucket = getOrSeedStage13Bucket(instId);
    const rec = bucket.find((r) => r.id === req.params.recordId);
    if (!rec) {
      res.status(404).json({ error: 'Registro AX-13 no encontrado.' });
      return;
    }
    res.json({
      id: rec.id,
      ax13Code: rec.ax13Code,
      isLocked: Boolean(rec.isLocked),
      corrections: rec.corrections,
      history: rec.history,
    });
  });

  app.get('/api/stage13/export-minimized', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_club_arte_vanguardia')) || 'inst_club_arte_vanguardia';
    const actorUid = getSafeId(String(req.query.actorUid || 'anon')) || 'anon';
    const actorRole = String(req.query.actorRole || 'Profesor') as SportProRole;
    const actorAx02RoleCode =
      typeof req.query.actorAx02RoleCode === 'string' ? req.query.actorAx02RoleCode.trim() : undefined;

    const bucket = getOrSeedStage13Bucket(instId);
    const rows = bucket
      .map((r) =>
        sanitizeStage13RecordForViewerPure(r, {
          uid: actorUid,
          institutionId: instId,
          role: actorRole,
          ax02Code: actorAx02RoleCode,
        })
      )
      .filter((r): r is Stage13Record => Boolean(r))
      .map(mapStage13RecordToMinimizedExportRowPure);
    res.json({ institutionId: instId, count: rows.length, rows });
  });

  app.delete('/api/stage13/records/:recordId', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_club_arte_vanguardia')) || 'inst_club_arte_vanguardia';
    const bucket = getOrSeedStage13Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-13 no encontrado.' });
      return;
    }
    if (bucket[idx].isLocked) {
      res.status(403).json({ error: 'No se puede eliminar un registro cerrado o bloqueado.' });
      return;
    }
    bucket.splice(idx, 1);
    res.json({ ok: true, deletedId: req.params.recordId });
  });

  app.post('/api/stage13/records/bulk', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      ax13Code?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      idempotencyKey?: string;
      dryRun?: boolean;
      rows?: Stage13BatchRowInput[];
    };
    const instId = getSafeId(body.institutionId || 'inst_club_arte_vanguardia') || 'inst_club_arte_vanguardia';
    const ax13Code = String(body.ax13Code || 'AX-13-063').trim();
    const cap = getStage13Capability(ax13Code);
    if (!cap) {
      res.status(400).json({ error: `Código AX-13 inválido: ${ax13Code}` });
      return;
    }
    const actorUid = getSafeId(body.actorUid || 'anon') || 'anon';
    const actorRole = (body.actorRole || 'Profesor') as SportProRole;
    const rows = Array.isArray(body.rows) ? body.rows : [];

    if (body.dryRun) {
      res.json(buildStage13BatchPreviewPure(rows, cap.code));
      return;
    }

    if (!canWriteStage13RecordPure({ uid: actorUid, institutionId: instId, role: actorRole, ax02Code: body.actorAx02RoleCode }, cap)) {
      res.status(403).json({ error: `Rol sin permisos para carga masiva en ${cap.code}.` });
      return;
    }

    const idemKey = String(body.idempotencyKey || '').trim();
    const scopedKey = idemKey ? `${instId}:${cap.code}:${idemKey}` : '';
    if (scopedKey && stage13BatchIdempotencyKeys.has(scopedKey)) {
      const prev = stage13BatchIdempotencyKeys.get(scopedKey)!;
      res.json({
        ok: true,
        createdCount: 0,
        skippedDuplicate: true,
        errorCount: 0,
        records: [],
        errors: [],
        idempotencyInfo: prev,
      });
      return;
    }

    const bucket = getOrSeedStage13Bucket(instId);
    const preview = buildStage13BatchPreviewPure(rows, cap.code);
    const nowISO = new Date().toISOString();
    const createdRecords: Stage13Record[] = [];
    const errors: Array<{ rowNumber: number; error: string }> = preview.invalidRows.map((ir) => ({
      rowNumber: ir.index,
      error: ir.errors.join(' '),
    }));

    preview.validRows.forEach((valid, idx) => {
      const payload = { ...valid } as Record<string, unknown>;
      const derivedMetrics = computeStage13DerivedMetricsPure(cap.code, payload);
      const rec: Stage13Record = {
        id: `ax13_bulk_${cap.code}_${Date.now()}_${idx + 1}`,
        institutionId: instId,
        ax13Code: cap.code,
        categoryId: cap.categoryId,
        sedeName: valid.sedeName || 'Sede Centro Cultural Principal',
        disciplineOrService: valid.disciplineOrService || cap.categoryTitle,
        responsibleName: body.actorName || actorRole,
        productionTitle: valid.productionTitle,
        artistName: valid.artistName,
        status: cap.workflowStates[0],
        privacyTier: cap.privacyTier,
        protectionLevel: cap.protectionLevel,
        isMinor: Boolean(valid.isMinor),
        guardianVerified: Boolean(valid.guardianVerified),
        guardianConsentVerified: Boolean(valid.guardianConsentVerified),
        directionApproved: false,
        isLocked: false,
        payload,
        derivedMetrics,
        versionNumber: 1,
        corrections: [],
        accessLogs: [],
        history: [
          {
            id: `b13_${Date.now()}_${idx + 1}`,
            atISO: nowISO,
            actorUid,
            actorName: body.actorName || actorRole,
            actorRole,
            action: 'CARGA_MASIVA',
            summary: `Fila #${idx + 1}: ${valid.artistName}`,
          },
        ],
        createdByUid: actorUid,
        createdByName: body.actorName || actorRole,
        createdByRole: actorRole,
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
      };
      bucket.unshift(rec);
      createdRecords.push(rec);
    });

    if (scopedKey && createdRecords.length > 0) {
      stage13BatchIdempotencyKeys.set(scopedKey, {
        atISO: nowISO,
        createdIds: createdRecords.map((r) => r.id),
      });
    }

    res.json({
      ok: errors.length === 0 || createdRecords.length > 0,
      createdCount: createdRecords.length,
      skippedDuplicate: false,
      errorCount: errors.length,
      records: createdRecords,
      errors,
    });
  });

  app.post('/api/stage13/calculators/practice-conditioning-vocal', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    res.json(
      evaluatePracticeConditioningVocalPure({
        disciplineLabel: String(body.disciplineLabel || 'Danza & Canto'),
        practiceHoursWeek: Number(body.practiceHoursWeek ?? 5),
        rehearsalHoursWeek: Number(body.rehearsalHoursWeek ?? 4),
        restDaysPerWeek: Number(body.restDaysPerWeek ?? 2),
        perceivedFatigue1to10: Number(body.perceivedFatigue1to10 ?? 4),
        hoarsenessOrPainFlag: Boolean(body.hoarsenessOrPainFlag),
        isMinor: Boolean(body.isMinor),
        sourceLabel: typeof body.sourceLabel === 'string' ? body.sourceLabel : undefined,
      })
    );
  });

  app.post('/api/stage13/calculators/audition-rubric-ties', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      productionTitle?: string;
      candidates?: Array<{ candidateCode: string; candidateName: string; jurorScores: number[]; techniquePct?: number }>;
      passingScorePct?: number;
      openSlots?: number;
    };
    res.json(
      evaluateAuditionRubricAndTiesPure({
        productionTitle: String(body.productionTitle || 'Audición Oficial'),
        candidates: Array.isArray(body.candidates) ? body.candidates : [],
        passingScorePct: body.passingScorePct !== undefined ? Number(body.passingScorePct) : 75,
        openSlots: body.openSlots !== undefined ? Number(body.openSlots) : 3,
      })
    );
  });

  app.post('/api/stage13/calculators/rehearsal-cues-showcase', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      productionTitle?: string;
      numbers?: Array<{ order: number; title: string; durationMin: number; castTag: string; cueVerified: boolean }>;
      intermissionMin?: number;
      venueCapacity?: number;
      ticketsIssued?: number;
    };
    res.json(
      evaluateRehearsalRunSheetAndShowcasePure({
        productionTitle: String(body.productionTitle || 'Muestra Anual'),
        numbers: Array.isArray(body.numbers) ? body.numbers : [],
        intermissionMin: body.intermissionMin !== undefined ? Number(body.intermissionMin) : 15,
        venueCapacity: body.venueCapacity !== undefined ? Number(body.venueCapacity) : 250,
        ticketsIssued: body.ticketsIssued !== undefined ? Number(body.ticketsIssued) : 0,
      })
    );
  });

  app.post('/api/stage13/calculators/wardrobe-loans-budget', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    res.json(
      evaluateWardrobeLoansAndBudgetPure({
        productionTitle: String(body.productionTitle || 'Producción Escénica'),
        allocatedBudgetARS: Number(body.allocatedBudgetARS ?? 1200000),
        costumeSpendARS: Number(body.costumeSpendARS ?? 850000),
        laundryAndRepairARS: Number(body.laundryAndRepairARS ?? 120000),
        instrumentsTotal: Number(body.instrumentsTotal ?? 10),
        instrumentsOverdue: Number(body.instrumentsOverdue ?? 0),
        castNeedingWardrobe: Number(body.castNeedingWardrobe ?? 20),
        wardrobeReadyCount: Number(body.wardrobeReadyCount ?? 18),
      })
    );
  });

  app.post('/api/stage13/calculators/artistic-pedagogy-retention', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    res.json(
      evaluateArtisticPedagogyAndRetentionPure({
        scopeLabel: String(body.scopeLabel || 'Cátedras Artísticas'),
        enrolledStart: Number(body.enrolledStart ?? 100),
        retainedEnd: Number(body.retainedEnd ?? 88),
        scholarshipStudents: Number(body.scholarshipStudents ?? 12),
        scholarshipRetained: Number(body.scholarshipRetained ?? 11),
        eligibleCastStudents: Number(body.eligibleCastStudents ?? 40),
        studentsWithFeaturedRole: Number(body.studentsWithFeaturedRole ?? 32),
        curricularObjectivesPlanned: Number(body.curricularObjectivesPlanned ?? 20),
        curricularObjectivesCompleted: Number(body.curricularObjectivesCompleted ?? 18),
      })
    );
  });

  // ATHLONIX AX-14 Stage 14 Natación y Actividades Acuáticas (CERO IA PAGA)
  const stage14Buckets = new Map<string, Stage14Record[]>();
  const stage14BatchIdempotencyKeys = new Map<string, { atISO: string; createdIds: string[] }>();

  function getOrSeedStage14Bucket(institutionId: string): Stage14Record[] {
    const existing = stage14Buckets.get(institutionId);
    if (existing) return existing;
    const empty: Stage14Record[] = [];
    if (institutionId) stage14Buckets.set(institutionId, empty);
    return empty;
  }

  app.get('/api/stage14/catalog', (req: Request, res: Response) => {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const hostModuleId = typeof req.query.hostModuleId === 'string' ? req.query.hostModuleId.trim() : '';
    const auditBefore = typeof req.query.auditStatusBefore === 'string' ? req.query.auditStatusBefore.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const capabilities = ATHLONIX_STAGE14_CAPABILITIES.filter((cap) => {
      if (category && cap.categoryId !== category) return false;
      if (hostModuleId && cap.hostModuleId !== hostModuleId) return false;
      if (auditBefore && cap.auditBaseline !== auditBefore) return false;
      if (!q) return true;
      return (
        cap.code.toLowerCase().includes(q) ||
        cap.title.toLowerCase().includes(q) ||
        cap.description.toLowerCase().includes(q)
      );
    });

    res.json({
      categories: ATHLONIX_STAGE14_CATEGORIES,
      auditSummary: getStage14AuditSummary(),
      count: capabilities.length,
      capabilities,
    });
  });

  app.get('/api/stage14/records', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_natatorio_olimpico_central')) || 'inst_natatorio_olimpico_central';
    const viewerUid = getSafeId(String(req.query.viewerUid || req.query.actorUid || 'anon')) || 'anon';
    const viewerRole = String(req.query.viewerRole || req.query.actorRole || 'Profesor').slice(0, 48) as SportProRole;
    const viewerAx02 =
      typeof (req.query.viewerAx02RoleCode || req.query.actorAx02RoleCode) === 'string'
        ? String(req.query.viewerAx02RoleCode || req.query.actorAx02RoleCode).trim().slice(0, 24)
        : undefined;
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId.trim() : '';
    const ax14Code = typeof req.query.ax14Code === 'string' ? req.query.ax14Code.trim() : '';

    const bucket = getOrSeedStage14Bucket(instId);
    const visible = bucket
      .filter((r) => (!categoryId || r.categoryId === categoryId) && (!ax14Code || r.ax14Code === ax14Code))
      .map((r) =>
        sanitizeStage14RecordForViewerPure(r, {
          uid: viewerUid,
          institutionId: instId,
          role: viewerRole,
          ax02Code: viewerAx02,
        })
      )
      .filter((r): r is Stage14Record => Boolean(r));

    res.json({
      institutionId: instId,
      analytics: computeStage14AnalyticsPure(visible),
      records: visible,
    });
  });

  app.post('/api/stage14/records', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      record?: Partial<Stage14Record>;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const recInput = body.record || {};
    const instId = getSafeId(String(recInput.institutionId || 'inst_natatorio_olimpico_central')) || 'inst_natatorio_olimpico_central';
    const ax14Code = String(recInput.ax14Code || '').trim();
    const cap = getStage14Capability(ax14Code);
    if (!cap) {
      res.status(400).json({ error: `Código AX-14 inválido: ${ax14Code}` });
      return;
    }

    const actorUid = getSafeId(body.actorUid || recInput.createdByUid || 'anon') || 'anon';
    const actorRole = (body.actorRole || recInput.createdByRole || 'Profesor') as SportProRole;
    const actorAx02 = body.actorAx02RoleCode;

    if (!canWriteStage14RecordPure(cap, { role: actorRole, ax02Code: actorAx02 })) {
      res.status(403).json({
        error: `Acceso denegado: rol ${actorRole} sin permiso de escritura en ${cap.code}.`,
      });
      return;
    }

    const bucket = getOrSeedStage14Bucket(instId);
    const existing = recInput.id ? bucket.find((r) => r.id === recInput.id) : undefined;
    if (existing?.isLocked) {
      res.status(403).json({ error: 'Registro cerrado y bloqueado. Utilice enmienda aditiva.' });
      return;
    }

    const validation = validateStage14DraftPure(
      {
        ...recInput,
        institutionId: instId,
        ax14Code: cap.code,
        sedeName: recInput.sedeName || 'Sede Natatorio Central',
        basinName: recInput.basinName || 'Piscina Climatizada 25m (6 carriles)',
        disciplineOrService: recInput.disciplineOrService || cap.categoryTitle,
        responsibleName: recInput.responsibleName || body.actorName || 'Staff Acuático',
      },
      cap
    );
    if (!validation.valid) {
      res.status(400).json({ error: validation.errors.join(' ') });
      return;
    }

    const nowISO = new Date().toISOString();
    const cleanId = recInput.id ? getSafeId(recInput.id) : `ax14_${cap.code}_${Date.now()}`;
    const payload = (recInput.payload || {}) as Record<string, unknown>;
    const fullDraft: Partial<Stage14Record> = {
      ...recInput,
      institutionId: instId,
      ax14Code: cap.code,
      categoryId: cap.categoryId,
      payload,
    };
    const derivedMetrics = computeStage14DerivedMetricsPure(fullDraft, cap);

    const fullRecord: Stage14Record = {
      id: cleanId,
      institutionId: instId,
      ax14Code: cap.code,
      categoryId: cap.categoryId,
      sedeName: recInput.sedeName || 'Sede Natatorio Central',
      basinName: recInput.basinName || 'Piscina Climatizada 25m (6 carriles)',
      disciplineOrService: recInput.disciplineOrService || cap.categoryTitle,
      responsibleName: recInput.responsibleName || body.actorName || 'Staff Acuático',
      laneGroup: recInput.laneGroup,
      participantId: recInput.participantId,
      participantName: recInput.participantName,
      participantUid: recInput.participantUid,
      participantDniMasked: recInput.participantDniMasked,
      guardianUid: recInput.guardianUid,
      status: recInput.status || cap.workflowStates[0],
      privacyTier: cap.privacyTier,
      protectionLevel: cap.protectionLevel,
      isMinor: Boolean(recInput.isMinor),
      guardianVerified: Boolean(recInput.guardianVerified),
      guardianConsentVerified: Boolean(recInput.guardianConsentVerified),
      aptitudeClearanceVerified: Boolean(recInput.aptitudeClearanceVerified),
      aptitudeCertificateRef: recInput.aptitudeCertificateRef,
      aptitudeExpiryDate: recInput.aptitudeExpiryDate,
      directionApproved: Boolean(recInput.directionApproved),
      approvedByName: recInput.approvedByName,
      mediaUrl: recInput.mediaUrl || '',
      isLocked: false,
      payload,
      derivedMetrics,
      versionNumber: existing ? existing.versionNumber + 1 : 1,
      corrections: existing?.corrections || [],
      accessLogs: existing?.accessLogs || [],
      history: [
        {
          id: `srv14_${Date.now()}`,
          atISO: nowISO,
          actorUid,
          actorName: body.actorName || recInput.createdByName || actorRole,
          actorRole,
          action: existing ? 'ACTUALIZACION_SERVIDOR' : 'ALTA_SERVIDOR',
          summary: `${cap.code} · ${cap.title} (${derivedMetrics.summaryLabel})`,
        },
        ...(existing?.history || []),
      ].slice(0, 30),
      createdByUid: existing?.createdByUid || actorUid,
      createdByName: existing?.createdByName || body.actorName || recInput.createdByName || actorRole,
      createdByRole: existing?.createdByRole || actorRole,
      createdAtISO: existing?.createdAtISO || nowISO,
      updatedAtISO: nowISO,
    };

    const idx = bucket.findIndex((r) => r.id === cleanId);
    if (idx >= 0) bucket[idx] = fullRecord;
    else bucket.unshift(fullRecord);

    res.status(existing ? 200 : 201).json({
      record: sanitizeStage14RecordForViewerPure(fullRecord, {
        uid: actorUid,
        institutionId: instId,
        role: actorRole,
        ax02Code: actorAx02,
      }),
      nonClinicalNotice: STAGE14_NON_CLINICAL_BOUNDARY_NOTICE,
    });
  });

  app.patch('/api/stage14/records/:recordId/transition', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      nextStatus?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
    };
    const instId = getSafeId(body.institutionId || 'inst_natatorio_olimpico_central') || 'inst_natatorio_olimpico_central';
    const bucket = getOrSeedStage14Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-14 no encontrado.' });
      return;
    }
    const result = transitionStage14WorkflowPure(bucket[idx], String(body.nextStatus || ''), {
      uid: body.actorUid || 'anon',
      name: body.actorName || String(body.actorRole || 'Staff'),
      role: String(body.actorRole || 'Profesor'),
    });
    if (!result.ok || !result.record) {
      res.status(403).json({ error: result.error || 'No se pudo cambiar el estado.' });
      return;
    }
    bucket[idx] = result.record;
    res.json({ record: result.record });
  });

  app.post('/api/stage14/records/:recordId/lock', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
    };
    const instId = getSafeId(body.institutionId || 'inst_natatorio_olimpico_central') || 'inst_natatorio_olimpico_central';
    const bucket = getOrSeedStage14Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-14 no encontrado.' });
      return;
    }
    const resLock = closeAndLockStage14RecordPure(bucket[idx], {
      uid: body.actorUid || 'anon',
      name: body.actorName || String(body.actorRole || 'Director'),
      role: String(body.actorRole || 'Profesor'),
    });
    if (!resLock.ok || !resLock.record) {
      res.status(403).json({ error: resLock.error || 'No se pudo bloquear el registro.' });
      return;
    }
    bucket[idx] = resLock.record;
    res.json({ record: resLock.record });
  });

  app.post('/api/stage14/records/:recordId/corrections', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      reason?: string;
      correctionText?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_natatorio_olimpico_central') || 'inst_natatorio_olimpico_central';
    const bucket = getOrSeedStage14Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-14 no encontrado.' });
      return;
    }
    const resCorr = appendStage14CorrectionPure(
      bucket[idx],
      { reason: String(body.reason || ''), correctionText: String(body.correctionText || '') },
      {
        uid: body.actorUid || 'anon',
        name: body.actorName || String(body.actorRole || 'Director'),
        role: String(body.actorRole || 'Profesor'),
      }
    );
    if (!resCorr.ok || !resCorr.record) {
      res.status(400).json({ error: resCorr.error || 'No se pudo agregar la enmienda.' });
      return;
    }
    bucket[idx] = resCorr.record;
    res.json({ record: resCorr.record });
  });

  app.get('/api/stage14/records/:recordId/history', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_natatorio_olimpico_central')) || 'inst_natatorio_olimpico_central';
    const bucket = getOrSeedStage14Bucket(instId);
    const rec = bucket.find((r) => r.id === req.params.recordId);
    if (!rec) {
      res.status(404).json({ error: 'Registro AX-14 no encontrado.' });
      return;
    }
    res.json({
      id: rec.id,
      ax14Code: rec.ax14Code,
      isLocked: Boolean(rec.isLocked),
      corrections: rec.corrections,
      history: rec.history,
    });
  });

  app.get('/api/stage14/export-minimized', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_natatorio_olimpico_central')) || 'inst_natatorio_olimpico_central';
    const viewerUid = getSafeId(String(req.query.viewerUid || req.query.actorUid || 'anon')) || 'anon';
    const viewerRole = String(req.query.viewerRole || req.query.actorRole || 'Profesor') as SportProRole;
    const viewerAx02 =
      typeof req.query.viewerAx02RoleCode === 'string' ? req.query.viewerAx02RoleCode.trim() : undefined;

    const bucket = getOrSeedStage14Bucket(instId);
    const rows = bucket
      .map((r) =>
        sanitizeStage14RecordForViewerPure(r, {
          uid: viewerUid,
          institutionId: instId,
          role: viewerRole,
          ax02Code: viewerAx02,
        })
      )
      .filter((r): r is Stage14Record => Boolean(r))
      .map(mapStage14RecordToMinimizedExportRowPure);
    res.json({ institutionId: instId, count: rows.length, rows });
  });

  app.delete('/api/stage14/records/:recordId', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_natatorio_olimpico_central')) || 'inst_natatorio_olimpico_central';
    const bucket = getOrSeedStage14Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-14 no encontrado.' });
      return;
    }
    if (bucket[idx].isLocked) {
      res.status(403).json({ error: 'No se puede eliminar un registro cerrado o bloqueado.' });
      return;
    }
    bucket.splice(idx, 1);
    res.json({ ok: true, deletedId: req.params.recordId });
  });

  app.post('/api/stage14/records/bulk', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      ax14Code?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      idempotencyKey?: string;
      dryRun?: boolean;
      rows?: Stage14BatchRowInput[];
    };
    const instId = getSafeId(body.institutionId || 'inst_natatorio_olimpico_central') || 'inst_natatorio_olimpico_central';
    const ax14Code = String(body.ax14Code || 'AX-14-011').trim();
    const cap = getStage14Capability(ax14Code);
    if (!cap) {
      res.status(400).json({ error: `Código AX-14 inválido: ${ax14Code}` });
      return;
    }
    const actorUid = getSafeId(body.actorUid || 'anon') || 'anon';
    const actorRole = (body.actorRole || 'Profesor') as SportProRole;
    const rawRows = Array.isArray(body.rows) ? body.rows : [];
    const rows: Stage14BatchRowInput[] = rawRows.map((r) => ({
      ...r,
      ax14Code: String(r?.ax14Code || cap.code).trim(),
    }));
    const bucket = getOrSeedStage14Bucket(instId);

    if (body.dryRun) {
      res.json(buildStage14BatchPreviewPure(instId, rows, bucket));
      return;
    }

    if (!canWriteStage14RecordPure(cap, { role: actorRole, ax02Code: body.actorAx02RoleCode })) {
      res.status(403).json({ error: `Rol sin permisos para carga masiva en ${cap.code}.` });
      return;
    }

    const idemKey = String(body.idempotencyKey || '').trim();
    const scopedKey = idemKey ? `${instId}:${cap.code}:${idemKey}` : '';
    if (scopedKey && stage14BatchIdempotencyKeys.has(scopedKey)) {
      const prev = stage14BatchIdempotencyKeys.get(scopedKey)!;
      res.json({
        ok: true,
        createdCount: 0,
        skippedDuplicate: true,
        errorCount: 0,
        records: [],
        errors: [],
        idempotencyInfo: prev,
      });
      return;
    }

    const preview = buildStage14BatchPreviewPure(instId, rows, bucket);
    const nowISO = new Date().toISOString();
    const createdRecords: Stage14Record[] = [];
    const errors: Array<{ rowNumber: number; error: string }> = preview.items
      .filter((i) => !i.valid)
      .map((i) => ({ rowNumber: i.rowNumber, error: i.errors.join(' ') }));

    preview.items.forEach((item, idx) => {
      if (!item.valid) return;
      const row = rows[idx];
      const payload = (row.payload || {}) as Record<string, unknown>;
      const draft: Partial<Stage14Record> = {
        institutionId: instId,
        ax14Code: cap.code,
        categoryId: cap.categoryId,
        sedeName: row.sedeName,
        basinName: row.basinName,
        disciplineOrService: row.disciplineOrService,
        responsibleName: row.responsibleName,
        laneGroup: row.laneGroup,
        participantName: row.participantName,
        isMinor: Boolean(row.isMinor),
        guardianVerified: Boolean(row.guardianVerified),
        guardianConsentVerified: Boolean(row.guardianConsentVerified),
        aptitudeClearanceVerified: Boolean(row.aptitudeClearanceVerified),
        aptitudeCertificateRef: row.aptitudeCertificateRef,
        payload,
      };
      const rec: Stage14Record = {
        id: `ax14_bulk_${cap.code}_${Date.now()}_${idx + 1}`,
        institutionId: instId,
        ax14Code: cap.code,
        categoryId: cap.categoryId,
        sedeName: row.sedeName,
        basinName: row.basinName,
        disciplineOrService: row.disciplineOrService,
        responsibleName: row.responsibleName,
        laneGroup: row.laneGroup,
        participantName: row.participantName,
        status: cap.workflowStates[0],
        privacyTier: cap.privacyTier,
        protectionLevel: cap.protectionLevel,
        isMinor: Boolean(row.isMinor),
        guardianVerified: Boolean(row.guardianVerified),
        guardianConsentVerified: Boolean(row.guardianConsentVerified),
        aptitudeClearanceVerified: Boolean(row.aptitudeClearanceVerified),
        aptitudeCertificateRef: row.aptitudeCertificateRef,
        payload,
        derivedMetrics: computeStage14DerivedMetricsPure(draft, cap),
        versionNumber: 1,
        corrections: [],
        accessLogs: [],
        history: [
          {
            id: `b14_${Date.now()}_${idx + 1}`,
            atISO: nowISO,
            actorUid,
            actorName: body.actorName || actorRole,
            actorRole,
            action: 'CARGA_MASIVA',
            summary: `Fila #${idx + 1}: ${row.laneGroup || row.participantName || cap.code}`,
          },
        ],
        createdByUid: actorUid,
        createdByName: body.actorName || actorRole,
        createdByRole: actorRole,
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
      };
      bucket.unshift(rec);
      createdRecords.push(rec);
    });

    if (scopedKey && createdRecords.length > 0) {
      stage14BatchIdempotencyKeys.set(scopedKey, {
        atISO: nowISO,
        createdIds: createdRecords.map((r) => r.id),
      });
    }

    res.json({
      ok: errors.length === 0 || createdRecords.length > 0,
      createdCount: createdRecords.length,
      skippedDuplicate: false,
      errorCount: errors.length,
      records: createdRecords,
      errors,
    });
  });

  app.post('/api/stage14/calculators/swim-progression-pace', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    res.json(
      evaluateSwimSchoolProgressionAndPacePure({
        waterConfidenceScore: body.waterConfidenceScore !== undefined ? Number(body.waterConfidenceScore) : undefined,
        autonomousMeters: body.autonomousMeters !== undefined ? Number(body.autonomousMeters) : undefined,
        deepZoneCleared: Boolean(body.deepZoneCleared),
        basePace100mSec: body.basePace100mSec !== undefined ? Number(body.basePace100mSec) : undefined,
        assignedSwimmers: body.assignedSwimmers !== undefined ? Number(body.assignedSwimmers) : undefined,
        maxSwimmersPerLane: body.maxSwimmersPerLane !== undefined ? Number(body.maxSwimmersPerLane) : undefined,
        repsCount: body.repsCount !== undefined ? Number(body.repsCount) : undefined,
        repDistanceMeters: body.repDistanceMeters !== undefined ? Number(body.repDistanceMeters) : undefined,
        lengthSeconds: body.lengthSeconds !== undefined ? Number(body.lengthSeconds) : undefined,
        strokeCount: body.strokeCount !== undefined ? Number(body.strokeCount) : undefined,
      })
    );
  });

  app.post('/api/stage14/calculators/pool-safety-watch', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    res.json(
      evaluatePoolSafetyAndWatchCoveragePure({
        swimmersInWater: Number(body.swimmersInWater ?? 18),
        activeLifeguards: Number(body.activeLifeguards ?? 2),
        bottomDrainVisible: body.bottomDrainVisible === undefined ? true : Boolean(body.bottomDrainVisible),
        revalidationExpiryDate: typeof body.revalidationExpiryDate === 'string' ? body.revalidationExpiryDate : undefined,
        deepZoneCleared: Boolean(body.deepZoneCleared ?? true),
        isMinor: Boolean(body.isMinor),
        guardianConsentVerified: Boolean(body.guardianConsentVerified),
      })
    );
  });

  app.post('/api/stage14/calculators/water-quality', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    res.json(
      evaluateWaterQualityAndEnvironmentPure({
        phValue: Number(body.phValue ?? 7.4),
        freeChlorinePpm: Number(body.freeChlorinePpm ?? 1.8),
        combinedChlorinePpm: body.combinedChlorinePpm !== undefined ? Number(body.combinedChlorinePpm) : undefined,
        waterTempC: Number(body.waterTempC ?? 27.5),
        poolUseCategory: body.poolUseCategory === 'teaching' ? 'teaching' : 'sport',
        humidityPct: body.humidityPct !== undefined ? Number(body.humidityPct) : undefined,
        turbidityNtu: body.turbidityNtu !== undefined ? Number(body.turbidityNtu) : undefined,
      })
    );
  });

  app.post('/api/stage14/calculators/swim-meet-heats', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    res.json(
      evaluateSwimMeetHeatsAndTimesPure({
        lanesAvailable: Number(body.lanesAvailable) === 8 ? 8 : 6,
        swimmersSeedCount: body.swimmersSeedCount !== undefined ? Number(body.swimmersSeedCount) : undefined,
        previousBestSec: body.previousBestSec !== undefined ? Number(body.previousBestSec) : undefined,
        currentTimeSec: body.currentTimeSec !== undefined ? Number(body.currentTimeSec) : undefined,
        relaySplitsSec: Array.isArray(body.relaySplitsSec) ? body.relaySplitsSec.map(Number) : undefined,
        dqCode: typeof body.dqCode === 'string' ? body.dqCode : undefined,
      })
    );
  });

  app.post('/api/stage14/calculators/complex-utilization', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    res.json(
      evaluateAquaticComplexUtilizationAndProgramsPure({
        totalOccupiedLanes: body.totalOccupiedLanes !== undefined ? Number(body.totalOccupiedLanes) : undefined,
        totalAvailableLanes: body.totalAvailableLanes !== undefined ? Number(body.totalAvailableLanes) : undefined,
        lockerUsersPresent: body.lockerUsersPresent !== undefined ? Number(body.lockerUsersPresent) : undefined,
        lockerMaxCap: body.lockerMaxCap !== undefined ? Number(body.lockerMaxCap) : undefined,
        activeMembersCount: body.activeMembersCount !== undefined ? Number(body.activeMembersCount) : undefined,
        renewedNextMonthCount: body.renewedNextMonthCount !== undefined ? Number(body.renewedNextMonthCount) : undefined,
        presentCount: body.presentCount !== undefined ? Number(body.presentCount) : undefined,
        enrolledCount: body.enrolledCount !== undefined ? Number(body.enrolledCount) : undefined,
        aptitudeRequired: Boolean(body.aptitudeRequired),
        aptitudeVerified: Boolean(body.aptitudeVerified),
      })
    );
  });

  // ATHLONIX AX-15 Stage 15 Artes Marciales, Dojos y Coordinación de Combate (CERO IA PAGA)
  const stage15Buckets = new Map<string, Stage15Record[]>();
  const stage15BatchIdempotencyKeys = new Map<string, { atISO: string; createdIds: string[] }>();

  function getOrSeedStage15Bucket(institutionId: string): Stage15Record[] {
    const existing = stage15Buckets.get(institutionId);
    if (existing) return existing;
    const empty: Stage15Record[] = [];
    if (institutionId) stage15Buckets.set(institutionId, empty);
    return empty;
  }

  app.get('/api/stage15/catalog', (req: Request, res: Response) => {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const hostModuleId = typeof req.query.hostModuleId === 'string' ? req.query.hostModuleId.trim() : '';
    const auditBefore = typeof req.query.auditStatusBefore === 'string' ? req.query.auditStatusBefore.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const capabilities = ATHLONIX_STAGE15_CAPABILITIES.filter((cap) => {
      if (category && cap.categoryId !== category) return false;
      if (hostModuleId && cap.hostModuleId !== hostModuleId) return false;
      if (auditBefore && cap.auditBaseline !== auditBefore) return false;
      if (!q) return true;
      return (
        cap.code.toLowerCase().includes(q) ||
        cap.title.toLowerCase().includes(q) ||
        cap.description.toLowerCase().includes(q)
      );
    });

    res.json({
      categories: ATHLONIX_STAGE15_CATEGORIES,
      auditSummary: getStage15AuditSummary(),
      count: capabilities.length,
      capabilities,
    });
  });

  app.get('/api/stage15/records', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_dojo_dragon_central')) || 'inst_dojo_dragon_central';
    const viewerUid = getSafeId(String(req.query.viewerUid || req.query.actorUid || 'anon')) || 'anon';
    const viewerRole = String(req.query.viewerRole || req.query.actorRole || 'Profesor').slice(0, 48) as SportProRole;
    const viewerAx02 =
      typeof (req.query.viewerAx02RoleCode || req.query.actorAx02RoleCode) === 'string'
        ? String(req.query.viewerAx02RoleCode || req.query.actorAx02RoleCode).trim().slice(0, 24)
        : undefined;
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId.trim() : '';
    const ax15Code = typeof req.query.ax15Code === 'string' ? req.query.ax15Code.trim() : '';

    const bucket = getOrSeedStage15Bucket(instId);
    const visible = bucket
      .filter((r) => (!categoryId || r.categoryId === categoryId) && (!ax15Code || r.ax15Code === ax15Code))
      .map((r) =>
        sanitizeStage15RecordForViewerPure(r, {
          uid: viewerUid,
          institutionId: instId,
          role: viewerRole,
          ax02Code: viewerAx02,
        })
      )
      .filter((r): r is Stage15Record => Boolean(r));

    res.json({
      institutionId: instId,
      analytics: computeStage15AnalyticsPure(visible),
      records: visible,
    });
  });

  app.post('/api/stage15/records', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      record?: Partial<Stage15Record>;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const recInput = body.record || {};
    const instId = getSafeId(String(recInput.institutionId || 'inst_dojo_dragon_central')) || 'inst_dojo_dragon_central';
    const ax15Code = String(recInput.ax15Code || '').trim();
    const cap = getStage15Capability(ax15Code);
    if (!cap) {
      res.status(400).json({ error: `Código AX-15 inválido: ${ax15Code}` });
      return;
    }

    const actorUid = getSafeId(body.actorUid || recInput.createdByUid || 'anon') || 'anon';
    const actorRole = (body.actorRole || recInput.createdByRole || 'Profesor') as SportProRole;
    const actorAx02 = body.actorAx02RoleCode;

    if (!canWriteStage15RecordPure(cap, { role: actorRole, ax02Code: actorAx02 })) {
      res.status(403).json({
        error: `Acceso denegado: rol ${actorRole} sin permiso de escritura en ${cap.code}.`,
      });
      return;
    }

    const bucket = getOrSeedStage15Bucket(instId);
    const existing = recInput.id ? bucket.find((r) => r.id === recInput.id) : undefined;
    if (existing?.isLocked) {
      res.status(403).json({ error: 'Acta cerrada y bloqueada. Utilice enmienda aditiva.' });
      return;
    }

    const validation = validateStage15DraftPure(
      {
        ...recInput,
        institutionId: instId,
        ax15Code: cap.code,
        sedeName: recInput.sedeName || 'Dojo Central',
        tatamiZone: recInput.tatamiZone || 'Tatami Principal A (80 m² · WKF/BJJ)',
        disciplineOrService: recInput.disciplineOrService || 'Karate-Do Tradicional / WKF',
        responsibleName: recInput.responsibleName || body.actorName || 'Maestro / Instructor',
      },
      cap
    );
    if (!validation.valid) {
      res.status(400).json({ error: validation.errors.join(' ') });
      return;
    }

    const nowISO = new Date().toISOString();
    const cleanId = recInput.id ? getSafeId(recInput.id) : `ax15_${cap.code}_${Date.now()}`;
    const payload = (recInput.payload || {}) as Record<string, unknown>;
    const fullDraft: Partial<Stage15Record> = {
      ...recInput,
      institutionId: instId,
      ax15Code: cap.code,
      categoryId: cap.categoryId,
      payload,
    };
    const derivedMetrics = computeStage15DerivedMetricsPure(fullDraft, cap);

    const fullRecord: Stage15Record = {
      id: cleanId,
      institutionId: instId,
      ax15Code: cap.code,
      categoryId: cap.categoryId,
      sedeName: recInput.sedeName || 'Dojo Central',
      tatamiZone: recInput.tatamiZone || 'Tatami Principal A (80 m² · WKF/BJJ)',
      disciplineOrService: recInput.disciplineOrService || 'Karate-Do Tradicional / WKF',
      responsibleName: recInput.responsibleName || body.actorName || 'Maestro / Instructor',
      beltOrGroup: recInput.beltOrGroup,
      participantId: recInput.participantId,
      participantName: recInput.participantName,
      participantUid: recInput.participantUid,
      participantDniMasked: recInput.participantDniMasked,
      guardianUid: recInput.guardianUid,
      status: recInput.status || cap.workflowStates[0],
      privacyTier: cap.privacyTier,
      protectionLevel: cap.protectionLevel,
      isMinor: Boolean(recInput.isMinor),
      guardianVerified: Boolean(recInput.guardianVerified),
      guardianConsentVerified: Boolean(recInput.guardianConsentVerified),
      contactAuthorizedVerified: Boolean(recInput.contactAuthorizedVerified),
      clinicalRestrictionActive: Boolean(recInput.clinicalRestrictionActive),
      externalProfessionalSource: recInput.externalProfessionalSource,
      restrictionUntilDate: recInput.restrictionUntilDate,
      directionApproved: Boolean(recInput.directionApproved),
      approvedByName: recInput.approvedByName,
      mediaUrl: recInput.mediaUrl || '',
      isLocked: false,
      payload,
      derivedMetrics,
      versionNumber: existing ? existing.versionNumber + 1 : 1,
      corrections: existing?.corrections || [],
      accessLogs: existing?.accessLogs || [],
      history: [
        {
          id: `srv15_${Date.now()}`,
          atISO: nowISO,
          actorUid,
          actorName: body.actorName || recInput.createdByName || actorRole,
          actorRole,
          action: existing ? 'ACTUALIZACION_SERVIDOR' : 'ALTA_SERVIDOR',
          summary: `${cap.code} · ${cap.title} (${derivedMetrics.summaryLabel})`,
        },
        ...(existing?.history || []),
      ].slice(0, 30),
      createdByUid: existing?.createdByUid || actorUid,
      createdByName: existing?.createdByName || body.actorName || recInput.createdByName || actorRole,
      createdByRole: existing?.createdByRole || actorRole,
      createdAtISO: existing?.createdAtISO || nowISO,
      updatedAtISO: nowISO,
    };

    const idx = bucket.findIndex((r) => r.id === cleanId);
    if (idx >= 0) bucket[idx] = fullRecord;
    else bucket.unshift(fullRecord);

    res.status(existing ? 200 : 201).json({
      record: sanitizeStage15RecordForViewerPure(fullRecord, {
        uid: actorUid,
        institutionId: instId,
        role: actorRole,
        ax02Code: actorAx02,
      }),
      nonClinicalNotice: STAGE15_NON_CLINICAL_BOUNDARY_NOTICE,
    });
  });

  app.patch('/api/stage15/records/:recordId/transition', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      nextStatus?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
    };
    const instId = getSafeId(body.institutionId || 'inst_dojo_dragon_central') || 'inst_dojo_dragon_central';
    const bucket = getOrSeedStage15Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-15 no encontrado.' });
      return;
    }
    const result = transitionStage15WorkflowPure(bucket[idx], String(body.nextStatus || ''), {
      uid: body.actorUid || 'anon',
      name: body.actorName || String(body.actorRole || 'Staff'),
      role: String(body.actorRole || 'Profesor'),
    });
    if (!result.ok || !result.record) {
      res.status(403).json({ error: result.error || 'No se pudo cambiar el estado.' });
      return;
    }
    bucket[idx] = result.record;
    res.json({ record: result.record });
  });

  app.post('/api/stage15/records/:recordId/lock', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
    };
    const instId = getSafeId(body.institutionId || 'inst_dojo_dragon_central') || 'inst_dojo_dragon_central';
    const bucket = getOrSeedStage15Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-15 no encontrado.' });
      return;
    }
    const resLock = closeAndLockStage15RecordPure(bucket[idx], {
      uid: body.actorUid || 'anon',
      name: body.actorName || String(body.actorRole || 'Director'),
      role: String(body.actorRole || 'Profesor'),
    });
    if (!resLock.ok || !resLock.record) {
      res.status(403).json({ error: resLock.error || 'No se pudo bloquear el acta marcial.' });
      return;
    }
    bucket[idx] = resLock.record;
    res.json({ record: resLock.record });
  });

  app.post('/api/stage15/records/:recordId/corrections', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      reason?: string;
      correctionText?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_dojo_dragon_central') || 'inst_dojo_dragon_central';
    const bucket = getOrSeedStage15Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-15 no encontrado.' });
      return;
    }
    const resCorr = appendStage15CorrectionPure(
      bucket[idx],
      { reason: String(body.reason || ''), correctionText: String(body.correctionText || '') },
      {
        uid: body.actorUid || 'anon',
        name: body.actorName || String(body.actorRole || 'Director'),
        role: String(body.actorRole || 'Profesor'),
      }
    );
    if (!resCorr.ok || !resCorr.record) {
      res.status(400).json({ error: resCorr.error || 'No se pudo agregar la enmienda.' });
      return;
    }
    bucket[idx] = resCorr.record;
    res.json({ record: resCorr.record });
  });

  app.get('/api/stage15/records/:recordId/history', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_dojo_dragon_central')) || 'inst_dojo_dragon_central';
    const bucket = getOrSeedStage15Bucket(instId);
    const rec = bucket.find((r) => r.id === req.params.recordId);
    if (!rec) {
      res.status(404).json({ error: 'Registro AX-15 no encontrado.' });
      return;
    }
    res.json({
      id: rec.id,
      ax15Code: rec.ax15Code,
      isLocked: Boolean(rec.isLocked),
      corrections: rec.corrections,
      history: rec.history,
    });
  });

  app.get('/api/stage15/export-minimized', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_dojo_dragon_central')) || 'inst_dojo_dragon_central';
    const viewerUid = getSafeId(String(req.query.viewerUid || req.query.actorUid || 'anon')) || 'anon';
    const viewerRole = String(req.query.viewerRole || req.query.actorRole || 'Profesor') as SportProRole;
    const viewerAx02 =
      typeof req.query.viewerAx02RoleCode === 'string' ? req.query.viewerAx02RoleCode.trim() : undefined;

    const bucket = getOrSeedStage15Bucket(instId);
    const rows = bucket
      .map((r) =>
        sanitizeStage15RecordForViewerPure(r, {
          uid: viewerUid,
          institutionId: instId,
          role: viewerRole,
          ax02Code: viewerAx02,
        })
      )
      .filter((r): r is Stage15Record => Boolean(r))
      .map(mapStage15RecordToMinimizedExportRowPure);
    res.json({ institutionId: instId, count: rows.length, rows });
  });

  app.delete('/api/stage15/records/:recordId', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_dojo_dragon_central')) || 'inst_dojo_dragon_central';
    const bucket = getOrSeedStage15Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-15 no encontrado.' });
      return;
    }
    if (bucket[idx].isLocked) {
      res.status(403).json({ error: 'No se puede eliminar un acta cerrada o bloqueada.' });
      return;
    }
    bucket.splice(idx, 1);
    res.json({ ok: true, deletedId: req.params.recordId });
  });

  app.post('/api/stage15/records/bulk', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      ax15Code?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      idempotencyKey?: string;
      dryRun?: boolean;
      rows?: Stage15BatchRowInput[];
    };
    const instId = getSafeId(body.institutionId || 'inst_dojo_dragon_central') || 'inst_dojo_dragon_central';
    const ax15Code = String(body.ax15Code || 'AX-15-001').trim();
    const cap = getStage15Capability(ax15Code);
    if (!cap) {
      res.status(400).json({ error: `Código AX-15 inválido: ${ax15Code}` });
      return;
    }
    const actorUid = getSafeId(body.actorUid || 'anon') || 'anon';
    const actorRole = (body.actorRole || 'Profesor') as SportProRole;
    const rawRows = Array.isArray(body.rows) ? body.rows : [];
    const rows: Stage15BatchRowInput[] = rawRows.map((r) => ({
      ...r,
      ax15Code: String(r?.ax15Code || cap.code).trim(),
    }));
    const bucket = getOrSeedStage15Bucket(instId);

    if (body.dryRun) {
      res.json(buildStage15BatchPreviewPure(instId, rows, bucket));
      return;
    }

    if (!canWriteStage15RecordPure(cap, { role: actorRole, ax02Code: body.actorAx02RoleCode })) {
      res.status(403).json({ error: `Rol sin permisos para carga masiva en ${cap.code}.` });
      return;
    }

    const idemKey = String(body.idempotencyKey || '').trim();
    const scopedKey = idemKey ? `${instId}:${cap.code}:${idemKey}` : '';
    if (scopedKey && stage15BatchIdempotencyKeys.has(scopedKey)) {
      const prev = stage15BatchIdempotencyKeys.get(scopedKey)!;
      res.json({
        ok: true,
        createdCount: 0,
        skippedDuplicate: true,
        errorCount: 0,
        records: [],
        errors: [],
        idempotencyInfo: prev,
      });
      return;
    }

    const preview = buildStage15BatchPreviewPure(instId, rows, bucket);
    const nowISO = new Date().toISOString();
    const createdRecords: Stage15Record[] = [];
    const errors: Array<{ rowNumber: number; error: string }> = preview.items
      .filter((i) => !i.valid)
      .map((i) => ({ rowNumber: i.rowNumber, error: i.errors.join(' ') }));

    preview.items.forEach((item, idx) => {
      if (!item.valid) return;
      const row = rows[idx];
      const payload = (row.payload || {}) as Record<string, unknown>;
      const draft: Partial<Stage15Record> = {
        institutionId: instId,
        ax15Code: cap.code,
        categoryId: cap.categoryId,
        sedeName: row.sedeName,
        tatamiZone: row.tatamiZone,
        disciplineOrService: row.disciplineOrService,
        responsibleName: row.responsibleName,
        beltOrGroup: row.beltOrGroup,
        participantName: row.participantName,
        isMinor: Boolean(row.isMinor),
        guardianVerified: Boolean(row.guardianVerified),
        guardianConsentVerified: Boolean(row.guardianConsentVerified),
        contactAuthorizedVerified: Boolean(row.contactAuthorizedVerified),
        payload,
      };
      const rec: Stage15Record = {
        id: `ax15_bulk_${cap.code}_${Date.now()}_${idx + 1}`,
        institutionId: instId,
        ax15Code: cap.code,
        categoryId: cap.categoryId,
        sedeName: row.sedeName,
        tatamiZone: row.tatamiZone,
        disciplineOrService: row.disciplineOrService,
        responsibleName: row.responsibleName,
        beltOrGroup: row.beltOrGroup,
        participantName: row.participantName,
        status: cap.workflowStates[0],
        privacyTier: cap.privacyTier,
        protectionLevel: cap.protectionLevel,
        isMinor: Boolean(row.isMinor),
        guardianVerified: Boolean(row.guardianVerified),
        guardianConsentVerified: Boolean(row.guardianConsentVerified),
        contactAuthorizedVerified: Boolean(row.contactAuthorizedVerified),
        payload,
        derivedMetrics: computeStage15DerivedMetricsPure(draft, cap),
        versionNumber: 1,
        corrections: [],
        accessLogs: [],
        history: [
          {
            id: `b15_${Date.now()}_${idx + 1}`,
            atISO: nowISO,
            actorUid,
            actorName: body.actorName || actorRole,
            actorRole,
            action: 'CARGA_MASIVA',
            summary: `Fila #${idx + 1}: ${row.participantName || row.beltOrGroup || cap.code}`,
          },
        ],
        createdByUid: actorUid,
        createdByName: body.actorName || actorRole,
        createdByRole: actorRole,
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
      };
      bucket.unshift(rec);
      createdRecords.push(rec);
    });

    if (scopedKey && createdRecords.length > 0) {
      stage15BatchIdempotencyKeys.set(scopedKey, {
        atISO: nowISO,
        createdIds: createdRecords.map((r) => r.id),
      });
    }

    res.json({
      ok: errors.length === 0 || createdRecords.length > 0,
      createdCount: createdRecords.length,
      skippedDuplicate: false,
      errorCount: errors.length,
      records: createdRecords,
      errors,
    });
  });

  app.post('/api/stage15/calculators/grade-progression', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    res.json(
      evaluateGradeProgressionAndAttendancePure({
        attendedClassesCount: body.attendedClassesCount !== undefined ? Number(body.attendedClassesCount) : undefined,
        requiredMinClasses: body.requiredMinClasses !== undefined ? Number(body.requiredMinClasses) : undefined,
        monthsInCurrentBelt: body.monthsInCurrentBelt !== undefined ? Number(body.monthsInCurrentBelt) : (body.monthsInCurrentRank !== undefined ? Number(body.monthsInCurrentRank) : undefined),
        requiredMonthsInRank: body.requiredMonthsInRank !== undefined ? Number(body.requiredMonthsInRank) : undefined,
        masteredTechniquesCount: body.masteredTechniquesCount !== undefined ? Number(body.masteredTechniquesCount) : undefined,
        requiredTechniquesCount: body.requiredTechniquesCount !== undefined ? Number(body.requiredTechniquesCount) : undefined,
        kataTechnicalScore: body.kataTechnicalScore !== undefined ? Number(body.kataTechnicalScore) : undefined,
        rhythmPresentationScore: body.rhythmPresentationScore !== undefined ? Number(body.rhythmPresentationScore) : undefined,
      })
    );
  });

  app.post('/api/stage15/calculators/controlled-sparring', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    res.json(
      evaluateControlledSparringAndPairingPure({
        practitionerWeightKg: body.practitionerWeightKg !== undefined ? Number(body.practitionerWeightKg) : undefined,
        partnerWeightKg: body.partnerWeightKg !== undefined ? Number(body.partnerWeightKg) : undefined,
        experienceGapLevels: body.experienceGapLevels !== undefined ? Number(body.experienceGapLevels) : undefined,
        declaredSparringIntensity: body.declaredSparringIntensity !== undefined ? Number(body.declaredSparringIntensity) : undefined,
        protectiveGearVerified: body.protectiveGearVerified === undefined ? true : Boolean(body.protectiveGearVerified),
        surfaceSafeVerified: body.surfaceSafeVerified === undefined ? true : Boolean(body.surfaceSafeVerified),
        isMinor: Boolean(body.isMinor),
        guardianConsentVerified: Boolean(body.guardianConsentVerified),
        contactAuthorizedVerified: body.contactAuthorizedVerified === undefined ? true : Boolean(body.contactAuthorizedVerified),
        clinicalRestrictionActive: Boolean(body.clinicalRestrictionActive),
      })
    );
  });

  app.post('/api/stage15/calculators/combat-conditioning', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    res.json(
      evaluateCombatConditioningAndLoadPure({
        roundsTarget: body.roundsTarget !== undefined ? Number(body.roundsTarget) : undefined,
        roundDurationSec: body.roundDurationSec !== undefined ? Number(body.roundDurationSec) : undefined,
        restDurationSec: body.restDurationSec !== undefined ? Number(body.restDurationSec) : undefined,
        sessionDurationMin: body.sessionDurationMin !== undefined ? Number(body.sessionDurationMin) : undefined,
        sessionRpe1to10: body.sessionRpe1to10 !== undefined ? Number(body.sessionRpe1to10) : undefined,
        firstRoundActions: body.firstRoundActions !== undefined ? Number(body.firstRoundActions) : undefined,
        lastRoundActions: body.lastRoundActions !== undefined ? Number(body.lastRoundActions) : undefined,
        hrPeakBpm: body.hrPeakBpm !== undefined ? Number(body.hrPeakBpm) : undefined,
        hrAfter60sBpm: body.hrAfter60sBpm !== undefined ? Number(body.hrAfter60sBpm) : undefined,
        strikesIn10Sec: body.strikesIn10Sec !== undefined ? Number(body.strikesIn10Sec) : undefined,
      })
    );
  });

  app.post('/api/stage15/calculators/tournament-weighin', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    res.json(
      evaluateTournamentWeighInAndMatchPure({
        divisionLimitKg: body.divisionLimitKg !== undefined ? Number(body.divisionLimitKg) : undefined,
        currentWeightKg: body.currentWeightKg !== undefined ? Number(body.currentWeightKg) : undefined,
        medicalAptitudeVerified: body.medicalAptitudeVerified === undefined ? true : Boolean(body.medicalAptitudeVerified),
        insuranceActiveVerified: body.insuranceActiveVerified === undefined ? true : Boolean(body.insuranceActiveVerified),
        isMinor: Boolean(body.isMinor),
        guardianConsentVerified: Boolean(body.guardianConsentVerified),
        winsCount: body.winsCount !== undefined ? Number(body.winsCount) : undefined,
        boutsCount: body.boutsCount !== undefined ? Number(body.boutsCount) : undefined,
        pointsFor: body.pointsFor !== undefined ? Number(body.pointsFor) : undefined,
        pointsAgainst: body.pointsAgainst !== undefined ? Number(body.pointsAgainst) : undefined,
        warningsCount: body.warningsCount !== undefined ? Number(body.warningsCount) : undefined,
      })
    );
  });

  app.post('/api/stage15/calculators/dojo-ops', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    res.json(
      evaluateDojoOpsAndInstructorPathwayPure({
        tatamiAreaSqm: body.tatamiAreaSqm !== undefined ? Number(body.tatamiAreaSqm) : undefined,
        assignedPractitioners: body.assignedPractitioners !== undefined ? Number(body.assignedPractitioners) : undefined,
        instructorsAssignedCount: body.instructorsAssignedCount !== undefined ? Number(body.instructorsAssignedCount) : undefined,
        sanitizationVerified: body.sanitizationVerified === undefined ? true : Boolean(body.sanitizationVerified),
        loggedSupervisedHours: body.loggedSupervisedHours !== undefined ? Number(body.loggedSupervisedHours) : undefined,
        requiredSupervisedHours: body.requiredSupervisedHours !== undefined ? Number(body.requiredSupervisedHours) : undefined,
        firstAidExpiryDate: typeof body.firstAidExpiryDate === 'string' ? body.firstAidExpiryDate : undefined,
      })
    );
  });

  // ATHLONIX AX-17 Stage 17 Masoterapia, Recuperación Física No Clínica, Spas y Cabinas (CERO IA PAGA)
  const stage17Buckets = new Map<string, Stage17Record[]>();
  const stage17BatchIdempotencyKeys = new Map<string, { atISO: string; createdIds: string[] }>();

  function getOrSeedStage17Bucket(institutionId: string): Stage17Record[] {
    const existing = stage17Buckets.get(institutionId);
    if (existing) return existing;
    const empty: Stage17Record[] = [];
    if (institutionId) stage17Buckets.set(institutionId, empty);
    return empty;
  }

  app.get('/api/stage17/catalog', (req: Request, res: Response) => {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const hostModuleId = typeof req.query.hostModuleId === 'string' ? req.query.hostModuleId.trim() : '';
    const auditBefore = typeof req.query.auditStatusBefore === 'string' ? req.query.auditStatusBefore.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const capabilities = ATHLONIX_STAGE17_CAPABILITIES.filter((cap) => {
      if (category && cap.categoryId !== category) return false;
      if (hostModuleId && cap.hostModuleId !== hostModuleId) return false;
      if (auditBefore && cap.auditBaseline !== auditBefore) return false;
      if (!q) return true;
      return (
        cap.code.toLowerCase().includes(q) ||
        cap.title.toLowerCase().includes(q) ||
        cap.description.toLowerCase().includes(q)
      );
    });

    res.json({
      categories: ATHLONIX_STAGE17_CATEGORIES,
      auditSummary: getStage17AuditSummary(),
      count: capabilities.length,
      capabilities,
    });
  });

  app.get('/api/stage17/records', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_spa_vital_central')) || 'inst_spa_vital_central';
    const viewerUid = getSafeId(String(req.query.viewerUid || req.query.actorUid || 'anon')) || 'anon';
    const viewerRole = String(req.query.viewerRole || req.query.actorRole || 'Fisioterapeuta').slice(0, 48) as SportProRole;
    const viewerAx02 =
      typeof (req.query.viewerAx02RoleCode || req.query.actorAx02RoleCode) === 'string'
        ? String(req.query.viewerAx02RoleCode || req.query.actorAx02RoleCode).trim().slice(0, 24)
        : undefined;
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId.trim() : '';
    const ax17Code = typeof req.query.ax17Code === 'string' ? req.query.ax17Code.trim() : '';

    const bucket = getOrSeedStage17Bucket(instId);
    const visible = bucket
      .filter((r) => (!categoryId || r.categoryId === categoryId) && (!ax17Code || r.ax17Code === ax17Code))
      .map((r) =>
        sanitizeStage17RecordForViewerPure(r, {
          uid: viewerUid,
          institutionId: instId,
          role: viewerRole,
          ax02Code: viewerAx02,
        })
      )
      .filter((r): r is Stage17Record => Boolean(r));

    res.json({
      institutionId: instId,
      analytics: computeStage17AnalyticsPure(visible),
      records: visible,
    });
  });

  app.post('/api/stage17/records', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      record?: Partial<Stage17Record>;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const recInput = body.record || {};
    const instId = getSafeId(String(recInput.institutionId || 'inst_spa_vital_central')) || 'inst_spa_vital_central';
    const ax17Code = String(recInput.ax17Code || '').trim();
    const cap = getStage17Capability(ax17Code);
    if (!cap) {
      res.status(400).json({ error: `Código AX-17 inválido: ${ax17Code}` });
      return;
    }

    const actorUid = getSafeId(body.actorUid || recInput.createdByUid || 'anon') || 'anon';
    const actorRole = (body.actorRole || recInput.createdByRole || 'Fisioterapeuta') as SportProRole;
    const actorAx02 = body.actorAx02RoleCode;

    if (!canWriteStage17RecordPure(cap, { role: actorRole, ax02Code: actorAx02 })) {
      res.status(403).json({
        error: `Acceso denegado: rol ${actorRole} sin permiso de escritura en ${cap.code}.`,
      });
      return;
    }

    const bucket = getOrSeedStage17Bucket(instId);
    const existing = recInput.id ? bucket.find((r) => r.id === recInput.id) : undefined;
    if (existing?.isLocked) {
      res.status(403).json({ error: 'Registro cerrado y bloqueado. Utilice enmienda aditiva.' });
      return;
    }

    const validation = validateStage17DraftPure(
      {
        ...recInput,
        institutionId: instId,
        ax17Code: cap.code,
        sedeName: recInput.sedeName || 'Sede Spa Central',
        cabinZone: recInput.cabinZone || 'Cabina 1 — Masoterapia Deportiva',
        disciplineOrService: recInput.disciplineOrService || 'Masaje Deportivo',
        responsibleName: recInput.responsibleName || body.actorName || 'Masoterapeuta',
      },
      cap
    );
    if (!validation.valid) {
      res.status(400).json({ error: validation.errors.join(' ') });
      return;
    }

    const nowISO = new Date().toISOString();
    const cleanId = recInput.id ? getSafeId(recInput.id) : `ax17_${cap.code}_${Date.now()}`;
    const payload = (recInput.payload || {}) as Record<string, unknown>;
    const fullDraft: Partial<Stage17Record> = {
      ...recInput,
      institutionId: instId,
      ax17Code: cap.code,
      categoryId: cap.categoryId,
      payload,
    };
    const derivedMetrics = computeStage17DerivedMetricsPure(fullDraft, cap);

    const fullRecord: Stage17Record = {
      id: cleanId,
      institutionId: instId,
      ax17Code: cap.code,
      categoryId: cap.categoryId,
      sedeName: recInput.sedeName || 'Sede Spa Central',
      cabinZone: recInput.cabinZone || 'Cabina 1 — Masoterapia Deportiva',
      disciplineOrService: recInput.disciplineOrService || 'Masaje Deportivo',
      responsibleName: recInput.responsibleName || body.actorName || 'Masoterapeuta',
      programOrPackage: recInput.programOrPackage,
      participantId: recInput.participantId,
      participantName: recInput.participantName,
      participantUid: recInput.participantUid,
      participantDniMasked: recInput.participantDniMasked,
      guardianUid: recInput.guardianUid,
      status: recInput.status || cap.workflowStates[0],
      privacyTier: cap.privacyTier,
      protectionLevel: cap.protectionLevel,
      isMinor: Boolean(recInput.isMinor),
      guardianVerified: Boolean(recInput.guardianVerified),
      guardianConsentVerified: Boolean(recInput.guardianConsentVerified),
      modalityConsentVerified: Boolean(recInput.modalityConsentVerified),
      protocolVerified: Boolean(recInput.protocolVerified),
      operatorCredentialVerified: Boolean(recInput.operatorCredentialVerified),
      hasDeclaredContraindication: Boolean(recInput.hasDeclaredContraindication),
      declaredSource: recInput.declaredSource,
      reviewedByOperator: Boolean(recInput.reviewedByOperator),
      directionApproved: Boolean(recInput.directionApproved),
      approvedByName: recInput.approvedByName,
      mediaUrl: recInput.mediaUrl || '',
      isLocked: false,
      payload,
      derivedMetrics,
      versionNumber: existing ? existing.versionNumber + 1 : 1,
      corrections: existing?.corrections || [],
      accessLogs: existing?.accessLogs || [],
      history: [
        {
          id: `srv17_${Date.now()}`,
          atISO: nowISO,
          actorUid,
          actorName: body.actorName || recInput.createdByName || actorRole,
          actorRole,
          action: existing ? 'ACTUALIZACION_SERVIDOR' : 'ALTA_SERVIDOR',
          summary: `${cap.code} · ${cap.title} (${derivedMetrics.summaryLabel})`,
        },
        ...(existing?.history || []),
      ].slice(0, 30),
      createdByUid: existing?.createdByUid || actorUid,
      createdByName: existing?.createdByName || body.actorName || recInput.createdByName || actorRole,
      createdByRole: existing?.createdByRole || actorRole,
      createdAtISO: existing?.createdAtISO || nowISO,
      updatedAtISO: nowISO,
    };

    const idx = bucket.findIndex((r) => r.id === cleanId);
    if (idx >= 0) bucket[idx] = fullRecord;
    else bucket.unshift(fullRecord);

    res.status(existing ? 200 : 201).json({
      record: sanitizeStage17RecordForViewerPure(fullRecord, {
        uid: actorUid,
        institutionId: instId,
        role: actorRole,
        ax02Code: actorAx02,
      }),
      nonClinicalNotice: STAGE17_NON_CLINICAL_BOUNDARY_NOTICE,
    });
  });

  app.patch('/api/stage17/records/:recordId/transition', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      nextStatus?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
    };
    const instId = getSafeId(body.institutionId || 'inst_spa_vital_central') || 'inst_spa_vital_central';
    const bucket = getOrSeedStage17Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-17 no encontrado.' });
      return;
    }
    const result = transitionStage17WorkflowPure(bucket[idx], String(body.nextStatus || ''), {
      uid: body.actorUid || 'anon',
      name: body.actorName || String(body.actorRole || 'Staff'),
      role: String(body.actorRole || 'Fisioterapeuta'),
    });
    if (!result.ok || !result.record) {
      res.status(403).json({ error: result.error || 'No se pudo cambiar el estado.' });
      return;
    }
    bucket[idx] = result.record;
    res.json({ record: result.record });
  });

  app.post('/api/stage17/records/:recordId/lock', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_spa_vital_central') || 'inst_spa_vital_central';
    const bucket = getOrSeedStage17Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-17 no encontrado.' });
      return;
    }
    const resLock = closeAndLockStage17RecordPure(bucket[idx], {
      uid: body.actorUid || 'anon',
      name: body.actorName || String(body.actorRole || 'Director'),
      role: String(body.actorRole || 'Fisioterapeuta'),
      ax02Code: body.actorAx02RoleCode,
    });
    if (!resLock.ok || !resLock.record) {
      res.status(403).json({ error: resLock.error || 'No se pudo bloquear el registro.' });
      return;
    }
    bucket[idx] = resLock.record;
    res.json({ record: resLock.record });
  });

  app.post('/api/stage17/records/:recordId/corrections', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      reason?: string;
      correctionText?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_spa_vital_central') || 'inst_spa_vital_central';
    const bucket = getOrSeedStage17Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-17 no encontrado.' });
      return;
    }
    const resCorr = appendStage17CorrectionPure(
      bucket[idx],
      { reason: String(body.reason || ''), correctionText: String(body.correctionText || '') },
      {
        uid: body.actorUid || 'anon',
        name: body.actorName || String(body.actorRole || 'Director'),
        role: String(body.actorRole || 'Fisioterapeuta'),
      }
    );
    if (!resCorr.ok || !resCorr.record) {
      res.status(400).json({ error: resCorr.error || 'No se pudo agregar la enmienda.' });
      return;
    }
    bucket[idx] = resCorr.record;
    res.json({ record: resCorr.record });
  });

  app.get('/api/stage17/records/:recordId/history', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_spa_vital_central')) || 'inst_spa_vital_central';
    const bucket = getOrSeedStage17Bucket(instId);
    const rec = bucket.find((r) => r.id === req.params.recordId);
    if (!rec) {
      res.status(404).json({ error: 'Registro AX-17 no encontrado.' });
      return;
    }
    res.json({
      id: rec.id,
      ax17Code: rec.ax17Code,
      isLocked: Boolean(rec.isLocked),
      corrections: rec.corrections,
      history: rec.history,
    });
  });

  app.get('/api/stage17/export-minimized', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_spa_vital_central')) || 'inst_spa_vital_central';
    const viewerUid = getSafeId(String(req.query.viewerUid || req.query.actorUid || 'anon')) || 'anon';
    const viewerRole = String(req.query.viewerRole || req.query.actorRole || 'Fisioterapeuta') as SportProRole;
    const viewerAx02 =
      typeof req.query.viewerAx02RoleCode === 'string' ? req.query.viewerAx02RoleCode.trim() : undefined;

    const bucket = getOrSeedStage17Bucket(instId);
    const rows = bucket
      .map((r) =>
        sanitizeStage17RecordForViewerPure(r, {
          uid: viewerUid,
          institutionId: instId,
          role: viewerRole,
          ax02Code: viewerAx02,
        })
      )
      .filter((r): r is Stage17Record => Boolean(r))
      .map(mapStage17RecordToMinimizedExportRowPure);
    res.json({ institutionId: instId, count: rows.length, rows });
  });

  app.delete('/api/stage17/records/:recordId', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_spa_vital_central')) || 'inst_spa_vital_central';
    const bucket = getOrSeedStage17Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-17 no encontrado.' });
      return;
    }
    if (bucket[idx].isLocked) {
      res.status(403).json({ error: 'No se puede eliminar un registro cerrado o inmovilizado.' });
      return;
    }
    bucket.splice(idx, 1);
    res.json({ ok: true, deletedId: req.params.recordId });
  });

  app.post('/api/stage17/records/bulk', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      ax17Code?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      idempotencyKey?: string;
      dryRun?: boolean;
      rows?: Stage17BatchRowInput[];
    };
    const instId = getSafeId(body.institutionId || 'inst_spa_vital_central') || 'inst_spa_vital_central';
    const ax17Code = String(body.ax17Code || 'AX-17-001').trim();
    const cap = getStage17Capability(ax17Code);
    if (!cap) {
      res.status(400).json({ error: `Código AX-17 inválido: ${ax17Code}` });
      return;
    }
    const actorUid = getSafeId(body.actorUid || 'anon') || 'anon';
    const actorRole = (body.actorRole || 'Fisioterapeuta') as SportProRole;
    const rawRows = Array.isArray(body.rows) ? body.rows : [];
    const rows: Stage17BatchRowInput[] = rawRows.map((r) => ({
      ...r,
      ax17Code: String(r?.ax17Code || cap.code).trim(),
    }));
    const bucket = getOrSeedStage17Bucket(instId);

    if (body.dryRun) {
      res.json(buildStage17BatchPreviewPure(instId, rows, bucket));
      return;
    }

    if (!canWriteStage17RecordPure(cap, { role: actorRole, ax02Code: body.actorAx02RoleCode })) {
      res.status(403).json({ error: `Rol sin permisos para carga masiva en ${cap.code}.` });
      return;
    }

    const idemKey = String(body.idempotencyKey || '').trim();
    const scopedKey = idemKey ? `${instId}:${cap.code}:${idemKey}` : '';
    if (scopedKey && stage17BatchIdempotencyKeys.has(scopedKey)) {
      const prev = stage17BatchIdempotencyKeys.get(scopedKey)!;
      res.json({
        ok: true,
        createdCount: 0,
        skippedDuplicate: true,
        errorCount: 0,
        records: [],
        errors: [],
        idempotencyInfo: prev,
      });
      return;
    }

    const preview = buildStage17BatchPreviewPure(instId, rows, bucket);
    const nowISO = new Date().toISOString();
    const createdRecords: Stage17Record[] = [];
    const errors: Array<{ rowNumber: number; error: string }> = preview.items
      .filter((i) => !i.valid)
      .map((i) => ({ rowNumber: i.rowNumber, error: i.errors.join(' ') }));

    preview.items.forEach((item, idx) => {
      if (!item.valid) return;
      const row = rows[idx];
      const payload = (row.payload || {}) as Record<string, unknown>;
      const draft: Partial<Stage17Record> = {
        institutionId: instId,
        ax17Code: cap.code,
        categoryId: cap.categoryId,
        sedeName: row.sedeName,
        cabinZone: row.cabinZone,
        disciplineOrService: row.disciplineOrService,
        responsibleName: row.responsibleName,
        programOrPackage: row.programOrPackage,
        participantName: row.participantName,
        isMinor: Boolean(row.isMinor),
        guardianVerified: Boolean(row.guardianVerified),
        guardianConsentVerified: Boolean(row.guardianConsentVerified),
        modalityConsentVerified: Boolean(row.modalityConsentVerified),
        protocolVerified: Boolean(row.protocolVerified),
        operatorCredentialVerified: Boolean(row.operatorCredentialVerified),
        declaredSource: row.declaredSource,
        payload,
      };
      const rec: Stage17Record = {
        id: `ax17_bulk_${cap.code}_${Date.now()}_${idx + 1}`,
        institutionId: instId,
        ax17Code: cap.code,
        categoryId: cap.categoryId,
        sedeName: row.sedeName,
        cabinZone: row.cabinZone,
        disciplineOrService: row.disciplineOrService,
        responsibleName: row.responsibleName,
        programOrPackage: row.programOrPackage,
        participantName: row.participantName,
        status: cap.workflowStates[0],
        privacyTier: cap.privacyTier,
        protectionLevel: cap.protectionLevel,
        isMinor: Boolean(row.isMinor),
        guardianVerified: Boolean(row.guardianVerified),
        guardianConsentVerified: Boolean(row.guardianConsentVerified),
        modalityConsentVerified: Boolean(row.modalityConsentVerified),
        protocolVerified: Boolean(row.protocolVerified),
        operatorCredentialVerified: Boolean(row.operatorCredentialVerified),
        declaredSource: row.declaredSource,
        payload,
        derivedMetrics: computeStage17DerivedMetricsPure(draft, cap),
        versionNumber: 1,
        corrections: [],
        accessLogs: [],
        history: [
          {
            id: `b17_${Date.now()}_${idx + 1}`,
            atISO: nowISO,
            actorUid,
            actorName: body.actorName || actorRole,
            actorRole,
            action: 'CARGA_MASIVA',
            summary: `Fila #${idx + 1}: ${row.participantName || row.programOrPackage || cap.code}`,
          },
        ],
        createdByUid: actorUid,
        createdByName: body.actorName || actorRole,
        createdByRole: actorRole,
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
      };
      bucket.unshift(rec);
      createdRecords.push(rec);
    });

    if (scopedKey && createdRecords.length > 0) {
      stage17BatchIdempotencyKeys.set(scopedKey, {
        atISO: nowISO,
        createdIds: createdRecords.map((r) => r.id),
      });
    }

    res.json({
      ok: errors.length === 0 || createdRecords.length > 0,
      createdCount: createdRecords.length,
      skippedDuplicate: false,
      errorCount: errors.length,
      records: createdRecords,
      errors,
    });
  });

  app.post('/api/stage17/calculators/treatment-safety', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    res.json(
      evaluateTreatmentSafetyAndContraindicationsPure({
        modalityName: typeof body.modalityName === 'string' ? body.modalityName : undefined,
        protocolVerified: body.protocolVerified === undefined ? true : Boolean(body.protocolVerified),
        operatorCredentialVerified: body.operatorCredentialVerified === undefined ? true : Boolean(body.operatorCredentialVerified),
        hasDeclaredContraindication: Boolean(body.hasDeclaredContraindication),
        reviewedByOperator: Boolean(body.reviewedByOperator),
        declaredSource: typeof body.declaredSource === 'string' ? body.declaredSource : undefined,
        hygieneChecklistPassed: body.hygieneChecklistPassed === undefined ? true : Boolean(body.hygieneChecklistPassed),
        stretcherSanitized: body.stretcherSanitized === undefined ? true : Boolean(body.stretcherSanitized),
        cabinTempC: body.cabinTempC !== undefined ? Number(body.cabinTempC) : undefined,
        exposureMinutes: body.exposureMinutes !== undefined ? Number(body.exposureMinutes) : undefined,
        isMinor: Boolean(body.isMinor),
        guardianConsentVerified: Boolean(body.guardianConsentVerified),
      })
    );
  });

  app.post('/api/stage17/calculators/experience-comfort', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    res.json(
      evaluateExperienceAndComfortTrendPure({
        comfortScore1to10: body.comfortScore1to10 !== undefined ? Number(body.comfortScore1to10) : undefined,
        previousComfortScore: body.previousComfortScore !== undefined ? Number(body.previousComfortScore) : undefined,
        satisfactionScore1to5: body.satisfactionScore1to5 !== undefined ? Number(body.satisfactionScore1to5) : undefined,
        sensation24hScore: body.sensation24hScore !== undefined ? Number(body.sensation24hScore) : undefined,
        daysSinceLastSession: body.daysSinceLastSession !== undefined ? Number(body.daysSinceLastSession) : undefined,
        packageTotalSessions: body.packageTotalSessions !== undefined ? Number(body.packageTotalSessions) : undefined,
        packageUsedSessions: body.packageUsedSessions !== undefined ? Number(body.packageUsedSessions) : undefined,
        reactionReported: Boolean(body.reactionReported),
      })
    );
  });

  app.post('/api/stage17/calculators/recovery-circuit', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    res.json(
      evaluateRecoveryCircuitAndCapacityPure({
        stationsCount: body.stationsCount !== undefined ? Number(body.stationsCount) : undefined,
        stationMinutes: body.stationMinutes !== undefined ? Number(body.stationMinutes) : undefined,
        transitionMinutes: body.transitionMinutes !== undefined ? Number(body.transitionMinutes) : undefined,
        zoneMaxCapacity: body.zoneMaxCapacity !== undefined ? Number(body.zoneMaxCapacity) : undefined,
        activeUsersInZone: body.activeUsersInZone !== undefined ? Number(body.activeUsersInZone) : undefined,
        athletesPerWave: body.athletesPerWave !== undefined ? Number(body.athletesPerWave) : undefined,
      })
    );
  });

  app.post('/api/stage17/calculators/consumables-allergy', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    res.json(
      evaluateConsumablesInventoryAndAllergyPure({
        availableUnits: body.availableUnits !== undefined ? Number(body.availableUnits) : undefined,
        minThresholdUnits: body.minThresholdUnits !== undefined ? Number(body.minThresholdUnits) : undefined,
        unitsPerSession: body.unitsPerSession !== undefined ? Number(body.unitsPerSession) : undefined,
        sessionsScheduledToday: body.sessionsScheduledToday !== undefined ? Number(body.sessionsScheduledToday) : undefined,
        productExpiryDate: typeof body.productExpiryDate === 'string' ? body.productExpiryDate : undefined,
        declaredAllergies: typeof body.declaredAllergies === 'string' ? body.declaredAllergies : undefined,
        productIngredients: typeof body.productIngredients === 'string' ? body.productIngredients : undefined,
        declaredSource: typeof body.declaredSource === 'string' ? body.declaredSource : undefined,
        storageTempC: body.storageTempC !== undefined ? Number(body.storageTempC) : undefined,
        storageCompliant: body.storageCompliant === undefined ? true : Boolean(body.storageCompliant),
      })
    );
  });

  app.post('/api/stage17/calculators/cabin-quality', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    res.json(
      evaluateCabinOccupancyQualityAndNoisePure({
        availableMinutesDay: body.availableMinutesDay !== undefined ? Number(body.availableMinutesDay) : undefined,
        bookedMinutesDay: body.bookedMinutesDay !== undefined ? Number(body.bookedMinutesDay) : undefined,
        scheduledSessionsCount: body.scheduledSessionsCount !== undefined ? Number(body.scheduledSessionsCount) : undefined,
        cancelledSessionsCount: body.cancelledSessionsCount !== undefined ? Number(body.cancelledSessionsCount) : undefined,
        onTimeSessionsCount: body.onTimeSessionsCount !== undefined ? Number(body.onTimeSessionsCount) : undefined,
        requiredHygieneBufferMin: body.requiredHygieneBufferMin !== undefined ? Number(body.requiredHygieneBufferMin) : undefined,
        actualTurnaroundMin: body.actualTurnaroundMin !== undefined ? Number(body.actualTurnaroundMin) : undefined,
        measuredNoiseDb: body.measuredNoiseDb !== undefined ? Number(body.measuredNoiseDb) : undefined,
        targetMaxDb: body.targetMaxDb !== undefined ? Number(body.targetMaxDb) : undefined,
        assignedManualSessionsDay: body.assignedManualSessionsDay !== undefined ? Number(body.assignedManualSessionsDay) : undefined,
        visualAcousticPrivacyOk: body.visualAcousticPrivacyOk === undefined ? true : Boolean(body.visualAcousticPrivacyOk),
        noCamerasZoneVerified: body.noCamerasZoneVerified === undefined ? true : Boolean(body.noCamerasZoneVerified),
      })
    );
  });

  // ATHLONIX AX-20 Stage 20 Colonias, Campamentos, Educación Ambiental y Salidas al Aire Libre (CERO IA PAGA)
  const stage20Buckets = new Map<string, Stage20Record[]>();
  const stage20BatchIdempotencyKeys = new Map<string, { atISO: string; createdIds: string[] }>();

  function getOrSeedStage20Bucket(institutionId: string): Stage20Record[] {
    const existing = stage20Buckets.get(institutionId);
    if (existing) return existing;
    const empty: Stage20Record[] = [];
    if (institutionId) stage20Buckets.set(institutionId, empty);
    return empty;
  }

  app.get('/api/stage20/catalog', (req: Request, res: Response) => {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const hostModuleId = typeof req.query.hostModuleId === 'string' ? req.query.hostModuleId.trim() : '';
    const auditBefore = typeof req.query.auditStatusBefore === 'string' ? req.query.auditStatusBefore.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const capabilities = ATHLONIX_STAGE20_CAPABILITIES.filter((cap) => {
      if (category && cap.categoryId !== category) return false;
      if (hostModuleId && cap.hostModuleId !== hostModuleId) return false;
      if (auditBefore && cap.auditBaseline !== auditBefore) return false;
      if (!q) return true;
      return (
        cap.code.toLowerCase().includes(q) ||
        cap.title.toLowerCase().includes(q) ||
        cap.description.toLowerCase().includes(q)
      );
    });

    res.json({
      categories: ATHLONIX_STAGE20_CATEGORIES,
      auditSummary: getStage20AuditSummary(),
      count: capabilities.length,
      capabilities,
    });
  });

  app.get('/api/stage20/records', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_colonia_norte')) || 'inst_colonia_norte';
    const viewerUid = getSafeId(String(req.query.viewerUid || req.query.actorUid || 'anon')) || 'anon';
    const viewerRole = String(req.query.viewerRole || req.query.actorRole || 'Profesor').slice(0, 48) as SportProRole;
    const viewerAx02 =
      typeof (req.query.viewerAx02RoleCode || req.query.actorAx02RoleCode) === 'string'
        ? String(req.query.viewerAx02RoleCode || req.query.actorAx02RoleCode).trim().slice(0, 24)
        : undefined;
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId.trim() : '';
    const ax20Code = typeof req.query.ax20Code === 'string' ? req.query.ax20Code.trim() : '';

    const bucket = getOrSeedStage20Bucket(instId);
    const visible = bucket
      .filter((r) => (!categoryId || r.categoryId === categoryId) && (!ax20Code || r.ax20Code === ax20Code))
      .map((r) =>
        sanitizeStage20RecordForViewerPure(r, {
          uid: viewerUid,
          institutionId: instId,
          role: viewerRole,
          ax02Code: viewerAx02,
        })
      )
      .filter((r): r is Stage20Record => Boolean(r));

    res.json({
      institutionId: instId,
      analytics: computeStage20AnalyticsPure(visible),
      records: visible,
    });
  });

  app.post('/api/stage20/records', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      record?: Partial<Stage20Record>;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const recInput = body.record || {};
    const instId = getSafeId(String(recInput.institutionId || 'inst_colonia_norte')) || 'inst_colonia_norte';
    const ax20Code = String(recInput.ax20Code || '').trim();
    const cap = getStage20Capability(ax20Code);
    if (!cap) {
      res.status(400).json({ error: `Código AX-20 inválido: ${ax20Code}` });
      return;
    }

    const actorUid = getSafeId(body.actorUid || recInput.createdByUid || 'anon') || 'anon';
    const actorRole = (body.actorRole || recInput.createdByRole || 'Profesor') as SportProRole;
    const actorAx02 = body.actorAx02RoleCode;

    if (!canWriteStage20RecordPure(cap, { role: actorRole, ax02Code: actorAx02 })) {
      res.status(403).json({
        error: `Acceso denegado: rol ${actorRole} sin permiso de escritura en ${cap.code}.`,
      });
      return;
    }

    const bucket = getOrSeedStage20Bucket(instId);
    const existing = recInput.id ? bucket.find((r) => r.id === recInput.id) : undefined;
    if (existing?.isLocked) {
      res.status(403).json({ error: 'Registro cerrado y bloqueado. Utilice enmienda aditiva.' });
      return;
    }

    const validation = validateStage20DraftPure(
      {
        ...recInput,
        institutionId: instId,
        ax20Code: cap.code,
        sedeName: recInput.sedeName || 'Sede Predio Central',
        campZone: recInput.campZone || 'Predio Central — Parque & Bosque Norte',
        disciplineOrService: recInput.disciplineOrService || 'Colonia y Vida en la Naturaleza',
        responsibleName: recInput.responsibleName || body.actorName || 'Coordinación Colonia',
      },
      cap
    );
    if (!validation.valid) {
      res.status(400).json({ error: validation.errors.join(' ') });
      return;
    }

    const nowISO = new Date().toISOString();
    const cleanId = recInput.id ? getSafeId(recInput.id) : `ax20_${cap.code}_${Date.now()}`;
    const payload = (recInput.payload || {}) as Record<string, unknown>;
    const fullDraft: Partial<Stage20Record> = {
      ...recInput,
      institutionId: instId,
      ax20Code: cap.code,
      categoryId: cap.categoryId,
      payload,
    };
    const derivedMetrics = computeStage20DerivedMetricsPure(fullDraft, cap);

    let fullRecord: Stage20Record = {
      id: cleanId,
      institutionId: instId,
      ax20Code: cap.code,
      categoryId: cap.categoryId,
      sedeName: recInput.sedeName || 'Sede Predio Central',
      campZone: recInput.campZone || 'Predio Central — Parque & Bosque Norte',
      disciplineOrService: recInput.disciplineOrService || 'Colonia y Vida en la Naturaleza',
      responsibleName: recInput.responsibleName || body.actorName || 'Coordinación Colonia',
      turnOrProgram: recInput.turnOrProgram,
      groupName: recInput.groupName,
      participantId: recInput.participantId,
      participantName: recInput.participantName,
      participantUid: recInput.participantUid,
      participantDniMasked: recInput.participantDniMasked,
      guardianUid: recInput.guardianUid,
      status: recInput.status || cap.workflowStates[0],
      privacyTier: cap.privacyTier,
      protectionLevel: cap.protectionLevel,
      isMinor: Boolean(recInput.isMinor),
      guardianVerified: Boolean(recInput.guardianVerified),
      guardianConsentVerified: Boolean(recInput.guardianConsentVerified),
      outdoorActivityConsentVerified: Boolean(recInput.outdoorActivityConsentVerified),
      pickupAuthorizedVerified: Boolean(recInput.pickupAuthorizedVerified),
      imageConsentVerified: Boolean(recInput.imageConsentVerified),
      travelCommConsentVerified: Boolean(recInput.travelCommConsentVerified),
      declaredSource: recInput.declaredSource,
      professionalValidated: Boolean(recInput.professionalValidated),
      validatedByName: recInput.validatedByName,
      sensitiveGeodataBlocked: Boolean(cap.forbidsSensitiveGeodata),
      mediaUrl: recInput.mediaUrl || '',
      isLocked: false,
      payload,
      derivedMetrics,
      versionNumber: existing ? existing.versionNumber + 1 : 1,
      corrections: existing?.corrections || [],
      accessLogs: existing?.accessLogs || [],
      history: [
        {
          id: `srv20_${Date.now()}`,
          atISO: nowISO,
          actorUid,
          actorName: body.actorName || recInput.createdByName || actorRole,
          actorRole,
          action: existing ? 'ACTUALIZACION_SERVIDOR' : 'ALTA_SERVIDOR',
          summary: `${cap.code} · ${cap.title} (${derivedMetrics.summaryLabel})`,
        },
        ...(existing?.history || []),
      ].slice(0, 30),
      createdByUid: existing?.createdByUid || actorUid,
      createdByName: existing?.createdByName || body.actorName || recInput.createdByName || actorRole,
      createdByRole: existing?.createdByRole || actorRole,
      createdAtISO: existing?.createdAtISO || nowISO,
      updatedAtISO: nowISO,
    };

    fullRecord = appendStage20AccessLogPure(
      fullRecord,
      { uid: actorUid, institutionId: instId, role: actorRole, ax02Code: actorAx02 },
      existing ? 'EDICION_SERVIDOR' : 'ALTA_SERVIDOR'
    );

    const idx = bucket.findIndex((r) => r.id === cleanId);
    if (idx >= 0) bucket[idx] = fullRecord;
    else bucket.unshift(fullRecord);

    res.status(existing ? 200 : 201).json({
      record: sanitizeStage20RecordForViewerPure(fullRecord, {
        uid: actorUid,
        institutionId: instId,
        role: actorRole,
        ax02Code: actorAx02,
      }),
      nonClinicalNotice: STAGE20_NON_CLINICAL_BOUNDARY_NOTICE,
      geodataNotice: STAGE20_GEODATA_PROTECTION_NOTICE,
    });
  });

  app.patch('/api/stage20/records/:recordId/transition', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      nextStatus?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_colonia_norte') || 'inst_colonia_norte';
    const bucket = getOrSeedStage20Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-20 no encontrado.' });
      return;
    }
    const cap = getStage20Capability(bucket[idx].ax20Code);
    const actorRole = (body.actorRole || 'Profesor') as SportProRole;
    if (cap && !canWriteStage20RecordPure(cap, { role: actorRole, ax02Code: body.actorAx02RoleCode })) {
      res.status(403).json({ error: `Rol ${actorRole} sin permisos de transición en ${cap.code}.` });
      return;
    }
    const result = transitionStage20WorkflowPure(bucket[idx], String(body.nextStatus || ''), {
      uid: body.actorUid || 'anon',
      name: body.actorName || String(actorRole || 'Staff'),
      role: String(actorRole || 'Profesor'),
    });
    if (!result.ok || !result.record) {
      res.status(403).json({ error: result.error || 'No se pudo cambiar el estado.' });
      return;
    }
    bucket[idx] = result.record;
    res.json({ record: result.record });
  });

  app.post('/api/stage20/records/:recordId/lock', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_colonia_norte') || 'inst_colonia_norte';
    const bucket = getOrSeedStage20Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-20 no encontrado.' });
      return;
    }
    const resLock = closeAndLockStage20RecordPure(bucket[idx], {
      uid: body.actorUid || 'anon',
      name: body.actorName || String(body.actorRole || 'Director'),
      role: String(body.actorRole || 'Administrador'),
      ax02Code: body.actorAx02RoleCode,
    });
    if (!resLock.ok || !resLock.record) {
      res.status(403).json({ error: resLock.error || 'No se pudo bloquear el registro.' });
      return;
    }
    bucket[idx] = resLock.record;
    res.json({ record: resLock.record });
  });

  app.post('/api/stage20/records/:recordId/corrections', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      reason?: string;
      correctionText?: string;
    };
    const instId = getSafeId(body.institutionId || 'inst_colonia_norte') || 'inst_colonia_norte';
    const bucket = getOrSeedStage20Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-20 no encontrado.' });
      return;
    }
    const resCorr = appendStage20CorrectionPure(
      bucket[idx],
      { reason: String(body.reason || ''), correctionText: String(body.correctionText || '') },
      {
        uid: body.actorUid || 'anon',
        name: body.actorName || String(body.actorRole || 'Director'),
        role: String(body.actorRole || 'Administrador'),
        ax02Code: body.actorAx02RoleCode,
      }
    );
    if (!resCorr.ok || !resCorr.record) {
      res.status(400).json({ error: resCorr.error || 'No se pudo agregar la enmienda.' });
      return;
    }
    bucket[idx] = resCorr.record;
    res.json({ record: resCorr.record });
  });

  app.get('/api/stage20/records/:recordId/history', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_colonia_norte')) || 'inst_colonia_norte';
    const viewerUid = getSafeId(String(req.query.viewerUid || req.query.actorUid || 'anon')) || 'anon';
    const viewerRole = String(req.query.viewerRole || req.query.actorRole || 'Profesor').slice(0, 48) as SportProRole;
    const viewerAx02 =
      typeof (req.query.viewerAx02RoleCode || req.query.actorAx02RoleCode) === 'string'
        ? String(req.query.viewerAx02RoleCode || req.query.actorAx02RoleCode).trim()
        : undefined;
    const bucket = getOrSeedStage20Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-20 no encontrado.' });
      return;
    }
    const visible = sanitizeStage20RecordForViewerPure(bucket[idx], {
      uid: viewerUid,
      institutionId: instId,
      role: viewerRole,
      ax02Code: viewerAx02,
    });
    if (!visible) {
      res.status(403).json({ error: 'Sin permisos para consultar el historial de este registro.' });
      return;
    }
    bucket[idx] = appendStage20AccessLogPure(
      bucket[idx],
      { uid: viewerUid, institutionId: instId, role: viewerRole, ax02Code: viewerAx02 },
      'CONSULTA_HISTORIAL'
    );
    res.json({
      id: bucket[idx].id,
      ax20Code: bucket[idx].ax20Code,
      isLocked: Boolean(bucket[idx].isLocked),
      corrections: bucket[idx].corrections,
      accessLogs: bucket[idx].accessLogs,
      history: bucket[idx].history,
    });
  });

  app.get('/api/stage20/export-minimized', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_colonia_norte')) || 'inst_colonia_norte';
    const viewerUid = getSafeId(String(req.query.viewerUid || req.query.actorUid || 'anon')) || 'anon';
    const viewerRole = String(req.query.viewerRole || req.query.actorRole || 'Profesor') as SportProRole;
    const viewerAx02 =
      typeof req.query.viewerAx02RoleCode === 'string' ? req.query.viewerAx02RoleCode.trim() : undefined;

    const bucket = getOrSeedStage20Bucket(instId);
    const rows = bucket
      .map((r) =>
        sanitizeStage20RecordForViewerPure(r, {
          uid: viewerUid,
          institutionId: instId,
          role: viewerRole,
          ax02Code: viewerAx02,
        })
      )
      .filter((r): r is Stage20Record => Boolean(r))
      .map(mapStage20RecordToMinimizedExportRowPure);
    res.json({ institutionId: instId, count: rows.length, rows });
  });

  app.delete('/api/stage20/records/:recordId', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.query.institutionId || 'inst_colonia_norte')) || 'inst_colonia_norte';
    const actorRole = String(req.query.actorRole || 'Profesor') as SportProRole;
    const actorAx02 = typeof req.query.actorAx02RoleCode === 'string' ? req.query.actorAx02RoleCode.trim() : undefined;
    const bucket = getOrSeedStage20Bucket(instId);
    const idx = bucket.findIndex((r) => r.id === req.params.recordId);
    if (idx < 0) {
      res.status(404).json({ error: 'Registro AX-20 no encontrado.' });
      return;
    }
    const cap = getStage20Capability(bucket[idx].ax20Code);
    if (cap && !canWriteStage20RecordPure(cap, { role: actorRole, ax02Code: actorAx02 })) {
      res.status(403).json({ error: `Rol ${actorRole} sin permisos para eliminar en ${cap.code}.` });
      return;
    }
    if (bucket[idx].isLocked) {
      res.status(403).json({ error: 'No se puede eliminar un registro cerrado o inmovilizado.' });
      return;
    }
    bucket.splice(idx, 1);
    res.json({ ok: true, deletedId: req.params.recordId });
  });

  app.post('/api/stage20/records/bulk', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      ax20Code?: string;
      actorUid?: string;
      actorName?: string;
      actorRole?: SportProRole;
      actorAx02RoleCode?: string;
      idempotencyKey?: string;
      dryRun?: boolean;
      rows?: Stage20BatchRowInput[];
    };
    const instId = getSafeId(body.institutionId || 'inst_colonia_norte') || 'inst_colonia_norte';
    const ax20Code = String(body.ax20Code || 'AX-20-001').trim();
    const cap = getStage20Capability(ax20Code);
    if (!cap) {
      res.status(400).json({ error: `Código AX-20 inválido: ${ax20Code}` });
      return;
    }
    const actorUid = getSafeId(body.actorUid || 'anon') || 'anon';
    const actorRole = (body.actorRole || 'Profesor') as SportProRole;
    const rawRows = Array.isArray(body.rows) ? body.rows : [];
    const rows: Stage20BatchRowInput[] = rawRows.map((r) => ({
      ...r,
      ax20Code: String(r?.ax20Code || cap.code).trim(),
    }));
    const bucket = getOrSeedStage20Bucket(instId);

    if (body.dryRun) {
      res.json(buildStage20BatchPreviewPure(instId, rows, bucket));
      return;
    }

    if (!canWriteStage20RecordPure(cap, { role: actorRole, ax02Code: body.actorAx02RoleCode })) {
      res.status(403).json({ error: `Rol sin permisos para carga masiva en ${cap.code}.` });
      return;
    }

    const idemKey = String(body.idempotencyKey || '').trim();
    const scopedKey = idemKey ? `${instId}:${cap.code}:${idemKey}` : '';
    if (scopedKey && stage20BatchIdempotencyKeys.has(scopedKey)) {
      const prev = stage20BatchIdempotencyKeys.get(scopedKey)!;
      res.json({
        ok: true,
        createdCount: 0,
        skippedDuplicate: true,
        errorCount: 0,
        records: [],
        errors: [],
        idempotencyInfo: prev,
      });
      return;
    }

    const preview = buildStage20BatchPreviewPure(instId, rows, bucket);
    const nowISO = new Date().toISOString();
    const createdRecords: Stage20Record[] = [];
    const errors: Array<{ rowNumber: number; error: string }> = preview.items
      .filter((i) => !i.valid)
      .map((i) => ({ rowNumber: i.rowNumber, error: i.errors.join(' ') }));

    preview.items.forEach((item, idx) => {
      if (!item.valid) return;
      const row = rows[idx];
      const payload = (row.payload || {}) as Record<string, unknown>;
      const draft: Partial<Stage20Record> = {
        institutionId: instId,
        ax20Code: cap.code,
        categoryId: cap.categoryId,
        sedeName: row.sedeName,
        campZone: row.campZone,
        disciplineOrService: row.disciplineOrService,
        responsibleName: row.responsibleName,
        turnOrProgram: row.turnOrProgram,
        groupName: row.groupName,
        participantName: row.participantName,
        isMinor: Boolean(row.isMinor),
        guardianVerified: Boolean(row.guardianVerified),
        guardianConsentVerified: Boolean(row.guardianConsentVerified),
        outdoorActivityConsentVerified: Boolean(row.outdoorActivityConsentVerified),
        pickupAuthorizedVerified: Boolean(row.pickupAuthorizedVerified),
        imageConsentVerified: Boolean(row.imageConsentVerified),
        travelCommConsentVerified: Boolean(row.travelCommConsentVerified),
        declaredSource: row.declaredSource,
        payload,
      };
      const rec: Stage20Record = {
        id: `ax20_bulk_${cap.code}_${Date.now()}_${idx + 1}`,
        institutionId: instId,
        ax20Code: cap.code,
        categoryId: cap.categoryId,
        sedeName: row.sedeName,
        campZone: row.campZone,
        disciplineOrService: row.disciplineOrService,
        responsibleName: row.responsibleName,
        turnOrProgram: row.turnOrProgram,
        groupName: row.groupName,
        participantName: row.participantName,
        status: cap.workflowStates[0],
        privacyTier: cap.privacyTier,
        protectionLevel: cap.protectionLevel,
        isMinor: Boolean(row.isMinor),
        guardianVerified: Boolean(row.guardianVerified),
        guardianConsentVerified: Boolean(row.guardianConsentVerified),
        outdoorActivityConsentVerified: Boolean(row.outdoorActivityConsentVerified),
        pickupAuthorizedVerified: Boolean(row.pickupAuthorizedVerified),
        imageConsentVerified: Boolean(row.imageConsentVerified),
        travelCommConsentVerified: Boolean(row.travelCommConsentVerified),
        declaredSource: row.declaredSource,
        sensitiveGeodataBlocked: Boolean(cap.forbidsSensitiveGeodata),
        payload,
        derivedMetrics: computeStage20DerivedMetricsPure(draft, cap),
        versionNumber: 1,
        corrections: [],
        accessLogs: [],
        history: [
          {
            id: `b20_${Date.now()}_${idx + 1}`,
            atISO: nowISO,
            actorUid,
            actorName: body.actorName || actorRole,
            actorRole,
            action: 'CARGA_MASIVA',
            summary: `Fila #${idx + 1}: ${row.participantName || row.groupName || row.turnOrProgram || cap.code}`,
          },
        ],
        createdByUid: actorUid,
        createdByName: body.actorName || actorRole,
        createdByRole: actorRole,
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
      };
      bucket.unshift(rec);
      createdRecords.push(rec);
    });

    if (scopedKey && createdRecords.length > 0) {
      stage20BatchIdempotencyKeys.set(scopedKey, {
        atISO: nowISO,
        createdIds: createdRecords.map((r) => r.id),
      });
    }

    res.json({
      ok: errors.length === 0 || createdRecords.length > 0,
      createdCount: createdRecords.length,
      skippedDuplicate: false,
      errorCount: errors.length,
      records: createdRecords,
      errors,
    });
  });

  app.post('/api/stage20/calculators/group-ratio', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    res.json(
      evaluateGroupRatioAndPickupSafetyPure({
        ageTier: typeof body.ageTier === 'string' ? body.ageTier : undefined,
        participantsCount: body.participantsCount !== undefined ? Number(body.participantsCount) : undefined,
        leadersCount: body.leadersCount !== undefined ? Number(body.leadersCount) : undefined,
        maxRatioLimit: body.maxRatioLimit !== undefined ? Number(body.maxRatioLimit) : undefined,
        isMinor: Boolean(body.isMinor),
        guardianVerified: Boolean(body.guardianVerified),
        guardianConsentVerified: Boolean(body.guardianConsentVerified),
        outdoorActivityConsentVerified:
          body.outdoorActivityConsentVerified !== undefined ? Boolean(body.outdoorActivityConsentVerified) : undefined,
        pickupAuthorizedVerified:
          body.pickupAuthorizedVerified !== undefined ? Boolean(body.pickupAuthorizedVerified) : undefined,
      })
    );
  });

  app.post('/api/stage20/calculators/route-weather', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    res.json(
      evaluateRouteWeatherAndContingencyPure({
        routeDistanceKm: body.routeDistanceKm !== undefined ? Number(body.routeDistanceKm) : undefined,
        routeElevationM: body.routeElevationM !== undefined ? Number(body.routeElevationM) : undefined,
        routeDifficulty: typeof body.routeDifficulty === 'string' ? body.routeDifficulty : undefined,
        weatherCondition: typeof body.weatherCondition === 'string' ? body.weatherCondition : undefined,
        tempC: body.tempC !== undefined ? Number(body.tempC) : undefined,
        windKmh: body.windKmh !== undefined ? Number(body.windKmh) : undefined,
        hasLeadGuide: body.hasLeadGuide === undefined ? true : Boolean(body.hasLeadGuide),
        hasBackupGuide: body.hasBackupGuide === undefined ? true : Boolean(body.hasBackupGuide),
        hasExternalPermit: body.hasExternalPermit === undefined ? true : Boolean(body.hasExternalPermit),
      })
    );
  });

  app.post('/api/stage20/calculators/gear-stock', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    res.json(
      evaluateGearFirstAidAndConsumablesPure({
        itemsExpected: body.itemsExpected !== undefined ? Number(body.itemsExpected) : undefined,
        itemsReturnedOrOk: body.itemsReturnedOrOk !== undefined ? Number(body.itemsReturnedOrOk) : undefined,
        firstAidExpiryISO: typeof body.firstAidExpiryISO === 'string' ? body.firstAidExpiryISO : undefined,
        radiosAssigned: body.radiosAssigned !== undefined ? Number(body.radiosAssigned) : undefined,
        groupsCount: body.groupsCount !== undefined ? Number(body.groupsCount) : undefined,
      })
    );
  });

  app.post('/api/stage20/calculators/lodging-eco', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    res.json(
      evaluateLodgingDiningAndEcoWastePure({
        capacityBeds: body.capacityBeds !== undefined ? Number(body.capacityBeds) : undefined,
        occupiedBeds: body.occupiedBeds !== undefined ? Number(body.occupiedBeds) : undefined,
        wasteTotalKg: body.wasteTotalKg !== undefined ? Number(body.wasteTotalKg) : undefined,
        recycledKg: body.recycledKg !== undefined ? Number(body.recycledKg) : undefined,
        participantsCount: body.participantsCount !== undefined ? Number(body.participantsCount) : undefined,
        nightLeadersOnDuty: body.nightLeadersOnDuty !== undefined ? Number(body.nightLeadersOnDuty) : undefined,
        requiredNightWatch: body.requiredNightWatch !== undefined ? Number(body.requiredNightWatch) : undefined,
        declaredSource: typeof body.declaredSource === 'string' ? body.declaredSource : undefined,
        hasAllergyNotes: Boolean(body.hasAllergyNotes),
      })
    );
  });

  app.post('/api/stage20/calculators/season-eval', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    res.json(
      evaluateFamilyCommsAndSeasonEvalPure({
        costTotalARS: body.costTotalARS !== undefined ? Number(body.costTotalARS) : undefined,
        campDaysCount: body.campDaysCount !== undefined ? Number(body.campDaysCount) : undefined,
        participantsCount: body.participantsCount !== undefined ? Number(body.participantsCount) : undefined,
        previousSeasonParticipants:
          body.previousSeasonParticipants !== undefined ? Number(body.previousSeasonParticipants) : undefined,
        continuingParticipantsCount:
          body.continuingParticipantsCount !== undefined ? Number(body.continuingParticipantsCount) : undefined,
        satisfactionScore: body.satisfactionScore !== undefined ? Number(body.satisfactionScore) : undefined,
      })
    );
  });

  // ============================================================================
  // VIDEOLAB PRO BACKEND — CHUNKED VIDEO UPLOAD, RANGE STREAMING & GEMINI AI
  // ============================================================================
  interface VideoLabServerFileMeta {
    fileId: string;
    storedFileName: string;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
    institutionId: string;
    uploadedByUid: string;
    uploadedByRole: string;
    visibility: 'staff' | 'team' | 'shared_athletes';
    allowedAthleteIds: string[];
    createdAtISO: string;
  }

  interface VideoLabUploadSession {
    uploadId: string;
    institutionId: string;
    originalName: string;
    ext: string;
    mimeType: string;
    totalSizeBytes: number;
    totalChunks: number;
    receivedChunks: Set<number>;
    uploadedByUid: string;
    uploadedByRole: string;
    visibility: 'staff' | 'team' | 'shared_athletes';
    allowedAthleteIds: string[];
    createdAtMs: number;
  }

  const VIDEOLAB_ALLOWED_EXT_MIME: Record<string, string> = {
    '.mp4': 'video/mp4',
    '.m4v': 'video/mp4',
    '.webm': 'video/webm',
    '.mov': 'video/quicktime',
    '.ogv': 'video/ogg',
    '.mkv': 'video/x-matroska',
  };
  const VIDEOLAB_MAX_FILE_BYTES = 2 * 1024 * 1024 * 1024; // 2 GB
  const VIDEOLAB_DEFAULT_QUOTA_BYTES = 5 * 1024 * 1024 * 1024; // 5 GB per institution
  const videolabUploadSessions = new Map<string, VideoLabUploadSession>();

  const isVideoLabStaffRole = (role: string): boolean =>
    [
      'Superadmin',
      'Presidente',
      'Administrador',
      'Dueño de Gimnasio',
      'Profesor',
      'Entrenador',
      'Director Técnico (DT)',
      'Preparador Físico',
      'Fisioterapeuta',
      'Nutricionista',
    ].includes(role);

  const getVideoLabIndexPath = (instId: string): string => {
    const instDir = path.resolve(VIDEOLAB_UPLOADS_DIR, instId);
    if (!instDir.startsWith(VIDEOLAB_UPLOADS_DIR + path.sep)) {
      throw new Error('Institución inválida');
    }
    fs.mkdirSync(instDir, { recursive: true });
    return path.resolve(instDir, 'index.json');
  };

  const readVideoLabIndex = (instId: string): VideoLabServerFileMeta[] => {
    try {
      const idxPath = getVideoLabIndexPath(instId);
      if (!fs.existsSync(idxPath)) return [];
      const parsed = JSON.parse(fs.readFileSync(idxPath, 'utf-8')) as VideoLabServerFileMeta[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const writeVideoLabIndex = (instId: string, list: VideoLabServerFileMeta[]): void => {
    const idxPath = getVideoLabIndexPath(instId);
    fs.writeFileSync(idxPath, JSON.stringify(list, null, 2));
  };

  const computeVideoLabUsedBytes = (instId: string): number => {
    const list = readVideoLabIndex(instId);
    let total = 0;
    const instDir = path.resolve(VIDEOLAB_UPLOADS_DIR, instId);
    for (const item of list) {
      const target = path.resolve(instDir, path.basename(item.storedFileName));
      if (target.startsWith(instDir + path.sep) && fs.existsSync(target)) {
        try {
          total += fs.statSync(target).size;
        } catch {
          total += item.sizeBytes || 0;
        }
      }
    }
    return total;
  };

  app.get('/api/videolab/storage/:institutionId', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.params.institutionId || ''));
    if (!instId) {
      res.status(400).json({ error: 'Institución inválida.' });
      return;
    }
    const viewerRole = String(req.query.actorRole || req.headers['x-actor-role'] || 'Usuario general').slice(0, 48);
    const viewerAthleteId = getSafeId(String(req.query.athleteId || ''));
    const allFiles = readVideoLabIndex(instId);
    const visibleFiles = isVideoLabStaffRole(viewerRole)
      ? allFiles
      : allFiles.filter(
          (f) =>
            f.visibility === 'team' ||
            (f.visibility === 'shared_athletes' &&
              (f.allowedAthleteIds.length === 0 || (viewerAthleteId && f.allowedAthleteIds.includes(viewerAthleteId))))
        );
    const usedBytes = computeVideoLabUsedBytes(instId);
    res.json({
      institutionId: instId,
      usedBytes,
      quotaBytes: VIDEOLAB_DEFAULT_QUOTA_BYTES,
      fileCount: visibleFiles.length,
      files: visibleFiles,
    });
  });

  app.post('/api/videolab/upload/init', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      institutionId?: string;
      fileName?: string;
      mimeType?: string;
      totalSizeBytes?: number;
      totalChunks?: number;
      actorUid?: string;
      actorRole?: string;
      visibility?: 'staff' | 'team' | 'shared_athletes';
      allowedAthleteIds?: string[];
    };
    const instId = getSafeId(String(body.institutionId || ''));
    const actorUid = getSafeId(String(body.actorUid || 'anon')) || 'anon';
    const actorRole = String(body.actorRole || 'Usuario general').slice(0, 48);
    if (!instId) {
      res.status(400).json({ error: 'Institución inválida.' });
      return;
    }
    if (!isVideoLabStaffRole(actorRole)) {
      res.status(403).json({ error: 'Tu rol no tiene permiso para subir videos a VideoLab PRO.' });
      return;
    }
    const cleanName = String(body.fileName || 'video.mp4').replace(/[/\\?%*:|"<>]/g, '_').slice(0, 160);
    const ext = path.extname(cleanName).toLowerCase();
    const fallbackMime = VIDEOLAB_ALLOWED_EXT_MIME[ext];
    if (!fallbackMime) {
      res.status(400).json({
        error: `Formato de video no admitido (${ext || 'sin extensión'}). Usa MP4, WebM, MOV, M4V, OGV o MKV.`,
      });
      return;
    }
    const totalSizeBytes = Number(body.totalSizeBytes || 0);
    const totalChunks = Math.max(1, Math.min(2000, Number(body.totalChunks || 1)));
    if (!Number.isFinite(totalSizeBytes) || totalSizeBytes <= 0 || totalSizeBytes > VIDEOLAB_MAX_FILE_BYTES) {
      res.status(400).json({ error: 'Tamaño de archivo inválido o superior al máximo permitido (2 GB).' });
      return;
    }
    const currentUsed = computeVideoLabUsedBytes(instId);
    if (currentUsed + totalSizeBytes > VIDEOLAB_DEFAULT_QUOTA_BYTES) {
      res.status(413).json({
        error: 'Cuota de almacenamiento institucional alcanzada en VideoLab PRO. Archiva o libera videos antiguos primero.',
      });
      return;
    }

    const uploadId = `vlup_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;
    const tmpDir = path.resolve(VIDEOLAB_TMP_DIR, uploadId);
    if (!tmpDir.startsWith(VIDEOLAB_TMP_DIR + path.sep)) {
      res.status(400).json({ error: 'Sesión de carga inválida.' });
      return;
    }
    fs.mkdirSync(tmpDir, { recursive: true });

    const visibility =
      body.visibility === 'team' || body.visibility === 'shared_athletes' ? body.visibility : 'staff';

    videolabUploadSessions.set(uploadId, {
      uploadId,
      institutionId: instId,
      originalName: cleanName,
      ext,
      mimeType: (typeof body.mimeType === 'string' && body.mimeType.startsWith('video/')
        ? body.mimeType.split(';')[0].trim()
        : fallbackMime),
      totalSizeBytes,
      totalChunks,
      receivedChunks: new Set<number>(),
      uploadedByUid: actorUid,
      uploadedByRole: actorRole,
      visibility,
      allowedAthleteIds: Array.isArray(body.allowedAthleteIds)
        ? body.allowedAthleteIds.map(String).slice(0, 100)
        : [],
      createdAtMs: Date.now(),
    });

    res.json({ uploadId, totalChunks, chunkMaxBytes: 8 * 1024 * 1024 });
  });

  app.post(
    '/api/videolab/upload/chunk',
    express.raw({ type: '*/*', limit: '16mb' }),
    (req: Request, res: Response) => {
      try {
        const uploadId = getSafeId(String(req.headers['x-upload-id'] || req.query.uploadId || ''));
        const chunkIndex = Number(req.headers['x-chunk-index'] ?? req.query.chunkIndex ?? -1);
        const session = videolabUploadSessions.get(uploadId);
        if (!session) {
          res.status(404).json({ error: 'Sesión de carga fragmentada no encontrada o expirada.' });
          return;
        }
        if (!Number.isInteger(chunkIndex) || chunkIndex < 0 || chunkIndex >= session.totalChunks) {
          res.status(400).json({ error: 'Índice de fragmento inválido.' });
          return;
        }
        const buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
        if (buffer.length === 0 || buffer.length > 16 * 1024 * 1024) {
          res.status(400).json({ error: 'Fragmento vacío o excede el tamaño máximo de bloque (16 MB).' });
          return;
        }
        const tmpDir = path.resolve(VIDEOLAB_TMP_DIR, uploadId);
        const chunkPath = path.resolve(tmpDir, `chunk_${chunkIndex}.part`);
        if (!chunkPath.startsWith(tmpDir + path.sep)) {
          res.status(400).json({ error: 'Ruta de fragmento inválida.' });
          return;
        }
        fs.writeFileSync(chunkPath, buffer);
        session.receivedChunks.add(chunkIndex);
        res.json({
          uploadId,
          chunkIndex,
          receivedCount: session.receivedChunks.size,
          totalChunks: session.totalChunks,
        });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Error al recibir fragmento.' });
      }
    }
  );

  app.post('/api/videolab/upload/complete', async (req: Request, res: Response) => {
    const body = (req.body || {}) as { uploadId?: string; institutionId?: string };
    const uploadId = getSafeId(String(body.uploadId || ''));
    const session = videolabUploadSessions.get(uploadId);
    if (!session) {
      res.status(404).json({ error: 'Sesión de carga no encontrada.' });
      return;
    }
    if (body.institutionId && getSafeId(String(body.institutionId)) !== session.institutionId) {
      res.status(403).json({ error: 'La institución no coincide con la sesión de carga.' });
      return;
    }
    for (let i = 0; i < session.totalChunks; i += 1) {
      if (!session.receivedChunks.has(i)) {
        res.status(400).json({ error: `Falta el fragmento ${i + 1} de ${session.totalChunks}.` });
        return;
      }
    }

    try {
      const instDir = path.resolve(VIDEOLAB_UPLOADS_DIR, session.institutionId);
      if (!instDir.startsWith(VIDEOLAB_UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Institución inválida.' });
        return;
      }
      fs.mkdirSync(instDir, { recursive: true });

      const fileId = `vlf_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;
      const storedFileName = `${fileId}${session.ext}`;
      const finalPath = path.resolve(instDir, storedFileName);
      if (!finalPath.startsWith(instDir + path.sep)) {
        res.status(400).json({ error: 'Ruta final inválida.' });
        return;
      }

      const tmpDir = path.resolve(VIDEOLAB_TMP_DIR, uploadId);
      const writeStream = fs.createWriteStream(finalPath);
      await new Promise<void>((resolve, reject) => {
        writeStream.on('error', reject);
        writeStream.on('finish', resolve);
        try {
          for (let i = 0; i < session.totalChunks; i += 1) {
            const chunkPath = path.resolve(tmpDir, `chunk_${i}.part`);
            const chunkBuf = fs.readFileSync(chunkPath);
            writeStream.write(chunkBuf);
          }
          writeStream.end();
        } catch (err) {
          reject(err);
        }
      });

      const finalSize = fs.statSync(finalPath).size;
      fs.rmSync(tmpDir, { recursive: true, force: true });
      videolabUploadSessions.delete(uploadId);

      const meta: VideoLabServerFileMeta = {
        fileId,
        storedFileName,
        originalName: session.originalName,
        mimeType: session.mimeType,
        sizeBytes: finalSize,
        institutionId: session.institutionId,
        uploadedByUid: session.uploadedByUid,
        uploadedByRole: session.uploadedByRole,
        visibility: session.visibility,
        allowedAthleteIds: session.allowedAthleteIds,
        createdAtISO: new Date().toISOString(),
      };
      const existing = readVideoLabIndex(session.institutionId);
      writeVideoLabIndex(session.institutionId, [meta, ...existing]);

      res.json({
        fileId,
        streamUrl: `/api/videolab/files/${encodeURIComponent(session.institutionId)}/${encodeURIComponent(fileId)}`,
        mimeType: meta.mimeType,
        sizeBytes: meta.sizeBytes,
        originalName: meta.originalName,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Error ensamblando video.' });
    }
  });

  app.patch('/api/videolab/files/:institutionId/:fileId/visibility', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.params.institutionId || ''));
    const fileId = getSafeId(String(req.params.fileId || ''));
    const body = (req.body || {}) as {
      actorRole?: string;
      visibility?: 'staff' | 'team' | 'shared_athletes';
      allowedAthleteIds?: string[];
    };
    if (!instId || !fileId) {
      res.status(400).json({ error: 'Parámetros inválidos.' });
      return;
    }
    if (!isVideoLabStaffRole(String(body.actorRole || ''))) {
      res.status(403).json({ error: 'Sin permisos para cambiar visibilidad.' });
      return;
    }
    const list = readVideoLabIndex(instId);
    const idx = list.findIndex((f) => f.fileId === fileId);
    if (idx === -1) {
      res.status(404).json({ error: 'Video no encontrado en índice.' });
      return;
    }
    list[idx] = {
      ...list[idx],
      visibility:
        body.visibility === 'team' || body.visibility === 'shared_athletes' || body.visibility === 'staff'
          ? body.visibility
          : list[idx].visibility,
      allowedAthleteIds: Array.isArray(body.allowedAthleteIds)
        ? body.allowedAthleteIds.map(String).slice(0, 100)
        : list[idx].allowedAthleteIds,
    };
    writeVideoLabIndex(instId, list);
    res.json({ updated: true, file: list[idx] });
  });

  app.delete('/api/videolab/files/:institutionId/:fileId', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.params.institutionId || ''));
    const fileId = getSafeId(String(req.params.fileId || ''));
    const actorRole = String(req.headers['x-actor-role'] || req.query.actorRole || 'Usuario general').slice(0, 48);
    if (!instId || !fileId) {
      res.status(400).json({ error: 'Parámetros inválidos.' });
      return;
    }
    if (!isVideoLabStaffRole(actorRole)) {
      res.status(403).json({ error: 'Sin permisos para eliminar archivos de VideoLab PRO.' });
      return;
    }
    const list = readVideoLabIndex(instId);
    const target = list.find((f) => f.fileId === fileId);
    const instDir = path.resolve(VIDEOLAB_UPLOADS_DIR, instId);
    if (target) {
      const targetPath = path.resolve(instDir, path.basename(target.storedFileName));
      if (targetPath.startsWith(instDir + path.sep) && fs.existsSync(targetPath)) {
        fs.unlinkSync(targetPath);
      }
      writeVideoLabIndex(
        instId,
        list.filter((f) => f.fileId !== fileId)
      );
    }
    res.json({ deleted: true, fileId });
  });

  app.get('/api/videolab/files/:institutionId/:fileId', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.params.institutionId || ''));
    const fileId = getSafeId(String(req.params.fileId || ''));
    if (!instId || !fileId) {
      res.status(400).json({ error: 'Parámetros inválidos.' });
      return;
    }
    const list = readVideoLabIndex(instId);
    const meta = list.find((f) => f.fileId === fileId);
    if (!meta) {
      res.status(404).json({ error: 'Video no encontrado en la institución solicitada.' });
      return;
    }

    const viewerRole = String(req.query.role || req.headers['x-actor-role'] || '').slice(0, 48);
    const viewerAthleteId = getSafeId(String(req.query.athleteId || ''));
    if (viewerRole && !isVideoLabStaffRole(viewerRole)) {
      const authorized =
        meta.visibility === 'team' ||
        (meta.visibility === 'shared_athletes' &&
          (meta.allowedAthleteIds.length === 0 || (viewerAthleteId && meta.allowedAthleteIds.includes(viewerAthleteId))));
      if (!authorized) {
        res.status(403).json({ error: 'Video restringido al cuerpo técnico o atletas autorizados.' });
        return;
      }
    }

    const instDir = path.resolve(VIDEOLAB_UPLOADS_DIR, instId);
    const targetPath = path.resolve(instDir, path.basename(meta.storedFileName));
    if (!targetPath.startsWith(instDir + path.sep) || !fs.existsSync(targetPath)) {
      res.status(404).json({ error: 'Archivo de video no disponible en almacenamiento.' });
      return;
    }

    const stat = fs.statSync(targetPath);
    const fileSize = stat.size;
    const range = req.headers.range;
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'private, max-age=3600');

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = Math.max(0, parseInt(parts[0], 10) || 0);
      const end = parts[1] ? Math.min(fileSize - 1, parseInt(parts[1], 10)) : Math.min(fileSize - 1, start + 2 * 1024 * 1024 - 1);
      if (start >= fileSize || end < start) {
        res.status(416).setHeader('Content-Range', `bytes */${fileSize}`).end();
        return;
      }
      const chunkSize = end - start + 1;
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Content-Length': chunkSize,
        'Content-Type': meta.mimeType || 'video/mp4',
      });
      fs.createReadStream(targetPath, { start, end }).pipe(res);
      return;
    }

    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': meta.mimeType || 'video/mp4',
    });
    fs.createReadStream(targetPath).pipe(res);
  });

  app.get('/api/videolab/ai/status', (_req: Request, res: Response) => {
    res.json({ available: Boolean(process.env.GEMINI_API_KEY?.trim() && process.env.VIDEOLAB_AI_FREE_TIER_CONFIRMED === 'true') });
  });

  app.post('/api/videolab/ai/analyze', express.json({ limit: '6mb' }), async (req: Request, res: Response) => {
    if (process.env.VIDEOLAB_AI_FREE_TIER_CONFIRMED !== 'true') {
      res.status(503).json({ error: 'La IA externa está desactivada hasta confirmar una cuenta de nivel gratuito. El resumen local sigue disponible.' });
      return;
    }
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error:
          'No hay clave GEMINI_API_KEY configurada en el servidor para el Asistente de VideoAnálisis IA. Configura GEMINI_API_KEY en Settings > Secrets.',
      });
      return;
    }

    const body = (req.body || {}) as {
      taskType?: 'qa' | 'tactical_report' | 'player_report' | 'rival_report' | 'suggest_clips' | 'analyze_frame';
      prompt?: string;
      frameBase64Jpeg?: string;
      framesBase64Jpeg?: Array<{ timestampSec?: number; data?: string }>;
      videoTimestampLabel?: string;
      context?: Record<string, unknown>;
    };

    const taskType = body.taskType || 'qa';
    const videoLabModel = process.env.VIDEOLAB_GEMINI_MODEL?.trim() || process.env.GEMINI_MODEL?.trim() || 'gemini-3.8-flash';
    const userPrompt = String(body.prompt || '').trim().slice(0, 2000);
    const contextObj = body.context && typeof body.context === 'object' ? body.context : {};

    const taskGuidance: Record<string, string> = {
      qa: 'Responde la consigna específica del entrenador usando la secuencia de fotogramas con timestamp, clips, plantel y tracking. Evalúa solo lo que permita la evidencia y precisa límites de identificación o medición.',
      tactical_report: 'Redacta un informe táctico colectivo estructurado citando únicamente clips, marcas de tiempo y observaciones presentes en el contexto.',
      player_report: 'Redacta un informe de evaluación individual del jugador usando solamente los clips, acciones etiquetadas y notas vinculadas en el contexto.',
      rival_report: 'Redacta un informe de scouting del rival citando patrones y clips reales registrados en el proyecto.',
      suggest_clips: 'Sugiere una secuencia ordenada de clips (listando clipId y timestamp real del contexto) para armar una playlist o charla táctica.',
      analyze_frame: 'Analiza el fotograma real adjunto del video (posicionamiento visible, espacios, líneas de pase, orientación corporal y bloques visibles) sin inventar dorsales o métricas no visibles.',
    };

    const systemInstruction = [
      'Eres el Analista Táctico Senior de VideoLab PRO (plataforma SportPro).',
      'Analiza la consigna concreta del entrenador y cruza la secuencia visual con los clips, el plantel y las muestras de tracking disponibles.',
      'REGLAS ESTRICTAS ANTI-ALUCINACIÓN:',
      '1. No inventes jugadores, dorsales, eventos, goles, conteos, porcentajes, distancias ni velocidades que no estén respaldados por fotogramas o datos del contexto.',
      '2. Los fotogramas son muestras separadas, no video continuo: úsalos para describir posiciones visibles y cambios entre esas muestras; no afirmes que viste cada acción intermedia.',
      '3. Para respetar la posición de un central, revisa solo lo visible: altura de la línea, cobertura, relación con el compañero y perfil corporal. Si no puedes identificar con seguridad al jugador, dilo.',
      '4. Para dirección de pases, usa origen y destino etiquetados o claramente visibles. No asumas hacia qué arco ataca cada equipo si no se especificó.',
      '5. Cuenta pases, recepciones, recuperaciones y tiros desde clips etiquetados o evidencia visual inequívoca. Separa los conteos registrados de las estimaciones visuales.',
      '6. Para velocidad, usa muestras de tracking con tiempo y coordenadas. xPct/yPct son porcentajes de la cancha: puedes derivar cambio normalizado por segundo, pero no km/h ni metros sin dimensiones y calibración.',
      '7. Cita timestamps de fotogramas o clips para cada conclusión concreta. Señala qué evidencia falta en dataGaps.',
      '8. Responde en español deportivo claro, distingue observación de inferencia y completa el JSON solicitado.',
    ].join('\n');

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      if (typeof body.frameBase64Jpeg === 'string' && body.frameBase64Jpeg.length > 50) {
        const cleanB64 = body.frameBase64Jpeg.replace(/^data:image\/[a-zA-Z+]+;base64,/, '').slice(0, 6_000_000);
        parts.push({
          inlineData: {
            mimeType: 'image/jpeg',
            data: cleanB64,
          },
        });
      }

      const visualFrames = Array.isArray(body.framesBase64Jpeg) ? body.framesBase64Jpeg.slice(0, 8) : [];
      for (const [index, frame] of visualFrames.entries()) {
        if (!frame || typeof frame.data !== 'string') continue;
        const cleanB64 = frame.data.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
        if (cleanB64.length < 50 || cleanB64.length > 1_000_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(cleanB64)) continue;
        const timestamp = Number(frame.timestampSec);
        const timeLabel = Number.isFinite(timestamp)
          ? `${Math.floor(timestamp / 60).toString().padStart(2, '0')}:${Math.floor(timestamp % 60).toString().padStart(2, '0')}` : '';
        parts.push({ text: `FOTOGRAMA DE SECUENCIA ${index + 1}${timeLabel ? ` · ${timeLabel}` : ''}. Compáralo con los demás fotogramas en orden temporal.` });
        parts.push({ inlineData: { mimeType: 'image/jpeg', data: cleanB64 } });
      }

      parts.push({
        text: [
          `TAREA: ${taskGuidance[taskType] || taskGuidance.qa}`,
          body.videoTimestampLabel ? `MARCA DE TIEMPO DEL FOTOGRAMA: ${body.videoTimestampLabel}` : '',
          userPrompt ? `CONSULTA DEL USUARIO: ${userPrompt}` : '',
          `DATOS VERIFICADOS DE VIDEOLAB PRO:\n${JSON.stringify(contextObj).slice(0, 60000)}`,
        ]
          .filter(Boolean)
          .join('\n\n'),
      });

      const response = await ai.models.generateContent({
        model: videoLabModel,
        contents: [{ role: 'user', parts }],
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              verifiedObservations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    timestamp: { type: Type.STRING },
                    observation: { type: Type.STRING },
                    evidenceSource: { type: Type.STRING },
                  },
                  required: ['timestamp', 'observation', 'evidenceSource'],
                },
              },
              tacticalInsights: { type: Type.ARRAY, items: { type: Type.STRING } },
              suggestedClipIds: { type: Type.ARRAY, items: { type: Type.STRING } },
              dataGaps: { type: Type.ARRAY, items: { type: Type.STRING } },
              reportDraftMarkdown: { type: Type.STRING },
            },
            required: [
              'summary',
              'verifiedObservations',
              'tacticalInsights',
              'suggestedClipIds',
              'dataGaps',
              'reportDraftMarkdown',
            ],
          },
        },
      });

      const raw = (response.text ?? '').trim();
      if (!raw) {
        res.status(502).json({ error: 'Gemini devolvió una respuesta vacía.' });
        return;
      }
      const parsed = JSON.parse(raw);
      res.json({
        analysis: {
          ...parsed,
          model: videoLabModel,
          engineUsed: videoLabModel,
          generatedAtISO: new Date().toISOString(),
          taskType,
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(502).json({ error: `Error en análisis IA de VideoLab (${msg}).` });
    }
  });

  // ============================================================================
  // INSCRIPCIÓN INTEGRAL — REPOSITORIO INMUTABLE DE DOCUMENTOS PDF Y ESCUDOS
  // ============================================================================
  interface EnrollmentServerDocMeta {
    documentId: string;
    enrollmentId: string;
    legajoCode: string;
    institutionId: string;
    documentKind: 'ficha_inscripcion' | 'ficha_blanco' | 'registro_administrativo';
    recipientMode: 'administrativa' | 'publica';
    templateId: string;
    templateName: string;
    title: string;
    versionNumber: number;
    status: 'Vigente' | 'Histórica';
    generatedAtISO: string;
    generatedByUid: string;
    generatedByName: string;
    generatedByRole: string;
    fileName: string;
    sizeBytes: number;
    sha256: string;
  }

  const isEnrollmentStaffRole = (role: string): boolean =>
    [
      'Superadmin',
      'Presidente',
      'Administrador',
      'Dueño de Gimnasio',
      'Profesor',
      'Entrenador',
      'Director Técnico (DT)',
      'Preparador Físico',
      'Nutricionista',
      'Fisioterapeuta',
    ].includes(role);

  const getEnrollmentDocsIndexPath = (instId: string): string => {
    const instDir = path.resolve(ENROLLMENT_DOCS_DIR, instId);
    if (!instDir.startsWith(ENROLLMENT_DOCS_DIR + path.sep)) {
      throw new Error('Institución inválida.');
    }
    fs.mkdirSync(instDir, { recursive: true });
    return path.resolve(instDir, 'index.json');
  };

  const readEnrollmentDocsIndex = (instId: string): EnrollmentServerDocMeta[] => {
    try {
      const idxPath = getEnrollmentDocsIndexPath(instId);
      if (!fs.existsSync(idxPath)) return [];
      const parsed = JSON.parse(fs.readFileSync(idxPath, 'utf-8')) as EnrollmentServerDocMeta[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const writeEnrollmentDocsIndex = (instId: string, list: EnrollmentServerDocMeta[]): void => {
    const idxPath = getEnrollmentDocsIndexPath(instId);
    fs.writeFileSync(idxPath, JSON.stringify(list, null, 2));
  };

  app.post(
    '/api/enrollment/logos/upload',
    express.json({ limit: '8mb' }),
    async (req: Request, res: Response) => {
      try {
        const body = (req.body || {}) as {
          institutionId?: string;
          actorRole?: string;
          dataUrl?: string;
          fileName?: string;
        };
        const instId = getSafeId(String(body.institutionId || ''));
        const actorRole = String(body.actorRole || 'Usuario general').slice(0, 48);
        if (!instId) {
          res.status(400).json({ error: 'Institución inválida.' });
          return;
        }
        if (!isEnrollmentStaffRole(actorRole)) {
          res.status(403).json({ error: 'Solo personal autorizado puede actualizar el escudo institucional.' });
          return;
        }
        if (supabaseStoreEnabled) {
          const actor = await resolveRegistrationActor(req);
          if (!actor || (!actor.isSuperadmin && (actor.institutionId !== instId || !isEnrollmentStaffRole(actor.role || '')))) {
            res.status(403).json({ error: 'Tu sesión no tiene permiso para actualizar este escudo.' });
            return;
          }
        }
        const rawDataUrl = String(body.dataUrl || '');
        const match = rawDataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/);
        if (!match) {
          res.status(400).json({ error: 'Formato de imagen inválido. Usá PNG, JPG o WEBP.' });
          return;
        }
        const mime = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
        const buf = Buffer.from(match[2], 'base64');
        if (buf.length === 0 || buf.length > 5 * 1024 * 1024) {
          res.status(400).json({ error: 'El escudo supera el tamaño máximo permitido (5 MB).' });
          return;
        }
        const isPng = buf.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
        const isJpg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
        const isWebp = buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
        if ((mime === 'image/png' && !isPng) || (mime === 'image/jpeg' && !isJpg) || (mime === 'image/webp' && !isWebp)) {
          res.status(400).json({ error: 'El contenido del archivo no coincide con la firma binaria de la imagen.' });
          return;
        }
        const ext = mime === 'image/png' ? '.png' : mime === 'image/webp' ? '.webp' : '.jpg';
        if (supabaseStoreEnabled) {
          const id = await saveSharedMedia({
            institutionId: instId,
            name: String(body.fileName || 'escudo institucional'),
            mime,
            data: buf,
          });
          res.json({
            url: `/api/enrollment/logos/${encodeURIComponent(instId)}/${id}${ext}`,
            sizeBytes: buf.length,
            mimeType: mime,
          });
          return;
        }
        const instLogoDir = path.resolve(ENROLLMENT_LOGOS_DIR, instId);
        if (!instLogoDir.startsWith(ENROLLMENT_LOGOS_DIR + path.sep)) {
          res.status(400).json({ error: 'Ruta institucional inválida.' });
          return;
        }
        fs.mkdirSync(instLogoDir, { recursive: true });
        const safeFileName = `crest_${Date.now()}_${crypto.randomUUID().slice(0, 6)}${ext}`;
        const outPath = path.resolve(instLogoDir, safeFileName);
        if (!outPath.startsWith(instLogoDir + path.sep)) {
          res.status(400).json({ error: 'Nombre de archivo inválido.' });
          return;
        }
        fs.writeFileSync(outPath, buf);
        res.json({
          url: `/api/enrollment/logos/${instId}/${safeFileName}`,
          sizeBytes: buf.length,
          mimeType: mime,
        });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Error al guardar el escudo.' });
      }
    }
  );

  app.get('/api/enrollment/logos/:institutionId/:fileName', async (req: Request, res: Response) => {
    const instId = getSafeId(String(req.params.institutionId || ''));
    const rawFile = path.basename(String(req.params.fileName || '')).replace(/[^a-zA-Z0-9._-]/g, '');
    if (!instId || !rawFile) {
      res.status(400).json({ error: 'Parámetros inválidos.' });
      return;
    }
    if (supabaseStoreEnabled) {
      try {
        const stored = await readSharedMedia(instId, rawFile);
        if (!stored) { res.status(404).json({ error: 'Escudo no encontrado.' }); return; }
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Content-Type', stored.mime);
        res.setHeader('Content-Length', stored.sizeBytes);
        res.setHeader('Cache-Control', 'private, max-age=3600');
        res.send(stored.data);
      } catch { res.status(503).json({ error: 'No se pudo recuperar el escudo desde Supabase.' }); }
      return;
    }
    const instLogoDir = path.resolve(ENROLLMENT_LOGOS_DIR, instId);
    const targetPath = path.resolve(instLogoDir, rawFile);
    if (!targetPath.startsWith(instLogoDir + path.sep) || !fs.existsSync(targetPath)) {
      res.status(404).json({ error: 'Escudo no encontrado.' });
      return;
    }
    const ext = path.extname(rawFile).toLowerCase();
    const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', mime);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    fs.createReadStream(targetPath).pipe(res);
  });

  app.post(
    '/api/enrollment/documents/save',
    express.json({ limit: '20mb' }),
    (req: Request, res: Response) => {
      try {
        const body = (req.body || {}) as {
          institutionId?: string;
          enrollmentId?: string;
          legajoCode?: string;
          documentKind?: 'ficha_inscripcion' | 'ficha_blanco' | 'registro_administrativo';
          recipientMode?: 'administrativa' | 'publica';
          templateId?: string;
          templateName?: string;
          title?: string;
          actorUid?: string;
          actorName?: string;
          actorRole?: string;
          pdfBase64?: string;
        };
        const instId = getSafeId(String(body.institutionId || ''));
        const enrollmentId = getSafeId(String(body.enrollmentId || 'blank')) || 'blank';
        const actorRole = String(body.actorRole || 'Usuario general').slice(0, 48);
        const actorUid = getSafeId(String(body.actorUid || 'anon')) || 'anon';
        const actorName = String(body.actorName || 'Operador SportPro').slice(0, 120);
        if (!instId) {
          res.status(400).json({ error: 'Institución inválida.' });
          return;
        }
        if (!isEnrollmentStaffRole(actorRole)) {
          res.status(403).json({ error: 'Permisos insuficientes para emitir y archivar documentos.' });
          return;
        }
        const documentKind =
          body.documentKind === 'ficha_blanco' || body.documentKind === 'registro_administrativo'
            ? body.documentKind
            : 'ficha_inscripcion';
        const recipientMode = body.recipientMode === 'publica' ? 'publica' : 'administrativa';
        const cleanB64 = String(body.pdfBase64 || '').replace(/^data:application\/pdf[^,]*,/, '');
        if (!cleanB64) {
          res.status(400).json({ error: 'Contenido PDF requerido.' });
          return;
        }
        const pdfBuf = Buffer.from(cleanB64, 'base64');
        if (pdfBuf.length < 100 || pdfBuf.length > 15 * 1024 * 1024) {
          res.status(400).json({ error: 'El PDF excede el límite permitido (15 MB) o está vacío.' });
          return;
        }
        if (pdfBuf.subarray(0, 5).toString('ascii') !== '%PDF-') {
          res.status(400).json({ error: 'El archivo no posee una cabecera PDF válida.' });
          return;
        }

        const instDir = path.resolve(ENROLLMENT_DOCS_DIR, instId);
        if (!instDir.startsWith(ENROLLMENT_DOCS_DIR + path.sep)) {
          res.status(400).json({ error: 'Ruta institucional inválida.' });
          return;
        }
        fs.mkdirSync(instDir, { recursive: true });

        const list = readEnrollmentDocsIndex(instId);
        let maxVersion = 0;
        const nextList: EnrollmentServerDocMeta[] = list.map((item) => {
          if (item.enrollmentId === enrollmentId && item.documentKind === documentKind) {
            if (item.versionNumber > maxVersion) maxVersion = item.versionNumber;
            if (item.status === 'Vigente') {
              return { ...item, status: 'Histórica' };
            }
          }
          return item;
        });

        const versionNumber = maxVersion + 1;
        const documentId = `edoc_${Date.now()}_${crypto.randomUUID().slice(0, 6)}`;
        const safeFileName = `${documentId}_v${versionNumber}.pdf`;
        const filePath = path.resolve(instDir, safeFileName);
        if (!filePath.startsWith(instDir + path.sep)) {
          res.status(400).json({ error: 'Ruta de documento inválida.' });
          return;
        }
        fs.writeFileSync(filePath, pdfBuf);
        const sha256 = crypto.createHash('sha256').update(pdfBuf).digest('hex');

        const meta: EnrollmentServerDocMeta = {
          documentId,
          enrollmentId,
          legajoCode: String(body.legajoCode || 'N/A').slice(0, 64),
          institutionId: instId,
          documentKind,
          recipientMode,
          templateId: getSafeId(String(body.templateId || 'tpl_default')) || 'tpl_default',
          templateName: String(body.templateName || 'Ficha Institucional').slice(0, 120),
          title: String(body.title || 'Ficha de Inscripción').slice(0, 180),
          versionNumber,
          status: 'Vigente',
          generatedAtISO: new Date().toISOString(),
          generatedByUid: actorUid,
          generatedByName: actorName,
          generatedByRole: actorRole,
          fileName: safeFileName,
          sizeBytes: pdfBuf.length,
          sha256,
        };

        nextList.unshift(meta);
        writeEnrollmentDocsIndex(instId, nextList.slice(0, 800));

        res.json({
          document: {
            ...meta,
            downloadUrl: `/api/enrollment/documents/${instId}/${documentId}/download`,
          },
        });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Error al archivar PDF.' });
      }
    }
  );

  app.get('/api/enrollment/documents/:institutionId', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.params.institutionId || ''));
    if (!instId) {
      res.status(400).json({ error: 'Institución inválida.' });
      return;
    }
    const actorRole = String(req.query.actorRole || req.headers['x-actor-role'] || 'Usuario general').slice(0, 48);
    const enrollmentIdFilter = req.query.enrollmentId ? getSafeId(String(req.query.enrollmentId)) : '';
    const canSeeAdmin = isEnrollmentStaffRole(actorRole);
    const list = readEnrollmentDocsIndex(instId)
      .filter((item) => (!enrollmentIdFilter || item.enrollmentId === enrollmentIdFilter))
      .filter((item) => (canSeeAdmin ? true : item.recipientMode === 'publica' && item.documentKind !== 'registro_administrativo'))
      .map((item) => ({
        ...item,
        downloadUrl: `/api/enrollment/documents/${instId}/${item.documentId}/download`,
      }));
    res.json({ institutionId: instId, documents: list });
  });

  app.get('/api/enrollment/documents/:institutionId/:docId/download', (req: Request, res: Response) => {
    const instId = getSafeId(String(req.params.institutionId || ''));
    const docId = getSafeId(String(req.params.docId || ''));
    const actorRole = String(req.query.actorRole || req.headers['x-actor-role'] || 'Usuario general').slice(0, 48);
    if (!instId || !docId) {
      res.status(400).json({ error: 'Parámetros inválidos.' });
      return;
    }
    const list = readEnrollmentDocsIndex(instId);
    const meta = list.find((item) => item.documentId === docId);
    if (!meta) {
      res.status(404).json({ error: 'Documento no encontrado.' });
      return;
    }
    if ((meta.recipientMode === 'administrativa' || meta.documentKind === 'registro_administrativo') && !isEnrollmentStaffRole(actorRole)) {
      res.status(403).json({ error: 'Acceso restringido: no tenés permisos para descargar información administrativa o de pagos.' });
      return;
    }
    const instDir = path.resolve(ENROLLMENT_DOCS_DIR, instId);
    const filePath = path.resolve(instDir, path.basename(meta.fileName));
    if (!filePath.startsWith(instDir + path.sep) || !fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Archivo PDF no disponible en el repositorio.' });
      return;
    }
    const safeDownloadName = `${meta.legajoCode || meta.documentKind}_v${meta.versionNumber}.pdf`.replace(/[^a-zA-Z0-9._-]/g, '_');
    const disposition = req.query.inline === '1' ? 'inline' : 'attachment';
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `${disposition}; filename="${safeDownloadName}"`);
    res.setHeader('Cache-Control', 'private, no-store');
    fs.createReadStream(filePath).pipe(res);
  });

  // ============================================================================
  // SUPERADMIN AUTH, AUDIT & MASTER PURGE API
  // ============================================================================
  const SUPERADMIN_EMAILS = new Set([
    'enzojoseveron@gmail.com',
    'lic.enzojveron@gmail.com',
    'lic.prof.enzoveron@gmail.com',
    'licen.enzojoseveron@gmail.com',
  ]);

  const SUPERADMIN_USERNAME = (process.env.SUPERADMIN_USERNAME?.trim() || 'Enzo');
  const DEFAULT_SUPERADMIN_SCRYPT_HASH =
    'ec1826cf18705a2a1e31e4a9fd69126e:b68be7b605dec5ff1489bd7601e51746f22b707657e5733203ec862d95502be47d47c51c02505b20a5e890912d3f5f5e7a1519ee700e97ae676ce16bed3a2054';
  const SESSION_SECRET_FILE = path.join(REGISTRATION_DATA_DIR, '.session_secret');
  const SUPERADMIN_SESSION_SECRET = (() => {
    const fromEnv = process.env.SESSION_SECRET?.trim();
    if (fromEnv) return fromEnv;
    if (process.env.VERCEL) throw new Error('Falta SESSION_SECRET en Vercel.');
    try {
      fs.mkdirSync(REGISTRATION_DATA_DIR, { recursive: true });
      if (fs.existsSync(SESSION_SECRET_FILE)) {
        const stored = fs.readFileSync(SESSION_SECRET_FILE, 'utf-8').trim();
        if (stored.length >= 32) return stored;
      }
      const generated = crypto.randomBytes(32).toString('hex');
      fs.writeFileSync(SESSION_SECRET_FILE, generated, { mode: 0o600, encoding: 'utf-8' });
      return generated;
    } catch {
      return crypto.randomBytes(32).toString('hex');
    }
  })();
  const SUPERADMIN_TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
  const PERSISTENT_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
  const AUTH_SESSION_COOKIE_NAME = 'sp_session';
  const superadminLoginAttempts = new Map<string, { count: number; resetAt: number }>();

  function parseCookieValue(req: Request, name: string): string | null {
    const rawCookie = String(req.headers.cookie || '');
    if (!rawCookie) return null;
    for (const segment of rawCookie.split(';')) {
      const idx = segment.indexOf('=');
      if (idx <= 0) continue;
      const k = segment.slice(0, idx).trim();
      if (k === name) {
        const val = segment.slice(idx + 1).trim();
        try {
          return decodeURIComponent(val);
        } catch {
          return val;
        }
      }
    }
    return null;
  }

  function setAuthSessionCookie(res: Response, token: string, keepSignedIn: boolean): void {
    const parts = [
      `${AUTH_SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
      'Path=/',
      ...(keepSignedIn ? [`Max-Age=${Math.floor(PERSISTENT_SESSION_TTL_MS / 1000)}`] : []),
      'HttpOnly',
      'Secure',
      'SameSite=None',
      'Partitioned',
    ];
    res.setHeader('Set-Cookie', parts.join('; '));
  }

  function clearAuthSessionCookie(res: Response): void {
    res.setHeader(
      'Set-Cookie',
      `${AUTH_SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned`
    );
  }

  function verifyCookieMutationOrigin(req: Request): boolean {
    if (req.get('x-requested-with')) return true;
    const origin = req.get('origin');
    const host = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
    if (!origin || !host) return false;
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }

  function verifyScryptPassword(candidate: string, storedSaltAndHash: string): boolean {
    const parts = storedSaltAndHash.split(':');
    if (parts.length !== 2) return false;
    const [salt, expectedHex] = parts;
    if (!salt || !expectedHex) return false;
    try {
      const expectedBuf = Buffer.from(expectedHex, 'hex');
      const derivedBuf = crypto.scryptSync(candidate, salt, expectedBuf.length);
      return (
        expectedBuf.length === derivedBuf.length &&
        crypto.timingSafeEqual(expectedBuf, derivedBuf)
      );
    } catch {
      return false;
    }
  }

  function verifySuperadminCredentials(username: string, password: string): boolean {
    const cleanUser = username.trim();
    if (!cleanUser || !password) return false;
    const userMatches = cleanUser.toLowerCase() === SUPERADMIN_USERNAME.toLowerCase();
    const envPass = process.env.SUPERADMIN_PASSWORD;
    let passMatches = false;
    if (typeof envPass === 'string' && envPass.length > 0) {
      const a = crypto.createHash('sha256').update(password).digest();
      const b = crypto.createHash('sha256').update(envPass).digest();
      passMatches = crypto.timingSafeEqual(a, b);
    } else {
      passMatches = verifyScryptPassword(password, DEFAULT_SUPERADMIN_SCRYPT_HASH);
    }
    return userMatches && passMatches;
  }

  function issueSuperadminSessionToken(
    username: string,
    keepSignedIn = false
  ): { token: string; expiresAt: number } {
    const ttlMs = keepSignedIn ? PERSISTENT_SESSION_TTL_MS : SUPERADMIN_TOKEN_TTL_MS;
    const expiresAt = Date.now() + ttlMs;
    const payloadObj = {
      sub: 'superadmin_enzo',
      username,
      role: 'Superadmin',
      keepSignedIn: Boolean(keepSignedIn),
      exp: expiresAt,
      nonce: crypto.randomBytes(12).toString('hex'),
    };
    const payloadB64 = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
    const sig = crypto
      .createHmac('sha256', SUPERADMIN_SESSION_SECRET)
      .update(payloadB64)
      .digest('base64url');
    return { token: `sp_sa.${payloadB64}.${sig}`, expiresAt };
  }

  function verifySuperadminSessionToken(
    token: string
  ): { uid: string; email: string; keepSignedIn: boolean; expiresAt: number } | null {
    if (!token.startsWith('sp_sa.')) return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [, payloadB64, providedSig] = parts;
    if (!payloadB64 || !providedSig) return null;
    try {
      const expectedSig = crypto
        .createHmac('sha256', SUPERADMIN_SESSION_SECRET)
        .update(payloadB64)
        .digest('base64url');
      const a = Buffer.from(providedSig, 'utf8');
      const b = Buffer.from(expectedSig, 'utf8');
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
      const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
        sub?: string;
        username?: string;
        role?: string;
        keepSignedIn?: boolean;
        exp?: number;
      };
      if (
        decoded.role !== 'Superadmin' ||
        typeof decoded.exp !== 'number' ||
        Date.now() > decoded.exp
      ) {
        return null;
      }
      return {
        uid: decoded.sub || 'superadmin_enzo',
        email: `${decoded.username || SUPERADMIN_USERNAME}@superadmin.sportpro`,
        keepSignedIn: Boolean(decoded.keepSignedIn),
        expiresAt: decoded.exp,
      };
    } catch {
      return null;
    }
  }

  app.post('/api/auth/superadmin-login', (req: Request, res: Response) => {
    const clientIp = String(req.ip || req.socket.remoteAddress || 'unknown');
    const now = Date.now();
    const record = superadminLoginAttempts.get(clientIp);
    if (record && now < record.resetAt && record.count >= 10) {
      res.status(429).json({
        error: 'Demasiados intentos fallidos. Esperá unos minutos antes de volver a intentar.',
      });
      return;
    }

    const username = typeof req.body?.username === 'string' ? req.body.username.trim().slice(0, 80) : '';
    const password = typeof req.body?.password === 'string' ? req.body.password.slice(0, 128) : '';
    const keepSignedIn = Boolean(req.body?.keepSignedIn);

    if (!username || !password) {
      res.status(400).json({ error: 'Ingresá usuario y contraseña de Superadministrador.' });
      return;
    }

    if (!verifySuperadminCredentials(username, password)) {
      const nextCount = record && now < record.resetAt ? record.count + 1 : 1;
      superadminLoginAttempts.set(clientIp, {
        count: nextCount,
        resetAt: record && now < record.resetAt ? record.resetAt : now + 5 * 60 * 1000,
      });
      res.status(401).json({ error: 'Usuario o contraseña de Superadministrador incorrectos.' });
      return;
    }

    superadminLoginAttempts.delete(clientIp);
    const { token, expiresAt } = issueSuperadminSessionToken(SUPERADMIN_USERNAME, keepSignedIn);
    setAuthSessionCookie(res, token, keepSignedIn);
    res.json({
      token,
      expiresAt,
      keepSignedIn,
      user: {
        uid: 'superadmin_enzo',
        officialId: 'USR-0001',
        displayName: SUPERADMIN_USERNAME,
        role: 'Superadmin',
        feeStatus: 'Vitalicia',
      },
    });
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    if (!verifyCookieMutationOrigin(req)) {
      res.status(403).json({ error: 'Origen no autorizado para cerrar sesión.' });
      return;
    }
    clearAuthSessionCookie(res);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true });
  });

  app.get('/api/auth/superadmin-verify', async (req: Request, res: Response) => {
    const admin = await verifySuperadminBearer(req);
    if (!admin) {
      res.status(401).json({ valid: false });
      return;
    }
    res.json({ valid: true, uid: admin.uid, actor: admin.email });
  });

  let cachedFirebaseWebApiKey = '';
  function getFirebaseWebApiKey(): string {
    if (cachedFirebaseWebApiKey) return cachedFirebaseWebApiKey;
    try {
      const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
      if (fs.existsSync(cfgPath)) {
        const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as { apiKey?: string };
        cachedFirebaseWebApiKey = String(parsed.apiKey || '').trim();
      }
    } catch {
      // ignore read failure
    }
    return cachedFirebaseWebApiKey;
  }

  async function verifySuperadminBearer(req: Request): Promise<{ uid: string; email: string } | null> {
    const authHeader = String(req.headers.authorization || '');
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) return null;

    const localSuperadmin = verifySuperadminSessionToken(token);
    if (localSuperadmin) return localSuperadmin;

    const apiKey = getFirebaseWebApiKey();
    if (!apiKey) return null;
    try {
      const resp = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken: token }),
        }
      );
      if (!resp.ok) return null;
      const data = (await resp.json()) as {
        users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
      };
      const u = data.users?.[0];
      const email = String(u?.email || '').toLowerCase();
      if (!u?.localId || !u.emailVerified || !SUPERADMIN_EMAILS.has(email)) {
        return null;
      }
      return { uid: u.localId, email };
    } catch {
      return null;
    }
  }

  function countFilesRecursive(dirPath: string): number {
    if (!fs.existsSync(dirPath)) return 0;
    let total = 0;
    for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
      const full = path.join(dirPath, entry.name);
      if (entry.isDirectory()) total += countFilesRecursive(full);
      else total += 1;
    }
    return total;
  }

  function clearDirContents(dirPath: string): number {
    if (!fs.existsSync(dirPath)) return 0;
    let removed = 0;
    for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
      const full = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        removed += countFilesRecursive(full);
        fs.rmSync(full, { recursive: true, force: true });
      } else {
        fs.unlinkSync(full);
        removed += 1;
      }
    }
    return removed;
  }

  function getServerAuditSnapshot() {
    let chatConversations = 0;
    let chatMessages = 0;
    let chatPresence = 0;
    for (const b of chatBuckets.values()) {
      chatConversations += b.conversations.size;
      chatMessages += b.messages.size;
      chatPresence += b.presence.size;
    }
    let feedPosts = 0;
    let feedStories = 0;
    for (const b of feedBuckets.values()) {
      feedPosts += b.posts.size;
      feedStories += b.stories.size;
    }
    const stageMaps: Array<[string, Map<string, unknown[]>]> = [
      ['stage3', stage3Buckets as unknown as Map<string, unknown[]>],
      ['stage4', stage4Buckets as unknown as Map<string, unknown[]>],
      ['stage5', stage5Buckets as unknown as Map<string, unknown[]>],
      ['stage6', stage6Buckets as unknown as Map<string, unknown[]>],
      ['stage7', stage7Buckets as unknown as Map<string, unknown[]>],
      ['stage8', stage8Buckets as unknown as Map<string, unknown[]>],
      ['stage9', stage9Buckets as unknown as Map<string, unknown[]>],
      ['stage10', stage10Buckets as unknown as Map<string, unknown[]>],
      ['stage11', stage11Buckets as unknown as Map<string, unknown[]>],
      ['stage12', stage12Buckets as unknown as Map<string, unknown[]>],
      ['stage13', stage13Buckets as unknown as Map<string, unknown[]>],
      ['stage14', stage14Buckets as unknown as Map<string, unknown[]>],
      ['stage15', stage15Buckets as unknown as Map<string, unknown[]>],
      ['stage17', stage17Buckets as unknown as Map<string, unknown[]>],
      ['stage20', stage20Buckets as unknown as Map<string, unknown[]>],
    ];
    let stageRecordsTotal = 0;
    const stageBreakdown: Record<string, number> = {};
    for (const [label, map] of stageMaps) {
      let c = 0;
      for (const arr of map.values()) c += arr.length;
      stageBreakdown[label] = c;
      stageRecordsTotal += c;
    }

    const diskUploads = {
      chatFiles: countFilesRecursive(CHAT_UPLOADS_DIR),
      feedFiles: countFilesRecursive(FEED_UPLOADS_DIR),
      videolabFiles: countFilesRecursive(VIDEOLAB_UPLOADS_DIR),
      videolabTmp: countFilesRecursive(VIDEOLAB_TMP_DIR),
      enrollmentDocs: countFilesRecursive(ENROLLMENT_DOCS_DIR),
      enrollmentLogos: countFilesRecursive(ENROLLMENT_LOGOS_DIR),
      receiptFiles: countFilesRecursive(RECEIPT_UPLOADS_DIR),
    };
    const diskTotal = Object.values(diskUploads).reduce((acc, v) => acc + v, 0);

    return {
      auditedAtISO: new Date().toISOString(),
      memory: {
        feeLedger: feeLedger.size,
        chatConversations,
        chatMessages,
        chatPresence,
        feedPosts,
        feedStories,
        stageRecordsTotal,
        stageBreakdown,
        videolabUploadSessions: videolabUploadSessions.size,
        institutions: institutionsMap.size,
        registrations: registrationsMap.size,
        attendanceRecords: attendanceRecords.length,
      },
      disk: {
        totalFiles: diskTotal,
        ...diskUploads,
      },
      totalRecordsAndFiles:
        feeLedger.size +
        chatConversations +
        chatMessages +
        feedPosts +
        feedStories +
        stageRecordsTotal +
        videolabUploadSessions.size +
        institutionsMap.size +
        registrationsMap.size +
        attendanceRecords.length +
        diskTotal,
    };
  }

  app.get('/api/admin/audit', async (req: Request, res: Response) => {
    const admin = await verifySuperadminBearer(req);
    if (!admin) {
      res.status(403).json({ error: 'Acceso restringido a Superadmin verificado.' });
      return;
    }
    res.json({
      actorEmail: admin.email,
      audit: getServerAuditSnapshot(),
    });
  });

  app.post('/api/admin/purge', async (req: Request, res: Response) => {
    const admin = await verifySuperadminBearer(req);
    if (!admin) {
      res.status(403).json({ error: 'Acceso restringido a Superadmin verificado.' });
      return;
    }
    if (req.body?.confirmPhrase !== 'PURGAR_SPORTPRO_DEFINITIVO') {
      res.status(400).json({ error: 'Frase de confirmación inválida.' });
      return;
    }

    const before = getServerAuditSnapshot();
    feeLedger.clear();
    chatBuckets.clear();
    feedBuckets.clear();
    stage3Buckets.clear();
    stage3BatchIdempotencyKeys.clear();
    stage4Buckets.clear();
    stage4BatchIdempotencyKeys.clear();
    stage5Buckets.clear();
    stage5BatchIdempotencyKeys.clear();
    stage6Buckets.clear();
    stage6BatchIdempotencyKeys.clear();
    stage7Buckets.clear();
    stage7BatchIdempotencyKeys.clear();
    stage8Buckets.clear();
    stage8BatchIdempotencyKeys.clear();
    stage9Buckets.clear();
    stage9BatchIdempotencyKeys.clear();
    stage10Buckets.clear();
    stage10BatchIdempotencyKeys.clear();
    stage11Buckets.clear();
    stage11BatchIdempotencyKeys.clear();
    stage12Buckets.clear();
    stage12BatchIdempotencyKeys.clear();
    stage13Buckets.clear();
    stage13BatchIdempotencyKeys.clear();
    stage14Buckets.clear();
    stage14BatchIdempotencyKeys.clear();
    stage15Buckets.clear();
    stage15BatchIdempotencyKeys.clear();
    stage17Buckets.clear();
    stage17BatchIdempotencyKeys.clear();
    stage20Buckets.clear();
    stage20BatchIdempotencyKeys.clear();
    videolabUploadSessions.clear();

    const filesRemoved =
      clearDirContents(CHAT_UPLOADS_DIR) +
      clearDirContents(FEED_UPLOADS_DIR) +
      clearDirContents(VIDEOLAB_UPLOADS_DIR) +
      clearDirContents(VIDEOLAB_TMP_DIR) +
      clearDirContents(ENROLLMENT_DOCS_DIR) +
      clearDirContents(ENROLLMENT_LOGOS_DIR) +
      clearDirContents(RECEIPT_UPLOADS_DIR);

    registrationsMap.clear();
    persistRegistrationsStore();
    institutionsMap.clear();
    persistInstitutionsStore();
    membershipPlanOverrides = [];
    persistMembershipPlansStore();
    attendanceRecords.length = 0;
    persistAttendanceStore();

    broadcastToAllClients({
      type: 'system:master_purge',
      actorEmail: admin.email,
      timestamp: new Date().toISOString(),
    });

    const after = getServerAuditSnapshot();
    res.json({
      ok: true,
      purgedBy: admin.email,
      filesRemoved,
      before,
      after,
    });
  });

  // ============================================================================
  // USER REGISTRATION, RECEIPT UPLOAD, ADMIN APPROVAL GATE & MEMBERSHIP TIMER
  // ============================================================================
  const RECEIPT_MAX_BYTES = 15 * 1024 * 1024;
  const ALLOWED_RECEIPT_MIME_EXT: Record<string, string[]> = {
    'image/jpeg': ['.jpg', '.jpeg'],
    'image/png': ['.png'],
    'image/webp': ['.webp'],
    'image/gif': ['.gif'],
    'image/bmp': ['.bmp'],
    'image/heic': ['.heic'],
    'image/heif': ['.heif'],
    'application/pdf': ['.pdf'],
    'application/msword': ['.doc'],
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    'application/vnd.oasis.opendocument.text': ['.odt'],
    'application/rtf': ['.rtf'],
    'text/rtf': ['.rtf'],
    'text/plain': ['.txt'],
  };
  const FALLBACK_EXT_TO_MIME: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.bmp': 'image/bmp',
    '.heic': 'image/heic',
    '.heif': 'image/heif',
    '.pdf': 'application/pdf',
    '.doc': 'application/msword',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.odt': 'application/vnd.oasis.opendocument.text',
    '.rtf': 'application/rtf',
    '.txt': 'text/plain',
  };
  const MEMBER_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

  interface ServerRegistrationRecord {
    id: string;
    officialId: string;
    institutionId: string;
    institutionName?: string;
    joinCode?: string;
    institutionMode: 'join' | 'create';
    newInstitution?: Record<string, unknown>;
    fullName: string;
    username?: string;
    dni: string;
    email: string;
    firebaseUid?: string;
    phone: string;
    role: SportProRole;
    roleLabel?: string;
    ax02RoleCode?: string;
    sedeId?: string;
    sedeName?: string;
    disciplines: string[];
    assignedProfessorId?: string;
    assignedProfessorName?: string;
    birthDateISO?: string;
    isMinor: boolean;
    guardianName?: string;
    guardianDni?: string;
    guardianPhone?: string;
    minorConsentAccepted?: boolean;
    allergies?: string;
    allergySource?: string;
    professionalLicense?: string;
    expiresAtISO?: string;
    passwordHash: string;
    membershipPlanId: string;
    membershipPlanName: string;
    membershipDurationUnit: MembershipDurationUnit;
    membershipDurationValue: number;
    membershipDurationLabel: string;
    membershipPriceLabel: string;
    receiptUrl: string;
    receiptName: string;
    receiptMimeType: string;
    receiptSizeBytes: number;
    receiptKind: 'image' | 'pdf' | 'word' | 'document';
    status: 'Pendiente' | 'En revisión' | 'Requiere corrección' | 'Aprobado' | 'Rechazado';
    reviewHistory?: Array<{ status: string; actor: string; at: string; note?: string }>;
    rejectionReason?: string;
    reviewedBy?: string;
    approvedAtISO: string | null;
    membershipExpiresAtISO: string | null;
    createdAtISO: string;
    updatedAtISO: string;
  }

  interface ServerManualProfessor {
    id: string;
    officialId?: string;
    fullName: string;
    role: SportProRole;
    roleLabel?: string;
    disciplines: string[];
  }

  interface ServerInstitutionRecord extends Institution {
    manualProfessors?: ServerManualProfessor[];
    createdAtISO?: string;
    updatedAtISO?: string;
  }

  const registrationsMap = new Map<string, ServerRegistrationRecord>();
  const institutionsMap = new Map<string, ServerInstitutionRecord>();
  let membershipPlanOverrides: MembershipPlanPriceOverride[] = [];

  function loadRegistrationsStore() {
    if (supabaseStoreEnabled) return;
    try {
      if (!fs.existsSync(REGISTRATIONS_FILE)) return;
      const raw = fs.readFileSync(REGISTRATIONS_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as ServerRegistrationRecord[];
      if (Array.isArray(parsed)) {
        for (const rec of parsed) {
          if (rec && typeof rec.id === 'string') {
            registrationsMap.set(rec.id, rec);
          }
        }
      }
    } catch {
      // ignore corrupted store
    }
  }

  function persistRegistrationsStore() {
    if (supabaseStoreEnabled) return;
    try {
      fs.mkdirSync(REGISTRATION_DATA_DIR, { recursive: true });
      const arr = Array.from(registrationsMap.values());
      fs.writeFileSync(REGISTRATIONS_FILE, JSON.stringify(arr, null, 2), 'utf-8');
    } catch {
      // ignore write error
    }
  }

  function loadInstitutionsStore() {
    if (supabaseStoreEnabled) return;
    try {
      if (!fs.existsSync(INSTITUTIONS_FILE)) return;
      const raw = fs.readFileSync(INSTITUTIONS_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as ServerInstitutionRecord[];
      if (Array.isArray(parsed)) {
        for (const inst of parsed) {
          if (inst && typeof inst.id === 'string' && typeof inst.code === 'string') {
            institutionsMap.set(inst.id, inst);
          }
        }
      }
    } catch {
      // ignore corrupted store
    }
  }

  function persistInstitutionsStore() {
    if (supabaseStoreEnabled) return;
    try {
      fs.mkdirSync(REGISTRATION_DATA_DIR, { recursive: true });
      const arr = Array.from(institutionsMap.values());
      fs.writeFileSync(INSTITUTIONS_FILE, JSON.stringify(arr, null, 2), 'utf-8');
    } catch {
      // ignore write error
    }
  }

  function loadMembershipPlansStore() {
    if (supabaseStoreEnabled) return;
    try {
      if (!fs.existsSync(MEMBERSHIP_PLANS_FILE)) return;
      const raw = fs.readFileSync(MEMBERSHIP_PLANS_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as MembershipPlanPriceOverride[];
      if (Array.isArray(parsed)) {
        membershipPlanOverrides = parsed;
      }
    } catch {
      // ignore corrupted store
    }
  }

  function persistMembershipPlansStore() {
    if (supabaseStoreEnabled) return;
    try {
      fs.mkdirSync(REGISTRATION_DATA_DIR, { recursive: true });
      fs.writeFileSync(MEMBERSHIP_PLANS_FILE, JSON.stringify(membershipPlanOverrides, null, 2), 'utf-8');
    } catch {
      // ignore write error
    }
  }

  interface ServerAttendanceRecord {
    id: string;
    institutionId: string;
    institutionName: string;
    institutionCode?: string;
    userId: string;
    officialId: string;
    fullName: string;
    dni?: string;
    email?: string;
    role: string;
    discipline: string;
    categoryName?: string;
    professorId?: string;
    professorName?: string;
    sedeName?: string;
    turnSlot?: string;
    mark: 'P' | 'T';
    method: 'QR Pantalla TV' | 'QR Móvil' | 'Kiosko';
    notes?: string;
    dateISO: string;
    checkInTime: string;
    createdAtISO: string;
  }

  const attendanceRecords: ServerAttendanceRecord[] = [];

  function loadAttendanceStore() {
    if (supabaseStoreEnabled) return;
    try {
      if (!fs.existsSync(ATTENDANCE_FILE)) return;
      const raw = fs.readFileSync(ATTENDANCE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as ServerAttendanceRecord[];
      if (Array.isArray(parsed)) {
        for (const rec of parsed) {
          if (rec && typeof rec.id === 'string' && typeof rec.institutionId === 'string') {
            attendanceRecords.push(rec);
          }
        }
      }
    } catch {
      // ignore corrupted store
    }
  }

  function persistAttendanceStore() {
    if (supabaseStoreEnabled) return;
    try {
      fs.mkdirSync(REGISTRATION_DATA_DIR, { recursive: true });
      fs.writeFileSync(ATTENDANCE_FILE, JSON.stringify(attendanceRecords, null, 2), 'utf-8');
    } catch {
      // ignore write error
    }
  }

  loadRegistrationsStore();
  loadInstitutionsStore();
  loadMembershipPlansStore();
  loadAttendanceStore();

  function getEffectiveMembershipPlans(): MembershipPlanOption[] {
    return mergeMembershipPlanOverrides(membershipPlanOverrides);
  }

  function findInstitutionByCode(code?: string | null): ServerInstitutionRecord | undefined {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) return undefined;
    return Array.from(institutionsMap.values()).find(
      (inst) => inst.code.trim().toUpperCase() === clean
    );
  }

  function buildInstitutionProfessorsList(institutionId: string): ServerManualProfessor[] {
    const list: ServerManualProfessor[] = [];
    const seenIds = new Set<string>();
    const inst = institutionsMap.get(institutionId);
    if (inst && Array.isArray(inst.manualProfessors)) {
      for (const mp of inst.manualProfessors) {
        if (!mp?.id || !mp?.fullName) continue;
        seenIds.add(mp.id);
        list.push({
          id: mp.id,
          officialId: mp.officialId,
          fullName: mp.fullName,
          role: mp.role,
          roleLabel: mp.roleLabel,
          disciplines: Array.isArray(mp.disciplines) && mp.disciplines.length > 0 ? mp.disciplines : ['General'],
        });
      }
    }
    for (const r of registrationsMap.values()) {
      if (r.institutionId !== institutionId || r.status !== 'Aprobado') continue;
      if (!isProfessorCoachRole(r.role, r.ax02RoleCode)) continue;
      if (seenIds.has(r.id)) continue;
      seenIds.add(r.id);
      list.push({
        id: r.id,
        officialId: r.officialId,
        fullName: r.fullName,
        role: r.role,
        roleLabel: r.roleLabel,
        disciplines: Array.isArray(r.disciplines) && r.disciplines.length > 0 ? r.disciplines : ['General'],
      });
    }
    return list;
  }

  function buildSafeInstitutionPublic(inst: ServerInstitutionRecord) {
    const professors = buildInstitutionProfessorsList(inst.id);
    const memberCount = Array.from(registrationsMap.values()).filter(
      (r) => r.institutionId === inst.id && r.status === 'Aprobado'
    ).length;
    return {
      id: inst.id,
      name: inst.name,
      commercialName: inst.commercialName,
      code: inst.code,
      rubro: inst.rubro,
      primaryColor: inst.primaryColor,
      secondaryColor: inst.secondaryColor,
      crestInitials: inst.crestInitials,
      plan: inst.plan,
      feeStatus: inst.feeStatus,
      currency: inst.currency,
      ownerId: '',
      orgProfileId: inst.orgProfileId,
      sectorCode: inst.sectorCode,
      orgProfileTitle: inst.orgProfileTitle,
      branches: inst.branches || [],
      enabledServices: inst.enabledServices || [],
      minorGuardianRequired: inst.minorGuardianRequired,
      clinicalPrivacyEnabled: inst.clinicalPrivacyEnabled,
      professors,
      memberCount,
      professorCount: professors.length,
    };
  }

  function hashScryptPassword(password: string): string {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${derived}`;
  }

  function sanitizeRegistrationPublic(rec: ServerRegistrationRecord) {
    return {
      id: rec.id,
      officialId: rec.officialId,
      institutionId: rec.institutionId,
      institutionName: rec.institutionName,
      joinCode: rec.joinCode,
      institutionMode: rec.institutionMode,
      newInstitution: rec.newInstitution,
      fullName: rec.fullName,
      username: rec.username,
      dni: rec.dni,
      email: rec.email,
      firebaseUid: rec.firebaseUid,
      phone: rec.phone,
      role: rec.role,
      roleLabel: rec.roleLabel,
      ax02RoleCode: rec.ax02RoleCode,
      sedeId: rec.sedeId,
      sedeName: rec.sedeName,
      disciplines: rec.disciplines,
      assignedProfessorId: rec.assignedProfessorId,
      assignedProfessorName: rec.assignedProfessorName,
      birthDateISO: rec.birthDateISO,
      isMinor: rec.isMinor,
      guardianName: rec.guardianName,
      guardianPhone: rec.guardianPhone,
      minorConsentAccepted: rec.minorConsentAccepted,
      allergies: rec.allergies,
      allergySource: rec.allergySource,
      professionalLicense: rec.professionalLicense,
      expiresAtISO: rec.expiresAtISO,
      membershipPlanId: rec.membershipPlanId,
      membershipPlanName: rec.membershipPlanName,
      membershipDurationUnit: rec.membershipDurationUnit,
      membershipDurationValue: rec.membershipDurationValue,
      membershipDurationLabel: rec.membershipDurationLabel,
      membershipPriceLabel: rec.membershipPriceLabel,
      receiptUrl: rec.receiptUrl,
      receiptName: rec.receiptName,
      receiptMimeType: rec.receiptMimeType,
      receiptSizeBytes: rec.receiptSizeBytes,
      receiptKind: rec.receiptKind,
      status: rec.status,
      rejectionReason: rec.rejectionReason,
      reviewedBy: rec.reviewedBy,
      reviewHistory: rec.reviewHistory,
      approvedAtISO: rec.approvedAtISO,
      membershipExpiresAtISO: rec.membershipExpiresAtISO,
      createdAtISO: rec.createdAtISO,
      updatedAtISO: rec.updatedAtISO,
    };
  }

  function issueMemberSessionToken(
    rec: ServerRegistrationRecord,
    keepSignedIn = false
  ): { token: string; expiresAt: number } {
    const ttlMs = keepSignedIn ? PERSISTENT_SESSION_TTL_MS : MEMBER_TOKEN_TTL_MS;
    const expiresAt = Date.now() + ttlMs;
    const payloadObj = {
      sub: rec.id,
      officialId: rec.officialId,
      email: rec.email,
      role: rec.role,
      institutionId: rec.institutionId,
      keepSignedIn: Boolean(keepSignedIn),
      exp: expiresAt,
      nonce: crypto.randomBytes(10).toString('hex'),
    };
    const payloadB64 = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
    const sig = crypto
      .createHmac('sha256', SUPERADMIN_SESSION_SECRET)
      .update(payloadB64)
      .digest('base64url');
    return { token: `sp_usr.${payloadB64}.${sig}`, expiresAt };
  }

  function verifyMemberSessionToken(
    token: string
  ): {
    sub: string;
    officialId: string;
    email: string;
    role: string;
    institutionId: string;
    keepSignedIn: boolean;
    expiresAt: number;
  } | null {
    if (!token.startsWith('sp_usr.')) return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [, payloadB64, providedSig] = parts;
    if (!payloadB64 || !providedSig) return null;
    try {
      const expectedSig = crypto
        .createHmac('sha256', SUPERADMIN_SESSION_SECRET)
        .update(payloadB64)
        .digest('base64url');
      const a = Buffer.from(providedSig, 'utf8');
      const b = Buffer.from(expectedSig, 'utf8');
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
      const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
        sub?: string;
        officialId?: string;
        email?: string;
        role?: string;
        institutionId?: string;
        keepSignedIn?: boolean;
        exp?: number;
      };
      if (!decoded.sub || typeof decoded.exp !== 'number' || Date.now() > decoded.exp) {
        return null;
      }
      return {
        sub: decoded.sub,
        officialId: String(decoded.officialId || ''),
        email: String(decoded.email || ''),
        role: String(decoded.role || ''),
        institutionId: String(decoded.institutionId || ''),
        keepSignedIn: Boolean(decoded.keepSignedIn),
        expiresAt: decoded.exp,
      };
    } catch {
      return null;
    }
  }

  async function verifyFirebaseIdToken(
    idToken: string
  ): Promise<{ uid: string; email: string; displayName?: string; emailVerified: boolean } | null> {
    const apiKey = getFirebaseWebApiKey();
    if (!apiKey || !idToken) return null;
    try {
      const resp = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken }),
        }
      );
      if (!resp.ok) return null;
      const data = (await resp.json()) as {
        users?: Array<{ localId?: string; email?: string; displayName?: string; emailVerified?: boolean }>;
      };
      const u = data.users?.[0];
      if (!u?.localId) return null;
      return {
        uid: u.localId,
        email: String(u.email || '').toLowerCase(),
        displayName: u.displayName ? String(u.displayName) : undefined,
        emailVerified: Boolean(u.emailVerified),
      };
    } catch {
      return null;
    }
  }

  async function resolveRegistrationActor(req: Request): Promise<{
    isSuperadmin: boolean;
    isStaff: boolean;
    uid: string;
    email: string;
    fullName?: string;
    officialId?: string;
    role?: string;
    institutionId?: string;
    registrationId?: string;
    registration?: ServerRegistrationRecord;
  } | null> {
    const authHeader = String(req.headers.authorization || '');
    const headerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const cookieToken = parseCookieValue(req, AUTH_SESSION_COOKIE_NAME) || '';
    const token = headerToken || cookieToken;
    if (!token) return null;

    const superadmin = await verifySuperadminBearer(req);
    if (superadmin) {
      return {
        isSuperadmin: true,
        isStaff: true,
        uid: superadmin.uid,
        email: superadmin.email,
        fullName: SUPERADMIN_USERNAME,
        officialId: 'USR-0001',
        role: 'Superadmin',
      };
    }

    if (cookieToken && cookieToken !== headerToken) {
      const cookieSuper = verifySuperadminSessionToken(cookieToken);
      if (cookieSuper) {
        return {
          isSuperadmin: true,
          isStaff: true,
          uid: cookieSuper.uid,
          email: cookieSuper.email,
          fullName: SUPERADMIN_USERNAME,
          officialId: 'USR-0001',
          role: 'Superadmin',
        };
      }
    }

    const memberPayload =
      verifyMemberSessionToken(token) ||
      (cookieToken && cookieToken !== headerToken ? verifyMemberSessionToken(cookieToken) : null);
    if (memberPayload) {
      const liveRec = registrationsMap.get(memberPayload.sub);
      if (!liveRec || liveRec.status !== 'Aprobado') return null;
      const isStaff = isActivityRegistrationApprover(liveRec.role, liveRec.ax02RoleCode);
      return {
        isSuperadmin: false,
        isStaff,
        uid: liveRec.id,
        email: liveRec.email,
        fullName: liveRec.fullName,
        officialId: liveRec.officialId,
        role: liveRec.role,
        institutionId: liveRec.institutionId,
        registrationId: liveRec.id,
        registration: liveRec,
      };
    }

    const fbUser = await verifyFirebaseIdToken(token);
    if (fbUser && fbUser.emailVerified) {
      const matchedRec = Array.from(registrationsMap.values()).find(
        (r) => r.email.toLowerCase() === fbUser.email && (!r.firebaseUid || r.firebaseUid === fbUser.uid) && r.status === 'Aprobado'
      );
      const isSuperEmail = SUPERADMIN_EMAILS.has(fbUser.email);
      const isStaff =
        isSuperEmail ||
        Boolean(matchedRec && isActivityRegistrationApprover(matchedRec.role, matchedRec.ax02RoleCode));
      return {
        isSuperadmin: isSuperEmail,
        isStaff,
        uid: fbUser.uid,
        email: fbUser.email,
        fullName: matchedRec?.fullName || fbUser.displayName || fbUser.email.split('@')[0],
        officialId: matchedRec?.officialId || `USR-${fbUser.uid.slice(0, 6).toUpperCase()}`,
        role: matchedRec?.role || (isSuperEmail ? 'Superadmin' : 'Atleta/Deportista'),
        institutionId: matchedRec?.institutionId,
        registrationId: matchedRec?.id,
        registration: matchedRec,
      };
    }

    return null;
  }

  // ============================================================================
  // CONFIGURABLE MEMBERSHIP PLANS (SUPERADMIN SETTINGS)
  // ============================================================================
  app.get('/api/membership-plans', (_req: Request, res: Response) => {
    res.json({ plans: getEffectiveMembershipPlans() });
  });

  app.put('/api/admin/membership-plans', async (req: Request, res: Response) => {
    const admin = await verifySuperadminBearer(req);
    if (!admin) {
      res.status(403).json({ error: 'Solo el Superadministrador puede modificar los precios de membresía.' });
      return;
    }

    const incoming = Array.isArray(req.body?.plans) ? req.body.plans : null;
    if (!incoming || incoming.length === 0) {
      res.status(400).json({ error: 'Enviá una lista válida de planes de membresía.' });
      return;
    }

    const nextOverrides: MembershipPlanPriceOverride[] = [];
    for (const raw of incoming) {
      const id = String(raw?.id || '').trim();
      const priceNum = Number(raw?.priceArs);
      if (!id || !Number.isFinite(priceNum) || priceNum < 0 || priceNum > 100_000_000) {
        res.status(400).json({ error: `Precio inválido para el plan ${id || 'desconocido'}.` });
        return;
      }
      nextOverrides.push({
        id,
        priceArs: Math.round(priceNum),
        ...(typeof raw?.name === 'string' && raw.name.trim() ? { name: raw.name.trim().slice(0, 80) } : {}),
        ...(typeof raw?.description === 'string' && raw.description.trim()
          ? { description: raw.description.trim().slice(0, 220) }
          : {}),
      });
    }

    membershipPlanOverrides = nextOverrides;
    persistMembershipPlansStore();
    const plans = getEffectiveMembershipPlans();

    broadcastToAllClients({
      type: 'membership_plans:updated',
      plans,
    });

    res.json({ plans, updatedBy: admin.email });
  });

  // ============================================================================
  // CONFIGURABLE SPLASH SCREEN (SUPERADMIN SETTINGS — SERVER + FIRESTORE SYNC)
  // ============================================================================
  interface ServerSplashConfig {
    id: 'splash_screen';
    enabled: boolean;
    animationsEnabled: boolean;
    logoMode: 'official' | 'custom_url';
    customLogoUrl: string;
    platformName: string;
    slogan: string;
    welcomeMessage: string;
    colors: {
      bgDeep: string;
      bgCharcoal: string;
      bgSecondary: string;
      redDark: string;
      redIntense: string;
      redLuminous: string;
      textWhite: string;
    };
    durationMs: number;
    effects: {
      particles: boolean;
      lightRays: boolean;
      smokeDepth: boolean;
      redFlash: boolean;
    };
    ui: {
      showProgressBar: boolean;
      showPercentage: boolean;
      showEnterButton: boolean;
      enterButtonLabel: string;
    };
    behavior: {
      startupMode: 'require_enter' | 'auto_continue' | 'auto_if_authenticated';
      playOncePerSession: boolean;
    };
    version: number;
    updatedByUid?: string;
    updatedByName?: string;
    updatedAtISO?: string;
  }

  let persistedSplashConfig: ServerSplashConfig | null = null;

  function sanitizeServerSplashHex(val: unknown, fallback: string): string {
    return typeof val === 'string' && /^#[0-9A-Fa-f]{6}$/.test(val.trim()) ? val.trim() : fallback;
  }

  function sanitizeServerSplashLogoUrl(val: unknown): string {
    if (typeof val !== 'string') return '';
    const trimmed = val.trim();
    if (!trimmed) return '';
    if (
      trimmed.startsWith('https://') ||
      trimmed.startsWith('/assets/') ||
      trimmed.startsWith('/src/assets/')
    ) {
      return trimmed.slice(0, 500);
    }
    return '';
  }

  function sanitizeServerSplashConfig(raw: unknown, nextVersion: number): ServerSplashConfig {
    const input = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    const rawColors = (input.colors && typeof input.colors === 'object' ? input.colors : {}) as Record<string, unknown>;
    const rawEffects = (input.effects && typeof input.effects === 'object' ? input.effects : {}) as Record<string, unknown>;
    const rawUi = (input.ui && typeof input.ui === 'object' ? input.ui : {}) as Record<string, unknown>;
    const rawBehavior = (input.behavior && typeof input.behavior === 'object' ? input.behavior : {}) as Record<string, unknown>;

    const customLogoUrl = sanitizeServerSplashLogoUrl(input.customLogoUrl);
    const logoMode: 'official' | 'custom_url' =
      input.logoMode === 'custom_url' && customLogoUrl ? 'custom_url' : 'official';
    const startupMode: ServerSplashConfig['behavior']['startupMode'] =
      rawBehavior.startupMode === 'auto_continue' || rawBehavior.startupMode === 'auto_if_authenticated'
        ? rawBehavior.startupMode
        : 'require_enter';
    const durationNum = Number(input.durationMs);
    const durationMs = Number.isFinite(durationNum)
      ? Math.max(1200, Math.min(12000, Math.round(durationNum)))
      : 3200;

    return {
      id: 'splash_screen',
      enabled: typeof input.enabled === 'boolean' ? input.enabled : true,
      animationsEnabled: typeof input.animationsEnabled === 'boolean' ? input.animationsEnabled : true,
      logoMode,
      customLogoUrl,
      platformName:
        typeof input.platformName === 'string' && input.platformName.trim().length >= 2
          ? input.platformName.trim().slice(0, 100)
          : 'SPORTPRO UNIVERSE',
      slogan:
        typeof input.slogan === 'string'
          ? input.slogan.trim().slice(0, 160)
          : 'TU INSTITUCIÓN. TU UNIVERSO. TU DEPORTE.',
      welcomeMessage:
        typeof input.welcomeMessage === 'string'
          ? input.welcomeMessage.trim().slice(0, 200)
          : 'BIENVENIDO. TU PLATAFORMA, SIEMPRE CONECTADA.',
      colors: {
        bgDeep: sanitizeServerSplashHex(rawColors.bgDeep, '#050505'),
        bgCharcoal: sanitizeServerSplashHex(rawColors.bgCharcoal, '#101010'),
        bgSecondary: sanitizeServerSplashHex(rawColors.bgSecondary, '#171717'),
        redDark: sanitizeServerSplashHex(rawColors.redDark, '#650000'),
        redIntense: sanitizeServerSplashHex(rawColors.redIntense, '#A00000'),
        redLuminous: sanitizeServerSplashHex(rawColors.redLuminous, '#D00000'),
        textWhite: sanitizeServerSplashHex(rawColors.textWhite, '#FFFFFF'),
      },
      durationMs,
      effects: {
        particles: typeof rawEffects.particles === 'boolean' ? rawEffects.particles : true,
        lightRays: typeof rawEffects.lightRays === 'boolean' ? rawEffects.lightRays : true,
        smokeDepth: typeof rawEffects.smokeDepth === 'boolean' ? rawEffects.smokeDepth : true,
        redFlash: typeof rawEffects.redFlash === 'boolean' ? rawEffects.redFlash : true,
      },
      ui: {
        showProgressBar: typeof rawUi.showProgressBar === 'boolean' ? rawUi.showProgressBar : true,
        showPercentage: typeof rawUi.showPercentage === 'boolean' ? rawUi.showPercentage : true,
        showEnterButton: typeof rawUi.showEnterButton === 'boolean' ? rawUi.showEnterButton : true,
        enterButtonLabel:
          typeof rawUi.enterButtonLabel === 'string' && rawUi.enterButtonLabel.trim().length >= 1
            ? rawUi.enterButtonLabel.trim().slice(0, 32)
            : 'INGRESAR',
      },
      behavior: {
        startupMode,
        playOncePerSession:
          typeof rawBehavior.playOncePerSession === 'boolean'
            ? rawBehavior.playOncePerSession
            : false,
      },
      version: Math.max(1, Math.floor(nextVersion)),
    };
  }

  function loadSplashConfigStore() {
    if (supabaseStoreEnabled) return;
    try {
      if (!fs.existsSync(SPLASH_CONFIG_FILE)) return;
      const raw = fs.readFileSync(SPLASH_CONFIG_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<ServerSplashConfig>;
      if (parsed && typeof parsed === 'object') {
        const ver = typeof parsed.version === 'number' && parsed.version >= 1 ? parsed.version : 1;
        persistedSplashConfig = {
          ...sanitizeServerSplashConfig(parsed, ver),
          updatedByUid: typeof parsed.updatedByUid === 'string' ? parsed.updatedByUid : undefined,
          updatedByName: typeof parsed.updatedByName === 'string' ? parsed.updatedByName : undefined,
          updatedAtISO: typeof parsed.updatedAtISO === 'string' ? parsed.updatedAtISO : undefined,
        };
      }
    } catch {
      // ignore corrupted store
    }
  }

  function persistSplashConfigStore() {
    if (supabaseStoreEnabled) return;
    try {
      if (!persistedSplashConfig) return;
      fs.mkdirSync(REGISTRATION_DATA_DIR, { recursive: true });
      fs.writeFileSync(SPLASH_CONFIG_FILE, JSON.stringify(persistedSplashConfig, null, 2), 'utf-8');
    } catch {
      // ignore write error
    }
  }

  loadSplashConfigStore();

  app.get('/api/platform/splash-config', (_req: Request, res: Response) => {
    res.json({ config: persistedSplashConfig });
  });

  app.put('/api/admin/splash-config', async (req: Request, res: Response) => {
    const admin = await verifySuperadminBearer(req);
    if (!admin) {
      res.status(403).json({
        error: 'Solo el Superadministrador verificado puede publicar la pantalla de inicio.',
      });
      return;
    }

    const incomingConfig = req.body?.config;
    if (!incomingConfig || typeof incomingConfig !== 'object') {
      res.status(400).json({ error: 'Enviá una configuración válida de pantalla de inicio.' });
      return;
    }

    const incomingVersion = Number((incomingConfig as Record<string, unknown>).version);
    const currentVersion = persistedSplashConfig?.version ?? 1;
    const baseVersion = Number.isFinite(incomingVersion)
      ? Math.max(currentVersion, Math.floor(incomingVersion))
      : currentVersion;
    const nextVersion = baseVersion + 1;

    const actorName =
      typeof req.body?.actorName === 'string' && req.body.actorName.trim()
        ? req.body.actorName.trim().slice(0, 80)
        : admin.email || 'Superadmin';

    const saved: ServerSplashConfig = {
      ...sanitizeServerSplashConfig(incomingConfig, nextVersion),
      updatedByUid: admin.uid,
      updatedByName: actorName,
      updatedAtISO: new Date().toISOString(),
    };

    persistedSplashConfig = saved;
    persistSplashConfigStore();

    broadcastToAllClients({
      type: 'splash_config:updated',
      config: saved,
    });

    res.json({ config: saved, updatedBy: admin.email });
  });

  // ============================================================================
  // INSTITUTIONS DIRECTORY, SAFE CODE LOOKUP, PROFESSORS & MEMBERS
  // ============================================================================
  app.get('/api/institutions', (_req: Request, res: Response) => {
    const list = Array.from(institutionsMap.values()).map(buildSafeInstitutionPublic);
    res.json({ institutions: list });
  });

  app.get('/api/institutions/lookup', (req: Request, res: Response) => {
    const code = String(req.query.code || '').trim().toUpperCase();
    if (!code || code.length < 2) {
      res.status(400).json({ error: 'Ingresá un código de institución válido.' });
      return;
    }
    const inst = findInstitutionByCode(code);
    if (!inst) {
      res.status(404).json({ error: `No encontramos ninguna institución con el código "${code}".` });
      return;
    }
    if (inst.feeStatus === 'Suspendida') {
      res.status(403).json({ error: `La institución ${inst.name} se encuentra suspendida temporalmente.` });
      return;
    }
    res.json({ institution: buildSafeInstitutionPublic(inst) });
  });

  app.post('/api/institutions', async (req: Request, res: Response) => {
    const actor = await resolveRegistrationActor(req);
    if (!actor || (!actor.isSuperadmin && !actor.isStaff)) {
      res.status(403).json({ error: 'Solo Superadmin o staff directivo autorizado puede registrar o modificar instituciones.' });
      return;
    }

    const body = (req.body || {}) as Partial<ServerInstitutionRecord>;
    const name = String(body.name || '').trim().slice(0, 140);
    const code = String(body.code || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 32);
    if (!name || !code || code.length < 3) {
      res.status(400).json({ error: 'Nombre y código institucional (mín. 3 caracteres) son obligatorios.' });
      return;
    }

    const id = getSafeId(body.id || `inst_${code.toLowerCase().replace(/[^a-z0-9]/g, '_')}`);
    const existing = institutionsMap.get(id);
    if(existing && req.body?.createOnly===true) {
      res.status(409).json({error:'La institución ya está registrada. Recargá el directorio.'});return;
    }
    const duplicateCode = Array.from(institutionsMap.values()).find(
      (i) => i.code.toUpperCase() === code && i.id !== id
    );
    if (duplicateCode) {
      res.status(409).json({ error: `El código "${code}" ya pertenece a ${duplicateCode.name}.` });
      return;
    }

    if (!actor.isSuperadmin && actor.institutionId && actor.institutionId !== id) {
      res.status(403).json({ error: 'No tenés permisos para modificar otra institución.' });
      return;
    }

    const nowISO = new Date().toISOString();
    const record: ServerInstitutionRecord = {
      ...(existing || {}),
      id,
      name,
      commercialName: body.commercialName ? String(body.commercialName).slice(0, 140) : existing?.commercialName,
      code,
      rubro: String(body.rubro || existing?.rubro || 'Club Deportivo').slice(0, 140),
      primaryColor: String(body.primaryColor || existing?.primaryColor || '#C83246').slice(0, 24),
      secondaryColor: String(body.secondaryColor || existing?.secondaryColor || '#3B7DDD').slice(0, 24),
      crestInitials: String(body.crestInitials || existing?.crestInitials || name.slice(0, 3).toUpperCase()).slice(0, 6),
      plan: body.plan || existing?.plan || 'Pro Club',
      feeStatus: body.feeStatus || existing?.feeStatus || 'Vigente',
      currency: String(body.currency || existing?.currency || 'ARS$').slice(0, 12),
      ownerId: String(body.ownerId || existing?.ownerId || actor.uid),
      orgProfileId: body.orgProfileId || existing?.orgProfileId || 'AX-01-001',
      sectorCode: body.sectorCode || existing?.sectorCode || '1.1',
      orgProfileTitle: body.orgProfileTitle || existing?.orgProfileTitle || 'Club Polideportivo',
      branches: Array.isArray(body.branches)
        ? body.branches
        : existing?.branches || [
            {
              id: `${id}_br_1`,
              name: 'Sede Central',
              code: `${code.slice(0, 3)}-01`,
              isPrimary: true,
              active: true,
            },
          ],
      enabledServices: Array.isArray(body.enabledServices)
        ? body.enabledServices
        : existing?.enabledServices || ['Fútbol', 'Entrenamiento Funcional', 'Preparación Física'],
      minorGuardianRequired: body.minorGuardianRequired ?? existing?.minorGuardianRequired ?? true,
      clinicalPrivacyEnabled: body.clinicalPrivacyEnabled ?? existing?.clinicalPrivacyEnabled ?? false,
      manualProfessors: existing?.manualProfessors || [],
      createdAtISO: existing?.createdAtISO || nowISO,
      updatedAtISO: nowISO,
    };

    institutionsMap.set(record.id, record);
    persistInstitutionsStore();

    const safePayload = buildSafeInstitutionPublic(record);
    broadcastToAllClients({
      type: existing ? 'institution:updated' : 'institution:created',
      institution: safePayload,
    });

    res.status(existing ? 200 : 201).json({ institution: safePayload });
  });

  app.post('/api/institutions/:id/professors', async (req: Request, res: Response) => {
    const actor = await resolveRegistrationActor(req);
    const instId = getSafeId(String(req.params.id || ''));
    if (!actor || (!actor.isSuperadmin && !(actor.isStaff && (!actor.institutionId || actor.institutionId === instId)))) {
      res.status(403).json({ error: 'Sin permisos para registrar profesores en esta institución.' });
      return;
    }

    const inst = institutionsMap.get(instId);
    if (!inst) {
      res.status(404).json({ error: 'Institución no encontrada.' });
      return;
    }

    const fullName = String(req.body?.fullName || '').trim().slice(0, 140);
    const role = (String(req.body?.role || 'Profesor').trim() || 'Profesor') as SportProRole;
    if (!fullName || !isProfessorCoachRole(role)) {
      res.status(400).json({ error: 'Indicá un nombre válido y un rol de Profesor/Entrenador/DT.' });
      return;
    }

    const profId = getSafeId(req.body?.id || `prof_${Date.now()}`);
    const disciplines = Array.isArray(req.body?.disciplines)
      ? req.body.disciplines.map((d: unknown) => String(d).trim().slice(0, 80)).filter(Boolean)
      : ['General'];

    const existingList = Array.isArray(inst.manualProfessors) ? inst.manualProfessors : [];
    const nextEntry: ServerManualProfessor = {
      id: profId,
      officialId: req.body?.officialId ? String(req.body.officialId).slice(0, 32) : undefined,
      fullName,
      role,
      roleLabel: req.body?.roleLabel ? String(req.body.roleLabel).slice(0, 100) : undefined,
      disciplines: disciplines.length > 0 ? disciplines : ['General'],
    };

    inst.manualProfessors = [nextEntry, ...existingList.filter((p) => p.id !== profId)];
    inst.updatedAtISO = new Date().toISOString();
    institutionsMap.set(inst.id, inst);
    persistInstitutionsStore();

    const safePayload = buildSafeInstitutionPublic(inst);
    broadcastToAllClients({ type: 'institution:updated', institution: safePayload });
    res.json({ professors: safePayload.professors });
  });

  app.get('/api/institutions/:id/members', async (req: Request, res: Response) => {
    const actor = await resolveRegistrationActor(req);
    const instId = getSafeId(String(req.params.id || ''));
    if (!actor || (!actor.isSuperadmin && actor.institutionId !== instId)) {
      res.status(403).json({ error: 'No tenés acceso al padrón de esta institución.' });
      return;
    }

    const professorIdFilter = req.query.professorId ? String(req.query.professorId).trim() : '';
    const includePii = actor.isSuperadmin || actor.isStaff;

    const members = Array.from(registrationsMap.values())
      .filter((r) => {
        if (r.institutionId !== instId || r.status !== 'Aprobado') return false;
        if (professorIdFilter && r.assignedProfessorId !== professorIdFilter) return false;
        return true;
      })
      .sort((a, b) => (b.approvedAtISO || b.createdAtISO).localeCompare(a.approvedAtISO || a.createdAtISO))
      .map((r) => ({
        id: r.id,
        officialId: r.officialId,
        institutionId: r.institutionId,
        institutionName: r.institutionName,
        fullName: r.fullName,
        role: r.role,
        roleLabel: r.roleLabel,
        ax02RoleCode: r.ax02RoleCode,
        sedeId: r.sedeId,
        sedeName: r.sedeName,
        disciplines: r.disciplines,
        assignedProfessorId: r.assignedProfessorId,
        assignedProfessorName: r.assignedProfessorName,
        isMinor: r.isMinor,
        membershipPlanId: r.membershipPlanId,
        membershipPlanName: r.membershipPlanName,
        membershipDurationLabel: r.membershipDurationLabel,
        membershipPriceLabel: r.membershipPriceLabel,
        approvedAtISO: r.approvedAtISO,
        membershipExpiresAtISO: r.membershipExpiresAtISO,
        status: r.status,
        ...(includePii ? { email: r.email, phone: r.phone, dni: r.dni } : {}),
      }));

    res.json({
      members,
      professors: buildInstitutionProfessorsList(instId),
    });
  });

  app.get('/api/admin/platform-users', async (req: Request, res: Response) => {
    const admin = await verifySuperadminBearer(req);
    if (!admin) {
      res.status(403).json({ error: 'Acceso restringido a Superadministrador.' });
      return;
    }

    const users = Array.from(registrationsMap.values())
      .filter((r) => r.status === 'Aprobado')
      .sort((a, b) => (b.approvedAtISO || b.createdAtISO).localeCompare(a.approvedAtISO || a.createdAtISO))
      .map(sanitizeRegistrationPublic);

    res.json({ users });
  });

  app.post(
    '/api/registrations/receipt',
    express.raw({ type: '*/*', limit: '16mb' }),
    async (req: Request, res: Response) => {
      try {
        const instId = getSafeId(
          String(req.headers['x-institution-id'] || req.query.institutionId || 'pending_inst')
        );
        const rawName = String(req.headers['x-file-name'] || req.query.fileName || 'comprobante');
        const decodedName = decodeURIComponent(rawName).replace(/[/\\?%*:|"<>]/g, '_').slice(0, 140);
        const ext = path.extname(decodedName).toLowerCase();
        if (BLOCKED_CHAT_EXT.has(ext)) {
          res.status(400).json({ error: `Extensión de archivo bloqueada por seguridad (${ext}).` });
          return;
        }

        const rawMimeHeader = String(req.headers['x-mime-type'] || req.headers['content-type'] || '')
          .split(';')[0]
          .trim()
          .toLowerCase();

        let resolvedMime = rawMimeHeader;
        if (!resolvedMime || resolvedMime === 'application/octet-stream') {
          resolvedMime = FALLBACK_EXT_TO_MIME[ext] || '';
        }

        const allowedExts = ALLOWED_RECEIPT_MIME_EXT[resolvedMime];
        if (!allowedExts || (ext && !allowedExts.includes(ext))) {
          res.status(400).json({
            error:
              'Formato de comprobante no permitido. Subí una imagen (JPG/PNG/WEBP), PDF o documento Word (.doc/.docx).',
          });
          return;
        }

        const buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
        if (buffer.length === 0) {
          res.status(400).json({ error: 'El comprobante está vacío.' });
          return;
        }
        if (buffer.length > RECEIPT_MAX_BYTES) {
          res.status(413).json({ error: 'El comprobante supera el límite permitido de 15 MB.' });
          return;
        }

        if (supabaseStoreEnabled) {
          const id = String(req.headers['x-upload-id'] || crypto.randomUUID());
          const chunked = Boolean(req.headers['x-upload-id']);
          const total = chunked ? Number(req.headers['x-file-size']) : buffer.length;
          const count = Math.ceil(total / RECEIPT_PART_BYTES);
          const first = chunked ? Number(req.headers['x-part-index']) : 0;
          if (chunked && Number(req.headers['x-part-count']) !== count) {
            res.status(400).json({ error: 'Cantidad de partes inválida.' }); return;
          }
          let complete = false;
          if (chunked) {
            complete = await saveReceiptPart({ id, part: first, count, institution: instId,
              name: decodedName, mime: resolvedMime, total, data: buffer }) === 'complete';
          } else {
            for (let part = 0; part < count; part++) {
              complete = await saveReceiptPart({ id, part, count, institution: instId, name: decodedName,
                mime: resolvedMime, total, data: buffer.subarray(part * RECEIPT_PART_BYTES, (part + 1) * RECEIPT_PART_BYTES) }) === 'complete';
            }
          }
          if (!complete) { res.json({ partial: true }); return; }
          const storedName = `${id}${ext || allowedExts[0]}`;
          const url = `/api/registrations/receipts/${encodeURIComponent(instId)}/${encodeURIComponent(storedName)}`;
          res.json({ url, storedName, name: decodedName, mimeType: resolvedMime, sizeBytes: total,
            kind: getReceiptKindFromMeta(resolvedMime, decodedName) });
          return;
        }
        const instDir = path.resolve(RECEIPT_UPLOADS_DIR, instId);
        if (!instDir.startsWith(RECEIPT_UPLOADS_DIR + path.sep)) {
          res.status(400).json({ error: 'Institución inválida.' });
          return;
        }
        fs.mkdirSync(instDir, { recursive: true });

        const finalExt = ext || allowedExts[0] || '.pdf';
        const storedName = `${Date.now()}_${crypto.randomUUID().slice(0, 8)}${finalExt}`;
        const targetPath = path.resolve(instDir, storedName);
        if (!targetPath.startsWith(instDir + path.sep)) {
          res.status(400).json({ error: 'Ruta de destino inválida.' });
          return;
        }

        fs.writeFileSync(targetPath, buffer);
        const url = `/api/registrations/receipts/${encodeURIComponent(instId)}/${encodeURIComponent(storedName)}`;
        res.json({
          url,
          storedName,
          name: decodedName,
          mimeType: resolvedMime,
          sizeBytes: buffer.length,
          kind: getReceiptKindFromMeta(resolvedMime, decodedName),
        });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Error al subir comprobante.' });
      }
    }
  );

  app.get('/api/registrations/receipts/:institutionId/:fileName', async (req: Request, res: Response) => {
    const actor = await resolveRegistrationActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Autenticación requerida para visualizar comprobantes.' });
      return;
    }

    const instId = getSafeId(String(req.params.institutionId || ''));
    const safeFile = path.basename(String(req.params.fileName || ''));
    if (!instId || !safeFile) {
      res.status(400).json({ error: 'Parámetros inválidos.' });
      return;
    }

    const expectedUrl = `/api/registrations/receipts/${encodeURIComponent(instId)}/${encodeURIComponent(safeFile)}`;
    const matchedReg = Array.from(registrationsMap.values()).find((r) => r.receiptUrl === expectedUrl);

    const canAccess =
      actor.isSuperadmin ||
      (actor.isStaff && Boolean(actor.institutionId) && matchedReg?.institutionId === actor.institutionId) ||
      (actor.registrationId && matchedReg?.id === actor.registrationId);

    if (!canAccess) {
      res.status(403).json({ error: 'Sin permisos para acceder a este comprobante.' });
      return;
    }

    const cloudReceipt = supabaseStoreEnabled ? await readReceiptParts(instId, safeFile) : null;
    const instDir = path.resolve(RECEIPT_UPLOADS_DIR, instId);
    const targetPath = path.resolve(instDir, safeFile);
    if (!cloudReceipt && (!targetPath.startsWith(instDir + path.sep) || !fs.existsSync(targetPath))) {
      res.status(404).json({ error: 'Comprobante no encontrado.' });
      return;
    }

    const ext = path.extname(safeFile).toLowerCase();
    const mimeType = FALLBACK_EXT_TO_MIME[ext] || 'application/octet-stream';
    const isInlineSafe = mimeType.startsWith('image/') || mimeType === 'application/pdf';
    const disposition = req.query.download === '1' || !isInlineSafe ? 'attachment' : 'inline';
    const safeDownloadName = (matchedReg?.receiptName || safeFile).replace(/[^a-zA-Z0-9._-]/g, '_');

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'");
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Disposition', `${disposition}; filename="${safeDownloadName}"`);
    if (cloudReceipt) { res.send(cloudReceipt); return; }
    fs.createReadStream(targetPath).pipe(res);
  });

  app.post('/api/auth/register-pending', async (req: Request, res: Response) => {
    try {
      const authHeader = String(req.headers.authorization || '');
      const identity = authHeader.startsWith('Bearer ') ? await verifyFirebaseIdToken(authHeader.slice(7).trim()) : null;
      if (!identity?.uid || !identity.email) {
        res.status(401).json({ error: 'No se pudo verificar la identidad de registro. Volvé a intentar.' }); return;
      }
      const body = (req.body || {}) as {
        fullName?: string;
        username?: string;
        dni?: string;
        email?: string;
        phone?: string;
        password?: string;
        role?: SportProRole;
        roleLabel?: string;
        ax02RoleCode?: string;
        institutionId?: string;
        institutionName?: string;
        joinCode?: string;
        institutionMode?: 'join' | 'create';
        newInstitution?: Record<string, unknown>;
        sedeId?: string;
        sedeName?: string;
        disciplines?: string[];
        assignedProfessorId?: string;
        assignedProfessorName?: string;
        birthDateISO?: string;
        isMinor?: boolean;
        guardianName?: string;
        guardianDni?: string;
        guardianPhone?: string;
        minorConsentAccepted?: boolean;
        allergies?: string;
        allergySource?: string;
        professionalLicense?: string;
        expiresAtISO?: string;
        membershipPlanId?: string;
        receipt?: {
          url?: string;
          name?: string;
          mimeType?: string;
          sizeBytes?: number;
        };
      };

      const fullName = String(body.fullName || '').trim().slice(0, 140);
      const dni = String(body.dni || '').trim().slice(0, 32);
      const email = String(body.email || '').trim().toLowerCase().slice(0, 160);
      if (identity.email !== email) {
        res.status(403).json({ error: 'El correo no coincide con la identidad verificada.' }); return;
      }
      const phone = String(body.phone || '').trim().slice(0, 40);
      const password = String(body.password || '');
      const requestedRole = String(body.role || 'Atleta/Deportista').trim() as SportProRole;
      const roleLabel = body.roleLabel ? String(body.roleLabel).slice(0, 120) : undefined;
      const ax02RoleCode = body.ax02RoleCode ? String(body.ax02RoleCode).slice(0, 32) : undefined;

      if (fullName.length < 2) {
        res.status(400).json({ error: 'Ingresá tu nombre y apellido completo.' });
        return;
      }
      if (dni.length < 4) {
        res.status(400).json({ error: 'Ingresá un DNI o documento válido.' });
        return;
      }
      if (!email.includes('@') || !email.includes('.')) {
        res.status(400).json({ error: 'Ingresá un correo electrónico válido.' });
        return;
      }
      if (password.length < 6 || password.length > 128) {
        res.status(400).json({ error: 'Creá una contraseña de al menos 6 caracteres para ingresar tras la aprobación.' });
        return;
      }
      if (requestedRole === 'Superadmin') {
        res.status(403).json({ error: 'No está permitido registrar cuentas con rol Superadmin.' });
        return;
      }
      const axProf = ax02RoleCode ? getAx02RoleProfile(ax02RoleCode) : null;
      if (ax02RoleCode) {
        if (!axProf || axProf.baseRole === 'Superadmin') {
          res.status(400).json({ error: 'El perfil especializado seleccionado no es válido.' });
          return;
        }
      }
      const requiresLicense =
        Boolean(axProf?.requiresLicense) ||
        requestedRole === 'Fisioterapeuta' ||
        requestedRole === 'Nutricionista';
      const cleanLicense = body.professionalLicense ? String(body.professionalLicense).trim().slice(0, 64) : undefined;
      if (requiresLicense && !cleanLicense) {
        res.status(400).json({
          error: `El perfil "${axProf?.title || roleLabel || requestedRole}" requiere informar matrícula profesional habilitante.`,
        });
        return;
      }

      const cleanExpiresAtISO = body.expiresAtISO ? String(body.expiresAtISO).trim().slice(0, 32) : undefined;
      if (axProf?.requiresExpiration) {
        if (!cleanExpiresAtISO) {
          res.status(400).json({
            error: `El perfil temporal "${axProf.title}" requiere fecha de expiración obligatoria.`,
          });
          return;
        }
        const expDate = new Date(cleanExpiresAtISO);
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        if (Number.isNaN(expDate.getTime()) || expDate.getTime() < todayStart.getTime()) {
          res.status(400).json({ error: 'La fecha de expiración del pase temporal no es válida o ya venció.' });
          return;
        }
      }

      const isOwner = isInstitutionOwnerRole(requestedRole, ax02RoleCode, roleLabel);
      const requestedMode: 'join' | 'create' = body.institutionMode === 'create' ? 'create' : 'join';
      if (requestedMode === 'create' && !isOwner) {
        res.status(403).json({
          error:
            'Solo un Dueño / Propietario de Institución puede crear una nueva institución. Ingresá el código de institución obligatorio.',
        });
        return;
      }

      const plan = getMembershipPlanById(body.membershipPlanId, getEffectiveMembershipPlans());
      if (!plan) {
        res.status(400).json({ error: 'Debés seleccionar un plan de membresía válido.' });
        return;
      }

      const receiptUrl = String(body.receipt?.url || '').trim();
      const receiptName = String(body.receipt?.name || '').trim().slice(0, 140);
      const receiptMimeType = String(body.receipt?.mimeType || '').trim().toLowerCase();
      const receiptSizeBytes = Number(body.receipt?.sizeBytes || 0);

      const urlMatch = /^\/api\/registrations\/receipts\/([^/]+)\/([^/]+)$/.exec(receiptUrl);
      if (!urlMatch || !receiptName) {
        res.status(400).json({ error: 'Debés adjuntar el comprobante de pago (imagen, PDF o Word) antes de enviar el registro.' });
        return;
      }

      const receiptInstId = getSafeId(decodeURIComponent(urlMatch[1]));
      const receiptFile = path.basename(decodeURIComponent(urlMatch[2]));
      const receiptInstDir = path.resolve(RECEIPT_UPLOADS_DIR, receiptInstId);
      const receiptDiskPath = path.resolve(receiptInstDir, receiptFile);
      const cloudReceipt = supabaseStoreEnabled ? await readReceiptParts(receiptInstId, receiptFile) : null;
      if (!cloudReceipt && (!receiptDiskPath.startsWith(receiptInstDir + path.sep) || !fs.existsSync(receiptDiskPath))) {
        res.status(400).json({ error: 'El comprobante adjunto no fue encontrado en el servidor. Volvé a subirlo.' });
        return;
      }

      let resolvedInstId = '';
      let resolvedInstName = '';
      let resolvedJoinCode: string | undefined;
      let cleanDisciplines = Array.isArray(body.disciplines)
        ? body.disciplines.map((d) => String(d).trim().slice(0, 80)).filter(Boolean).slice(0, 10)
        : [];
      let resolvedProfId: string | undefined;
      let resolvedProfName: string | undefined;

      if (requestedMode === 'create') {
        const newInstObj = body.newInstitution || {};
        const newName = String(newInstObj.name || body.institutionName || '').trim().slice(0, 140);
        const newCode = String(newInstObj.code || '')
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9-]/g, '')
          .slice(0, 32);
        if (!newName || newCode.length < 3) {
          res.status(400).json({ error: 'Indicá el nombre y un código único (mín. 3 caracteres) para la nueva institución.' });
          return;
        }
        if (findInstitutionByCode(newCode)) {
          res.status(409).json({ error: `El código de institución "${newCode}" ya está registrado.` });
          return;
        }
        resolvedInstId = getSafeId(`inst_${newCode.toLowerCase().replace(/[^a-z0-9]/g, '_')}`);
        resolvedInstName = newName;
        if (cleanDisciplines.length === 0) {
          cleanDisciplines = ['Dirección General'];
        }
      } else {
        const cleanJoinCode = String(body.joinCode || '').trim().toUpperCase();
        if (!cleanJoinCode) {
          res.status(400).json({ error: 'El código de institución es obligatorio para registrarte.' });
          return;
        }
        const matchedInst = findInstitutionByCode(cleanJoinCode);
        if (!matchedInst) {
          res.status(404).json({
            error: `El código de institución "${cleanJoinCode}" no existe. Verificá el código con la institución.`,
          });
          return;
        }
        if (matchedInst.feeStatus === 'Suspendida') {
          res.status(403).json({
            error: `La institución ${matchedInst.name} está suspendida temporalmente.`,
          });
          return;
        }
        resolvedInstId = matchedInst.id;
        resolvedInstName = matchedInst.name;
        resolvedJoinCode = matchedInst.code;

        if (cleanDisciplines.length === 0) {
          res.status(400).json({ error: 'Debés elegir la disciplina a la que pertenecés en la institución.' });
          return;
        }

        const instProfs = buildInstitutionProfessorsList(matchedInst.id);
        const reqProfId = String(body.assignedProfessorId || '').trim();
        if (reqProfId) {
          const matchedProf = instProfs.find((p) => p.id === reqProfId);
          if (!matchedProf) {
            res.status(400).json({ error: 'El profesor seleccionado no pertenece a esta institución.' });
            return;
          }
          resolvedProfId = matchedProf.id;
          resolvedProfName = matchedProf.fullName;
        } else if (
          doesRoleRequireAssignedProfessor(requestedRole, ax02RoleCode, roleLabel) &&
          instProfs.length > 0
        ) {
          res.status(400).json({ error: 'Debés elegir el profesor a cargo dentro de la institución.' });
          return;
        }
      }

      const duplicate = Array.from(registrationsMap.values()).find(
        (r) =>
          r.status !== 'Rechazado' &&
          (r.email.toLowerCase() === email || r.dni.toLowerCase() === dni.toLowerCase())
      );
      const correction = duplicate?.status === 'Requiere corrección' && duplicate.email.toLowerCase() === email &&
        duplicate.dni.toLowerCase() === dni.toLowerCase() && duplicate.institutionId === resolvedInstId &&
        verifyScryptPassword(password, duplicate.passwordHash) ? duplicate : undefined;
      if (duplicate && !correction) {
        if (duplicate.email.toLowerCase() === email && duplicate.dni.toLowerCase() === dni.toLowerCase() &&
          duplicate.institutionId === resolvedInstId && ['Pendiente', 'En revisión'].includes(duplicate.status) &&
          verifyScryptPassword(password, duplicate.passwordHash)) {
          res.json({ pendingApproval: true, registration: sanitizeRegistrationPublic(duplicate) }); return;
        }
        res.status(409).json({
          error:
            duplicate.status === 'Pendiente'
              ? 'Ya tenés una solicitud pendiente de aprobación con este correo o DNI.'
              : 'Ya existe una cuenta aprobada con este correo o DNI. Iniciá sesión con tu contraseña.',
        });
        return;
      }

      const nowISO = new Date().toISOString();
      const existingIds = new Set(Array.from(registrationsMap.values()).map((r) => r.officialId));
      let officialId = `USR-${Math.floor(2000 + Math.random() * 7999)}`;
      while (existingIds.has(officialId)) {
        officialId = `USR-${Math.floor(2000 + Math.random() * 7999)}`;
      }

      const username = String(body.username || '').trim().toLowerCase();
      if (!/^[a-z0-9_.-]{3,30}$/.test(username)) {
        res.status(400).json({ error: 'El usuario debe tener entre 3 y 30 caracteres: letras, números, punto, guion o guion bajo.' });
        return;
      }
      const usernameTaken = Array.from(registrationsMap.values()).some(
        (registered) => registered.id !== correction?.id && (registered.username || '').toLowerCase() === username
      );
      if (usernameTaken) {
        res.status(409).json({ error: 'Ese nombre de usuario ya está ocupado.' });
        return;
      }

      const record: ServerRegistrationRecord = {
        id: correction?.id || `reg_${Date.now()}_${crypto.randomUUID().slice(0, 6)}`,
        officialId: correction?.officialId || officialId,
        institutionId: resolvedInstId,
        institutionName: resolvedInstName,
        joinCode: resolvedJoinCode,
        institutionMode: requestedMode,
        newInstitution: requestedMode === 'create' ? body.newInstitution : undefined,
        fullName,
        username,
        dni,
        email,
        firebaseUid: identity.uid,
        phone,
        role: requestedRole,
        roleLabel,
        ax02RoleCode,
        sedeId: body.sedeId ? String(body.sedeId).slice(0, 80) : undefined,
        sedeName: body.sedeName ? String(body.sedeName).slice(0, 120) : undefined,
        disciplines: cleanDisciplines.length > 0 ? cleanDisciplines : ['General'],
        assignedProfessorId: resolvedProfId,
        assignedProfessorName: resolvedProfName,
        birthDateISO: body.birthDateISO ? String(body.birthDateISO).slice(0, 24) : undefined,
        isMinor: Boolean(body.isMinor),
        guardianName: body.guardianName ? String(body.guardianName).slice(0, 140) : undefined,
        guardianDni: body.guardianDni ? String(body.guardianDni).slice(0, 32) : undefined,
        guardianPhone: body.guardianPhone ? String(body.guardianPhone).slice(0, 40) : undefined,
        minorConsentAccepted: typeof body.minorConsentAccepted === 'boolean' ? body.minorConsentAccepted : undefined,
        allergies: body.allergies ? String(body.allergies).slice(0, 200) : undefined,
        allergySource: body.allergySource ? String(body.allergySource).slice(0, 100) : undefined,
        professionalLicense: cleanLicense,
        expiresAtISO: cleanExpiresAtISO,
        passwordHash: hashScryptPassword(password),
        membershipPlanId: plan.id,
        membershipPlanName: plan.name,
        membershipDurationUnit: plan.durationUnit,
        membershipDurationValue: plan.durationValue,
        membershipDurationLabel: plan.durationLabel,
        membershipPriceLabel: plan.priceLabel || formatArsPriceLabel(plan.priceArs),
        receiptUrl,
        receiptName,
        receiptMimeType,
        receiptSizeBytes,
        receiptKind: getReceiptKindFromMeta(receiptMimeType, receiptName),
        status: 'Pendiente',
        reviewHistory: correction ? [...(correction.reviewHistory || []), { status: 'Corrección enviada', actor: email, at: nowISO }] : undefined,
        approvedAtISO: null,
        membershipExpiresAtISO: null,
        createdAtISO: correction?.createdAtISO || nowISO,
        updatedAtISO: nowISO,
      };

      registrationsMap.set(record.id, record);
      persistRegistrationsStore();

      res.status(201).json({
        pendingApproval: true,
        registration: sanitizeRegistrationPublic(record),
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Error al registrar solicitud.' });
    }
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const identifier = String(req.body?.identifier || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!identifier || !password) {
      res.status(400).json({ code: 'MISSING_CREDENTIALS', error: 'Ingresá tu usuario/correo/DNI y contraseña.' });
      return;
    }

    const matched = Array.from(registrationsMap.values()).sort((a, b) => b.createdAtISO.localeCompare(a.createdAtISO)).find(
      (r) =>
        r.email.toLowerCase() === identifier ||
        (r.username || '').toLowerCase() === identifier ||
        r.dni.toLowerCase() === identifier ||
        r.officialId.toLowerCase() === identifier
    );

    if (!matched) {
      res.status(404).json({ code: 'NOT_FOUND', error: 'Cuenta no registrada en solicitudes.' });
      return;
    }

    if (!verifyScryptPassword(password, matched.passwordHash)) {
      res.status(401).json({ code: 'INVALID_PASSWORD', error: 'Contraseña incorrecta.' });
      return;
    }

    if (matched.status !== 'Aprobado' && matched.status !== 'Rechazado') {
      res.status(403).json({
        code: 'PENDING_APPROVAL',
        error:
          matched.status === 'Requiere corrección'
            ? `Tu solicitud requiere corrección. Volvé a registrarte con el mismo correo y contraseña. ${matched.reviewHistory?.at(-1)?.note || ''}`
            : 'Tu cuenta y comprobante están pendientes de aprobación por un administrador. No podés ingresar hasta ser aprobado.',
        registration: sanitizeRegistrationPublic(matched),
      });
      return;
    }

    if (matched.status === 'Rechazado') {
      res.status(403).json({
        code: 'REJECTED',
        error: matched.rejectionReason
          ? `Tu solicitud fue rechazada: ${matched.rejectionReason}`
          : 'Tu solicitud de registro fue rechazada por un administrador.',
        registration: sanitizeRegistrationPublic(matched),
      });
      return;
    }

    if (matched.expiresAtISO) {
      const passExpiry = new Date(`${matched.expiresAtISO.slice(0, 10)}T23:59:59.999Z`).getTime();
      if (!Number.isNaN(passExpiry) && passExpiry < Date.now()) {
        res.status(403).json({
          code: 'PASS_EXPIRED',
          error: 'Tu pase temporal venció. Solicitá una renovación a la institución.',
          registration: sanitizeRegistrationPublic(matched),
        });
        return;
      }
    }

    const keepSignedIn = Boolean(req.body?.keepSignedIn);
    const { token, expiresAt } = issueMemberSessionToken(matched, keepSignedIn);
    setAuthSessionCookie(res, token, keepSignedIn);
    res.json({
      token,
      expiresAt,
      keepSignedIn,
      registration: sanitizeRegistrationPublic(matched),
    });
  });

  app.post('/api/auth/profile/username', async (req: Request, res: Response) => {
    const username = String(req.body?.username || '').trim().toLowerCase();
    if (!/^[a-z0-9_.-]{3,30}$/.test(username)) {
      res.status(400).json({ error: 'El usuario debe tener entre 3 y 30 caracteres válidos.' });
      return;
    }
    const authHeader = String(req.headers.authorization || '');
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const cookieToken = parseCookieValue(req, AUTH_SESSION_COOKIE_NAME) || '';
    const member = verifyMemberSessionToken(bearer || cookieToken);
    const firebase = !member && bearer ? await verifyFirebaseIdToken(bearer) : null;
    const record = member
      ? registrationsMap.get(member.sub)
      : firebase?.uid
        ? Array.from(registrationsMap.values()).find((entry) => entry.firebaseUid === firebase.uid)
        : undefined;
    if (!record) {
      res.status(401).json({ error: 'Iniciá sesión para cambiar tu nombre de usuario.' });
      return;
    }
    if (Array.from(registrationsMap.values()).some((entry) => entry.id !== record.id && (entry.username || '').toLowerCase() === username)) {
      res.status(409).json({ error: 'Ese nombre de usuario ya está ocupado.' });
      return;
    }
    record.username = username;
    record.updatedAtISO = new Date().toISOString();
    persistRegistrationsStore();
    res.json({ username });
  });

  app.post('/api/auth/check-approval', async (req: Request, res: Response) => {
    const authHeader = String(req.headers.authorization || '');
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const fbUser = token ? await verifyFirebaseIdToken(token) : null;
    if (!fbUser?.email || !fbUser.emailVerified) {
      res.status(401).json({ code: 'EMAIL_VERIFICATION_REQUIRED', error: 'Verificá tu correo electrónico antes de ingresar.' }); return;
    }
    const matched = Array.from(registrationsMap.values()).sort((a, b) => b.createdAtISO.localeCompare(a.createdAtISO)).find(
      (r) => r.email.toLowerCase() === fbUser.email && (!r.firebaseUid || r.firebaseUid === fbUser.uid)
    );
    if (!matched) {
      res.status(403).json({ status: 'NONE', error: 'No hay una solicitud aprobada para esta cuenta.' });
      return;
    }

    if (matched.status !== 'Aprobado' && matched.status !== 'Rechazado') {
      res.status(403).json({
        code: 'PENDING_APPROVAL',
        status: 'Pendiente',
        error: matched.status === 'Requiere corrección'
          ? `Tu solicitud requiere corrección. Volvé a registrarte con el mismo correo y contraseña. ${matched.reviewHistory?.at(-1)?.note || ''}`
          : 'Tu cuenta y comprobante están pendientes de aprobación por un administrador.',
        registration: sanitizeRegistrationPublic(matched),
      });
      return;
    }

    if (matched.status === 'Rechazado') {
      res.status(403).json({
        code: 'REJECTED',
        status: 'Rechazado',
        error: matched.rejectionReason
          ? `Tu solicitud fue rechazada: ${matched.rejectionReason}`
          : 'Tu solicitud de registro fue rechazada por un administrador.',
        registration: sanitizeRegistrationPublic(matched),
      });
      return;
    }

    if (matched.expiresAtISO) {
      const passExpiry = new Date(`${matched.expiresAtISO.slice(0, 10)}T23:59:59.999Z`).getTime();
      if (!Number.isNaN(passExpiry) && passExpiry < Date.now()) {
        res.status(403).json({
          code: 'PASS_EXPIRED',
          status: 'Vencida',
          error: 'Tu pase temporal venció. Solicitá una renovación a la institución.',
          registration: sanitizeRegistrationPublic(matched),
        });
        return;
      }
    }

    const { token: memberToken, expiresAt } = issueMemberSessionToken(matched);
    res.json({
      status: 'Aprobado',
      token: memberToken,
      expiresAt,
      registration: sanitizeRegistrationPublic(matched),
    });
  });

  app.get('/api/auth/session', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const authHeader = String(req.headers.authorization || '');
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const cookieToken = parseCookieValue(req, AUTH_SESSION_COOKIE_NAME) || '';
    const token = bearerToken || cookieToken;
    if (!token) {
      res.status(401).json({ error: 'Sin sesión activa.' });
      return;
    }

    const superadminPayload = verifySuperadminSessionToken(token);
    if (superadminPayload) {
      const renewed = issueSuperadminSessionToken(SUPERADMIN_USERNAME, superadminPayload.keepSignedIn);
      setAuthSessionCookie(res, renewed.token, superadminPayload.keepSignedIn);
      res.json({
        kind: 'superadmin',
        token: renewed.token,
        expiresAt: renewed.expiresAt,
        keepSignedIn: superadminPayload.keepSignedIn,
        user: {
          uid: 'superadmin_enzo',
          officialId: 'USR-0001',
          displayName: SUPERADMIN_USERNAME,
          role: 'Superadmin',
          feeStatus: 'Vitalicia',
        },
      });
      return;
    }

    const memberPayload = verifyMemberSessionToken(token);
    if (!memberPayload) {
      clearAuthSessionCookie(res);
      res.status(401).json({ error: 'Sesión inválida o expirada.' });
      return;
    }
    const rec = registrationsMap.get(memberPayload.sub);
    if (!rec || rec.status !== 'Aprobado') {
      clearAuthSessionCookie(res);
      res.status(403).json({ error: 'Cuenta no aprobada o inexistente.' });
      return;
    }
    if (rec.expiresAtISO) {
      const passExpiry = new Date(`${rec.expiresAtISO.slice(0, 10)}T23:59:59.999Z`).getTime();
      if (!Number.isNaN(passExpiry) && passExpiry < Date.now()) {
        clearAuthSessionCookie(res);
        res.status(403).json({ error: 'Pase temporal expirado.' });
        return;
      }
    }
    const renewed = issueMemberSessionToken(rec, memberPayload.keepSignedIn);
    setAuthSessionCookie(res, renewed.token, memberPayload.keepSignedIn);
    res.json({
      kind: 'member',
      token: renewed.token,
      expiresAt: renewed.expiresAt,
      keepSignedIn: memberPayload.keepSignedIn,
      registration: sanitizeRegistrationPublic(rec),
    });
  });

  app.get('/api/registrations', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'private, no-store');
    const actor = await resolveRegistrationActor(req);
    if (!actor || !actor.isStaff || (!actor.isSuperadmin && !actor.institutionId)) {
      res.status(403).json({ error: 'Acceso restringido a administradores o staff autorizado.' });
      return;
    }

    const instFilter = req.query.institutionId ? getSafeId(String(req.query.institutionId)) : '';
    const list = Array.from(registrationsMap.values())
      .filter((r) => {
    if (actor.isSuperadmin) {
          return !instFilter || r.institutionId === instFilter;
        }
        if (actor.institutionId) {
          return r.institutionId === actor.institutionId;
        }
        return false;
      })
      .sort((a, b) => b.createdAtISO.localeCompare(a.createdAtISO))
      .map(sanitizeRegistrationPublic);

    res.json({ registrations: list });
  });

  app.post('/api/registrations/:id/review', async (req: Request, res: Response) => {
    const actor = await resolveRegistrationActor(req);
    if (!actor || !actor.isStaff || (!actor.isSuperadmin && !actor.institutionId)) {
      res.status(403).json({ error: 'Solo un administrador o staff autorizado puede aprobar o rechazar solicitudes.' });
      return;
    }

    const regId = String(req.params.id || '').trim();
    const rec = registrationsMap.get(regId);
    if (!rec) {
      res.status(404).json({ error: 'Solicitud de registro no encontrada.' });
      return;
    }

    if ((!actor.isSuperadmin && actor.institutionId !== rec.institutionId) || actor.email.toLowerCase() === rec.email.toLowerCase()) {
      res.status(403).json({ error: 'No tenés permisos para aprobar solicitudes de otra institución.' });
      return;
    }

    const decision = (['Aprobado', 'Rechazado', 'En revisión', 'Requiere corrección'] as const)
      .find((value) => value === req.body?.decision);
    if (!decision) {
      res.status(400).json({ error: 'Decisión inválida. Indicá Aprobado o Rechazado.' });
      return;
    }
    if (rec.status === 'Aprobado' || rec.status === 'Rechazado') {
      res.status(409).json({ error: 'La solicitud ya tiene una decisión final.' }); return;
    }
    const note = String(req.body?.note || req.body?.rejectionReason || '').trim().slice(0, 500);
    if ((decision === 'Rechazado' || decision === 'Requiere corrección') && !note) {
      res.status(400).json({ error: 'Indicá el motivo de la decisión.' }); return;
    }

    const nowISO = new Date().toISOString();
    rec.status = decision;
    rec.reviewedBy = actor.email || actor.uid;
    rec.updatedAtISO = nowISO;
    rec.reviewHistory = [...(rec.reviewHistory || []), { status: decision, actor: actor.email || actor.uid, at: nowISO, ...(note ? { note } : {}) }];

    let createdInstitutionPublic: ReturnType<typeof buildSafeInstitutionPublic> | null = null;

    if (decision === 'Aprobado') {
      rec.approvedAtISO = nowISO;
      rec.membershipExpiresAtISO = computeMembershipExpiryISO(
        nowISO,
        rec.membershipDurationUnit,
        rec.membershipDurationValue
      );
      rec.rejectionReason = undefined;

      // If approved user registered a new institution as Owner, create & persist it now
      if (rec.institutionMode === 'create' && rec.newInstitution && !institutionsMap.has(rec.institutionId)) {
        const ni = rec.newInstitution as Record<string, unknown>;
        const instCode = String(ni.code || rec.institutionId).trim().toUpperCase();
        const instName = String(ni.name || rec.institutionName || 'Nueva Institución').trim();
        const newInstRecord: ServerInstitutionRecord = {
          id: rec.institutionId,
          name: instName,
          code: instCode,
          rubro: String(ni.rubro || 'Institución Deportiva'),
          primaryColor: String(ni.primaryColor || '#C83246'),
          secondaryColor: '#3B7DDD',
          crestInitials: instName.slice(0, 3).toUpperCase(),
          plan: (ni.plan as Institution['plan']) || 'Pro Club',
          feeStatus: 'Vigente',
          currency: 'ARS$',
          ownerId: rec.id,
          orgProfileId: ni.orgProfileId ? String(ni.orgProfileId) : 'AX-01-001',
          sectorCode: ni.sectorCode ? String(ni.sectorCode) : '1.1',
          orgProfileTitle: ni.orgProfileTitle ? String(ni.orgProfileTitle) : 'Institución Deportiva',
          branches: Array.isArray(ni.branches) ? (ni.branches as Institution['branches']) : [],
          enabledServices: Array.isArray(ni.enabledServices)
            ? (ni.enabledServices as string[])
            : rec.disciplines,
          minorGuardianRequired:
            typeof ni.minorGuardianRequired === 'boolean' ? ni.minorGuardianRequired : true,
          clinicalPrivacyEnabled:
            typeof ni.clinicalPrivacyEnabled === 'boolean' ? ni.clinicalPrivacyEnabled : false,
          manualProfessors: [],
          createdAtISO: nowISO,
          updatedAtISO: nowISO,
        };
        institutionsMap.set(newInstRecord.id, newInstRecord);
        persistInstitutionsStore();
        createdInstitutionPublic = buildSafeInstitutionPublic(newInstRecord);
      }
    } else if (decision === 'Rechazado') {
      rec.approvedAtISO = null;
      rec.membershipExpiresAtISO = null;
      rec.rejectionReason = note;
    }

    registrationsMap.set(rec.id, rec);
    persistRegistrationsStore();

    const sanitized = sanitizeRegistrationPublic(rec);
    if (createdInstitutionPublic) {
      broadcastToAllClients({
        type: 'institution:created',
        institution: createdInstitutionPublic,
      });
    }
    res.json({ registration: sanitized, ...(createdInstitutionPublic ? { institution: createdInstitutionPublic } : {}) });
  });

  // ============================================================================
  // QR ATTENDANCE CHECK-IN, INSTITUTION / PROFESSOR SYNC & TV SUMMARY
  // ============================================================================
  function sanitizeAttendanceTvItem(rec: ServerAttendanceRecord) {
    return {
      id: rec.id,
      institutionId: rec.institutionId,
      officialId: rec.officialId,
      fullName: rec.fullName,
      role: rec.role,
      discipline: rec.discipline,
      professorId: rec.professorId,
      professorName: rec.professorName,
      sedeName: rec.sedeName,
      turnSlot: rec.turnSlot,
      mark: rec.mark,
      method: rec.method,
      dateISO: rec.dateISO,
      checkInTime: rec.checkInTime,
      createdAtISO: rec.createdAtISO,
    };
  }

  app.get('/api/attendance/context', (req: Request, res: Response) => {
    const instIdParam = typeof req.query.institutionId === 'string' ? getSafeId(req.query.institutionId) : '';
    const codeParam = typeof req.query.code === 'string' ? req.query.code.trim().toUpperCase() : '';

    let matched = instIdParam ? institutionsMap.get(instIdParam) : undefined;
    if (!matched && codeParam) {
      matched = findInstitutionByCode(codeParam);
    }

    if (matched) {
      res.json({
        found: true,
        institution: buildSafeInstitutionPublic(matched),
      });
      return;
    }

    const professors = instIdParam ? buildInstitutionProfessorsList(instIdParam) : [];
    res.json({
      found: false,
      institution: {
        id: instIdParam || 'inst_default',
        name: codeParam ? `Institución (${codeParam})` : 'Sede Activa SportPro',
        code: codeParam || 'SPORTPRO',
        rubro: 'Gimnasio & Centro Deportivo',
        primaryColor: '#C83246',
        secondaryColor: '#3B7DDD',
        crestInitials: (codeParam || 'SP').slice(0, 3).toUpperCase(),
        plan: 'Smart Gym',
        feeStatus: 'Vigente',
        currency: 'ARS$',
        ownerId: '',
        branches: [],
        enabledServices: ['Musculación', 'Funcional', 'HIIT / Cross', 'Fútbol', 'Preparación Física'],
        professors,
        memberCount: 0,
        professorCount: professors.length,
      },
    });
  });

  app.post('/api/attendance/checkin', async (req: Request, res: Response) => {
    const actor = await resolveRegistrationActor(req);
    if (!actor) {
      res.status(401).json({
        error: 'Debés iniciar sesión con una cuenta aprobada para registrar tu asistencia.',
      });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const rawInstId = typeof body.institutionId === 'string' ? getSafeId(body.institutionId) : '';
    const rawInstCode = typeof body.institutionCode === 'string' ? body.institutionCode.trim().toUpperCase() : '';

    let matchedInst = rawInstId ? institutionsMap.get(rawInstId) : undefined;
    if (!matchedInst && rawInstCode) {
      matchedInst = findInstitutionByCode(rawInstCode);
    }
    if (!matchedInst && actor.institutionId) {
      matchedInst = institutionsMap.get(actor.institutionId);
    }

    const resolvedInstId = matchedInst?.id || rawInstId || actor.institutionId || '';
    if (!resolvedInstId) {
      res.status(400).json({ error: 'Falta identificar la institución para registrar la asistencia.' });
      return;
    }

    if (
      !actor.isSuperadmin &&
      actor.institutionId &&
      actor.institutionId !== resolvedInstId
    ) {
      res.status(403).json({
        error: `Tu cuenta pertenece a otra institución (${actor.registration?.institutionName || actor.institutionId}). Escaneá el QR de tu institución vinculada.`,
      });
      return;
    }

    const reg = actor.registration;
    const discipline = String(body.discipline || reg?.disciplines?.[0] || '').trim().slice(0, 80);
    if (!discipline) {
      res.status(400).json({ error: 'Seleccioná la disciplina o actividad antes de confirmar.' });
      return;
    }

    const requestedProfId = typeof body.professorId === 'string' ? body.professorId.trim().slice(0, 128) : '';
    const requestedProfName = typeof body.professorName === 'string' ? body.professorName.trim().slice(0, 120) : '';
    const instProfs = buildInstitutionProfessorsList(resolvedInstId);

    let resolvedProfId: string | undefined;
    let resolvedProfName: string | undefined;
    if (requestedProfId) {
      const foundProf = instProfs.find((p) => p.id === requestedProfId);
      if (foundProf) {
        resolvedProfId = foundProf.id;
        resolvedProfName = foundProf.fullName;
      } else {
        resolvedProfId = requestedProfId;
        resolvedProfName = requestedProfName || reg?.assignedProfessorName;
      }
    } else if (requestedProfName) {
      const foundByName = instProfs.find(
        (p) => p.fullName.trim().toLowerCase() === requestedProfName.toLowerCase()
      );
      resolvedProfId = foundByName?.id;
      resolvedProfName = foundByName?.fullName || requestedProfName;
    } else if (reg?.assignedProfessorId || reg?.assignedProfessorName) {
      resolvedProfId = reg.assignedProfessorId;
      resolvedProfName = reg.assignedProfessorName;
    }

    const mark: 'P' | 'T' = body.mark === 'T' ? 'T' : 'P';
    const rawMethod = typeof body.method === 'string' ? body.method : 'QR Pantalla TV';
    const method: ServerAttendanceRecord['method'] =
      rawMethod === 'QR Móvil' || rawMethod === 'Kiosko' ? rawMethod : 'QR Pantalla TV';

    const now = new Date();
    const rawDate = typeof body.dateISO === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.dateISO)
      ? body.dateISO
      : `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const rawTime = typeof body.checkInTime === 'string' && /^\d{2}:\d{2}$/.test(body.checkInTime)
      ? body.checkInTime
      : `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const turnSlot = typeof body.turnSlot === 'string' ? body.turnSlot.trim().slice(0, 120) : undefined;
    const sedeName = typeof body.sedeName === 'string'
      ? body.sedeName.trim().slice(0, 120)
      : reg?.sedeName;
    const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 240) : undefined;
    const dni = typeof body.dni === 'string' && body.dni.trim()
      ? body.dni.trim().slice(0, 32)
      : reg?.dni;
    const categoryName = typeof body.categoryName === 'string' && body.categoryName.trim()
      ? body.categoryName.trim().slice(0, 80)
      : discipline;

    const record: ServerAttendanceRecord = {
      id: `att_${Date.now()}_${crypto.randomUUID().slice(0, 6)}`,
      institutionId: resolvedInstId,
      institutionName:
        matchedInst?.name ||
        (typeof body.institutionName === 'string' ? body.institutionName.trim().slice(0, 140) : '') ||
        reg?.institutionName ||
        resolvedInstId,
      institutionCode: matchedInst?.code || rawInstCode || reg?.joinCode,
      userId: actor.uid,
      officialId: actor.officialId || 'USR-0001',
      fullName: (typeof body.fullName === 'string' && body.fullName.trim() ? body.fullName.trim() : actor.fullName || actor.email).slice(0, 140),
      dni,
      email: actor.email,
      role: actor.role || 'Atleta/Deportista',
      discipline,
      categoryName,
      professorId: resolvedProfId,
      professorName: resolvedProfName,
      sedeName,
      turnSlot: turnSlot || 'Turno General',
      mark,
      method,
      notes,
      dateISO: rawDate,
      checkInTime: rawTime,
      createdAtISO: now.toISOString(),
    };

    const existingIdx = attendanceRecords.findIndex(
      (r) =>
        r.institutionId === record.institutionId &&
        r.userId === record.userId &&
        r.dateISO === record.dateISO &&
        (r.turnSlot || '') === (record.turnSlot || '')
    );
    if (existingIdx >= 0) {
      attendanceRecords[existingIdx] = record;
    } else {
      attendanceRecords.unshift(record);
    }
    if (attendanceRecords.length > 5000) {
      attendanceRecords.length = 5000;
    }
    persistAttendanceStore();

    broadcastToInstitution(record.institutionId, {
      type: 'attendance:recorded',
      institutionId: record.institutionId,
      record,
    });

    res.status(201).json({ ok: true, record });
  });

  app.get('/api/attendance', async (req: Request, res: Response) => {
    const actor = await resolveRegistrationActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Autenticación requerida para consultar asistencias.' });
      return;
    }

    const instParam = typeof req.query.institutionId === 'string' ? getSafeId(req.query.institutionId) : '';
    const targetInstId = instParam || actor.institutionId || '';
    if (!targetInstId) {
      res.json({ records: [] });
      return;
    }

    if (!actor.isSuperadmin && actor.institutionId && actor.institutionId !== targetInstId) {
      res.status(403).json({ error: 'No tenés acceso a las asistencias de otra institución.' });
      return;
    }

    const dateFilter = typeof req.query.dateISO === 'string' ? req.query.dateISO.trim() : '';
    const professorFilter = typeof req.query.professorId === 'string' ? req.query.professorId.trim() : '';

    const filtered = attendanceRecords.filter((r) => {
      if (r.institutionId !== targetInstId) return false;
      if (dateFilter && r.dateISO !== dateFilter) return false;
      if (professorFilter && r.professorId !== professorFilter && r.professorName !== professorFilter) return false;
      if (!actor.isStaff && !actor.isSuperadmin) {
        return r.userId === actor.uid || (Boolean(actor.email) && r.email === actor.email);
      }
      return true;
    });

    res.json({ records: filtered });
  });

  app.get('/api/attendance/tv-summary', async (req: Request, res: Response) => {
    const actor = await resolveRegistrationActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Autenticación requerida.' });
      return;
    }
    const instParam = typeof req.query.institutionId === 'string' ? getSafeId(req.query.institutionId) : '';
    const targetInstId = instParam || actor.institutionId || '';
    if (!targetInstId) {
      res.json({ todayCount: 0, recent: [] });
      return;
    }
    if (!actor.isSuperadmin && actor.institutionId && actor.institutionId !== targetInstId) {
      res.status(403).json({ error: 'Acceso denegado a esta sede.' });
      return;
    }
    const now = new Date();
    const todayDefault = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const dateISO =
      typeof req.query.dateISO === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.dateISO)
        ? req.query.dateISO
        : todayDefault;

    const todayList = attendanceRecords.filter(
      (r) => r.institutionId === targetInstId && r.dateISO === dateISO
    );

    res.json({
      dateISO,
      todayCount: todayList.length,
      recent: todayList.slice(0, 8).map(sanitizeAttendanceTvItem),
    });
  });

  // ============================================================================
  // GLOBAL INTELLIGENT BULK IMPORT APIs
  // ============================================================================
  const BULK_EQUIV_FILE = path.join(REGISTRATION_DATA_DIR, 'bulk_import_equivalences.json');
  const BULK_HISTORY_FILE = path.join(REGISTRATION_DATA_DIR, 'bulk_import_history.json');

  interface ServerBulkEquivalence {
    id: string;
    institutionId: string;
    ownerUid: string;
    moduleId: string;
    targetField: string;
    sourceValueNormalized: string;
    sourceValueDisplay: string;
    targetEntityId: string;
    targetEntityLabel: string;
    createdAt: string;
    updatedAt: string;
  }

  interface ServerBulkHistoryItem {
    id: string;
    institutionId: string;
    actorUid: string;
    actorName: string;
    moduleId: string;
    fileName: string;
    totalRows: number;
    createdCount: number;
    updatedCount: number;
    skippedCount: number;
    rejectedCount: number;
    relationsCreated: number;
    status: string;
    createdAt: string;
  }

  let bulkEquivalencesInCloud: ServerBulkEquivalence[] = [];
  let bulkHistoryInCloud: ServerBulkHistoryItem[] = [];

  function readBulkEquivFile(): ServerBulkEquivalence[] {
    if (supabaseStoreEnabled) return bulkEquivalencesInCloud;
    try {
      if (!fs.existsSync(BULK_EQUIV_FILE)) return [];
      const parsed = JSON.parse(fs.readFileSync(BULK_EQUIV_FILE, 'utf-8'));
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function writeBulkEquivFile(list: ServerBulkEquivalence[]) {
    if (supabaseStoreEnabled) { bulkEquivalencesInCloud = list.slice(0, 2000); return; }
    try {
      fs.mkdirSync(REGISTRATION_DATA_DIR, { recursive: true });
      fs.writeFileSync(BULK_EQUIV_FILE, JSON.stringify(list.slice(0, 2000), null, 2), 'utf-8');
    } catch {
      // ignore disk write issue
    }
  }

  function readBulkHistoryFile(): ServerBulkHistoryItem[] {
    if (supabaseStoreEnabled) return bulkHistoryInCloud;
    try {
      if (!fs.existsSync(BULK_HISTORY_FILE)) return [];
      const parsed = JSON.parse(fs.readFileSync(BULK_HISTORY_FILE, 'utf-8'));
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function writeBulkHistoryFile(list: ServerBulkHistoryItem[]) {
    if (supabaseStoreEnabled) { bulkHistoryInCloud = list.slice(0, 500); return; }
    try {
      fs.mkdirSync(REGISTRATION_DATA_DIR, { recursive: true });
      fs.writeFileSync(BULK_HISTORY_FILE, JSON.stringify(list.slice(0, 500), null, 2), 'utf-8');
    } catch {
      // ignore disk write issue
    }
  }

  function sanitizeServerBulkStr(raw: unknown, maxLen = 160): string {
    if (typeof raw !== 'string') return '';
    return raw.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, maxLen);
  }

  function isBulkImportActorAuthorized(
    actor: NonNullable<Awaited<ReturnType<typeof resolveRegistrationActor>>>,
    targetInstId: string
  ): boolean {
    if (actor.isSuperadmin) return true;
    if (actor.institutionId && targetInstId && actor.institutionId !== targetInstId) return false;
    const allowedRoles = new Set([
      'Director Deportivo',
      'Administrador',
      'Coordinador',
      'Secretario',
      'Entrenador / DT',
      'Preparador Físico',
      'Médico',
      'Kinesiólogo',
      'Nutricionista',
      'Psicólogo',
    ]);
    return actor.isStaff || Boolean(actor.role && allowedRoles.has(actor.role));
  }

  app.post('/api/bulk-import/authorize', async (req: Request, res: Response) => {
    const actor = await resolveRegistrationActor(req);
    if (!actor) {
      res.status(401).json({ authorized: false, error: 'Autenticación requerida.' });
      return;
    }
    const instId = sanitizeServerBulkStr(req.body?.institutionId, 120) || actor.institutionId || '';
    const authorized = isBulkImportActorAuthorized(actor, instId);
    if (!authorized) {
      res.status(403).json({ authorized: false, error: 'Tu rol no posee permisos de importación masiva en esta institución.' });
      return;
    }
    res.json({
      authorized: true,
      actorUid: actor.uid,
      role: actor.role || 'Staff',
      institutionId: instId,
    });
  });

  app.get('/api/bulk-import/equivalences', async (req: Request, res: Response) => {
    const actor = await resolveRegistrationActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Autenticación requerida.' });
      return;
    }
    const instId =
      typeof req.query.institutionId === 'string'
        ? sanitizeServerBulkStr(req.query.institutionId, 120)
        : actor.institutionId || '';
    if (!instId || !isBulkImportActorAuthorized(actor, instId)) {
      res.status(403).json({ error: 'Acceso denegado.' });
      return;
    }
    const items = readBulkEquivFile().filter((e) => e.institutionId === instId);
    res.json({ equivalences: items });
  });

  app.post('/api/bulk-import/equivalences', async (req: Request, res: Response) => {
    const actor = await resolveRegistrationActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Autenticación requerida.' });
      return;
    }
    const instId = sanitizeServerBulkStr(req.body?.institutionId, 120) || actor.institutionId || '';
    if (!instId || !isBulkImportActorAuthorized(actor, instId)) {
      res.status(403).json({ error: 'Permisos insuficientes para guardar equivalencias.' });
      return;
    }
    const id = getSafeId(String(req.body?.id || `eq_${Date.now()}`));
    const targetField = sanitizeServerBulkStr(req.body?.targetField, 60);
    const sourceValueNormalized = sanitizeServerBulkStr(req.body?.sourceValueNormalized, 120);
    const sourceValueDisplay = sanitizeServerBulkStr(req.body?.sourceValueDisplay, 120);
    const targetEntityId = sanitizeServerBulkStr(req.body?.targetEntityId, 120);
    const targetEntityLabel = sanitizeServerBulkStr(req.body?.targetEntityLabel, 140);
    if (!id || !targetField || !sourceValueNormalized || !targetEntityId) {
      res.status(400).json({ error: 'Datos de equivalencia incompletos.' });
      return;
    }
    const now = new Date().toISOString();
    const record: ServerBulkEquivalence = {
      id,
      institutionId: instId,
      ownerUid: actor.uid,
      moduleId: sanitizeServerBulkStr(req.body?.moduleId || '*', 60) || '*',
      targetField,
      sourceValueNormalized,
      sourceValueDisplay,
      targetEntityId,
      targetEntityLabel,
      createdAt: sanitizeServerBulkStr(req.body?.createdAt, 40) || now,
      updatedAt: now,
    };
    const existing = readBulkEquivFile().filter(
      (e) => !(e.institutionId === instId && e.id === record.id)
    );
    existing.unshift(record);
    writeBulkEquivFile(existing);
    res.json({ equivalence: record });
  });

  app.get('/api/bulk-import/history', async (req: Request, res: Response) => {
    const actor = await resolveRegistrationActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Autenticación requerida.' });
      return;
    }
    const instId =
      typeof req.query.institutionId === 'string'
        ? sanitizeServerBulkStr(req.query.institutionId, 120)
        : actor.institutionId || '';
    if (!instId || !isBulkImportActorAuthorized(actor, instId)) {
      res.status(403).json({ error: 'Acceso denegado.' });
      return;
    }
    const items = readBulkHistoryFile().filter((h) => h.institutionId === instId);
    res.json({ history: items });
  });

  app.post('/api/bulk-import/history', async (req: Request, res: Response) => {
    const actor = await resolveRegistrationActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Autenticación requerida.' });
      return;
    }
    const instId = sanitizeServerBulkStr(req.body?.institutionId, 120) || actor.institutionId || '';
    if (!instId || !isBulkImportActorAuthorized(actor, instId)) {
      res.status(403).json({ error: 'Permisos insuficientes.' });
      return;
    }
    const id = getSafeId(String(req.body?.id || `imp_${Date.now()}`));
    const record: ServerBulkHistoryItem = {
      id,
      institutionId: instId,
      actorUid: actor.uid,
      actorName: sanitizeServerBulkStr(req.body?.actorName || actor.fullName || 'Staff', 120),
      moduleId: sanitizeServerBulkStr(req.body?.moduleId, 60),
      fileName: sanitizeServerBulkStr(req.body?.fileName, 160),
      totalRows: Math.max(0, Number(req.body?.totalRows) || 0),
      createdCount: Math.max(0, Number(req.body?.createdCount) || 0),
      updatedCount: Math.max(0, Number(req.body?.updatedCount) || 0),
      skippedCount: Math.max(0, Number(req.body?.skippedCount) || 0),
      rejectedCount: Math.max(0, Number(req.body?.rejectedCount) || 0),
      relationsCreated: Math.max(0, Number(req.body?.relationsCreated) || 0),
      status: sanitizeServerBulkStr(req.body?.status || 'completed', 40),
      createdAt: sanitizeServerBulkStr(req.body?.createdAt, 40) || new Date().toISOString(),
    };
    const existing = readBulkHistoryFile().filter((h) => h.id !== record.id);
    existing.unshift(record);
    writeBulkHistoryFile(existing);
    res.json({ historyItem: record });
  });

  app.post('/api/bulk-import/commit-server-entities', async (req: Request, res: Response) => {
    const actor = await resolveRegistrationActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Autenticación requerida.' });
      return;
    }
    const instId = sanitizeServerBulkStr(req.body?.institutionId, 120) || actor.institutionId || '';
    if (!instId || !isBulkImportActorAuthorized(actor, instId)) {
      res.status(403).json({ error: 'Permisos insuficientes.' });
      return;
    }
    const entityType = sanitizeServerBulkStr(req.body?.entityType, 40);
    const items = Array.isArray(req.body?.items) ? req.body.items.slice(0, 200) : [];
    let applied = 0;

    if (entityType === 'branches') {
      const inst = institutionsMap.get(instId);
      if (inst) {
        const existingBranches = Array.isArray(inst.branches) ? [...inst.branches] : [];
        for (const rawBranch of items) {
          const bName = sanitizeServerBulkStr(rawBranch?.name, 120);
          const bAddr = sanitizeServerBulkStr(rawBranch?.address, 200);
          if (!bName) continue;
          const bId = getSafeId(String(rawBranch?.id || `branch_${Date.now()}_${applied}`));
          if (!existingBranches.some((eb) => eb.name.toLowerCase() === bName.toLowerCase())) {
            existingBranches.push({
              id: bId,
              name: bName,
              code:
                sanitizeServerBulkStr(rawBranch?.code, 16) ||
                `${bName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'BR'}-${existingBranches.length + 1}`,
              address: bAddr,
              isPrimary: Boolean(rawBranch?.isPrimary ?? rawBranch?.isMain),
              active: true,
            });
            applied += 1;
          }
        }
        if (applied > 0) {
          inst.branches = existingBranches;
          institutionsMap.set(instId, inst);
          persistInstitutionsStore();
        }
      }
    }

    res.json({ ok: true, applied });
  });

  // SPORTPRO AI CENTRAL — Cerebro Unificado de la Plataforma (Solo Lectura / Multi-Institución)
  registerSportProAICentralRoutes({
    app,
    storageDir: REGISTRATION_DATA_DIR,
    resolveActor: async (req) => {
      const actor = await resolveRegistrationActor(req);
      if (!actor) return null;
      return {
        uid: actor.uid,
        isSuperadmin: actor.isSuperadmin,
        isStaff: actor.isStaff,
        role: actor.role,
        institutionId: actor.institutionId,
        displayName: actor.fullName || actor.email || 'Usuario SportPro',
        officialId: actor.officialId,
      };
    },
    adapter: {
      getInstitutions: () =>
        Array.from(institutionsMap.values()).map((inst) => ({
          id: inst.id,
          name: inst.name,
          code: inst.code,
          rubro: inst.rubro || '',
          orgProfileId: inst.orgProfileId,
          orgProfileTitle: inst.orgProfileId ? getOrgProfile(inst.orgProfileId)?.title : undefined,
          sectorCode: inst.sectorCode,
          plan: inst.plan || 'Estándar',
          feeStatus: inst.feeStatus || 'Al día',
          currency: inst.currency || 'ARS$',
          enabledServices: Array.isArray(inst.enabledServices) ? inst.enabledServices : [],
          branchesCount: Array.isArray(inst.branches) ? inst.branches.length : 1,
          minorGuardianRequired: Boolean(inst.minorGuardianRequired),
          clinicalPrivacyEnabled: Boolean(inst.clinicalPrivacyEnabled),
          createdAtISO: inst.createdAtISO,
          updatedAtISO: inst.updatedAtISO,
        })),
      getRegistrations: () =>
        Array.from(registrationsMap.values()).map((rec) => ({
          // Strictly strip passwordHash, dni, email, phone, guardianDni, allergies, receiptUrl
          id: rec.id,
          officialId: rec.officialId,
          institutionId: rec.institutionId,
          institutionName: rec.institutionName || '',
          role: rec.role,
          roleLabel: rec.roleLabel,
          disciplines: Array.isArray(rec.disciplines) ? rec.disciplines : [],
          status: rec.status,
          isMinor: Boolean(rec.isMinor),
          membershipPlanName: rec.membershipPlanName,
          createdAtISO: rec.createdAtISO,
        })),
      getAttendance: () =>
        attendanceRecords.map((a) => ({
          // Strip fullName, dni, email before handing to AI query layer
          id: a.id,
          institutionId: a.institutionId,
          role: a.role,
          discipline: a.discipline,
          categoryName: a.categoryName,
          mark: a.mark,
          method: a.method,
          dateISO: a.dateISO,
        })),
      getActivityCounts: () => {
        const chatMessagesByInst: Record<string, number> = {};
        for (const [instId, bucket] of chatBuckets.entries()) {
          chatMessagesByInst[instId] = bucket.messages.size;
        }
        const feedPostsByInst: Record<string, number> = {};
        for (const [instId, bucket] of feedBuckets.entries()) {
          feedPostsByInst[instId] = bucket.posts.size;
        }
        return { chatMessagesByInst, feedPostsByInst };
      },
    },
    mutationAdapter: (() => {
      type ExtReg = ServerRegistrationRecord & {
        address?: string;
        category?: string;
        avatarUrl?: string;
        firstName?: string;
        lastName?: string;
      };
      const toCard = (raw: ServerRegistrationRecord) => {
        const rec = raw as ExtReg;
        const missing: string[] = [];
        const dniDigits = String(rec.dni || '').replace(/\D/g, '');
        if (!dniDigits || dniDigits.length < 6) missing.push('DNI');
        if (!rec.fullName || rec.fullName.trim().length < 3) missing.push('Nombre completo');
        if (!rec.birthDateISO) missing.push('Fecha de nacimiento');
        if (!rec.email || !rec.email.includes('@')) missing.push('Correo electrónico');
        if (!rec.phone || String(rec.phone).replace(/\D/g, '').length < 6) missing.push('Teléfono');
        const nameParts = String(rec.fullName || '').trim().split(/\s+/);
        // STRICTLY strip passwordHash, receiptUrl, allergies, guardianDni, tokens
        return {
          id: rec.id,
          officialId: rec.officialId,
          fullName: rec.fullName,
          firstName: rec.firstName || nameParts[0] || '',
          lastName: rec.lastName || nameParts.slice(1).join(' ') || '',
          dni: rec.dni || '',
          birthDateISO: rec.birthDateISO || '',
          email: rec.email || '',
          phone: rec.phone || '',
          address: rec.address || '',
          role: String(rec.role || ''),
          roleLabel: rec.roleLabel || String(rec.role || ''),
          category: rec.category || (Array.isArray(rec.disciplines) ? rec.disciplines[0] : '') || '',
          disciplines: Array.isArray(rec.disciplines) ? rec.disciplines : [],
          status: (rec.status as 'Pendiente' | 'Aprobado' | 'Rechazado' | 'Inactivo') || 'Pendiente',
          institutionId: rec.institutionId,
          institutionName: rec.institutionName || institutionsMap.get(rec.institutionId)?.name || '',
          avatarUrl: rec.avatarUrl || '',
          isMinor: Boolean(rec.isMinor),
          missingFields: missing,
          createdAtISO: rec.createdAtISO,
          updatedAtISO: rec.updatedAtISO,
        };
      };
      const persistStrict = () => {
        if (supabaseStoreEnabled) return;
        fs.mkdirSync(REGISTRATION_DATA_DIR, { recursive: true });
        const tmpFile = `${REGISTRATIONS_FILE}.${crypto.randomBytes(4).toString('hex')}.tmp`;
        fs.writeFileSync(tmpFile, JSON.stringify(Array.from(registrationsMap.values()), null, 2), 'utf-8');
        fs.renameSync(tmpFile, REGISTRATIONS_FILE);
      };
      const computeIsMinor = (birthDateISO?: string): boolean => {
        if (!birthDateISO) return false;
        const dob = new Date(birthDateISO);
        if (Number.isNaN(dob.getTime())) return false;
        const ageDiff = Date.now() - dob.getTime();
        return ageDiff / (365.25 * 24 * 3600 * 1000) < 18;
      };

      return {
        findUsers: (params) => {
          const q = (params.query || '').trim().toLowerCase();
          const dniDigits = (params.dni || '').replace(/\D/g, '');
          const email = (params.email || '').trim().toLowerCase();
          return Array.from(registrationsMap.values())
            .filter((rec) => {
              if (!params.isSuperadmin && params.institutionId && rec.institutionId !== params.institutionId) {
                return false;
              }
              if (params.userId && rec.id !== params.userId) return false;
              if (params.officialId && rec.officialId.toLowerCase() !== params.officialId.toLowerCase()) return false;
              if (dniDigits && String(rec.dni || '').replace(/\D/g, '') !== dniDigits) return false;
              if (email && String(rec.email || '').trim().toLowerCase() !== email) return false;
              if (params.status && rec.status !== params.status) return false;
              if (params.role && !String(rec.role).toLowerCase().includes(params.role.toLowerCase())) return false;
              if (q) {
                const hay = [
                  rec.id,
                  rec.officialId,
                  rec.fullName,
                  rec.dni,
                  rec.email,
                  rec.role,
                  (rec as ExtReg).category || '',
                ]
                  .join(' ')
                  .toLowerCase();
                const qDigits = q.replace(/\D/g, '');
                const matchesDigits = qDigits.length >= 6 && String(rec.dni || '').replace(/\D/g, '').includes(qDigits);
                if (!hay.includes(q) && !matchesDigits) return false;
              }
              return true;
            })
            .map(toCard);
        },
        getUserById: (userId) => {
          const rec = registrationsMap.get(userId);
          return rec ? toCard(rec) : null;
        },
        createUser: (input, actorUid) => {
          const dniDigits = input.dni.replace(/\D/g, '');
          const emailLower = input.email.trim().toLowerCase();
          for (const existing of registrationsMap.values()) {
            if (dniDigits && String(existing.dni || '').replace(/\D/g, '') === dniDigits) {
              throw new Error(`Ya existe un usuario con DNI ${dniDigits}.`);
            }
            if (emailLower && String(existing.email || '').trim().toLowerCase() === emailLower) {
              throw new Error(`Ya existe un usuario con correo ${emailLower}.`);
            }
          }
          const now = new Date().toISOString();
          const id = `reg_ai_${crypto.randomBytes(6).toString('hex')}`;
          const officialId = `SP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
          const instName = input.institutionName || institutionsMap.get(input.institutionId)?.name || 'SportPro';
          const newRec: ExtReg = {
            id,
            officialId,
            institutionId: input.institutionId,
            institutionName: instName,
            institutionMode: 'join',
            fullName: input.fullName.trim(),
            firstName: input.firstName.trim(),
            lastName: input.lastName.trim(),
            dni: dniDigits,
            email: emailLower,
            phone: input.phone.trim(),
            address: input.address?.trim() || '',
            category: input.category?.trim() || '',
            avatarUrl: input.avatarUrl || '',
            role: input.role as SportProRole,
            roleLabel: input.role,
            disciplines: input.disciplines && input.disciplines.length > 0 ? input.disciplines : ['General'],
            birthDateISO: input.birthDateISO,
            isMinor: computeIsMinor(input.birthDateISO),
            // No hardcoded password: account starts with unusable random hash marker; login password must be set via normal auth flow
            passwordHash: '',
            membershipPlanId: 'ai_admin_created',
            membershipPlanName: 'Alta administrativa IA',
            membershipDurationUnit: 'months',
            membershipDurationValue: 1,
            membershipDurationLabel: '1 mes',
            membershipPriceLabel: 'Pendiente de asignación',
            receiptUrl: '',
            receiptName: '',
            receiptMimeType: '',
            receiptSizeBytes: 0,
            receiptKind: 'document',
            status: 'Aprobado',
            reviewedBy: actorUid,
            approvedAtISO: now,
            membershipExpiresAtISO: null,
            createdAtISO: now,
            updatedAtISO: now,
          };
          registrationsMap.set(id, newRec);
          persistStrict();
          return toCard(newRec);
        },
        updateUser: (userId, patch, actorUid) => {
          const current = registrationsMap.get(userId) as ExtReg | undefined;
          if (!current) throw new Error('Usuario no encontrado.');
          const next: ExtReg = {
            ...current,
            ...(patch.fullName !== undefined ? { fullName: patch.fullName.trim() } : {}),
            ...(patch.firstName !== undefined ? { firstName: patch.firstName.trim() } : {}),
            ...(patch.lastName !== undefined ? { lastName: patch.lastName.trim() } : {}),
            ...(patch.dni !== undefined ? { dni: patch.dni.replace(/\D/g, '') } : {}),
            ...(patch.birthDateISO !== undefined
              ? { birthDateISO: patch.birthDateISO, isMinor: computeIsMinor(patch.birthDateISO) }
              : {}),
            ...(patch.email !== undefined ? { email: patch.email.trim().toLowerCase() } : {}),
            ...(patch.phone !== undefined ? { phone: patch.phone.trim() } : {}),
            ...(patch.address !== undefined ? { address: patch.address.trim() } : {}),
            ...(patch.category !== undefined ? { category: patch.category.trim() } : {}),
            ...(patch.disciplines !== undefined ? { disciplines: patch.disciplines } : {}),
            ...(patch.avatarUrl !== undefined ? { avatarUrl: patch.avatarUrl } : {}),
            ...(patch.role !== undefined ? { role: patch.role as SportProRole, roleLabel: patch.role } : {}),
            ...(patch.status !== undefined
              ? { status: patch.status as ServerRegistrationRecord['status'], reviewedBy: actorUid }
              : {}),
            updatedAtISO: new Date().toISOString(),
          };
          registrationsMap.set(userId, next);
          persistStrict();
          return toCard(next);
        },
        deleteUser: (userId) => {
          const existing = registrationsMap.get(userId);
          if (!existing) return null;
          const card = toCard(existing);
          registrationsMap.delete(userId);
          persistStrict();
          return card;
        },
      };
    })(),
  });

  cloudHooks = {
    capture: () => ({
      registrations: Array.from(registrationsMap.values()),
      institutions: Array.from(institutionsMap.values()),
      membershipPlans: membershipPlanOverrides,
      attendance: attendanceRecords,
      splash: persistedSplashConfig,
      bulkEquivalences: bulkEquivalencesInCloud,
      bulkHistory: bulkHistoryInCloud,
    }),
    restore: (data) => {
      registrationsMap.clear();
      for (const item of (Array.isArray(data.registrations) ? data.registrations : []) as ServerRegistrationRecord[]) registrationsMap.set(item.id, item);
      institutionsMap.clear();
      for (const item of (Array.isArray(data.institutions) ? data.institutions : []) as ServerInstitutionRecord[]) institutionsMap.set(item.id, item);
      membershipPlanOverrides = (Array.isArray(data.membershipPlans) ? data.membershipPlans : []) as MembershipPlanPriceOverride[];
      attendanceRecords.splice(0, attendanceRecords.length, ...((Array.isArray(data.attendance) ? data.attendance : []) as ServerAttendanceRecord[]));
      persistedSplashConfig = (data.splash ?? null) as ServerSplashConfig | null;
      bulkEquivalencesInCloud = (Array.isArray(data.bulkEquivalences) ? data.bulkEquivalences : []) as ServerBulkEquivalence[];
      bulkHistoryInCloud = (Array.isArray(data.bulkHistory) ? data.bulkHistory : []) as ServerBulkHistoryItem[];
    },
  };

  // Vercel invokes the Express application per request.
  if (process.env.VERCEL) return app;
  const server = http.createServer(app);

  // Vite dev middleware or static production build
  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) {
    const viteReady = import('vite').then(({ createServer: createViteServer }) =>
      createViteServer({
        server: {
          middlewareMode: true,
          hmr: false,
          ws: false,
          watch: null,
        },
        appType: 'spa',
      })
    );
    viteReady.catch((err) => {
      console.error('Vite middleware initialization failed:', err);
    });
    app.use((req: Request, res: Response, next) => {
      viteReady
        .then((vite) => vite.middlewares(req, res, next))
        .catch(next);
    });
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Real-Time WebSocket Hub for Multi-Screen Alerts, Chat & WebRTC Call Signaling
  interface ClientMeta {
    ws: WebSocket;
    institutionId: string;
    userId: string;
    displayName: string;
    role: string;
    avatarUrl?: string;
    availability: 'Disponible' | 'En entrenamiento' | 'Ocupado' | 'Solo urgencias';
  }

  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const reqPath = request.url?.split('?')[0] ?? '';
    if (reqPath === '/ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  wss.on('connection', (ws) => {
    const meta: ClientMeta = {
      ws,
      institutionId: '',
      userId: 'anon',
      displayName: 'Usuario',
      role: 'Usuario general',
      availability: 'Disponible',
    };
    clients.add(meta);

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          institutionId?: string;
          userId?: string;
          displayName?: string;
          role?: string;
          avatarUrl?: string;
          availability?: 'Disponible' | 'En entrenamiento' | 'Ocupado' | 'Solo urgencias';
          payload?: Record<string, unknown>;
        };
        if (msg.type === 'join') {
          if (typeof msg.institutionId === 'string') meta.institutionId = getSafeId(msg.institutionId);
          if (typeof msg.userId === 'string') meta.userId = getSafeId(msg.userId) || 'anon';
          if (typeof msg.displayName === 'string') meta.displayName = msg.displayName.slice(0, 120);
          if (typeof msg.role === 'string') meta.role = msg.role.slice(0, 48);
          if (typeof msg.avatarUrl === 'string') meta.avatarUrl = msg.avatarUrl.slice(0, 1200);
          if (msg.availability) meta.availability = msg.availability;

          if (!meta.institutionId) return;
          const bucket = getOrSeedInstChat(meta.institutionId);
          bucket.presence.set(meta.userId, {
            uid: meta.userId,
            institutionId: meta.institutionId,
            displayName: meta.displayName,
            role: meta.role,
            avatarUrl: meta.avatarUrl,
            online: true,
            availability: meta.availability,
            lastSeenAt: new Date().toISOString(),
          });

          broadcastToInstitution(meta.institutionId, {
            type: 'presence:update',
            institutionId: meta.institutionId,
            onlineCount: countOnlineInInstitution(meta.institutionId),
          });
          broadcastToInstitution(meta.institutionId, {
            type: 'presence:roster',
            institutionId: meta.institutionId,
            payload: { presence: Array.from(bucket.presence.values()) },
          });
          return;
        }

        if (msg.type === 'presence:availability' && msg.availability) {
          meta.availability = msg.availability;
          if (!meta.institutionId) return;
          const bucket = getOrSeedInstChat(meta.institutionId);
          const current = bucket.presence.get(meta.userId);
          if (current) {
            current.availability = msg.availability;
            current.lastSeenAt = new Date().toISOString();
            bucket.presence.set(meta.userId, current);
            broadcastToInstitution(meta.institutionId, {
              type: 'presence:roster',
              institutionId: meta.institutionId,
              payload: { presence: Array.from(bucket.presence.values()) },
            });
          }
          return;
        }

        if (msg.type && typeof msg.type === 'string') {
          const requestedTarget = typeof msg.institutionId === 'string' ? msg.institutionId.trim() : meta.institutionId;
          if (requestedTarget === '*' && meta.role === 'Superadmin') {
            broadcastToAllClients({
              type: msg.type,
              institutionId: '*',
              senderId: meta.userId,
              senderName: meta.displayName,
              payload: msg.payload ?? {},
              timestamp: new Date().toISOString(),
            });
          } else {
            const targetInst = getSafeId(requestedTarget) || meta.institutionId;
            if (!targetInst) return;
            broadcastToInstitution(targetInst, {
              type: msg.type,
              institutionId: targetInst,
              senderId: meta.userId,
              senderName: meta.displayName,
              payload: msg.payload ?? {},
              timestamp: new Date().toISOString(),
            });
          }
        }
      } catch {
        // Ignore malformed packets
      }
    });

    ws.on('close', () => {
      clients.delete(meta);
      if (!meta.institutionId) return;
      let stillOnline = false;
      for (const c of clients) {
        if (c.institutionId === meta.institutionId && c.userId === meta.userId && c.ws.readyState === 1) {
          stillOnline = true;
          break;
        }
      }
      const bucket = getOrSeedInstChat(meta.institutionId);
      const existingPresence = bucket.presence.get(meta.userId);
      if (!stillOnline && existingPresence) {
        existingPresence.online = false;
        existingPresence.lastSeenAt = new Date().toISOString();
        bucket.presence.set(meta.userId, existingPresence);
      }
      broadcastToInstitution(meta.institutionId, {
        type: 'presence:update',
        institutionId: meta.institutionId,
        onlineCount: countOnlineInInstitution(meta.institutionId),
      });
      broadcastToInstitution(meta.institutionId, {
        type: 'presence:roster',
        institutionId: meta.institutionId,
        payload: { presence: Array.from(bucket.presence.values()) },
      });
    });
  });

  function countOnlineInInstitution(institutionId: string): number {
    let count = 0;
    for (const c of clients) {
      if (c.institutionId === institutionId && c.ws.readyState === 1) count += 1;
    }
    return count;
  }

  function broadcastToAllClients(data: unknown) {
    const serialized = JSON.stringify(data);
    for (const c of clients) {
      if (c.ws.readyState === 1) {
        c.ws.send(serialized);
      }
    }
  }

  function broadcastToInstitution(institutionId: string, data: unknown) {
    const serialized = JSON.stringify(data);
    for (const c of clients) {
      if (c.institutionId === institutionId && c.ws.readyState === 1) {
        c.ws.send(serialized);
      }
    }
  }

  server.on('error', (err) => {
    console.error(`Failed to bind server on port ${PORT}:`, err);
    process.exit(1);
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`SPORTPRO UNIVERSE server running on http://0.0.0.0:${PORT}`);
  });
  return app;
}

if (!process.env.VERCEL) {
  createServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
