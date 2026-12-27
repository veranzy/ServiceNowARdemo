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
import { allocate, candidateList, depositCandidates, targetById } from "../matching.js";
import { codingOf, invLinesOf, planTags } from "../gltags.js";
import { reqCustName, custName, ctrNo, daysLabel, fieldHtml, icon, initials, invChip, invMoney, meterRow, depositChip, depositMoney, refLink, relatedTable, reqChip, sn } from "./common.js";

const W = () => S.ui.ws;
const mine = r => r.assignedTo === me()?.id;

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
const acCode = id => S.accountCodes.find(a => a.id === id)?.code || "", ccCode = id => S.costCentres.find(c => c.id === id)?.code || "";
const CODING_FILTERS = ["coding", "needs_coding", "part_coded", "coded"];
/** BSU decision 39: the vase an allocation fills (invoice line or collection item; Cash Bail: the case). */
const vaseLink = a => { if (a.invLineId) { const l = S.invLines.find(x => x.id === a.invLineId), i = S.invoices.find(x => x.id === a.invoiceId); return `${refLink("invoices", a.invoiceId, i?.number)} · ${refLink("invLines", a.invLineId, `line ${l?.seq ?? "?"}`)}`; }
  if (a.colItemId) { const c = S.colItems.find(x => x.id === a.colItemId); return `${refLink("colItems", a.colItemId, c?.number)} <span class="chip c-neutral">${esc(recById("requests", a.requestId)?.number || "")}</span>`; }
  return a.requestId ? `${refLink("requests", a.requestId, recById("requests", a.requestId)?.number)} <span class="chip c-neutral">Cash Bail</span>` : refLink("invoices", a.invoiceId); };
