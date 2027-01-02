# AGENTS.md — Receivables Desk

Single source of truth for coding agents and new contributors. `CLAUDE.md` points here.

This is a **clickable prototype** plus a requirements pack for a **ServiceNow accounts receivable app** (custom scoped app on App Engine, AR work in **Workspace UI**). It is **not** a ServiceNow instance. Keep it a **static in-browser demo**: no backend, and no AI / LLM features in the app unless the owner asks. An earlier prototype (“App 1”) had Claude-powered matching; that is frozen.

**Purpose.** Business end users — AR / finance staff and project-team staff, not ServiceNow developers — walk the demo to **sign off requirements**. The real target is a ServiceNow App Engine scoped app on Workspace UI. What they see on workspace screens should match how a ServiceNow Workspace UI would look and behave, so sign-off matches what gets built. Every screen still maps to something a developer can configure: tables, fields, record producers, portal widgets, workspace pages, UI actions, business rules, flows.

Live demo (deploys from `main` via GitHub Pages): https://veranzy.github.io/ServiceNowARdemo/

## Read first

| Need | File |
|---|---|
| This brief, how changes are made, run commands, conventions, gotchas | `AGENTS.md` (this file) |
| Domain model and file map (longer) | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) |
| Reader-agent ticket rules | [`docs/README.md`](docs/README.md), [`docs/AGENT_GUIDE.md`](docs/AGENT_GUIDE.md) |
| Module specs, status, **locks** | [`docs/modules/README.md`](docs/modules/README.md) |
| Cross-module decisions D1… | [`docs/DECISIONS.md`](docs/DECISIONS.md) |
| Field names, labels, choices | [`js/schema.js`](js/schema.js) → generated [`SERVICENOW_MAPPING.md`](SERVICENOW_MAPPING.md) |
| Build-note IDs | [`js/notes.js`](js/notes.js) → generated [`docs/BUILD_NOTES.md`](docs/BUILD_NOTES.md) |
| Git commit codes | [`docs/GIT_WORKFLOW.md`](docs/GIT_WORKFLOW.md) |
| ServiceNow and AR design checks | [`docs/BEST_PRACTICES.md`](docs/BEST_PRACTICES.md) |
| Enhancement tickets | [`docs/ENHANCEMENT_SOP.md`](docs/ENHANCEMENT_SOP.md) |
| Mock company (public repo: sanitise real names) | [`docs/MOCK_COMPANY.md`](docs/MOCK_COMPANY.md) |
| Diagrams | [`docs/diagrams/README.md`](docs/diagrams/README.md), viewer `diagram.html` |
| What’s next | [`ROADMAP.md`](ROADMAP.md) |

If two sources disagree, the **code** (`js/schema.js`, `js/notes.js`, the views) is what the demo shows. Flag the drift; do not silently “tidy” generated docs.

Living docs point at this file. Historical changelog rows may still mention `CLAUDE.md` as the brief at the time.

## How changes are made

1. **Read.** This file, the module index (locks) in [`docs/modules/README.md`](docs/modules/README.md), and any recorded decision the change would touch. If a lock or decision would be overridden, stop and ask. Consult [`docs/BEST_PRACTICES.md`](docs/BEST_PRACTICES.md) when designing or reviewing a change.
2. **Stay in scope.** Do only what was asked (*Working rules*). Ask before a label or logic change the owner did not request.
3. **Build.** Keep the prototype a static in-browser demo (*Purpose*). Workspace screens stay faithful to ServiceNow Workspace UI; user-facing text, including **Why** hover notes, stays in plain business language (*Working rules*).
4. **Verify.** `node tools/check.mjs --ci` must pass. Serve with `python3 -m http.server` and exercise the affected flows in a headless browser (*Checking a UI change*). UI changes need screenshots.
5. **Open a PR.** Work on a branch. Never push to `main` (*Git*). Do not merge or publish unless the owner asks.
6. **Report.** The PR says what changed, how it was verified, any demo-only or not-Workspace-faithful items, and open questions for the owner.

## What the app does today

Two personas, switched in the demo bar. Default persona is **AR team · Workspace**.

| Persona | Role | UI | Does |
|---|---|---|---|
| Company project team | `x_ar.project_team` | Portal (`#/portal/…`) | Submits AR forms, follows **My requests**, replies on the ticket page |
| Accounts receivable team | `x_ar.ar_team` | Workspace (`#/ws/…`) | Works cases, maintains master data, issues invoices, uploads bank CSVs, matches deposits **manually** |

