# BSU — Bank statement upload and cash application

**Status:** In prototype
**Persona(s):** AR team (workspace)
**Demo:** Workspace → left rail → **BSU** (upload icon). Lists: *Bank statements* group in the list menu (*Statement uploads* and *Bank lines*, decision 25).

Files in this folder: this spec, [DECISIONS.md](DECISIONS.md), [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md),
[CHANGELOG.md](CHANGELOG.md). Formerly two modules: BSU (upload) and CSH (cash application). Money in
is only ever a BSU deposit (D7); there is **no auto-matching, ever** (D5).

## Purpose

Every morning the AR team loads the previous day's bank statement for each company bank account so
that customer deposits are recorded in ServiceNow. Each deposit gets a **Deposit ID** and is stored in
the **Bank statements** table, where the AR team reviews it and matches it manually to invoices or to
**Collections** cases (money collected without an invoice, D28, D29). Each upload is an **RITM** (D32).

## User stories

- As an AR team member, I want to upload yesterday's CSV statement for a bank account, so that the
  day's customer deposits are recorded without retyping.
- As an AR team member, I want to preview which lines will be saved as deposits and which will be
  skipped, so that I know the file was read correctly before saving.
- As an AR team member, I want each deposit to carry a Deposit ID, so that I can refer to it when
  matching, querying the bank or talking to customers.
- As an AR team member, I want to see which department and account type a deposit belongs to, so that
  I route and match it correctly.
- As an AR team member, I want to match a deposit to a Collections case as easily as to an invoice, so that
  money collected without an invoice is accounted for too.

## Screens and flow

1. **BSU** (rail) opens the **Statement uploads** list: every upload RITM (decision 16). **New** opens the
   upload form: choose the bank account (shows bank, account no., department, type), statement date
   (defaults to yesterday), then choose the CSV file. For the demo, *Use sample file* generates a file
   in that bank's layout; *Download sample* gives the CSV to try a real file upload.
2. **Preview**: deposits with their new Deposit IDs, payment mode (or *No payment mode*, `BSU-08`), payer, reference and amount; withdrawals listed as
   skipped; rows with no valid date (footer, total, balance, wrapped text) listed as *Rows ignored* and never saved
   (`BSU-10`, decision 32); totals. The same file already uploaded (by fingerprint, any account) blocks Save (`BSU-09`);
   another upload for an account and day that already has one needs a mandatory *Reason for another upload* (decision 33).
3. **Save to bank statements**: submits the catalog item *Bank statement upload*, which creates the **RITM**
   (`RITM…`, one per bank account per day, decision 12) and one deposit record per credit, related to the RITM,
   then opens the new RITM. Upload completeness (which accounts are still missing a day) is decided later.
4. **Afterwards** (decision 25): AR lands on the **daily statement** just uploaded, its *BSU deposits* tab (all its
   bank lines) first. AR opens each line and matches it on its record tabs (decision 21).
5. **Removing a match** (decisions 35, 37): each allocation row has *Remove* (confirm first) on the bank line, invoice,
   Collections case and Deposit ID page; only that allocation goes (its state becomes Removed; the record is kept). *Remove match* on the bank line removes all its
   allocations after *Confirm: remove all matches*. Deposit ID rows are grouped by ID + bank account + payment mode
   (decision 34).

## ServiceNow mapping

