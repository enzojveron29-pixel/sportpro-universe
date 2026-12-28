import type {
  AdminModuleKey,
  AdminRecordKind,
  AdvancedToolKey,
  DigitalTwinBranchNode,
  InstitutionalAdminBundle,
  InstitutionalDecisionItem,
  InstitutionalIdentityConfig,
  OrgTreeNode,
  SemaforoDimension,
} from '../../../types/institutionalAdmin';
import type { FinanzasStoreState } from '../../../lib/finanzasUtils';
import type { HRStoreState } from '../../../lib/hrUtils';
import type { InstalacionesStoreState } from '../../../lib/instalacionesUtils';
import type { useCentralPersonasRegistry } from '../../../lib/personasFirestore';
import type { useUnifiedCategoryRegistry } from '../../../lib/unifiedCategorySync';

export type AdminSaveRecordFn = <T extends { id: string }>(
  kind: AdminRecordKind,
  title: string,
  status: string,
  item: T,
  updater: (prev: InstitutionalAdminBundle) => InstitutionalAdminBundle
) => Promise<void>;

export type AdminRemoveRecordFn = (
  recordId: string,
  updater: (prev: InstitutionalAdminBundle) => InstitutionalAdminBundle
) => Promise<void>;

export interface AdminSharedProps {
  isDark: boolean;
  selectedSede: string;
  setSelectedSede: (sede: string) => void;
  bundle: InstitutionalAdminBundle;
  identity: InstitutionalIdentityConfig;
  saveRecord: AdminSaveRecordFn;
  removeRecord: AdminRemoveRecordFn;
  replaceEntireBundle: (next: InstitutionalAdminBundle) => void;
  finanzas: FinanzasStoreState;
  updateFinanzas: (updater: (prev: FinanzasStoreState) => FinanzasStoreState) => void;
  hr: HRStoreState;
  updateHR: (updater: (prev: HRStoreState) => HRStoreState) => void;
  instalaciones: InstalacionesStoreState;
  updateInstalaciones: (
    updater: (prev: InstalacionesStoreState) => InstalacionesStoreState
  ) => void;
  registry: ReturnType<typeof useCentralPersonasRegistry>;
  categoryRegistry: ReturnType<typeof useUnifiedCategoryRegistry>;
  semaforo: SemaforoDimension[];
  decisions: InstitutionalDecisionItem[];
  digitalTwin: DigitalTwinBranchNode[];
  orgTree: OrgTreeNode;
  averageAttendancePct: number;
  onSelectModule: (key: AdminModuleKey) => void;
  onSelectTool: (key: AdvancedToolKey) => void;
  onSelectDashboard: () => void;
  cardCls: string;
  subCardCls: string;
  inputCls: string;
  btnPrimaryCls: string;
  btnSecondaryCls: string;
  textPrimary: string;
  textMuted: string;
}

export function getSemaforoColor(status: 'verde' | 'amarillo' | 'rojo'): string {
  if (status === 'verde') return '#10B981';
  if (status === 'amarillo') return '#F59E0B';
  return '#EF4444';
}
