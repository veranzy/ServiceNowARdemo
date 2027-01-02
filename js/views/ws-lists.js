// Workspace lists: list menu modules, filters, columns and the Horizon list page.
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

const W = () => S.ui.ws;
export const mine = r => r.assignedTo === me()?.id;

// ---------- list definitions (list layouts + filters, i.e. list menu modules) ----------
export const upOf = p => S.uploads.find(x => x.id === p.uploadId);   // BSU decision 23
/** BSU decision 28: bank lines grouped by Deposit ID (account + day + payment mode). Not a table: deposit_id is a field on the lines.
 *  BSU decision 34: the group key is the Deposit ID + bank account + payment mode, never the ID text alone (IDs can repeat across accounts). */
export const depGroupKey = p => `${p.number}~${p.bankAccountId}~${p.paymentModeId || "none"}`;
export function depositGroups() {
  const g = {};
  for (const p of S.deposits) (g[depGroupKey(p)] ||= []).push(p);
  return Object.entries(g).map(([key, lines]) => { const p0 = lines[0], m = lines.map(depositMoney);
    const uploads = [...new Set(lines.map(p => p.uploadId))].map(id => S.uploads.find(u => u.id === id)).filter(Boolean);
    return { id: key, number: p0.number, lines, upload: upOf(p0), uploads, uploadId: p0.uploadId, bankAccountId: p0.bankAccountId, statementDate: p0.date, txnId: p0.txnId,
      total: lines.reduce((t, p) => t + p.amount, 0), unmatched: m.reduce((t, x) => t + x.unapplied, 0), matchedLines: m.filter(x => x.unapplied === 0).length,
      codedLines: lines.filter(p => codingOf(p).state === "Coded").length, uncoded: lines.reduce((t, p) => t + codingOf(p).uncoded, 0) }; });   // BSU decision 38
}
/** BSU decision 38: a bank line's coding chip (Needs coding / Part coded / Coded). */
export const codingChip = p => { const s = codingOf(p).state; return `<span class="chip ${s === "Coded" ? "c-ok" : s === "Part coded" ? "c-accent" : "c-warn"}">${s}</span>`; };
/** Aging bucket of an issued, open invoice (#10 E10.11), as on the landing page: Current, 1–30 … 90+ days past due. */
export function agingOf(i) {
  if (i.state !== "issued" || invMoney(i).open <= 0) return "—";
  const d = Math.round((today - new Date(i.due + "T00:00:00")) / DAY);
  return d <= 0 ? "Current" : d <= 30 ? "1–30" : d <= 60 ? "31–60" : d <= 90 ? "61–90" : "90+";
}
const acCode = id => S.accountCodes.find(a => a.id === id)?.code || "", ccCode = id => S.costCentres.find(c => c.id === id)?.code || "";
const CODING_FILTERS = ["coding", "needs_coding", "part_coded", "coded"];
/** BSU decision 39: the vase an allocation fills (invoice line or collection item; Cash Bail: the case). */
const vaseLink = a => { if (a.invLineId) { const l = S.invLines.find(x => x.id === a.invLineId), i = S.invoices.find(x => x.id === a.invoiceId); return `${refLink("invoices", a.invoiceId, i?.number)} · ${refLink("invLines", a.invLineId, `line ${l?.seq ?? "?"}`)}`; }
  if (a.colItemId) { const c = S.colItems.find(x => x.id === a.colItemId); return `${refLink("colItems", a.colItemId, c?.number)} <span class="chip c-neutral">${esc(recById("requests", a.requestId)?.number || "")}</span>`; }
  return a.requestId ? `${refLink("requests", a.requestId, recById("requests", a.requestId)?.number)} <span class="chip c-neutral">Cash Bail</span>` : refLink("invoices", a.invoiceId); };
