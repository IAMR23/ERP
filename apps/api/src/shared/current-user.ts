import type { Request } from "express";

export interface AuthenticatedUser {
  id: string;
  tenantId: string;
  email: string;
  name: string;
  permissions: string[];
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}
