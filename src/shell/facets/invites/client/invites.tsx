import type { ReactNode } from "react";

/** Without invitations the members page has no invite action. */
export function useInvites(): {
  action?: { label: string; onPress: () => void };
  dialog: ReactNode;
  pending: ReactNode;
} {
  return { dialog: null, pending: null };
}
