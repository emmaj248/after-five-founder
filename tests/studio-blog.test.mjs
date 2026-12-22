// Checks the private entry point Studio uses to save and publish blog posts.
import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { register } from "node:module";
// worker.js imports "cloudflare:workers"; point it at a small stand-in before loading it.
register("./cf-loader.mjs", import.meta.url);
const { StudioBlog } = await import("../worker.js");

// A small D1 look-alike over in-memory SQLite: prepare().bind().first()/all()/run().
function d1() {
  const db = new DatabaseSync(":memory:");
  db.exec(`CREATE TABLE articles (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE NOT NULL, title TEXT NOT NULL, excerpt TEXT, body_md TEXT, body_html TEXT, tag TEXT, cover_url TEXT, series_id INTEGER, series_order INTEGER DEFAULT 0, status TEXT NOT NULL DEFAULT 'published', read_minutes INTEGER, published_at TEXT, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')), kind TEXT, verified_at TEXT, approved_by TEXT, approved_at TEXT, unpublished_at TEXT)`);
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => { const r = db.prepare(sql).run(...args); return { meta: { last_row_id: Number(r.lastInsertRowid), changes: r.changes } }; }
  });
  return { db, prepare: (sql) => stmt(sql) };
}
const blog = () => { const DB = d1(); return { DB, api: new StudioBlog({}, { DB }) }; };
const post = { title: "Check what you already have", excerpt: "Before you pay for X, check Y.", tag: "Building", body_md: "## Start here\n\nYou probably own the tool **already**." };

test("saves a draft that is not on the blog yet", async () => {
  const { DB, api } = blog();
  const r = await api.save(post);
  assert.equal(r.ok, true);
  assert.equal(r.post.status, "draft");
  assert.equal(r.post.slug, "check-what-you-already-have");
  assert.equal(r.post.url, "https://afterfivefounder.com/blog/check-what-you-already-have");
  const row = DB.db.prepare("SELECT * FROM articles").get();
  assert.match(row.body_html, /<strong>already<\/strong>/);
  assert.equal(row.published_at, null);
  assert.equal(row.approved_by, null);
});

test("updates the same draft, then publishes it and records Studio as the approver", async () => {
  const { DB, api } = blog();
  const first = await api.save(post);
  const again = await api.save({ ...post, id: first.post.id, title: "Check what you have" , slug: first.post.slug });
  assert.equal(again.post.id, first.post.id);
  assert.equal(again.post.title, "Check what you have");
  const live = await api.save({ ...post, id: first.post.id }, { publish: true });
  assert.equal(live.post.status, "published");
  assert.ok(live.post.published_at);
  const row = DB.db.prepare("SELECT approved_by, approved_at FROM articles").get();
  assert.equal(row.approved_by, "studio");
  assert.ok(row.approved_at);
  assert.equal(DB.db.prepare("SELECT count(*) n FROM articles").get().n, 1);
});

test("never quietly takes a live post down", async () => {
  const { api } = blog();
  const live = await api.save(post, { publish: true });
  const r = await api.save({ ...post, id: live.post.id });
  assert.equal(r.ok, false);
  assert.equal(r.status, 409);
  assert.equal((await api.get(live.post.id)).status, "published");
});

test("refuses empty posts, unknown ids, deleted posts and address clashes", async () => {
  const { DB, api } = blog();
  assert.equal((await api.save({ ...post, body_md: "  " })).status, 400);
  assert.equal((await api.save({ ...post, id: "abc" })).status, 400);
  const gone = await api.save({ ...post, id: 99 });
  assert.equal(gone.status, 404);
  assert.equal(gone.gone, true);
  await api.save(post);
  const clash = await api.save({ ...post, excerpt: "another" });
  assert.equal(clash.status, 409);
  assert.match(clash.error, /already uses the address/);
  assert.equal(DB.db.prepare("SELECT count(*) n FROM articles").get().n, 1);
});
