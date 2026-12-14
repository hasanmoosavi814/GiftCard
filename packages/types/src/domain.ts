import type { AppRole } from "./roles";

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: AppRole;
}
