import { AdminPatientSummary } from '../logic/useAdminMedicalRecords';

export function joinNameParts(...parts: Array<string | null | undefined>) {
  return parts
    .map((p) => (p ?? '').trim())
    .filter((p) => p.length > 0)
    .join(' ');
}

function titleize(value: string) {
  return value
    .split(/[ _\t\-]+/)
    .filter(Boolean)
    .map((seg) => seg.charAt(0).toUpperCase() + seg.slice(1).toLowerCase())
    .join(' ');
}

export function getAMRPatientDisplayName(p?: AdminPatientSummary | null) {
  if (!p) return 'Unnamed Patient';
  const direct = joinNameParts(p.firstName, p.lastName);
  if (direct) return direct;
  const email = (p.email ?? '').trim();
  return email || 'Unnamed Patient';
}

export function getAMRPatientRelationshipLabel(p?: AdminPatientSummary | null) {
  if (!p) return null;
  const relRaw = p.relationshipToUser?.trim();
  if (!relRaw || relRaw.toUpperCase() === 'SELF') return null;
  const rel = titleize(relRaw);
  const primaryName = joinNameParts(p.primaryPatient?.firstName, p.primaryPatient?.lastName);
  if (primaryName) return `${rel} of ${primaryName}`;
  return rel;
}

export function getAMRPrimaryEmail(p?: AdminPatientSummary | null) {
  if (!p) return null;
  if (p.relationshipToUser && p.relationshipToUser !== 'SELF') {
    return p.primaryPatient?.email ?? null;
  }
  return p.email ?? null;
}