const allocRows = test => acceptedAll().filter(a => test(a, a.depositId)).map(a => ({ pid: a.depositId, a, m: matchOf(a.depositId) }));
const itemChip = x => `<span class="chip ${x.state === "closed_complete" ? "c-ok" : x.state === "closed_incomplete" ? "c-bad" : x.state === "work_in_progress" ? "c-accent" : "c-neutral"}">${esc(TABLES.colItems.fields.find(f => f.key === "state").choices.find(c => c[0] === x.state)?.[1] || x.state || "—")}</span>`;
export const LISTS = {
  requests: {
    filters: {
      open: ["Open requests", r => REQ_OPEN.includes(r.state)],
      new: ["New, unassigned", r => r.state === "new" && !r.assignedTo],
      mine: ["Assigned to me", r => mine(r) && REQ_OPEN.includes(r.state)],
      awaiting: ["Awaiting requestor information", r => r.state === "awaiting_requestor_info"],
      setup: ["Customer setup pending", r => REQ_OPEN.includes(r.state) && isARi(r) && (!r.linkCustomer || !r.linkContract)],   // D31: not yet linked
      giroall: ["All AR-ix GIRO cases", r => r.form === "AR-ix"],
      all: ["All", () => true]
    },
    cols: [["Number", r => refLink("requests", r.id, r.number), "", "number"], ["Form", r => `${esc(r.form || "AR-i")}<span class="desc">${esc(linesLabel(r))}</span>`, "", "form"], ["Request", r => esc(r.title), "wrap", "title"], ["Customer", r => `${esc(reqCustName(r))}${r.newCustomer ? ` <span class="chip c-warn">New</span>` : ""}`, "", "customerId"], ["Department", r => esc(r.department || "—"), "", "department"],
      ["Value", r => fmt(r.amount), "num", "amount"], ["State", r => reqChip(r), "", "state"], ["Assigned to", r => esc(userById(r.assignedTo)?.name || "—"), "", "assignedTo"],
      ["Requested by", r => esc(userById(r.requestedFor || r.requestedBy)?.name || "—"), "", "requestedBy"], ["Opened", r => esc(r.opened), "", "opened"]],
    // UIX decision 15: one open list per AR form, each with its own columns (REQ_FORM_LISTS)
    colsFor: f => { const l = REQ_FORM_LISTS.find(x => x.filter === f); return l ? l.cols.map(k => LISTS.requests.cols.find(c => c[3] === k)).filter(Boolean) : LISTS.requests.cols; },
    menuOnly: true,
    sort: (a, b) => String(b.opened).localeCompare(String(a.opened)),
    text: r => [r.number, r.form, linesLabel(r), r.title, reqCustName(r), r.department, userById(r.requestedBy)?.name].join(" ")
  },
  invoices: {
    filters: {
      draft: ["Drafts", i => i.state === "draft"],
      issued: ["Issued", i => i.state === "issued"],   // #10 E10.11: approved = issued (approval date set)
      open: ["Issued, unpaid", i => i.state === "issued" && invMoney(i).open > 0],
      overdue: ["Overdue", i => invMoney(i).late],
      all: ["All", () => true]
    },
    cols: [["Number", i => refLink("invoices", i.id, i.number), "", "number"], ["Customer", i => esc(i.customer), "", "customerId"], ["Contract", i => esc(ctrNo(i.contractId)), "", "contractId"],
      ["Description", i => esc(i.desc), "wrap", "desc"], ["Amount", i => fmt(i.amount), "num", "amount"], ["Amount due", i => fmt(invMoney(i).open), "num", "=INV.amount_due"],
      ["Due", i => `${esc(i.due || "—")}${invMoney(i).late ? `<span class="desc bad">${esc(daysLabel(i.due))}</span>` : ""}`, "", "due"], ["Status", i => invChip(i), "", "=INV.payment_status"], ["Aging", i => esc(agingOf(i)), "", "=INV.aging"]],
    sort: (a, b) => String(b.number).localeCompare(String(a.number)),
    text: i => [i.number, i.customer, i.desc, ctrNo(i.contractId)].join(" ")
  },
  deposits: {
    filters: {
      all: ["Bank lines", () => true],   // BSU decision 25: one list (was BSU deposits to match + All BSU deposits)
      // BSU decision 38: Coding review, the AR worklist for GL tagging (every bank line, coded or not)
      coding: ["Coding review", () => true],
      needs_coding: ["Needs coding", p => codingOf(p).state === "Needs coding"],
      part_coded: ["Part coded", p => codingOf(p).state === "Part coded"],
      coded: ["Coded", p => codingOf(p).state === "Coded"]
    },
    colsFor: f => CODING_FILTERS.includes(f) ? [["Value date", p => esc(p.date), "", "date"], ["Deposit ID", p => refLink("deposits", p.id, p.number), "", "number"],
      ["Bank account", p => esc(acctById(p.bankAccountId)?.number || "—"), "", "bankAccountId"], ["Payer", p => esc(p.payer), "", "payer"], ["Amount", p => fmt(p.amount), "num", "amount"],
      ["Match", p => depositChip(p), "", "=DEP.match_state"], ["GL tags", p => String(codingOf(p).tags.length), "num", "=DEP.gl_tag_count"], ["Uncoded", p => fmt(codingOf(p).uncoded), "num", "=DEP.uncoded_amount"], ["Coding", p => codingChip(p), "", "=DEP.coding_state"]] : LISTS.deposits.cols,
    // BSU decision 23: bank statement lines, RITM › Date › Deposit ID › Bank name › Bank account › Payer …
    // BSU decision 25: a row opens the bank line itself; matching is done per line (one line, many invoices / collections)
    cols: [["RITM", p => esc(upOf(p)?.number || "—"), "", "uploadId"], ["Value date", p => esc(p.date), "", "date"],
      ["Deposit ID", p => refLink("deposits", p.id, p.number), "", "number"], ["Bank name", p => esc(BANKS[acctById(p.bankAccountId)?.bank]?.name || "—"), "", "=BNK.bank"],
      ["Bank account", p => esc(acctById(p.bankAccountId)?.number || "—"), "", "bankAccountId"],
      ["Payer", p => esc(p.payer), "", "payer"], ["Reference", p => `<span class="mono small">${esc(p.reference || "—")}</span>`, "wrap", "reference"], ["Amount", p => fmt(p.amount), "num", "amount"],
      ["Unmatched", p => fmt(depositMoney(p).unapplied), "num", "=DEP.unmatched_amount"], ["Match", p => depositChip(p), "", "=DEP.match_state"]],
    sort: (a, b) => String(upOf(b)?.number || "").localeCompare(String(upOf(a)?.number || "")) || String(a.date).localeCompare(String(b.date))
      || String(a.number).localeCompare(String(b.number)) || String(BANKS[acctById(a.bankAccountId)?.bank]?.name || "").localeCompare(String(BANKS[acctById(b.bankAccountId)?.bank]?.name || ""))
      || String(acctById(a.bankAccountId)?.number || "").localeCompare(String(acctById(b.bankAccountId)?.number || "")),
    text: p => [upOf(p)?.number, p.number, p.payer, p.reference, acctLabel(acctById(p.bankAccountId))].join(" ")
  },
  uploads: {
    filters: { all: ["Statement uploads", () => true] },
    // BSU decision 28: one row per Deposit ID (bank lines of one account, one day, one payment mode); the row opens the Deposit ID page
    rows: () => depositGroups(), openAs: g => `depid:${g.id}`,
    cols: [["Deposit ID", g => `<span class="mono">${esc(g.number)}</span>`, "", "=DEP.deposit_id"], ["Statement date", g => esc(g.statementDate), "", "statementDate"],
      ["Upload", g => esc(g.uploads.map(u => u.number).join(", ") || "—"), "", "number"],
      ["Bank name", g => esc(BANKS[acctById(g.bankAccountId)?.bank]?.name || "—"), "", "=BNK.bank"], ["Bank account", g => esc(acctById(g.bankAccountId)?.number || "—"), "", "bankAccountId"],
      ["Department", g => esc(acctById(g.bankAccountId)?.department || "—"), "", "=BSU.department"],
      ["Lines matched", g => `${g.matchedLines}/${g.lines.length}`, "num", "=BSU.lines_matched"], ["Unmatched amount", g => fmt(g.unmatched), "num", "=BSU.unmatched_amount"],
      ["Lines coded", g => `${g.codedLines}/${g.lines.length}`, "num", "=BSU.lines_coded"],   // BSU decision 38
      ["Total", g => fmt(g.total), "num", "=BSU.deposit_total"],
      ["Uploaded", g => `${esc(g.upload?.uploadedAt || "—")}<span class="desc">${esc(userById(g.upload?.uploadedBy)?.name || "")}</span>`, "", "uploadedAt"]],
    sort: (a, b) => String(b.statementDate).localeCompare(String(a.statementDate)) || String(b.upload?.number || "").localeCompare(String(a.upload?.number || "")) || a.number.localeCompare(b.number),
    text: g => [g.number, g.upload?.number, acctLabel(acctById(g.bankAccountId)), ...g.lines.map(p => `${p.payer} ${p.reference}`)].join(" "), newable: true
  },
  bankAccounts: {
    filters: { all: ["Bank accounts", () => true], active: ["Active", x => x.active !== false], inactive: ["Inactive", x => x.active === false] },
    // BSU decision 17: bank name and bank account number in their own columns; bank account name describes the department's sub-account
    cols: [["Bank account number", a => refLink("bankAccounts", a.id, a.number), "", "number"], ["Bank name", a => esc(BANKS[a.bank].name), "", "bank"], ["Bank account name", a => esc(a.name), "", "name"], ["Department", a => esc(a.department), "", "department"],
      ["Type", a => esc(acctType(a)), "", "accountType"], ["Last statement", a => esc(S.uploads.filter(u => u.bankAccountId === a.id).map(u => u.statementDate).sort().pop() || "—"), "", "=BNK.last_statement"]],
    sort: (a, b) => a.bank.localeCompare(b.bank) || a.number.localeCompare(b.number),
    text: a => [BANKS[a.bank].name, a.number, a.name, a.department].join(" "),
    newable: true
  },
  schedules: {
    filters: {
      due: ["Billing periods due", x => periodsDue(x).length > 0],
      active: ["Active schedules", x => !!nextBilling(x)],
      all: ["All schedules", () => true]
    },
    cols: [["Number", x => refLink("schedules", x.id, x.number), "", "number"], ["Customer", x => esc(custName(x.customerId)), "", "customerId"], ["What is billed", x => esc(x.desc), "wrap", "desc"],
      ["Department", x => esc(x.department), "", "department"], ["Frequency", x => esc(freqLabel(x.frequency)), "", "frequency"], ["Amount", x => fmt(x.amount), "num", "amount"],
      ["Next billing", x => esc(nextBilling(x) || "Ended"), "", "=SCH.next_billing_date"], ["Due", x => { const n = periodsDue(x).length; return n ? `<span class="chip c-warn">${n} due</span>` : `<span class="chip c-ok">Up to date</span>`; }, "", "=SCH.periods_due"]],
    sort: (a, b) => String(nextBilling(a) || "9").localeCompare(String(nextBilling(b) || "9")),
    text: x => [x.number, custName(x.customerId), x.desc, x.department].join(" ")
  },
  contacts: {
    filters: { all: ["Billing contacts", () => true], active: ["Active", x => x.active !== false], inactive: ["Inactive", x => x.active === false] },
    cols: [["Customer", c => esc(custName(c.customerId)), "", "customerId"], ["Department", c => esc(c.department), "", "department"], ["Bill-to person", c => refLink("contacts", c.id, c.name), "", "name"],
      ["Email", c => esc(c.email), "", "email"], ["Phone", c => esc(c.phone || "—"), "", "phone"]],
    sort: (a, b) => custName(a.customerId).localeCompare(custName(b.customerId)) || a.department.localeCompare(b.department),
    text: c => [custName(c.customerId), c.department, c.name, c.email].join(" "),
    newable: true
  },
  // Payment modes per bank account (BSU decision 18)
  paymentModes: {
    filters: { all: ["Payment modes", () => true], active: ["Active", x => x.active !== false], inactive: ["Inactive", x => x.active === false] },
    // BSU decision 17 applied here too: bank name, bank account number and bank account name in their own columns
    cols: [["Payment mode", m => refLink("paymentModes", m.id, m.name), "", "name"], ["Bank name", m => esc(BANKS[acctById(m.bankAccountId)?.bank]?.name || "—"), "", "=PMD.bank_name"],
      ["Bank account number", m => refLink("bankAccounts", m.bankAccountId, acctById(m.bankAccountId)?.number), "", "bankAccountId"], ["Bank account name", m => esc(acctById(m.bankAccountId)?.name || "—"), "", "=PMD.bank_account_name"],
      ["Deposit ID", m => `<span class="mono">${esc(m.prefix)}-DDMMYY-${esc(m.suffix)}</span>`, "", "=PMD.deposit_id_pattern"],
      ["Account code", m => esc(S.accountCodes.find(a => a.id === m.accountCode)?.code || "—"), "", "accountCode"], ["Cost centre", m => esc(S.costCentres.find(c => c.id === m.costCentre)?.code || "—"), "", "costCentre"], ["Active", m => m.active !== false ? "Yes" : "No", "", "active"]],
    sort: (a, b) => String(acctLabel(acctById(a.bankAccountId))).localeCompare(acctLabel(acctById(b.bankAccountId))) || a.name.localeCompare(b.name),
    text: m => [m.name, m.prefix, m.suffix, acctLabel(acctById(m.bankAccountId))].join(" "), newable: true
  },
  // Master data for the Collections form (CCI decision 11, #9 §8)
  // AR-ii decision 6: one AR2 task per Excel row; the case is the submission
  refundTasks: {
    filters: { open: ["Open AR2 tasks", x => ["open", "work_in_progress"].includes(x.state)], all: ["All AR2 tasks", () => true] },
    cols: [["Number", x => refLink("refundTasks", x.id, x.number), "", "number"], ["AR request", x => refLink("requests", x.requestId, recById("requests", x.requestId)?.number), "", "requestId"],
      ["Name of Payee", x => esc(x.payee || "—"), "", "payee"], ["Refund Reason", x => esc(x.reason || "—"), "wrap", "reason"], ["Amount ($)", x => fmt(x.amount), "num", "amount"],
      ["State", x => taskChip("refundTasks", x), "", "state"], ["Assigned to", x => esc(userById(x.assignedTo)?.name || "—"), "", "assignedTo"]],
    sort: (a, b) => String(b.number).localeCompare(String(a.number)), text: x => [x.number, recById("requests", x.requestId)?.number, x.payee, x.reason, x.collectionRef].join(" ")
  },
  // AR-x decision 3: one AR10 task per Excel row
  ar10Tasks: {
    filters: { open: ["Open AR10 tasks", x => ["open", "work_in_progress"].includes(x.state)], all: ["All AR10 tasks", () => true] },
    cols: [["Number", x => refLink("ar10Tasks", x.id, x.number), "", "number"], ["AR request", x => refLink("requests", x.requestId, recById("requests", x.requestId)?.number), "", "requestId"],
      ["Name of Beneficiary /Vendor", x => esc(x.payee || "—"), "", "payee"], ["Amount (SGD)", x => fmt(x.amount), "num", "amount"], ["On the form", x => onFormChip(x), "", "=PYT.on_form"],
      ["State", x => taskChip("ar10Tasks", x), "", "state"], ["Assigned to", x => esc(userById(x.assignedTo)?.name || "—"), "", "assignedTo"]],
    sort: (a, b) => String(b.number).localeCompare(String(a.number)), text: x => [x.number, recById("requests", x.requestId)?.number, x.payee].join(" ")
  },
  reconAccounts: {   // D37: master list for AR-xi / AR-xvi auto-creation
    filters: { all: ["Recon accounts", () => true], active: ["Active", x => x.active !== false], inactive: ["Inactive", x => x.active === false] },
    cols: [["Account name", a => refLink("reconAccounts", a.id, a.name), "wrap", "name"], ["Account number", a => esc(a.number), "", "number"], ["Account type", a => esc(TABLES.reconAccounts.fields.find(f => f.key === "accountType").choices.find(c => c[0] === a.accountType)?.[1] || "—"), "", "accountType"],
      ["Recon forms", a => esc((a.forms || []).join(", ")), "", "forms"], ["Department", a => esc(a.department), "", "department"], ["Assignment group", a => esc(S.groups.find(g => g.id === a.assignmentGroup)?.name || "—"), "", "assignmentGroup"],
      ["Processing officer", a => a.officer ? esc(userById(a.officer)?.name || "—") : `<span class="muted">AWA routing</span>`, "", "officer"], ["Active", a => a.active !== false ? "Yes" : "No", "", "active"]],
    sort: (a, b) => a.name.localeCompare(b.name), text: a => [a.name, a.number, a.department].join(" "), newable: true
  },
  // AR-iii decision 27: collection items (one per row of the Collections form), cases of their own
  colItems: {
    filters: { open: ["Open collection items", x => ["open", "work_in_progress"].includes(x.state)], all: ["All collection items", () => true] },
    cols: [["Number", x => refLink("colItems", x.id, x.number), "", "number"], ["Collections case", x => refLink("requests", x.requestId, recById("requests", x.requestId)?.number), "", "requestId"],
      ["Item type", x => esc(TABLES.colItems.fields.find(f => f.key === "itemType").choices.find(c => c[0] === x.itemType)?.[1] || ""), "", "itemType"],
      ["Item", x => esc(x.collectionType || x.desc || x.caseNumber || "—"), "wrap", "=CLI.item_label"], ["Amount", x => fmt(x.amount), "num", "amount"], ["Amount due", x => fmt(vaseDue(x)), "num", "=CLI.amount_due"],
      ["State", x => itemChip(x), "", "state"], ["Assigned to", x => esc(userById(x.assignedTo)?.name || "—"), "", "assignedTo"]],
    sort: (a, b) => String(b.number).localeCompare(String(a.number)), text: x => [x.number, recById("requests", x.requestId)?.number, x.collectionType, x.desc, x.caseNumber].join(" ")
  },
  costCentres: {
    filters: { all: ["Cost centres", () => true], active: ["Active", x => x.active !== false], inactive: ["Inactive", x => x.active === false] },
    cols: [["Code", c => refLink("costCentres", c.id, c.code), "", "code"], ["Name", c => esc(c.name), "wrap", "name"], ["Department", c => esc(c.department), "", "department"], ["Active", c => c.active ? "Yes" : "No", "", "active"]],
    sort: (a, b) => a.code.localeCompare(b.code), text: c => [c.code, c.name, c.department].join(" "), newable: true
  },
  accountCodes: {
    filters: { all: ["Account codes", () => true], active: ["Active", x => x.active !== false], inactive: ["Inactive", x => x.active === false] },
    cols: [["Code", a => refLink("accountCodes", a.id, a.code), "", "code"], ["Description", a => esc(a.name), "wrap", "name"], ["GST / recovery treatment", a => esc(TABLES.accountCodes.fields.find(f => f.key === "treatment").choices.find(c => c[0] === a.treatment)?.[1] || "—"), "", "treatment"], ["GST code", a => a.gstCode ? "Yes" : "No", "", "gstCode"], ["Active", a => a.active ? "Yes" : "No", "", "active"]],
    sort: (a, b) => a.code.localeCompare(b.code), text: a => [a.code, a.name].join(" "), newable: true
  },
  documents: {
    filters: { all: ["Customer documents", () => true] },
    cols: [["Number", d => refLink("documents", d.id, d.number), "", "number"], ["Customer", d => esc(custName(d.customerId)), "", "customerId"], ["Type", d => esc(DOC_LABEL[d.docType]), "", "docType"],
      ["File", d => `${icon("clip", 13)} ${esc(d.fileName)}`, "wrap", "fileName"], ["For", d => esc(d.contractId ? ctrNo(d.contractId) : d.department || "—"), "", null], ["Received", d => esc(d.received), "", "received"]],
    sort: (a, b) => custName(a.customerId).localeCompare(custName(b.customerId)) || a.docType.localeCompare(b.docType),
    text: d => [d.number, custName(d.customerId), DOC_LABEL[d.docType], d.fileName].join(" "), newable: true
  },
  customers: {
    filters: { all: ["Customers", () => true], active: ["Active", x => x.active !== false], inactive: ["Inactive", x => x.active === false] },
    cols: [["Name", c => refLink("customers", c.id, c.name), "", "name"], ["Parent group", c => esc(c.parent || "—"), "", "parent"],   // CCI decision 20: Open AR column removed
      ["Overdue", c => { const o = rollup(issuedOf(c.id)).overdue; return o ? `<span class="bad">${fmt(o)}</span>` : fmt(0); }, "num", "=CUS.overdue"]],
    sort: (a, b) => a.name.localeCompare(b.name),
    text: c => [c.name, c.parent, ...(c.aliases || [])].join(" "),
    newable: true
  },
  contracts: {
    filters: { all: ["Contracts", () => true], active: ["Active", k => !isShell(k) && ctrStatus(k)[0] === "Active"], shell: ["No contract", k => isShell(k)], giro: ["Contracts with GIRO active", k => k.giroStatus === "active"] },
    cols: [["Contract ID", k => refLink("contracts", k.id, k.ctrId || "—"), "", "ctrId"], ["Number", k => isShell(k) && k.number === k.ctrId ? "—" : esc(k.number), "", "number"], ["Contract category", k => ctrTypeChip(k), "", "contractType"], ["Title", k => esc(k.title), "wrap", "title"], ["Customer", k => esc(custName(k.customerId)), "", "customerId"], ["Department", k => esc(k.department || "—"), "", "department"],
      ["Bill-to", k => esc(k.billToName || "—"), "", "billToName"], ["Value", k => isShell(k) ? "—" : fmt(k.value || 0), "num", "value"], ["Lines", k => String(S.lines.filter(l => l.contractId === k.id).length), "num", "=CON.line_count"], ["Status", k => ctrStatusChip(k), "", "=CON.status"]],
    sort: (a, b) => custName(a.customerId).localeCompare(custName(b.customerId)) || (isShell(a) - isShell(b)) || a.number.localeCompare(b.number),
    text: k => [k.number, k.title, custName(k.customerId), k.department, k.billToName, k.ctrId, isShell(k) ? "no contract" : ""].join(" "),
    newable: true
  }
};
export const giroChip = k => { const c = activeGiroCase(k); return c ? `<span class="chip c-ok">GIRO active</span> ${refLink("requests", c.id, c.number)}` : `<span class="chip c-neutral">Not active</span>`; };
export const giroCaseChip = r => { const k = r.contractId ? ctrById(r.contractId) : null, cur = activeGiroCase(k);
  if (r.state === "closed_incomplete" || r.state === "cancelled") return reqChip(r);
  if (r.state !== "closed_complete") return r.contractId ? `<span class="chip c-neutral">Open</span>` : `<span class="chip c-warn">Contract to link</span>`;
  return cur?.id === r.id ? `<span class="chip c-ok">Active</span>` : reqChip(r); };
