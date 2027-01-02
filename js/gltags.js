// GL tagging at bank line level (BSU decision 38, amended 2026-12-30) and invoice lines (CCI decisions 25, 26). No DOM here.
// A GL tag says which account code and cost centre a part of a bank line goes to. On New allocation AR sees the split of
// the matched amount, may change the suggested codes, and confirms them; Save writes the tags Confirmed. The Coding tab
// stays for review, Amend (decision 43), money with no allocation, Add row and Rebuild. All coding is GL tags.
import { acceptedAll, acceptedOf, makeAllocation } from "./allocations.js";
import { COLLECTION_FORMS, GST_ACCOUNT_CODE, GST_RATE, gstCalc } from "./schema.js";
import { S } from "./state.js";
import { uid } from "./util.js";

const acByCode = code => S.accountCodes.find(a => a.code === code)?.id || null;
export const gstAccountId = () => acByCode(GST_ACCOUNT_CODE);
/** Account codes AR keeps as GST codes (master data, D41): the choices for a GST row. `cur` stays offered when it is no longer one. */
export const gstCodes = cur => S.accountCodes.filter(a => (a.active && a.gstCode) || a.id === cur);
const num = (prefix, list) => prefix + String(list.reduce((m, r) => Math.max(m, +(String(r.number || "").replace(/\D/g, "")) || 0), 1000) + 1).padStart(7, "0");

/** Split `total` cents over `weights` in proportion, largest remainder first, so the parts add up to `total` exactly. */
export function splitPro(total, weights) {
  const sum = weights.reduce((s, w) => s + Math.max(0, w), 0);
  if (!weights.length) return [];
  if (sum <= 0) return weights.map((_, i) => (i === 0 ? total : 0));
  const raw = weights.map(w => total * Math.max(0, w) / sum), parts = raw.map(Math.floor);
  let left = total - parts.reduce((s, p) => s + p, 0);
  raw.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(([, i]) => { if (left > 0) { parts[i]++; left--; } });
  return parts;
}
/** GST part of a share of an invoice line: worked out first, rounded to the cent (D40, replaces the 2026-12-20 rule of not rounding up). */
export const gstPart = (share, line) => (line.total > 0 && line.gst > 0 ? Math.round(share * line.gst / line.total) : 0);

// ---------- invoice lines (CCI decisions 25, 26) ----------
export const invLinesOf = inv => S.invLines.filter(l => l.invoiceId === inv.id).sort((a, b) => a.seq - b.seq);
const newLine = (inv, seq, o) => ({ id: uid("il"), number: num("IVL", S.invLines), invoiceId: inv.id, seq, desc: o.desc || inv.desc || "", amount: o.amount || 0,
  accountCode: o.accountCode || null, costCentre: o.costCentre || null, gst: o.gst || 0, gstRate: o.gst ? o.gstRate || String(GST_RATE) : "", gstCoding: o.gstCoding || "separate",
  gstAccountCode: o.gst ? gstAccountId() : null, gstCostCentre: o.gst ? o.costCentre || null : null, total: (o.amount || 0) + (o.gst || 0), lineId: o.lineId || null });
/** Make an invoice's lines once (never twice): copies the AR-i case's billing lines when their total is the invoice amount;
 *  otherwise one line for the whole amount (interim, CCI open question 21), with the GST worked out from the case or schedule
 *  (inv.gstPart, D40). `gstInclusive` (demo data only): the one line's amount includes GST at the default rate. Returns the invoice's lines. */
export function makeInvoiceLines(inv, { gstInclusive = false, accountCode = null, costCentre = null } = {}) {
  if (S.invLines.some(l => l.invoiceId === inv.id)) return invLinesOf(inv);
  const bl = inv.requestId ? S.lines.filter(l => l.requestId === inv.requestId).sort((a, b) => (a.seq || 0) - (b.seq || 0)) : [];
  const blTotal = bl.reduce((s, l) => s + (l.total || 0), 0);
  if (bl.length && blTotal === inv.amount) bl.forEach((l, i) => S.invLines.push(newLine(inv, i + 1, { desc: inv.desc, amount: l.amount, gst: l.gst || 0, gstRate: l.gstRate, accountCode: l.accountCode, costCentre: l.costCenter, lineId: l.id })));
  else {
    const gst = inv.gstPart ? inv.gstPart.gst : gstInclusive ? gstCalc(inv.amount, "inclusive").gst : 0, b0 = bl[0];
    S.invLines.push(newLine(inv, 1, { desc: inv.desc, amount: inv.amount - gst, gst, gstRate: inv.gstPart?.rate, accountCode: b0?.accountCode || accountCode, costCentre: b0?.costCenter || costCentre, lineId: b0?.id || null }));
  }
  return invLinesOf(inv);
}

