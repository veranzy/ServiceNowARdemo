// Portal form value capture and dependent-field refresh.
import { BILLING_KINDS, TABLES, clearHidden, fieldVisible } from "./schema.js";
import { $, S } from "./state.js";
import { cents, fmt } from "./util.js";
import { render } from "./views/app.js";
import { colTotal, contractBox, custResults, formAlert, formSide, gstSum, invSum, itemTotals } from "./views/portal.js";
import { giroPurposesFor, giroContracts, giroTarget, giroTypesFor, itemCalc, prefillBillTo, rowCalc, targetContract, validateARi } from "./records.js";
import { TEMPLATES, downloadTemplate, readTemplate } from "./excel.js";
import { P } from "./ws-nav.js";

// ---------- form value capture ----------
export function coerce(table, key, el) {
  const f = TABLES[table].fields.find(x => x.key === key); if (!f) return el.value;
  if (el.type === "checkbox") return el.checked;
  if (el.type === "file") return el.files?.[0]?.name || "";
  if (f.type === "Currency") return el.value === "" ? 0 : cents(el.value);
  if (f.type === "Integer" || f.type === "Decimal") return el.value === "" ? 0 : Number(el.value);
  if (key === "aliases") return el.value.split(",").map(s => s.trim()).filter(Boolean);
  if (f.type === "Reference") return el.value || null;
  if (f.type === "List") return [...el.selectedOptions].map(o => o.value);   // multi-select (e.g. Contract owner)
  return el.value;
}

/** Portal form: clear a field's error in place and refresh the alert + submit sidebar without re-rendering. */
export function portalFieldUpdated(el) {
  const errs = P().errors;
  if (errs[el.name]) {
    delete errs[el.name];
    const lab = el.closest(".ffield"); lab?.classList.remove("has-err"); lab?.querySelector(".ferr")?.remove(); el.removeAttribute("aria-invalid");
    const a = $("pfAlert"); if (a) a.innerHTML = formAlert(Object.keys(errs).length);
  }
  // refresh the summary but keep the Submit button node, so a click that caused this change (blur) still submits
  const info = document.querySelector("#pfSide .side-info");
  if (info) { const tmp = document.createElement("div"); tmp.innerHTML = formSide(P().draft); info.replaceWith(tmp.querySelector(".side-info")); }
  else { const side = $("pfSide"); if (side) side.innerHTML = formSide(P().draft); }
}

/** AR-i contract step changed: drop a prefilled bill-to (it belonged to the previous choice) and prefill again. */
export function contractChanged(d) {
  if (d.form === "AR-ii" || d.form === "AR-x" || d.form === "AR-xiii" || d.form === "AR-xiv") return;   // AR-ii, AR-x, Imprest: no customer or contract step
  if (d.form === "COL") {                           // Collections: no contract step. AC-10: cost centres follow the requesting department
    const ok = id => S.costCentres.some(c => c.id === id && c.department === d.department);
    for (const r of d.colAlloc || []) if (r.costCentre && !ok(r.costCentre)) r.costCentre = "";
    return;
  }
  if (d.form === "AR-ix") {
    // AR-ix: the applicant is prefilled from the contract's bill-to (cleared again when the contract changes)
    if (d.applicantPrefilled) { Object.assign(d, { applicantName: "", applicantEmail: "", applicantMobile: "" }); delete d.applicantPrefilled; }
    // AR-ix decision 22 (E8.5): a department change can take the chosen contract out of the requester's list
    if (d.contractOption === "existing" && d.contractId && !giroContracts(d).some(k => k.id === d.contractId)) d.contractId = "";
    if (d.contractOption === "existing" && !giroContracts(d).length) d.contractOption = "";
    // AR-ix decision 25: the contract option limits the purpose (no contract → Carpark / Others; existing or new → Rental / Others)
    if (d.giroPurpose && !giroPurposesFor(d).includes(d.giroPurpose)) d.giroPurpose = "";
    const k = giroTarget(d);
    // AR-ix decision 14: the contract decides the type (Add only, or Remove only when GIRO is active)
    const types = giroTypesFor(d); d.giroType = types.length === 1 ? types[0] : "";
    if (k?.billToName && !d.applicantName && !d.applicantEmail) Object.assign(d, { applicantName: k.billToName, applicantEmail: k.billToEmail || "", applicantMobile: k.billToPhone || "", applicantPrefilled: true });
    const now = validateARi(d); for (const key of Object.keys(P().errors)) if (!now[key]) delete P().errors[key];
    return;
  }
  if (d.billToPrefilled) { Object.assign(d, { billToName: "", billToEmail: "", billToPhone: "", billToAddress: "" }); delete d.billToPrefilled; }
  prefillBillTo(d);
  // Invoice details: attention to defaults to the contract's (or shell's) bill-to person
  if (d.attnPrefilled) { Object.assign(d, { attnName: "", attnEmail: "" }); delete d.attnPrefilled; }
  const tk = d.contractOption === "existing" ? S.contracts.find(x => x.id === d.contractId) : d.contractOption === "none" ? targetContract(d) : null;
  if (tk?.billToName && !d.attnName && !d.attnEmail) Object.assign(d, { attnName: tk.billToName, attnEmail: tk.billToEmail || "", attnPrefilled: true });
  const now = validateARi(d); for (const k of Object.keys(P().errors)) if (!now[k]) delete P().errors[k];
}
export const resetContract = d => { Object.assign(d, { contractOption: "", contractId: null }); contractChanged(d); };

