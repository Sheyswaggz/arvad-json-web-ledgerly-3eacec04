import { ORPCError, onError } from "@orpc/server";
import { SimpleCsrfProtectionHandlerPlugin } from "@orpc/server/plugins";
import { RPCHandler } from "@orpc/server/fetch";
import { Hono } from "hono";
import { appRouter } from "../../generated/router";
import { resolveAccess } from "./access";
import type { Auth } from "./auth";
import { CLIENT_IP_HEADER, WORKSPACE_HEADER } from "./cookies";
import { mountFiles, type FileStore } from "./files";
import { createRuntimeContext, type ModeServices } from "./runtime";

/** Set only by the demo worker, never from the request. */
export interface ModeBindings {
  demoSessionId?: string;
}

/** One mode's API: Better Auth under /api/auth, capabilities, files, and every procedure under /rpc. Inbound webhooks are served by the inbound listener (inbound.ts), never here. */
export function createModeApp(
  services: ModeServices,
  auth: Auth,
  store: FileStore,
  providers: readonly string[] = [],
) {
  const rpc = new RPCHandler(appRouter, {
    plugins: [new SimpleCsrfProtectionHandlerPlugin()],
    // Unexpected errors go to the server's own log; the client sees only a typed 500.
    clientInterceptors: [
      onError((error) => {
        if (!(error instanceof ORPCError) || error.status >= 500) console.error("rpc:", error);
      }),
    ],
  });
  // Module server code and jobs store files where uploads go: one store per mode.
  services.files ??= store;
  const app = new Hono<{ Bindings: ModeBindings }>();
  app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));
  app.get("/api/shell/capabilities", (c) => c.json(services.adapters.capabilities()));
  // The OAuth providers a person can sign in with here: listed by the definition and given keys by the operator.
  app.get("/api/shell/providers", (c) => c.json({ providers }));
  const files = new Hono();
  mountFiles(files, services.db, auth, store, services.now);
  app.route("/", files);
  app.use("/rpc/*", async (c, next) => {
    const session = await auth.api.getSession({ headers: c.req.raw.headers });
    const user = session
      ? { id: session.user.id, name: session.user.name, email: session.user.email }
      : null;
    const access = user
      ? await resolveAccess(services.db, user, c.req.header(WORKSPACE_HEADER) ?? null)
      : null;
    const scope = {
      workspaceId: access?.workspaceId ?? "",
      demoSessionId: c.env?.demoSessionId ?? null,
    };
    const rt = createRuntimeContext(
      services,
      scope,
      user,
      access,
      c.req.header(CLIENT_IP_HEADER) ?? "unknown",
    );
    const push = {
      subscribe: (lastEventId: string | undefined, signal: AbortSignal | undefined) =>
        services.push.subscribe(scope, lastEventId, signal),
    };
    const { matched, response } = await rpc.handle(c.req.raw, {
      prefix: "/rpc",
      context: { rt, push },
    });
    if (matched) {
      const out = c.newResponse(response.body, response);
      out.headers.set("cache-control", "private, no-store");
      out.headers.set("vary", "Cookie");
      return out;
    }
    await next();
  });
  return app;
}