export const ctrTypeChip = k => isShell(k) ? `<span class="chip c-warn">No contract</span>` : `<span class="chip c-neutral">Contract</span>`;
export const ctrStatusChip = k => { const s = isShell(k) ? ["Open", "c-ok"] : ctrStatus(k); return `<span class="chip ${s[1]}">${s[0]}</span>`; };
export const issuedOf = custId => S.invoices.filter(i => i.customerId === custId && i.state === "issued");

/** UIX decision 15: AR request open lists, one per AR form. A form gets its list when the form is built: add one entry here.
 *  `cols` = column keys of LISTS.requests.cols, in display order (the same set for every form for now; edit per form to customise). */
export const REQ_COLS_DEFAULT = ["number", "form", "title", "customerId", "department", "amount", "state", "assignedTo", "requestedBy", "opened"];
export const REQ_FORM_LISTS = [
  // Owner 2026-11-16: All (open and closed) instead of Open, so closed demo cases such as ARQ0001009 can be found
  { form: "AR-i", filter: "all_ari", label: "All AR-i", note: "LST-REQ-ARI", cols: [...REQ_COLS_DEFAULT] },
  { form: "AR-ix", filter: "all_arix", label: "All AR-ix", note: "LST-REQ-ARIX", cols: [...REQ_COLS_DEFAULT] },
  { form: "AR-ii", filter: "all_arii", label: "All AR-ii", note: "LST-REQ-AR2", cols: [...REQ_COLS_DEFAULT] },   // AR-ii (#13)
  { form: "AR-x", filter: "all_arx", label: "All AR-x", note: "LST-REQ-AR10", cols: [...REQ_COLS_DEFAULT] },   // AR-x (#14)
  // D30: one list for the Collections form (AR-iii, AR-iv, AR-v); the Form column shows the collection type
  { form: "COL", filter: "all_col", label: "All Collections", note: "LST-REQ-COL", cols: [...REQ_COLS_DEFAULT] },
  // D34: one list for the Imprest account form (AR-xiii, AR-xiv)
  { form: "AR-xiii", filter: "all_arxiii", label: "All AR-xiii", note: "LST-REQ-ARXIII", cols: [...REQ_COLS_DEFAULT] },   // D36
  { form: "AR-xiv", filter: "all_arxiv", label: "All AR-xiv", note: "LST-REQ-ARXIV", cols: [...REQ_COLS_DEFAULT] },
  // D35: workspace-created forms; the list has New (AR creates the case). No customer or value columns
  { form: "AR-xi", filter: "all_arxi", label: "All AR-xi", note: "LST-REQ-ARXI", newable: "UA-REQ-newarxi", cols: ["number", "form", "title", "department", "state", "assignedTo", "requestedBy", "opened"] },
  { form: "AR-xvi", filter: "all_arxvi", label: "All AR-xvi", note: "LST-REQ-ARXVI", newable: "UA-REQ-newarxvi", cols: ["number", "form", "title", "department", "state", "assignedTo", "requestedBy", "opened"] }
];
for (const l of REQ_FORM_LISTS) LISTS.requests.filters[l.filter] = [l.label, r => (r.form || "AR-i") === l.form];
/** A list's filter; deposits also take ritm-<RITM number>: the lines of one upload (BSU decision 23). */
export function filterOf(table, f) {
  const m = table === "deposits" && /^ritm-(.+)$/.exec(f || ""), u = m && S.uploads.find(x => x.number === m[1]);
  if (u) return [u.number, p => p.uploadId === u.id];
  return LISTS[table].filters[f] || LISTS[table].filters.all;
}

