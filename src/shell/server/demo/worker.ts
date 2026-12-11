import { PGlite } from "@electric-sql/pglite";
import { asc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { Hono } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { randomBytes } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parentPort, workerData, type Transferable } from "node:worker_threads";
import { PgBoss, fromPglite } from "pg-boss";
import * as schema from "../../../server/db/schema";
import { DEMO_PEOPLE } from "../../../../seed/demo";
import { DEMO_SCRIPT } from "../../../generated/demo-script";
import { JOB_HANDLERS } from "../../../generated/jobs";
import { cronTimes, runJobIn, startJobs, type JobHandler } from "../jobs";
import { createAuth } from "../auth";
import { CLIENT_IP_HEADER, cookieOptions, DEMO_SESSION_COOKIE } from "../cookies";
import { modeSecret, type ServerEnv } from "../env";
import { createModeApp, type ModeBindings } from "../http";
import { createDemoPush } from "../push";
import { resolveAccess } from "../access";
import { createAdapters } from "../adapters";
import { setRateMultiplier } from "../rates";
import { createRuntimeContext, type ModeServices } from "../runtime";
import {
  admission,
  capRows,
  countRows,
  createMemoryGuard,
  createSignupLimiter,
  sessionFileStore,
  type Admission,
  type BusyAnswer,
} from "./caps";
import {
  createSessionClock,
  DEMO_BOOT_INSTANT,
  moveMs,
  type DueItem,
  type SessionClock,
} from "./clock";
import type { ForwardedRequest, ForwardedResponse, HostMessage } from "./protocol";
import { fromForwarded } from "./protocol";
import { DEMO_PASSWORD, buildSeed } from "./seed";
import { copySeed, dropSchema, schemaOf, SEED_SCHEMA } from "./sessions";
import { demoMailRoutes } from "./mail";
import { demoToolsRoutes, tableRowsSql, type TableRows } from "./tools";

const { env, migrationsDir } = workerData as { env: ServerEnv; migrationsDir: string };
// The worker runs the demo's API in a module instance of its own, so it scales its own per-class limits.
setRateMultiplier(env.rateLimitMultiplier);
const migrations = readdirSync(migrationsDir)
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((f) => readFileSync(join(migrationsDir, f), "utf8"));

const pg = await PGlite.create();
await buildSeed(pg, migrations);
const db = drizzle(pg, { schema });

/** Every table of a session's copy (the seed's), and the rows a fresh copy holds: the row cap counts past them. */
const SEED_TABLES = (
  await pg.query<{ t: string }>(
    "select tablename as t from pg_tables where schemaname = $1 order by tablename",
    [SEED_SCHEMA],
  )
).rows.map((r) => r.t);
/** Rows per table in the schema the search_path names: the session's, inside the request queue. */
const tableRows = async (): Promise<TableRows[]> =>
  (await pg.query<TableRows>(tableRowsSql(SEED_TABLES))).rows;
const SEED_ROWS_HELD = await pg.transaction(async (tx) => {
  await tx.exec(`set local search_path to "${SEED_SCHEMA}"`);
  return (await tx.query<TableRows>(tableRowsSql(SEED_TABLES))).rows.reduce(
    (n, t) => n + t.rows,
    0,
  );
});

interface DemoSession {
  lastSeen: number;
  clock: SessionClock;
  /** The demo mail's messages the visitor has opened. */
  opened: Set<string>;
  /** A person's password after a reset link set a new one: the demo's sign-in as them uses it. */
  passwords: Map<string, string>;
}
const sessions = new Map<string, DemoSession>();

/** The session whose work holds the request queue; module code, adapters, jobs and uploads read its clock and files. */
let active: string | null = null;
/** Requests each session has in flight; memory eviction never takes a session serving one. */
const serving = new Map<string, number>();
async function serve<T>(sid: string, fn: () => Promise<T>): Promise<T> {
  serving.set(sid, (serving.get(sid) ?? 0) + 1);
  try {
    return await fn();
  } finally {
    const left = serving.get(sid)! - 1;
    if (left > 0) serving.set(sid, left);
    else serving.delete(sid);
  }
}
const now = () =>
  new Date(
    active === null ? DEMO_BOOT_INSTANT : (sessions.get(active)?.clock.now() ?? DEMO_BOOT_INSTANT),
  );

