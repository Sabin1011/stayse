import { createContext, useContext } from "react";

export const LoginPromptContext = createContext<(action?: () => void) => void>(
  () => { throw new Error("Login prompt requires SiteLayout"); },
);

export function useLoginPrompt() {
  return useContext(LoginPromptContext);
}
