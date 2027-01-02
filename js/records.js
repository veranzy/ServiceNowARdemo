// Record lifecycle: AR request cases, invoices, journal entries, numbering, generic save.
// Each function mirrors a ServiceNow UI action or business rule (named in the comments).
import { companyById, ctrById, custById, invoiceUse, vaseDue, withCompany } from "./ledger.js";
import { CONTRACT_CATEGORIES, DOC_TYPES, FREQUENCIES, GIRO_PURPOSES, GIRO_TYPES, GST_RATE, TABLES, clearHidden, NO_CUSTOMER_BILLING, IMPREST_ACCOUNTS, IMPREST_NAMES, RECON_SPS_DEPTS, WS_FORMS, RECON_REMINDER_DAYS } from "./schema.js";
import { matchOf, withoutAlloc } from "./allocations.js";
import { allocate, amendAllocation, remainingToApply } from "./matching.js";
import { codingBlock, codingRows, makeInvoiceLines } from "./gltags.js";
import { S } from "./state.js";
import { gstCalc } from "./schema.js";
import { addDays, cents, isoToday, today, uid } from "./util.js";

export const userById = id => S.users.find(u => u.id === id);
export const me = () => S.users.find(u => u.id === (S.ui.persona === "ar" ? "u_ar1" : "u_pm1"));
export const reqById = id => S.requests.find(r => r.id === id);
export const depositById = id => S.deposits.find(p => p.id === id);

export function recById(table, id) {
  return (S[table] || []).find(r => r.id === id);
}

export function displayOf(table, rec) {
  if (!rec) return "";
  if (table === "users") return rec.name;
  if (table === "bankAccounts") return `${{ MB: "Marina", OB: "Orchard", US: "Union Straits" }[rec.bank]} · ${rec.number}`;
  const d = TABLES[table].display; return String(rec[d === "name" ? "name" : d] ?? rec.number ?? "");   // e.g. account codes and cost centres show their code
}

/** Auto-number like ServiceNow number maintenance: prefix + zero-padded counter. */
/** System Contract ID (CCI 2026-11-16): CTR0001001, CTR0001002 … on every contract and No contract record, in creation order. */
export function assignContractIds() {
  let max = S.contracts.reduce((m, k) => Math.max(m, +(String(k.ctrId || "").replace(/\D/g, "")) || 0), 1000);
  for (const k of S.contracts) if (!k.ctrId) k.ctrId = "CTR" + String(++max).padStart(7, "0");
}
/** Days to the due date: the contract's payment terms (CCI decision 18: customers no longer hold terms). */
export const termsDays = k => k?.terms || 30;
export function nextNumber(table) {
  const list = S[table];
  if (table === "invoices") {
    let max = 0, prefix = "INV-";
    for (const i of list) { const m = String(i.number).match(/^(.*?)(\d+)$/); if (m && +m[2] > max) { max = +m[2]; prefix = m[1]; } }
    return prefix + String(max + 1).padStart(5, "0");
  }
  const prefix = TABLES[table].prefix;
  const max = list.reduce((mx, r) => Math.max(mx, +(String(r.number || "").replace(/\D/g, "")) || 0), 1000);
  return prefix + String(max + 1).padStart(7, "0");
}

export const REQ_STATE = Object.fromEntries(TABLES.requests.fields.find(f => f.key === "state").choices);
export const REQ_OPEN = ["new", "assigned", "work_in_progress", "awaiting_requestor_info"];   // assigned: AR-xi / AR-xvi only (AR-xi decision 9)
export const LINE_TYPE = { one_off: "One-off", recurring: "Recurring" };
export const DOC_LABEL = Object.fromEntries(DOC_TYPES);
const DOC_KEY = { contract: "docContract", acra: "docAcra", billing_form: "docBillingForm" };

// ---------- AR-i: customer documents, billing contacts ----------
export const contactFor = (customerId, department) => S.contacts.find(c => c.customerId === customerId && c.department === department);

// ---------- contracts: billing hierarchy customer › contract / shell › billing lines › invoices (D15) ----------
export const isShell = k => k?.contractType === "shell";
/** The customer's no-contract shell for a department (one per customer + department). */
export const shellFor = (customerId, department) => S.contracts.find(k => isShell(k) && k.customerId === customerId && k.department === department);
export const ctrLabel = k => !k ? "—" : isShell(k) ? `${k.number} · No contract (${k.department})` : `${k.number} · ${k.title}`;
/** The contract or shell an AR-i draft/request bills under, when it already exists. */
export function targetContract(d) {
  if (d.contractId) return ctrById(d.contractId);
  if (d.newCustomer || !d.customerId) return null;
  if (d.contractOption === "none") return shellFor(d.customerId, d.department) || null;
  return null;
}
/** Bill-to lives on the contract (D16): ask for it when the contract/shell has none yet, or the requester changes it. */
export const needBillTo = d => d.contractOption === "new" || (d.contractOption === "none" && !targetContract(d)?.billToName);
/** Contract-level proration amounts (first / last month), or null. */
export const contractPro = k => k?.prorate === "yes" ? { firstAmount: k.prorateFirst || 0, lastAmount: k.prorateLast || 0 } : null;
/** Proration that applies to an AR-i draft / request: the new contract's fields, or the existing contract's. */
/** Contract proration amounts follow the request's GST choice, like the amount per period (D40): without GST here, as in the request value. */
export const draftPro = d => { const p = draftProEntered(d); return p && { firstAmount: gstOfCase(d, p.firstAmount).net, lastAmount: gstOfCase(d, p.lastAmount).net }; };
const draftProEntered = d => d.contractOption === "new" ? (d.newCtrProrate === "yes" ? { firstAmount: d.newCtrProFirst || 0, lastAmount: d.newCtrProLast || 0 } : null)
  : d.contractOption === "existing" && d.contractId ? contractPro(ctrById(d.contractId)) : null;
/** Prefill an empty bill-to from the department's usual billing contact. */
export function prefillBillTo(d) {
  if (!needBillTo(d) || d.billToName) return;
  const c = !d.newCustomer && d.customerId && d.department ? contactFor(d.customerId, d.department) : null;
  if (c) Object.assign(d, { billToName: c.name, billToEmail: c.email, billToPhone: c.phone || "", billToAddress: c.address || "", billToPrefilled: true });
}

/** Which customer documents are already on file. contract/PO is per contract when one is chosen; billing form per department. */
export function docsOnFile(customerId, contractId, department) {
  const out = {};
  for (const [t] of DOC_TYPES) {
    out[t] = customerId ? S.documents.find(d => d.customerId === customerId && d.docType === t &&
      (t !== "contract" || !contractId || !d.contractId || d.contractId === contractId) && (t !== "billing_form" || d.department === department)) || null : null;
  }
  return out;
}

// ---------- General information (all AR forms, D19) ----------
const EMAIL_RE = /^[^@\s,;]+@[^@\s,;]+\.[^@\s,;]+$/;
export const ccEmails = s => String(s || "").split(/[,;\s]+/).map(x => x.trim()).filter(Boolean);
function generalInfoErrors(d, e) {
  if (!String(d.requesterName || "").trim()) e.requesterName = "Enter the requester's name.";
  if (!d.department) e.department = "Choose your department.";
  const bad = ccEmails(d.ccList).filter(x => !EMAIL_RE.test(x));
  if (bad.length) e.ccList = `Not a valid email: ${bad.join(", ")}. Separate emails with commas.`;
}
/** Portal: requests the user raised, was named requester of by AR (workspace-created forms, D35), or is on the CC list of (CC'd people can view the case). */
export const canViewReq = (r, u = me()) => r.requestedBy === u.id || r.requestedFor === u.id || ccEmails(r.ccList).map(x => x.toLowerCase()).includes(String(u.email || "").toLowerCase());

