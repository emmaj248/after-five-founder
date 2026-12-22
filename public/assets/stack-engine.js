// The sums behind the Software Stack calculator. No page code here, so it can be tested with Node
// (tests/stack-engine.test.mjs). Fixed rules only: nothing is guessed, and nothing is sent anywhere.
//
// Money is worked out per month, whichever way it's billed. Savings are applied in order (cancel,
// unused seats, plan, yearly billing), each on what's left after the one before, so no saving is
// counted twice.
import { PRODUCTS } from "./stack-catalogue.js";

export const MAX_AGE_DAYS = 90;
const DAY = 86400000;
const byId = new Map(PRODUCTS.map((p) => [p.id, p]));

export const productOf = (row) => byId.get(row.product) || null;
export const planOf = (row) => { const p = productOf(row); return (p && p.plans.find((x) => x.name === row.plan)) || null; };
export const isFresh = (product, now = Date.now()) => now - Date.parse(product.checked) <= MAX_AGE_DAYS * DAY;

const whole = (v) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n >= 1 ? n : null; };
const amount = (v) => { if (v === "" || v == null) return null; const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : null; };

/** List price a month for `n` people, or null when it isn't published or the plan can't hold them. */
export function listCost(product, plan, n, billing) {
  if (!product || !plan) return null;
  let price = billing === "yearly" ? plan.y : plan.m;
  if (price == null && billing === "yearly" && plan.save && plan.m != null) price = plan.m * (1 - plan.save);
  if (price == null) return null;
  if (product.unit === "flat") {
    if (plan.users == null) return price;
    const over = Math.max(0, n - plan.users);
    if (over && plan.extra == null) return null;
    return price + over * (plan.extra || 0);
  }
  if (plan.max && n > plan.max) return null;
  return price * Math.max(n, plan.min || 1);
}

/** What's missing before a row can be counted: "product", "plan", "name", "seats", "price" or null. */
export function missing(row, now) {
  const product = productOf(row);
  if (!product && row.product !== "custom") return "product";
  if (product ? !planOf(row) : !String(row.name || "").trim()) return product ? "plan" : "name";
  const n = whole(row.seats);
  if (!n) return "seats";
  if (amount(row.price) != null) return null;
  if (!product || !isFresh(product, now)) return "price";
  return listCost(product, planOf(row), n, row.billing) == null ? "price" : null;
}

const has = (row) => row.product || String(row.name || "").trim() || row.price;

function base(row, now) {
  const product = productOf(row), plan = planOf(row), seats = whole(row.seats);
  const fresh = !!product && isFresh(product, now);
  const list = fresh ? listCost(product, plan, seats, row.billing) : null;
  const own = amount(row.price);
  const cost = own == null ? list : row.billing === "yearly" ? own / 12 : own;
  return { row, product, plan, seats, billing: row.billing, fresh, list, cost, now: cost, recs: [], name: product ? product.name : row.name.trim(), group: product ? product.group : row.group || "" };
}

/** Adds a suggestion; applies it to the running cost when it's ticked. */
function offer(s, rec, suggested, apply) {
  const pick = (s.row.picks || {})[rec.kind];
  rec.on = pick == null ? suggested : !!pick;
  rec.id = s.row.id + ":" + rec.kind;
  rec.saving = s.cost - rec.cost;
  if (rec.saving < 0.005) return;
  s.recs.push(rec);
  if (rec.on) { s.cost = rec.cost; if (apply) apply(); }
}

