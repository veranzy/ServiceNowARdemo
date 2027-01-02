// Workspace record pages: header, ribbon, tabs, matching, coding, activity and side panels.
import { ctrById, ctrStatus, custById, invoiceState, lineUse, rollup, vaseDue } from "../ledger.js";
import { gstOfCase, onForm, inExcel, caseRecurring, linesTotal, draftDate, isARi, DOC_LABEL, periodAmounts, GIRO_PURPOSE, LINE_TYPE, REQ_OPEN, ccEmails, contactFor, activeGiroCase, giroCases, giroLabel, ctrLabel, displayOf, historyOf, isShell, freqLabel, linesLabel, me, nextBilling, periodDates, periodsDue, recById, reqLines, schedulePeriods, setupStatus, userById, freeCompanies, wsMandatory } from "../records.js";
import { CODE } from "../notes.js";
import { COLLECTION_FORMS, ROLES, TABLES, WS_FORMS, WS_ONLY_STATES, RECON_REMINDER_DAYS, fieldVisible } from "../schema.js";
import { S } from "../state.js";
import { DAY, esc, fmt, isoToday, nameSim, today } from "../util.js";
import { acctById, acctLabel, yesterday } from "../bsu.js";
import { BANKS, gstText } from "../schema.js";
import { acctType, bsuPage } from "./bsu.js";
import { acceptedAll, acceptedOf, matchOf, withoutAlloc } from "../allocations.js";
import { allocate, candidateList, depositCandidates, targetById } from "../matching.js";
import { codingOf, codingRows, offSuggestion, gstCodes, invLinesOf, planTags } from "../gltags.js";
import { reqCustName, custName, ctrNo, daysLabel, fieldHtml, icon, initials, invChip, invMoney, meterRow, depositChip, depositMoney, refLink, relatedTable, reqChip, sn } from "./common.js";

import { LISTS, CODING_FILTERS, acCode, ccCode, vaseLink, allocRows, itemChip, codingChip, depositGroups, filterOf, REQ_FORM_LISTS, agingOf, giroChip, giroCaseChip, ctrTypeChip, ctrStatusChip, issuedOf, mine } from "./ws-lists.js";

const W = () => S.ui.ws;

/** BSU decision 35: Remove for one allocation (pid + its position), with a confirm step. */
export const rmCell = (pid, idx) => { const k = `${pid}|${idx}`;
  return S.ui.rmAlloc === k ? `<span class="row start nowrap"><button type="button" class="btn small bad" data-rmok="${esc(k)}"${sn("UA-ALC-remove")}>Confirm remove</button><button type="button" class="btn small" data-rmkeep="1">Keep</button></span>`
    : `<button type="button" class="btn small" data-rmalloc="${esc(k)}"${sn("UA-ALC-remove")}>Remove</button>`; };
const idxOf = (pid, a) => acceptedOf(pid).indexOf(a);
/** BSU decision 43: Amend and Remove on one applied allocation; its number opens the record with its history. */
const amendBtn = (a, from = "") => `<button type="button" class="btn small" data-alcamend="${esc(a.id)}"${from ? ` data-alloc-from="${esc(from)}"` : ""}${sn("UA-ALC-amend")}>Amend</button>`;
const alcCell = (pid, a, from) => `<span class="row start nowrap">${amendBtn(a, from)}${rmCell(pid, idxOf(pid, a))}</span>`;
const ALC_NO = ["Number", x => refLink("allocations", x.a.id, x.a.number)];

