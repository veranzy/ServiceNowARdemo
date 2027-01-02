// Matching in the standard workspace (BSU decision 21): manual only (D5, no auto-match). Allocations are added from
// a deposit, an invoice or a Collections case (Suggested matches tabs and New allocation); ranking is a suggestion only.
import { acceptedOf, makeAllocation, matchOf, removeAccepted, withoutAlloc } from "./allocations.js";
import { allocKey, custById, invById, invoiceState, lineUse, payerSim, vaseDue } from "./ledger.js";
import { REQ_OPEN } from "./records.js";
import { COLLECTION_FORMS } from "./schema.js";
import { S } from "./state.js";
import { digitRuns } from "./util.js";
import { render } from "./views/app.js";
import { currentRows, directCoded, retagAllocation, tagAllocation, untagAll, untagAllocation } from "./gltags.js";

// Only issued invoices can be matched to BSU deposits (drafts and cancelled invoices are excluded).
const issued = () => S.invoices.filter(i => i.state === "issued");
// D29: open Collections cases (AR-iii, AR-iv, AR-v) can be matched too, against their Request value (amount).
// A case is shown to the finder in the shape of an invoice (kind "case"); its allocation records requestId instead of invoiceId.
const caseTarget = r => ({ kind: "case", id: r.id, number: r.number, customer: custById(r.customerId)?.name || r.newCustName || "", customerId: r.customerId, contractId: r.contractId,
  amount: r.amount || 0, date: r.opened, due: "", desc: r.title, form: r.colType || r.form, department: r.department, refs: [r.colRef, r.ar5Receipt, r.ibCase, ...S.ar5Lines.filter(x => x.requestId === r.id).map(x => x.caseNumber)].filter(Boolean) });
export const openCollections = () => S.requests.filter(r => COLLECTION_FORMS.includes(r.form) && REQ_OPEN.includes(r.state) && r.amount > 0).map(caseTarget);
/** An invoice, or a Collections case in invoice shape. */
export function targetById(id) { const i = invById(id); if (i) return i; const r = S.requests.find(x => x.id === id && COLLECTION_FORMS.includes(x.form)); return r ? caseTarget(r) : null; }

function refreshException(pid) {
  const p = S.deposits.find(x => x.id === pid), rows = acceptedOf(pid); if (!p || !rows.length) return;
  const left = p.amount - rows.reduce((s, a) => s + a.amount, 0);
  const exception = left > 0 ? "over_pay" : rows.length > 1 ? "multi_invoice" : "none";
  for (const a of rows) a.exception = exception;
}

export function act(pid, what, extra) {
  const m = matchOf(pid);
  if (what === "remove" && m) { untagAll(pid); removeAccepted(pid, { reason: "Allocations removed. Match again from Suggested matches or New." }); }
  render();
}

/** BSU decision 35: remove one allocation of a bank line (by its position). Other allocations stay. Returns the removed allocation. */
export function removeAllocation(pid, idx) {
  const rows = acceptedOf(pid), p = S.deposits.find(x => x.id === pid), gone = rows[idx];
  if (!gone || !p) return null;
  gone.status = "removed";
  untagAllocation(pid, gone.aid);   // BSU decision 38: its GL tags become Removed
  if (!acceptedOf(pid).length) { gone.reason = "Allocations removed. Match again from Allocations › New allocation."; return gone; }
  refreshException(pid);
  return gone;
}

export function remainingToApply(p, m) { return p.amount - (m && m.status === "accepted" ? m.allocations.reduce((s, a) => s + a.amount, 0) : 0) - (p.id === "g" ? 0 : directCoded(p)); }   // D42: money coded without a match is taken ("g": the Deposit ID page's stand-in line, already net)

export function signals(p, i, open, toApply) {
  const refD = new Set(digitRuns(p.reference));
  // a Collections case is also found by its own references (AR-iv Reference Number, AR-v G56 receipt / case numbers)
  const invD = [i.number, ...(i.kind === "case" ? i.refs || [] : [])].flatMap(x => String(x || "").match(/\d{3,}/g) || []);
  const ref = invD.some(x => refD.has(x));
  const ns = i.kind === "case" ? 0 : payerSim(p.payer, i);
  const diff = toApply - open;
  const exact = diff === 0;
  const near = !exact && Math.abs(diff) <= Math.round(open * 0.03);
  // BSU decision 13: a case of a collection type this bank account receives ranks higher (never hidden)
  const a = S.bankAccounts.find(x => x.id === p.bankAccountId), acct = i.kind === "case" && !!a && (a.colTypes || []).includes(i.form);
  return { ref, ns, exact, near, diff, acct, score: (ref ? 3 : 0) + ns * 2 + (exact ? 2 : near ? 1 : 0) + (acct ? 2 : 0) };
}

export function candidateList(p, m) {
  const toApply = remainingToApply(p, m);
  const mine = new Set((m?.allocations || []).map(allocKey));
  return [...issued(), ...openCollections()].filter(i => !mine.has(i.id)).map(i => { const st = invoiceState(i); return { i, st, sg: signals(p, i, st.open, toApply) }; })
    .filter(x => x.st.open > 0).sort((a, b) => b.sg.score - a.sg.score || (a.i.due || "9999").localeCompare(b.i.due || "9999"));
}


/** BSU decision 39: the vases a target fills, in order. An invoice line or a collection item is one vase; an invoice or a
 *  Collections case (demo data, Match total) stands for its lines / items in order; AR-v Cash Bail is its own vase (no items yet). */
