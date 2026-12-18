import { InvalidSession, MemoryUnavailable } from "../../application/interfaces/conversation.js";

export function createGuestResolver(baseUrl: string) {
  return async (authorization: string, signal: AbortSignal): Promise<string> => {
    const response = await fetch(new URL("/auth/me", baseUrl), {
      headers: { authorization }, signal: AbortSignal.any([signal, AbortSignal.timeout(4000)]),
      redirect: "error",
    }).catch(() => { throw new MemoryUnavailable(); });
    if (response.status === 401 || response.status === 403) throw new InvalidSession();
    if (!response.ok) throw new MemoryUnavailable();
    const { user } = await response.json();
    if (typeof user?.id !== "string" || !user.id) throw new InvalidSession();
    return user.id;
  };
}
