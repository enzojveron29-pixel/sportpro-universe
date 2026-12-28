import React, { useMemo, useState } from 'react';
import { Plus, Search, UserCheck, Users, X } from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import { loadGymHubState } from '../../../lib/gymHubStore';
import type { LinkedPersonRef } from '../../../lib/planningUtils';

export type { LinkedPersonRef };

type FilterKind = 'all' | 'deportista' | 'alumno' | 'otro';

function classifyKind(raw: string): FilterKind {
  const lower = raw.toLowerCase();
  if (
    lower.includes('deportista') ||
    lower.includes('atleta') ||
    lower.includes('jugador') ||
    lower.includes('athlete')
  ) {
    return 'deportista';
  }
  if (lower.includes('alumno') || lower.includes('cliente') || lower.includes('socio')) {
    return 'alumno';
  }
  return 'otro';
}

function readCentralPersonsFromStorage(institutionId: string): Array<{
  id: string;
  fullName?: string;
  firstName?: string;
  lastName?: string;
  role?: string;
  primaryRole?: string;
  type?: string;
  category?: string;
  position?: string;
  sport?: string;
}> {
  try {
    const raw = localStorage.getItem(`sportpro_central_personas_v1_${institutionId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { persons?: unknown[] };
    return Array.isArray(parsed?.persons)
      ? (parsed.persons as Array<{
          id: string;
          fullName?: string;
          firstName?: string;
          lastName?: string;
          role?: string;
          primaryRole?: string;
          type?: string;
          category?: string;
          position?: string;
          sport?: string;
        }>)
      : [];
  } catch {
    return [];
  }
}

export function useAssignableExerciseUsers(institutionId: string): LinkedPersonRef[] {
  const { moduleItems, user } = useSportPro();

  return useMemo(() => {
    const map = new Map<string, LinkedPersonRef>();

    const upsert = (entry: LinkedPersonRef) => {
      const cleanName = entry.name.trim();
      if (!entry.id || !cleanName) return;
      const key = entry.id.trim();
      if (!map.has(key)) {
        map.set(key, {
          id: key,
          name: cleanName,
          kind: entry.kind.trim() || 'Usuario',
          detail: entry.detail?.trim() || undefined,
        });
      }
    };

    // 1. Registro central de personas (localStorage cache, sin listeners extra)
    const central = readCentralPersonsFromStorage(institutionId);
    for (const p of central) {
      const fullName =
        p.fullName || [p.firstName, p.lastName].filter(Boolean).join(' ').trim();
      if (!fullName) continue;
      const kind = p.primaryRole || p.role || p.type || 'Deportista';
      const detail = [p.category, p.sport, p.position].filter(Boolean).join(' · ');
      upsert({ id: `per_${p.id}`, name: fullName, kind, detail });
    }

    // 2. Alumnos de GymHub
    try {
      const gym = loadGymHubState(institutionId);
      for (const s of gym.students || []) {
        if (!s.fullName) continue;
        upsert({
          id: `gym_${s.id}`,
          name: s.fullName,
          kind: 'Alumno Gym',
          detail: [s.goal, s.level].filter(Boolean).join(' · '),
        });
      }
    } catch {
      // ignore storage errors
    }

    // 3. Módulo Personas en memoria de contexto
    for (const item of moduleItems || []) {
      if (item.moduleId !== 'personas' || item.deleted) continue;
      const kind = item.category || 'Deportista';
      const detail = [item.subtitle, item.status]
        .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
        .join(' · ');
      upsert({
        id: `mod_${item.id}`,
        name: item.title,
        kind,
        detail: detail || undefined,
      });
    }

    // 4. Usuario actual autenticado
    if (user?.displayName) {
      upsert({
        id: `usr_${user.uid || user.displayName}`,
        name: user.displayName,
        kind: user.role || 'Usuario',
        detail: user.email || undefined,
      });
    }

    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [institutionId, moduleItems, user]);
}

interface ExerciseLinkedUsersPickerProps {
  institutionId: string;
  value: LinkedPersonRef[];
  onChange: (next: LinkedPersonRef[]) => void;
  isDark?: boolean;
  compact?: boolean;
  disabled?: boolean;
}

export const ExerciseLinkedUsersPicker: React.FC<ExerciseLinkedUsersPickerProps> = ({
  institutionId,
  value,
  onChange,
  isDark = false,
  compact = false,
  disabled = false,
}) => {
  const candidates = useAssignableExerciseUsers(institutionId);
  const [search, setSearch] = useState('');
  const [filterKind, setFilterKind] = useState<FilterKind>('all');
  const [manualName, setManualName] = useState('');
  const [manualKind, setManualKind] = useState('Deportista');
  const [showList, setShowList] = useState(false);

  const selectedIds = useMemo(() => new Set(value.map((u) => u.id)), [value]);

  const filteredCandidates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return candidates.filter((c) => {
      if (filterKind !== 'all' && classifyKind(c.kind) !== filterKind) return false;
      if (!q) return true;
      return `${c.name} ${c.kind} ${c.detail || ''}`.toLowerCase().includes(q);
    });
  }, [candidates, search, filterKind]);

  const toggleUser = (person: LinkedPersonRef) => {
    if (disabled) return;
    if (selectedIds.has(person.id)) {
      onChange(value.filter((u) => u.id !== person.id));
    } else {
      onChange([...value, person]);
    }
  };

  const addManual = () => {
    if (disabled) return;
    const clean = manualName.trim();
    if (!clean) return;
    const id = `ext_${clean.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${Date.now().toString(36)}`;
    onChange([...value, { id, name: clean, kind: manualKind }]);
    setManualName('');
  };

  const surfaceCls = isDark
    ? 'bg-[#0B0F18] border-white/[0.12] text-slate-100'
    : 'bg-[var(--sp-surface)] border-[var(--sp-border-strong)] text-[var(--sp-text)]';
  const inputCls = isDark
    ? 'w-full rounded-xl border border-white/[0.12] bg-[#121722] px-3 py-2 text-xs text-slate-100 placeholder-slate-400 focus:border-[var(--sp-accent)] focus:outline-none'
    : 'w-full rounded-xl border border-[var(--sp-border-strong)] bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-500 focus:border-[var(--sp-accent)] focus:outline-none';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-600';

  const filterTabs: Array<{ id: FilterKind; label: string }> = [
    { id: 'all', label: 'Todos' },
    { id: 'deportista', label: 'Deportistas' },
    { id: 'alumno', label: 'Alumnos Gym' },
    { id: 'otro', label: 'Staff / Otros' },
  ];

  return (
    <div className={`rounded-2xl border p-3.5 space-y-3 ${surfaceCls}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Users className="w-4 h-4 text-[var(--sp-accent)] shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-bold leading-tight">
              Vincular a deportista, alumno o usuario{' '}
              <span className={`font-normal ${mutedCls}`}>(opcional)</span>
            </p>
            {!compact && (
              <p className={`text-[11px] leading-snug ${mutedCls}`}>
                Puedes dejarlo vacío si el ejercicio es general, o asignarlo a una o más personas.
              </p>
            )}
          </div>
        </div>
        {!disabled && (
          <button
            type="button"
            onClick={() => setShowList((prev) => !prev)}
            className={`px-3 py-1.5 rounded-xl border text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition ${
              showList
                ? 'border-[var(--sp-accent)] bg-[var(--sp-accent)]/10 text-[var(--sp-accent)]'
                : isDark
                ? 'border-white/[0.15] hover:border-white/[0.3]'
                : 'border-slate-300 hover:border-slate-400 bg-white'
            }`}
          >
            {showList ? 'Ocultar selector' : value.length > 0 ? 'Agregar / Editar' : 'Seleccionar personas'}
          </button>
        )}
      </div>

      {/* Selected chips */}
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((person) => (
            <span
              key={person.id}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--sp-accent)]/40 bg-[var(--sp-accent)]/10 px-2.5 py-1 text-[11px] font-semibold text-[var(--sp-accent)]"
            >
              <UserCheck className="w-3 h-3 shrink-0" />
              <span>{person.name}</span>
              <span className={`text-[10px] font-normal ${mutedCls}`}>· {person.kind}</span>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => onChange(value.filter((u) => u.id !== person.id))}
                  className="rounded hover:bg-[var(--sp-accent)]/20 p-0.5 cursor-pointer"
                  aria-label={`Quitar a ${person.name}`}
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </span>
          ))}
        </div>
      )}

      {/* Searchable multi-select drawer */}
      {showList && !disabled && (
        <div className="space-y-2.5 pt-2 border-t border-[var(--sp-border)]">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[180px]">
              <Search className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${mutedCls}`} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por nombre, rol o categoría..."
                className={`${inputCls} pl-8`}
              />
            </div>
            <div className="flex flex-wrap items-center gap-1">
              {filterTabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilterKind(t.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition ${
                    filterKind === t.id
                      ? 'bg-[var(--sp-accent)] border-[var(--sp-accent)] text-white'
                      : isDark
                      ? 'border-white/[0.12] text-slate-300 hover:bg-white/[0.06]'
                      : 'border-slate-300 text-slate-700 bg-white hover:bg-slate-50'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {filteredCandidates.length === 0 ? (
            <p className={`text-[11px] py-2 ${mutedCls}`}>
              No se encontraron personas registradas con ese filtro. Puedes agregar un nombre manualmente abajo.
            </p>
          ) : (
            <div className="max-h-44 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-1">
              {filteredCandidates.slice(0, 60).map((person) => {
                const active = selectedIds.has(person.id);
                return (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => toggleUser(person)}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-left text-[11px] transition cursor-pointer ${
                      active
                        ? 'border-[var(--sp-accent)] bg-[var(--sp-accent)]/12 text-[var(--sp-text)]'
                        : isDark
                        ? 'border-white/[0.10] hover:border-white/[0.25] bg-[#121722]'
                        : 'border-slate-200 hover:border-slate-400 bg-white'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{person.name}</p>
                      <p className={`text-[10px] truncate ${mutedCls}`}>
                        {person.kind}
                        {person.detail ? ` · ${person.detail}` : ''}
                      </p>
                    </div>
                    {active && <UserCheck className="w-3.5 h-3.5 text-[var(--sp-accent)] shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}

          {/* Optional free-text entry for someone not yet registered */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--sp-border)]">
            <input
              type="text"
              value={manualName}
              onChange={(e) => setManualName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addManual();
                }
              }}
              placeholder="O escribir nombre externo (opcional)..."
              className={`${inputCls} flex-1 min-w-[160px]`}
            />
            <select
              value={manualKind}
              onChange={(e) => setManualKind(e.target.value)}
              className={`${inputCls} w-auto`}
            >
              <option value="Deportista">Deportista</option>
              <option value="Alumno Gym">Alumno Gym</option>
              <option value="Cliente">Cliente</option>
              <option value="Usuario">Usuario</option>
            </select>
            <button
              type="button"
              onClick={addManual}
              disabled={!manualName.trim()}
              className="inline-flex items-center gap-1 rounded-xl bg-[var(--sp-accent)] px-3 py-2 text-[11px] font-bold text-white disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Vincular</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
