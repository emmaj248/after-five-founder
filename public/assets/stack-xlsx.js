// A small Excel (.xlsx) writer for the Software Stack calculator. No page code and no library: a
// workbook is a zip of XML files, stored without compression. Text goes in as text, so nothing a
// person types can run as a formula; only formulas written here in code are formulas.
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PKG = "http://schemas.openxmlformats.org/package/2006/relationships";

const esc = (t) => String(t == null ? "" : t).replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const col = (i) => String.fromCharCode(65 + i);
/** Excel's day number for a YYYY-MM-DD date. */
export const serial = (iso) => Math.round(Date.parse(iso) / 86400000) + 25569;

// Fonts, fills and borders by position; each named style picks one of each.
const FONTS = ['<sz val="11"/><color rgb="FF1A1512"/>', '<b/><sz val="11"/><color rgb="FF1A1512"/>', '<b/><sz val="20"/><color rgb="FF1A1512"/>', '<sz val="10"/><color rgb="FF5A534B"/>', '<b/><sz val="11"/><color rgb="FFFFFFFF"/>', '<b/><sz val="13"/><color rgb="FF7A5C2E"/>', '<u/><sz val="11"/><color rgb="FF7A5C2E"/>', '<b/><sz val="16"/><color rgb="FF1A1512"/>'];
const FILLS = ["", "", "FF302A25", "FFFFF6DC", "FFF2ECE1", "FFD9BF8F"];
const FORMATS = { 164: '"$"#,##0.00', 165: '"$"#,##0', 166: "mmm d, yyyy" };
const STYLES = {
  plain: [0, 0, 0, 0], title: [2, 0, 0, 0], note: [3, 0, 0, 0, "note"], section: [5, 0, 0, 0], header: [4, 2, 0, 1, "wrap"], bold: [1, 0, 0, 0],
  text: [0, 0, 0, 1, "wrap"], cents: [0, 0, 164, 1], money: [0, 0, 165, 1], whole: [0, 0, 1, 1], date: [0, 0, 166, 1, "left"],
  label: [1, 4, 0, 1, "wrap"], big: [7, 0, 165, 1], best: [7, 5, 165, 1], link: [6, 0, 0, 0],
  inText: [0, 3, 0, 1, "wrap"], inCents: [0, 3, 164, 1], inMoney: [0, 3, 165, 1], inWhole: [0, 3, 1, 1], inDate: [0, 3, 166, 1, "left"],
};
const styleId = Object.fromEntries(Object.keys(STYLES).map((k, i) => [k, i]));

