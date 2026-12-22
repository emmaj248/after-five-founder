// What the Software Stack calculator says and hands over: the wording of each suggestion, the Excel
// workbook and the calendar file. No page code, so it can be tested with Node. Everything is made in
// the browser from the list on the page.
import { isYearly } from "./stack-engine.js";
import { col, serial, workbook } from "./stack-xlsx.js";

export const ASSESSMENT = "https://minnowbyteit.com/automation-assessment/";
const PAGE = "https://afterfivefounder.com/tools/software-stack";

export const year = (perMonth) => "$" + Math.round((+perMonth || 0) * 12).toLocaleString("en-US");
export const money = (n) => "$" + (Math.round((+n || 0) * 100) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const day = (iso) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

/** A suggestion as [what to do, why and what to check]. */
export function recText(s, x) {
  const unit = s.product && s.product.unit, noun = unit === "channel" ? "channel" : unit === "location" ? "location" : "seat";
  const note = x.note ? " " + x.note : "";
  const bill = s.offList && x.kind !== "cancel" ? " Your bill isn’t the list price, so confirm the new price first." : "";
  switch (x.kind) {
    case "cancel": return [`Cancel ${s.name}`, "You said you wouldn’t buy it again. Save anything you need from it first, and check nothing else signs in through it."];
    case "seats": return [`Cut ${s.name} from ${x.from} to ${x.to} ${noun}${x.to === 1 ? "" : "s"}`, x.unsure ? "This only saves money if you’re charged per person. Check your bill." : "You’re paying for more than you use." + (x.billed > x.to ? ` The fewest they’ll bill you for here is ${x.billed}, and the saving allows for that.` : "")];
    case "upgrade": return [`Ask about moving ${s.name} up from ${x.from} to ${x.to}`, "Your bill is more than the higher plan’s list price. Check whether it includes extras or an old deal." + (x.gain.length ? ` You’d gain ${x.gain.join("; ")}.` : "") + note];
    case "downgrade": return [`Move ${s.name} down from ${x.from} to ${x.to}`, (x.lose.length ? `You’d give up ${x.lose.join("; ")}.` : "Compare the features before you switch.") + (x.otherBilling === "yearly" ? " This price is for a yearly plan." : x.otherBilling === "monthly" ? " This price is for paying monthly." : "") + note + bill];
    case "yearly": return [`Move ${s.name} to a yearly plan`, `You’d commit to a full year, about ${year(x.upfront / 12)}, and may have to pay it all up front. Only do this for tools you’re sure about.` + (x.about ? ` The company says this saves about ${Math.round(x.about * 100)}%, so the figure is approximate.` : "") + bill];
    case "covered": return [x.upgrade ? `Move ${x.host} up to ${x.upgrade} and drop ${s.name}` : `Drop ${s.name} and use ${x.host}`, `${x.host} ${x.upgrade ? x.upgrade + " includes" : "already includes"} ${x.job}.` + (x.upgrade ? ` Moving up costs ${year(x.extra)} more a year, which is taken off this saving.` : "") + " Check it does everything you need first."];
  }
}

/** When a tool's saving can begin. */
export const startOf = (s, dates) => {
  if (!isYearly(s.row.billing)) return "Now";
  const d = dates.find((x) => x.tool === s);
  return d && d.renews ? day(d.renews) : "At renewal";
};

const BILLED = { monthly: "Monthly", yearly: "Yearly upfront", commit: "Yearly paid monthly" };
const cents = (n) => Math.round(n * 10000) / 10000;

/**
 * The workbook. r is what review() returned, dates what renewals() returned.
 * settings: { keep: profit from a typical job, notice: days' warning before a renewal }
 */
export function stackWorkbook({ r, dates, settings, today, example }) {
  const SPARE = 15, TOP = 5, end = TOP + r.tools.length + SPARE - 1;
  const notice = Number(settings.notice) || 30, keep = Number(settings.keep) > 0 ? Number(settings.keep) : null;
  const S = (c) => `Subscriptions!$${c}$${TOP}:$${c}$${end}`;
  const now = r.current * 12, after = r.future * 12, saving = now - after, waiting = r.waiting * 12;
  const title = "Your software plan" + (example ? " (example, not real figures)" : "");

  // Summary
  const sum = [], at = {};
  const add = (key, cells) => { sum.push(cells); if (key) at[key] = "B" + sum.length; };
  const NOTICE = "Summary!$B$22";
  add("", [["title", title]]);
  add("", [["note", `Made ${day(today)} on After Five Founder. Yellow cells are yours to change, and everything else updates to match.`]]);
  add("", []);
  add("", [["section", "What you spend"]]);
  add("now", [["label", "You spend now, a year"], ["big", { f: `SUM(${S("J")})`, v: now }]]);
  add("after", [["label", "After your changes, a year"], ["big", { f: `SUM(${S("K")})`, v: after }]]);
  add("saving", [["label", "You’d save, a year"], ["best", { f: "B5-B6", v: saving }], ["note", "Once every change is in place."]]);
  add("start", [["label", "Can start now"], ["money", { f: `SUMIF(${S("D")},"Monthly",${S("L")})`, v: saving - waiting }], ["note", "From tools you pay for monthly."]]);
  add("wait", [["label", "Waits for a renewal"], ["money", { f: "B7-B8", v: waiting }], ["note", "Yearly plans usually run until they renew, so these savings start later."]]);
  add("done", [["label", "Done so far, a year"], ["money", { f: `SUMIF('Action plan'!$I$5:$I$204,"Yes",'Action plan'!$E$5:$E$204)`, v: 0 }], ["note", "Counts up as you mark actions done on the Action plan sheet."]]);
  add("", []);
  add("", [["section", "What it adds up to"]]);
  add("", [["label", "Each month"], ["cents", { f: "B5/12", v: now / 12 }]]);
  add("", [["label", "Each day"], ["cents", { f: "B5/365", v: now / 365 }]]);
  add("years", [["label", "Years to look ahead"], ["inWhole", 5]]);
  add("", [["label", "Spend over those years, as you are now"], ["money", { f: "B5*B15", v: now * 5 }], ["note", "If your tools, seats and prices never changed."]]);
  add("", [["label", "Spend over those years, after your changes"], ["money", { f: "B6*B15", v: after * 5 }]]);
  add("", [["label", "What you keep from a typical job or sale"], ["inMoney", keep], ["note", "After the costs of doing it."]]);
  add("", [["label", "Jobs a year to pay for your software"], ["whole", { f: 'IF(N(B18)>0,ROUNDUP(B5/B18,0),"")', v: keep ? Math.ceil(now / keep - 1e-9) : "" }]]);
  add("", []);
  add("", [["section", "Reminders"]]);
  add("notice", [["label", "Days’ notice before a renewal"], ["inWhole", notice], ["note", "Sets every “decide by” date. Check each contract, because some ask for more notice."]]);
  add("", []);
  add("", [["section", "Where the money goes"]]);
  const groups = {};
  r.tools.forEach((s) => { if (s.group) groups[s.group] = (groups[s.group] || 0) + s.now * 12; });
  const names = Object.keys(groups).sort((a, b) => groups[b] - groups[a]), g0 = sum.length + 1;
  names.forEach((g) => add("", [["text", g], ["money", { f: `SUMIF(${S("B")},A${sum.length + 1},${S("J")})`, v: groups[g] }]]));
  const g1 = sum.length;
  add("", [["text", "Anything else"], ["money", { f: names.length ? `B5-SUM(B${g0}:B${g1})` : "B5", v: Math.max(0, now - Object.values(groups).reduce((t, n) => t + n, 0)) }]]);
  add("", []);
  add("", [["section", "Next steps"]]);
  const steps = sum.length + 1;
  add("", [["note", "1. Work down the Action plan, and mark each one done."]]);
  add("", [["note", "2. Add your renewal dates on the Subscriptions sheet, and decide before each one."]]);
  add("", [["note", "3. Come back in six months and do it again. Prices and teams change."]]);
  const link = (url, text) => [["link", { f: `HYPERLINK("${url}","${text}")`, v: text }]];
  add("", link(PAGE, "Open the calculator again"));
  add("", link(PAGE + "#ai-limits", "How to get more out of free AI plans"));
  add("", []);
  add("", [["section", "Subscriptions sorted. What about the work around them?"]]);
  add("", [["note", "This workbook looks at what you pay for software. The Automation and AI Assessment looks at the jobs that still take up your time: which to automate first, what the options cost and pay back, and a 90-day plan. It’s a separate paid report for US businesses from Minnow Byte IT, Emma’s own company."]]);
  const pitch = sum.length;
  add("", link(ASSESSMENT, "See what the assessment covers"));
  const summary = { name: "Summary", widths: [46, 20, 62], rows: sum, merges: ["A1:C1", "A2:C2", ...[0, 1, 2].map((i) => `A${steps + i}:C${steps + i}`), `A${pitch}:C${pitch}`], heights: { 1: 28, [pitch]: 45 }, bars: `B${g0}:B${g1 + 1}` };
  if (at.notice !== "B22" || at.years !== "B15") throw new Error("Summary rows moved: update the formulas that point at them");

  // Subscriptions: one decision a tool, so changing one never leaves another figure wrong
  const subs = [[["title", "Subscriptions"]], [["note", "Change anything in yellow, or add tools in the empty rows. “New cost” is used when you choose Change."]], [], [
    "Tool", "What it’s for", "Plan", "Billed", "Your bill (each time)", "Seats you pay for", "Seats in use", "Decision", "New cost, a year", "Now, a year", "After, a year", "Saving, a year", "Next renewal", "Decide by", "Our price source", "Price checked",
  ].map((h) => ["header", h])];
  for (let i = 0; i < r.tools.length + SPARE; i++) {
    const s = r.tools[i], n = TOP + i, d = s && dates.find((x) => x.tool === s), row = s && s.row;
    const nowY = s ? s.now * 12 : 0, afterY = s ? s.cost * 12 : 0;
    const decision = !s ? "" : s.now - s.cost < 0.005 ? "Keep" : s.cost < 0.005 ? "Cancel" : "Change";
    subs.push([
      ["inText", s && s.name], ["inText", s && s.group], ["inText", s && row.plan], ["inText", s && BILLED[row.billing]],
      ["inCents", s ? cents(row.billing === "yearly" ? nowY : s.now) : null], ["inWhole", s ? Math.floor(+row.seats) : null], ["inWhole", s && +row.used >= 1 ? Math.floor(+row.used) : null], ["inText", decision],
      ["inCents", decision === "Change" ? cents(afterY) : null],
      ["money", { f: `IF(E${n}="","",IF(D${n}="Yearly upfront",E${n},E${n}*12))`, v: s ? nowY : "" }],
      ["money", { f: `IF(J${n}="","",IF(H${n}="Cancel",0,IF(AND(H${n}="Change",I${n}<>""),I${n},J${n})))`, v: s ? afterY : "" }],
      ["money", { f: `IF(J${n}="","",J${n}-K${n})`, v: s ? nowY - afterY : "" }],
      ["inDate", d && d.renews ? serial(d.renews) : null],
      ["date", { f: `IF(M${n}="","",M${n}-${NOTICE})`, v: d && d.renews ? serial(d.renews) - notice : "" }],
      ["text", s && s.product ? s.product.src : ""], ["date", s && s.product ? serial(s.product.checked) : null],
    ]);
  }
  const subscriptions = { name: "Subscriptions", widths: [30, 24, 24, 19, 14, 11, 10, 12, 14, 13, 13, 13, 15, 15, 44, 15], rows: subs, freeze: 4, filter: `A4:P${end}`, merges: ["A2:L2"], heights: { 1: 28, 4: 32 },
    lists: [{ ref: `D${TOP}:D${end}`, choices: Object.values(BILLED) }, { ref: `H${TOP}:H${end}`, choices: ["Keep", "Change", "Cancel"] }] };

  // Action plan: ticked changes first, then the ones to check, biggest saving first
  const recs = r.tools.flatMap((s) => s.recs.map((x) => ({ s, x }))).sort((a, b) => (b.x.on - a.x.on) || b.x.saving - a.x.saving);
  const acts = [[["title", "Action plan"]], [["note", "“Planned” actions are the ones you ticked. “To check” ones aren’t in your total. If one changes your mind, update that tool on the Subscriptions sheet too."]], [],
    ["Status", "Tool", "What to do", "Why, and what to check", "Saving, a year", "Can start", "Who", "Do by", "Done?"].map((h) => ["header", h])];
  const task = (status, tool, what, why, save, start) => acts.push([["text", status], ["text", tool], ["text", what], ["text", why], ["money", save], ["text", start], ["inText", ""], ["inDate", null], ["inText", ""]]);
  recs.forEach(({ s, x }) => { const [what, why] = recText(s, x); task(x.on ? "Planned" : "To check", s.name, what, why, cents(x.saving * 12), startOf(s, dates)); });
  r.tools.filter((s) => s.above).forEach((s) => task("To check", s.name, `Check your ${s.name} invoice`, `You pay ${year(s.above)} a year more than the list price. That can be tax, add-ons or an old plan.`, null, "Now"));
  for (let i = 0; i < 8; i++) task("", "", "", "", null, "");
  const last = acts.length;
  const actions = { name: "Action plan", widths: [12, 24, 40, 64, 14, 15, 16, 15, 10], rows: acts, freeze: 4, filter: `A4:I${last}`, merges: ["A2:H2"], heights: { 1: 28, 4: 20 }, lists: [{ ref: `I5:I${last}`, choices: ["Yes", "No"] }] };

  // Renewals: follows the dates on the Subscriptions sheet, and rolls each one on a year once it passes
  const t = serial(today);
  const ren = [[["title", "Renewals"]], [["note", "Yearly plans, soonest first when this was made. Dates come from the Subscriptions sheet and move on a year once they pass."]], [], ["Tool", "Next renewal", "Decide by", "Days until you decide", "Yearly cost now", "What to do"].map((h) => ["header", h])];
  dates.forEach((d) => {
    const n = ren.length + 1, src = TOP + r.tools.indexOf(d.tool), M = `Subscriptions!M${src}`, on = d.renews ? serial(d.renews) : null, left = on == null ? "" : on - notice - t;
    ren.push([["text", { f: `Subscriptions!A${src}`, v: d.tool.name }],
      ["date", { f: `IF(${M}="","Add the date",IF(${M}>=TODAY(),${M},EDATE(${M},12*ROUNDUP((TODAY()-${M})/365.25,0))))`, v: on == null ? "Add the date" : on }],
      ["date", { f: `IF(ISNUMBER(B${n}),B${n}-${NOTICE},"")`, v: on == null ? "" : on - notice }],
      ["whole", { f: `IF(ISNUMBER(C${n}),C${n}-TODAY(),"")`, v: left }],
      ["money", { f: `Subscriptions!J${src}`, v: d.tool.now * 12 }],
      ["text", { f: `IF(D${n}="","",IF(D${n}<0,"Decide now",IF(D${n}<=30,"Decide this month","Not yet")))`, v: left === "" ? "" : left < 0 ? "Decide now" : left <= 30 ? "Decide this month" : "Not yet" }]]);
  });
  if (!dates.length) ren.push([["note", "None of your tools are on a yearly plan."]]);
  const renew = { name: "Renewals", widths: [34, 18, 18, 20, 18, 24], rows: ren, merges: ["A2:F2"], heights: { 1: 28, 2: 30, 4: 20 }, freeze: 4 };

  return workbook([summary, actions, subscriptions, renew]);
}

const icsText = (t) => t.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/[\r\n]+/g, "\\n");
/** Calendar lines may hold 75 bytes, so longer ones carry on after a space. */
const fold = (line) => {
  const enc = new TextEncoder(); let out = "", size = 0;
  for (const ch of line) { const n = enc.encode(ch).length; if (size + n > 74) { out += "\r\n "; size = 1; } out += ch; size += n; }
  return out;
};