// ---------- AR-ix GIRO authorisation (AR-ix module) ----------
export const CONTRACT_CATEGORY = Object.fromEntries(CONTRACT_CATEGORIES);
export const GIRO_PURPOSE = Object.fromEntries(GIRO_PURPOSES), GIRO_TYPE = Object.fromEntries(GIRO_TYPES);
/** AR-i cases (form AR-i, or blank on older data): only these have billing lines and generate the 1st invoice. */
export const isARi = r => !r.form || r.form === "AR-i";
/** Collections form (AR-iii module, D30): General information, then the collection type. Shell until the owner gives the fields. */
/** Multi-row variable set checks: row count and each row's mandatory columns. */
function rowErrors(d, e, k, min, max) {
  const rs = d[k] || [];
  if (rs.length < min) e[k] = `Add at least ${min} row.`; else if (rs.length > max) e[k] = `No more than ${max} rows.`;
  rs.forEach((r, i) => { for (const f of TABLES[k].fields.filter(x => x.mandatory && x.inRow !== false && !["requestId", "seq"].includes(x.key))) {
    const v = r[f.key], bad = f.type === "Currency" ? !(v > 0) : f.type === "Integer" ? !(Number.isInteger(+v) && +v > 0) : !v;
    if (bad) e[`crow:${k}:${i}:${f.key}`] = f.type === "Currency" ? "Enter an amount greater than zero." : f.type === "Integer" ? "Enter a whole number greater than zero." : `Enter the ${f.label.toLowerCase()}.`; } });
}
/** AR-ii Refund request (#13): General information, 1 to 5 refund rows (AR-ii decision 3). The urgent explanation and documents are optional. */
export function validateAR2(d) {
  const e = {}; generalInfoErrors(d, e);
  rowErrors(d, e, "refundReasons", 1, 5);
  return e;
}
/** AR-x AR10 refund (#14): payee and amount rows (1 to 99), urgent explanation when Expedited = Yes (AR-x decision 4). */
export function validateAR10(d) {
  const e = {}; generalInfoErrors(d, e);
  rowErrors(d, e, "ar10Payees", 1, 99);
  if (d.ar10Expedited === "yes" && !(d.urgentReason || "").trim()) e.urgentReason = "Explain why this request is urgent.";
  return e;
}
/** AR-x decision 2: does an AR10 task (from the Excel) match a payee and amount row typed on the form? */
const normName = x => String(x || "").trim().replace(/\s+/g, " ").toLowerCase();
export const inExcel = p => S.ar10Tasks.some(t => t.requestId === p.requestId && normName(t.payee) === normName(p.payee) && t.amount === p.amount);
export const onForm = t => S.ar10Payees.some(p => p.requestId === t.requestId && normName(p.payee) === normName(t.payee) && p.amount === t.amount);
/** Imprest account recoup (AR-xiii decisions 11–13). Remarks optional. */
export function validateARxiii(d) {
  const e = {}; generalInfoErrors(d, e);
  if (!d.impAccount) e.impAccount = "Choose the imprest account.";
  if (!d.recoupFrom) e.recoupFrom = "Enter the start of the recoupment period.";
  if (!d.recoupTo) e.recoupTo = "Enter the end of the recoupment period.";
  else if (d.recoupFrom && d.recoupTo < d.recoupFrom) e.recoupTo = "The end of the period can't be before the start.";
  if (d.ar10Expedited === "yes") {
    if (!String(d.urgentReason || "").trim()) e.urgentReason = "Explain why this request is urgent.";
    if (!d.docSupervisor) e.docSupervisor = "Attach the supervisor approval.";
  }
  return e;
}
/** Imprest account reconcile (AR-xiv decisions 2, 3): all PDFs; the bank recon statement only for SPS. Remarks optional. */
export const reconNeedsBankRecon = d => RECON_SPS_DEPTS.includes(d.department);
export function validateARxiv(d) {
  const e = {}; generalInfoErrors(d, e);
  const pdf = (k, msg) => { if (!d[k]) e[k] = msg; else if (!/\.pdf$/i.test(d[k])) e[k] = "Attach a PDF file."; };
  if (!d.impAccount) e.impAccount = "Choose the imprest account.";
  if (!d.reconMonth) e.reconMonth = "Enter the month and year of the reconcile.";
  pdf("impCashbook", "Attach the cashbook (PDF).");
  if (reconNeedsBankRecon(d)) pdf("impBankRecon", "Attach the bank recon statement (PDF).");
  pdf("impBankStmt", "Attach the bank statement (PDF).");
  return e;
}
// ---------- Workspace-created AR forms (D35): AR-xi, AR-xvi ----------
/** Mandatory fields on a workspace-created case (AR-xi decision 5, AR-xvi decision 5): marked * on the form and checked on Save. */
export function wsMandatory(d) {
  return ["requestedFor", "department", "reconDesc", "state", ...(d.form === "AR-xi" ? ["reconAcctType", "reconAccount", "reconPeriod"] : d.form === "AR-xvi" ? ["bankReconAccount", "reconDate"] : [])];
}
const WS_MSG = { requestedFor: "Choose the requester.", department: "Choose the requesting department.", reconDate: "Enter the recon date.", reconPeriod: "Enter the recon period.", reconDesc: "Enter the description.",
  state: "Choose the state.", reconAcctType: "Choose Deposit account or Imprest account.", reconAccount: "Choose the account.", bankReconAccount: "Choose the bank account." };
export function validateWS(d) {
  const e = {};
  for (const k of wsMandatory(d)) if (!String(d[k] ?? "").trim()) e[k] = WS_MSG[k];
  const bad = ccEmails(d.ccList).filter(x => !EMAIL_RE.test(x));
  if (bad.length) e.ccList = `Not a valid email: ${bad.join(", ")}. Separate emails with commas.`;
  // file types from the attachment labels (accepted extensions on the attachment variable)
  for (const f of TABLES.requests.fields.filter(x => x.wsUpload && x.accept && d[x.key]))
    if (!f.accept.split(",").some(ext => String(d[f.key]).toLowerCase().endsWith(ext))) e[f.key] = f.accept === ".pdf" ? "Attach a PDF file." : f.accept === ".xlsx,.xls" ? "Attach an Excel file (.xlsx or .xls)." : "Attach a PDF or Excel file.";
  return e;
}
const choiceText = (k, v) => TABLES.requests.fields.find(f => f.key === k)?.choices.find(c => c[0] === v)?.[1] || v || "";
/** Short description of a workspace-created case (placeholder wording, AR-xi and AR-xvi open question 1). */
const acctName = id => S.reconAccounts.find(a => a.id === id)?.name || "";
const mmYyyy = v => v ? `${v.slice(5, 7)}/${v.slice(0, 4)}` : "";
export const wsTitle = r => r.form === "AR-xvi" ? `Bank recon – ${acctName(r.bankReconAccount)} – ${r.reconDate || ""}` : `${choiceText("reconAcctType", r.reconAcctType)} recon – ${acctName(r.reconAccount)} – ${mmYyyy(r.reconPeriod)}`;
/** Business rule (AR-xi decision 9): an officer on a New case moves it to Assigned; entering Assigned, or a new officer while Assigned, restarts the reminder clock. */
function wsAssignedRule(r, prev = {}) {
  if (r.assignedTo && r.state === "new") r.state = "assigned";
  if (r.state === "assigned" && (prev.state !== "assigned" || prev.assignedTo !== r.assignedTo)) { r.assignedOn = isoToday(); r.lastReminder = ""; }
}
/** Workspace New on the form's list (D35): the AR officer creates the case and names the requester. `o` sets the header for demo data. */
export function createWsCase(vals, o = {}) {
  const u = userById(vals.requestedFor), by = o.openedBy || me().id;
  const req = { id: uid("r"), number: nextNumber("requests"), state: "new", substate: "", assignmentGroup: "g_ar", assignedTo: null, activity: [], attachments: [], ...vals,
    requestedBy: by, opened: o.opened || isoToday(), updated: o.opened || isoToday(), requesterName: u?.name || "", requesterEmail: u?.email || "", amount: 0 };
  if (!req.state) req.state = "new"; if (!req.assignmentGroup) req.assignmentGroup = "g_ar";
  clearHidden("requests", req); wsAssignedRule(req); if (o.opened && req.assignedOn) req.assignedOn = o.opened;
  req.title = wsTitle(req);
  S.requests.push(req);
  journal(req, "system", `Created in the workspace by ${userById(by)?.name || "AR"} for ${u?.name || "the requester"} (${req.form}).`, by);
  return req;
}

/** D37 scheduled job (mock): one case per active Recon account and tagged form, for the period (YYYY-MM). Routed to the account's processing officer (Assigned),
 *  or left in the assignment group for Advanced Work Assignment when the account has none. The requester stays empty: the officer selects it (AR-xi decision 12). */
