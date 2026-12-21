# AR-xvi — Bank reconciliation

**Status:** In prototype
**Persona(s):** AR team (workspace creates and works the case); project team (portal: the named requester follows it)
**Demo:** workspace → Lists → AR requests → **All AR-xvi** (`#/ws/list/requests/all_arxvi`): last month's auto-created cases
(Work in progress with a requester, Assigned with a reminder sent) and **New** for an ad hoc case. Master data → **Recon accounts**.

Files in this folder: this spec, [DECISIONS.md](DECISIONS.md), [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md),
[CHANGELOG.md](CHANGELOG.md). Cross-module decision: D35 (`../../DECISIONS.md`). Same pattern as [AR-xi](../AR-xi/README.md).

## Purpose

A record of a **bank account reconciliation**. It has **no portal form** (D35). It is auto-created each period for every Recon
account tagged AR-xvi and routed like AR-xi (D37; [AR-xi](../AR-xi/README.md) → Auto-creation, Assigned and the reminder), or
created ad hoc with New. The officer selects the requester, uploads the control book, bank recon statement, bank statement and GL reports, and reviews it in the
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
| Case | AR form, Auto-created, Opened | `ar_form`, `auto_created`, `opened_at` | | Read-only; shown once saved |
| 1. General information | Requester, Email, Requesting department, Sub-BU, CC list | `requested_for`, `requester_email`, `department`, `department_sub_bu`, `cc_list` | | As AR-xi: AR picks the requester (mandatory); department filled from the user, mandatory |
| 2. Reconciliation details | Bank account | `bank_recon_account` | Reference → `x_ar_recon_account`: active accounts tagged AR-xvi | Mandatory (decision 6). Read-only on auto-created cases (decision 7) |
| | Recon date | `recon_date` | Date | Mandatory. Auto-created cases: last day of the period |
| | Description | `recon_description` | String (4000) | Mandatory |
| 3. Attachments | Control book | `doc_control_book` | Attachment | Optional (open question 3) |
| | Bank recon statement | `doc_bank_recon_statement` | Attachment | Optional |
| | Bank statement | `doc_bank_statement` | Attachment | Optional |
| | GL balance and activity/transaction reports | `doc_gl_balance_activity` | Attachment | Optional; one file |
| 4. Internal review | Assignment group, Assigned to, Assigned on, Last reminder, Date of endorsement, State (and Substate), Remarks | `assignment_group`, `assigned_to`, `assigned_on`, `last_reminder`, `endorsement_date`, `state`, `substate`, `remarks` | | As AR-xi: State includes **Assigned**, reminder after 5 days (decision 8) |

- Save creates the case as for AR-xi; short description *Bank recon – <bank account> – <recon date>* (placeholder wording, open question 1).
- Header: State, Form, Bank account, Department, Requester, Assigned to, Opened. Ribbon: Bank account, Recon date, Assigned (days, reminder), Attachments (attached of 4),
  Date of endorsement. No related tabs besides Record history.

**Portal.** Tile AR-xvi greyed out (`PT-81`). The requester sees the case in **My requests** and on the ticket page: section 2 fields and the
attached files, not Internal review; comments as for every AR form.

## ServiceNow mapping

- No record producer. List UI action **New** on *All AR-xvi* opens `x_ar_request` (form view `ar_xvi`, view rule `ar_form = AR-xvi`) with `ar_form = AR-xvi`.
- New columns on `x_ar_request`: `bank_recon_account` (reference to `x_ar_recon_account`), `recon_date` and the four attachment fields above; shared with AR-xi: `requested_for`, `recon_description`, `endorsement_date`, `auto_created`, `assigned_on`, `last_reminder`. Master table, jobs, AWA and reminder: as AR-xi (D37).
- UI policy: mandatory fields (decision 5). Business rule, ACL and My requests condition: as AR-xi (`SERVICENOW_MAPPING.md` → Workspace → *Workspace-created AR cases*).
- Build notes `LST-REQ-ARXVI`, `REQ-FV-ARXVI`, `UA-REQ-newarxvi`, `UA-REQ-insert`, `PT-81`.

## Out of scope / later

- Endorsement workflow or approvals; notifications; the real bank account list; any link to BSU statement uploads (open question 4).