Demo bar (not part of the ServiceNow product): persona switch, **Show IDs**, **Why**, **Diagram**, **Reset demo**. Demo state is saved in versioned `localStorage` (`js/persist.js`). **Reset demo** restores the sample data. **Why** shows hover/focus text in plain business language so end users can confirm or challenge the requirement. Decision IDs, build-note IDs and ServiceNow build terms appear in that hover only when **Show IDs** is also on.

### Portal screens

- Home, AR forms catalogue, form, confirmation, My requests, ticket page.
- Catalogue lists 16 forms **AR-i … AR-xvi**. Built portal forms: **AR-i** New AR request, **AR-ii** Refund request, **AR-iii / AR-iv / AR-v** one Collections form (type chosen first, D30), **AR-ix** GIRO authorisation, **AR-x** Refund (payment / journal), **AR-xiii** Imprest account recoup, **AR-xiv** Imprest account reconcile.
- **AR-xi** and **AR-xvi** have no portal form (D35): AR creates them in the workspace; the catalogue tile is greyed out. The requester still sees them in My requests.
- **AR-vi, AR-vii, AR-viii, AR-xii, AR-xv** are catalogue placeholders (“To be defined” / “Form not yet specified”).

### Workspace screens

- Landing page: KPI cards, receivables aging, new requests, overdue invoices.
- Lists: one list per built AR form, AR2 / AR10 tasks, collection items, invoices (drafts / unpaid / overdue), statement uploads, bank lines, Coding review, bank accounts, payment modes, customers, contracts, cost centres, account codes, recon accounts, GIRO.
- Record pages: Horizon-style header, ribbon, tabs, related lists, activity.
- **BSU** page (`#/ws/bsu`): upload yesterday’s CSV per bank account. Each upload is an RITM (D32).
- Matching happens on the deposit, invoice, or Collections case record (Suggested matches, Allocations › New). The old Cash application page is retired; `#/ws/cash` opens Bank lines.

### Core flow (billing)

1. Project team submits **AR-i** (customer search / new customer, contract or No contract, bill-to, invoice details, optional billing line items; GST added, none or included, D40).
2. Case `x_ar_request` (`ARQ…`) lands in the workspace as New.
3. AR sets up customer / contract / documents **by hand**, then fills **Link Customer Reference** and **Link Contract Reference** (D31). Forms never write master data themselves (D22).
4. AR assigns the case, sets **State**, and uses **Generate invoice** (one draft per click). Issue requires an **Approval date**.
5. Recurring: AR creates a **billing schedule** on the contract for later periods. A mock daily job drafts the next period 5 working days ahead.
6. Each morning AR uploads the bank CSV (**BSU**). Credits become **BSU deposits** (`x_ar_bank_statement`). Debits are skipped.
7. AR matches a deposit to issued invoice **lines** or Collections **collection items** (D39). On **New allocation** AR reviews and confirms the **GL coding** for the matched amount; Save writes **GL tags** Confirmed (D38, amended 2026-12-30). The Coding tab stays for review, later edits and the unmatched remainder.

**No auto-matching, ever (D5).** Suggested matches only rank candidates.

## Domain concepts (as in the code)

There is **no payments table**. Money received is only ever a **BSU deposit** (D7). In UI and docs say “BSU deposit”, never “payment”. Invoice **payment status** (Unpaid / Part paid / Paid) is a calculated roll-up of allocations; that label is intentional.

Money is **integer cents** in memory. Parse with `cents()`, display with `fmt()`. Currency is SGD. GST is given in three ways at 7, 8 or 9% (D40): `gstCalc()` in `js/schema.js`, default rate `GST_RATE` (9).

Billing hierarchy (D15): **customer › contract › billing lines › invoices**. A customer may have several **No contract** records (`contract_type = shell`). Bill-to lives on the contract (D16). Customer **name is not stored** on `x_ar_customer`; it is read from `core_company.name` (D26) via `withCompany()` in `js/ledger.js`.

`js/schema.js` `TABLES` is the field source of truth. In-memory collections live on `S` in `js/state.js`. Keys below are the `S` / `TABLES` keys.

