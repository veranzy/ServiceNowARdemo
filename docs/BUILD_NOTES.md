# Build note IDs

Every element of the prototype that maps to a ServiceNow build item carries a small purple **ID tag**
(off by default; tick *Show IDs* in the demo bar to show them). Hover a tag to see its ServiceNow note;
Alt/Option+click the element to copy its ID. To request a change, write `<ID> - <change>`, for example
`BSU-03 - add a field for the statement's closing balance` or `INV.due_date - default to end of next month`.

ID patterns:

| Pattern | Meaning | Example |
|---|---|---|
| `<TABLE>.<column>` | A field (form, portal variable or list column) | `REQ.po_number` |
| `LST-<TABLE>` / `RP-` / `HDR-` / `FRM-` | List, record page, record header, form view | `RP-INV` |
| `RL-<PARENT>-<CHILD>` | Related list on a record page | `RL-CUS-INV` |
| `UA-<TABLE>-<action>` | UI action (button) | `UA-REQ-invoice` |
| `WS-`, `PT-`, `BSU-`, `CSH-` + number | Workspace, portal, BSU page, cash application elements | `PT-07` |

Table codes: REQ AR request, INV invoice, DEP BSU deposit, BSU statement upload, BNK bank account,
ALC allocation, CUS customer, CON contract.

Generated from `js/notes.js` and `js/schema.js` by `node tools/notes.mjs`.

## Workspace

