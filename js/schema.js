// ServiceNow build model: scoped custom tables, fields, choices and roles.
// This file is the single source for record forms, list columns, the Show IDs overlay
// and SERVICENOW_MAPPING.md (regenerate with `node tools/mapping.mjs`). No DOM access here.

export const SCOPE = "x_ar"; // placeholder: replace with the real application scope, e.g. x_1234_ar

export const ROLES = {
  ar: { role: `${SCOPE}.ar_team`, label: "Accounts receivable team", ui: "Receivables Workspace (UI Builder, configurable workspace)",
    can: "Read/write all AR tables; works AR request cases, issues invoices, uploads bank statements (BSU), matches BSU deposits to invoices." },
  project: { role: `${SCOPE}.project_team`, label: "Company project team", ui: "Service Portal / Employee Center",
    can: "Submit AR forms (record producers AR-i … AR-xvi) and read/comment on their own AR requests. Read customers, contracts, billing contacts and which customer documents are on file. No workspace access." }
};

// AR-00 decision (2026-11-16): case states and substates, owner's wording. AR sets them with the State dropdown on the case.
const STATE_REQ = [["new", "New"], ["assigned", "Assigned"], ["work_in_progress", "Work in progress"], ["awaiting_requestor_info", "Awaiting requestor information"], ["closed_complete", "Closed complete"], ["closed_incomplete", "Closed incomplete"], ["cancelled", "Cancelled"]];
const SUBSTATE_REQ = [["awaiting_input", "Awaiting input"], ["awaiting_comment", "Awaiting comment"]];

/** The 11 operational departments (D11). Bank accounts may also belong to Finance. */
export const DEPARTMENTS = ["Engineering", "Marine", "Digital", "Infrastructure", "Energy", "Facilities", "Logistics", "Healthcare", "Environmental", "Rail", "Advisory"];
const DEPT_CHOICES = DEPARTMENTS.map(d => [d, d]);
/** Sub-BUs per department (mock data until the client supplies the real list). [value, label, department]. */
const SUB_BU_NAMES = {
  Engineering: ["Civil & Structural", "M&E Services", "Geotechnical"], Marine: ["Port Works", "Offshore", "Dredging"], Digital: ["Data & AI", "Platforms", "Cyber"],
  Infrastructure: ["Roads", "Water", "Urban Systems"], Energy: ["Power Grid", "Solar", "Gas"], Facilities: ["Property Management", "Carparks", "Retail Leasing"],
  Logistics: ["Warehousing", "Cold Chain", "Freight"], Healthcare: ["Hospitals", "Clinics", "Med Tech"], Environmental: ["Waste", "Air & Noise", "Ecology"],
  Rail: ["Signalling", "Rolling Stock", "Track Works"], Advisory: ["Strategy", "Transactions", "Risk"]
};
export const DEPT_SUB_BUS = DEPARTMENTS.flatMap(d => SUB_BU_NAMES[d].map((n, i) => [`${d.slice(0, 3).toUpperCase()}-${i + 1}`, n, d]));

/** Portal AR forms catalogue (D9): AR-i … AR-xvi. Built forms are listed in AR_FORMS.active. */
/** Collections (D28, D30): AR-iii, AR-iv and AR-v are one form. Its tiles open the same form with the type preselected;
 *  the case records ar_form = COL and the chosen type in collection_type. Names and descriptions: placeholders until the owner gives them. */
export const COLLECTION_TILES = ["AR-iii", "AR-iv", "AR-v"];
/** Imprest account forms (D36, replaces D34): AR-xiii *Imprest account recoup* and AR-xiv *Imprest account reconcile*, two
 *  separate forms and tiles again; each case records its own ar_form. Form names: placeholders (AR-xiii / AR-xiv open questions). */
export const IMPREST_TILES = ["AR-xiii", "AR-xiv"];
export const IMPREST_NAMES = { "AR-xiii": "Imprest account recoup", "AR-xiv": "Imprest account reconcile" };
/** Imprest account dropdown, kept as it is (owner, 2026-12-21: do not change the options). How the list is maintained: AR-xiii open question 2. */
export const IMPREST_ACCOUNTS = [["A", "Imprest account A"], ["B", "Imprest account B"], ["C", "Imprest account C"]];
/** AR-xiv decision 3: the requesting department decides the uploads. The department the owner calls SPS also attaches the bank recon
 *  statement. SPS is not in the mock department list, so Facilities stands in for it (AR-xiv open question 2). */
export const RECON_SPS_DEPTS = ["Facilities"];
export const COLLECTIONS_FORM = "COL";
/** Workspace-created AR forms (D35): no portal form; AR creates the case in the workspace (New on the form's list) and picks the requester.
 *  AR-xi: deposit / imprest account reconciliation (AR-xi module); AR-xvi: bank reconciliation (AR-xvi module). Form names are placeholders. */
export const WS_FORMS = ["AR-xi", "AR-xvi"];
export const WS_FORM_NAMES = { "AR-xi": "Deposit / imprest account reconciliation", "AR-xvi": "Bank reconciliation" };
/** Assigned state (AR-xi decision 9): only workspace-created forms use it; other AR forms never show it. */
export const WS_ONLY_STATES = ["assigned"];
/** Reminder (AR-xi decision 10): a case still Assigned this many days after it was assigned gets a reminder to the processing officer. System property x_ar.recon_reminder_days. */
export const RECON_REMINDER_DAYS = 5;
/** AR-xi account type (AR-xi decisions 2, 3). The accounts themselves are the Recon accounts master table (D37). */
export const RECON_ACCT_TYPES = [["deposit", "Deposit account"], ["imprest", "Imprest account"]];
export const AR_FORMS = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii", "xiii", "xiv", "xv", "xvi"].map((r, n) => ({
  code: `AR-${r}`, name: WS_FORM_NAMES[`AR-${r}`] || (n === 12 || n === 13 ? IMPREST_NAMES[`AR-${r}`] : n === 0 ? "New AR request" : n === 1 ? "Refund request" : n === 9 ? "Refund (payment / journal)" : n === 8 ? "GIRO authorisation" : n >= 2 && n <= 4 ? "Submission of Supporting Documents – Collections" : "To be defined"),
  desc: n === 0 ? "Bill a customer: one-off and recurring lines, new or existing customer. Customer documents are given once."
    : n === 1 ? "Request refunds with the Excel template. Each Excel row becomes an AR2 task."
    : n === 9 ? "Refund by payment to a beneficiary / vendor, or by journal (forfeiture to state, reclassification), with the AR10 Excel template."
    : n === 8 ? "Add or remove GIRO (direct debit) on a contract: rental, carpark or other charges."
    : n >= 2 && n <= 4 ? "Money collected without an invoice. One form for AR-iii, AR-iv and AR-v."
    : n === 12 ? "Recoup an imprest account." : n === 13 ? "Reconcile an imprest account."
    : WS_FORM_NAMES[`AR-${r}`] ? "Raised by Accounts Receivable in the workspace. No portal form." : "Form not yet specified.",
  wsOnly: !!WS_FORM_NAMES[`AR-${r}`],   // D35: shown greyed out in the catalogue
  active: n === 0 || n === 1 || n === 8 || n === 9 || (n >= 2 && n <= 4) || n === 12 || n === 13
}));
/** AR-ii Reason for Refund (AR-ii decision 2): placeholders A / B / C until the client gives the list; Others last. */
export const REFUND_REASONS = [["A", "A"], ["B", "B"], ["C", "C"], ["others", "Others"]];
/** AR2 task state (AR-ii decision 5; wording to confirm, AR-ii open question 3). */
export const REFUND_TASK_STATES = [["open", "Open"], ["work_in_progress", "Work in progress"], ["closed_complete", "Closed complete"], ["closed_incomplete", "Closed incomplete"]];
/** Collection type choices (D30; labels AR-iii decision 22, #12). */
export const COLLECTION_TYPES = [["AR-iii", "AR-iii Counter/UPOS Terminals"], ["AR-iv", "AR-iv Miscellaneous/Ad hoc"], ["AR-v", "AR-v Cash Bail/Seized Monies/Restitution"]];
/** The catalogue shows one tile for the Collections form (AR-iii decision 22): the AR-iii entry stands for all three. */
export const COLLECTIONS_NAME = "Submission of Supporting Documents – Collections";
/** Collections category (D28): money collected without an invoice. A BSU deposit can be matched to an open case of these forms (D29). */
export const COLLECTION_FORMS = ["COL"];   // D30: one Collections form; the case's collection_type says AR-iii, AR-iv or AR-v
export const GIRO_PURPOSES = [["rental", "Rental"], ["carpark", "Carpark"], ["others", "Others"]];
export const GIRO_TYPES = [["add", "Add GIRO"], ["remove", "Remove GIRO"]];
const GIRO_STATUS = [["active", "Active"], ["none", "Not active"]];

export const LINE_TYPES = [["one_off", "One-off"], ["recurring", "Recurring"]];
export const FREQUENCIES = [["monthly", "Monthly", 1], ["quarterly", "Quarterly", 3], ["half_yearly", "Half-yearly", 6], ["annually", "Annually", 12]];
export const DOC_TYPES = [["contract", "Signed contract / PO"], ["acra", "Company registration (ACRA / UEN)"], ["billing_form", "Billing contact & address form"]];
export const CONTRACT_OPTIONS = [["existing", "Existing contract"], ["new", "New contract"], ["none", "No contract required"]];
// CCI decision (2026-11-16): field contract_type is labelled Contract category; "shell" records are labelled No contract.
export const CONTRACT_TYPES = [["contract", "Contract"], ["shell", "No contract"]];
export const AGENCY_TYPES = [["M", "M"], ["SB", "SB"], ["PV", "PV"]];
const YES_NO = [["yes", "Yes"], ["no", "No"]];
// ---------- Collections form, phase 1 (AR-iii decisions 12–17, #9) ----------
/** AR3 collection types (#9 §7, spec examples). Duplicates allowed (owner). */
export const AR3_TYPES = ["Cashcard", "Credit Card", "NETS", "NETS FlashPay", "NETS Scan/QR"].map(x => [x, x]);
/** AR5 categories (#9 §9). */
export const AR5_CATEGORIES = [["cash_bail", "Cash Bail"], ["seized", "Seized Monies"], ["restitution", "Restitution"]];
/** AR5 case status per category (#9 §9.1–9.3; subject to final business confirmation). [value, label, category] */
export const AR5_STATUS = [   // AR-iii decisions 19, 22: Case Pending / Case Closed for every category
  ["pending", "Case Pending", "cash_bail"], ["case_closed", "Case Closed", "cash_bail"],
  ["pending", "Case Pending", "seized"], ["case_closed", "Case Closed", "seized"],
  ["pending", "Case Pending", "restitution"], ["case_closed", "Case Closed", "restitution"]
];
const AR5_ALL = ["cash_bail", "seized", "restitution"];
/** Type of billing (AR-i decision 43). 5 and 6: no customer or contract on the AR-i. */
export const BILLING_KINDS = [["general", "General"], ["rental", "Rental"], ["carpark", "Carpark"], ["courses", "Courses"], ["5", "5"], ["6", "6"]];
export const NO_CUSTOMER_BILLING = ["5", "6"];
export const CONTRACT_CATEGORIES = [["recurring", "Recurring"], ["ad_hoc", "Ad-hoc"]];
/** AR-i invoice timing for one-invoice requests (AR-i decision 38). */
export const INVOICE_TIMING = [["per_cycle", "Per Billing Cycle"], ["expedited", "Expedited"]];
export const BILLING_CYCLES = [["first", "1st of the month"], ["fifteenth", "15th of the month"], ["others", "Others"]];
/** GST (D40): the user says how GST is given and picks the rate. Build: default rate and choices from a system property / choice list, e.g. x_ar.gst_rate. */
export const GST_RATE = 9;   // default rate (%)
export const GST_RATES = [["7", "7%"], ["8", "8%"], ["9", "9%"]];
export const GST_OPTIONS = [["before", "Before GST (GST will be added)"], ["none", "No GST"], ["inclusive", "Inclusive of GST (GST will be reversed)"]];
/** GST in cents, rounded half up to the cent (D40). before: GST = amount × rate; inclusive: GST = amount × rate ÷ (100 + rate), net = amount − GST; none (or empty): no GST. */
export function gstCalc(entered, option, rate = GST_RATE) {
  const a = entered || 0, r = +rate || GST_RATE;
  if (option === "before") { const gst = Math.round(a * r / 100); return { net: a, gst, total: a + gst }; }
  if (option === "inclusive") { const gst = Math.round(a * r / (100 + r)); return { net: a - gst, gst, total: a }; }
  return { net: a, gst: 0, total: a };
}
/** Short text of a GST choice, e.g. "Inclusive of GST, 8%". */
export const gstText = x => x.gstOption === "before" || x.gstOption === "inclusive" ? `${x.gstOption === "before" ? "Before GST" : "Inclusive of GST"}, ${x.gstRate || GST_RATE}%` : "No GST";
const GST_RATE_SHOWN = { key: "gstOption", in: ["before", "inclusive"] };
/** The GST columns of an amount (D40): the two choices, then the calculated amounts. */
const gstFields = (def, { net = true, total = true } = {}) => [
  { key: "gstOption", name: "gst_option", label: "GST", type: "Choice", choices: GST_OPTIONS, noBlank: true, default: def, help: "D40: how the amount is given. Before GST: GST is added. No GST. Inclusive of GST: GST is worked out first, then subtracted" },
  { key: "gstRate", name: "gst_rate", label: "GST rate", type: "Choice", choices: GST_RATES, noBlank: true, default: String(GST_RATE), showIf: GST_RATE_SHOWN, help: "D40: picked by the user; not used for No GST" },
  ...(net ? [{ key: "net", name: "amount_excl_gst", label: "Amount (w/o GST)", type: "Currency", readonly: true, help: "Calculated (D40)" }] : []),
  { key: "gst", name: "gst_amount", label: "GST amount", type: "Currency", readonly: true, help: "Calculated, rounded to the cent (D40)" },
  ...(total ? [{ key: "total", name: "total_amount", label: "Total amount", type: "Currency", readonly: true, help: "Calculated: amount (w/o GST) + GST" }] : [])
];
/** System property x_ar.gst_account_code (BSU decision 38): the GST code suggested first. The officer picks between the GST codes in master data (D41). */
export const GST_ACCOUNT_CODE = "2310";
export const PAYMENT_TERM_CHOICES = [["30", "30 days"], ["others", "Others"]];

