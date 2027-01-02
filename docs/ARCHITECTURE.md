# Architecture: domain model and code layout

Moved from the project brief on 2026-11-17 to keep it short. **Builder** reference: read it before changing
code. Rules (labels and logic, locks, git) stay in [`AGENTS.md`](../AGENTS.md). Readers start at
[`docs/README.md`](README.md).

## Domain model (all custom tables, see `js/schema.js`)

allocation → invoice line or collection item (D39: bank line = water, line / item = vase; header and case roll up) · Collections case → collection items (`x_ar_collection_item`, AR-iii decision 27) · invoice → invoice lines (`x_ar_invoice_line`, CCI decision 26) · bank line → GL tags (`x_ar_gl_tag`, coding confirmed on New allocation, from invoice lines or Collections rows; D38 amended 2026-12-30)
customer → contracts (system Contract ID; Contract category Contract or No contract, `contract_type = shell`, several per customer, D15) → billing lines → invoices ← allocations ← deposits (Bank statements) ← BSU uploads ← bank accounts
AR request → billing lines (`x_ar_request_line`, code key `lines`: the AR-i PT-43 rows, print-only, with `contract`; CCI decision 23) · AR request → invoices (*Generate invoice*, one draft per click) · contract → billing schedule (recurring, interim) → invoices (daily job). `x_ar_request_item` retired.
contract → GIRO status + active AR-ix case (`giro_status`, `giro_case`; max one active GIRO per contract, D21) · contract → bill-to person (D16) · customer → billing contacts (department default for prefill, D11) · customer documents (given once, D10) · contract → billing schedules → invoices (per period, drafts from the daily invoice check)

**Departments:** 11 operational departments in `DEPARTMENTS` (`js/schema.js`); bank accounts may also be Finance.

**Money received is only ever a BSU deposit (D7).** There is no payments table or "payment received"
concept: deposits come from BSU uploads, live in `x_ar_bank_statement` (code key `deposits`,
`S.deposits`, `TABLES.deposits`) and are matched to invoices or Collections cases (D29) on the deposit, invoice or case record (BSU decision 21). Say
"BSU deposit" in the UI and docs, never "payment".

- **`js/schema.js` is the single source** for tables, columns, types, choices, roles and the record
  producer. Forms, list columns, Show IDs and `SERVICENOW_MAPPING.md` all read it.
  After changing it run `node tools/mapping.mjs` to regenerate the mapping doc.
- Invoice `state`: draft / issued / cancelled. Payment status (Unpaid / Part paid / Paid / Overdue) is
  calculated from accepted allocations. Only **issued** invoices can receive allocations from BSU deposits.
- AR request `state` (AR-00 decision 4): new / work_in_progress / awaiting_requestor_info / closed_complete /
  closed_incomplete / cancelled, set by AR with a dropdown; `substate` (awaiting_input / awaiting_comment) only for
  awaiting_requestor_info; `assignment_group` (Accounts Receivable). Case actions: Assign to me, Save. Link section on Details (D31): `linkCustomer` / `linkContract` set `customerId` / `contractId` on save. There is
  no request type field; `amount` is the calculated request value (sum of line values). `activity` holds journal
  entries: `comment` (visible on portal), `work_note` (AR only), `system`.
- Allocations live in `S.allocations` (`x_ar_allocation`). Applied rows (`status: "accepted"`) are the live matches;
  Remove sets `status: "removed"` and keeps the record (BSU decision 37). An allocation has `invoiceId` or, for a
  Collections case, `requestId` (`allocKey()` in `js/ledger.js`). `matchOf()` in `js/allocations.js` rebuilds the
  per-deposit view. Only manual matching creates them (*Match* on a Suggested tab, or *New* allocation; BSU decision 21).
- Recon accounts (D37) are the deposit and imprest accounts reconciled on AR-xi / AR-xvi, tagged to an assignment group and optional processing officer; a mock monthly job creates the cases (`autoCreateRecon`) and a daily job reminds officers (`reconReminders`), both in `js/records.js`.
- Bank accounts have bank (MB/OB/US mock aliases), department and account type. Each bank's CSV
  layout is in `BANKS` in `js/schema.js`.

## Code layout