function stylesXml() {
  const side = (n) => `<${n} style="thin"><color rgb="FFE0D3BF"/></${n}>`;
  const xf = ([font, fill, num, border, align]) => `<xf numFmtId="${num}" fontId="${font}" fillId="${fill}" borderId="${border}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"${align === "wrap" ? ' wrapText="1"' : align === "note" ? ' horizontal="left" wrapText="1" indent="1"' : align === "left" ? ' horizontal="left"' : ""}/></xf>`;
  return `${XML}<styleSheet xmlns="${MAIN}"><numFmts count="3">${Object.entries(FORMATS).map(([id, f]) => `<numFmt numFmtId="${id}" formatCode="${esc(f)}"/>`).join("")}</numFmts>` +
    `<fonts count="${FONTS.length}">${FONTS.map((f) => `<font>${f}<name val="Calibri"/><family val="2"/></font>`).join("")}</fonts>` +
    `<fills count="${FILLS.length}"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${FILLS.slice(2).map((c) => `<fill><patternFill patternType="solid"><fgColor rgb="${c}"/><bgColor indexed="64"/></patternFill></fill>`).join("")}</fills>` +
    `<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>${["left", "right", "top", "bottom"].map(side).join("")}<diagonal/></border></borders>` +
    `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${Object.keys(STYLES).length}">${Object.values(STYLES).map(xf).join("")}</cellXfs>` +
    `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
}

/** A cell is null, or [style, value], or [style, { f: formula, v: the answer today }]. */
function cellXml(ref, cell) {
  if (!cell) return "";
  const [style, value] = cell, open = `<c r="${ref}" s="${styleId[style]}"`;
  if (value == null || value === "") return open + "/>";
  if (typeof value === "number") return `${open}><v>${value}</v></c>`;
  if (typeof value === "object") return typeof value.v === "number" ? `${open}><f>${esc(value.f)}</f><v>${value.v}</v></c>` : `${open} t="str"><f>${esc(value.f)}</f><v>${esc(value.v)}</v></c>`;
  return `${open} t="inlineStr"><is><t xml:space="preserve">${esc(value)}</t></is></c>`;
}

/** sheet: { name, widths, rows: [cells], heights: {row: pt}, freeze, filter, merges, lists: [{ref, choices}], bars } */
function sheetXml(sheet, first) {
  const rows = sheet.rows.map((cells, i) => {
    const h = (sheet.heights || {})[i + 1];
    return cells && cells.length ? `<row r="${i + 1}"${h ? ` ht="${h}" customHeight="1"` : ""}>${cells.map((c, j) => cellXml(col(j) + (i + 1), c)).join("")}</row>` : "";
  }).join("");
  const pane = sheet.freeze ? `<pane xSplit="1" ySplit="${sheet.freeze}" topLeftCell="B${sheet.freeze + 1}" activePane="bottomRight" state="frozen"/>` : "";
  const merges = (sheet.merges || []).map((m) => `<mergeCell ref="${m}"/>`).join("");
  const lists = (sheet.lists || []).map((l) => `<dataValidation type="list" allowBlank="1" showErrorMessage="1" errorStyle="warning" sqref="${l.ref}"><formula1>${esc(`"${l.choices.join(",")}"`)}</formula1></dataValidation>`).join("");
  return `${XML}<worksheet xmlns="${MAIN}" xmlns:r="${REL}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0"${first ? ' tabSelected="1"' : ""} workbookViewId="0">${pane}</sheetView></sheetViews>` +
    `<cols>${sheet.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${rows}</sheetData>` +
    (sheet.filter ? `<autoFilter ref="${sheet.filter}"/>` : "") + (merges ? `<mergeCells count="${sheet.merges.length}">${merges}</mergeCells>` : "") +
    (sheet.bars ? `<conditionalFormatting sqref="${sheet.bars}"><cfRule type="dataBar" priority="1"><dataBar><cfvo type="num" val="0"/><cfvo type="max"/><color rgb="FFD9BF8F"/></dataBar></cfRule></conditionalFormatting>` : "") +
    (lists ? `<dataValidations count="${sheet.lists.length}">${lists}</dataValidations>` : "") +
    `<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;
}

const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc32 = (bytes) => { let c = 0xFFFFFFFF; for (const b of bytes) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };

/** Zips named text files without compressing them. */
function zip(files) {
  const enc = new TextEncoder(), parts = [], index = [];
  let at = 0;
  const head = (sig, size, set) => { const b = new Uint8Array(size), v = new DataView(b.buffer); v.setUint32(0, sig, true); set(v); return b; };
  for (const [name, text] of Object.entries(files)) {
    const n = enc.encode(name), data = enc.encode(text), crc = crc32(data), start = at;
    // 0x21 is 1 January 1980, the earliest date a zip can hold; Excel ignores it.
    const common = (v, o) => { v.setUint16(o, 20, true); v.setUint16(o + 8, 0x21, true); v.setUint32(o + 10, crc, true); v.setUint32(o + 14, data.length, true); v.setUint32(o + 18, data.length, true); v.setUint16(o + 22, n.length, true); };
    parts.push(head(0x04034B50, 30, (v) => common(v, 4)), n, data);
    at += 30 + n.length + data.length;
    index.push(head(0x02014B50, 46, (v) => { v.setUint16(4, 20, true); common(v, 6); v.setUint32(42, start, true); }), n);
  }
  const size = index.reduce((t, b) => t + b.length, 0), count = index.length / 2;
  const end = head(0x06054B50, 22, (v) => { v.setUint16(8, count, true); v.setUint16(10, count, true); v.setUint32(12, size, true); v.setUint32(16, at, true); });
  const all = [...parts, ...index, end], out = new Uint8Array(at + size + 22);
  let o = 0;
  for (const b of all) { out.set(b, o); o += b.length; }
  return out;
}

/** The whole workbook as bytes, ready to download. */
export function workbook(sheets) {
  const type = "application/vnd.openxmlformats-officedocument.spreadsheetml";
  const each = (f) => sheets.map((s, i) => f(s, i + 1)).join("");
  const names = each((s, n) => { if (!s.filter) return ""; const [a, b] = s.filter.split(":").map((x) => x.replace(/^([A-Z]+)(\d+)$/, "$$$1$$$2")); return `<definedName name="_xlnm._FilterDatabase" localSheetId="${n - 1}" hidden="1">'${esc(s.name)}'!${a}:${b}</definedName>`; });
  return zip({
    "[Content_Types].xml": `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${type}.sheet.main+xml"/>${each((s, n) => `<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="${type}.worksheet+xml"/>`)}<Override PartName="/xl/styles.xml" ContentType="${type}.styles+xml"/></Types>`,
    "_rels/.rels": `${XML}<Relationships xmlns="${PKG}"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `${XML}<workbook xmlns="${MAIN}" xmlns:r="${REL}"><bookViews><workbookView/></bookViews><sheets>${each((s, n) => `<sheet name="${esc(s.name)}" sheetId="${n}" r:id="rId${n}"/>`)}</sheets>${names ? `<definedNames>${names}</definedNames>` : ""}<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`,
    "xl/_rels/workbook.xml.rels": `${XML}<Relationships xmlns="${PKG}">${each((s, n) => `<Relationship Id="rId${n}" Type="${REL}/worksheet" Target="worksheets/sheet${n}.xml"/>`)}<Relationship Id="rId${sheets.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": stylesXml(),
    ...Object.fromEntries(sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s, !i)])),
  });
}