export const TABLES = {
  requests: {
    table: `${SCOPE}_request`, label: "AR request", plural: "AR requests", extends: "task", display: "number", prefix: "ARQ",
    note: "Case raised by the project team through an AR form record producer (AR-i … AR-xvi). Extends Task for assignment, SLAs and the activity stream.",
    fields: [
      { key: "number", name: "number", label: "Number", type: "String", readonly: true, auto: "ARQ0001000" },
      { key: "state", name: "state", label: "State", type: "Choice", choices: STATE_REQ, mandatory: true, help: "Set by AR with the dropdown on the case and Save (AR-00 decision, 2026-11-16). Assign to me moves New to Work in progress; a portal reply moves Awaiting requestor information to Work in progress. AR-xi / AR-xvi only: Assigned (New → Assigned when an officer is set, then the officer moves it to Work in progress; AR-xi decision 9)" },
      { key: "substate", name: "substate", label: "Substate", type: "Choice", choices: SUBSTATE_REQ, showIf: { key: "state", eq: "awaiting_requestor_info" }, help: "Only for Awaiting requestor information; optional; cleared when the state changes. AR only (not shown on the portal)" },
      { key: "requestedBy", name: "opened_by", label: "Requested by", type: "Reference", ref: "users", readonly: true },
      { key: "form", name: "ar_form", label: "AR form", type: "Choice", choices: [...AR_FORMS.filter(f => !COLLECTION_TILES.includes(f.code)).map(f => [f.code, `${f.code} ${f.name}`]), ["COL", "Collections (AR-iii, AR-iv, AR-v)"]] , readonly: true, help: "Collections cases: COL, with the type in collection_type (D30)" },
      { key: "urgentReason", name: "urgent_explanation", label: "Please provide an explanation on why this is an urgent request.", type: "String (4000)", wide: true, help: "AR-ii (#13): free text, optional, always shown (AR-ii decision 4); portal help text: To explain why this request is urgent. AR-x (#14): shown and mandatory only when Expedited = Yes (UI policy; AR-x decision 4). AR-xiii: the same (AR-xiii decision 13)" },
      { key: "ar10Expedited", name: "expedited", label: "Expedited", type: "Choice", choices: YES_NO, showIf: { key: "form", in: ["AR-x", "AR-xiii"] }, help: "AR-x (#14): Yes / No, default No. Yes shows the urgent explanation, mandatory (AR-x decision 4). AR-xiii: the last section, with the supervisor approval message and attachment; Yes shows the urgent explanation and the supervisor approval, both mandatory (AR-xiii decision 13)" },
      { key: "ar10Ack", name: "acknowledgement", label: "I confirm the information above is correct.", type: "True/False", showIf: { key: "form", in: ["AR-x", "AR-xiii", "AR-xiv"] }, help: "AR-x (#14): acknowledgement checkbox, optional (AR-x decision 5). Wording is a placeholder (AR-x open question 2). AR-xiii and AR-xiv: same checkbox at the end of the form, optional" },
      { key: "colRemarks", name: "remarks", label: "Remarks", type: "String (4000)", wide: true, help: "Optional free text. Collections: section 4. Remarks, every type, before Supporting Documents (AR-iii decision 22, #12). AR-x: section 4. Remarks (#14). Workspace-created forms: Internal review, AR only (AR-xi decision 4)" },
      // Imprest account forms (D36): AR-xiii recoup and AR-xiv reconcile. Remarks: the shared optional remarks field (AR-xiii decision 12)
      { key: "impAccount", name: "imprest_account", label: "Imprest account", type: "Choice", choices: IMPREST_ACCOUNTS, showIf: { key: "form", in: ["AR-xiii", "AR-xiv"] }, help: "AR-xiii and AR-xiv. Mandatory dropdown; options unchanged (placeholders A / B / C). How the list is maintained: AR-xiii open question 2" },
      { key: "recoupFrom", name: "recoupment_period_from", label: "Recoupment period (from)", type: "Date", showIf: { key: "form", eq: "AR-xiii" }, help: "AR-xiii. Mandatory (AR-xiii decision 11)" },
      { key: "recoupTo", name: "recoupment_period_to", label: "Recoupment period (to)", type: "Date", showIf: { key: "form", eq: "AR-xiii" }, help: "AR-xiii. Mandatory, not before Recoupment period (from) (AR-xiii decision 11)" },
      { key: "docSupervisor", name: "doc_supervisor_approval", label: "Supervisor approval", type: "Attachment", showIf: { key: "ar10Expedited", eq: "yes" }, help: "AR-xiii. Shown and mandatory when Expedited = Yes (AR-xiii decision 13)" },
      { key: "reconMonth", name: "reconcile_month", label: "Month / year of reconcile", type: "Month", showIf: { key: "form", eq: "AR-xiv" }, help: "AR-xiv. Mandatory month and year. ServiceNow: Date variable stored as the 1st of the month, shown as MM/YYYY, or two Choice variables Month and Year (AR-xiv open question 3)" },
      { key: "impCashbook", name: "doc_cashbook", label: "Cashbook (PDF)", type: "Attachment", accept: ".pdf", showIf: { key: "form", eq: "AR-xiv" }, help: "AR-xiv. Mandatory, PDF only (AR-xiv decision 3)" },
      { key: "impBankRecon", name: "doc_bank_recon", label: "Bank recon statement (PDF)", type: "Attachment", accept: ".pdf", showIf: { key: "form", eq: "AR-xiv" }, help: "AR-xiv. Shown and mandatory only when the requesting department is SPS (RECON_SPS_DEPTS), PDF only (AR-xiv decision 3)" },
      { key: "impBankStmt", name: "doc_bank_statement", label: "Bank statement (PDF)", type: "Attachment", accept: ".pdf", showIf: { key: "form", eq: "AR-xiv" }, help: "AR-xiv. Mandatory, PDF only (AR-xiv decision 3)" },
      // Workspace-created AR forms (D35; AR-xi module). General information: AR picks the requester; requester name and email follow the user
      { key: "requestedFor", name: "requested_for", label: "Requester", type: "Reference", ref: "users", refFilter: "project", showIf: { key: "form", in: WS_FORMS }, help: "Workspace-created forms (D35). Mandatory on Save; AR picks the requester (project team users). Blank on auto-created cases until the officer selects one (AR-xi decision 12). Saving copies the user's name and email to requester_name / requester_email and fills Requesting department from the user (changeable). The requester sees the case in My requests" },
      { key: "reconDate", name: "recon_date", label: "Recon date", type: "Date", showIf: { key: "form", eq: "AR-xvi" }, help: "AR-xvi. Mandatory. Auto-created cases: last day of the period (D37)" },
      { key: "reconPeriod", name: "recon_period", label: "Recon period", type: "Month", showIf: { key: "form", eq: "AR-xi" }, help: "AR-xi (replaces Recon date, AR-xi decision 8). Mandatory month and year. ServiceNow: Date stored as the 1st of the month, shown as MM/YYYY. Auto-created cases: the period the job runs for (D37)" },
      { key: "reconDesc", name: "recon_description", label: "Description", type: "String (4000)", wide: true, showIf: { key: "form", in: WS_FORMS }, help: "Workspace-created forms (D35). Mandatory free text" },
      { key: "reconAcctType", name: "recon_account_type", label: "Deposit or imprest account", type: "Choice", choices: RECON_ACCT_TYPES, showIf: { key: "form", eq: "AR-xi" }, help: "AR-xi. Mandatory. Decides the attachments shown (AR-xi decision 3). Label a placeholder (AR-xi open question 1)" },
      { key: "reconAccount", name: "recon_account", label: "Account", type: "Reference", ref: "reconAccounts", showIf: { key: "form", eq: "AR-xi" }, help: "AR-xi. Mandatory. Reference qualifier: active Recon accounts tagged AR-xi of the chosen account type (D37). Read-only on auto-created cases (AR-xi decision 11)" },
      { key: "docGlActivity", name: "doc_gl_activity_report", label: "GL activity report", type: "Attachment", wsUpload: true, showIf: { key: "reconAcctType", eq: "deposit" }, help: "AR-xi Deposit account. Optional (AR-xi open question 3)" },
      { key: "docDepReconPdf", name: "doc_deposit_recon_pdf", label: "Deposit recon statement (PDF)", type: "Attachment", wsUpload: true, accept: ".pdf", showIf: { key: "reconAcctType", eq: "deposit" }, help: "AR-xi Deposit account. Optional, PDF only (AR-xi open question 3)" },
      { key: "docDepReconXl", name: "doc_deposit_recon_excel", label: "Deposit recon statement (Excel)", type: "Attachment", wsUpload: true, accept: ".xlsx,.xls", showIf: { key: "reconAcctType", eq: "deposit" }, help: "AR-xi Deposit account. Optional, xlsx / xls (AR-xi open question 3)" },
      { key: "docCashbookRecon", name: "doc_cashbook_recon_statement", label: "Cash book recon statement (PDF / Excel)", type: "Attachment", wsUpload: true, accept: ".pdf,.xlsx,.xls", showIf: { key: "reconAcctType", eq: "imprest" }, help: "AR-xi Imprest account. Optional; one file, PDF or Excel (AR-xi open question 3)" },
      { key: "docBankReconImp", name: "doc_bank_recon_imprest", label: "Bank recon statement (PDF / Excel)", type: "Attachment", wsUpload: true, accept: ".pdf,.xlsx,.xls", showIf: { key: "reconAcctType", eq: "imprest" }, help: "AR-xi Imprest account. Optional; one file, PDF or Excel (AR-xi open question 3)" },
      { key: "docBankStmtImp", name: "doc_bank_statement_imprest", label: "Bank statement", type: "Attachment", wsUpload: true, showIf: { key: "reconAcctType", eq: "imprest" }, help: "AR-xi Imprest account. Optional (AR-xi open question 3)" },
      // AR-xvi bank reconciliation (AR-xvi decisions 2, 3)
      { key: "bankReconAccount", name: "bank_recon_account", label: "Bank account", type: "Reference", ref: "reconAccounts", showIf: { key: "form", eq: "AR-xvi" }, help: "AR-xvi. Mandatory. Reference qualifier: active Recon accounts tagged AR-xvi (D37). Read-only on auto-created cases (AR-xvi decision 7)" },
      { key: "docControlBook", name: "doc_control_book", label: "Control book", type: "Attachment", wsUpload: true, showIf: { key: "form", eq: "AR-xvi" }, help: "AR-xvi upload. Optional (AR-xvi open question 3)" },
      { key: "docBankRecon", name: "doc_bank_recon_statement", label: "Bank recon statement", type: "Attachment", wsUpload: true, showIf: { key: "form", eq: "AR-xvi" }, help: "AR-xvi upload. Optional (AR-xvi open question 3)" },
      { key: "docBankStatement", name: "doc_bank_statement", label: "Bank statement", type: "Attachment", wsUpload: true, showIf: { key: "form", eq: "AR-xvi" }, help: "AR-xvi upload. Optional (AR-xvi open question 3)" },
      { key: "docGlBalance", name: "doc_gl_balance_activity", label: "GL balance and activity/transaction reports", type: "Attachment", wsUpload: true, showIf: { key: "form", eq: "AR-xvi" }, help: "AR-xvi upload. Optional; one file (AR-xvi open question 3)" },
      // Internal review (AR-xi decision 4, AR-xvi decision 4): Assignment group, Assigned to, Date of endorsement, State (the case state), Remarks
      // D37: auto-creation and the Assigned reminder (AR-xi decisions 9–12)
      { key: "autoCreated", name: "auto_created", label: "Auto-created", type: "True/False", readonly: true, showIf: { key: "form", in: WS_FORMS }, help: "Set by the scheduled job that creates one case per Recon account and form (D37). Makes the account read-only" },
      { key: "assignedOn", name: "assigned_on", label: "Assigned on", type: "Date", readonly: true, showIf: { key: "form", in: WS_FORMS }, help: "Business rule: set when the case enters Assigned or its Assigned to changes while Assigned. Starts the reminder clock (AR-xi decision 10)" },
      { key: "lastReminder", name: "last_reminder", label: "Last reminder", type: "Date", readonly: true, showIf: { key: "form", in: WS_FORMS }, help: "Set by the daily reminder job when it reminds the processing officer (AR-xi decision 10)" },
      { key: "endorsementDate", name: "endorsement_date", label: "Date of endorsement", type: "Date", showIf: { key: "form", in: WS_FORMS }, help: "Workspace-created forms, Internal review. Optional; set by AR (AR-xi decision 4)" },
      { key: "colOrigin", name: "submission_origin", label: "Submission Origin", type: "Choice", choices: [["manual", "Manual"], ["system", "System-generated from unreconciled bank statement"]], readonly: true, help: "Collections (#9 §6). System-managed: Manual for portal submissions; system-generated cases are a later phase (AR-iii decision 10)" },
      { key: "colType", name: "collection_type", label: "Collection type", type: "Choice", choices: COLLECTION_TYPES, help: "Collections form (AR-iii module, D30). Mandatory; first question after General information, preselected from the catalogue tile. Choice labels are the codes until the owner gives the wording" },
      // Collections section 3. Collection Details (#9 §7–9; AR-iii decisions 12–17). AR5 fields: none mandatory (owner, decision 14)
      { key: "colDate", name: "collection_date", label: "Collection Date", type: "Date", showIf: { key: "colType", in: ["AR-iii", "AR-iv"] }, help: "AR-iii: mandatory. AR-iv: optional (#9 §7, §8)" },
      { key: "colRef", name: "collection_reference", label: "Reference Number", type: "String", showIf: { key: "colType", eq: "AR-iv" }, help: "AR-iv. Optional (#9 §8)" },
      { key: "colCategory", name: "ar5_category", label: "Category", type: "Choice", choices: AR5_CATEGORIES, showIf: { key: "colType", eq: "AR-v" }, help: "AR-v. Chosen first; shows only that category's fields and document guidance (#9 §9). Mandatory" },
      { key: "ar5Date", name: "date_of_collection", label: "Date of Collection", type: "Date", showIf: { key: "colCategory", in: AR5_ALL }, help: "AR-v, every category (general). Optional until confirmed" },
      { key: "ar5Receipt", name: "g56_receipt_number", label: "G56 Receipt Number", type: "String", showIf: { key: "colCategory", eq: "cash_bail" }, help: "AR-v Cash Bail only (AR-iii decision 19). Optional until confirmed" },
      { key: "bailAmount", name: "bail_amount", label: "Bail Amount Received", type: "Currency", showIf: { key: "colCategory", eq: "cash_bail" }, help: "AR-v Cash Bail. Sets the Request value" },
      { key: "bailorName", name: "bailor_name", label: "Bailor Name", type: "String", showIf: { key: "colCategory", eq: "cash_bail" } },
      { key: "bailAccountCode", name: "bail_account_code", label: "Account Code", type: "Reference", ref: "accountCodes", showIf: { key: "colCategory", eq: "cash_bail" }, help: "AR-v Cash Bail (owner, 2026-12-20; AR-iii open question 22): active account codes. A bank line matched to the case takes this coding (BSU decision 38)" },
      { key: "bailCostCentre", name: "bail_cost_centre", label: "Cost Centre", type: "Reference", ref: "costCentres", showIf: { key: "colCategory", eq: "cash_bail" }, help: "AR-v Cash Bail (owner, 2026-12-20): active cost centres of the Requesting Department" },
      { key: "ibCase", name: "ib_case_number", label: "IB Case Number / WEU Number", type: "String", showIf: { key: "colCategory", eq: "cash_bail" } },
      { key: "caseStatus", name: "case_status", label: "Case Status", type: "Choice", choices: AR5_STATUS, choiceDependsOn: "colCategory", showIf: { key: "colCategory", eq: "cash_bail" }, help: "AR-v Cash Bail: one bailor / accused set per case (AR-iii decision 19). Seized Monies and Restitution have a status per case line" },
      { key: "ar5RefundTo", name: "ar5_refund_to", label: "Refund to", type: "Choice", choices: [["bailor", "Bailor"], ["accused", "Accused"]], showIf: { key: "caseStatus", eq: "case_closed" }, help: "AR-v Cash Bail, when Case Status = Case Closed: whether the refund goes to the bailor or the accused (AR-iii decision 20, #11 E11.15)" },
      { key: "accusedName", name: "accused_name", label: "Accused Name", type: "String", showIf: { key: "colCategory", eq: "cash_bail" } },
      { key: "ar5Forfeit", name: "ar5_forfeit", label: "Forfeit to State", type: "Choice", choices: YES_NO, showIf: { key: "colCategory", eq: "seized" }, help: "AR-v Seized Monies: Yes / No dropdown after the case lines, no default; mandatory on the form (UI policy; AR-iii decisions 19, 20, 24)" },
      { key: "ar5CourtOrder", name: "ar5_court_order", label: "Court Order", type: "Choice", choices: YES_NO, showIf: { key: "colCategory", in: ["seized", "restitution"] }, help: "AR-v Seized Monies and Restitution: Yes / No dropdown after the case lines, no default; mandatory on the form (UI policy; AR-iii decisions 19, 20, 24)" },
      { key: "ar5Invest", name: "ar5_to_be_invested", label: "Whether the seized monies are to be invested", type: "Choice", choices: YES_NO, showIf: { key: "colCategory", eq: "seized" }, help: "AR-v Seized Monies: Yes / No dropdown, no default; mandatory on the form (UI policy; AR-iii decision 25, were radio buttons, #9 §9.4)" },
      { key: "ar5Refund", name: "ar5_refund_required", label: "Refund Required", type: "Choice", choices: YES_NO, showIf: { key: "colCategory", eq: "cash_bail" }, help: "AR-v Cash Bail: Yes / No dropdown, no default; mandatory on the form (UI policy; AR-iii decision 24, was a checkbox by decision 20). Yes shows: Please raise a AR10, with a link to the AR10 form" },
      { key: "ar5RefundS", name: "ar5_refund", label: "Refund Required", type: "Choice", choices: YES_NO, showIf: { key: "colCategory", eq: "seized" }, help: "AR-v Seized Monies: Yes / No dropdown after the case lines, no default; mandatory on the form (UI policy; AR-iii decision 24, was a checkbox by decision 20). Yes shows: Please raise a AR10, with a link to the AR10 form" },
      { key: "requesterName", name: "requester_name", label: "Requester name", type: "String", help: "General information (all AR forms). Mandatory on the form; defaults to the signed-in user's name", default: "gs.getUser().getFullName()" },
      { key: "requesterEmail", name: "requester_email", label: "Email", type: "String", readonly: true, help: "General information (all AR forms). From ServiceNow SSO (sys_user.email); always read-only", default: "gs.getUser().getEmail()" },
      { key: "deptSubBu", name: "department_sub_bu", label: "Sub-BU", type: "Choice", choices: DEPT_SUB_BUS, choiceDependsOn: "department", help: "General information (all AR forms). Sub-BUs of the chosen department (mock list)" },
      { key: "ccList", name: "cc_list", label: "CC list", type: "String (1000)", wide: true, help: "General information (all AR forms). Emails separated by commas; these people can view the case on the portal (Watch list)" },
      { key: "department", name: "department", label: "Requesting department", type: "Choice", choices: DEPT_CHOICES, mandatory: true, tooltip: "Auto-populated from the requester's department. Change it only if you are requesting for another department.", default: "Requester's department (sys_user.department via the variable's default value)" },
      { key: "customerId", name: "customer", label: "Customer", type: "Reference", ref: "customers", help: "Mandatory unless New customer is ticked" },
      { key: "newCustomer", name: "new_customer", label: "New customer", type: "True/False" },
      { key: "newCustName", name: "new_customer_name", label: "New customer name", type: "String", wide: true, help: "Mandatory when New customer" },
      { key: "newCustUen", name: "new_customer_uen", label: "UEN (company registration no.)", type: "String" },
      { key: "newCustAddress", name: "new_customer_address", label: "Registered address", type: "String (1000)", wide: true },
      { key: "contractOption", name: "contract_option", label: "Contract", type: "Choice", choices: CONTRACT_OPTIONS, mandatory: true, help: "Billing is contract level: every billing line sits under a contract, or under the customer's no-contract shell (D15)" },
      // Link section (workspace only, D31): AR links the case to master data it has set up by hand. Saving sets customer / contract.
      { key: "linkCustomer", name: "link_customer", label: "Link Customer Reference", type: "Reference", ref: "customers", help: "AR-i, workspace Link section (D31). x_ar_customer, display value UEN (reference auto-complete shows UEN and name). Saving sets the case's customer. Mandatory before Closed complete" },
      { key: "linkContract", name: "link_contract", label: "Link Contract Reference", type: "Reference", ref: "contracts", help: "AR-i and AR-ix, workspace Link section (D31). x_ar_contract, display value Contract ID (CTR…). Reference qualifier: contracts of the linked customer (AR-i) or of the case's customer (AR-ix). Saving sets the case's contract (AR-i: also every billing line's contract). AR-i: mandatory before Closed complete" },
      { key: "contractId", name: "contract", label: "Contract", type: "Reference", ref: "contracts", dependsOn: "customerId", help: "Existing contract; otherwise set when AR saves Link Contract Reference (D31). Read-only in the workspace" },
      // New contract (AR-i, contract option = new). AR creates the contract by hand from these, then links it (D22, D31).
      { key: "newCtrType", name: "new_contract_type", label: "Contract type", type: "Choice", choices: CONTRACT_CATEGORIES, help: "Mandatory for a new contract" },
      { key: "newCtrNumber", name: "new_contract_number", label: "Contract number", type: "String", help: "Mandatory for a new contract" },
      { key: "newCtrRef", name: "new_contract_ref", label: "Contract reference number", type: "String", help: "AR-i, optional for a new contract. Not on AR-ix (AR-ix decision 25: the GIRO reference giro_reference is used instead)" },
      { key: "newCtrPo", name: "new_contract_po", label: "Contract PO number", type: "String", help: "Optional" },
      { key: "newCtrTitle", name: "new_contract_title", label: "Contract title", type: "String", wide: true, help: "Mandatory for a new contract" },
      { key: "newCtrStart", name: "new_contract_start", label: "Contract start date", type: "Date", help: "Mandatory for a new contract" },
      { key: "newCtrEnd", name: "new_contract_end", label: "Contract end date", type: "Date" },
      { key: "newCtrValue", name: "new_contract_value", label: "Contract value (SGD)", type: "Currency", help: "Mandatory for a new contract" },
      { key: "newCtrCycle", name: "new_contract_billing_cycle", label: "Contract billing cycle", type: "Choice", choices: BILLING_CYCLES, help: "Optional" },
      { key: "newCtrCycleOther", name: "new_contract_billing_cycle_other", label: "Suggested billing cycle", type: "String", showIf: { key: "newCtrCycle", eq: "others" }, help: "Mandatory when the billing cycle is Others" },
      { key: "newCtrInvDate", name: "new_contract_invoice_date", label: "Preferred invoice billing date", type: "Date", help: "Optional" },
      { key: "newCtrTerms", name: "new_contract_payment_terms", label: "Payment terms", type: "Choice", choices: PAYMENT_TERM_CHOICES, help: "Default 30 days" },
      { key: "newCtrTermsOther", name: "new_contract_payment_terms_other", label: "Other payment terms", type: "String", showIf: { key: "newCtrTerms", eq: "others" }, help: "Mandatory when payment terms is Others" },
      { key: "newCtrProrate", name: "new_contract_proration", label: "Proration", type: "Choice", choices: YES_NO, help: "Default No" },
      { key: "newCtrProFirst", name: "new_contract_proration_first", label: "Proration for 1st month", type: "Currency", showIf: { key: "newCtrProrate", eq: "yes" }, help: "Mandatory when proration is Yes" },
      { key: "newCtrProLast", name: "new_contract_proration_last", label: "Proration for last month", type: "Currency", showIf: { key: "newCtrProrate", eq: "yes" }, help: "Mandatory when proration is Yes" },
      { key: "billToName", name: "bill_to_name", label: "Bill-to person", type: "String", help: "Mandatory when the contract (or shell) has no bill-to person yet; AR copies it to the contract by hand (D16 as amended by D31)" },
      { key: "billToEmail", name: "bill_to_email", label: "Bill-to email", type: "String" },
      { key: "billToPhone", name: "bill_to_phone", label: "Bill-to phone", type: "String" },
      { key: "billToAddress", name: "bill_to_address", label: "Billing address", type: "String (1000)", wide: true },
      { key: "title", name: "short_description", label: "Invoice description", type: "String", mandatory: true, wide: true, help: "What the invoice is for; becomes the case's short description and the billing line's description" },
      { key: "attnName", name: "attention_name", label: "Attention to name", type: "String", help: "Optional. Prefilled from the contract's bill-to person" },
      { key: "attnEmail", name: "attention_email", label: "Attention to email", type: "String", help: "Optional; must be a valid email. Prefilled from the contract's bill-to email" },
      { key: "perPeriod", name: "amount_per_period", label: "Amount billed per period", type: "Currency", mandatory: true, help: "Recurring contract: billed every period; ad-hoc or no contract: one invoice of this amount. Before or inclusive of GST, or no GST, as chosen in Amounts entered are … (D40)" },
      { key: "gstOption", name: "gst_option", label: "Amounts entered are …", type: "Choice", choices: GST_OPTIONS, noBlank: true, help: "D40. AR-i: the amount billed (default Before GST). AR-ii: every amount in the Excel. AR-v Cash Bail: the bail amount (default No GST for both). Rows of AR-i, AR-iii, AR-iv, AR-v and AR-x have their own GST choice" },
      { key: "gstRate", name: "gst_rate", label: "GST rate", type: "Choice", choices: GST_RATES, noBlank: true, default: String(GST_RATE), showIf: GST_RATE_SHOWN, help: "D40: 7%, 8% or 9%, picked by the user; not used for No GST" },
      { key: "invoiceTiming", name: "preferred_invoice_date_choice", label: "Preferred invoice date", type: "Choice", choices: INVOICE_TIMING, help: "One-invoice requests only (ad-hoc contract, no contract, or contract type not on file); hidden and cleared for a recurring contract. Optional (AR-i decision 38)" },
      { key: "expediteReason", name: "preferred_invoice_date_justification", label: "Provide Justification for expedited or Off billing cycle request", type: "String (1000)", wide: true, showIf: { key: "invoiceTiming", eq: "expedited" }, help: "Shown when Expedited; optional" },
      { key: "needItems", name: "billing_line_items_required", label: "Require billing line item?", type: "Choice", choices: YES_NO, help: "Yes shows the billing line items table (multi-row variable set)" },
      { key: "amount", name: "amount", label: "Request value", type: "Currency", readonly: true, help: "AR-i: calculated, one-off lines + recurring amount × number of periods. Collections (AR-iii, AR-iv, AR-v): the amount to collect; BSU deposits are matched against it on the case record (D29)" },
      { key: "poNumber", name: "po_number", label: "Customer PO number", type: "String", showIf: { key: "vag", eq: "yes" }, help: "AR-i Invoice details; shown only when V@G = Yes (Agency type SB) (AR-i decision 42)" },
      { key: "pocName", name: "customer_poc_name", label: "POC name", type: "String", help: "AR-i customer details. Found customer: read-only copy of the customer master; new customer: typed in; AR copies it to the customer by hand (D23 as amended by D31)" },
      { key: "pocEmail", name: "customer_poc_email", label: "POC email", type: "String", help: "AR-i customer details; must be a valid email. Same rule as POC name" },
      { key: "agencyType", name: "agency_type", label: "Agency type", type: "Choice", choices: AGENCY_TYPES, help: "AR-i customer details, optional. M, SB or PV (full names to be confirmed). Found customer: read-only from the customer master" },
      { key: "vag", name: "vag", label: "V@G", type: "Choice", choices: YES_NO, showIf: { key: "agencyType", eq: "SB" }, help: "AR-i customer details, optional; only for Agency type SB (AR-i decision 42). Found customer: read-only from the customer master" },
      { key: "subBu", name: "sub_bu", label: "V@G sub-BU", type: "String", showIf: { key: "vag", eq: "yes" }, help: "Optional, free text" },
      { key: "typeOfBilling", name: "type_of_billing", label: "Type of billing", type: "Choice", choices: BILLING_KINDS, help: "AR-i section 2 (AR-i decision 43), before Customer. Contract level: AR copies it to the contract by hand (D31). When an existing contract with a different Type of billing is chosen, the form replaces the value with the contract's and tells the requester (popup). 5 and 6: no Customer or Contract sections" },
      { key: "giroOnContract", name: "giro_on_contract", label: "GIRO on this contract", type: "Choice", choices: YES_NO, readonly: true, help: "Read-only: copied from the contract's GIRO status at submit (set by AR-ix, D21)", tooltip: "GIRO is set by an AR-ix (GIRO authorisation). Raise an AR-ix if this contract needs GIRO." },
      // AR-ix GIRO authorisation (record producer variables; mandatory rules enforced on the form, see AR-ix module)
      // AR-ix decision 14: Type comes first and is limited by the contract. Decisions 17–21, 24 (enhancement set #8): the reference follows Purpose (Add) or Type (Remove);
      // Add GIRO asks the effective start date and the purpose details (decision 15 amended); Remove GIRO asks only the effective end date.
      { key: "giroType", name: "giro_type", label: "Type of request", type: "Choice", choices: GIRO_TYPES, help: "AR-ix. Mandatory. New contract or no contract: Add GIRO only. Existing contract: Add GIRO when GIRO is not active, Remove GIRO only when it is (catalog client script filters the choices)" },
      { key: "giroReference", name: "giro_reference", label: "Contract / tenancy agreement / reference", type: "String", wide: true, showIf: { key: "giroType", in: ["add", "remove"] }, hideIf: { key: "giroPurpose", eq: "carpark" }, help: "AR-ix, Add and Remove GIRO. Optional. Add GIRO: right after Purpose of GIRO/DDA request, hidden when Purpose = Carpark; Remove GIRO: after Type of request (UI policy; AR-ix decisions 19, 24; E8.9–E8.12)" },
      { key: "giroPurpose", name: "giro_purpose", label: "Purpose of GIRO/DDA request", type: "Choice", choices: GIRO_PURPOSES, showIf: { key: "giroType", eq: "add" }, help: "AR-ix Add GIRO. Mandatory. Choices by contract (catalog client script, AR-ix decision 25): No contract required → Carpark, Others; existing or new contract → Rental, Others" },
      { key: "giroPurposeOther", name: "giro_purpose_other", label: "Other purpose", type: "String", wide: true, showIf: { key: "giroPurpose", eq: "others" }, help: "AR-ix. Mandatory when Purpose = Others" },
      { key: "applicantName", name: "giro_applicant_name", label: "Customer name", type: "String", showIf: { key: "giroType", eq: "add" }, help: "AR-ix Add GIRO. Mandatory; prefilled from the contract's bill-to (label: AR-ix decision 20, E8.6)" },
      { key: "applicantEmail", name: "giro_applicant_email", label: "Customer email", type: "String", showIf: { key: "giroType", eq: "add" }, help: "AR-ix Add GIRO. Mandatory; prefilled from the contract's bill-to (label: AR-ix decision 20, E8.6)" },
      { key: "applicantMobile", name: "giro_applicant_mobile", label: "Customer mobile", type: "String", showIf: { key: "giroType", eq: "add" }, help: "AR-ix Add GIRO. Prefilled from the contract's bill-to phone (label: AR-ix decision 20, E8.6)" },
      { key: "giroRemarks", name: "giro_remarks", label: "Remarks", type: "String (1000)", wide: true, showIf: { key: "giroType", eq: "add" }, help: "AR-ix Add GIRO, all purposes. Optional" },
      { key: "giroLocation", name: "giro_location", label: "Location", type: "String", wide: true, showIf: { key: "giroPurpose", in: ["rental", "carpark"] }, help: "AR-ix Rental and Carpark. Mandatory (AR-ix decision 21, E8.15)" },
      { key: "giroStart", name: "giro_start_date", label: "Effective start date", type: "Date", showIf: { key: "giroType", eq: "add" }, help: "AR-ix Add GIRO, every purpose. Mandatory (AR-ix decision 18, E8.7)" },
      { key: "giroEnd", name: "giro_end_date", label: "Effective end date", type: "Date", showIf: { key: "giroType", eq: "remove" }, help: "AR-ix Remove GIRO. Mandatory; the only Remove GIRO detail (AR-ix decision 18, E8.8)" },
      { key: "carplate", name: "giro_carplate", label: "Car plate", type: "String", showIf: { key: "giroPurpose", eq: "carpark" }, help: "AR-ix carpark. Mandatory; one vehicle per form" },
      { key: "giroAmount", name: "giro_amount", label: "Amount", type: "String", showIf: { key: "giroPurpose", in: ["rental", "carpark"] }, help: "AR-ix Rental and Carpark. Optional free text; not used by any other field or calculation (AR-ix decisions 13, 21; E8.13, E8.15)" },
      { key: "docContract", name: "doc_contract_po", label: "Signed contract / PO", type: "Attachment", help: "Optional, offered for a new contract only" },
      { key: "docAcra", name: "doc_acra", label: "Company registration (ACRA / UEN)", type: "Attachment", help: "Only when not already on file" },
      { key: "docBillingForm", name: "doc_billing_form", label: "Billing contact & address form", type: "Attachment", help: "Only when not already on file for this department" },
      { key: "details", name: "description", label: "Additional details", type: "String (4000)", wide: true },
      { key: "assignmentGroup", name: "assignment_group", label: "Assignment group", type: "Reference", ref: "groups", help: "Platform sys_user_group. One group for now: Accounts Receivable, set on every new case (record producer script)" },
      { key: "assignedTo", name: "assigned_to", label: "Assigned to", type: "Reference", ref: "users", refFilter: "ar", help: "Reference qualifier: members of the assignment group" },
      { key: "opened", name: "opened_at", label: "Opened", type: "Date", readonly: true }
    ],
    calculated: [
      { name: "unmatched_amount", label: "Amount still to match", type: "Currency", how: "Collections cases only (ar_form = COL). Stored field (BSU decision 37): amount − Applied allocations, set by the business rule on x_ar_allocation; the allocation's reference qualifier offers cases where it is above zero" },
      { name: "match_state", label: "Match state", type: "Choice", how: "Collections cases only. Stored field (BSU decision 37): Unmatched / Part matched / Matched, set with unmatched_amount. Never changes the case state (BSU decision 11)" }
    ]
  },
  invoices: {
    table: `${SCOPE}_invoice`, label: "Invoice", plural: "Invoices", display: "number", prefix: "INV",
    note: "System of record for customer invoices. Drafted by AR with Generate invoice on the AR-i case (CCI decision 23), by the daily invoice check from a billing schedule, or by hand (New); issued by AR. The invoice prints its AR request's billing lines.",
    fields: [
      { key: "number", name: "number", label: "Number", type: "String", readonly: true, auto: "INV-00000" },
      { key: "state", name: "state", label: "State", type: "Choice", choices: [["draft", "Draft"], ["issued", "Issued"], ["cancelled", "Cancelled"]], readonly: true },
      { key: "customerId", name: "customer", label: "Customer", type: "Reference", ref: "customers", mandatory: true },
      { key: "contractId", name: "contract", label: "Contract", type: "Reference", ref: "contracts", dependsOn: "customerId" },
      { key: "requestId", name: "ar_request", label: "AR request", type: "Reference", ref: "requests", readonly: true },
      { key: "scheduleId", name: "billing_schedule", label: "Billing schedule", type: "Reference", ref: "schedules", readonly: true },
      { key: "periodDate", name: "billing_period", label: "Billing period", type: "Date", readonly: true },
      { key: "desc", name: "short_description", label: "Description", type: "String", wide: true, mandatory: true },
      { key: "amount", name: "amount", label: "Amount", type: "Currency", mandatory: true },
      { key: "date", name: "invoice_date", label: "Invoice date", type: "Date" },
      { key: "approvalDate", name: "approval_date", label: "Approval date", type: "Date", help: "Set manually by the AR team (CCI decision 8)" },
      { key: "due", name: "due_date", label: "Due date", type: "Date", help: "Defaults to invoice date + contract payment terms" }
    ],
    calculated: [
      { name: "amount_due", label: "Amount due", type: "Currency", how: "Stored field (BSU decision 37): amount − Applied allocations, recalculated by the business rule on x_ar_allocation (insert, update, state → Removed)" },
      { name: "payment_status", label: "Payment status", type: "Choice", how: "Stored field: Unpaid / Part paid / Paid, set with amount_due (BSU decision 37)" }
    ]
  },
  deposits: {
    table: `${SCOPE}_bank_statement`, label: "BSU deposit", plural: "BSU deposits", tableLabel: "Bank statements (BSU deposits)", display: "number", prefix: "DEP",
    note: "The only record of money received (D7): one row per deposit (credit) loaded by BSU from the daily CSV statement. There is no separate payments table. Matched to invoices manually; no auto-matching (D5).",
    fields: [
      { key: "number", name: "deposit_id", label: "Deposit ID", type: "String", readonly: true, auto: "<Prefix>-<DDMMYY>-<Suffix>", help: "Set by before-insert business rule (BSU decision 18): the payment mode's prefix, the deposit (value) date as DDMMYY and the payment mode's suffix. Not unique: deposits of one payment mode on one day share it. No matching payment mode: UNK-<DDMMYY>-XX" },
      { key: "bankAccountId", name: "bank_account", label: "Bank account", type: "Reference", ref: "bankAccounts", readonly: true },
      { key: "uploadId", name: "bsu", label: "Statement upload", type: "Reference", ref: "uploads", readonly: true },
      { key: "date", name: "value_date", label: "Value date", type: "Date", readonly: true },
      { key: "amount", name: "amount", label: "Amount", type: "Currency", readonly: true },
      { key: "payer", name: "payer_name", label: "Payer (as on statement)", type: "String", readonly: true, wide: true },
      { key: "reference", name: "bank_reference", label: "Reference / remittance", type: "String", readonly: true, wide: true },
      { key: "bankRef", name: "bank_transaction_ref", label: "Bank transaction ref", type: "String", readonly: true },
      { key: "txnId", name: "transaction_id", label: "Transaction ID", type: "String", readonly: true, help: "From the bank's transaction-code column (BSU decisions 18–19); matched to a payment mode of the bank account" },
      { key: "paymentModeId", name: "payment_mode", label: "Payment mode", type: "Reference", ref: "paymentModes", readonly: true, help: "Payment mode equal to the statement line's transaction code (BSU decision 19); empty when none matched (fallback Deposit ID)" }
    ],
    calculated: [
      { name: "match_state", label: "Match state", type: "Choice", how: "Stored field (BSU decisions 37 and 42): Unmatched / Part matched / Matched, from Applied allocations plus money coded without an allocation; set by the business rules on x_ar_allocation and x_ar_gl_tag" },
      { name: "unmatched_amount", label: "Unmatched amount", type: "Currency", how: "Stored field (BSU decisions 37 and 42): amount − Applied allocations − money coded without an allocation (confirmed GL tags with no allocation, both codes set); set by the business rules on x_ar_allocation and x_ar_gl_tag" },
      { name: "coding_state", label: "Coding state", type: "Choice", how: "Stored field (BSU decision 38): Needs coding / Part coded / Coded. Coded = confirmed GL tags add up to the amount and each has an account code and a cost centre; set by the business rule on x_ar_gl_tag" },
      { name: "uncoded_amount", label: "Uncoded amount", type: "Currency", how: "Stored field (BSU decision 38): amount − confirmed, fully coded GL tags" }
    ]
  },
  uploads: {
    table: "sc_req_item", label: "Statement upload", plural: "Statement uploads", display: "number", prefix: "RITM",
    note: "Bank statement upload (BSU) = one RITM per bank account per statement day (D32, BSU decision 12): catalog item 'Bank statement upload' submitted from the workspace BSU page (direct upload by AR); its variables hold the fields below, the CSV is the RITM's attachment, and a flow creates the related Bank statements records and closes the RITM.",
    fields: [
      { key: "number", name: "number", label: "Number", type: "String", readonly: true, auto: "RITM0001000" },
      { key: "bankAccountId", name: "bank_account", label: "Bank account", type: "Reference", ref: "bankAccounts", readonly: true },
      { key: "statementDate", name: "statement_date", label: "Statement date", type: "Date", readonly: true },
      { key: "fileName", name: "file_name", label: "File", type: "String", readonly: true },
      { key: "uploadedBy", name: "uploaded_by", label: "Uploaded by", type: "Reference", ref: "users", readonly: true },
      { key: "uploadedAt", name: "uploaded_at", label: "Uploaded", type: "String", readonly: true },
      { key: "depositCount", name: "deposit_count", label: "Deposits", type: "Integer", readonly: true },
      { key: "depositTotal", name: "deposit_total", label: "Deposit total", type: "Currency", readonly: true },
      { key: "skippedCount", name: "withdrawals_skipped", label: "Withdrawals skipped", type: "Integer", readonly: true },
      { key: "ignoredCount", name: "rows_ignored", label: "Rows ignored", type: "Integer", readonly: true, help: "Rows under the header with no valid date (footer, total, balance or wrapped text): never saved as bank lines (BSU decision 32)" },
      { key: "reuploadReason", name: "reupload_reason", label: "Reason for another upload", type: "String", readonly: true, help: "Mandatory when the bank account already has an upload for the statement date (BSU decision 33)" },
      { key: "fileHash", name: "file_hash", label: "File fingerprint", type: "String", readonly: true, help: "Hash of the CSV content. Save is blocked when an earlier upload has the same fingerprint (BSU decision 33)" }
    ]
  },
  bankAccounts: {
    table: `${SCOPE}_bank_account`, label: "Bank account", plural: "Bank accounts", display: "number",
    note: "Company bank accounts that statements are uploaded for. Department and account type classify every deposit on the account.",
    fields: [
      { key: "bank", name: "bank", label: "Bank name", type: "Choice", choices: [["MB", "Marina Bank"], ["OB", "Orchard Bank"], ["US", "Union Straits Bank"]], mandatory: true, help: "BSU decision 17: shown apart from the bank account number. Mock aliases for Singapore's three largest banks; each has its own CSV layout" },
      { key: "number", name: "account_number", label: "Bank account number", type: "String", mandatory: true },
      { key: "name", name: "account_name", label: "Bank account name", type: "String", mandatory: true, help: "Describes the sub-account type under the department, so the department understands it (e.g. Project deposits, Retention and deposits) (BSU decision 17)" },
      { key: "department", name: "department", label: "Department", type: "Choice", choices: [["Finance", "Finance"], ...DEPT_CHOICES], mandatory: true },
      { key: "accountType", name: "account_type", label: "Account type", type: "Choice", choices: [["revenue", "Revenue account"], ["deposit", "Deposit account"], ["operating", "Operating account"]], mandatory: true },
      { key: "currency", name: "currency", label: "Currency", type: "String", readonly: true },
      { key: "colTypes", name: "collection_types", label: "Collection types", type: "List", choices: COLLECTION_TYPES, help: "Collections forms whose money arrives in this account (BSU decision 13). The invoice finder ranks open Collections cases of these types first; it never hides the others" },
      { key: "active", name: "active", label: "Active", type: "True/False", default: true, help: "Master data never gets deleted (CCI decision 12): inactive records stay for history and are not offered in forms or reference fields" }
    ]
  },
  paymentModes: {
    table: `${SCOPE}_payment_mode`, label: "Payment mode", plural: "Payment modes", display: "name",
    note: "Payment modes per bank account (BSU decisions 18–19), defined by AR. A statement line's transaction code equals the payment mode, whose prefix and suffix build the Deposit ID: <Prefix>-<DDMMYY>-<Suffix>.",
    fields: [
      { key: "bankAccountId", name: "bank_account", label: "Bank account", type: "Reference", ref: "bankAccounts", mandatory: true },
      { key: "name", name: "name", label: "Payment mode", type: "String", mandatory: true, help: "The code in the bank statement's transaction column for this payment mode, e.g. GIRO, FAST, CHQ, TT; a statement line matches it exactly, not case-sensitive (BSU decision 19)" },
      { key: "prefix", name: "prefix", label: "Prefix", type: "String", mandatory: true, help: "Start of the Deposit ID, e.g. AAA" },
      { key: "suffix", name: "suffix", label: "Suffix", type: "String", mandatory: true, help: "End of the Deposit ID" },
      // BSU decision 20: purpose to be checked with the client (BSU open question 11)
      { key: "accountCode", name: "account_code", label: "Account code", type: "Reference", ref: "accountCodes", tooltip: "To check: why is it needed?", help: "Optional. Active account codes (CCI decision 11). Purpose to be confirmed (BSU open question 11)" },
      { key: "costCentre", name: "cost_centre", label: "Cost centre", type: "Reference", ref: "costCentres", tooltip: "To check: why is it needed?", help: "Optional. Active cost centres (CCI decision 11). Purpose to be confirmed (BSU open question 11)" },
      { key: "active", name: "active", label: "Active", type: "True/False", default: true, help: "Inactive payment modes are not used for new uploads (CCI decision 12)" }
    ]
  },
  allocations: {
    table: `${SCOPE}_allocation`, label: "Allocation", plural: "Allocations", display: "number",
    note: "Applies part or all of a BSU deposit to an invoice, or to an open Collections case (AR-iii, AR-iv, AR-v; D29). On New allocation AR reviews and confirms the GL coding for the matched amount; Save creates the bank line's GL tags Confirmed with the codes AR chose (BSU decision 40, amends 38). One table with two references (BSU decision 37): exactly one of invoice or request is set (business rule or data policy). Remove sets the state to Removed; the record is never deleted. Amend (BSU decision 43) updates the same record: allocation value, invoice line or collection item, with a mandatory reason and the GL coding confirmed again; the bank line can't change. Dictionary Audit on: sys_audit keeps the old and new values, shown as Record history. A business rule recalculates the stored totals of the deposit, invoice and Collections case from Applied allocations. Always created manually by the AR team (no auto-matching, D5).",
    fields: [
      { key: "depositId", name: "deposit", label: "BSU deposit", type: "Reference", ref: "deposits", mandatory: true, qual: "BSU deposits with an unmatched amount" },
      { key: "invoiceId", name: "invoice", label: "Invoice", type: "Reference", ref: "invoices", qual: "issued invoices with amount due > 0", help: "BSU decision 39: picks the invoice whose line is filled; set from the invoice line on save (invoice_line.invoice)" },
      { key: "invLineId", name: "invoice_line", label: "Invoice line", type: "Reference", ref: "invLines", qual: "lines of the chosen issued invoice with an amount due", dependsOn: "invoiceId", help: "BSU decision 39: the vase this allocation fills. The allocation value can't be more than the line's amount due or the bank line's unmatched amount" },
      { key: "requestId", name: "request", label: "Collection case", type: "Reference", ref: "requests", qual: "open Collections cases (ar_form = COL) with an amount still to match", help: "Set instead of Invoice when the deposit is matched to a Collections case (reference qualifier: ar_form = COL, the Collections form for AR-iii, AR-iv, AR-v; D29, D30)" },
      { key: "colItemId", name: "collection_item", label: "Collection item", type: "Reference", ref: "colItems", qual: "items of the chosen Collections case with an amount due", dependsOn: "requestId", help: "BSU decision 39: the vase this allocation fills (AR-iii decision 27). Empty only for AR-v Cash Bail, which is still matched at case level until its table is defined" },
      { key: "amount", name: "amount", label: "Allocation value", type: "Currency", how: "BSU decision 22: the part of the deposit that goes to this invoice or Collections case; unique to the allocation (the deposit and invoice / case amounts never change). Defaults on insert to the smaller of the deposit's unmatched amount and the target's amount due (BSU decision 21)" },
      { key: "status", name: "state", label: "State", type: "Choice", choices: [["accepted", "Applied"], ["removed", "Removed"]], readonly: true },
      { key: "exception", name: "exception", label: "Exception", type: "Choice", choices: [["none", "Exact"], ["multi_invoice", "Multi-invoice"], ["short_pay", "Short pay"], ["over_pay", "Overpayment"], ["partial", "Partial"], ["discount", "Discount taken"]] },
      { key: "reason", name: "reason", label: "Reason", type: "String (1000)" },
      { key: "amendReason", name: "amend_reason", label: "Reason for amendment", type: "String (1000)", help: "BSU decision 43: mandatory on Amend (UI policy on the amend form, checked again on Save); holds the latest reason. The audit history keeps every earlier reason and value" }
    ]
  },
  // AR-iii decision 27 (owner, 2026-12-27): one table of collection items for AR-iii, AR-iv and AR-v; each item is a case of its own.
  colItems: {
    table: `${SCOPE}_collection_item`, label: "Collection item", plural: "Collection items", extends: "task", display: "number", prefix: "CLI",
    note: "Collection items (AR-iii decision 27): one record per row of the Collections form's multi-row variable set (AR3 Total number of collections for the day, AR4 Amount for Each Account Code, AR5 Case lines), created by the record producer script; parent = the Collections case (task.parent can hold the same reference). Extends Task: number, state, assigned to, activity. Bank lines are allocated to items (BSU decision 39), like invoice lines. AR-v Cash Bail has no items yet (owner to define its table).",
    fields: [
      { key: "number", name: "number", label: "Number", type: "String", readonly: true, auto: "CLI0001000" },
      { key: "requestId", name: "ar_request", label: "Collections case", type: "Reference", ref: "requests", readonly: true },
      { key: "itemType", name: "item_type", label: "Item type", type: "Choice", choices: [["ar3", "AR-iii collection"], ["ar4", "AR-iv account code allocation"], ["ar5", "AR-v case line"]], readonly: true },
      { key: "seq", name: "row_number", label: "Row", type: "Integer", readonly: true },
      { key: "collectionType", name: "collection_type", label: "Collection Type", type: "Choice", choices: AR3_TYPES, readonly: true, showIf: { key: "itemType", eq: "ar3" } },
      { key: "desc", name: "description", label: "Description", type: "String", readonly: true, showIf: { key: "itemType", eq: "ar4" } },
      { key: "caseNumber", name: "case_number", label: "Case Number", type: "String", readonly: true, showIf: { key: "itemType", eq: "ar5" } },
      { key: "caseStatus", name: "case_status", label: "Case Status", type: "Choice", choices: AR5_STATUS.map(c => [c[0], c[1]]).filter((c, i, a) => a.findIndex(x => x[0] === c[0]) === i), showIf: { key: "itemType", eq: "ar5" } },
      { key: "entered", name: "amount_entered", label: "Amount entered", type: "Currency", readonly: true, help: "As typed on the form (D40)" },
      ...gstFields("none", { total: false }).map(f => ({ ...f, readonly: true })),
      { key: "amount", name: "amount", label: "Amount", type: "Currency", readonly: true, help: "The amount to collect, with GST; bank lines are allocated to it (D40)" },
      { key: "accountCode", name: "account_code", label: "Account Code", type: "Reference", ref: "accountCodes" },
      { key: "accountCodeOther", name: "account_code_other", label: "Other account code", type: "String", showIf: { key: "itemType", eq: "ar4" } },
      { key: "costCentre", name: "cost_centre", label: "Cost Centre", type: "Reference", ref: "costCentres" },
      { key: "state", name: "state", label: "State", type: "Choice", choices: REFUND_TASK_STATES, help: "Set by AR on the item. Starts Open. Matching never changes it" },
      { key: "assignedTo", name: "assigned_to", label: "Assigned to", type: "Reference", ref: "users", refFilter: "ar" }
    ],
    calculated: [
      { name: "amount_due", label: "Amount due", type: "Currency", how: "Stored field (BSU decision 39): amount − Applied allocations to this item; the case's amount still to match is the sum of its items' amount due" }
    ]
  },
  // CCI decision 26 (owner, 2026-12-20): every invoice has its own lines, each with account code and cost centre, and its GST with its own coding.
  invLines: {
    table: `${SCOPE}_invoice_line`, label: "Invoice line", plural: "Invoice lines", display: "number", prefix: "IVL",
    note: "Lines of an invoice (CCI decisions 25, 26): copied from the AR-i case's billing lines when the invoice is made (Generate invoice, daily invoice check), or one line from the invoice description and amount when there are none (interim, CCI open question 21). The invoice prints these lines. A bank line matched to the invoice takes its GL tags from them (BSU decision 38).",
    fields: [
      { key: "invoiceId", name: "invoice", label: "Invoice", type: "Reference", ref: "invoices", readonly: true },
      { key: "seq", name: "item_number", label: "Item number", type: "Integer", readonly: true },
      { key: "desc", name: "description", label: "Description", type: "String", wide: true },
      { key: "amount", name: "amount_excl_gst", label: "Amount (w/o GST)", type: "Currency", readonly: true },
      { key: "accountCode", name: "account_code", label: "Account code", type: "Reference", ref: "accountCodes", help: "Active account codes. Copied from the billing line; AR may change it" },
      { key: "costCentre", name: "cost_centre", label: "Cost centre", type: "Reference", ref: "costCentres", help: "Active cost centres. Copied from the billing line; AR may change it" },
      { key: "gstRate", name: "gst_rate", label: "GST rate", type: "Choice", choices: GST_RATES, readonly: true, help: "D40: from the billing line, the case or the billing schedule; empty when there is no GST" },
      { key: "gst", name: "gst_amount", label: "GST amount", type: "Currency", readonly: true },
      { key: "gstCoding", name: "gst_coding", label: "GST coding", type: "Choice", choices: [["separate", "Separate GST tag"], ["inline", "In the line's tag"]], default: "separate", help: "Owner, 2026-12-20: AR chooses per line. Separate GST tag: the GST part of a matched amount gets its own GL tag (GST account code and cost centre). In the line's tag: the GST stays in the line's tag, with the line's codes" },
      { key: "gstAccountCode", name: "gst_account_code", label: "GST account code", type: "Reference", ref: "accountCodes", help: "Used when GST coding = Separate GST tag. Reference qualifier: active account codes marked GST code (D41); the officer decides. Suggested first: system property x_ar.gst_account_code" },
      { key: "gstCostCentre", name: "gst_cost_centre", label: "GST cost centre", type: "Reference", ref: "costCentres", help: "Used when GST coding = Separate GST tag. Default: the line's cost centre" },
      { key: "total", name: "total_amount", label: "Total amount", type: "Currency", readonly: true },
      { key: "lineId", name: "billing_line", label: "Billing line", type: "Reference", ref: "lines", readonly: true }
    ],
    calculated: [
      { name: "amount_due", label: "Amount due", type: "Currency", how: "Stored field (BSU decision 39): total_amount − Applied allocations to this line; set by the business rule on x_ar_allocation. The invoice's amount_due is the sum of its lines' amount_due; payment_status follows from it" }
    ]
  },
  // BSU decision 38 (owner, 2026-12-20), amended 2026-12-30 (decision 40): GL coding is chosen on New allocation.
  glTags: {
    table: `${SCOPE}_gl_tag`, label: "GL tag", plural: "GL tags", display: "number",
    note: "GL tags of a bank line (BSU decisions 38, 40 and 43): the one table for all coding of its money. Dictionary Audit on: every change keeps the old value, new value, user and time in sys_audit, shown as Record history. On New allocation the matched amount is split over the target's source lines (largest remainder, so the tags add up to the cent); an invoice line's share splits into net and GST (GST worked out first, rounded normally to the cent, D40; net = share − GST), the GST as its own row or in the line's row per the line's GST coding. A collection item or Cash Bail with GST splits the same way, the GST always as its own row. A GST row offers only the account codes marked GST code; the officer picks (D41). Account code and cost centre are suggested from the source line; AR may change them and must confirm before Save. Save writes the tags Confirmed with those codes. Source lines: invoice lines; AR3 rows; AR4 rows; AR5 case lines or the Cash Bail case. Remove match sets the allocation's tags to Removed (records kept). Money with no allocation is a tag with an empty allocation: a row AR added, or the unallocated part, which is one Proposed tag whose amount follows what is left (default codes from the payment mode) until Confirm coding fixes its amount. The officer's codes are kept apart from the suggested codes. A Proposed tag is edited in place; a Confirmed tag changes only through Amend, on the same record, with a reason, and stays Confirmed. Rebuild updates the match tags from today's source lines and keeps codes the officer chose. Business rule: Applied allocations plus confirmed tags without an allocation can't be more than the bank line.",
    fields: [
      { key: "depositId", name: "bank_statement", label: "Bank line", type: "Reference", ref: "deposits", mandatory: true, readonly: true },
      { key: "allocId", name: "allocation", label: "Allocation", type: "Reference", ref: "allocations", readonly: true, help: "Empty for money coded without an allocation: a row AR added, or the unallocated part of the bank line (BSU decision 43)" },
      { key: "sourceType", name: "source_type", label: "Source", type: "Choice", choices: [["invoice_line", "Invoice line"], ["gst", "GST of the source line"], ["ar3", "AR3 row"], ["ar4", "AR4 row"], ["ar5", "AR5 case line"], ["cash_bail", "Cash Bail case"], ["none", "No coding on the source"], ["manual", "Added by AR"], ["unallocated", "Unallocated money"]], readonly: true },
      { key: "invLineId", name: "invoice_line", label: "Invoice line", type: "Reference", ref: "invLines", readonly: true },
      { key: "colItemId", name: "collection_item", label: "Collection item", type: "Reference", ref: "colItems", readonly: true, help: "AR-iii decision 27: replaces the AR3 row, AR4 row and AR5 case line references" },
      { key: "accountCode", name: "account_code", label: "Account code", type: "Reference", ref: "accountCodes" },
      { key: "costCentre", name: "cost_centre", label: "Cost centre", type: "Reference", ref: "costCentres" },
      { key: "amount", name: "amount", label: "Amount", type: "Currency" },
      { key: "state", name: "state", label: "State", type: "Choice", choices: [["proposed", "Proposed"], ["confirmed", "Confirmed"], ["removed", "Removed"]], readonly: true },
      { key: "sugAccountCode", name: "suggested_account_code", label: "Suggested account code", type: "Reference", ref: "accountCodes", readonly: true, help: "BSU decision 43: the code from the AR form's row, the GST code suggested first, or the payment mode; kept beside the code the officer chose" },
      { key: "sugCostCentre", name: "suggested_cost_centre", label: "Suggested cost centre", type: "Reference", ref: "costCentres", readonly: true, help: "BSU decision 43: as above" },
      { key: "edited", name: "edited", label: "Edited by AR", type: "True/False", readonly: true },
      { key: "amendReason", name: "amend_reason", label: "Reason for amendment", type: "String (1000)", help: "BSU decision 43: mandatory on Amend (UI policy on the amend form, checked again on Save); holds the latest reason. The audit history keeps every earlier reason and value" }
    ]
  },
  // CCI decision 23 (2026-11-27): a billing line is one row of the AR-i's PT-43 table, kept only to print the invoice lines.
  // No billing logic on it (no type, dates, frequency, invoice or schedule link). Linked three ways: AR-i case, contract, line.
  // The same table shows on the case and on the contract. Replaces x_ar_request_item (retired).
  lines: {
    table: `${SCOPE}_request_line`, label: "Billing line", plural: "Billing lines", display: "number", prefix: "RQL",
    note: "One row of the AR-i form's Billing line items table (PT-43), saved by the producer script; prints as an invoice line (CCI decision 23). No billing logic. Linked to the AR-i case and to its contract; the case and the contract show the same records. No rows when the requester answers 'Require billing line item?' = No.",
    fields: [
      { key: "number", name: "number", label: "Number", type: "String", readonly: true, auto: "RQL0001000" },
      { key: "requestId", name: "ar_request", label: "AR request", type: "Reference", ref: "requests", readonly: true },
      { key: "contractId", name: "contract", label: "Contract", type: "Reference", ref: "contracts", readonly: true, help: "Existing contract at submit; otherwise set when AR saves Link Contract Reference on the case (D31)" },
      { key: "seq", name: "item_number", label: "Item number", type: "Integer", readonly: true, help: "System number 1, 2, 3… in row order within the AR request; set by the producer script, never typed (AR-i decision 37)" },
      { key: "entered", name: "amount_entered", label: "Amount", type: "Currency", mandatory: true, help: "As entered: before GST, inclusive of GST or without GST, per the GST choice (D40)" },
      ...gstFields("before", { net: false, total: false }).slice(0, 2),
      { key: "amount", name: "amount_excl_gst", label: "Amount (w/o GST)", type: "Currency", readonly: true, help: "Calculated (D40)" },
      ...gstFields("before", { net: false }).slice(2),
      { key: "lpiRate", name: "late_payment_interest", label: "Late payment interest (%)", type: "Decimal", help: "Rate % (to be confirmed with the users)" },
      { key: "accountCode", name: "account_code", label: "Account code", type: "Reference", ref: "accountCodes", help: "Optional. Active account codes (owner, 2026-12-20: was free text). Copied to the invoice line (CCI decision 26)" },
      { key: "costCenter", name: "cost_center", label: "Cost center", type: "Reference", ref: "costCentres", help: "Optional. Active cost centres (owner, 2026-12-20: was free text). To be filled by GA (AR-i decision 42)", tooltip: "To be filled by GA" }
    ]
  },
  contacts: {
    table: `${SCOPE}_billing_contact`, label: "Billing contact", plural: "Billing contacts", display: "name",
    note: "The department's usual bill-to person at a customer (D11): unique per customer + department. Used to prefill the bill-to on a new contract or shell; the bill-to used for invoicing is on the contract (D16).",
    fields: [
      { key: "customerId", name: "customer", label: "Customer", type: "Reference", ref: "customers", mandatory: true },
      { key: "requestor", name: "requestor", label: "Requestor", type: "Reference", ref: "users", refFilter: "project", help: "Project-team user who gave this contact (#10 E10.1, CCI decision 15)" },
      { key: "department", name: "department", label: "Department", type: "Choice", choices: DEPT_CHOICES, mandatory: true },
      { key: "name", name: "contact_name", label: "Bill-to person", type: "String", mandatory: true },
      { key: "email", name: "email", label: "Email", type: "String", mandatory: true },
      { key: "phone", name: "phone", label: "Phone", type: "String" },
      { key: "address", name: "billing_address", label: "Billing address", type: "String (1000)", wide: true },
      { key: "requestId", name: "source_request", label: "From AR request", type: "Reference", ref: "requests", readonly: true },
      { key: "active", name: "active", label: "Active", type: "True/False", default: true, help: "Master data never gets deleted (CCI decision 12): inactive records stay for history and are not offered in forms or reference fields" }
    ]
  },
  documents: {
    table: `${SCOPE}_customer_document`, label: "Customer document", plural: "Customer documents", display: "number", prefix: "DOC",
    note: "Documents supplied once per customer (D10). The file itself is a sys_attachment on this record.",
    fields: [
      { key: "number", name: "number", label: "Number", type: "String", readonly: true, auto: "DOC0001000" },
      { key: "customerId", name: "customer", label: "Customer", type: "Reference", ref: "customers", readonly: true },
      { key: "requestor", name: "requestor", label: "Requestor", type: "Reference", ref: "users", refFilter: "project", help: "Project-team user who gave this document (#10 E10.2, CCI decision 15)" },
      { key: "docType", name: "document_type", label: "Document type", type: "Choice", choices: DOC_TYPES, readonly: true },
      { key: "fileName", name: "file_name", label: "File", type: "String", readonly: true },
      { key: "contractId", name: "contract", label: "Contract", type: "Reference", ref: "contracts", readonly: true, help: "For signed contract / PO" },
      { key: "department", name: "department", label: "Department", type: "Choice", choices: DEPT_CHOICES, readonly: true, help: "For billing contact & address forms" },
      { key: "requestId", name: "source_request", label: "From AR request", type: "Reference", ref: "requests", readonly: true },
      { key: "received", name: "received_on", label: "Received", type: "Date", readonly: true }
    ]
  },
  colTx: {
    table: `${SCOPE}_collection_tx`, label: "Collection", plural: "Total number of collections for the day", display: "seq",
    note: "Portal multi-row variable set definition only since AR-iii decision 27 (2026-12-27): each row is stored as an x_ar_collection_item (item type AR3), not in this table. AR3 rows of a Collections case (#9 §7): multi-row variable set on the Collections form, copied to this table by the producer script. 1 to 99 rows; duplicate collection types allowed (owner). The Transaction Amount total is the case's Total Amount (amount), used for BSU matching (AR-iii decision 19).",
    fields: [
      { key: "requestId", name: "ar_request", label: "AR request", type: "Reference", ref: "requests", readonly: true },
      { key: "seq", name: "row_number", label: "Row", type: "Integer", readonly: true },
      { key: "collectionType", name: "collection_type", label: "Collection Type", type: "Choice", choices: AR3_TYPES, mandatory: true },
      { key: "amount", name: "transaction_amount", label: "Amount", type: "Currency", mandatory: true, help: "Positive, at most two decimals (AR-iii decisions 19, 20: replaces Number of Transactions; label Amount, #11). The rows' total with GST is the case's Total Amount" },
      ...gstFields("none"),
      { key: "accountCode", name: "account_code", label: "Account Code", type: "Reference", ref: "accountCodes", help: "Optional for now (owner, 2026-12-20): active account codes. A bank line matched to the case takes this row's coding (BSU decision 38)" },
      { key: "costCentre", name: "cost_centre", label: "Cost Centre", type: "Reference", ref: "costCentres", help: "Optional for now (owner, 2026-12-20): active cost centres of the Requesting Department" }
    ]
  },
  refundReasons: {
    table: `${SCOPE}_refund_reason`, label: "Refund reason", plural: "Reason for Refund", display: "seq",
    note: "AR-ii (#13, AR-ii decisions 2, 3, 7): the form's multi-row variable set (1 to 5 rows), copied to this table by the producer script as a summary on the case. No tasks are made from it (AR2 tasks come from the Excel, decision 6).",
    fields: [
      { key: "requestId", name: "ar_request", label: "AR request", type: "Reference", ref: "requests", readonly: true },
      { key: "seq", name: "row_number", label: "Row", type: "Integer", readonly: true },
      { key: "reason", name: "refund_reason", label: "Reason for Refund", type: "Choice", choices: REFUND_REASONS, mandatory: true, help: "Choices A, B, C and Others (placeholders until the client gives the list, AR-ii open question 1)" },
      { key: "casesCount", name: "cases_registered", label: "No. of cases registered", type: "Integer", mandatory: true, help: "Whole number, at least 1. Portal help text: To indicate the volume of cases with the same refund reason" }
    ]
  },
  refundTasks: {
    table: `${SCOPE}_refund_task`, label: "AR2 task", plural: "AR2 tasks", extends: "task", display: "number", prefix: "RFT",
    note: "AR-ii (#15, AR-ii decision 6): one AR2 task per filled row of the AR2 Excel template attached to the form. On submit the Excel is processed (import set on the attachment → transform into this table), parented to the AR-ii case (ar_request). Columns are the template's, in its wording. AR works each task in the workspace.",
    fields: [
      { key: "number", name: "number", label: "Number", type: "String", readonly: true, auto: "RFT0001000" },
      { key: "requestId", name: "ar_request", label: "AR request", type: "Reference", ref: "requests", readonly: true, help: "Parent AR-ii case (task.parent can hold the same reference)" },
      { key: "seq", name: "row_number", label: "S/N", type: "Integer", readonly: true, help: "Row of the Excel (1, 2, 3…)" },
      { key: "collectionRef", name: "collection_reference", label: "Collection reference No. (e.g. Reciept No.)", type: "String", readonly: true, help: "From the Excel (template wording kept as given, #15)" },
      { key: "reason", name: "refund_reason", label: "Refund Reason", type: "String", readonly: true, help: "From the Excel (free text in the sample; dropdown list to be confirmed, AR-ii open question 1)" },
      { key: "amount", name: "amount", label: "Amount ($)", type: "Currency", readonly: true, help: "From the Excel" },
      ...gstFields("none").slice(2).map(f => ({ ...f, help: `${f.help}. From the case's GST choice and rate` })),
      { key: "caseRef", name: "case_reference", label: "Case Reference No. (if applicable)", type: "String", readonly: true, help: "From the Excel" },
      { key: "payee", name: "payee_name", label: "Name of Payee", type: "String", readonly: true, help: "From the Excel" },
      { key: "nonSgd", name: "amount_not_sgd", label: "If amount for refund is not in SGD (if applicable)", type: "String", readonly: true, help: "From the Excel, free text (e.g. USD 31.20)" },
      { key: "state", name: "state", label: "State", type: "Choice", choices: REFUND_TASK_STATES, help: "Set by AR on the task. Starts Open (AR-ii decision 5)" },
      { key: "assignedTo", name: "assigned_to", label: "Assigned to", type: "Reference", ref: "users", help: "AR team member working the task" }
    ]
  },
  ar10Payees: {
    table: `${SCOPE}_ar10_payee`, label: "Payee and amount", plural: "Payee and amount", display: "seq",
    note: "AR-x (#14, AR-x decision 2): the form's multi-row variable set (payee and amount typed by the requester), copied to this table by the producer script. AR checks the AR10 tasks (from the Excel) against these rows.",
    fields: [
      { key: "requestId", name: "ar_request", label: "AR request", type: "Reference", ref: "requests", readonly: true },
      { key: "seq", name: "row_number", label: "Row", type: "Integer", readonly: true },
      { key: "payee", name: "payee_name", label: "Name of Beneficiary /Vendor", type: "String", mandatory: true },
      { key: "amount", name: "amount", label: "Amount (SGD)", type: "Currency", mandatory: true, help: "Positive, at most two decimals. Compared with the Excel as typed" },
      ...gstFields("none")
    ]
  },
  ar10Tasks: {
    table: `${SCOPE}_ar10_task`, label: "AR10 task", plural: "AR10 tasks", extends: "task", display: "number", prefix: "PYT",
    note: "AR-x (#14, AR-x decision 3): one AR10 task per filled row of the AR10 Excel template attached to the form (import set on the attachment → transform). The task keeps the payee and the amount: payment rows use Name of Beneficiary /Vendor and the payment Amount (SGD); journal rows (forfeiture to state, reclassification) have no payee and use the journal Amount (SGD).",
    fields: [
      { key: "number", name: "number", label: "Number", type: "String", readonly: true, auto: "PYT0001000" },
      { key: "requestId", name: "ar_request", label: "AR request", type: "Reference", ref: "requests", readonly: true, help: "Parent AR-x case" },
      { key: "seq", name: "row_number", label: "S/N", type: "Integer", readonly: true, help: "Row of the Excel (1, 2, 3…)" },
      { key: "payee", name: "payee_name", label: "Name of Beneficiary /Vendor", type: "String", readonly: true, help: "From the Excel; empty on journal rows" },
      { key: "amount", name: "amount", label: "Amount (SGD)", type: "Currency", readonly: true, help: "From the Excel" },
      { key: "state", name: "state", label: "State", type: "Choice", choices: REFUND_TASK_STATES, help: "Set by AR on the task. Starts Open (AR-x decision 3)" },
      { key: "assignedTo", name: "assigned_to", label: "Assigned to", type: "Reference", ref: "users", help: "AR team member working the task" }
    ]
  },
  ar5Lines: {
    table: `${SCOPE}_collection_case_line`, label: "Case line", plural: "Case lines", display: "caseNumber",
    note: "Portal multi-row variable set definition only since AR-iii decision 27 (2026-12-27): each row is stored as an x_ar_collection_item (item type AR5), not in this table. AR5 Seized Monies and Restitution lines of a Collections case (AR-iii decision 19): multi-row variable set, copied to this table by the producer script. 0 to 99 rows (no AR5 field mandatory yet, decision 14). The Amount total is the case's Total Amount (amount). Checkboxes Forfeit / Court order and Refund required? sit on the case, after the lines.",
    fields: [
      { key: "requestId", name: "ar_request", label: "AR request", type: "Reference", ref: "requests", readonly: true },
      { key: "seq", name: "row_number", label: "Row", type: "Integer", readonly: true },
      { key: "caseNumber", name: "case_number", label: "Case Number", type: "String" },
      { key: "amount", name: "amount", label: "Amount", type: "Currency", help: "Positive, at most two decimals" },
      ...gstFields("none"),
      { key: "caseStatus", name: "case_status", label: "Case Status", type: "Choice", choices: AR5_STATUS, choiceDependsOn: "colCategory", help: "Choices depend on the case's category: Seized Monies Case Pending / Case Closed; Restitution to be confirmed (AR-iii open question 12)" },
      { key: "accountCode", name: "account_code", label: "Account Code", type: "Reference", ref: "accountCodes", help: "Optional for now (owner, 2026-12-20): active account codes. A bank line matched to the case takes this row's coding (BSU decision 38)" },
      { key: "costCentre", name: "cost_centre", label: "Cost Centre", type: "Reference", ref: "costCentres", help: "Optional for now (owner, 2026-12-20): active cost centres of the Requesting Department" }
    ]
  },
  colAlloc: {
    table: `${SCOPE}_collection_allocation`, label: "Allocation", plural: "Amount for Each Account Code", display: "seq",
    note: "Portal multi-row variable set definition only since AR-iii decision 27 (2026-12-27): each row is stored as an x_ar_collection_item (item type AR4), not in this table. AR4 rows of a Collections case (#9 §8): 1 to 10 rows; the allocation total becomes the case's Total Amount (amount). Stores the cost centre and account code records (sys_id), not only their labels.",
    fields: [
      { key: "requestId", name: "ar_request", label: "AR request", type: "Reference", ref: "requests", readonly: true },
      { key: "seq", name: "row_number", label: "Row", type: "Integer", readonly: true },
      { key: "desc", name: "description", label: "Description", type: "String", mandatory: true },
      { key: "amount", name: "amount", label: "Amount", type: "Currency", mandatory: true, help: "Positive, at most two decimals" },
      ...gstFields("none"),
      { key: "costCentre", name: "cost_centre", label: "Cost Centre", type: "Reference", ref: "costCentres", mandatory: true, help: "Reference qualifier: active cost centres of the Requesting Department (the case's department; the separate Requesting Department Cost Centre field is removed, AR-iii decision 19)" },
      { key: "accountCode", name: "account_code", label: "Account Code", type: "Reference", ref: "accountCodes", mandatory: true, help: "Reference qualifier: active account codes. GST / recovery rule check to be approved (AR-iii open question 11). Plus the choice Others (AR-iii decision 20, #11 E11.6): stores no account code and needs Other account code" },
      { key: "accountCodeOther", name: "account_code_other", label: "Other account code", type: "String", inRow: false, help: "Free text, mandatory when Account Code = Others (AR-iii decision 20); shown in the Account Code cell" }
    ]
  },
  costCentres: {
    table: `${SCOPE}_cost_centre`, label: "Cost centre", plural: "Cost centres", display: "code",
    note: "Master data (CCI decision 11, #9 §8): cost centres per requesting department; only active ones are offered. Fictional sample values.",
    fields: [
      { key: "code", name: "code", label: "Code", type: "String", mandatory: true },
      { key: "name", name: "name", label: "Name", type: "String", mandatory: true, wide: true },
      { key: "department", name: "department", label: "Department", type: "Choice", choices: DEPT_CHOICES, mandatory: true },
      { key: "active", name: "active", label: "Active", type: "True/False", default: true, help: "Inactive records are not offered in forms (CCI decision 12)" }
    ]
  },
  reconAccounts: {
    table: `${SCOPE}_recon_account`, label: "Recon account", plural: "Recon accounts", display: "name",
    note: "Master data (D37): the deposit and imprest accounts reconciled on AR-xi and AR-xvi, each tagged to an assignment group and, optionally, a processing officer. A scheduled job creates one case per active account and tagged form. Fictional sample values.",
    fields: [
      { key: "name", name: "account_name", label: "Account name", type: "String", mandatory: true, wide: true },
      { key: "number", name: "account_number", label: "Account number", type: "String", mandatory: true },
      { key: "accountType", name: "account_type", label: "Account type", type: "Choice", choices: RECON_ACCT_TYPES, mandatory: true, help: "Deposit account or Imprest account. AR-xi cases copy it to Deposit or imprest account" },
      { key: "forms", name: "recon_forms", label: "Recon forms", type: "List", choices: [["AR-xi", "AR-xi"], ["AR-xvi", "AR-xvi"]], mandatory: true, help: "Which forms are created for this account (AR-xi open question 9)" },
      { key: "department", name: "department", label: "Department", type: "Choice", choices: DEPT_CHOICES, mandatory: true, help: "Copied to the case's Requesting department" },
      { key: "assignmentGroup", name: "assignment_group", label: "Assignment group", type: "Reference", ref: "groups", mandatory: true, help: "The case's assignment group (D37)" },
      { key: "officer", name: "processing_officer", label: "Processing officer", type: "Reference", ref: "users", refFilter: "ar", help: "Optional. Set: the case is assigned to this officer (state Assigned). Empty: Advanced Work Assignment routes the case within the assignment group (D37)" },
      { key: "active", name: "active", label: "Active", type: "True/False", default: true, help: "Only active accounts get cases and are offered on the forms (CCI decision 12)" }
    ]
  },
  accountCodes: {
    table: `${SCOPE}_account_code`, label: "Account code", plural: "Account codes", display: "code",
    note: "Master data (CCI decision 11, #9 §8): account codes for AR4 allocations with their GST / recovery treatment; only active ones are offered. Fictional sample values.",
    fields: [
      { key: "code", name: "code", label: "Code", type: "String", mandatory: true },
      { key: "name", name: "description", label: "Description", type: "String", mandatory: true, wide: true },
      { key: "treatment", name: "gst_treatment", label: "GST / recovery treatment", type: "Choice", choices: [["gst", "GST applicable"], ["no_gst", "No GST"], ["recovery", "Recovery"]] },
      { key: "gstCode", name: "gst_code", label: "GST code", type: "True/False", default: false, help: "D41: offered as the account code of a GST amount. AR keeps the list; the officer picks one when coding" },
      { key: "active", name: "active", label: "Active", type: "True/False", default: true, help: "Inactive records are not offered in forms (CCI decision 12)" }
    ]
  },
  schedules: {
    table: `${SCOPE}_billing_schedule`, label: "Billing schedule", plural: "Billing schedules", display: "number", prefix: "SCH",
    note: "Recurring billing from the 2nd invoice onwards (CCI decision 8): AR creates the schedule by hand on the contract and picks the AR-i case; D12 amended, D13. Under a contract: from–to date range and frequency. A daily scheduled job creates each period's draft invoice 5 working days before its invoice date; AR issues it.",
    fields: [
      { key: "number", name: "number", label: "Number", type: "String", readonly: true, auto: "SCH0001000" },
      // CCI 2026-11-16: a billing schedule sits under a contract (Contract or No contract); the customer follows the contract
      { key: "contractId", name: "contract", label: "Contract", type: "Reference", ref: "contracts", mandatory: true },
      { key: "customerId", name: "customer", label: "Customer", type: "Reference", ref: "customers", readonly: true, help: "From the contract" },
      { key: "department", name: "department", label: "Department", type: "Choice", choices: DEPT_CHOICES, mandatory: true },
      { key: "desc", name: "short_description", label: "What is billed", type: "String", mandatory: true, wide: true },
      { key: "frequency", name: "frequency", label: "Frequency", type: "Choice", choices: FREQUENCIES.map(f => [f[0], f[1]]), mandatory: true },
      { key: "amount", name: "amount", label: "Amount per period", type: "Currency", mandatory: true },
      ...gstFields("before").slice(0, 2).map(f => ({ ...f, help: `${f.help}. Filled from the AR-i case; applies to every period, also the prorated ones. Each invoice is the amount with GST` })),
      { key: "firstDate", name: "first_billing_date", label: "First billing date", type: "Date", mandatory: true },
      { key: "lastDate", name: "last_billing_date", label: "Last billing date", type: "Date", mandatory: true },
      { key: "firstAmount", name: "first_period_amount", label: "First period amount (prorated)", type: "Currency", help: "Empty = amount per period" },
      { key: "lastAmount", name: "last_period_amount", label: "Last period amount (prorated)", type: "Currency", help: "Empty = amount per period" },
      { key: "requestId", name: "source_request", label: "From AR request", type: "Reference", ref: "requests", help: "AR picks the recurring AR-i case (reference qualifier: recurring AR-i cases on this contract). Picking it fills empty schedule fields from the case: What is billed (invoice description), amount per period, monthly, the contract's start and end dates; AR can change them (CCI decision 23). Invoices from this schedule are linked to that case (CCI decision 8)" }
    ],
    calculated: [{ name: "next_billing_date", label: "Next billing date", type: "Date", how: "first period on or after today without an invoice" }]
  },
  companies: {
    table: "core_company", label: "Company", plural: "Companies", display: "name", platform: true,
    note: "**Existing platform table, not created by the app** (D26). The app only references it: `x_ar_customer.company` points here and the customer name is dot-walked from `company.name`. The app does not create or edit companies (open question MDM-5).",
    fields: [
      { key: "name", name: "name", label: "Name", type: "String", mandatory: true, wide: true }
    ]
  },
  customers: {
    table: `${SCOPE}_customer`, label: "Customer", plural: "Customers", display: "name",
    note: "Custom customer master (not CSM customer_account). Each customer references one core_company record; the customer name is **dot-walked** from `company.name` and not stored on this table (D26). Make `company` the table's display field so references to a customer show the company name. UEN, address and the other details stay on this table. Documents and per-department billing contacts hang off the customer (D10, D11).",
    fields: [
      { key: "companyId", name: "company", label: "Company", type: "Reference", ref: "companies", mandatory: true, wide: true, help: "The core_company record for this customer. One customer per company. Display field of the table" },
      { key: "name", name: "company.name", label: "Customer name", type: "String", readonly: true, wide: true, help: "Dot-walked from company.name (core_company); not a column on this table (D26)" },
      { key: "uen", name: "uen", label: "UEN (company registration no.)", type: "String" },
      { key: "parent", name: "parent_group", label: "Parent group", type: "String" },
      { key: "address", name: "registered_address", label: "Registered address", type: "String (1000)", wide: true },
      { key: "agencyType", name: "agency_type", label: "Agency type", type: "Choice", choices: AGENCY_TYPES, help: "Master data; AR copies it by hand from the AR-i that set the customer up (D23 as amended by D31)" },
      { key: "vag", name: "vag", label: "V@G", type: "Choice", choices: YES_NO, showIf: { key: "agencyType", eq: "SB" }, help: "Only for Agency type SB (AR-i decision 42)" },
      { key: "vagSubBu", name: "vag_sub_bu", label: "V@G sub-BU", type: "String", showIf: { key: "vag", eq: "yes" } },
      { key: "pocName", name: "poc_name", label: "POC name", type: "String" },
      { key: "pocEmail", name: "poc_email", label: "POC email", type: "String" },
      { key: "aliases", name: "bank_names", label: "Names seen on bank statements", type: "String (1000)", wide: true, help: "Comma-separated. Used to rank invoices in the invoice finder." },
      { key: "notes", name: "notes", label: "Notes for AR", type: "String (4000)", wide: true },
      { key: "active", name: "active", label: "Active", type: "True/False", default: true, help: "Master data never gets deleted (CCI decision 12): inactive records stay for history and are not offered in forms or reference fields" }
    ]
  },
  contracts: {
    table: `${SCOPE}_contract`, label: "Contract", plural: "Contracts", display: "number",
    note: "Custom contract table (not ast_contract). Every record has a system Contract ID (CTR…); Contract category Contract or No contract (D15 amended). GIRO is a contract status that AR updates manually from the AR-ix case (D21, AR-ix decision 11). Middle of the billing hierarchy customer › contract › billing lines › invoices (D15). Holds the bill-to person (D16) and billing terms. A no-contract shell (contract_type = shell, one per customer + department) holds billing that has no contract.",
    fields: [
      { key: "ctrId", name: "contract_id", label: "Contract ID", type: "String", readonly: true, auto: "CTR0001001", help: "System contract ID, auto-numbered for every record, Contract or No contract (CCI, 2026-11-16)" },
      { key: "contractType", name: "contract_type", label: "Contract category", type: "Choice", choices: CONTRACT_TYPES, mandatory: true, help: "Contract or No contract (D15 amended 2026-11-16: a customer can have several No contract records)" },
      { key: "number", name: "number", label: "Contract number", type: "String", help: "The customer's contract number. Mandatory when Contract category = Contract" },
      { key: "category", name: "contract_category", label: "Contract type", type: "Choice", choices: CONTRACT_CATEGORIES, help: "Recurring or Ad-hoc" },
      { key: "customerId", name: "customer", label: "Customer", type: "Reference", ref: "customers", mandatory: true },
      { key: "department", name: "department", label: "Department", type: "Choice", choices: DEPT_CHOICES, help: "Owning department" },
      { key: "owners", name: "contract_owners", label: "Contract owner", type: "List", ref: "users", refFilter: "project", help: "Project team users who can pick this contract on an AR-ix even when it belongs to another department (List of sys_user, several owners; CCI decision 10, E8.5)" },
      { key: "reference", name: "reference_number", label: "Contract reference number", type: "String" },
      { key: "poNumber", name: "po_number", label: "Contract PO number", type: "String" },
      { key: "title", name: "short_description", label: "Contract title", type: "String", mandatory: true, wide: true },
      { key: "billing", name: "billing_type", label: "Billing", type: "Choice", choices: ["Monthly", "Milestone", "Annual", "Time & materials", "Per PO"].map(x => [x, x]) },
      { key: "value", name: "contract_value", label: "Contract value (SGD)", type: "Currency" },
      { key: "start", name: "start_date", label: "Contract start date", type: "Date" },
      { key: "end", name: "end_date", label: "Contract end date", type: "Date" },
      { key: "terms", name: "payment_terms", label: "Payment terms (days)", type: "Integer" },
      { key: "lpiApplicable", name: "lpi_applicable", label: "LPI applicable", type: "True/False", help: "Late payment interest is charged on overdue invoices under this contract" },
      { key: "lpiMinRate", name: "lpi_min_rate", label: "Minimum LPI rate (%)", type: "Decimal", help: "Mandatory when LPI applicable. % per annum; must not exceed the LPI rate" },
      { key: "lpiRate", name: "lpi_rate", label: "LPI rate (%)", type: "Decimal", help: "Mandatory when LPI applicable. % per annum" },
      { key: "billingCycle", name: "billing_cycle", label: "Contract billing cycle", type: "Choice", choices: BILLING_CYCLES },
      { key: "billingCycleOther", name: "billing_cycle_other", label: "Suggested billing cycle", type: "String", showIf: { key: "billingCycle", eq: "others" } },
      { key: "invoiceDate", name: "preferred_invoice_date", label: "Preferred invoice billing date", type: "Date" },
      { key: "paymentTerms", name: "payment_terms_choice", label: "Payment terms", type: "Choice", choices: PAYMENT_TERM_CHOICES, help: "30 days sets terms (days) = 30" },
      { key: "paymentTermsOther", name: "payment_terms_other", label: "Other payment terms", type: "String", showIf: { key: "paymentTerms", eq: "others" } },
      { key: "prorate", name: "proration", label: "Proration", type: "Choice", choices: YES_NO, help: "Yes: the first and last period of each recurring billing schedule use the proration amounts" },
      { key: "prorateFirst", name: "proration_first", label: "Proration for 1st month", type: "Currency", showIf: { key: "prorate", eq: "yes" } },
      { key: "prorateLast", name: "proration_last", label: "Proration for last month", type: "Currency", showIf: { key: "prorate", eq: "yes" } },
      { key: "typeOfBilling", name: "type_of_billing", label: "Type of billing", type: "Choice", choices: BILLING_KINDS },
      { key: "giroStatus", name: "giro_status", label: "GIRO status", type: "Choice", choices: GIRO_STATUS, help: "Updated by AR on the contract from the AR-ix case (manual, AR-ix decision 11). At most one active GIRO per contract (D21)" },
      { key: "giroCaseId", name: "giro_case", label: "Active GIRO case", type: "Reference", ref: "requests", help: "AR links the AR-ix case whose GIRO is active (reference qualifier: ar_form = AR-ix, giro_type = Add GIRO and contract = this contract). Mandatory when GIRO status is Active; cleared when Not active" },
      { key: "billToName", name: "bill_to_name", label: "Bill-to person", type: "String" },
      { key: "billToEmail", name: "bill_to_email", label: "Bill-to email", type: "String" },
      { key: "billToPhone", name: "bill_to_phone", label: "Bill-to phone", type: "String" },
      { key: "billToAddress", name: "bill_to_address", label: "Billing address", type: "String (1000)", wide: true },
      { key: "notes", name: "notes", label: "Notes", type: "String (4000)", wide: true }
    ]
  }
};

