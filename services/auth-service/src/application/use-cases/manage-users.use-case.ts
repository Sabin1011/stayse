import type { UserStatus } from "../../domain/entities/user.entity.js";

export interface UserSummary {
  id: string;
  fullName: string;
  email: string;
  roles: string[];
  status: UserStatus;
  profileImageUrl: string | null;
  emailVerifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserFilters {
  page: number;
  limit: number;
  q: string;
  role?: string | undefined;
  status?: string | undefined;
}

export interface AdminUsers {
  list(filters: UserFilters): Promise<{ users: UserSummary[]; total: number }>;
  find(id: string): Promise<UserSummary | null>;
  changeAccess(id: string, status: "active" | "suspended"): Promise<boolean>;
}

export class ManageUsers {
  constructor(private readonly users: AdminUsers) {}

  async list(filters: UserFilters) {
    const { page, limit } = filters;
    const result = await this.users.list(filters);
    return { ...result, page, limit, totalPages: Math.ceil(result.total / limit) };
  }

  find(id: string) {
    return this.users.find(id);
  }

  async changeAccess(actorId: string, id: string, status: "active" | "suspended") {
    if (actorId === id) return false;
    return this.users.changeAccess(id, status);
  }
}
