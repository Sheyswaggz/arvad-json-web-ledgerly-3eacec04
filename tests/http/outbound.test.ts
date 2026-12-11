// Outgoing requests to addresses the app does not choose reach only public hosts, after every redirect too.
import { afterEach, describe, expect, it, vi } from "vitest";
import { isPrivateAddress, OutboundRefused, safeFetch } from "../../src/shell/server/outbound";

describe("outgoing requests", () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([
    ["127.0.0.1", true],
    ["10.1.2.3", true],
    ["172.20.0.1", true],
    ["192.168.1.1", true],
    ["169.254.169.254", true],
    ["100.64.0.1", true],
    ["0.0.0.0", true],
    ["::1", true],
    ["::ffff:127.0.0.1", true],
    ["fd00::1", true],
    ["fe80::1", true],
    ["93.184.216.34", false],
    ["2606:4700::1111", false],
  ])("%s is private: %s", (address, expected) => {
    expect(isPrivateAddress(address)).toBe(expected);
  });

  it.each([
    "http://127.0.0.1/",
    "http://localhost:9/",
    "http://169.254.169.254/latest/meta-data",
    "http://[::1]/",
    "ftp://93.184.216.34/",
    "http://user:pass@93.184.216.34/",
  ])("refuses %s before it leaves", async (url) => {
    const spy = vi.spyOn(globalThis, "fetch");
    await expect(safeFetch(url)).rejects.toBeInstanceOf(OutboundRefused);
    expect(spy).not.toHaveBeenCalled();
  });

  it("checks a redirect's target again, and refuses one into the private network", async () => {
    const spy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(null, { status: 302, headers: { location: "http://10.0.0.5/admin" } }),
      );
    await expect(safeFetch("http://93.184.216.34/hook")).rejects.toBeInstanceOf(OutboundRefused);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("refuses a response over the size bound", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(new Uint8Array(2048)));
    await expect(
      safeFetch("http://93.184.216.34/big", {}, { maxBytes: 1024 }),
    ).rejects.toBeInstanceOf(OutboundRefused);
  });

  it("returns a public host's answer", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("ok", { status: 200 }));
    const res = await safeFetch("http://93.184.216.34/ok");
    expect(res.status).toBe(200);
    expect(new TextDecoder().decode(res.body)).toBe("ok");
  });
});
