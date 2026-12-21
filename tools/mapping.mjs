// Generates SERVICENOW_MAPPING.md from js/schema.js. Run: node tools/mapping.mjs
import { writeFileSync } from "node:fs";
import { UI_ACTIONS } from "../js/notes.js";
import { BANKS, RECORD_PRODUCER, RECORD_PRODUCER_ARIX, RECORD_PRODUCER_COL, RECORD_PRODUCER_AR2, RECORD_PRODUCER_AR10, RECORD_PRODUCER_ARXIII, RECORD_PRODUCER_ARXIV, WORKSPACE_CASES, RECON_JOBS, RECON_REMINDER_DAYS, ROLES, SCOPE, TABLES, showIfText } from "../js/schema.js";

const refName = r => r === "users" ? "sys_user" : r === "groups" ? "sys_user_group" : TABLES[r].table;
// Preferred section order; any table missing from it is still listed (appended), so no table is ever left out.
const preferred = ["companies", "customers", "contracts", "contacts", "documents", "requests", "lines", "items", "schedules", "invoices", "bankAccounts", "uploads", "deposits", "allocations"];
const order = [...preferred.filter(k => TABLES[k]), ...Object.keys(TABLES).filter(k => !preferred.includes(k))];
let md = `# ServiceNow build mapping

Generated from \`js/schema.js\` by \`node tools/mapping.mjs\`. Edit the schema, not this file's table sections.
Every screen element in the prototype carries the same references (turn on **Build notes** in the demo bar).

Scope: \`${SCOPE}\` is a placeholder for the real application scope (for example \`x_1234_ar\`).
All tables are **custom tables in the scoped app**, except that each customer references the platform **\`core_company\`** table for its name (D26). No CSM or Contract Management tables are used.

## Personas and roles

| Persona | Role | Experience | Access |
|---|---|---|---|
${Object.values(ROLES).map(r => `| ${r.label} | \`${r.role}\` | ${r.ui} | ${r.can} |`).join("\n")}

## Tables

