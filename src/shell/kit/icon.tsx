import * as Icons from "@app/ds/icons";
import type { ComponentType } from "react";

const pascal = (id: string) =>
  id.replace(/(^|-)([a-z0-9])/g, (_, __, c: string) => c.toUpperCase());

/** Whether the design system has an icon for a semantic icon id. */
export const hasIcon = (id: string) => `${pascal(id)}Icon` in Icons;

/** The design system's icon for a semantic icon id (`list` → ListIcon); decorative unless labelled. */
export function AppIcon({ id, size }: { id: string; size?: "sm" | "md" | "lg" }) {
  const Icon = (Icons as unknown as Record<string, ComponentType<{ size?: string }>>)[
    `${pascal(id)}Icon`
  ];
  return Icon ? <Icon size={size} /> : null;
}
