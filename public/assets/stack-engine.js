// The sums behind the Software Stack calculator. No page code here, so it can be tested with Node
// (tests/stack-engine.test.mjs). Fixed rules only: nothing is guessed, and nothing is sent anywhere.
//
// Money is worked out per month, whichever way it's billed. Savings are applied in order (cancel,
// unused seats, plan, yearly billing), each on what's left after the one before, so no saving is
// counted twice.
//
// A suggestion is ticked for people (`sure`) only when their own answers support it. Anything that
// rests on a guess (a bill that doesn't match the list price, a plan with a limit, paying a year up
// front, another tool covering the job) is offered for them to check and tick.
import { PRODUCTS } from "./stack-catalogue.js";

export const MAX_AGE_DAYS = 90;
const DAY = 86400000;
const byId = new Map(PRODUCTS.map((p) => [p.id, p]));

export const productOf = (row) => byId.get(row.product) || null;
export const planOf = (row) => { const p = productOf(row); return (p && p.plans.find((x) => x.name === row.plan)) || null; };
export const isFresh = (product, now = Date.now()) => now - Date.parse(product.checked) <= MAX_AGE_DAYS * DAY;

const whole = (v) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n >= 1 ? n : null; };
const amount = (v) => { if (v === "" || v == null) return null; const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : null; };

/** Billed for a year at a time, whether it's paid up front or month by month. */
export const isYearly = (billing) => billing === "yearly" || billing === "commit";

/** The number of seats the company would really bill for: some have a minimum or sell in blocks. */
export function billedSeats(product, plan, n) {
  const min = plan.min || 1;
  if (product.unit === "flat" || n <= min) return product.unit === "flat" ? n : min;
  return product.step ? Math.ceil(n / product.step) * product.step : n;
}

/** List price a month for `n` people, or null when it isn't published or the plan can't hold them. */
export function listCost(product, plan, n, billing) {
  if (!product || !plan) return null;
  let price = isYearly(billing) ? plan.y : plan.m;
  if (price == null && isYearly(billing) && plan.save && plan.m != null) price = plan.m * (1 - plan.save);
  if (price == null) return null;
  if (product.unit === "flat") {
    if (plan.users == null) return price;
    const over = Math.max(0, n - plan.users);
    if (over && plan.extra == null) return null;
    return price + over * (plan.extra || 0);
  }
  if (plan.max && n > plan.max) return null;
  return price * billedSeats(product, plan, n);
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
  // A bill that isn't the list price may hold tax, add-ons or an old deal. Usage-priced bills always differ.
  const usage = !!(product && product.usage);
  const offList = own != null && list != null && Math.abs(cost - list) > Math.max(0.5, list * 0.01);
  const above = offList && !usage && cost > list ? cost - list : 0;
  return { row, product, plan, seats, billing: row.billing, fresh, list, usage, offList, above, cost, now: cost, recs: [], name: product ? product.name : row.name.trim(), group: product ? product.group : row.group || "" };
}

/** Adds a suggestion; applies it to the running cost when it's ticked. `sure` ones start ticked. */
function offer(s, rec, sure, apply) {
  const pick = (s.row.picks || {})[rec.kind];
  rec.sure = sure;
  rec.on = pick == null ? sure : !!pick;
  rec.id = s.row.id + ":" + rec.kind;
  rec.saving = s.cost - rec.cost;
  if (rec.saving < 0.005) return;
  s.recs.push(rec);
  if (rec.on) { s.cost = rec.cost; if (apply) apply(); }
}

/**
 * A bill after moving from one list price to another. Above list, the same share comes off, so tax
 * or add-ons never look like a saving. Below list, they'd lose the deal and pay the new list price.
 */
const atBill = (cost, from, to) => cost > from ? cost * to / from : to;

/**
 * What another plan would cost. When a list price for the plan they're on isn't published, falls
 * back to the new plan's own price.
 */
function planCost(s, plan) {
  const ways = [s.billing, isYearly(s.billing) ? "monthly" : "yearly"];
  for (const b of ways) {
    const from = listCost(s.product, s.plan, s.seats, b), to = listCost(s.product, plan, s.seats, b);
    if (from > 0 && to != null) return { cost: atBill(s.cost, from, to) };
  }
  for (const b of ways) {
    const to = listCost(s.product, plan, s.seats, b);
    if (to != null) return { cost: to, guess: true, billing: b };
  }
  return null;
}

