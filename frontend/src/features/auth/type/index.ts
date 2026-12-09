export type Avatar = {
  image: string;
}

export type User = {
  id: number;
  avatar: Avatar;
  last_login: Date;
  is_superuser: boolean;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  is_staff: boolean;
  is_active: boolean;
  date_joined: Date;
}

export const initialState = {
  isAuthenticated: false,
  isInitializing: true,
  accessToken: null as string | null,
  user: null as User | null,
};

export type AuthState = typeof initialState & {
  setAccessToken: (accessToken: string) => void;
  setSession: (user: User, accessToken: string) => void;
  startInitialization: () => void;
  finishInitialization: () => void;
  signIn: (user: User, accessToken: string) => void;
  signOut: () => void;
};

export type SignInRequest = {
  username: string;
  password: string;
};

export type RegisterRequest = {
  username: string;
  first_name?: string;
  last_name?: string;
  email: string;
  password: string;
  password_confirm: string;
};

export type SignInResponse = {
  access: string;
  user: User;
};