// ---------- GL tags (BSU decision 38) ----------
const caseOf = id => S.requests.find(r => r.id === id && COLLECTION_FORMS.includes(r.form));
/** The GL tags one allocation would make (not saved): used for the preview on New allocation and on Save. */
export function planTags(a) {
  const amount = a.amount || 0, out = [];
  const add = (sourceType, amt, o = {}) => { if (amt > 0) out.push({ sourceType, amount: amt, accountCode: o.accountCode || null, costCentre: o.costCentre || null,
    sugAccountCode: o.accountCode || null, sugCostCentre: o.costCentre || null,
    invLineId: o.invLineId || null, colItemId: o.colItemId || null, label: o.label || "" }); };
  if (a.invoiceId) {
    const inv = S.invoices.find(i => i.id === a.invoiceId); if (!inv) return out;
    const all = invLinesOf(inv).length ? invLinesOf(inv) : makeInvoiceLines(inv);
    // BSU decision 39: an allocation fills one invoice line, so its tags come from that line only (no spread over the other lines)
    const ls = a.invLineId ? all.filter(l => l.id === a.invLineId) : all;
    splitPro(amount, ls.map(l => l.total)).forEach((share, i) => { const l = ls[i], lab = `${inv.number} line ${l.seq}`;
      if (l.gstCoding === "inline" || !l.gst) return add("invoice_line", share, { accountCode: l.accountCode, costCentre: l.costCentre, invLineId: l.id, label: lab + (l.gst ? " (incl. GST)" : "") });
      const g = gstPart(share, l);
      add("invoice_line", share - g, { accountCode: l.accountCode, costCentre: l.costCentre, invLineId: l.id, label: lab });
      add("gst", g, { accountCode: l.gstAccountCode || gstAccountId(), costCentre: l.gstCostCentre || l.costCentre, invLineId: l.id, label: `${lab} GST` }); });
    return out;
  }
  const r = caseOf(a.requestId); if (!r) return out;
  // D41: the main code comes from the form's row; its GST gets a row of its own, coded to the GST code the officer picks
  const addWithGst = (type, share, line, o) => { const g = gstPart(share, line);
    add(type, share - g, o);
    add("gst", g, { ...o, accountCode: gstAccountId(), label: `${o.label} GST` }); };
  // AR-iii decision 27 / BSU decision 39: the allocation fills one collection item; its tag takes that item's codes
  const its = S.colItems.filter(x => x.requestId === r.id && (!a.colItemId || x.id === a.colItemId)).sort((p, q) => p.seq - q.seq);
  if (r.colCategory === "cash_bail") addWithGst("cash_bail", amount, gstCalc(r.bailAmount, r.gstOption || "none", r.gstRate), { accountCode: r.bailAccountCode, costCentre: r.bailCostCentre, label: `${r.number} Cash Bail` });
  else if (!its.length) add("none", amount, { label: `${r.number} (no coding on the case)` });
  else splitPro(amount, its.map(x => x.amount)).forEach((share, i) => addWithGst(its[i].itemType, share, { total: its[i].amount, gst: its[i].gst || 0 }, { accountCode: its[i].accountCode === "other" ? null : its[i].accountCode, costCentre: its[i].costCentre, colItemId: its[i].id,
    label: `${its[i].number} (${r.number} row ${its[i].seq})${its[i].accountCode === "other" ? ` (Others: ${its[i].accountCodeOther || "—"})` : ""}` }));
  return out;
}
const coded = x => !!(x.accountCode && x.costCentre);
/** The officer chose other codes than the ones suggested by the source (the AR form's row, the GST code, or the payment mode). */
export const offSuggestion = t => !!(t.sugAccountCode || t.sugCostCentre) && (t.accountCode !== t.sugAccountCode || t.costCentre !== t.sugCostCentre);
/** Overlay AR's chosen codes onto the planned split. Amounts, sources and suggested codes stay as planned. */
export function codingRows(a, chosen) {
  const planned = planTags(a);
  if (!chosen || chosen.length !== planned.length) return planned;
  return planned.map((t, i) => ({ ...t, accountCode: chosen[i].accountCode || null, costCentre: chosen[i].costCentre || null }));
}
/** New allocation cannot be saved until every coding row has both codes and AR has confirmed. */
export function codingBlock(rows, confirmed) {
  if (!rows.length) return "Choose the invoice line or collection item to see the GL coding.";
  if (rows.some(r => !coded(r))) return "Every GL coding row needs an account code and a cost centre.";
  if (!confirmed) return "Confirm the GL coding before saving.";
  return null;
}
const insertTag = (pid, o) => { const t = { invLineId: null, colItemId: null, accountCode: null, costCentre: null, sugAccountCode: null, sugCostCentre: null, amount: 0, label: "", state: "proposed", edited: false, amendReason: "", ...o, id: uid("gt"), number: num("GLT", S.glTags), depositId: pid }; S.glTags.push(t); return t; };
/** Business rule on x_ar_allocation (after insert, state Applied): make the allocation's GL tags.
 *  New allocation (decision 40): Confirmed, with the codes AR chose. */