`;
for (const k of order) {
  const t = TABLES[k];
  md += `### ${t.tableLabel || t.label} — \`${t.table}\`${t.extends ? ` (extends \`${t.extends}\`)` : ""}\n\n${t.note}${t.prefix ? ` Number prefix: \`${t.prefix}\`.` : ""}\n\n| Column | Label | Type | Notes |\n|---|---|---|---|\n`;
  for (const f of t.fields) {
    const notes = [f.ref ? `→ \`${refName(f.ref)}\`${f.refFilter ? ` (users with ${ROLES[f.refFilter].role})` : ""}${f.dependsOn ? ", filtered by customer" : ""}` : "",
      f.choices ? "Choices: " + f.choices.map(c => c[0] === c[1] ? c[1] : `${c[1]} (\`${c[0]}\`)`).join(", ") : "",
      f.showIf ? showIfText(k, f) + " (UI policy)" : "", f.mandatory ? "Mandatory" : "", f.readonly ? "Read-only on form" : "", f.help || "", f.tooltip ? `Tooltip: "${f.tooltip}"` : "", f.default ? `Default: ${f.default}` : "", f.qual ? `Reference qualifier: ${f.qual}` : "", f.how || ""].filter(Boolean).join(". ");
    md += `| \`${f.name}\` | ${f.label} | ${f.type} | ${notes} |\n`;
  }
  for (const c of t.calculated || []) md += `| \`${c.name}\` | ${c.label} | ${c.type} | Calculated: ${c.how} |\n`;
  if (k === "requests") md += `| \`comments\` / \`work_notes\` | Additional comments / Work notes | Journal (inherited from task) | Comments visible on portal; work notes AR team only |\n`;
  md += "\n";
}
md += `## Portal (project team)

- **Record producer "${RECORD_PRODUCER.name}"** on \`${TABLES.requests.table}\`. Variables: ${RECORD_PRODUCER.variables.map(v => `\`${TABLES.requests.fields.find(f => f.key === v).name}\``).join(", ")}, plus attachments.
  - Producer script: \`${RECORD_PRODUCER.script}\`
  - Catalog client script on contract change: show contract value, invoiced to date, requested-not-invoiced and remaining (GlideAjax to a Script Include). Warn when the request exceeds the remaining value.
  - Contract reference qualifier: contracts of the selected customer.
- **Variable set "General information"** (D19), first section of every AR form: \`requester_name\` (default: current user's name), \`requester_email\` (from SSO, read-only), \`department\`, \`cc_list\` (emails; the producer script adds them to the case \`watch_list\` so they can view it on the portal).
- **Record producer "${RECORD_PRODUCER_ARIX.name}"** on \`${TABLES.requests.table}\` (AR-ix module). Variables: ${RECORD_PRODUCER_ARIX.variables.map(v => `\`${TABLES.requests.fields.find(f => f.key === v).name}\``).join(", ")}, plus attachments.
  - Producer script: \`${RECORD_PRODUCER_ARIX.script}\`
  - Catalog client script on contract change: prefill applicant name / email / mobile from the contract's bill-to; show active GIRO on the contract.
  - UI policies: Other purpose when Purpose = Others; location and effective start/end for Rental; car plate and parking start/end for Carpark; amount and start date mandatory for Add GIRO.
- **Record producer "${RECORD_PRODUCER_COL.name}"** on \`${TABLES.requests.table}\` (AR-iii module, D30). Variables: ${RECORD_PRODUCER_COL.variables.map(v => `\`${TABLES.requests.fields.find(f => f.key === v).name}\``).join(", ")}.
  - Producer script: \`${RECORD_PRODUCER_COL.script}\`
- **Record producer "${RECORD_PRODUCER_AR2.name}"** on \`${TABLES.requests.table}\` (AR-ii module, #13). Variables: ${RECORD_PRODUCER_AR2.variables.map(v => `\`${TABLES.requests.fields.find(f => f.key === v).name}\``).join(", ")}, the multi-row set *Reason for Refund* (1 to 5 rows: \`refund_reason\`, \`cases_registered\`; button *Add More*; summary on the case), plus attachments (Supporting documents with the AR2 Excel template, whose rows become the AR2 tasks).
  - Producer script: \`${RECORD_PRODUCER_AR2.script}\`
- **Record producer "${RECORD_PRODUCER_AR10.name}"** on \`${TABLES.requests.table}\` (AR-x module, #14). Variables: ${RECORD_PRODUCER_AR10.variables.map(v => `\`${TABLES.requests.fields.find(f => f.key === v).name}\``).join(", ")}, the multi-row set *Payee and amount* (\`payee_name\`, \`amount\`), plus attachments (Supporting documents with the AR10 Excel template, whose rows become the AR10 tasks).
  - Producer script: \`${RECORD_PRODUCER_AR10.script}\`
- **Record producer "${RECORD_PRODUCER_ARXIII.name}"** on \`${TABLES.requests.table}\` (AR-xiii module, D36). Variables: ${RECORD_PRODUCER_ARXIII.variables.map(v => `\`${TABLES.requests.fields.find(f => f.key === v).name}\``).join(", ")}. No attachments, multi-row sets or tasks yet.
  - Producer script: \`${RECORD_PRODUCER_ARXIII.script}\`
  - UI policy: Imprest account and both Recoupment period dates mandatory; Expedited = Yes shows and requires urgent_explanation and doc_supervisor_approval; Remarks optional.
- **Record producer "${RECORD_PRODUCER_ARXIV.name}"** on \`${TABLES.requests.table}\` (AR-xiv module, D36). Variables: ${RECORD_PRODUCER_ARXIV.variables.map(v => `\`${TABLES.requests.fields.find(f => f.key === v).name}\``).join(", ")}. No attachments, multi-row sets or tasks yet.
  - Producer script: \`${RECORD_PRODUCER_ARXIV.script}\`
  - UI policy: Imprest account, Month / year of reconcile, Cashbook and Bank statement mandatory; Bank recon statement shown and mandatory only for the SPS department; attachments PDF only; Remarks optional.
- **Excel templates (AR-ii, AR-x):** a data source of type File on the attachment, an import set table per template and a transform map into \`${TABLES.refundTasks.table}\` / \`${TABLES.ar10Tasks.table}\`, run by the producer's flow after submit. Header row found by its column names; empty rows skipped. Blank templates are published as knowledge / catalog attachments.
- **Workspace-created forms (${WORKSPACE_CASES.forms.join(", ")}; D35):** no record producer and no portal form. AR creates the case in the workspace (see Workspace). The catalogue tile is greyed out (\`PT-81\`).
- **My requests**: list widget on \`${TABLES.requests.table}\` where \`opened_by = me\` **or \`requested_for = me\`** (workspace-created forms, D35) **or the user's email is on the CC list** (\`watch_list\` contains me); CC'd cases are marked *CC*.
- **Ticket page**: standard ticket conversation (comments only), field summary, attachments; requester can comment. Business rule: requester comment while *Awaiting info* sets state to *In progress*.
- ACLs: \`${ROLES.project.role}\` create on \`${TABLES.requests.table}\` (via producer), read own records; read \`${TABLES.customers.table}\` and \`${TABLES.contracts.table}\` for reference selection; read invoice number/date/due of their own request's invoice. No workspace access.

## Workspace (AR team)

- Configurable workspace **Receivables Workspace** (UI Builder), role \`${ROLES.ar.role}\`.
- Layout follows the **Horizon Design System** workspace templates (see \`docs/modules/UIX/README.md\`): unified navigation header, app navigation on the left, workspace tabs (primary tab + closable record tabs).
- **Landing page**: greeting header and a grid of single-score cards (new requests, assigned to me, awaiting info, customer setup pending, billing periods due, draft invoices, overdue amount, BSU deposits to match, statements uploaded for yesterday), aging bar chart, new requests list, overdue invoices list.
- **List page** (Horizon list page template): **list menu** on the left, list on the right. Menu: AR requests (one list per AR form, UIX decision 15); Invoices (Drafts, Issued unpaid, Overdue, All); Bank statements (Statement uploads, Bank lines, Bank accounts, Payment modes; BSU decision 25); GIRO; Master data (Customers, Contracts (both categories, CCI decision 20), Cost centres, Account codes; billing contacts and customer documents are tabs on the customer). No Recurring billing group: schedules are under contracts (UIX decision 17).
- **Record pages** (Horizon Record page template): header (record name, description, label-value pairs, form record presence, **UI action bar** with overflow menu) › **ribbon** of metric widgets (collapsible) › **resizable pane** with record tabs (Details first, then related items, then one tab per related list; extra tabs in a More menu) and the **contextual side bar** (vertical icon tabs). AR request side bar: Customer setup, Activity stream, Attachments (side bar tools for other records: open, GitHub issue #1). Last tab on every record: **Record history** (sys_audit; turn Audit on for every \`x_ar_\` table). Theme: the default workspace theme.
- **BSU (bank statement upload)** custom page: daily checklist of bank accounts for the statement date, upload form (bank account, statement date, CSV), preview of deposits with Deposit IDs, *Save to bank statements*, recent uploads. See \`docs/modules/BSU/README.md\`.
- **${WORKSPACE_CASES.name}** (D35): list UI action *New* on the form's list opens a new \`${TABLES.requests.table}\` form (view per form) with \`ar_form\` preset; AR picks the requester (\`requested_for\`, project team users). Save checks the form's mandatory fields (UI policy) and file types.
  - Business rule: \`${WORKSPACE_CASES.script}\`
  - **Assigned** state (AR-xi decision 9): choice \`assigned\` on \`state\`, shown only on the AR-xi and AR-xvi form views (choice list filtered by a client script / UI policy on \`ar_form\`). Other AR forms never use it.
  - Auto-created cases (D37): Account, Deposit or imprest account and Bank account read-only when \`auto_created\` is true (UI policy).
  - Scheduled jobs (D37; master table \`${TABLES.reconAccounts.table}\`):
${RECON_JOBS.map(j => `    - **${j.name}** (${j.when}): \`${j.script}\``).join("\n")}
  - System property \`x_ar.recon_reminder_days\` = ${RECON_REMINDER_DAYS} (integer).
  - ACL: \`${ROLES.project.role}\` read where \`requested_for = me\` (portal ticket, comments only; Internal review fields not shown on the portal).
- **Matching** (BSU decision 21): no custom page. Deposit, invoice and Collections case record pages get a *Suggested* related-list tab (ranked, row action *Match*) and an *Allocations* tab with *New* (allocation form). Entry points: the lists *Statement uploads* (daily statements) and *Bank lines* (a row opens the line).

### UI actions

Generated from \`UI_ACTIONS\` in \`js/notes.js\` (active actions only; retired IDs are listed in \`docs/BUILD_NOTES.md\`).

| ID | Action and effect |
|---|---|
${Object.entries(UI_ACTIONS).filter(([, t]) => !/^RETIRED/.test(t)).map(([id, t]) => `| \`${id}\` | ${t.replace(/\|/g, "\\|").replace(/\n/g, " ")} |`).join("\n")}

