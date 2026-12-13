export interface LoginCredentials {
  email: string;
  password: string;
}

export interface ProfileDetails {
  name: string;
  email: string;
  avatarUrl: string;
}

export interface AuthUser extends ProfileDetails {
  id: string;
  createdAt: string;
  lastSignIn?: string;
  pendingEmail?: string;
}