export function autoCreateRecon(period, o = {}) {
  const [y, m] = period.split("-").map(Number), last = new Date(y, m, 0).getDate(), out = [], at = o.opened || isoToday();
  for (const a of S.reconAccounts.filter(x => x.active !== false)) for (const form of WS_FORMS.filter(f => (a.forms || []).includes(f))) {
    const req = { id: uid("r"), number: nextNumber("requests"), form, autoCreated: true, requestedFor: "", requesterName: "", requesterEmail: "", requestedBy: null, department: a.department, deptSubBu: "", ccList: "",
      assignmentGroup: a.assignmentGroup, assignedTo: a.officer || null, state: "new", substate: "", opened: at, updated: at, activity: [], attachments: [], amount: 0,
      reconDesc: `Auto-created: ${a.name} reconciliation for ${mmYyyy(period + "-01")}.`,
      ...(form === "AR-xi" ? { reconAcctType: a.accountType, reconAccount: a.id, reconPeriod: period } : { bankReconAccount: a.id, reconDate: `${period}-${String(last).padStart(2, "0")}` }) };
    wsAssignedRule(req); if (req.assignedOn) req.assignedOn = at;
    req.title = wsTitle(req);
    S.requests.push(req); out.push(req);
    journal(req, "system", `Auto-created for ${a.name} (${mmYyyy(period + "-01")}). ${a.officer ? `Assigned to ${userById(a.officer)?.name}, the account's processing officer.` : `No processing officer on the account: routed to ${S.groups.find(g => g.id === a.assignmentGroup)?.name || "the group"} by Advanced Work Assignment.`}`, "system");
  }
  return out;
}
/** D37 daily job (mock): remind the officer when a case is still Assigned RECON_REMINDER_DAYS after it was assigned, and again every RECON_REMINDER_DAYS (AR-xi decision 10). */
export function reconReminders(today = isoToday()) {
  const due = d => d && addDays(d, RECON_REMINDER_DAYS) <= today;
  for (const r of S.requests.filter(x => WS_FORMS.includes(x.form) && x.state === "assigned" && x.assignedTo && due(x.assignedOn) && (!x.lastReminder || due(x.lastReminder)))) {
    r.lastReminder = today;
    journal(r, "work_note", `Reminder sent to ${userById(r.assignedTo)?.name}: still Assigned after ${RECON_REMINDER_DAYS} days. Change the state to Work in progress when you start.`, "system");
  }
}

export function validateCOL(d) {
  const e = {}; generalInfoErrors(d, e);
  if (!d.colType) e.colType = "Choose the collection type.";
  const rows = (k, min, max) => rowErrors(d, e, k, min, max);
  // AR-iii decisions 12–17 (#9 §7–9). AR-v: the category, then the category's Yes / No fields (decision 24)
  if (d.colType === "AR-iii") { if (!d.colDate) e.colDate = "Enter the collection date."; rows("colTx", 1, 99); }
  if (d.colType === "AR-iv") { rows("colAlloc", 1, 10);   // AR-iii decision 20: Others needs the free text
    (d.colAlloc || []).forEach((r, i) => { if (r.accountCode === "other" && !(r.accountCodeOther || "").trim()) e[`crow:colAlloc:${i}:accountCodeOther`] = "Enter the other account code."; }); }   // AR-iii decision 19: no Requesting Department Cost Centre
  if (d.colType === "AR-v" && ["seized", "restitution"].includes(d.colCategory)) rows("ar5Lines", 0, 99);
  if (d.colType === "AR-v" && !d.colCategory) e.colCategory = "Choose the category.";
  // AR-iii decision 24: the AR-v Yes / No fields of the chosen category are mandatory (no default)
  if (d.colType === "AR-v") for (const [k, cats] of [["ar5Refund", ["cash_bail"]], ["ar5Forfeit", ["seized"]], ["ar5CourtOrder", ["seized", "restitution"]], ["ar5RefundS", ["seized"]], ["ar5Invest", ["seized"]]])
    if (cats.includes(d.colCategory) && !d[k]) e[k] = "Choose Yes or No.";
  return e;
}
/** Collections: the Total Amount (amount; D29 matching). AR-iii: Transaction Amount total; AR-iv: allocation total;
 *  AR-v: Cash Bail the bail amount, Seized Monies / Restitution the case lines' total (AR-iii decision 19). */
export function colValue(r) {
  // AR-iii decision 27: the rows are collection items (S.colItems)
  const sum = () => S.colItems.filter(x => x.requestId === r.id).reduce((s, x) => s + (x.amount || 0), 0);   // with GST (D40)
  if (r.colType === "AR-iii") return sum("ar3");
  if (r.colType === "AR-iv") return sum("ar4");
  if (r.colType === "AR-v") return r.colCategory === "cash_bail" ? gstOfCase(r, r.bailAmount).total : sum("ar5");
  return 0;
}
/** AR-ix decision 22 (E8.5): the existing contracts a requester may pick. The customer's contracts (not No contract) whose
 *  department is the form's Department, or of which the requester is a contract owner (reference qualifier on REQ.contract). */
export function giroContracts(d, u = me()) {
  if (!d.customerId) return [];
  return S.contracts.filter(k => k.customerId === d.customerId && !isShell(k) && ((d.department && k.department === d.department) || (k.owners || []).includes(u?.id)));
}
export function validateARix(d) {
  const e = {}, need = (k, msg) => { const v = d[k]; if (v === undefined || v === null || v === "" || v === false) e[k] = msg; };
  generalInfoErrors(d, e);
  need("customerId", "Search for the customer. Customer not found? Submit an AR-i to set up the customer first.");   // AR-ix decision 17 (E8.1)
  if (d.customerId) {
    need("contractOption", "Choose the contract.");
    if (d.contractOption === "existing") need("contractId", "Choose the contract.");
    if (d.contractOption === "existing" && d.contractId && !giroContracts(d).some(k => k.id === d.contractId)) e.contractId = "Choose a contract of your department, or one you own.";
  }
  const types = giroTypesFor(d);
  need("giroType", "Choose Add GIRO or Remove GIRO.");
  if (d.giroType && types.length && !types.includes(d.giroType)) e.giroType = giroBlock(d) || "This type isn't possible for the chosen contract.";
  if (d.giroType === "remove") need("giroEnd", "Enter the effective end date.");   // AR-ix decision 18 (E8.8)
  if (d.giroType !== "add") return e;
  need("giroPurpose", "Choose the purpose.");
  if (d.giroPurpose && !giroPurposesFor(d).includes(d.giroPurpose)) e.giroPurpose = "This purpose isn't possible for the chosen contract.";   // decision 25
  if (d.giroPurpose === "others") need("giroPurposeOther", "Describe the purpose.");
  need("applicantName", "Enter the customer name.");
  need("applicantEmail", "Enter the customer's email.");
  if (d.applicantEmail && !EMAIL_RE.test(d.applicantEmail)) e.applicantEmail = "Enter a valid email address.";
  need("giroStart", "Enter the effective start date.");                          // AR-ix decision 18 (E8.7)
  if (d.giroPurpose === "rental" || d.giroPurpose === "carpark") need("giroLocation", "Enter the location.");   // decision 21 (E8.15)
  if (d.giroPurpose === "carpark") need("carplate", "Enter the car plate.");
  return e;
}
/** AR-ix decision 25: the purposes the contract option allows. No contract required → Carpark, Others; existing or new contract → Rental, Others. */
export function giroPurposesFor(d) {
  if (d.contractOption === "none") return ["carpark", "others"];
  if (d.contractOption === "existing" || d.contractOption === "new") return ["rental", "others"];
  return GIRO_PURPOSES.map(p => p[0]);
}
/** AR-ix decision 14: the GIRO types the chosen contract allows. New contract or no contract → Add only; existing contract → Add when GIRO is not active, Remove only when it is. */
export function giroTypesFor(d) {
  if (d.contractOption === "new" || d.contractOption === "none") return ["add"];
  if (d.contractOption === "existing" && d.contractId) return activeGiroCase(ctrById(d.contractId)) ? ["remove"] : ["add"];
  return [];
}
export const giroLabel = r => [GIRO_TYPE[r.giroType] || "GIRO", r.giroPurpose === "others" ? r.giroPurposeOther || "Others" : GIRO_PURPOSE[r.giroPurpose]].filter(Boolean).join(" · ");
/** AR-i GIRO section (read-only, D22): Yes when the existing contract has GIRO active from an AR-ix; otherwise No. */
export const giroOnContractOf = d => d.contractOption === "existing" && d.contractId && ctrById(d.contractId)?.giroStatus === "active" ? "yes" : d.contractOption ? "no" : "";
/** The AR-ix case whose GIRO is active on a contract (D21: at most one per contract), or null. */
export const activeGiroCase = k => k && k.giroStatus === "active" && k.giroCaseId ? reqById(k.giroCaseId) : null;
/** AR-ix cases filed on a contract, newest first (the contract's GIRO history). */
export const giroCases = k => S.requests.filter(r => r.form === "AR-ix" && r.contractId === k.id).sort((a, b) => String(b.updated || b.opened).localeCompare(String(a.updated || a.opened)) || b.number.localeCompare(a.number));
/** Why Activate / Remove GIRO can't run on this case's contract yet ("" when it can). */
export function giroBlock(r, k = ctrById(r.contractId)) {
  if (!k) return "";
  const cur = activeGiroCase(k);
  if (r.giroType === "remove") return cur ? "" : `GIRO is not active on ${k.number}, so there is nothing to remove.`;
  return cur && cur.id !== r.id ? `GIRO is already active on ${k.number} (${cur.number}: ${giroLabel(cur)}). Only one GIRO can be active per contract; remove it with a Remove GIRO case first.` : "";
}
/** UI action: Link contract (AR-ix). For a contract not on file, AR processes the AR-i that creates it first, then links it here. */
export function linkContract(reqId, contractId) {
  const r = reqById(reqId), k = ctrById(contractId);
  if (!r || !k) return "Choose the contract to link.";
  Object.assign(r, { contractId: k.id, customerId: k.customerId, newCustomer: false, updated: isoToday() });
  journal(r, "system", `Linked to contract ${k.number} (${custById(k.customerId)?.name}).`);
  if (r.state === "new") r.state = "work_in_progress";
  return null;
}
/** AR-ix: the contract a draft or case points at. Existing contract, or for No contract required the customer's shell for the department when it exists. */
export const giroTarget = d => d.contractOption === "existing" ? (d.contractId ? ctrById(d.contractId) : null)
  : d.contractOption === "none" && d.customerId && !d.newCustomer ? shellFor(d.customerId, d.department) || null : null;

/** AR-i record producer validation (UI policies + mandatory variables + billing lines). Returns {key: message}.
 *  Line errors are keyed "line:<index>:<field>"; "lines" when there are no lines. */
export function validateARi(d) {
  if (d.form === "AR-ix") return validateARix(d);
  if (d.form === "COL") return validateCOL(d);
  if (d.form === "AR-xiii") return validateARxiii(d);
  if (d.form === "AR-xiv") return validateARxiv(d);
  if (d.form === "AR-ii") return validateAR2(d);
  if (d.form === "AR-x") return validateAR10(d);
  const e = {}, need = (k, msg) => { const v = d[k]; if (v === undefined || v === null || v === "" || v === false) e[k] = msg; };
  generalInfoErrors(d, e);
  const noCust = NO_CUSTOMER_BILLING.includes(d.typeOfBilling);   // AR-i decision 43: Type of billing 5 / 6 has no customer or contract
  if (noCust) { /* Customer and Contract sections hidden */ }
  else if (d.newCustomer) need("newCustName", "Enter the new customer's name.");
  else need("customerId", "Search for the customer, or add it as a new customer.");
  if (!noCust && (d.newCustomer || d.customerId)) {
    need("contractOption", "Choose an existing contract, a new contract, or No contract required.");
    if (d.contractOption === "existing") need("contractId", "Choose the contract.");
    if (d.contractOption === "new") {
      need("newCtrType", "Choose Recurring or Ad-hoc."); need("newCtrNumber", "Enter the contract number."); need("newCtrTitle", "Give the contract a title."); need("newCtrStart", "Enter the contract start date.");
      if (!(d.newCtrValue > 0)) e.newCtrValue = "Enter the contract value.";
      if (d.newCtrStart && d.newCtrEnd && d.newCtrEnd < d.newCtrStart) e.newCtrEnd = "Must be on or after the start date.";
      if (d.newCtrCycle === "others") need("newCtrCycleOther", "Suggest the billing cycle.");
      if (d.newCtrTerms === "others") need("newCtrTermsOther", "Describe the payment terms.");
      if (d.newCtrProrate === "yes") { if (!(d.newCtrProFirst > 0)) e.newCtrProFirst = "Enter the 1st month amount."; if (!(d.newCtrProLast > 0)) e.newCtrProLast = "Enter the last month amount."; }
    }
    if (needBillTo(d)) { need("billToName", "Enter who to bill for this contract."); need("billToEmail", "Enter the bill-to email."); }
    if (d.billToEmail && needBillTo(d) && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.billToEmail)) e.billToEmail = "Enter a valid email address.";
  }
  if (d.pocEmail && !EMAIL_RE.test(d.pocEmail)) e.pocEmail = "Enter a valid email address.";
  // Invoice details (AR-i decisions 31–33): one billing event per request, recurring when the contract type is Recurring
  need("title", "Describe what the invoice is for.");
  if (d.attnEmail && !EMAIL_RE.test(d.attnEmail)) e.attnEmail = "Enter a valid email address.";
  if (!(d.perPeriod > 0)) e.perPeriod = "Enter the amount billed per period.";
  const bm = billingMode(d);
  // AR-i decision 38: no date asked for a recurring contract (a new one still needs an end date); the
  // one-invoice Preferred invoice date choice and its justification are optional
  if (bm.recurring && !contractEnd(d) && d.contractOption === "new") e.newCtrEnd = "A recurring contract needs an end date.";
  if (d.needItems === "yes") {
    const items = d.items || [];
    if (!items.length) e.items = "Add at least one billing line item, or choose No.";
    items.forEach((it, i) => { if (!(it.entered > 0)) e[`item:${i}:entered`] = "Enter the amount."; });
  }
  const onFile = d.newCustomer ? {} : docsOnFile(d.customerId, d.contractId, d.department);
  for (const [t, label] of DOC_TYPES) if (t !== "contract" && !onFile[t] && !d[DOC_KEY[t]]) e[DOC_KEY[t]] = `Attach the ${label.toLowerCase()} (not on file yet).`;
  return e;
}