| Key | ServiceNow table | What it is |
|---|---|---|
| `companies` | `core_company` (platform) | Company name only. App does not create companies. |
| `customers` | `x_ar_customer` | Customer master: company ref, UEN, address, aliases seen on statements, active flag |
| `contracts` | `x_ar_contract` | Contract ID `CTR…`, category Contract / No contract, type Recurring / Ad-hoc, bill-to, GIRO status, billing terms |
| `contacts` | `x_ar_billing_contact` | Department bill-to contacts used to prefill |
| `documents` | `x_ar_customer_document` | Documents filed once per customer (D10) |
| `requests` | `x_ar_request` (extends task) | AR cases `ARQ…`. `ar_form` is the form code; Collections cases use `COL` + `collection_type` |
| `lines` | `x_ar_request_line` | AR-i billing line items (print-only; CCI decision 23). `x_ar_request_item` is retired |
| `invoices` | `x_ar_invoice` | System of record (D2). State: draft / issued / cancelled. Number `INV-#####` |
| `invLines` | `x_ar_invoice_line` | Lines printed on the invoice; allocation target (“vase”) |
| `schedules` | `x_ar_billing_schedule` | Recurring billing from the 2nd invoice onwards |
| `bankAccounts` | `x_ar_bank_account` | Mock banks MB / OB / US with distinct CSV layouts in `BANKS` |
| `paymentModes` | `x_ar_payment_mode` | Transaction code → Deposit ID prefix/suffix |
| `uploads` | `sc_req_item` | One BSU upload RITM per account per statement day |
| `deposits` | `x_ar_bank_statement` | One credit line. Deposit ID is **not unique** |
| `allocations` | `x_ar_allocation` | Applied rows match a bank line to an invoice line or collection item. Remove sets state Removed and keeps the record |
| `colItems` | `x_ar_collection_item` | Collections rows as matchable items. AR-v Cash Bail is still matched at case level |
| `glTags` | `x_ar_gl_tag` | Bank-line GL coding created when a match is saved |
| `refundReasons` / `refundTasks` | `x_ar_refund_reason` / `x_ar_refund_task` | AR-ii summary rows vs AR2 tasks from the Excel |
| `ar10Payees` / `ar10Tasks` | `x_ar_ar10_payee` / `x_ar_ar10_task` | AR-x |
| `colTx`, `colAlloc`, `ar5Lines` | portal multi-row sets | Collections form rows; stored as collection items after submit |
| `costCentres`, `accountCodes` | master data | Coding on billing lines, invoice lines, GL tags |
| `reconAccounts` | `x_ar_recon_account` | Deposit / imprest / bank recon accounts (D37) |

Case states (AR-00): `new`, `work_in_progress`, `awaiting_requestor_info`, `closed_complete`, `closed_incomplete`, `cancelled`. Workspace-created AR-xi / AR-xvi also use `assigned`. Substates `awaiting_input` / `awaiting_comment` apply only while awaiting requestor information.

Allocations pour a bank line (“water”) into one invoice line or collection item (“vase”). Never allocate more than the unmatched deposit amount or the line/item amount due. Only **issued** invoices can receive allocations.

Sample data is fictional (Singapore, Corpex Group). Dates in `js/sample-data.js` are authored as of `2026-10-24` and shifted to today. AR-i / AR-ix demo cases load from `data/AR_form.csv` (9 data rows). Other form cases are built in `js/cases.js`.

Departments: 11 operational departments in `DEPARTMENTS`; bank accounts may also be Finance.

## Architecture and directory map

Static site. ES modules. No bundler, no `package.json`, no lockfile, no environment variables, no server API.

