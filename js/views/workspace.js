// AR team experience: a ServiceNow configurable workspace (UI Builder) — unified header, left rail,
// list menu, tabbed records, landing page, list pages and record pages with UI actions and activity stream.
import { ctrById, ctrStatus, custById, invoiceState, lineUse, rollup, vaseDue } from "../ledger.js";
import { onForm, inExcel, caseRecurring, linesTotal, draftDate, isARi, DOC_LABEL, periodAmounts, GIRO_PURPOSE, LINE_TYPE, REQ_OPEN, ccEmails, contactFor, activeGiroCase, giroCases, giroLabel, ctrLabel, displayOf, historyOf, isShell, freqLabel, linesLabel, me, nextBilling, periodDates, periodsDue, recById, reqLines, schedulePeriods, setupStatus, userById, freeCompanies, wsMandatory } from "../records.js";
import { CODE } from "../notes.js";
import { COLLECTION_FORMS, ROLES, TABLES, WS_FORMS, WS_ONLY_STATES, RECON_REMINDER_DAYS, fieldVisible } from "../schema.js";
import { S } from "../state.js";
import { DAY, esc, fmt, isoToday, nameSim, today } from "../util.js";
import { acctById, acctLabel, yesterday } from "../bsu.js";
import { BANKS } from "../schema.js";
import { acctType, bsuPage } from "./bsu.js";
import { acceptedAll, acceptedOf, matchOf } from "../allocations.js";
import { allocate, candidateList, depositCandidates, targetById } from "../matching.js";
import { codingOf, invLinesOf, planTags } from "../gltags.js";
import { reqCustName, custName, ctrNo, daysLabel, fieldHtml, icon, initials, invChip, invMoney, meterRow, depositChip, depositMoney, refLink, relatedTable, reqChip, sn } from "./common.js";

import { LISTS, filterOf, listPage, depositGroups, listRows } from "./ws-lists.js";
import { recordPage, depIdPage, splitPlan } from "./ws-record.js";

const W = () => S.ui.ws;

// ---------- shell ----------
function mainLabel() {
  const m = W().main;
  if (m.kind === "home") return "Home";
  if (m.kind === "bsu") return "Bank statement upload";
  if (m.kind === "depid") return String(m.id).split("~")[0];   // BSU decision 34: the key is ID~account~mode
  return `${TABLES[m.table].plural}: ${filterOf(m.table, m.filter)[0]}`;
}

function tabLabel(t) {
  if (t.id.startsWith("new")) return t.table === "requests" && t.vals?.form ? `New ${t.vals.form} case` : t.vals?.amendOf ? `Amend ${S.allocations.find(a => a.id === t.vals.amendOf)?.number || "allocation"}` : `New ${TABLES[t.table].label.toLowerCase()}`;
  return displayOf(t.table, recById(t.table, t.id)) || TABLES[t.table].label;
}

export function workspaceView() {
  const w = W(), m = w.main, u = me();
  const rail = [["home", "Home", "home"], ["list", "Lists", "list"], ["bsu", "Bank statement upload (BSU)", "upload"]];   // BSU decision 21: Cash application page retired
  const bsuList = m.kind === "list" && m.table === "uploads";   // BSU decision 16
  const railActive = k => w.active === "main" && (k === "list" ? m.kind === "list" && !bsuList : k === "bsu" ? m.kind === "bsu" || m.kind === "depid" || bsuList : m.kind === k);
  const counts = { new: S.requests.filter(LISTS.requests.filters.new[1]).length };
  return `<div class="ws">
    <header class="ws-head"${sn("WS-01")}>
      <div class="ws-brand"><span class="ws-logo" aria-hidden="true">AR</span><span>Receivables Workspace</span></div>
      <form class="ws-search" role="search" id="wsSearch"${sn("WS-02")}>${icon("search", 16)}<input id="wsQ" type="search" placeholder="Search number or customer" aria-label="Search records" autocomplete="off"></form>
      <div class="ws-user"><span class="ws-bell" title="${counts.new} new AR requests">${icon("bell", 18)}${counts.new ? `<b>${counts.new}</b>` : ""}</span><span class="avatar" aria-hidden="true">${esc(initials(u.name))}</span><span class="ws-uname">${esc(u.name)}</span></div>
    </header>
    <div class="ws-body">
      <nav class="ws-rail" aria-label="Workspace navigation"${sn("WS-03")}>
        ${rail.map(([k, l, ic]) => `<button type="button" data-rail="${k}" title="${l}" aria-label="${l}" aria-current="${railActive(k)}">${icon(ic, 20)}</button>`).join("")}
      </nav>
      <main class="ws-main">
        <div class="ws-tabs" role="tablist" aria-label="Open tabs"${sn("WS-05")}>
          <button type="button" role="tab" class="ws-tab primary" data-tab="main" aria-selected="${w.active === "main"}">${esc(mainLabel())}</button>
          ${w.tabs.map(t => `<span class="ws-tab rec${w.active === t.key ? " on" : ""}"><button type="button" role="tab" data-tab="${esc(t.key)}" aria-selected="${w.active === t.key}"><span class="tt">${esc(TABLES[t.table].label)}</span> ${esc(tabLabel(t))}</button><button type="button" class="x" data-closetab="${esc(t.key)}" aria-label="Close ${esc(tabLabel(t))}">${icon("close", 14)}</button></span>`).join("")}
        </div>
        <div class="ws-content">${w.active === "main" ? mainContent() : recordPage(w.tabs.find(t => t.key === w.active))}</div>
      </main>
    </div>
  </div>`;
}

