import fs from "node:fs";
import vm from "node:vm";
import { describe, expect, it } from "vitest";

/** Runs public/sw.js with a fake network. Token answers are released by hand. */
function setup() {
  const on: Record<string, (event: unknown) => void> = {};
  const waiting: ((token: string | null) => void)[] = [];
  const used: string[] = [];
  const fetch = (url: string, init: { headers?: Record<string, string> }) => {
    if (url !== "/api/drive/token") {
      used.push(init.headers!.Authorization);
      return Promise.resolve(new Response("x"));
    }
    return new Promise<Response>((resolve) =>
      waiting.push((token) => resolve(token ? Response.json({ token }) : new Response(null, { status: 401 }))));
  };
  const self = { location: { origin: "https://memo.test" }, addEventListener: (name: string, run: (e: unknown) => void) => (on[name] = run) };
  vm.runInNewContext(fs.readFileSync("public/sw.js", "utf8"), { self, fetch, URL, Headers, Response });
  return {
    waiting,
    used,
    user: (id: string | null) => on.message({ data: { type: "user", id } }),
    open: () => {
      let answer!: Promise<Response>;
      on.fetch({ request: new Request("https://memo.test/_drive/abc?type=image/jpeg&size=1"), respondWith: (r: Promise<Response>) => (answer = r) });
      return answer;
    },
  };
}
const settle = () => new Promise((r) => setTimeout(r, 5));

describe("service worker token", () => {
  it("reuses a token for one user and drops it on sign-out", async () => {
    const { waiting, used, user, open } = setup();
    user("a");
    const first = open();
    waiting.shift()!("token-a");
    expect((await first).status).toBe(200);
    expect((await open()).status).toBe(200);
    expect(waiting).toHaveLength(0);

    user(null);
    const after = open();
    waiting.shift()!(null);
    expect((await after).status).toBe(502);
    expect(used).toEqual(["Bearer token-a", "Bearer token-a"]);
  });

  it("never keeps a token that arrives after the account changed", async () => {
    const { waiting, used, user, open } = setup();
    user("a");
    const early = open();
    user("b");
    waiting.shift()!("token-a");
    await settle();
    waiting.shift()!("token-b");
    await early;
    await open();
    expect(used).toEqual(["Bearer token-b", "Bearer token-b"]);
  });
});