const allocRows = test => { const out = []; for (const [pid, m] of Object.entries(S.matches)) { if (!m || m.status !== "accepted") continue; for (const a of m.allocations) if (test(a, pid)) out.push({ pid, a, m }); } return out; };
const itemChip = x => `<span class="chip ${x.state === "closed_complete" ? "c-ok" : x.state === "closed_incomplete" ? "c-bad" : x.state === "work_in_progress" ? "c-accent" : "c-neutral"}">${esc(TABLES.colItems.fields.find(f => f.key === "state").choices.find(c => c[0] === x.state)?.[1] || x.state || "—")}</span>`;
const LISTS = {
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
    cols: [["Code", a => refLink("accountCodes", a.id, a.code), "", "code"], ["Description", a => esc(a.name), "wrap", "name"], ["GST / recovery treatment", a => esc(TABLES.accountCodes.fields.find(f => f.key === "treatment").choices.find(c => c[0] === a.treatment)?.[1] || "—"), "", "treatment"], ["Active", a => a.active ? "Yes" : "No", "", "active"]],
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
const giroChip = k => { const c = activeGiroCase(k); return c ? `<span class="chip c-ok">GIRO active</span> ${refLink("requests", c.id, c.number)}` : `<span class="chip c-neutral">Not active</span>`; };
const giroCaseChip = r => { const k = r.contractId ? ctrById(r.contractId) : null, cur = activeGiroCase(k);
  if (r.state === "closed_incomplete" || r.state === "cancelled") return reqChip(r);
  if (r.state !== "closed_complete") return r.contractId ? `<span class="chip c-neutral">Open</span>` : `<span class="chip c-warn">Contract to link</span>`;
  return cur?.id === r.id ? `<span class="chip c-ok">Active</span>` : reqChip(r); };
const ctrTypeChip = k => isShell(k) ? `<span class="chip c-warn">No contract</span>` : `<span class="chip c-neutral">Contract</span>`;
const ctrStatusChip = k => { const s = isShell(k) ? ["Open", "c-ok"] : ctrStatus(k); return `<span class="chip ${s[1]}">${s[0]}</span>`; };
const issuedOf = custId => S.invoices.filter(i => i.customerId === custId && i.state === "issued");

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

// ---------- shell ----------
function mainLabel() {
  const m = W().main;
  if (m.kind === "home") return "Home";
  if (m.kind === "bsu") return "Bank statement upload";
  if (m.kind === "depid") return String(m.id).split("~")[0];   // BSU decision 34: the key is ID~account~mode
  return `${TABLES[m.table].plural}: ${filterOf(m.table, m.filter)[0]}`;
}

function tabLabel(t) {
  if (t.id.startsWith("new")) return t.table === "requests" && t.vals?.form ? `New ${t.vals.form} case` : `New ${TABLES[t.table].label.toLowerCase()}`;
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

function listPage(table, filter) {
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

/** BSU decision 35: Remove for one allocation (pid + its position), with a confirm step. */
export const rmCell = (pid, idx) => { const k = `${pid}|${idx}`;
  return S.ui.rmAlloc === k ? `<span class="row start nowrap"><button type="button" class="btn small bad" data-rmok="${esc(k)}"${sn("UA-ALC-remove")}>Confirm remove</button><button type="button" class="btn small" data-rmkeep="1">Keep</button></span>`
    : `<button type="button" class="btn small" data-rmalloc="${esc(k)}"${sn("UA-ALC-remove")}>Remove</button>`; };
const idxOf = (pid, a) => S.matches[pid]?.allocations.indexOf(a) ?? -1;

// ---------- BSU decision 28: Deposit ID page (lines first; match per line or by the Deposit ID total) ----------
function depIdPage(m) {
  const g = depositGroups().find(x => x.id === m.id);
  if (!g) return `<div class="page"><p class="empty">Deposit ID ${esc(String(m.id).split("~")[0])} isn't here. Uploads made during a demo last only until the page reloads.</p><button type="button" class="btn" data-list="uploads:all">Statement uploads</button></div>`;
  const a = acctById(g.bankAccountId), allocs = g.lines.flatMap(p => (S.matches[p.id]?.status === "accepted" ? S.matches[p.id].allocations : []).map(x => ({ p, a: x })));
  const pseudo = { id: "g", amount: g.unmatched, payer: g.lines[0].payer, reference: g.lines.map(p => p.reference).join(" "), bankAccountId: g.bankAccountId, date: g.statementDate };
  const sug = g.unmatched > 0 ? candidateList(pseudo, null).slice(0, 10) : [];
  const tabs = [
    rt("Lines", "deposits", g.lines, [["Payer", p => refLink("deposits", p.id, p.payer || "—")], ["Reference", p => `<span class="mono small">${esc(p.reference || "—")}</span>`, "wrap"],
      ["Amount", p => fmt(p.amount), "num"], ["Unmatched", p => fmt(depositMoney(p).unapplied), "num"], ["Match", p => depositChip(p)], ["Coding", p => codingChip(p)]],   // BSU decision 36: the Payer link opens the bank line; decision 38: coding
      { id: "RL-DEPID-LINES" }),
    future(rt("Suggested matches", "invoices", sug, [["Invoice or case", x => tgtLink(x.i)], ["Customer", x => esc(x.i.customer || "—")], ["Open", x => fmt(x.st.open), "num"], ["Why suggested", x => whyChips(x.sg, x.i)],
      ["", x => `<button type="button" class="btn small" data-dmatch="${esc(g.id)}|${x.i.id}"${sn("UA-DEPID-match")}>Match total</button>`]],
      { id: "RL-DEPID-SUG", intro: FUTURE_NOTE, empty: g.unmatched > 0 ? "No open invoices or Collections cases." : "All lines of this Deposit ID are matched." })),
    rt("Allocations", "allocations", allocs, [["Bank line", x => refLink("deposits", x.p.id, x.p.payer || "—")], ["Invoice or case", x => { const t = targetById(x.a.invoiceId || x.a.requestId); return t ? tgtLink(t) : "—"; }],
      ["Allocation value", x => fmt(x.a.amount), "num"], ["", x => rmCell(x.p.id, idxOf(x.p.id, x.a))]], { id: "RL-DEPID-ALC", intro: allocDelta(g.total, allocs) }),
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
    ["5. Invoice details", ["title", "attnName", "attnEmail", "perPeriod", "invoiceTiming", "expediteReason", "poNumber", "needItems"], isI],
    ["6. Customer documents", ["docContract", "docAcra", "docBillingForm", "details"], isI],
    // AR-ix form view (portal: PT-44, PT-32, PT-33, PT-46; AR-ix decisions 17–21)
    ["2. Select Customer", ["customerId"], isIx],
    ["3. Select Contract", ["contractOption", "contractId"], isIx],
    ["4. GIRO details", ["giroType", "giroEnd", "giroPurpose", "giroReference", "giroPurposeOther", "giroStart", "applicantName", "applicantEmail", "applicantMobile", "giroRemarks",
      "carplate", "giroLocation", "giroAmount"], isIx],
    ["5. Attachments", ["@attachments"], isIx],
    // Collections form view (D30, portal: PT-49, PT-50); the rest of the form is to be defined
    ["2. Collection type", ["colType"], isCol],
    ["3. Collection Details", ["colDate", "colRef", "colCategory", "ar5Date", "ar5Receipt", "bailAmount", "bailAccountCode", "bailCostCentre", "bailorName", "ibCase",
      "caseStatus", "ar5RefundTo", "accusedName", "ar5Forfeit", "ar5CourtOrder", "ar5RefundS", "ar5Invest", "ar5Refund", "colRemarks"], isCol],
    ["4. Supporting Documents", ["@attachments"], isCol],
    // AR-ii form view (portal: PT-65, PT-66, PT-67); the rows are the AR2 tasks tab
    ["2. Reason for Refund", ["urgentReason"], isAR2],
    ["3. Supporting documents", ["@attachments"], isAR2],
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
  refundTasks: [["AR2 task", ["number", "requestId", "seq", "collectionRef", "reason", "amount", "caseRef", "payee", "nonSgd", "state", "assignedTo"]]],
  ar10Tasks: [["AR10 task", ["number", "requestId", "seq", "payee", "amount", "state", "assignedTo"]]],
  lines: [["Billing line", ["number", "requestId", "contractId", "seq", "amount", "gstApplicable", "gst", "total", "lpiRate", "accountCode", "costCenter"]]],   // CCI decision 23: PT-43 columns
  invoices: [["Invoice", ["customerId", "contractId", "desc", "amount", "date", "approvalDate", "due"]], ["Source", ["state", "requestId", "scheduleId", "periodDate"]]],
  allocations: [["Allocation", ["depositId", "invoiceId", "invLineId", "requestId", "colItemId", "amount", "reason"]]],   // BSU decision 39: the vase (invoice line or collection item)
  colItems: [["Collection item", ["number", "requestId", "itemType", "seq", "collectionType", "desc", "caseNumber", "caseStatus", "amount", "state", "assignedTo"]], ["Coding", ["accountCode", "accountCodeOther", "costCentre"]]],   // AR-iii decision 27   // BSU decision 21: New allocation form
  invLines: [["Invoice line", ["invoiceId", "seq", "desc", "amount", "accountCode", "costCentre"]], ["GST", ["gst", "gstCoding", "gstAccountCode", "gstCostCentre", "total"]], ["Source", ["lineId"]]],   // CCI decision 26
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
  accountCodes: [["Account code", ["code", "name", "treatment", "active"]]],
  contacts: [["Billing contact", ["customerId", "requestor", "department", "name", "email", "phone", "address", "requestId", "active"]]],
  documents: [["Customer document", ["number", "customerId", "requestor", "docType", "fileName", "contractId", "department", "requestId", "received"]]],
  schedules: [["Billing schedule", ["number", "contractId", "customerId", "department", "desc", "frequency", "amount", "firstDate", "lastDate", "firstAmount", "lastAmount", "requestId"]]],
};
/** Fields AR can't edit on the workspace form (set by the portal or by UI actions). */
const RO = { requests: ["form", "customerId", "contractId", "newCustomer", "newCustName", "newCustUen", "newCustAddress", "billToName", "billToEmail", "billToPhone", "billToAddress", "contractOption", "newCtrType", "newCtrNumber", "newCtrRef", "newCtrPo", "newCtrTitle", "newCtrStart", "newCtrEnd", "newCtrValue", "newCtrCycle", "newCtrCycleOther", "newCtrInvDate", "newCtrTerms", "newCtrTermsOther", "newCtrProrate", "newCtrProFirst", "newCtrProLast", "giroType"], lines: ["lineType"] };

function editable(table, rec) {
  if (table === "requests") return REQ_OPEN.includes(rec.state);
  if (table === "invoices") return rec.state === "draft";
  if (table === "deposits" || table === "uploads" || table === "documents") return false;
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
    const matched = Object.values(S.matches).filter(m => m && m.status === "accepted").flatMap(m => m.allocations).filter(a => a.requestId === rec.id).reduce((s, a) => s + a.amount, 0);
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
    ws = [w("Amount", `SGD ${fmt(rec.amount)}`), w("Matched", `SGD ${fmt(m.applied)}`, "", bar(m.applied, rec.amount, "var(--ok)")), w("Unmatched", `<span class="${m.unapplied ? "bad" : ""}">SGD ${fmt(m.unapplied)}</span>`),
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
const LINE_COLS = [["Item number", l => refLink("lines", l.id, String(l.seq ?? l.number))], ["Amount (w/o GST)", l => fmt(l.amount), "num"], ["GST", l => l.gstApplicable === "no" ? "No" : "Yes"],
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
/** Aging bucket of an issued, open invoice (#10 E10.11), as on the landing page: Current, 1–30 … 90+ days past due. */
export function agingOf(i) {
  if (i.state !== "issued" || invMoney(i).open <= 0) return "—";
  const d = Math.round((today - new Date(i.due + "T00:00:00")) / DAY);
  return d <= 0 ? "Current" : d <= 30 ? "1–30" : d <= 60 ? "31–60" : d <= 90 ? "61–90" : "90+";
}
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
  const m = S.matches[rec.id], rows = depositMoney(rec).unapplied > 0 ? candidateList(rec, m).slice(0, 10) : [];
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
      ["Amount", x => fmt(x.amount), "num"], ["Amount due", x => fmt(vaseDue(x)), "num"], ["State", x => itemChip(x)]], { id: "RL-REQ-CLI" })] : [];
    const rows = allocRows(a => a.requestId === rec.id);
    return [...itemTab, rt("BSU deposits matched", "allocations", rows, [["BSU deposit", x => refLink("deposits", x.pid, recById("deposits", x.pid)?.number)], ["Payer", x => esc(recById("deposits", x.pid)?.payer || "")], ["Collection item", x => vaseLink(x.a)], ["Allocation value", x => fmt(x.a.amount), "num"], ["Note", x => esc(x.m.reason || ""), "wrap"], ["", x => rmCell(x.pid, idxOf(x.pid, x.a))]], { id: "RL-REQ-ALC", intro: allocDelta(rec.amount || 0, rows), actions: REQ_OPEN.includes(rec.state) && invoiceState(targetById(rec.id)).open > 0 ? newAllocBtn(`requests:${rec.id}`, "UA-REQ-newalloc") : "" }), targetSuggestions(rec, "RL-REQ-SUG")];
  }
  // BSU decision 39: an invoice line or a collection item lists the allocations that fill it
  if (table === "invLines" || table === "colItems") {
    const k = table === "invLines" ? "invLineId" : "colItemId", rows = allocRows(a => a[k] === rec.id), total = table === "invLines" ? rec.total || 0 : rec.amount || 0;
    const parent = table === "invLines" ? recById("invoices", rec.invoiceId) : null, can = table === "invLines" ? parent?.state === "issued" && vaseDue(rec) > 0 : vaseDue(rec) > 0;
    return [rt("Allocations", "allocations", rows, [["BSU deposit", x => refLink("deposits", x.pid, recById("deposits", x.pid)?.number)], ["Payer", x => esc(recById("deposits", x.pid)?.payer || "")], ["Allocation value", x => fmt(x.a.amount), "num"], ["", x => rmCell(x.pid, idxOf(x.pid, x.a))]],
      { id: table === "invLines" ? "RL-IVL-ALC" : "RL-CLI-ALC", intro: allocDelta(total, rows), actions: can ? newAllocBtn(`${table}:${rec.id}`, table === "invLines" ? "UA-IVL-newalloc" : "UA-CLI-newalloc") : "" })];
  }
  if (table === "requests" && isImp(rec)) return [];   // D36: no billing lines, invoices or tasks
  if (table === "requests" && isWs(rec)) return [];   // D35: workspace-created forms have no related lists
  if (table === "requests" && isAR2(rec)) {   // AR-ii decisions 6, 7: reason rows (summary) and AR2 tasks (from the Excel)
    const rs = S.refundReasons.filter(x => x.requestId === rec.id).sort((a, b) => a.seq - b.seq), ts = S.refundTasks.filter(x => x.requestId === rec.id).sort((a, b) => a.seq - b.seq);
    return [rt("AR2 tasks", "refundTasks", ts, [["Number", x => refLink("refundTasks", x.id, x.number)], ["S/N", x => String(x.seq), "num"], ["Collection reference No. (e.g. Reciept No.)", x => esc(x.collectionRef || "—")],
      ["Refund Reason", x => esc(x.reason || "—"), "wrap"], ["Amount ($)", x => fmt(x.amount), "num"], ["Case Reference No. (if applicable)", x => esc(x.caseRef || "—")], ["Name of Payee", x => esc(x.payee || "—")],
      ["If amount for refund is not in SGD (if applicable)", x => esc(x.nonSgd || "—")], ["State", x => taskChip("refundTasks", x)], ["Assigned to", x => esc(userById(x.assignedTo)?.name || "—")]], { id: "RL-REQ-RFT", empty: "No Excel rows were processed for this case." }),
      rt("Reason for Refund", "refundReasons", rs, [["Row", x => String(x.seq), "num"], ["Reason for Refund", x => esc(choiceLabel("refundReasons", "reason", x.reason))], ["No. of cases registered", x => esc(x.casesCount), "num"]], { id: "RL-REQ-RFR" })];
  }
  if (table === "requests" && isAR10(rec)) {   // AR-x decisions 2, 3: AR10 tasks (from the Excel) and the form's payee rows
    const ps = S.ar10Payees.filter(x => x.requestId === rec.id).sort((a, b) => a.seq - b.seq), ts = S.ar10Tasks.filter(x => x.requestId === rec.id).sort((a, b) => a.seq - b.seq);
    return [rt("AR10 tasks", "ar10Tasks", ts, [["Number", x => refLink("ar10Tasks", x.id, x.number)], ["S/N", x => String(x.seq), "num"], ["Name of Beneficiary /Vendor", x => esc(x.payee || "—")], ["Amount (SGD)", x => fmt(x.amount), "num"],
      ["On the form", x => onFormChip(x)], ["State", x => taskChip("ar10Tasks", x)], ["Assigned to", x => esc(userById(x.assignedTo)?.name || "—")]], { id: "RL-REQ-PYT", empty: "No Excel rows were processed for this case." }),
      rt("Payee and amount", "ar10Payees", ps, [["Row", x => String(x.seq), "num"], ["Name of Beneficiary /Vendor", x => esc(x.payee)], ["Amount (SGD)", x => fmt(x.amount), "num"],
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
        : `<tr><td>${esc(p.date)}</td><td><span class="chip ${p.status === "Invoiced" ? "c-ok" : p.status === "Due" ? "c-warn" : "c-neutral"}">${p.status}</span></td><td>${p.inv ? `${refLink("invoices", p.inv.id, p.inv.number)} ${invChip(p.inv)}` : "—"}</td><td class="num">${fmt(p.inv ? p.inv.amount : (() => { const ds = periodDates(rec.frequency, rec.firstDate, rec.lastDate); return periodAmounts(rec, ds)[ds.indexOf(p.date)] ?? rec.amount; })())}</td>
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
      ds.forEach((date, ix) => per.push({ sch, date, amount: am[ix] ?? sch.amount, inv: S.invoices.find(i => i.scheduleId === sch.id && i.periodDate === date && i.state !== "cancelled") })); }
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
    for (const [pid, m] of Object.entries(S.matches)) { if (!m || m.status === "rejected") continue;
      for (const a of m.allocations) if ((table === "invoices" && a.invoiceId === rec.id) || (table === "deposits" && pid === rec.id)) rows.push({ pid, a, m }); }
    const cols = table === "invoices"
      ? [["BSU deposit", x => refLink("deposits", x.pid, recById("deposits", x.pid)?.number)], ["Payer", x => esc(recById("deposits", x.pid)?.payer || "")], ["Invoice line", x => vaseLink(x.a)], ["Allocation value", x => fmt(x.a.amount), "num"], ["Note", x => esc(x.m.reason || ""), "wrap"], ["", x => x.m.status === "accepted" ? rmCell(x.pid, idxOf(x.pid, x.a)) : ""]]
      : [["Invoice line or collection item", x => vaseLink(x.a)], ["Customer", x => esc(x.a.requestId ? custName(recById("requests", x.a.requestId)?.customerId) : recById("invoices", x.a.invoiceId)?.customer || "")], ["Allocation value", x => fmt(x.a.amount), "num"], ["Note", x => esc(x.m.reason || ""), "wrap"], ["", x => x.m.status === "accepted" ? rmCell(x.pid, idxOf(x.pid, x.a)) : ""]];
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
const opts = (ref, v) => `<option value="">-- None --</option>${(ref === "accountCodes" ? S.accountCodes.filter(a => a.active || a.id === v).map(a => [a.id, `${a.code} · ${a.name}`]) : S.costCentres.filter(c => c.active || c.id === v).map(c => [c.id, `${c.code} · ${c.name}`])).map(([k, l]) => `<option value="${esc(k)}"${k === v ? " selected" : ""}>${esc(l)}</option>`).join("")}`;
const tagState = st => `<span class="chip ${st === "confirmed" ? "c-ok" : "c-warn"}">${st === "confirmed" ? "Confirmed" : "Proposed"}</span>`;
const SRC = Object.fromEntries(TABLES.glTags.fields.find(f => f.key === "sourceType").choices);
/** Coding tab on the bank line: its GL tags (from the matches), the unmatched part, Add row, Rebuild from matches, Confirm coding. */
function codingTab(p) {
  const c = codingOf(p), id = p.id, rows = c.tags;
  const sel = (attr, ref, v, lab) => `<select data-${attr} aria-label="${esc(lab)}">${opts(ref, v)}</select>`;
  const body = rows.map(t => `<tr><td>${esc(t.label || SRC[t.sourceType])}<span class="desc">${esc(SRC[t.sourceType])}${t.edited && t.sourceType !== "manual" ? " · edited" : ""}</span></td>
      <td>${sel(`glt="${t.id}:accountCode"`, "accountCodes", t.accountCode, "Account code")}</td><td>${sel(`glt="${t.id}:costCentre"`, "costCentres", t.costCentre, "Cost centre")}</td>
      <td class="num">${t.sourceType === "manual" ? `<input type="number" step="0.01" min="0" inputmode="decimal" data-glt="${t.id}:amount" value="${t.amount ? (t.amount / 100).toFixed(2) : ""}" aria-label="Amount" style="width:7.5em">` : `<span class="mono">${fmt(t.amount)}</span>`}</td>
      <td>${tagState(t.state)}</td><td>${t.sourceType === "manual" ? `<button type="button" class="linkish small" data-gldel="${t.id}">Remove</button>` : ""}</td></tr>`).join("");
  const rem = c.rem > 0 ? `<tr><td>Unmatched part<span class="desc">${c.rc.fromMode ? "Payment mode default" : S.remCoding[id] ? "Coded by AR" : "No payment mode default"}</span></td>
      <td>${sel(`glrem="${id}:accountCode"`, "accountCodes", c.rc.accountCode, "Account code, unmatched part")}</td><td>${sel(`glrem="${id}:costCentre"`, "costCentres", c.rc.costCentre, "Cost centre, unmatched part")}</td>
      <td class="num"><span class="mono">${fmt(c.rem)}</span></td><td>${tagState(c.rc.state)}</td><td></td></tr>` : "";
  const over = c.rem < 0 ? `<p class="notice err small">The GL tags add up to SGD ${fmt(-c.rem)} more than the bank line. Lower an added row.</p>` : "";
  const html = `<section class="rel"${sn("RL-DEP-GLT")}><header><h3>Coding <span class="count">${rows.length}</span></h3>
      <span class="row start nowrap"><button type="button" class="btn small" data-gladd="${id}"${sn("UA-GLT-add")}>Add row</button><button type="button" class="btn small" data-glrebuild="${id}"${sn("UA-GLT-rebuild")}>Rebuild from matches</button><button type="button" class="btn small primary" data-glconfirm="${id}"${sn("UA-GLT-confirm")}>Confirm coding</button></span></header>
    <p class="small"${sn("GLT-METER")}>Coded <b>SGD ${fmt(c.coded)}</b> of SGD ${fmt(p.amount)} ${codingChip(p)}</p>${meterRow("", c.coded, p.amount, "var(--ok)")}${over}
    <div class="tablewrap"><table><thead><tr><th>Source</th><th>Account code</th><th>Cost centre</th><th class="num">Amount</th><th>State</th><th></th></tr></thead>
    <tbody>${body}${rem}${!body && !rem ? `<tr><td colspan="6" class="empty small">Nothing to code.</td></tr>` : ""}</tbody></table></div>
    <p class="muted small">GL tags are made when a match is saved, from the invoice lines or the Collections case's lines (GST split per line). Rows from matches change only when you rebuild them. Changing a code sets the row back to Proposed.</p></section>`;
  return sec("RL-DEP-GLT", "Coding", rows.length, html);
}
/** BSU decision 38: GL tag preview on the New allocation form (what Save will create). */
function glPreview(v) {
  const p = recById("deposits", v.depositId), t = (v.invoiceId || v.requestId) && targetById(v.invoiceId || v.requestId);
  if (!p || !t) return `<section class="rel"${sn("ALC-GLPREV")}><header><h3>GL tags</h3></header><p class="muted small">Choose the BSU deposit and an invoice or Collection case to see the GL tags this match will create.</p></section>`;
  const vase = v.invLineId ? S.invLines.find(x => x.id === v.invLineId) : v.colItemId ? S.colItems.find(x => x.id === v.colItemId) : null;   // BSU decision 39
  if (!vase && !(v.requestId && recById("requests", v.requestId)?.colCategory === "cash_bail")) return `<section class="rel"${sn("ALC-GLPREV")}><header><h3>GL tags</h3></header><p class="muted small">Choose the ${v.invoiceId ? "invoice line" : "collection item"} to see the GL tags this match will create.</p></section>`;
  const amt = typeof v.amount === "number" && v.amount > 0 ? v.amount : Math.min(depositMoney(p).unapplied, vase ? vaseDue(vase) : invoiceState(t).open);
  const tags = planTags({ invoiceId: v.invoiceId, invLineId: v.invLineId, requestId: v.requestId, colItemId: v.colItemId, amount: amt });
  return `<section class="rel"${sn("ALC-GLPREV")}><header><h3>GL tags this match will create <span class="count">${tags.length}</span></h3></header>
    <div class="tablewrap"><table><thead><tr><th>Source</th><th>Account code</th><th>Cost centre</th><th class="num">Amount</th></tr></thead><tbody>
    ${tags.map(x => `<tr><td>${esc(x.label)}<span class="desc">${esc(SRC[x.sourceType])}</span></td><td>${esc(acCode(x.accountCode) || "—")}</td><td>${esc(ccCode(x.costCentre) || "—")}</td><td class="num mono">${fmt(x.amount)}</td></tr>`).join("") || `<tr><td colspan="4" class="empty small">No tags.</td></tr>`}
    </tbody><tfoot><tr><th colspan="3">Total</th><td class="num mono">${fmt(tags.reduce((s, x) => s + x.amount, 0))}</td></tr></tfoot></table></div>
    <p class="muted small">Split over the source lines in proportion to their amounts. GST follows each invoice line's GST coding. You can change codes on the bank line's Coding tab after saving.</p></section>`;
}
/** Set coding on the Coding review list: one account code and cost centre for the unmatched part of every line shown. */
function setCodingBar(rows) {
  const n = rows.filter(p => codingOf(p).rem > 0).length, sc = S.ui.setCoding || {};
  return `<div class="panel setcoding"${sn("UA-DEP-setcoding")}><div class="row start" style="flex-wrap:wrap;gap:8px;padding:10px 12px">
    <b>Set coding</b><span class="muted small">for the unmatched part of the ${n} line${n === 1 ? "" : "s"} shown (search to narrow, e.g. INTEREST)</span>
    <select id="scAcct" aria-label="Account code" style="max-width:100%">${opts("accountCodes", sc.accountCode)}</select><select id="scCost" aria-label="Cost centre" style="max-width:100%">${opts("costCentres", sc.costCentre)}</select>
    <button type="button" class="btn small primary" data-setcoding="1"${n ? "" : " disabled"}>Apply to ${n} line${n === 1 ? "" : "s"}</button></div></div>`;
}

/** Billing hierarchy on the customer (D15): customer › contract / shell › billing lines › invoices or schedule. Invoices not raised from a line are listed under their contract. */

function recordPage(tab) {
  if (!tab) return `<div class="page empty">This record is no longer available.</div>`;
  const { table, id } = tab, def = TABLES[table];
  const isNew = id.startsWith("new");
  const rec = isNew ? (tab.draft ||= {}) : recById(table, id);
  if (!rec) return `<div class="page empty">This record was removed.</div>`;
  const canEdit = isNew || editable(table, rec);
  const vals = tab.vals || null;
  const shown = vals ? { ...rec, ...vals } : rec;
  const ro = isNew ? [] : RO[table] || [];   // a new record (e.g. a billing line added on the contract, #10) sets every field once
  // D35: a new AR request (workspace-created form) shows only its form's sections; its UI policies (showIf) apply and its mandatory fields are marked
  const ws = table === "requests" && isWs(shown), wsReq = ws ? wsMandatory(shown) : [];
  const stateChoices = table === "requests" && !ws ? def.fields.find(f => f.key === "state").choices.filter(c => !WS_ONLY_STATES.includes(c[0])) : undefined;   // AR-xi decision 9: Assigned only on AR-xi / AR-xvi
  const roExtra = ws && shown.autoCreated ? ["reconAcctType", "reconAccount", "bankReconAccount"] : [];   // AR-xi decision 11: the account from the master list is read-only
  const sections = LAYOUT[table].filter(([, , when]) => !when || (isNew && table !== "requests") || when(shown)).map(([title, keys]) => { if (keys[0] === "@attachments") return `<fieldset class="fsec"><legend>${esc(title)}</legend>${attList(rec)}</fieldset>`;
    const fs = keys.map(k => def.fields.find(f => f.key === k)).filter(Boolean).filter(f => !(isNew && f.readonly)).filter(f => (table === "requests" && !isCol(shown) && !ws) || fieldVisible(table, f, shown));
    return fs.length || table !== "requests" ? `<fieldset class="fsec"><legend>${esc(title)}</legend><div class="fgrid">${fs.map(f => fieldHtml(table, f, shown, { prefix: `f-${tab.key}`, readonly: !canEdit || ro.includes(f.key) || roExtra.includes(f.key) || (f.key === "substate" && shown.state !== "awaiting_requestor_info"), errors: tab.errors, vals: shown, mandatory: wsReq.includes(f.key) || undefined, placeholder: ws && f.type === "Choice" && !shown[f.key] ? "-- Choose --" : undefined, choices: f.key === "state" ? stateChoices : undefined })).join("")}</div></fieldset>` : ""; }).join("");
  const title = isNew ? (ws ? `New ${shown.form} case` : `New ${def.label.toLowerCase()}`) : displayOf(table, rec);
  const sub = table === "colItems" ? `${recById("requests", rec.requestId)?.number || ""} · row ${rec.seq}` : table === "invLines" ? `${recById("invoices", rec.invoiceId)?.number || ""} · line ${rec.seq}` : table === "requests" ? rec.title : table === "invoices" ? rec.desc : table === "contracts" ? rec.title : table === "deposits" ? `${rec.payer} · ${acctLabel(acctById(rec.bankAccountId))}`
    : table === "uploads" ? `${acctLabel(acctById(rec.bankAccountId))} · statement ${rec.statementDate}` : table === "bankAccounts" ? rec.name
    : table === "schedules" ? rec.desc : table === "lines" ? rec.desc : table === "refundTasks" || table === "ar10Tasks" ? `${recById("requests", rec.requestId)?.number || ""} · S/N ${rec.seq}` : table === "contacts" ? `${custName(rec.customerId)} · ${rec.department}` : table === "documents" ? `${custName(rec.customerId)} · ${DOC_LABEL[rec.docType]}` : rec.parent ? `Part of ${rec.parent}` : "";
  // Horizon record page: header (title, presence, UI action bar, label-value pairs) › ribbon › resizable pane (record tabs | contextual side bar)
  const tabs = table === "uploads" && !isNew ? [...related(table, rec), { key: "details", label: "Details" }, historyTab(table, rec)]   // BSU decision 24: lines first
    : [{ key: "details", label: "Details" }, ...(isNew ? [] : [...related(table, rec), historyTab(table, rec)])];
  const cur = tabs.find(x => x.key === tab.sub) || tabs[0];
  const view = table === "requests" ? `<div${sn(isXi(shown) ? "REQ-FV-ARXI" : isXvi(shown) ? "REQ-FV-ARXVI" : isIx(rec) ? "REQ-FV-ARIX" : isCol(rec) ? "REQ-FV-COL" : isAR2(rec) ? "REQ-FV-AR2" : isAR10(rec) ? "REQ-FV-AR10" : isRecoup(rec) ? "REQ-FV-ARXIII" : isReconImp(rec) ? "REQ-FV-ARXIV" : "REQ-FV-ARI")}>${sections}</div>` : sections;
  const form = `<form class="rform" data-rform="${esc(tab.key)}" novalidate${sn(`FRM-${CODE[table]}`)}>${view}</form>${table === "allocations" && isNew ? glPreview(shown) : ""}`;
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
