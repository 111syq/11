"use client";

import { createContext, useContext } from "react";
import type { DemoState, PlatformView, Role, SessionContext } from "@/lib/types";

export type PlatformState = DemoState & SessionContext;
export type PlatformContextValue = {
  state: PlatformState | null;
  loading: boolean;
  refresh: () => Promise<void>;
  act: (action: string, id?: string, payload?: Record<string, string>) => Promise<void>;
  switchRole: (role: Role, view?: PlatformView, org?: string) => Promise<void>;
  error: string;
};

export const PlatformContext = createContext<PlatformContextValue | null>(null);

export function usePlatform() {
  const ctx = useContext(PlatformContext);
  if (!ctx) throw new Error("usePlatform must be used within PlatformShell");
  return ctx;
}