// ---------- BSU decision 28: Deposit ID page (lines first; match per line or by the Deposit ID total) ----------
function depIdPage(m) {
  const g = depositGroups().find(x => x.id === m.id);
  if (!g) return `<div class="page"><p class="empty">Deposit ID ${esc(String(m.id).split("~")[0])} isn't here. Reset demo restores the sample uploads.</p><button type="button" class="btn" data-list="uploads:all">Statement uploads</button></div>`;
  const a = acctById(g.bankAccountId), allocs = g.lines.flatMap(p => acceptedOf(p.id).map(x => ({ p, a: x })));
  const pseudo = { id: "g", amount: g.unmatched, payer: g.lines[0].payer, reference: g.lines.map(p => p.reference).join(" "), bankAccountId: g.bankAccountId, date: g.statementDate };
  const sug = g.unmatched > 0 ? candidateList(pseudo, null).slice(0, 10) : [];
  const tabs = [
    rt("Lines", "deposits", g.lines, [["Payer", p => refLink("deposits", p.id, p.payer || "—")], ["Reference", p => `<span class="mono small">${esc(p.reference || "—")}</span>`, "wrap"],
      ["Amount", p => fmt(p.amount), "num"], ["Unmatched", p => fmt(depositMoney(p).unapplied), "num"], ["Match", p => depositChip(p)], ["Coding", p => codingChip(p)]],   // BSU decision 36: the Payer link opens the bank line; decision 38: coding
      { id: "RL-DEPID-LINES" }),
    future(rt("Suggested matches", "invoices", sug, [["Invoice or case", x => tgtLink(x.i)], ["Customer", x => esc(x.i.customer || "—")], ["Open", x => fmt(x.st.open), "num"], ["Why suggested", x => whyChips(x.sg, x.i)],
      ["", x => `<button type="button" class="btn small" data-dmatch="${esc(g.id)}|${x.i.id}"${sn("UA-DEPID-match")}>Match total</button>`]],
      { id: "RL-DEPID-SUG", intro: FUTURE_NOTE, empty: g.unmatched > 0 ? "No open invoices or Collections cases." : "All lines of this Deposit ID are matched." })),
    rt("Allocations", "allocations", allocs, [ALC_NO, ["Bank line", x => refLink("deposits", x.p.id, x.p.payer || "—")], ["Invoice or case", x => { const t = targetById(x.a.invoiceId || x.a.requestId); return t ? tgtLink(t) : "—"; }],
      ["Allocation value", x => fmt(x.a.amount), "num"], ["", x => alcCell(x.p.id, x.a)]], { id: "RL-DEPID-ALC", intro: allocDelta(g.total, allocs) }),
    { key: "details", label: "Details", html: `<dl class="kv"${sn("DEPID-DET")}>${[["Deposit ID", `<span class="mono">${esc(g.number)}</span>`], ["Statement date", esc(g.statementDate)],
      ["Bank name", esc(BANKS[a?.bank]?.name || "—")], ["Bank account", esc(a?.number || "—")], ["Payment mode", esc(g.txnId || "—")],
      ["Upload", g.uploads.length ? g.uploads.map(u => refLink("uploads", u.id, u.number)).join(", ") : "—"], ["Uploaded", esc(g.upload ? `${g.upload.uploadedAt} · ${userById(g.upload.uploadedBy)?.name || ""}` : "—")]]
      .map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join("")}</dl>` }];
  const cur = tabs.find(x => x.key === m.sub) || tabs[0];
  const conf = m.confirm && targetById(m.confirm.split("|")[1]);
  const plan = conf ? splitPlan(g, conf) : [];
  return `<div class="page rec"${sn("DEPID-01")}>
    <div class="rec-head"><div class="rh-top"><div class="rh-title"><span class="rh-table">Deposit ID</span><h1 class="mono">${esc(g.number)}</h1>
      <span class="rh-sub">${esc(BANKS[a?.bank]?.name || "")} · ${esc(a?.number || "")} · ${esc(g.statementDate)}</span></div>
      <div class="rh-right"><button type="button" class="btn" data-list="uploads:all">Statement uploads</button></div></div></div>
    <section class="ribbon"${sn("WS-12")}><div class="rb-row">
      <div class="rw"><span class="rw-k">Total</span><span class="rw-v">SGD ${fmt(g.total)}</span></div>
      <div class="rw"><span class="rw-k">Lines matched</span><span class="rw-v">${g.matchedLines}/${g.lines.length}</span></div>
      <div class="rw"><span class="rw-k">Unmatched amount</span><span class="rw-v">SGD ${fmt(g.unmatched)}</span></div>
      <div class="rw"><span class="rw-k">Lines coded</span><span class="rw-v">${g.codedLines}/${g.lines.length}</span></div>
      <div class="rw"><span class="rw-k">Uncoded amount</span><span class="rw-v">SGD ${fmt(g.uncoded)}</span></div></div></section>
    <div class="rpane solo"><div class="rp-main">
      <div class="rtabs" role="tablist" aria-label="Deposit ID tabs"${sn("WS-13")}>${tabs.map(x => `<button type="button" role="tab" class="rtab" data-rtab="${esc(x.key)}" aria-selected="${x === cur}">${esc(x.label)}${x.n !== undefined ? ` <span class="count">${x.n}</span>` : ""}${futureBadge(x)}</button>`).join("")}</div>
      <div class="rtab-body">${cur.html}</div></div></div>
    ${conf ? `<div class="pt-modal" role="alertdialog" aria-modal="true" aria-labelledby="dmTitle"${sn("UA-DEPID-confirm")}><div class="pt-modal-box">
      <h2 id="dmTitle">Match ${esc(g.number)} to ${esc(conf.number)}</h2>
      <p>One allocation per bank line (allocation value = the line's unmatched amount, up to what is open on ${esc(conf.number)}):</p>
      <div class="tablewrap"><table><thead><tr><th>Payer</th><th>Reference</th><th class="num">Allocation value</th></tr></thead><tbody>
      ${plan.map(([p, v]) => `<tr><td>${esc(p.payer)}</td><td class="mono small">${esc(p.reference || "—")}</td><td class="num mono">${fmt(v)}</td></tr>`).join("")}</tbody>
      <tfoot><tr><th scope="row" colspan="2">Total</th><td class="num mono">${fmt(plan.reduce((t, x) => t + x[1], 0))}</td></tr></tfoot></table></div>
      <div class="row" style="margin-top:12px;gap:8px;display:flex;justify-content:flex-end"><button type="button" class="btn" data-dmcancel>Cancel</button><button type="button" class="btn primary" data-dmok autofocus>Match</button></div>
    </div></div>` : ""}
  </div>`;
}
/** BSU decision 28: split a Deposit ID total onto its lines, in line order, up to what is open on the target. */
export function splitPlan(g, t) {
  let open = invoiceState(t).open; const out = [];
  for (const p of g.lines) { const left = depositMoney(p).unapplied, v = Math.min(left, open); if (v > 0) { out.push([p, v]); open -= v; } }
  return out;
}

// ---------- record pages ----------
const isWs = r => WS_FORMS.includes(r.form), isXi = r => r.form === "AR-xi", isXvi = r => r.form === "AR-xvi";   // D35 workspace-created forms
const has = k => r => !!r[k], not = k => r => !r[k], isIx = r => r.form === "AR-ix", isI = r => isARi(r), isCol = r => r.form === "COL", isAR2 = r => r.form === "AR-ii", isAR10 = r => r.form === "AR-x", isImp = r => r.form === "AR-xiii" || r.form === "AR-xiv", isRecoup = r => r.form === "AR-xiii", isReconImp = r => r.form === "AR-xiv";
/** Task choice label and state chip (AR2 / AR10 tasks). */
const choiceLabel = (t, k, v) => TABLES[t].fields.find(f => f.key === k).choices.find(c => c[0] === v)?.[1] || v || "—";
const taskChip = (t, x) => `<span class="chip ${x.state === "closed_complete" ? "c-ok" : x.state === "closed_incomplete" ? "c-bad" : x.state === "work_in_progress" ? "c-accent" : "c-neutral"}">${esc(choiceLabel(t, "state", x.state))}</span>`;
/** AR-x decision 2: the AR10 task's payee and amount found among the form's rows (a check only). */
const onFormChip = x => onForm(x) ? `<span class="chip c-ok">Yes</span>` : `<span class="chip c-warn">No</span>`;
const LAYOUT = {
  // Case page Details = one form view per AR form (UIX decision 12): the portal form's sections, same names and order, every field shown (empty when not answered)
  // AR-00 2026-11-16: State is a dropdown with Substate under it; Assignment group above Assigned to
  requests: [["Case", ["form", "state", "substate", "requestedBy", "assignmentGroup", "assignedTo", "opened", "amount"], isI],
    ["Case", ["form", "state", "substate", "requestedBy", "assignmentGroup", "assignedTo", "opened"], isIx],
    ["Case", ["form", "colOrigin", "state", "substate", "requestedBy", "assignmentGroup", "assignedTo", "opened", "amount"], isCol],
    ["Case", ["form", "state", "substate", "requestedBy", "assignmentGroup", "assignedTo", "opened"], isAR2],
    ["Case", ["form", "state", "substate", "requestedBy", "assignmentGroup", "assignedTo", "opened", "amount"], isAR10],
    ["Case", ["form", "state", "substate", "requestedBy", "assignmentGroup", "assignedTo", "opened"], isImp],
    ["Case", ["form", "autoCreated", "opened"], isWs],   // D35: state and assignment are in Internal review; D37: Auto-created
    // D31: Link section right after Case. AR links the case to master data set up by hand (Link to customer retired)
    ["Link", ["linkCustomer", "linkContract"], isI],
    ["Link", ["linkContract"], isIx],
    ["1. General information", ["requesterName", "requesterEmail", "department", "deptSubBu", "ccList"], r => !isWs(r)],
    ["1. General information", ["requestedFor", "requesterEmail", "department", "deptSubBu", "ccList"], isWs],   // D35: AR picks the requester
    // AR-i form view (portal: PT-25, PT-20, PT-37, PT-23; Others section removed, AR-i decision 42)
    ["2. Type of billing", ["typeOfBilling"], isI],   // AR-i decision 43
    ["3. Customer", ["customerId", "newCustomer", "newCustName", "newCustUen", "newCustAddress", "agencyType", "vag", "subBu", "pocName", "pocEmail"], isI],
    ["4. Contract and bill-to", ["contractOption", "contractId", "newCtrType", "newCtrNumber", "newCtrRef", "newCtrPo", "newCtrTitle", "newCtrStart", "newCtrEnd", "newCtrValue",
      "billToName", "billToEmail", "billToPhone", "billToAddress", "newCtrCycle", "newCtrCycleOther", "newCtrInvDate", "newCtrTerms", "newCtrTermsOther",
      "newCtrProrate", "newCtrProFirst", "newCtrProLast", "giroOnContract"], isI],
    ["5. Invoice details", ["title", "attnName", "attnEmail", "perPeriod", "gstOption", "gstRate", "invoiceTiming", "expediteReason", "poNumber", "needItems"], isI],
    ["6. Customer documents", ["docContract", "docAcra", "docBillingForm", "details"], isI],
    // AR-ix form view (portal: PT-44, PT-32, PT-33, PT-46; AR-ix decisions 17–21)
    ["2. Select Customer", ["customerId"], isIx],
    ["3. Select Contract", ["contractOption", "contractId"], isIx],
    ["4. GIRO details", ["giroType", "giroEnd", "giroPurpose", "giroReference", "giroPurposeOther", "giroStart", "applicantName", "applicantEmail", "applicantMobile", "giroRemarks",
      "carplate", "giroLocation", "giroAmount"], isIx],
    ["5. Attachments", ["@attachments"], isIx],
    // Collections form view (D30, portal: PT-49, PT-50); the rest of the form is to be defined
    ["2. Collection type", ["colType"], isCol],
    ["3. Collection Details", ["colDate", "colRef", "colCategory", "ar5Date", "ar5Receipt", "bailAmount", "gstOption", "gstRate", "bailAccountCode", "bailCostCentre", "bailorName", "ibCase",
      "caseStatus", "ar5RefundTo", "accusedName", "ar5Forfeit", "ar5CourtOrder", "ar5RefundS", "ar5Invest", "ar5Refund", "colRemarks"], isCol],
    ["4. Supporting Documents", ["@attachments"], isCol],
    // AR-ii form view (portal: PT-65, PT-66, PT-67); the rows are the AR2 tasks tab
    ["2. Reason for Refund", ["urgentReason"], isAR2],
    ["3. Supporting documents", ["gstOption", "gstRate", "@attachments"], isAR2],
    // AR-x form view (portal: PT-70 … PT-72); Payee and amount rows and AR10 tasks are tabs
    ["3. Expedited", ["ar10Expedited", "urgentReason"], isAR10],
    ["4. Remarks", ["colRemarks"], isAR10],
    ["5. Acknowledgement", ["ar10Ack"], isAR10],
    ["6. Supporting documents", ["@attachments"], isAR10],
    // AR-xiii / AR-xiv form views (D36, portal: PT-74, PT-81)
    ["2. Imprest account", ["impAccount", "recoupFrom", "recoupTo", "colRemarks"], isRecoup],
    ["3. Supporting documents", ["@attachments"], isRecoup],
    ["4. Expedited", ["ar10Expedited", "urgentReason", "docSupervisor"], isRecoup],
    ["5. Acknowledgement", ["ar10Ack"], isRecoup],
    ["2. Imprest account", ["impAccount", "reconMonth", "colRemarks"], isReconImp],
    ["3. Supporting documents", ["impCashbook", "impBankRecon", "impBankStmt"], isReconImp],
    ["4. Acknowledgement", ["ar10Ack"], isReconImp],
    // AR-xi form view (D35; AR-xi decisions 2–4). Section names: placeholders (AR-xi open question 1)
    ["2. Reconciliation details", ["reconAcctType", "reconAccount", "reconPeriod", "reconDesc"], isXi],   // AR-xi decision 8: Recon period
    ["3. Attachments", ["docGlActivity", "docDepReconPdf", "docDepReconXl", "docCashbookRecon", "docBankReconImp", "docBankStmtImp"], isXi],
    // AR-xvi form view (D35; AR-xvi decisions 2–4)
    ["2. Reconciliation details", ["bankReconAccount", "reconDate", "reconDesc"], isXvi],
    ["3. Attachments", ["docControlBook", "docBankRecon", "docBankStatement", "docGlBalance"], isXvi],
    ["4. Internal review", ["assignmentGroup", "assignedTo", "assignedOn", "lastReminder", "endorsementDate", "state", "substate", "colRemarks"], isWs]],
  refundTasks: [["AR2 task", ["number", "requestId", "seq", "collectionRef", "reason", "amount", "net", "gst", "total", "caseRef", "payee", "nonSgd", "state", "assignedTo"]]],
  ar10Tasks: [["AR10 task", ["number", "requestId", "seq", "payee", "amount", "state", "assignedTo"]]],
  lines: [["Billing line", ["number", "requestId", "contractId", "seq", "entered", "gstOption", "gstRate", "amount", "gst", "total", "lpiRate", "accountCode", "costCenter"]]],   // CCI decision 23: PT-43 columns
  invoices: [["Invoice", ["customerId", "contractId", "desc", "amount", "date", "approvalDate", "due"]], ["Source", ["state", "requestId", "scheduleId", "periodDate"]]],
  allocations: [["Allocation", ["depositId", "invoiceId", "invLineId", "requestId", "colItemId", "amount", "status", "reason", "amendReason"]]],
  glTags: [["GL tag", ["depositId", "allocId", "sourceType", "state", "invLineId", "colItemId", "amount"]], ["Coding", ["accountCode", "costCentre", "sugAccountCode", "sugCostCentre", "edited", "amendReason"]]],   // BSU decision 39: the vase (invoice line or collection item)
  colItems: [["Collection item", ["number", "requestId", "itemType", "seq", "collectionType", "desc", "caseNumber", "caseStatus", "entered", "gstOption", "gstRate", "net", "gst", "amount", "state", "assignedTo"]], ["Coding", ["accountCode", "accountCodeOther", "costCentre"]]],   // AR-iii decision 27   // BSU decision 21: New allocation form
  invLines: [["Invoice line", ["invoiceId", "seq", "desc", "amount", "accountCode", "costCentre"]], ["GST", ["gstRate", "gst", "gstCoding", "gstAccountCode", "gstCostCentre", "total"]], ["Source", ["lineId"]]],   // CCI decision 26
  deposits: [["Deposit", ["number", "bankAccountId", "uploadId", "date", "amount", "txnId", "paymentModeId", "bankRef", "payer", "reference"]]],
  paymentModes: [["Payment mode", ["bankAccountId", "name", "prefix", "suffix", "accountCode", "costCentre", "active"]]],
  uploads: [["Statement upload", ["number", "bankAccountId", "statementDate", "fileName", "uploadedBy", "uploadedAt", "depositCount", "depositTotal", "skippedCount", "ignoredCount", "reuploadReason", "fileHash"]]],
  bankAccounts: [["Bank account", ["bank", "number", "name", "department", "accountType", "currency", "colTypes", "active"]]],
  customers: [["Customer", ["companyId", "name", "uen", "parent", "address", "aliases", "notes", "active"]],
    ["Agency and point of contact", ["agencyType", "vag", "vagSubBu", "pocName", "pocEmail"]]],
  // CCI decision 18: sections in AR-i order (contract → billing terms → bill-to → GIRO → documents); discount fields removed
  contracts: [["Contract", ["ctrId", "contractType", "category", "number", "reference", "poNumber", "customerId", "department", "owners", "title", "start", "end", "value", "billing", "notes"]],
    ["Billing terms", ["billingCycle", "billingCycleOther", "invoiceDate", "paymentTerms", "paymentTermsOther", "terms", "prorate", "prorateFirst", "prorateLast", "typeOfBilling"]],
    ["Late payment interest (LPI)", ["lpiApplicable", "lpiMinRate", "lpiRate"]],
    ["Bill-to", ["billToName", "billToEmail", "billToPhone", "billToAddress"]],
    ["GIRO", ["giroStatus", "giroCaseId"]]],   // CCI decision 22: Documents (bulk upload) section removed
  costCentres: [["Cost centre", ["code", "name", "department", "active"]]],
  reconAccounts: [["Recon account", ["name", "number", "accountType", "forms", "department", "assignmentGroup", "officer", "active"]]],
  accountCodes: [["Account code", ["code", "name", "treatment", "gstCode", "active"]]],
  contacts: [["Billing contact", ["customerId", "requestor", "department", "name", "email", "phone", "address", "requestId", "active"]]],
  documents: [["Customer document", ["number", "customerId", "requestor", "docType", "fileName", "contractId", "department", "requestId", "received"]]],
  schedules: [["Billing schedule", ["number", "contractId", "customerId", "department", "desc", "frequency", "amount", "gstOption", "gstRate", "firstDate", "lastDate", "firstAmount", "lastAmount", "requestId"]]],
};
/** Fields AR can't edit on the workspace form (set by the portal or by UI actions). */
const RO = { requests: ["form", "customerId", "contractId", "newCustomer", "newCustName", "newCustUen", "newCustAddress", "billToName", "billToEmail", "billToPhone", "billToAddress", "contractOption", "newCtrType", "newCtrNumber", "newCtrRef", "newCtrPo", "newCtrTitle", "newCtrStart", "newCtrEnd", "newCtrValue", "newCtrCycle", "newCtrCycleOther", "newCtrInvDate", "newCtrTerms", "newCtrTermsOther", "newCtrProrate", "newCtrProFirst", "newCtrProLast", "giroType"], lines: ["lineType"] };

function editable(table, rec) {
  if (table === "requests") return REQ_OPEN.includes(rec.state);
  if (table === "invoices") return rec.state === "draft";
  if (table === "deposits" || table === "uploads" || table === "documents") return false;
  if (table === "allocations" || table === "glTags") return false;   // BSU decision 43: changed only through Amend
  if (table === "lines") { const r = recById("requests", rec.requestId); return !r || REQ_OPEN.includes(r.state); }   // CCI decision 23: no line status
  if (table === "invLines") return recById("invoices", rec.invoiceId)?.state !== "cancelled";
  if (table === "colItems") return true;   // AR-iii decision 27: state, assigned to and codes   // CCI decision 26: codes and GST coding stay editable
  return true;
}

function action(table, label, act, opts = {}) {
  return { ovf: !!opts.ovf, html: `<button type="button" class="btn${opts.primary ? " primary" : ""}${opts.danger ? " bad" : ""}" data-ui="${act}"${sn(`UA-${CODE[table]}-${opts.id || act}`)}>${esc(label)}</button>` };
}
const btn = (html, ovf = false) => ({ html, ovf });

function headerFields(table, rec) {
  const hf = (k, v) => `<div class="hf"><dt>${esc(k)}</dt><dd>${v}</dd></div>`;
  // Common case header (UIX decision 16): the same fields on every form, plus the form's own identity
  if (table === "requests") {
    const ch = k => TABLES.requests.fields.find(f => f.key === k).choices.find(c => c[0] === rec[k])?.[1] || "—";
    if (isWs(rec)) return [hf("State", reqChip(rec)), hf("Form", `${esc(rec.form)} · ${esc(linesLabel(rec))}`), isXvi(rec) ? hf("Bank account", refLink("reconAccounts", rec.bankReconAccount)) : hf("Account", refLink("reconAccounts", rec.reconAccount)),
      hf("Department", esc(rec.department || "—")), hf("Requester", esc(userById(rec.requestedFor)?.name || "—")), hf("Assigned to", esc(userById(rec.assignedTo)?.name || "Unassigned")), hf("Opened", esc(rec.opened))];
    const id = isCol(rec) ? [hf("Collection type", esc(rec.colType || "—"))] : isImp(rec) ? [hf("Imprest account", esc(TABLES.requests.fields.find(f => f.key === "impAccount").choices.find(c => c[0] === rec.impAccount)?.[1] || rec.impAccount || "—"))] : isAR2(rec) || isAR10(rec) ? []
      : [hf("Customer", rec.customerId ? refLink("customers", rec.customerId) : `${esc(rec.newCustName || "—")} <span class="chip c-warn">New</span>`),
        hf("Contract", rec.contractId ? refLink("contracts", rec.contractId) : rec.contractOption === "new" ? `${esc((isIx(rec) ? rec.giroReference : rec.newCtrNumber) || "—")} <span class="chip c-warn">${isIx(rec) ? "Not linked" : "New"}</span>` : rec.contractOption === "none" ? `<span class="chip c-warn">No contract</span>` : "—")];
    return [hf("State", reqChip(rec)), hf("Form", `${esc(isCol(rec) ? "Collections" : isImp(rec) ? rec.form : rec.form || "AR-i")} · ${esc(linesLabel(rec))}`), ...id, hf("Department", esc(rec.department || "—")),
      hf("Requested by", esc(userById(rec.requestedBy)?.name || "—")), hf("Assigned to", esc(userById(rec.assignedTo)?.name || "Unassigned")), hf("Opened", esc(rec.opened))];
  }
  if (table === "invoices") return [hf("Status", invChip(rec)), hf("Customer", refLink("customers", rec.customerId)), hf("Contract", refLink("contracts", rec.contractId)), hf("AR request", refLink("requests", rec.requestId)), hf("Invoice date", esc(rec.date || "—"))];
  if (table === "deposits") { const a = acctById(rec.bankAccountId); return [hf("Match", depositChip(rec)), hf("Value date", esc(rec.date)), hf("Bank account", refLink("bankAccounts", rec.bankAccountId)), hf("Department", esc(a?.department || "—")), hf("Account type", esc(a ? acctType(a) : "—"))]; }
  if (table === "uploads") return [hf("Bank account", refLink("bankAccounts", rec.bankAccountId)), hf("Statement date", esc(rec.statementDate)), hf("Deposits", String(rec.depositCount)), hf("Total", `<span class="mono">SGD ${fmt(rec.depositTotal)}</span>`), hf("Uploaded by", esc(userById(rec.uploadedBy)?.name || "—"))];
  if (table === "reconAccounts") return [hf("Account type", esc(TABLES.reconAccounts.fields.find(f => f.key === "accountType").choices.find(c => c[0] === rec.accountType)?.[1] || "—")), hf("Recon forms", esc((rec.forms || []).join(", ") || "—")),
    hf("Assignment group", esc(S.groups.find(g => g.id === rec.assignmentGroup)?.name || "—")), hf("Processing officer", rec.officer ? esc(userById(rec.officer)?.name || "—") : "None (AWA routing)"), hf("Active", rec.active !== false ? "Yes" : "No")];
  if (table === "bankAccounts") { const ups = S.uploads.filter(u => u.bankAccountId === rec.id); return [hf("Bank", esc(BANKS[rec.bank]?.name || "—")), hf("Department", esc(rec.department || "—")), hf("Type", esc(acctType(rec))), hf("Uploads", String(ups.length)), hf("Last statement", esc(ups.map(u => u.statementDate).sort().pop() || "—"))]; }
  if (table === "customers") return [hf("UEN", esc(rec.uen || "—")), hf("Parent group", esc(rec.parent || "—")), hf("Agency type", esc(rec.agencyType || "—")), hf("POC", esc(rec.pocName || "—"))];
  if (table === "contracts") { const r = rollup(S.invoices.filter(i => i.contractId === rec.id && i.state === "issued"));
    return [hf("Type", ctrTypeChip(rec)), hf("Status", ctrStatusChip(rec)), hf("Customer", refLink("customers", rec.customerId)), hf("Department", esc(rec.department || "—")), hf("Bill-to", esc(rec.billToName || "Not set")), hf("GIRO", giroChip(rec))]; }
  if (table === "schedules") return [hf("Customer", refLink("customers", rec.customerId)), hf("Contract", refLink("contracts", rec.contractId)), hf("Frequency", esc(freqLabel(rec.frequency))), hf("Department", esc(rec.department))];
  if (table === "refundTasks") return [hf("State", taskChip(table, rec)), hf("AR request", refLink("requests", rec.requestId)), hf("Name of Payee", esc(rec.payee || "—")), hf("Amount ($)", `<span class="mono">${fmt(rec.amount)}</span>`), hf("Assigned to", esc(userById(rec.assignedTo)?.name || "Unassigned"))];
  if (table === "ar10Tasks") return [hf("State", taskChip(table, rec)), hf("AR request", refLink("requests", rec.requestId)), hf("Name of Beneficiary /Vendor", esc(rec.payee || "—")), hf("Amount (SGD)", `<span class="mono">${fmt(rec.amount)}</span>`), hf("On the form", onFormChip(rec)), hf("Assigned to", esc(userById(rec.assignedTo)?.name || "Unassigned"))];
  if (table === "colItems") return [hf("State", itemChip(rec)), hf("Collections case", refLink("requests", rec.requestId)), hf("Amount", `<span class="mono">${fmt(rec.amount || 0)}</span>`), hf("Amount due", `<span class="mono">${fmt(vaseDue(rec))}</span>`), hf("Assigned to", esc(userById(rec.assignedTo)?.name || "Unassigned"))];
  if (table === "invLines") return [hf("Amount due", `<span class="mono">${fmt(vaseDue(rec))}</span>`), hf("Invoice", refLink("invoices", rec.invoiceId)), hf("Item number", esc(rec.seq ?? "—")), hf("GST coding", esc(rec.gst ? (rec.gstCoding === "inline" ? "In the line's tag" : "Separate GST tag") : "No GST")), hf("Total amount", `<span class="mono">${fmt(rec.total || 0)}</span>`)];
  if (table === "lines") return [hf("Item number", esc(rec.seq ?? "—")), hf("AR request", rec.requestId ? refLink("requests", rec.requestId) : "—"), hf("Contract", rec.contractId ? refLink("contracts", rec.contractId) : "Set by Link Contract Reference"), hf("Total amount", `<span class="mono">${fmt(rec.total || 0)}</span>`)];
  if (table === "contacts") return [hf("Customer", refLink("customers", rec.customerId)), hf("Department", esc(rec.department)), hf("Email", esc(rec.email || "—"))];
  if (table === "documents") return [hf("Customer", refLink("customers", rec.customerId)), hf("Type", esc(DOC_LABEL[rec.docType])), hf("Received", esc(rec.received)), hf("From request", refLink("requests", rec.requestId))];
  return [];
}

/** Horizon record ribbon: collapsible row of widgets (metrics) under the header. */
function ribbon(table, rec, tab) {
  const w = (k, v, n, extra = "") => `<div class="rw"><span class="rw-k">${esc(k)}</span><span class="rw-v">${v}</span>${n ? `<span class="rw-n">${n}</span>` : ""}${extra}</div>`;
  const bar = (a, b, color = "var(--accent)") => { const p = b > 0 ? Math.max(0, Math.min(100, a / b * 100)) : 0; return `<div class="meter"><i style="width:${p}%;background:${color}"></i></div>`; };
  let ws = [];
  if (table === "requests" && isIx(rec)) {
    const k = rec.contractId ? ctrById(rec.contractId) : null, cur = activeGiroCase(k);
    ws = [w("GIRO", esc(giroLabel(rec)), esc(rec.carplate || rec.giroLocation || rec.giroPurposeOther || "")), w("Amount", rec.giroAmount ? esc(rec.giroAmount) : "—"),
      w("Contract", k ? esc(k.number) : `<span class="bad">Not linked</span>`, k ? (cur ? `GIRO active from ${esc(cur.number)}${cur.id === rec.id ? " (this case)" : ""}` : "GIRO not active") : `Reference given: ${esc(rec.giroReference || "—")}`)];
  } else if (table === "requests" && isAR2(rec)) {   // AR-ii: progress of the AR2 tasks; the reason rows' cases
    const ts = S.refundTasks.filter(x => x.requestId === rec.id), done = ts.filter(x => x.state.startsWith("closed")).length, rs = S.refundReasons.filter(x => x.requestId === rec.id);
    ws = [w("AR2 tasks closed", `${done} of ${ts.length}`, done === ts.length && ts.length ? "Every AR2 task closed" : ts.length ? "Work each AR2 task" : "No Excel rows processed", bar(done, ts.length, "var(--ok)")),
      w("Cases registered", String(rs.reduce((n, x) => n + (+x.casesCount || 0), 0)), `${rs.length} reason${rs.length === 1 ? "" : "s"}`),
      w("Excel total", `SGD ${fmt(ts.reduce((n, x) => n + (x.amount || 0), 0))}`, `${ts.length} row${ts.length === 1 ? "" : "s"}`)];
  } else if (table === "requests" && isAR10(rec)) {   // AR-x decision 2: Excel tasks checked against the form's payee rows
    const ts = S.ar10Tasks.filter(x => x.requestId === rec.id), done = ts.filter(x => x.state.startsWith("closed")).length, ok = ts.filter(onForm).length;
    ws = [w("AR10 tasks closed", `${done} of ${ts.length}`, done === ts.length && ts.length ? "Every AR10 task closed" : ts.length ? "Work each AR10 task" : "No Excel rows processed", bar(done, ts.length, "var(--ok)")),
      w("On the form", `${ok} of ${ts.length}`, ok === ts.length ? "Every Excel row matches a payee row" : `<span class="bad">${ts.length - ok} Excel row${ts.length - ok === 1 ? "" : "s"} not on the form</span>`, bar(ok, ts.length)),
      w("Form total", `SGD ${fmt(rec.amount)}`, `Excel total SGD ${fmt(ts.reduce((n, x) => n + (x.amount || 0), 0))}`)];
  } else if (table === "requests" && isWs(rec)) {   // D35: account, recon date, attachments of the account type, endorsement
    const ch = k => TABLES.requests.fields.find(f => f.key === k).choices.find(c => c[0] === rec[k])?.[1] || "—";
    const docs = TABLES.requests.fields.filter(f => f.wsUpload && fieldVisible("requests", f, rec)), got = docs.filter(f => rec[f.key]).length;
    const acct = S.reconAccounts.find(a => a.id === (isXvi(rec) ? rec.bankReconAccount : rec.reconAccount)), days = rec.state === "assigned" && rec.assignedOn ? Math.round((new Date(isoToday()) - new Date(rec.assignedOn)) / 864e5) : null;
    ws = [w(isXvi(rec) ? "Bank account" : "Account", esc(acct?.name || "—"), isXvi(rec) ? esc(acct?.number || "") : esc(ch("reconAcctType"))), isXvi(rec) ? w("Recon date", esc(rec.reconDate || "—")) : w("Recon period", rec.reconPeriod ? esc(`${rec.reconPeriod.slice(5, 7)}/${rec.reconPeriod.slice(0, 4)}`) : "—"),
      w("Assigned", days === null ? (rec.state === "new" ? (rec.assignedTo ? "—" : "Awaiting AWA") : "—") : `${days} day${days === 1 ? "" : "s"}`, days === null ? "" : days >= RECON_REMINDER_DAYS ? `<span class="bad">Reminder sent ${esc(rec.lastReminder || "")}</span>` : `Reminder after ${RECON_REMINDER_DAYS} days`),
      w("Attachments", `${got} of ${docs.length}`, docs.length ? "" : "Choose the account type", bar(got, docs.length, "var(--ok)")), w("Date of endorsement", rec.endorsementDate ? esc(rec.endorsementDate) : "Not endorsed")];
  } else if (table === "requests" && isImp(rec)) {   // D36: no lines, invoices or link
    const ch = k => TABLES.requests.fields.find(f => f.key === k).choices.find(c => c[0] === rec[k])?.[1] || "—";
    ws = isRecoup(rec) ? [w("Imprest account", esc(ch("impAccount"))), w("Recoupment period", esc(rec.recoupFrom && rec.recoupTo ? `${rec.recoupFrom} to ${rec.recoupTo}` : "—")),
      w("Expedited", rec.ar10Expedited === "yes" ? `<span class="bad">Yes</span>` : "No", rec.ar10Expedited === "yes" ? (rec.docSupervisor ? "Supervisor approval attached" : `<span class="bad">No supervisor approval</span>`) : "")]
      : [w("Imprest account", esc(ch("impAccount"))), w("Month / year", esc(rec.reconMonth ? `${rec.reconMonth.slice(5, 7)}/${rec.reconMonth.slice(0, 4)}` : "—")),
        w("Documents", `${[rec.impCashbook, rec.impBankRecon, rec.impBankStmt].filter(Boolean).length} PDF`, rec.impBankRecon ? "Cashbook, bank recon, bank statement" : "Cashbook, bank statement")];
  } else if (table === "requests" && isCol(rec)) {
    const matched = acceptedAll().filter(a => a.requestId === rec.id).reduce((s, a) => s + a.amount, 0);
    ws = [w("Collection type", esc(rec.colType || "—")), w("Total Amount", `SGD ${fmt(rec.amount)}`), w("BSU deposits matched", `SGD ${fmt(matched)}`, rec.amount ? `${fmt(Math.max(0, rec.amount - matched))} still to match` : "", bar(matched, rec.amount, "var(--ok)"))];
  } else if (table === "requests") {
    const ls = reqLines(rec), inv = S.invoices.filter(i => i.requestId === rec.id && i.state !== "cancelled");
    const checks = [!!rec.linkCustomer, !!rec.linkContract], ok = checks.filter(Boolean).length;   // D31 Link section
    ws = [w("Request value", `SGD ${fmt(rec.amount)}`, esc(linesLabel(rec))), w("Billing lines", String(ls.length), ls.length ? `Total SGD ${fmt(linesTotal(ls))} with GST` : "No billing line items on the form"),
      w("Invoices", String(inv.length), `${inv.filter(i => i.state === "issued").length} issued · ${inv.filter(i => i.state === "draft").length} draft`),
      w("Customer setup", `${ok} of ${checks.length}`, ok === checks.length ? "Customer and contract linked" : "Set the Link section on Details", bar(ok, checks.length))];
  } else if (table === "invoices") { const m = invMoney(rec);
    ws = [w("Amount", `SGD ${fmt(rec.amount)}`), w("Amount due", `SGD ${fmt(m.open)}`, m.applied ? `SGD ${fmt(m.applied)} matched from BSU deposits` : "", bar(m.applied, rec.amount, "var(--ok)")),
      w("Due", esc(rec.due || "—"), rec.state === "issued" && m.open > 0 ? `<span class="${m.late ? "bad" : ""}">${esc(daysLabel(rec.due))}</span>` : "")];
  } else if (table === "deposits") { const m = depositMoney(rec);
    const c = codingOf(rec);   // BSU decision 38
    ws = [w("Amount", `SGD ${fmt(rec.amount)}`), w("Matched", `SGD ${fmt(m.matched)}`, m.direct ? `SGD ${fmt(m.direct)} by GL coding only` : "", bar(m.matched, rec.amount, "var(--ok)")), w("Unmatched", `<span class="${m.unapplied ? "bad" : ""}">SGD ${fmt(m.unapplied)}</span>`),
      w("Coded", `SGD ${fmt(c.coded)}`, c.state, bar(c.coded, rec.amount, "var(--ok)"))];
  } else if (table === "customers") { const r = rollup(issuedOf(rec.id));
    ws = [w("Open AR", `SGD ${fmt(r.open)}`), w("Overdue", `<span class="${r.overdue ? "bad" : ""}">SGD ${fmt(r.overdue)}</span>`), w("Contracts", String(S.contracts.filter(k => k.customerId === rec.id && !isShell(k)).length), `${S.contracts.filter(k => k.customerId === rec.id && isShell(k)).length} no-contract shell(s)`),
      w("Open AR requests", String(S.requests.filter(r => r.customerId === rec.id && REQ_OPEN.includes(r.state)).length))];
  } else if (table === "contracts") { const r = rollup(S.invoices.filter(i => i.contractId === rec.id && i.state === "issued"));
    ws = [...(isShell(rec) ? [] : [w("Billed of contract value", `SGD ${fmt(r.billed)}`, `of SGD ${fmt(rec.value || 0)}`, bar(r.billed, rec.value || 0))]), w("Collected of billed", `SGD ${fmt(r.collected)}`, "", bar(r.collected, r.billed, "var(--ok)")),
      w("Billing lines", String(S.lines.filter(l => l.contractId === rec.id).length)), (() => { const c = activeGiroCase(rec); return w("GIRO", c ? `<span class="ok-t">Active</span>` : "Not active", c ? `${esc(c.number)} · ${esc(giroLabel(c))}${c.giroAmount ? ` · ${esc(c.giroAmount)}` : ""}` : "No AR-ix case linked as active"); })()];
  } else if (table === "schedules") { const per = periodDates(rec.frequency, rec.firstDate, rec.lastDate), inv = S.invoices.filter(i => i.scheduleId === rec.id && i.state !== "cancelled").length, due = periodsDue(rec).length;
    ws = [w("Amount per period", `SGD ${fmt(rec.amount)}`), w("Next billing", esc(nextBilling(rec) || "Ended")), w("Periods due", due ? `<span class="chip c-warn">${due} due</span>` : `<span class="chip c-ok">Up to date</span>`),
      w("Invoiced", `${inv} of ${per.length}`, "", bar(inv, per.length, "var(--ok)"))];
  }
  if (!ws.length) return "";
  const open = !tab.ribbonClosed;
  return `<section class="ribbon${open ? "" : " closed"}"${sn("WS-12")}>
    <button type="button" class="iconbtn rb-tog" data-ribbon aria-expanded="${open}" aria-label="${open ? "Collapse" : "Expand"} ribbon">${icon("chev", 16)}</button>
    ${open ? `<div class="rb-row">${ws.join("")}</div>` : `<span class="muted small">Ribbon: ${ws.length} widgets</span>`}
  </section>`;
}

function actionsFor(table, rec, isNew, canEdit) {
  const a = [];
  if (isNew) return [action(table, "Save", "save", { primary: true, id: "insert" })];
  if (table === "requests") {
    if (REQ_OPEN.includes(rec.state)) {
      // AR-00 2026-11-16: case actions are Assign to me and Save only; state changes go through the State dropdown.
      // Link to customer retired 2026-11-17 (D31: Link section on Details). Link contract, Complete, Request info and Reject are retired.
      if (!mine(rec)) a.push(action(table, "Assign to me", "assign"));
    }

  }
  if (table === "invoices") {
    if (rec.state === "draft") a.push(action(table, "Issue invoice", "issue", { primary: true }));
    if (rec.state !== "cancelled") a.push(action(table, "Cancel invoice", "cancel", { danger: true, ovf: true }));
  }
  // BSU decision 21: matching happens on the record tabs (Suggested matches, Allocations › New allocation); Remove match clears them
  // BSU decision 35: Remove match (all allocations of the line) asks to confirm first
  if (table === "deposits" && depositMoney(rec).applied > 0) a.push(btn(S.ui.rmAlloc === `all|${rec.id}`
    ? `<button type="button" class="btn bad" data-rmok="all|${rec.id}"${sn("UA-DEP-remove")}>Confirm: remove all matches</button><button type="button" class="btn" data-rmkeep="1">Keep</button>`
    : `<button type="button" class="btn" data-rmalloc="all|${rec.id}"${sn("UA-DEP-remove")}>Remove match</button>`));
  if (table === "allocations" && rec.status === "accepted") a.push(btn(amendBtn(rec, `allocations:${rec.id}`)));   // BSU decision 43
  if (table === "uploads") a.push(btn(`<button type="button" class="btn" data-new="uploads"${sn("UA-BSU-new")}>Upload another</button>`));
  if (table === "bankAccounts") a.push(btn(`<button type="button" class="btn" data-bsu-acct="${rec.id}"${sn("UA-BNK-upload")}>Upload statement</button>`));
  if (table === "bankAccounts") a.push(btn(`<button type="button" class="btn" data-new="paymentModes" data-prefill-account="${rec.id}"${sn("UA-BNK-newmode")}>New payment mode</button>`, true));   // BSU decision 18
  // CCI decision 8: Create invoice / Set up billing schedule retired on billing lines
  if (table === "contracts") a.push(btn(`<button type="button" class="btn" data-new="schedules" data-prefill-contract="${rec.id}"${sn("UA-CON-newschedule")}>New billing schedule</button>`));   // CCI decision 8
  if (table === "customers") { a.push(btn(`<button type="button" class="btn" data-new="contracts" data-prefill-customer="${rec.id}"${sn("UA-CUS-newcontract")}>New contract</button>`));
    a.push(btn(`<button type="button" class="btn" data-new="contacts" data-prefill-customer="${rec.id}"${sn("UA-CUS-newcontact")}>Add billing contact</button>`, true)); }
  if (canEdit) a.splice(Math.min(a.filter(x => !x.ovf).length, a.length), 0, action(table, "Save", "save"));
  // CCI decision 23: Generate invoice beside Save on every AR-i case (any state); each click drafts one invoice once the case is linked
  if (table === "requests" && isARi(rec)) a.push(action(table, "Generate invoice", "geninv"));
  return a;
}

/** Horizon record header UI action bar: visible buttons, the rest in an overflow menu. */
function actionBar(items) {
  const vis = items.filter(x => !x.ovf), more = items.filter(x => x.ovf);
  return `<div class="rh-actions"${sn("WS-11")}>${vis.map(x => x.html).join("")}
    ${more.length ? `<details class="ovf"><summary class="btn" aria-label="More actions">${icon("dots", 16)}<span class="sr">More actions</span></summary><div class="ovf-menu" role="menu">${more.map(x => x.html).join("")}</div></details>` : ""}</div>`;
}

/** CCI decision 23: billing line columns (the AR-i form's PT-43 table), shown the same on the case, the contract and the invoice. */
const LINE_COLS = [["Item number", l => refLink("lines", l.id, String(l.seq ?? l.number))], ["Amount (w/o GST)", l => fmt(l.amount), "num"], ["GST", l => esc(gstText(l))],
  ["GST amount", l => fmt(l.gst || 0), "num"], ["Total amount", l => fmt(l.total || 0), "num"], ["Late payment interest (%)", l => l.lpiRate ? `${esc(l.lpiRate)}%` : "—"],
  ["Account code", l => esc(acCode(l.accountCode) || "—")], ["Cost center", l => esc(ccCode(l.costCenter) || "—")]];   // master data since 2026-12-20 (owner)
/** CCI decision 26: invoice line columns (the invoice's own lines and their coding). */
const INV_LINE_COLS = [["Item number", l => refLink("invLines", l.id, String(l.seq))], ["Description", l => esc(l.desc || "—"), "wrap"], ["Amount (w/o GST)", l => fmt(l.amount), "num"],
  ["Account code", l => esc(acCode(l.accountCode) || "—")], ["Cost centre", l => esc(ccCode(l.costCentre) || "—")], ["GST amount", l => fmt(l.gst || 0), "num"],
  ["GST coding", l => l.gst ? esc(l.gstCoding === "inline" ? "In the line's tag" : `Separate: ${acCode(l.gstAccountCode) || "—"} / ${ccCode(l.gstCostCentre) || "—"}`) : "—"], ["Total amount", l => fmt(l.total || 0), "num"],
  ["Amount due", l => fmt(vaseDue(l)), "num"]];   // BSU decision 39: each line is filled by its allocations
const bySeq = (a, b) => (a.seq || 0) - (b.seq || 0);


/** Attachment names on a case (portal attachments and the AR-i document variables). */
const attNames = rec => [["docContract", "Signed contract / PO"], ["docAcra", "ACRA"], ["docBillingForm", "Billing form"]].filter(([k]) => rec[k]).map(([k, l]) => `${rec[k]} (${l})`).concat(rec.attachments || []);
/** AR-ix form view section 5. Attachments: read-only list of the case's attachments (sc_attachment). */
const attList = rec => { const a = attNames(rec); return a.length ? `<ul class="attlist">${a.map(x => `<li>${icon("clip", 14)} ${esc(x)}</li>`).join("")}</ul>` : `<p class="muted small">No attachments.</p>`; };
function attachments(rec) {
  const docs = [["docContract", "Signed contract / PO"], ["docAcra", "ACRA"], ["docBillingForm", "Billing form"]].filter(([k]) => rec[k]).map(([k, l]) => `${rec[k]} (${l})`).concat(rec.attachments || []);
  return `<section class="att"${sn("REQ-ATT")}><header><h2>Attachments</h2></header>${docs.length ? `<ul>${docs.map(a => `<li>${icon("clip", 15)} ${esc(a)}</li>`).join("")}</ul>` : `<p class="empty small">No attachments.</p>`}</section>`;
}

function activity(rec) {
  const c = W().composer[rec.id] || { kind: "work_note", text: "" };
  const open = REQ_OPEN.includes(rec.state);
  const items = rec.activity.slice().reverse();
  const kindLabel = { comment: "Additional comment · visible to requester", work_note: "Work note · AR team only", system: "System" };
  return `<section class="stream"${sn("REQ-ACT")}>
      <header><h2>Activity</h2></header>
      ${open ? `<div class="composer">
        <div class="seg" role="group" aria-label="Entry type"><button type="button" data-ckind="work_note" aria-pressed="${c.kind === "work_note"}">Work note</button><button type="button" data-ckind="comment" aria-pressed="${c.kind === "comment"}">Additional comment</button></div>
        <textarea id="composer-${rec.id}" data-composer="${rec.id}" rows="3" placeholder="${c.kind === "comment" ? "Visible to the requester on the portal" : "Internal note for the AR team"}">${esc(c.text)}</textarea>
        <div class="row"><span class="hint">${c.kind === "comment" ? "The requester sees this on the portal." : "Only the AR team sees work notes."}</span><button type="button" class="btn small primary" data-ui="post"${sn("UA-REQ-post")}>Post</button></div>
      </div>` : ""}
      <ol class="feed">${items.map(e => { const u = userById(e.by);
        return `<li class="fe k-${e.kind}"><span class="avatar sm" aria-hidden="true">${esc(initials(u?.name))}</span><div><div class="fe-h"><b>${esc(u?.name || "System")}</b><span class="muted">${esc(e.at.slice(0, 16).replace("T", " "))}</span></div><div class="fe-k">${kindLabel[e.kind]}</div><p>${esc(e.text)}</p></div></li>`; }).join("")}</ol>
    </section>`;
}

/** GIRO history: the AR-ix cases filed on a contract (D21). */
const giroHistory = (k, id, keep = KEEP_COLS) => giroCases(k).length || keep ? sec(id, "GIRO history", giroCases(k).length, `<section class="rel"${sn(id)}><header><h3>GIRO history <span class="count">${giroCases(k).length}</span></h3><span class="muted small">AR-ix cases on ${esc(k.number)}; at most one GIRO active at a time</span></header>
  <div class="tablewrap"><table><thead><tr><th>AR-ix case</th><th>Type of request</th><th>Purpose of GIRO/DDA request</th><th>Amount</th><th>Requested by</th><th>Updated</th><th>GIRO</th></tr></thead><tbody>
  ${giroCases(k).map(r => `<tr><td>${refLink("requests", r.id, r.number)}</td><td>${esc(r.giroType === "remove" ? "Remove" : "Add")}</td><td>${esc(GIRO_PURPOSE[r.giroPurpose] || "")}<span class="desc">${esc(r.carplate || r.giroLocation || r.giroPurposeOther || "")}</span></td><td>${esc(r.giroAmount || "—")}</td><td>${esc(userById(r.requestedBy)?.name || "")}</td><td>${esc(r.updated || r.opened)}</td><td>${giroCaseChip(r)}</td></tr>`).join("")}
  ${giroCases(k).length ? "" : `<tr><td colspan="7" class="empty small">No AR-ix cases on this contract yet.</td></tr>`}
  </tbody></table></div></section>`)   // CCI decision 19: columns shown when empty (customers, contracts)
  : sec(id, "GIRO history", 0, `<section class="rel"${sn(id)}><header><h3>GIRO history <span class="count">0</span></h3></header><p class="empty small">No AR-ix cases on this contract yet.</p></section>`);
/** "New" button in a related tab header (#10): opens a new record prefilled with its parent. */
const newBtn = (table, label, p, id = `UA-${CODE[table]}-newrel`) => `<button type="button" class="btn small" data-new="${table}"${p.contract ? ` data-prefill-contract-ref="${p.contract}"` : ""}${p.customer ? ` data-prefill-customer="${p.customer}"` : ""}${p.request ? ` data-prefill-request="${p.request}"` : ""}${sn(id)}>${esc(label)}</button>`;
/** Invoice document (CCI decision 13): what the PDF generated on Issue would show. Draft template, wording to confirm. */
export function invoiceDoc(i) {
  const c = recById("customers", i.customerId), k = recById("contracts", i.contractId), its = invLinesOf(i);   // CCI decision 26: the invoice prints its own lines
  const pay = S.bankAccounts.find(a => a.accountType === "revenue" && a.active !== false), billTo = k?.billToName ? [k.billToName, k.billToAddress, k.billToEmail] : [c?.pocName, c?.address, c?.pocEmail];
  return `<div class="invdoc-wrap"><div class="row end"><button type="button" class="btn" data-printinv="${i.id}"${sn("UA-INV-pdf")}>${icon("doc", 15)} Print or save as PDF</button></div>
  <article class="invdoc" id="invdoc-${i.id}"${sn("INV-PDF")}>
    ${i.state !== "issued" ? `<div class="invdoc-mark" aria-hidden="true">${i.state === "cancelled" ? "CANCELLED" : "DRAFT"}</div>` : ""}
    <header class="invdoc-head"><div><b class="invdoc-co">Corpex Group Pte Ltd</b><span>Accounts Receivable · ar@corp.example</span></div>
      <div class="invdoc-title"><h2>Tax invoice</h2><dl><dt>Invoice no.</dt><dd class="mono">${esc(i.number)}</dd><dt>Invoice date</dt><dd>${esc(i.date || "—")}</dd><dt>Due date</dt><dd>${esc(i.due || "—")}</dd></dl></div></header>
    <section class="invdoc-to"><div><h3>Bill to</h3><p><b>${esc(c?.name || i.customer || "—")}</b>${c?.uen ? `<br>UEN ${esc(c.uen)}` : ""}${billTo.filter(Boolean).map(x => `<br>${esc(x)}`).join("")}</p></div>
      <div><h3>Reference</h3><p>${k ? `Contract ${esc(k.number)}${k.ctrId ? ` (${esc(k.ctrId)})` : ""}` : "—"}${k?.poNumber ? `<br>PO ${esc(k.poNumber)}` : ""}${i.requestId ? `<br>AR request ${esc(recById("requests", i.requestId)?.number || "")}` : ""}</p></div></section>
    ${its.length ? `<p class="invdoc-desc"><b>${esc(i.desc || "—")}</b></p>
    <table class="invdoc-lines"><thead><tr><th>Item number</th><th class="num">Amount (w/o GST)</th><th class="num">GST amount</th><th class="num">Total amount</th></tr></thead>
      <tbody>${its.map(x => `<tr><td>${esc(x.seq)}</td><td class="num">${fmt(x.amount)}</td><td class="num">${fmt(x.gst || 0)}</td><td class="num">${fmt(x.total || 0)}</td></tr>`).join("")}</tbody>
      <tfoot><tr><th colspan="3">Total</th><td class="num"><b>SGD ${fmt(i.amount)}</b></td></tr></tfoot></table>`
    : `<table class="invdoc-lines"><thead><tr><th>Description</th><th class="num">Amount (SGD)</th></tr></thead>
      <tbody><tr><td>${esc(i.desc || "—")}</td><td class="num">${fmt(i.amount)}</td></tr></tbody>
      <tfoot><tr><th>Total</th><td class="num"><b>SGD ${fmt(i.amount)}</b></td></tr></tfoot></table>`}
    <footer class="invdoc-foot"><p>Please pay by the due date${pay ? ` to ${esc(BANKS[pay.bank].name)} account ${esc(pay.number)}` : ""}, quoting the invoice number.</p></footer>
  </article></div>`;
}
// CCI decision 19: customer and contract tabs keep their column headers when empty
let KEEP_COLS = false;
const rt = (title, table, rows, cols, opts) => ({ key: opts.id, label: title, n: rows.length, html: relatedTable(title, table, rows, cols, { keepCols: KEEP_COLS, ...opts }) });
const sec = (key, label, n, html) => ({ key, label, n, html });

// ---------- BSU decision 21: matching on standard record tabs (no Cash application page; manual only, D5) ----------
const dueTxt = i => { if (i.kind === "case") return `Opened ${esc(i.date || "—")}`;
  const d = new Date(i.due); if (isNaN(d)) return esc(i.due || "—"); const n = Math.round((today - d) / DAY);
  return n > 0 ? `<span class="bad">${n} day${n > 1 ? "s" : ""} overdue</span>` : n === 0 ? "Due today" : `Due in ${-n} day${n < -1 ? "s" : ""}`; };
const whyChips = (sg, t) => [sg.ref ? `<span class="chip c-accent">Cited in reference</span>` : "",
  sg.acct ? `<span class="chip c-accent">Account receives ${esc(t.form)}</span>` : "",
  sg.exact ? `<span class="chip c-ok">Amount matches</span>` : sg.near ? `<span class="chip c-warn">Within 3% (${sg.diff < 0 ? "short" : "over"} ${fmt(Math.abs(sg.diff))})</span>` : "",
  sg.ns >= .5 ? `<span class="chip c-neutral">Name ${Math.round(sg.ns * 100)}% similar</span>` : ""].join(" ") || `<span class="muted">—</span>`;
/** BSU decision 22: the record's fixed amount, the sum of its allocation values, and the delta (refund or offset). */
const allocDelta = (amount, rows) => { const v = rows.reduce((t, x) => t + x.a.amount, 0);
  return `<p class="small muted"${sn("ALC-DELTA")}>Amount <b>SGD ${fmt(amount)}</b> · Allocation value <b>SGD ${fmt(v)}</b> · Delta <b>SGD ${fmt(amount - v)}</b></p>`; };
/** BSU decision 29: Suggested matches is a future enhancement; the tab shows a badge and a banner but stays usable for the demo. */
const FUTURE_NOTE = `<div class="future-note"${sn("WS-FUT")}><span class="chip c-warn">Future</span> <span><b>Future enhancement:</b> not in the first release. Shown here for discussion. To match now, use Allocations › New allocation.</span></div>`;
const future = t => Object.assign(t, { future: true });
const futureBadge = x => x.future ? ` <span class="chip c-warn tab-future">Future</span>` : "";
const matchBtn = (pid, tid, from) => `<button type="button" class="btn small" data-sugmatch="${pid}:${tid}" data-alloc-from="${from}"${sn("UA-SUG-match")}>Match</button>`;   // BSU decision 22: opens New allocation to confirm
const newAllocBtn = (from, id) => `<button type="button" class="btn small" data-new="allocations" data-alloc-from="${from}"${sn(id)}>New allocation</button>`;   // BSU decision 36: was New
const tgtLink = i => i.kind === "case" ? `${refLink("requests", i.id, i.number)} <span class="chip c-neutral">Collection case · ${esc(i.form)}</span>` : refLink("invoices", i.id, i.number);
/** Deposit: ranked open invoices and Collections cases, each with a Match button (applies the default amount). */
function depositSuggestions(rec) {
  const m = matchOf(rec.id), rows = depositMoney(rec).unapplied > 0 ? candidateList(rec, m).slice(0, 10) : [];
  return future(rt("Suggested matches", "invoices", rows, [["Invoice or case", x => tgtLink(x.i)], ["Customer", x => esc(x.i.customer || "—")], ["Due", x => dueTxt(x.i)],
    ["Open", x => fmt(x.st.open), "num"], ["Why suggested", x => whyChips(x.sg, x.i)], ["", x => matchBtn(rec.id, x.i.id, `deposits:${rec.id}`)]],
    { id: "RL-DEP-SUG", intro: FUTURE_NOTE, empty: depositMoney(rec).unapplied > 0 ? "No open invoices or Collections cases. Use Allocations › New allocation." : "This deposit is fully matched." }));
}
/** Invoice or Collections case: ranked BSU deposits with money left, each with a Match button. */
function targetSuggestions(rec, id) {
  const t = targetById(rec.id), rows = depositCandidates(rec.id).slice(0, 10);
  return future(rt("Suggested BSU deposits", "deposits", rows, [["BSU deposit", x => refLink("deposits", x.p.id, x.p.number)], ["Date", x => esc(x.p.date)], ["Payer", x => esc(x.p.payer)],
    ["Reference", x => `<span class="mono small">${esc(x.p.reference || "—")}</span>`, "wrap"], ["Left to match", x => fmt(x.left), "num"], ["Why suggested", x => whyChips(x.sg, t)], ["", x => matchBtn(x.p.id, rec.id, `${t?.kind === "case" ? "requests" : "invoices"}:${rec.id}`)]],
    { id, intro: FUTURE_NOTE, empty: t && (t.kind === "case" || t.state === "issued") ? "No BSU deposits with money left to match." : "Only issued invoices can be matched." }));
}

/** Record tabs after Details: related items and one tab per related list (Horizon record page). */
function related(table, rec) {
  KEEP_COLS = table === "customers" || table === "contracts";
  // D29: a Collections case lists the BSU deposits matched to it; #9: its AR3 / AR4 rows
  if (table === "requests" && COLLECTION_FORMS.includes(rec.form)) {
    // AR-iii decision 27: the case's rows are collection items; BSU decision 39: bank lines fill the items
    const its = S.colItems.filter(x => x.requestId === rec.id).sort((a, b) => a.seq - b.seq);
    const itemTab = its.length || rec.colCategory !== "cash_bail" ? [rt("Collection items", "colItems", its, [["Number", x => refLink("colItems", x.id, x.number)], ["Row", x => String(x.seq), "num"],
      ["Item", x => esc(x.collectionType || x.desc || x.caseNumber || "—"), "wrap"], ["Account Code", x => x.accountCode === "other" ? `Others: ${esc(x.accountCodeOther || "—")}` : esc(acCode(x.accountCode) || "—")], ["Cost Centre", x => esc(ccCode(x.costCentre) || "—")],
      ["GST", x => esc(gstText(x))], ["GST amount", x => fmt(x.gst || 0), "num"], ["Amount", x => fmt(x.amount), "num"], ["Amount due", x => fmt(vaseDue(x)), "num"], ["State", x => itemChip(x)]], { id: "RL-REQ-CLI" })] : [];
    const rows = allocRows(a => a.requestId === rec.id);
    return [...itemTab, rt("BSU deposits matched", "allocations", rows, [ALC_NO, ["BSU deposit", x => refLink("deposits", x.pid, recById("deposits", x.pid)?.number)], ["Payer", x => esc(recById("deposits", x.pid)?.payer || "")], ["Collection item", x => vaseLink(x.a)], ["Allocation value", x => fmt(x.a.amount), "num"], ["Note", x => esc(x.m.reason || ""), "wrap"], ["", x => alcCell(x.pid, x.a, `requests:${rec.id}`)]], { id: "RL-REQ-ALC", intro: allocDelta(rec.amount || 0, rows), actions: REQ_OPEN.includes(rec.state) && invoiceState(targetById(rec.id)).open > 0 ? newAllocBtn(`requests:${rec.id}`, "UA-REQ-newalloc") : "" }), targetSuggestions(rec, "RL-REQ-SUG")];
  }
  // BSU decision 39: an invoice line or a collection item lists the allocations that fill it
  if (table === "invLines" || table === "colItems") {
    const k = table === "invLines" ? "invLineId" : "colItemId", rows = allocRows(a => a[k] === rec.id), total = table === "invLines" ? rec.total || 0 : rec.amount || 0;
    const parent = table === "invLines" ? recById("invoices", rec.invoiceId) : null, can = table === "invLines" ? parent?.state === "issued" && vaseDue(rec) > 0 : vaseDue(rec) > 0;
    return [rt("Allocations", "allocations", rows, [ALC_NO, ["BSU deposit", x => refLink("deposits", x.pid, recById("deposits", x.pid)?.number)], ["Payer", x => esc(recById("deposits", x.pid)?.payer || "")], ["Allocation value", x => fmt(x.a.amount), "num"], ["", x => alcCell(x.pid, x.a, `${table}:${rec.id}`)]],
      { id: table === "invLines" ? "RL-IVL-ALC" : "RL-CLI-ALC", intro: allocDelta(total, rows), actions: can ? newAllocBtn(`${table}:${rec.id}`, table === "invLines" ? "UA-IVL-newalloc" : "UA-CLI-newalloc") : "" })];
  }
  if (table === "requests" && isImp(rec)) return [];   // D36: no billing lines, invoices or tasks
  if (table === "requests" && isWs(rec)) return [];   // D35: workspace-created forms have no related lists
  if (table === "requests" && isAR2(rec)) {   // AR-ii decisions 6, 7: reason rows (summary) and AR2 tasks (from the Excel)
    const rs = S.refundReasons.filter(x => x.requestId === rec.id).sort((a, b) => a.seq - b.seq), ts = S.refundTasks.filter(x => x.requestId === rec.id).sort((a, b) => a.seq - b.seq);
    return [rt("AR2 tasks", "refundTasks", ts, [["Number", x => refLink("refundTasks", x.id, x.number)], ["S/N", x => String(x.seq), "num"], ["Collection reference No. (e.g. Reciept No.)", x => esc(x.collectionRef || "—")],
      ["Refund Reason", x => esc(x.reason || "—"), "wrap"], ["Amount ($)", x => fmt(x.amount), "num"], ["GST amount", x => fmt(x.gst || 0), "num"], ["Total amount", x => fmt(x.total ?? x.amount), "num"], ["Case Reference No. (if applicable)", x => esc(x.caseRef || "—")], ["Name of Payee", x => esc(x.payee || "—")],
      ["If amount for refund is not in SGD (if applicable)", x => esc(x.nonSgd || "—")], ["State", x => taskChip("refundTasks", x)], ["Assigned to", x => esc(userById(x.assignedTo)?.name || "—")]], { id: "RL-REQ-RFT", empty: "No Excel rows were processed for this case." }),
      rt("Reason for Refund", "refundReasons", rs, [["Row", x => String(x.seq), "num"], ["Reason for Refund", x => esc(choiceLabel("refundReasons", "reason", x.reason))], ["No. of cases registered", x => esc(x.casesCount), "num"]], { id: "RL-REQ-RFR" })];
  }
  if (table === "requests" && isAR10(rec)) {   // AR-x decisions 2, 3: AR10 tasks (from the Excel) and the form's payee rows
    const ps = S.ar10Payees.filter(x => x.requestId === rec.id).sort((a, b) => a.seq - b.seq), ts = S.ar10Tasks.filter(x => x.requestId === rec.id).sort((a, b) => a.seq - b.seq);
    return [rt("AR10 tasks", "ar10Tasks", ts, [["Number", x => refLink("ar10Tasks", x.id, x.number)], ["S/N", x => String(x.seq), "num"], ["Name of Beneficiary /Vendor", x => esc(x.payee || "—")], ["Amount (SGD)", x => fmt(x.amount), "num"],
      ["On the form", x => onFormChip(x)], ["State", x => taskChip("ar10Tasks", x)], ["Assigned to", x => esc(userById(x.assignedTo)?.name || "—")]], { id: "RL-REQ-PYT", empty: "No Excel rows were processed for this case." }),
      rt("Payee and amount", "ar10Payees", ps, [["Row", x => String(x.seq), "num"], ["Name of Beneficiary /Vendor", x => esc(x.payee)], ["Amount (SGD)", x => fmt(x.amount), "num"], ["GST", x => esc(gstText(x))], ["GST amount", x => fmt(x.gst || 0), "num"], ["Total amount", x => fmt(x.total ?? x.amount), "num"],
        ["In the Excel", x => inExcel(x) ? `<span class="chip c-ok">Yes</span>` : `<span class="chip c-warn">No</span>`, "", "=PYR.in_excel"]], { id: "RL-REQ-PYR" })];
  }
  if (table === "requests" && isIx(rec)) {
    return rec.contractId ? [giroHistory(ctrById(rec.contractId), "REQ-GIROHIST")] : [];
  }
  if (table === "requests") {
    const r = rec, ok = REQ_OPEN.includes(r.state) && r.customerId && !r.newCustomer && !!r.contractId;
    // CCI decision 23: the case's billing lines are its PT-43 rows (same table and columns as on the contract)
    // CCI decision 24: Add inside the tab (same records as the contract's tab); a line added before Link gets the contract when Link Contract Reference is set
    return [rt("Billing lines", "lines", reqLines(r).sort(bySeq), LINE_COLS, { id: "RL-REQ-RQL", actions: newBtn("lines", "Add", { request: r.id }, "UA-REQ-addline") }),
    // CCI decision 8: recurring AR-i cases show the contract's billing schedules, read-only (edited on the contract)
    ...(caseRecurring(r) ? [rt("Billing schedule", "schedules", r.contractId ? S.schedules.filter(x => x.contractId === r.contractId) : [], [
      ["Number", x => refLink("schedules", x.id, x.number)], ["What is billed", x => esc(x.desc), "wrap"], ["Frequency", x => esc(freqLabel(x.frequency))], ["Amount per period", x => fmt(x.amount), "num"],
      ["First billing date", x => esc(x.firstDate)], ["Last billing date", x => esc(x.lastDate)], ["Next billing", x => esc(nextBilling(x) || "Ended")], ["From AR request", x => x.requestId ? refLink("requests", x.requestId) : "—"]], { id: "RL-REQ-SCH", actions: newBtn("schedules", "Add", { request: r.id }, "UA-REQ-addschedule") })] : []),
    // CCI 2026-11-16: invoices linked to this AR-i case, including drafts made by the daily invoice check
    rt("Invoices", "invoices", S.invoices.filter(i => i.requestId === r.id).sort(LISTS.invoices.sort), [["Number", i => refLink("invoices", i.id, i.number)], ["Description", i => esc(i.desc), "wrap"],
      ["Invoice date", i => esc(i.date)], ["Amount", i => fmt(i.amount), "num"], ["State", i => invChip(i)], ["Schedule", i => i.scheduleId ? refLink("schedules", i.scheduleId) : "—"]], { id: "RL-REQ-INV" })];
  }
  if (table === "schedules") {
    const per = schedulePeriods(rec);
    return [sec("SCH-PER", "Billing periods", per.filter(p => !p.more).length, `<section class="rel"${sn("SCH-PER")}><header><h3>Billing periods <span class="count">${per.filter(p => !p.more).length}</span></h3><span class="muted small">The daily invoice check creates each period's draft invoice 5 working days before its date; AR issues it</span></header>
      <div class="tablewrap"><table><thead><tr><th>Period</th><th>Status</th><th>Invoice</th><th class="num">Amount</th></tr></thead><tbody>
      ${per.map(p => p.more ? `<tr><td colspan="4" class="muted small">${p.remaining} more ${esc(freqLabel(rec.frequency).toLowerCase())} period${p.remaining === 1 ? "" : "s"} until ${esc(rec.lastDate)}.</td></tr>`
        : `<tr><td>${esc(p.date)}</td><td><span class="chip ${p.status === "Invoiced" ? "c-ok" : p.status === "Due" ? "c-warn" : "c-neutral"}">${p.status}</span></td><td>${p.inv ? `${refLink("invoices", p.inv.id, p.inv.number)} ${invChip(p.inv)}` : "—"}</td><td class="num">${fmt(p.inv ? p.inv.amount : (() => { const ds = periodDates(rec.frequency, rec.firstDate, rec.lastDate); return gstOfCase(rec, periodAmounts(rec, ds)[ds.indexOf(p.date)] ?? rec.amount).total; })())}</td>
          </tr>`).join("")}
      </tbody></table></div></section>`),
      rt("Invoices", "invoices", S.invoices.filter(i => i.scheduleId === rec.id).sort(LISTS.invoices.sort), [["Number", i => refLink("invoices", i.id, i.number)], ["Description", i => esc(i.desc), "wrap"], ["Amount", i => fmt(i.amount), "num"], ["Status", i => invChip(i)]], { id: "RL-SCH-INV" })];
  }
  if (table === "customers") {
    const ks = S.contracts.filter(k => k.customerId === rec.id), is = S.invoices.filter(i => i.customerId === rec.id), rs = S.requests.filter(r => r.customerId === rec.id);
    const extra = [rt("Billing contacts", "contacts", S.contacts.filter(c => c.customerId === rec.id).sort(LISTS.contacts.sort), [["Requestor", x => esc(userById(x.requestor)?.name || "—")], ["Department", c => esc(c.department)], ["Bill-to person", c => refLink("contacts", c.id, c.name)], ["Email", c => esc(c.email)], ["Billing address", c => esc(c.address || "—"), "wrap"]], { id: "RL-CUS-BCT", actions: newBtn("contacts", "Add billing contact", { customer: rec.id }) }),
      rt("Customer documents", "documents", S.documents.filter(d => d.customerId === rec.id).sort(LISTS.documents.sort), [["Type", d => esc(DOC_LABEL[d.docType])], ["File", d => refLink("documents", d.id, d.fileName), "wrap"], ["Requestor", x => esc(userById(x.requestor)?.name || "—")], ["Department", d => esc(d.department || "—")], ["For", d => esc(d.contractId ? ctrNo(d.contractId) : "—")], ["Received", d => esc(d.received)]], { id: "RL-CUS-DOC" })];
    // CCI 2026-11-16: Billing hierarchy removed (issue #6, revisit later); billing schedules sit under contracts only
    return [
      rt("AR requests", "requests", rs.sort(LISTS.requests.sort), [["Number", r => refLink("requests", r.id, r.number)], ["What", r => esc(r.title), "wrap"], ["Contract", r => r.contractId ? refLink("contracts", r.contractId) : r.contractOption === "new" ? `${esc(r.newCtrRef || "")} <span class="chip c-warn">New</span>` : "—"], ["Value", r => fmt(r.amount), "num"], ["State", r => reqChip(r)]], { id: "RL-CUS-REQ" }),
      rt("Contracts", "contracts", ks.sort(LISTS.contracts.sort), LISTS.contracts.cols.map(([l, fn, cls]) => [l, fn, cls]), { id: "RL-CUS-CON" })   /* #10 E10.3: same columns as the Contracts list */,
      rt("Invoices", "invoices", is.sort(LISTS.invoices.sort), [["Number", i => refLink("invoices", i.id, i.number)], ["Contract", i => esc(ctrNo(i.contractId))], ["Description", i => esc(i.desc), "wrap"], ["Amount", i => fmt(i.amount), "num"], ["Due", i => esc(i.due || "—")], ["Status", i => invChip(i)]], { id: "RL-CUS-INV" }), ...extra];
  }
  if (table === "contracts") {
    const is = S.invoices.filter(i => i.contractId === rec.id), rs = S.requests.filter(r => r.contractId === rec.id);
    const r = rollup(is.filter(i => i.state === "issued"));
    // #10 E10.4: AR requests → Invoices → Billing schedule → Billing lines → GIRO history
    const per = [];   // E10.8: the schedule's periods (2nd invoice onwards), one row each
    for (const sch of S.schedules.filter(x => x.contractId === rec.id)) { const ds = periodDates(sch.frequency, sch.firstDate, sch.lastDate), am = periodAmounts(sch, ds);
      ds.forEach((date, ix) => per.push({ sch, date, amount: gstOfCase(sch, am[ix] ?? sch.amount).total, inv: S.invoices.find(i => i.scheduleId === sch.id && i.periodDate === date && i.state !== "cancelled") })); }
    per.sort((a, b) => a.date.localeCompare(b.date));
    return [rt("AR requests", "requests", rs.sort(LISTS.requests.sort), [["Number", r => refLink("requests", r.id, r.number)], ["What", r => esc(r.title), "wrap"], ["Amount", r => fmt(r.amount), "num"], ["State", r => reqChip(r)]], { id: "RL-CON-REQ" }),
      rt("Invoices", "invoices", is.sort(LISTS.invoices.sort), [["Number", i => refLink("invoices", i.id, i.number)], ["Description", i => esc(i.desc), "wrap"], ["Amount", i => fmt(i.amount), "num"], ["Due", i => esc(i.due || "—")], ["Status", i => invChip(i)]], { id: "RL-CON-INV", actions: newBtn("invoices", "New", { contract: rec.id }) }),
      rt("Billing schedule", "schedules", per, [["No.", x => String(per.indexOf(x) + 1), "num"], ["Billing date", x => esc(x.date)], ["Draft creation date", x => esc(draftDate(x.date))], ["Linked invoice", x => x.inv ? refLink("invoices", x.inv.id, x.inv.number) : "—"], ["Amount", x => fmt(x.amount), "num"]],
        { id: "RL-CON-SCH", actions: `${S.schedules.filter(x => x.contractId === rec.id).map(x => refLink("schedules", x.id, x.number)).join(" ")} <button type="button" class="btn small" data-new="schedules" data-prefill-contract="${rec.id}"${sn("UA-CON-addschedule")}>Add</button>` }),   // CCI decision 24
      // CCI decision 23: same billing lines table as on the AR-i case, plus the AR request each line came from
      rt("Billing lines", "lines", S.lines.filter(l => l.contractId === rec.id).sort((a, b) => String(a.requestId || "").localeCompare(String(b.requestId || "")) || bySeq(a, b)),
        [["AR request", l => l.requestId ? refLink("requests", l.requestId) : "—"], ...LINE_COLS], { id: "RL-CON-RQL", actions: newBtn("lines", "Add", { contract: rec.id }) }),
      giroHistory(rec, "CON-GIRO")];
  }
  // Cost centre / account code (CCI decision 12): the AR4 allocation rows that use it
  if (table === "reconAccounts") {   // D37: cases created for the account
    const rows = S.requests.filter(r => r.reconAccount === rec.id || r.bankReconAccount === rec.id).sort((a, b) => b.number.localeCompare(a.number));
    return [rt("AR requests", "requests", rows, [["Number", r => refLink("requests", r.id, r.number)], ["Form", r => esc(r.form)], ["Request", r => esc(r.title), "wrap"], ["State", r => reqChip(r)], ["Assigned to", r => esc(userById(r.assignedTo)?.name || "—")], ["Opened", r => esc(r.opened)]], { id: "RL-RAC-REQ" })];
  }
  if (table === "costCentres" || table === "accountCodes") {
    const k = table === "costCentres" ? "costCentre" : "accountCode", rows = S.colItems.filter(x => x[k] === rec.id);   // AR-iii decision 27: collection items using it
    return [rt("Collection items", "colItems", rows, [["Number", x => refLink("colItems", x.id, x.number)], ["Collections case", x => refLink("requests", x.requestId, recById("requests", x.requestId)?.number)], ["Item", x => esc(x.collectionType || x.desc || x.caseNumber || "—"), "wrap"], ["Amount", x => fmt(x.amount), "num"]], { id: table === "costCentres" ? "RL-CCT-CLI" : "RL-ACT-CLI" })];
  }
  if (table === "uploads" || table === "bankAccounts") {
    const deps = S.deposits.filter(p => table === "uploads" ? p.uploadId === rec.id : p.bankAccountId === rec.id).sort(LISTS.deposits.sort);
    const ups = table === "bankAccounts" ? [rt("Statement uploads", "uploads", S.uploads.filter(u => u.bankAccountId === rec.id).sort(LISTS.uploads.sort),
      [["Upload", u => refLink("uploads", u.id, u.number)], ["Statement date", u => esc(u.statementDate)], LISTS.uploads.cols.find(c => c[0] === "Deposit ID"), ["Deposits", u => String(u.depositCount), "num"], ["Total", u => fmt(u.depositTotal), "num"]], { id: "RL-BNK-BSU" })] : [];   // BSU decision 26: Deposit ID here too
    const pms = table === "bankAccounts" ? [rt("Payment modes", "paymentModes", S.paymentModes.filter(m => m.bankAccountId === rec.id), [["Payment mode", m => refLink("paymentModes", m.id, m.name)], ["Deposit ID", m => `<span class="mono">${esc(m.prefix)}-DDMMYY-${esc(m.suffix)}</span>`], ["Active", m => m.active !== false ? "Yes" : "No"]], { id: "RL-BNK-PMD" })] : [];
    return [...pms, ...ups, rt("BSU deposits", "deposits", deps, [["Deposit ID", p => refLink("deposits", p.id, p.number)], ["Payer", p => esc(p.payer)], ["Reference", p => `<span class="mono small">${esc(p.reference || "—")}</span>`, "wrap"], ["Amount", p => fmt(p.amount), "num"], ["Match", p => depositChip(p)]], { id: table === "uploads" ? "RL-BSU-DEP" : "RL-BNK-DEP" })];
  }
  if (table === "invoices" || table === "deposits") {
    const rows = [];
    for (const a of S.allocations) { if (!a || a.status === "rejected" || a.status === "removed") continue;
      if ((table === "invoices" && a.invoiceId === rec.id) || (table === "deposits" && a.depositId === rec.id)) rows.push({ pid: a.depositId, a, m: matchOf(a.depositId) || { status: a.status, reason: a.reason } }); }
    const cols = table === "invoices"
      ? [ALC_NO, ["BSU deposit", x => refLink("deposits", x.pid, recById("deposits", x.pid)?.number)], ["Payer", x => esc(recById("deposits", x.pid)?.payer || "")], ["Invoice line", x => vaseLink(x.a)], ["Allocation value", x => fmt(x.a.amount), "num"], ["Note", x => esc(x.m.reason || ""), "wrap"], ["", x => x.a.status === "accepted" ? alcCell(x.pid, x.a, `${table}:${rec.id}`) : ""]]
      : [ALC_NO, ["Invoice line or collection item", x => vaseLink(x.a)], ["Customer", x => esc(x.a.requestId ? custName(recById("requests", x.a.requestId)?.customerId) : recById("invoices", x.a.invoiceId)?.customer || "")], ["Allocation value", x => fmt(x.a.amount), "num"], ["Note", x => esc(x.m.reason || ""), "wrap"], ["", x => x.a.status === "accepted" ? alcCell(x.pid, x.a, `${table}:${rec.id}`) : ""]];
    const alc = rt("Allocations", "allocations", rows, cols, { id: table === "invoices" ? "RL-INV-ALC" : "RL-DEP-ALC", intro: allocDelta(rec.amount || 0, rows),
      actions: (table === "invoices" ? rec.state === "issued" && invMoney(rec).open > 0 : depositMoney(rec).unapplied > 0) ? newAllocBtn(`${table}:${rec.id}`, table === "invoices" ? "UA-INV-newalloc" : "UA-DEP-newalloc") : "" });   // New only while something is left to match
    // Invoice block (CCI decision 13): a preview of the invoice document, printable to PDF
    // #10 E10.11: the invoice's billing line(s): its AR-i / contract line, or the line its schedule bills
    // CCI decision 23: the invoice prints its AR request's billing lines
    // CCI decision 26: the invoice's own lines (copied from the case's billing lines), with their coding and GST coding
    const ilt = table === "invoices" ? rt("Invoice lines", "invLines", invLinesOf(rec), INV_LINE_COLS, { id: "RL-INV-IVL", empty: "No invoice lines." }) : null;
    return table === "invoices" ? [ilt, alc, targetSuggestions(rec, "RL-INV-SUG"), { key: "INV-PDF", label: "Invoice preview", html: invoiceDoc(rec) }] : [depositSuggestions(rec), alc, codingTab(rec)];
  }
  return [];
}

// ---------- BSU decision 38: GL tagging at bank line level ----------
const opts = (ref, v) => `<option value="">-- None --</option>${(ref === "gstCodes" ? gstCodes(v).map(a => [a.id, `${a.code} · ${a.name}`]) : ref === "accountCodes" ? S.accountCodes.filter(a => a.active || a.id === v).map(a => [a.id, `${a.code} · ${a.name}`]) : S.costCentres.filter(c => c.active || c.id === v).map(c => [c.id, `${c.code} · ${c.name}`])).map(([k, l]) => `<option value="${esc(k)}"${k === v ? " selected" : ""}>${esc(l)}</option>`).join("")}`;
const tagState = st => `<span class="chip ${st === "confirmed" ? "c-ok" : "c-warn"}">${st === "confirmed" ? "Confirmed" : "Proposed"}</span>`;
const SRC = Object.fromEntries(TABLES.glTags.fields.find(f => f.key === "sourceType").choices);
/** Coding tab on the bank line: its GL tags (from the matches), the unmatched part, Add row, Rebuild from matches, Confirm coding. */
function codingTab(p) {
  const c = codingOf(p), id = p.id, rows = c.tags;
  const sel = (attr, ref, v, lab) => `<select data-${attr} aria-label="${esc(lab)}">${opts(ref, v)}</select>`;
  const am = S.ui.glAmend, acRef = t => t.sourceType === "gst" ? "gstCodes" : "accountCodes", money = (attr, v) => `<input type="number" step="0.01" min="0" inputmode="decimal" ${attr} value="${v ? (v / 100).toFixed(2) : ""}" aria-label="Amount" style="width:7.5em">`;
  const code = (fn, k) => `<span class="mono">${esc(fn(k) || "—")}</span>`;
  // BSU decision 43: a Proposed row is edited in place; a Confirmed row changes only through Amend (same record, reason, audit history)
  const body = rows.map(t => { const src = `<td>${refLink("glTags", t.id, t.number)}<span class="desc">${esc(t.label || SRC[t.sourceType])} · ${esc(!t.allocId && t.state === "confirmed" ? "Counts as matched" : SRC[t.sourceType])}${offSuggestion(t) ? ` · suggested ${esc([acCode(t.sugAccountCode), ccCode(t.sugCostCentre)].filter(Boolean).join(" / "))}` : ""}</span></td>`;
    if (am?.id === t.id) return `<tr>${src}<td>${sel(`glamf="accountCode"`, acRef(t), am.accountCode, "Account code")}</td><td>${sel(`glamf="costCentre"`, "costCentres", am.costCentre, "Cost centre")}</td>
      <td class="num">${t.allocId ? `<span class="mono">${fmt(t.amount)}</span>` : money(`data-glamf="amount"`, am.amount)}</td>
      <td colspan="2"><label class="small">Reason for amendment <input type="text" id="glamReason" data-glamf="reason" value="${esc(am.reason || "")}"></label>${am.error ? `<span class="ferr" role="alert">${esc(am.error)}</span>` : ""}
      <span class="row start nowrap"><button type="button" class="btn small primary" data-glamok="1"${sn("UA-GLT-amendsave")}>Save amendment</button><button type="button" class="btn small" data-glamno="1">Cancel</button></span></td></tr>`;
    const edit = t.state === "proposed", del = t.allocId ? "" : `<button type="button" class="linkish small" data-gldel="${t.id}"${sn("UA-GLT-remove")}>Remove</button>`;
    return `<tr>${src}<td>${edit ? sel(`glt="${t.id}:accountCode"`, acRef(t), t.accountCode, "Account code") : code(acCode, t.accountCode)}</td><td>${edit ? sel(`glt="${t.id}:costCentre"`, "costCentres", t.costCentre, "Cost centre") : code(ccCode, t.costCentre)}</td>
      <td class="num">${edit && t.sourceType === "manual" ? money(`data-glt="${t.id}:amount"`, t.amount) : `<span class="mono">${fmt(t.amount)}</span>`}</td>
      <td>${tagState(t.state)}</td><td><span class="row start nowrap">${edit ? "" : `<button type="button" class="btn small" data-glamend="${t.id}"${sn("UA-GLT-amend")}>Amend</button>`}${del}</span></td></tr>`; }).join("");
  const rem = c.rem > 0 ? `<tr><td>Unallocated part<span class="desc">${c.rc.fromMode ? "Payment mode default" : c.rc.own ? "Coded by AR" : "No payment mode default"}</span></td>
      <td>${sel(`glrem="${id}:accountCode"`, "accountCodes", c.rc.accountCode, "Account code, unallocated part")}</td><td>${sel(`glrem="${id}:costCentre"`, "costCentres", c.rc.costCentre, "Cost centre, unallocated part")}</td>
      <td class="num"><span class="mono">${fmt(c.rem)}</span></td><td>${tagState(c.rc.state)}</td><td></td></tr>` : "";
  const over = c.rem < 0 ? `<p class="notice err small">The GL tags add up to SGD ${fmt(-c.rem)} more than the bank line. Lower an added row.</p>` : "";
  const html = `<section class="rel"${sn("RL-DEP-GLT")}><header><h3>Coding <span class="count">${rows.length}</span></h3>
      <span class="row start nowrap"><button type="button" class="btn small" data-gladd="${id}"${sn("UA-GLT-add")}>Add row</button><button type="button" class="btn small" data-glrebuild="${id}"${sn("UA-GLT-rebuild")}>Rebuild from matches</button><button type="button" class="btn small primary" data-glconfirm="${id}"${sn("UA-GLT-confirm")}>Confirm coding</button></span></header>
    <p class="small"${sn("GLT-METER")}>Coded <b>SGD ${fmt(c.coded)}</b> of SGD ${fmt(p.amount)} ${codingChip(p)}</p>${meterRow("", c.coded, p.amount, "var(--ok)")}${over}
    <div class="tablewrap"><table><thead><tr><th>Source</th><th>Account code</th><th>Cost centre</th><th class="num">Amount</th><th>State</th><th></th></tr></thead>
    <tbody>${body}${rem}${!body && !rem ? `<tr><td colspan="6" class="empty small">Nothing to code.</td></tr>` : ""}</tbody></table></div>
    <p class="muted small">GL tags are made when a match is saved, with the codes AR confirmed on New allocation. Money with no allocation is coded here: choose both codes and use Confirm coding, and it counts as matched. Use Amend to change a confirmed row: it stays confirmed, and the old values are in the row's Record history. Rebuild updates the match rows from today's source lines and keeps codes you chose.</p></section>`;
  return sec("RL-DEP-GLT", "Coding", rows.length, html);
}
/** BSU decision 40: GL coding on the New allocation form. Same split as before; AR edits the suggested codes and confirms. */
function glPreview(v, tab) {
  const p = recById("deposits", v.depositId), t = (v.invoiceId || v.requestId) && targetById(v.invoiceId || v.requestId);
  if (!p || !t) return `<section class="rel"${sn("ALC-GLPREV")}><header><h3>GL coding</h3></header><p class="muted small">Choose the BSU deposit and an invoice or Collection case to see the GL coding for this match.</p></section>`;
  const vase = v.invLineId ? S.invLines.find(x => x.id === v.invLineId) : v.colItemId ? S.colItems.find(x => x.id === v.colItemId) : null;   // BSU decision 39
  if (!vase && !(v.requestId && recById("requests", v.requestId)?.colCategory === "cash_bail")) return `<section class="rel"${sn("ALC-GLPREV")}><header><h3>GL coding</h3></header><p class="muted small">Choose the ${v.invoiceId ? "invoice line" : "collection item"} to see the GL coding for this match.</p></section>`;
  const amt = typeof v.amount === "number" && v.amount > 0 ? v.amount : Math.min(depositMoney(p).unapplied, vase ? vaseDue(vase) : invoiceState(t).open);
  const planned = { invoiceId: v.invoiceId, invLineId: v.invLineId, requestId: v.requestId, colItemId: v.colItemId, amount: amt };
  const tags = codingRows(planned, tab?.vals?.glRows), sug = planTags(planned);
  if (tab) (tab.vals ||= {}).glRows = tags.map(x => ({ ...x }));
  const sel = (i, k, ref, val, lab) => `<select id="glalc-${i}-${k}" data-glalc="${i}:${k}" aria-label="${esc(lab)}">${opts(ref, val)}</select>`;
  return `<section class="rel"${sn("ALC-GLPREV")}><header><h3>GL coding <span class="count">${tags.length}</span></h3></header>
    <div class="tablewrap"><table><thead><tr><th>Source</th><th>Account code</th><th>Cost centre</th><th class="num">Amount</th></tr></thead><tbody>
    ${tags.map((x, i) => `<tr><td>${esc(x.label)}<span class="desc">${esc(SRC[x.sourceType])}${sug[i].accountCode && sug[i].accountCode !== x.accountCode ? ` · changed, suggested ${esc(acCode(sug[i].accountCode))}` : ""}</span></td><td>${sel(i, "accountCode", x.sourceType === "gst" ? "gstCodes" : "accountCodes", x.accountCode, "Account code")}</td><td>${sel(i, "costCentre", "costCentres", x.costCentre, "Cost centre")}</td><td class="num mono">${fmt(x.amount)}</td></tr>`).join("") || `<tr><td colspan="4" class="empty small">No coding rows.</td></tr>`}
    </tbody><tfoot><tr><th colspan="3">Total</th><td class="num mono">${fmt(tags.reduce((s, x) => s + x.amount, 0))}</td></tr></tfoot></table></div>
    <p class="muted small">Split of the matched amount. The main account code and cost centre come from the AR form as a suggestion; you can change them. GST follows each invoice line's GST coding. On a GST row, choose the GST code that applies. Change a code if needed, then confirm.</p>
    <label class="fcheck glconf"${sn("ALC-GLCONF")}><input type="checkbox" id="glCodingConfirmed" data-glalcok${tab?.vals?.glCodingConfirmed ? " checked" : ""}> <span>I confirm this GL coding</span></label></section>`;
}

/** Billing hierarchy on the customer (D15): customer › contract / shell › billing lines › invoices or schedule. Invoices not raised from a line are listed under their contract. */

/** Amending an allocation: the form counts this allocation's own money as free (BSU decision 43). */
const recordPage = tab => tab?.vals?.amendOf ? withoutAlloc(tab.vals.amendOf, () => recordHtml(tab)) : recordHtml(tab);
function recordHtml(tab) {
  if (!tab) return `<div class="page empty">This record is no longer available.</div>`;
  const { table, id } = tab, def = TABLES[table];
  const isNew = id.startsWith("new");
  const rec = isNew ? (tab.draft ||= {}) : recById(table, id);
  if (!rec) return `<div class="page empty">This record was removed.</div>`;
  const canEdit = isNew || editable(table, rec);
  const vals = tab.vals || null;
  const shown = vals ? { ...rec, ...vals } : rec;
  const ro = isNew ? [] : [...(RO[table] || []), ...(table === "requests" && !isARi(rec) ? ["gstOption", "gstRate"] : [])];   // D40: set on the form; the case amounts were worked out from it   // a new record (e.g. a billing line added on the contract, #10) sets every field once
  // D35: a new AR request (workspace-created form) shows only its form's sections; its UI policies (showIf) apply and its mandatory fields are marked
  const ws = table === "requests" && isWs(shown), wsReq = ws ? wsMandatory(shown) : [];
  const stateChoices = table === "requests" && !ws ? def.fields.find(f => f.key === "state").choices.filter(c => !WS_ONLY_STATES.includes(c[0])) : undefined;   // AR-xi decision 9: Assigned only on AR-xi / AR-xvi
  const roExtra = ws && shown.autoCreated ? ["reconAcctType", "reconAccount", "bankReconAccount"] : [];   // AR-xi decision 11: the account from the master list is read-only
  const sections = LAYOUT[table].filter(([, , when]) => !when || (isNew && table !== "requests") || when(shown)).map(([title, keys]) => { if (keys[0] === "@attachments") return `<fieldset class="fsec"><legend>${esc(title)}</legend>${attList(rec)}</fieldset>`;
    const fs = keys.map(k => def.fields.find(f => f.key === k)).filter(Boolean).filter(f => !(isNew && f.readonly)).filter(f => !(shown.amendOf && f.key === "reason")).filter(f => f.key !== "amendReason" || shown.amendOf || shown.amendReason).filter(f => (table === "requests" && !isCol(shown) && !ws) || fieldVisible(table, f, shown));
    return fs.length || table !== "requests" ? `<fieldset class="fsec"><legend>${esc(title)}</legend><div class="fgrid">${fs.map(f => fieldHtml(table, f, shown, { prefix: `f-${tab.key}`, readonly: !canEdit || (shown.amendOf && f.key === "depositId") || ro.includes(f.key) || roExtra.includes(f.key) || (f.key === "substate" && shown.state !== "awaiting_requestor_info"), errors: tab.errors, vals: shown, mandatory: wsReq.includes(f.key) || (f.key === "amendReason" && !!shown.amendOf) || undefined, placeholder: ws && f.type === "Choice" && !shown[f.key] ? "-- Choose --" : undefined, choices: f.key === "state" ? stateChoices : undefined })).join("")}</div></fieldset>` : ""; }).join("");
  const title = isNew ? (ws ? `New ${shown.form} case` : shown.amendOf ? `Amend ${recById("allocations", shown.amendOf)?.number || "allocation"}` : `New ${def.label.toLowerCase()}`) : displayOf(table, rec);
  const sub = table === "colItems" ? `${recById("requests", rec.requestId)?.number || ""} · row ${rec.seq}` : table === "invLines" ? `${recById("invoices", rec.invoiceId)?.number || ""} · line ${rec.seq}` : table === "requests" ? rec.title : table === "invoices" ? rec.desc : table === "contracts" ? rec.title : table === "deposits" ? `${rec.payer} · ${acctLabel(acctById(rec.bankAccountId))}`
    : table === "uploads" ? `${acctLabel(acctById(rec.bankAccountId))} · statement ${rec.statementDate}` : table === "bankAccounts" ? rec.name
    : table === "schedules" ? rec.desc : table === "lines" ? rec.desc : table === "refundTasks" || table === "ar10Tasks" ? `${recById("requests", rec.requestId)?.number || ""} · S/N ${rec.seq}` : table === "contacts" ? `${custName(rec.customerId)} · ${rec.department}` : table === "documents" ? `${custName(rec.customerId)} · ${DOC_LABEL[rec.docType]}` : rec.parent ? `Part of ${rec.parent}` : "";
  // Horizon record page: header (title, presence, UI action bar, label-value pairs) › ribbon › resizable pane (record tabs | contextual side bar)
  const tabs = table === "uploads" && !isNew ? [...related(table, rec), { key: "details", label: "Details" }, historyTab(table, rec)]   // BSU decision 24: lines first
    : [{ key: "details", label: "Details" }, ...(isNew ? [] : [...related(table, rec), historyTab(table, rec)])];
  const cur = tabs.find(x => x.key === tab.sub) || tabs[0];
  const view = table === "requests" ? `<div${sn(isXi(shown) ? "REQ-FV-ARXI" : isXvi(shown) ? "REQ-FV-ARXVI" : isIx(rec) ? "REQ-FV-ARIX" : isCol(rec) ? "REQ-FV-COL" : isAR2(rec) ? "REQ-FV-AR2" : isAR10(rec) ? "REQ-FV-AR10" : isRecoup(rec) ? "REQ-FV-ARXIII" : isReconImp(rec) ? "REQ-FV-ARXIV" : "REQ-FV-ARI")}>${sections}</div>` : sections;
  const form = `<form class="rform" data-rform="${esc(tab.key)}" novalidate${sn(`FRM-${CODE[table]}`)}>${view}${table === "allocations" && isNew ? glPreview(shown, tab) : ""}</form>`;
  // CCI 2026-11-16: customer and contract pages show every tab (no More menu)
  const MAXT = table === "customers" || table === "contracts" ? Infinity : window.innerWidth < 760 ? 2 : 5, shownT = tabs.slice(0, MAXT), moreT = tabs.slice(MAXT), curMore = moreT.includes(cur);
  const tabBtn = x => `<button type="button" role="tab" class="rtab" data-rtab="${esc(x.key)}" aria-selected="${x === cur}">${esc(x.label)}${x.n !== undefined ? ` <span class="count">${x.n}</span>` : ""}${futureBadge(x)}</button>`;
  const side = isNew ? [] : sidePanels(table, rec, tab);
  const sp = W().side, sOpen = sp.open && side.length, sCur = side.find(x => x.key === tab.side) || side.find(x => x.key === sideDefault(table, rec)) || side[0];
  return `<div class="page rec">
    <div class="rec-head"${sn(`RP-${CODE[table]}`)}>
      <div class="rh-top">
        <div class="rh-title"><span class="rh-table">${esc(def.label)}</span><h1>${esc(title)}</h1>${sub ? `<span class="rh-sub">${esc(sub)}</span>` : ""}</div>
        <div class="rh-right">${isNew ? "" : `<span class="presence"${sn("WS-15")} title="Viewing now: ${esc(me().name)} (you)"><span class="avatar sm" aria-label="Viewing now: ${esc(me().name)}">${esc(initials(me().name))}</span></span>`}${actionBar(actionsFor(table, rec, isNew, canEdit))}</div>
      </div>
      ${isNew ? "" : `<dl class="rh-fields"${sn(`HDR-${CODE[table]}`)}>${headerFields(table, rec).join("")}</dl>`}
    </div>
    ${isNew ? "" : ribbon(table, rec, tab)}
    ${tab.msg ? `<div class="notice${tab.msg.kind === "err" ? " err" : " ok"}" role="alert"><span class="grow">${esc(tab.msg.text)}</span></div>` : ""}
    <div class="rpane${side.length ? "" : " solo"}${sOpen ? "" : " side-closed"}" style="--side-w:${sp.w}px">
      <div class="rp-main">
        ${tabs.length > 1 ? `<div class="rtabs" role="tablist" aria-label="Record tabs"${sn("WS-13")}>${shownT.map(tabBtn).join("")}${moreT.length ? `<details class="ovf tabmore"><summary class="rtab${curMore ? " on" : ""}">${curMore ? esc(cur.label) : "More"} ${icon("chev", 14)}</summary><div class="ovf-menu" role="menu">${moreT.map(tabBtn).join("")}</div></details>` : ""}</div>` : ""}
        <div class="rtab-body">${cur.key === "details" ? form : cur.html}</div>
      </div>
      ${side.length ? `<div class="rp-resize" data-resize title="Drag to resize the side panel" aria-hidden="true"></div>
      <aside class="cside"${sn("WS-14")}>
        <div class="cs-tabs" role="tablist" aria-orientation="vertical" aria-label="Side panel">${side.map(x => `<button type="button" role="tab" class="cs-tab" data-stab="${x.key}" aria-selected="${sOpen && x === sCur}" title="${esc(x.label)}" aria-label="${esc(x.label)}">${icon(x.icon, 18)}${x.badge ? `<b>${x.badge}</b>` : ""}</button>`).join("")}
          <button type="button" class="cs-tab cs-toggle" data-stoggle title="${sOpen ? "Collapse" : "Expand"} side panel" aria-label="${sOpen ? "Collapse" : "Expand"} side panel">${icon("panel", 18)}</button></div>
        ${sOpen ? `<div class="cs-panel"><div class="cs-head"><h2>${esc(sCur.label)}</h2></div>${sCur.html}</div>` : ""}
      </aside>` : ""}
    </div>
  </div>`;
}

/** Record history tab (sys_audit / history set): one row per field change, newest first. */
function historyTab(table, rec) {
  const hs = historyOf(table, rec.id), def = TABLES[table];
  const val = (f, v) => { if (v === null || v === "" || v === undefined || (Array.isArray(v) && !v.length)) return `<span class="muted">(empty)</span>`;
    if (!f) return esc(String(v));
    if (f.type === "Reference") return esc(f.ref === "groups" ? S.groups.find(g => g.id === v)?.name || v : f.ref === "users" ? userById(v)?.name || v : displayOf(f.ref, recById(f.ref, v)) || v);
    if (f.type === "Choice") return esc((f.choices.find(c => c[0] === v) || [, v])[1]);
    if (f.type === "Currency") return `<span class="mono">SGD ${fmt(v)}</span>`;
    if (f.type === "True/False") return v ? "Yes" : "No";
    return esc(Array.isArray(v) ? v.join(", ") : String(v)); };
  const rows = hs.map(h => { const f = def.fields.find(x => x.key === h.field);
    return `<tr><td class="mono small">${esc(h.at.slice(0, 16).replace("T", " "))}</td><td>${esc(userById(h.by)?.name || "System")}</td>${h.kind === "created" ? `<td colspan="3"><b>Record created</b></td>` : `<td>${esc(f?.label || h.field)}</td><td class="wrap">${val(f, h.old)}</td><td class="wrap">${val(f, h.new)}</td>`}</tr>`; }).join("");
  return sec("WS-17", "Record history", hs.length, `<section class="rel"${sn("WS-17")}><header><h3>Record history</h3><span class="muted small">Field changes from the audit log, newest first</span></header>
    ${hs.length ? `<div class="tablewrap"><table><thead><tr><th>When</th><th>Who</th><th>Field</th><th>Old value</th><th>New value</th></tr></thead><tbody>${rows}</tbody></table></div>` : `<p class="empty small">No changes recorded for this record yet.</p>`}</section>`);
}

/** Contextual side bar tools (vertical icon tabs) per record. */
function sidePanels(table, rec, tab) {
  if (table !== "requests") return [];
  const out = [];
  // UIX decision 16: Activity first on every case; AR-ix keeps its GIRO setup panel after it. D31: AR-i Customer setup retired
  out.push({ key: "activity", label: "Activity", icon: "chat", html: activity(rec) });
  if (isIx(rec)) out.push({ key: "setup", label: "GIRO setup", icon: "check", html: giroPanel(rec, tab), badge: REQ_OPEN.includes(rec.state) && !rec.contractId ? "!" : "" });
  out.push({ key: "attachments", label: "Attachments", icon: "clip", html: attachments(rec) });
  return out;
}
const sideDefault = () => "activity";   // UIX decision 16: Activity is every record's default side panel

/** AR-ix side panel: link the contract (after its AR-i is processed if it is new), then AR updates GIRO on the contract record and completes the case (AR-ix decision 11). */
function giroPanel(r, tab) {
  const open = REQ_OPEN.includes(r.state), k = r.contractId ? ctrById(r.contractId) : null;
  const item = (ok, label, detail) => `<li class="${ok === true ? "ok" : ok === false ? "todo" : "na"}"><span class="tick" aria-hidden="true">${ok === true ? "✓" : ok === false ? "!" : "–"}</span><div><b>${label}</b>${detail ? `<span class="desc">${detail}</span>` : ""}</div></li>`;
  const ref = String(r.giroReference || "").trim().toLowerCase(), none = r.contractOption === "none";
  // No contract required: the no-contract shells are offered, the customer's own and the request's department first (AR-ix decision 12)
  const cands = S.contracts.filter(c => none ? isShell(c) : !isShell(c)).sort((a, b) => (b.number.toLowerCase() === ref) - (a.number.toLowerCase() === ref) || (b.customerId === r.customerId) - (a.customerId === r.customerId) || (none ? (b.department === r.department) - (a.department === r.department) : 0) || a.number.localeCompare(b.number));
  const done = r.state === "closed_complete", cur = activeGiroCase(k);
  return `<section class="setup"${sn("REQ-GIRO")}>
    <header><h2>GIRO setup</h2></header>
    <ul class="checklist">
      ${item(!!k, k ? `Contract: ${esc(k.number)}` : `Contract not linked: ${esc(none ? "No contract required" : r.giroReference || "no reference")}`, k ? `${esc(custName(k.customerId))} · ${esc(isShell(k) ? `No-contract shell (${k.department})` : k.title)}` : none ? "Set up the customer's no-contract shell for the department first if needed, then set it as Link Contract Reference on this case and Save." : "Process the AR-i that sets up this contract first, then set it as Link Contract Reference on this case and Save.")}
      ${k ? item(cur ? true : null, `GIRO on ${esc(k.number)}: ${cur ? "Active" : "Not active"}`, cur ? `From ${refLink("requests", cur.id, cur.number)}${cur.id === r.id ? " (this case)" : ""} · ${esc(giroLabel(cur))}` : "No AR-ix case is active on this contract") : ""}
      ${item(done ? true : k ? false : null, "Update GIRO on the contract", done ? "Case closed complete" : k ? `Open ${refLink("contracts", k.id, k.number)} and set GIRO status and Active GIRO case for this request (${esc(giroLabel(r))}), then set State to Closed complete and Save.` : "Available once the contract is set on the case")}
    </ul>
  </section>`;
}

export { recordPage, depIdPage };
