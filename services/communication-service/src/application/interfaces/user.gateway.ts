export interface UserGateway {
  getUserById(userId: string): Promise<{
    id: string;
    fullName: string;
    avatarUrl?: string | undefined;
  }>;
  getUserContact(userId: string): Promise<{ userId: string; email: string }>;
}
