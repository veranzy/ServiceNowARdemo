# AR-xi — Deposit / imprest account reconciliation

**Status:** In prototype
**Persona(s):** AR team (workspace creates and works the case); project team (portal: the named requester follows it)
**Demo:** workspace → Lists → AR requests → **All AR-xi** (`#/ws/list/requests/all_arxi`): last month's auto-created cases
(Assigned with a reminder sent, New awaiting AWA, Closed complete) and **New** for an ad hoc case. Master data → **Recon accounts**
(`#/ws/list/reconAccounts/all`). Portal → My requests shows a case once the officer has selected the requester.

Files in this folder: this spec, [DECISIONS.md](DECISIONS.md), [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md),
[CHANGELOG.md](CHANGELOG.md). Cross-module decision: D35 (`../../DECISIONS.md`).

## Purpose

A record of a **deposit account** or **imprest account** reconciliation. It has **no portal form** (D35). A scheduled job
creates one case per account in the **Recon accounts** master list each period and routes it to the account's processing
officer, or by Advanced Work Assignment when the account has none (D37). AR can also create an ad hoc case with **New**. The
officer selects the requester, moves the case from **Assigned** to **Work in progress** and gets a reminder after 5 days if
they don't. The account type decides which attachments are asked for. AR reviews the case in the Internal review section. Form name *Deposit / imprest account reconciliation* is a placeholder (open question 1).

## User stories

- As an AR officer, I want a reconciliation case created for each of my accounts every period, so that no recon is missed.
- As an AR officer, I want a reminder when a case I was assigned is still not started, so that recons stay on time.
- As an AR officer, I want to create an ad hoc reconciliation case for a requester, so that the recon and its documents are filed on one case.
- As an AR officer, I want the attachments to follow the account type, so that I attach the right documents.
- As the requester, I want to see the case in My requests, so that I can follow it and reply to AR.

## Screens and flow

**Workspace: list *All AR-xi*** (`LST-REQ-ARXI`): Number, Form, Request, Department, State, Assigned to, Requested by (the
requester), Opened. **New** (`UA-REQ-newarxi`) opens a new case with AR form AR-xi, State New, Assignment group Accounts Receivable.

**Master data: list *Recon accounts*** (`LST-RAC`, D37): Account name, Account number, Account type, Recon forms, Department,
Assignment group, Processing officer (*AWA routing* when empty), Active. **New** (`UA-RAC-new`). The record (`RP-RAC`) has one
section with the same fields and a tab **AR requests** (`RL-RAC-REQ`) listing the cases created for the account.

| Field | Column | Type | Notes |
|---|---|---|---|
| Account name | `account_name` | String | Mandatory |
| Account number | `account_number` | String | Mandatory |
| Account type | `account_type` | Choice: Deposit account, Imprest account | Mandatory; copied to the case's Deposit or imprest account |
| Recon forms | `recon_forms` | List: AR-xi, AR-xvi | Mandatory; one case per form each period (open question 9) |
| Department | `department` | Choice | Mandatory; copied to the case's Requesting department |
| Assignment group | `assignment_group` | Reference (`sys_user_group`) | Mandatory; the case's assignment group |
| Processing officer | `processing_officer` | Reference (AR team users) | Optional. Empty: AWA routes the case |
| Active | `active` | True/False | Inactive accounts get no cases and are not offered |

**Auto-creation** (scheduled job *Create recon cases*, D37; mock data in the demo, no button): for each active account and each
form in Recon forms, one case: AR form, **Auto-created** = Yes, account type and account, **Recon period** = the period,
Requesting department and Assignment group from the account, Description *Auto-created: <account name> reconciliation for
MM/YYYY.*, Requester empty. Processing officer set: Assigned to = officer, State **Assigned**. Empty: State New, unassigned;
Advanced Work Assignment offers it to an agent of the group, and accepting (in the demo: **Assign to me**) sets Assigned.
Run date: open question 13.

**Assigned and the reminder** (decisions 9, 10). Assigned is used only by AR-xi and AR-xvi. A New case becomes Assigned when an
officer is set (by the job, AWA, Assign to me or the Assigned to field); *Assigned on* records the date. The officer moves it to
Work in progress with the State dropdown. The daily job *Recon reminder* reminds the officer when the case is still Assigned
5 days after *Assigned on* (system property `x_ar.recon_reminder_days`), and again every 5 days; *Last reminder* records the date
and a work note is added.

**Case form** (`REQ-FV-ARXI`). A new case shows sections 1 to 4 and only **Save** (`UA-REQ-insert`). Mandatory fields are marked * (decision 5).

