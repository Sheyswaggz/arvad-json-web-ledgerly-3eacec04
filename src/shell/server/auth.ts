import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { magicLink } from "better-auth/plugins";
import { APP, AUTH } from "../../generated/config";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { authSchema } from "../../server/db/schema";
import { CLIENT_IP_HEADER } from "./cookies";
import type { AppMode } from "./env";
import type { Db } from "./runtime";

export function createAuth(opts: {
  db: Db;
  mode: AppMode;
  secret: string;
  origin: string;
  rateLimitMultiplier: number;
  /** Whether an account may be created for this email: the definition's sign-up policy, enforced on the server. */
  mayCreateUser: (email: string) => Promise<boolean>;
  /** An authentication email: held redacted in the outbox, delivered when the email adapter has its keys. */
  sendAuthEmail: (m: {
    kind: string;
    to: string;
    subject: string;
    text: string;
    path: string;
  }) => Promise<void>;
  /** After an account is created: a public sign-up gets its own workspace here. */
  afterUserCreated?: (user: { id: string; name: string; email: string }) => Promise<void>;
  /** Account deletion for apps that let people sign up; the check runs before anything is deleted. */
  beforeDeleteUser?: (userId: string) => Promise<void>;
  /** Keys for the OAuth providers that are live; only those the definition lists are used. */
  oauth?: Partial<Record<string, { clientId: string; clientSecret: string }>>;
}) {
  // Better Auth links are absolute on the app's origin; the email adapter takes an app path and adds the origin.
  const pathOf = (url: string) => {
    const u = new URL(url);
    return `${u.pathname}${u.search}`;
  };
  const m = opts.rateLimitMultiplier;
  return betterAuth({
    database: drizzleAdapter(opts.db, { provider: "pg", schema: authSchema }),
    secret: opts.secret,
    baseURL: opts.origin,
    basePath: "/api/auth",
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      sendResetPassword: ({ user, url }) =>
        opts.sendAuthEmail({
          kind: "auth.reset-password",
          to: user.email,
          subject: `Reset your ${APP.name} password`,
          text: "Someone asked to reset the password for this email. If it was you, open this link within an hour:",
          path: pathOf(url),
        }),
    },
    socialProviders: Object.fromEntries(
      AUTH.oauth.flatMap((p) =>
        opts.oauth?.[p]
          ? [[p, { ...opts.oauth[p], redirectURI: `${opts.origin}/api/auth/callback/${p}` }]]
          : [],
      ),
    ),
    // A verified email keeps its password when the person later signs in another way; Better Auth drops a password
    // set while the email was unverified, since anyone could have set it.
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: ({ user, url }) =>
        opts.sendAuthEmail({
          kind: "auth.verify-email",
          to: user.email,
          subject: `Confirm your email for ${APP.name}`,
          text: "Open this link to confirm this is your email:",
          path: pathOf(url),
        }),
    },
    plugins: AUTH.methods.includes("magic-link")
      ? [
          magicLink({
            sendMagicLink: ({ email, url }) =>
              opts.sendAuthEmail({
                kind: "auth.magic-link",
                to: email,
                subject: `Your ${APP.name} sign-in link`,
                text: "Open this link to sign in. It works once, within a few minutes:",
                path: pathOf(url),
              }),
          }),
        ]
      : [],
    telemetry: { enabled: false },
    user: opts.beforeDeleteUser
      ? { deleteUser: { enabled: true, beforeDelete: (user) => opts.beforeDeleteUser!(user.id) } }
      : undefined,
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            if (!(await opts.mayCreateUser(user.email.toLowerCase())))
              throw new APIError("FORBIDDEN", { message: "sign-up-closed" });
          },
          after: async (user) => {
            await opts.afterUserCreated?.({
              id: user.id,
              name: user.name,
              email: user.email.toLowerCase(),
            });
          },
        },
      },
    },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 100 * m,
      storage: "memory",
      customRules: {
        "/sign-in/email": { window: 10, max: 3 * m },
        "/sign-up/email": { window: 10, max: 3 * m },
      },
    },
    advanced: {
      ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] },
      cookiePrefix: opts.mode === "demo" ? "app_demo" : "app",
      cookies: {
        session_token: { name: opts.mode === "demo" ? "app_demo_session" : "app_session" },
      },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
