# ServiceNow build mapping

Generated from `js/schema.js` by `node tools/mapping.mjs`. Edit the schema, not this file's table sections.
Every screen element in the prototype carries the same references (turn on **Show IDs** in the demo bar).

Scope: `x_ar` is a placeholder for the real application scope (for example `x_1234_ar`).
All tables are **custom tables in the scoped app**, except that each customer references the platform **`core_company`** table for its name (D26). No CSM or Contract Management tables are used.

## Personas and roles

| Persona | Role | Experience | Access |
|---|---|---|---|
| Accounts receivable team | `x_ar.ar_team` | Receivables Workspace (UI Builder, configurable workspace) | Read/write all AR tables; works AR request cases, issues invoices, uploads bank statements (BSU), matches BSU deposits to invoices. |
| Company project team | `x_ar.project_team` | Service Portal / Employee Center | Submit AR forms (record producers AR-i … AR-xvi) and read/comment on their own AR requests. Read customers, contracts, billing contacts and which customer documents are on file. No workspace access. |

## Tables

### Company — `core_company`

**Existing platform table, not created by the app** (D26). The app only references it: `x_ar_customer.company` points here and the customer name is dot-walked from `company.name`. The app does not create or edit companies (open question MDM-5).

| Column | Label | Type | Notes |
|---|---|---|---|
| `name` | Name | String | Mandatory |

### Customer — `x_ar_customer`

Custom customer master (not CSM customer_account). Each customer references one core_company record; the customer name is **dot-walked** from `company.name` and not stored on this table (D26). Make `company` the table's display field so references to a customer show the company name. UEN, address and the other details stay on this table. Documents and per-department billing contacts hang off the customer (D10, D11).

| Column | Label | Type | Notes |
|---|---|---|---|
| `company` | Company | Reference | → `core_company`. Mandatory. The core_company record for this customer. One customer per company. Display field of the table |
| `company.name` | Customer name | String | Read-only on form. Dot-walked from company.name (core_company); not a column on this table (D26) |
| `uen` | UEN (company registration no.) | String |  |
| `parent_group` | Parent group | String |  |
| `registered_address` | Registered address | String (1000) |  |
| `agency_type` | Agency type | Choice | Choices: M, SB, PV. Master data; AR copies it by hand from the AR-i that set the customer up (D23 as amended by D31) |
| `vag` | V@G | Choice | Choices: Yes (`yes`), No (`no`). Shown when Agency type = SB (UI policy). Only for Agency type SB (AR-i decision 42) |
| `vag_sub_bu` | V@G sub-BU | String | Shown when V@G = Yes (UI policy) |
| `poc_name` | POC name | String |  |
| `poc_email` | POC email | String |  |
| `bank_names` | Names seen on bank statements | String (1000) | Comma-separated. Used to rank invoices in the invoice finder. |
| `notes` | Notes for AR | String (4000) |  |
| `active` | Active | True/False | Master data never gets deleted (CCI decision 12): inactive records stay for history and are not offered in forms or reference fields. Default: true |

### Contract — `x_ar_contract`

Custom contract table (not ast_contract). Every record has a system Contract ID (CTR…); Contract category Contract or No contract (D15 amended). GIRO is a contract status that AR updates manually from the AR-ix case (D21, AR-ix decision 11). Middle of the billing hierarchy customer › contract › billing lines › invoices (D15). Holds the bill-to person (D16) and billing terms. A no-contract shell (contract_type = shell, one per customer + department) holds billing that has no contract.

| Column | Label | Type | Notes |
|---|---|---|---|
| `contract_id` | Contract ID | String | Read-only on form. System contract ID, auto-numbered for every record, Contract or No contract (CCI, 2026-11-16) |
| `contract_type` | Contract category | Choice | Choices: Contract (`contract`), No contract (`shell`). Mandatory. Contract or No contract (D15 amended 2026-11-16: a customer can have several No contract records) |
| `number` | Contract number | String | The customer's contract number. Mandatory when Contract category = Contract |
| `contract_category` | Contract type | Choice | Choices: Recurring (`recurring`), Ad-hoc (`ad_hoc`). Recurring or Ad-hoc |
| `customer` | Customer | Reference | → `x_ar_customer`. Mandatory |
| `department` | Department | Choice | Choices: Engineering, Marine, Digital, Infrastructure, Energy, Facilities, Logistics, Healthcare, Environmental, Rail, Advisory. Owning department |
| `contract_owners` | Contract owner | List | → `sys_user` (users with x_ar.project_team). Project team users who can pick this contract on an AR-ix even when it belongs to another department (List of sys_user, several owners; CCI decision 10, E8.5) |
| `reference_number` | Contract reference number | String |  |
| `po_number` | Contract PO number | String |  |
| `short_description` | Contract title | String | Mandatory |
| `billing_type` | Billing | Choice | Choices: Monthly, Milestone, Annual, Time & materials, Per PO |
| `contract_value` | Contract value (SGD) | Currency |  |
| `start_date` | Contract start date | Date |  |
| `end_date` | Contract end date | Date |  |
| `payment_terms` | Payment terms (days) | Integer |  |
| `lpi_applicable` | LPI applicable | True/False | Late payment interest is charged on overdue invoices under this contract |
| `lpi_min_rate` | Minimum LPI rate (%) | Decimal | Mandatory when LPI applicable. % per annum; must not exceed the LPI rate |
| `lpi_rate` | LPI rate (%) | Decimal | Mandatory when LPI applicable. % per annum |
| `billing_cycle` | Contract billing cycle | Choice | Choices: 1st of the month (`first`), 15th of the month (`fifteenth`), Others (`others`) |
| `billing_cycle_other` | Suggested billing cycle | String | Shown when Contract billing cycle = Others (UI policy) |
| `preferred_invoice_date` | Preferred invoice billing date | Date |  |
| `payment_terms_choice` | Payment terms | Choice | Choices: 30 days (`30`), Others (`others`). 30 days sets terms (days) = 30 |
| `payment_terms_other` | Other payment terms | String | Shown when Payment terms = Others (UI policy) |
| `proration` | Proration | Choice | Choices: Yes (`yes`), No (`no`). Yes: the first and last period of each recurring billing schedule use the proration amounts |
| `proration_first` | Proration for 1st month | Currency | Shown when Proration = Yes (UI policy) |
| `proration_last` | Proration for last month | Currency | Shown when Proration = Yes (UI policy) |
| `type_of_billing` | Type of billing | Choice | Choices: General (`general`), Rental (`rental`), Carpark (`carpark`), Courses (`courses`), 5, 6 |
| `giro_status` | GIRO status | Choice | Choices: Active (`active`), Not active (`none`). Updated by AR on the contract from the AR-ix case (manual, AR-ix decision 11). At most one active GIRO per contract (D21) |
| `giro_case` | Active GIRO case | Reference | → `x_ar_request`. AR links the AR-ix case whose GIRO is active (reference qualifier: ar_form = AR-ix, giro_type = Add GIRO and contract = this contract). Mandatory when GIRO status is Active; cleared when Not active |
| `bill_to_name` | Bill-to person | String |  |
| `bill_to_email` | Bill-to email | String |  |
| `bill_to_phone` | Bill-to phone | String |  |
| `bill_to_address` | Billing address | String (1000) |  |
| `notes` | Notes | String (4000) |  |

### Billing contact — `x_ar_billing_contact`

The department's usual bill-to person at a customer (D11): unique per customer + department. Used to prefill the bill-to on a new contract or shell; the bill-to used for invoicing is on the contract (D16).

