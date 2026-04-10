export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  roleCodes: string[];
  permissions: string[];
}
