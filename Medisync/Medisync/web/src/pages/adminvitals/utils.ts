import { AdminVitalsPatient } from '../../services/adminVitals.service';

export function joinNameParts(...parts: Array<string | null | undefined>) {
  return parts
    .map((part) => (part ?? '').trim())
    .filter((part) => part.length > 0)
    .join(' ');
}

function titleize(value: string) {
  return value
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1).toLowerCase())
    .join(' ');
}

export function getPatientDisplayName(patient?: AdminVitalsPatient | null) {
  if (!patient) return 'Unnamed Patient';

  const directName = joinNameParts(patient.first_name, patient.last_name);
  if (directName) return directName;

  const withMiddle = joinNameParts(patient.first_name, patient.middle_name, patient.last_name);
  if (withMiddle) return withMiddle;

  const primaryName = joinNameParts(patient.primary_first_name, patient.primary_last_name);
  if (primaryName) return primaryName;

  const emailFallback = (patient.email ?? '').trim();
  return emailFallback || 'Unnamed Patient';
}

export function initialsFromName(first?: string | null, last?: string | null) {
  const f = first?.trim().charAt(0) ?? '';
  const l = last?.trim().charAt(0) ?? '';
  return (f + l) || '?';
}

export function normalizePatient(raw: any): AdminVitalsPatient {
  const primary = raw.primaryPatient || raw.primary_patient || null;

  return {
    id: raw.id,
    first_name: raw.first_name ?? raw.firstName ?? raw.primary_first_name ?? raw.primaryFirstName ?? '',
    middle_name: raw.middle_name ?? raw.middleName ?? null,
    last_name: raw.last_name ?? raw.lastName ?? raw.primary_last_name ?? raw.primaryLastName ?? '',
    email: raw.email ?? raw.patient_email ?? raw.patientEmail ?? null,
    relationship_to_user: raw.relationship_to_user ?? raw.relationshipToUser ?? null,
    primary_first_name:
      raw.primary_first_name ??
      raw.primaryFirstName ??
      raw.primary_user_first_name ??
      raw.primaryUserFirstName ??
      raw.guardian_first_name ??
      raw.guardianFirstName ??
      primary?.first_name ??
      primary?.firstName ??
      null,
    primary_last_name:
      raw.primary_last_name ??
      raw.primaryLastName ??
      raw.primary_user_last_name ??
      raw.primaryUserLastName ??
      raw.guardian_last_name ??
      raw.guardianLastName ??
      primary?.last_name ??
      primary?.lastName ??
      null,
    primary_email:
      raw.primary_email ??
      raw.primaryEmail ??
      primary?.email ??
      null,
    user_id: raw.user_id ?? raw.userId ?? null,
  };
}

export function getPatientRelationshipLabel(patient?: AdminVitalsPatient | null) {
  if (!patient) return null;

  const relationshipRaw = patient.relationship_to_user?.trim();
  if (!relationshipRaw || relationshipRaw.toUpperCase() === 'SELF') return null;

  const relationship = titleize(relationshipRaw);
  const primaryName = joinNameParts(patient.primary_first_name, patient.primary_last_name);

  if (primaryName) {
    return `${relationship} of ${primaryName}`;
  }

  return relationship;
}