```
index.html                 #app shell; loads js/main.js as a module
diagram.html               Excalidraw viewer for docs/diagrams/*.excalidraw
css/styles.css             tokens (light/dark), workspace, portal, invoice preview, ID overlay
js/main.js                 delegated events + boot (restore or loadSample → router → render)
js/ws-nav.js               workspace tabs, Save, UI actions, search
js/portal-form.js          portal form coerce, dependent fields, Excel read
js/bsu-actions.js          BSU parse / sample / save actions
js/persist.js              versioned localStorage snapshot of the demo
js/why.js                  Why hover texts, sourced from decisions and build notes
js/state.js                S: tables + UI state
js/schema.js               TABLES, roles, record producers, BANKS, choices (no DOM)
js/notes.js                build-note ID registry
js/records.js              case/invoice lifecycle, validation, numbering, daily jobs
js/ledger.js               invoice/line amount due, lookups, customer name getter
js/allocations.js          in-memory x_ar_allocation rows
js/matching.js             manual allocate / remove; candidate ranking
js/gltags.js               invoice lines, GL tags, coding state
js/bsu.js                  CSV parse by bank template, Deposit IDs, sample CSV
js/io.js                   CSV parse + matches export
js/excel.js                AR-ii / AR-x Excel via vendored SheetJS
js/sample-data.js          master data, invoices, BSU sample; then loadCases()
js/cases.js                CSV cases + demo cases for other forms and jobs
js/router.js               hash URLs
js/util.js                 cents, fmt, esc, dates
js/views/app.js            demo bar + persona render()
js/views/workspace.js      workspace shell and landing page
js/views/ws-lists.js       list menu, filters, columns, list page
js/views/ws-record.js      record pages, matching tabs, coding, activity
js/views/portal.js         portal pages and forms
js/views/bsu.js            BSU upload page
js/views/common.js         sn(), fieldHtml(), chips, related lists
data/AR_form.csv           demo AR-i / AR-ix cases
vendor/xlsx-0.18.5/        SheetJS CE 0.18.5, loaded on first Excel use
tools/check.mjs            syntax, IDs, generated docs, modules, links, smoke tests
tools/smoke.mjs            integer cents, BSU CSV parse, allocation caps
tools/mapping.mjs          writes SERVICENOW_MAPPING.md
tools/notes.mjs            writes docs/BUILD_NOTES.md
tools/diagrams/            canvas generators (Python + convert.cjs)
docs/modules/<CODE>/       spec, decisions, open questions, changelog
.github/workflows/check.yml   CI: node tools/check.mjs --ci  (Node 20)
.github/workflows/pages.yml   deploy on push to main — do not trigger by pushing main from a docs/feature branch
```

Runtime shape: mutate `S`, call `render()`. `render()` replaces `#app` and restores focus by element id. Events are delegated on `document` through `data-*` attributes. Do not attach listeners to rendered nodes.

There is no REST/GraphQL API. The only network calls at runtime are same-origin fetches of `data/AR_form.csv` and (on first Excel use) `vendor/xlsx-0.18.5/xlsx.full.min.js`, plus Google Fonts from the HTML.

## Install, run, check

Verified 2026-12-29 on this repo:

- Node `v24.24.0` locally; CI uses Node 20. Either works for the check script.
- Python 3 is enough to serve. No `npm install`.

```bash
# from the repo root
python3 -m http.server 8000
# open http://localhost:8000
# workspace: http://localhost:8000/#/ws
# portal catalogue: http://localhost:8000/#/portal/forms
# AR-i form: http://localhost:8000/#/portal/form/AR-i
# BSU: http://localhost:8000/#/ws/bsu
# diagram: http://localhost:8000/diagram.html
```

ES modules and `fetch("data/AR_form.csv")` do **not** work from a `file://` URL. `#app` stays empty.

```bash
node tools/check.mjs         # local: regenerates mapping + build notes if needed (warns)
node tools/check.mjs --ci    # CI: fails if generated docs were stale
node tools/mapping.mjs       # regenerate SERVICENOW_MAPPING.md only
node tools/notes.mjs         # regenerate docs/BUILD_NOTES.md only
node tools/smoke.mjs         # money-logic smoke tests (also run by check.mjs)
```

`node tools/check.mjs` checks JS syntax, registered `sn("ID")` values, generated docs, module folders, relative Markdown links, and the smoke tests.

There is **no** build step, **no** heavy test framework, **no** linter, and **no** formatter config. Manual UI check after a behaviour change: the click-through list formerly in `CLAUDE.md` is summarised under Checking below.

Optional diagram rebuild (not needed to run the demo): see [`docs/diagrams/README.md`](docs/diagrams/README.md). That path uses Python plus a temporary `@excalidraw/excalidraw` install; it is not part of the app.

## Working rules (owner)

These rules came from the project brief. Follow them unless the owner changes them.

**Source of truth:** this repo.

**Ask first.** Before building a feature, ask the owner a few focused questions about decisions that change the build. Do not build on guesses.