export function tagAllocation(pid, a, { rows, state = "confirmed" } = {}) {
  if (!a.aid) a.aid = uid("a");
  for (const t of (rows || planTags(a))) insertTag(pid, { ...t, allocId: a.aid, state, edited: offSuggestion(t) });
  syncRest(pid);
}
/** Remove match (one allocation or all of a line, BSU decisions 35, 37): its tags become Removed; records kept. */
export function untagAllocation(pid, aid) { for (const t of S.glTags) if (t.depositId === pid && t.allocId === aid && t.state !== "removed") t.state = "removed"; syncRest(pid); }
export function untagAll(pid) { for (const t of S.glTags) if (t.depositId === pid && t.allocId && t.state !== "removed") t.state = "removed"; syncRest(pid); }
const tagsOfAlloc = aid => S.glTags.filter(t => t.allocId === aid && t.state !== "removed");
/** Pair each planned row with the live tag it updates (same kind of row), so an amendment or rebuild keeps the record and its history. */
function pairTags(a, rows) { const old = tagsOfAlloc(a.aid); const pairs = rows.map(r => { const i = old.findIndex(t => t.sourceType === r.sourceType); return [r, i < 0 ? null : old.splice(i, 1)[0]]; }); return { pairs, left: old }; }
/** The codes an allocation has today, in the order of its planned rows: the start of the Amend form. */
export const currentRows = a => pairTags(a, planTags(a)).pairs.map(([r, t]) => t ? { ...r, accountCode: t.accountCode, costCentre: t.costCentre } : r);
/** Amend allocation (D43): its GL tags are updated in place to the confirmed rows; a row no longer needed is set to Removed. */
export function retagAllocation(a, rows, reason) {
  const { pairs, left } = pairTags(a, rows);
  for (const t of left) Object.assign(t, { state: "removed", amendReason: reason });
  for (const [r, t] of pairs) {
    if (!t) { insertTag(a.depositId, { ...r, allocId: a.aid, state: "confirmed", edited: offSuggestion(r), amendReason: reason }); continue; }
    const changed = t.state !== "confirmed" || ["accountCode", "costCentre", "amount", "invLineId", "colItemId", "label"].some(k => (t[k] ?? null) !== (r[k] ?? null));
    Object.assign(t, r, { state: "confirmed", edited: offSuggestion(r), ...(changed ? { amendReason: reason } : {}) });
  }
  syncRest(a.depositId);
}
/** Rebuild from matches (D43): the match rows follow today's source lines, on the same records. Codes the officer chose stay;
 *  a changed suggestion or amount puts the row back to Proposed. Rows with no allocation are not touched. Returns the rows changed. */
export function rebuildTags(pid) {
  let n = 0;
  for (const a of acceptedOf(pid)) {
    const { pairs, left } = pairTags(a, planTags(a));
    for (const t of left) { t.state = "removed"; n++; }
    for (const [r, t] of pairs) {
      if (!t) { insertTag(pid, { ...r, allocId: a.aid }); n++; continue; }
      const own = offSuggestion(t) || !(t.sugAccountCode || t.sugCostCentre) && coded(t), codes = own ? { accountCode: t.accountCode, costCentre: t.costCentre } : {};
      const next = { ...r, ...codes }, changed = ["accountCode", "costCentre", "amount"].some(k => t[k] !== next[k]);
      Object.assign(t, next, { edited: offSuggestion(next), ...(changed ? { state: "proposed" } : {}) }); if (changed) n++;
    }
  }
  syncRest(pid); return n;
}