function mainContent() {
  const m = W().main;
  if (m.kind === "bsu") return bsuPage();
  if (m.kind === "depid") return depIdPage(m);
  if (m.kind === "list") return listPage(m.table, m.filter);
  return homePage();
}

// ---------- landing page ----------
function homePage() {
  const u = me();
  const f = LISTS.requests.filters, fi = LISTS.invoices.filters;
  const overdue = S.invoices.filter(fi.overdue[1]);
  const cards = [
    ["New AR requests", S.requests.filter(f.new[1]).length, "Unassigned cases from the portal", "list", "requests:new"],
    ["Assigned to me", S.requests.filter(f.mine[1]).length, "Open cases you own", "list", "requests:mine"],
    ["Awaiting requestor information", S.requests.filter(f.awaiting[1]).length, "Waiting on the project team", "list", "requests:awaiting"],
    ["Customer setup pending", S.requests.filter(f.setup[1]).length, "AR-i to link to the customer master", "list", "requests:setup"],
    ["Draft invoices", S.invoices.filter(fi.draft[1]).length, "Created, not yet issued", "list", "invoices:draft"],
    ["Overdue", `SGD ${fmt(overdue.reduce((s, i) => s + invMoney(i).open, 0))}`, `${overdue.length} invoices past due`, "list", "invoices:overdue"],
    // BSU decision 38: GL tagging work left
    (() => { const ls = S.deposits.filter(p => codingOf(p).state !== "Coded"); return ["Bank lines needing coding", ls.length, `SGD ${fmt(ls.reduce((t, p) => t + codingOf(p).uncoded, 0))} not yet coded`, "list", "deposits:coding"]; })()
  ];   // BSU decision 21: no BSU deposits to match card (Bank statements list instead)
  // aging of issued, open invoices
  const buckets = [["Current", 0], ["1–30", 0], ["31–60", 0], ["61–90", 0], ["90+", 0]];
  for (const i of S.invoices) { if (i.state !== "issued") continue; const o = invMoney(i).open; if (o <= 0) continue;
    const d = Math.round((today - new Date(i.due + "T00:00:00")) / DAY);
    buckets[d <= 0 ? 0 : d <= 30 ? 1 : d <= 60 ? 2 : d <= 90 ? 3 : 4][1] += o; }
  const max = Math.max(1, ...buckets.map(b => b[1]));
  const newReqs = S.requests.filter(r => r.state === "new").sort(LISTS.requests.sort).slice(0, 5);
  const hr = new Date().getHours();
  return `<div class="page">
    <div class="pagehead"><div><h1 class="pt">Good ${hr < 12 ? "morning" : hr < 18 ? "afternoon" : "evening"}, ${esc(u.name.split(" ")[0])}</h1><p class="psub">Receivables at a glance. Select a card to open the list behind it.</p></div></div>
    <section class="kpis"${sn("WS-06")}>
      ${cards.map(([k, v, n, kind, target]) => `<button type="button" class="kpi" ${kind === "list" ? `data-list="${target}"` : `data-rail="${kind}"`}><span class="k">${esc(k)}</span><span class="v">${esc(String(v))}</span><span class="n">${esc(n)}</span></button>`).join("")}
    </section>
    <div class="home-grid">
      <section class="card"${sn("WS-07")}>
        <header><h2>Receivables aging</h2><span class="muted small">Amount due, SGD</span></header>
        <div class="aging">${buckets.map(([l, v], ix) => `<div class="ag-row"><span class="ag-l">${l}</span><span class="ag-bar"><i style="width:${(v / max * 100).toFixed(1)}%;background:${ix === 0 ? "var(--accent)" : ix === 1 ? "var(--warn)" : "var(--bad)"}"></i></span><span class="ag-v num">${fmt(v)}</span></div>`).join("")}</div>
      </section>
      <section class="card"${sn("WS-08")}>
        <header><h2>New AR requests</h2><button type="button" class="linkish small" data-list="requests:new">View all</button></header>
        ${newReqs.length ? `<ul class="mini">${newReqs.map(r => `<li><button type="button" class="mini-row" data-open="requests:${r.id}"><span><b class="mono">${esc(r.number)}</b> ${esc(r.title)}<span class="desc">${esc(custName(r.customerId))} · from ${esc(userById(r.requestedBy)?.name || "")} · ${esc(r.opened)}</span></span><span class="num">${fmt(r.amount)}</span></button></li>`).join("")}</ul>` : `<p class="empty small">No new requests.</p>`}
      </section>
      <section class="card wide"${sn("WS-09")}>
        <header><h2>Overdue invoices</h2><button type="button" class="linkish small" data-list="invoices:overdue">View all</button></header>
        ${overdue.length ? `<ul class="mini">${overdue.sort((a, b) => String(a.due).localeCompare(String(b.due))).slice(0, 6).map(i => `<li><button type="button" class="mini-row" data-open="invoices:${i.id}"><span><b class="mono">${esc(i.number)}</b> ${esc(i.customer)}<span class="desc bad">${esc(daysLabel(i.due))}</span></span><span class="num">${fmt(invMoney(i).open)}</span></button></li>`).join("")}</ul>` : `<p class="empty small">Nothing overdue.</p>`}
      </section>
    </div>
  </div>`;
}

export { depositGroups, listRows, filterOf } from "./ws-lists.js";
export { splitPlan, invoiceDoc } from "./ws-record.js";
export { agingOf } from "./ws-lists.js";