### Matching (manual only)

There is **no auto-matching** (decision D5). The *Suggested* tabs rank issued invoices for a deposit by
invoice number in the bank reference, amount fit and payer-name similarity (customer name, parent group,
bank-statement names), purely as a suggestion. The AR team always chooses and applies the allocation.
Only **issued** invoices receive deposits.

## Bank statement upload (BSU)

- One upload per bank account per statement day (previous day), CSV only, deposits (credits) only.
- Deposit ID: \`DEP-<bank code><last 4 of account>-<YYMMDD>-<NNN>\` (before-insert business rule).
- Parsing: Script Include \`${SCOPE}.BankStatementParser\` with one column template per bank (or one Data Source + Transform Map per bank).

| Bank (mock alias) | Code | Date format | Header columns |
|---|---|---|---|
${Object.entries(BANKS).map(([k, b]) => `| ${b.name} | ${k} | \`${b.dateFmt}\` | ${b.header.join(", ")} |`).join("\n")}

## Automation

To be defined by the owner (placeholder). Candidates seen in the prototype:
- On AR request insert: assignment to AR team group, notification to the group.
- On state change: notifications to the requester (Awaiting info, Invoiced, Rejected).
- Reminder if a bank account has no upload for yesterday by a cut-off time (optional; controls kept out for now).

## Open questions

1. Should the project team see payment status of their invoices on the portal (currently only number, issue date and due date)?
2. Approval step before *Issue invoice* (e.g. AR manager above a threshold)?
3. Invoice output: PDF generation and delivery to the customer (email, portal)? Numbering format?
4. Credit notes: separate table or negative invoice? How do SLA credits on contracts flow in?
5. Multi-currency: SGD only, or currency per contract?
6. BSU: who may upload statements, and can a wrong upload be deleted and redone? (see docs/modules/BSU/README.md)
7. Who maintains customers and contracts: AR team only, or also project team via portal?
8. Does an AR request ever produce more than one invoice (e.g. instalments)?
`;
writeFileSync(new URL("../SERVICENOW_MAPPING.md", import.meta.url), md);
console.log("Wrote SERVICENOW_MAPPING.md", md.length, "chars");