```
index.html              just #app; everything renders from JS
css/styles.css          tokens (light/dark), workspace, portal, matching tabs, Show IDs overlay
js/main.js              delegated event handling (click/change/input/submit) and boot
js/persist.js           versioned localStorage snapshot; Reset demo clears it
js/why.js               Why hover texts from the decision log and build notes
js/ws-nav.js            workspace tabs, Save, UI actions, search
js/portal-form.js       portal form coerce, dependent fields, Excel read
js/bsu-actions.js       BSU parse / sample / save actions
js/state.js             S: data tables + UI state (persona, workspace tabs, portal page, drafts)
js/schema.js            ServiceNow tables/fields/roles/record producer (no DOM)
js/records.js           lifecycle: createRequest, requestAction (assign), issueInvoice (needs approval date),
                        cancelInvoice, portalComment, saveRecord (state change; billing line GST / total),
                        validate, numbering, journal, assignContractIds;
                        AR-i: validateARi, docsOnFile, contactFor, setupStatus, caseRecurring, linesTotal, generateInvoice (CCI decision 23); retired firstInvoices, lineErrors, lineStatus, setupSchedule, lineInvoice;
                        lines: periodDates, lineValue, linesSummary, lineStatus (lineInvoice / setupSchedule retired);
                        schedules: schedulePeriods, periodsDue, nextBilling, cycleDay, nextCycleDate,
                        draftDate, runDailyInvoiceCheck (the daily job)
js/ledger.js            ledger reads: invoiceUse (applied/reserved), rollup, lookups
js/gltags.js            GL tagging at bank line level (D38, BSU decisions 38 and 40): invoice lines (makeInvoiceLines), planTags / codingRows on New allocation,
                        tagAllocation Confirmed on Save, net + GST split per line, Amend (D43), money with no allocation as tags, coding state, Confirm coding, Set coding; initCoding for the demo data
js/allocations.js       in-memory x_ar_allocation rows (`S.allocations`); matchOf() per-deposit view
js/matching.js          manual matching; vasesOf / allocate pour a bank line into invoice lines or collection items (D39); (BSU decision 21): allocate, act (remove), candidateList / depositCandidates ranking (signals)
js/bsu.js               BSU: parse bank CSV by template, Deposit IDs, saveUpload, sample CSV per bank
js/io.js                CSV parser, matches CSV export
js/sample-data.js       users, customers, contracts, invoices, BSU data (dates shift to today); no AR requests
js/cases.js             loads AR request cases from data/AR_form.csv (UIX decision 13) + demo setup (ARQ0001009, schedule history, mock daily job) + demo Collections, AR-ii, AR-x, Imprest account (AR-xiii, AR-xiv) and workspace-created AR-xi and AR-xvi cases (D35)
js/excel.js             AR-ii / AR-x Excel templates: read .xlsx (SheetJS in vendor/, loaded on first use), rows that become AR2 / AR10 tasks, sample rows, blank template download
diagram.html            end-to-end Excalidraw canvas viewer (D33): #core-flow, #data-model, #all, #<box id>; boxes link to demo screens
docs/diagrams/end-to-end.excalidraw  the canvas (core flow + data model), generated; how to draw: docs/diagrams/README.md
tools/diagrams/end_to_end.py   canvas source (layout + clean corporate style); tools/diagrams/convert.cjs makes the .excalidraw
data/AR_form.csv        demo AR-i / AR-ix cases, one row per case, headers = x_ar_request field names
js/views/app.js         render(): demo bar + active persona; toast; setStatus
js/router.js            page URLs (#/ws/…, #/portal/…): URL → screen on load and Back / Forward, screen → URL after render (UIX decision 14)
js/views/workspace.js   workspace shell and landing page
js/views/ws-lists.js    list menu, filters, columns, Horizon list page
js/views/ws-record.js   record pages, matching tabs, coding, activity, side panels
js/views/portal.js      portal home, AR forms catalogue (AR-i … AR-xvi), AR-i form, confirmation, My requests, ticket page
js/views/bsu.js         BSU page: statement-day checklist, upload + preview, recent uploads
js/views/common.js      sn() Show IDs attribute, fieldHtml (forms from schema), chips, related lists, icons
tools/mapping.mjs       generates SERVICENOW_MAPPING.md from the schema
js/notes.js             build-note ID registry (table codes, element notes, UI actions, related lists)
tools/notes.mjs         generates docs/BUILD_NOTES.md (every ID and what it maps to)
tools/check.mjs         pre-push check (syntax, IDs, generated docs, module folders, links, smoke tests); CI runs it
tools/smoke.mjs         Node smoke tests: integer cents, BSU CSV parse, allocation caps
docs/modules/<CODE>/    one folder per module (see "How we work"); docs/DECISIONS.md cross-module decisions
docs/GIT_WORKFLOW.md    git rules for every session
docs/ENHANCEMENT_SOP.md SOP for client enhancement tickets; docs/enhancements/ENH-<n>.md one triage file per ticket
```
