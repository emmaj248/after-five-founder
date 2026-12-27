// The email list: a welcome email for new sign-ups and an email of each blog post, sent through Postmark.
//
// Sign-ups stay in the `subscribers` table in D1. Postmark only sends. Both kinds of email go out on
// Postmark's broadcast message stream, so Postmark adds the unsubscribe link ({{{ pm:unsubscribe }}}),
// the List-Unsubscribe headers Gmail and Yahoo ask for, and stops sending to anyone who unsubscribes.
// Before each send and each time Studio opens the list, syncUnsubscribes() copies those unsubscribes
// back into D1 so the list in Studio matches.
//
// Settings (Worker secrets, never committed; see README "Email list"):
//   POSTMARK_SERVER_TOKEN       the Postmark server's API token
//   MAIL_FROM                   e.g. "Emma at After Five Founder <hello@afterfivefounder.com>", on a domain verified in Postmark
//   POSTMARK_BROADCAST_STREAM   optional, the broadcast stream's ID (default "broadcast")
//   MAIL_POSTAL_ADDRESS         optional, a mailing address for the footer (anti-spam laws expect one on marketing email)
// Without the first two nothing is sent, and sign-ups are still saved.
//
// Needs migrations/0003_email_list.sql on the live database.

const SITE = "https://afterfivefounder.com";
const API = "https://api.postmarkapp.com";
const BATCH = 100; // Postmark takes up to 500 per /email/batch call and 50 MB; 100 keeps long posts well inside that

export function mailReady(env) {
  return !!(env.POSTMARK_SERVER_TOKEN && env.MAIL_FROM);
}
const stream = (env) => String(env.POSTMARK_BROADCAST_STREAM || "broadcast");

async function postmark(env, path, body) {
  const res = await fetch(API + path, {
    method: body === undefined ? "GET" : "POST",
    headers: { "Accept": "application/json", "Content-Type": "application/json", "X-Postmark-Server-Token": env.POSTMARK_SERVER_TOKEN },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.Message || "Postmark answered " + res.status), { status: res.status, code: data.ErrorCode });
  return data;
}