/** Mock bank CSV layouts (BSU). Column names as they appear in each bank's export header. */
export const BANKS = {
  MB: { name: "Marina Bank", short: "Marina", dateFmt: "D MMM YYYY",
    header: ["Transaction Date", "Value Date", "Transaction Code", "Transaction Description 1", "Transaction Description 2", "Debit Amount", "Credit Amount", "Client Reference"],
    cols: { date: "Transaction Date", txn: "Transaction Code", payer: "Transaction Description 1", reference: "Transaction Description 2", debit: "Debit Amount", credit: "Credit Amount", bankRef: "Client Reference" } },
  OB: { name: "Orchard Bank", short: "Orchard", dateFmt: "DD/MM/YYYY",
    header: ["Transaction date", "Value date", "Txn Type", "Description", "Remarks", "Withdrawals (SGD)", "Deposits (SGD)"],
    cols: { date: "Transaction date", txn: "Txn Type", payer: "Description", reference: "Remarks", debit: "Withdrawals (SGD)", credit: "Deposits (SGD)", bankRef: null } },
  US: { name: "Union Straits Bank", short: "Union Straits", dateFmt: "YYYY-MM-DD",
    header: ["Date", "Transaction ID", "Description", "Reference", "Deposit", "Withdrawal", "Ledger Balance"],
    cols: { date: "Date", txn: "Transaction ID", payer: "Description", reference: "Reference", debit: "Withdrawal", credit: "Deposit", bankRef: null } }
};