let counter = 0;
const push = createDemoPush();
const newId = (prefix: string) => `${prefix}-d${(++counter).toString().padStart(6, "0")}`;
const services: ModeServices = {
  mode: "demo" as const,
  // Module code, jobs and scripted steps write through here, so each write is checked against the session's row cap.
  db: capRows(db, {
    maxRows: env.demo.maxRows,
    baseline: SEED_ROWS_HELD,
    count: (tx) => countRows(tx, SEED_TABLES),
  }),
  now,
  newId,
  push: push.hub,
  adapters: createAdapters("demo", db, {}, newId),
};
const auth = createAuth({
  db,
  mode: "demo",
  secret: modeSecret(env.authSecret, "demo"),
  origin: env.origin,
  rateLimitMultiplier: env.rateLimitMultiplier,
  // The demo's people are seeded; nobody signs up in a demo.
  mayCreateUser: async () => false,
  sendAuthEmail: (m) =>
    services.adapters.send(
      {
        adapter: "email",
        kind: m.kind,
        recipient: m.to,
        payload: { subject: m.subject, text: m.text, path: m.path },
        redact: true,
      },
      { workspaceId: null, now: services.now() },
    ),
});
// Demo uploads stay in this worker's memory, within each session's cap, and go with Reset or eviction.
const uploads = sessionFileStore(env.demo.maxUploadBytes, () => active);
const modeApp = createModeApp(services, auth, uploads.store);

/** A schema that holds no table: a request without a demo session resolves nothing. */
const NO_SESSION_SCHEMA = "demo_none";
await pg.exec(`create schema "${NO_SESSION_SCHEMA}"`);

/**
 * Requests and job handlers run one at a time: a session's search_path is state of PGlite's one
 * connection. A streamed response leaves the queue once its headers are ready.
 */
let queue: Promise<unknown> = Promise.resolve();
function exclusive<T>(sid: string | null, fn: () => Promise<T>): Promise<T> {
  const run = async () => {
    await pg.exec(`set search_path to "${sid ? schemaOf(sid) : NO_SESSION_SCHEMA}"`);
    active = sid;
    return fn();
  };
  const result = queue.then(run, run);
  queue = result.catch(() => undefined);
  return result;
}

// pg-boss carries only the jobs an API enqueues; each runs in the session whose request wrote the record.
const boss = new PgBoss({ db: fromPglite(pg), schema: "pgboss" });
boss.on("error", (e: Error) => console.error("demo jobs:", e.message));
await boss.start();
await startJobs(
  boss,
  services,
  JOB_HANDLERS.filter((j) => j.cron === null),
  async () => [],
  (data) => ({
    workspaceId: data.workspaceId,
    demoSessionId: data.demoSessionId,
    enter: (fn) => exclusive(data.demoSessionId, fn),
  }),
);
services.enqueue = (queue, data) => boss.send(queue, data);

/** A scheduled job's run in every workspace of one session. */
async function runScheduled(sid: string, job: JobHandler) {
  if (!sessions.has(sid)) return;
  const workspaces = await exclusive(sid, () =>
    db
      .select({ id: schema.shellWorkspace.id })
      .from(schema.shellWorkspace)
      .orderBy(asc(schema.shellWorkspace.id)),
  );
  for (const w of workspaces)
    await runJobIn(services, job, {
      workspaceId: w.id,
      demoSessionId: sid,
      enter: (fn) => exclusive(sid, fn),
    });
}

/** A scripted step, run as its person through the same procedures a visitor calls. */
async function runStep(sid: string, step: (typeof DEMO_SCRIPT)[number]) {
  const person = DEMO_PEOPLE.find((p) => p.id === step.personId)!;
  await exclusive(sid, async () => {
    if (!sessions.has(sid)) return;
    const user = { id: person.id, name: person.name, email: person.email };
    const access = await resolveAccess(db, user, null);
    if (!access) return;
    const scope = { workspaceId: access.workspaceId, demoSessionId: sid };
    const rt = createRuntimeContext(services, scope, user, access, "demo-script");
    await step.run({
      rt,
      push: { subscribe: () => push.hub.subscribe(scope, undefined, undefined) },
    });
  });
}

/**
 * What falls due on one session's clock: scripted steps at their offset from the boot instant, then each
 * scheduled job at the instants its cron names, in the order JOB_HANDLERS lists them.
 */
const scheduled = JOB_HANDLERS.filter((j) => j.cron !== null);
const dueIn =
  (sid: string) =>
  (after: number, until: number): DueItem[] => [
    ...DEMO_SCRIPT.flatMap((step, i) => {
      const at = DEMO_BOOT_INSTANT + step.afterSeconds * 1000;
      return at > after && at <= until
        ? [{ at, id: `script.${i}`, run: () => runStep(sid, step) }]
        : [];
    }),
    ...scheduled.flatMap((job) =>
      cronTimes(job.cron!, after, until).map((at) => ({
        at,
        id: job.id,
        run: () => runScheduled(sid, job),
      })),
    ),
  ];

if (env.demo.clock === "realtime")
  setInterval(() => {
    for (const s of sessions.values()) void s.clock.catchUp();
  }, 1000).unref();

function evict(sid: string) {
  const s = sessions.get(sid);
  if (!s) return;
  sessions.delete(sid);
  s.clock.reset();
  push.drop(sid);
  uploads.drop(sid);
  void exclusive(null, () => dropSchema(pg, schemaOf(sid)));
}