export function vasesOf(targetId) {
  const use = lineUse(), l = S.invLines.find(x => x.id === targetId);
  const lineVase = l => { const inv = invById(l.invoiceId); return { a: { invoiceId: l.invoiceId, invLineId: l.id }, open: vaseDue(l, use), label: `${inv?.number || ""} line ${l.seq}`, ok: inv?.state === "issued" }; };
  const itemVase = c => ({ a: { requestId: c.requestId, colItemId: c.id }, open: vaseDue(c, use), label: c.number, ok: true });
  if (l) return [lineVase(l)];
  const c = S.colItems.find(x => x.id === targetId); if (c) return [itemVase(c)];
  const inv = invById(targetId); if (inv) return S.invLines.filter(x => x.invoiceId === inv.id).sort((p, q) => p.seq - q.seq).map(lineVase);
  const r = S.requests.find(x => x.id === targetId && COLLECTION_FORMS.includes(x.form)); if (!r) return [];
  const its = S.colItems.filter(x => x.requestId === r.id).sort((p, q) => p.seq - q.seq);
  if (its.length) return its.map(itemVase);
  return [{ a: { requestId: r.id }, open: invoiceState(caseTarget(r)).open, label: r.number, ok: true }];   // Cash Bail
}

/** BSU decision 39 (was decision 21): manual allocation of a bank line (water) to an invoice line or collection item (vase).
 *  `amount` in cents, or null for the default: as much as fits. A container target pours into its vases in order, one allocation
 *  each. Never more than the water left or the room in a vase. Returns an error text or null. */
export function allocate(pid, targetId, amount, note, coding) {
  const p = S.deposits.find(x => x.id === pid);
  if (!p) return "Choose a BSU deposit.";
  const vs = vasesOf(targetId).filter(v => v.ok);
  if (!vs.length) return "Choose an invoice line of an issued invoice, or a collection item.";
  const m = matchOf(pid), left = remainingToApply(p, m), room = vs.reduce((t, v) => t + Math.max(0, v.open), 0), label = vs.length === 1 ? vs[0].label : "the target";
  if (left <= 0) return `${p.number} is fully matched already.`;
  if (room <= 0) return `${label} has nothing left to match.`;
  let amt = amount == null || amount === "" ? Math.min(left, room) : amount;
  if (!(amt > 0)) return "Enter an amount above zero.";
  if (amt > left) return `Only ${(left / 100).toFixed(2)} is left on ${p.number}.`;
  if (amt > room) return `Only ${(room / 100).toFixed(2)} is open on ${label}.`;
  const made = [];
  for (const v of vs) { if (amt <= 0) break; const x = Math.min(amt, Math.max(0, v.open)); if (x > 0) { made.push({ ...v.a, amount: x }); amt -= x; } }
  const n = (note || "").trim();
  const meta = { reason: "Matched manually" + (n ? `: ${n}` : "."), by: S.ui.persona === "ar" ? "u_ar1" : null };
  const saved = made.map(na => makeAllocation(pid, na, meta));
  refreshException(pid);
  for (const na of saved) tagAllocation(pid, na, coding && saved.length === 1 ? { rows: coding.rows, state: "confirmed" } : { state: "confirmed" });   // BSU decision 40: tags saved Confirmed
  return null;
}

/** Amend allocation (D43): the same record gets a new value, invoice line or collection item, with its GL tags; the audit history
 *  keeps the old values. The bank line stays. Limits are as for a new allocation, with this one's own money counted as free. Returns an error text or null. */
export function amendAllocation(id, { targetId, amount, rows, reason }) {
  const a = S.allocations.find(x => x.id === id), p = a && S.deposits.find(x => x.id === a.depositId);
  if (!p || a.status !== "accepted") return "This allocation is no longer applied, so it can't be amended.";
  const { left, v } = withoutAlloc(id, () => ({ left: remainingToApply(p, matchOf(p.id)), v: vasesOf(targetId).filter(x => x.ok)[0] }));
  if (!v) return "Choose an invoice line of an issued invoice, or a collection item.";
  const amt = amount == null || amount === "" ? Math.min(left, v.open) : amount;
  if (!(amt > 0)) return "Enter an amount above zero.";
  if (amt > left) return `Only ${(left / 100).toFixed(2)} is left on ${p.number}.`;
  if (amt > v.open) return `Only ${(v.open / 100).toFixed(2)} is open on ${v.label}.`;
  const why = (reason || "").trim(); if (!why) return "Enter a reason for the amendment.";
  const was = currentRows(a), same = (a.invLineId || a.colItemId || a.requestId) === targetId && a.amount === amt;
  if (same && rows.length === was.length && rows.every((r, i) => r.accountCode === was[i].accountCode && r.costCentre === was[i].costCentre)) return "Nothing was changed.";
  Object.assign(a, { invoiceId: null, invLineId: null, requestId: null, colItemId: null, ...v.a, amount: amt, amendReason: why });
  retagAllocation(a, rows, why); refreshException(p.id);
  return null;
}

/** BSU decision 21: deposits with money left, ranked for an invoice or Collections case (same signals, reversed). */
export function depositCandidates(targetId) {
  const t = targetById(targetId); if (!t) return [];
  const open = invoiceState(t).open; if (open <= 0 || (t.kind !== "case" && t.state !== "issued")) return [];
  return S.deposits.map(p => ({ p, left: remainingToApply(p, matchOf(p.id)) })).filter(x => x.left > 0)
    .map(x => ({ ...x, sg: signals(x.p, t, open, x.left) })).sort((a, b) => b.sg.score - a.sg.score || String(b.p.date).localeCompare(String(a.p.date)));
}
