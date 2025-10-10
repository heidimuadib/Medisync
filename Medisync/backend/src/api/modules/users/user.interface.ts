export type UserRole = 'PATIENT' | 'DOCTOR' | 'ADMIN' | 'INVENTORY_ADMIN' | 'POS_ADMIN';

export interface User {
  id: string;
  email: string;
  password_hash?: string; // Made optional for Google OAuth users
  first_name: string;
  last_name: string;
  phone_number?: string;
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