**Labels and logic: confirm first.** Do not change a label (field, section, column, button, choice, status, tooltip, help, hint, error) or any logic (validation, mandatory rules, defaults, calculations, show/hide, state changes, what a screen shows) unless the owner asked for that exact change or confirmed it. Use the owner’s wording exactly.

**Locks.** The Lock column in [`docs/modules/README.md`](docs/modules/README.md) is the switch. Only the owner edits it. If a change touches a Locked part, do not build it; say it is locked. A part is touched if its screen, behaviour, or docs would change, including through shared code, AR-00, `js/schema.js`, or `js/notes.js`. Current lock (as of the module index): **AR-ix portal form is Locked**. AR-i portal form is Open as of 2026-12-20.

**Standing decisions** (full list in `docs/DECISIONS.md`; do not revisit unless the owner asks):

- Custom tables in the scoped app; no CSM / `ast_contract`. Customer name from `core_company` (D1, D26).
- App is the system of record for invoices (D2).
- Project team uses the portal only; AR team uses the workspace only (D3).
- No auto-matching (D5). Money received is only a BSU deposit (D7).
- Billing is contract level (D15); bill-to on the contract (D16).
- Forms and master-data updates stay separate (D22); AR links cases by hand (D31).

If a request conflicts with a recorded decision, point out the conflict and ask. Never override a decision silently.

**Modules, one at a time.** Index: `docs/modules/README.md`. For a new module or change: ask → update the module folder (copy `docs/modules/_TEMPLATE/`) → build with schema + build notes → regenerate mapping → `node tools/check.mjs` → commit with the module code prefix.

**Change requests by ID.** Owner writes `<ID> - <change>`. Look the ID up in `js/notes.js` or `docs/BUILD_NOTES.md`. Field IDs are `<TABLE CODE>.<column>`. New outlined elements need a **new** registered ID in `js/notes.js` and `sn("ID")` in the view. Never renumber or reuse an ID.

**Quality bar.** Every screen element maps to a ServiceNow artefact and a build-note ID. Specs should be buildable without the prototype. Open questions have an owner. When docs contradict, fix `js/schema.js`, `js/notes.js`, or the spec — never the generated sections of `SERVICENOW_MAPPING.md` or `docs/BUILD_NOTES.md`.

**Style.** Plain English. Sample or anonymised data only. Singapore context: SGD, UEN, local bank CSV shapes. Mock company: `docs/MOCK_COMPANY.md`.

**Scope.** Do only what was asked. If you notice something broken, list it; do not fix it unless asked.

**User-facing text.** Labels, help, errors and **Why** hover notes are plain business language. ServiceNow jargon, table names and decision or build-note IDs appear only with **Show IDs** on. Why text comes from recorded decisions and build notes (`js/why.js`); never invent a rationale. If the rationale is missing, ask the owner.

**Workspace fidelity.** Workspace screens must stay faithful to what ServiceNow Workspace UI can deliver. Flag a pattern that would not carry over; do not add it. Demo-only chrome is listed under Gotchas.

**Visuals (D33).** Flows and data models as Excalidraw. Shared canvas: `docs/diagrams/end-to-end.excalidraw`. If a change alters the core flow or table links, update the canvas in the same change. Drawing rules: `docs/diagrams/README.md`.

**Reader agents** still only read and raise GitHub issues (`docs/AGENT_GUIDE.md`). Coding agents that were asked to change the repo may edit files, subject to the rules above.

## Coding conventions

- **Money is integer cents.** `cents()` / `fmt()`.
- **State lives in `S`.** Mutate, then `render()`. Give inputs stable ids so focus restore works. On `input`, update state without re-rendering; re-render on `change` when dependent fields must refresh.
- **Escape** data with `esc()` in HTML templates.
- **Events are delegated** on `document` via `data-*` (`data-open`, `data-ui`, `data-list`, `data-rail`, `data-pnav`, `data-ticket`, …).
- **ID tags:** `sn("<ID>")` with an ID registered in `js/notes.js`. Fields get `<CODE>.<column>` through `fieldHtml`. `sn()` warns in the console for unknown IDs.
- **Workspace vs portal:** AR features in the workspace only; project-team features in the portal only.
- **Workspace layout (D17, UIX):** record pages are header › ribbon › tabs + side bar. UI actions return `{html, ovf}`. Workspace tokens are scoped to `body[data-persona="ar"]`.
- Styling uses tokens in `css/styles.css`. Colours must work in light and dark. Layout must work at 400px width with no horizontal page scroll.
- **Bank name and bank account are always separate list columns.**
- After changing `js/schema.js` or `js/notes.js`, run `node tools/check.mjs` and commit the regenerated docs.
- Keep `js/schema.js` free of DOM access. Keep matching / ledger / GL helpers free of DOM where they already are.

