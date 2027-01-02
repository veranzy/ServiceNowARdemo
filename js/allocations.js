// In-memory x_ar_allocation rows (S.allocations). Applied rows are the live matches; Remove sets state to Removed
// and keeps the record (BSU decision 37). matchOf() rebuilds the per-deposit view the matching UI still uses.
import { S } from "./state.js";
import { uid } from "./util.js";

const nextAllocNumber = () => {
  const max = S.allocations.reduce((m, r) => Math.max(m, +(String(r.number || "").replace(/\D/g, "")) || 0), 1000);
  return "ALC" + String(max + 1).padStart(7, "0");
};

export const acceptedOf = pid => S.allocations.filter(a => a.depositId === pid && a.status === "accepted");
export const acceptedAll = () => S.allocations.filter(a => a.status === "accepted");

/** Per-deposit match view: accepted allocations, or an unmatched stub after a remove. */
export function matchOf(pid) {
  const accepted = acceptedOf(pid);
  if (accepted.length) {
    const p = S.deposits.find(x => x.id === pid), used = accepted.reduce((s, a) => s + a.amount, 0);
    const exception = accepted[0].exception || (p && p.amount - used > 0 ? "over_pay" : accepted.length > 1 ? "multi_invoice" : "none");
    return { status: "accepted", method: "manual", exception, allocations: accepted, reason: accepted[0].reason || "Matched manually.", by: accepted[0].by || null };
  }
  const last = [...S.allocations].reverse().find(a => a.depositId === pid);
  if (last) return { status: "unmatched", allocations: [], reason: last.reason || "Allocations removed.", by: last.by || null };
  return undefined;
}

export function makeAllocation(pid, a, meta = {}) {
  const rec = {
    id: a.id || a.aid || uid("a"),
    number: a.number || nextAllocNumber(),
    depositId: pid,
    invoiceId: a.invoiceId || null,
    invLineId: a.invLineId || null,
    requestId: a.requestId || null,
    colItemId: a.colItemId || null,
    amount: a.amount || 0,
    status: a.status || "accepted",
    exception: meta.exception || a.exception || "none",
    reason: meta.reason || a.reason || "Matched manually.",
    amendReason: "",
    by: meta.by || a.by || null
  };
  rec.aid = rec.id;
  S.allocations.push(rec);
  return rec;
}

/** Run fn as if an allocation were not applied: its money and its room count as free while it is being amended (D43). */
export function withoutAlloc(id, fn) {
  const a = id && S.allocations.find(x => x.id === id && x.status === "accepted"); if (!a) return fn();
  a.status = "removed"; try { return fn(); } finally { a.status = "accepted"; }
}

/** Mark applied allocations of a deposit as Removed. Optional invoiceId limits it to that invoice (cancel). */
export function removeAccepted(pid, { invoiceId, reason } = {}) {
  const gone = [];
  for (const a of S.allocations) {
    if (a.depositId !== pid || a.status !== "accepted") continue;
    if (invoiceId && a.invoiceId !== invoiceId) continue;
    a.status = "removed";
    if (reason) a.reason = reason;
    gone.push(a);
  }
  return gone;
}

export function replaceAccepted(pid, rows, meta = {}) {
  removeAccepted(pid, { reason: meta.reason });
  return rows.map(a => makeAllocation(pid, a, meta));
}