/** Contract type of the request's contract: Recurring or Ad-hoc ("" when not on file). No contract = ad-hoc. */
export function contractCategoryOf(d) {
  if (d.contractOption === "new") return d.newCtrType || "";
  if (d.contractOption === "existing") return ctrById(d.contractId)?.category || "";
  return d.contractOption === "none" ? "ad_hoc" : "";
}
/** How the request is billed (D13 as amended, AR-i decision 31): recurring contract → every period; otherwise one invoice. */
export const billingMode = d => ({ category: contractCategoryOf(d), recurring: contractCategoryOf(d) === "recurring" });
export const contractStart = d => d.contractOption === "new" ? d.newCtrStart || "" : d.contractOption === "existing" ? ctrById(d.contractId)?.start || "" : "";
export const contractEnd = d => d.contractOption === "new" ? d.newCtrEnd || "" : d.contractOption === "existing" ? ctrById(d.contractId)?.end || "" : "";
/** The one billing line created from the invoice details at submit. AR-i decision 38: the form asks no invoice date.
 *  INTERIM until the workspace is designed (AR-i open questions 25–26): a recurring line starts at the contract start
 *  date; a one-off line has no preferred date, so Create invoice defaults to today. */
export function draftLine(d) {
  const rec = billingMode(d).recurring;
  return { lineType: rec ? "recurring" : "one_off", desc: String(d.title || "").trim(), amount: gstOfCase(d, d.perPeriod).net, invoiceDate: "",
    frequency: rec ? "monthly" : "", startDate: rec ? contractStart(d) : "", endDate: rec ? contractEnd(d) : "", remarks: "" };
}
/** GST of an amount on a case or schedule, from its GST choice and rate (D40). */
export const gstOfCase = (x, amt) => gstCalc(amt, x.gstOption, x.gstRate);
/** AR-i billing line (D40): amount (w/o GST), GST and total from the amount entered. Rows default to Before GST. */
export const itemCalc = it => { const g = gstCalc(it.entered, it.gstOption || "before", it.gstRate); return { ...it, amount: g.net, gst: g.gst, total: g.total }; };
/** Row of a Collections or AR-x table (D40): `amount` as typed, then the calculated net, GST and total. Rows default to No GST. */
export const rowCalc = x => ({ ...x, gstOption: x.gstOption || "none", gstRate: gstRateOf({ ...x, gstOption: x.gstOption || "none" }), ...gstCalc(x.amount, x.gstOption, x.gstRate) });
/** The rate kept with a GST choice: none for No GST, else the one picked (default GST_RATE). */
export const gstRateOf = x => x.gstOption === "before" || x.gstOption === "inclusive" ? x.gstRate || String(GST_RATE) : "";



/** Billing dates of a recurring line (or schedule): start, then every n months up to and including end. */
export function periodDates(freq, start, end, cap = 120) {
  const step = FREQ[freq]?.[2] || 1, out = [];
  if (!start || !end || end < start) return out;
  for (let n = 0; n < cap; n++) { const d = addMonths(start, step * n); if (d > end) break; out.push(d); }
  return out;
}
/** Amount billed for each period of a recurring line or schedule: prorated first / last period when set. */
export function periodAmounts(x, dates) {
  return dates.map((d, i) => x.prorate !== false && x.firstAmount && i === 0 ? x.firstAmount : x.prorate !== false && x.lastAmount && i === dates.length - 1 && i > 0 ? x.lastAmount : x.amount || 0);
}
/** Line value. Recurring lines use the contract's proration (first / last month) when it has one. */
export function lineValue(l, pro = l.contractId ? contractPro(ctrById(l.contractId)) : null) {
  if (l.lineType !== "recurring") return l.amount || 0;
  const dates = periodDates(l.frequency || "monthly", l.startDate, l.endDate);
  return periodAmounts({ amount: l.amount, ...(pro || {}) }, dates).reduce((s, a) => s + a, 0);
}
export function linesSummary(lines, pro) {
  const one = lines.filter(l => l.lineType !== "recurring"), rec = lines.filter(l => l.lineType === "recurring");
  const v = l => pro === undefined ? lineValue(l) : lineValue(l, pro);
  return { oneOffTotal: one.reduce((s, l) => s + (l.amount || 0), 0), recurringValue: rec.reduce((s, l) => s + v(l), 0),
    total: lines.reduce((s, l) => s + v(l), 0), nOne: one.length, nRec: rec.length };
}
export const reqLines = r => S.lines.filter(l => l.requestId === r.id);
/** Short label like "2 one-off · 1 recurring". */
export function linesLabel(r) {
  if (r.form === "AR-ix") return giroLabel(r);
  if (r.form === "COL") return `Collections · ${r.colType || "type not set"}`;
  if (r.form === "AR-xvi") return "Bank recon";
  if (r.form === "AR-xi") return `Recon · ${choiceText("reconAcctType", r.reconAcctType) || "account not set"}`;
  if (r.form === "AR-xiii") return "Imprest recoup";
  if (r.form === "AR-xiv") return "Imprest reconcile";
  if (r.form === "AR-ii") { const n = S.refundTasks.filter(x => x.requestId === r.id).length; return `Refund · ${n} AR2 task${n === 1 ? "" : "s"}`; }
  if (r.form === "AR-x") { const n = S.ar10Tasks.filter(x => x.requestId === r.id).length; return `AR10 · ${n} AR10 task${n === 1 ? "" : "s"}`; }
  return caseRecurring(r) ? "1 recurring" : "1 one-off";   // CCI decision 23: one-off / recurring is the case's (contract type), not a line's
}
/** CCI decision 23: an AR-i case is recurring when its contract type is Recurring (D13 as amended). */
export const caseRecurring = r => draftLine(r).lineType === "recurring";
/** Total of an AR-i case's billing lines (with GST). */
export const linesTotal = ls => ls.reduce((s, l) => s + (l.total || 0), 0);
/** Billed is no longer a state (AR-00, 2026-11-16): AR closes the case by hand; nothing automatic. */
function updateBilled() {}   // kept as a no-op hook: callers below are unchanged