const MENU = [
  ["AR requests", [...REQ_FORM_LISTS.map(l => ["requests", l.filter]), ["refundTasks", "open"], ["ar10Tasks", "open"], ["colItems", "open"]]],   // Open AR2 tasks (AR-ii), Open AR10 tasks (AR-x)   // UIX decision 15: one open list per AR form
  // UIX decision 17: no Recurring billing group; schedules are reached from the contract
  ["Invoices", [["invoices", "draft"], ["invoices", "open"], ["invoices", "overdue"], ["invoices", "all"]]],
  ["Bank statements", [["uploads", "all"], ["deposits", "all"], ["deposits", "coding"], ["bankAccounts", "all"], ["paymentModes", "all"]]],   // BSU decision 25: Statement uploads, Bank lines; decision 38: Coding review
  ["GIRO", [["requests", "giroall"], ["contracts", "giro"]]],
  ["Master data", [["customers", "all"], ["contracts", "all"], ["costCentres", "all"], ["accountCodes", "all"], ["reconAccounts", "all"]]]   // CCI decision 20: one Contracts list (both categories); contacts and documents live on the customer
];

// ---------- list page ----------
export function listRows(table, filter) {
  const def = LISTS[table], q = W().q.trim().toLowerCase();
  const cols = def.colsFor ? def.colsFor(filter) : def.cols;
  let rows = (def.rows ? def.rows() : S[table]).filter(filterOf(table, filter)[1]);
  if (q) rows = rows.filter(r => def.text(r).toLowerCase().includes(q));
  rows = rows.slice().sort(def.sort);
  return { rows, html: rows.length ? rows.map(r => `<tr data-open="${def.openAs ? def.openAs(r) : `${table}:${r.id}`}" tabindex="0">${cols.map(c => `<td class="${c[2]}">${c[1](r)}</td>`).join("")}</tr>`).join("")
    : `<tr><td colspan="${cols.length}" class="empty">No records match.</td></tr>` };
}

