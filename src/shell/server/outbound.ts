import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/** Why an outgoing request was refused before it left. */
export class OutboundRefused extends Error {}

const MAX_REDIRECTS = 3;

/** Whether an address is one an outgoing request must never reach: this host, a private network, or link-local. */
export function isPrivateAddress(address: string): boolean {
  if (isIP(address) === 4) {
    const [a, b] = address.split(".").map(Number) as [number, number];
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) || // carrier-grade NAT
      (a === 169 && b === 254) || // link-local, cloud metadata
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 198 && (b === 18 || b === 19)) || // benchmarking
      a >= 224 // multicast and reserved
    );
  }
  const v6 = address.toLowerCase().replace(/^\[|\]$/g, "");
  if (v6 === "::" || v6 === "::1") return true;
  const mapped = v6.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isPrivateAddress(mapped[1]!);
  return /^(fc|fd|fe8|fe9|fea|feb|ff)/.test(v6);
}

/** Every address a host name resolves to must be public; one private answer refuses the whole request. */
async function assertPublic(url: URL): Promise<void> {
  if (url.protocol !== "https:" && url.protocol !== "http:")
    throw new OutboundRefused(`scheme ${url.protocol}`);
  if (url.username || url.password) throw new OutboundRefused("credentials in the URL");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host)
    ? [host]
    : (await lookup(host, { all: true, verbatim: true })).map((a) => a.address);
  if (!addresses.length || addresses.some(isPrivateAddress))
    throw new OutboundRefused(`private address for ${url.hostname}`);
}

/**
 * fetch for addresses the app does not choose (webhook endpoints, link previews): http or https to public
 * addresses only, each redirect checked again, bounded in time and size. DNS is checked before connecting, so a
 * name that changes its answer between the check and the connection is the remaining gap; the deploy's egress
 * rules close it.
 */
export async function safeFetch(
  input: string,
  init: RequestInit = {},
  limits: { timeoutMs?: number; maxBytes?: number } = {},
): Promise<{ status: number; headers: Headers; body: Uint8Array }> {
  const timeoutMs = limits.timeoutMs ?? 10_000;
  const maxBytes = limits.maxBytes ?? 1_000_000;
  let url = new URL(input);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertPublic(url);
    const res = await fetch(url, {
      ...init,
      redirect: "manual",
      signal: AbortSignal.timeout(timeoutMs),
    });
    const location = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && location) {
      url = new URL(location, url);
      continue;
    }
    const reader = res.body?.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const next = await reader?.read();
      if (!next || next.done) break;
      size += next.value.length;
      if (size > maxBytes) {
        await reader?.cancel();
        throw new OutboundRefused(`response over ${maxBytes} bytes`);
      }
      chunks.push(next.value);
    }
    const body = new Uint8Array(size);
    let at = 0;
    for (const c of chunks) {
      body.set(c, at);
      at += c.length;
    }
    return { status: res.status, headers: res.headers, body };
  }
  throw new OutboundRefused(`more than ${MAX_REDIRECTS} redirects`);
}