/** Setup checklist for an AR-i on the workspace record. */
export function setupStatus(r) {
  const linked = !!r.customerId && !r.newCustomer;
  const ctr = r.contractId ? ctrById(r.contractId) : null;
  const billToOk = !!ctr?.billToName && (!r.billToName || (ctr.billToName === r.billToName && ctr.billToEmail === r.billToEmail));
  const docsGiven = Object.entries(DOC_KEY).filter(([, k]) => r[k]).map(([t]) => t);
  const filed = docsGiven.filter(t => S.documents.some(d => d.requestId === r.id && d.docType === t));
  const linesOnCtr = !!ctr && reqLines(r).every(l => l.contractId === ctr.id);
  return { linked, ctr, contractDone: !!ctr && linesOnCtr, billToOk, docsGiven, filed, docsDone: filed.length === docsGiven.length };
}

/** AR-i customer details captured on the request (transaction data) ↔ customer master fields (D23). [request key, customer key] */
export const CUST_DETAILS = [["agencyType", "agencyType"], ["vag", "vag"], ["subBu", "vagSubBu"], ["pocName", "pocName"], ["pocEmail", "pocEmail"]];
/** Request-shaped copy of a customer's master details (a found customer's values are read-only on AR-i). */
export const custDetailsOf = c => Object.fromEntries(CUST_DETAILS.map(([rk, ck]) => [rk, c?.[ck] || ""]));
/** core_company records with no x_ar_customer yet: the companies a new customer can be created for (D26). */
export const freeCompanies = () => S.companies.filter(co => !S.customers.some(c => c.companyId === co.id));
// D31 (2026-11-17): UI action "Link to customer" retired. AR creates customers, contracts and No contract records and files
// documents by hand in master data (D22), then links the case with the Link section (link_customer / link_contract).