const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// Post HTML uses site-relative links and photos (/photos/..., /blog/...). Email needs full addresses.
const fullUrl = (u) => /^\/(?!\/)/.test(String(u || "")) ? SITE + u : String(u || "");
export function absolutize(html) {
  return String(html || "").replace(/(\s(?:href|src))="\/(?!\/)/g, `$1="${SITE}/`);
}
const plain = (html) => String(html || "").replace(/<(br|\/p|\/h[1-6]|\/li|\/blockquote|\/div)\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\n{3,}/g, "\n\n").trim();

function shell(env, inner, why) {
  const address = env.MAIL_POSTAL_ADDRESS ? `<br>${esc(env.MAIL_POSTAL_ADDRESS)}` : "";
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#FAF8F4;color:#1A1512;font:16px/1.65 Georgia,'Times New Roman',serif">
<div style="max-width:620px;margin:0 auto;padding:28px 22px">
<p style="margin:0 0 22px;font:600 13px/1.4 Arial,sans-serif;letter-spacing:1.5px;text-transform:uppercase;color:#8A6A38">After Five Founder</p>
${inner}
<hr style="border:0;border-top:1px solid #E0D3BF;margin:34px 0 16px">
<p style="font:12px/1.6 Arial,sans-serif;color:#6B6057;margin:0">${why} <a href="{{{ pm:unsubscribe }}}" style="color:#8A6A38">Unsubscribe</a>${address}</p>
</div></body></html>`;
}
const whyText = "You're getting this because you signed up at afterfivefounder.com.";
const textFooter = (env) => `\n\n--\n${whyText}\nUnsubscribe: {{{ pm:unsubscribe }}}${env.MAIL_POSTAL_ADDRESS ? "\n" + env.MAIL_POSTAL_ADDRESS : ""}`;
const button = (href, label) => `<p style="margin:26px 0"><a href="${esc(href)}" style="display:inline-block;background:#8A6A38;color:#fff;text-decoration:none;font:600 15px/1 Arial,sans-serif;padding:14px 22px;border-radius:999px">${esc(label)}</a></p>`;

export function welcomeMessage(env, to) {
  const html = `<h1 style="font-weight:500;font-style:italic;font-size:28px;line-height:1.25;margin:0 0 16px">You're in. Welcome.</h1>
<p>Thanks for signing up. I'm Emma, and After Five Founder is where I share what I'm learning building a business in the hours after work: the tools worth paying for, the ones to skip, and what actually saves time.</p>
<p>When a new post goes up on the blog, I'll email it to you. No spam, and you can unsubscribe whenever you like.</p>
${button(SITE + "/blog", "Read the latest posts")}
<p>Talk soon,<br>Emma</p>`;
  const text = `You're in. Welcome.\n\nThanks for signing up. I'm Emma, and After Five Founder is where I share what I'm learning building a business in the hours after work: the tools worth paying for, the ones to skip, and what actually saves time.\n\nWhen a new post goes up on the blog, I'll email it to you. No spam, and you can unsubscribe whenever you like.\n\nRead the latest posts: ${SITE}/blog\n\nTalk soon,\nEmma` + textFooter(env);
  return { From: env.MAIL_FROM, To: to, Subject: "Welcome to After Five Founder", HtmlBody: shell(env, html, whyText), TextBody: text, MessageStream: stream(env), Tag: "welcome", TrackOpens: false, TrackLinks: "None" };
}

export function postMessage(env, post, to) {
  const url = SITE + "/blog/" + post.slug;
  const cover = post.cover_url ? `<p style="margin:0 0 20px"><img src="${esc(fullUrl(post.cover_url))}" alt="" width="576" style="display:block;width:100%;height:auto;border-radius:14px"></p>` : "";
  const html = `${cover}<h1 style="font-weight:500;font-style:italic;font-size:30px;line-height:1.25;margin:0 0 12px"><a href="${esc(url)}" style="color:#1A1512;text-decoration:none">${esc(post.title)}</a></h1>
${post.excerpt ? `<p style="font-size:18px;color:#6B6057;margin:0 0 22px">${esc(post.excerpt)}</p>` : ""}
<div style="overflow-wrap:anywhere">${absolutize(post.body_html).replace(/<img /g, '<img style="max-width:100%;height:auto;border-radius:10px" ')}</div>
${button(url, "Read it on the website")}`;
  const text = `${post.title}\n\n${post.excerpt ? post.excerpt + "\n\n" : ""}${plain(absolutize(post.body_html))}\n\nRead it on the website: ${url}` + textFooter(env);
  return { From: env.MAIL_FROM, To: to, Subject: post.title, HtmlBody: shell(env, html, whyText), TextBody: text, MessageStream: stream(env), Tag: "blog-post", Metadata: { article_id: String(post.id) }, TrackOpens: false, TrackLinks: "None" };
}

// Welcome email for a new sign-up. Never throws: a sign-up is saved whether or not the email goes.
export async function sendWelcome(env, email) {
  if (!mailReady(env)) return false;
  try {
    const r = await postmark(env, "/email", welcomeMessage(env, email));
    if (r.ErrorCode) return false;
    await env.DB.prepare(`UPDATE subscribers SET welcomed_at=? WHERE email=?`).bind(new Date().toISOString(), email).run();
    return true;
  } catch (e) {
    return false;
  }
}

// Copy Postmark's unsubscribes, hard bounces and spam complaints into D1.
export async function syncUnsubscribes(env) {
  if (!mailReady(env)) return 0;
  const r = await postmark(env, `/message-streams/${encodeURIComponent(stream(env))}/suppressions/dump`);
  let n = 0;
  for (const s of r.Suppressions || []) {
    const email = String(s.EmailAddress || "").trim().toLowerCase();
    if (!email) continue;
    const reason = s.SuppressionReason === "HardBounce" ? "Email bounced" : s.SuppressionReason === "SpamComplaint" ? "Marked as spam" : s.Origin === "Recipient" ? "Unsubscribed" : "Removed";
    const res = await env.DB.prepare(`UPDATE subscribers SET unsubscribed_at=?, unsubscribe_reason=? WHERE email=? AND unsubscribed_at IS NULL`).bind(s.CreatedAt || new Date().toISOString(), reason, email).run();
    n += res?.meta?.changes || 0;
  }
  return n;
}

export async function listSubscribers(env, { limit = 100, offset = 0 } = {}) {
  limit = Math.min(500, Math.max(1, Number(limit) || 100));
  offset = Math.max(0, Number(offset) || 0);
  let syncError = "";
  try { await syncUnsubscribes(env); } catch (e) { syncError = "Couldn't check Postmark for new unsubscribes just now."; }
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const counts = await env.DB.prepare(`SELECT
      SUM(CASE WHEN unsubscribed_at IS NULL THEN 1 ELSE 0 END) AS active,
      SUM(CASE WHEN unsubscribed_at IS NOT NULL THEN 1 ELSE 0 END) AS unsubscribed,
      SUM(CASE WHEN unsubscribed_at IS NULL AND created_at>=? THEN 1 ELSE 0 END) AS last_30_days
    FROM subscribers`).bind(since).first();
  const { results } = await env.DB.prepare(`SELECT email, source, created_at, welcomed_at, unsubscribed_at, unsubscribe_reason FROM subscribers ORDER BY (unsubscribed_at IS NOT NULL), created_at DESC, id DESC LIMIT ? OFFSET ?`).bind(limit, offset).all();
  const sends = await env.DB.prepare(`SELECT e.article_id, a.title, a.slug, e.started_at, e.finished_at, e.sent, e.failed FROM post_emails e LEFT JOIN articles a ON a.id=e.article_id ORDER BY e.started_at DESC LIMIT 20`).all();
  return {
    ok: true, mail_ready: mailReady(env), sync_error: syncError,
    counts: { active: counts?.active || 0, unsubscribed: counts?.unsubscribed || 0, last_30_days: counts?.last_30_days || 0 },
    subscribers: results || [], limit, offset,
    sends: (sends.results || []).map((s) => ({ ...s, url: s.slug ? SITE + "/blog/" + s.slug : null }))
  };
}

// Studio's "Remove" on one address: stop emailing it here and in Postmark.
export async function removeSubscriber(env, email) {
  email = String(email || "").trim().toLowerCase();
  const res = await env.DB.prepare(`UPDATE subscribers SET unsubscribed_at=?, unsubscribe_reason='Removed in Studio' WHERE email=? AND unsubscribed_at IS NULL`).bind(new Date().toISOString(), email).run();
  if (!res?.meta?.changes) return { ok: false, status: 404, error: "That address isn't on the list." };
  if (mailReady(env)) {
    try { await postmark(env, `/message-streams/${encodeURIComponent(stream(env))}/suppressions`, { Suppressions: [{ EmailAddress: email }] }); } catch (e) { /* D1 is what the sender reads, so the address is already skipped. */ }
  }
  return { ok: true };
}

async function postEmailRecord(env, id) {
  return await env.DB.prepare(`SELECT article_id, started_at, finished_at, last_subscriber_id, sent, failed FROM post_emails WHERE article_id=?`).bind(id).first();
}

// Email a live blog post. With `to`, sends one test copy to that address and records nothing.
// Without it, sends to everyone still subscribed, once per post. If a send is cut short, running it
// again carries on after the last address that was sent, so nobody gets it twice.
export async function emailPost(env, id, { to = "" } = {}) {
  if (!mailReady(env)) return { ok: false, status: 503, error: "Email isn't set up on the website yet. Add the Postmark settings (see README, Email list)." };
  const post = await env.DB.prepare(`SELECT id, slug, title, excerpt, body_html, cover_url, status FROM articles WHERE id=?`).bind(id).first();
  if (!post) return { ok: false, status: 404, error: "That post isn't on the website.", gone: true };
  if (post.status !== "published") return { ok: false, status: 409, error: "Publish the post on the website before emailing it." };
  if (to) {
    to = String(to).trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return { ok: false, status: 400, error: "That test address doesn't look right." };
    try {
      const r = await postmark(env, "/email", { ...postMessage(env, post, to), Subject: "[Test] " + post.title, Tag: "blog-post-test" });
      if (r.ErrorCode) return { ok: false, status: 502, error: "Postmark didn't send the test: " + r.Message };
    } catch (e) {
      return { ok: false, status: 502, error: "Postmark didn't send the test: " + e.message };
    }
    return { ok: true, test: true, to };
  }
  let rec = await postEmailRecord(env, id);
  if (rec?.finished_at) return { ok: false, status: 409, error: "This post was already emailed to your list.", record: rec };
  if (!rec) {
    await env.DB.prepare(`INSERT INTO post_emails (article_id, started_at, last_subscriber_id, sent, failed) VALUES (?,?,0,0,0) ON CONFLICT(article_id) DO NOTHING`).bind(id, new Date().toISOString()).run();
    rec = await postEmailRecord(env, id);
  }
  try { await syncUnsubscribes(env); } catch (e) { /* Postmark still won't deliver to anyone it has suppressed. */ }
  let last = rec.last_subscriber_id || 0, sent = rec.sent || 0, failed = rec.failed || 0;
  for (;;) {
    const { results } = await env.DB.prepare(`SELECT id, email FROM subscribers WHERE unsubscribed_at IS NULL AND id>? ORDER BY id LIMIT ?`).bind(last, BATCH).all();
    if (!results?.length) break;
    let replies;
    try {
      replies = await postmark(env, "/email/batch", results.map((s) => postMessage(env, post, s.email)));
    } catch (e) {
      return { ok: false, status: 502, error: `Postmark stopped the send after ${sent} emails: ${e.message}. Press Email again to carry on from there.`, record: await postEmailRecord(env, id) };
    }
    for (const r of replies || []) (r.ErrorCode ? failed++ : sent++);
    last = results[results.length - 1].id;
    await env.DB.prepare(`UPDATE post_emails SET last_subscriber_id=?, sent=?, failed=? WHERE article_id=?`).bind(last, sent, failed, id).run();
  }
  await env.DB.prepare(`UPDATE post_emails SET finished_at=? WHERE article_id=?`).bind(new Date().toISOString(), id).run();
  return { ok: true, sent, failed, record: await postEmailRecord(env, id) };
}

// What Studio shows on a post: whether it has been emailed yet.
export async function postEmailStatus(env, id) {
  try { return await postEmailRecord(env, id); } catch (e) { return null; }
}
