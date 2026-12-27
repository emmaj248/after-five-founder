# After Five Founder

Source for [afterfivefounder.com](https://afterfivefounder.com). It runs as a Cloudflare Worker named `after-five-founder`, with static files and a D1 database.

This repo was rebuilt from what was live on 25 October 2026: the deployed Worker code and every file the site serves.

## Layout

| Path | What it is |
| --- | --- |
| `worker.js` | The Worker. It renders the blog, About and the `/admin` blog editor, handles `/api/*` (subscribe, login, articles), and serves everything else from `public/` |
| `mail.js` | The email list: welcome emails, emailing a blog post to subscribers and syncing unsubscribes, through Postmark. See [Email list](#email-list) |
| `chrome.js` | The shared header, email signup strip and footer. The Worker uses it directly; `scripts/sync-chrome.mjs` copies it into the static pages |
| `public/` | Static pages and images: home, Costing Suite, Shop, `robots.txt`, `assets/` (including the Software Stack Calculator: `stack.js` is the form, `stack-engine.js` the savings rules, `stack-catalogue.js` the plans and prices) |
| `tools.js` | The tool list behind `/tools` and each `/tools/<name>` page: how each calculator works, its assumptions and regional settings |
| `public/assets/site.css`, `site.js` | Shared colours, header, signup and footer styles, the mobile menu and the signup form. Every page loads them |
| `public/assets/admin.js` | The blog editor's browser code, including photo uploads |
| `wrangler.jsonc` | Cloudflare config: static assets binding `ASSETS`, D1 database `afterfive-journal` as `DB` |
| `docs/after-five-website-evolution.md` | The website evolution plan and release notes |
| `migrations/` | D1 schema changes |
| `archive/` | Earlier artifact versions of pages, kept for reference only. Not deployed |

## Writing blog posts

Go to [afterfivefounder.com/admin](https://afterfivefounder.com/admin) and sign in (see [Signing in to the editor](#signing-in-to-the-editor)). From there you can write a post, see a live preview, save it as a draft, publish it, unpublish it or delete it. Posts are written in plain text with a few shortcuts: `**bold**`, `*italic*`, `## Heading`, `> Quote`, `- List item` and `[link](https://...)`.

Optional blocks for reviews and explainers: start a line with `::: summary`, `::: costs`, `::: for`, `::: skip`, `::: before`, `::: verdict`, `::: sources` or `::: disclosure`, write the content, then close with a line containing just `:::`. The renderer lives in `public/assets/md.js` and is shared by the live site and the editor preview.

The editor's **Label** and **Prices checked on** fields use the columns in `migrations/0001_editorial_fields.sql`. That change was applied to the live database on 24 Nov 2026; don't run it again.

**Photos.** In the editor, **Upload** beside *Cover photo* sets the post's cover, and **+ Add a photo** above the post puts a photo where your cursor is, as a line like `![What the photo shows](/photos/...)`. Type over the highlighted words with a short description of the photo: screen readers read it out, and it shows if the photo can't load. Photos must sit on their own line.

Each photo is shrunk in your browser before it uploads (longest side 2000px, JPEG), which also removes hidden camera details such as where it was taken. It's stored in the Cloudflare R2 bucket `after-five-blog-photos` (binding `PHOTOS` in `wrangler.jsonc`), not in this repo, and served at `/photos/...` with a one-year cache. R2's free allowance is 10 GB of storage and 10 million reads a month; a blog's photos use a small part of that. Older images in `public/assets/` keep working. Removing an upload from a post doesn't delete the file from R2; delete it in the dashboard under R2 → after-five-blog-photos if you need it gone.

**Publishing is a human step.** Anything that isn't live shows as "Needs review" at the top of the editor's list. A post goes live only when Emma approves it: either signed in to `/admin`, by pressing **Approve & publish** and confirming, or in Studio, by pressing **Publish on website** and confirming (see [Posting from Studio](#posting-from-studio)). n8n or any other tool that writes to the `articles` table should only ever save `status='draft'`. The editor records when each post was approved and when it was taken down, in the columns from `migrations/0002_approval_fields.sql`. Run that file once on the live database (the command is at the top of the file). Until you do, posts still save and publish, and the editor shows a reminder.

**RSS:** published posts are at `/feed.xml` (also `/rss.xml`, `/feed` and `/rss`), newest 20, with the full text. Pages link to it in their `<head>`, and the footer links to it.

## Posting from Studio

Studio (studio.afterfivefounder.com) writes the weekly post on its **Blog** page and saves it here through `StudioBlog`, a named entry point exported by `worker.js`. Only Workers in this Cloudflare account with a service binding to it can call it (Studio's `wrangler.jsonc` has `BLOG` → `after-five-founder`, entrypoint `StudioBlog`); it has no web address, so it needs no password.

- `save(post, { publish })` creates or updates a post with the same checks, formatter and approval record as the editor. Drafts stay drafts; `publish: true` makes it live and records `approved_by='studio'`.
- A live post is never taken down from Studio: saving it as a draft is refused. Unpublishing and deleting stay in `/admin`.
- `get(id)` returns a post's current status, so Studio shows changes made in the editor, and `emailed` once it has been emailed to the list.
- `subscribers({ limit, offset })`, `removeSubscriber(email)` and `emailPost(id, { to })` run the [Email list](#email-list). `to` sends one test copy instead of emailing everyone.

Deploy this Worker before Studio when the entry point changes. Its tests run with the others: `node --test tests/*.test.mjs` (Node 22 or later).

## Email list

People who sign up with the form at the foot of every page are saved in the `subscribers` table. With Postmark set up, the site also:

- **Welcomes new sign-ups.** A brand-new address gets one welcome email straight away. Signing up again, or after unsubscribing, sends nothing. The wording is `welcomeMessage` in `mail.js`.
- **Emails a blog post to the list** when you press **Email to subscribers** on a live post in Studio. Each post goes out once. Studio can send you a test copy first. If a send is cut short, pressing the button again carries on after the last address sent.
- **Keeps unsubscribes in step.** Both emails go out on Postmark's *broadcast* stream, so Postmark adds the unsubscribe link and the headers Gmail and Yahoo want, and stops mailing anyone who unsubscribes, bounces or marks it as spam. The site copies those back into `subscribers` each time Studio opens the list or a post is emailed. Removing someone in Studio does the same the other way.

Studio's **Email list** page shows who has signed up. It reads the list through `StudioBlog` (see [Posting from Studio](#posting-from-studio)); there's no public page for it.

Setting it up, once:

1. **Database.** Run `npx wrangler d1 execute afterfive-journal --remote --file=migrations/0003_email_list.sql`. Do this before deploying.
2. **Postmark sender.** In Postmark, verify `afterfivefounder.com` under Sender Signatures (add the DKIM and Return-Path DNS records it shows). Open your server, and under Message Streams check there is a **Broadcasts** stream (its ID is usually `broadcast`). Leave its unsubscribe handling on Postmark.
3. **Worker secrets.** Workers & Pages → after-five-founder → Settings → Variables and Secrets, type **Secret**:
   - `POSTMARK_SERVER_TOKEN`: the server's API token (Postmark → your server → API Tokens)
   - `MAIL_FROM`: who it's from, such as `Emma at After Five Founder <hello@afterfivefounder.com>`
   - `MAIL_POSTAL_ADDRESS` (recommended): a mailing address for the footer. Anti-spam laws such as CAN-SPAM expect one on newsletters; a PO box is fine
   - `POSTMARK_BROADCAST_STREAM` (only if your stream's ID isn't `broadcast`)
4. **Deploy** this Worker, then Studio.
5. **Check it.** Sign up on the site with an address of yours; the welcome email should arrive. In Studio, open a live post and press **Send me a test**.

Without `POSTMARK_SERVER_TOKEN` and `MAIL_FROM`, sign-ups are still saved and nothing is sent.

## Keeping software prices up to date

The Software Stack Calculator uses the prices in `public/assets/stack-catalogue.js`. **Each price stops being used 90 days after its `checked` date**, and the form asks people to type their own instead. To refresh one, open the page in `src`, update the regular price (never a new-customer discount) and change `checked`. The AI limits section is `AI_LIMITS` in `tools.js`. Then run `node --test tests/*.test.mjs`.

The Excel workbook and calendar file are made in the visitor's browser by `public/assets/stack-export.js` (content) and `stack-xlsx.js` (file format). There's no library and nothing is uploaded.

## Signing in to the editor

The editor has two sign-in modes. The Worker picks one from its settings.

**Email code (Cloudflare Access).** When `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` are set on the Worker, Cloudflare asks for your email at `/admin` and sends you a one-time code. The Worker checks Cloudflare's signed token on every editor request (signature, application, expiry and, if `ADMIN_EMAILS` is set, the address). The password form is switched off and **Sign out** ends the Access session.

Setting it up, once, in the Cloudflare dashboard:

1. **Zero Trust team.** Open Zero Trust from the dashboard sidebar. The first time, pick a team name (for example `afterfive`, giving `afterfive.cloudflareaccess.com`) and the **Free** plan. It may ask for a card; the free plan isn't charged.
2. **Login method.** Zero Trust → Settings → Authentication → Login methods. Check **One-time PIN** is listed. Add it if not.
3. **Access application.** Zero Trust → Access → Applications → Add an application → **Self-hosted**. Name it `Blog editor`. Add two public hostnames: `afterfivefounder.com` with path `admin`, and `afterfivefounder.com` with path `api/articles` (this also covers `/api/articles/123`). Pick a session length you're happy with, such as 1 week. Under login methods tick only One-time PIN, and turn on instant auth.
4. **Policy.** Add a policy named `Just me`: action **Allow**, include **Emails** → your email address. Save the application.
5. **Audience tag.** Open the application again and copy its **Application Audience (AUD) Tag**.
6. **Worker settings.** Workers & Pages → after-five-founder → Settings → Variables and Secrets → Add. Choose type **Secret** for each so deploys don't remove them:
   - `ACCESS_TEAM_DOMAIN`: your team name, such as `afterfive`
   - `ACCESS_AUD`: the tag from step 5
   - `ADMIN_EMAILS` (optional, recommended): your email address. A second lock in the Worker in case the Access policy is ever widened
7. **Check it.** In a private window go to `/admin`. You should get Cloudflare's email prompt, then the editor with your address beside **Sign out**.
8. **Tidy up.** Once that works, delete the `ADMIN_PASSWORD` and `SESSION_SECRET` secrets. They're no longer used.

Do steps 1 to 5 before step 6: once step 6 is saved the Worker only accepts Access sign-ins.

**Password (the fallback).** Without those settings, the editor uses the `ADMIN_PASSWORD` secret. To set a new one: `npx wrangler secret put ADMIN_PASSWORD`, or the dashboard under Workers & Pages → after-five-founder → Settings → Variables and Secrets. Preview URLs have neither, so nobody can sign in there.

## Changing the header or footer

Edit `chrome.js`, then run `node scripts/sync-chrome.mjs` to copy the change into `public/index.html`, `public/costing-suite.html` and `public/shop.html`. The blog and About pages pick it up automatically.

**Social profiles** live in the `SOCIALS` list at the top of `chrome.js`. That one list drives the footer icons, the "Find After Five on" row on About, and the `sameAs` links in the Organization structured data on blog posts and About. The homepage's own Organization data and the `twitter:site` handle in the static pages' `<head>` are plain HTML, so update those by hand if a profile changes.

## What's not in this repo

- **Blog posts and subscribers.** These live in the `afterfive-journal` D1 database, not in files.
- **Uploaded photos.** These live in the `after-five-blog-photos` R2 bucket.
- **Secrets.** Set on the Worker in Cloudflare, never committed: `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD` and `ADMIN_EMAILS` for email sign-in, or `ADMIN_PASSWORD` and `SESSION_SECRET` for the password fallback.
- **Custom domains.** These are managed in the Cloudflare dashboard.

## Deploy

```sh
npx wrangler deploy
```

Or connect this repo under Workers & Pages → after-five-founder → Settings → Builds, so every push to `main` deploys.

## Run locally

```sh
npx wrangler dev
```