const addsBetween = (product, from, to) => product.plans.slice(from + 1, to + 1).map((p) => p.adds).filter(Boolean);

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
      if (less != null) offer(s, { kind: "seats", from: s.seats, to: used, billed: billedSeats(product, s.plan, used), cost: s.cost * (less / s.list) }, true, () => { s.seats = used; });
    } else if (!product || product.unit !== "flat") {
      // We can't tell whether a custom tool charges per person, so it isn't counted until they tick it.
      offer(s, { kind: "seats", from: s.seats, to: used, cost: s.cost * used / s.seats, unsure: true }, false, () => { s.seats = used; });
    }
  }
  if (!product || !s.fresh) return;

  // A different plan from the same company
  const at = product.plans.indexOf(s.plan);
  const down = product.plans.slice(0, at).reverse().map((plan) => ({ plan, ...planCost(s, plan) })).find((x) => x.cost != null && x.cost < s.cost - 0.005);
  // Moving up only saves when the bill is higher than the better plan's price. That can be an old
  // plan or paid-for extras, so it's always theirs to check.
  const up = s.usage ? null : product.plans.slice(at + 1).map((plan) => ({ plan, cost: listCost(product, plan, s.seats, s.billing) })).filter((x) => x.cost != null && x.cost < s.cost - 0.005).sort((x, y) => x.cost - y.cost)[0];
  if (down && row.need !== "all" && !(up && row.need !== "some")) {
    const sure = row.need === "some" && down.cost > 0 && !down.plan.note && !down.guess && !s.offList && !s.usage;
    offer(s, { kind: "downgrade", from: s.plan.name, to: down.plan.name, cost: down.cost, note: down.plan.note, lose: addsBetween(product, product.plans.indexOf(down.plan), at), otherBilling: down.guess && down.billing !== s.billing && isYearly(down.billing) !== isYearly(s.billing) ? down.billing : null }, sure, () => { s.plan = down.plan; if (down.guess) s.billing = down.billing; });
  } else if (up) {
    offer(s, { kind: "upgrade", from: s.plan.name, to: up.plan.name, cost: up.cost, note: up.plan.note, gain: addsBetween(product, at, product.plans.indexOf(up.plan)) }, false, () => { s.plan = up.plan; });
  }

  // Paying yearly means a big bill up front, so it's never ticked for them.
  if (s.billing === "monthly" && s.cost > 0 && !s.usage) {
    const yearly = listCost(product, s.plan, s.seats, "yearly"), monthly = listCost(product, s.plan, s.seats, "monthly");
    if (yearly != null) {
      const cost = monthly > 0 ? atBill(s.cost, monthly, yearly) : yearly;
      offer(s, { kind: "yearly", cost, upfront: cost * 12, about: s.plan.y == null ? s.plan.save : null }, false, () => { s.billing = "yearly"; });
    }
  }
}

/** A suite they already pay for does this tool's job, sometimes after moving the suite up a plan. */
function coveredBy(s, states) {
  const job = s.product && s.product.job;
  if (!job || s.cancelled || !s.cost) return;
  const options = states.filter((h) => h !== s && !h.cancelled && h.fresh && h.product.covers && h.product.covers.includes(job) && (s.product.unit !== "seat" || h.seats >= s.seats)).map((h) => {
    if (!(h.plan.small || []).includes(job)) return { host: h, extra: 0 };
    const next = h.product.plans[h.product.plans.indexOf(h.plan) + 1];
    const to = next && planCost(h, next);
    return to ? { host: h, next, extra: Math.max(0, to.cost - h.cost) } : null;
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

const dateOf = (iso) => /^\d{4}-\d\d-\d\d$/.test(iso || "") && Number.isFinite(Date.parse(iso)) ? Date.parse(iso) : null;
const iso = (t) => new Date(t).toISOString().slice(0, 10);

/** Yearly tools with their next renewal and the date to decide by, soonest first; undated ones last. */
export function renewals(rows, noticeDays, now = Date.now()) {
  const today = Date.parse(iso(now));
  return rows.filter((r) => isYearly(r.row.billing)).map((s) => {
    let at = dateOf(s.row.renews);
    if (at != null) {
      // A date from an earlier year rolls forward to the next one.
      const d = new Date(at), month = d.getUTCMonth(), date = d.getUTCDate();
      for (let y = d.getUTCFullYear(); at < today; ) at = Date.UTC(++y, month, date);
    }
    return { tool: s, renews: at == null ? null : iso(at), decide: at == null ? null : iso(at - noticeDays * DAY), late: at != null && at - noticeDays * DAY < today, days: at == null ? null : Math.round((at - today) / DAY) };
  }).sort((a, b) => (a.renews || "9") < (b.renews || "9") ? -1 : 1);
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
  // Savings on a yearly plan can't start until it renews.
  const waiting = states.reduce((t, s) => t + (isYearly(s.row.billing) ? s.now - s.cost : 0), 0);
  return { tools: states, incomplete, current, future, saving: current - future, waiting };
}
