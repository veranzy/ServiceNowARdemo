// Versioned localStorage snapshot of the demo. Schema or sample-data changes bump VERSION so a stale
// snapshot is ignored and the sample data loads again. Demo tooling, not a ServiceNow artefact.
import { withCompany } from "./ledger.js";
import { S } from "./state.js";

export const PERSIST_VERSION = 3;
const KEY = "receivables-desk.demo";

const TABLES = ["users", "groups", "companies", "customers", "contracts", "requests", "invoices", "deposits", "allocations",
  "bankAccounts", "uploads", "contacts", "documents", "schedules", "lines", "colTx", "ar5Lines", "refundTasks", "refundReasons",
  "ar10Payees", "ar10Tasks", "colAlloc", "costCentres", "accountCodes", "reconAccounts", "paymentModes", "history", "invLines",
  "glTags", "colItems"];

let timer = null, ready = false;

function snapshot() {
  const data = {};
  for (const k of TABLES) data[k] = S[k];
  data.remCoding = S.remCoding;
  data.pick = S.pick;
  data.filter = S.filter;
  data.bsu = { ...S.bsu, parsed: S.bsu?.parsed || null };
  data.ui = {
    persona: S.ui.persona, notes: S.ui.notes, why: !!S.ui.why,
    ws: S.ui.ws, portal: S.ui.portal, rmAlloc: S.ui.rmAlloc || null, setCoding: S.ui.setCoding || null
  };
  return { version: PERSIST_VERSION, savedAt: new Date().toISOString(), data };
}

export function saveDemo() {
  if (!ready) return;
  try { localStorage.setItem(KEY, JSON.stringify(snapshot())); }
  catch { /* quota or private mode: the demo still runs in memory */ }
}

export function scheduleSave() {
  if (!ready) return;
  clearTimeout(timer);
  timer = setTimeout(saveDemo, 200);
}

export function clearDemo() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}

/** Restore a matching snapshot into S. Returns true when the sample load can be skipped. */
export function restoreDemo() {
  let raw;
  try { raw = localStorage.getItem(KEY); } catch { return false; }
  if (!raw) return false;
  let snap;
  try { snap = JSON.parse(raw); } catch { clearDemo(); return false; }
  if (!snap || snap.version !== PERSIST_VERSION || !snap.data || !Array.isArray(snap.data.customers) || !Array.isArray(snap.data.allocations)) {
    clearDemo(); return false;
  }
  // D40: a snapshot saved before the GST options has billing lines without an amount entered; load the sample data again
  if ((snap.data.lines || []).some(l => l.entered === undefined)) { clearDemo(); return false; }
  const d = snap.data;
  for (const k of TABLES) if (d[k] !== undefined) S[k] = d[k];
  S.customers = S.customers.map(c => withCompany(c));
  if (d.remCoding) S.remCoding = d.remCoding;
  if (d.pick) S.pick = d.pick;
  if (d.filter) S.filter = d.filter;
  if (d.bsu) S.bsu = d.bsu;
  if (d.ui) {
    S.ui.persona = d.ui.persona || "ar";
    S.ui.notes = !!d.ui.notes;
    S.ui.why = !!d.ui.why;
    if (d.ui.ws) S.ui.ws = d.ui.ws;
    if (d.ui.portal) S.ui.portal = d.ui.portal;
    S.ui.rmAlloc = d.ui.rmAlloc || null;
    S.ui.setCoding = d.ui.setCoding || null;
  }
  S.isSample = false;
  return true;
}

export function persistReady() { ready = true; saveDemo(); }