// ---------- recurring billing ----------
const FREQ = Object.fromEntries(FREQUENCIES.map(f => [f[0], f]));
export const freqLabel = f => FREQ[f]?.[1] || f || "—";
const addMonths = (iso, n) => { const d = new Date(iso + "T00:00:00"), day = d.getDate(); d.setMonth(d.getMonth() + n); if (d.getDate() !== day) d.setDate(0); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

/** Billing periods of a schedule: date, invoice (if raised), status Invoiced / Due / Upcoming. Upcoming periods beyond the horizon collapse into one "more" row. */
export function schedulePeriods(sch, horizonMonths = 3) {
  const out = [], horizon = addMonths(isoToday(), horizonMonths);
  const last = sch.lastDate || sch.contractId && S.contracts.find(k => k.id === sch.contractId)?.end || addMonths(isoToday(), 12);
  const dates = periodDates(sch.frequency, sch.firstDate, last);
  for (const d of dates) {
    const inv = S.invoices.find(i => i.scheduleId === sch.id && i.periodDate === d && i.state !== "cancelled");
    const status = inv ? "Invoiced" : d <= isoToday() ? "Due" : "Upcoming";
    if (status === "Upcoming" && d > horizon) { out.push({ date: d, inv: null, status, more: true, remaining: dates.filter(x => x >= d).length }); break; }
    out.push({ date: d, inv, status });
  }
  return out;
}
export const periodsDue = sch => schedulePeriods(sch).filter(p => p.status === "Due");
export function nextBilling(sch) { const p = schedulePeriods(sch).find(x => !x.inv); return p ? p.date : null; }

/** CCI decision 23 (2026-11-27): UI action "Generate invoice" on an AR-i case, beside Save. Each click drafts one invoice for
 *  the case, in any state, once the case is linked (Link Customer Reference, Link Contract Reference). The invoice prints the
 *  case's billing lines; amount = their total (with GST), or the Invoice details amount with its GST when there are no lines (D40).
 *  Invoice date today; AR reviews it, sets the Approval date and issues it. Replaces the 1st invoice on Closed complete (CCI decision 8). */
export function generateInvoice(r) {
  if (!r.customerId || r.newCustomer || !r.contractId || !r.linkCustomer || !r.linkContract) return "Set Link Customer Reference and Link Contract Reference first: the invoice needs the customer and contract.";
  const k = ctrById(r.contractId), c = custById(r.customerId), ls = reqLines(r), t = isoToday(), g = gstOfCase(r, r.perPeriod);
  const inv = { id: uid("i"), number: nextNumber("invoices"), state: "draft", customerId: r.customerId, contractId: k?.id || null, requestId: r.id,
    customer: c?.name || "", desc: r.title || "", amount: ls.length ? linesTotal(ls) : g.total, gstPart: ls.length ? null : { gst: g.gst, rate: r.gstRate }, date: t, approvalDate: "", due: addDays(t, termsDays(k)), currency: "SGD" };
  S.invoices.push(inv); makeInvoiceLines(inv);   // CCI decisions 25, 26: the invoice's own lines, with their codes
  if (r.state === "new") r.state = "work_in_progress"; if (!r.assignedTo) r.assignedTo = me().id;
  journal(r, "work_note", `Generate invoice: draft invoice ${inv.number} (SGD ${(inv.amount / 100).toFixed(2)}${ls.length ? `, ${ls.length} billing line${ls.length === 1 ? "" : "s"}` : ", no billing lines"}).`);
  return { opened: inv };
}

/** CCI decision 9: the contract billing cycle's day of month (1st or 15th); null for Others / not set. */
export const cycleDay = k => ({ first: 1, fifteenth: 15 })[k?.billingCycle] || null;
/** Next date on the cycle day strictly after `from` (default today); "" when the contract has no fixed cycle day. */
export function nextCycleDate(k, from = isoToday()) {
  const day = cycleDay(k); if (!day) return "";
  const d = new Date(from + "T00:00:00"); d.setDate(d.getDate() + 1);
  while (d.getDate() !== day) d.setDate(d.getDate() + 1);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

/** Working days (Mon–Fri) before a date: the day the daily job creates the draft. */
export function draftDate(iso, n = 5) {
  const d = new Date(iso + "T00:00:00");
  while (n > 0) { d.setDate(d.getDate() - 1); if (d.getDay() !== 0 && d.getDay() !== 6) n--; }
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
/** Scheduled job "Daily invoice check" (D12 amended 2026-11-16): for every billing schedule, each period without an invoice whose
 *  invoice date is 5 working days away or less gets a DRAFT invoice, linked to the schedule and to the original AR-i case and line.
 *  AR issues drafts by hand (Issue invoice). Returns the invoices created. */
export function runDailyInvoiceCheck() {
  const made = [], t = isoToday();
  for (const sch of S.schedules) {
    const dates = periodDates(sch.frequency, sch.firstDate, sch.lastDate), amounts = periodAmounts(sch, dates);
    dates.forEach((date, ix) => {
      if (draftDate(date) > t) return;
      if (S.invoices.some(i => i.scheduleId === sch.id && i.periodDate === date && i.state !== "cancelled")) return;
      const k = ctrById(sch.contractId), c = custById(sch.customerId || k?.customerId);
      const label = new Date(date + "T00:00:00").toLocaleDateString("en-SG", { month: "short", year: "numeric" });
      const invDate = date > t ? date : t, g = gstOfCase(sch, amounts[ix] ?? sch.amount);   // D40: the schedule's GST choice and rate
      const inv = { id: uid("i"), number: nextNumber("invoices"), state: "draft", customerId: c?.id || sch.customerId, contractId: sch.contractId, requestId: sch.requestId || null,
        scheduleId: sch.id, periodDate: date, customer: c?.name || "", desc: `${sch.desc} – ${label}`, amount: g.total, gstPart: { gst: g.gst, rate: sch.gstRate },
        date: invDate, due: addDays(invDate, termsDays(k)), currency: "SGD" };
      S.invoices.push(inv); made.push(inv); makeInvoiceLines(inv);   // CCI decision 26
      const r = sch.requestId && reqById(sch.requestId);
      if (r) journal(r, "work_note", `Daily invoice check: draft invoice ${inv.number} created for ${label} (${sch.number}).`, null);
    });
  }
  return made;
}

/** Journal entry. kind: "comment" (visible to requester), "work_note" (AR only), "system". */
export function journal(req, kind, text, by) {
  const d = new Date(); req.activity.push({ at: new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19), by: by ?? me()?.id, kind, text });
  req.updated = isoToday();
}

/** Record producer submit (portal AR form). `o` overrides the case header when a case is loaded from data/AR_form.csv (UIX decision 13). */
export function createRequest(vals, o = {}) {
  const { lines, items = [], colTx = [], colAlloc = [], ar5Lines = [], refundReasons = [], ar10Payees = [], xlRows = [], xlFile, xlError, tile, ...rest } = vals;
  clearHidden("requests", rest);
  const by = o.requestedBy || me().id;
  const req = { id: uid("r"), number: o.number || nextNumber("requests"), state: "new", substate: "", requestedBy: by, assignmentGroup: "g_ar", assignedTo: null,
    opened: o.opened || isoToday(), updated: o.opened || isoToday(), activity: [], attachments: rest.attachments || [], ...rest,
    requesterEmail: o.requestedBy ? rest.requesterEmail || "" : me().email || "" };
  // D40: the case's GST choice (AR-i amount billed, AR-ii Excel amounts, AR-v bail amount); other forms have none or one per row
  const gstForm = isARi(req) ? "before" : req.form === "AR-ii" || (req.form === "COL" && req.colCategory === "cash_bail") ? "none" : "";
  if (gstForm) { req.gstOption ||= gstForm; req.gstRate = gstRateOf(req); } else { req.gstOption = ""; req.gstRate = ""; }
  if (req.form === "AR-ix") {
    req.amount = 0;                                  // AR-ix amount is free text with no linkages (AR-ix decision 13)
    if (req.contractOption === "none") req.contractId = giroTarget(req)?.id || null;
    req.title = `${giroLabel(req)}${req.carplate ? ` · ${req.carplate}` : req.giroLocation ? ` · ${req.giroLocation}` : ""}`;
    S.requests.push(req);
    journal(req, "system", `Submitted from AR-ix on the portal: ${giroLabel(req)} ${req.contractOption === "existing" ? `on contract ${ctrById(req.contractId)?.number}` : req.contractOption === "none" ? (req.contractId ? `on no-contract shell ${ctrById(req.contractId)?.number}` : `with no contract (no ${req.department} no-contract shell on file yet; AR links it)`) : `for a new contract${req.giroReference ? ` ${req.giroReference}` : ""} (not on file yet; AR links it after processing its AR-i)`}.`, req.requestedBy);
    return req;
  }
  // AR-ii (#13, #15) and AR-x (#14): the form's rows are stored on the case; each filled row of the attached Excel becomes a task
  const tasks = (k, base) => xlRows.forEach((x, i) => S[k].push({ id: uid("tk"), number: nextNumber(k), requestId: req.id, seq: i + 1, ...base(x), state: "open", assignedTo: null }));
  const put = (k, rs) => rs.forEach((x, i) => S[k].push({ id: uid("cr"), requestId: req.id, seq: i + 1, ...x }));
  if (xlFile && !req.attachments.includes(xlFile)) req.attachments = [...req.attachments, xlFile];
  if (req.form === "AR-ii") {                         // AR-ii decisions 6, 7: reason rows = summary; Excel rows = AR2 tasks
    req.amount = 0;
    put("refundReasons", refundReasons);
    tasks("refundTasks", x => ({ collectionRef: x.collectionRef, reason: x.reason, amount: x.amount, ...gstOfCase(req, x.amount), caseRef: x.caseRef, payee: x.payee, nonSgd: x.nonSgd }));
    req.title = `Refund request – ${refundReasons.length} reason${refundReasons.length === 1 ? "" : "s"}`;
    S.requests.push(req);
    journal(req, "system", `Submitted from AR-ii on the portal. ${xlRows.length ? `${xlFile || "Excel"} processed: ${xlRows.length} AR2 task${xlRows.length === 1 ? "" : "s"} created.` : "No Excel template attached: no AR2 tasks created."}`, req.requestedBy);
    return req;
  }
  if (req.form === "AR-x") {                          // AR-x decisions 2–4
    if (req.ar10Expedited !== "yes") req.urgentReason = "";
    put("ar10Payees", ar10Payees.map(rowCalc));
    req.amount = ar10Payees.reduce((n, x) => n + rowCalc(x).total, 0);   // D40: with GST
    tasks("ar10Tasks", x => ({ payee: x.payee, amount: x.amount }));
    req.title = `AR10 refund – ${ar10Payees.length} payee${ar10Payees.length === 1 ? "" : "s"}`;
    S.requests.push(req);
    journal(req, "system", `Submitted from AR-x on the portal. ${xlRows.length ? `${xlFile || "Excel"} processed: ${xlRows.length} AR10 task${xlRows.length === 1 ? "" : "s"} created.` : "No Excel template attached: no AR10 tasks created."}`, req.requestedBy);
    return req;
  }
  if (req.form === "AR-xiii" || req.form === "AR-xiv") {   // Imprest account forms (D36): no lines or tasks
    const acct = IMPREST_ACCOUNTS.find(c => c[0] === req.impAccount)?.[1] || "Imprest account", mm = v => v ? `${v.slice(5, 7)}/${v.slice(0, 4)}` : "";
    req.amount = 0;
    if (req.form === "AR-xiii") {
      req.title = `Imprest recoup – ${acct} ${req.recoupFrom || ""} to ${req.recoupTo || ""}`;
      if (req.ar10Expedited !== "yes") { req.urgentReason = ""; req.docSupervisor = ""; }
    } else {
      req.title = `Imprest reconcile – ${acct} ${mm(req.reconMonth)}`;
      if (!reconNeedsBankRecon(req)) req.impBankRecon = "";
    }
    S.requests.push(req);
    journal(req, "system", `Submitted from the ${req.form} ${IMPREST_NAMES[req.form]} form on the portal.`, req.requestedBy);
    return req;
  }
  if (req.form === "COL") {                           // Collections (D30): no billing lines; rows copied to their tables (#9)
    req.colOrigin = "manual";
    // AR-iii decision 27: every row becomes a collection item (a case of its own, parent = this case)
    // D40: the item's amount is the amount to collect, with GST; the amount typed is kept as entered
    const itemOf = x => { const { total, ...c } = rowCalc(x); return { ...c, entered: x.amount || 0, amount: total }; };
    const put = (type, rs) => rs.forEach((x, i) => S.colItems.push({ id: uid("ci"), number: nextNumber("colItems"), requestId: req.id, itemType: type, seq: i + 1, state: "open", assignedTo: null, ...itemOf(x) }));
    if (req.colType === "AR-iii") put("ar3", colTx);
    if (req.colType === "AR-iv") put("ar4", colAlloc);
    if (req.colType === "AR-v" && ["seized", "restitution"].includes(req.colCategory)) put("ar5", ar5Lines);
    req.amount = colValue(req);
    req.title = `Collections – ${req.colType || ""}`;
    S.requests.push(req);
    journal(req, "system", `Submitted from the Collections form (${req.colType}) on the portal.`, req.requestedBy);
    return req;
  }
  if (NO_CUSTOMER_BILLING.includes(req.typeOfBilling)) Object.assign(req, { customerId: null, newCustomer: false, contractOption: "", contractId: null });   // AR-i decision 43
  const line = draftLine(req);
  req.amount = lineValue(line, draftPro(req));
  req.giroOnContract = giroOnContractOf(req);
  if (req.contractOption === "existing") { const k = ctrById(req.contractId); req.typeOfBilling = k?.typeOfBilling || req.typeOfBilling || ""; }
  S.requests.push(req);
  if (line.lineType === "recurring") { req.invoiceTiming = ""; req.expediteReason = ""; }
  // CCI decision 23: each PT-43 row is saved as a billing line (numbered 1, 2, 3… in row order, AR-i decision 37); none when 'Require billing line item?' = No
  const ctr = req.contractOption === "existing" ? req.contractId || null : null;
  if (req.needItems === "yes") items.forEach((it, i) => S.lines.push({ id: uid("l"), number: nextNumber("lines"), requestId: req.id, contractId: ctr,
    ...itemCalc({ seq: i + 1, entered: it.entered || 0, lpiRate: it.lpiRate || 0, accountCode: it.accountCode || "", costCenter: it.costCenter || "", gstOption: it.gstOption || "before", gstRate: gstRateOf({ ...it, gstOption: it.gstOption || "before" }) }) }));
  const ctrText = req.contractOption === "existing" ? `under contract ${ctrById(req.contractId)?.number}` : req.contractOption === "new" ? `under new contract ${req.newCtrNumber}` : "with no contract";
  journal(req, "system", `Submitted from ${req.form || "AR-i"} on the portal${req.newCustomer ? " for a new customer" : ""} ${ctrText}, with ${linesLabel(req)}.`, req.requestedBy);
  return req;
}

/** Validate an invoice-able payload; returns {field: message}. */
export function validate(table, vals) {
  const err = {};
  for (const f of TABLES[table].fields) {
    if (!f.mandatory || f.readonly) continue;
    const v = vals[f.key];
    if (v === undefined || v === null || v === "" || (f.type === "Currency" && !(v > 0))) err[f.key] = f.type === "Currency" ? "Enter an amount greater than zero." : `${f.label} is required.`;
  }
  if (table === "contracts" && vals.lpiApplicable) {
    if (!(vals.lpiRate > 0)) err.lpiRate = "Enter the LPI rate.";
    if (!(vals.lpiMinRate > 0)) err.lpiMinRate = "Enter the minimum LPI rate.";
    else if (vals.lpiRate > 0 && vals.lpiMinRate > vals.lpiRate) err.lpiMinRate = "Must not exceed the LPI rate.";
  }
  return err;
}

/** Workspace UI action on an AR request: Assign to me (AR-00, 2026-11-16: the only case action besides Save; Request info, Reject and Complete are retired, AR uses the State dropdown). */
export function requestAction(id, action) {
  const r = reqById(id); if (!r) return "Record not found.";
  if (action === "assign") {
    r.assignedTo = me().id; r.assignmentGroup = r.assignmentGroup || "g_ar";
    if (WS_FORMS.includes(r.form)) { const prev = { state: r.state, assignedTo: null }; wsAssignedRule(r, prev); journal(r, "system", `Assigned to ${me().name}${prev.state === "new" ? "; state changed to Assigned" : ""}.`); }   // AR-xi decision 9: AWA accept / Assign to me
    else if (r.state === "new") { r.state = "work_in_progress"; journal(r, "system", `Assigned to ${me().name}; state changed to Work in progress.`); }
    else journal(r, "system", `Assigned to ${me().name}.`);
  }
  return null;
}

/** Portal: requester adds a comment. Business rule: reply on Awaiting requestor information moves the case back to Work in progress (substate cleared). */
export function portalComment(id, text) {
  const r = reqById(id), t = String(text || "").trim(); if (!r || !t) return "Write a message first.";
  journal(r, "comment", t);
  if (r.state === "awaiting_requestor_info") { r.state = "work_in_progress"; r.substate = ""; journal(r, "system", "Requester replied; state changed to Work in progress."); }
  return null;
}

/** UI action: Issue invoice. Business rule: linked AR request moves to Invoiced with a requester-visible comment. */
export function issueInvoice(id) {
  const i = S.invoices.find(x => x.id === id); if (!i || i.state !== "draft") return "Only draft invoices can be issued.";
  if (!(i.amount > 0) || !i.customerId || !i.desc) return "Customer, description and amount are required before issuing.";
  if (!i.approvalDate) return "Set the Approval date before issuing.";   // CCI decision 9: every invoice
  i.state = "issued"; if (!i.date) i.date = isoToday();
  if (!i.due) { const k = ctrById(i.contractId), c = custById(i.customerId); i.due = addDays(i.date, termsDays(k)); }
  const r = reqById(i.requestId);
  if (r) { journal(r, "comment", `Invoice ${i.number} (${i.desc}) was issued on ${i.date} for SGD ${(i.amount / 100).toFixed(2)}, due ${i.due}.`); updateBilled(r); }
  return null;
}

/** UI action: Cancel invoice (only when no BSU deposit is matched to it). */
export function cancelInvoice(id) {
  const i = S.invoices.find(x => x.id === id); if (!i) return "Record not found.";
  if ((invoiceUse().applied[i.id] || 0) > 0) return "A BSU deposit is matched to this invoice. Remove the match first.";
  i.state = "cancelled";
  for (const a of S.allocations) if (a.status === "proposed" && a.invoiceId === i.id) { a.status = "removed"; a.reason = `Proposal removed: ${i.number} was cancelled.`; }
  const r = reqById(i.requestId);
  if (r) { journal(r, "work_note", `Invoice ${i.number} was cancelled.`); updateBilled(r); }
  return null;
}

/** Generic form save: coerce values by field type, validate, write. Returns {errors} or {rec}. */
export function saveRecord(table, id, raw) {
  if (table === "allocations" && raw.amendOf && !raw.amending) return withoutAlloc(raw.amendOf, () => saveRecord(table, id, { ...raw, amending: true }));   // D43: checked with this allocation's own money free
  // BSU decision 21: New allocation (from a deposit, invoice or Collections case). Manual only (D5); stored on S.allocations.
  if (table === "allocations") {
    // BSU decision 39: the allocation fills one invoice line or one collection item (AR-v Cash Bail: the case, until its table is defined)
    const errors = {}, cb = raw.requestId && S.requests.find(x => x.id === raw.requestId)?.colCategory === "cash_bail";
    const tid = raw.invLineId || raw.colItemId || (cb ? raw.requestId : null);
    if (!raw.depositId) errors.depositId = "Choose a BSU deposit.";
    if (!raw.invoiceId === !raw.requestId) errors.invoiceId = "Choose either an invoice or a Collection case.";
    else if (raw.invoiceId && !raw.invLineId) errors.invLineId = "Choose the invoice line.";
    else if (raw.requestId && !cb && !raw.colItemId) errors.colItemId = "Choose the collection item.";
    if (raw.amendOf && !(raw.amendReason || "").trim()) errors.amendReason = "Enter a reason for the amendment.";
    const amt = raw.amount === undefined || raw.amount === "" ? null : typeof raw.amount === "number" ? raw.amount : cents(raw.amount);
    if (!Object.keys(errors).length) {
      const p = S.deposits.find(x => x.id === raw.depositId);
      const vase = raw.invLineId ? S.invLines.find(x => x.id === raw.invLineId) : raw.colItemId ? S.colItems.find(x => x.id === raw.colItemId) : null;
      const left = p ? remainingToApply(p, matchOf(p.id)) : 0, room = vase ? vaseDue(vase) : left;
      const planAmt = amt > 0 ? amt : Math.min(left, room);
      const rows = codingRows({ invoiceId: raw.invoiceId, invLineId: raw.invLineId, requestId: raw.requestId, colItemId: raw.colItemId, amount: planAmt }, raw.glRows);
      const block = codingBlock(rows, !!raw.glCodingConfirmed);
      if (block) errors.glCoding = block;
      else if (raw.amendOf) { const a = S.allocations.find(x => x.id === raw.amendOf), st = a?.status; if (a) a.status = "accepted";
        const e = amendAllocation(raw.amendOf, { targetId: tid, amount: amt, rows, reason: raw.amendReason }); if (a) a.status = st; if (e) errors.amount = e; }
      else { const e = allocate(raw.depositId, tid, amt, raw.reason, { rows }); if (e) errors.amount = e; }
    }
    return Object.keys(errors).length ? { errors } : { rec: { id: raw.depositId }, alloc: true, amended: !!raw.amendOf };
  }
  const def = TABLES[table], vals = {};
  for (const f of def.fields) {
    if (!(f.key in raw) || f.readonly) continue;
    let v = raw[f.key];
    if (f.type === "Currency") v = typeof v === "number" ? v : v === "" ? 0 : cents(v);
    else if (f.type === "Integer" || f.type === "Decimal") v = v === "" ? 0 : Number(v);
    else if (f.key === "aliases") v = Array.isArray(v) ? v : String(v).split(",").map(s => s.trim()).filter(Boolean);
    else v = typeof v === "string" ? v.trim() : v;
    if (f.type === "Reference" && v === "") v = null;
    vals[f.key] = v;
  }
  const existing = id && !String(id).startsWith("new") ? recById(table, id) : null;
  const merged = { ...(existing || {}), ...vals };
  if (table === "contracts" && !merged.contractType) merged.contractType = vals.contractType = "contract";
  // D35: workspace-created AR forms have their own mandatory fields (the AR-i ones don't apply); New creates the case
  const wsForm = table === "requests" && WS_FORMS.includes(existing ? existing.form : raw.form);
  if (wsForm && !existing) { const d = { ...vals, form: raw.form }; const e = validateWS(d); return Object.keys(e).length ? { errors: e } : { rec: createWsCase(d) }; }
  const errors = wsForm ? validateWS(merged) : validate(table, merged);
  if (table === "contacts" && S.contacts.some(c => c.id !== merged.id && c.customerId === merged.customerId && c.department === merged.department)) errors.department = `This customer already has a ${merged.department} billing contact. Edit that one instead.`;
  if (table === "contracts" && S.contracts.some(k => k.id !== merged.id && k.number && k.number.toLowerCase() === String(merged.number || "").toLowerCase())) errors.number = `Contract ${merged.number} already exists.`;
  if (table === "contracts" && merged.contractType === "contract" && !String(merged.number || "").trim()) errors.number = "Enter the contract number.";
  // CCI decision 23: a billing line's GST and total are calculated as on the AR-i form; a new line gets the next item number
  if (table === "lines") { merged.gstOption ||= "before"; const c = itemCalc(merged); Object.assign(vals, { gstOption: merged.gstOption, gstRate: gstRateOf(merged), amount: c.amount, gst: c.gst, total: c.total });
    if (!existing) { const rq = merged.requestId ?? raw.requestId, ct = merged.contractId ?? raw.contractId;
      vals.seq = S.lines.filter(l => rq ? l.requestId === rq : !l.requestId && l.contractId === ct).length + 1; } }
  if (table === "schedules") { vals.gstOption = merged.gstOption ||= "before"; vals.gstRate = gstRateOf(merged); }   // D40
  if (table === "schedules" && merged.contractId) vals.customerId = ctrById(merged.contractId)?.customerId || merged.customerId;
  if (table === "contracts" && merged.giroStatus !== "active" && merged.giroCaseId) merged.giroCaseId = vals.giroCaseId = null;   // AR-ix decision 11
  if (table === "contracts" && merged.giroStatus === "active" && !merged.giroCaseId) errors.giroCaseId = "Choose the AR-ix case whose GIRO is active.";
  if (table === "contracts" && merged.contractType === "shell" && !merged.department) errors.department = "A No contract record needs a department.";
  if (table === "customers" && merged.companyId && S.customers.some(c => c.id !== merged.id && c.companyId === merged.companyId)) errors.companyId = `${companyById(merged.companyId)?.name} already has a customer record. One customer per company (D26).`;
  if (table === "schedules" && merged.firstDate && cycleDay(ctrById(merged.contractId)) && +merged.firstDate.slice(8, 10) !== cycleDay(ctrById(merged.contractId)))
    errors.firstDate = `The contract billing cycle is the ${cycleDay(ctrById(merged.contractId)) === 1 ? "1st" : "15th"} of the month: choose a first billing date on that day.`;
  if (table === "schedules" && merged.requestId) {
    const r = reqById(merged.requestId);
    if (r && r.contractId !== merged.contractId) errors.requestId = "Choose an AR-i case on this contract.";
  }
  if (table === "requests" && existing && isARi(existing) && merged.linkContract && merged.linkCustomer && ctrById(merged.linkContract)?.customerId !== merged.linkCustomer)
    errors.linkContract = "Choose a contract of the linked customer.";
  if (Object.keys(errors).length) return { errors };
  // AR-00 2026-11-16: State dropdown. Substate only for Awaiting requestor information; a state change is journalled.
  // AR-ix: setting Contract on the case replaces the retired Link contract (the customer follows the contract).
  if (table === "requests" && existing) {
    if (merged.state !== "awaiting_requestor_info") vals.substate = "";
    if (wsForm && "requestedFor" in vals && vals.requestedFor !== existing.requestedFor) { const u = userById(vals.requestedFor);   // D35: name and email follow the requester
      Object.assign(vals, { requesterName: u?.name || "", requesterEmail: u?.email || "" }); journal(existing, "system", `Requester changed to ${u?.name || "—"}.`); }
    if (wsForm) { const m = { ...existing, ...vals }; for (const k of clearHidden("requests", m)) vals[k] = ""; wsAssignedRule(m, existing);
      for (const k of ["state", "assignedOn", "lastReminder"]) if (m[k] !== existing[k]) vals[k] = m[k]; vals.title = wsTitle(m); }   // UI policy: hidden attachments blanked
    if ("state" in vals && vals.state !== existing.state) journal(existing, "system", `State changed to ${def.fields.find(f => f.key === "state").choices.find(c => c[0] === vals.state)?.[1] || vals.state}.`);
    // D31 Link section: Link Customer Reference sets the case's customer; Link Contract Reference sets its contract
    // (AR-i: and every billing line's contract; AR-ix: the customer follows the contract)
    if ("linkCustomer" in vals && vals.linkCustomer && vals.linkCustomer !== existing.linkCustomer) {
      Object.assign(vals, { customerId: vals.linkCustomer, newCustomer: false });
      journal(existing, "system", `Link Customer Reference set to ${custById(vals.linkCustomer)?.uen || "—"} (${custById(vals.linkCustomer)?.name}).`);
    }
    if ("linkContract" in vals && vals.linkContract && vals.linkContract !== existing.linkContract) {
      const k = ctrById(vals.linkContract);
      if (k) {
        vals.contractId = k.id; if (existing.form === "AR-ix") Object.assign(vals, { customerId: k.customerId, newCustomer: false });
        if (isARi(existing)) for (const l of reqLines(existing)) l.contractId = k.id;
        journal(existing, "system", `Link Contract Reference set to ${k.ctrId || k.number} (${k.number}).`);
      }
    }
  }
  if (table === "contracts" && existing && !String(merged.number || "").trim()) vals.number = existing.ctrId;
  const wasState = existing?.state;
  if (existing) {
    Object.assign(existing, vals);
    if (table === "customers") S.invoices.forEach(i => { if (i.customerId === existing.id) i.customer = existing.name; });
    if (table === "invoices") { existing.customer = custById(existing.customerId)?.name || "";
      // CCI decision 26 (interim): a draft's single line made from the invoice amount follows a changed amount
      const ls = S.invLines.filter(l => l.invoiceId === existing.id); if (ls.length === 1 && !ls[0].lineId && existing.state === "draft") {
        const g = existing.amount === ls[0].total ? ls[0].gst : ls[0].gst ? gstCalc(existing.amount, "inclusive", ls[0].gstRate).gst : 0;   // D40: GST follows a changed total
        Object.assign(ls[0], { amount: existing.amount - g, gst: g, total: existing.amount, desc: existing.desc }); } }
    if (table === "requests") existing.updated = isoToday();
    return { rec: existing };
  }
  const rec = { id: uid(table[0]), ...vals };
  // read-only values prefilled by the page that opened the new record (e.g. the contract of a new billing line or invoice, #10)
  for (const f of def.fields) if (f.readonly && !f.auto && f.key in raw && raw[f.key] != null && rec[f.key] === undefined) rec[f.key] = raw[f.key];
  if (def.prefix && !rec.number) rec.number = nextNumber(table);
  if (table === "invoices") Object.assign(rec, { state: "draft", customer: custById(rec.customerId)?.name || "", currency: "SGD" });   // manual invoice from the contract (CCI decision 14)
  if (table === "customers") { Object.assign(rec, { aliases: rec.aliases || [] }); withCompany(rec); }
  if (table === "contracts") Object.assign(rec, { terms: rec.terms || 30 });
  if (table === "bankAccounts") rec.currency = "SGD";
  S[table].push(rec);
  if (table === "invoices") makeInvoiceLines(rec);   // CCI decision 25: no invoice without lines (one line until AR adds the case's lines, CCI open question 21)
  if (table === "contracts") { assignContractIds(); if (!rec.number) rec.number = rec.ctrId; }   // No contract without a number shows its Contract ID
  return { rec };
}

// ---------- record history (sys_audit) ----------
// The build audits every x_ar table (dictionary "Audit" on). The prototype emulates it by diffing the data
// tables on each render: inserts become "Created", changed schema fields become one entry each.
const AUDITED = Object.keys(TABLES);
let auditBase = null;
const snap = r => Object.fromEntries(Object.entries(r).filter(([k]) => k !== "activity").map(([k, v]) => [k, JSON.stringify(v ?? null)]));
function snapshot() { const out = {}; for (const t of AUDITED) { out[t] = {}; for (const r of S[t] || []) out[t][r.id] = snap(r); } return out; }
const nowStamp = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19); };
/** Called by render(): record what changed since the last render. resetAudit() after loading sample data. */
export function auditTick() {
  const cur = snapshot();
  if (auditBase) {
    const at = nowStamp(), by = me()?.id;
    for (const t of AUDITED) for (const [id, after] of Object.entries(cur[t])) {
      const before = auditBase[t][id];
      if (!before) { S.history.push({ table: t, id, at, by, kind: "created" }); continue; }
      for (const f of TABLES[t].fields) {
        const a = before[f.key] ?? "null", b = after[f.key] ?? "null";
        if (a !== b) S.history.push({ table: t, id, at, by, kind: "update", field: f.key, old: JSON.parse(a), new: JSON.parse(b) });
      }
    }
  }
  auditBase = cur;
}
export function resetAudit() { auditBase = null; }
export const historyOf = (table, id) => S.history.filter(h => h.table === table && h.id === id).slice().reverse();
