export type UserRole = 'trainer' | 'student';
export type UserStatus = 'pending' | 'active' | 'inactive';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  status: UserStatus;
  phone: string | null;
  birth_date: string | null;
  avatar_url: string | null;
  privacy_accepted_at: string | null;
  created_at: string;
  updated_at: string;
}