/** The worker thread's own memory (in a worker, `rss` is the whole process's; the heap and external memory are the thread's). */
const memory = createMemoryGuard({
  capMb: env.demo.maxRssMb,
  measure: () => {
    const m = process.memoryUsage();
    return m.heapTotal + m.external;
  },
  sessions: () => [...sessions].map(([sid, s]) => [sid, s.lastSeen] as const),
  keep: () => new Set(serving.keys()),
  evict,
});
setInterval(() => void memory.check(), 5_000).unref();

const signups = createSignupLimiter(env.demo.signupsPerIpHour * env.rateLimitMultiplier);
const admissionFor = (ip: string): Admission =>
  admission({
    lastSeen: [...sessions.values()].map((s) => s.lastSeen),
    maxSessions: env.demo.maxSessions,
    idleEvictMs: env.demo.idleEvictMinutes * 60_000,
    pressure: memory.pressure().over,
    signupWaitMs: signups.waitMs(ip),
    now: Date.now(),
  });

async function startSession(): Promise<string> {
  const sid = randomBytes(8).toString("hex");
  await copySeed(pg, schemaOf(sid), migrations);
  const clock = createSessionClock({ realtime: env.demo.clock === "realtime", due: dueIn(sid) });
  sessions.set(sid, { lastSeen: Date.now(), clock, opened: new Set(), passwords: new Map() });
  // A new copy is the largest step in memory, so the guard measures right after it; the new session is kept.
  await serve(sid, async () => void memory.check());
  void clock.catchUp();
  return sid;
}

const app = new Hono<{ Bindings: ModeBindings }>();
const clientIp = (req: Request) => req.headers.get(CLIENT_IP_HEADER) ?? "unknown";
app.get("/api/demo/state", (c) => {
  const sid = getCookie(c, DEMO_SESSION_COOKIE);
  const started = !!sid && sessions.has(sid);
  c.header("cache-control", "no-store");
  return c.json({
    started,
    people: DEMO_PEOPLE.map(({ id, name, role }) => ({ id, name, role })),
    // Whether this visitor could start a session now: the busy page reads it on load.
    admission: started ? { open: true } : admissionFor(clientIp(c.req.raw)),
    tools: env.demo.tools,
  });
});
app.post("/api/demo/start", async (c) => {
  const ip = clientIp(c.req.raw);
  const admitted = admissionFor(ip);
  if (!admitted.open) {
    c.header("retry-after", String(admitted.retryAfterSeconds));
    c.header("cache-control", "no-store");
    const body: BusyAnswer = {
      error: "demo-busy",
      reason: admitted.reason,
      retryAfterSeconds: admitted.retryAfterSeconds,
    };
    return c.json(body, admitted.reason === "signups" ? 429 : 503);
  }
  signups.record(ip);
  setCookie(c, DEMO_SESSION_COOKIE, await startSession(), cookieOptions(env.origin));
  return c.json({ ok: true });
});
app.post("/api/demo/reset", async (c) => {
  const sid = c.env.demoSessionId!;
  const { clock, opened, passwords } = sessions.get(sid)!;
  opened.clear();
  passwords.clear();
  push.reset(sid);
  uploads.drop(sid);
  clock.reset();
  await copySeed(pg, schemaOf(sid), migrations, true);
  await pg.exec(`set search_path to "${schemaOf(sid)}"`);
  void clock.catchUp();
  return c.json({ ok: true });
});
app.post("/api/demo/sign-in", async (c) => {
  const { personId } = await c.req.json<{ personId: string }>();
  const person = DEMO_PEOPLE.find((p) => p.id === personId);
  if (!person) return c.json({ error: "unknown-person" }, 400);
  const password = sessions.get(c.env.demoSessionId!)?.passwords.get(person.id) ?? DEMO_PASSWORD;
  const { headers } = await auth.api.signInEmail({
    body: { email: person.email, password },
    returnHeaders: true,
  });
  return new Response(JSON.stringify({ ok: true }), {
    headers: [
      ["content-type", "application/json"],
      ...[...headers].filter(([k]) => k === "set-cookie"),
    ],
  });
});
app.route(
  "/",
  demoToolsRoutes(env.demo.tools, async (sid) => {
    const tables = await tableRows();
    return {
      sessionId: sid,
      now: new Date(sessions.get(sid)!.clock.now()).toISOString(),
      tables,
      rows: {
        added: tables.reduce((n, t) => n + t.rows, 0) - SEED_ROWS_HELD,
        max: env.demo.maxRows,
      },
      uploads: { bytes: uploads.used(sid), max: env.demo.maxUploadBytes },
    };
  }),
);
/**
 * A reset link from the demo mail signs its person in once the new password is set, as a magic link does; the demo's
 * own sign-in as them then uses that password. Better Auth checks the token; a refused reset is answered as it is.
 */