| Column | Label | Type | Notes |
|---|---|---|---|
| `customer` | Customer | Reference | → `x_ar_customer`. Mandatory |
| `requestor` | Requestor | Reference | → `sys_user` (users with x_ar.project_team). Project-team user who gave this contact (#10 E10.1, CCI decision 15) |
| `department` | Department | Choice | Choices: Engineering, Marine, Digital, Infrastructure, Energy, Facilities, Logistics, Healthcare, Environmental, Rail, Advisory. Mandatory |
| `contact_name` | Bill-to person | String | Mandatory |
| `email` | Email | String | Mandatory |
| `phone` | Phone | String |  |
| `billing_address` | Billing address | String (1000) |  |
| `source_request` | From AR request | Reference | → `x_ar_request`. Read-only on form |
| `active` | Active | True/False | Master data never gets deleted (CCI decision 12): inactive records stay for history and are not offered in forms or reference fields. Default: true |

### Customer document — `x_ar_customer_document`

Documents supplied once per customer (D10). The file itself is a sys_attachment on this record. Number prefix: `DOC`.

| Column | Label | Type | Notes |
|---|---|---|---|
| `number` | Number | String | Read-only on form |
| `customer` | Customer | Reference | → `x_ar_customer`. Read-only on form |
| `requestor` | Requestor | Reference | → `sys_user` (users with x_ar.project_team). Project-team user who gave this document (#10 E10.2, CCI decision 15) |
| `document_type` | Document type | Choice | Choices: Signed contract / PO (`contract`), Company registration (ACRA / UEN) (`acra`), Billing contact & address form (`billing_form`). Read-only on form |
| `file_name` | File | String | Read-only on form |
| `contract` | Contract | Reference | → `x_ar_contract`. Read-only on form. For signed contract / PO |
| `department` | Department | Choice | Choices: Engineering, Marine, Digital, Infrastructure, Energy, Facilities, Logistics, Healthcare, Environmental, Rail, Advisory. Read-only on form. For billing contact & address forms |
| `source_request` | From AR request | Reference | → `x_ar_request`. Read-only on form |
| `received_on` | Received | Date | Read-only on form |

### AR request — `x_ar_request` (extends `task`)

Case raised by the project team through an AR form record producer (AR-i … AR-xvi). Extends Task for assignment, SLAs and the activity stream. Number prefix: `ARQ`.

| Column | Label | Type | Notes |
|---|---|---|---|
| `number` | Number | String | Read-only on form |
| `state` | State | Choice | Choices: New (`new`), Assigned (`assigned`), Work in progress (`work_in_progress`), Awaiting requestor information (`awaiting_requestor_info`), Closed complete (`closed_complete`), Closed incomplete (`closed_incomplete`), Cancelled (`cancelled`). Mandatory. Set by AR with the dropdown on the case and Save (AR-00 decision, 2026-11-16). Assign to me moves New to Work in progress; a portal reply moves Awaiting requestor information to Work in progress. AR-xi / AR-xvi only: Assigned (New → Assigned when an officer is set, then the officer moves it to Work in progress; AR-xi decision 9) |
| `substate` | Substate | Choice | Choices: Awaiting input (`awaiting_input`), Awaiting comment (`awaiting_comment`). Shown when State = Awaiting requestor information (UI policy). Only for Awaiting requestor information; optional; cleared when the state changes. AR only (not shown on the portal) |
| `opened_by` | Requested by | Reference | → `sys_user`. Read-only on form |
| `ar_form` | AR form | Choice | Choices: AR-i New AR request (`AR-i`), AR-ii Refund request (`AR-ii`), AR-vi To be defined (`AR-vi`), AR-vii To be defined (`AR-vii`), AR-viii To be defined (`AR-viii`), AR-ix GIRO authorisation (`AR-ix`), AR-x Refund (payment / journal) (`AR-x`), AR-xi Deposit / imprest account reconciliation (`AR-xi`), AR-xii To be defined (`AR-xii`), AR-xiii Imprest account recoup (`AR-xiii`), AR-xiv Imprest account reconcile (`AR-xiv`), AR-xv To be defined (`AR-xv`), AR-xvi Bank reconciliation (`AR-xvi`), Collections (AR-iii, AR-iv, AR-v) (`COL`). Read-only on form. Collections cases: COL, with the type in collection_type (D30) |
| `urgent_explanation` | Please provide an explanation on why this is an urgent request. | String (4000) | AR-ii (#13): free text, optional, always shown (AR-ii decision 4); portal help text: To explain why this request is urgent. AR-x (#14): shown and mandatory only when Expedited = Yes (UI policy; AR-x decision 4). AR-xiii: the same (AR-xiii decision 13) |
| `expedited` | Expedited | Choice | Choices: Yes (`yes`), No (`no`). Shown when AR form is AR-x Refund (payment / journal), AR-xiii Imprest account recoup (UI policy). AR-x (#14): Yes / No, default No. Yes shows the urgent explanation, mandatory (AR-x decision 4). AR-xiii: the last section, with the supervisor approval message and attachment; Yes shows the urgent explanation and the supervisor approval, both mandatory (AR-xiii decision 13) |
| `acknowledgement` | I confirm the information above is correct. | True/False | Shown when AR form is AR-x Refund (payment / journal), AR-xiii Imprest account recoup, AR-xiv Imprest account reconcile (UI policy). AR-x (#14): acknowledgement checkbox, optional (AR-x decision 5). Wording is a placeholder (AR-x open question 2). AR-xiii and AR-xiv: same checkbox at the end of the form, optional |
| `remarks` | Remarks | String (4000) | Optional free text. Collections: section 4. Remarks, every type, before Supporting Documents (AR-iii decision 22, #12). AR-x: section 4. Remarks (#14). Workspace-created forms: Internal review, AR only (AR-xi decision 4) |
| `imprest_account` | Imprest account | Choice | Choices: Imprest account A (`A`), Imprest account B (`B`), Imprest account C (`C`). Shown when AR form is AR-xiii Imprest account recoup, AR-xiv Imprest account reconcile (UI policy). AR-xiii and AR-xiv. Mandatory dropdown; options unchanged (placeholders A / B / C). How the list is maintained: AR-xiii open question 2 |
| `recoupment_period_from` | Recoupment period (from) | Date | Shown when AR form = AR-xiii Imprest account recoup (UI policy). AR-xiii. Mandatory (AR-xiii decision 11) |
| `recoupment_period_to` | Recoupment period (to) | Date | Shown when AR form = AR-xiii Imprest account recoup (UI policy). AR-xiii. Mandatory, not before Recoupment period (from) (AR-xiii decision 11) |
| `doc_supervisor_approval` | Supervisor approval | Attachment | Shown when Expedited = Yes (UI policy). AR-xiii. Shown and mandatory when Expedited = Yes (AR-xiii decision 13) |
| `reconcile_month` | Month / year of reconcile | Month | Shown when AR form = AR-xiv Imprest account reconcile (UI policy). AR-xiv. Mandatory month and year. ServiceNow: Date variable stored as the 1st of the month, shown as MM/YYYY, or two Choice variables Month and Year (AR-xiv open question 3) |
| `doc_cashbook` | Cashbook (PDF) | Attachment | Shown when AR form = AR-xiv Imprest account reconcile (UI policy). AR-xiv. Mandatory, PDF only (AR-xiv decision 3) |
| `doc_bank_recon` | Bank recon statement (PDF) | Attachment | Shown when AR form = AR-xiv Imprest account reconcile (UI policy). AR-xiv. Shown and mandatory only when the requesting department is SPS (RECON_SPS_DEPTS), PDF only (AR-xiv decision 3) |
| `doc_bank_statement` | Bank statement (PDF) | Attachment | Shown when AR form = AR-xiv Imprest account reconcile (UI policy). AR-xiv. Mandatory, PDF only (AR-xiv decision 3) |
| `requested_for` | Requester | Reference | → `sys_user` (users with x_ar.project_team). Shown when AR form is AR-xi Deposit / imprest account reconciliation, AR-xvi Bank reconciliation (UI policy). Workspace-created forms (D35). Mandatory on Save; AR picks the requester (project team users). Blank on auto-created cases until the officer selects one (AR-xi decision 12). Saving copies the user's name and email to requester_name / requester_email and fills Requesting department from the user (changeable). The requester sees the case in My requests |
| `recon_date` | Recon date | Date | Shown when AR form = AR-xvi Bank reconciliation (UI policy). AR-xvi. Mandatory. Auto-created cases: last day of the period (D37) |
| `recon_period` | Recon period | Month | Shown when AR form = AR-xi Deposit / imprest account reconciliation (UI policy). AR-xi (replaces Recon date, AR-xi decision 8). Mandatory month and year. ServiceNow: Date stored as the 1st of the month, shown as MM/YYYY. Auto-created cases: the period the job runs for (D37) |
| `recon_description` | Description | String (4000) | Shown when AR form is AR-xi Deposit / imprest account reconciliation, AR-xvi Bank reconciliation (UI policy). Workspace-created forms (D35). Mandatory free text |
| `recon_account_type` | Deposit or imprest account | Choice | Choices: Deposit account (`deposit`), Imprest account (`imprest`). Shown when AR form = AR-xi Deposit / imprest account reconciliation (UI policy). AR-xi. Mandatory. Decides the attachments shown (AR-xi decision 3). Label a placeholder (AR-xi open question 1) |
| `recon_account` | Account | Reference | → `x_ar_recon_account`. Shown when AR form = AR-xi Deposit / imprest account reconciliation (UI policy). AR-xi. Mandatory. Reference qualifier: active Recon accounts tagged AR-xi of the chosen account type (D37). Read-only on auto-created cases (AR-xi decision 11) |
| `doc_gl_activity_report` | GL activity report | Attachment | Shown when Deposit or imprest account = Deposit account (UI policy). AR-xi Deposit account. Optional (AR-xi open question 3) |
| `doc_deposit_recon_pdf` | Deposit recon statement (PDF) | Attachment | Shown when Deposit or imprest account = Deposit account (UI policy). AR-xi Deposit account. Optional, PDF only (AR-xi open question 3) |
| `doc_deposit_recon_excel` | Deposit recon statement (Excel) | Attachment | Shown when Deposit or imprest account = Deposit account (UI policy). AR-xi Deposit account. Optional, xlsx / xls (AR-xi open question 3) |
| `doc_cashbook_recon_statement` | Cash book recon statement (PDF / Excel) | Attachment | Shown when Deposit or imprest account = Imprest account (UI policy). AR-xi Imprest account. Optional; one file, PDF or Excel (AR-xi open question 3) |
| `doc_bank_recon_imprest` | Bank recon statement (PDF / Excel) | Attachment | Shown when Deposit or imprest account = Imprest account (UI policy). AR-xi Imprest account. Optional; one file, PDF or Excel (AR-xi open question 3) |
| `doc_bank_statement_imprest` | Bank statement | Attachment | Shown when Deposit or imprest account = Imprest account (UI policy). AR-xi Imprest account. Optional (AR-xi open question 3) |
| `bank_recon_account` | Bank account | Reference | → `x_ar_recon_account`. Shown when AR form = AR-xvi Bank reconciliation (UI policy). AR-xvi. Mandatory. Reference qualifier: active Recon accounts tagged AR-xvi (D37). Read-only on auto-created cases (AR-xvi decision 7) |
| `doc_control_book` | Control book | Attachment | Shown when AR form = AR-xvi Bank reconciliation (UI policy). AR-xvi upload. Optional (AR-xvi open question 3) |
| `doc_bank_recon_statement` | Bank recon statement | Attachment | Shown when AR form = AR-xvi Bank reconciliation (UI policy). AR-xvi upload. Optional (AR-xvi open question 3) |
| `doc_bank_statement` | Bank statement | Attachment | Shown when AR form = AR-xvi Bank reconciliation (UI policy). AR-xvi upload. Optional (AR-xvi open question 3) |
| `doc_gl_balance_activity` | GL balance and activity/transaction reports | Attachment | Shown when AR form = AR-xvi Bank reconciliation (UI policy). AR-xvi upload. Optional; one file (AR-xvi open question 3) |
| `auto_created` | Auto-created | True/False | Shown when AR form is AR-xi Deposit / imprest account reconciliation, AR-xvi Bank reconciliation (UI policy). Read-only on form. Set by the scheduled job that creates one case per Recon account and form (D37). Makes the account read-only |
| `assigned_on` | Assigned on | Date | Shown when AR form is AR-xi Deposit / imprest account reconciliation, AR-xvi Bank reconciliation (UI policy). Read-only on form. Business rule: set when the case enters Assigned or its Assigned to changes while Assigned. Starts the reminder clock (AR-xi decision 10) |
| `last_reminder` | Last reminder | Date | Shown when AR form is AR-xi Deposit / imprest account reconciliation, AR-xvi Bank reconciliation (UI policy). Read-only on form. Set by the daily reminder job when it reminds the processing officer (AR-xi decision 10) |
| `endorsement_date` | Date of endorsement | Date | Shown when AR form is AR-xi Deposit / imprest account reconciliation, AR-xvi Bank reconciliation (UI policy). Workspace-created forms, Internal review. Optional; set by AR (AR-xi decision 4) |
| `submission_origin` | Submission Origin | Choice | Choices: Manual (`manual`), System-generated from unreconciled bank statement (`system`). Read-only on form. Collections (#9 §6). System-managed: Manual for portal submissions; system-generated cases are a later phase (AR-iii decision 10) |
| `collection_type` | Collection type | Choice | Choices: AR-iii Counter/UPOS Terminals (`AR-iii`), AR-iv Miscellaneous/Ad hoc (`AR-iv`), AR-v Cash Bail/Seized Monies/Restitution (`AR-v`). Collections form (AR-iii module, D30). Mandatory; first question after General information, preselected from the catalogue tile. Choice labels are the codes until the owner gives the wording |
| `collection_date` | Collection Date | Date | Shown when Collection type is AR-iii Counter/UPOS Terminals, AR-iv Miscellaneous/Ad hoc (UI policy). AR-iii: mandatory. AR-iv: optional (#9 §7, §8) |
| `collection_reference` | Reference Number | String | Shown when Collection type = AR-iv Miscellaneous/Ad hoc (UI policy). AR-iv. Optional (#9 §8) |
| `ar5_category` | Category | Choice | Choices: Cash Bail (`cash_bail`), Seized Monies (`seized`), Restitution (`restitution`). Shown when Collection type = AR-v Cash Bail/Seized Monies/Restitution (UI policy). AR-v. Chosen first; shows only that category's fields and document guidance (#9 §9). Mandatory |
| `date_of_collection` | Date of Collection | Date | Shown when Category is Cash Bail, Seized Monies, Restitution (UI policy). AR-v, every category (general). Optional until confirmed |
| `g56_receipt_number` | G56 Receipt Number | String | Shown when Category = Cash Bail (UI policy). AR-v Cash Bail only (AR-iii decision 19). Optional until confirmed |
| `bail_amount` | Bail Amount Received | Currency | Shown when Category = Cash Bail (UI policy). AR-v Cash Bail. Sets the Request value |
| `bailor_name` | Bailor Name | String | Shown when Category = Cash Bail (UI policy) |
| `bail_account_code` | Account Code | Reference | → `x_ar_account_code`. Shown when Category = Cash Bail (UI policy). AR-v Cash Bail (owner, 2026-12-20; AR-iii open question 22): active account codes. A bank line matched to the case takes this coding (BSU decision 38) |
| `bail_cost_centre` | Cost Centre | Reference | → `x_ar_cost_centre`. Shown when Category = Cash Bail (UI policy). AR-v Cash Bail (owner, 2026-12-20): active cost centres of the Requesting Department |
| `ib_case_number` | IB Case Number / WEU Number | String | Shown when Category = Cash Bail (UI policy) |
| `case_status` | Case Status | Choice | Choices: Case Pending (`pending`), Case Closed (`case_closed`), Case Pending (`pending`), Case Closed (`case_closed`), Case Pending (`pending`), Case Closed (`case_closed`). Shown when Category = Cash Bail (UI policy). AR-v Cash Bail: one bailor / accused set per case (AR-iii decision 19). Seized Monies and Restitution have a status per case line |
| `ar5_refund_to` | Refund to | Choice | Choices: Bailor (`bailor`), Accused (`accused`). Shown when Case Status = Case Closed (UI policy). AR-v Cash Bail, when Case Status = Case Closed: whether the refund goes to the bailor or the accused (AR-iii decision 20, #11 E11.15) |
| `accused_name` | Accused Name | String | Shown when Category = Cash Bail (UI policy) |
| `ar5_forfeit` | Forfeit to State | Choice | Choices: Yes (`yes`), No (`no`). Shown when Category = Seized Monies (UI policy). AR-v Seized Monies: Yes / No dropdown after the case lines, no default; mandatory on the form (UI policy; AR-iii decisions 19, 20, 24) |
| `ar5_court_order` | Court Order | Choice | Choices: Yes (`yes`), No (`no`). Shown when Category is Seized Monies, Restitution (UI policy). AR-v Seized Monies and Restitution: Yes / No dropdown after the case lines, no default; mandatory on the form (UI policy; AR-iii decisions 19, 20, 24) |
| `ar5_to_be_invested` | Whether the seized monies are to be invested | Choice | Choices: Yes (`yes`), No (`no`). Shown when Category = Seized Monies (UI policy). AR-v Seized Monies: Yes / No dropdown, no default; mandatory on the form (UI policy; AR-iii decision 25, were radio buttons, #9 §9.4) |
| `ar5_refund_required` | Refund Required | Choice | Choices: Yes (`yes`), No (`no`). Shown when Category = Cash Bail (UI policy). AR-v Cash Bail: Yes / No dropdown, no default; mandatory on the form (UI policy; AR-iii decision 24, was a checkbox by decision 20). Yes shows: Please raise a AR10, with a link to the AR10 form |
| `ar5_refund` | Refund Required | Choice | Choices: Yes (`yes`), No (`no`). Shown when Category = Seized Monies (UI policy). AR-v Seized Monies: Yes / No dropdown after the case lines, no default; mandatory on the form (UI policy; AR-iii decision 24, was a checkbox by decision 20). Yes shows: Please raise a AR10, with a link to the AR10 form |
| `requester_name` | Requester name | String | General information (all AR forms). Mandatory on the form; defaults to the signed-in user's name. Default: gs.getUser().getFullName() |
| `requester_email` | Email | String | Read-only on form. General information (all AR forms). From ServiceNow SSO (sys_user.email); always read-only. Default: gs.getUser().getEmail() |
| `department_sub_bu` | Sub-BU | Choice | Choices: Civil & Structural (`ENG-1`), M&E Services (`ENG-2`), Geotechnical (`ENG-3`), Port Works (`MAR-1`), Offshore (`MAR-2`), Dredging (`MAR-3`), Data & AI (`DIG-1`), Platforms (`DIG-2`), Cyber (`DIG-3`), Roads (`INF-1`), Water (`INF-2`), Urban Systems (`INF-3`), Power Grid (`ENE-1`), Solar (`ENE-2`), Gas (`ENE-3`), Property Management (`FAC-1`), Carparks (`FAC-2`), Retail Leasing (`FAC-3`), Warehousing (`LOG-1`), Cold Chain (`LOG-2`), Freight (`LOG-3`), Hospitals (`HEA-1`), Clinics (`HEA-2`), Med Tech (`HEA-3`), Waste (`ENV-1`), Air & Noise (`ENV-2`), Ecology (`ENV-3`), Signalling (`RAI-1`), Rolling Stock (`RAI-2`), Track Works (`RAI-3`), Strategy (`ADV-1`), Transactions (`ADV-2`), Risk (`ADV-3`). General information (all AR forms). Sub-BUs of the chosen department (mock list) |
| `cc_list` | CC list | String (1000) | General information (all AR forms). Emails separated by commas; these people can view the case on the portal (Watch list) |
| `department` | Requesting department | Choice | Choices: Engineering, Marine, Digital, Infrastructure, Energy, Facilities, Logistics, Healthcare, Environmental, Rail, Advisory. Mandatory. Tooltip: "Auto-populated from the requester's department. Change it only if you are requesting for another department.". Default: Requester's department (sys_user.department via the variable's default value) |
| `customer` | Customer | Reference | → `x_ar_customer`. Mandatory unless New customer is ticked |
| `new_customer` | New customer | True/False |  |
| `new_customer_name` | New customer name | String | Mandatory when New customer |
| `new_customer_uen` | UEN (company registration no.) | String |  |
| `new_customer_address` | Registered address | String (1000) |  |
| `contract_option` | Contract | Choice | Choices: Existing contract (`existing`), New contract (`new`), No contract required (`none`). Mandatory. Billing is contract level: every billing line sits under a contract, or under the customer's no-contract shell (D15) |
| `link_customer` | Link Customer Reference | Reference | → `x_ar_customer`. AR-i, workspace Link section (D31). x_ar_customer, display value UEN (reference auto-complete shows UEN and name). Saving sets the case's customer. Mandatory before Closed complete |
| `link_contract` | Link Contract Reference | Reference | → `x_ar_contract`. AR-i and AR-ix, workspace Link section (D31). x_ar_contract, display value Contract ID (CTR…). Reference qualifier: contracts of the linked customer (AR-i) or of the case's customer (AR-ix). Saving sets the case's contract (AR-i: also every billing line's contract). AR-i: mandatory before Closed complete |
| `contract` | Contract | Reference | → `x_ar_contract`, filtered by customer. Existing contract; otherwise set when AR saves Link Contract Reference (D31). Read-only in the workspace |
| `new_contract_type` | Contract type | Choice | Choices: Recurring (`recurring`), Ad-hoc (`ad_hoc`). Mandatory for a new contract |
| `new_contract_number` | Contract number | String | Mandatory for a new contract |
| `new_contract_ref` | Contract reference number | String | AR-i, optional for a new contract. Not on AR-ix (AR-ix decision 25: the GIRO reference giro_reference is used instead) |
| `new_contract_po` | Contract PO number | String | Optional |
| `new_contract_title` | Contract title | String | Mandatory for a new contract |
| `new_contract_start` | Contract start date | Date | Mandatory for a new contract |
| `new_contract_end` | Contract end date | Date |  |
| `new_contract_value` | Contract value (SGD) | Currency | Mandatory for a new contract |
| `new_contract_billing_cycle` | Contract billing cycle | Choice | Choices: 1st of the month (`first`), 15th of the month (`fifteenth`), Others (`others`). Optional |
| `new_contract_billing_cycle_other` | Suggested billing cycle | String | Shown when Contract billing cycle = Others (UI policy). Mandatory when the billing cycle is Others |
| `new_contract_invoice_date` | Preferred invoice billing date | Date | Optional |
| `new_contract_payment_terms` | Payment terms | Choice | Choices: 30 days (`30`), Others (`others`). Default 30 days |
| `new_contract_payment_terms_other` | Other payment terms | String | Shown when Payment terms = Others (UI policy). Mandatory when payment terms is Others |
| `new_contract_proration` | Proration | Choice | Choices: Yes (`yes`), No (`no`). Default No |
| `new_contract_proration_first` | Proration for 1st month | Currency | Shown when Proration = Yes (UI policy). Mandatory when proration is Yes |
| `new_contract_proration_last` | Proration for last month | Currency | Shown when Proration = Yes (UI policy). Mandatory when proration is Yes |
| `bill_to_name` | Bill-to person | String | Mandatory when the contract (or shell) has no bill-to person yet; AR copies it to the contract by hand (D16 as amended by D31) |
| `bill_to_email` | Bill-to email | String |  |
| `bill_to_phone` | Bill-to phone | String |  |
| `bill_to_address` | Billing address | String (1000) |  |
| `short_description` | Invoice description | String | Mandatory. What the invoice is for; becomes the case's short description and the billing line's description |
| `attention_name` | Attention to name | String | Optional. Prefilled from the contract's bill-to person |
| `attention_email` | Attention to email | String | Optional; must be a valid email. Prefilled from the contract's bill-to email |
| `amount_per_period` | Amount billed per period | Currency | Mandatory. Recurring contract: billed every period; ad-hoc or no contract: one invoice of this amount. Before or inclusive of GST, or no GST, as chosen in Amounts entered are … (D40) |
| `gst_option` | Amounts entered are … | Choice | Choices: Before GST (GST will be added) (`before`), No GST (`none`), Inclusive of GST (GST will be reversed) (`inclusive`). D40. AR-i: the amount billed (default Before GST). AR-ii: every amount in the Excel. AR-v Cash Bail: the bail amount (default No GST for both). Rows of AR-i, AR-iii, AR-iv, AR-v and AR-x have their own GST choice |
| `gst_rate` | GST rate | Choice | Choices: 7% (`7`), 8% (`8`), 9% (`9`). Shown when Amounts entered are … is Before GST (GST will be added), Inclusive of GST (GST will be reversed) (UI policy). D40: 7%, 8% or 9%, picked by the user; not used for No GST. Default: 9 |
| `preferred_invoice_date_choice` | Preferred invoice date | Choice | Choices: Per Billing Cycle (`per_cycle`), Expedited (`expedited`). One-invoice requests only (ad-hoc contract, no contract, or contract type not on file); hidden and cleared for a recurring contract. Optional (AR-i decision 38) |
| `preferred_invoice_date_justification` | Provide Justification for expedited or Off billing cycle request | String (1000) | Shown when Preferred invoice date = Expedited (UI policy). Shown when Expedited; optional |
| `billing_line_items_required` | Require billing line item? | Choice | Choices: Yes (`yes`), No (`no`). Yes shows the billing line items table (multi-row variable set) |
| `amount` | Request value | Currency | Read-only on form. AR-i: calculated, one-off lines + recurring amount × number of periods. Collections (AR-iii, AR-iv, AR-v): the amount to collect; BSU deposits are matched against it on the case record (D29) |
| `po_number` | Customer PO number | String | Shown when V@G = Yes (UI policy). AR-i Invoice details; shown only when V@G = Yes (Agency type SB) (AR-i decision 42) |
| `customer_poc_name` | POC name | String | AR-i customer details. Found customer: read-only copy of the customer master; new customer: typed in; AR copies it to the customer by hand (D23 as amended by D31) |
| `customer_poc_email` | POC email | String | AR-i customer details; must be a valid email. Same rule as POC name |
| `agency_type` | Agency type | Choice | Choices: M, SB, PV. AR-i customer details, optional. M, SB or PV (full names to be confirmed). Found customer: read-only from the customer master |
| `vag` | V@G | Choice | Choices: Yes (`yes`), No (`no`). Shown when Agency type = SB (UI policy). AR-i customer details, optional; only for Agency type SB (AR-i decision 42). Found customer: read-only from the customer master |
| `sub_bu` | V@G sub-BU | String | Shown when V@G = Yes (UI policy). Optional, free text |
| `type_of_billing` | Type of billing | Choice | Choices: General (`general`), Rental (`rental`), Carpark (`carpark`), Courses (`courses`), 5, 6. AR-i section 2 (AR-i decision 43), before Customer. Contract level: AR copies it to the contract by hand (D31). When an existing contract with a different Type of billing is chosen, the form replaces the value with the contract's and tells the requester (popup). 5 and 6: no Customer or Contract sections |
| `giro_on_contract` | GIRO on this contract | Choice | Choices: Yes (`yes`), No (`no`). Read-only on form. Read-only: copied from the contract's GIRO status at submit (set by AR-ix, D21). Tooltip: "GIRO is set by an AR-ix (GIRO authorisation). Raise an AR-ix if this contract needs GIRO." |
| `giro_type` | Type of request | Choice | Choices: Add GIRO (`add`), Remove GIRO (`remove`). AR-ix. Mandatory. New contract or no contract: Add GIRO only. Existing contract: Add GIRO when GIRO is not active, Remove GIRO only when it is (catalog client script filters the choices) |
| `giro_reference` | Contract / tenancy agreement / reference | String | Shown when Type of request is Add GIRO, Remove GIRO; hidden when Purpose of GIRO/DDA request = Carpark (UI policy). AR-ix, Add and Remove GIRO. Optional. Add GIRO: right after Purpose of GIRO/DDA request, hidden when Purpose = Carpark; Remove GIRO: after Type of request (UI policy; AR-ix decisions 19, 24; E8.9–E8.12) |
| `giro_purpose` | Purpose of GIRO/DDA request | Choice | Choices: Rental (`rental`), Carpark (`carpark`), Others (`others`). Shown when Type of request = Add GIRO (UI policy). AR-ix Add GIRO. Mandatory. Choices by contract (catalog client script, AR-ix decision 25): No contract required → Carpark, Others; existing or new contract → Rental, Others |
| `giro_purpose_other` | Other purpose | String | Shown when Purpose of GIRO/DDA request = Others (UI policy). AR-ix. Mandatory when Purpose = Others |
| `giro_applicant_name` | Customer name | String | Shown when Type of request = Add GIRO (UI policy). AR-ix Add GIRO. Mandatory; prefilled from the contract's bill-to (label: AR-ix decision 20, E8.6) |
| `giro_applicant_email` | Customer email | String | Shown when Type of request = Add GIRO (UI policy). AR-ix Add GIRO. Mandatory; prefilled from the contract's bill-to (label: AR-ix decision 20, E8.6) |
| `giro_applicant_mobile` | Customer mobile | String | Shown when Type of request = Add GIRO (UI policy). AR-ix Add GIRO. Prefilled from the contract's bill-to phone (label: AR-ix decision 20, E8.6) |
| `giro_remarks` | Remarks | String (1000) | Shown when Type of request = Add GIRO (UI policy). AR-ix Add GIRO, all purposes. Optional |
| `giro_location` | Location | String | Shown when Purpose of GIRO/DDA request is Rental, Carpark (UI policy). AR-ix Rental and Carpark. Mandatory (AR-ix decision 21, E8.15) |
| `giro_start_date` | Effective start date | Date | Shown when Type of request = Add GIRO (UI policy). AR-ix Add GIRO, every purpose. Mandatory (AR-ix decision 18, E8.7) |
| `giro_end_date` | Effective end date | Date | Shown when Type of request = Remove GIRO (UI policy). AR-ix Remove GIRO. Mandatory; the only Remove GIRO detail (AR-ix decision 18, E8.8) |
| `giro_carplate` | Car plate | String | Shown when Purpose of GIRO/DDA request = Carpark (UI policy). AR-ix carpark. Mandatory; one vehicle per form |
| `giro_amount` | Amount | String | Shown when Purpose of GIRO/DDA request is Rental, Carpark (UI policy). AR-ix Rental and Carpark. Optional free text; not used by any other field or calculation (AR-ix decisions 13, 21; E8.13, E8.15) |
| `doc_contract_po` | Signed contract / PO | Attachment | Optional, offered for a new contract only |
| `doc_acra` | Company registration (ACRA / UEN) | Attachment | Only when not already on file |
| `doc_billing_form` | Billing contact & address form | Attachment | Only when not already on file for this department |
| `description` | Additional details | String (4000) |  |
| `assignment_group` | Assignment group | Reference | → `sys_user_group`. Platform sys_user_group. One group for now: Accounts Receivable, set on every new case (record producer script) |
| `assigned_to` | Assigned to | Reference | → `sys_user` (users with x_ar.ar_team). Reference qualifier: members of the assignment group |
| `opened_at` | Opened | Date | Read-only on form |
| `unmatched_amount` | Amount still to match | Currency | Calculated: Collections cases only (ar_form = COL). Stored field (BSU decision 37): amount − Applied allocations, set by the business rule on x_ar_allocation; the allocation's reference qualifier offers cases where it is above zero |
| `match_state` | Match state | Choice | Calculated: Collections cases only. Stored field (BSU decision 37): Unmatched / Part matched / Matched, set with unmatched_amount. Never changes the case state (BSU decision 11) |
| `comments` / `work_notes` | Additional comments / Work notes | Journal (inherited from task) | Comments visible on portal; work notes AR team only |

### Billing line — `x_ar_request_line`

One row of the AR-i form's Billing line items table (PT-43), saved by the producer script; prints as an invoice line (CCI decision 23). No billing logic. Linked to the AR-i case and to its contract; the case and the contract show the same records. No rows when the requester answers 'Require billing line item?' = No. Number prefix: `RQL`.

| Column | Label | Type | Notes |
|---|---|---|---|
| `number` | Number | String | Read-only on form |
| `ar_request` | AR request | Reference | → `x_ar_request`. Read-only on form |
| `contract` | Contract | Reference | → `x_ar_contract`. Read-only on form. Existing contract at submit; otherwise set when AR saves Link Contract Reference on the case (D31) |
| `item_number` | Item number | Integer | Read-only on form. System number 1, 2, 3… in row order within the AR request; set by the producer script, never typed (AR-i decision 37) |
| `amount_entered` | Amount | Currency | Mandatory. As entered: before GST, inclusive of GST or without GST, per the GST choice (D40) |
| `gst_option` | GST | Choice | Choices: Before GST (GST will be added) (`before`), No GST (`none`), Inclusive of GST (GST will be reversed) (`inclusive`). D40: how the amount is given. Before GST: GST is added. No GST. Inclusive of GST: GST is worked out first, then subtracted. Default: before |
| `gst_rate` | GST rate | Choice | Choices: 7% (`7`), 8% (`8`), 9% (`9`). Shown when GST is Before GST (GST will be added), Inclusive of GST (GST will be reversed) (UI policy). D40: picked by the user; not used for No GST. Default: 9 |
| `amount_excl_gst` | Amount (w/o GST) | Currency | Read-only on form. Calculated (D40) |
| `gst_amount` | GST amount | Currency | Read-only on form. Calculated, rounded to the cent (D40) |
| `total_amount` | Total amount | Currency | Read-only on form. Calculated: amount (w/o GST) + GST |
| `late_payment_interest` | Late payment interest (%) | Decimal | Rate % (to be confirmed with the users) |
| `account_code` | Account code | Reference | → `x_ar_account_code`. Optional. Active account codes (owner, 2026-12-20: was free text). Copied to the invoice line (CCI decision 26) |
| `cost_center` | Cost center | Reference | → `x_ar_cost_centre`. Optional. Active cost centres (owner, 2026-12-20: was free text). To be filled by GA (AR-i decision 42). Tooltip: "To be filled by GA" |

### Billing schedule — `x_ar_billing_schedule`

Recurring billing from the 2nd invoice onwards (CCI decision 8): AR creates the schedule by hand on the contract and picks the AR-i case; D12 amended, D13. Under a contract: from–to date range and frequency. A daily scheduled job creates each period's draft invoice 5 working days before its invoice date; AR issues it. Number prefix: `SCH`.

| Column | Label | Type | Notes |
|---|---|---|---|
| `number` | Number | String | Read-only on form |
| `contract` | Contract | Reference | → `x_ar_contract`. Mandatory |
| `customer` | Customer | Reference | → `x_ar_customer`. Read-only on form. From the contract |
| `department` | Department | Choice | Choices: Engineering, Marine, Digital, Infrastructure, Energy, Facilities, Logistics, Healthcare, Environmental, Rail, Advisory. Mandatory |
| `short_description` | What is billed | String | Mandatory |
| `frequency` | Frequency | Choice | Choices: Monthly (`monthly`), Quarterly (`quarterly`), Half-yearly (`half_yearly`), Annually (`annually`). Mandatory |
| `amount` | Amount per period | Currency | Mandatory |
| `gst_option` | GST | Choice | Choices: Before GST (GST will be added) (`before`), No GST (`none`), Inclusive of GST (GST will be reversed) (`inclusive`). D40: how the amount is given. Before GST: GST is added. No GST. Inclusive of GST: GST is worked out first, then subtracted. Filled from the AR-i case; applies to every period, also the prorated ones. Each invoice is the amount with GST. Default: before |
| `gst_rate` | GST rate | Choice | Choices: 7% (`7`), 8% (`8`), 9% (`9`). Shown when GST is Before GST (GST will be added), Inclusive of GST (GST will be reversed) (UI policy). D40: picked by the user; not used for No GST. Filled from the AR-i case; applies to every period, also the prorated ones. Each invoice is the amount with GST. Default: 9 |
| `first_billing_date` | First billing date | Date | Mandatory |
| `last_billing_date` | Last billing date | Date | Mandatory |
| `first_period_amount` | First period amount (prorated) | Currency | Empty = amount per period |
| `last_period_amount` | Last period amount (prorated) | Currency | Empty = amount per period |
| `source_request` | From AR request | Reference | → `x_ar_request`. AR picks the recurring AR-i case (reference qualifier: recurring AR-i cases on this contract). Picking it fills empty schedule fields from the case: What is billed (invoice description), amount per period, monthly, the contract's start and end dates; AR can change them (CCI decision 23). Invoices from this schedule are linked to that case (CCI decision 8) |
| `next_billing_date` | Next billing date | Date | Calculated: first period on or after today without an invoice |

### Invoice — `x_ar_invoice`

System of record for customer invoices. Drafted by AR with Generate invoice on the AR-i case (CCI decision 23), by the daily invoice check from a billing schedule, or by hand (New); issued by AR. The invoice prints its AR request's billing lines. Number prefix: `INV`.

| Column | Label | Type | Notes |
|---|---|---|---|
| `number` | Number | String | Read-only on form |
| `state` | State | Choice | Choices: Draft (`draft`), Issued (`issued`), Cancelled (`cancelled`). Read-only on form |
| `customer` | Customer | Reference | → `x_ar_customer`. Mandatory |
| `contract` | Contract | Reference | → `x_ar_contract`, filtered by customer |
| `ar_request` | AR request | Reference | → `x_ar_request`. Read-only on form |
| `billing_schedule` | Billing schedule | Reference | → `x_ar_billing_schedule`. Read-only on form |
| `billing_period` | Billing period | Date | Read-only on form |
| `short_description` | Description | String | Mandatory |
| `amount` | Amount | Currency | Mandatory |
| `invoice_date` | Invoice date | Date |  |
| `approval_date` | Approval date | Date | Set manually by the AR team (CCI decision 8) |
| `due_date` | Due date | Date | Defaults to invoice date + contract payment terms |
| `amount_due` | Amount due | Currency | Calculated: Stored field (BSU decision 37): amount − Applied allocations, recalculated by the business rule on x_ar_allocation (insert, update, state → Removed) |
| `payment_status` | Payment status | Choice | Calculated: Stored field: Unpaid / Part paid / Paid, set with amount_due (BSU decision 37) |

### Bank account — `x_ar_bank_account`

Company bank accounts that statements are uploaded for. Department and account type classify every deposit on the account.

| Column | Label | Type | Notes |
|---|---|---|---|
| `bank` | Bank name | Choice | Choices: Marina Bank (`MB`), Orchard Bank (`OB`), Union Straits Bank (`US`). Mandatory. BSU decision 17: shown apart from the bank account number. Mock aliases for Singapore's three largest banks; each has its own CSV layout |
| `account_number` | Bank account number | String | Mandatory |
| `account_name` | Bank account name | String | Mandatory. Describes the sub-account type under the department, so the department understands it (e.g. Project deposits, Retention and deposits) (BSU decision 17) |
| `department` | Department | Choice | Choices: Finance, Engineering, Marine, Digital, Infrastructure, Energy, Facilities, Logistics, Healthcare, Environmental, Rail, Advisory. Mandatory |
| `account_type` | Account type | Choice | Choices: Revenue account (`revenue`), Deposit account (`deposit`), Operating account (`operating`). Mandatory |
| `currency` | Currency | String | Read-only on form |
| `collection_types` | Collection types | List | Choices: AR-iii Counter/UPOS Terminals (`AR-iii`), AR-iv Miscellaneous/Ad hoc (`AR-iv`), AR-v Cash Bail/Seized Monies/Restitution (`AR-v`). Collections forms whose money arrives in this account (BSU decision 13). The invoice finder ranks open Collections cases of these types first; it never hides the others |
| `active` | Active | True/False | Master data never gets deleted (CCI decision 12): inactive records stay for history and are not offered in forms or reference fields. Default: true |

### Statement upload — `sc_req_item`

Bank statement upload (BSU) = one RITM per bank account per statement day (D32, BSU decision 12): catalog item 'Bank statement upload' submitted from the workspace BSU page (direct upload by AR); its variables hold the fields below, the CSV is the RITM's attachment, and a flow creates the related Bank statements records and closes the RITM. Number prefix: `RITM`.

| Column | Label | Type | Notes |
|---|---|---|---|
| `number` | Number | String | Read-only on form |
| `bank_account` | Bank account | Reference | → `x_ar_bank_account`. Read-only on form |
| `statement_date` | Statement date | Date | Read-only on form |
| `file_name` | File | String | Read-only on form |
| `uploaded_by` | Uploaded by | Reference | → `sys_user`. Read-only on form |
| `uploaded_at` | Uploaded | String | Read-only on form |
| `deposit_count` | Deposits | Integer | Read-only on form |
| `deposit_total` | Deposit total | Currency | Read-only on form |
| `withdrawals_skipped` | Withdrawals skipped | Integer | Read-only on form |
| `rows_ignored` | Rows ignored | Integer | Read-only on form. Rows under the header with no valid date (footer, total, balance or wrapped text): never saved as bank lines (BSU decision 32) |
| `reupload_reason` | Reason for another upload | String | Read-only on form. Mandatory when the bank account already has an upload for the statement date (BSU decision 33) |
| `file_hash` | File fingerprint | String | Read-only on form. Hash of the CSV content. Save is blocked when an earlier upload has the same fingerprint (BSU decision 33) |

### Bank statements (BSU deposits) — `x_ar_bank_statement`

The only record of money received (D7): one row per deposit (credit) loaded by BSU from the daily CSV statement. There is no separate payments table. Matched to invoices manually; no auto-matching (D5). Number prefix: `DEP`.

| Column | Label | Type | Notes |
|---|---|---|---|
| `deposit_id` | Deposit ID | String | Read-only on form. Set by before-insert business rule (BSU decision 18): the payment mode's prefix, the deposit (value) date as DDMMYY and the payment mode's suffix. Not unique: deposits of one payment mode on one day share it. No matching payment mode: UNK-<DDMMYY>-XX |
| `bank_account` | Bank account | Reference | → `x_ar_bank_account`. Read-only on form |
| `bsu` | Statement upload | Reference | → `sc_req_item`. Read-only on form |
| `value_date` | Value date | Date | Read-only on form |
| `amount` | Amount | Currency | Read-only on form |
| `payer_name` | Payer (as on statement) | String | Read-only on form |
| `bank_reference` | Reference / remittance | String | Read-only on form |
| `bank_transaction_ref` | Bank transaction ref | String | Read-only on form |
| `transaction_id` | Transaction ID | String | Read-only on form. From the bank's transaction-code column (BSU decisions 18–19); matched to a payment mode of the bank account |
| `payment_mode` | Payment mode | Reference | → `x_ar_payment_mode`. Read-only on form. Payment mode equal to the statement line's transaction code (BSU decision 19); empty when none matched (fallback Deposit ID) |
| `match_state` | Match state | Choice | Calculated: Stored field (BSU decisions 37 and 42): Unmatched / Part matched / Matched, from Applied allocations plus money coded without an allocation; set by the business rules on x_ar_allocation and x_ar_gl_tag |
| `unmatched_amount` | Unmatched amount | Currency | Calculated: Stored field (BSU decisions 37 and 42): amount − Applied allocations − money coded without an allocation (confirmed GL tags with no allocation, both codes set); set by the business rules on x_ar_allocation and x_ar_gl_tag |
| `coding_state` | Coding state | Choice | Calculated: Stored field (BSU decision 38): Needs coding / Part coded / Coded. Coded = confirmed GL tags add up to the amount and each has an account code and a cost centre; set by the business rule on x_ar_gl_tag |
| `uncoded_amount` | Uncoded amount | Currency | Calculated: Stored field (BSU decision 38): amount − confirmed, fully coded GL tags |

### Allocation — `x_ar_allocation`

Applies part or all of a BSU deposit to an invoice, or to an open Collections case (AR-iii, AR-iv, AR-v; D29). On New allocation AR reviews and confirms the GL coding for the matched amount; Save creates the bank line's GL tags Confirmed with the codes AR chose (BSU decision 40, amends 38). One table with two references (BSU decision 37): exactly one of invoice or request is set (business rule or data policy). Remove sets the state to Removed; the record is never deleted. Amend (BSU decision 43) updates the same record: allocation value, invoice line or collection item, with a mandatory reason and the GL coding confirmed again; the bank line can't change. Dictionary Audit on: sys_audit keeps the old and new values, shown as Record history. A business rule recalculates the stored totals of the deposit, invoice and Collections case from Applied allocations. Always created manually by the AR team (no auto-matching, D5).

| Column | Label | Type | Notes |
|---|---|---|---|
| `deposit` | BSU deposit | Reference | → `x_ar_bank_statement`. Mandatory. Reference qualifier: BSU deposits with an unmatched amount |
| `invoice` | Invoice | Reference | → `x_ar_invoice`. BSU decision 39: picks the invoice whose line is filled; set from the invoice line on save (invoice_line.invoice). Reference qualifier: issued invoices with amount due > 0 |
| `invoice_line` | Invoice line | Reference | → `x_ar_invoice_line`, filtered by customer. BSU decision 39: the vase this allocation fills. The allocation value can't be more than the line's amount due or the bank line's unmatched amount. Reference qualifier: lines of the chosen issued invoice with an amount due |
| `request` | Collection case | Reference | → `x_ar_request`. Set instead of Invoice when the deposit is matched to a Collections case (reference qualifier: ar_form = COL, the Collections form for AR-iii, AR-iv, AR-v; D29, D30). Reference qualifier: open Collections cases (ar_form = COL) with an amount still to match |
| `collection_item` | Collection item | Reference | → `x_ar_collection_item`, filtered by customer. BSU decision 39: the vase this allocation fills (AR-iii decision 27). Empty only for AR-v Cash Bail, which is still matched at case level until its table is defined. Reference qualifier: items of the chosen Collections case with an amount due |
| `amount` | Allocation value | Currency | BSU decision 22: the part of the deposit that goes to this invoice or Collections case; unique to the allocation (the deposit and invoice / case amounts never change). Defaults on insert to the smaller of the deposit's unmatched amount and the target's amount due (BSU decision 21) |
| `state` | State | Choice | Choices: Applied (`accepted`), Removed (`removed`). Read-only on form |
| `exception` | Exception | Choice | Choices: Exact (`none`), Multi-invoice (`multi_invoice`), Short pay (`short_pay`), Overpayment (`over_pay`), Partial (`partial`), Discount taken (`discount`) |
| `reason` | Reason | String (1000) |  |
| `amend_reason` | Reason for amendment | String (1000) | BSU decision 43: mandatory on Amend (UI policy on the amend form, checked again on Save); holds the latest reason. The audit history keeps every earlier reason and value |

### Payment mode — `x_ar_payment_mode`

Payment modes per bank account (BSU decisions 18–19), defined by AR. A statement line's transaction code equals the payment mode, whose prefix and suffix build the Deposit ID: <Prefix>-<DDMMYY>-<Suffix>.

| Column | Label | Type | Notes |
|---|---|---|---|
| `bank_account` | Bank account | Reference | → `x_ar_bank_account`. Mandatory |
| `name` | Payment mode | String | Mandatory. The code in the bank statement's transaction column for this payment mode, e.g. GIRO, FAST, CHQ, TT; a statement line matches it exactly, not case-sensitive (BSU decision 19) |
| `prefix` | Prefix | String | Mandatory. Start of the Deposit ID, e.g. AAA |
| `suffix` | Suffix | String | Mandatory. End of the Deposit ID |
| `account_code` | Account code | Reference | → `x_ar_account_code`. Optional. Active account codes (CCI decision 11). Purpose to be confirmed (BSU open question 11). Tooltip: "To check: why is it needed?" |
| `cost_centre` | Cost centre | Reference | → `x_ar_cost_centre`. Optional. Active cost centres (CCI decision 11). Purpose to be confirmed (BSU open question 11). Tooltip: "To check: why is it needed?" |
| `active` | Active | True/False | Inactive payment modes are not used for new uploads (CCI decision 12). Default: true |

### Collection item — `x_ar_collection_item` (extends `task`)

Collection items (AR-iii decision 27): one record per row of the Collections form's multi-row variable set (AR3 Total number of collections for the day, AR4 Amount for Each Account Code, AR5 Case lines), created by the record producer script; parent = the Collections case (task.parent can hold the same reference). Extends Task: number, state, assigned to, activity. Bank lines are allocated to items (BSU decision 39), like invoice lines. AR-v Cash Bail has no items yet (owner to define its table). Number prefix: `CLI`.

| Column | Label | Type | Notes |
|---|---|---|---|
| `number` | Number | String | Read-only on form |
| `ar_request` | Collections case | Reference | → `x_ar_request`. Read-only on form |
| `item_type` | Item type | Choice | Choices: AR-iii collection (`ar3`), AR-iv account code allocation (`ar4`), AR-v case line (`ar5`). Read-only on form |
| `row_number` | Row | Integer | Read-only on form |
| `collection_type` | Collection Type | Choice | Choices: Cashcard, Credit Card, NETS, NETS FlashPay, NETS Scan/QR. Shown when Item type = AR-iii collection (UI policy). Read-only on form |
| `description` | Description | String | Shown when Item type = AR-iv account code allocation (UI policy). Read-only on form |
| `case_number` | Case Number | String | Shown when Item type = AR-v case line (UI policy). Read-only on form |
| `case_status` | Case Status | Choice | Choices: Case Pending (`pending`), Case Closed (`case_closed`). Shown when Item type = AR-v case line (UI policy) |
| `amount_entered` | Amount entered | Currency | Read-only on form. As typed on the form (D40) |
| `gst_option` | GST | Choice | Choices: Before GST (GST will be added) (`before`), No GST (`none`), Inclusive of GST (GST will be reversed) (`inclusive`). Read-only on form. D40: how the amount is given. Before GST: GST is added. No GST. Inclusive of GST: GST is worked out first, then subtracted. Default: none |
| `gst_rate` | GST rate | Choice | Choices: 7% (`7`), 8% (`8`), 9% (`9`). Shown when GST is Before GST (GST will be added), Inclusive of GST (GST will be reversed) (UI policy). Read-only on form. D40: picked by the user; not used for No GST. Default: 9 |
| `amount_excl_gst` | Amount (w/o GST) | Currency | Read-only on form. Calculated (D40) |
| `gst_amount` | GST amount | Currency | Read-only on form. Calculated, rounded to the cent (D40) |
| `amount` | Amount | Currency | Read-only on form. The amount to collect, with GST; bank lines are allocated to it (D40) |
| `account_code` | Account Code | Reference | → `x_ar_account_code` |
| `account_code_other` | Other account code | String | Shown when Item type = AR-iv account code allocation (UI policy) |
| `cost_centre` | Cost Centre | Reference | → `x_ar_cost_centre` |
| `state` | State | Choice | Choices: Open (`open`), Work in progress (`work_in_progress`), Closed complete (`closed_complete`), Closed incomplete (`closed_incomplete`). Set by AR on the item. Starts Open. Matching never changes it |
| `assigned_to` | Assigned to | Reference | → `sys_user` (users with x_ar.ar_team) |
| `amount_due` | Amount due | Currency | Calculated: Stored field (BSU decision 39): amount − Applied allocations to this item; the case's amount still to match is the sum of its items' amount due |

### Invoice line — `x_ar_invoice_line`

Lines of an invoice (CCI decisions 25, 26): copied from the AR-i case's billing lines when the invoice is made (Generate invoice, daily invoice check), or one line from the invoice description and amount when there are none (interim, CCI open question 21). The invoice prints these lines. A bank line matched to the invoice takes its GL tags from them (BSU decision 38). Number prefix: `IVL`.

| Column | Label | Type | Notes |
|---|---|---|---|
| `invoice` | Invoice | Reference | → `x_ar_invoice`. Read-only on form |
| `item_number` | Item number | Integer | Read-only on form |
| `description` | Description | String |  |
| `amount_excl_gst` | Amount (w/o GST) | Currency | Read-only on form |
| `account_code` | Account code | Reference | → `x_ar_account_code`. Active account codes. Copied from the billing line; AR may change it |
| `cost_centre` | Cost centre | Reference | → `x_ar_cost_centre`. Active cost centres. Copied from the billing line; AR may change it |
| `gst_rate` | GST rate | Choice | Choices: 7% (`7`), 8% (`8`), 9% (`9`). Read-only on form. D40: from the billing line, the case or the billing schedule; empty when there is no GST |
| `gst_amount` | GST amount | Currency | Read-only on form |
| `gst_coding` | GST coding | Choice | Choices: Separate GST tag (`separate`), In the line's tag (`inline`). Owner, 2026-12-20: AR chooses per line. Separate GST tag: the GST part of a matched amount gets its own GL tag (GST account code and cost centre). In the line's tag: the GST stays in the line's tag, with the line's codes. Default: separate |
| `gst_account_code` | GST account code | Reference | → `x_ar_account_code`. Used when GST coding = Separate GST tag. Reference qualifier: active account codes marked GST code (D41); the officer decides. Suggested first: system property x_ar.gst_account_code |
| `gst_cost_centre` | GST cost centre | Reference | → `x_ar_cost_centre`. Used when GST coding = Separate GST tag. Default: the line's cost centre |
| `total_amount` | Total amount | Currency | Read-only on form |
| `billing_line` | Billing line | Reference | → `x_ar_request_line`. Read-only on form |
| `amount_due` | Amount due | Currency | Calculated: Stored field (BSU decision 39): total_amount − Applied allocations to this line; set by the business rule on x_ar_allocation. The invoice's amount_due is the sum of its lines' amount_due; payment_status follows from it |

### GL tag — `x_ar_gl_tag`

GL tags of a bank line (BSU decisions 38, 40 and 43): the one table for all coding of its money. Dictionary Audit on: every change keeps the old value, new value, user and time in sys_audit, shown as Record history. On New allocation the matched amount is split over the target's source lines (largest remainder, so the tags add up to the cent); an invoice line's share splits into net and GST (GST worked out first, rounded normally to the cent, D40; net = share − GST), the GST as its own row or in the line's row per the line's GST coding. A collection item or Cash Bail with GST splits the same way, the GST always as its own row. A GST row offers only the account codes marked GST code; the officer picks (D41). Account code and cost centre are suggested from the source line; AR may change them and must confirm before Save. Save writes the tags Confirmed with those codes. Source lines: invoice lines; AR3 rows; AR4 rows; AR5 case lines or the Cash Bail case. Remove match sets the allocation's tags to Removed (records kept). Money with no allocation is a tag with an empty allocation: a row AR added, or the unallocated part, which is one Proposed tag whose amount follows what is left (default codes from the payment mode) until Confirm coding fixes its amount. The officer's codes are kept apart from the suggested codes. A Proposed tag is edited in place; a Confirmed tag changes only through Amend, on the same record, with a reason, and stays Confirmed. Rebuild updates the match tags from today's source lines and keeps codes the officer chose. Business rule: Applied allocations plus confirmed tags without an allocation can't be more than the bank line.

| Column | Label | Type | Notes |
|---|---|---|---|
| `bank_statement` | Bank line | Reference | → `x_ar_bank_statement`. Mandatory. Read-only on form |
| `allocation` | Allocation | Reference | → `x_ar_allocation`. Read-only on form. Empty for money coded without an allocation: a row AR added, or the unallocated part of the bank line (BSU decision 43) |
| `source_type` | Source | Choice | Choices: Invoice line (`invoice_line`), GST of the source line (`gst`), AR3 row (`ar3`), AR4 row (`ar4`), AR5 case line (`ar5`), Cash Bail case (`cash_bail`), No coding on the source (`none`), Added by AR (`manual`), Unallocated money (`unallocated`). Read-only on form |
| `invoice_line` | Invoice line | Reference | → `x_ar_invoice_line`. Read-only on form |
| `collection_item` | Collection item | Reference | → `x_ar_collection_item`. Read-only on form. AR-iii decision 27: replaces the AR3 row, AR4 row and AR5 case line references |
| `account_code` | Account code | Reference | → `x_ar_account_code` |
| `cost_centre` | Cost centre | Reference | → `x_ar_cost_centre` |
| `amount` | Amount | Currency |  |
| `state` | State | Choice | Choices: Proposed (`proposed`), Confirmed (`confirmed`), Removed (`removed`). Read-only on form |
| `suggested_account_code` | Suggested account code | Reference | → `x_ar_account_code`. Read-only on form. BSU decision 43: the code from the AR form's row, the GST code suggested first, or the payment mode; kept beside the code the officer chose |
| `suggested_cost_centre` | Suggested cost centre | Reference | → `x_ar_cost_centre`. Read-only on form. BSU decision 43: as above |
| `edited` | Edited by AR | True/False | Read-only on form |
| `amend_reason` | Reason for amendment | String (1000) | BSU decision 43: mandatory on Amend (UI policy on the amend form, checked again on Save); holds the latest reason. The audit history keeps every earlier reason and value |

### Collection — `x_ar_collection_tx`

Portal multi-row variable set definition only since AR-iii decision 27 (2026-12-27): each row is stored as an x_ar_collection_item (item type AR3), not in this table. AR3 rows of a Collections case (#9 §7): multi-row variable set on the Collections form, copied to this table by the producer script. 1 to 99 rows; duplicate collection types allowed (owner). The Transaction Amount total is the case's Total Amount (amount), used for BSU matching (AR-iii decision 19).

| Column | Label | Type | Notes |
|---|---|---|---|
| `ar_request` | AR request | Reference | → `x_ar_request`. Read-only on form |
| `row_number` | Row | Integer | Read-only on form |
| `collection_type` | Collection Type | Choice | Choices: Cashcard, Credit Card, NETS, NETS FlashPay, NETS Scan/QR. Mandatory |
| `transaction_amount` | Amount | Currency | Mandatory. Positive, at most two decimals (AR-iii decisions 19, 20: replaces Number of Transactions; label Amount, #11). The rows' total with GST is the case's Total Amount |
| `gst_option` | GST | Choice | Choices: Before GST (GST will be added) (`before`), No GST (`none`), Inclusive of GST (GST will be reversed) (`inclusive`). D40: how the amount is given. Before GST: GST is added. No GST. Inclusive of GST: GST is worked out first, then subtracted. Default: none |
| `gst_rate` | GST rate | Choice | Choices: 7% (`7`), 8% (`8`), 9% (`9`). Shown when GST is Before GST (GST will be added), Inclusive of GST (GST will be reversed) (UI policy). D40: picked by the user; not used for No GST. Default: 9 |
| `amount_excl_gst` | Amount (w/o GST) | Currency | Read-only on form. Calculated (D40) |
| `gst_amount` | GST amount | Currency | Read-only on form. Calculated, rounded to the cent (D40) |
| `total_amount` | Total amount | Currency | Read-only on form. Calculated: amount (w/o GST) + GST |
| `account_code` | Account Code | Reference | → `x_ar_account_code`. Optional for now (owner, 2026-12-20): active account codes. A bank line matched to the case takes this row's coding (BSU decision 38) |
| `cost_centre` | Cost Centre | Reference | → `x_ar_cost_centre`. Optional for now (owner, 2026-12-20): active cost centres of the Requesting Department |

### Refund reason — `x_ar_refund_reason`

AR-ii (#13, AR-ii decisions 2, 3, 7): the form's multi-row variable set (1 to 5 rows), copied to this table by the producer script as a summary on the case. No tasks are made from it (AR2 tasks come from the Excel, decision 6).

| Column | Label | Type | Notes |
|---|---|---|---|
| `ar_request` | AR request | Reference | → `x_ar_request`. Read-only on form |
| `row_number` | Row | Integer | Read-only on form |
| `refund_reason` | Reason for Refund | Choice | Choices: A, B, C, Others (`others`). Mandatory. Choices A, B, C and Others (placeholders until the client gives the list, AR-ii open question 1) |
| `cases_registered` | No. of cases registered | Integer | Mandatory. Whole number, at least 1. Portal help text: To indicate the volume of cases with the same refund reason |

### AR2 task — `x_ar_refund_task` (extends `task`)

AR-ii (#15, AR-ii decision 6): one AR2 task per filled row of the AR2 Excel template attached to the form. On submit the Excel is processed (import set on the attachment → transform into this table), parented to the AR-ii case (ar_request). Columns are the template's, in its wording. AR works each task in the workspace. Number prefix: `RFT`.

| Column | Label | Type | Notes |
|---|---|---|---|
| `number` | Number | String | Read-only on form |
| `ar_request` | AR request | Reference | → `x_ar_request`. Read-only on form. Parent AR-ii case (task.parent can hold the same reference) |
| `row_number` | S/N | Integer | Read-only on form. Row of the Excel (1, 2, 3…) |
| `collection_reference` | Collection reference No. (e.g. Reciept No.) | String | Read-only on form. From the Excel (template wording kept as given, #15) |
| `refund_reason` | Refund Reason | String | Read-only on form. From the Excel (free text in the sample; dropdown list to be confirmed, AR-ii open question 1) |
| `amount` | Amount ($) | Currency | Read-only on form. From the Excel |
| `amount_excl_gst` | Amount (w/o GST) | Currency | Read-only on form. Calculated (D40). From the case's GST choice and rate |
| `gst_amount` | GST amount | Currency | Read-only on form. Calculated, rounded to the cent (D40). From the case's GST choice and rate |
| `total_amount` | Total amount | Currency | Read-only on form. Calculated: amount (w/o GST) + GST. From the case's GST choice and rate |
| `case_reference` | Case Reference No. (if applicable) | String | Read-only on form. From the Excel |
| `payee_name` | Name of Payee | String | Read-only on form. From the Excel |
| `amount_not_sgd` | If amount for refund is not in SGD (if applicable) | String | Read-only on form. From the Excel, free text (e.g. USD 31.20) |
| `state` | State | Choice | Choices: Open (`open`), Work in progress (`work_in_progress`), Closed complete (`closed_complete`), Closed incomplete (`closed_incomplete`). Set by AR on the task. Starts Open (AR-ii decision 5) |
| `assigned_to` | Assigned to | Reference | → `sys_user`. AR team member working the task |

### Payee and amount — `x_ar_ar10_payee`

AR-x (#14, AR-x decision 2): the form's multi-row variable set (payee and amount typed by the requester), copied to this table by the producer script. AR checks the AR10 tasks (from the Excel) against these rows.

| Column | Label | Type | Notes |
|---|---|---|---|
| `ar_request` | AR request | Reference | → `x_ar_request`. Read-only on form |
| `row_number` | Row | Integer | Read-only on form |
| `payee_name` | Name of Beneficiary /Vendor | String | Mandatory |
| `amount` | Amount (SGD) | Currency | Mandatory. Positive, at most two decimals. Compared with the Excel as typed |
| `gst_option` | GST | Choice | Choices: Before GST (GST will be added) (`before`), No GST (`none`), Inclusive of GST (GST will be reversed) (`inclusive`). D40: how the amount is given. Before GST: GST is added. No GST. Inclusive of GST: GST is worked out first, then subtracted. Default: none |
| `gst_rate` | GST rate | Choice | Choices: 7% (`7`), 8% (`8`), 9% (`9`). Shown when GST is Before GST (GST will be added), Inclusive of GST (GST will be reversed) (UI policy). D40: picked by the user; not used for No GST. Default: 9 |
| `amount_excl_gst` | Amount (w/o GST) | Currency | Read-only on form. Calculated (D40) |
| `gst_amount` | GST amount | Currency | Read-only on form. Calculated, rounded to the cent (D40) |
| `total_amount` | Total amount | Currency | Read-only on form. Calculated: amount (w/o GST) + GST |

### AR10 task — `x_ar_ar10_task` (extends `task`)

AR-x (#14, AR-x decision 3): one AR10 task per filled row of the AR10 Excel template attached to the form (import set on the attachment → transform). The task keeps the payee and the amount: payment rows use Name of Beneficiary /Vendor and the payment Amount (SGD); journal rows (forfeiture to state, reclassification) have no payee and use the journal Amount (SGD). Number prefix: `PYT`.

| Column | Label | Type | Notes |
|---|---|---|---|
| `number` | Number | String | Read-only on form |
| `ar_request` | AR request | Reference | → `x_ar_request`. Read-only on form. Parent AR-x case |
| `row_number` | S/N | Integer | Read-only on form. Row of the Excel (1, 2, 3…) |
| `payee_name` | Name of Beneficiary /Vendor | String | Read-only on form. From the Excel; empty on journal rows |
| `amount` | Amount (SGD) | Currency | Read-only on form. From the Excel |
| `state` | State | Choice | Choices: Open (`open`), Work in progress (`work_in_progress`), Closed complete (`closed_complete`), Closed incomplete (`closed_incomplete`). Set by AR on the task. Starts Open (AR-x decision 3) |
| `assigned_to` | Assigned to | Reference | → `sys_user`. AR team member working the task |

### Case line — `x_ar_collection_case_line`

Portal multi-row variable set definition only since AR-iii decision 27 (2026-12-27): each row is stored as an x_ar_collection_item (item type AR5), not in this table. AR5 Seized Monies and Restitution lines of a Collections case (AR-iii decision 19): multi-row variable set, copied to this table by the producer script. 0 to 99 rows (no AR5 field mandatory yet, decision 14). The Amount total is the case's Total Amount (amount). Checkboxes Forfeit / Court order and Refund required? sit on the case, after the lines.

| Column | Label | Type | Notes |
|---|---|---|---|
| `ar_request` | AR request | Reference | → `x_ar_request`. Read-only on form |
| `row_number` | Row | Integer | Read-only on form |
| `case_number` | Case Number | String |  |
| `amount` | Amount | Currency | Positive, at most two decimals |
| `gst_option` | GST | Choice | Choices: Before GST (GST will be added) (`before`), No GST (`none`), Inclusive of GST (GST will be reversed) (`inclusive`). D40: how the amount is given. Before GST: GST is added. No GST. Inclusive of GST: GST is worked out first, then subtracted. Default: none |
| `gst_rate` | GST rate | Choice | Choices: 7% (`7`), 8% (`8`), 9% (`9`). Shown when GST is Before GST (GST will be added), Inclusive of GST (GST will be reversed) (UI policy). D40: picked by the user; not used for No GST. Default: 9 |
| `amount_excl_gst` | Amount (w/o GST) | Currency | Read-only on form. Calculated (D40) |
| `gst_amount` | GST amount | Currency | Read-only on form. Calculated, rounded to the cent (D40) |
| `total_amount` | Total amount | Currency | Read-only on form. Calculated: amount (w/o GST) + GST |
| `case_status` | Case Status | Choice | Choices: Case Pending (`pending`), Case Closed (`case_closed`), Case Pending (`pending`), Case Closed (`case_closed`), Case Pending (`pending`), Case Closed (`case_closed`). Choices depend on the case's category: Seized Monies Case Pending / Case Closed; Restitution to be confirmed (AR-iii open question 12) |
| `account_code` | Account Code | Reference | → `x_ar_account_code`. Optional for now (owner, 2026-12-20): active account codes. A bank line matched to the case takes this row's coding (BSU decision 38) |
| `cost_centre` | Cost Centre | Reference | → `x_ar_cost_centre`. Optional for now (owner, 2026-12-20): active cost centres of the Requesting Department |

### Allocation — `x_ar_collection_allocation`

Portal multi-row variable set definition only since AR-iii decision 27 (2026-12-27): each row is stored as an x_ar_collection_item (item type AR4), not in this table. AR4 rows of a Collections case (#9 §8): 1 to 10 rows; the allocation total becomes the case's Total Amount (amount). Stores the cost centre and account code records (sys_id), not only their labels.

| Column | Label | Type | Notes |
|---|---|---|---|
| `ar_request` | AR request | Reference | → `x_ar_request`. Read-only on form |
| `row_number` | Row | Integer | Read-only on form |
| `description` | Description | String | Mandatory |
| `amount` | Amount | Currency | Mandatory. Positive, at most two decimals |
| `gst_option` | GST | Choice | Choices: Before GST (GST will be added) (`before`), No GST (`none`), Inclusive of GST (GST will be reversed) (`inclusive`). D40: how the amount is given. Before GST: GST is added. No GST. Inclusive of GST: GST is worked out first, then subtracted. Default: none |
| `gst_rate` | GST rate | Choice | Choices: 7% (`7`), 8% (`8`), 9% (`9`). Shown when GST is Before GST (GST will be added), Inclusive of GST (GST will be reversed) (UI policy). D40: picked by the user; not used for No GST. Default: 9 |
| `amount_excl_gst` | Amount (w/o GST) | Currency | Read-only on form. Calculated (D40) |
| `gst_amount` | GST amount | Currency | Read-only on form. Calculated, rounded to the cent (D40) |
| `total_amount` | Total amount | Currency | Read-only on form. Calculated: amount (w/o GST) + GST |
| `cost_centre` | Cost Centre | Reference | → `x_ar_cost_centre`. Mandatory. Reference qualifier: active cost centres of the Requesting Department (the case's department; the separate Requesting Department Cost Centre field is removed, AR-iii decision 19) |
| `account_code` | Account Code | Reference | → `x_ar_account_code`. Mandatory. Reference qualifier: active account codes. GST / recovery rule check to be approved (AR-iii open question 11). Plus the choice Others (AR-iii decision 20, #11 E11.6): stores no account code and needs Other account code |
| `account_code_other` | Other account code | String | Free text, mandatory when Account Code = Others (AR-iii decision 20); shown in the Account Code cell |

### Cost centre — `x_ar_cost_centre`

Master data (CCI decision 11, #9 §8): cost centres per requesting department; only active ones are offered. Fictional sample values.

| Column | Label | Type | Notes |
|---|---|---|---|
| `code` | Code | String | Mandatory |
| `name` | Name | String | Mandatory |
| `department` | Department | Choice | Choices: Engineering, Marine, Digital, Infrastructure, Energy, Facilities, Logistics, Healthcare, Environmental, Rail, Advisory. Mandatory |
| `active` | Active | True/False | Inactive records are not offered in forms (CCI decision 12). Default: true |

### Recon account — `x_ar_recon_account`

Master data (D37): the deposit and imprest accounts reconciled on AR-xi and AR-xvi, each tagged to an assignment group and, optionally, a processing officer. A scheduled job creates one case per active account and tagged form. Fictional sample values.

| Column | Label | Type | Notes |
|---|---|---|---|
| `account_name` | Account name | String | Mandatory |
| `account_number` | Account number | String | Mandatory |
| `account_type` | Account type | Choice | Choices: Deposit account (`deposit`), Imprest account (`imprest`). Mandatory. Deposit account or Imprest account. AR-xi cases copy it to Deposit or imprest account |
| `recon_forms` | Recon forms | List | Choices: AR-xi, AR-xvi. Mandatory. Which forms are created for this account (AR-xi open question 9) |
| `department` | Department | Choice | Choices: Engineering, Marine, Digital, Infrastructure, Energy, Facilities, Logistics, Healthcare, Environmental, Rail, Advisory. Mandatory. Copied to the case's Requesting department |
| `assignment_group` | Assignment group | Reference | → `sys_user_group`. Mandatory. The case's assignment group (D37) |
| `processing_officer` | Processing officer | Reference | → `sys_user` (users with x_ar.ar_team). Optional. Set: the case is assigned to this officer (state Assigned). Empty: Advanced Work Assignment routes the case within the assignment group (D37) |
| `active` | Active | True/False | Only active accounts get cases and are offered on the forms (CCI decision 12). Default: true |

### Account code — `x_ar_account_code`

Master data (CCI decision 11, #9 §8): account codes for AR4 allocations with their GST / recovery treatment; only active ones are offered. Fictional sample values.

| Column | Label | Type | Notes |
|---|---|---|---|
| `code` | Code | String | Mandatory |
| `description` | Description | String | Mandatory |
| `gst_treatment` | GST / recovery treatment | Choice | Choices: GST applicable (`gst`), No GST (`no_gst`), Recovery (`recovery`) |
| `gst_code` | GST code | True/False | D41: offered as the account code of a GST amount. AR keeps the list; the officer picks one when coding |
| `active` | Active | True/False | Inactive records are not offered in forms (CCI decision 12). Default: true |

## Portal (project team)

- **Record producer "AR-i New AR request"** on `x_ar_request`. Variables: `requester_name`, `requester_email`, `department`, `department_sub_bu`, `cc_list`, `customer`, `new_customer`, `new_customer_name`, `new_customer_uen`, `new_customer_address`, `contract_option`, `contract`, `new_contract_type`, `new_contract_number`, `new_contract_ref`, `new_contract_po`, `new_contract_title`, `new_contract_start`, `new_contract_end`, `new_contract_value`, `new_contract_billing_cycle`, `new_contract_billing_cycle_other`, `new_contract_invoice_date`, `new_contract_payment_terms`, `new_contract_payment_terms_other`, `new_contract_proration`, `new_contract_proration_first`, `new_contract_proration_last`, `bill_to_name`, `bill_to_email`, `bill_to_phone`, `bill_to_address`, `short_description`, `attention_name`, `attention_email`, `amount_per_period`, `gst_option`, `gst_rate`, `preferred_invoice_date_choice`, `preferred_invoice_date_justification`, `billing_line_items_required`, `po_number`, `customer_poc_name`, `customer_poc_email`, `agency_type`, `vag`, `sub_bu`, `type_of_billing`, `giro_on_contract`, `doc_contract_po`, `doc_acra`, `doc_billing_form`, `description`, plus attachments.
  - Producer script: `current.opened_by = gs.getUserID(); current.state = 'new'; current.assignment_group = <AR team group>; copies the billing line items multi-row variable set (PT-43) to x_ar_request_line, one billing line per row with the case's contract (CCI decision 23); no billing line when billing_line_items_required = No`
  - Catalog client script on contract change: show contract value, invoiced to date, requested-not-invoiced and remaining (GlideAjax to a Script Include). Warn when the request exceeds the remaining value.
  - Contract reference qualifier: contracts of the selected customer.
- **Variable set "General information"** (D19), first section of every AR form: `requester_name` (default: current user's name), `requester_email` (from SSO, read-only), `department`, `cc_list` (emails; the producer script adds them to the case `watch_list` so they can view it on the portal).
- **Record producer "AR-ix GIRO authorisation"** on `x_ar_request` (AR-ix module). Variables: `requester_name`, `requester_email`, `department`, `department_sub_bu`, `cc_list`, `customer`, `contract_option`, `contract`, `giro_type`, `giro_reference`, `giro_purpose`, `giro_purpose_other`, `giro_applicant_name`, `giro_applicant_email`, `giro_applicant_mobile`, `giro_remarks`, `giro_start_date`, `giro_end_date`, `giro_carplate`, `giro_location`, `giro_amount`, plus attachments.
  - Producer script: `current.opened_by = gs.getUserID(); current.ar_form = 'AR-ix'; current.short_description = 'GIRO ' + type + ' – ' + purpose; current.state = 'new'; current.watch_list = cc_list emails; current.assignment_group = <AR team group>; contract_option = none → current.contract = the customer's no-contract shell for the department, if it exists;`
  - Catalog client script on contract change: prefill applicant name / email / mobile from the contract's bill-to; show active GIRO on the contract.
  - UI policies: Other purpose when Purpose = Others; location and effective start/end for Rental; car plate and parking start/end for Carpark; amount and start date mandatory for Add GIRO.
- **Record producer "Submission of Supporting Documents – Collections"** on `x_ar_request` (AR-iii module, D30). Variables: `requester_name`, `requester_email`, `department`, `department_sub_bu`, `cc_list`, `collection_type`, `collection_date`, `collection_reference`, `ar5_category`, `date_of_collection`, `g56_receipt_number`, `bail_amount`, `gst_option`, `gst_rate`, `bailor_name`, `ib_case_number`, `case_status`, `ar5_refund_to`, `accused_name`, `ar5_refund`, `ar5_forfeit`, `ar5_court_order`, `ar5_to_be_invested`, `ar5_refund_required`, `remarks`.
  - Producer script: `current.opened_by = gs.getUserID(); current.ar_form = 'COL'; current.collection_type = producer.collection_type; current.short_description = 'Collections – ' + collection_type; current.submission_origin = 'manual'; copies each row of the multi-row sets (AR3, AR4, AR5) to an x_ar_collection_item (AR-iii decision 27); amount = AR4 allocation total or the AR5 amount (AR3: open question); current.state = 'new'; current.watch_list = cc_list emails; current.assignment_group = <AR team group>. Catalogue: three items (AR-iii, AR-iv, AR-v) open this producer with collection_type preset (URL parameter / default value).`
- **Record producer "AR-ii Refund request"** on `x_ar_request` (AR-ii module, #13). Variables: `requester_name`, `requester_email`, `department`, `department_sub_bu`, `cc_list`, `urgent_explanation`, `gst_option`, `gst_rate`, the multi-row set *Reason for Refund* (1 to 5 rows: `refund_reason`, `cases_registered`; button *Add More*; summary on the case), plus attachments (Supporting documents with the AR2 Excel template, whose rows become the AR2 tasks).
  - Producer script: `current.opened_by = gs.getUserID(); current.ar_form = 'AR-ii'; current.short_description = 'Refund request – ' + rows + ' reason(s)'; current.state = 'new'; current.watch_list = cc_list emails; current.assignment_group = <AR team group>; copies the multi-row set to x_ar_refund_reason; processes the attached AR2 Excel (import set → transform) into one x_ar_refund_task per filled row (ar_request = the case, state = open, assignment_group = <AR team group>)`
- **Record producer "AR-x Refund (payment / journal)"** on `x_ar_request` (AR-x module, #14). Variables: `requester_name`, `requester_email`, `department`, `department_sub_bu`, `cc_list`, `expedited`, `urgent_explanation`, `remarks`, `acknowledgement`, the multi-row set *Payee and amount* (`payee_name`, `amount`), plus attachments (Supporting documents with the AR10 Excel template, whose rows become the AR10 tasks).
  - Producer script: `current.opened_by = gs.getUserID(); current.ar_form = 'AR-x'; current.short_description = 'AR10 refund – ' + rows + ' payee(s)'; current.state = 'new'; current.watch_list = cc_list emails; current.assignment_group = <AR team group>; urgent_explanation cleared when expedited = no; copies the multi-row set to x_ar_ar10_payee; processes the attached AR10 Excel (import set → transform) into one x_ar_ar10_task per filled row (payee, amount; ar_request = the case, state = open)`
- **Record producer "AR-xiii Imprest account recoup"** on `x_ar_request` (AR-xiii module, D36). Variables: `requester_name`, `requester_email`, `department`, `department_sub_bu`, `cc_list`, `imprest_account`, `recoupment_period_from`, `recoupment_period_to`, `remarks`, `expedited`, `urgent_explanation`, `doc_supervisor_approval`, `acknowledgement`. No attachments, multi-row sets or tasks yet.
  - Producer script: `current.opened_by = gs.getUserID(); current.ar_form = 'AR-xiii'; current.short_description = 'Imprest recoup – ' + imprest_account display + ' ' + recoupment_period_from + ' to ' + recoupment_period_to; urgent_explanation and the supervisor approval cleared unless expedited = yes; current.state = 'new'; current.watch_list = cc_list emails; current.assignment_group = <AR team group>`
  - UI policy: Imprest account and both Recoupment period dates mandatory; Expedited = Yes shows and requires urgent_explanation and doc_supervisor_approval; Remarks optional.
- **Record producer "AR-xiv Imprest account reconcile"** on `x_ar_request` (AR-xiv module, D36). Variables: `requester_name`, `requester_email`, `department`, `department_sub_bu`, `cc_list`, `imprest_account`, `reconcile_month`, `remarks`, `doc_cashbook`, `doc_bank_recon`, `doc_bank_statement`, `acknowledgement`. No attachments, multi-row sets or tasks yet.
  - Producer script: `current.opened_by = gs.getUserID(); current.ar_form = 'AR-xiv'; current.short_description = 'Imprest reconcile – ' + imprest_account display + ' ' + reconcile_month (MM/YYYY); doc_bank_recon cleared unless the requesting department is SPS; current.state = 'new'; current.watch_list = cc_list emails; current.assignment_group = <AR team group>`
  - UI policy: Imprest account, Month / year of reconcile, Cashbook and Bank statement mandatory; Bank recon statement shown and mandatory only for the SPS department; attachments PDF only; Remarks optional.
- **Excel templates (AR-ii, AR-x):** a data source of type File on the attachment, an import set table per template and a transform map into `x_ar_refund_task` / `x_ar_ar10_task`, run by the producer's flow after submit. Header row found by its column names; empty rows skipped. Blank templates are published as knowledge / catalog attachments.
- **Workspace-created forms (AR-xi, AR-xvi; D35):** no record producer and no portal form. AR creates the case in the workspace (see Workspace). The catalogue tile is greyed out (`PT-81`).
- **My requests**: list widget on `x_ar_request` where `opened_by = me` **or `requested_for = me`** (workspace-created forms, D35) **or the user's email is on the CC list** (`watch_list` contains me); CC'd cases are marked *CC*.
- **Ticket page**: standard ticket conversation (comments only), field summary, attachments; requester can comment. Business rule: requester comment while *Awaiting info* sets state to *In progress*.
- ACLs: `x_ar.project_team` create on `x_ar_request` (via producer), read own records; read `x_ar_customer` and `x_ar_contract` for reference selection; read invoice number/date/due of their own request's invoice. No workspace access.

## Workspace (AR team)

- Configurable workspace **Receivables Workspace** (UI Builder), role `x_ar.ar_team`.
- Layout follows the **Horizon Design System** workspace templates (see `docs/modules/UIX/README.md`): unified navigation header, app navigation on the left, workspace tabs (primary tab + closable record tabs).
- **Landing page**: greeting header and a grid of single-score cards (new requests, assigned to me, awaiting info, customer setup pending, billing periods due, draft invoices, overdue amount, BSU deposits to match, statements uploaded for yesterday), aging bar chart, new requests list, overdue invoices list.
- **List page** (Horizon list page template): **list menu** on the left, list on the right. Menu: AR requests (one list per AR form, UIX decision 15); Invoices (Drafts, Issued unpaid, Overdue, All); Bank statements (Statement uploads, Bank lines, Bank accounts, Payment modes; BSU decision 25); GIRO; Master data (Customers, Contracts (both categories, CCI decision 20), Cost centres, Account codes; billing contacts and customer documents are tabs on the customer). No Recurring billing group: schedules are under contracts (UIX decision 17).
- **Record pages** (Horizon Record page template): header (record name, description, label-value pairs, form record presence, **UI action bar** with overflow menu) › **ribbon** of metric widgets (collapsible) › **resizable pane** with record tabs (Details first, then related items, then one tab per related list; extra tabs in a More menu) and the **contextual side bar** (vertical icon tabs). AR request side bar: Customer setup, Activity stream, Attachments (side bar tools for other records: open, GitHub issue #1). Last tab on every record: **Record history** (sys_audit; turn Audit on for every `x_ar_` table). Theme: the default workspace theme.
- **BSU (bank statement upload)** custom page: daily checklist of bank accounts for the statement date, upload form (bank account, statement date, CSV), preview of deposits with Deposit IDs, *Save to bank statements*, recent uploads. See `docs/modules/BSU/README.md`.
- **Workspace-created AR cases (AR-xi, AR-xvi)** (D35): list UI action *New* on the form's list opens a new `x_ar_request` form (view per form) with `ar_form` preset; AR picks the requester (`requested_for`, project team users). Save checks the form's mandatory fields (UI policy) and file types.
  - Business rule: `Before insert, ar_form in (AR-xi, AR-xvi): current.opened_by = gs.getUserID() (the AR officer); requester_name / requester_email = requested_for.name / .email; department defaults from requested_for.department (client script on change, AR can change it); assignment_group = <AR team group> when empty; state = new when empty; short_description = AR-xi '<account type> recon – <account> – <recon_period MM/YYYY>', AR-xvi 'Bank recon – <bank account> – <recon_date>'. Assigned (AR-xi decision 9): when assigned_to is set and state is New, state = Assigned; on entering Assigned, or a new assigned_to while Assigned, assigned_on = today. Before update: requester_name / requester_email follow requested_for`
  - **Assigned** state (AR-xi decision 9): choice `assigned` on `state`, shown only on the AR-xi and AR-xvi form views (choice list filtered by a client script / UI policy on `ar_form`). Other AR forms never use it.
  - Auto-created cases (D37): Account, Deposit or imprest account and Bank account read-only when `auto_created` is true (UI policy).
  - Scheduled jobs (D37; master table `x_ar_recon_account`):
    - **Create recon cases** (Scheduled, once per period; run date to be given by the client (AR-xi open question 13)): `For each active x_ar_recon_account, for each form in recon_forms: insert x_ar_request with ar_form, auto_created = true; AR-xi: recon_account_type = account_type, recon_account = the account, recon_period = the period; AR-xvi: bank_recon_account = the account, recon_date = last day of the period; department and assignment_group from the account; recon_description 'Auto-created: <account name> reconciliation for MM/YYYY.'; requested_for empty (the officer selects it). processing_officer set: assigned_to = officer, state = Assigned. Empty: state New; Advanced Work Assignment (queue on x_ar_request, condition auto_created = true and assigned_to empty, routed by assignment_group) offers the case to an agent; on accept, state = Assigned`
    - **Recon reminder** (Daily): `For each x_ar_request with ar_form in (AR-xi, AR-xvi), state = Assigned, assigned_on <= today - x_ar.recon_reminder_days (default 5) and (last_reminder empty or <= today - the same days): event x_ar.recon.reminder → email to assigned_to ('<number> is still Assigned. Change the state to Work in progress when you start.'); last_reminder = today; work note`
  - System property `x_ar.recon_reminder_days` = 5 (integer).
  - ACL: `x_ar.project_team` read where `requested_for = me` (portal ticket, comments only; Internal review fields not shown on the portal).
- **Matching** (BSU decision 21): no custom page. Deposit, invoice and Collections case record pages get a *Suggested* related-list tab (ranked, row action *Match*) and an *Allocations* tab with *New* (allocation form). Entry points: the lists *Statement uploads* (daily statements) and *Bank lines* (a row opens the line).

### UI actions

Generated from `UI_ACTIONS` in `js/notes.js` (active actions only; retired IDs are listed in `docs/BUILD_NOTES.md`).

| ID | Action and effect |
|---|---|
| `UA-IVL-newalloc` | New allocation on the invoice line's Allocations tab (BSU decision 39): opens New allocation with the invoice and the line filled in |
| `UA-CLI-newalloc` | New allocation on the collection item's Allocations tab (BSU decision 39): opens New allocation with the case and the item filled in |
| `UA-CLI-save` | Save (update) on the collection item (AR-iii decision 27): State, Assigned to, Account Code, Other account code, Cost Centre |
| `UA-IVL-save` | Save (update) on the invoice line (CCI decision 26): Description, Account code, Cost centre, GST coding, GST account code, GST cost centre. Existing GL tags keep their codes until AR rebuilds them on the bank line |
| `UA-GLT-add` | Add row on the bank line's Coding tab (BSU decision 38): inserts an x_ar_gl_tag with source Added by AR, amount 0, no codes; AR enters the amount (taken from the unallocated part) and codes |
| `UA-GLT-rebuild` | Rebuild from matches on the bank line's Coding tab (BSU decision 38, changed by 43): updates the GL tags of the applied allocations from today's source lines, on the same records. Codes the officer chose stay; a row whose suggestion or amount changed goes back to Proposed. Tags with no allocation are not touched |
| `UA-ALC-amend` | Amend on an applied allocation (BSU decision 43; Allocations tabs and the allocation record): opens the allocation form filled with its values. AR may change the invoice line or collection item, the allocation value and the codes; the bank line is read-only; Reason for amendment is mandatory and the GL coding is confirmed again. Save updates the same x_ar_allocation and its x_ar_gl_tag records; this allocation's own money counts as free in the limits |
| `UA-GLT-amend` | Amend on a Confirmed GL tag (BSU decision 43, Coding tab): opens the row for editing: account code, cost centre, and the amount when it has no allocation |
| `UA-GLT-amendsave` | Save amendment on a GL tag (BSU decision 43): mandatory Reason for amendment; updates the same x_ar_gl_tag, which stays Confirmed; sys_audit keeps the old values. An amount can't be more than the tag's own amount plus the unallocated part |
| `UA-GLT-remove` | Remove on a GL tag with no allocation (BSU decision 43): state Removed, record kept; its money is unmatched again |
| `UA-GLT-confirm` | Confirm coding on the bank line's Coding tab (BSU decisions 38, 43): every GL tag with an account code and a cost centre becomes Confirmed; the unallocated part, when coded, becomes a Confirmed tag for its amount at that time. Rows without both codes stay Proposed and are reported. Nothing is confirmed while the rows add up to more than the bank line |
| `UA-DEP-setcoding` | Set coding on the Coding review list (BSU decision 38): one account code and cost centre (active master data) applied to the unallocated part (Proposed GL tag) of every bank line in the list as filtered and searched; state Proposed. List action (declarative action on the list) with a modal for the two references |
| `UA-PT-addrefund` | AR-ii: Add More in the Reason for Refund multi-row set (max 5 rows, AR-ii decision 3) |
| `UA-RFT-save` | Save (update) on the AR2 task: State, Assigned to |
| `UA-PYT-save` | Save (update) on the AR10 task: State, Assigned to |
| `UA-PT-addpayee` | AR-x: + Add row in the Payee and amount multi-row set (max 99) |
| `UA-PT-xlsample` | Demo only: Use sample file, fills the Excel upload with the template's sample rows (not built in ServiceNow) |
| `UA-PT-xltemplate` | Download template: link to the blank Excel template (catalog item attachment or knowledge article) |
| `UA-PT-addcase` | Collections AR-v Seized Monies / Restitution: + Add row in Case lines (multi-row set, max 99) |
| `UA-PT-addcol` | Collections AR-iii: + Add row in Total number of collections for the day (multi-row set, max 99) |
| `UA-PT-addalloc` | Collections AR-iv: + Add row in Amount for Each Account Code (multi-row set, max 10) |
| `UA-REQ-assign` | Assign to me → assigned_to = current user (assignment_group kept, default Accounts Receivable); New → Work in progress. One of only two case actions with Save (AR-00, 2026-11-16) |
| `UA-SCH-save` | Save (update) |
| `UA-BCT-save` | Save (update) |
| `UA-BCT-new` | New (list action) |
| `UA-BCT-insert` | Submit (insert); several contacts per customer and department allowed (CCI decision 15, D11 amended) |
| `UA-CUS-newcontact` | Add billing contact → new billing contact form with customer prefilled |
| `UA-RQL-save` | Save (update, while the AR-i case is open; GST amount and total recalculated) |
| `UA-REQ-addline` | Add in the AR-i case's Billing lines tab (CCI decision 24): new x_ar_request_line with ar_request = the case and contract = the case's contract (empty until Link Contract Reference is set; the Link business rule then sets it). Item number = next in the case |
| `UA-REQ-addschedule` | Add in the AR-i case's Billing schedule tab (CCI decision 24): new x_ar_billing_schedule with contract = the case's contract, source_request = the case, and the case's invoice description, amount per period, Monthly, first billing date on the next cycle day, last billing date = contract end. Without a contract: message Set Link Contract Reference first |
| `UA-CON-addschedule` | Add in the contract's Billing schedule tab (CCI decision 24; was New billing schedule): same as the header action New billing schedule |
| `UA-REQ-geninv` | Generate invoice (CCI decision 23): beside Save on every AR-i case, any state. Saves the form, then drafts one x_ar_invoice for the case (customer and contract from the Link section; error if either is empty): short_description = case short_description, amount = total of the case's billing lines with GST, or the Invoice details amount per period with its GST when there are none (D40), invoice_date today, due = invoice date + contract payment terms. Each click makes a new draft. AR reviews it, sets Approval date and issues it |
| `UA-PT-newcust` | Portal: Add as new customer (sets new_customer = true, copies the search text into the name) |
| `UA-PT-additem` | Portal: Add item (row in the Billing line items multi-row variable set); Remove deletes a row |
| `UA-REQ-post` | Post work note / additional comment to the activity stream |
| `UA-REQ-save` | Save (update). On x_ar_request also: state change journalled (system note); substate cleared unless state = Awaiting requestor information; AR-ix contract change sets customer from the contract; AR-i set to Closed complete generates the 1st invoice as a draft for each line without one (blocked until customer and contract are linked; CCI decision 8) |
| `UA-REQ-insert` | Save (insert) of a workspace-created case (D35): checks the form's mandatory fields and file types, then creates the case (business rule: opened_by = AR officer, requester name / email from requested_for, short_description); opens it |
| `UA-REQ-newarxvi` | New (list action on All AR-xvi, D35): opens a new x_ar_request form, view ar_xvi, with ar_form = AR-xvi, state = New, assignment group Accounts Receivable. Same build pattern as UA-REQ-newarxi |
| `UA-REQ-newarxi` | New (list action on All AR-xi, D35): opens a new x_ar_request form, view ar_xi, with ar_form = AR-xi, state = New, assignment group Accounts Receivable. In the build: a list UI action / workspace declarative action that opens the form with these values (URL or template) |
| `UA-INV-issue` | Issue invoice (saves the form first) → state = Issued; blocked until approval_date is set (every invoice, CCI decision 9); posts a comment to the requester on the linked AR request |
| `UA-INV-cancel` | Cancel invoice → only when no BSU deposit is matched |
| `UA-INV-save` | Save (update, draft only) |
| `UA-DEP-remove` | Remove match (header action on the deposit, shown when it has allocations) → asks to confirm (Confirm: remove all matches / Keep), then deletes all the deposit's allocations (BSU decision 35) |
| `UA-ALC-remove` | Remove on one allocation row (BSU decision 35): on the bank line, invoice, Collections case and Deposit ID page Allocations tabs. First click asks Confirm remove / Keep; confirm deletes that one allocation record only and recalculates the line's match state (Part matched / Unmatched) and the target's open amount. Other allocations stay. Accepted allocations only |
| `UA-DEPID-match` | Match total (row action on the Deposit ID page's Suggested matches, BSU decision 28) → opens a confirm dialog with the split: one x_ar_allocation per bank line with an unmatched amount, allocation value = the line's unmatched amount, in line order, up to the target's amount due |
| `UA-DEPID-confirm` | Confirm dialog of Match total (BSU decision 28): lists Payer, Reference and Allocation value per line and the total; Match inserts the allocations (manual, D5), Cancel closes |
| `UA-SUG-match` | Match (row action on Suggested matches / Suggested BSU deposits, BSU decisions 21–22) → opens the New allocation form with the deposit and the invoice / case filled and Allocation value prefilled with the smaller of the deposit's unmatched amount and the target's amount due; AR confirms or changes it and saves (UA-ALC-insert). Exception set from what is left (Exact, Short pay, Overpayment, Multi-invoice) |
| `UA-DEP-newalloc` | New allocation (was New, BSU decision 36) on the deposit's Allocations tab (BSU decision 21) → New allocation form with BSU deposit prefilled; AR picks an invoice or a Collection case and may change the amount |
| `UA-INV-newalloc` | New allocation (was New, BSU decision 36) on the invoice's Allocations tab (BSU decision 21) → New allocation form with Invoice prefilled; AR picks the BSU deposit |
| `UA-REQ-newalloc` | New allocation (was New, BSU decision 36) on the Collections case's BSU deposits matched tab (BSU decision 21, D29) → New allocation form with Collection case prefilled; AR picks the BSU deposit |
| `UA-ALC-insert` | Submit (insert) of x_ar_allocation (BSU decision 21; coding BSU decision 40): exactly one of invoice or request; amount empty = default (smaller of deposit unmatched and target due); blocked above either; blocked until GL coding is confirmed and every coding row has an account code and a cost centre; Save writes GL tags Confirmed with the codes AR chose; returns to the record it was opened from |
| `UA-BSU-new` | New (list action on Statement uploads): opens the upload form (catalog item Bank statement upload) |
| `UA-BSU-save` | Save to bank statements → submits the catalog item: creates the RITM (sc_req_item, one per bank account per day); a flow parses the CSV with the bank's template, inserts one x_ar_bank_statement row per deposit referencing the RITM, and closes the RITM complete; then opens the bank statement lines of that RITM (list of x_ar_bank_statement where bsu = the RITM; BSU decision 23) |
| `UA-BSU-sample` | Demo only: generate a sample CSV in the bank's layout |
| `UA-BNK-upload` | Upload statement → opens the BSU page for this account |
| `UA-CUS-save` | Save (update) |
| `UA-CON-save` | Save (update) |
| `UA-BNK-save` | Save (update) |
| `UA-RAC-new` | New (list action) on Recon accounts (D37) |
| `UA-RAC-insert` | Submit (insert) |
| `UA-RAC-save` | Save (update) |
| `UA-CUS-new` | New (list action) |
| `UA-CON-new` | New (list action) |
| `UA-CCT-new` | New (list action) |
| `UA-INV-pdf` | Print or save as PDF: opens the invoice document for printing (in ServiceNow: download the generated PDF attachment) |
| `UA-BNK-newmode` | New payment mode (on the bank account): opens a new payment mode with the bank account filled in |
| `UA-PMD-new` | New (list action) |
| `UA-PMD-insert` | Submit (insert) |
| `UA-PMD-save` | Save (update) |
| `UA-RQL-newrel` | Add on the contract's Billing lines tab (#10 E10.7; label Add, CCI decision 24): new billing line with the contract filled in, no AR request |
| `UA-INV-newrel` | New invoice on the contract's Invoices tab (#10 E10.10, CCI decision 14): draft invoice with customer and contract filled in |
| `UA-BCT-newrel` | Add billing contact on the customer's Billing contacts tab |
| `UA-INV-insert` | Submit (insert) |
| `UA-RQL-insert` | Submit (insert) |
| `UA-DOC-new` | New (list action): AR files a customer document by hand (D31) |
| `UA-DOC-insert` | Submit (insert) |
| `UA-DOC-save` | Save (update) |
| `UA-ACT-new` | New (list action) |
| `UA-CCT-save` | Save (update) |
| `UA-CCT-insert` | Submit (insert) |
| `UA-ACT-save` | Save (update) |
| `UA-ACT-insert` | Submit (insert) |
| `UA-BNK-new` | New (list action) |
| `UA-CUS-insert` | Submit (insert) |
| `UA-CON-insert` | Submit (insert) |
| `UA-SCH-insert` | Submit (insert) of a billing schedule created from the contract (CCI decision 8) |
| `UA-BNK-insert` | Submit (insert) |
| `UA-CON-newschedule` | New billing schedule (contract record, CCI decision 8) → new x_ar_billing_schedule form with contract (and customer) prefilled; AR sets the 2nd invoice's date as first billing date and picks the AR-i case (source_request) |
| `UA-CUS-newcontract` | New contract → new contract form with customer prefilled |

### Matching (manual only)

There is **no auto-matching** (decision D5). The *Suggested* tabs rank issued invoices for a deposit by
invoice number in the bank reference, amount fit and payer-name similarity (customer name, parent group,
bank-statement names), purely as a suggestion. The AR team always chooses and applies the allocation.
Only **issued** invoices receive deposits.

## Bank statement upload (BSU)

- One upload per bank account per statement day (previous day), CSV only, deposits (credits) only.
- Deposit ID: `DEP-<bank code><last 4 of account>-<YYMMDD>-<NNN>` (before-insert business rule).
- Parsing: Script Include `x_ar.BankStatementParser` with one column template per bank (or one Data Source + Transform Map per bank).

| Bank (mock alias) | Code | Date format | Header columns |
|---|---|---|---|
| Marina Bank | MB | `D MMM YYYY` | Transaction Date, Value Date, Transaction Code, Transaction Description 1, Transaction Description 2, Debit Amount, Credit Amount, Client Reference |
| Orchard Bank | OB | `DD/MM/YYYY` | Transaction date, Value date, Txn Type, Description, Remarks, Withdrawals (SGD), Deposits (SGD) |
| Union Straits Bank | US | `YYYY-MM-DD` | Date, Transaction ID, Description, Reference, Deposit, Withdrawal, Ledger Balance |

## Automation

To be defined by the owner (placeholder). Candidates seen in the prototype:
- On AR request insert: assignment to AR team group, notification to the group.
- On state change: notifications to the requester (Awaiting info, Invoiced, Rejected).
- Reminder if a bank account has no upload for yesterday by a cut-off time (optional; controls kept out for now).

## Open questions

1. Should the project team see payment status of their invoices on the portal (currently only number, issue date and due date)?
2. Approval step before *Issue invoice* (e.g. AR manager above a threshold)?
3. Invoice output: PDF generation and delivery to the customer (email, portal)? Numbering format?
4. Credit notes: separate table or negative invoice? How do SLA credits on contracts flow in?
5. Multi-currency: SGD only, or currency per contract?
6. BSU: who may upload statements, and can a wrong upload be deleted and redone? (see docs/modules/BSU/README.md)
7. Who maintains customers and contracts: AR team only, or also project team via portal?
8. Does an AR request ever produce more than one invoice (e.g. instalments)?
