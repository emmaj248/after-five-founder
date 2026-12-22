// Run with: node --test tests/stack-engine.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { review, renewals, listCost, missing, productOf } from "../public/assets/stack-engine.js";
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
  near(r.future, 50.4);
  assert.equal(r.tools[0].recs[2].on, false, "a year up front is their call");
  near(r.tools[0].recs.filter((x) => x.on).reduce((t, x) => t + x.saving, 0), r.saving);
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
  assert.equal(up.on, false, "the bill may hold extras, so they check first");
  near(r.tools[0].above, 24);
});

test("what they really pay beats the list price", () => {
  const r = run(row("slack", "Pro", 4, { price: "20", used: 2, need: "all" }));
  near(r.current, 20);
  near(r.future, 10);
  assert.deepEqual(kinds(r), ["seats"]);
  near(run(row("canva", "Pro", 1, { billing: "yearly", price: "120", need: "all" })).current, 10);
});

test("yearly billing is offered with the up-front cost, never ticked", () => {
  const rec = run(row("trello", "Standard", 4, { need: "all" })).tools[0].recs[0];
  assert.equal(rec.kind, "yearly");
  assert.equal(rec.on, false);
  near(rec.upfront, 240);
});

test("extras on a bill never look like a saving", () => {
  const r = run(row("quickbooks", "Plus", 2, { price: "220", need: "some" }));
  const down = r.tools[0].recs[0];
  near(down.cost, 220 * 85 / 140);
  assert.equal(down.on, false);
  near(r.tools[0].above, 80);
});

test("tools priced by list size or volume are never ticked or moved up", () => {
  const mail = run(row("mailchimp", "Standard", 1, { price: "100", need: "some" }));
  assert.equal(mail.saving, 0);
  const zap = run(row("zapier", "Professional", 1, { billing: "yearly", price: "1200" }));
  assert.ok(!kinds(zap).includes("upgrade"));
  assert.equal(zap.saving, 0);
});

test("a free plan or one with a limit is theirs to check first", () => {
  const r = run(row("canva", "Pro", 1, { need: "some" }));
  assert.equal(r.tools[0].recs[0].to, "Free");
  assert.equal(r.saving, 0);
});

test("a suite with fewer seats can't replace a bigger team's tool", () => {
  const r = run(row("zoom", "Pro", 8, { billing: "yearly" }), row("microsoft-365", "Business Basic", 1));
  assert.ok(!kinds(r).includes("covered"));
});

test("seats sold in blocks are priced in blocks", () => {
  const cost = (n) => listCost(productOf({ product: "monday" }), productOf({ product: "monday" }).plans[1], n, "yearly");
  near(cost(2), 27); near(cost(4), 45); near(cost(6), 90);
  const team = run(row("claude", "Team, standard seat", 5, { used: 1 })).tools[0].recs[0];
  assert.equal(team.billed, 2);
  near(team.cost, 50);
});

test("moving down says what the plan leaves out", () => {
  const rec = run(row("microsoft-365", "Business Premium", 2)).tools[0].recs[0];
  assert.equal(rec.lose.length, 1);
  assert.match(rec.lose[0], /security/);
});

test("yearly savings wait for the renewal", () => {
  const r = run(row("zoom", "Pro", 3, { billing: "yearly", need: "rarely" }), row("slack", "Pro", 2, { need: "rarely" }));
  near(r.waiting, 42.48);
  near(r.saving, 42.48 + 17.5);
  near(run(custom("App", "20", 1, { billing: "commit", need: "rarely" })).current, 20);
});

test("renewals roll forward, sort by date and give a date to decide by", () => {
  const r = run(row("zoom", "Pro", 1, { billing: "yearly", renews: "2024-03-14" }), row("canva", "Pro", 1, { billing: "yearly", renews: "2027-01-05" }), row("wix", "Core", 1, { billing: "yearly" }), row("slack", "Pro", 1));
  const list = renewals(r.tools, 30, NOW);
  assert.deepEqual(list.map((x) => x.renews), ["2027-01-05", "2027-03-14", null]);
  assert.equal(list[1].decide, "2027-02-12");
  assert.equal(list[0].late, true);
  assert.equal(list[0].days, 14);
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
  const r = run(row("google-workspace", "Business Starter", 3, { billing: "yearly", need: "all" }), box);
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
  for (const p of PRODUCTS) for (const plan of p.plans) for (const billing of ["monthly", "yearly", "commit"]) for (const need of ["", "all", "some", "rarely"]) for (const price of ["", "7"]) {
    const r = run(row(p.id, plan.name, 4, { billing, need, used: 2, price }));
    assert.ok(r.future <= r.current + 1e-9 && r.future >= 0, p.id + " " + plan.name);
  }
});
