// Run: node --experimental-strip-types --test app/admin/throttle.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkLoginThrottle, MAX_ATTEMPTS } from "./throttle.ts";

test("rate-limit RPC error: new login denied, retryable", async () => {
  const g = await checkLoginThrottle(async () => ({ data: null, error: { message: "db down" } }), "1.2.3.4");
  assert.equal(g.ok, false);
  assert.equal(!g.ok && g.retryable, true);
});
test("rate-limit RPC throws: denied, retryable", async () => {
  const g = await checkLoginThrottle(async () => { throw new Error("network"); }, "1.2.3.4");
  assert.deepEqual([g.ok, !g.ok && g.retryable], [false, true]);
});
test("under the limit: allowed; over: denied, not retryable", async () => {
  assert.equal((await checkLoginThrottle(async () => ({ data: MAX_ATTEMPTS, error: null }), "ip")).ok, true);
  const g = await checkLoginThrottle(async () => ({ data: MAX_ATTEMPTS + 1, error: null }), "ip");
  assert.deepEqual([g.ok, !g.ok && g.retryable], [false, false]);
});
test("existing sessions never consult the counter", async () => {
  const src = await import("node:fs").then((fs) => fs.readFileSync(new URL("./actions.ts", import.meta.url), "utf8"));
  const body = src.slice(src.indexOf("export async function isAuthed"), src.indexOf("export async function grantPro"));
  assert.ok(!/rate_limit|checkLoginThrottle|loginAllowed/.test(body));
});
