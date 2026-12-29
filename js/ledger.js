// Read-side ledger logic over customers, contracts, invoices and BSU deposit allocations.
import { S } from "./state.js";
import { nameSim, nameToks, normTok, today, uid } from "./util.js";

/** What an allocation applies to: an invoice, or a Collections case (D29). Invoice and case ids never clash. */
export const allocKey = a => a.invoiceId || a.requestId;

export function invoiceUse() {
  const applied = {}, reserved = {};
  for (const [pid, m] of Object.entries(S.matches)) {
    if (!m || m.status === "rejected") continue;
    for (const a of m.allocations) {
      const tgt = m.status === "accepted" ? applied : reserved;
      tgt[allocKey(a)] = (tgt[allocKey(a)] || 0) + a.amount;
    }
  }
  return { applied, reserved };
}

export const invById = id => S.invoices.find(i => i.id === id);

export function invoiceState(i) {
  const { applied, reserved } = invoiceUse();
  const holders = Object.entries(S.matches).filter(([, mm]) => mm && mm.status === "proposed" && mm.allocations.some(a => allocKey(a) === i.id))
    .map(([pid]) => S.deposits.find(x => x.id === pid)?.payer).filter(Boolean);
  return { applied: applied[i.id] || 0, reserved: reserved[i.id] || 0, open: i.amount - (applied[i.id] || 0) - (reserved[i.id] || 0), holders };
}

export const custById = id => S.customers.find(c => c.id === id);
export const companyById = id => S.companies.find(c => c.id === id);
/** Customer name is dot-walked from core_company (D26): `c.name` reads company.name, it is never stored. */
export function withCompany(c) {
  delete c.name;
  Object.defineProperty(c, "name", { get() { return companyById(c.companyId)?.name || ""; }, enumerable: true, configurable: true });
  return c;
}

export const ctrById = id => S.contracts.find(k => k.id === id);

export const custNames = c => c ? [c.name, c.parent, ...(c.aliases || [])].filter(Boolean) : [];

export function payerSim(payer, inv) { return Math.max(nameSim(payer, inv.customer), ...custNames(custById(inv.customerId)).map(n => nameSim(payer, n))); }


export function findOrCreateContract(c, number) {
  const n = String(number || "").trim(); if (!c || !n) return null;
  let k = S.contracts.find(x => x.customerId === c.id && normTok(x.number) === normTok(n));
  if (!k) { k = { id: uid("k"), customerId: c.id, number: n, title: "Imported contract", start: "", end: "", value: 0, billing: "Milestone", terms: 30,  notes: "", contractType: "contract", ctrId: "CTR" + String(S.contracts.reduce((m, x) => Math.max(m, +(String(x.ctrId || "").replace(/\D/g, "")) || 0), 1000) + 1).padStart(7, "0") }; S.contracts.push(k); }
  return k;
}

export function rollup(invs) {
  const { applied, reserved } = invoiceUse();
  const r = { billed: 0, collected: 0, open: 0, overdue: 0, proposed: 0, count: invs.length };
  for (const i of invs) { const ap = applied[i.id] || 0, op = i.amount - ap, d = new Date(i.due);
    r.billed += i.amount; r.collected += ap; r.open += op; r.proposed += reserved[i.id] || 0;
    if (op > 0 && !isNaN(d) && d < today) r.overdue += op; }
  return r;
}

export function ctrStatus(k) {
  const s = new Date(k.start), e = new Date(k.end);
  if (!isNaN(s) && today < s) return ["Not started", "c-neutral"];
  if (!isNaN(e) && today > e) return ["Ended", "c-neutral"];
  return ["Active", "c-ok"];
}

/** BSU decision 39 (owner, 2026-12-27): allocations pour a bank line ("water") into an invoice line or a collection item ("vase").
 *  Applied amount per line / item, from accepted allocations. */
export const vaseKey = a => a.invLineId || a.colItemId || null;
export function lineUse() {
  const applied = {};
  for (const m of Object.values(S.matches)) { if (!m || m.status !== "accepted") continue;
    for (const a of m.allocations) { const k = vaseKey(a); if (k) applied[k] = (applied[k] || 0) + a.amount; } }
  return applied;
}
/** Amount due of an invoice line (line total − its allocations) or a collection item (amount − its allocations). */
export const vaseDue = (x, use = lineUse()) => (x.total ?? x.amount ?? 0) - (use[x.id] || 0);
