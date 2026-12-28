import { setCloudLocalItem } from './cloudLocalWrite';
import { useCallback, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { CentralPersonRecord, isStaffRosterRole } from './personasFirestore';
import { SportProRole, UserProfile } from '../types/sportpro';
import {
  ConvocatoriaMemberRsvp,
  ConvocatoriaRecord,
  ConvocatoriaRsvpStatus,
  DEFAULT_WHATSAPP_CHECKLIST,
  DEFAULT_WHATSAPP_GREETING,
  DEFAULT_WHATSAPP_IMPORTANT,
} from './convocatoriasPure';

export const CONVOCATORIAS_UPDATED_EVENT = 'sportpro-convocatorias-updated';

export function getConvocatoriasStorageKey(institutionId: string): string {
  return `sportpro_convocatorias_v2_${institutionId}`;
}

function readLocalConvocatorias(
  institutionId: string,
  _institutionName: string,
  _persons: CentralPersonRecord[]
): ConvocatoriaRecord[] {
  try {
    const raw = localStorage.getItem(getConvocatoriasStorageKey(institutionId));
    if (raw) {
      const parsed = JSON.parse(raw) as ConvocatoriaRecord[];
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Fallback limpio sin datos ficticios
  }
  return [];
}

function writeLocalConvocatorias(institutionId: string, list: ConvocatoriaRecord[]): void {
  try {
    setCloudLocalItem(getConvocatoriasStorageKey(institutionId), JSON.stringify(list));
  } catch {
    // Ignore storage quota
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent(CONVOCATORIAS_UPDATED_EVENT, {
        detail: { institutionId, list },
      })
    );
  }
}

function sanitizeDocId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `conv_${Date.now()}`;
}

function stripUndefinedDeep<T>(val: T): T {
  if (Array.isArray(val)) {
    return val.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    Object.entries(val as Record<string, unknown>).forEach(([k, v]) => {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    });
    return out as T;
  }
  return val;
}

function normalizeRemoteConvocatoria(
  docId: string,
  institutionId: string,
  data: Record<string, unknown>
): ConvocatoriaRecord {
  const nowISO = new Date().toISOString();
  return {
    id: docId,
    institutionId: String(data.institutionId || institutionId),
    ownerUid: String(data.ownerUid || 'system'),
    ownerName: String(data.ownerName || 'Cuerpo Técnico'),
    linkedMatchId: data.linkedMatchId ? String(data.linkedMatchId) : undefined,
    eventType:
      data.eventType === 'Torneo' || data.eventType === 'Entrenamiento especial'
        ? data.eventType
        : 'Partido',
    title: String(data.title || 'Partido — Primera División'),
    category: String(data.category || 'Primera División'),
    discipline: String(data.discipline || 'Fútbol'),
    localTeam: String(data.localTeam || 'Local'),
    visitorTeam: String(data.visitorTeam || 'Visitante'),
    dateISO: String(data.dateISO || nowISO.slice(0, 10)),
    dateLabel: String(data.dateLabel || ''),
    matchTime: String(data.matchTime || '16:00'),
    presentationTime: String(data.presentationTime || '14:30'),
    venue: String(data.venue || 'Estadio principal'),
    attire: String(data.attire || 'Oficial'),
    targetSquadSize:
      typeof data.targetSquadSize === 'number' ? data.targetSquadSize : 18,
    status:
      data.status === 'Cerrada' || data.status === 'Finalizada'
        ? data.status
        : 'Abierta',
    matchResult: String(data.matchResult || ''),
    dtSummaryObservation: String(data.dtSummaryObservation || ''),
    whatsappGreeting: String(data.whatsappGreeting || DEFAULT_WHATSAPP_GREETING),
    whatsappImportantNote: String(
      data.whatsappImportantNote || DEFAULT_WHATSAPP_IMPORTANT
    ),
    whatsappChecklist: Array.isArray(data.whatsappChecklist)
      ? data.whatsappChecklist.map(String)
      : [...DEFAULT_WHATSAPP_CHECKLIST],
    players: Array.isArray(data.players)
      ? (data.players as ConvocatoriaRecord['players'])
      : [],
    memberRsvps:
      data.memberRsvps && typeof data.memberRsvps === 'object'
        ? (data.memberRsvps as Record<string, ConvocatoriaMemberRsvp>)
        : {},
    createdAtISO:
      typeof data.createdAt === 'string'
        ? data.createdAt
        : nowISO,
    updatedAtISO:
      typeof data.updatedAt === 'string'
        ? data.updatedAt
        : nowISO,
  };
}

