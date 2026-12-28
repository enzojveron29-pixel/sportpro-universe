import React from 'react';
import { Institution } from '../../../types/sportpro';
import {
  AuthorizationDecision,
  EnrollmentRecord,
  calculateAgeAtDateISO,
  calculateEnrollmentTotals,
} from '../../../lib/enrollmentUtils';
import {
  EnrollmentDocumentTemplate,
  normalizeEnrollmentAuthorizations,
  resolveInstitutionDocumentIdentity,
} from '../../../lib/enrollmentDocumentsStore';

interface EnrollmentSheetDocumentProps {
  record?: EnrollmentRecord | null;
  institution: Institution;
  template: EnrollmentDocumentTemplate;
  recipientMode: 'administrativa' | 'publica';
  isBlank?: boolean;
  emissionDateISO?: string;
}

function fmtDate(iso?: string): string {
  if (!iso) return '—';
  const clean = iso.slice(0, 10);
  const parts = clean.split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return iso;
}

function fmtDateTime(iso?: string): string {
  if (!iso) return 'Pendiente de confirmación';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return fmtDate(iso);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(
    2,
    '0'
  )}/${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(
    d.getMinutes()
  ).padStart(2, '0')}`;
}

const AuthStatusTag: React.FC<{ decision?: AuthorizationDecision; blank?: boolean }> = ({
  decision,
  blank,
}) => {
  if (blank) {
    return (
      <span className="inline-flex items-center gap-2 font-mono text-[10px] text-stone-800 whitespace-nowrap">
        <span>[ ] Acepta</span>
        <span>[ ] Rechaza</span>
      </span>
    );
  }
  const symbol = decision === 'Aceptada' ? '[✓]' : decision === 'Rechazada' ? '[✕]' : '[○]';
  const cls =
    decision === 'Aceptada'
      ? 'border-emerald-700/40 bg-emerald-50 text-emerald-900'
      : decision === 'Rechazada'
      ? 'border-rose-700/40 bg-rose-50 text-rose-900'
      : 'border-amber-700/40 bg-amber-50 text-amber-900';

  return (
    <span
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-bold uppercase tracking-wide whitespace-nowrap ${cls}`}
    >
      <span className="font-mono">{symbol}</span>
      <span>{decision || 'Pendiente'}</span>
    </span>
  );
};

const SectionHeader: React.FC<{
  title: string;
  accentColor: string;
  rightNote?: string;
}> = ({ title, accentColor, rightNote }) => (
  <div className="flex items-center justify-between gap-2 bg-stone-100 border border-stone-300 px-2.5 py-1 mb-1.5 relative">
    <div
      className="absolute left-0 top-0 bottom-0 w-1"
      style={{ backgroundColor: accentColor }}
    />
    <span className="pl-1.5 text-[10.5px] font-bold uppercase tracking-[0.06em] text-stone-900">
      {title}
    </span>
    {rightNote && (
      <span
        className="text-[9.5px] font-bold uppercase tracking-wider"
        style={{ color: accentColor }}
      >
        {rightNote}
      </span>
    )}
  </div>
);

const FieldCell: React.FC<{
  label: string;
  value?: string | number | null;
  blank?: boolean;
  colSpan?: 1 | 2;
}> = ({ label, value, blank, colSpan = 1 }) => (
  <div
    className={`grid grid-cols-[125px_1fr] border-b border-r border-stone-300 text-[10.5px] leading-snug ${
      colSpan === 2 ? 'sm:col-span-2' : ''
    }`}
  >
    <div className="bg-stone-50 px-2 py-1 font-semibold text-stone-700 border-r border-stone-300">
      {label}:
    </div>
    <div className="px-2 py-1 text-stone-900 min-h-[22px] break-words">
      {blank ? (
        value ? (
          <span className="font-mono text-stone-700">{value}</span>
        ) : (
          <span className="inline-block w-full border-b border-dotted border-stone-400 h-3.5" />
        )
      ) : (
        <span>{value !== undefined && value !== null && value !== '' ? value : '—'}</span>
      )}
    </div>
  </div>
);

