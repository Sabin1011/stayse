import type { HostAccount } from "../../domain/entities/host-account.entity.js";

export interface HostAccountRepository {
  findByUserId(userId: string): Promise<HostAccount | null>;

  create(hostAccount: HostAccount): Promise<HostAccount>;
}