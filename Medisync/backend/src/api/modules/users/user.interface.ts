export type UserRole = 'PATIENT' | 'DOCTOR' | 'ADMIN' | 'INVENTORY_ADMIN' | 'POS_ADMIN' | 'STAFF' | 'SUPERADMIN';
export type RelationshipType = 'SELF' | 'SON' | 'DAUGHTER' | 'SPOUSE' | 'FATHER' | 'MOTHER' | 'BROTHER' | 'SISTER' | 'GRANDFATHER' | 'GRANDMOTHER' | 'UNCLE' | 'AUNT' | 'COUSIN' | 'OTHER';

export interface User {
  id: string;
  email: string;
  password_hash?: string; // Made optional for Google OAuth users
  role: UserRole;
  profile_picture_url?: string;
  is_active?: boolean;
  is_email_verified?: boolean;
  email_verification_token?: string;
  email_verification_expires?: Date;
  created_at: Date;
  updated_at: Date;
  reset_password_token?: string;
  reset_password_expires?: Date;
  // Google OAuth fields
  google_id?: string;
  auth_provider?: 'email' | 'google';
  profile_completed?: boolean;
}

export interface Patient {
  id: string;
  user_id?: string; // Guardian who manages this patient
  first_name: string;
  middle_name?: string;
  last_name: string;
  phone_number?: string;
  date_of_birth?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | 'NON_BINARY' | 'PREFER_NOT_TO_SAY';
  address?: string;
  relationship_to_user: RelationshipType;
  profile_completed: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface CreatePatientData {
  first_name: string;
  middle_name?: string;
  last_name: string;
  phone_number?: string;
  date_of_birth?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | 'NON_BINARY' | 'PREFER_NOT_TO_SAY';
  address?: string;
  relationship_to_user: RelationshipType;
}

export interface UpdatePatientData extends Partial<CreatePatientData> {
  profile_completed?: boolean;
}