export function useConvocatoriasRegistry(
  institutionId: string,
  institutionName: string,
  user: UserProfile | null,
  effectiveRole: SportProRole,
  persons: CentralPersonRecord[]
) {
  const [convocatorias, setConvocatorias] = useState<ConvocatoriaRecord[]>(() =>
    readLocalConvocatorias(institutionId, institutionName, persons)
  );
  const [firestoreSynced, setFirestoreSynced] = useState(false);

  // Sync across modules/tabs in same browser & when institution switches
  useEffect(() => {
    setConvocatorias(readLocalConvocatorias(institutionId, institutionName, persons));
    const handler = (ev: Event) => {
      const detail = (
        ev as CustomEvent<{ institutionId?: string; list?: ConvocatoriaRecord[] }>
      ).detail;
      if (!detail?.institutionId || detail.institutionId === institutionId) {
        setConvocatorias(
          detail?.list ?? readLocalConvocatorias(institutionId, institutionName, persons)
        );
      }
    };
    window.addEventListener(CONVOCATORIAS_UPDATED_EVENT, handler);
    return () => window.removeEventListener(CONVOCATORIAS_UPDATED_EVENT, handler);
  }, [institutionId, institutionName]);

  // Firestore real-time subscription when verified Firebase user is signed in
  useEffect(() => {
    const liveUid = auth.currentUser?.uid;
    const isVerified = Boolean(liveUid && auth.currentUser?.emailVerified);
    if (!isVerified || !institutionId) {
      setFirestoreSynced(false);
      return;
    }

    const colPath = `institutions/${institutionId}/convocatorias`;
    const q = query(
      collection(db, 'institutions', institutionId, 'convocatorias'),
      where('institutionId', '==', institutionId),
      limit(80)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        setFirestoreSynced(true);
        const remoteList = snap.docs
          .map((d) =>
            normalizeRemoteConvocatoria(
              d.id,
              institutionId,
              d.data() as Record<string, unknown>
            )
          )
          .sort((a, b) => b.dateISO.localeCompare(a.dateISO));
        setConvocatorias(remoteList);
        writeLocalConvocatorias(institutionId, remoteList);
      },
      (error) => {
        setFirestoreSynced(false);
        // Non-fatal fallback to local cache if user isn't provisioned as a member in Firestore
        console.warn('[convocatoriasFirestore] listener fallback:', error?.message);
      }
    );

    return () => unsub();
  }, [institutionId, user?.uid]);

  const isStaff = isStaffRosterRole(effectiveRole);

  const upsertConvocatoria = useCallback(
    async (record: ConvocatoriaRecord, isNew = false): Promise<ConvocatoriaRecord> => {
      const nowISO = new Date().toISOString();
      const id = sanitizeDocId(record.id);
      const liveUid = auth.currentUser?.uid;
      const isVerified = Boolean(liveUid && auth.currentUser?.emailVerified);
      const nextRecord: ConvocatoriaRecord = {
        ...record,
        id,
        institutionId,
        ownerUid: isNew ? liveUid || record.ownerUid || user?.uid || 'system' : record.ownerUid,
        createdAtISO: record.createdAtISO || nowISO,
        updatedAtISO: nowISO,
      };

      const prevList = readLocalConvocatorias(institutionId, institutionName, persons);
      const exists = prevList.some((c) => c.id === id);
      const updatedList = exists
        ? prevList.map((c) => (c.id === id ? nextRecord : c))
        : [nextRecord, ...prevList];
      setConvocatorias(updatedList);
      writeLocalConvocatorias(institutionId, updatedList);

      if (isVerified && liveUid && isStaff) {
        const docPath = `institutions/${institutionId}/convocatorias/${id}`;
        const docRef = doc(db, 'institutions', institutionId, 'convocatorias', id);
        const payload = stripUndefinedDeep({
          id,
          institutionId,
          ownerUid: nextRecord.ownerUid,
          ownerName: nextRecord.ownerName || user?.displayName || 'Cuerpo Técnico',
          linkedMatchId: nextRecord.linkedMatchId,
          eventType: nextRecord.eventType,
          title: nextRecord.title.slice(0, 160),
          category: nextRecord.category.slice(0, 80),
          discipline: nextRecord.discipline.slice(0, 80),
          localTeam: nextRecord.localTeam.slice(0, 120),
          visitorTeam: nextRecord.visitorTeam.slice(0, 120),
          dateISO: nextRecord.dateISO.slice(0, 20),
          dateLabel: nextRecord.dateLabel.slice(0, 64),
          matchTime: nextRecord.matchTime.slice(0, 16),
          presentationTime: nextRecord.presentationTime.slice(0, 16),
          venue: nextRecord.venue.slice(0, 160),
          attire: nextRecord.attire.slice(0, 80),
          targetSquadSize: Math.max(1, Math.min(60, Math.round(nextRecord.targetSquadSize))),
          status: nextRecord.status,
          matchResult: nextRecord.matchResult.slice(0, 120),
          dtSummaryObservation: nextRecord.dtSummaryObservation.slice(0, 500),
          whatsappGreeting: nextRecord.whatsappGreeting.slice(0, 300),
          whatsappImportantNote: nextRecord.whatsappImportantNote.slice(0, 300),
          whatsappChecklist: nextRecord.whatsappChecklist.slice(0, 20),
          players: nextRecord.players.slice(0, 60),
          memberRsvps: nextRecord.memberRsvps || {},
          updatedAt: serverTimestamp(),
          ...(isNew || !exists ? { createdAt: serverTimestamp() } : {}),
        });

        try {
          await setDoc(docRef, payload, { merge: !isNew && exists });
        } catch (error) {
          handleFirestoreError(
            error,
            isNew ? OperationType.CREATE : OperationType.UPDATE,
            docPath
          );
        }
      }

      return nextRecord;
    },
    [institutionId, institutionName, persons, user?.uid, user?.displayName, isStaff]
  );

  const removeConvocatoria = useCallback(
    async (convocatoriaId: string): Promise<void> => {
      const prevList = readLocalConvocatorias(institutionId, institutionName, persons);
      const nextList = prevList.filter((c) => c.id !== convocatoriaId);
      setConvocatorias(nextList);
      writeLocalConvocatorias(institutionId, nextList);

      const liveUid = auth.currentUser?.uid;
      const isVerified = Boolean(liveUid && auth.currentUser?.emailVerified);
      if (isVerified && liveUid && isStaff) {
        const docPath = `institutions/${institutionId}/convocatorias/${convocatoriaId}`;
        try {
          await deleteDoc(doc(db, 'institutions', institutionId, 'convocatorias', convocatoriaId));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, docPath);
        }
      }
    },
    [institutionId, institutionName, persons, isStaff]
  );

  const respondToConvocatoria = useCallback(
    async (
      convocatoriaId: string,
      input: {
        personId?: string;
        playerName: string;
        status: ConvocatoriaRsvpStatus;
        reason?: string;
      }
    ): Promise<void> => {
      const nowISO = new Date().toISOString();
      const prevList = readLocalConvocatorias(institutionId, institutionName, persons);
      const target = prevList.find((c) => c.id === convocatoriaId);
      if (!target) return;

      const liveUid = auth.currentUser?.uid;
      const effectiveUid = liveUid || user?.uid || `local_${input.personId || 'athlete'}`;
      const rsvpObj: ConvocatoriaMemberRsvp = {
        uid: effectiveUid,
        personId: input.personId,
        playerName: input.playerName,
        status: input.status,
        reason: input.reason?.trim() || undefined,
        updatedAtISO: nowISO,
      };

      const updatedPlayers = target.players.map((p) => {
        const match =
          (input.personId && p.personId === input.personId) ||
          p.name.trim().toLowerCase() === input.playerName.trim().toLowerCase();
        if (!match) return p;
        return {
          ...p,
          rsvpStatus: input.status,
          rsvpUpdatedAtISO: nowISO,
          declineReason: input.status === 'no_asiste' ? input.reason?.trim() || p.declineReason : undefined,
          attendanceOutcome:
            input.status === 'no_asiste' && p.attendanceOutcome === 'pendiente'
              ? ('no_asistio' as const)
              : input.status === 'confirmado' && p.attendanceOutcome === 'no_asistio'
              ? ('pendiente' as const)
              : p.attendanceOutcome,
        };
      });

      const nextConv: ConvocatoriaRecord = {
        ...target,
        players: updatedPlayers,
        memberRsvps: {
          ...target.memberRsvps,
          [effectiveUid]: rsvpObj,
        },
        updatedAtISO: nowISO,
      };

      const nextList = prevList.map((c) => (c.id === convocatoriaId ? nextConv : c));
      setConvocatorias(nextList);
      writeLocalConvocatorias(institutionId, nextList);

      const isVerified = Boolean(liveUid && auth.currentUser?.emailVerified);
      if (isVerified && liveUid) {
        const docPath = `institutions/${institutionId}/convocatorias/${convocatoriaId}`;
        const docRef = doc(db, 'institutions', institutionId, 'convocatorias', convocatoriaId);
        try {
          if (isStaff) {
            await updateDoc(docRef, {
              players: stripUndefinedDeep(updatedPlayers),
              [`memberRsvps.${effectiveUid}`]: stripUndefinedDeep(rsvpObj),
              updatedAt: serverTimestamp(),
            });
          } else {
            await updateDoc(docRef, {
              [`memberRsvps.${liveUid}`]: stripUndefinedDeep(rsvpObj),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, docPath);
        }
      }
    },
    [institutionId, institutionName, persons, user?.uid, isStaff]
  );

  return {
    convocatorias,
    firestoreSynced,
    isStaff,
    upsertConvocatoria,
    removeConvocatoria,
    respondToConvocatoria,
  };
}