export const fieldOf = (tableKey, key) => TABLES[tableKey].fields.find(f => f.key === key);

/** UI policy: a field with showIf is visible only when its parent field is visible and equals the value. */
export function fieldVisible(tableKey, f, vals) {
  if (!f?.showIf) return true;
  const p = fieldOf(tableKey, f.showIf.key), v = vals[f.showIf.key];
  if (f.hideIf && vals[f.hideIf.key] === f.hideIf.eq) return false;   // UI policy that hides the field for one value (e.g. AR-ix reference on Carpark)
  return fieldVisible(tableKey, p, vals) && (f.showIf.in ? f.showIf.in.includes(v) : v === f.showIf.eq);
}
/** Blank the values of fields hidden by a UI policy (run when a parent changes and before saving). Returns the keys cleared. */
export function clearHidden(tableKey, vals) {
  const out = [];
  for (const f of TABLES[tableKey].fields) if (f.showIf && !fieldVisible(tableKey, f, vals) && vals[f.key]) { vals[f.key] = ""; out.push(f.key); }
  return out;
}
/** "Shown when Agency type = SB" text for docs. */
export function showIfText(tableKey, f) {
  if (!f.showIf) return "";
  const p = fieldOf(tableKey, f.showIf.key), lab = x => x === true ? "Yes" : (p.choices?.find(c => c[0] === x) || [, x])[1];
  const t = f.showIf.in ? `Shown when ${p.label} is ${f.showIf.in.map(lab).join(", ")}` : `Shown when ${p.label} = ${lab(f.showIf.eq)}`;
  if (!f.hideIf) return t;
  const h = fieldOf(tableKey, f.hideIf.key);
  return `${t}; hidden when ${h.label} = ${(h.choices?.find(c => c[0] === f.hideIf.eq) || [, f.hideIf.eq])[1]}`;
}

