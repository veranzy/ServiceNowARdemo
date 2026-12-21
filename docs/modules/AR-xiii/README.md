# AR-xiii — Imprest account recoup

**Status:** In prototype
**Persona(s):** Project team (portal), AR team (workspace)
**Demo:** portal → AR forms → **AR-xiii Imprest account recoup** (`#/portal/form/AR-xiii`); workspace → AR requests → **All AR-xiii**
(demo cases ARQ0001024 expedited, work in progress; ARQ0001027 closed complete; numbers as on a fresh demo).

Files in this folder: this spec, [DECISIONS.md](DECISIONS.md), [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md), [CHANGELOG.md](CHANGELOG.md).
Cross-module decision: D36 (`../../DECISIONS.md`). AR-xiv *Imprest account reconcile* has its own module: [AR-xiv](../AR-xiv/README.md).

## Purpose

A request to **recoup** an imprest account. Since 2026-12-21 AR-xiii is its own form again (D36, replaces D34); the reconcile is AR-xiv.

## User stories

- As a project team member, I want to ask AR to recoup an imprest account for a period, attaching the filled-in template.
- As a project team member with an urgent recoup, I want to mark it Expedited and attach my supervisor's approval.
- As an AR officer, I want one list of AR-xiii cases, with the account, the period and whether it is expedited.

## Screens and flow

**Portal form** (`PT-74`). Form name *Imprest account recoup* is a placeholder (open question 4).

1. **General information** (shared variable set, D19).
2. **Imprest account** (`PT-75`)

   | Field | Column | Type | Rule |
   |---|---|---|---|
   | Imprest account | `imprest_account` | Choice | Mandatory. Options unchanged (placeholders A / B / C, decision 10); how the list is maintained: open question 2 |
   | Recoupment period (from) | `recoupment_period_from` | Date | Mandatory (decision 11) |
   | Recoupment period (to) | `recoupment_period_to` | Date | Mandatory, not before *from* (decision 11) |
   | Remarks | `remarks` | String (4000) | Optional; the shared remarks field of Collections and AR-x (decision 12) |

3. **Supporting documents** (`PT-85`): message *Please download the template, fill it in and attach it.* with *Download template*
   (`PT-78`, placeholder wording and template); *Other supporting documents* (optional).
4. **Expedited** (`PT-83`, decision 13): message *Expedited requests need your supervisor's approval. Please attach it.* (`PT-79`,
   placeholder); *Expedited* (`expedited`, Yes / No, default No, shared with AR-x). **Yes** shows, both mandatory:
   *Please provide an explanation on why this is an urgent request.* (`urgent_explanation`, help *To explain why this request is urgent*)
   and the attachment *Supervisor approval* (`doc_supervisor_approval`).
5. **Acknowledgement**: *I confirm the information above is correct.* (`acknowledgement`, shared with AR-x), optional.

Side panel: the account, an *Expedited* chip, fields still needed. Submit creates one AR request case (`ar_form = AR-xiii`),
state New, AR team group, short description *Imprest recoup – <account> <from> to <to>*. No lines, tasks or amount.

**Workspace:** list **All AR-xiii** (`LST-REQ-ARXIII`); case page (`REQ-FV-ARXIII`): ribbon *Imprest account*, *Recoupment period*,
*Expedited* (with the supervisor approval status); Details: Case, 1. General information, 2. Imprest account, 3. Supporting documents,
4. Expedited, 5. Acknowledgement. AR works the case with the standard State dropdown (AR-00).

**Ticket page:** the form's fields in *Details*; comments as for every AR form.

## ServiceNow mapping

- Record producer *AR-xiii Imprest account recoup* on `x_ar_request`; producer script sets `ar_form = AR-xiii`, the short description,
  state New, watch list from the CC list, AR team group; clears the urgent explanation and supervisor approval unless Expedited = Yes.
- UI policies: account and both dates mandatory; *to* not before *from* (client script on change); Expedited = Yes shows and requires the
  explanation and the supervisor approval.
- Workspace list `ar_form = AR-xiii`; form view `ar_xiii`. Build notes `PT-74`, `PT-75`, `PT-78`, `PT-79`, `PT-83`, `PT-85`,
  `LST-REQ-ARXIII`, `REQ-FV-ARXIII`; fields in `SERVICENOW_MAPPING.md`.

## Release 2 (decision 14)

Recorded now, built in Release 2:

- **Read the recoup template** so it helps with the **payment voucher** (the template must be machine-readable; columns to come with the real template).
- **Link AR-ii (AR2) to AR-xiii**: every requirement needed to tie an AR2 refund to the recoup case (open question 11).

## Out of scope / later

- A supervisor approval flow in ServiceNow (today the approval is attached; open question 8). Tasks and other AR processing.
