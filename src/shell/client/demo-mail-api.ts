/** What a message is, as the demo mail names it (the server's `mailKindOf`). */
export type DemoMailKind =
  | "notification"
  | "digest"
  | "invitation"
  | "sign-in-link"
  | "password-reset"
  | "email-confirmation"
  | "text-message"
  | "webhook"
  | "message";

/** One message in the demo mail's list. */
export interface DemoMailSummary {
  id: string;
  channel: "email" | "sms" | "webhook";
  kind: DemoMailKind;
  /** The address, phone number or endpoint it went to. */
  recipient: string | null;
  /** The demo person the address belongs to, when it is one. */
  recipientName: string | null;
  subject: string;
  /** When it was sent, on the session's clock. */
  at: string;
  read: boolean;
}

/** The newest messages first, and how many of all the session's messages are unread. */
export interface DemoMailList {
  messages: DemoMailSummary[];
  unread: number;
}

/** One message as its recipient would read it. */
export interface DemoMailMessage extends DemoMailSummary {
  /** The text part, the text message or the webhook's JSON body. */
  text: string;
  /** An email's HTML part. */
  html: string | null;
  /** The link the message carries, absolute on the app's origin. */
  link: string | null;
}

/** The demo mail's query keys; a clock move or a write reloads the list, and with it the demo bar's count. */
export const DEMO_MAIL_KEY = ["demo-mail"] as const;
export const demoMailMessageKey = (id: string) => [...DEMO_MAIL_KEY, "message", id] as const;

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw Object.assign(new Error(`${res.status}`), { status: res.status });
  return (await res.json()) as T;
}

export const demoMailApi = {
  list: () => fetch("/api/demo/mail").then((r) => json<DemoMailList>(r)),
  message: (id: string) =>
    fetch(`/api/demo/mail/${encodeURIComponent(id)}`).then((r) => json<DemoMailMessage>(r)),
  markRead: (id: string) =>
    fetch(`/api/demo/mail/${encodeURIComponent(id)}/read`, {
      method: "POST",
    }).then((r) => json<{ unread: number }>(r)),
};

/** The policy every rendered email runs under: nothing loads but its own inline styles and data images. */
export const MAIL_FRAME_CSP =
  "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'";

/** Whether an email's link leads to the app's own origin; a link that does not parse leads nowhere. */
function onOrigin(href: string | null, origin: string): boolean {
  if (href === null) return false;
  try {
    return new URL(href, origin).origin === origin;
  } catch {
    return false;
  }
}

/**
 * The document a mail frame shows: the email's own HTML, parsed inert, with the policy first in its head. A link to
 * the app's origin opens in the demo's window; any other link is shown as text only, since the frame sends nobody
 * off the demo. The frame's sandbox runs no script whatever the email holds.
 */
export function mailFrameDocument(html: string, origin: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  for (const el of doc.querySelectorAll(
    "script, iframe, frame, object, embed, link, base, meta[http-equiv]",
  ))
    el.remove();
  const policy = doc.createElement("meta");
  policy.httpEquiv = "Content-Security-Policy";
  policy.content = MAIL_FRAME_CSP;
  doc.head.prepend(policy);
  for (const a of doc.querySelectorAll("a")) {
    if (onOrigin(a.getAttribute("href"), origin)) {
      a.setAttribute("target", "_top");
      a.setAttribute("rel", "noopener");
    } else {
      a.removeAttribute("href");
      a.removeAttribute("target");
    }
  }
  return `<!doctype html>${doc.documentElement.outerHTML}`;
}