/** Build-note text for a field, e.g. "x_ar_invoice.due_date · Date". */
export function fieldNote(tableKey, key) {
  const t = TABLES[tableKey], f = fieldOf(tableKey, key);
  if (!f) return t.table;
  const ref = f.ref ? ` → ${f.ref === "users" ? "sys_user" : f.ref === "groups" ? "sys_user_group" : TABLES[f.ref].table}` : "";
  return `${t.table}.${f.name} · ${f.type}${ref}${f.mandatory ? " · mandatory" : ""}`;
}

/** Record producer for the portal AR form: variables map onto x_ar_request fields. */
/** Variable set "General information", shared by every AR form (D19). */
export const GENERAL_INFO = ["requesterName", "requesterEmail", "department", "deptSubBu", "ccList"];
export const RECORD_PRODUCER = {
  name: "AR-i New AR request",
  table: "requests",
  variables: [...GENERAL_INFO, "customerId", "newCustomer", "newCustName", "newCustUen", "newCustAddress",
    "contractOption", "contractId", "newCtrType", "newCtrNumber", "newCtrRef", "newCtrPo", "newCtrTitle", "newCtrStart", "newCtrEnd", "newCtrValue", "newCtrCycle", "newCtrCycleOther",
    "newCtrInvDate", "newCtrTerms", "newCtrTermsOther", "newCtrProrate", "newCtrProFirst", "newCtrProLast",
    "billToName", "billToEmail", "billToPhone", "billToAddress", "title", "attnName", "attnEmail", "perPeriod", "gstOption", "gstRate", "invoiceTiming", "expediteReason", "needItems", "poNumber",
    "pocName", "pocEmail", "agencyType", "vag", "subBu", "typeOfBilling", "giroOnContract", "docContract", "docAcra", "docBillingForm", "details"],
  lineSet: "items",
  script: "current.opened_by = gs.getUserID(); current.state = 'new'; current.assignment_group = <AR team group>; copies the billing line items multi-row variable set (PT-43) to x_ar_request_line, one billing line per row with the case's contract (CCI decision 23); no billing line when billing_line_items_required = No"
};
/** AR-ix GIRO authorisation (AR-ix module): same case table, its own variables. */
export const RECORD_PRODUCER_ARIX = {
  name: "AR-ix GIRO authorisation",
  table: "requests",
  variables: [...GENERAL_INFO, "customerId", "contractOption", "contractId", "giroType", "giroReference", "giroPurpose", "giroPurposeOther",
    "applicantName", "applicantEmail", "applicantMobile", "giroRemarks", "giroStart", "giroEnd", "carplate", "giroLocation", "giroAmount"],
  script: "current.opened_by = gs.getUserID(); current.ar_form = 'AR-ix'; current.short_description = 'GIRO ' + type + ' – ' + purpose; current.state = 'new'; current.watch_list = cc_list emails; current.assignment_group = <AR team group>; contract_option = none → current.contract = the customer's no-contract shell for the department, if it exists;"
};
/** Collections form (AR-iii module, D30): one record producer for AR-iii, AR-iv and AR-v. Type chosen first; fields are defined in the AR-iii spec. */
export const RECORD_PRODUCER_COL = {
  name: "Submission of Supporting Documents – Collections",
  table: "requests",
  variables: [...GENERAL_INFO, "colType", "colDate", "colRef", "colCategory", "ar5Date", "ar5Receipt", "bailAmount", "gstOption", "gstRate", "bailorName", "ibCase",
    "caseStatus", "ar5RefundTo", "accusedName", "ar5RefundS", "ar5Forfeit", "ar5CourtOrder", "ar5Invest", "ar5Refund", "colRemarks"],
  rowSets: ["colTx", "colAlloc", "ar5Lines"],
  script: "current.opened_by = gs.getUserID(); current.ar_form = 'COL'; current.collection_type = producer.collection_type; current.short_description = 'Collections – ' + collection_type; current.submission_origin = 'manual'; copies each row of the multi-row sets (AR3, AR4, AR5) to an x_ar_collection_item (AR-iii decision 27); amount = AR4 allocation total or the AR5 amount (AR3: open question); current.state = 'new'; current.watch_list = cc_list emails; current.assignment_group = <AR team group>. Catalogue: three items (AR-iii, AR-iv, AR-v) open this producer with collection_type preset (URL parameter / default value)."
};
/** AR-ii Refund request (AR-ii module, #13, #15): General information, the refund reason rows, the urgent explanation, supporting documents with the Excel. */
export const RECORD_PRODUCER_AR2 = {
  name: "AR-ii Refund request",
  table: "requests",
  variables: [...GENERAL_INFO, "urgentReason", "gstOption", "gstRate"],
  rowSets: ["refundReasons"],
  script: "current.opened_by = gs.getUserID(); current.ar_form = 'AR-ii'; current.short_description = 'Refund request – ' + rows + ' reason(s)'; current.state = 'new'; current.watch_list = cc_list emails; current.assignment_group = <AR team group>; copies the multi-row set to x_ar_refund_reason; processes the attached AR2 Excel (import set → transform) into one x_ar_refund_task per filled row (ar_request = the case, state = open, assignment_group = <AR team group>)"
};
/** AR-x AR10 refund, payment or journal (AR-x module, #14): payee and amount rows, Expedited with the urgent explanation, Remarks, acknowledgement, supporting documents with the Excel. */
export const RECORD_PRODUCER_AR10 = {
  name: "AR-x Refund (payment / journal)",
  table: "requests",
  variables: [...GENERAL_INFO, "ar10Expedited", "urgentReason", "colRemarks", "ar10Ack"],
  rowSets: ["ar10Payees"],
  script: "current.opened_by = gs.getUserID(); current.ar_form = 'AR-x'; current.short_description = 'AR10 refund – ' + rows + ' payee(s)'; current.state = 'new'; current.watch_list = cc_list emails; current.assignment_group = <AR team group>; urgent_explanation cleared when expedited = no; copies the multi-row set to x_ar_ar10_payee; processes the attached AR10 Excel (import set → transform) into one x_ar_ar10_task per filled row (payee, amount; ar_request = the case, state = open)"
};
/** Imprest account recoup (AR-xiii module, D36). */
export const RECORD_PRODUCER_ARXIII = {
  name: "AR-xiii Imprest account recoup",
  table: "requests",
  variables: [...GENERAL_INFO, "impAccount", "recoupFrom", "recoupTo", "colRemarks", "ar10Expedited", "urgentReason", "docSupervisor", "ar10Ack"],
  script: "current.opened_by = gs.getUserID(); current.ar_form = 'AR-xiii'; current.short_description = 'Imprest recoup – ' + imprest_account display + ' ' + recoupment_period_from + ' to ' + recoupment_period_to; urgent_explanation and the supervisor approval cleared unless expedited = yes; current.state = 'new'; current.watch_list = cc_list emails; current.assignment_group = <AR team group>"
};
/** Imprest account reconcile (AR-xiv module, D36). */
export const RECORD_PRODUCER_ARXIV = {
  name: "AR-xiv Imprest account reconcile",
  table: "requests",
  variables: [...GENERAL_INFO, "impAccount", "reconMonth", "colRemarks", "impCashbook", "impBankRecon", "impBankStmt", "ar10Ack"],
  script: "current.opened_by = gs.getUserID(); current.ar_form = 'AR-xiv'; current.short_description = 'Imprest reconcile – ' + imprest_account display + ' ' + reconcile_month (MM/YYYY); doc_bank_recon cleared unless the requesting department is SPS; current.state = 'new'; current.watch_list = cc_list emails; current.assignment_group = <AR team group>"
};
/** Workspace-created AR forms (D35): no record producer. A list UI action New opens the case form with ar_form preset; a business rule fills the rest. */
export const WORKSPACE_CASES = {
  name: `Workspace-created AR cases (${WS_FORMS.join(", ")})`,
  forms: WS_FORMS,
  script: "Before insert, ar_form in (AR-xi, AR-xvi): current.opened_by = gs.getUserID() (the AR officer); requester_name / requester_email = requested_for.name / .email; department defaults from requested_for.department (client script on change, AR can change it); assignment_group = <AR team group> when empty; state = new when empty; short_description = AR-xi '<account type> recon – <account> – <recon_period MM/YYYY>', AR-xvi 'Bank recon – <bank account> – <recon_date>'. Assigned (AR-xi decision 9): when assigned_to is set and state is New, state = Assigned; on entering Assigned, or a new assigned_to while Assigned, assigned_on = today. Before update: requester_name / requester_email follow requested_for"
};
/** D37: scheduled jobs for workspace-created recon cases. */
export const RECON_JOBS = [
  { name: "Create recon cases", when: "Scheduled, once per period; run date to be given by the client (AR-xi open question 13)", script: "For each active x_ar_recon_account, for each form in recon_forms: insert x_ar_request with ar_form, auto_created = true; AR-xi: recon_account_type = account_type, recon_account = the account, recon_period = the period; AR-xvi: bank_recon_account = the account, recon_date = last day of the period; department and assignment_group from the account; recon_description 'Auto-created: <account name> reconciliation for MM/YYYY.'; requested_for empty (the officer selects it). processing_officer set: assigned_to = officer, state = Assigned. Empty: state New; Advanced Work Assignment (queue on x_ar_request, condition auto_created = true and assigned_to empty, routed by assignment_group) offers the case to an agent; on accept, state = Assigned" },
  { name: "Recon reminder", when: "Daily", script: `For each x_ar_request with ar_form in (AR-xi, AR-xvi), state = Assigned, assigned_on <= today - x_ar.recon_reminder_days (default ${RECON_REMINDER_DAYS}) and (last_reminder empty or <= today - the same days): event x_ar.recon.reminder → email to assigned_to ('<number> is still Assigned. Change the state to Work in progress when you start.'); last_reminder = today; work note` }
];
export const RECORD_PRODUCERS = [RECORD_PRODUCER, RECORD_PRODUCER_ARIX, RECORD_PRODUCER_COL, RECORD_PRODUCER_AR2, RECORD_PRODUCER_AR10, RECORD_PRODUCER_ARXIII, RECORD_PRODUCER_ARXIV];
