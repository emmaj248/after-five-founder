// Checks the email list: welcome emails on sign-up, unsubscribes from Postmark, and emailing a post once.
import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { register } from "node:module";
register("./cf-loader.mjs", import.meta.url);
const { default: worker, StudioBlog } = await import("../worker.js");

function d1() {
  const db = new DatabaseSync(":memory:");
  db.exec(`CREATE TABLE articles (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE NOT NULL, title TEXT NOT NULL, excerpt TEXT, body_md TEXT, body_html TEXT, tag TEXT, cover_url TEXT, series_id INTEGER, series_order INTEGER DEFAULT 0, status TEXT NOT NULL DEFAULT 'published', read_minutes INTEGER, published_at TEXT, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')), kind TEXT, verified_at TEXT, approved_by TEXT, approved_at TEXT, unpublished_at TEXT)`);
  db.exec(`CREATE TABLE subscribers (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, source TEXT, created_at TEXT)`);
  db.exec(`CREATE TABLE rate_limits (key TEXT PRIMARY KEY, count INTEGER, window_start INTEGER)`);
  db.exec(readFileSync(new URL("../migrations/0003_email_list.sql", import.meta.url), "utf8"));
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => { const r = db.prepare(sql).run(...args); return { meta: { last_row_id: Number(r.lastInsertRowid), changes: r.changes } }; }
  });
  return { db, prepare: (sql) => stmt(sql) };
}

// Postmark stand-in: records what was sent and answers like the real API.
function postmark({ suppressed = [], failOn = null } = {}) {
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    const path = new URL(url).pathname, body = init.body ? JSON.parse(init.body) : null;
    calls.push({ path, body, token: init.headers["X-Postmark-Server-Token"] });
    if (failOn && path === failOn) return new Response(JSON.stringify({ ErrorCode: 500, Message: "Down" }), { status: 500 });
    if (path.endsWith("/suppressions/dump")) return Response.json({ Suppressions: suppressed });
    if (path === "/email/batch") return Response.json(body.map((m) => ({ ErrorCode: 0, To: m.To, MessageID: "x" })));
    return Response.json({ ErrorCode: 0, Message: "OK", Suppressions: [] });
  };
  return calls;
}
const env = (DB) => ({ DB, POSTMARK_SERVER_TOKEN: "pm-token", MAIL_FROM: "Emma <hello@afterfivefounder.com>" });
const subscribe = (e, email) => worker.fetch(new Request("https://afterfivefounder.com/api/subscribe", { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "1.2.3." + Math.floor(Math.random() * 250) }, body: JSON.stringify({ email, source: "footer" }) }), e, { waitUntil() {} });
const addPost = (DB, extra = {}) => DB.db.prepare(`INSERT INTO articles (slug,title,excerpt,body_html,cover_url,status) VALUES (?,?,?,?,?,?)`).run(extra.slug || "first-post", "First post", "A short summary.", '<p>Hello <a href="/tools">tools</a></p><p><img src="/photos/a.jpg" alt="A"></p>', "/photos/cover.jpg", extra.status || "published").lastInsertRowid;

test("a new sign-up gets one welcome email on the broadcast stream; signing up again sends nothing", async () => {
  const DB = d1(), e = env(DB), calls = postmark();
  assert.equal((await subscribe(e, "Reader@Example.com")).status, 200);
  await new Promise((r) => setTimeout(r, 10));
  const sent = calls.filter((c) => c.path === "/email");
  assert.equal(sent.length, 1);
  assert.equal(sent[0].body.To, "reader@example.com");
  assert.equal(sent[0].body.MessageStream, "broadcast");
  assert.equal(sent[0].token, "pm-token");
  assert.match(sent[0].body.HtmlBody, /\{\{\{ pm:unsubscribe \}\}\}/);
  assert.match(sent[0].body.TextBody, /\{\{\{ pm:unsubscribe \}\}\}/);
  assert.ok(DB.db.prepare("SELECT welcomed_at FROM subscribers").get().welcomed_at);
  await subscribe(e, "reader@example.com");
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(calls.filter((c) => c.path === "/email").length, 1);
});

test("without Postmark settings sign-ups are still saved and nothing is sent", async () => {
  const DB = d1(), calls = postmark();
  assert.equal((await subscribe({ DB }, "a@example.com")).status, 200);
  assert.equal(calls.length, 0);
  assert.equal(DB.db.prepare("SELECT count(*) n FROM subscribers").get().n, 1);
  const r = await new StudioBlog({}, { DB }).emailPost(1);
  assert.equal(r.ok, false);
  assert.equal(r.status, 503);
});

