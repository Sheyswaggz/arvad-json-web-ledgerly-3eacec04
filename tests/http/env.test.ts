// The server's environment: a demo alone signs with a secret made at boot, production never runs the demo tools,
// webhook secrets come from HOOK_* variables, and the inbound listener needs a port and a host of its own.
import { describe, expect, it } from "vitest";
import { readEnv } from "../../src/shell/server/env";

const PRODUCTION = {
  DATABASE_URL: "postgres://app@localhost/app",
  BETTER_AUTH_SECRET: "s".repeat(32),
};

describe("readEnv", () => {
  it("gives a demo without BETTER_AUTH_SECRET a random secret, different at every boot", () => {
    const first = readEnv({ APP_MODES: "demo" }).authSecret;
    const second = readEnv({ APP_MODES: "demo" }).authSecret;
    expect(first).toMatch(/^[0-9a-f]{64}$/);
    expect(second).not.toBe(first);
    // The empty value .env.example ships counts as unset.
    expect(readEnv({ APP_MODES: "demo", BETTER_AUTH_SECRET: "" }).authSecret).toMatch(
      /^[0-9a-f]{64}$/,
    );
  });

  it("keeps a configured secret, and refuses production without one", () => {
    expect(readEnv({ APP_MODES: "demo", BETTER_AUTH_SECRET: "x".repeat(40) }).authSecret).toBe(
      "x".repeat(40),
    );
    expect(() =>
      readEnv({
        APP_MODES: "production",
        DATABASE_URL: PRODUCTION.DATABASE_URL,
      }),
    ).toThrow(/BETTER_AUTH_SECRET/);
    expect(() =>
      readEnv({
        APP_MODES: "production,demo",
        DATABASE_URL: PRODUCTION.DATABASE_URL,
        BETTER_AUTH_SECRET: "",
      }),
    ).toThrow(/BETTER_AUTH_SECRET/);
  });

  it("turns the demo tools on only in a demo alone", () => {
    expect(readEnv({ APP_MODES: "demo", DEMO_TOOLS: "1" }).demo.tools).toBe(true);
    expect(readEnv({ APP_MODES: "demo" }).demo.tools).toBe(false);
    expect(
      readEnv({ APP_MODES: "production,demo", DEMO_TOOLS: "1", ...PRODUCTION }).demo.tools,
    ).toBe(false);
    expect(readEnv({ APP_MODES: "production", DEMO_TOOLS: "1", ...PRODUCTION }).demo.tools).toBe(
      false,
    );
  });

  it("reads an empty value, as .env.example ships most of them, as unset", () => {
    const env = readEnv({
      APP_MODES: "",
      APP_ORIGIN: "",
      STORAGE_DIR: "",
      SMTP_URL: "",
      MAIL_FROM: "",
      DATABASE_URL: "",
      DEMO_MAX_SESSIONS: "",
      RATE_LIMIT_MULTIPLIER: "",
      SHUTDOWN_TIMEOUT_MS: "",
    });
    expect(env.modes).toEqual(["demo"]);
    expect(env.origin).toBe("http://localhost:3000");
    expect(env.storageDir).toBe(`${process.cwd()}/storage`);
    expect(env.adapters.smtpUrl).toBeNull();
    expect(env.adapters.mailFrom).toBe("no-reply@localhost");
    expect(env.databaseUrl).toBeNull();
    expect(env.demo.maxSessions).toBe(50);
    expect(env.rateLimitMultiplier).toBe(1);
    expect(env.shutdownTimeoutMs).toBe(10_000);
    expect(() =>
      readEnv({ APP_MODES: "production", DATABASE_URL: "", BETTER_AUTH_SECRET: "s".repeat(32) }),
    ).toThrow(/DATABASE_URL/);
  });

  it("reads the shutdown timeout and refuses one that is not a number of milliseconds", () => {
    expect(readEnv({ APP_MODES: "demo" }).shutdownTimeoutMs).toBe(10_000);
    expect(readEnv({ APP_MODES: "demo", SHUTDOWN_TIMEOUT_MS: "2500" }).shutdownTimeoutMs).toBe(
      2500,
    );
    expect(() => readEnv({ APP_MODES: "demo", SHUTDOWN_TIMEOUT_MS: "soon" })).toThrow(
      /SHUTDOWN_TIMEOUT_MS/,
    );
    expect(() => readEnv({ APP_MODES: "demo", SHUTDOWN_TIMEOUT_MS: "-1" })).toThrow(
      /SHUTDOWN_TIMEOUT_MS/,
    );
  });

  it("reads every HOOK_* variable's secrets, several separated by spaces, and leaves an empty one out", () => {
    const one = "a".repeat(32);
    const two = "b".repeat(40);
    const env = readEnv({
      APP_MODES: "demo",
      HOOK_REPORTS_SECRET: one,
      HOOK_LINEAR: ` ${one}  ${two} `,
      HOOK_EMPTY: "",
      HOOK_lower: one,
      NOT_A_HOOK: one,
    });
    expect(env.hookSecrets).toEqual({ HOOK_REPORTS_SECRET: [one], HOOK_LINEAR: [one, two] });
    expect(readEnv({ APP_MODES: "demo" }).hookSecrets).toEqual({});
  });

  it("refuses a HOOK_* secret under 32 characters, so a placeholder never ships", () => {
    expect(() => readEnv({ APP_MODES: "demo", HOOK_REPORTS_SECRET: "changeme" })).toThrow(
      /HOOK_REPORTS_SECRET: each secret must be at least 32 characters/,
    );
    expect(() =>
      readEnv({ APP_MODES: "demo", HOOK_REPORTS_SECRET: `${"a".repeat(32)} short` }),
    ).toThrow(/HOOK_REPORTS_SECRET/);
  });

  it("has no inbound listener unless INBOUND_PORT and INBOUND_ORIGIN are both set", () => {
    expect(readEnv({ APP_MODES: "production", ...PRODUCTION }).inbound).toBeNull();
    expect(
      readEnv({ APP_MODES: "production", ...PRODUCTION, INBOUND_PORT: "", INBOUND_ORIGIN: "" })
        .inbound,
    ).toBeNull();
    expect(
      readEnv({
        APP_MODES: "production",
        ...PRODUCTION,
        APP_ORIGIN: "https://app.example.com",
        PORT: "3511",
        INBOUND_PORT: "3512",
        INBOUND_ORIGIN: "https://hooks.example.com/",
      }),
    ).toMatchObject({
      port: 3511,
      inbound: { port: 3512, origin: "https://hooks.example.com" },
    });
    for (const half of [{ INBOUND_PORT: "3512" }, { INBOUND_ORIGIN: "https://hooks.example.com" }])
      expect(() => readEnv({ APP_MODES: "production", ...PRODUCTION, ...half })).toThrow(
        /set together/,
      );
  });

  it("refuses an inbound listener on the app's host name, on the app's port, outside production, or with a path", () => {
    const base = {
      APP_MODES: "production",
      ...PRODUCTION,
      APP_ORIGIN: "https://app.example.com",
      PORT: "3511",
      INBOUND_PORT: "3512",
    };
    // Browsers send a host's cookies to every port on it, so another port alone is refused.
    expect(() => readEnv({ ...base, INBOUND_ORIGIN: "https://app.example.com:3512" })).toThrow(
      /host name other than APP_ORIGIN's/,
    );
    expect(() =>
      readEnv({ ...base, INBOUND_PORT: "3511", INBOUND_ORIGIN: "https://hooks.example.com" }),
    ).toThrow(/differ from PORT/);
    expect(() => readEnv({ ...base, INBOUND_ORIGIN: "https://hooks.example.com/inbound" })).toThrow(
      /no path/,
    );
    expect(() => readEnv({ ...base, INBOUND_ORIGIN: "hooks.example.com" })).toThrow(/origin/);
    expect(() =>
      readEnv({ ...base, INBOUND_PORT: "70000", INBOUND_ORIGIN: "https://hooks.example.com" }),
    ).toThrow(/port number/);
    expect(() =>
      readEnv({
        APP_MODES: "demo",
        INBOUND_PORT: "3512",
        INBOUND_ORIGIN: "https://hooks.example.com",
      }),
    ).toThrow(/production only/);
  });
});
