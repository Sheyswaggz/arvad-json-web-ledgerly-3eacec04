import { QueryClient } from "@tanstack/react-query";
import { afterEach, describe, expect, it } from "vitest";
import { familyKey, orpc, queryKeyOf, scopeKey, setQueryScope } from "./rpc";

const scope = { mode: "demo", workspaceId: "ws-a", userId: "u-1" };

afterEach(() => setQueryScope(null));

describe("query keys", () => {
  it("start with the mode, the workspace and the person", () => {
    setQueryScope(scope);
    expect(queryKeyOf(["shell", "preferences", "list"]).slice(0, 3)).toEqual([
      "demo",
      "ws-a",
      "u-1",
    ]);
    expect(orpc.shell.preferences.list.queryOptions().queryKey.slice(0, 3)).toEqual([
      "demo",
      "ws-a",
      "u-1",
    ]);
    expect(orpc.shell.key().slice(0, 3)).toEqual(["demo", "ws-a", "u-1"]);
  });

  it("are the same for the shell's helper and module code's oRPC utilities", () => {
    setQueryScope(scope);
    expect(queryKeyOf(["shell", "preferences", "list"])).toEqual(
      orpc.shell.preferences.list.queryOptions().queryKey,
    );
  });

  it("are read when built, so a changed scope never reuses the last one's keys", () => {
    setQueryScope(scope);
    const before = queryKeyOf(["shell", "me"]);
    setQueryScope({ ...scope, workspaceId: "ws-b" });
    expect(queryKeyOf(["shell", "me"])).not.toEqual(before);
  });

  it("belong to nobody when signed out", () => {
    expect(scopeKey()).toEqual([null, null, null]);
  });

  it("let a family invalidate its procedures in its scope only", async () => {
    const cache = new QueryClient();
    setQueryScope(scope);
    cache.setQueryData(queryKeyOf(["shell", "inbox", "list"]), []);
    cache.setQueryData(queryKeyOf(["shell", "inbox", "unread"]), { value: 2 });
    cache.setQueryData(queryKeyOf(["shell", "preferences", "list"]), {});
    const family = familyKey(["shell", "inbox"]);
    setQueryScope({ ...scope, userId: "u-2" });
    cache.setQueryData(queryKeyOf(["shell", "inbox", "unread"]), { value: 5 });
    await cache.invalidateQueries({ queryKey: family });
    const stale = cache
      .getQueryCache()
      .findAll()
      .filter((q) => q.state.isInvalidated)
      .map((q) => q.queryKey);
    setQueryScope(scope);
    expect(stale).toEqual([
      queryKeyOf(["shell", "inbox", "list"]),
      queryKeyOf(["shell", "inbox", "unread"]),
    ]);
  });
});
