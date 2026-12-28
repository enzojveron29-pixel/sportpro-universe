import { Institution, SportProRole } from '../../../types/sportpro';

export interface SectorTemplate {
  id: string;
  name: string;
  gestionesCount: number;
  active: boolean;
  description: string;
}

export interface PlatformUserRow {
  uid: string;
  officialId: string;
  name: string;
  email: string;
  role: SportProRole;
  instId: string;
  disciplines?: string[];
  assignedProfessorName?: string;
  memberships?: Array<{
    institutionId: string;
    role: SportProRole;
    ax02RoleCode?: string;
    professionalLicense?: string;
    expiresAtISO?: string;
    sedeName?: string;
  }>;
  status: 'Activo' | 'Suspendido';
}

export interface PlanConfigItem {
  plan: Institution['plan'];
  audience: string;
  priceArs: number;
  maxSeats: number;
  autoRenew: boolean;
}

export interface PlatformRulesState {
  maintenanceMode: boolean;
  requireDniOnJoin: boolean;
  defaultAiQuota: number;
  retentionDays: number;
}
