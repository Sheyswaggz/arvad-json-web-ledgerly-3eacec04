// A real HTTP listener on a free loopback port, as main.ts serves each app, for tests that go through the socket.
import { serve } from "@hono/node-server";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { ServerEnv } from "../../src/shell/server/env";

/** A listener's address and how to stop it. */
export interface Listener {
  /** `http://127.0.0.1:<port>`. */
  url: string;
  server: Server;
  close: () => Promise<void>;
}

/** Serves `fetch` on a free port of 127.0.0.1. */
export async function listen(
  fetch: (req: Request) => Response | Promise<Response>,
): Promise<Listener> {
  const server = await new Promise<Server>((resolve) => {
    const s = serve({ fetch, port: 0, hostname: "127.0.0.1" }, () =>
      resolve(s as Server),
    ) as Server;
  });
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    server,
    close: () =>
      new Promise<void>((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
}

/**
 * The environment of a production server with the inbound listener on, trusting one proxy hop, so each test names
 * its sender's address in X-Forwarded-For.
 */
export const inboundEnv = (rateLimitMultiplier = 1): ServerEnv =>
  ({
    modes: ["production"],
    origin: "https://app.example",
    port: 3000,
    inbound: { port: 3001, origin: "https://hooks.example" },
    hookSecrets: {},
    trustedProxyHops: 1,
    rateLimitMultiplier,
  }) as unknown as ServerEnv;
