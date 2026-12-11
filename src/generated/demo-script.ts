// Generated from the app definition; regenerate instead of editing.
import type { ShellContext } from "../shell/server/orpc";

/** Simulated people: each step runs as its person through a real procedure, `afterSeconds` after the demo session starts. */
export const DEMO_SCRIPT: readonly {
  afterSeconds: number;
  personId: string;
  run(ctx: ShellContext): Promise<unknown>;
}[] = [];
