# AR-xvi — Bank reconciliation

**Status:** In prototype
**Persona(s):** AR team (workspace creates and works the case); project team (portal: the named requester follows it)
**Demo:** workspace → Lists → AR requests → **All AR-xvi** (`#/ws/list/requests/all_arxvi`) → **New**; demo case ARQ0001029
(bank account A, closed complete, endorsed), number as on a fresh demo. Portal → My requests (as Priya Nair).

Files in this folder: this spec, [DECISIONS.md](DECISIONS.md), [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md),
[CHANGELOG.md](CHANGELOG.md). Cross-module decision: D35 (`../../DECISIONS.md`). Same pattern as [AR-xi](../AR-xi/README.md).

## Purpose

A record of a **bank account reconciliation**. It has **no portal form**: an AR officer creates the case in the workspace and
picks the requester (D35), uploads the control book, bank recon statement, bank statement and GL reports, and reviews it in the
Internal review section. Form name *Bank reconciliation* is a placeholder (open question 1).

## User stories

- As an AR officer, I want to create a bank reconciliation case for a requester, so that the recon and its documents are filed on one case.
- As the requester, I want to see the case in My requests, so that I can follow it and reply to AR.

## Screens and flow

**Workspace: list *All AR-xvi*** (`LST-REQ-ARXVI`): columns as All AR-xi. **New** (`UA-REQ-newarxvi`) opens a new case with
AR form AR-xvi, State New, Assignment group Accounts Receivable.

**Case form** (`REQ-FV-ARXVI`). A new case shows sections 1 to 4 and only **Save** (`UA-REQ-insert`). Mandatory fields are marked * (decision 5).

| Section | Field | Column | Type | Notes |
|---|---|---|---|---|
| Case | AR form, Opened | `ar_form`, `opened_at` | | Read-only; shown once saved |
| 1. General information | Requester, Email, Requesting department, Sub-BU, CC list | `requested_for`, `requester_email`, `department`, `department_sub_bu`, `cc_list` | | As AR-xi: AR picks the requester (mandatory); department filled from the user, mandatory |
| 2. Reconciliation details | Bank account | `bank_recon_account` | Choice | Mandatory. Placeholder accounts (decision 3, open question 2) |
| | Recon date | `recon_date` | Date | Mandatory, no default |
| | Description | `recon_description` | String (4000) | Mandatory |
| 3. Attachments | Control book | `doc_control_book` | Attachment | Optional (open question 3) |
| | Bank recon statement | `doc_bank_recon_statement` | Attachment | Optional |
| | Bank statement | `doc_bank_statement` | Attachment | Optional |
| | GL balance and activity/transaction reports | `doc_gl_balance_activity` | Attachment | Optional; one file |
| 4. Internal review | Assignment group, Assigned to, Date of endorsement, State (and Substate), Remarks | `assignment_group`, `assigned_to`, `endorsement_date`, `state`, `substate`, `remarks` | | As AR-xi decision 4: Status is the case State |

- Save creates the case as for AR-xi; short description *Bank recon – <bank account> – <recon date>* (placeholder wording, open question 1).
- Header: State, Form, Bank account, Department, Requester, Assigned to, Opened. Ribbon: Bank account, Recon date, Attachments (attached of 4),
  Date of endorsement. No related tabs besides Record history.

**Portal.** Tile AR-xvi greyed out (`PT-81`). The requester sees the case in **My requests** and on the ticket page: section 2 fields and the
attached files, not Internal review; comments as for every AR form.

## ServiceNow mapping

- No record producer. List UI action **New** on *All AR-xvi* opens `x_ar_request` (form view `ar_xvi`, view rule `ar_form = AR-xvi`) with `ar_form = AR-xvi`.
- New columns on `x_ar_request`: `bank_recon_account` and the four attachment fields above; shared with AR-xi: `requested_for`, `recon_date`, `recon_description`, `endorsement_date`.
- UI policy: mandatory fields (decision 5). Business rule, ACL and My requests condition: as AR-xi (`SERVICENOW_MAPPING.md` → Workspace → *Workspace-created AR cases*).
- Build notes `LST-REQ-ARXVI`, `REQ-FV-ARXVI`, `UA-REQ-newarxvi`, `UA-REQ-insert`, `PT-81`.

## Out of scope / later

- Endorsement workflow or approvals; notifications; the real bank account list; any link to BSU statement uploads (open question 4).