function listMenu() {
  const m = W().main;
  return `<aside class="lp-menu" aria-label="Lists"${sn("WS-04")}>
    <div class="lm-head"><b>Lists</b><button type="button" class="iconbtn lm-close" data-lmtoggle aria-label="Hide lists">${icon("panel", 16)}</button></div>
    ${MENU.map(([g, items]) => `<div class="lm-group"><h3>${esc(g)}</h3>${items.map(([t, f]) => {
      const n = (LISTS[t].rows ? LISTS[t].rows() : S[t]).filter(LISTS[t].filters[f][1]).length, on = m.table === t && m.filter === f;
      return `<button type="button" class="lm-item" data-list="${t}:${f}" aria-current="${on}"><span>${esc(LISTS[t].filters[f][0])}</span><span class="count">${n}</span></button>`; }).join("")}</div>`).join("")}
  </aside>`;
}

export function listPage(table, filter) {
  const open = W().lmOpen ?? (window.innerWidth >= 760);
  return `<div class="lp${open ? "" : " lm-closed"}"${sn("WS-16")}>${open ? listMenu() : ""}${listView(table, filter, open)}</div>`;
}

function listView(table, filter, menuOpen) {
  const def = LISTS[table], t = TABLES[table];
  const { rows, html } = listRows(table, filter);
  const cols = def.colsFor ? def.colsFor(filter) : def.cols, formList = table === "requests" ? REQ_FORM_LISTS.find(l => l.filter === filter) : null;
  // AR requests: the filter bar shows only the menu's lists (owner 2026-11-12: other AR request categories removed)
  const dyn = !def.filters[filter] && filterOf(table, filter) !== def.filters.all ? [[filter, filterOf(table, filter)]] : [];   // BSU decision 23: one upload's lines
  const segFilters = dyn.length ? [...Object.entries(def.filters), ...dyn] : def.menuOnly ? Object.entries(def.filters).filter(([k]) => k === filter || REQ_FORM_LISTS.some(l => l.filter === k)) : Object.entries(def.filters);
  return `<div class="page">
    <div class="pagehead"><div class="ph-l">${menuOpen ? "" : `<button type="button" class="btn small" data-lmtoggle>${icon("list", 15)} Lists</button>`}<div><h1 class="pt">${esc(t.plural)}</h1><p class="psub">${esc(filterOf(table, filter)[0])} · <span id="listCount">${rows.length}</span> record${rows.length === 1 ? "" : "s"}</p></div></div>
      ${def.newable ? `<button type="button" class="btn primary" data-new="${table}"${sn(`UA-${CODE[table]}-new`)}>New</button>` : formList?.newable ? `<button type="button" class="btn primary" data-new="requests" data-prefill-form="${esc(formList.form)}"${sn(formList.newable)}>New</button>` : ""}</div>
    <div class="listbar">
      <div class="seg" role="group" aria-label="Filter">${segFilters.map(([k, [l]]) => `<button type="button" data-list="${table}:${k}" aria-pressed="${k === filter}">${esc(l)}</button>`).join("")}</div>
      <label class="listq">${icon("search", 15)}<input type="search" id="listQ" value="${esc(W().q)}" placeholder="Search in list" aria-label="Search in list"></label>
    </div>
    ${table === "deposits" && CODING_FILTERS.includes(filter) ? setCodingBar(rows) : ""}
    <div class="panel"${sn(formList ? formList.note : `LST-${CODE[table]}`)}><div class="tablewrap"><table class="list"><thead><tr>${cols.map(c => { const tf = c[3] && !c[3].startsWith("=") ? t.fields.find(f => f.key === c[3]) : null;   // a field's tooltip also shows on its list column
      return `<th class="${c[2]}"${c[3] ? sn(c[3].startsWith("=") ? c[3].slice(1) : `${CODE[table]}.${tf?.name}`) : ""}>${esc(c[0])}${tf?.tooltip ? ` <span class="ftip" tabindex="0" role="img" aria-label="${esc(tf.tooltip)}" data-tip="${esc(tf.tooltip)}">i</span>` : ""}</th>`; }).join("")}</tr></thead>
      <tbody id="listBody">${html}</tbody></table></div></div>
  </div>`;
}