/** Excel template picked on AR-ii / AR-x: read it in the browser; its rows become tasks on submit (PT-69). */
export async function readXl(file) {
  const dr = P().draft; Object.assign(dr, { xlBusy: true, xlError: "" }); render();
  try {
    const res = await readTemplate(dr.form, await file.arrayBuffer());
    Object.assign(dr, res.error ? { xlRows: [], xlFile: "", xlError: `${file.name}: ${res.error}` } : { xlRows: res.rows, xlFile: file.name, xlError: "" });
  } catch (err) { Object.assign(dr, { xlRows: [], xlFile: "", xlError: `${file.name} couldn't be read as an Excel file. ${err.message || ""}`.trim() }); }
  dr.xlBusy = false; if (P().draft === dr) render();
}

/** AR-i invoice details typed into: refresh the billing summary and contract box in place. */
export function invUpdated() {
  const d = P().draft; if (d?.form === "COL" && $("pfGstSum")) $("pfGstSum").outerHTML = gstSum(d, d.bailAmount);   // D40: AR-v Cash Bail
  if (!d || d.form === "AR-ix" || d.form === "COL" || d.form === "AR-ii" || d.form === "AR-x" || d.form === "AR-xiii" || d.form === "AR-xiv") return;
  const swap = (id, html) => { const n = $(id); if (n) n.outerHTML = html; };
  swap("pfGstSum", gstSum(d, d.perPeriod)); swap("pfInvSum", invSum(d));
  const box = document.querySelector(".pt-info.ctr-box"); if (box) box.outerHTML = contractBox(d);
}
/** Collections row typed into: refresh the total in place and clear the cell's error. */
export function colRowUpdated(el, t) {
  const d = P().draft, tf = $(`pfTot-${t}`); if (tf) tf.outerHTML = colTotal(d, t);
  const i = +el.name.split(":")[2], c = d[t]?.[i] && rowCalc(d[t][i]);   // D40: the row's calculated cells
  for (const k of ["net", "gst", "total"]) { const n = $(`cr-${t}-${i}-${k}`); if (n && c) n.textContent = fmt(c[k]); }
  if (P().errors[el.name]) { delete P().errors[el.name]; el.removeAttribute("aria-invalid"); el.closest("td")?.querySelector(".ferr")?.remove(); const a = $("pfAlert"); if (a) a.innerHTML = formAlert(Object.keys(P().errors).length); }
  portalFieldUpdated(el);
}
/** Billing line item typed into: recalculate its GST / total and the table totals in place. */
export function itemUpdated(el, i) {
  const d = P().draft, k = el.name.split(":")[2], c = itemCalc(d.items[i]);
  const n = $(`pfItemNet-${i}`), g = $(`pfItemGst-${i}`), t = $(`pfItemTot-${i}`); if (n) n.textContent = fmt(c.amount); if (g) g.textContent = fmt(c.gst); if (t) t.textContent = fmt(c.total);
  const tf = $("pfItemTotals"); if (tf) tf.outerHTML = itemTotals(d);
  const key = `item:${i}:${k}`;
  if (P().errors[key]) { delete P().errors[key]; el.removeAttribute("aria-invalid"); el.closest("td")?.querySelector(".ferr")?.remove(); const a = $("pfAlert"); if (a) a.innerHTML = formAlert(Object.keys(P().errors).length); }
  portalFieldUpdated(el);
}
