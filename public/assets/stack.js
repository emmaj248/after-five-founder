// Software Stack Calculator (/tools/software-stack): the form and the results.
// Runs entirely in the browser: nothing is sent anywhere. Saves to localStorage.
// Prices live in stack-catalogue.js, the savings rules in stack-engine.js, and the wording, Excel
// workbook and calendar file in stack-export.js.
import { GROUPS, PRODUCTS } from "./stack-catalogue.js";
import { isFresh, isYearly, planOf, productOf, listCost, renewals, review } from "./stack-engine.js";
import { calendarFile, day, money, recText, stackWorkbook, startOf, year } from "./stack-export.js";

const root = document.getElementById("stackCalc");
if (root) start();

function start() {
  const KEY = "aff-stack-v2", OLD_KEY = "aff-stack-v1", SET_KEY = "aff-stack-settings";
  const $ = (s) => root.querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  const NEED = [["", "Not sure"], ["all", "Yes, just as it is"], ["some", "Yes, but a smaller plan"], ["rarely", "No"]];
  const BILLED = [["monthly", "Monthly"], ["yearly", "Yearly, up front"], ["commit", "Yearly plan, paid monthly"]];
  // One-tap products, in the order people tend to think of them. Everything else is in the list.
  const QUICK = ["quickbooks", "google-workspace", "microsoft-365", "canva", "zoom", "slack", "mailchimp", "square", "squarespace", "shopify", "chatgpt", "claude"];
  const EXAMPLE = [
    { product: "quickbooks", plan: "Plus", seats: "2", need: "some" },
    { product: "microsoft-365", plan: "Business Standard", seats: "5", used: "3", need: "all" },
    { product: "zoom", plan: "Pro", billing: "yearly", seats: "3", need: "all", renewsIn: 75 },
    { product: "canva", plan: "Pro", seats: "2" },
    { product: "calendly", plan: "Standard", billing: "yearly", seats: "2", need: "rarely", renewsIn: 20 },
    { product: "chatgpt", plan: "Plus", seats: "1" },
  ];
  const UNITS = { seat: ["Seats you pay for", "Seats in use"], flat: ["People using it", ""], channel: ["Social channels", "Channels in use"], location: ["Locations", "Locations in use"] };

  let nid = 1;
  const blank = () => ({ id: nid++, product: "", plan: "", name: "", group: "", billing: "monthly", seats: "", used: "", need: "", price: "", renews: "", picks: {} });

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "null");
      if (Array.isArray(saved) && saved.length) return saved.map((r) => ({ ...blank(), ...r }));
      // Lists saved by the first version: price was per seat, and every tool was typed in.
      const old = JSON.parse(localStorage.getItem(OLD_KEY) || "null");
      if (Array.isArray(old)) {
        const kept = old.filter((r) => r && (String(r.name || "").trim() || r.price)).map((r) => {
          const seats = Math.max(1, parseInt(r.seats, 10) || 1), each = parseFloat(r.price);
          return { ...blank(), product: "custom", name: r.name || "", group: r.group || "", billing: r.billing === "yearly" ? "yearly" : "monthly", seats, price: each >= 0 ? Math.round(each * seats * 100) / 100 : "" };
        });
        if (kept.length) return kept;
      }
    } catch (e) { /* a damaged list starts again */ }
    return [blank()];
  }
  let rows = load();
  rows.forEach((r, i) => { r.id = i + 1; });
  nid = rows.length + 1;
  let settings = { keep: "", notice: "30" };
  try { settings = { ...settings, ...JSON.parse(localStorage.getItem(SET_KEY) || "{}") }; } catch (e) { /* starts again */ }
  let mine = null; // their own list, kept aside while the example is showing
  const save = () => {
    if (mine) return; // the example is never saved over a real list
    try { localStorage.setItem(KEY, JSON.stringify(rows)); localStorage.setItem(SET_KEY, JSON.stringify(settings)); } catch (e) { /* private browsing */ }
  };
  const isBlank = (r) => !r.product && !String(r.name || "").trim() && !r.price;
  const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

  const options = (list, value) => list.map(([v, label]) => `<option value="${esc(v)}"${v === value ? " selected" : ""}>${esc(label)}</option>`).join("");
  const field = (cls, label, control) => `<label class="st-f ${cls}"><span>${label}</span>${control}</label>`;

  function listPrice(r) {
    const p = productOf(r), n = Math.floor(+r.seats);
    if (!p || !planOf(r) || !(n >= 1) || !isFresh(p)) return null;
    const cost = listCost(p, planOf(r), n, r.billing);
    return cost == null ? null : r.billing === "yearly" ? cost * 12 : cost;
  }

  function hint(r) {
    const p = productOf(r);
    if (!p || !planOf(r)) return "";
    const link = `<a href="${esc(p.src)}" target="_blank" rel="noopener">${esc(p.name)} prices</a>, checked ${day(p.checked)}`;
    if (!isFresh(p)) return `Our price is due for a re-check, so please type what you pay. ${link}.`;
    const list = listPrice(r);
    if (list != null) return `List price ${money(list)} a ${r.billing === "yearly" ? "year" : "month"}. Type your own if your bill is different. ${link}.`;
    return +r.seats >= 1 ? `We don't have a published price for this choice, so please type what you pay. ${link}.` : "";
  }

  function rowHtml(r, i) {
    const p = productOf(r), custom = r.product === "custom", unit = UNITS[p ? p.unit : "seat"];
    const people = p && p.people === "calendars" ? "Calendars" : unit[0];
    const groups = GROUPS.map((g) => {
      const items = PRODUCTS.filter((x) => x.group === g);
      return items.length ? `<optgroup label="${esc(g)}">${options(items.map((x) => [x.id, x.name]), r.product)}</optgroup>` : "";
    }).join("");
    const num = (k, extra = "") => `<input data-k="${k}" type="number" inputmode="numeric" min="1" step="1" value="${esc(r[k])}" ${extra}>`;
    const title = p ? p.name : r.name || "tool " + (i + 1);
    return `<div class="st-row" data-id="${r.id}" role="group" aria-label="${esc(title)}">` +
      field("st-product", "Product", `<select data-k="product"><option value="">Choose a product…</option>${groups}<optgroup label="Not listed?">${options([["custom", "Add my own"]], r.product)}</optgroup></select>`) +
      (custom
        ? field("st-plan", "Name and plan", `<input data-k="name" value="${esc(r.name)}" maxlength="80" autocomplete="off">`) + field("st-group", "What it’s for", `<select data-k="group">${options([["", "Choose…"], ...GROUPS.map((g) => [g, g])], r.group)}</select>`)
        : field("st-plan", "Plan", `<select data-k="plan"${p ? "" : " disabled"}>${options([["", "Choose a plan…"], ...(p ? p.plans.map((x) => [x.name, x.name]) : [])], r.plan)}</select>`)) +
      field("st-bill", "Billed", `<select data-k="billing">${options(BILLED, r.billing)}</select>`) +
      field("st-seats", people, num("seats", "required")) +
      (unit[1] ? field("st-used", unit[1], num("used", 'placeholder="All"')) : "") +
      field("st-need", "Would you buy it again?", `<select data-k="need">${options(NEED, r.need)}</select>`) +
      field("st-price", `Bill per ${r.billing === "yearly" ? "year" : "month"}`, `<span class="st-in"><i>$</i><input data-k="price" type="number" inputmode="decimal" min="0" step="0.01" value="${esc(r.price)}" placeholder="${listPrice(r) != null ? listPrice(r).toFixed(2) : "0.00"}"></span>`) +
      (isYearly(r.billing) ? field("st-renews", "Next renewal, if you know it", `<input data-k="renews" type="date" value="${esc(r.renews)}">`) : "") +
      `<button type="button" class="st-del" data-del="${r.id}" aria-label="Remove ${esc(title)}">&times;</button>` +
      `<p class="st-hint" data-hint>${hint(r)}</p><p class="st-miss" data-miss hidden></p></div>`;
  }
  function renderRows() { $("#stRows").innerHTML = rows.map(rowHtml).join(""); }

  const GAPS = { product: "Choose a product to count this one.", plan: "Choose a plan to count this one.", name: "Add a name to count this one.", seats: "Add the number to count this one.", price: "Add what you pay to count this one." };

  let dates = [];
  function renderRecs(r) {
    const recs = r.tools.flatMap((s) => s.recs.map((x) => ({ s, x }))).sort((a, b) => b.x.saving - a.x.saving);
    const card = ({ s, x }) => {
      const [title, why] = recText(s, x), start = startOf(s, dates);
      return `<label class="st-rec${x.on ? " on" : ""}"><input type="checkbox" data-rec="${esc(x.id)}"${x.on ? " checked" : ""}><span><b>${esc(title)}</b><small>${esc(why)}</small>${start === "Now" ? "" : `<small class="st-when">${start === "At renewal" ? "Saves from your next renewal." : `Saves from your renewal on ${esc(start)}.`}</small>`}</span><em>${year(x.saving)}<small>a year</small></em></label>`;
    };
    const ready = recs.filter(({ x }) => x.sure), check = recs.filter(({ x }) => !x.sure);
    const above = r.tools.filter((s) => s.above), rivals = r.tools.filter((s) => s.rival);
    let html = "";
    if (!r.tools.length) html = '<p class="st-quiet">Add a product, plan and seat count, and your suggestions will show here.</p>';
    else if (!recs.length) html = '<p class="st-quiet"><b>Nothing to cut here.</b> We couldn’t find a saving in what you’ve entered. Fill in seats in use, and whether you’d buy it again, to check further.</p>';
    else html = '<p class="st-quiet">Tick the ones you’d do. Your “after” figure changes as you go.</p>';
    if (ready.length) html += "<h3>Based on your answers</h3>" + ready.map(card).join("");
    if (check.length) html += '<h3>Check these first</h3><p class="st-quiet">These could save you money, but only you can tell if they fit. They’re not counted until you tick them.</p>' + check.map(card).join("");
    if (above.length) html += '<h3>Look at the invoice</h3><ul class="st-list">' + above.map((s) => `<li>You pay ${year(s.above)} a year more for <b>${esc(s.name)}</b> than its <a href="${esc(s.product.src)}" target="_blank" rel="noopener">list price</a>. That can be tax, add-ons or an old plan.</li>`).join("") + "</ul>";
    if (rivals.length) html += '<h3>Worth comparing</h3><p class="st-quiet">These start at a lower price for your number of people. We haven’t compared features or the work of moving, so they’re not in your total.</p><ul class="st-list">' + rivals.map((s) => `<li><b>${esc(s.name)}</b> ${s.now - s.cost > 0.005 ? `would cost ${year(s.cost)} a year after the changes you ticked` : `costs you ${year(s.cost)} a year`}. <a href="${esc(s.rival.src)}" target="_blank" rel="noopener">${esc(s.rival.product)} ${esc(s.rival.plan)}</a> is ${year(s.rival.cost)}.${s.rival.note ? " " + esc(s.rival.note) : ""}</li>`).join("") + "</ul>";
    const box = $("#stRecs"), focus = document.activeElement && document.activeElement.getAttribute("data-rec");
    box.innerHTML = html;
    if (focus) { const again = box.querySelector(`[data-rec="${focus}"]`); if (again) again.focus(); }
  }

  function renderMeaning(r) {
    const keep = parseFloat(settings.keep), whole = (n) => "$" + Math.round(n).toLocaleString("en-US");
    $("#stDay").textContent = money(r.current * 12 / 365);
    $("#stFive").textContent = whole(r.current * 60);
    $("#stFiveAfter").textContent = whole(r.future * 60);
    const jobs = (perMonth) => Math.ceil(perMonth * 12 / keep - 1e-9), a = jobs(r.current), b = jobs(r.future);
    $("#stJobs").textContent = !(keep > 0) || !r.current ? "" : `It takes ${a.toLocaleString("en-US")} ${a === 1 ? "job" : "jobs"} a year to pay for your software.` + (b < a ? ` After your changes, ${b.toLocaleString("en-US")}.` : "");
  }

  function renderRenewals() {
    const dated = dates.filter((d) => d.renews), undated = dates.length - dated.length;
    $("#stRenewals").innerHTML = !dates.length ? '<p class="st-quiet">None of your tools are on a yearly plan. You can still set a reminder to check this list again in six months.</p>'
      : (dated.length ? '<ul class="st-dates">' + dated.map((d) => `<li><span><b>${esc(d.tool.name)}</b><small>Renews ${day(d.renews)}</small></span><span class="${d.late ? "late" : ""}">${d.late ? "Decide now" : "Decide by " + day(d.decide)}</span></li>`).join("") + "</ul>" : "")
      + (undated ? `<p class="st-quiet">${undated === 1 ? "1 yearly tool has" : undated + " yearly tools have"} no renewal date yet. Your last receipt usually shows it.</p>` : "");
  }

  let last, speak;
  function recompute() {
    const r = last = review(rows);
    dates = renewals(r.tools, +settings.notice || 30, Date.parse(today()));
    $("#stNow").textContent = year(r.current);
    $("#stAfter").textContent = year(r.future);
    const saved = Math.round(r.current * 12) - Math.round(r.future * 12); // so the three figures always add up
    $("#stSave").textContent = "$" + saved.toLocaleString("en-US");
    const waits = Math.min(saved, Math.round(r.waiting * 12));
    $("#stStarts").textContent = waits > 0 ? (waits >= saved ? "All of it starts when your yearly plans renew." : `$${(saved - waits).toLocaleString("en-US")} can start now. The rest starts when your yearly plans renew.`) : "";
    const bar = document.getElementById("stBar");
    bar.textContent = r.tools.length ? `${year(r.current)} a year now, ${year(r.future)} after` : "";
    bar.hidden = !r.tools.length;
    clearTimeout(speak);
    speak = setTimeout(() => { $("#stSay").textContent = r.tools.length ? `You spend ${year(r.current)} a year now, and ${year(r.future)} after the changes you tick.` : ""; }, 1200);
    $("#stMonthly").textContent = money(r.current);
    $("#stCount").textContent = r.tools.length;
    const by = {};
    r.tools.forEach((s) => { const g = s.group || "Not grouped yet"; (by[g] = by[g] || { sum: 0, tools: [] }).sum += s.now; by[g].tools.push(s.name); });
    const groups = Object.keys(by).sort((a, b) => by[b].sum - by[a].sum);
    $("#stGroups").innerHTML = groups.length ? groups.map((g) => `<div class="st-g"><div class="st-g-top"><span>${esc(g)} <small>${by[g].tools.length}${by[g].tools.length === 1 ? " tool" : " tools"}</small></span><b>${year(by[g].sum)}<small>/yr</small></b></div><div class="st-bar"><span style="width:${(r.current > 0 ? by[g].sum / r.current * 100 : 0).toFixed(1)}%"></span></div></div>`).join("") : '<p class="st-empty">Add a tool to see where the money goes.</p>';
    const overlaps = groups.filter((g) => g !== "Not grouped yet" && g !== "Other" && g !== "Chat & video calls" && by[g].tools.length > 1);
    const ov = $("#stOverlap");
    ov.hidden = !overlaps.length;
    ov.innerHTML = overlaps.length ? '<p class="st-ov-h">Worth a second look</p>' + overlaps.map((g) => `<p><b>${by[g].tools.length} tools for ${esc(g.toLowerCase())}</b>: ${by[g].tools.map(esc).join(", ")}. Could one of them do the job? Sometimes two is on purpose.</p>`).join("") : "";
    const gaps = new Map(r.incomplete.map((x) => [x.id, x.gap]));
    root.querySelectorAll(".st-row").forEach((el) => {
      const gap = gaps.get(+el.getAttribute("data-id")), miss = el.querySelector("[data-miss]");
      miss.hidden = !gap;
      miss.textContent = gap ? GAPS[gap] : "";
    });
    const waiting = $("#stWaiting");
    waiting.hidden = !r.incomplete.length;
    waiting.textContent = r.incomplete.length === 1 ? "1 tool isn’t counted yet. It needs a bit more detail." : `${r.incomplete.length} tools aren’t counted yet. They need a bit more detail.`;
    renderRecs(r);
    renderMeaning(r);
    renderRenewals();
    save();
  }

  function onEdit(e) {
    const k = e.target.getAttribute("data-k"); if (!k) return;
    const el = e.target.closest(".st-row"), r = rows.find((x) => x.id === +el.getAttribute("data-id"));
    if (!r || String(r[k]) === e.target.value) return;
    const was = r[k];
    r[k] = e.target.value;
    if (k === "product") { r.plan = ""; r.price = ""; r.used = ""; r.picks = {}; if (r.product !== "custom") { r.name = ""; r.group = ""; } }
    // A bill typed for one billing period is wrong for the other, so ask again.
    if (k === "plan" || k === "billing") r.price = k === "plan" ? "" : r.product === "custom" && (r.billing === "yearly") === (was === "yearly") ? r.price : "";
    if (["product", "plan", "billing", "need"].includes(k)) r.picks = {};
    if (k === "product" || k === "plan" || k === "billing") {
      const next = document.createElement("div");
      next.innerHTML = rowHtml(r, rows.indexOf(r));
      el.replaceWith(next.firstChild);
      const again = root.querySelector(`.st-row[data-id="${r.id}"] [data-k="${k}"]`); if (again) again.focus();
    } else {
      el.querySelector("[data-hint]").innerHTML = hint(r);
      const list = listPrice(r);
      el.querySelector("[data-k=price]").placeholder = list != null ? list.toFixed(2) : "0.00";
    }
    recompute();
  }
  $("#stRows").addEventListener("input", onEdit);
  $("#stRows").addEventListener("change", onEdit);
  $("#stRows").addEventListener("click", (e) => {
    const b = e.target.closest("[data-del]"); if (!b) return;
    rows = rows.filter((x) => x.id !== +b.getAttribute("data-del"));
    if (!rows.length) rows.push(blank());
    renderRows(); recompute(); $("#stAdd").focus();
  });
  $("#stRecs").addEventListener("change", (e) => {
    const key = e.target.getAttribute("data-rec"); if (!key) return;
    const [id, kind] = key.split(":"), r = rows.find((x) => x.id === +id); if (!r) return;
    r.picks = { ...r.picks, [kind]: e.target.checked };
    recompute();
  });
  $("#stAdd").addEventListener("click", () => {
    rows.push(blank()); renderRows(); recompute();
    const all = root.querySelectorAll(".st-row [data-k=product]"); all[all.length - 1].focus();
  });
  $("#stClear").addEventListener("click", () => {
    if (!confirm("Clear every tool from this list? This only affects this browser.")) return;
    rows = [blank()]; settings = { keep: "", notice: "30" };
    $("#stKeep").value = ""; $("#stNotice").value = "30";
    try { localStorage.removeItem(OLD_KEY); } catch (e) { /* private browsing */ }
    renderRows(); recompute();
  });
  $("#stQuick").innerHTML = QUICK.map((id) => `<button type="button" data-quick="${id}">+ ${esc(PRODUCTS.find((p) => p.id === id).name)}</button>`).join("");
  $("#stQuick").addEventListener("click", (e) => {
    const id = e.target.getAttribute("data-quick"); if (!id) return;
    let r = rows.find(isBlank);
    if (!r) rows.push(r = blank());
    r.product = id;
    renderRows(); recompute();
    root.querySelector(`.st-row[data-id="${r.id}"] [data-k=plan]`).focus();
  });

  function showExample(on) {
    if (on) { mine = { rows, settings }; rows = EXAMPLE.map(({ renewsIn, ...x }) => ({ ...blank(), ...x, renews: renewsIn ? new Date(Date.parse(today()) + renewsIn * 86400000).toISOString().slice(0, 10) : "" })); settings = { keep: "150", notice: "30" }; }
    else { rows = mine.rows; settings = mine.settings; mine = null; }
    $("#stKeep").value = settings.keep; $("#stNotice").value = settings.notice;
    $("#stExample").hidden = !on; $("#stTry").hidden = on; $("#stClear").hidden = on;
    renderRows(); recompute();
    (on ? $("#stBack") : $("#stTry")).focus();
  }
  $("#stTry").addEventListener("click", () => showExample(true));
  $("#stBack").addEventListener("click", () => showExample(false));

  $("#stKeep").value = settings.keep;
  $("#stNotice").value = settings.notice;
  $("#stKeep").addEventListener("input", (e) => { settings.keep = e.target.value; renderMeaning(last); save(); });
  $("#stNotice").addEventListener("change", (e) => { settings.notice = e.target.value; recompute(); });

  function download(name, type, data, note) {
    const a = document.createElement("a"), url = URL.createObjectURL(new Blob([data], { type }));
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    const n = $("#stNote"); n.textContent = note; setTimeout(() => { n.textContent = ""; }, 8000);
  }
  $("#stExport").addEventListener("click", () => {
    if (!last.tools.length) { $("#stNote").textContent = "Add at least one tool first."; return; }
    download(mine ? "software-plan-example.xlsx" : "software-plan.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      stackWorkbook({ r: last, dates, settings, today: today(), example: !!mine }), "Downloaded. It opens in Excel, Google Sheets or Numbers.");
  });
  $("#stCal").addEventListener("click", () => {
    if (mine) { $("#stNote").textContent = "Go back to your own list to make reminders."; return; }
    download("software-reminders.ics", "text/calendar", calendarFile(dates, today()), "Downloaded. Open the file to add the reminders to your calendar.");
  });

  renderRows();
  recompute();
}
