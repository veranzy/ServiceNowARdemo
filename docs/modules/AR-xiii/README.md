# AR-xiii — Imprest account (AR-xiii, AR-xiv)

**Status:** In prototype
**Persona(s):** Project team (portal), AR team (workspace)
**Demo:** portal → AR forms → **AR-xiii · AR-xiv Imprest account** (`#/portal/form/AR-xiii`); workspace → AR requests →
**All Imprest account** (demo cases ARQ0001024 urgent Recoup, work in progress; ARQ0001025 Reconcile, New;
ARQ0001026 Recoup, closed complete; numbers as on a fresh demo).

Files in this folder: this spec, [DECISIONS.md](DECISIONS.md), [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md),
[CHANGELOG.md](CHANGELOG.md). Cross-module decision: D34 (`../../DECISIONS.md`).

## Purpose

A request to **recoup** (AR-xiii) or **reconcile** (AR-xiv) an imprest account. One form serves both: the requester picks
Recoup or Reconcile first. This module covers both form numbers (D34), like the Collections form covers AR-iii to AR-v (D30).
Section 3 shows the Recoup or the Reconcile fields (decisions 5, 6); the form ends with an acknowledgement (decision 8).

## User stories

- As a project team member, I want to say whether I am recouping or reconciling an imprest account, and which account, so that AR knows what to process.
- As an AR officer, I want one list of imprest account cases, with the account and the action on each case.

## Screens and flow

**Portal form** (`PT-74`). Form name *Imprest account* is a placeholder (open question 4).

1. **General information** (shared variable set, D19).
2. **Urgent request** (`PT-80`, Recoup and Reconcile; decision 9): *Urgent request* (`urgent_request`, Yes / No, default No); Yes shows
   *Please provide an explanation on why this is an urgent request.* (`urgent_explanation`, mandatory, help *To explain why this request is urgent*).
3. **Imprest account** (`PT-75`; section title a placeholder, open question 4). All fields mandatory, no defaults (decision 4).

   | Field | Column | Type | Notes |
   |---|---|---|---|
   | Date of request | `request_date` | Date | Why the date is needed: open question 1 |
   | I'm here to ___ imprest Account | `imprest_action` | Choice: Recoup (`recoup`), Reconcile (`reconcile`) | Recoup = AR-xiii, Reconcile = AR-xiv (decision 1) |
   | Imprest account | `imprest_account` | Choice (dropdown) | Placeholder choices A / B / C; how the list is managed: open question 2 |
   | Subject | `imprest_subject` | String | Help: *please enter in this format:<Imprest account - MM/YYYY>.* Tooltip: *Subject of request, like a head for request.* Copied to the case's short description |
   | Description | `imprest_description` | String (4000) | Free text |

4. **Recoup** (`PT-76`, when Recoup): *Imprest float number* (`imprest_float_number`, String, mandatory); message *Please download the template, fill it in and attach it.* with
   *Download template* (`PT-78`, placeholder wording and template); message *This request needs your supervisor's approval.* (`PT-79`,
   placeholder); *Other supporting documents* (optional).
4. **Reconcile** (`PT-77`, when Reconcile): attachment variables *Cashbook and bank recon statement (PDF)* (`doc_cashbook_recon`,
   mandatory, PDF only), *Excel version* (`doc_recon_excel`, optional, .xlsx / .xls), *Bank statements* (`doc_bank_statements`, optional).
5. **Acknowledgement**: checkbox *I confirm the information above is correct.* (`acknowledgement`, shared with AR-x), optional (decision 8).

Side panel: the form code (AR-xiii or AR-xiv once the action is chosen), the action and account, and the fields still needed.
Submit creates one AR request case (`ar_form = IMP`), state New, AR team group. No lines, tasks or amount.

**Workspace:** list **All Imprest account** (`LST-REQ-IMP`); case page (`REQ-FV-IMP`): header with *Imprest account*;
ribbon *Action*, *Imprest account*, *Urgent request*, and the recon statement (Reconcile);
Details: Case, 1. General information, 2. Urgent request, 3. Imprest account, 4. Recoup or 4. Reconcile, 5. Acknowledgement. No tabs besides Record history. AR works the case with the standard State dropdown (AR-00).

**Ticket page:** the section 2 fields in *Details*; comments as for every AR form.

## ServiceNow mapping

- Record producer *Imprest account (AR-xiii, AR-xiv)* on `x_ar_request`: variable set General information, then the
  variables above. Producer script sets `ar_form = IMP`, `imprest_action`, `short_description = imprest_subject`,
  state New, watch list from the CC list, assignment group AR team.
- One catalogue item: the AR-xiv entry is not shown separately (decision 1).
- UI policies: every section 3 (Imprest account) variable mandatory; section 4 Recoup / Reconcile by `imprest_action`; urgent explanation shown and mandatory when Urgent request = Yes; recon statement mandatory for Reconcile.
- Workspace list on `x_ar_request` with `ar_form = IMP`; form view `imprest` (view rule `ar_form = IMP`).
- Full field list: `SERVICENOW_MAPPING.md` → `x_ar_request`; build notes `PT-74`, `PT-75`, `LST-REQ-IMP`, `REQ-FV-IMP`.

## Out of scope / later

- Supervisor approval flow (open question 8); reading the Recoup template; tasks and any AR processing beyond the case state.
