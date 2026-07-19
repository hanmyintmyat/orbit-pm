export type AuthWorkspace = {
  id: string;
  name: string;
  slug: string;
  industry?: string | null;
  location?: string | null;
};

export type AuthMembership = {
  id?: string;
  workspaceId?: string;
  role: string;
  permissions: string[];
  workspace: AuthWorkspace;
};

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  isActive: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
  memberships?: AuthMembership[];
  employee?: {
    id: string;
    employeeNumber: string;
    position: string;
    employmentType: string;
    status: string;
    joinDate: string;
    department: { id: string; name: string };
    manager?: {
      id: string;
      user: { id: string; name: string; email: string };
    } | null;
  } | null;
};

export type LoginInput = {
  email: string;
  password: string;
};

export type SignupInput = {
  name: string;
  email: string;
  password: string;
};

export type AuthResponse = {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
};
