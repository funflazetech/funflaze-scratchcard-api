import type { ReactNode } from "react";

/** Header + growing body + pinned footer. Extra height goes into the body, never below the footer. */
export function StepShell({ children }: { children: ReactNode }) {
  return <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</div>;
}

export function StepMain({ children }: { children: ReactNode }) {
  return <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto py-2">{children}</div>;
}

export function StepFooter({ children }: { children: ReactNode }) {
  return <div className="mt-auto flex shrink-0 flex-col gap-1.5">{children}</div>;
}