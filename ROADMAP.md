# Roadmap

Ideas for App 2 (Receivables Desk prototype for the ServiceNow build). Add new ideas under **Inbox**,
starting with the module code; move them to **Next** once agreed, and to **Done** with the date when
shipped. Requirement questions still open for the client live in each module's
`docs/modules/<CODE>/OPEN_QUESTIONS.md`.

## Inbox

<!-- Add ideas here, one line each. Detail can follow as indented notes. -->
- **UIX** Clean the other workspace areas (lists, landing page, customer and contract records, side panels) against the latest AR-i / AR-ix forms (owner, later).
- **AR-00** Automation after AR form submission (owner to describe).
- **AR-ii … AR-xvi**: names and content (owner to describe, one at a time; one module each).
- **AR-i / CCI** AR request → invoice field mapping (incl. finance coding: cost center, account code, billing type) (owner, later).

## Next

- **CCI** Invoice forecast on the billing schedule: proration for part months, first / last period amounts (open question 11; the billing cycle day is settled, decision 9).
- **CCI** One recurring billing schedule per contract? ([issue #7](https://github.com/veranzy/ServiceNowARdemo/issues/7), open question 16).
- **CCI** Daily invoice check: skip Singapore public holidays as well as weekends? (open question 12).
- **CCI** Invoice PDF on Issue invoice; template and delivery (open questions 7, 13).
- **CCI** Demo: ARQ0001009's 1st invoice shows *Overdue* (no BSU deposit matched); match a sample deposit if the owner wants it shown as paid.
- **CCI** Billing hierarchy: usage and purpose ([issue #6](https://github.com/veranzy/ServiceNowARdemo/issues/6)).
- **UIX** Landing page cards still use old wording (*Recurring invoices to raise*, combined AR request lists): part of the workspace clean-up in the Inbox.
- **AR-ix** Reconcile D21 / D22 wording with manual GIRO updates; automation of the contract update (next major release, [issue #4](https://github.com/veranzy/ServiceNowARdemo/issues/4)).

## Release 2 (recorded, not built)

- **AR-xiii**: read the recoup template to help with the payment voucher; link AR-ii (AR2) to AR-xiii (AR-xiii decision 14)

## Done

- 2027-01-02 **BSU**: every allocation and GL code can be amended on the same record, with a reason and the audit history (D43); unallocated coding moved into GL tags.
- 2027-01-02 **BSU / CCI / AR-iii**: the officer picks between two GST codes in a dropdown; the AR form's code is a suggestion that can be changed (D41). GST of a collection gets its own GL row.
- 2027-01-02 **BSU**: money coded without an allocation counts as matched (D42).
- 2026-12-30 **BSU**: GL coding selected and confirmed on New allocation (D38 amended, BSU decision 40); Save writes tags Confirmed; Coding tab kept for review and later edits.
- 2026-12-29 **UIX / BSU**: demo persistence with Reset demo; Why hover context from the decision log; allocations as `S.allocations`; smoke tests; workspace and main.js split into modules.
- 2026-12-27 **BSU / CCI / AR-iii**: bank lines allocated to invoice lines and collection items (D39); invoice line amount due, header status from lines; collection items table (case of its own).
- 2027-01-01 **AR-i / AR-ii / AR-iii / AR-x / CCI**: GST in three ways (added, none, included) at 7, 8 or 9% on every form with an amount; normal rounding (D40). Invoices without billing lines now carry GST.
- 2026-12-20 **BSU / CCI / AR-i / AR-iii**: GL tagging at bank line level (D38): GL tags on match with net + GST split per invoice line, Coding tab, Coding review list, invoice lines with GST coding, master data codes on billing line items, AR3 / AR5 / Cash Bail codes.
- 2026-12-21 **AR-xiii / AR-xiv**: split into two forms (D36); recoupment period, Expedited with supervisor approval; reconcile PDFs by department
- 2026-12-21 **AR-xi, AR-xvi**: Recon accounts master list, auto-created cases routed to the processing officer or by AWA, Assigned state with a 5-day reminder, recon period on AR-xi (D37)
- 2026-12-21 **AR-xvi**: bank reconciliation, created by AR in the workspace (D35): All AR-xvi with New, bank account, recon date, four uploads, Internal review
- 2026-12-21 **AR-xi**: deposit / imprest account reconciliation, created by AR in the workspace (D35): All AR-xi with New, requester picked by AR, attachments by account type, Internal review; requester follows it in My requests
- 2026-12-20 **AR-xiii**: Imprest account portal form for AR-xiii (Recoup) and AR-xiv (Reconcile), one tile (D34); All Imprest account list and form view
- 2026-12-20 **DOCS**: end-to-end canvas restyled clean corporate; style guide `docs/diagrams/README.md`, also used for chat diagrams (D33 amended).
- 2026-12-20 **DOCS**: end-to-end Excalidraw canvas (core flow + data model), viewer `diagram.html` with shareable links per part, **Diagram** link in the demo bar (D33).
- 2026-11-18 **UIX**: list menu has no Recurring billing group and the landing page no *Billing periods due* card; schedules live under contracts, AR monitors invoice lists (decision 17). Common case page for every form (decision 16).
- 2026-11-18 **CCI**: master data block (active flag), invoice block with preview and print, cost centre / account code master data; #10 customer, contract and invoice views (New invoice from the contract, contract billing lines, schedule periods tab, aging); customer and contract fields follow AR-i (decisions 11–18).
- 2026-11-18 **BSU**: each upload is an RITM (D32) on a list page; bank account master (bank name, account number, account name); payment modes per account set the Deposit ID (Prefix-DDMMYY-Suffix), with account code and cost centre; deposits matched to invoices or Collections cases (decisions 12–20).
- 2026-11-17 **AR-iii**: one Collections form for AR-iii, AR-iv, AR-v (D28–D30); phase 1 portal form from #9 (decisions 8–18).
- 2026-11-17 **AR-ix**: enhancement set #8 (decisions 17–25), portal form locked again.
- 2026-11-17 **AR-i / AR-00**: Link section (Link Customer Reference, Link Contract Reference) replaces Link to customer (D31).
- 2026-11-17 **DOCS**: enhancement SOP, reader agents, issue templates, drift check, mock company (Corpex Group, AR Team).
- 2026-11-16 **UIX**: AR request lists show All AR-i / All AR-ix (open and closed) instead of Open.
- 2026-11-16 **CCI**: 1st invoice reviewed manually (suggested invoice date, manual approval date); approval date required to issue any invoice; schedules follow the contract billing cycle day (decision 9).
- 2026-11-16 **CCI**: Closed complete generates the AR-i's 1st invoice; Approval date on invoices; AR creates the schedule on the contract for the 2nd invoice onwards; Billing schedule tab on recurring AR-i cases (decision 8).
- 2026-11-16 **CCI**: daily invoice check shown as mock data only (no demo button).
- 2026-11-16 **CCI**: demo case ARQ0001009 (existing customer, recurring contract, schedule set up) for the daily invoice check.
- 2026-11-16 **CCI**: customer and contract pages show all tabs; billing hierarchy removed (issue #6); Contract category (Contract / No contract) and system Contract ID; schedules under contracts; daily invoice check creates drafts 5 working days ahead, linked to the AR-i case (D12, D15 amended).
- 2026-11-16 **AR-00**: new case states (New … Cancelled) set by a State dropdown, Substate for Awaiting requestor information, Assignment group; case actions Assign to me and Save (AR-i keeps Link to customer) (decision 4).
- 2026-11-13 **UIX**: list menu AR requests has one open list per form (Open AR-i, Open AR-ix), each with its own column set (decision 15).
- 2026-11-12 **UIX**: every page has its own URL (`#/ws/…`, `#/portal/…`); Back / Forward, refresh and shared links work (decision 14).
- 2026-11-12 **UIX**: demo cases read from `data/AR_form.csv` (8 rows, every AR-i / AR-ix path) on one reusable case page; list menu *AR requests* shows only *Open requests* (decision 13).
- 2026-11-12 **UIX**: case page Details rebuilt as a form view per AR form (AR-i, AR-ix), portal sections and order, every field shown; all sample cases removed (decision 12). AR-ix portal form locked; AR-ix questions 1, 7, 8 deferred.
- 2026-11-12 **AR-ix**: sections 5. Attachments and 6. Others (Form number for every choice), modelled on AR-i (decision 16).
- 2026-11-12 **AR-ix**: GIRO details revamp: Type set by the contract (Remove only when GIRO is active; nothing more for Remove), new Add GIRO fields (Remarks, Tenancy agreement, Contract reference number, second Remarks, Form number) (decisions 14–15).
- 2026-11-12 **AR-ix**: form sections Select Customer / Select Contract (existing, new or no contract); Amount free text; AR-ix is a request: Complete replaces Activate / Remove GIRO and AR updates GIRO on the contract by hand (decisions 11–13, issue #4 for the next major release).
- 2026-11-12 **TOOLS**: ServiceNow notes developer view removed (Show IDs stays); demo bar pinned to the top.
- 2026-11-12 **DOCS / TOOLS**: module map D27 (AR-00, AR-i, AR-ix, CCI, BSU, UIX), one folder per module;
  git rules in `docs/GIT_WORKFLOW.md`; `tools/check.mjs` and the Check workflow; `.gitignore`.
- 2026-11-12 **ARF**: contract location removed everywhere (ARF 35); bulk upload hint removed; open questions 20–24
  answered (ARF 36; LPI parked as issue #3).
- 2026-11-12 **ARF**: AR-i Invoice details revamp: billing lines replaced by invoice description, attention to, amount per
  period, preferred invoice date and optional billing line items (GST 9% calculated, LPI %); recurring follows the
  contract type; Others section for finance coding (ARF 31–34, D13 amended, D25).
- 2026-11-12 **ARF**: AR-i contract details revamp: existing contract read-only; new contract fields (contract type first,
  billing cycle, payment terms, proration, type of billing); proration and type of billing moved to the contract;
  GIRO is a subsection of Contract (existing DDA, greyed for new / no contract) (ARF 27–30, D24).
- 2026-11-12 **ARF**: AR-i Customer section revamp (read-only customer details for a found customer, replicated to the
  customer master, D23); finance coding moved into Invoice details; Billing type renamed Agency type.
- 2026-11-12 **ARF**: AR-i change request: GIRO section (read-only from AR-ix), department Sub-BU, finance coding logic
  (Type of billing for all, V@G for SB / PV, free-text Sub-BU, agent name, GA tooltip), bulk upload for C/D/E, recurring
  remarks and prorating, invoice breakdown (D22).
- 2026-11-11 **GIR**: GIRO table removed; contract › AR-ix design with GIRO status + active case, one active GIRO per
  contract (D21); GIRO history tab on the contract; demo contract TR-TA-2025-14.
- 2026-11-10 **GIR / AR-ix**: GIRO authorisation form (contract first, applicant prefilled from the bill-to, rental /
  carpark / others, add or remove); workspace Link contract, Activate GIRO, Remove GIRO; GIRO authorisation table
  per contract. **ARF**: General information section (requester, SSO email, department, CC list) on every AR form (D19, D20).
- 2026-11-03 **UIX**: workspace aligned to the Horizon Design System: list page template (list menu + list), Record
  page template (action bar with overflow, ribbon, record tabs, contextual side bar with Customer setup / Activity /
  Attachments), Cabin + Lato, Horizon radius and spacing (D17).
- 2026-11-02 **ARF / PT-05 contract level**: contract chosen before billing lines (existing / new / no contract
  required); no-contract shell per customer + department; bill-to held on the contract; billing lines carry the
  contract; customer billing hierarchy and contract related lists (D15, D16).
- 2026-11-02 **ARF / PT-05**: AR-i reworked: no request type; customer search with *Add as new customer*;
  billing lines (one-off, or recurring over a from–to date range, Monthly default), mixed in one request.
  Workspace bills per line; request becomes *Billed* when every line is invoiced or scheduled.
- 2026-11-02 **ARF / AR-i**: portal catalogue of 16 AR forms (AR-ii … AR-xvi placeholders); AR-i New AR request
  (1st / ad-hoc / recurring, new or existing customer, department bill-to, contract location, documents on-file
  check). Workspace: customer setup checklist + *Link to customer*, billing contacts per department (11
  departments), customer documents, billing schedules with *Raise invoice*.
- 2026-11-01 **BSU** bank statement upload: bank account master (department, account type), daily CSV
  upload per account with preview, Deposit IDs, Bank statements table, three mock bank layouts.
  **Auto-matching removed** app-wide (D5): deposits are matched manually. Module specs in `docs/modules/`.
- 2026-11-01 Rebuilt around two personas: **Project team portal** (AR form record producer, My requests,
  ticket conversation) and **AR team workspace** (landing page, list menu, tabbed record pages with UI
  actions and activity stream, cash application). AR requests are cases; invoices have draft/issued/
  cancelled states and are created from requests. Schema-driven forms, **Build notes** overlay and
  generated `SERVICENOW_MAPPING.md`.
- 2026-11-01 Split into modules, project brief in `CLAUDE.md`, sample dates move with today's date.
- 2026-11-01 Published on GitHub Pages; Claude matching removed.
- 2026-10-24 Customers → contracts → invoices module; invoice finder with allocation preview.
