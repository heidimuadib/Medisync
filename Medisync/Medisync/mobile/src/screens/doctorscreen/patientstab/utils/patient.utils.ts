import type { Patient } from '../types/patient.types';

export function calculateAge(dateOfBirth: string): number | null {
  if (!dateOfBirth) return null;
  try {
    const birthDate = new Date(dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  } catch {
    return null;
  }
}

export function maskEmail(email: string): string {
  if (!email) return '';
  const [localPart, domain] = email.split('@');
  if (!domain) return email;
  if (localPart.length <= 2) {
    return `${localPart}***@${domain}`;
  }
  const visibleChars = Math.min(3, localPart.length);
  const masked = localPart.substring(0, visibleChars) + '***';
  return `${masked}@${domain}`;
}

export function getRelationshipInfo(patient: Patient) {
  const isPrimary = patient.relationshipToUser === 'SELF' || 
                   patient.relationshipToUser === 'PRIMARY' || 
                   !patient.relationshipToUser;
  
  const relationshipLabel = patient.relationshipToUser && 
    patient.relationshipToUser !== 'SELF' && 
    patient.relationshipToUser !== 'PRIMARY'
    ? patient.relationshipToUser.charAt(0) + patient.relationshipToUser.slice(1).toLowerCase()
    : 'Primary Account Holder';

  return { isPrimary, relationshipLabel };
}