| Item | Build |
|---|---|
| `x_ar_bank_account` | Bank account master (decision 17: *Bank name*, *Bank account number*, *Bank account name* describing the department's sub-account type, department, account type, currency, **collection types** AR-iii / AR-iv / AR-v received, decision 13). |
| RITM (`sc_req_item`) | Upload = catalog item *Bank statement upload* (D32): variables bank account, statement date, file name; uploaded by = opened by; deposit count and total, skipped withdrawals set by the flow. Number prefix `RITM`. CSV kept as the RITM's attachment. Flow: parse with the bank's template, insert deposits, close the RITM complete. |
| `x_ar_bank_statement` | **Bank statements** table: one row per deposit, `deposit_id` as display value, reference to the RITM (`bsu`) and bank account, value date, payer, reference, amount, match state. |
| Parsing | The RITM's flow calls Script Include `x_ar.BankStatementParser` with the bank's template (or one Data Source + Transform Map per bank). Templates in a small config table or system properties. |
| Payment modes | `x_ar_payment_mode` (decisions 18–19): bank account, payment mode (= the statement's transaction code), prefix, suffix, account code and cost centre (optional, purpose to confirm, decision 20), active. Related list on the bank account (`RL-BNK-PMD`), *New payment mode* (`UA-BNK-newmode`). |
| Deposit ID | Before-insert business rule (decision 18): find the bank account's active payment mode whose `name` equals the line's transaction code (case-insensitive, decision 19); `deposit_id` = prefix + `-` + value date as DDMMYY + `-` + suffix; set `payment_mode`. No match: `UNK-DDMMYY-XX`, `payment_mode` empty. Not unique. |
| Matching | No auto-match. Manual matching on the deposit, invoice or Collections case record (below, decision 21) creates `x_ar_allocation` records. |

See `SERVICENOW_MAPPING.md` (generated) for full column lists.

## Matching in the workspace (manual, decision 21)

> **Release scope (decision 29):** the *Suggested* tabs and *Match* / *Match total* below are a **future enhancement**. Release 1 matches with **Allocations › New allocation** only. The demo shows them with a *Future* badge and banner.

The AR team matches each BSU deposit to one or more **issued** invoices ([CCI](../CCI/README.md)) or open
**Collections cases** (AR-iii, AR-iv, AR-v; D28, D29, decision 11) by hand, on the **standard record pages**. There is
no Cash application page (retired 2026-11-18, decision 21) and no auto-matching (D5).

**Two entry points** (owner, decision 25). Structure: a **daily statement** (one bank account, one day; the upload's
RITM is only the ServiceNow job that loads the file) groups its **bank lines**, and the **sum of the bank lines equals
the daily statement's total**.

1. **Statement uploads** (List menu → *Bank statements*): **one row per Deposit ID** (decision 28): the bank lines
   of one account, one day and one payment mode (a daily statement can carry several Deposit IDs; Deposit ID is a field
   on the bank lines, not a table). Columns **Deposit ID** › Statement date › Upload (RITM) › **Bank name** › **Bank
   account** › Department › **Lines matched** (xx/yy) › **Unmatched amount** › **Total** (sum of its lines) › Uploaded.
   **New** uploads a file (back to this list after Save). Clicking a row opens the **Deposit ID page**: ribbon Total,
   Lines matched, Unmatched amount; tabs **Lines** (first; the Payer link opens a line to match it on its own; *Match line* removed, decision 36) ›
   **Suggested matches** (ranked against the Deposit ID's unmatched total; **Match total**) › **Allocations** (all its
   lines' allocations, with the Delta line) › **Details** (Deposit ID, date, bank, account, payment mode, upload).
   **Match total** shows a confirm dialog with the split: one allocation per line, each for the line's unmatched
   amount, in line order, up to what is open on the invoice or case; *Match* saves them (manual, D5).
2. **Bank lines** (List menu → *Bank statements*; replaces *BSU deposits to match* and *All BSU deposits*): every bank
   line, columns **RITM › Value date › Deposit ID › Bank name › Bank account** (account number) › Payer › Reference ›
   Amount › Unmatched › Match, sorted in that order (newest RITM first, then ascending; decision 23). The Match column
   shows Unmatched / Part matched / Matched. **Clicking a row opens the bank line.**

**Matching is per bank line**: on the line, *Suggested matches* → **Match**, or *Allocations* → **New**. One line can
pay several invoices and / or Collections cases; its allocations show what it fulfils (decisions 21, 22).

**From a deposit** (record tabs: Details, **Suggested matches**, **Allocations**, Record history):
1. **Suggested matches** (`RL-DEP-SUG`): up to 10 issued invoices with amount due and open Collections cases not yet
   on this deposit, ranked as a suggestion only: invoice / case number or the case's references cited in the bank
   reference, amount fit (exact or within 3%), payer-name similarity (invoices), and the bank account's collection
   types (cases, decision 13). Columns: *Invoice or case* (a case is tagged *Collection case · AR-…*), *Customer*,
   *Due* (a case shows *Opened*), *Open*, *Why suggested* (the signals), and a **Match** button per row (`UA-SUG-match`).
2. **Match** opens the *New allocation* form with the deposit and the invoice / case filled in and **Allocation
   value** prefilled with the smaller of the deposit's unmatched amount and the target's amount due; AR confirms or
   changes it and saves (decision 22). Nothing is matched until AR saves.
3. **Allocations** (`RL-DEP-ALC`) lists what is matched; **New allocation** (`UA-DEP-newalloc`, shown while money is left) opens
   the **New allocation** form with the deposit filled in: AR picks an *Invoice* **or** a *Collection case*, may
   change the *Allocation value* (empty = the default above) and add a *Reason*, reviews and confirms the **GL coding**
   (decision 40), then **Save** (`UA-ALC-insert`) returns to the deposit. Several allocations cover partial and multi-invoice payments.
4. **Remove match** (header action, `UA-DEP-remove`) clears the deposit's allocations.

**From an invoice or a Collections case:** the same, the other way round. The invoice has **Allocations**
(`RL-INV-ALC`, *New allocation* `UA-INV-newalloc`) and **Suggested BSU deposits** (`RL-INV-SUG`: deposits with money left,
same signals; columns *BSU deposit*, *Date*, *Payer*, *Reference*, *Left to match*, *Why suggested*, **Match**);
only issued invoices with amount due get suggestions. A Collections case has **BSU deposits matched** (`RL-REQ-ALC`,
*New allocation* `UA-REQ-newalloc`) and **Suggested BSU deposits** (`RL-REQ-SUG`). AR-iii cases are matched against their
Total Amount (AR-iii decision 19). Matching never changes the case state: AR closes it with the State dropdown (decision 11).

**Validation on Save:** a BSU deposit, and exactly one of Invoice or Collection case; the amount must be above zero
and no more than either the deposit's unmatched amount or the target's amount due. GL coding must be confirmed, and
every coding row needs an account code and a cost centre (decision 40). The pickers only offer deposits
with money left, issued invoices with amount due and open Collections cases with an amount still to match.

**Allocation value and delta (decision 22).** An allocation is a child item of both sides: the deposit and the
invoice or Collections case. Its *Allocation value* is unique to the allocation; the deposit, invoice and case amounts
are fixed and never change. Each Allocations tab shows a line *Amount · Allocation value · Delta* (`ALC-DELTA`):
Delta = the record's Amount − the sum of its allocation values. On a deposit, the delta is money to refund or apply
elsewhere; on an invoice or case, it is still to collect or to offset.

Allocations update each invoice's amount due and payment status (Unpaid / Part paid / Paid / Overdue). Exceptions
(short pay, overpayment, multi-invoice) are labels set on the match, not separate flows.

| Item | Build |
|---|---|
| Lists | *Statement uploads* (`x_ar_bsu`, daily statements) and *Bank lines* (all `x_ar_bank_statement` records; Match column). No custom page. |
| Suggested matches / Suggested BSU deposits | Workspace related-list tabs fed by a data resource (Script Include ranks candidates; suggestion only), row **declarative action** *Match* that inserts one `x_ar_allocation`. |
| `x_ar_allocation` | **One table, two references (decision 37):** deposit (mandatory), `invoice` **or** `request` (Collection case; a business rule or data policy requires exactly one, D29), *Allocation value* (`amount`, unique to the allocation; default on insert: smaller of deposit unmatched and target due), state **Applied** / **Removed**; reference qualifiers as above. *Remove* sets the state to Removed; the record is never deleted (decision 37). Form: *New allocation* with the parent prefilled. |
| Totals (decision 37) | **Stored fields, not calculated on display.** A business rule on `x_ar_allocation` (after insert, update or state → Removed) recalculates from **Applied** allocations: bank line `unmatched_amount`, `match_state`; invoice `amount_due`, `payment_status`; Collections case `unmatched_amount` (*Amount still to match*), `match_state` (*Match state*). Lists and reports use these fields. |
| UI actions | *Match* (row), *New* on the Allocations tabs, *Save* on the allocation, *Remove match* on the deposit. Related lists `RL-INV-ALC`, `RL-DEP-ALC`, `RL-REQ-ALC`. |

## Allocation to invoice lines and collection items (decision 39, D39)

A bank line is the **water**, an invoice line or a collection item is the **vase**, and each allocation pours an amount from one into the other.

- `x_ar_allocation`: bank line (`deposit`), **`invoice_line`** or **`collection_item`**, the parent `invoice` or `request` (set from the line / item), allocation value, state.
  AR-v Cash Bail has no items yet: its allocation sets `request` only.
- Limits: never more than the bank line's unmatched amount, never more than the line's / item's **amount due**. What is left stays on the bank line.
- *New allocation*: BSU deposit, then the invoice and its **Invoice line**, or the Collections case and its **Collection item** (prefilled when only one has room).
  *Match* on a Suggested tab and *Match total* on the Deposit ID page fill the lines / items in order.
- Roll-ups (stored, business rule on the allocation): line / item `amount_due`; invoice `amount_due` = sum of its lines', `payment_status` from it;
  case amount still to match = sum of its items'. Invoice lines and collection items have no payment status of their own.
- Tabs: invoice line and collection item **Allocations** (`RL-IVL-ALC`, `RL-CLI-ALC`) with *New allocation*; the Allocations tabs on the bank line, invoice and
  case show the line or item filled.

## GL tagging at bank line level (decision 38, D38; coding on allocation: decision 40)

Since decision 39 an allocation fills one invoice line or collection item, so its tags come from that line or item only.

All GL tagging is done on the bank line. Diagrams: [`docs/diagrams/proposals/bsu-gl-tagging/`](../../diagrams/proposals/bsu-gl-tagging/README.md) (the 2026-12-20 proposal; decision 40 moved confirm onto New allocation).

1. **On New allocation** (manual only, D5; decision 40): the form shows the **GL coding** rows for the matched amount (`ALC-GLPREV`). Account code and cost centre are suggested from the source line; AR may change them and must tick *I confirm this GL coding* (`ALC-GLCONF`). Save is blocked if a row is missing a code or coding is not confirmed. Saving writes the **GL tags** (`x_ar_gl_tag`) **Confirmed** with the codes AR chose.
   - The allocation value is split over the target's source lines in proportion to their amounts (largest remainder, so the tags add up to the cent).
   - **Invoice:** its invoice lines (CCI decision 26). A line with GST splits its share into net and GST: GST = share × line GST ÷ line total, rounded
     to the cent (D40); net = share − GST. The GST is a **separate tag** (the line's GST account code and cost centre; defaults: system property
     `x_ar.gst_account_code` = 2310 GST output tax, and the line's cost centre) or stays **in the line's tag**, per the line's *GST coding*.
     The GST row lists only the account codes marked *GST code* in master data; the officer picks (decision 41).
   - **Collections case:** AR3 rows, AR4 rows (*Others* gives no code), AR5 case lines, or the Cash Bail case's codes (AR-iii decision 26). GST on them gets its own GST row (decision 41). No rows: one tag without codes.
   - Example: S$ 2,180 pays 40% of a S$ 5,450 invoice (line 1 3,000 + GST 270; line 2 2,000 + GST 180) → line 1 net 1,200 and GST 108, line 2 net 800 and GST 72.
2. **Money with no allocation (decisions 42, 43):** it is coded in GL tags with an empty allocation: rows AR adds, and the unallocated part, which starts Proposed with the
   payment mode's codes (open question 11 answered). Once AR confirms its coding, this money counts as matched although no invoice or case is paid. The confirmation is for that amount only.
3. **Coding tab** on the bank line (`RL-DEP-GLT`): source, account code, cost centre, amount, state per tag, then the unallocated part. A Proposed tag is edited in place. A Confirmed tag changes
   through **Amend** (`UA-GLT-amend`): same record, reason mandatory, stays Confirmed. *Add row* (`UA-GLT-add`) adds a tag taking part of the unallocated money;
   *Rebuild from matches* (`UA-GLT-rebuild`) updates the match tags from today's source lines and keeps codes the officer chose; *Confirm coding* (`UA-GLT-confirm`) confirms every tag
   with both codes and the coded unallocated part. **Amend an allocation** with *Amend* on any Allocations tab (`UA-ALC-amend`, decision 43). Each tag and allocation number opens the record
   with its **Record history** (sys_audit).
4. **Coding state** (stored on the bank line): *Needs coding* (nothing confirmed), *Part coded*, *Coded* (confirmed tags and remainder add up to the amount,
   each with both codes); *Uncoded amount*.
5. **Coding review** (List menu → *Bank statements*; filters Coding review, Needs coding, Part coded, Coded): columns Value date, Deposit ID, Bank account,
   Payer, Amount, Match, GL tags, Uncoded, Coding. **Set coding** (`UA-DEP-setcoding`) gives the remainder of every line shown (search to narrow) one account
   code and cost centre, Proposed.
6. **Metrics:** bank line ribbon *Coded*; Deposit ID page ribbon *Lines coded* and *Uncoded amount*, Lines tab *Coding*; Statement uploads *Lines coded*;
   landing card *Bank lines needing coding*.
7. **Remove match** sets that allocation's tags to Removed (kept, decision 37). Codes changed on an invoice line or a Collections row later reach existing
   tags only through *Rebuild from matches*.
8. **Later:** the report / export to the external system (open question 15 also stays open).

| Item | Build |
|---|---|
| `x_ar_gl_tag` | Bank line (mandatory), allocation, source type, one source reference (invoice line, AR3 row, AR4 row, AR5 case line), account code, cost centre, amount, suggested account code and cost centre, state Proposed / Confirmed / Removed, edited, reason for amendment. Allocation is empty for money coded without a match. |
| Audit | Dictionary Audit on for `x_ar_allocation` and `x_ar_gl_tag` (decision 43): Record history shows every old and new value. |
| Business rule | After insert of `x_ar_allocation`: Script Include `x_ar.GLTagger` inserts the tags Confirmed with the codes AR confirmed on New allocation (decision 40); state → Removed sets the allocation's tags to Removed; recalculates the bank line's `coding_state` and `uncoded_amount`. Amend updates the same allocation and tags in one transaction. Before insert / update: Applied allocations plus confirmed tags with no allocation can't exceed the bank line. |
| Bank line fields | `coding_state`, `uncoded_amount`. The unallocated part is a GL tag (decision 43). |
| Workspace | *New allocation* form (or Workspace modal) with an embedded editable list of coding rows and a mandatory confirm; related list *Coding* with inline edit and the three UI actions; list *Coding review* with the declarative action *Set coding*. The coding rows are a draft list on the form until Save (multi-row set or equivalent); they are not yet `x_ar_gl_tag` records. |

## Bank CSV layouts (mock)

| Bank (alias) | Stands in for | Date format | Columns used |
|---|---|---|---|
| Marina Bank (MB) | Largest local bank | `31 Oct 2026` | Transaction Date, Transaction Code (transaction ID), Transaction Description 1 (payer), Transaction Description 2 (reference), Debit Amount, Credit Amount |
| Orchard Bank (OB) | Second largest | `31/10/2026` | Transaction date, Txn Type (transaction ID), Description (payer), Remarks (reference), Withdrawals (SGD), Deposits (SGD) |
| Union Straits Bank (US) | Third largest | `2026-10-31` | Date, Transaction ID, Description (payer), Reference, Deposit, Withdrawal |

## Parsing bank files: optional build guidance (decision 30)

**Optional for the build.** Guidance for the developer, not a requirement; the developer may choose another
approach that gives the same result. The prototype is unchanged.

- **One bank-line table (decision 31, not optional).** All banks' lines go to the one Bank statements table. Bank-specific
  handling happens before that table: one parser (or import set staging table and transform map) per bank.
- **Parser per file type.** CSV exports: read the attachment text (`GlideSysAttachment`) and parse line by line with
  `sn_impex.CSVParser` (`parseLineToArray` / `parseLineToObject`). XLSX exports: `sn_impex.GlideExcelParser`
  (`setHeaderRowNumber`, `getColumnHeaders`, `getRow`; XLSX only). Test: line breaks inside quoted CSV fields,
  BOM / Windows line endings, whether the Excel header row number starts at 0 or 1, large files.
- **Non-standard layouts.** Bank exports are not plain tables. Per bank: find the header row by its fingerprint (the
  bank's exact column names), not row 1; read the info lines above it (account number, period, opening / closing
  balance); keep only transaction rows (stop at footer / *Total* / balance rows, skip blank and repeated header rows,
  join wrapped descriptions to the row above); convert amounts to cents and dates to ISO.
- **Upload checks** (before any bank line is written; which block and which warn to be decided, open question 12):
  full header fingerprint (wrong bank, e.g. a DBS file on an OCBC account); account number in the file equals the
  selected account; same file already uploaded (file hash); line dates within the statement date; line count and
  credit total shown before Save and compared with the file's total / closing balance where present; cancel an
  upload RITM while none of its lines are matched.
- Real layouts for DBS, UOB and OCBC are still needed to write the per-bank rules (open question 13).

## Out of scope / later

- Duplicate statement detection, opening/closing balance check, date continuity warnings.
- CAMT.053, MT940 or Excel formats; direct bank integration (host-to-host / API).
- Non-SGD accounts.
