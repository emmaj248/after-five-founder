// Software Stack Calculator (/tools/software-stack): the form and the results.
// Runs entirely in the browser: nothing is sent anywhere. Saves to localStorage and exports CSV.
// Prices live in stack-catalogue.js and the savings rules in stack-engine.js.
import { GROUPS, PRODUCTS } from "./stack-catalogue.js";
import { isFresh, planOf, productOf, listCost, review } from "./stack-engine.js";

const root = document.getElementById("stackCalc");
if (root) start();

function start() {
  const KEY = "aff-stack-v2", OLD_KEY = "aff-stack-v1";
  const $ = (s) => root.querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const money = (n) => "$" + (Math.round((+n || 0) * 100) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const year = (perMonth) => "$" + Math.round((+perMonth || 0) * 12).toLocaleString("en-US");
  const day = (iso) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

  const NEED = [["", "Not sure"], ["all", "We use everything on it"], ["some", "We only need the basics"], ["rarely", "We hardly use it"]];
  const UNITS = { seat: ["Seats you pay for", "Seats in use"], flat: ["People using it", ""], channel: ["Social channels", "Channels in use"], location: ["Locations", "Locations in use"] };

  let nid = 1;
  const blank = () => ({ id: nid++, product: "", plan: "", name: "", group: "", billing: "monthly", seats: "", used: "", need: "", price: "", picks: {} });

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
    return [blank(), blank(), blank()];
  }
  let rows = load();
  rows.forEach((r, i) => { r.id = i + 1; });
  nid = rows.length + 1;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(rows)); } catch (e) { /* private browsing */ } };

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
      field("st-bill", "Billed", `<select data-k="billing">${options([["monthly", "Monthly"], ["yearly", "Yearly"]], r.billing)}</select>`) +
      field("st-seats", people, num("seats", "required")) +
      (unit[1] ? field("st-used", unit[1], num("used", 'placeholder="All"')) : "") +
      field("st-need", "How much do you need it?", `<select data-k="need">${options(NEED, r.need)}</select>`) +
      field("st-price", `Bill per ${r.billing === "yearly" ? "year" : "month"}`, `<span class="st-in"><i>$</i><input data-k="price" type="number" inputmode="decimal" min="0" step="0.01" value="${esc(r.price)}" placeholder="${listPrice(r) != null ? listPrice(r).toFixed(2) : "0.00"}"></span>`) +
      `<button type="button" class="st-del" data-del="${r.id}" aria-label="Remove ${esc(title)}">&times;</button>` +
      `<p class="st-hint" data-hint>${hint(r)}</p><p class="st-miss" data-miss hidden></p></div>`;
  }
  function renderRows() { $("#stRows").innerHTML = rows.map(rowHtml).join(""); }

  const GAPS = { product: "Choose a product to count this one.", plan: "Choose a plan to count this one.", name: "Add a name to count this one.", seats: "Add the number to count this one.", price: "Add what you pay to count this one." };

  function recText(s, x) {
    const noun = s.product && s.product.unit === "channel" ? "channel" : s.product && s.product.unit === "location" ? "location" : "seat";
    const note = x.note ? " " + x.note : "";
    switch (x.kind) {
      case "cancel": return [`Cancel ${s.name}`, "You said you hardly use it. Save anything you need from it first."];
      case "seats": return [`Cut ${s.name} from ${x.from} to ${x.to} ${noun}${x.to === 1 ? "" : "s"}`, x.unsure ? "This only saves money if you're charged per person. Check your bill." : "You're paying for more than you use."];
      case "upgrade": return [`Move ${s.name} up from ${x.from} to ${x.to}`, "The higher plan's list price is less than you pay now." + note];
      case "downgrade": return [`Move ${s.name} down from ${x.from} to ${x.to}`, (s.row.need === "some" ? "You said you only need the basics." : "Only if you don't need everything on the plan you have.") + (x.yearly ? " This price is for paying yearly." : "") + note + " Compare the features before you switch."];
      case "yearly": return [`Pay for ${s.name} yearly`, (x.about ? "The company says this saves about 16%, so the figure is approximate. " : "") + "You pay the whole year up front, so only do this for tools you're sure about."];
      case "covered": return [x.upgrade ? `Move ${x.host} up to ${x.upgrade} and drop ${s.name}` : `Drop ${s.name}`, `${x.host} already includes ${x.job}.` + (x.upgrade ? ` Moving up costs ${year(x.extra)} more a year, which is taken off this saving.` : "") + " Check it does everything you need first."];
    }
  }

  function renderRecs(r) {
    const recs = r.tools.flatMap((s) => s.recs.map((x) => ({ s, x }))).sort((a, b) => b.x.saving - a.x.saving);
    const rivals = r.tools.filter((s) => s.rival);
    let html = "";
    if (!r.tools.length) html = '<p class="st-quiet">Add a product, plan and seat count above, and your suggestions will show here.</p>';
    else if (!recs.length) html = '<p class="st-quiet"><b>Nothing to cut here.</b> We couldn’t find a saving in what you’ve entered. Fill in seats in use and how much you need each tool to check further.</p>';
    else html = '<p class="st-quiet">Tick the ones you’d do. Your “after” figure changes as you go.</p>' + recs.map(({ s, x }) => {
      const [title, why] = recText(s, x);
      return `<label class="st-rec${x.on ? " on" : ""}"><input type="checkbox" data-rec="${esc(x.id)}"${x.on ? " checked" : ""}><span><b>${esc(title)}</b><small>${esc(why)}</small></span><em>${year(x.saving)}<small>a year</small></em></label>`;
    }).join("");
    if (rivals.length) html += '<h3>Worth comparing</h3><p class="st-quiet">These start at a lower price for your number of people. We haven’t compared features or the work of moving, so they’re not in your total.</p><ul class="st-rivals">' + rivals.map((s) => `<li><b>${esc(s.name)}</b> now costs you ${year(s.cost)} a year. <a href="${esc(s.rival.src)}" target="_blank" rel="noopener">${esc(s.rival.product)} ${esc(s.rival.plan)}</a> is ${year(s.rival.cost)}.${s.rival.note ? " " + esc(s.rival.note) : ""}</li>`).join("") + "</ul>";
    const box = $("#stRecs"), focus = document.activeElement && document.activeElement.getAttribute("data-rec");
    box.innerHTML = html;
    if (focus) { const again = box.querySelector(`[data-rec="${focus}"]`); if (again) again.focus(); }
  }

  let last;
  function recompute() {
    const r = last = review(rows);
    $("#stNow").textContent = year(r.current);
    $("#stAfter").textContent = year(r.future);
    $("#stSave").textContent = year(r.saving);
    $("#stMonthly").textContent = money(r.current);
    $("#stCount").textContent = r.tools.length;
    const by = {};
    r.tools.forEach((s) => { const g = s.group || "Not grouped yet"; (by[g] = by[g] || { sum: 0, tools: [] }).sum += s.now; by[g].tools.push(s.name); });
    const groups = Object.keys(by).sort((a, b) => by[b].sum - by[a].sum);
    $("#stGroups").innerHTML = groups.length ? groups.map((g) => `<div class="st-g"><div class="st-g-top"><span>${esc(g)} <small>${by[g].tools.length}${by[g].tools.length === 1 ? " tool" : " tools"}</small></span><b>${year(by[g].sum)}<small>/yr</small></b></div><div class="st-bar"><span style="width:${(r.current > 0 ? by[g].sum / r.current * 100 : 0).toFixed(1)}%"></span></div></div>`).join("") : '<p class="st-empty">Add a tool to see where the money goes.</p>';
    const overlaps = groups.filter((g) => g !== "Not grouped yet" && g !== "Other" && by[g].tools.length > 1);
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
    save();
  }

  function onEdit(e) {
    const k = e.target.getAttribute("data-k"); if (!k) return;
    const el = e.target.closest(".st-row"), r = rows.find((x) => x.id === +el.getAttribute("data-id"));
    if (!r || String(r[k]) === e.target.value) return;
    r[k] = e.target.value;
    if (k === "product") { r.plan = ""; r.price = ""; r.used = ""; r.picks = {}; if (r.product !== "custom") { r.name = ""; r.group = ""; } }
    if (k === "plan" || k === "billing") r.price = r.product === "custom" ? r.price : "";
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
    rows = [blank(), blank(), blank()];
    try { localStorage.removeItem(OLD_KEY); } catch (e) { /* private browsing */ }
    renderRows(); recompute();
  });
  $("#stExport").addEventListener("click", () => {
    // A name starting with = + - or @ would run as a formula in a spreadsheet, so it's quoted as text.
    const cell = (v) => { v = typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? "'" + v : String(v == null ? "" : v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    const yr = (n) => Math.round(n * 1200) / 100;
    const L = [["Tool", "Plan", "What it's for", "Billed", "Seats", "Now, per year", "After, per year", "Saving, per year", "Changes ticked"]];
    last.tools.forEach((s) => L.push([s.name, s.row.plan, s.group, s.row.billing, +s.row.seats, yr(s.now), yr(s.cost), yr(s.now - s.cost), s.recs.filter((x) => x.on).map((x) => recText(s, x)[0]).join("; ")]));
    L.push([], ["Total", "", "", "", "", yr(last.current), yr(last.future), yr(last.saving), ""]);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + L.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
    a.download = "after-five-founder-software-stack.csv";
    document.body.appendChild(a); a.click(); a.remove();
    const n = $("#stNote"); n.textContent = "Downloaded. It opens in Excel or Google Sheets."; setTimeout(() => { n.textContent = ""; }, 5000);
  });

  renderRows();
  recompute();
}