function ownRecs(s) {
  const { row, product } = s;
  if (row.need === "rarely") {
    offer(s, { kind: "cancel", cost: 0 }, true, () => { s.cancelled = true; });
    if (s.cancelled) return;
  }

  // Seats nobody uses
  const used = whole(row.used);
  if (used && used < s.seats) {
    if (product && s.fresh && s.list) {
      const less = listCost(product, s.plan, used, s.billing);
      // Someone on an old or negotiated price saves in proportion to what they really pay.
      if (less != null) offer(s, { kind: "seats", from: s.seats, to: used, cost: s.cost * (less / s.list) }, true, () => { s.seats = used; });
    } else if (!product || product.unit !== "flat") {
      // We can't tell whether a custom tool charges per person, so it isn't counted until they tick it.
      offer(s, { kind: "seats", from: s.seats, to: used, cost: s.cost * used / s.seats, unsure: true }, false, () => { s.seats = used; });
    }
  }
  if (!product || !s.fresh) return;

  // A different plan from the same company
  const at = product.plans.indexOf(s.plan);
  const price = (plan) => {
    const same = listCost(product, plan, s.seats, s.billing);
    if (same != null) return { cost: same, billing: s.billing };
    const yearly = s.billing === "monthly" ? listCost(product, plan, s.seats, "yearly") : null;
    return yearly == null ? null : { cost: yearly, billing: "yearly" };
  };
  const up = product.plans.slice(at + 1).map((plan) => ({ plan, ...price(plan) })).filter((x) => x.cost != null && x.billing === s.billing && x.cost < s.cost - 0.005).sort((a, b) => a.cost - b.cost)[0];
  const down = product.plans.slice(0, at).reverse().map((plan) => ({ plan, ...price(plan) })).find((x) => x.cost != null && x.cost < s.cost - 0.005);
  const move = (x) => () => { s.plan = x.plan; s.billing = x.billing; };
  if (up) offer(s, { kind: "upgrade", from: s.plan.name, to: up.plan.name, cost: up.cost, note: up.plan.note }, true, move(up));
  else if (down && row.need !== "all") offer(s, { kind: "downgrade", from: s.plan.name, to: down.plan.name, cost: down.cost, note: down.plan.note, yearly: down.billing !== s.billing }, row.need === "some", move(down));

  // Paying yearly, for tools they're keeping
  if (s.billing === "monthly" && s.cost > 0) {
    const yearly = listCost(product, s.plan, s.seats, "yearly");
    if (yearly != null) offer(s, { kind: "yearly", cost: yearly, about: s.plan.y == null }, row.need === "all" || row.need === "some", () => { s.billing = "yearly"; });
  }
}

/** A suite they already pay for does this tool's job, sometimes after moving the suite up a plan. */
function coveredBy(s, states) {
  const job = s.product && s.product.job;
  if (!job || s.cancelled || !s.cost) return;
  const options = states.filter((h) => h !== s && !h.cancelled && h.fresh && h.product.covers && h.product.covers.includes(job)).map((h) => {
    if (h.plan.small !== job) return { host: h, extra: 0 };
    const next = h.product.plans[h.product.plans.indexOf(h.plan) + 1];
    const cost = next ? listCost(h.product, next, h.seats, h.billing) : null;
    return cost == null ? null : { host: h, next, extra: Math.max(0, cost - h.cost) };
  }).filter(Boolean).sort((a, b) => a.extra - b.extra);
  const best = options[0];
  if (best) offer(s, { kind: "covered", job, host: best.host.name, upgrade: best.next ? best.next.name : null, extra: best.extra, cost: best.extra }, false, () => { s.cancelled = true; });
}

/** The lowest paid price from another product that does the same job, if it's at least 20% less. */
function rivalOf(s) {
  if (!s.product || !s.product.rival || s.cancelled || !s.cost) return null;
  let best = null;
  for (const p of PRODUCTS) {
    if (p === s.product || p.rival !== s.product.rival || !s.freshAt(p)) continue;
    for (const plan of p.plans) {
      const cost = listCost(p, plan, s.seats, s.billing);
      if (cost && cost <= s.cost * 0.8 && (!best || cost < best.cost)) best = { product: p.name, plan: plan.name, cost, src: p.src, note: plan.note };
    }
  }
  return best;
}

/** Works out the whole list. Every figure returned is per month. */
export function review(rows, now = Date.now()) {
  const incomplete = [], states = [];
  for (const row of rows) {
    if (!has(row)) continue;
    const gap = missing(row, now);
    if (gap) incomplete.push({ id: row.id, gap }); else states.push(base(row, now));
  }
  for (const s of states) { s.freshAt = (p) => isFresh(p, now); ownRecs(s); }
  for (const s of states) coveredBy(s, states);
  for (const s of states) s.rival = rivalOf(s);
  const sum = (k) => states.reduce((t, s) => t + s[k], 0);
  const current = sum("now"), future = sum("cost");
  return { tools: states, incomplete, current, future, saving: current - future };
}