/** Reminders to decide before each renewal (every year), and one to check the whole list again. */
export function calendarFile(dates, today, stamp = new Date()) {
  const plus = (iso, days) => new Date(Date.parse(iso) + days * 86400000).toISOString().slice(0, 10);
  const flat = (iso) => iso.replace(/-/g, "");
  const made = stamp.toISOString().replace(/[-:]|\.\d+/g, "");
  const events = [];
  const event = (on, title, text, yearly) => events.push("BEGIN:VEVENT", `UID:${made}-${events.length}@afterfivefounder.com`, `DTSTAMP:${made}`, `DTSTART;VALUE=DATE:${flat(on)}`, `DTEND;VALUE=DATE:${flat(plus(on, 1))}`, ...(yearly ? ["RRULE:FREQ=YEARLY"] : []), `SUMMARY:${icsText(title)}`, `DESCRIPTION:${icsText(text)}`, "TRANSP:TRANSPARENT", "END:VEVENT");
  for (const d of dates.filter((x) => x.renews)) {
    const name = d.tool.name;
    if (d.late) event(plus(today, 1), `Decide now: ${name} renews ${day(d.renews)}`, "Keep it, change it or cancel it. Check how much notice they ask for.", false);
    const next = d.late ? `${+d.decide.slice(0, 4) + 1}${d.decide.slice(4)}`.replace("-02-29", "-02-28") : d.decide;
    event(next, `Decide: keep ${name}?`, "It renews soon. Would you buy it again? Check seats, plan and price before it renews.", true);
  }
  const later = new Date(Date.parse(today)); later.setUTCDate(1); later.setUTCMonth(later.getUTCMonth() + 6);
  event(later.toISOString().slice(0, 10), "Check your software list again", PAGE, false);
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//After Five Founder//Software stack//EN", "CALSCALE:GREGORIAN", ...events, "END:VCALENDAR", ""].map(fold).join("\r\n");
}
