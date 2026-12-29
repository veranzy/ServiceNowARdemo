# Modules

Each feature area of the AR app is a **module** with a short code. Every module has **its own folder**
here that records what was asked, what was decided, and how it maps to ServiceNow. The spec is written
*before* the build and updated when the build lands. Module map: D27 (`../DECISIONS.md`).

## Folder layout

```
docs/modules/<CODE>/
  README.md          the spec: purpose, user stories, screens and flow, ServiceNow mapping, out of scope
  DECISIONS.md       the module's numbered decisions (stable numbers, never reused)
  OPEN_QUESTIONS.md  questions with an owner; answered ones struck through with the decision number
  CHANGELOG.md       one row per change, with build-note IDs added and retired
```

New module: copy [`_TEMPLATE/`](_TEMPLATE/) to `<CODE>/` and add a row to the index below.
Git rules for working on a module: [`../GIT_WORKFLOW.md`](../GIT_WORKFLOW.md).

## How a module moves

1. **Ask** – Claude asks a few focused questions; answers are recorded in `DECISIONS.md`.
2. **Spec** – the folder is created from `_TEMPLATE/` (status: *Specified*).
3. **Build** – prototype changes land in commits prefixed `<CODE>:`; schema, Build notes and
   `SERVICENOW_MAPPING.md` are updated in the same commits (status: *In prototype*).
4. **Review** – the client walks through it on the live demo; changes are logged in `CHANGELOG.md`
   (status: *Agreed* once signed off, tagged `signoff/<CODE>-<date>` in git).
5. **Hand-over** – the spec + mapping doc become the build requirement for the ServiceNow team
   (status: *Ready for build (Release N)*).

Cross-module decisions go in [`../DECISIONS.md`](../DECISIONS.md).

## Index (sign-off checklist)

**Lock** says what Claude may not change. *Open*: normal rules. *Locked*: no change of any kind to that part
until the owner unlocks it (AGENTS.md → *Locks*). Only the owner edits this column: write *Locked* or *Open*
for a module or a named part of it (e.g. *Portal form: Locked*) with the date.

| Code | Module | Persona | Status | Lock |
|---|---|---|---|---|
| [AR-00](AR-00/README.md) | AR forms, shared parts: catalogue of 16 forms (AR-i … AR-xvi), General information, department sub-BU, CC list, My requests, ticket page, case states | Project team, AR team | In prototype | Open |
| [AR-i](AR-i/README.md) | AR-i New AR request: the form, Link section (D31), billing lines (the PT-43 rows, CCI decision 23); Generate invoice on the case; Billing schedule and Invoices tabs on the case | Project team, AR team | Ready for build (Release 1) | Portal form: **Open** (2026-12-20, Owner, unlocked for decision 44: billing line item codes from master data; to lock again when reviewed) |
| [AR-iii](AR-iii/README.md) | **Collections** form: one form for AR-iii, AR-iv and AR-v (D30), type chosen first; money collected without an invoice (D28); BSU deposit matched to the case (D29). Portal form built (phase 1 of #9); processing parked | Project team, AR team | In prototype | Open |
| [AR-ii](AR-ii/README.md) | AR-ii Refund request: refund reasons (1 to 5 rows, a summary) and the AR2 Excel; each Excel row becomes an AR2 task in the workspace, the submission is the case ([#13](https://github.com/veranzy/ServiceNowARdemo/issues/13), [#15](https://github.com/veranzy/ServiceNowARdemo/issues/15)) | Project team, AR team | In prototype | Open |
| [AR-x](AR-x/README.md) | AR-x AR10 Refund (payment / journal): payee and amount rows, Expedited, acknowledgement and the AR10 Excel; each Excel row becomes an AR10 task, checked against the payee rows ([#14](https://github.com/veranzy/ServiceNowARdemo/issues/14)) | Project team, AR team | In prototype | Open |
| [AR-ix](AR-ix/README.md) | AR-ix GIRO authorisation: a request to add / remove GIRO on a contract; AR updates the contract's GIRO status by hand, then completes the case (one active per contract) | Project team, AR team | Ready for build (Release 1) | Portal form: **Locked** (2026-11-17, Owner, after #8; first locked 2026-11-12) |
| [AR-xiii](AR-xiii/README.md) | **Imprest account recoup**: own form again (D36); account, recoupment period, Remarks, template, Expedited with supervisor approval at the bottom. Release 2: read the template for the payment voucher, link AR2 to AR-xiii | Project team, AR team | In prototype | Open |
| [AR-xiv](AR-xiv/README.md) | **Imprest account reconcile**: own form (D36); account, month / year, Remarks, PDF uploads by department (SPS adds the bank recon statement); no Expedited | Project team, AR team | In prototype | Open |
| [AR-xi](AR-xi/README.md) | AR-xi **Deposit / imprest account reconciliation**: workspace-created, no portal form (D35); auto-created per Recon account and routed to the officer or by AWA, Assigned state with a 5-day reminder (D37); recon period; account type decides the attachments; Internal review | AR team, Project team (follows it) | In prototype | Open |
| [AR-xvi](AR-xvi/README.md) | AR-xvi **Bank reconciliation**: workspace-created, no portal form (D35); auto-created per Recon account like AR-xi (D37); bank account, recon date, uploads; Internal review | AR team, Project team (follows it) | In prototype | Open |
| [CCI](CCI/README.md) | Customers, contracts and invoices: master data, Contract ID and category (Contract / No contract), billing contacts, customer documents, billing schedules on contracts, daily invoice check, invoice lifecycle (draft → approval date → issued → cancelled) | AR team | In prototype | Open |
| [BSU](BSU/README.md) | Bank statement upload and cash application: daily CSV upload per bank account as an RITM (D32), Deposit IDs, manual matching of deposits to invoices and Collections cases | AR team | In prototype | Open |
| [UIX](UIX/README.md) | Workspace look and layout aligned to the Horizon Design System (app shell, list page, record page) | AR team | In prototype | Open |

AR-vi … AR-viii, AR-xii and AR-xv each get a module folder named after the form (e.g. `AR-ii/`) when the owner defines them.

## Former module codes (before 2026-11-12)

Old commits, change logs and code comments may use these codes. Build-note IDs did not change.

| Old code | Now |
|---|---|
| ARF | Split: catalogue and shared parts → **AR-00**; the AR-i form and its processing → **AR-i** (decision numbers kept); customer / contract records → **CCI** |
| GIR | **AR-ix** (decision numbers kept) |
| MDM, INV | **CCI** (MDM decision numbers kept) |
| CSH | **BSU** |
