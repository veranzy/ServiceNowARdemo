# Receivables Desk (App 2) — project brief

**Purpose:** a clickable prototype used to settle requirements for a **ServiceNow build** of an accounts
receivable app (custom scoped app on App Engine). Every screen should map to something the build team
can configure: tables and fields, record producer, portal widgets, workspace pages, UI actions, business
rules, flows. When adding a feature, add its ServiceNow equivalent too (schema + build notes + mapping doc).

Static site, no backend, no build step, no AI calls. Hosted on GitHub Pages:
https://veranzy.github.io/ServiceNowARdemo/ (deploys on every push to `main` via `.github/workflows/pages.yml`).

## Project instructions (team-maintained)

This section is the shared brief for anyone working on the project with Claude: repo sessions read
this file automatically. It lives **only in git**: it is not exported to the Claude project "ServiceNow AR";
project chats read it on GitHub (https://github.com/veranzy/ServiceNowARdemo/blob/main/CLAUDE.md). **Edit it here** when
a rule changes, commit with the prefix `DOCS:`, and add a line to *Instruction changes* at the end of
this section. Keep it short; module detail belongs in `docs/modules/`, not here.

**Goal and audience.** A clickable prototype plus a requirements pack for client **sign-off**, then
hand-over to a ServiceNow developer who must be able to build from the docs alone (spec +
`SERVICENOW_MAPPING.md` + `docs/BUILD_NOTES.md`), without the prototype.

**Source of truth.** This repo.

**Agents and roles.** **Reader agents** read the repo (start at [`docs/README.md`](docs/README.md), guide
[`docs/AGENT_GUIDE.md`](docs/AGENT_GUIDE.md)) and raise GitHub issues from the templates; they never edit files.
**Claude in this repo is the only writer** of code and docs: it triages tickets (`docs/ENHANCEMENT_SOP.md`), asks the
owner, builds, checks and ships. There is no separate documentation agent (owner, 2026-11-17).

**Never export
CLAUDE.md**: the brief has a single copy, in git.

**Standing decisions** (don't revisit unless the owner asks; full list in `docs/DECISIONS.md`):
- All tables are custom tables in the scoped app; no CSM or `ast_contract` (D1). Exception: `x_ar_customer`
  references the platform `core_company` table and dot-walks the customer name from `company.name` (D26).
- The app is the system of record for invoices (D2).
- Project team uses the portal only; AR team uses the workspace only (D3).
- **No auto-matching, ever** (D5). Money received is only ever a BSU deposit (D7).
- Billing is contract level: customer › contract (Contract category Contract or No contract) › billing lines › invoices (D15);
  bill-to sits on the contract (D16).

**Context: forms vs master data (D22).** AR forms and customer / contract updates are separate **on
purpose**. A form is a request and never changes master data by itself; AR updates customers and
contracts in the workspace, and forms only read it (e.g. AR-i shows the contract's GIRO status
read-only, and only an AR-ix changes GIRO). Expect, and design for, scenarios that follow from this
(listed in `docs/modules/AR-00/README.md` → Context).

If a request conflicts with a recorded decision, point out the conflict and ask. Never override a
decision silently; a changed decision is recorded as a new or amended entry with its date.

**Labels and logic: confirm first.** Do not change a label name or any logic unless the owner asked
for that exact change or confirmed it.
- *Labels*: field, section, column, button, choice, status, tooltip, help, hint and error text. Use the
  owner's wording exactly as given; don't shorten, reword or "tidy" it.
- *Logic*: validation, mandatory rules, defaults, calculations, show / hide rules, state changes, what a
  screen shows or hides, and interim workarounds to keep the demo running.
- If a requested change seems to need another label or logic change, list each one and ask before
  building. Changes made without confirmation are reverted unless the owner keeps them.

**Locks.** The *Lock* column of the index in `docs/modules/README.md` is the lock switch; only the owner
edits it. Before any change, check it. If the change touches a **Locked** part, don't build it: say it is
locked and ask the owner to unlock it. A part counts as touched if its screen, behaviour or docs would
change, including through shared code, shared parts (e.g. AR-00 General information on a locked form) or
`js/schema.js` / `js/notes.js`. *AR-i portal form* = everything the requester sees and does on the AR-i form:
sections, fields, labels, choices, hints, help, validation, show / hide rules, defaults and the summary.

**Quality bar for requirements.**
- Every screen element maps to a ServiceNow artefact (table, field, UI action, business rule, ACL,
  widget, flow) and carries a registered Build notes ID.
- A module spec is buildable without the prototype: tables and columns, choices, mandatory rules,
  UI actions and their effects, calculated fields, ACLs, notifications, open questions.
- Every open question has an owner and is listed in the module spec; resolved ones become decisions.
- When docs contradict each other (spec vs mapping vs build notes vs code), flag it and fix the source
  (`js/schema.js`, `js/notes.js` or the spec), never the generated sections.

**Module status for sign-off.** A module is *Agreed* only when the client has walked through it on the
live demo and its open questions are answered or explicitly deferred. Keep the status column in
`docs/modules/README.md` current; that table is the sign-off checklist. A module the owner releases for the
build gets the status *Ready for build (Release N)*; AR-i and AR-ix are *Ready for build (Release 1)* (2026-11-19).

**Style.** Plain English, short sentences. Sample or anonymised data only (the demo is public); the mock
company for examples and sanitising is in [`docs/MOCK_COMPANY.md`](docs/MOCK_COMPANY.md).
Singapore context: SGD, local bank CSV formats, UEN / ACRA.

**Visuals (D33).** In chats, show flows, data models and screen layouts as Excalidraw diagrams (Excalidraw
connector) rather than long text. The shared end-to-end canvas is `docs/diagrams/end-to-end.excalidraw`, viewed at
`diagram.html` (links `#core-flow`, `#data-model`, `#<box id>`). When a change alters the core flow or how tables
link, update the canvas in the same commit. Style: clean corporate (straight lines, sans-serif, soft tints from the
demo's colours, grey arrows, no legend), for the canvas and chat diagrams alike. **Data models are drawn as schemas**
(table header over field lines with PK / FK and types, grey `N : 1` arrows). **All drawing instructions** (style,
chat diagrams, updating the canvas from `tools/diagrams/end_to_end.py`) are in `docs/diagrams/README.md`: follow them.

**Instruction changes**

| Date | Change | By |
|---|---|---|
| 2026-11-02 | Section added: goal, source of truth, standing decisions, quality bar, sign-off status, style. | Owner |
| 2026-11-12 | Context added: AR forms and customer / contract updates are separate on purpose (D22). | Owner |
| 2026-11-12 | Standing decision D1 amended: customer name dot-walked from `core_company` (D26). | Owner |
| 2026-11-12 | Brief lives only in git: the Claude project copy is decommissioned and CLAUDE.md is no longer exported. | Owner |
| 2026-11-12 | Module map changed (D27): one module per AR form (AR-00 shared, AR-i, AR-ix, …), CCI, BSU (with cash application), UIX; one folder per module; git rules in `docs/GIT_WORKFLOW.md` with `node tools/check.mjs` before every push. | Owner |
| 2026-11-12 | Labels and logic: confirm first. No label name or logic change unless the owner asked for it or confirmed it; use the owner's wording exactly. | Owner |
| 2026-11-12 | Locks: the *Lock* column in `docs/modules/README.md` locks a module or a part of it against changes; AR-i portal form locked. | Owner |
| 2026-11-12 | Source of truth: the repo only; no exported copies in the Claude project. | Owner |
| 2026-11-12 | Code layout: demo AR request cases now live in `data/AR_form.csv`, loaded by `js/cases.js` (UIX decision 13). | Owner |
| 2026-11-12 | Code layout: `js/router.js` gives every page its own URL (UIX decision 14). | Owner |
| 2026-11-16 | Core flow and domain model: new case states, State dropdown, substates, assignment group; case actions Assign to me and Save (AR-00 decision 4). | Owner |
| 2026-11-16 | Core flow and domain model: Contract category and Contract ID, schedules under contracts, daily invoice check replaces Raise invoice (D12, D15 amended; CCI 4–7). | Owner |
| 2026-11-16 | Checking changes: the daily invoice check is mock data (ARQ0001009), no demo button. | Owner |
| 2026-11-16 | Core flow: Closed complete generates the AR-i's 1st invoice; the schedule (created by AR on the contract) covers the 2nd invoice onwards (CCI decision 8). | Owner |
| 2026-11-16 | Code layout updated to today's functions (firstInvoices, daily job, billing cycle helpers); retired ones marked. | Owner |
| 2026-11-17 | Client enhancement tickets follow `docs/ENHANCEMENT_SOP.md` (triage file per ticket, issue template). | Owner |
| 2026-11-17 | Core flow: Collections category (AR-iii, AR-iv, AR-v, D28); BSU deposits can be matched to open Collections cases (D29). | Owner |
| 2026-11-17 | Agents and roles: reader agents raise issues only; Claude is the only writer; no documentation agent. Domain model and code layout moved to `docs/ARCHITECTURE.md`; reader entry `docs/README.md`, guide `docs/AGENT_GUIDE.md`, issue templates per type, module labels; check warns on spec drift. | Owner |
| 2026-11-17 | Personas: AR-iii, AR-iv and AR-v are one Collections form, type chosen first (D30). | Owner |
| 2026-11-17 | Core flow: Link to customer retired; AR sets up master data by hand and links cases with the Link section (D31). | Owner |
| 2026-11-17 | Style: mock company background `docs/MOCK_COMPANY.md` for sanitising requirements and sample data. | Owner |
| 2026-11-18 | Core flow: each BSU upload is an RITM (D32). | Owner |
| 2026-11-18 | Core flow and checking: Cash application page retired; matching on the deposit, invoice and Collections case records (BSU decision 21). | Owner |
| 2026-11-19 | Release 1: AR-i and AR-ix *Ready for build (Release 1)*. Dev tasks (`docs/DEV_TASKS.md`) are add-only: listed tasks are never deleted; later changes add Changed / Retired tasks. | Owner |
| 2026-11-19 | Dev tasks rule changed: tasks are generated for every module as requirements are updated (not only released ones); a redundant task gets the state Redundant instead of a new Retired task. | Owner |
| 2026-11-19 | Dev tasks for the developer and BA: `docs/DEV_TASKS.csv` with running number and index, short task and decision number; changes are new rows naming the affected row. | Owner |
| 2026-11-19 | Dev task CSV less technical: Ref, Item and Decision columns removed; the task says in plain words what to add, change or remove. | Owner |
| 2026-11-19 | Dev tasks dropped (not useful for now): the dev task rule, `docs/DEV_TASKS.*` and `tools/devtasks.mjs` removed. | Owner |
| 2026-11-23 | Conventions: bank name and bank account are always separate list columns. | Owner |
| 2026-11-25 | Personas: AR-ii *Refund request* defined (#13); each row becomes an AR2 task, the submission is the case. | Owner |
| 2026-11-25 | Personas: AR-ii tasks come from the uploaded Excel (#15); AR-x AR10 defined (#14). Code layout: `js/excel.js` reads the Excel templates with SheetJS vendored in `vendor/`. | Owner |
| 2026-11-27 | Core flow and checking: billing lines are the AR-i's billing line items rows (print-only, linked to case and contract); *Generate invoice* on the case replaces the 1st invoice on Closed complete (CCI decision 23). | Owner |
| 2026-12-20 | Visuals: chats use Excalidraw diagrams; end-to-end canvas `docs/diagrams/end-to-end.excalidraw`, viewer `diagram.html`, Diagram link in the demo bar (D33). | Owner |
| 2026-12-20 | Visuals: Excalidraw style is clean corporate for the canvas and chat diagrams; settings in `docs/diagrams/README.md` (D33 amended). | Owner |
| 2026-12-20 | Visuals: all drawing instructions kept in the repo (`docs/diagrams/README.md`); the canvas is generated from `tools/diagrams/end_to_end.py` with `tools/diagrams/convert.cjs`. | Owner |
| 2026-12-20 | Core flow and checking: GL tagging at bank line level on match, Coding tab and Coding review list; invoice lines on every invoice (D38, BSU decision 38, CCI decision 26). Code layout: `js/gltags.js`. | Owner |
| 2026-12-20 | Visuals: data models are drawn as schemas (table header, field lines with PK / FK and types, `N : 1` arrows); settings in `docs/diagrams/README.md` (D33 amended). | Owner |
| 2026-12-20 | Personas: AR-xiii and AR-xiv are one Imprest account form, Recoup / Reconcile chosen first (D34). | Owner |
| 2026-12-21 | Personas: AR-xi and AR-xvi have no portal form; AR creates them in the workspace and picks the requester, who follows them in My requests (D35). | Owner |
| 2026-12-21 | Personas: AR-xiii *Imprest account recoup* and AR-xiv *Imprest account reconcile* are two forms again (D36, replaces D34). | Owner |
| 2026-12-27 | Core flow and checking: bank lines are allocated to invoice lines and collection items; collection items table for AR-iii / iv / v (D39). | Owner |

## How we work: modules, one at a time

Features are added progressively as **modules** (D27, index and status in `docs/modules/README.md`):

| Code | Module |
|---|---|
| `AR-00` | AR forms, shared parts: catalogue, General information, My requests, ticket page, case states |
| `AR-i`, `AR-ix`, … | One module per AR form number: its portal form and its workspace processing |
| `CCI` | Customers, contracts and invoices |
| `BSU` | Bank statement upload and cash application (manual matching) |
| `UIX` | Workspace look and layout (Horizon) |

Each module is a folder `docs/modules/<CODE>/` with `README.md` (spec), `DECISIONS.md`,
`OPEN_QUESTIONS.md` and `CHANGELOG.md`. **Git rules for every session are in `docs/GIT_WORKFLOW.md`:**
pull first, one module per commit with its code as prefix, docs in the same commit, `node tools/check.mjs`
before every push, never force-push. For every new module or change:

1. **Ask first.** Before building, ask the owner 2–4 focused questions (multiple choice with a
   recommended option) about the decisions that change the build. Don't build on guesses.
2. **Spec.** Create or update `docs/modules/<CODE>/` (copy `docs/modules/_TEMPLATE/`): spec, decisions,
   open questions, change log. Add the module to the index in `docs/modules/README.md`. Cross-module decisions go to `docs/DECISIONS.md` (D1, D2, …).
3. **Build** in the prototype with schema + Build notes; regenerate `SERVICENOW_MAPPING.md`.
4. **Check and commit** (`docs/GIT_WORKFLOW.md`): `node tools/check.mjs`, commit with the module code as
   prefix (`AR-i: …`), push to `main`, confirm the Pages deploy and the Check run.
5. **Prompt the next step.** End by suggesting the next module or refinement and the questions it needs.

**Client enhancement tickets** (GitHub issues labelled `enhancement`) follow `docs/ENHANCEMENT_SOP.md`: triage into
items in `docs/enhancements/ENH-<issue>.md`, owner unlocks and decides, build, check, report on the issue, close.

## Change requests by build-note ID

**Show IDs** in the demo bar (off by default; body class `sn-notes`) draws a small purple ID tag on every
mapped element, for the owner's change requests; hovering shows the ServiceNow note via `title`. The owner finds the element and writes `<ID> - <change>` (e.g.
`BSU-03 - add a closing balance field`, `INV.due_date - default to end of next month`). To act on one:

1. Look the ID up in `js/notes.js` (or `docs/BUILD_NOTES.md`). Field IDs are `<TABLE CODE>.<column>`
   from `js/schema.js`; element IDs are used as `sn("ID")` in `js/views/*` (grep for the ID).
2. Make the change in the prototype (schema for fields, the view for elements).
3. Every new outlined element gets a **new** registered ID: add it to `NOTES` / `UI_ACTIONS` /
   `RELATED` / `CALC_COLS` in `js/notes.js` and call `sn("ID")`. `sn()` warns in the console for
   unregistered IDs. IDs are stable: never renumber or reuse one; if an element is removed, leave a
   line in the module's `CHANGELOG.md` saying the ID was retired.
4. Record the request in the owning module's `CHANGELOG.md` (quote the ID), run `node tools/check.mjs`
   (it regenerates `docs/BUILD_NOTES.md` and `SERVICENOW_MAPPING.md`), commit with the module code prefix, push.
5. If the request is ambiguous, changes a decision, or needs any label or logic change beyond the exact
   request, ask before building (*Labels and logic: confirm first*).

"App 1" was an earlier Claude-hosted prototype with Claude-powered matching. It is frozen and will be
rebuilt later from this codebase. Do not add Claude/LLM calls here unless the owner asks.

## Personas (switch with the demo bar at the top)

| Persona | Role | UI | Does |
|---|---|---|---|
| Company project team | `x_ar.project_team` | **Portal only** (Service Portal / Employee Center look) | Picks from **16 AR forms (AR-i … AR-xvi)**; defined so far: AR-i *New AR request* (customer search, contract, invoice details), AR-ii *Refund request* (refund reasons as a summary; each row of the uploaded AR2 Excel becomes an AR2 task), AR-x *Refund (payment / journal)* (AR10: payee rows, Expedited, the AR10 Excel; each Excel row becomes an AR10 task), AR-ix *GIRO authorisation*, one *Collections* form for AR-iii, AR-iv and AR-v (type chosen first, D30; shell), AR-xiii *Imprest account recoup* (recoupment period, Expedited with supervisor approval) and AR-xiv *Imprest account reconcile* (month / year, PDFs by department), two forms (D36). Every form starts with **General information** (D19). Follows **My requests** (own cases and cases they are CC'd on), replies on the ticket page |
| Accounts receivable team | `x_ar.ar_team` | **Workspace only** (configurable workspace look) | Works AR request **cases**, creates the workspace-only cases AR-xi *Deposit / imprest account reconciliation* and AR-xvi *Bank reconciliation* (New on the list, picks the requester, D35), creates and issues invoices, uploads bank statements (**BSU**), matches deposits to invoices **manually**, maintains customers, contracts and bank accounts |

Core flow: project team submits **AR-i**: searches the customer and adds it as new only if not found
(D14; a "first request" is just a request for a new customer), department, **contract** (D15: existing,
new, or *No contract required* → the customer's no-contract shell per department) with its **bill-to
person** (D16, held on the contract), **invoice details** (D13 amended: one billing event per request; invoice
description, attention to, amount per period before GST, preferred invoice date for one-invoice requests (Per Billing Cycle /
Expedited, optional justification), optional billing line items numbered 1, 2, 3… with GST 9%, D25; each billing line item row is saved as a
**billing line** linked to the case and the contract, print-only (CCI decision 23); the request is recurring when the contract type is Recurring, else one-off), documents only if not on file → `x_ar_request` case
(New) in the workspace → AR sets up the customer / contract / shell, bill-to and documents **by hand**, then fills the case's
**Link** section (*Link Customer Reference*, *Link Contract Reference*; D31) → AR assigns,
sets the **State** dropdown (AR-00 decision 4; portal reply on Awaiting requestor information returns it to Work in progress) → **Generate invoice**
beside Save drafts an invoice from the case and its billing lines, one per click (CCI decision 23; AR sets its *Approval date* and issues it) → recurring: AR creates the **billing schedule on the
contract** for the 2nd invoice onwards and picks the case (schedules to be redesigned); a daily job drafts each later period 5 working days ahead, shown under the case and the contract,
and AR issues it (D12 amended). The requester sees each line's invoice or schedule on the ticket page. Each morning AR
uploads yesterday's CSV statement per bank account (**BSU**; each upload is an RITM, D32) → deposits saved to the **Bank statements**
table with a Deposit ID → AR matches deposits to issued invoices, or to open **Collections** cases (AR-iii, AR-iv, AR-v:
money collected without an invoice, D28, D29), **manually** on the deposit, invoice or case record (*Suggested* tabs with *Match*, *Allocations › New*; BSU decision 21)
(each allocation pours from a bank line into one **invoice line** or **collection item**, D39; lines / items have an amount due, the invoice header's payment status rolls up)
→ saving a match makes the bank line's **GL tags** (D38, BSU decision 38): the allocation value split over the invoice lines (net and GST per line, CCI decision 26)
or the Collections case's lines, each with an account code and cost centre; AR codes the unmatched part and confirms on the bank line's **Coding** tab or the
**Coding review** list. All GL tagging is at bank line level.
**There is no auto-matching anywhere (D5); don't add it.** The app is the **system of record** for
invoices. Automation after AR form submission is still to be defined by the owner.

## Domain model and code layout

In [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) (moved 2026-11-17): tables and how they link, money and
matching rules, case states, and what each file in `js/` does. **Read it before changing code.** Key rules:
`js/schema.js` is the single source for fields; money is integer cents; money received is only ever a BSU
deposit (D7), matched manually to invoices or Collections cases (D5, D29).

## Conventions

- **Money is integer cents.** Parse with `cents()`, display with `fmt()`.
- **State lives in `S`.** Mutate, then `render()`. `render()` redraws the whole app and restores focus by
  element id, so give inputs stable ids. For typing, update state without re-rendering (see the `input`
  handler); re-render on `change` only where dependent fields must refresh (selects).
- **Escape** every data value with `esc()` in templates.
- **Events are delegated** on `document` via `data-*` attributes (`data-open="table:id"`, `data-ui`,
  `data-list`, `data-rail`, `data-pnav`, `data-ticket`, …). Never attach listeners to rendered nodes.
- **ID tags (Build notes):** every element that corresponds to a ServiceNow artefact gets `sn("<ID>")` with an
  ID registered in `js/notes.js` (see "Change requests by build-note ID"). Fields get `<CODE>.<column>`
  IDs automatically through `fieldHtml`.
- **Workspace vs portal:** AR features go in the workspace only; project-team features in the portal only.
- **Workspace layout follows Horizon (D17, `docs/modules/UIX/README.md`):** record pages are header › ribbon ›
  record tabs (`related()` returns one tab per related list) + contextual side bar (`sidePanels()`);
  UI actions return `{html, ovf}` (overflow menu); metrics go in `ribbon()`, identity in `headerFields()`.
  Workspace tokens are scoped to `body[data-persona="ar"]` in `css/styles.css`.
- Styling uses the tokens in `css/styles.css`; every colour must work in light and dark. Layout must
  work at 400px wide with no horizontal page scroll.
- Sample data is fictional (Singapore, SGD). Keep it fictional.
- **Bank name and bank account are always separate columns** in lists (the bank account column shows the account
  number); never one combined "Bank · account" column (owner, 2026-11-23).

## Checking changes

Serve with `python3 -m http.server` (modules don't load from `file://`). Click through: portal AR form
AR-i with each contract option (new contract, existing contract with bill-to, no contract with existing /
new shell); (search → add new customer with a new recurring contract; existing ad-hoc contract → one invoice;
existing recurring contract with billing line items, GST calculated; Expedited shows the justification; recurring shows no preferred invoice date) → workspace Link section (Link Customer Reference, Link Contract Reference; lines get the contract) → Billing lines tab (PT-43 columns, same as the contract's) → Generate invoice (Link error first on ARQ0001001; draft invoice printing the lines on ARQ0001009) → ARQ0001009: Billing schedule tab, issued 1st invoice and the daily job's draft (mock data) → portal ticket shows the case's invoices / schedule; BSU upload
(sample file and a real CSV file, wrong-bank error); Statement uploads → Deposit ID page (Lines first, Match total with its split) and Bank lines → line → Suggested matches → Match, Allocations › New (an invoice and a Collections case), invoice → Suggested BSU deposits, Remove match;
Line-level allocation (D39): New allocation asks for the invoice line or collection item, line amount due, header Part paid / Paid, case Collection items tab and item record;
GL tagging (D38): New allocation preview (partial match on an invoice with GST splits net and GST per line), bank line Coding tab (edit, Add row,
Confirm coding), Coding review list and Set coding, invoice Invoice lines tab and GST coding, AR-i billing line item code dropdowns, Collections line codes;
ID tags visible and unclipped; 400px wide in dark mode.
No console errors.

## Deploy

Push to `main` (after `node tools/check.mjs`). Pages source must stay "GitHub Actions". Two workflows run on
every push: **Deploy to GitHub Pages** and **Check** (`.github/workflows/check.yml`); both must be green.
