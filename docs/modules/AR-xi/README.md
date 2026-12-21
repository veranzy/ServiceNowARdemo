# AR-xi — Deposit / imprest account reconciliation

**Status:** In prototype
**Persona(s):** AR team (workspace creates and works the case); project team (portal: the named requester follows it)
**Demo:** workspace → Lists → AR requests → **All AR-xi** (`#/ws/list/requests/all_arxi`) → **New**; demo cases ARQ0001027
(deposit account, work in progress) and ARQ0001028 (imprest account, New), numbers as on a fresh demo. Portal → My requests (as Priya Nair).

Files in this folder: this spec, [DECISIONS.md](DECISIONS.md), [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md),
[CHANGELOG.md](CHANGELOG.md). Cross-module decision: D35 (`../../DECISIONS.md`).

## Purpose

A record of a **deposit account** or **imprest account** reconciliation. It has **no portal form**: an AR officer creates the
case in the workspace and picks the requester (D35). The account type decides which attachments are asked for. AR reviews it
in the Internal review section. Form name *Deposit / imprest account reconciliation* is a placeholder (open question 1).

## User stories

- As an AR officer, I want to create a reconciliation case for a requester, so that the recon and its documents are filed on one case.
- As an AR officer, I want the attachments to follow the account type, so that I attach the right documents.
- As the requester, I want to see the case in My requests, so that I can follow it and reply to AR.

## Screens and flow

**Workspace: list *All AR-xi*** (`LST-REQ-ARXI`): Number, Form, Request, Department, State, Assigned to, Requested by (the
requester), Opened. **New** (`UA-REQ-newarxi`) opens a new case with AR form AR-xi, State New, Assignment group Accounts Receivable.

**Case form** (`REQ-FV-ARXI`). A new case shows sections 1 to 4 and only **Save** (`UA-REQ-insert`). Mandatory fields are marked * (decision 5).

| Section | Field | Column | Type | Notes |
|---|---|---|---|---|
| Case | AR form, Opened | `ar_form`, `opened_at` | | Read-only; shown once saved |
| 1. General information | Requester | `requested_for` | Reference (project team users) | Mandatory. AR picks the requester (decision 1). Choosing one fills Requesting department from the user (changeable) |
| | Email | `requester_email` | String | Read-only, from the requester; shown once saved |
| | Requesting department, Sub-BU, CC list | `department`, `department_sub_bu`, `cc_list` | | As on every AR form (AR-00); department mandatory |
| 2. Reconciliation details | Deposit or imprest account | `recon_account_type` | Choice: Deposit account (`deposit`), Imprest account (`imprest`) | Mandatory. Decides the attachments (decision 3) |
| | Account | `recon_account` | Choice, filtered by account type | Mandatory. Placeholder accounts (decision 7, open question 2) |
| | Recon date | `recon_date` | Date | Mandatory, no default |
| | Description | `recon_description` | String (4000) | Mandatory |
| 3. Attachments, Deposit account | GL activity report | `doc_gl_activity_report` | Attachment | Optional (open question 3) |
| | Deposit recon statement (PDF) | `doc_deposit_recon_pdf` | Attachment, `.pdf` | Optional |
| | Deposit recon statement (Excel) | `doc_deposit_recon_excel` | Attachment, `.xlsx`, `.xls` | Optional |
| 3. Attachments, Imprest account | Cash book recon statement (PDF / Excel) | `doc_cashbook_recon_statement` | Attachment, PDF or Excel | Optional |
| | Bank recon statement (PDF / Excel) | `doc_bank_recon_imprest` | Attachment, PDF or Excel | Optional |
| | Bank statement | `doc_bank_statement_imprest` | Attachment | Optional |
| 4. Internal review | Assignment group | `assignment_group` | Reference | Default Accounts Receivable |
| | Assigned to | `assigned_to` | Reference | The assignment officer (decision 4, open question 6) |
| | Date of endorsement | `endorsement_date` | Date | Optional (open question 5) |
| | State (and Substate) | `state`, `substate` | Choice | The case states of every AR case (AR-00 decision 4); the owner's *Status* (decision 4, open question 4) |
| | Remarks | `remarks` | String (4000) | Optional, AR only |

- Changing the account type blanks the other type's account and attachments (UI policy). A file of the wrong type is refused on Save
  (*Attach a PDF file.*, *Attach an Excel file (.xlsx or .xls).*, *Attach a PDF or Excel file.*).
- Save creates the case: Requested by (`opened_by`) = the AR officer; requester name and email copied from the requester;
  short description *<account type> recon – <account> – <recon date>* (placeholder wording, open question 1); journal
  *Created in the workspace by <AR officer> for <requester> (AR-xi).*
- Header: State, Form, Account, Department, Requester, Assigned to, Opened. Ribbon: Account, Recon date, Attachments (attached of
  those shown for the account type), Date of endorsement. No related tabs besides Record history. AR works the case with the
  State dropdown and Save, and Assign to me (AR-00).

**Portal.** The catalogue tile AR-xi is greyed out: *Raised by Accounts Receivable in the workspace. No portal form.* (`PT-81`).
The requester sees the case in **My requests** (not tagged CC) and on the ticket page: section 2 fields and the attached files,
not Internal review; comments as for every AR form.

## ServiceNow mapping

- No record producer. A list UI action **New** on *All AR-xi* opens `x_ar_request` (form view `ar_xi`, view rule `ar_form = AR-xi`) with
  `ar_form = AR-xi`, state New, assignment group Accounts Receivable.
- New columns on `x_ar_request`: `requested_for` (shared by workspace-created forms), `recon_date`, `recon_description`, `endorsement_date` (shared),
  `recon_account_type`, `recon_account`, and the six attachment fields above (single-file attachment fields, accepted extensions as listed).
- UI policies on the form view: mandatory fields (decision 5); Deposit / Imprest attachments by `recon_account_type`; Substate only for
  Awaiting requestor information. Client script: `requested_for` change sets `department` from the user.
- Business rule (before insert / update): see `SERVICENOW_MAPPING.md` → Workspace → *Workspace-created AR cases*.
- ACL: project team read where `requested_for = me`; My requests condition gains `requested_for = me` (AR-00).
- Full field list: `SERVICENOW_MAPPING.md` → `x_ar_request`; build notes `LST-REQ-ARXI`, `REQ-FV-ARXI`, `UA-REQ-newarxi`, `UA-REQ-insert`, `PT-81`.

## Out of scope / later

- Endorsement workflow or approvals (open questions 4, 5); notifications to the requester (open question 8); the real account lists.