## Git

Commit codes, message shape and the local check are in [`docs/GIT_WORKFLOW.md`](docs/GIT_WORKFLOW.md): module code prefixes (`AR-i:`, `CCI:`, `BSU:`, `DOCS:`, `TOOLS:`, …), docs in the same commit as the code, never force-push `main`. That file still describes a direct push to `main`; this section is the current rule.

Never push to `main` directly: every push to `main` deploys GitHub Pages. Work on a branch and open a pull request. Do not merge unless the owner asks. If you stack PRs, say so in the PR and note the merge order.

Commit subjects: `<CODE>: <what changed>`, imperative, at most 72 characters.

## Checking a UI change

Before a PR, `node tools/check.mjs --ci` must pass. Serve with `python3 -m http.server` and exercise the affected flows in a headless browser. Click through the flow, including 400px width, dark mode, and the browser console (`sn()` warnings count). UI changes need screenshots.

Useful demo records: `ARQ0001001` (AR-i, Link required before Generate invoice), `ARQ0001009` (recurring AR-i with schedule / daily-job draft), BSU sample CSV on the upload page, Coding review list.

## Gotchas

- **`file://` does not run the app.** Always use a static HTTP server.
- **Reload keeps demo state** in versioned `localStorage`. A schema or sample-data change bumps `PERSIST_VERSION` so a stale snapshot is ignored. **Reset demo** clears the snapshot.
- **`S.allocations` is the live allocation store**, mirroring `x_ar_allocation`. Remove sets state Removed and keeps the record.
- **Deposit IDs repeat.** Record URLs for deposits use the internal id (`js/router.js`).
- **Suggested matches** are marked Future in the UI (BSU decision 29) but still usable in the demo. Matching remains manual.
- **Allocations live in cents.** Mixing display dollars into `S` will corrupt totals.
- **Customer `.name` is a getter.** Do not assign `customer.name`; set `companyId` and the `companies` row.
- **CSV case load swallows fetch failure** (`js/cases.js`): a missing CSV yields zero CSV cases rather than a hard error.
- **Show IDs** is the demo-bar label. Build-note IDs themselves stay stable (`docs/BUILD_NOTES.md`).
- **Why** hover text is for business sign-off. Default text is plain language; IDs and ServiceNow terms appear only with **Show IDs** (*Working rules*).
- **Workspace fidelity.** Do not add UI patterns that ServiceNow Workspace UI could not reasonably deliver; flag them instead (*Working rules*). Demo-only chrome (demo bar, Show IDs, Why, Diagram, Reset demo, sample CSV, localStorage) is allowed if it stays off the product screens. Existing items to watch: Suggested matches tabs marked Future but still usable; invoice preview is browser print, not a generated PDF; daily invoice check and recon jobs are mock; Deposit ID *Match total* uses a confirm dialog.
- **Invoice preview** is HTML + browser print, not a generated PDF attachment.
- **Daily invoice check, recon auto-create, and recon reminders** run as mock jobs while sample data loads (`js/cases.js`), not as a real scheduler.
- **Google Fonts** are loaded from the network in `index.html`. Offline demos still run; type may fall back.
- **Vendored SheetJS** is for the demo only. `.gitignore` ignores `*.xlsx`, so do not commit filled workbooks.
- **Public repo and public demo.** No real customer data, credentials, or tokens.
- Historical changelog rows may still mention dropped files such as `docs/DEV_TASKS.md`. Those files are gone; the rows are kept as history.

## Out of scope unless the owner asks

- Real ServiceNow instance, Glide APIs, SSO, ACLs enforcement, email, PDF generation utilities.
- Multi-user concurrency, a real backend, audit beyond the in-memory Record history mock.
- Auto-matching, a payments table, credit notes, dunning, write-offs, ERP posting.
- Defining the remaining catalogue forms (AR-vi … AR-viii, AR-xii, AR-xv).
- Publishing or deploying the app.