const opts = (ref, v) => `<option value="">-- None --</option>${(ref === "accountCodes" ? S.accountCodes.filter(a => a.active || a.id === v).map(a => [a.id, `${a.code} · ${a.name}`]) : S.costCentres.filter(c => c.active || c.id === v).map(c => [c.id, `${c.code} · ${c.name}`])).map(([k, l]) => `<option value="${esc(k)}"${k === v ? " selected" : ""}>${esc(l)}</option>`).join("")}`;
/** Set coding on the Coding review list: one account code and cost centre for the unmatched part of every line shown. */
export function setCodingBar(rows) {
  const n = rows.filter(p => codingOf(p).rem > 0).length, sc = S.ui.setCoding || {};
  return `<div class="panel setcoding"${sn("UA-DEP-setcoding")}><div class="row start" style="flex-wrap:wrap;gap:8px;padding:10px 12px">
    <b>Set coding</b><span class="muted small">for the unmatched part of the ${n} line${n === 1 ? "" : "s"} shown (search to narrow, e.g. INTEREST)</span>
    <select id="scAcct" aria-label="Account code" style="max-width:100%">${opts("accountCodes", sc.accountCode)}</select><select id="scCost" aria-label="Cost centre" style="max-width:100%">${opts("costCentres", sc.costCentre)}</select>
    <button type="button" class="btn small primary" data-setcoding="1"${n ? "" : " disabled"}>Apply to ${n} line${n === 1 ? "" : "s"}</button></div></div>`;
}

export { MENU, CODING_FILTERS, acCode, ccCode, vaseLink, allocRows, itemChip, W };