| Section | Field | Column | Type | Notes |
|---|---|---|---|---|
| Case | AR form, Auto-created, Opened | `ar_form`, `auto_created`, `opened_at` | | Read-only; shown once saved |
| 1. General information | Requester | `requested_for` | Reference (project team users) | Mandatory on Save. AR picks the requester (decision 1); empty on auto-created cases until the officer selects it (decision 12). Choosing one fills Requesting department from the user (changeable) |
| | Email | `requester_email` | String | Read-only, from the requester; shown once saved |
| | Requesting department, Sub-BU, CC list | `department`, `department_sub_bu`, `cc_list` | | As on every AR form (AR-00); department mandatory |
| 2. Reconciliation details | Deposit or imprest account | `recon_account_type` | Choice: Deposit account (`deposit`), Imprest account (`imprest`) | Mandatory. Decides the attachments (decision 3). Read-only on auto-created cases (decision 11) |
| | Account | `recon_account` | Reference → `x_ar_recon_account`: active accounts tagged AR-xi of the chosen type | Mandatory (decision 13). Read-only on auto-created cases (decision 11) |
| | Recon period | `recon_period` | Month (Date, 1st of the month, shown MM/YYYY) | Mandatory (decision 8; replaces Recon date) |
| | Description | `recon_description` | String (4000) | Mandatory |
| 3. Attachments, Deposit account | GL activity report | `doc_gl_activity_report` | Attachment | Optional (open question 3) |
| | Deposit recon statement (PDF) | `doc_deposit_recon_pdf` | Attachment, `.pdf` | Optional |
| | Deposit recon statement (Excel) | `doc_deposit_recon_excel` | Attachment, `.xlsx`, `.xls` | Optional |
| 3. Attachments, Imprest account | Cash book recon statement (PDF / Excel) | `doc_cashbook_recon_statement` | Attachment, PDF or Excel | Optional |
| | Bank recon statement (PDF / Excel) | `doc_bank_recon_imprest` | Attachment, PDF or Excel | Optional |
| | Bank statement | `doc_bank_statement_imprest` | Attachment | Optional |
| 4. Internal review | Assignment group | `assignment_group` | Reference | Default Accounts Receivable |
| | Assigned to | `assigned_to` | Reference | The assignment officer (decision 4, open question 6). Setting it on a New case moves it to Assigned (decision 9) |
| | Assigned on, Last reminder | `assigned_on`, `last_reminder` | Date | Read-only, set by the business rule and the reminder job (decision 10) |
| | Date of endorsement | `endorsement_date` | Date | Optional (open question 5) |
| | State (and Substate) | `state`, `substate` | Choice | The AR-00 case states plus **Assigned** (decision 9); the owner's *Status* (decision 4, open question 4) |
| | Remarks | `remarks` | String (4000) | Optional, AR only |

- Changing the account type blanks the other type's account and attachments (UI policy). A file of the wrong type is refused on Save
  (*Attach a PDF file.*, *Attach an Excel file (.xlsx or .xls).*, *Attach a PDF or Excel file.*).
- Save creates the case: Requested by (`opened_by`) = the AR officer; requester name and email copied from the requester;
  short description *<account type> recon – <account> – <recon period MM/YYYY>* (placeholder wording, open question 1); journal
  *Created in the workspace by <AR officer> for <requester> (AR-xi).* An officer set on Save moves it to Assigned.
- Header: State, Form, Account, Department, Requester, Assigned to, Opened. Ribbon: Account, Recon period, Assigned (days in
  Assigned, *Reminder after 5 days* or *Reminder sent <date>*; *Awaiting AWA* when unassigned), Attachments (attached of those
  shown for the account type), Date of endorsement. No related tabs besides Record history. AR works the case with the
  State dropdown and Save, and Assign to me (AR-00).

**Portal.** The catalogue tile AR-xi is greyed out: *Raised by Accounts Receivable in the workspace. No portal form.* (`PT-81`).
The requester sees the case in **My requests** (not tagged CC) and on the ticket page: section 2 fields and the attached files,
not Internal review; comments as for every AR form.

## ServiceNow mapping

- No record producer. A list UI action **New** on *All AR-xi* opens `x_ar_request` (form view `ar_xi`, view rule `ar_form = AR-xi`) with
  `ar_form = AR-xi`, state New, assignment group Accounts Receivable.
- New table `x_ar_recon_account` (D37) with list, form and the related list *AR requests*; scheduled jobs *Create recon cases* and *Recon reminder*,
  event `x_ar.recon.reminder` with an email to `assigned_to`, system property `x_ar.recon_reminder_days` (5); an AWA queue for unassigned auto-created cases.
- `state` gains the choice `assigned`, shown only on the AR-xi / AR-xvi views (AR-00).
- New columns on `x_ar_request`: `requested_for`, `recon_description`, `endorsement_date`, `auto_created`, `assigned_on`, `last_reminder` (shared by workspace-created forms),
  `recon_account_type`, `recon_account` (reference), `recon_period`, and the six attachment fields above (single-file attachment fields, accepted extensions as listed).
- UI policies on the form view: mandatory fields (decision 5); account fields read-only when `auto_created`; Deposit / Imprest attachments by `recon_account_type`; Substate only for
  Awaiting requestor information. Client script: `requested_for` change sets `department` from the user.
- Business rule (before insert / update): see `SERVICENOW_MAPPING.md` → Workspace → *Workspace-created AR cases*.
- ACL: project team read where `requested_for = me`; My requests condition gains `requested_for = me` (AR-00).
- Full field list: `SERVICENOW_MAPPING.md` → `x_ar_request`, `x_ar_recon_account`; build notes `LST-REQ-ARXI`, `REQ-FV-ARXI`, `UA-REQ-newarxi`, `UA-REQ-insert`, `PT-81`, `LST-RAC`, `RP-RAC`, `RL-RAC-REQ`, `UA-RAC-new`.

## Out of scope / later

- Endorsement workflow or approvals (open questions 4, 5); notifications to the requester (open question 8); loading the real account list (open question 14).
