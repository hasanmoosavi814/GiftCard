import type { AppRole } from "./roles";

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: AppRole;
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: AppRole;
  iat?: number;
  exp?: number;
}