export const EnrollmentSheetDocument: React.FC<EnrollmentSheetDocumentProps> = ({
  record,
  institution,
  template,
  recipientMode,
  isBlank = false,
  emissionDateISO,
}) => {
  const identity = resolveInstitutionDocumentIdentity(institution, template);
  const accent = identity.primaryColor;
  const emissionISO = emissionDateISO || record?.emissionDateISO || new Date().toISOString().slice(0, 10);
  const logoSize = Math.min(76, Math.max(40, template.logoSizePx || 56));
  const photoSrc =
    !isBlank && template.showAthletePhoto && record?.profileMedia?.kind !== 'video'
      ? record?.profileMedia?.dataUrl
      : undefined;
  const showPhotoSlot =
    template.showAthletePhoto && (Boolean(photoSrc) || template.keepEmptyPhotoBox || isBlank);

  const authNorm =
    !isBlank && record ? normalizeEnrollmentAuthorizations(record, template) : null;

  const feeTotals = record
    ? calculateEnrollmentTotals(
        record.baseFee,
        record.enrollmentFee,
        record.discountPercent,
        record.billingCycle
      )
    : null;

  const sportsSectionTitle =
    template.layoutProfile === 'Gimnasio'
      ? 'Datos de Membresía y Entrenamiento'
      : template.layoutProfile === 'Academia'
      ? 'Datos Académicos y de Entrenamiento'
      : 'Datos Deportivos y Asignación';

  const contactParts = [
    identity.address,
    identity.city,
    identity.phone ? `Tel: ${identity.phone}` : '',
    identity.email,
  ].filter(Boolean);

  const secondaryParts = [
    identity.taxId,
    identity.additionalContactInfo,
    template.extraHeaderNote,
  ].filter(Boolean);

  return (
    <article
      className="bg-white text-stone-900 border border-stone-300 shadow-sm mx-auto w-full max-w-[210mm] p-5 sm:p-6 font-sans print:border-0 print:shadow-none print:p-0"
      style={{ colorScheme: 'light' }}
    >
      {/* Top Institutional Accent Bar */}
      <div className="h-1.5 w-full mb-3" style={{ backgroundColor: accent }} />

      {/* ENCABEZADO */}
      <header className="sp-ficha-section mb-3.5">
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-stone-300">
          {/* Left Logo OR Elegant Typographic Monogram */}
          <div className="shrink-0 flex items-center justify-center">
            {identity.logoUrl ? (
              <img
                src={identity.logoUrl}
                alt={identity.fullName}
                style={{ maxHeight: `${logoSize}px`, maxWidth: `${Math.round(logoSize * 1.4)}px` }}
                className="w-auto h-auto object-contain"
              />
            ) : (
              <div
                className="flex flex-col items-center justify-center border-2 px-2.5 py-2 select-none"
                style={{ borderColor: accent, minWidth: '52px', minHeight: '52px' }}
              >
                <span
                  className="font-display font-extrabold text-base tracking-wider leading-none"
                  style={{ color: accent }}
                >
                  {identity.crestInitials}
                </span>
                <span className="text-[8px] uppercase tracking-widest text-stone-500 mt-1">
                  Oficial
                </span>
              </div>
            )}
          </div>

          {/* Center Institutional Identity */}
          <div className="flex-1 min-w-0">
            <h1 className="font-display font-extrabold text-base sm:text-lg tracking-tight text-stone-950 uppercase leading-tight">
              {identity.fullName}
            </h1>
            {(identity.commercialName || identity.institutionType) && (
              <p className="text-[11px] font-semibold text-stone-700 mt-0.5">
                {[identity.commercialName, identity.institutionType].filter(Boolean).join(' · ')}
              </p>
            )}
            {contactParts.length > 0 && (
              <p className="text-[10px] text-stone-600 mt-0.5 leading-snug">
                {contactParts.join(' · ')}
              </p>
            )}
            {secondaryParts.length > 0 && (
              <p className="text-[9.5px] text-stone-500 mt-0.5 leading-snug">
                {secondaryParts.join(' · ')}
              </p>
            )}
          </div>

          {/* Top-Right Athlete Photo */}
          {showPhotoSlot && (
            <div className="shrink-0 w-[76px] h-[88px] border border-stone-400 bg-stone-50 flex items-center justify-center overflow-hidden">
              {photoSrc ? (
                <img
                  src={photoSrc}
                  alt={record?.fullName || 'Foto del inscripto'}
                  className="w-full h-full object-contain"
                />
              ) : (
                <span className="text-[9px] text-stone-500 text-center uppercase tracking-wider px-1">
                  Foto 4x4 Carnet
                </span>
              )}
            </div>
          )}
        </div>

        {/* Title & Document Meta Strip */}
        <div className="bg-stone-900 text-white px-3 py-2 flex flex-wrap items-center justify-between gap-2 mt-2">
          <div>
            <h2 className="font-display font-bold text-sm sm:text-base tracking-wide uppercase leading-none">
              {template.documentTitle || 'FICHA DE INSCRIPCIÓN'}
            </h2>
            {template.documentSubtitle && (
              <p className="text-[9.5px] text-stone-300 mt-0.5 uppercase tracking-wider">
                {template.documentSubtitle}
              </p>
            )}
          </div>
          <div className="text-right font-mono tabular-nums text-[10.5px]">
            <p className="font-bold">
              N° {isBlank ? '__________________' : record?.legajoCode || '—'}
            </p>
            <p className="text-stone-300 text-[9.5px]">
              Fecha de emisión: {fmtDate(emissionISO)}
            </p>
          </div>
        </div>
      </header>

      {/* TIPO DE INSCRIPCIÓN */}
      {template.showEnrollmentType && (
        <section className="sp-ficha-section mb-3">
          <SectionHeader title="Tipo de Inscripción" accentColor={accent} />
          <div className="grid grid-cols-1 sm:grid-cols-2 border-t border-l border-stone-300">
            <FieldCell
              label="Modalidad"
              blank={isBlank}
              value={
                isBlank
                  ? '[ ] Nueva inscripción     [ ] Renovación'
                  : `[${
                      (record?.enrollmentType || 'Nueva inscripción') === 'Nueva inscripción'
                        ? 'X'
                        : ' '
                    }] Nueva inscripción     [${
                      record?.enrollmentType === 'Renovación' ? 'X' : ' '
                    }] Renovación`
              }
            />
            <FieldCell
              label="Fecha inscripción"
              blank={isBlank}
              value={
                isBlank
                  ? '____ / ____ / ________'
                  : fmtDate(record?.enrollmentDateISO || record?.createdAtISO)
              }
            />
            <FieldCell
              label="Sede / Sucursal"
              blank={isBlank}
              value={
                isBlank
                  ? undefined
                  : record?.sedeName || institution.branches?.[0]?.name || 'Sede Principal'
              }
            />
            <FieldCell
              label="Código Carnet QR"
              blank={isBlank}
              value={isBlank ? undefined : record?.smartQrCode}
            />
          </div>
        </section>
      )}

      {/* DATOS PERSONALES */}
      {template.showPersonalData && (
        <section className="sp-ficha-section mb-3">
          <SectionHeader title="Datos Personales" accentColor={accent} />
          <div className="grid grid-cols-1 sm:grid-cols-2 border-t border-l border-stone-300">
            <FieldCell label="Nombre y apellidos" blank={isBlank} value={record?.fullName} />
            {template.visiblePersonalFields.dni && (
              <FieldCell label="DNI o pasaporte" blank={isBlank} value={record?.dni} />
            )}
            {template.visiblePersonalFields.category && (
              <FieldCell label="Categoría" blank={isBlank} value={record?.category} />
            )}
            {template.visiblePersonalFields.nationality && (
              <FieldCell
                label="Nacionalidad"
                blank={isBlank}
                value={record?.nationality || (isBlank ? undefined : 'Argentina')}
              />
            )}
            {template.visiblePersonalFields.birthDateAndAge && (
              <FieldCell
                label="Fecha nac. / Edad"
                blank={isBlank}
                value={
                  isBlank
                    ? '____/____/______  Edad: ____ años'
                    : `${fmtDate(record?.birthDateISO)} (${calculateAgeAtDateISO(
                        record?.birthDateISO || '',
                        emissionISO
                      )} años a la emisión)`
                }
              />
            )}
            {template.visiblePersonalFields.gender && (
              <FieldCell
                label="Género"
                blank={isBlank}
                value={isBlank ? '[ ] Masc.  [ ] Fem.  [ ] Otro' : record?.gender}
              />
            )}
            {template.visiblePersonalFields.locality && (
              <FieldCell
                label="Localidad"
                blank={isBlank}
                value={record?.locality || (isBlank ? undefined : 'No informada')}
              />
            )}
            {template.visiblePersonalFields.phone && (
              <FieldCell label="Teléfono" blank={isBlank} value={record?.phone} />
            )}
            {template.visiblePersonalFields.email && (
              <FieldCell label="Correo electrónico" blank={isBlank} value={record?.email} />
            )}
            {template.visiblePersonalFields.address && (
              <FieldCell label="Domicilio" blank={isBlank} value={record?.address} />
            )}
            {template.customFields
              .filter((cf) => cf.section === 'personal')
              .map((cf) => {
                const rawVal = record?.extraFields?.[cf.id] ?? record?.extraFields?.[cf.label];
                const formatted =
                  typeof rawVal === 'boolean' ? (rawVal ? 'Sí' : 'No') : rawVal;
                return (
                  <FieldCell
                    key={cf.id}
                    label={cf.label}
                    blank={isBlank}
                    value={formatted}
                  />
                );
              })}
          </div>
        </section>
      )}

      {/* DATOS FAMILIARES Y RESPONSABLES */}
      {template.showFamilyData && (isBlank || record?.isMinor || Boolean(record?.tutorName.trim())) && (
        <section className="sp-ficha-section mb-3">
          <SectionHeader
            title="Datos Familiares y Responsables"
            accentColor={accent}
            rightNote={
              isBlank
                ? 'OBLIGATORIO PARA MENORES DE EDAD'
                : record?.isMinor
                ? 'MENOR DE EDAD — RESPONSABLE DESTACADO'
                : undefined
            }
          />
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 border-t border-l ${
              !isBlank && record?.isMinor
                ? 'border-stone-700 bg-amber-50/35'
                : 'border-stone-300'
            }`}
          >
            <FieldCell
              label="Madre / Padre / Tutor"
              blank={isBlank}
              value={record?.tutorName}
            />
            <FieldCell
              label="Vínculo"
              blank={isBlank}
              value={record?.tutorRelation}
            />
            <FieldCell label="DNI responsable" blank={isBlank} value={record?.tutorDni} />
            <FieldCell label="Teléfono" blank={isBlank} value={record?.tutorPhone} />
            <FieldCell label="Correo electrónico" blank={isBlank} value={record?.tutorEmail} />
            <FieldCell
              label="Domicilio y N°"
              blank={isBlank}
              value={
                isBlank
                  ? undefined
                  : [record?.tutorAddress || record?.address, record?.tutorAddressNumber]
                      .filter(Boolean)
                      .join(' N° ')
              }
            />
            <FieldCell
              label="Contacto emergencia"
              blank={isBlank}
              value={
                isBlank
                  ? undefined
                  : `${record?.emergencyContactName || '—'} (${
                      record?.emergencyContactPhone || '—'
                    })`
              }
            />
            <FieldCell
              label="Contacto adicional"
              blank={isBlank}
              value={record?.tutorExtraContact}
            />
            {template.customFields
              .filter((cf) => cf.section === 'family')
              .map((cf) => {
                const rawVal = record?.extraFields?.[cf.id] ?? record?.extraFields?.[cf.label];
                const formatted =
                  typeof rawVal === 'boolean' ? (rawVal ? 'Sí' : 'No') : rawVal;
                return (
                  <FieldCell
                    key={cf.id}
                    label={cf.label}
                    blank={isBlank}
                    value={formatted}
                  />
                );
              })}
          </div>
        </section>
      )}

      {/* DATOS DEPORTIVOS O DEL GIMNASIO */}
      {template.showSportsData && (
        <section className="sp-ficha-section mb-3">
          <SectionHeader title={sportsSectionTitle} accentColor={accent} />
          <div className="grid grid-cols-1 sm:grid-cols-2 border-t border-l border-stone-300">
            {template.visibleSportsFields.discipline && (
              <FieldCell label="Disciplina / Área" blank={isBlank} value={record?.discipline} />
            )}
            {template.visibleSportsFields.activity && (
              <FieldCell
                label="Actividad"
                blank={isBlank}
                value={record?.activity || record?.discipline}
              />
            )}
            {template.visibleSportsFields.teamAndGroup && (
              <FieldCell
                label="Equipo / Grupo"
                blank={isBlank}
                value={
                  isBlank
                    ? undefined
                    : [record?.team, record?.groupName].filter(Boolean).join(' · ') ||
                      'Asignación general'
                }
              />
            )}
            {template.visibleSportsFields.coachName && (
              <FieldCell
                label="Profesor / Entrenador"
                blank={isBlank}
                value={record?.coachName || (isBlank ? undefined : 'Staff de área')}
              />
            )}
            {template.visibleSportsFields.shiftAndSchedule && (
              <FieldCell
                label="Turno y Horario"
                blank={isBlank}
                value={
                  isBlank
                    ? undefined
                    : [record?.shift, record?.schedule].filter(Boolean).join(' · ') ||
                      'Según grilla vigente'
                }
              />
            )}
            {template.visibleSportsFields.planContracted && (
              <FieldCell
                label="Plan contratado"
                blank={isBlank}
                value={
                  isBlank
                    ? undefined
                    : `${record?.planName || '—'} (${record?.billingCycle || 'Mensual'})`
                }
              />
            )}
            {template.visibleSportsFields.startDate && (
              <FieldCell
                label="Fecha de inicio"
                blank={isBlank}
                value={
                  isBlank
                    ? '____ / ____ / ________'
                    : fmtDate(record?.startDateISO || record?.enrollmentDateISO || record?.createdAtISO)
                }
              />
            )}
            {template.visibleSportsFields.dorsalAndLocker && (
              <FieldCell
                label="Dorsal / Locker"
                blank={isBlank}
                value={
                  isBlank
                    ? 'Dorsal: _____   Locker: _____'
                    : `Dorsal: ${record?.jerseyNumber || '—'} · Locker: ${
                        record?.lockerCode || '—'
                      }`
                }
              />
            )}
            {template.visibleSportsFields.shirtSize && (
              <FieldCell label="Talle indumentaria" blank={isBlank} value={record?.shirtSize} />
            )}
            {template.visibleSportsFields.previousClub && (
              <FieldCell
                label="Club anterior"
                blank={isBlank}
                value={record?.previousClub}
              />
            )}
            {template.visibleSportsFields.additionalInfo && (
              <FieldCell
                label="Información adicional"
                blank={isBlank}
                value={record?.additionalInfo || record?.notes}
                colSpan={2}
              />
            )}
            {!isBlank &&
              record?.extraFields &&
              Object.entries(record.extraFields).map(([key, val]) => {
                if (val === '' || val === undefined) return null;
                return (
                  <FieldCell
                    key={key}
                    label={key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())}
                    value={typeof val === 'boolean' ? (val ? 'Sí' : 'No') : String(val)}
                  />
                );
              })}
            {isBlank &&
              template.customFields
                .filter((cf) => cf.section === 'sports')
                .map((cf) => <FieldCell key={cf.id} label={cf.label} blank />)}
          </div>
        </section>
      )}

      {/* SALUD PREVENTIVA / APTO MÉDICO */}
      {template.showMedicalData && (
        <section className="sp-ficha-section mb-3">
          <SectionHeader title="Salud Preventiva y Apto Físico" accentColor={accent} />
          <div className="grid grid-cols-1 sm:grid-cols-2 border-t border-l border-stone-300">
            <FieldCell
              label="Apto médico"
              blank={isBlank}
              value={
                isBlank
                  ? '[ ] Vigente  [ ] Provisorio  [ ] Pendiente'
                  : record?.medicalClearanceStatus
              }
            />
            <FieldCell
              label="Vencimiento apto"
              blank={isBlank}
              value={isBlank ? '____ / ____ / ________' : fmtDate(record?.medicalExpiryISO)}
            />
            <FieldCell
              label="Grupo sanguíneo"
              blank={isBlank}
              value={record?.bloodType}
            />
            <FieldCell
              label="Obra social"
              blank={isBlank}
              value={record?.medicalInsurance}
            />
            <FieldCell
              label="Alergias / Pautas"
              blank={isBlank}
              value={record?.allergiesOrNotes}
              colSpan={2}
            />
          </div>
        </section>
      )}

      {/* AUTORIZACIONES Y DECLARACIONES */}
      {template.showAuthorizations && (
        <section className="sp-ficha-section mb-3">
          <SectionHeader
            title="Autorizaciones y Declaraciones"
            accentColor={accent}
            rightNote={`Versión legal: ${authNorm?.legalDocVersion || template.legalDocVersion}`}
          />
          <table className="w-full border-collapse border border-stone-300 text-[10px]">
            <thead>
              <tr className="bg-stone-100 text-stone-800">
                <th className="border border-stone-300 px-2 py-1 text-left w-[145px]">
                  Cláusula
                </th>
                <th className="border border-stone-300 px-2 py-1 text-left w-[115px]">
                  Estado
                </th>
                <th className="border border-stone-300 px-2 py-1 text-left">
                  Texto Vigente de la Institución
                </th>
              </tr>
            </thead>
            <tbody>
              {[
                {
                  label: 'Política de privacidad',
                  decision: authNorm?.privacyPolicy,
                  text: template.privacyText,
                },
                {
                  label: 'Tratamiento de datos',
                  decision: authNorm?.dataProcessing,
                  text: template.dataProcessingText,
                },
                {
                  label: 'Reglamento institucional',
                  decision: authNorm?.institutionalRegulation,
                  text: template.regulationText,
                },
                {
                  label: 'Participación en actividades',
                  decision: authNorm?.participation,
                  text: template.participationText,
                },
                {
                  label: 'Fotografías y videos',
                  decision: authNorm?.photoVideo,
                  text: template.photoVideoText,
                },
                ...(template.customAuthorizations || []).map((ca) => ({
                  label: ca.label,
                  decision: authNorm?.customAuthorizations.find((x) => x.id === ca.id)?.decision,
                  text: ca.text,
                })),
              ].map((row) => (
                <tr key={row.label}>
                  <td className="border border-stone-300 px-2 py-1.5 font-semibold text-stone-800 align-top">
                    {row.label}
                  </td>
                  <td className="border border-stone-300 px-2 py-1.5 align-top">
                    <AuthStatusTag decision={row.decision} blank={isBlank} />
                  </td>
                  <td className="border border-stone-300 px-2 py-1.5 text-stone-700 leading-snug">
                    {row.text}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-[9.5px] text-stone-600 mt-1 font-mono">
            Registro de consentimiento:{' '}
            {isBlank ? '____/____/______ ____:____ hs' : fmtDateTime(authNorm?.acceptedAtISO)} ·
            Versión del documento legal: {authNorm?.legalDocVersion || template.legalDocVersion}
          </p>
        </section>
      )}

      {/* DATOS ADMINISTRATIVOS Y PAGOS (SOLO DESTINATARIO AUTORIZADO) */}
      {!isBlank && recipientMode === 'administrativa' && template.showAdminPayments && record && (
        <section className="sp-ficha-section mb-3">
          <SectionHeader
            title="Datos Administrativos y Pagos"
            accentColor={accent}
            rightNote="USO INTERNO ADMINISTRATIVO"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 border-t border-l border-stone-300">
            {template.visibleAdminFields.entryDate && (
              <FieldCell
                label="Fecha de ingreso"
                value={fmtDate(record.enrollmentDateISO || record.createdAtISO)}
              />
            )}
            {template.visibleAdminFields.enrollmentStatus && (
              <FieldCell label="Estado inscripción" value={record.status} />
            )}
            {template.visibleAdminFields.paymentStatus && (
              <FieldCell
                label="Estado de pago"
                value={`${record.firstPaymentStatus} (${record.paymentMethod})`}
              />
            )}
            {template.visibleAdminFields.feeAmount && (
              <FieldCell
                label="Cuota / Matrícula"
                value={`${identity.currency} ${record.finalMonthlyFee.toLocaleString(
                  'es-AR'
                )}/mes · Mat. ${identity.currency} ${record.enrollmentFee.toLocaleString('es-AR')}`}
              />
            )}
            {template.visibleAdminFields.amountPaid && (
              <FieldCell
                label="Monto abonado"
                value={`${identity.currency} ${(record.amountPaid !== undefined
                  ? record.amountPaid
                  : record.firstPaymentStatus === 'Pagado'
                  ? feeTotals?.initialTotalDue || 0
                  : 0
                ).toLocaleString('es-AR')}`}
              />
            )}
            {template.visibleAdminFields.lastPaymentDate && (
              <FieldCell
                label="Última fecha pago"
                value={
                  record.lastPaymentDateISO
                    ? fmtDate(record.lastPaymentDateISO)
                    : record.firstPaymentStatus === 'Pagado'
                    ? fmtDate(record.createdAtISO)
                    : 'Sin pagos registrados'
                }
              />
            )}
            {template.visibleAdminFields.nextDueDate && (
              <FieldCell
                label="Próximo vencimiento"
                value={fmtDate(record.nextDueDateISO || record.medicalExpiryISO)}
              />
            )}
            {template.visibleAdminFields.observations && (
              <FieldCell
                label="Observaciones"
                value={record.adminNotes || record.notes || 'Sin observaciones'}
              />
            )}
          </div>
        </section>
      )}

      {/* FIRMAS */}
      {template.showSignatures && (
        <section className="sp-ficha-section mb-2">
          <SectionHeader title="Firmas y Conformidad" accentColor={accent} />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {template.includeAthleteSignature && (
              <div className="border border-stone-300 p-2.5 flex flex-col justify-between min-h-[104px]">
                <p className="text-[9.5px] font-bold text-stone-800 uppercase">
                  Firma Deportista / Alumno
                </p>
                <div className="h-11 flex items-center justify-center my-1">
                  {!isBlank && !record?.isMinor && record?.signatureDataUrl ? (
                    <img
                      src={record.signatureDataUrl}
                      alt="Firma deportista"
                      className="max-h-10 w-auto object-contain"
                    />
                  ) : null}
                </div>
                <div className="border-t border-stone-400 pt-1 text-[9px] text-stone-700 space-y-0.5">
                  <p>
                    Aclaración:{' '}
                    {isBlank
                      ? '_____________________'
                      : !record?.isMinor
                      ? record?.signedByName || record?.fullName || '_____________________'
                      : record?.fullName || '_____________________'}
                  </p>
                  {template.showSignatureDniAndDate && (
                    <p>
                      DNI:{' '}
                      {isBlank ? '____________' : record?.dni || '____________'} · Fecha:{' '}
                      {!isBlank && !record?.isMinor && record?.signatureDataUrl
                        ? fmtDate(emissionISO)
                        : '___/___/___'}
                    </p>
                  )}
                </div>
              </div>
            )}

            {template.includeTutorSignature && (isBlank || record?.isMinor || Boolean(record?.tutorName.trim())) && (
              <div className="border border-stone-300 p-2.5 flex flex-col justify-between min-h-[104px]">
                <p className="text-[9.5px] font-bold text-stone-800 uppercase">
                  Firma Padre / Madre / Tutor
                </p>
                <div className="h-11 flex items-center justify-center my-1">
                  {!isBlank &&
                  (record?.tutorSignatureDataUrl ||
                    (record?.isMinor ? record?.signatureDataUrl : undefined)) ? (
                    <img
                      src={
                        record?.tutorSignatureDataUrl ||
                        (record?.isMinor ? record?.signatureDataUrl : undefined)
                      }
                      alt="Firma responsable"
                      className="max-h-10 w-auto object-contain"
                    />
                  ) : null}
                </div>
                <div className="border-t border-stone-400 pt-1 text-[9px] text-stone-700 space-y-0.5">
                  <p>
                    Aclaración:{' '}
                    {isBlank
                      ? '_____________________'
                      : record?.tutorName ||
                        (record?.isMinor ? record?.signedByName : '') ||
                        '_____________________'}
                  </p>
                  {template.showSignatureDniAndDate && (
                    <p>
                      DNI: {isBlank ? '____________' : record?.tutorDni || '____________'} · Fecha:{' '}
                      {!isBlank &&
                      (record?.tutorSignatureDataUrl ||
                        (record?.isMinor && record?.signatureDataUrl))
                        ? fmtDate(emissionISO)
                        : '___/___/___'}
                    </p>
                  )}
                </div>
              </div>
            )}

            {template.includeInstitutionSignature && (
              <div className="border border-stone-300 p-2.5 flex flex-col justify-between min-h-[104px]">
                <p className="text-[9.5px] font-bold text-stone-800 uppercase">
                  Firma Responsable Institucional
                </p>
                <div className="h-11 flex items-center justify-center my-1">
                  {!isBlank && record?.institutionSignatureDataUrl ? (
                    <img
                      src={record.institutionSignatureDataUrl}
                      alt="Firma responsable institucional"
                      className="max-h-10 w-auto object-contain"
                    />
                  ) : null}
                </div>
                <div className="border-t border-stone-400 pt-1 text-[9px] text-stone-700 space-y-0.5">
                  <p>
                    Aclaración:{' '}
                    {!isBlank && record?.institutionSignerName
                      ? record.institutionSignerName
                      : '_____________________'}
                  </p>
                  {template.showSignatureDniAndDate && (
                    <p>
                      DNI:{' '}
                      {!isBlank && record?.institutionSignerDni
                        ? record.institutionSignerDni
                        : '____________'}{' '}
                      · Fecha: ___/___/___
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Footer Note */}
      <footer className="mt-3 pt-2 border-t border-stone-300 flex flex-wrap items-center justify-between gap-2 text-[9px] text-stone-500">
        <span>{template.footerLegalNote}</span>
        <span className="font-mono">
          {identity.fullName} · {isBlank ? 'FICHA EN BLANCO' : record?.legajoCode}
        </span>
      </footer>
    </article>
  );
};

interface AdminRegistryDocumentProps {
  records: EnrollmentRecord[];
  institution: Institution;
  template: EnrollmentDocumentTemplate;
  emittedByName?: string;
}

export const AdminRegistryDocument: React.FC<AdminRegistryDocumentProps> = ({
  records,
  institution,
  template,
  emittedByName,
}) => {
  const identity = resolveInstitutionDocumentIdentity(institution, template);
  const accent = identity.primaryColor;
  const todayISO = new Date().toISOString().slice(0, 10);

  return (
    <article
      className="bg-white text-stone-900 border border-stone-300 shadow-sm mx-auto w-full max-w-[210mm] p-5 sm:p-6 font-sans print:border-0 print:shadow-none print:p-0"
      style={{ colorScheme: 'light' }}
    >
      <div className="h-1.5 w-full mb-3" style={{ backgroundColor: accent }} />
      <header className="flex items-start justify-between gap-4 pb-3 border-b border-stone-300 mb-3">
        <div className="flex items-center gap-3">
          {identity.logoUrl ? (
            <img
              src={identity.logoUrl}
              alt={identity.fullName}
              className="max-h-14 w-auto object-contain"
            />
          ) : (
            <div
              className="border-2 px-2.5 py-2 font-display font-extrabold text-sm"
              style={{ borderColor: accent, color: accent }}
            >
              {identity.crestInitials}
            </div>
          )}
          <div>
            <h1 className="font-display font-extrabold text-base uppercase text-stone-950">
              {identity.fullName}
            </h1>
            <p className="text-[10.5px] text-stone-600">
              {[identity.institutionType, identity.address, identity.phone].filter(Boolean).join(' · ')}
            </p>
          </div>
        </div>
        <div className="text-right text-[10px] font-mono">
          <p className="font-bold text-stone-900">REGISTRO ADMINISTRATIVO DE INSCRIPTOS</p>
          <p className="text-stone-600">Emisión: {fmtDate(todayISO)}</p>
          <p className="text-stone-600">Total registros: {records.length}</p>
        </div>
      </header>

      <p className="text-[10px] text-stone-600 mb-2">
        Emitido por: <strong>{emittedByName || 'Administración'}</strong>
      </p>

      <table className="w-full border-collapse border border-stone-300 text-[10px]">
        <thead>
          <tr className="text-white" style={{ backgroundColor: accent }}>
            <th className="border border-stone-300 px-2 py-1.5 text-left">Nombre completo</th>
            <th className="border border-stone-300 px-2 py-1.5 text-left">DNI</th>
            <th className="border border-stone-300 px-2 py-1.5 text-left">Fecha de ingreso</th>
            <th className="border border-stone-300 px-2 py-1.5 text-left">Pago</th>
            <th className="border border-stone-300 px-2 py-1.5 text-left">Fecha de vencimiento</th>
            <th className="border border-stone-300 px-2 py-1.5 text-left">Estado</th>
          </tr>
        </thead>
        <tbody>
          {records.map((r) => (
            <tr key={r.id} className="even:bg-stone-50">
              <td className="border border-stone-300 px-2 py-1.5">
                <p className="font-semibold text-stone-900">{r.fullName}</p>
                <p className="text-[9px] font-mono text-stone-500">
                  {r.legajoCode} · {r.discipline}
                </p>
              </td>
              <td className="border border-stone-300 px-2 py-1.5 font-mono">{r.dni}</td>
              <td className="border border-stone-300 px-2 py-1.5 font-mono">
                {fmtDate(r.enrollmentDateISO || r.createdAtISO)}
              </td>
              <td className="border border-stone-300 px-2 py-1.5">
                <p className="font-semibold">{r.firstPaymentStatus}</p>
                <p className="text-[9px] font-mono text-stone-600">
                  {identity.currency}{' '}
                  {(r.amountPaid !== undefined ? r.amountPaid : r.finalMonthlyFee).toLocaleString(
                    'es-AR'
                  )}
                </p>
              </td>
              <td className="border border-stone-300 px-2 py-1.5 font-mono">
                {fmtDate(r.nextDueDateISO || r.medicalExpiryISO)}
              </td>
              <td className="border border-stone-300 px-2 py-1.5 font-semibold">{r.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
};
