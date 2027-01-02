// Workspace navigation, Save and UI actions used by the delegated click handler.
import { TABLES } from "./schema.js";
import { S } from "./state.js";
import { uid } from "./util.js";
import { render, toast } from "./views/app.js";
import { cancelInvoice, generateInvoice, issueInvoice, journal, recById, requestAction, saveRecord } from "./records.js";

export const W = () => S.ui.ws, P = () => S.ui.portal;
export const activeTab = () => W().tabs.find(t => t.key === W().active);

// ---------- workspace navigation ----------
export function openTab(table, id) {
  if (S.ui.persona === "project") { if (table === "requests") { P().page = "ticket"; P().id = id; } return render(); }
  const key = `${table}:${id}`;
  if (!W().tabs.some(t => t.key === key)) W().tabs.push({ key, table, id });
  W().active = key;
  render(); window.scrollTo(0, 0);
}
export function newTab(table, prefill, from) {
  const id = "new" + uid(""), key = `${table}:${id}`;
  const defaults = table === "requests" ? {} : Object.fromEntries((TABLES[table]?.fields || []).filter(f => f.default !== undefined).map(f => [f.key, f.default]));   // e.g. Active = true (AR request defaults are portal variable defaults)
  W().tabs.push({ key, table, id, draft: {}, vals: { ...defaults, ...(prefill || {}) }, from });
  W().active = key; render(); window.scrollTo(0, 0);
}
export function closeTab(key) {
  const w = W(), ix = w.tabs.findIndex(t => t.key === key); if (ix < 0) return;
  w.tabs.splice(ix, 1);
  if (w.active === key) w.active = w.tabs[ix - 1]?.key || w.tabs[ix]?.key || "main";
  render();
}
export function showMain(main) { W().main = main; W().active = "main"; W().q = ""; if (main.kind === "list" && window.innerWidth < 760) W().lmOpen = false; render(); window.scrollTo(0, 0); }

/** Save pending form values on the active record tab. Returns true when there was nothing to save or it saved. */
export function saveActive(tab, { quiet } = {}) {
  if (!tab.id.startsWith("new") && (!tab.vals || !Object.keys(tab.vals).length)) { tab.errors = {}; return true; }
  const res = saveRecord(tab.table, tab.id, tab.vals || {});
  if (res.errors) { tab.errors = res.errors; tab.msg = { kind: "err", text: res.errors.glCoding || "Fix the highlighted fields, then try again." }; return false; }
  tab.errors = {}; tab.vals = {}; tab.msg = null;
  if (res.alloc) {   // BSU decision 21: back to the record the allocation was made from
    const w = W(); w.tabs = w.tabs.filter(t => t !== tab); w.active = tab.from && w.tabs.some(t => t.key === tab.from) ? tab.from : "main";
    if (!quiet) toast(res.amended ? "Allocation amended. The old values are in its Record history." : "Allocation saved.");
    return true;
  }
  if (tab.id.startsWith("new")) { const old = tab.key; tab.id = res.rec.id; tab.key = `${tab.table}:${res.rec.id}`; delete tab.draft; if (W().active === old) W().active = tab.key; }
  if (!quiet) toast(`${TABLES[tab.table].label} saved.`);
  return true;
}

export function uiAction(name) {
  const tab = activeTab(); if (!tab) return;
  tab.msg = null;
  if (name === "save") { saveActive(tab); return render(); }
  if (name === "post") {
    const c = W().composer[tab.id] || { kind: "work_note", text: "" };
    if (!c.text.trim()) { tab.msg = { kind: "err", text: "Write something in the activity composer first." }; return render(); }
    journal(recById("requests", tab.id), c.kind, c.text.trim()); W().composer[tab.id] = { kind: c.kind, text: "" };
    toast(c.kind === "comment" ? "Comment posted. The requester can see it on the portal." : "Work note posted."); return render();
  }
  if (!saveActive(tab, { quiet: true })) return render();
  // CCI decision 23: Generate invoice on an AR-i case (the form is saved first, as a ServiceNow UI action would)
  if (tab.table === "requests" && name === "geninv") {
    const res = generateInvoice(recById("requests", tab.id));
    if (typeof res === "string") { tab.msg = { kind: "err", text: res }; return render(); }
    toast(`Draft invoice ${res.opened.number} generated. Review it, set the Approval date and issue it.`);
    return openTab("invoices", res.opened.id);
  }
  if (tab.table === "requests") {
    const res = requestAction(tab.id, name);
    if (typeof res === "string") { tab.msg = { kind: "err", text: res }; return render(); }
    toast(name === "assign" ? "Assigned to you." : "Done.");
  }
  if (tab.table === "invoices") {
    if (name === "issue" && !saveActive(tab, { quiet: true })) return render();   // the form (e.g. Approval date) is saved first, as a ServiceNow UI action would
    const err = name === "issue" ? issueInvoice(tab.id) : name === "cancel" ? cancelInvoice(tab.id) : null;
    if (err) { tab.msg = { kind: "err", text: err }; return render(); }
    toast(name === "issue" ? "Invoice issued." : "Invoice cancelled.");
  }
  render();
}

export function wsSearch(q) {
  q = q.trim().toLowerCase(); if (!q) return;
  for (const t of ["requests", "invoices", "deposits", "contracts", "schedules", "lines", "uploads", "documents"]) {
    const hit = S[t].find(r => String(r.number || "").toLowerCase() === q) || S[t].find(r => String(r.number || "").toLowerCase().includes(q));
    if (hit) return openTab(t, hit.id);
  }
  const c = S.customers.find(x => x.name.toLowerCase().includes(q)); if (c) return openTab("customers", c.id);
  toast(`No record matches "${q}".`);
}
