// Run with: node --test tests/stack-engine.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { review, listCost, missing, productOf } from "../public/assets/stack-engine.js";
import { PRODUCTS, GROUPS } from "../public/assets/stack-catalogue.js";

const NOW = Date.parse("2026-12-22");
let id = 1;
const row = (product, plan, seats, more = {}) => ({ id: id++, product, plan, seats, billing: "monthly", used: "", need: "", price: "", ...more });
const custom = (name, price, seats, more = {}) => row("custom", "", seats, { name, price, ...more });
const run = (...rows) => review(rows, NOW);
const kinds = (r, i = 0) => r.tools[i].recs.map((x) => x.kind);
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} is not ${b}`);

test("the price list is well formed", () => {
  assert.equal(new Set(PRODUCTS.map((p) => p.id)).size, PRODUCTS.length);
  for (const p of PRODUCTS) {
    assert.ok(GROUPS.includes(p.group), p.id);
    assert.match(p.src, /^https:\/\//);
    assert.match(p.checked, /^\d{4}-\d\d-\d\d$/);
    assert.ok(["seat", "flat", "channel", "location"].includes(p.unit), p.id);
    assert.equal(new Set(p.plans.map((x) => x.name)).size, p.plans.length, p.id);
    for (const k of ["m", "y"]) {
      const prices = p.plans.map((x) => x[k]).filter((x) => x != null);
      assert.deepEqual(prices, [...prices].sort((a, b) => a - b), p.id + " plans must run cheapest first");
    }
    for (const x of p.plans) if (x.m != null && x.y != null) assert.ok(x.y <= x.m, p.id + " " + x.name);
  }
});

test("prices follow how each product charges", () => {
  const cost = (r, billing = r.billing) => listCost(productOf(r), productOf(r).plans.find((p) => p.name === r.plan), r.seats, billing);
  near(cost(row("slack", "Pro", 5)), 43.75);
  near(cost(row("slack", "Pro", 5), "yearly"), 36.75);
  near(cost(row("quickbooks", "Plus", 4)), 140);
  assert.equal(cost(row("quickbooks", "Plus", 6)), null);
  near(cost(row("freshbooks", "Lite", 3)), 45);
  near(cost(row("gusto", "Simple", 4)), 73);
  near(cost(row("dropbox", "Advanced", 2), "yearly"), 72);
});

test("seats are required, for listed and custom tools", () => {
  assert.equal(missing(row("slack", "Pro", ""), NOW), "seats");
  assert.equal(missing(custom("My app", "20", ""), NOW), "seats");
  assert.equal(missing(row("slack", "", 2), NOW), "plan");
  assert.equal(missing(row("mailchimp", "Standard", 2), NOW), "price");
  assert.equal(run(row("slack", "Pro", "0")).current, 0);
  assert.equal(run(row("slack", "Pro", "0")).incomplete.length, 1);
  assert.equal(run(row("", "", "")).incomplete.length, 0);
});

test("a stack with nothing to cut is left alone", () => {
  const r = run(row("quickbooks", "Essentials", 3, { need: "all" }));
  assert.deepEqual(kinds(r), []);
  assert.equal(r.saving, 0);
});

test("savings are applied in order and never counted twice", () => {
  const r = run(row("microsoft-365", "Business Premium", 5, { used: 3, need: "some" }));
  assert.deepEqual(kinds(r), ["seats", "downgrade", "yearly"]);
  near(r.current, 132);
  near(r.future, 42);
  near(r.tools[0].recs.reduce((t, x) => t + x.saving, 0), r.saving);
});

test("a cancelled tool gets no other suggestions", () => {
  const r = run(row("asana", "Advanced", 5, { need: "rarely", used: 2 }));
  assert.deepEqual(kinds(r), ["cancel"]);
  assert.equal(r.future, 0);
});

test("a lower plan isn't counted unless they say the basics are enough", () => {
  const r = run(row("quickbooks", "Plus", 2));
  assert.deepEqual(kinds(r), ["downgrade"]);
  assert.equal(r.tools[0].recs[0].to, "Essentials");
  assert.equal(r.saving, 0);
  assert.deepEqual(kinds(run(row("quickbooks", "Plus", 2, { need: "all" }))), []);
});

test("a lower plan must hold everyone", () => {
  assert.deepEqual(kinds(run(row("quickbooks", "Plus", 5, { need: "some" }))), []);
});

test("moving up a plan is suggested when it costs less than they pay now", () => {
  const r = run(row("canva", "Pro", 2, { price: "60", need: "all" }));
  const up = r.tools[0].recs[0];
  assert.equal(up.kind, "upgrade");
  assert.equal(up.to, "Business");
  near(up.saving, 10);
});

test("what they really pay beats the list price", () => {
  const r = run(row("slack", "Pro", 4, { price: "20", used: 2, need: "all" }));
  near(r.current, 20);
  near(r.future, 10);
  assert.deepEqual(kinds(r), ["seats"]);
  near(run(row("canva", "Pro", 1, { billing: "yearly", price: "120", need: "all" })).current, 10);
});

test("yearly billing is ticked only for tools they're keeping", () => {
  assert.equal(run(row("trello", "Standard", 4)).tools[0].recs.find((x) => x.kind === "yearly").on, false);
  assert.equal(run(row("trello", "Standard", 4, { need: "all" })).tools[0].recs[0].on, true);
});

test("a suite they pay for can replace another tool, but only if they tick it", () => {
  const zoom = row("zoom", "Pro", 3, { billing: "yearly", need: "all" });
  const ms = row("microsoft-365", "Business Basic", 3, { billing: "yearly", need: "all" });
  assert.equal(run(zoom, ms).saving, 0);
  zoom.picks = { covered: true };
  near(run(zoom, ms).saving, 42.48);
  ms.need = "rarely";
  assert.deepEqual(kinds(run(zoom, ms)), []);
});

test("moving a suite up to replace a tool counts the cost of moving up", () => {
  const box = row("dropbox", "Standard", 3, { billing: "yearly", need: "all", picks: { covered: true } });
  const r = run(row("google-workspace", "Business Starter", 3, { need: "all", picks: { yearly: false } }), box);
  const rec = r.tools[1].recs[0];
  assert.equal(rec.upgrade, "Business Standard");
  near(rec.extra, 21);
  near(r.saving, 24);
});

test("custom tools: unused seats are offered but not assumed", () => {
  const r = run(custom("Trade app", "100", 5, { used: 3 }));
  near(r.current, 100);
  near(r.tools[0].recs[0].saving, 40);
  assert.equal(r.saving, 0);
});

test("old prices are never used", () => {
  const later = Date.parse("2027-06-01");
  assert.equal(missing(row("slack", "Pro", 5), later), "price");
  const r = review([row("slack", "Business+", 5, { price: "90", need: "some" })], later);
  near(r.current, 90);
  assert.deepEqual(kinds(r), []);
  assert.equal(r.tools[0].rival, null);
});

test("no list ever ends up costing more", () => {
  for (const p of PRODUCTS) for (const plan of p.plans) for (const billing of ["monthly", "yearly"]) for (const need of ["", "all", "some", "rarely"]) for (const price of ["", "7"]) {
    const r = run(row(p.id, plan.name, 4, { billing, need, used: 2, price }));
    assert.ok(r.future <= r.current + 1e-9 && r.future >= 0, p.id + " " + plan.name);
  }
});
