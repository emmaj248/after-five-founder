// Run with: node --test tests/stack-export.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { review, renewals } from "../public/assets/stack-engine.js";
import { stackWorkbook, calendarFile, recText } from "../public/assets/stack-export.js";
import { PRODUCTS } from "../public/assets/stack-catalogue.js";

const NOW = Date.parse("2026-12-22"), TODAY = "2026-12-22";
let id = 1;
const row = (product, plan, seats, more = {}) => ({ id: id++, product, plan, seats, billing: "monthly", used: "", need: "", price: "", ...more });
const make = (...rows) => { const r = review(rows, NOW), dates = renewals(r.tools, 30, NOW); return { r, dates, settings: { keep: "150", notice: "30" }, today: TODAY }; };

/** Reads the stored (uncompressed) files back out of the zip by its index. */
function unzip(b) {
  const v = new DataView(b.buffer), out = {}, dec = new TextDecoder(), end = b.length - 22;
  assert.equal(v.getUint32(end, true), 0x06054B50);
  let at = v.getUint32(end + 16, true);
  for (let i = v.getUint16(end + 10, true); i--; ) {
    assert.equal(v.getUint32(at, true), 0x02014B50);
    const size = v.getUint32(at + 24, true), n = v.getUint16(at + 28, true), from = v.getUint32(at + 42, true);
    assert.equal(v.getUint32(from, true), 0x04034B50);
    out[dec.decode(b.subarray(at + 46, at + 46 + n))] = dec.decode(b.subarray(from + 30 + n, from + 30 + n + size));
    at += 46 + n;
  }
  return out;
}

test("the workbook holds its sheets, and its totals match the page", () => {
  const input = make(row("quickbooks", "Plus", 2, { need: "some" }), row("zoom", "Pro", 3, { billing: "yearly", used: 1, renews: "2027-03-14" }));
  const files = unzip(stackWorkbook(input));
  for (const name of ["Summary", "Action plan", "Subscriptions", "Renewals"]) assert.match(files["xl/workbook.xml"], new RegExp(`name="${name}"`));
  const value = (ref) => Number(new RegExp(`r="${ref}"[^>]*><f>[^<]*</f><v>([^<]*)`).exec(files["xl/worksheets/sheet1.xml"])[1]);
  assert.ok(Math.abs(value("B5") - input.r.current * 12) < 0.01);
  assert.ok(Math.abs(value("B6") - input.r.future * 12) < 0.01);
  assert.match(files["xl/worksheets/sheet3.xml"], />Plus</, "shows the plan they have, not the one we suggest");
});

test("what someone types can't become a formula or break the file", () => {
  const files = unzip(stackWorkbook(make(row("custom", "", 1, { name: '=HYPERLINK("x")<b>&\u0001', price: "10", need: "rarely" }))));
  const sheet = files["xl/worksheets/sheet3.xml"];
  assert.match(sheet, /t="inlineStr"><is><t xml:space="preserve">=HYPERLINK\(&quot;x&quot;\)&lt;b&gt;&amp;</);
  assert.ok(!/<f>[^<]*HYPERLINK\(&quot;x/.test(sheet) && !sheet.includes("\u0001"));
});

test("an example workbook says so", () => {
  assert.match(unzip(stackWorkbook({ ...make(row("slack", "Pro", 2)), example: true }))["xl/worksheets/sheet1.xml"], /example, not real figures/);
});

test("calendar reminders land on the date to decide by, every year", () => {
  const { dates } = make(row("zoom", "Pro", 1, { billing: "yearly", renews: "2027-03-14" }), row("canva", "Pro", 1, { billing: "yearly", renews: "2027-01-05" }), row("custom", "", 1, { name: "A, very; long name ".repeat(4), price: "9", billing: "commit", renews: "2027-06-30" }));
  const ics = calendarFile(dates, TODAY, new Date("2026-12-22T12:00:00Z")), lines = ics.split("\r\n");
  assert.ok(lines.every((l) => Buffer.byteLength(l) <= 75));
  assert.ok(lines.includes("DTSTART;VALUE=DATE:20270212"));
  assert.ok(lines.includes("DTSTART;VALUE=DATE:20261223"), "too late for 30 days' notice, so it says decide now");
  assert.ok(lines.includes("DTSTART;VALUE=DATE:20271206"));
  assert.ok(lines.includes("DTSTART;VALUE=DATE:20270601"));
  assert.equal(new Set(lines.filter((l) => l.startsWith("UID:"))).size, 5);
  assert.match(ics.replace(/\r\n /g, ""), /A\\, very\\; long/);
});

test("every suggestion for every plan reads as a full sentence", () => {
  for (const p of PRODUCTS) for (const plan of p.plans) for (const need of ["", "some", "rarely"]) for (const price of ["", "900"]) {
    const { r } = make(row(p.id, plan.name, 4, { need, used: 2, price }), row("google-workspace", "Business Starter", 9, { billing: "yearly" }));
    for (const s of r.tools) for (const x of s.recs) for (const t of recText(s, x)) assert.ok(t && !/undefined|null|NaN|\.\./.test(t), t);
  }
});
