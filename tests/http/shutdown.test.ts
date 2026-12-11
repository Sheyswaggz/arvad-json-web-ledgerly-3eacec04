// Graceful shutdown: a stop signal lets in-flight requests on every listener finish within the timeout, ends event streams, stops
// the job runners alongside, then the worker and the pools in order; a second signal exits at once.
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { EventEmitter } from "node:events";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { afterEach, describe, expect, it } from "vitest";
import {
  createStreamTracker,
  drain,
  onStopSignals,
  type StopStep,
} from "../../src/shell/server/shutdown";

const servers: Server[] = [];
afterEach(() => {
  for (const s of servers.splice(0)) s.closeAllConnections();
});

/** A real HTTP server: /slow answers after `ms`, /events streams until closed; `arrived` settles once /slow has a request. */
async function start(ms: number) {
  const streams = createStreamTracker();
  const app = new Hono();
  let markArrived = () => {};
  const arrived = new Promise<void>((r) => (markArrived = r));
  app.get("/slow", async (c) => {
    markArrived();
    await new Promise((r) => setTimeout(r, ms));
    return c.text("done");
  });
  app.get("/events", () => {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("data: hello\n\n"));
      },
    });
    return streams.track(new Response(body, { headers: { "content-type": "text/event-stream" } }));
  });
  const server = await new Promise<Server>((resolve) => {
    const s = serve({ fetch: app.fetch, port: 0 }, () => resolve(s as Server)) as Server;
  });
  servers.push(server);
  return {
    server,
    streams,
    arrived,
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
  };
}

const step = (name: string, log: string[], ms = 0): StopStep => ({
  name,
  run: async () => {
    log.push(`${name} start`);
    await new Promise((r) => setTimeout(r, ms));
    log.push(`${name} end`);
  },
});

describe("drain", () => {
  it("lets a request in flight finish, stops accepting, then runs the steps in order", async () => {
    const { server, streams, url, arrived } = await start(300);
    const inFlight = fetch(`${url}/slow`);
    await arrived;
    const log: string[] = [];
    const drained = drain({
      servers: [server],
      streams,
      timeoutMs: 5_000,
      alongside: [step("jobs", log, 100)],
      after: [step("worker", log), step("pool", log)],
      log: (l) => log.push(l),
    });
    const res = await inFlight;
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("done");
    expect(await drained).toEqual({ forced: false, failed: [] });
    expect(log).toEqual([
      "jobs start",
      "jobs end",
      "worker start",
      "worker end",
      "pool start",
      "pool end",
    ]);
    await expect(fetch(`${url}/slow`)).rejects.toThrow();
  });

  it("ends open event streams so their connections close", async () => {
    const { server, streams, url } = await start(0);
    const res = await fetch(`${url}/events`);
    const reader = res.body!.getReader();
    expect(new TextDecoder().decode((await reader.read()).value)).toBe("data: hello\n\n");
    expect(streams.open).toBe(1);
    const started = Date.now();
    expect(
      await drain({
        servers: [server],
        streams,
        timeoutMs: 5_000,
        alongside: [],
        after: [],
      }),
    ).toEqual({ forced: false, failed: [] });
    expect(Date.now() - started).toBeLessThan(2_000);
    expect((await reader.read()).done).toBe(true);
    expect(streams.open).toBe(0);
  });

  it("closes a request still open at the timeout, and still runs every step", async () => {
    const { server, streams, url, arrived } = await start(10_000);
    const inFlight = fetch(`${url}/slow`).catch((e: unknown) => e);
    await arrived;
    const log: string[] = [];
    const started = Date.now();
    const result = await drain({
      servers: [server],
      streams,
      timeoutMs: 300,
      alongside: [],
      after: [step("pool", log)],
      log: () => undefined,
    });
    expect(result).toEqual({ forced: true, failed: [] });
    expect(Date.now() - started).toBeLessThan(2_000);
    expect(await inFlight).toBeInstanceOf(Error);
    expect(log).toEqual(["pool start", "pool end"]);
  });

  it("drains every listener: each finishes its request in flight, both stop accepting, and the steps run after both", async () => {
    const app = await start(300);
    const inbound = await start(150);
    const inFlight = [fetch(`${app.url}/slow`), fetch(`${inbound.url}/slow`)];
    await Promise.all([app.arrived, inbound.arrived]);
    const log: string[] = [];
    const drained = drain({
      servers: [app.server, inbound.server],
      streams: app.streams,
      timeoutMs: 5_000,
      alongside: [],
      after: [step("pool", log)],
      log: (l) => log.push(l),
    });
    for (const res of await Promise.all(inFlight)) expect(await res.text()).toBe("done");
    expect(await drained).toEqual({ forced: false, failed: [] });
    expect(log).toEqual(["pool start", "pool end"]);
    expect(app.server.listening).toBe(false);
    expect(inbound.server.listening).toBe(false);
    await expect(fetch(`${inbound.url}/slow`)).rejects.toThrow();
  });

  it("names a step that fails or runs past its time, and goes on to the next", async () => {
    const { server, streams } = await start(0);
    const log: string[] = [];
    const result = await drain({
      servers: [server],
      streams,
      timeoutMs: 100,
      alongside: [{ name: "jobs", run: () => new Promise(() => undefined) }],
      after: [
        { name: "worker", run: async () => Promise.reject(new Error("gone")) },
        step("pool", log),
      ],
      log: () => undefined,
    });
    expect(result).toEqual({ forced: false, failed: ["jobs", "worker"] });
    expect(log).toEqual(["pool start", "pool end"]);
  });
});

describe("onStopSignals", () => {
  it("drains once on the first signal and exits 0; a second signal exits at once", async () => {
    const target = new EventEmitter();
    const exits: number[] = [];
    let stops = 0;
    let finish = () => {};
    onStopSignals(
      () => {
        stops++;
        return new Promise<void>((r) => (finish = r));
      },
      (code) => exits.push(code),
      target as unknown as NodeJS.Process,
    );
    target.emit("SIGTERM");
    expect(stops).toBe(1);
    target.emit("SIGINT");
    expect(exits).toEqual([130]);
    finish();
    await new Promise((r) => setTimeout(r, 0));
    expect(exits).toEqual([130, 0]);
    expect(stops).toBe(1);
  });

  it("exits 1 when stopping throws", async () => {
    const target = new EventEmitter();
    const exits: number[] = [];
    onStopSignals(
      async () => Promise.reject(new Error("boom")),
      (code) => exits.push(code),
      target as unknown as NodeJS.Process,
    );
    target.emit("SIGINT");
    await new Promise((r) => setTimeout(r, 0));
    expect(exits).toEqual([1]);
  });
});
