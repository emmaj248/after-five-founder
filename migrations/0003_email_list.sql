-- Email list: welcome emails, unsubscribes and one email per blog post (see mail.js and README "Email list").
-- welcomed_at:        when the welcome email went out (UTC), or NULL
-- unsubscribed_at:    when the address left the list (UTC), or NULL while subscribed
-- unsubscribe_reason: Unsubscribed, Email bounced, Marked as spam, Removed, or Removed in Studio
-- post_emails:        one row per blog post emailed to the list, so a post is never sent twice.
--                     last_subscriber_id lets a send that was cut short carry on where it stopped.
-- Additive only. Run once against the live database, before deploying the Worker that uses it:
--   npx wrangler d1 execute afterfive-journal --remote --file=migrations/0003_email_list.sql
ALTER TABLE subscribers ADD COLUMN welcomed_at TEXT;
ALTER TABLE subscribers ADD COLUMN unsubscribed_at TEXT;
ALTER TABLE subscribers ADD COLUMN unsubscribe_reason TEXT;
CREATE TABLE IF NOT EXISTS post_emails (
  article_id INTEGER PRIMARY KEY,
  started_at TEXT NOT NULL,
  finished_at TEXT,
  last_subscriber_id INTEGER NOT NULL DEFAULT 0,
  sent INTEGER NOT NULL DEFAULT 0,
  failed INTEGER NOT NULL DEFAULT 0
);