// ---------- money with no allocation (D42, D43): GL tags with an empty allocation ----------
/** The proposed "unallocated" tag holds the codes of the rest of the line until AR confirms it; its amount follows the rest. */
const restTag = pid => S.glTags.find(t => t.depositId === pid && t.sourceType === "unallocated" && t.state === "proposed");
/** The line's GL tags with an amount of their own: everything live except the proposed rest. */
export const liveTags = pid => S.glTags.filter(t => t.depositId === pid && t.state !== "removed" && !(t.sourceType === "unallocated" && t.state === "proposed"));
const pmOf = p => S.paymentModes.find(m => m.id === p.paymentModeId);
const depById = pid => S.deposits.find(x => x.id === pid);
const remOf = p => p.amount - liveTags(p.id).reduce((s, t) => s + t.amount, 0);
/** Business rule on x_ar_gl_tag / x_ar_allocation: the proposed rest keeps the amount that is left; nothing left → Removed. */
function syncRest(pid) { const t = restTag(pid), p = depById(pid); if (!t || !p) return; const rem = remOf(p); if (rem > 0) t.amount = rem; else Object.assign(t, { amount: 0, state: "removed" }); }
/** Money coded without an allocation (D42): confirmed tags with no allocation and both codes. It counts as matched. */
export const directCoded = p => liveTags(p.id).filter(t => !t.allocId && t.state === "confirmed" && coded(t)).reduce((s, t) => s + t.amount, 0);
/** The codes of the line's rest: what AR set, else the payment mode's default (BSU open question 11 answered). Always Proposed: confirming makes a tag of a fixed amount. */
export function remCodingOf(p) {
  const own = restTag(p.id), pm = pmOf(p);
  return own ? { accountCode: own.accountCode, costCentre: own.costCentre, state: "proposed", own: true } : { accountCode: pm?.accountCode || null, costCentre: pm?.costCentre || null, state: "proposed", fromMode: !!(pm?.accountCode || pm?.costCentre) };
}
function setRest(p, codes) {
  const pm = pmOf(p), t = restTag(p.id) || insertTag(p.id, { allocId: null, sourceType: "unallocated", label: "Unallocated money", sugAccountCode: pm?.accountCode || null, sugCostCentre: pm?.costCentre || null });
  Object.assign(t, codes); t.edited = offSuggestion(t); syncRest(p.id); return t;
}
/** Coding state of a bank line (stored fields coding_state / uncoded_amount in the build). */
export function codingOf(p) {
  const tags = liveTags(p.id), rem = p.amount - tags.reduce((s, t) => s + t.amount, 0), rc = remCodingOf(p);
  const done = tags.filter(t => t.state === "confirmed" && coded(t)).reduce((s, t) => s + t.amount, 0);
  const uncoded = p.amount - done, state = done <= 0 ? "Needs coding" : uncoded <= 0 ? "Coded" : "Part coded";
  return { tags, rem, rc, coded: done, uncoded, state };
}
/** UI action Confirm coding: every tag with both codes, the rest of the line included, becomes Confirmed. Returns what is still missing. */
export function confirmCoding(pid) {
  const p = depById(pid); if (!p) return { missing: 0 };
  const c = codingOf(p); if (c.rem < 0) return { missing: 0, over: -c.rem };   // nothing is confirmed while the rows add up to more than the line (D42)
  let missing = 0;
  for (const t of c.tags) { if (coded(t)) t.state = "confirmed"; else missing++; }
  if (c.rem > 0) { if (coded(c.rc)) setRest(p, { accountCode: c.rc.accountCode, costCentre: c.rc.costCentre }).state = "confirmed"; else missing++; }
  return { missing, over: 0 };
}
/** AR edits a Proposed tag in place (codes, or the amount of a row AR added). A Confirmed tag changes only through amendTag (D43). */
export function editTag(id, field, value) {
  const t = S.glTags.find(x => x.id === id); if (!t || t.state !== "proposed") return;
  if (field === "amount" && t.sourceType !== "manual") return;
  t[field] = value || (field === "amount" ? 0 : null); t.edited = true; syncRest(t.depositId);
}
/** Amend a Confirmed GL tag (D43): the same record gets the new values and stays Confirmed; the audit history keeps the old ones.
 *  The amount can change only when the tag has no allocation (else amend the allocation). Returns an error text or null. */