| ID | ServiceNow |
|---|---|
| `ALC-GLPREV` | GL coding on the New allocation form (BSU decision 40, amends 38): editable list from Script Include x_ar.GLTagger.plan(deposit, target, allocation value): source, suggested account code and cost centre, amount; AR may change the codes, and the suggested code shows beside a changed one; a GST row lists only the account codes marked GST code (D41); a new target resets the codes, a new value or bank line keeps them and asks to confirm again, a Reason changes nothing. Save is blocked if a row is missing a code |
| `ALC-GLCONF` | I confirm this GL coding (New allocation, BSU decision 40): mandatory checkbox; Save is blocked until AR confirms the coding rows |
| `GLT-METER` | Coding summary on the bank line's Coding tab (BSU decision 38): coded amount of the line amount, coding state chip and progress bar (stored fields uncoded_amount, coding_state) |
| `WS-01` | Unified navigation header (Next Experience). Workspace "Receivables Workspace", role x_ar.ar_team |
| `WS-02` | Global search: AR request, invoice, Deposit ID and contract numbers, customer names |
| `WS-03` | Workspace sidebar: Home, Lists, BSU page |
| `WS-04` | List menu (sys_ux_list_menu_config): categories and lists with conditions |
| `WS-05` | Workspace tabs: landing / list tab plus one tab per opened record |
| `WS-06` | Landing page: single-score data visualisations, each linked to a list menu module |
| `WS-07` | Data visualisation: bar chart of x_ar_invoice.amount_due grouped by days past due_date |
| `WS-08` | Landing page list: new AR requests |
| `WS-09` | Landing page list: overdue invoices |
| `WS-11` | Record header UI action bar (Horizon Record page template): primary UI actions as buttons, the rest in the overflow menu. Visible vs overflow is set per UI action in the workspace action configuration |
| `WS-12` | Record ribbon (Horizon Record page template): collapsible row of up to 12 widgets with key metrics; configured per table in UI Builder (data resources over the record and its related tables) |
| `WS-13` | Record tabs in the resizable pane (Horizon Record page template): Details (form) first, then related items, then one tab per related list; extra tabs move to the More menu, except on customer and contract records, which show every tab (CCI 2026-11-16) |
| `WS-14` | Contextual side bar (Horizon pattern): vertical icon tabs on the right of the record tab, open by default, collapsible and resizable; holds Customer setup, Activity stream and Attachments for AR requests |
| `WS-15` | Form record presence: avatars of users viewing the record (out-of-box on the Horizon Record page template) |
| `WS-17` | Record history tab (out-of-box on the Record page template): sys_audit / sys_history_line for the record. Turn on Audit in the dictionary of every x_ar table; shows when, who, field, old and new value |
| `WS-16` | List page template (Horizon): list menu on the left, list on the right; the menu selection drives the list. Menu can be hidden |
| `LST-REQ-AR2` | Workspace list All AR-ii (AR-ii decision 5): x_ar_request, condition ar_form = AR-ii; default columns as the other AR form lists |
| `LST-REQ-AR10` | Workspace list All AR-x (AR-x decision 3): x_ar_request, condition ar_form = AR-x; default columns as the other AR form lists |
| `LST-REQ-ARXIII` | Workspace list All AR-xiii (D36): x_ar_request, condition ar_form = AR-xiii; default columns as the other AR form lists |
| `LST-REQ-ARXIV` | Workspace list All AR-xiv (D36): x_ar_request, condition ar_form = AR-xiv; default columns as the other AR form lists |
| `LST-REQ-IMP` | RETIRED 2026-12-21 (D36: AR-xiii and AR-xiv split into two forms): was the workspace list All Imprest account (ar_form = IMP) |
| `LST-REQ-ARXI` | Workspace list All AR-xi (D35): x_ar_request, condition ar_form = AR-xi; columns Number, Form, Request, Department, State, Assigned to, Requested by (the requester, requested_for), Opened. List action New (UA-REQ-newarxi) |
| `LST-REQ-ARXVI` | Workspace list All AR-xvi (D35): x_ar_request, condition ar_form = AR-xvi; columns as All AR-xi. List action New (UA-REQ-newarxvi) |
| `LST-REQ-COL` | Workspace list All Collections (D30): x_ar_request, condition ar_form = COL; default columns as the other AR form lists |
| `LST-REQ-ARI` | Workspace list All AR-i (UIX decision 15, amended 2026-11-16): x_ar_request, condition ar_form = AR-i (every state, open and closed); list view ar_i_all with its own columns (for now: number, ar_form, short_description, customer, department, amount, state, assigned_to, opened_by, opened_at); list menu category AR requests |
| `LST-REQ-ARIX` | Workspace list All AR-ix (UIX decision 15, amended 2026-11-16): x_ar_request, condition ar_form = AR-ix (every state); list view ar_ix_all with its own columns (for now the same as All AR-i); list menu category AR requests |
| `CON-GIRO` | Tab GIRO history on the contract (and on no-contract shells): related list x_ar_request where contract = this contract and ar_form = AR-ix; columns AR-ix case, Type of request, Purpose of GIRO/DDA request, Amount, Requested by, Updated, GIRO (Active = contract.giro_case, Completed, Open, Contract to link, Rejected) |
| `SCH-PER` | Billing periods of the schedule (computed list, or child table x_ar_billing_period in the build) with status Invoiced / Due / Upcoming; no action column (drafts come from JOB-DAILYINV) |
| `JOB-DAILYINV` | Scheduled job Daily invoice check (daily, D12 amended 2026-11-16): for each x_ar_billing_schedule period with no non-cancelled invoice and invoice date within 5 working days (Mon–Fri) of today, insert a draft x_ar_invoice (billing_schedule, billing_period, contract, customer, ar_request and request_line from the schedule) and add a work note on the AR-i case. Issuing stays manual (Issue invoice). Demo: shown as mock data only (the draft on ARQ0001009); no demo button |
| `INV-PDF` | Invoice document (CCI decision 13): HTML template rendered with PDF Generation Utilities (sn_pdfgeneratorutils) when AR issues the invoice and attached to the invoice; the workspace tab shows the same template as a preview (DRAFT / CANCELLED watermark when not issued). Template wording is a draft |
| `RL-DEP-SUG` | Suggested matches tab on x_ar_bank_statement (BSU decision 21): workspace data resource (script) listing up to 10 issued invoices with amount due and open Collections cases (ar_form = COL) not yet on this deposit, ranked by: invoice / case number or reference cited in the bank reference, amount fit (exact or within 3%), payer-name similarity, and the bank account's collection types. Column Why suggested shows the signals. A suggestion only: nothing is matched until AR presses Match (D5) |
| `ALC-DELTA` | Summary line on the Allocations tabs (deposit, invoice, Collections case; BSU decision 22): Amount (the record's own fixed amount: deposit amount, invoice amount, case Request value), Allocation value (sum of its x_ar_allocation amounts), Delta (Amount − Allocation value): on a deposit the money to refund or apply elsewhere, on an invoice / case the amount still to collect or offset. Calculated, not stored |
| `RL-INV-SUG` | Suggested BSU deposits tab on x_ar_invoice (BSU decision 21): up to 10 x_ar_bank_statement records with an unmatched amount, ranked with the same signals; only for issued invoices with amount due. Match on a row allocates (D5: manual) |
| `RL-REQ-SUG` | Suggested BSU deposits tab on Collections cases (x_ar_request, ar_form = COL; BSU decision 21, D29): as RL-INV-SUG, against the case's Request value still to match |
| `RQL.gst_applicable` | RETIRED 2027-01-01 (D40): GST Yes / No on a billing line; replaced by gst_option and gst_rate |

## AR request record

| ID | ServiceNow |
|---|---|
| `REQ-ACT` | Activity stream: comments (visible to requester) + work_notes (AR only) + field changes |
| `REQ-SETUP` | RETIRED 2026-11-17 (D31): AR-i Customer setup panel removed with Link to customer. Was: Customer setup panel (UI Builder component on the AR request record page): checklist of customer link, contract / no-contract shell, bill-to on the contract, documents filed, billing lines done |
| `REQ-GIRO` | GIRO setup panel (AR-ix case, contextual side bar): contract set? (for No contract required: the customer's no-contract shell for the department, set as Contract on the case); the contract's GIRO status and active case; reminder to update GIRO status and Active GIRO case on the contract record, then set State = Closed complete (AR-ix decision 11, AR-00 2026-11-16) |
| `REQ-GIROHIST` | Tab GIRO history on the AR-ix case: the AR-ix cases on the same contract (related list x_ar_request where contract = this case's contract and ar_form = AR-ix) |
| `REQ-FV-ARI` | Form view ar_i on x_ar_request (view rule: ar_form = AR-i), used by the workspace Details tab (UIX decision 12): sections Case, 1. General information, 2. Customer, 3. Contract and bill-to, 4. Invoice details, 5. Customer documents, 6. Others, in the AR-i portal order; every field of each section on the form, empty when not answered; editable while the case is open |
| `REQ-FV-COL` | Form view collections on x_ar_request (view rule: ar_form = COL), Details tab: sections Case (with Request value, the amount to collect, D29), 1. General information, 2. Collection type; ribbon Collection type, Request value, BSU deposits matched (sum of accepted allocations with request = this case) |
| `REQ-FV-AR2` | Form view ar_ii on x_ar_request (view rule: ar_form = AR-ii), Details tab: sections Case, 1. General information, 2. Reason for Refund (urgent_explanation; the rows are the AR2 tasks tab), 3. Supporting documents; ribbon AR2 tasks done (closed / total) |
| `REQ-FV-AR10` | Form view ar_x on x_ar_request (view rule: ar_form = AR-x), Details tab: sections Case, 1. General information, 3. Expedited, 4. Remarks, 5. Acknowledgement, 6. Supporting documents (the Payee and amount rows and the AR10 tasks are tabs); ribbon AR10 tasks closed, Excel vs form check |
| `REQ-FV-ARXIII` | Form view ar_xiii on x_ar_request (view rule: ar_form = AR-xiii), Details tab: Case, 1. General information, 2. Imprest account, 3. Supporting documents (attachment list), 4. Expedited, 5. Acknowledgement. Ribbon: imprest account, recoupment period, Expedited with supervisor approval status. No Link section, no amount |
| `REQ-FV-ARXIV` | Form view ar_xiv on x_ar_request (view rule: ar_form = AR-xiv), Details tab: Case, 1. General information, 2. Imprest account, 3. Supporting documents, 4. Acknowledgement. Ribbon: imprest account, month / year, PDFs attached. No Link section, no amount |
| `REQ-FV-IMP` | RETIRED 2026-12-21 (D36: AR-xiii and AR-xiv split into two forms): was the form view imprest for the combined form |
| `REQ-FV-ARXI` | Form view ar_xi on x_ar_request (view rule: ar_form = AR-xi), Details tab: sections Case (ar_form, auto_created, opened_at), 1. General information (requested_for, requester_email, department, department_sub_bu, cc_list), 2. Reconciliation details (recon_account_type, recon_account, recon_period, recon_description), 3. Attachments (by account type, UI policies), 4. Internal review (assignment_group, assigned_to, assigned_on, last_reminder, endorsement_date, state, substate, remarks). Ribbon: Account, Recon period, Assigned (days in Assigned; reminder after x_ar.recon_reminder_days), Attachments (attached of shown), Date of endorsement. Mandatory (UI policy): requested_for, department, recon_account_type, recon_account, recon_period, recon_description, state. Auto-created (D37): recon_account_type and recon_account read-only |
| `REQ-FV-ARXVI` | Form view ar_xvi on x_ar_request (view rule: ar_form = AR-xvi), Details tab: sections Case (ar_form, auto_created, opened_at), 1. General information (requested_for, requester_email, department, department_sub_bu, cc_list), 2. Reconciliation details (bank_recon_account, recon_date, recon_description), 3. Attachments (doc_control_book, doc_bank_recon_statement, doc_bank_statement, doc_gl_balance_activity), 4. Internal review (assignment_group, assigned_to, assigned_on, last_reminder, endorsement_date, state, substate, remarks). Ribbon: Bank account, Recon date, Assigned, Attachments, Date of endorsement. Mandatory (UI policy): requested_for, department, bank_recon_account, recon_date, recon_description, state. Auto-created (D37): bank_recon_account read-only |
| `REQ-FV-ARIX` | Form view ar_ix on x_ar_request (view rule: ar_form = AR-ix), used by the workspace Details tab (UIX decision 12): sections Case, 1. General information, 2. Select Customer, 3. Select Contract, 4. GIRO details, 5. Attachments (attachment list), in the AR-ix portal order (section 6 Others removed 2026-11-17, AR-ix decision 23); every field shown, empty when not answered; editable while the case is open |
| `REQ-LINKCTR` | RETIRED 2026-11-16 (AR-00: case actions are Assign to me and Save; state via the State dropdown): Contract to link picker in the AR-ix GIRO setup panel (Link contract retired) |
| `REQ-LINKCO` | RETIRED 2026-11-17 (D31): Company (core_company) for the new customer; mandatory when Link to customer creates a new x_ar_customer. Lists companies with no customer yet, closest name first (D26) |
| `REQ-LINKTO` | RETIRED 2026-11-17 (D31): Choice used by Link to customer: create the new customer, or link the AR-i to an existing x_ar_customer (duplicate check) |
| `REQ-ATT` | Attachments: sys_attachment on x_ar_request (added on the portal form) |

## Customer record

| ID | ServiceNow |
|---|---|
| `CUS-TREE` | RETIRED 2026-11-16 (CCI): Billing hierarchy tab removed from the customer record; usage and purpose to revisit (GitHub issue #6) |

## Retired

| ID | ServiceNow |
|---|---|
| `CSH-01` | RETIRED 2026-11-18 (BSU decision 21: matching moved to standard record tabs). Was: Cash application page (UI Builder custom page) |
| `CSH-02` | RETIRED 2026-11-18 (BSU decision 21: matching moved to standard record tabs). Was: Single-score cards over x_ar_bank_statement / x_ar_allocation |
| `CSH-03` | RETIRED 2026-11-18 (BSU decision 21: matching moved to standard record tabs). Was: List of x_ar_bank_statement with match state; filter tabs To match / Matched / All |
| `CSH-04` | RETIRED 2026-11-18 (BSU decision 21: matching moved to standard record tabs). Was: Invoice finder (modal or side panel): ranked issued invoices and open Collections cases (ar_form = COL: AR-iii, AR-iv, AR-v; D29, D30) + allocation preview before confirming |
| `CSH-06` | RETIRED 2026-11-18 (BSU decision 21: matching moved to standard record tabs). Was: Finder tag Account receives AR-… (BSU decision 13): the deposit's bank account lists the case's collection type in collection_types; adds to the ranking score, never hides other candidates |
| `CSH-05` | RETIRED 2026-11-18 (BSU decision 21: matching moved to standard record tabs). Was: Collection case tag in the invoice finder and preview (D29): the candidate is an open x_ar_request with ar_form = COL (tag shows its collection_type, D30) and Request value (amount) not yet matched; its allocation sets request instead of invoice |

## BSU page

| ID | ServiceNow |
|---|---|
| `BSU-08` | Preview tag No payment mode (BSU decision 18): the line's transaction ID matches no active payment mode of the bank account; it is saved with the fallback Deposit ID UNK-<DDMMYY>-XX |
| `BSU-01` | BSU upload form (BSU decision 16): opened by New on the Statement uploads list (the BSU rail item opens that list of upload RITMs); upload form, preview, save opens the new RITM |
| `BSU-02` | RETIRED 2026-11-18 (BSU decision 16): statement-day checklist; upload completeness tracking to be decided |
| `BSU-03` | Upload form = catalog item 'Bank statement upload' rendered in the workspace (D32): variables bank account, statement date, CSV attachment; submit creates the RITM |
| `BSU-04` | CSV file kept as sys_attachment on sc_req_item |
| `BSU-05` | Bank template: column mapping per bank (config table x_ar_bank_template or system properties) |
| `BSU-06` | Preview before insert: deposits with Deposit IDs, skipped withdrawals, rows ignored, totals |
| `BSU-09` | Duplicate file blocked (BSU decision 33): the CSV's fingerprint (hash of its content, file_hash) equals an earlier upload's, on any bank account. Error naming that RITM; Save disabled. Catalog client script / before-insert check on the RITM |
| `BSU-10` | Rows ignored (BSU decision 32): rows under the header with no valid date (footer, total, opening / closing balance, wrapped description). Listed in the preview with their text and amount; never inserted as bank lines; count stored in rows_ignored |
| `BSU-07` | RETIRED 2026-11-18 (BSU decision 16): recent uploads card; the Statement uploads list replaces it |

## Portal

| ID | ServiceNow |
|---|---|
| `PT-01` | Service Portal header (sp_header_footer), audience role x_ar.project_team |
| `PT-02` | Portal homepage: search + quick links widgets |
| `PT-03` | Quick link to catalog item: record producer "AR-i New AR request" |
| `PT-04` | Quick link to My Requests |
| `PT-05` | Record producer "AR-i New AR request" on x_ar_request. Producer script: current.opened_by = gs.getUserID(); current.state = 'new'; current.assignment_group = <AR team group>; copies the billing line items multi-row variable set (PT-43) to x_ar_request_line, one billing line per row with the case's contract (CCI decision 23); no billing line when billing_line_items_required = No |
| `PT-06` | RETIRED 2026-11-10: replaced by the General information variable set (PT-30, REQ.requester_name / REQ.requester_email) |
| `PT-38` | RETIRED 2026-11-12: Customer point of contact block; POC name / email are now part of the customer details (PT-39) |
| `PT-39` | AR-i Customer section, found customer (D23): read-only customer details in this order: name, UEN, address (from x_ar_customer), agency type, V@G, V@G sub-BU, POC name, POC email (copied from x_ar_customer into the request variables by a catalog client script; variables read-only via UI policy). New customer: the same fields are editable; AR copies them to the customer by hand (D23 as amended by D31) |
| `PT-36` | AR-i GIRO subsection inside Contract (D22): 'Is there an existing DDA?' read-only Yes / No (variable giro_on_contract) from the chosen contract's giro_status (GlideAjax), plus the active AR-ix case number when Yes. Greyed out with a tooltip for a new contract or no-contract billing: raise an AR-ix once AR has set up the contract |
| `PT-40` | AR-i new contract variables, in order: new_contract_type (Recurring / Ad-hoc), new_contract_number, new_contract_ref, new_contract_po, new_contract_title, start / end dates, new_contract_value, bill-to person / email / phone, new_contract_billing_cycle (+ suggested billing cycle when Others), new_contract_invoice_date, new_contract_payment_terms (+ other terms when Others), new_contract_proration (+ 1st / last month amounts when Yes) (type_of_billing moved to section 2, AR-i decision 43). AR creates x_ar_contract from them by hand, then links it with Link Contract Reference (D31) |
| `PT-41` | AR-i existing contract: every contract detail read-only from x_ar_contract, in the same order as a new contract (catalog client script / read-only HTML widget) |
| `PT-37` | AR-i variable set Invoice details (AR-i decisions 31–33): short_description (invoice description), attention_name / attention_email (prefilled from the contract bill-to), amount_per_period, gst_option (Amounts entered are …) and gst_rate (7 / 8 / 9%, hidden for No GST; D40), preferred_invoice_date_choice (label 'Preferred invoice date': Per Billing Cycle / Expedited, optional; only for a one-invoice request, UI policy hides and clears it for a recurring contract) and preferred_invoice_date_justification (shown when Expedited, optional), po_number (Customer PO number, optional; UI policy shows it only when agency_type = SB and vag = Yes, AR-i decision 42), billing_line_items_required (Yes / No → multi-row variable set PT-43). Catalog client script shows the billing summary: recurring contract → monthly to the contract end date (with contract proration); otherwise one invoice. The producer script creates one x_ar_request_line from these |
| `PT-30` | Variable set General information (D19), first section of every AR form record producer: requester_name (default current user's name), requester_email (from SSO, read-only), department, cc_list (emails; copied to the case watch_list so they can view it on the portal) |
| `PT-31` | Record producer "AR-ix GIRO authorisation" on x_ar_request. Producer script: current.opened_by = gs.getUserID(); current.ar_form = 'AR-ix'; current.short_description = 'GIRO ' + type + ' – ' + purpose; current.state = 'new'; current.watch_list = cc_list emails; current.assignment_group = <AR team group>; contract_option = none → current.contract = the customer's no-contract shell for the department, if it exists; |
| `PT-32` | AR-ix variable set Select Contract (AR-ix decision 12): Existing contract, New contract (no reference asked here since 2026-11-17, decision 25: the GIRO details reference giro_reference is used) or No contract required (producer script sets contract = the customer's no-contract shell for the department when it exists). Existing contract reference qualifier (decision 22, E8.5): the customer's contracts, not No contract, where contract.department = the form's Department OR the requester is in contract.contract_owners; a Department change clears a contract that no longer qualifies (catalog client script) |
| `PT-33` | AR-ix variable set GIRO details (decisions 14, 15 amended, 18–21): Type of request first, choices filtered by the contract (catalog client script: new / no contract → Add GIRO; existing contract → Add GIRO when giro_status is Not active, Remove GIRO only when Active), with the owner's help text. Contract / tenancy agreement / reference (optional): Remove GIRO after Type; Add GIRO right after Purpose, hidden when Purpose = Carpark (decision 24). Remove GIRO: reference, Effective end date (mandatory), nothing more. Add GIRO (UI policies): purpose (placeholder "-- Choose the purpose --", no default; choices by contract option, decision 25: No contract required → Carpark, Others; existing or new contract → Rental, Others; a contract change clears a purpose that no longer fits), reference, other purpose, Effective start date (mandatory); Customer name / email / mobile (prefilled from the contract's or shell's bill-to); remarks; rental → location (mandatory), amount; carpark → car plate, location (mandatory), amount; others → nothing more. Attachments is a separate section (PT-46) |
| `PT-34` | Info message on AR-ix: the chosen contract's (or no-contract shell's) GIRO status and active case (GlideAjax read of x_ar_contract.giro_status / giro_case). Active → the form offers only Remove GIRO (decision 14) |
| `PT-35` | Ticket page block for AR-ix: GIRO request summary and its outcome (contract to be linked / with AR / completed / GIRO active when the contract's giro_case is this case) |
| `PT-44` | AR-ix variable set Select Customer (AR-ix decisions 12, 17): customer search showing the customer name only; existing customers only (no new customer on AR-ix, E8.1), with the hint PT-48 |
| `PT-45` | AR-ix info message for No contract required: the customer's no-contract shell for the department (x_ar_contract, contract_type = shell) the GIRO goes on, or that AR links it once the shell is set up |
| `PT-46` | AR-ix section Attachments (decision 16, modelled on AR-i Customer documents): supporting documents (sc_attachment on the case), optional, for Add and Remove GIRO |
| `PT-47` | RETIRED 2026-11-17 (AR-ix decision 23, E8.14): variable set Others with Form number (giro_form_number, also retired) |
| `PT-49` | Collections record producer "Submission of Supporting Documents – Collections" (AR-iii module, D30; AR-iii decision 22): one form and one catalogue item for AR-iii, AR-iv and AR-v. Sections: General information (PT-30), 2. Collection type (PT-50), 3. Collection Details (PT-51), 4. Remarks (PT-64), 5. Supporting Documents (PT-55) |
| `PT-50` | Collections variable set Collection type (D30): collection_type (Choice: AR-iii Counter/UPOS Terminals, AR-iv Miscellaneous/Ad hoc, AR-v Cash Bail/Seized Monies/Restitution; AR-iii decision 22), mandatory, chosen on the form (no preset: one catalogue item) |
| `PT-51` | Collections variable set 3. Collection Details (#9 §7–9, AR-iii decision 19): fields of the selected type. AR-iii: Collection Date*. AR-iv: Collection Date, Reference Number (no Requesting Department Cost Centre). AR-v: Category* first, Date of Collection (every category), then: Cash Bail: G56 Receipt Number, Bail Amount Received, Bailor Name, IB Case Number / WEU Number, Case Status (Case Pending / Case Closed), Refund to (Bailor / Accused, when Case Closed), Accused Name, Refund Required (one bailor / accused set per case); Seized Monies: Case lines, then Forfeit to State, Court Order, Refund Required (AR-iii decision 22), Whether the seized monies are to be invested; Restitution: Case lines, then Court Order. Refund Required, Forfeit to State and Court Order are Yes / No dropdowns, no default, mandatory when shown (AR-iii decision 24; were checkboxes by decision 20); so is Whether the seized monies are to be invested (decision 25; was radio buttons) (UI policies on collection_type and ar5_category) |
| `PT-52` | Collections AR-iii multi-row variable set Total number of collections for the day (#9 §7, AR-iii decision 19): Collection Type* (Choice), Transaction Amount* (> 0, two decimals); 1 to 99 rows; duplicates allowed (owner). Producer script copies rows to x_ar_collection_tx |
| `PT-53` | Collections AR-iv multi-row variable set Amount for Each Account Code (#9 §8): Description*, Amount* (> 0, two decimals), Cost Centre* (active, Requesting Department), Account Code* (active); 1 to 10 rows. Producer script copies rows to x_ar_collection_allocation; the allocation total becomes amount (Request value) |
| `PT-54` | Collections AR-v supporting-document guidance by category (#9 §9): Cash Bail: G56, Bailor identity document, Bail Bond Form, Bank-in slip or receipt; Seized Monies and Restitution: G56, Case Property List, Bank-in slip or receipt (UI policy / rich-text label per category) |
| `PT-55` | Collections section 4. Supporting Documents (#9 §10): multiple attachments, optional (sc_attachment on the case); file size and type rules documented for the build, not checked in the demo (owner) |
| `PT-56` | Collections AR-iii Total Amount: calculated sum of Transaction Amount across rows (catalog client script; multi-row set footer); stored as amount on the case (AR-iii decision 19) |
| `PT-59` | Collections AR-v Seized Monies and Restitution multi-row variable set Case lines (AR-iii decision 19): Case Number, Amount, Case Status (choices by category); 0 to 99 rows. Producer script copies rows to x_ar_collection_case_line; the lines' total is the case's amount |
| `PT-60` | Collections AR-v: message shown when Refund required? = Yes (AR-iii decision 19): 'Please raise a AR10' with a link to the AR10 catalogue item, when Refund Required (Cash Bail or Seized Monies) = Yes (rich-text label / UI policy on ar5_refund_required, ar5_refund; AR-iii decisions 20, 24) |
| `PT-61` | Collections AR-v Case lines Total Amount: calculated sum of Amount across rows (catalog client script; multi-row set footer) |
| `PT-65` | AR-ii Refund request (AR-ii module, #13): record producer on x_ar_request (ar_form = AR-ii). Sections: 1. General information, 2. Reason for Refund (multi-row set and the urgent explanation), 3. Supporting documents |
| `PT-66` | AR-ii multi-row variable set Reason for Refund (AR-ii decisions 2, 3, 7): columns Reason for Refund (choice A, B, C, Others) and No. of cases registered (integer, at least 1; column help: To indicate the volume of cases with the same refund reason); 1 to 5 rows; help text above the table in the owner's wording. Copied to x_ar_refund_reason as a summary on the case (no tasks) |
| `PT-67` | AR-ii variable set 3. Supporting documents: the Excel template upload (PT-69) and other attachments, optional |
| `PT-68` | AR-ii ticket page: AR2 tasks list (Name of Payee, Amount ($), Refund Reason, task state), read-only for the requester |
| `PT-69` | Excel template upload (AR-ii #15, AR-x #14): attachment variable (.xlsx) on the form, with a link to the blank template (Download template) and, in the demo only, Use sample file. On submit the producer's flow loads it through an import set (data source on the attachment, transform map) into the task table: one task per filled row. Demo reads it in the browser (SheetJS, vendor/) and shows how many rows were read |
| `PT-70` | AR-x AR10 Refund (payment / journal) (AR-x module, #14): record producer on x_ar_request (ar_form = AR-x). Sections: 1. General information, 2. Payee and amount, 3. Expedited, 4. Remarks, 5. Acknowledgement, 6. Supporting documents |
| `PT-71` | AR-x multi-row variable set Payee and amount (AR-x decision 2): Name of Beneficiary /Vendor, Amount (SGD); 1 to 99 rows; footer total. Copied to x_ar_ar10_payee |
| `PT-72` | AR-x variable set 3. Expedited: expedited (Yes / No, default No); UI policy: Yes shows urgent_explanation, mandatory (AR-x decision 4) |
| `PT-74` | AR-xiii Imprest account recoup record producer (D36): own catalogue item and tile. Sections 1. General information (variable set), 2. Imprest account (PT-75), 3. Supporting documents (PT-85), 4. Expedited (PT-83), 5. Acknowledgement |
| `PT-75` | AR-xiii variable set 2. Imprest account (AR-xiii decisions 10–12): Imprest account (dropdown, options unchanged), Recoupment period (from) and (to) (Date, mandatory, to not before from), Remarks (shared remarks variable, optional) |
| `PT-80` | RETIRED 2026-12-21 (D36: AR-xiii and AR-xiv split into two forms): was the combined form's section 2. Urgent request; AR-xiii now has Expedited as its last section (PT-83) |
| `PT-81` | AR-xiv Imprest account reconcile record producer (D36): own catalogue item and tile. Sections 1. General information (variable set), 2. Imprest account (PT-82), 3. Supporting documents (PT-84), 4. Acknowledgement. No Expedited (AR-xiv decision 1) |
| `PT-76` | RETIRED 2026-12-21 (D36: AR-xiii and AR-xiv split into two forms): was the combined form's 4. Recoup section (Imprest float number removed) |
| `PT-77` | RETIRED 2026-12-21 (D36: AR-xiii and AR-xiv split into two forms): was the combined form's 4. Reconcile section; now AR-xiv 3. Supporting documents (PT-84) |
| `PT-78` | AR-xiii 3. Supporting documents: rich text label 'Please download the template, fill it in and attach it.' with a Download template link to the recoup template (catalog item attachment or KB). Wording and template are placeholders (AR-xiii open question 7). Release 2: the template is read to help with the payment voucher (AR-xiii decision 14) |
| `PT-79` | AR-xiii 4. Expedited: rich text label 'Expedited requests need your supervisor's approval. Please attach it.' Placeholder wording (AR-xiii open question 8) |
| `PT-82` | AR-xiv variable set 2. Imprest account (AR-xiv decision 2): Imprest account (dropdown, same options as AR-xiii), Month / year of reconcile (mandatory), Remarks (shared remarks variable, optional) |
| `PT-83` | AR-xiii variable set 4. Expedited, the last section before the acknowledgement (AR-xiii decision 13): supervisor approval message (PT-79), Expedited (Yes / No, default No); Yes shows urgent_explanation and the attachment variable Supervisor approval, both mandatory (UI policy) |
| `PT-84` | AR-xiv variable set 3. Supporting documents (AR-xiv decision 3), attachment variables, PDF only: Cashbook (mandatory), Bank recon statement (shown and mandatory only when the requesting department is SPS), Bank statement (mandatory) |
| `PT-85` | AR-xiii variable set 3. Supporting documents: the template message with Download template (PT-78) and Other supporting documents (PT-08) |
| `PT-73` | AR-x ticket page: AR10 tasks list (payee, amount, task state), read-only for the requester |
| `PT-64` | Collections variable set 4. Remarks (AR-iii decision 22, #12): remarks (multi-line text, optional, every type), before 5. Supporting Documents |
| `PT-57` | Collections AR-iv allocation total: calculated sum of Amount across rows (catalog client script); stored as amount on the case |
| `PT-48` | AR-ix Select Customer hint (decision 17, E8.1): Customer not found? Submit an AR-i to set up the customer first. Shown under the customer search instead of the AR-i add-as-new-customer button (UA-PT-newcust stays on AR-i) |
| `PT-07` | Catalog client script (onChange contract): contract billing position via GlideAjax / Script Include |
| `PT-08` | Variable attachments → sys_attachment on the created x_ar_request |
| `PT-09` | Submit → inserts x_ar_request (state New, assignment group AR team). Automation to be defined |
| `PT-10` | My Requests widget: x_ar_request where opened_by = me (ACL: project team reads own records) |
| `PT-11` | Ticket page: conversation widget (comments only; work notes hidden) |
| `PT-13` | Ticket fields widget: read-only summary of the request |
| `PT-14` | Service catalog category "AR forms": 16 record producers AR-i … AR-xvi (D9) |
| `PT-15` | Catalog item AR-i New AR request (active record producer) |
| `PT-16` | Catalog item placeholder AR-ii … AR-xvi (inactive until defined) |
| `PT-19` | Bill-to (inside the Contract variable set, D16): shows the contract's / shell's bill-to (x_ar_contract.bill_to_*) or asks for one (new contract, or a shell without one), prefilled from the department's x_ar_billing_contact. An existing contract's bill-to is read-only (PT-41); AR changes it in the workspace (D22) |
| `PT-20` | Variable set Contract and bill-to (D15): contract_option (existing / new / no contract required), contract or new-contract variables, bill-to. UI policies per option. Always shown; until a customer is selected it shows only the hint 'Select a customer above to see the contract options.' (AR-i decision 40) |
| `PT-42` | RETIRED 2026-11-19 (AR-i decision 42: Others section removed; agent removed, cost center moved to the billing line items, Customer PO number to Invoice details). Was: AR-i variable set Others (after Customer documents; final placement to be decided by the owner): cost_center, agent_name, po_number. All optional (invoice_breakdown and account_code removed, AR-i decision 39) |
| `PT-62` | AR-i variable set 2. Type of billing (AR-i decision 43), right after General information: type_of_billing (General, Rental, Carpark, Courses, 5, 6). UI policy: 5 or 6 hides the Customer and Contract and bill-to variable sets (no customer or contract on the request); Customer documents and Invoice details stay. Stored on the request; AR copies it to the contract by hand (D31) |
| `PT-63` | AR-i popup (AR-i decision 43): when the chosen existing contract's type_of_billing differs from the requester's choice, a catalog client script (onChange contract, GlideAjax) replaces the value with the contract's and shows a modal (spModal.alert) titled Type of billing changed |
| `PT-86` | GST summary (D40): amount (w/o GST), GST and total worked out from the amount, gst_option and gst_rate by a catalog client script (rounded to the cent). On AR-i Invoice details, AR-v Cash Bail and the AR-ii Excel rows |
| `PT-43` | AR-i multi-row variable set Billing line items, shown when billing_line_items_required = Yes; the producer script saves each row as a billing line (x_ar_request_line, linked to the case and its contract; CCI decision 23): item_number (row number 1, 2, 3…, read-only; the producer script sets it in row order), amount_entered*, gst_option (default Before GST) and gst_rate (7 / 8 / 9%, default 9%), amount_excl_gst, gst_amount and total_amount (calculated by catalog client script, read-only; D40), late_payment_interest (rate %), account_code, cost_center (right of account_code, optional, tooltip To be filled by GA; AR-i decision 42). At least one row when Yes |
| `PT-28` | No contract required: info message (UI policy on contract_option = none). AR creates the customer's no-contract shell for the department by hand if needed (x_ar_contract, contract_type = shell) and links it with Link Contract Reference, which files the lines under it (D31) |
| `PT-25` | Variable set Customer (D14): search x_ar_customer by name/UEN (type-ahead); Add as new customer reveals name, UEN, address (UI policy on new_customer) |
| `PT-26` | RETIRED 2026-11-12: What to bill variable set with the Billing lines multi-row variable set; replaced by Invoice details (PT-37). One billing line is now created from the invoice details |
| `PT-27` | Ticket page: billing lines with status per line (invoice number / billing schedule); payment status hidden |
| `PT-29` | RETIRED 2026-11-19 (AR-i decision 42: Others section removed; agent removed, cost center moved to the billing line items, Customer PO number to Invoice details). Was: Finance coding variables (all optional): cost_center (tooltip: to be filled by GA), agent_name. Now in the Others section (PT-42); type of billing and the bulk upload are on the contract (PT-40) |
| `PT-23` | Variable set Customer documents: on-file check via GlideAjax on x_ar_customer_document; attach only missing ones (D10) |

## AR request

| ID | ServiceNow |
|---|---|
| `LST-REQ` | List: x_ar_request · list view layout + list menu condition |
| `RP-REQ` | Record page (UI Builder) · x_ar_request extends task |
| `HDR-REQ` | Record header: highlighted values of x_ar_request |
| `FRM-REQ` | Form view: x_ar_request (Default view) |

## AR request fields

| ID | ServiceNow |
|---|---|
| `REQ.number` | x_ar_request.number · String · read-only |
| `REQ.state` | x_ar_request.state · Choice · mandatory · Set by AR with the dropdown on the case and Save (AR-00 decision, 2026-11-16). Assign to me moves New to Work in progress; a portal reply moves Awaiting requestor information to Work in progress. AR-xi / AR-xvi only: Assigned (New → Assigned when an officer is set, then the officer moves it to Work in progress; AR-xi decision 9) |
| `REQ.substate` | x_ar_request.substate · Choice · Only for Awaiting requestor information; optional; cleared when the state changes. AR only (not shown on the portal) |
| `REQ.opened_by` | x_ar_request.opened_by · Reference → sys_user · read-only |
| `REQ.ar_form` | x_ar_request.ar_form · Choice · read-only · Collections cases: COL, with the type in collection_type (D30) |
| `REQ.urgent_explanation` | x_ar_request.urgent_explanation · String (4000) · AR-ii (#13): free text, optional, always shown (AR-ii decision 4); portal help text: To explain why this request is urgent. AR-x (#14): shown and mandatory only when Expedited = Yes (UI policy; AR-x decision 4). AR-xiii: the same (AR-xiii decision 13) |
| `REQ.expedited` | x_ar_request.expedited · Choice · AR-x (#14): Yes / No, default No. Yes shows the urgent explanation, mandatory (AR-x decision 4). AR-xiii: the last section, with the supervisor approval message and attachment; Yes shows the urgent explanation and the supervisor approval, both mandatory (AR-xiii decision 13) |
| `REQ.acknowledgement` | x_ar_request.acknowledgement · True/False · AR-x (#14): acknowledgement checkbox, optional (AR-x decision 5). Wording is a placeholder (AR-x open question 2). AR-xiii and AR-xiv: same checkbox at the end of the form, optional |
| `REQ.remarks` | x_ar_request.remarks · String (4000) · Optional free text. Collections: section 4. Remarks, every type, before Supporting Documents (AR-iii decision 22, #12). AR-x: section 4. Remarks (#14). Workspace-created forms: Internal review, AR only (AR-xi decision 4) |
| `REQ.imprest_account` | x_ar_request.imprest_account · Choice · AR-xiii and AR-xiv. Mandatory dropdown; options unchanged (placeholders A / B / C). How the list is maintained: AR-xiii open question 2 |
| `REQ.recoupment_period_from` | x_ar_request.recoupment_period_from · Date · AR-xiii. Mandatory (AR-xiii decision 11) |
| `REQ.recoupment_period_to` | x_ar_request.recoupment_period_to · Date · AR-xiii. Mandatory, not before Recoupment period (from) (AR-xiii decision 11) |
| `REQ.doc_supervisor_approval` | x_ar_request.doc_supervisor_approval · Attachment · AR-xiii. Shown and mandatory when Expedited = Yes (AR-xiii decision 13) |
| `REQ.reconcile_month` | x_ar_request.reconcile_month · Month · AR-xiv. Mandatory month and year. ServiceNow: Date variable stored as the 1st of the month, shown as MM/YYYY, or two Choice variables Month and Year (AR-xiv open question 3) |
| `REQ.doc_cashbook` | x_ar_request.doc_cashbook · Attachment · AR-xiv. Mandatory, PDF only (AR-xiv decision 3) |
| `REQ.doc_bank_recon` | x_ar_request.doc_bank_recon · Attachment · AR-xiv. Shown and mandatory only when the requesting department is SPS (RECON_SPS_DEPTS), PDF only (AR-xiv decision 3) |
| `REQ.doc_bank_statement` | x_ar_request.doc_bank_statement · Attachment · AR-xiv. Mandatory, PDF only (AR-xiv decision 3) |
| `REQ.requested_for` | x_ar_request.requested_for · Reference → sys_user · Workspace-created forms (D35). Mandatory on Save; AR picks the requester (project team users). Blank on auto-created cases until the officer selects one (AR-xi decision 12). Saving copies the user's name and email to requester_name / requester_email and fills Requesting department from the user (changeable). The requester sees the case in My requests |
| `REQ.recon_date` | x_ar_request.recon_date · Date · AR-xvi. Mandatory. Auto-created cases: last day of the period (D37) |
| `REQ.recon_period` | x_ar_request.recon_period · Month · AR-xi (replaces Recon date, AR-xi decision 8). Mandatory month and year. ServiceNow: Date stored as the 1st of the month, shown as MM/YYYY. Auto-created cases: the period the job runs for (D37) |
| `REQ.recon_description` | x_ar_request.recon_description · String (4000) · Workspace-created forms (D35). Mandatory free text |
| `REQ.recon_account_type` | x_ar_request.recon_account_type · Choice · AR-xi. Mandatory. Decides the attachments shown (AR-xi decision 3). Label a placeholder (AR-xi open question 1) |
| `REQ.recon_account` | x_ar_request.recon_account · Reference → x_ar_recon_account · AR-xi. Mandatory. Reference qualifier: active Recon accounts tagged AR-xi of the chosen account type (D37). Read-only on auto-created cases (AR-xi decision 11) |
| `REQ.doc_gl_activity_report` | x_ar_request.doc_gl_activity_report · Attachment · AR-xi Deposit account. Optional (AR-xi open question 3) |
| `REQ.doc_deposit_recon_pdf` | x_ar_request.doc_deposit_recon_pdf · Attachment · AR-xi Deposit account. Optional, PDF only (AR-xi open question 3) |
| `REQ.doc_deposit_recon_excel` | x_ar_request.doc_deposit_recon_excel · Attachment · AR-xi Deposit account. Optional, xlsx / xls (AR-xi open question 3) |
| `REQ.doc_cashbook_recon_statement` | x_ar_request.doc_cashbook_recon_statement · Attachment · AR-xi Imprest account. Optional; one file, PDF or Excel (AR-xi open question 3) |
| `REQ.doc_bank_recon_imprest` | x_ar_request.doc_bank_recon_imprest · Attachment · AR-xi Imprest account. Optional; one file, PDF or Excel (AR-xi open question 3) |
| `REQ.doc_bank_statement_imprest` | x_ar_request.doc_bank_statement_imprest · Attachment · AR-xi Imprest account. Optional (AR-xi open question 3) |
| `REQ.bank_recon_account` | x_ar_request.bank_recon_account · Reference → x_ar_recon_account · AR-xvi. Mandatory. Reference qualifier: active Recon accounts tagged AR-xvi (D37). Read-only on auto-created cases (AR-xvi decision 7) |
| `REQ.doc_control_book` | x_ar_request.doc_control_book · Attachment · AR-xvi upload. Optional (AR-xvi open question 3) |
| `REQ.doc_bank_recon_statement` | x_ar_request.doc_bank_recon_statement · Attachment · AR-xvi upload. Optional (AR-xvi open question 3) |
| `REQ.doc_bank_statement` | x_ar_request.doc_bank_statement · Attachment · AR-xiv. Mandatory, PDF only (AR-xiv decision 3) |
| `REQ.doc_gl_balance_activity` | x_ar_request.doc_gl_balance_activity · Attachment · AR-xvi upload. Optional; one file (AR-xvi open question 3) |
| `REQ.auto_created` | x_ar_request.auto_created · True/False · read-only · Set by the scheduled job that creates one case per Recon account and form (D37). Makes the account read-only |
| `REQ.assigned_on` | x_ar_request.assigned_on · Date · read-only · Business rule: set when the case enters Assigned or its Assigned to changes while Assigned. Starts the reminder clock (AR-xi decision 10) |
| `REQ.last_reminder` | x_ar_request.last_reminder · Date · read-only · Set by the daily reminder job when it reminds the processing officer (AR-xi decision 10) |
| `REQ.endorsement_date` | x_ar_request.endorsement_date · Date · Workspace-created forms, Internal review. Optional; set by AR (AR-xi decision 4) |
| `REQ.submission_origin` | x_ar_request.submission_origin · Choice · read-only · Collections (#9 §6). System-managed: Manual for portal submissions; system-generated cases are a later phase (AR-iii decision 10) |
| `REQ.collection_type` | x_ar_request.collection_type · Choice · Collections form (AR-iii module, D30). Mandatory; first question after General information, preselected from the catalogue tile. Choice labels are the codes until the owner gives the wording |
| `REQ.collection_date` | x_ar_request.collection_date · Date · AR-iii: mandatory. AR-iv: optional (#9 §7, §8) |
| `REQ.collection_reference` | x_ar_request.collection_reference · String · AR-iv. Optional (#9 §8) |
| `REQ.ar5_category` | x_ar_request.ar5_category · Choice · AR-v. Chosen first; shows only that category's fields and document guidance (#9 §9). Mandatory |
| `REQ.date_of_collection` | x_ar_request.date_of_collection · Date · AR-v, every category (general). Optional until confirmed |
| `REQ.g56_receipt_number` | x_ar_request.g56_receipt_number · String · AR-v Cash Bail only (AR-iii decision 19). Optional until confirmed |
| `REQ.bail_amount` | x_ar_request.bail_amount · Currency · AR-v Cash Bail. Sets the Request value |
| `REQ.bailor_name` | x_ar_request.bailor_name · String |
| `REQ.bail_account_code` | x_ar_request.bail_account_code · Reference → x_ar_account_code · AR-v Cash Bail (owner, 2026-12-20; AR-iii open question 22): active account codes. A bank line matched to the case takes this coding (BSU decision 38) |
| `REQ.bail_cost_centre` | x_ar_request.bail_cost_centre · Reference → x_ar_cost_centre · AR-v Cash Bail (owner, 2026-12-20): active cost centres of the Requesting Department |
| `REQ.ib_case_number` | x_ar_request.ib_case_number · String |
| `REQ.case_status` | x_ar_request.case_status · Choice · AR-v Cash Bail: one bailor / accused set per case (AR-iii decision 19). Seized Monies and Restitution have a status per case line |
| `REQ.ar5_refund_to` | x_ar_request.ar5_refund_to · Choice · AR-v Cash Bail, when Case Status = Case Closed: whether the refund goes to the bailor or the accused (AR-iii decision 20, #11 E11.15) |
| `REQ.accused_name` | x_ar_request.accused_name · String |
| `REQ.ar5_forfeit` | x_ar_request.ar5_forfeit · Choice · AR-v Seized Monies: Yes / No dropdown after the case lines, no default; mandatory on the form (UI policy; AR-iii decisions 19, 20, 24) |
| `REQ.ar5_court_order` | x_ar_request.ar5_court_order · Choice · AR-v Seized Monies and Restitution: Yes / No dropdown after the case lines, no default; mandatory on the form (UI policy; AR-iii decisions 19, 20, 24) |
| `REQ.ar5_to_be_invested` | x_ar_request.ar5_to_be_invested · Choice · AR-v Seized Monies: Yes / No dropdown, no default; mandatory on the form (UI policy; AR-iii decision 25, were radio buttons, #9 §9.4) |
| `REQ.ar5_refund_required` | x_ar_request.ar5_refund_required · Choice · AR-v Cash Bail: Yes / No dropdown, no default; mandatory on the form (UI policy; AR-iii decision 24, was a checkbox by decision 20). Yes shows: Please raise a AR10, with a link to the AR10 form |
| `REQ.ar5_refund` | x_ar_request.ar5_refund · Choice · AR-v Seized Monies: Yes / No dropdown after the case lines, no default; mandatory on the form (UI policy; AR-iii decision 24, was a checkbox by decision 20). Yes shows: Please raise a AR10, with a link to the AR10 form |
| `REQ.requester_name` | x_ar_request.requester_name · String · General information (all AR forms). Mandatory on the form; defaults to the signed-in user's name |
| `REQ.requester_email` | x_ar_request.requester_email · String · read-only · General information (all AR forms). From ServiceNow SSO (sys_user.email); always read-only |
| `REQ.department_sub_bu` | x_ar_request.department_sub_bu · Choice · General information (all AR forms). Sub-BUs of the chosen department (mock list) |
| `REQ.cc_list` | x_ar_request.cc_list · String (1000) · General information (all AR forms). Emails separated by commas; these people can view the case on the portal (Watch list) |
| `REQ.department` | x_ar_request.department · Choice · mandatory |
| `REQ.customer` | x_ar_request.customer · Reference → x_ar_customer · Mandatory unless New customer is ticked |
| `REQ.new_customer` | x_ar_request.new_customer · True/False |
| `REQ.new_customer_name` | x_ar_request.new_customer_name · String · Mandatory when New customer |
| `REQ.new_customer_uen` | x_ar_request.new_customer_uen · String |
| `REQ.new_customer_address` | x_ar_request.new_customer_address · String (1000) |
| `REQ.contract_option` | x_ar_request.contract_option · Choice · mandatory · Billing is contract level: every billing line sits under a contract, or under the customer's no-contract shell (D15) |
| `REQ.link_customer` | x_ar_request.link_customer · Reference → x_ar_customer · AR-i, workspace Link section (D31). x_ar_customer, display value UEN (reference auto-complete shows UEN and name). Saving sets the case's customer. Mandatory before Closed complete |
| `REQ.link_contract` | x_ar_request.link_contract · Reference → x_ar_contract · AR-i and AR-ix, workspace Link section (D31). x_ar_contract, display value Contract ID (CTR…). Reference qualifier: contracts of the linked customer (AR-i) or of the case's customer (AR-ix). Saving sets the case's contract (AR-i: also every billing line's contract). AR-i: mandatory before Closed complete |
| `REQ.contract` | x_ar_request.contract · Reference → x_ar_contract · Existing contract; otherwise set when AR saves Link Contract Reference (D31). Read-only in the workspace |
| `REQ.new_contract_type` | x_ar_request.new_contract_type · Choice · Mandatory for a new contract |
| `REQ.new_contract_number` | x_ar_request.new_contract_number · String · Mandatory for a new contract |
| `REQ.new_contract_ref` | x_ar_request.new_contract_ref · String · AR-i, optional for a new contract. Not on AR-ix (AR-ix decision 25: the GIRO reference giro_reference is used instead) |
| `REQ.new_contract_po` | x_ar_request.new_contract_po · String · Optional |
| `REQ.new_contract_title` | x_ar_request.new_contract_title · String · Mandatory for a new contract |
| `REQ.new_contract_start` | x_ar_request.new_contract_start · Date · Mandatory for a new contract |
| `REQ.new_contract_end` | x_ar_request.new_contract_end · Date |
| `REQ.new_contract_value` | x_ar_request.new_contract_value · Currency · Mandatory for a new contract |
| `REQ.new_contract_billing_cycle` | x_ar_request.new_contract_billing_cycle · Choice · Optional |
| `REQ.new_contract_billing_cycle_other` | x_ar_request.new_contract_billing_cycle_other · String · Mandatory when the billing cycle is Others |
| `REQ.new_contract_invoice_date` | x_ar_request.new_contract_invoice_date · Date · Optional |
| `REQ.new_contract_payment_terms` | x_ar_request.new_contract_payment_terms · Choice · Default 30 days |
| `REQ.new_contract_payment_terms_other` | x_ar_request.new_contract_payment_terms_other · String · Mandatory when payment terms is Others |
| `REQ.new_contract_proration` | x_ar_request.new_contract_proration · Choice · Default No |
| `REQ.new_contract_proration_first` | x_ar_request.new_contract_proration_first · Currency · Mandatory when proration is Yes |
| `REQ.new_contract_proration_last` | x_ar_request.new_contract_proration_last · Currency · Mandatory when proration is Yes |
| `REQ.bill_to_name` | x_ar_request.bill_to_name · String · Mandatory when the contract (or shell) has no bill-to person yet; AR copies it to the contract by hand (D16 as amended by D31) |
| `REQ.bill_to_email` | x_ar_request.bill_to_email · String |
| `REQ.bill_to_phone` | x_ar_request.bill_to_phone · String |
| `REQ.bill_to_address` | x_ar_request.bill_to_address · String (1000) |
| `REQ.short_description` | x_ar_request.short_description · String · mandatory · What the invoice is for; becomes the case's short description and the billing line's description |
| `REQ.attention_name` | x_ar_request.attention_name · String · Optional. Prefilled from the contract's bill-to person |
| `REQ.attention_email` | x_ar_request.attention_email · String · Optional; must be a valid email. Prefilled from the contract's bill-to email |
| `REQ.amount_per_period` | x_ar_request.amount_per_period · Currency · mandatory · Recurring contract: billed every period; ad-hoc or no contract: one invoice of this amount. Before or inclusive of GST, or no GST, as chosen in Amounts entered are … (D40) |
| `REQ.gst_option` | x_ar_request.gst_option · Choice · D40. AR-i: the amount billed (default Before GST). AR-ii: every amount in the Excel. AR-v Cash Bail: the bail amount (default No GST for both). Rows of AR-i, AR-iii, AR-iv, AR-v and AR-x have their own GST choice |
| `REQ.gst_rate` | x_ar_request.gst_rate · Choice · D40: 7%, 8% or 9%, picked by the user; not used for No GST |
| `REQ.preferred_invoice_date_choice` | x_ar_request.preferred_invoice_date_choice · Choice · One-invoice requests only (ad-hoc contract, no contract, or contract type not on file); hidden and cleared for a recurring contract. Optional (AR-i decision 38) |
| `REQ.preferred_invoice_date_justification` | x_ar_request.preferred_invoice_date_justification · String (1000) · Shown when Expedited; optional |
| `REQ.billing_line_items_required` | x_ar_request.billing_line_items_required · Choice · Yes shows the billing line items table (multi-row variable set) |
| `REQ.amount` | x_ar_request.amount · Currency · read-only · AR-i: calculated, one-off lines + recurring amount × number of periods. Collections (AR-iii, AR-iv, AR-v): the amount to collect; BSU deposits are matched against it on the case record (D29) |
| `REQ.po_number` | x_ar_request.po_number · String · AR-i Invoice details; shown only when V@G = Yes (Agency type SB) (AR-i decision 42) |
| `REQ.customer_poc_name` | x_ar_request.customer_poc_name · String · AR-i customer details. Found customer: read-only copy of the customer master; new customer: typed in; AR copies it to the customer by hand (D23 as amended by D31) |
| `REQ.customer_poc_email` | x_ar_request.customer_poc_email · String · AR-i customer details; must be a valid email. Same rule as POC name |
| `REQ.agency_type` | x_ar_request.agency_type · Choice · AR-i customer details, optional. M, SB or PV (full names to be confirmed). Found customer: read-only from the customer master |
| `REQ.vag` | x_ar_request.vag · Choice · AR-i customer details, optional; only for Agency type SB (AR-i decision 42). Found customer: read-only from the customer master |
| `REQ.sub_bu` | x_ar_request.sub_bu · String · Optional, free text |
| `REQ.type_of_billing` | x_ar_request.type_of_billing · Choice · AR-i section 2 (AR-i decision 43), before Customer. Contract level: AR copies it to the contract by hand (D31). When an existing contract with a different Type of billing is chosen, the form replaces the value with the contract's and tells the requester (popup). 5 and 6: no Customer or Contract sections |
| `REQ.giro_on_contract` | x_ar_request.giro_on_contract · Choice · read-only · Read-only: copied from the contract's GIRO status at submit (set by AR-ix, D21) |
| `REQ.giro_type` | x_ar_request.giro_type · Choice · AR-ix. Mandatory. New contract or no contract: Add GIRO only. Existing contract: Add GIRO when GIRO is not active, Remove GIRO only when it is (catalog client script filters the choices) |
| `REQ.giro_reference` | x_ar_request.giro_reference · String · AR-ix, Add and Remove GIRO. Optional. Add GIRO: right after Purpose of GIRO/DDA request, hidden when Purpose = Carpark; Remove GIRO: after Type of request (UI policy; AR-ix decisions 19, 24; E8.9–E8.12) |
| `REQ.giro_purpose` | x_ar_request.giro_purpose · Choice · AR-ix Add GIRO. Mandatory. Choices by contract (catalog client script, AR-ix decision 25): No contract required → Carpark, Others; existing or new contract → Rental, Others |
| `REQ.giro_purpose_other` | x_ar_request.giro_purpose_other · String · AR-ix. Mandatory when Purpose = Others |
| `REQ.giro_applicant_name` | x_ar_request.giro_applicant_name · String · AR-ix Add GIRO. Mandatory; prefilled from the contract's bill-to (label: AR-ix decision 20, E8.6) |
| `REQ.giro_applicant_email` | x_ar_request.giro_applicant_email · String · AR-ix Add GIRO. Mandatory; prefilled from the contract's bill-to (label: AR-ix decision 20, E8.6) |
| `REQ.giro_applicant_mobile` | x_ar_request.giro_applicant_mobile · String · AR-ix Add GIRO. Prefilled from the contract's bill-to phone (label: AR-ix decision 20, E8.6) |
| `REQ.giro_remarks` | x_ar_request.giro_remarks · String (1000) · AR-ix Add GIRO, all purposes. Optional |
| `REQ.giro_location` | x_ar_request.giro_location · String · AR-ix Rental and Carpark. Mandatory (AR-ix decision 21, E8.15) |
| `REQ.giro_start_date` | x_ar_request.giro_start_date · Date · AR-ix Add GIRO, every purpose. Mandatory (AR-ix decision 18, E8.7) |
| `REQ.giro_end_date` | x_ar_request.giro_end_date · Date · AR-ix Remove GIRO. Mandatory; the only Remove GIRO detail (AR-ix decision 18, E8.8) |
| `REQ.giro_carplate` | x_ar_request.giro_carplate · String · AR-ix carpark. Mandatory; one vehicle per form |
| `REQ.giro_amount` | x_ar_request.giro_amount · String · AR-ix Rental and Carpark. Optional free text; not used by any other field or calculation (AR-ix decisions 13, 21; E8.13, E8.15) |
| `REQ.doc_contract_po` | x_ar_request.doc_contract_po · Attachment · Optional, offered for a new contract only |
| `REQ.doc_acra` | x_ar_request.doc_acra · Attachment · Only when not already on file |
| `REQ.doc_billing_form` | x_ar_request.doc_billing_form · Attachment · Only when not already on file for this department |
| `REQ.description` | x_ar_request.description · String (4000) |
| `REQ.assignment_group` | x_ar_request.assignment_group · Reference → sys_user_group · Platform sys_user_group. One group for now: Accounts Receivable, set on every new case (record producer script) |
| `REQ.assigned_to` | x_ar_request.assigned_to · Reference → sys_user · Reference qualifier: members of the assignment group |
| `REQ.opened_at` | x_ar_request.opened_at · Date · read-only |

## Invoice

| ID | ServiceNow |
|---|---|
| `LST-INV` | List: x_ar_invoice · list view layout + list menu condition |
| `RP-INV` | Record page (UI Builder) · x_ar_invoice |
| `HDR-INV` | Record header: highlighted values of x_ar_invoice |
| `FRM-INV` | Form view: x_ar_invoice (Default view) |

## Invoice fields

| ID | ServiceNow |
|---|---|
| `INV.number` | x_ar_invoice.number · String · read-only |
| `INV.state` | x_ar_invoice.state · Choice · read-only |
| `INV.customer` | x_ar_invoice.customer · Reference → x_ar_customer · mandatory |
| `INV.contract` | x_ar_invoice.contract · Reference → x_ar_contract |
| `INV.ar_request` | x_ar_invoice.ar_request · Reference → x_ar_request · read-only |
| `INV.billing_schedule` | x_ar_invoice.billing_schedule · Reference → x_ar_billing_schedule · read-only |
| `INV.billing_period` | x_ar_invoice.billing_period · Date · read-only |
| `INV.short_description` | x_ar_invoice.short_description · String · mandatory |
| `INV.amount` | x_ar_invoice.amount · Currency · mandatory |
| `INV.invoice_date` | x_ar_invoice.invoice_date · Date |
| `INV.approval_date` | x_ar_invoice.approval_date · Date · Set manually by the AR team (CCI decision 8) |
| `INV.due_date` | x_ar_invoice.due_date · Date · Defaults to invoice date + contract payment terms |

## BSU deposit

| ID | ServiceNow |
|---|---|
| `LST-DEP` | List: x_ar_bank_statement · list view layout + list menu condition |
| `RP-DEP` | Record page (UI Builder) · x_ar_bank_statement |
| `HDR-DEP` | Record header: highlighted values of x_ar_bank_statement |
| `FRM-DEP` | Form view: x_ar_bank_statement (Default view) |

## BSU deposit fields

| ID | ServiceNow |
|---|---|
| `DEP.deposit_id` | x_ar_bank_statement.deposit_id · String · read-only · Set by before-insert business rule (BSU decision 18): the payment mode's prefix, the deposit (value) date as DDMMYY and the payment mode's suffix. Not unique: deposits of one payment mode on one day share it. No matching payment mode: UNK-<DDMMYY>-XX |
| `DEP.bank_account` | x_ar_bank_statement.bank_account · Reference → x_ar_bank_account · read-only |
| `DEP.bsu` | x_ar_bank_statement.bsu · Reference → sc_req_item · read-only |
| `DEP.value_date` | x_ar_bank_statement.value_date · Date · read-only |
| `DEP.amount` | x_ar_bank_statement.amount · Currency · read-only |
| `DEP.payer_name` | x_ar_bank_statement.payer_name · String · read-only |
| `DEP.bank_reference` | x_ar_bank_statement.bank_reference · String · read-only |
| `DEP.bank_transaction_ref` | x_ar_bank_statement.bank_transaction_ref · String · read-only |
| `DEP.transaction_id` | x_ar_bank_statement.transaction_id · String · read-only · From the bank's transaction-code column (BSU decisions 18–19); matched to a payment mode of the bank account |
| `DEP.payment_mode` | x_ar_bank_statement.payment_mode · Reference → x_ar_payment_mode · read-only · Payment mode equal to the statement line's transaction code (BSU decision 19); empty when none matched (fallback Deposit ID) |

## Statement upload

| ID | ServiceNow |
|---|---|
| `LST-BSU` | List: sc_req_item · list view layout + list menu condition |
| `RP-BSU` | Record page (UI Builder) · sc_req_item |
| `HDR-BSU` | Record header: highlighted values of sc_req_item |
| `FRM-BSU` | Form view: sc_req_item (Default view) |

## Statement upload fields

| ID | ServiceNow |
|---|---|
| `BSU.number` | sc_req_item.number · String · read-only |
| `BSU.bank_account` | sc_req_item.bank_account · Reference → x_ar_bank_account · read-only |
| `BSU.statement_date` | sc_req_item.statement_date · Date · read-only |
| `BSU.file_name` | sc_req_item.file_name · String · read-only |
| `BSU.uploaded_by` | sc_req_item.uploaded_by · Reference → sys_user · read-only |
| `BSU.uploaded_at` | sc_req_item.uploaded_at · String · read-only |
| `BSU.deposit_count` | sc_req_item.deposit_count · Integer · read-only |
| `BSU.deposit_total` | Calculated column "Total" (BSU decision 28): sum of the amounts of the bank lines with this Deposit ID |
| `BSU.withdrawals_skipped` | sc_req_item.withdrawals_skipped · Integer · read-only |
| `BSU.rows_ignored` | sc_req_item.rows_ignored · Integer · read-only · Rows under the header with no valid date (footer, total, balance or wrapped text): never saved as bank lines (BSU decision 32) |
| `BSU.reupload_reason` | sc_req_item.reupload_reason · String · read-only · Mandatory when the bank account already has an upload for the statement date (BSU decision 33) |
| `BSU.file_hash` | sc_req_item.file_hash · String · read-only · Hash of the CSV content. Save is blocked when an earlier upload has the same fingerprint (BSU decision 33) |

## Bank account

| ID | ServiceNow |
|---|---|
| `LST-BNK` | List: x_ar_bank_account · list view layout + list menu condition |
| `RP-BNK` | Record page (UI Builder) · x_ar_bank_account |
| `HDR-BNK` | Record header: highlighted values of x_ar_bank_account |
| `FRM-BNK` | Form view: x_ar_bank_account (Default view) |

## Bank account fields

| ID | ServiceNow |
|---|---|
| `BNK.bank` | x_ar_bank_account.bank · Choice · mandatory · BSU decision 17: shown apart from the bank account number. Mock aliases for Singapore's three largest banks; each has its own CSV layout |
| `BNK.account_number` | x_ar_bank_account.account_number · String · mandatory |
| `BNK.account_name` | x_ar_bank_account.account_name · String · mandatory · Describes the sub-account type under the department, so the department understands it (e.g. Project deposits, Retention and deposits) (BSU decision 17) |
| `BNK.department` | x_ar_bank_account.department · Choice · mandatory |
| `BNK.account_type` | x_ar_bank_account.account_type · Choice · mandatory |
| `BNK.currency` | x_ar_bank_account.currency · String · read-only |
| `BNK.collection_types` | x_ar_bank_account.collection_types · List · Collections forms whose money arrives in this account (BSU decision 13). The invoice finder ranks open Collections cases of these types first; it never hides the others |
| `BNK.active` | x_ar_bank_account.active · True/False · Master data never gets deleted (CCI decision 12): inactive records stay for history and are not offered in forms or reference fields |

## Allocation

| ID | ServiceNow |
|---|---|
| `LST-ALC` | List: x_ar_allocation · list view layout + list menu condition |
| `RP-ALC` | Record page (UI Builder) · x_ar_allocation |
| `HDR-ALC` | Record header: highlighted values of x_ar_allocation |
| `FRM-ALC` | Form view: x_ar_allocation (Default view) |
| `LST-CAL` | List: x_ar_collection_allocation · list view layout + list menu condition |
| `RP-CAL` | Record page (UI Builder) · x_ar_collection_allocation |
| `HDR-CAL` | Record header: highlighted values of x_ar_collection_allocation |
| `FRM-CAL` | Form view: x_ar_collection_allocation (Default view) |

## Allocation fields

| ID | ServiceNow |
|---|---|
| `ALC.deposit` | x_ar_allocation.deposit · Reference → x_ar_bank_statement · mandatory |
| `ALC.invoice` | x_ar_allocation.invoice · Reference → x_ar_invoice · BSU decision 39: picks the invoice whose line is filled; set from the invoice line on save (invoice_line.invoice) |
| `ALC.invoice_line` | x_ar_allocation.invoice_line · Reference → x_ar_invoice_line · BSU decision 39: the vase this allocation fills. The allocation value can't be more than the line's amount due or the bank line's unmatched amount |
| `ALC.request` | x_ar_allocation.request · Reference → x_ar_request · Set instead of Invoice when the deposit is matched to a Collections case (reference qualifier: ar_form = COL, the Collections form for AR-iii, AR-iv, AR-v; D29, D30) |
| `ALC.collection_item` | x_ar_allocation.collection_item · Reference → x_ar_collection_item · BSU decision 39: the vase this allocation fills (AR-iii decision 27). Empty only for AR-v Cash Bail, which is still matched at case level until its table is defined |
| `ALC.amount` | x_ar_allocation.amount · Currency |
| `ALC.state` | x_ar_allocation.state · Choice · read-only |
| `ALC.exception` | x_ar_allocation.exception · Choice |
| `ALC.reason` | x_ar_allocation.reason · String (1000) |
| `ALC.amend_reason` | x_ar_allocation.amend_reason · String (1000) · BSU decision 43: mandatory on Amend (UI policy on the amend form, checked again on Save); holds the latest reason. The audit history keeps every earlier reason and value |
| `CAL.ar_request` | x_ar_collection_allocation.ar_request · Reference → x_ar_request · read-only |
| `CAL.row_number` | x_ar_collection_allocation.row_number · Integer · read-only |
| `CAL.description` | x_ar_collection_allocation.description · String · mandatory |
| `CAL.amount` | x_ar_collection_allocation.amount · Currency · mandatory · Positive, at most two decimals |
| `CAL.gst_option` | x_ar_collection_allocation.gst_option · Choice · D40: how the amount is given. Before GST: GST is added. No GST. Inclusive of GST: GST is worked out first, then subtracted |
| `CAL.gst_rate` | x_ar_collection_allocation.gst_rate · Choice · D40: picked by the user; not used for No GST |
| `CAL.amount_excl_gst` | x_ar_collection_allocation.amount_excl_gst · Currency · read-only · Calculated (D40) |
| `CAL.gst_amount` | x_ar_collection_allocation.gst_amount · Currency · read-only · Calculated, rounded to the cent (D40) |
| `CAL.total_amount` | x_ar_collection_allocation.total_amount · Currency · read-only · Calculated: amount (w/o GST) + GST |
| `CAL.cost_centre` | x_ar_collection_allocation.cost_centre · Reference → x_ar_cost_centre · mandatory · Reference qualifier: active cost centres of the Requesting Department (the case's department; the separate Requesting Department Cost Centre field is removed, AR-iii decision 19) |
| `CAL.account_code` | x_ar_collection_allocation.account_code · Reference → x_ar_account_code · mandatory · Reference qualifier: active account codes. GST / recovery rule check to be approved (AR-iii open question 11). Plus the choice Others (AR-iii decision 20, #11 E11.6): stores no account code and needs Other account code |
| `CAL.account_code_other` | x_ar_collection_allocation.account_code_other · String · Free text, mandatory when Account Code = Others (AR-iii decision 20); shown in the Account Code cell |

## Company

| ID | ServiceNow |
|---|---|
| `LST-CMP` | List: core_company · list view layout + list menu condition |
| `RP-CMP` | Record page (UI Builder) · core_company |
| `HDR-CMP` | Record header: highlighted values of core_company |
| `FRM-CMP` | Form view: core_company (Default view) |

## Company fields

| ID | ServiceNow |
|---|---|
| `CMP.name` | core_company.name · String · mandatory |

## Customer

| ID | ServiceNow |
|---|---|
| `LST-CUS` | List: x_ar_customer · list view layout + list menu condition |
| `RP-CUS` | Record page (UI Builder) · x_ar_customer |
| `HDR-CUS` | Record header: highlighted values of x_ar_customer |
| `FRM-CUS` | Form view: x_ar_customer (Default view) |

## Customer fields

| ID | ServiceNow |
|---|---|
| `CUS.company` | x_ar_customer.company · Reference → core_company · mandatory · The core_company record for this customer. One customer per company. Display field of the table |
| `CUS.company.name` | x_ar_customer.company.name · String · read-only · Dot-walked from company.name (core_company); not a column on this table (D26) |
| `CUS.uen` | x_ar_customer.uen · String |
| `CUS.parent_group` | x_ar_customer.parent_group · String |
| `CUS.registered_address` | x_ar_customer.registered_address · String (1000) |
| `CUS.agency_type` | x_ar_customer.agency_type · Choice · Master data; AR copies it by hand from the AR-i that set the customer up (D23 as amended by D31) |
| `CUS.vag` | x_ar_customer.vag · Choice · Only for Agency type SB (AR-i decision 42) |
| `CUS.vag_sub_bu` | x_ar_customer.vag_sub_bu · String |
| `CUS.poc_name` | x_ar_customer.poc_name · String |
| `CUS.poc_email` | x_ar_customer.poc_email · String |
| `CUS.bank_names` | x_ar_customer.bank_names · String (1000) · Comma-separated. Used to rank invoices in the invoice finder. |
| `CUS.notes` | x_ar_customer.notes · String (4000) |
| `CUS.active` | x_ar_customer.active · True/False · Master data never gets deleted (CCI decision 12): inactive records stay for history and are not offered in forms or reference fields |

## Contract

| ID | ServiceNow |
|---|---|
| `LST-CON` | List: x_ar_contract · list view layout + list menu condition |
| `RP-CON` | Record page (UI Builder) · x_ar_contract |
| `HDR-CON` | Record header: highlighted values of x_ar_contract |
| `FRM-CON` | Form view: x_ar_contract (Default view) |

## Contract fields

| ID | ServiceNow |
|---|---|
| `CON.contract_id` | x_ar_contract.contract_id · String · read-only · System contract ID, auto-numbered for every record, Contract or No contract (CCI, 2026-11-16) |
| `CON.contract_type` | x_ar_contract.contract_type · Choice · mandatory · Contract or No contract (D15 amended 2026-11-16: a customer can have several No contract records) |
| `CON.number` | x_ar_contract.number · String · The customer's contract number. Mandatory when Contract category = Contract |
| `CON.contract_category` | x_ar_contract.contract_category · Choice · Recurring or Ad-hoc |
| `CON.customer` | x_ar_contract.customer · Reference → x_ar_customer · mandatory |
| `CON.department` | x_ar_contract.department · Choice · Owning department |
| `CON.contract_owners` | x_ar_contract.contract_owners · List → sys_user · Project team users who can pick this contract on an AR-ix even when it belongs to another department (List of sys_user, several owners; CCI decision 10, E8.5) |
| `CON.reference_number` | x_ar_contract.reference_number · String |
| `CON.po_number` | x_ar_contract.po_number · String |
| `CON.short_description` | x_ar_contract.short_description · String · mandatory |
| `CON.billing_type` | x_ar_contract.billing_type · Choice |
| `CON.contract_value` | x_ar_contract.contract_value · Currency |
| `CON.start_date` | x_ar_contract.start_date · Date |
| `CON.end_date` | x_ar_contract.end_date · Date |
| `CON.payment_terms` | x_ar_contract.payment_terms · Integer |
| `CON.lpi_applicable` | x_ar_contract.lpi_applicable · True/False · Late payment interest is charged on overdue invoices under this contract |
| `CON.lpi_min_rate` | x_ar_contract.lpi_min_rate · Decimal · Mandatory when LPI applicable. % per annum; must not exceed the LPI rate |
| `CON.lpi_rate` | x_ar_contract.lpi_rate · Decimal · Mandatory when LPI applicable. % per annum |
| `CON.billing_cycle` | x_ar_contract.billing_cycle · Choice |
| `CON.billing_cycle_other` | x_ar_contract.billing_cycle_other · String |
| `CON.preferred_invoice_date` | x_ar_contract.preferred_invoice_date · Date |
| `CON.payment_terms_choice` | x_ar_contract.payment_terms_choice · Choice · 30 days sets terms (days) = 30 |
| `CON.payment_terms_other` | x_ar_contract.payment_terms_other · String |
| `CON.proration` | x_ar_contract.proration · Choice · Yes: the first and last period of each recurring billing schedule use the proration amounts |
| `CON.proration_first` | x_ar_contract.proration_first · Currency |
| `CON.proration_last` | x_ar_contract.proration_last · Currency |
| `CON.type_of_billing` | x_ar_contract.type_of_billing · Choice |
| `CON.giro_status` | x_ar_contract.giro_status · Choice · Updated by AR on the contract from the AR-ix case (manual, AR-ix decision 11). At most one active GIRO per contract (D21) |
| `CON.giro_case` | x_ar_contract.giro_case · Reference → x_ar_request · AR links the AR-ix case whose GIRO is active (reference qualifier: ar_form = AR-ix, giro_type = Add GIRO and contract = this contract). Mandatory when GIRO status is Active; cleared when Not active |
| `CON.bill_to_name` | x_ar_contract.bill_to_name · String |
| `CON.bill_to_email` | x_ar_contract.bill_to_email · String |
| `CON.bill_to_phone` | x_ar_contract.bill_to_phone · String |
| `CON.bill_to_address` | x_ar_contract.bill_to_address · String (1000) |
| `CON.notes` | x_ar_contract.notes · String (4000) |

## Billing contact

| ID | ServiceNow |
|---|---|
| `LST-BCT` | List: x_ar_billing_contact · list view layout + list menu condition |
| `RP-BCT` | Record page (UI Builder) · x_ar_billing_contact |
| `HDR-BCT` | Record header: highlighted values of x_ar_billing_contact |
| `FRM-BCT` | Form view: x_ar_billing_contact (Default view) |

## Billing contact fields

| ID | ServiceNow |
|---|---|
| `BCT.customer` | x_ar_billing_contact.customer · Reference → x_ar_customer · mandatory |
| `BCT.requestor` | x_ar_billing_contact.requestor · Reference → sys_user · Project-team user who gave this contact (#10 E10.1, CCI decision 15) |
| `BCT.department` | x_ar_billing_contact.department · Choice · mandatory |
| `BCT.contact_name` | x_ar_billing_contact.contact_name · String · mandatory |
| `BCT.email` | x_ar_billing_contact.email · String · mandatory |
| `BCT.phone` | x_ar_billing_contact.phone · String |
| `BCT.billing_address` | x_ar_billing_contact.billing_address · String (1000) |
| `BCT.source_request` | x_ar_billing_contact.source_request · Reference → x_ar_request · read-only |
| `BCT.active` | x_ar_billing_contact.active · True/False · Master data never gets deleted (CCI decision 12): inactive records stay for history and are not offered in forms or reference fields |

## Customer document

| ID | ServiceNow |
|---|---|
| `LST-DOC` | List: x_ar_customer_document · list view layout + list menu condition |
| `RP-DOC` | Record page (UI Builder) · x_ar_customer_document |
| `HDR-DOC` | Record header: highlighted values of x_ar_customer_document |
| `FRM-DOC` | Form view: x_ar_customer_document (Default view) |

## Customer document fields

| ID | ServiceNow |
|---|---|
| `DOC.number` | x_ar_customer_document.number · String · read-only |
| `DOC.customer` | x_ar_customer_document.customer · Reference → x_ar_customer · read-only |
| `DOC.requestor` | x_ar_customer_document.requestor · Reference → sys_user · Project-team user who gave this document (#10 E10.2, CCI decision 15) |
| `DOC.document_type` | x_ar_customer_document.document_type · Choice · read-only |
| `DOC.file_name` | x_ar_customer_document.file_name · String · read-only |
| `DOC.contract` | x_ar_customer_document.contract · Reference → x_ar_contract · read-only · For signed contract / PO |
| `DOC.department` | x_ar_customer_document.department · Choice · read-only · For billing contact & address forms |
| `DOC.source_request` | x_ar_customer_document.source_request · Reference → x_ar_request · read-only |
| `DOC.received_on` | x_ar_customer_document.received_on · Date · read-only |

## Billing schedule

| ID | ServiceNow |
|---|---|
| `LST-SCH` | List: x_ar_billing_schedule · list view layout + list menu condition |
| `RP-SCH` | Record page (UI Builder) · x_ar_billing_schedule |
| `HDR-SCH` | Record header: highlighted values of x_ar_billing_schedule |
| `FRM-SCH` | Form view: x_ar_billing_schedule (Default view) |

## Billing schedule fields

| ID | ServiceNow |
|---|---|
| `SCH.number` | x_ar_billing_schedule.number · String · read-only |
| `SCH.contract` | x_ar_billing_schedule.contract · Reference → x_ar_contract · mandatory |
| `SCH.customer` | x_ar_billing_schedule.customer · Reference → x_ar_customer · read-only · From the contract |
| `SCH.department` | x_ar_billing_schedule.department · Choice · mandatory |
| `SCH.short_description` | x_ar_billing_schedule.short_description · String · mandatory |
| `SCH.frequency` | x_ar_billing_schedule.frequency · Choice · mandatory |
| `SCH.amount` | x_ar_billing_schedule.amount · Currency · mandatory |
| `SCH.gst_option` | x_ar_billing_schedule.gst_option · Choice · D40: how the amount is given. Before GST: GST is added. No GST. Inclusive of GST: GST is worked out first, then subtracted. Filled from the AR-i case; applies to every period, also the prorated ones. Each invoice is the amount with GST |
| `SCH.gst_rate` | x_ar_billing_schedule.gst_rate · Choice · D40: picked by the user; not used for No GST. Filled from the AR-i case; applies to every period, also the prorated ones. Each invoice is the amount with GST |
| `SCH.first_billing_date` | x_ar_billing_schedule.first_billing_date · Date · mandatory |
| `SCH.last_billing_date` | x_ar_billing_schedule.last_billing_date · Date · mandatory |
| `SCH.first_period_amount` | x_ar_billing_schedule.first_period_amount · Currency · Empty = amount per period |
| `SCH.last_period_amount` | x_ar_billing_schedule.last_period_amount · Currency · Empty = amount per period |
| `SCH.source_request` | x_ar_billing_schedule.source_request · Reference → x_ar_request · AR picks the recurring AR-i case (reference qualifier: recurring AR-i cases on this contract). Picking it fills empty schedule fields from the case: What is billed (invoice description), amount per period, monthly, the contract's start and end dates; AR can change them (CCI decision 23). Invoices from this schedule are linked to that case (CCI decision 8) |

## Billing line

| ID | ServiceNow |
|---|---|
| `LST-RQL` | List: x_ar_request_line · list view layout + list menu condition |
| `RP-RQL` | Record page (UI Builder) · x_ar_request_line |
| `HDR-RQL` | Record header: highlighted values of x_ar_request_line |
| `FRM-RQL` | Form view: x_ar_request_line (Default view) |

## Billing line fields

| ID | ServiceNow |
|---|---|
| `RQL.number` | x_ar_request_line.number · String · read-only |
| `RQL.ar_request` | x_ar_request_line.ar_request · Reference → x_ar_request · read-only |
| `RQL.contract` | x_ar_request_line.contract · Reference → x_ar_contract · read-only · Existing contract at submit; otherwise set when AR saves Link Contract Reference on the case (D31) |
| `RQL.item_number` | x_ar_request_line.item_number · Integer · read-only · System number 1, 2, 3… in row order within the AR request; set by the producer script, never typed (AR-i decision 37) |
| `RQL.amount_entered` | x_ar_request_line.amount_entered · Currency · mandatory · As entered: before GST, inclusive of GST or without GST, per the GST choice (D40) |
| `RQL.gst_option` | x_ar_request_line.gst_option · Choice · D40: how the amount is given. Before GST: GST is added. No GST. Inclusive of GST: GST is worked out first, then subtracted |
| `RQL.gst_rate` | x_ar_request_line.gst_rate · Choice · D40: picked by the user; not used for No GST |
| `RQL.amount_excl_gst` | x_ar_request_line.amount_excl_gst · Currency · read-only · Calculated (D40) |
| `RQL.gst_amount` | x_ar_request_line.gst_amount · Currency · read-only · Calculated, rounded to the cent (D40) |
| `RQL.total_amount` | x_ar_request_line.total_amount · Currency · read-only · Calculated: amount (w/o GST) + GST |
| `RQL.late_payment_interest` | x_ar_request_line.late_payment_interest · Decimal · Rate % (to be confirmed with the users) |
| `RQL.account_code` | x_ar_request_line.account_code · Reference → x_ar_account_code · Optional. Active account codes (owner, 2026-12-20: was free text). Copied to the invoice line (CCI decision 26) |
| `RQL.cost_center` | x_ar_request_line.cost_center · Reference → x_ar_cost_centre · Optional. Active cost centres (owner, 2026-12-20: was free text). To be filled by GA (AR-i decision 42) |

## Collection

| ID | ServiceNow |
|---|---|
| `LST-CTX` | List: x_ar_collection_tx · list view layout + list menu condition |
| `RP-CTX` | Record page (UI Builder) · x_ar_collection_tx |
| `HDR-CTX` | Record header: highlighted values of x_ar_collection_tx |
| `FRM-CTX` | Form view: x_ar_collection_tx (Default view) |

## Collection fields

| ID | ServiceNow |
|---|---|
| `CTX.ar_request` | x_ar_collection_tx.ar_request · Reference → x_ar_request · read-only |
| `CTX.row_number` | x_ar_collection_tx.row_number · Integer · read-only |
| `CTX.collection_type` | x_ar_collection_tx.collection_type · Choice · mandatory |
| `CTX.transaction_amount` | x_ar_collection_tx.transaction_amount · Currency · mandatory · Positive, at most two decimals (AR-iii decisions 19, 20: replaces Number of Transactions; label Amount, #11). The rows' total with GST is the case's Total Amount |
| `CTX.gst_option` | x_ar_collection_tx.gst_option · Choice · D40: how the amount is given. Before GST: GST is added. No GST. Inclusive of GST: GST is worked out first, then subtracted |
| `CTX.gst_rate` | x_ar_collection_tx.gst_rate · Choice · D40: picked by the user; not used for No GST |
| `CTX.amount_excl_gst` | x_ar_collection_tx.amount_excl_gst · Currency · read-only · Calculated (D40) |
| `CTX.gst_amount` | x_ar_collection_tx.gst_amount · Currency · read-only · Calculated, rounded to the cent (D40) |
| `CTX.total_amount` | x_ar_collection_tx.total_amount · Currency · read-only · Calculated: amount (w/o GST) + GST |
| `CTX.account_code` | x_ar_collection_tx.account_code · Reference → x_ar_account_code · Optional for now (owner, 2026-12-20): active account codes. A bank line matched to the case takes this row's coding (BSU decision 38) |
| `CTX.cost_centre` | x_ar_collection_tx.cost_centre · Reference → x_ar_cost_centre · Optional for now (owner, 2026-12-20): active cost centres of the Requesting Department |

## Case line

| ID | ServiceNow |
|---|---|
| `LST-C5L` | List: x_ar_collection_case_line · list view layout + list menu condition |
| `RP-C5L` | Record page (UI Builder) · x_ar_collection_case_line |
| `HDR-C5L` | Record header: highlighted values of x_ar_collection_case_line |
| `FRM-C5L` | Form view: x_ar_collection_case_line (Default view) |

## Case line fields

| ID | ServiceNow |
|---|---|
| `C5L.ar_request` | x_ar_collection_case_line.ar_request · Reference → x_ar_request · read-only |
| `C5L.row_number` | x_ar_collection_case_line.row_number · Integer · read-only |
| `C5L.case_number` | x_ar_collection_case_line.case_number · String |
| `C5L.amount` | x_ar_collection_case_line.amount · Currency · Positive, at most two decimals |
| `C5L.gst_option` | x_ar_collection_case_line.gst_option · Choice · D40: how the amount is given. Before GST: GST is added. No GST. Inclusive of GST: GST is worked out first, then subtracted |
| `C5L.gst_rate` | x_ar_collection_case_line.gst_rate · Choice · D40: picked by the user; not used for No GST |
| `C5L.amount_excl_gst` | x_ar_collection_case_line.amount_excl_gst · Currency · read-only · Calculated (D40) |
| `C5L.gst_amount` | x_ar_collection_case_line.gst_amount · Currency · read-only · Calculated, rounded to the cent (D40) |
| `C5L.total_amount` | x_ar_collection_case_line.total_amount · Currency · read-only · Calculated: amount (w/o GST) + GST |
| `C5L.case_status` | x_ar_collection_case_line.case_status · Choice · Choices depend on the case's category: Seized Monies Case Pending / Case Closed; Restitution to be confirmed (AR-iii open question 12) |
| `C5L.account_code` | x_ar_collection_case_line.account_code · Reference → x_ar_account_code · Optional for now (owner, 2026-12-20): active account codes. A bank line matched to the case takes this row's coding (BSU decision 38) |
| `C5L.cost_centre` | x_ar_collection_case_line.cost_centre · Reference → x_ar_cost_centre · Optional for now (owner, 2026-12-20): active cost centres of the Requesting Department |

## AR2 task

| ID | ServiceNow |
|---|---|
| `LST-RFT` | List: x_ar_refund_task · list view layout + list menu condition |
| `RP-RFT` | Record page (UI Builder) · x_ar_refund_task extends task |
| `HDR-RFT` | Record header: highlighted values of x_ar_refund_task |
| `FRM-RFT` | Form view: x_ar_refund_task (Default view) |

## AR2 task fields

| ID | ServiceNow |
|---|---|
| `RFT.number` | x_ar_refund_task.number · String · read-only |
| `RFT.ar_request` | x_ar_refund_task.ar_request · Reference → x_ar_request · read-only · Parent AR-ii case (task.parent can hold the same reference) |
| `RFT.row_number` | x_ar_refund_task.row_number · Integer · read-only · Row of the Excel (1, 2, 3…) |
| `RFT.collection_reference` | x_ar_refund_task.collection_reference · String · read-only · From the Excel (template wording kept as given, #15) |
| `RFT.refund_reason` | x_ar_refund_task.refund_reason · String · read-only · From the Excel (free text in the sample; dropdown list to be confirmed, AR-ii open question 1) |
| `RFT.amount` | x_ar_refund_task.amount · Currency · read-only · From the Excel |
| `RFT.amount_excl_gst` | x_ar_refund_task.amount_excl_gst · Currency · read-only · Calculated (D40). From the case's GST choice and rate |
| `RFT.gst_amount` | x_ar_refund_task.gst_amount · Currency · read-only · Calculated, rounded to the cent (D40). From the case's GST choice and rate |
| `RFT.total_amount` | x_ar_refund_task.total_amount · Currency · read-only · Calculated: amount (w/o GST) + GST. From the case's GST choice and rate |
| `RFT.case_reference` | x_ar_refund_task.case_reference · String · read-only · From the Excel |
| `RFT.payee_name` | x_ar_refund_task.payee_name · String · read-only · From the Excel |
| `RFT.amount_not_sgd` | x_ar_refund_task.amount_not_sgd · String · read-only · From the Excel, free text (e.g. USD 31.20) |
| `RFT.state` | x_ar_refund_task.state · Choice · Set by AR on the task. Starts Open (AR-ii decision 5) |
| `RFT.assigned_to` | x_ar_refund_task.assigned_to · Reference → sys_user · AR team member working the task |

## Refund reason

| ID | ServiceNow |
|---|---|
| `LST-RFR` | List: x_ar_refund_reason · list view layout + list menu condition |
| `RP-RFR` | Record page (UI Builder) · x_ar_refund_reason |
| `HDR-RFR` | Record header: highlighted values of x_ar_refund_reason |
| `FRM-RFR` | Form view: x_ar_refund_reason (Default view) |

## Refund reason fields

| ID | ServiceNow |
|---|---|
| `RFR.ar_request` | x_ar_refund_reason.ar_request · Reference → x_ar_request · read-only |
| `RFR.row_number` | x_ar_refund_reason.row_number · Integer · read-only |
| `RFR.refund_reason` | x_ar_refund_reason.refund_reason · Choice · mandatory · Choices A, B, C and Others (placeholders until the client gives the list, AR-ii open question 1) |
| `RFR.cases_registered` | x_ar_refund_reason.cases_registered · Integer · mandatory · Whole number, at least 1. Portal help text: To indicate the volume of cases with the same refund reason |

## Payee and amount

| ID | ServiceNow |
|---|---|
| `LST-PYR` | List: x_ar_ar10_payee · list view layout + list menu condition |
| `RP-PYR` | Record page (UI Builder) · x_ar_ar10_payee |
| `HDR-PYR` | Record header: highlighted values of x_ar_ar10_payee |
| `FRM-PYR` | Form view: x_ar_ar10_payee (Default view) |

## Payee and amount fields

| ID | ServiceNow |
|---|---|
| `PYR.ar_request` | x_ar_ar10_payee.ar_request · Reference → x_ar_request · read-only |
| `PYR.row_number` | x_ar_ar10_payee.row_number · Integer · read-only |
| `PYR.payee_name` | x_ar_ar10_payee.payee_name · String · mandatory |
| `PYR.amount` | x_ar_ar10_payee.amount · Currency · mandatory · Positive, at most two decimals. Compared with the Excel as typed |
| `PYR.gst_option` | x_ar_ar10_payee.gst_option · Choice · D40: how the amount is given. Before GST: GST is added. No GST. Inclusive of GST: GST is worked out first, then subtracted |
| `PYR.gst_rate` | x_ar_ar10_payee.gst_rate · Choice · D40: picked by the user; not used for No GST |
| `PYR.amount_excl_gst` | x_ar_ar10_payee.amount_excl_gst · Currency · read-only · Calculated (D40) |
| `PYR.gst_amount` | x_ar_ar10_payee.gst_amount · Currency · read-only · Calculated, rounded to the cent (D40) |
| `PYR.total_amount` | x_ar_ar10_payee.total_amount · Currency · read-only · Calculated: amount (w/o GST) + GST |

## AR10 task

| ID | ServiceNow |
|---|---|
| `LST-PYT` | List: x_ar_ar10_task · list view layout + list menu condition |
| `RP-PYT` | Record page (UI Builder) · x_ar_ar10_task extends task |
| `HDR-PYT` | Record header: highlighted values of x_ar_ar10_task |
| `FRM-PYT` | Form view: x_ar_ar10_task (Default view) |

## AR10 task fields

| ID | ServiceNow |
|---|---|
| `PYT.number` | x_ar_ar10_task.number · String · read-only |
| `PYT.ar_request` | x_ar_ar10_task.ar_request · Reference → x_ar_request · read-only · Parent AR-x case |
| `PYT.row_number` | x_ar_ar10_task.row_number · Integer · read-only · Row of the Excel (1, 2, 3…) |
| `PYT.payee_name` | x_ar_ar10_task.payee_name · String · read-only · From the Excel; empty on journal rows |
| `PYT.amount` | x_ar_ar10_task.amount · Currency · read-only · From the Excel |
| `PYT.state` | x_ar_ar10_task.state · Choice · Set by AR on the task. Starts Open (AR-x decision 3) |
| `PYT.assigned_to` | x_ar_ar10_task.assigned_to · Reference → sys_user · AR team member working the task |

## Cost centre

| ID | ServiceNow |
|---|---|
| `LST-CCT` | List: x_ar_cost_centre · list view layout + list menu condition |
| `RP-CCT` | Record page (UI Builder) · x_ar_cost_centre |
| `HDR-CCT` | Record header: highlighted values of x_ar_cost_centre |
| `FRM-CCT` | Form view: x_ar_cost_centre (Default view) |

## Cost centre fields

| ID | ServiceNow |
|---|---|
| `CCT.code` | x_ar_cost_centre.code · String · mandatory |
| `CCT.name` | x_ar_cost_centre.name · String · mandatory |
| `CCT.department` | x_ar_cost_centre.department · Choice · mandatory |
| `CCT.active` | x_ar_cost_centre.active · True/False · Inactive records are not offered in forms (CCI decision 12) |

## Account code

| ID | ServiceNow |
|---|---|
| `LST-ACT` | List: x_ar_account_code · list view layout + list menu condition |
| `RP-ACT` | Record page (UI Builder) · x_ar_account_code |
| `HDR-ACT` | Record header: highlighted values of x_ar_account_code |
| `FRM-ACT` | Form view: x_ar_account_code (Default view) |

## Account code fields

| ID | ServiceNow |
|---|---|
| `ACT.code` | x_ar_account_code.code · String · mandatory |
| `ACT.description` | x_ar_account_code.description · String · mandatory |
| `ACT.gst_treatment` | x_ar_account_code.gst_treatment · Choice |
| `ACT.gst_code` | x_ar_account_code.gst_code · True/False · D41: offered as the account code of a GST amount. AR keeps the list; the officer picks one when coding |
| `ACT.active` | x_ar_account_code.active · True/False · Inactive records are not offered in forms (CCI decision 12) |

## Recon account

| ID | ServiceNow |
|---|---|
| `LST-RAC` | List: x_ar_recon_account · list view layout + list menu condition |
| `RP-RAC` | Record page (UI Builder) · x_ar_recon_account |
| `HDR-RAC` | Record header: highlighted values of x_ar_recon_account |
| `FRM-RAC` | Form view: x_ar_recon_account (Default view) |

## Recon account fields

| ID | ServiceNow |
|---|---|
| `RAC.account_name` | x_ar_recon_account.account_name · String · mandatory |
| `RAC.account_number` | x_ar_recon_account.account_number · String · mandatory |
| `RAC.account_type` | x_ar_recon_account.account_type · Choice · mandatory · Deposit account or Imprest account. AR-xi cases copy it to Deposit or imprest account |
| `RAC.recon_forms` | x_ar_recon_account.recon_forms · List · mandatory · Which forms are created for this account (AR-xi open question 9) |
| `RAC.department` | x_ar_recon_account.department · Choice · mandatory · Copied to the case's Requesting department |
| `RAC.assignment_group` | x_ar_recon_account.assignment_group · Reference → sys_user_group · mandatory · The case's assignment group (D37) |
| `RAC.processing_officer` | x_ar_recon_account.processing_officer · Reference → sys_user · Optional. Set: the case is assigned to this officer (state Assigned). Empty: Advanced Work Assignment routes the case within the assignment group (D37) |
| `RAC.active` | x_ar_recon_account.active · True/False · Only active accounts get cases and are offered on the forms (CCI decision 12) |

## Payment mode

| ID | ServiceNow |
|---|---|
| `LST-PMD` | List: x_ar_payment_mode · list view layout + list menu condition |
| `RP-PMD` | Record page (UI Builder) · x_ar_payment_mode |
| `HDR-PMD` | Record header: highlighted values of x_ar_payment_mode |
| `FRM-PMD` | Form view: x_ar_payment_mode (Default view) |

## Payment mode fields

| ID | ServiceNow |
|---|---|
| `PMD.bank_account` | x_ar_payment_mode.bank_account · Reference → x_ar_bank_account · mandatory |
| `PMD.name` | x_ar_payment_mode.name · String · mandatory · The code in the bank statement's transaction column for this payment mode, e.g. GIRO, FAST, CHQ, TT; a statement line matches it exactly, not case-sensitive (BSU decision 19) |
| `PMD.prefix` | x_ar_payment_mode.prefix · String · mandatory · Start of the Deposit ID, e.g. AAA |
| `PMD.suffix` | x_ar_payment_mode.suffix · String · mandatory · End of the Deposit ID |
| `PMD.account_code` | x_ar_payment_mode.account_code · Reference → x_ar_account_code · Optional. Active account codes (CCI decision 11). Purpose to be confirmed (BSU open question 11) |
| `PMD.cost_centre` | x_ar_payment_mode.cost_centre · Reference → x_ar_cost_centre · Optional. Active cost centres (CCI decision 11). Purpose to be confirmed (BSU open question 11) |
| `PMD.active` | x_ar_payment_mode.active · True/False · Inactive payment modes are not used for new uploads (CCI decision 12) |

## Invoice line

| ID | ServiceNow |
|---|---|
| `LST-IVL` | List: x_ar_invoice_line · list view layout + list menu condition |
| `RP-IVL` | Record page (UI Builder) · x_ar_invoice_line |
| `HDR-IVL` | Record header: highlighted values of x_ar_invoice_line |
| `FRM-IVL` | Form view: x_ar_invoice_line (Default view) |

## Invoice line fields

| ID | ServiceNow |
|---|---|
| `IVL.invoice` | x_ar_invoice_line.invoice · Reference → x_ar_invoice · read-only |
| `IVL.item_number` | x_ar_invoice_line.item_number · Integer · read-only |
| `IVL.description` | x_ar_invoice_line.description · String |
| `IVL.amount_excl_gst` | x_ar_invoice_line.amount_excl_gst · Currency · read-only |
| `IVL.account_code` | x_ar_invoice_line.account_code · Reference → x_ar_account_code · Active account codes. Copied from the billing line; AR may change it |
| `IVL.cost_centre` | x_ar_invoice_line.cost_centre · Reference → x_ar_cost_centre · Active cost centres. Copied from the billing line; AR may change it |
| `IVL.gst_rate` | x_ar_invoice_line.gst_rate · Choice · read-only · D40: from the billing line, the case or the billing schedule; empty when there is no GST |
| `IVL.gst_amount` | x_ar_invoice_line.gst_amount · Currency · read-only |
| `IVL.gst_coding` | x_ar_invoice_line.gst_coding · Choice · Owner, 2026-12-20: AR chooses per line. Separate GST tag: the GST part of a matched amount gets its own GL tag (GST account code and cost centre). In the line's tag: the GST stays in the line's tag, with the line's codes |
| `IVL.gst_account_code` | x_ar_invoice_line.gst_account_code · Reference → x_ar_account_code · Used when GST coding = Separate GST tag. Reference qualifier: active account codes marked GST code (D41); the officer decides. Suggested first: system property x_ar.gst_account_code |
| `IVL.gst_cost_centre` | x_ar_invoice_line.gst_cost_centre · Reference → x_ar_cost_centre · Used when GST coding = Separate GST tag. Default: the line's cost centre |
| `IVL.total_amount` | x_ar_invoice_line.total_amount · Currency · read-only |
| `IVL.billing_line` | x_ar_invoice_line.billing_line · Reference → x_ar_request_line · read-only |

## GL tag

| ID | ServiceNow |
|---|---|
| `LST-GLT` | List: x_ar_gl_tag · list view layout + list menu condition |
| `RP-GLT` | Record page (UI Builder) · x_ar_gl_tag |
| `HDR-GLT` | Record header: highlighted values of x_ar_gl_tag |
| `FRM-GLT` | Form view: x_ar_gl_tag (Default view) |

## GL tag fields

| ID | ServiceNow |
|---|---|
| `GLT.bank_statement` | x_ar_gl_tag.bank_statement · Reference → x_ar_bank_statement · mandatory · read-only |
| `GLT.allocation` | x_ar_gl_tag.allocation · Reference → x_ar_allocation · read-only · Empty for money coded without an allocation: a row AR added, or the unallocated part of the bank line (BSU decision 43) |
| `GLT.source_type` | x_ar_gl_tag.source_type · Choice · read-only |
| `GLT.invoice_line` | x_ar_gl_tag.invoice_line · Reference → x_ar_invoice_line · read-only |
| `GLT.collection_item` | x_ar_gl_tag.collection_item · Reference → x_ar_collection_item · read-only · AR-iii decision 27: replaces the AR3 row, AR4 row and AR5 case line references |
| `GLT.account_code` | x_ar_gl_tag.account_code · Reference → x_ar_account_code |
| `GLT.cost_centre` | x_ar_gl_tag.cost_centre · Reference → x_ar_cost_centre |
| `GLT.amount` | x_ar_gl_tag.amount · Currency |
| `GLT.state` | x_ar_gl_tag.state · Choice · read-only |
| `GLT.suggested_account_code` | x_ar_gl_tag.suggested_account_code · Reference → x_ar_account_code · read-only · BSU decision 43: the code from the AR form's row, the GST code suggested first, or the payment mode; kept beside the code the officer chose |
| `GLT.suggested_cost_centre` | x_ar_gl_tag.suggested_cost_centre · Reference → x_ar_cost_centre · read-only · BSU decision 43: as above |
| `GLT.edited` | x_ar_gl_tag.edited · True/False · read-only |
| `GLT.amend_reason` | x_ar_gl_tag.amend_reason · String (1000) · BSU decision 43: mandatory on Amend (UI policy on the amend form, checked again on Save); holds the latest reason. The audit history keeps every earlier reason and value |

## Collection item

| ID | ServiceNow |
|---|---|
| `LST-CLI` | List: x_ar_collection_item · list view layout + list menu condition |
| `RP-CLI` | Record page (UI Builder) · x_ar_collection_item extends task |
| `HDR-CLI` | Record header: highlighted values of x_ar_collection_item |
| `FRM-CLI` | Form view: x_ar_collection_item (Default view) |

## Collection item fields

| ID | ServiceNow |
|---|---|
| `CLI.number` | x_ar_collection_item.number · String · read-only |
| `CLI.ar_request` | x_ar_collection_item.ar_request · Reference → x_ar_request · read-only |
| `CLI.item_type` | x_ar_collection_item.item_type · Choice · read-only |
| `CLI.row_number` | x_ar_collection_item.row_number · Integer · read-only |
| `CLI.collection_type` | x_ar_collection_item.collection_type · Choice · read-only |
| `CLI.description` | x_ar_collection_item.description · String · read-only |
| `CLI.case_number` | x_ar_collection_item.case_number · String · read-only |
| `CLI.case_status` | x_ar_collection_item.case_status · Choice |
| `CLI.amount_entered` | x_ar_collection_item.amount_entered · Currency · read-only · As typed on the form (D40) |
| `CLI.gst_option` | x_ar_collection_item.gst_option · Choice · read-only · D40: how the amount is given. Before GST: GST is added. No GST. Inclusive of GST: GST is worked out first, then subtracted |
| `CLI.gst_rate` | x_ar_collection_item.gst_rate · Choice · read-only · D40: picked by the user; not used for No GST |
| `CLI.amount_excl_gst` | x_ar_collection_item.amount_excl_gst · Currency · read-only · Calculated (D40) |
| `CLI.gst_amount` | x_ar_collection_item.gst_amount · Currency · read-only · Calculated, rounded to the cent (D40) |
| `CLI.amount` | x_ar_collection_item.amount · Currency · read-only · The amount to collect, with GST; bank lines are allocated to it (D40) |
| `CLI.account_code` | x_ar_collection_item.account_code · Reference → x_ar_account_code |
| `CLI.account_code_other` | x_ar_collection_item.account_code_other · String |
| `CLI.cost_centre` | x_ar_collection_item.cost_centre · Reference → x_ar_cost_centre |
| `CLI.state` | x_ar_collection_item.state · Choice · Set by AR on the item. Starts Open. Matching never changes it |
| `CLI.assigned_to` | x_ar_collection_item.assigned_to · Reference → sys_user |

## Calculated columns

| ID | ServiceNow |
|---|---|
| `CLI.amount_due` | Stored column Amount due (BSU decision 39): amount − Applied allocations to the collection item |
| `CLI.item_label` | Calculated column Item: the item's Collection Type (AR-iii), Description (AR-iv) or Case Number (AR-v) |
| `DEP.coding_state` | Stored column Coding (BSU decision 38): Needs coding / Part coded / Coded, kept by the business rule on x_ar_gl_tag |
| `DEP.uncoded_amount` | Stored column Uncoded (BSU decision 38): amount − confirmed, fully coded GL tags |
| `DEP.gl_tag_count` | Calculated column GL tags (BSU decision 38): number of the line's GL tags that are not Removed |
| `BSU.lines_coded` | Calculated column Lines coded (BSU decision 38): xx/yy, lines with coding state Coded / lines with this Deposit ID |
| `INV.amount_due` | Calculated: amount − matched BSU deposits |
| `INV.payment_status` | Calculated: Unpaid / Part paid / Paid / Overdue |
| `DEP.unmatched_amount` | Calculated: amount − allocations − money coded without an allocation (BSU decision 42) |
| `DEP.match_state` | Calculated: Unmatched / Part matched / Matched; confirmed GL coding without an allocation counts as matched (BSU decision 42) |
| `CUS.open_ar` | RETIRED 2026-11-18 (CCI decision 20): Open AR column on the Customers list. Was: calculated sum of amount_due on issued invoices |
| `PYT.on_form` | Calculated column On the form (AR-x decision 2): Yes when a Payee and amount row of the same case has the same payee (case-insensitive, spaces trimmed) and amount; else No. A check for AR, nothing is changed automatically |
| `PYR.in_excel` | Calculated column In the Excel (AR-x decision 2): Yes when an AR10 task of the same case (from the Excel) has the same payee and amount; else No |
| `CUS.overdue` | Calculated: amount_due on issued invoices past due_date |
| `CON.status` | Calculated: Active / Not started / Ended from start and end dates (shells: Open) |
| `CON.line_count` | Calculated: number of billing lines filed under the contract |
| `BSU.department` | Dot-walk: bank_account.department |
| `BSU.deposit_total` | Calculated column "Total" (BSU decision 28): sum of the amounts of the bank lines with this Deposit ID |
| `DEPID-01` | Deposit ID page (BSU decision 28): UI Builder page in the workspace, parameter deposit_id; header Deposit ID, bank name, bank account, statement date; ribbon Total, Lines matched (xx/yy), Unmatched amount; tabs Lines (first), Suggested matches, Allocations, Details. Not a table: deposit_id is a field on x_ar_bank_statement; the page lists the lines with that deposit_id |
| `DEPID-DET` | Deposit ID page, Details tab: Deposit ID, Statement date, Bank name, Bank account, Payment mode, Upload (RITM), Uploaded (read-only, from the first line and its upload) |
| `RL-DEPID-LINES` | Deposit ID page, tab Lines (first): x_ar_bank_statement where deposit_id = the page's Deposit ID; columns Payer (opens the line), Reference, Amount, Unmatched, Match, and Match line (opens the line to match it on its own, BSU decision 21) |
| `WS-FUT` | Prototype marker only (BSU decision 29): Future badge on the tab and a banner saying the feature is a future enhancement, not in the first release. Not built in ServiceNow; the Suggested matches tabs (RL-DEP-SUG, RL-INV-SUG, RL-REQ-SUG, RL-DEPID-SUG) and their Match / Match total actions are deferred to a later release |
| `RL-DEPID-SUG` | Deposit ID page, tab Suggested matches: issued invoices and open Collections cases ranked against the Deposit ID's unmatched total (same signals as RL-DEP-SUG; suggestion only, D5), each with Match total |
| `RL-DEPID-ALC` | Deposit ID page, tab Allocations: the x_ar_allocation records of all its lines, with the Amount · Allocation value · Delta line (ALC-DELTA) |
| `BSU.lines_matched` | Calculated list column "Lines matched" (BSU decision 27): xx/yy, where yy = the x_ar_bank_statement records with bsu = this upload and xx = those fully matched (unmatched amount 0) |
| `BSU.unmatched_amount` | Calculated list column "Unmatched amount" (BSU decision 27): sum of the unmatched amount of this upload's bank lines (amount − allocation values) |
| `BSU.deposit_ids` | RETIRED 2026-11-23 (BSU decision 28: one row per Deposit ID). Was: Calculated list column (BSU decision 26): the distinct Deposit IDs of the x_ar_bank_statement records whose bsu = this upload (one per payment mode); list formatter or a string field filled by a business rule |
| `SCH.next_billing_date` | Calculated: first period on or after today without an invoice |
| `SCH.periods_due` | Calculated: periods up to today without an invoice |
| `BNK.last_statement` | Calculated: latest sc_req_item.statement_date for the account |
| `INV.aging` | Calculated (#10 E10.11): Current / 1–30 / 31–60 / 61–90 / 90+ days past the due date, for issued invoices with an amount due |
| `PMD.deposit_id_pattern` | Calculated for display: <prefix>-DDMMYY-<suffix> (BSU decision 18) |
| `PMD.bank_name` | Dot-walk: bank_account.bank (Bank name) |
| `PMD.bank_account_name` | Dot-walk: bank_account.account_name (Bank account name) |

## Related lists

| ID | ServiceNow |
|---|---|
| `RL-RAC-REQ` | Related list: x_ar_request where recon_account / bank_recon_account (D37: the AR-xi / AR-xvi cases created for the account; Number, Form, Request, State, Assigned to, Opened) = this recon account |
| `RL-REQ-RQL` | Related list: x_ar_request_line where ar_request = this ar request |
| `RL-REQ-INV` | Related list: x_ar_invoice where ar_request = this ar request |
| `RL-REQ-SCH` | Related list: x_ar_billing_schedule where contract (the case's contract; read-only on the case) = this ar request |
| `RL-CUS-BCT` | Related list: x_ar_billing_contact where customer = this customer |
| `RL-CUS-DOC` | Related list: x_ar_customer_document where customer = this customer |
| `RL-CUS-SCH` | Related list: x_ar_billing_schedule where customer = this customer |
| `RL-SCH-INV` | Related list: x_ar_invoice where billing_schedule = this billing schedule |
| `RL-CUS-CON` | Related list: x_ar_contract where customer = this customer |
| `RL-CUS-INV` | Related list: x_ar_invoice where customer = this customer |
| `RL-CUS-REQ` | Related list: x_ar_request where customer = this customer |
| `RL-CON-INV` | Related list: x_ar_invoice where contract = this contract |
| `RL-CON-REQ` | Related list: x_ar_request where contract = this contract |
| `RL-CON-RQL` | Related list: x_ar_request_line where contract = this contract |
| `RL-CON-SCH` | Related list: x_ar_billing_schedule where contract = this contract |
| `RL-INV-ALC` | Related list: x_ar_allocation where invoice = this invoice |
| `RL-DEP-ALC` | Related list: x_ar_allocation where deposit = this bsu deposit |
| `RL-REQ-ALC` | Related list: x_ar_allocation where request = this ar request |
| `RL-REQ-CTX` | Related list: x_ar_collection_tx where ar_request (RETIRED 2026-12-27, AR-iii decision 27: replaced by RL-REQ-CLI) = this ar request |
| `RL-REQ-CAL` | Related list: x_ar_collection_allocation where ar_request (RETIRED 2026-12-27, AR-iii decision 27: replaced by RL-REQ-CLI) = this ar request |
| `RL-REQ-C5L` | Related list: x_ar_collection_case_line where ar_request (RETIRED 2026-12-27, AR-iii decision 27: replaced by RL-REQ-CLI) = this ar request |
| `RL-REQ-RFT` | Related list: x_ar_refund_task where ar_request = this ar request |
| `RL-REQ-RFR` | Related list: x_ar_refund_reason where ar_request = this ar request |
| `RL-REQ-PYR` | Related list: x_ar_ar10_payee where ar_request = this ar request |
| `RL-REQ-PYT` | Related list: x_ar_ar10_task where ar_request = this ar request |
| `RL-CCT-CAL` | Related list: x_ar_collection_allocation where cost_centre (RETIRED 2026-12-27: replaced by RL-CCT-CLI) = this cost centre |
| `RL-INV-RQL` | Related list: x_ar_request_line where invoice (RETIRED 2026-12-20, CCI decision 26: replaced by RL-INV-IVL Invoice lines) = this invoice |
| `RL-BNK-PMD` | Related list: x_ar_payment_mode where bank_account = this bank account |
| `RL-ACT-CAL` | Related list: x_ar_collection_allocation where account_code (RETIRED 2026-12-27: replaced by RL-ACT-CLI) = this account code |
| `RL-BSU-DEP` | Related list: x_ar_bank_statement where bsu = this statement upload |
| `RL-BNK-BSU` | Related list: sc_req_item where bank_account = this bank account |
| `RL-BNK-DEP` | Related list: x_ar_bank_statement where bank_account = this bank account |
| `RL-DEP-GLT` | Related list: x_ar_gl_tag where bank_statement (tab Coding: GL tags, BSU decisions 38 and 40: and 43: review, Amend, unallocated money, Add row, Rebuild, Confirm coding) = this bsu deposit |
| `RL-REQ-CLI` | Related list: x_ar_collection_item where ar_request (tab Collection items, AR-iii decision 27) = this ar request |
| `RL-IVL-ALC` | Related list: x_ar_allocation where invoice_line (tab Allocations: what fills the line, BSU decision 39) = this invoice line |
| `RL-CLI-ALC` | Related list: x_ar_allocation where collection_item (tab Allocations, BSU decision 39) = this collection item |
| `RL-CCT-CLI` | Related list: x_ar_collection_item where cost_centre (collection items using it, AR-iii decision 27) = this cost centre |
| `RL-ACT-CLI` | Related list: x_ar_collection_item where account_code (collection items using it, AR-iii decision 27) = this account code |
| `RL-INV-IVL` | Related list: x_ar_invoice_line where invoice (tab Invoice lines, CCI decision 26) = this invoice |

## UI actions

| ID | ServiceNow |
|---|---|
| `UA-IVL-newalloc` | UI action: New allocation on the invoice line's Allocations tab (BSU decision 39): opens New allocation with the invoice and the line filled in |
| `UA-CLI-newalloc` | UI action: New allocation on the collection item's Allocations tab (BSU decision 39): opens New allocation with the case and the item filled in |
| `UA-CLI-save` | UI action: Save (update) on the collection item (AR-iii decision 27): State, Assigned to, Account Code, Other account code, Cost Centre |
| `UA-IVL-save` | UI action: Save (update) on the invoice line (CCI decision 26): Description, Account code, Cost centre, GST coding, GST account code, GST cost centre. Existing GL tags keep their codes until AR rebuilds them on the bank line |
| `UA-GLT-add` | UI action: Add row on the bank line's Coding tab (BSU decision 38): inserts an x_ar_gl_tag with source Added by AR, amount 0, no codes; AR enters the amount (taken from the unallocated part) and codes |
| `UA-GLT-rebuild` | UI action: Rebuild from matches on the bank line's Coding tab (BSU decision 38, changed by 43): updates the GL tags of the applied allocations from today's source lines, on the same records. Codes the officer chose stay; a row whose suggestion or amount changed goes back to Proposed. Tags with no allocation are not touched |
| `UA-ALC-amend` | UI action: Amend on an applied allocation (BSU decision 43; Allocations tabs and the allocation record): opens the allocation form filled with its values. AR may change the invoice line or collection item, the allocation value and the codes; the bank line is read-only; Reason for amendment is mandatory and the GL coding is confirmed again. Save updates the same x_ar_allocation and its x_ar_gl_tag records; this allocation's own money counts as free in the limits |
| `UA-GLT-amend` | UI action: Amend on a Confirmed GL tag (BSU decision 43, Coding tab): opens the row for editing: account code, cost centre, and the amount when it has no allocation |
| `UA-GLT-amendsave` | UI action: Save amendment on a GL tag (BSU decision 43): mandatory Reason for amendment; updates the same x_ar_gl_tag, which stays Confirmed; sys_audit keeps the old values. An amount can't be more than the tag's own amount plus the unallocated part |
| `UA-GLT-remove` | UI action: Remove on a GL tag with no allocation (BSU decision 43): state Removed, record kept; its money is unmatched again |
| `UA-GLT-confirm` | UI action: Confirm coding on the bank line's Coding tab (BSU decisions 38, 43): every GL tag with an account code and a cost centre becomes Confirmed; the unallocated part, when coded, becomes a Confirmed tag for its amount at that time. Rows without both codes stay Proposed and are reported. Nothing is confirmed while the rows add up to more than the bank line |
| `UA-DEP-setcoding` | UI action: Set coding on the Coding review list (BSU decision 38): one account code and cost centre (active master data) applied to the unallocated part (Proposed GL tag) of every bank line in the list as filtered and searched; state Proposed. List action (declarative action on the list) with a modal for the two references |
| `UA-PT-addrefund` | UI action: AR-ii: Add More in the Reason for Refund multi-row set (max 5 rows, AR-ii decision 3) |
| `UA-RFT-save` | UI action: Save (update) on the AR2 task: State, Assigned to |
| `UA-PYT-save` | UI action: Save (update) on the AR10 task: State, Assigned to |
| `UA-PT-addpayee` | UI action: AR-x: + Add row in the Payee and amount multi-row set (max 99) |
| `UA-PT-xlsample` | UI action: Demo only: Use sample file, fills the Excel upload with the template's sample rows (not built in ServiceNow) |
| `UA-PT-xltemplate` | UI action: Download template: link to the blank Excel template (catalog item attachment or knowledge article) |
| `UA-PT-addcase` | UI action: Collections AR-v Seized Monies / Restitution: + Add row in Case lines (multi-row set, max 99) |
| `UA-PT-addcol` | UI action: Collections AR-iii: + Add row in Total number of collections for the day (multi-row set, max 99) |
| `UA-PT-addalloc` | UI action: Collections AR-iv: + Add row in Amount for Each Account Code (multi-row set, max 10) |
| `UA-REQ-assign` | UI action: Assign to me → assigned_to = current user (assignment_group kept, default Accounts Receivable); New → Work in progress. One of only two case actions with Save (AR-00, 2026-11-16) |
| `UA-REQ-info` | UI action: RETIRED 2026-11-16 (AR-00: case actions are Assign to me and Save; state via the State dropdown): Request info. AR sets State = Awaiting requestor information (optional Substate) and posts an additional comment |
| `UA-REQ-reject` | UI action: RETIRED 2026-11-16 (AR-00: case actions are Assign to me and Save; state via the State dropdown): Reject. AR sets State = Closed incomplete or Cancelled and posts an additional comment |
| `UA-REQ-linkctr` | UI action: RETIRED 2026-11-16 (AR-00: case actions are Assign to me and Save; state via the State dropdown): Link contract (AR-ix). AR sets Contract on the case and Saves; a before-update business rule sets customer from the contract |
| `UA-REQ-giroadd` | UI action: RETIRED 2026-11-12 (AR-ix decision 11): Activate GIRO. AR now updates GIRO on the contract record and uses Complete (UA-REQ-girocomplete) |
| `UA-REQ-giroremove` | UI action: RETIRED 2026-11-12 (AR-ix decision 11): Remove GIRO. AR now updates GIRO on the contract record and uses Complete (UA-REQ-girocomplete) |
| `UA-REQ-girocomplete` | UI action: RETIRED 2026-11-16 (AR-00: case actions are Assign to me and Save; state via the State dropdown): Complete (AR-ix). AR sets State = Closed complete |
| `UA-REQ-link` | UI action: RETIRED 2026-11-17 (D31): AR sets up customers, contracts and documents by hand and links the case with Link Customer Reference / Link Contract Reference. Was: Link to customer → creates or links x_ar_customer; links the existing contract, creates the new contract, or finds/creates the department's no-contract shell; sets contract on every billing line; writes the bill-to to the contract (and the department default contact if none); files documents to x_ar_customer_document (D10, D15, D16) |
| `UA-SCH-raise` | UI action: RETIRED 2026-11-16 (D12 amended): Raise invoice. Draft invoices now come from the daily scheduled job JOB-DAILYINV |
| `UA-SCH-save` | UI action: Save (update) |
| `UA-BCT-save` | UI action: Save (update) |
| `UA-BCT-new` | UI action: New (list action) |
| `UA-BCT-insert` | UI action: Submit (insert); several contacts per customer and department allowed (CCI decision 15, D11 amended) |
| `UA-CUS-newcontact` | UI action: Add billing contact → new billing contact form with customer prefilled |
| `UA-RQL-invoice` | UI action: RETIRED 2026-11-16 (CCI decision 8): Create invoice on a one-off line. The 1st invoice is generated when the AR-i case is set to Closed complete |
| `UA-RQL-schedule` | UI action: RETIRED 2026-11-16 (CCI decision 8): Set up billing schedule on a recurring line. AR creates the schedule on the contract (New billing schedule) and picks the AR-i case |
| `UA-RQL-save` | UI action: Save (update, while the AR-i case is open; GST amount and total recalculated) |
| `UA-REQ-addline` | UI action: Add in the AR-i case's Billing lines tab (CCI decision 24): new x_ar_request_line with ar_request = the case and contract = the case's contract (empty until Link Contract Reference is set; the Link business rule then sets it). Item number = next in the case |
| `UA-REQ-addschedule` | UI action: Add in the AR-i case's Billing schedule tab (CCI decision 24): new x_ar_billing_schedule with contract = the case's contract, source_request = the case, and the case's invoice description, amount per period, Monthly, first billing date on the next cycle day, last billing date = contract end. Without a contract: message Set Link Contract Reference first |
| `UA-CON-addschedule` | UI action: Add in the contract's Billing schedule tab (CCI decision 24; was New billing schedule): same as the header action New billing schedule |
| `UA-REQ-geninv` | UI action: Generate invoice (CCI decision 23): beside Save on every AR-i case, any state. Saves the form, then drafts one x_ar_invoice for the case (customer and contract from the Link section; error if either is empty): short_description = case short_description, amount = total of the case's billing lines with GST, or the Invoice details amount per period with its GST when there are none (D40), invoice_date today, due = invoice date + contract payment terms. Each click makes a new draft. AR reviews it, sets Approval date and issues it |
| `UA-PT-newcust` | UI action: Portal: Add as new customer (sets new_customer = true, copies the search text into the name) |
| `UA-PT-additem` | UI action: Portal: Add item (row in the Billing line items multi-row variable set); Remove deletes a row |
| `UA-PT-addline` | UI action: RETIRED 2026-11-12: Add one-off / recurring line; the request has one billing event from the invoice details (PT-37) |
| `UA-REQ-post` | UI action: Post work note / additional comment to the activity stream |
| `UA-REQ-save` | UI action: Save (update). On x_ar_request also: state change journalled (system note); substate cleared unless state = Awaiting requestor information; AR-ix contract change sets customer from the contract; AR-i set to Closed complete generates the 1st invoice as a draft for each line without one (blocked until customer and contract are linked; CCI decision 8) |
| `UA-REQ-insert` | UI action: Save (insert) of a workspace-created case (D35): checks the form's mandatory fields and file types, then creates the case (business rule: opened_by = AR officer, requester name / email from requested_for, short_description); opens it |
| `UA-REQ-newarxvi` | UI action: New (list action on All AR-xvi, D35): opens a new x_ar_request form, view ar_xvi, with ar_form = AR-xvi, state = New, assignment group Accounts Receivable. Same build pattern as UA-REQ-newarxi |
| `UA-REQ-newarxi` | UI action: New (list action on All AR-xi, D35): opens a new x_ar_request form, view ar_xi, with ar_form = AR-xi, state = New, assignment group Accounts Receivable. In the build: a list UI action / workspace declarative action that opens the form with these values (URL or template) |
| `UA-INV-issue` | UI action: Issue invoice (saves the form first) → state = Issued; blocked until approval_date is set (every invoice, CCI decision 9); posts a comment to the requester on the linked AR request |
| `UA-INV-cancel` | UI action: Cancel invoice → only when no BSU deposit is matched |
| `UA-INV-save` | UI action: Save (update, draft only) |
| `UA-DEP-match` | UI action: RETIRED 2026-11-18 (BSU decision 21: matching moved to standard record tabs). Was: Match to invoice → opens the invoice finder for this deposit |
| `UA-DEP-find` | UI action: RETIRED 2026-11-18 (BSU decision 21: matching moved to standard record tabs). Was: Find invoice → opens the invoice finder |
| `UA-DEP-confirm` | UI action: RETIRED 2026-11-18 (BSU decision 21: matching moved to standard record tabs). Was: Confirm match → inserts x_ar_allocation records (manual), with invoice or, for a Collections case, request set (D29) |
| `UA-DEP-remove` | UI action: Remove match (header action on the deposit, shown when it has allocations) → asks to confirm (Confirm: remove all matches / Keep), then deletes all the deposit's allocations (BSU decision 35) |
| `UA-ALC-remove` | UI action: Remove on one allocation row (BSU decision 35): on the bank line, invoice, Collections case and Deposit ID page Allocations tabs. First click asks Confirm remove / Keep; confirm deletes that one allocation record only and recalculates the line's match state (Part matched / Unmatched) and the target's open amount. Other allocations stay. Accepted allocations only |
| `UA-DEPID-match` | UI action: Match total (row action on the Deposit ID page's Suggested matches, BSU decision 28) → opens a confirm dialog with the split: one x_ar_allocation per bank line with an unmatched amount, allocation value = the line's unmatched amount, in line order, up to the target's amount due |
| `UA-DEPID-confirm` | UI action: Confirm dialog of Match total (BSU decision 28): lists Payer, Reference and Allocation value per line and the total; Match inserts the allocations (manual, D5), Cancel closes |
| `UA-SUG-match` | UI action: Match (row action on Suggested matches / Suggested BSU deposits, BSU decisions 21–22) → opens the New allocation form with the deposit and the invoice / case filled and Allocation value prefilled with the smaller of the deposit's unmatched amount and the target's amount due; AR confirms or changes it and saves (UA-ALC-insert). Exception set from what is left (Exact, Short pay, Overpayment, Multi-invoice) |
| `UA-DEP-newalloc` | UI action: New allocation (was New, BSU decision 36) on the deposit's Allocations tab (BSU decision 21) → New allocation form with BSU deposit prefilled; AR picks an invoice or a Collection case and may change the amount |
| `UA-INV-newalloc` | UI action: New allocation (was New, BSU decision 36) on the invoice's Allocations tab (BSU decision 21) → New allocation form with Invoice prefilled; AR picks the BSU deposit |
| `UA-REQ-newalloc` | UI action: New allocation (was New, BSU decision 36) on the Collections case's BSU deposits matched tab (BSU decision 21, D29) → New allocation form with Collection case prefilled; AR picks the BSU deposit |
| `UA-ALC-insert` | UI action: Submit (insert) of x_ar_allocation (BSU decision 21; coding BSU decision 40): exactly one of invoice or request; amount empty = default (smaller of deposit unmatched and target due); blocked above either; blocked until GL coding is confirmed and every coding row has an account code and a cost centre; Save writes GL tags Confirmed with the codes AR chose; returns to the record it was opened from |
| `UA-DEP-export` | UI action: RETIRED 2026-11-18 (BSU decision 21: matching moved to standard record tabs). Was: Export matches to CSV |
| `UA-BSU-new` | UI action: New (list action on Statement uploads): opens the upload form (catalog item Bank statement upload) |
| `UA-BSU-save` | UI action: Save to bank statements → submits the catalog item: creates the RITM (sc_req_item, one per bank account per day); a flow parses the CSV with the bank's template, inserts one x_ar_bank_statement row per deposit referencing the RITM, and closes the RITM complete; then opens the bank statement lines of that RITM (list of x_ar_bank_statement where bsu = the RITM; BSU decision 23) |
| `UA-BSU-sample` | UI action: Demo only: generate a sample CSV in the bank's layout |
| `UA-BNK-upload` | UI action: Upload statement → opens the BSU page for this account |
| `UA-CUS-save` | UI action: Save (update) |
| `UA-CON-save` | UI action: Save (update) |
| `UA-BNK-save` | UI action: Save (update) |
| `UA-RAC-new` | UI action: New (list action) on Recon accounts (D37) |
| `UA-RAC-insert` | UI action: Submit (insert) |
| `UA-RAC-save` | UI action: Save (update) |
| `UA-CUS-new` | UI action: New (list action) |
| `UA-CON-new` | UI action: New (list action) |
| `UA-CCT-new` | UI action: New (list action) |
| `UA-INV-pdf` | UI action: Print or save as PDF: opens the invoice document for printing (in ServiceNow: download the generated PDF attachment) |
| `UA-BNK-newmode` | UI action: New payment mode (on the bank account): opens a new payment mode with the bank account filled in |
| `UA-PMD-new` | UI action: New (list action) |
| `UA-PMD-insert` | UI action: Submit (insert) |
| `UA-PMD-save` | UI action: Save (update) |
| `UA-RQL-newrel` | UI action: Add on the contract's Billing lines tab (#10 E10.7; label Add, CCI decision 24): new billing line with the contract filled in, no AR request |
| `UA-INV-newrel` | UI action: New invoice on the contract's Invoices tab (#10 E10.10, CCI decision 14): draft invoice with customer and contract filled in |
| `UA-BCT-newrel` | UI action: Add billing contact on the customer's Billing contacts tab |
| `UA-INV-insert` | UI action: Submit (insert) |
| `UA-RQL-insert` | UI action: Submit (insert) |
| `UA-DOC-new` | UI action: New (list action): AR files a customer document by hand (D31) |
| `UA-DOC-insert` | UI action: Submit (insert) |
| `UA-DOC-save` | UI action: Save (update) |
| `UA-ACT-new` | UI action: New (list action) |
| `UA-CCT-save` | UI action: Save (update) |
| `UA-CCT-insert` | UI action: Submit (insert) |
| `UA-ACT-save` | UI action: Save (update) |
| `UA-ACT-insert` | UI action: Submit (insert) |
| `UA-BNK-new` | UI action: New (list action) |
| `UA-CUS-insert` | UI action: Submit (insert) |
| `UA-CON-insert` | UI action: Submit (insert) |
| `UA-SCH-insert` | UI action: Submit (insert) of a billing schedule created from the contract (CCI decision 8) |
| `UA-BNK-insert` | UI action: Submit (insert) |
| `UA-CON-newschedule` | UI action: New billing schedule (contract record, CCI decision 8) → new x_ar_billing_schedule form with contract (and customer) prefilled; AR sets the 2nd invoice's date as first billing date and picks the AR-i case (source_request) |
| `UA-CUS-newcontract` | UI action: New contract → new contract form with customer prefilled |

