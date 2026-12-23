// Checks photo uploads from the /admin editor: stored in R2 (PHOTOS), served at /photos/..., and shown in posts.
import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
register("./cf-loader.mjs", import.meta.url);
const { default: worker } = await import("../worker.js");
const { AFMD } = globalThis;

// A small R2 look-alike: put/get with httpMetadata.
function r2() {
  const store = new Map();
  return {
    store,
    put: async (key, bytes, opts) => { store.set(key, { bytes: new Uint8Array(bytes), opts }); },
    get: async (key) => {
      const o = store.get(key);
      return o ? { body: o.bytes, httpEtag: '"e1"' } : null;
    }
  };
}
const JPEG = new Uint8Array([0xFF, 0xD8, 0xFF, 0xE0, 0, 16, 74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xFF, 0xD9]);
const env = () => ({ ADMIN_PASSWORD: "pw", SESSION_SECRET: "s", PHOTOS: r2() });
const site = "https://afterfivefounder.com";
async function signIn(e) {
  const r = await worker.fetch(new Request(site + "/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: "pw" }) }), e);
  return r.headers.get("set-cookie").split(";")[0];
}
const upload = (e, body, cookie, name = "Legal pad.JPG") =>
  worker.fetch(new Request(site + "/api/articles/photos?name=" + encodeURIComponent(name), { method: "POST", headers: { "content-type": "image/jpeg", ...(cookie ? { cookie } : {}) }, body }), e);

test("refuses uploads from anyone not signed in", async () => {
  const e = env();
  const r = await upload(e, JPEG);
  assert.equal(r.status, 401);
  assert.equal(e.PHOTOS.store.size, 0);
});

test("stores a signed-in upload in R2 and serves it back at /photos/", async () => {
  const e = env();
  const r = await upload(e, JPEG, await signIn(e));
  const d = await r.json();
  assert.equal(d.ok, true);
  assert.match(d.url, /^\/photos\/blog\/\d{4}\/\d{2}\/legal-pad-[0-9a-f]{8}\.jpg$/);
  const [key, obj] = [...e.PHOTOS.store][0];
  assert.equal("/photos/" + key, d.url);
  assert.equal(obj.opts.httpMetadata.contentType, "image/jpeg");

  const got = await worker.fetch(new Request(site + d.url), e, { waitUntil() {} });
  assert.equal(got.status, 200);
  assert.equal(got.headers.get("content-type"), "image/jpeg");
  assert.match(got.headers.get("cache-control"), /immutable/);
  assert.equal(got.headers.get("x-content-type-options"), "nosniff");
  assert.deepEqual(new Uint8Array(await got.arrayBuffer()), JPEG);
});

test("refuses files that aren't JPEG, PNG or WebP, whatever they claim to be", async () => {
  const e = env();
  const r = await upload(e, new TextEncoder().encode("<svg onload=alert(1)>"), await signIn(e));
  assert.equal(r.status, 415);
  assert.equal(e.PHOTOS.store.size, 0);
});

test("refuses photos over 8 MB", async () => {
  const e = env();
  const big = new Uint8Array(8 * 1024 * 1024 + 1); big.set(JPEG);
  const r = await upload(e, big, await signIn(e));
  assert.equal(r.status, 413);
});

test("/photos/ only serves keys the editor makes", async () => {
  const e = env();
  for (const p of ["/photos/blog/2026/12/%2e%2e%2fsecret.jpg", "/photos/blog/2026/12/a.svg", "/photos/other/a.jpg", "/photos/blog/2026/12/missing-00000000.jpg"]) {
    const r = await worker.fetch(new Request(site + p), e, { waitUntil() {} });
    assert.equal(r.status, 404, p);
  }
});

test("says plainly when the bucket isn't connected", async () => {
  const e = env(); delete e.PHOTOS;
  const r = await upload(e, JPEG, await signIn(e));
  assert.equal(r.status, 503);
});

test("a photo line becomes a figure with its alt text; other hosts stay as links", () => {
  const html = AFMD.mdToHtml("Before\n![A legal pad on my desk](/photos/blog/2026/12/a-1.jpg)\nAfter\n\n![x](https://example.com/a.jpg)");
  assert.match(html, /<p>Before<\/p>\n<figure class="photo"><img src="\/photos\/blog\/2026\/12\/a-1.jpg" alt="A legal pad on my desk" loading="lazy"/);
  assert.match(html, /<p>After<\/p>/);
  assert.doesNotMatch(html, /src="https:\/\/example/);
  assert.equal(AFMD.plain("a\n![x](/p.jpg)\nb").includes("p.jpg"), false);
});