test("the list picks up Postmark unsubscribes and counts who is still subscribed", async () => {
  const DB = d1(), e = env(DB);
  for (const m of ["a@example.com", "b@example.com", "c@example.com"]) DB.db.prepare("INSERT INTO subscribers (email,source,created_at) VALUES (?,?,?)").run(m, "footer", new Date().toISOString());
  postmark({ suppressed: [{ EmailAddress: "B@example.com", SuppressionReason: "ManualSuppression", Origin: "Recipient", CreatedAt: "2026-12-20T00:00:00Z" }] });
  const r = await new StudioBlog({}, e).subscribers();
  assert.equal(r.ok, true);
  assert.deepEqual(r.counts, { active: 2, unsubscribed: 1, last_30_days: 2 });
  assert.equal(r.subscribers.at(-1).email, "b@example.com");
  assert.equal(r.subscribers.at(-1).unsubscribe_reason, "Unsubscribed");
});

test("removing an address in Studio stops it here and suppresses it in Postmark", async () => {
  const DB = d1(), e = env(DB), calls = postmark();
  DB.db.prepare("INSERT INTO subscribers (email,created_at) VALUES ('a@example.com','2026-12-01')").run();
  const r = await new StudioBlog({}, e).removeSubscriber("A@example.com");
  assert.equal(r.ok, true);
  assert.equal(DB.db.prepare("SELECT unsubscribe_reason FROM subscribers").get().unsubscribe_reason, "Removed in Studio");
  assert.deepEqual(calls.at(-1).body, { Suppressions: [{ EmailAddress: "a@example.com" }] });
  assert.equal((await new StudioBlog({}, e).removeSubscriber("a@example.com")).status, 404);
});

test("a live post is emailed once to everyone still subscribed, with full links", async () => {
  const DB = d1(), e = env(DB);
  for (let i = 0; i < 230; i++) DB.db.prepare("INSERT INTO subscribers (email,created_at) VALUES (?,?)").run(`r${i}@example.com`, "2026-12-01");
  DB.db.prepare("UPDATE subscribers SET unsubscribed_at='2026-12-02' WHERE email='r5@example.com'").run();
  const id = addPost(DB);
  const calls = postmark();
  const api = new StudioBlog({}, e);
  const r = await api.emailPost(id);
  assert.equal(r.ok, true);
  assert.equal(r.sent, 229);
  const batches = calls.filter((c) => c.path === "/email/batch");
  assert.equal(batches.length, 3, "sent 100 at a time");
  const all = batches.flatMap((b) => b.body);
  assert.ok(!all.some((m) => m.To === "r5@example.com"));
  assert.equal(new Set(all.map((m) => m.To)).size, 229);
  const m = all[0];
  assert.equal(m.Subject, "First post");
  assert.equal(m.MessageStream, "broadcast");
  assert.match(m.HtmlBody, /href="https:\/\/afterfivefounder\.com\/tools"/);
  assert.match(m.HtmlBody, /src="https:\/\/afterfivefounder\.com\/photos\/a\.jpg"/);
  assert.match(m.HtmlBody, /src="https:\/\/afterfivefounder\.com\/photos\/cover\.jpg"/);
  assert.match(m.HtmlBody, /https:\/\/afterfivefounder\.com\/blog\/first-post/);
  assert.match(m.TextBody, /Hello tools/);
  const again = await api.emailPost(id);
  assert.equal(again.status, 409);
  assert.equal(calls.filter((c) => c.path === "/email/batch").length, 3, "never sent twice");
  assert.ok((await api.get(id)).emailed.finished_at);
});

test("a send cut short carries on from where it stopped", async () => {
  const DB = d1(), e = env(DB);
  for (let i = 0; i < 150; i++) DB.db.prepare("INSERT INTO subscribers (email,created_at) VALUES (?,?)").run(`r${i}@example.com`, "2026-12-01");
  const id = addPost(DB);
  let n = 0;
  postmark();
  const real = globalThis.fetch;
  globalThis.fetch = async (url, init) => (new URL(url).pathname === "/email/batch" && ++n === 2 ? new Response("{}", { status: 500 }) : real(url, init));
  const api = new StudioBlog({}, e);
  const first = await api.emailPost(id);
  assert.equal(first.ok, false);
  assert.equal(first.record.sent, 100);
  const calls = postmark();
  const second = await api.emailPost(id);
  assert.equal(second.ok, true);
  assert.equal(second.sent, 150);
  assert.equal(calls.find((c) => c.path === "/email/batch").body.length, 50);
});

test("drafts can't be emailed, and a test copy goes only to the address given", async () => {
  const DB = d1(), e = env(DB), calls = postmark();
  DB.db.prepare("INSERT INTO subscribers (email,created_at) VALUES ('a@example.com','2026-12-01')").run();
  const draft = addPost(DB, { slug: "draft", status: "draft" });
  assert.equal((await new StudioBlog({}, e).emailPost(draft)).status, 409);
  const live = addPost(DB, { slug: "live" });
  const t = await new StudioBlog({}, e).emailPost(live, { to: "emma@example.com" });
  assert.equal(t.ok, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].body.To, "emma@example.com");
  assert.match(calls[0].body.Subject, /^\[Test\]/);
  assert.equal(DB.db.prepare("SELECT count(*) n FROM post_emails").get().n, 0, "a test is not the real send");
});