app.post("/api/auth/reset-password", async (c) => {
  const sid = c.env.demoSessionId!;
  const body = (await c.req.raw
    .clone()
    .json()
    .catch(() => null)) as { token?: unknown; newPassword?: unknown } | null;
  const token = typeof body?.token === "string" ? body.token : null;
  const [owner] = token
    ? await db
        .select({ id: schema.user.id, email: schema.user.email })
        .from(schema.verification)
        .innerJoin(schema.user, eq(schema.user.id, schema.verification.value))
        .where(eq(schema.verification.identifier, `reset-password:${token}`))
    : [];
  const res = await modeApp.fetch(c.req.raw, c.env);
  if (!res.ok || !owner || typeof body?.newPassword !== "string") return res;
  sessions.get(sid)?.passwords.set(owner.id, body.newPassword);
  const { headers } = await auth.api.signInEmail({
    body: { email: owner.email, password: body.newPassword },
    returnHeaders: true,
  });
  const out = new Response(res.body, res);
  for (const cookie of headers.getSetCookie()) out.headers.append("set-cookie", cookie);
  return out;
});
app.route(
  "/",
  demoMailRoutes({ db, origin: env.origin, opened: (sid) => sessions.get(sid)!.opened }),
);
app.route("/", modeApp);

const json = (status: number, body: unknown): Omit<ForwardedResponse, "id"> => ({
  status,
  headers: [["content-type", "application/json"]],
  body: new TextEncoder().encode(JSON.stringify(body)).buffer as ArrayBuffer,
});

/**
 * The demo tools move the visitor's own session clock, running every job and step due on the way. Outside
 * the request queue, since what the move runs takes the queue itself; the response waits for it.
 */
async function advance(sid: string, req: Request) {
  const clock = sessions.get(sid)!.clock;
  const ms = moveMs(clock.now(), await req.json().catch(() => null));
  if (ms === null) return json(400, { error: "bad-move" });
  const ran = await clock.advance(ms);
  return json(200, { now: new Date(clock.now()).toISOString(), ran });
}

const sessionOf = (cookie: string | null) =>
  new RegExp(`(?:^|;\\s*)${DEMO_SESSION_COOKIE}=([a-z0-9]{16})`).exec(cookie ?? "")?.[1];

const OPEN_PATHS = new Set(["/api/demo/start", "/api/demo/state"]);
async function handle(f: ForwardedRequest): Promise<Omit<ForwardedResponse, "id">> {
  const req = fromForwarded(f);
  const sid = sessionOf(req.headers.get("cookie"));
  const path = new URL(req.url).pathname;
  const session = sid === undefined ? undefined : sessions.get(sid);
  if (!session && path === "/api/auth/get-session") return json(200, null);
  if (!session && !OPEN_PATHS.has(path)) return json(409, { error: "no-demo-session" });
  if (session) session.lastSeen = Date.now();
  if (!session) return respond(null, req);
  if (path === "/api/demo/clock/advance" && req.method === "POST")
    return serve(sid!, () => advance(sid!, req));
  return serve(sid!, () => respond(sid!, req));
}

function respond(sid: string | null, req: Request): Promise<Omit<ForwardedResponse, "id">> {
  return exclusive(sid, async () => {
    const res = await app.fetch(req, { demoSessionId: sid ?? undefined });
    const headers = [...res.headers];
    if (res.body && res.headers.get("content-type")?.startsWith("text/event-stream")) {
      return { status: res.status, headers, body: res.body };
    }
    return { status: res.status, headers, body: await res.arrayBuffer() };
  });
}

setInterval(() => {
  const cutoff = Date.now() - env.demo.idleEvictMinutes * 60_000;
  for (const [sid, s] of sessions) if (s.lastSeen < cutoff && !serving.has(sid)) evict(sid);
}, 60_000).unref();

parentPort!.on("message", async (m: HostMessage) => {
  if (m.kind === "now") {
    const session = sessions.get(sessionOf(m.cookie) ?? "");
    const at = session ? session.clock.now() : DEMO_BOOT_INSTANT;
    parentPort!.postMessage({ kind: "now", id: m.id, now: new Date(at).toISOString() });
    return;
  }
  if (m.kind === "pressure") {
    parentPort!.postMessage({ kind: "pressure", id: m.id, ...memory.pressure() });
    return;
  }
  const f = m.request;
  const res = await handle(f).catch((e: unknown) => json(500, { error: String(e) }));
  // lib.dom and @types/node declare ReadableStream separately; the body is Node's web stream, which worker_threads transfers.
  const transfer = [res.body as Transferable];
  parentPort!.postMessage({ kind: "response", id: f.id, ...res }, transfer);
});
parentPort!.postMessage({ kind: "ready" });
