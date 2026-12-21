# AR-xiv — Imprest account reconcile

**Status:** In prototype
**Persona(s):** Project team (portal), AR team (workspace)
**Demo:** portal → AR forms → **AR-xiv Imprest account reconcile** (`#/portal/form/AR-xiv`); workspace → AR requests → **All AR-xiv**
(demo cases ARQ0001025 from the SPS stand-in department, three PDFs, New; ARQ0001026 two PDFs, work in progress; numbers as on a fresh demo).

Files in this folder: this spec, [DECISIONS.md](DECISIONS.md), [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md), [CHANGELOG.md](CHANGELOG.md).
Cross-module decision: D36. Shared with [AR-xiii](../AR-xiii/README.md): the Imprest account dropdown, Remarks and the acknowledgement.

## Purpose

A request to **reconcile** an imprest account for a month. Split from the combined Imprest account form on 2026-12-21 (D36).

## Screens and flow

**Portal form** (`PT-81`). Form name *Imprest account reconcile* is a placeholder (AR-xiii open question 4). No Expedited (decision 1).

1. **General information** (shared variable set, D19). The requesting department decides the uploads (decision 3).
2. **Imprest account** (`PT-82`)

   | Field | Column | Type | Rule |
   |---|---|---|---|
   | Imprest account | `imprest_account` | Choice | Mandatory; same options as AR-xiii |
   | Month / year of reconcile | `reconcile_month` | Month (MM/YYYY) | Mandatory (decision 2); ServiceNow type: open question 3 |
   | Remarks | `remarks` | String (4000) | Optional, the shared remarks field (decision 2) |

3. **Supporting documents** (`PT-84`), all **PDF only** (decision 3):

   | Attachment | Column | SPS department | Other departments |
   |---|---|---|---|
   | Cashbook (PDF) | `doc_cashbook` | Mandatory | Mandatory |
   | Bank recon statement (PDF) | `doc_bank_recon` | Mandatory | Not shown |
   | Bank statement (PDF) | `doc_bank_statement` | Mandatory | Mandatory |

   SPS is not in the mock department list; **Facilities** stands in for it in the demo (`RECON_SPS_DEPTS` in `js/schema.js`; open question 2).
4. **Acknowledgement**: *I confirm the information above is correct.* (`acknowledgement`), optional.

Submit creates one AR request case (`ar_form = AR-xiv`), state New, AR team group, short description
*Imprest reconcile – <account> <MM/YYYY>*. No lines, tasks or amount.

**Workspace:** list **All AR-xiv** (`LST-REQ-ARXIV`); case page (`REQ-FV-ARXIV`): ribbon *Imprest account*, *Month / year*,
*Documents*; Details: Case, 1. General information, 2. Imprest account, 3. Supporting documents, 4. Acknowledgement.

## ServiceNow mapping

- Record producer *AR-xiv Imprest account reconcile* on `x_ar_request`; producer script sets `ar_form = AR-xiv`, the short description,
  state New, watch list, AR team group; clears the bank recon statement unless the department is SPS.
- UI policies: account, month, cashbook and bank statement mandatory; bank recon statement shown and mandatory only when the department
  is SPS; attachment variables accept `pdf` only.
- Build notes `PT-81`, `PT-82`, `PT-84`, `LST-REQ-ARXIV`, `REQ-FV-ARXIV`; fields in `SERVICENOW_MAPPING.md`.

## Out of scope / later

- Several files per attachment; AR processing beyond the case state. Relation to the workspace-created AR-xi imprest reconciliation (open question 4).