export function amendTag(id, { accountCode, costCentre, amount, reason }) {
  const t = S.glTags.find(x => x.id === id), p = t && depById(t.depositId); if (!p || t.state !== "confirmed") return "Only confirmed GL coding can be amended.";
  const amt = t.allocId || amount == null ? t.amount : amount;
  if (!accountCode || !costCentre) return "Choose an account code and a cost centre.";
  if (!(amt > 0)) return "Enter an amount above zero.";
  const max = t.amount + Math.max(0, remOf(p)); if (amt > max) return `Only ${(max / 100).toFixed(2)} is available on the bank line.`;
  if (!(reason || "").trim()) return "Enter a reason for the amendment.";
  if (t.accountCode === accountCode && t.costCentre === costCentre && t.amount === amt) return "Nothing was changed.";
  Object.assign(t, { accountCode, costCentre, amount: amt, amendReason: reason.trim() }); t.edited = t.sourceType === "manual" || offSuggestion(t);
  syncRest(p.id); return null;
}
export function editRemainder(pid, field, value) { const p = depById(pid); if (!p) return; const rc = remCodingOf(p); setRest(p, { accountCode: rc.accountCode, costCentre: rc.costCentre, [field]: value || null }); }
/** Add row: a tag AR adds by hand, taking a part of the rest (amount 0 until AR enters it). */
export function addManualTag(pid) { insertTag(pid, { allocId: null, sourceType: "manual", label: "Added by AR", edited: true }); }
/** Remove a tag that has no allocation: the record is kept as Removed and its money is unmatched again. */
export function removeDirectTag(id) { const t = S.glTags.find(x => x.id === id && !x.allocId); if (t) { t.state = "removed"; syncRest(t.depositId); } }
/** Set coding (Coding review list): the rest of each given line gets the account code and cost centre (Proposed). Returns the count changed. */
export function setCoding(pids, accountCode, costCentre) {
  let n = 0;
  for (const pid of pids) { const p = depById(pid); if (!p || codingOf(p).rem <= 0) continue;
    setRest(p, { accountCode: accountCode || null, costCentre: costCentre || null }); n++; }
  return n;
}

/** Demo start (after the sample data and cases are in): every invoice gets its lines; every match made before tagging existed gets its tags. */
export function initCoding() {
  S.invLines = []; S.glTags = [];
  // Demo invoices made before invoice lines existed: one line each; GST is reversed from the amount, coded to service income and the contract department's cost centre
  const svc = acByCode("4500"), ccOf = inv => { const k = S.contracts.find(x => x.id === inv.contractId); return S.costCentres.find(c => c.active && c.department === k?.department)?.id || null; };
  for (const inv of S.invoices) makeInvoiceLines(inv, inv.requestId ? {} : { gstInclusive: true, accountCode: svc, costCentre: ccOf(inv) });
  for (const a of [...acceptedAll()]) {
    if (!a.invoiceId || a.invLineId) continue;
    // BSU decision 39: demo matches made before invoice lines existed pour into the invoice's lines in order
    let amt = a.amount; const made = [];
    for (const l of invLinesOf(S.invoices.find(i => i.id === a.invoiceId))) { if (amt <= 0) break;
      const used = acceptedAll().filter(y => y.invLineId === l.id).reduce((t, y) => t + y.amount, 0) + made.filter(y => y.invLineId === l.id).reduce((t, y) => t + y.amount, 0);
      const x = Math.min(amt, l.total - used); if (x > 0) { made.push({ invoiceId: a.invoiceId, invLineId: l.id, amount: x }); amt -= x; } }
    if (amt > 0) made.push({ invoiceId: a.invoiceId, amount: amt });
    a.status = "removed";
    for (const row of made) makeAllocation(a.depositId, row, { exception: a.exception, reason: a.reason, by: a.by });
  }
  const byDep = {};
  for (const a of acceptedAll()) (byDep[a.depositId] ||= []).push(a);
  for (const [pid, rows] of Object.entries(byDep)) {
    for (const a of rows) tagAllocation(pid, a, { state: "confirmed" });
    // Demo: older settled lines (INV-099xx) also have the remainder confirmed; recent matches keep remainder Proposed
    if (rows.every(a => /^INV-099/.test(S.invoices.find(i => i.id === a.invoiceId)?.number || ""))) confirmCoding(pid);
  }
}
