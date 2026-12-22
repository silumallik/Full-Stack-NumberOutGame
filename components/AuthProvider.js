"use client";

import { createContext, useContext } from "react";
import { ClerkProvider } from "@clerk/nextjs";

const AuthEnabledContext = createContext(false);

export function useAuthEnabled() {
  return useContext(AuthEnabledContext);
}

export default function AuthProvider({ children, enabled }) {
  return <AuthEnabledContext.Provider value={enabled}>{enabled ? <ClerkProvider>{children}</ClerkProvider> : children}</AuthEnabledContext.Provider>;
}
