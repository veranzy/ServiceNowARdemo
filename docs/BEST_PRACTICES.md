# Best practices: ServiceNow App Engine and accounts receivable

Checklist for agents and reviewers when designing or reviewing a change. Recorded decisions in
[`DECISIONS.md`](DECISIONS.md) and the module folders still win. If a practice here conflicts with a
decision, flag it; do not override the decision.

Each bullet is a practice, then **Demo:** what it means for this prototype and the ServiceNow build
it specifies. Links are vendor documentation.

## 1. ServiceNow App Engine (scoped app)

### Scoped tables and naming

- Scoped artefacts use the application namespace (`x_<company>_<app>_…`). The namespace cannot be
  changed later. Table and field names are lowercase ASCII and underscores.
  [Namespace identifier](https://www.servicenow.com/docs/r/application-development/c_NamespaceIdentifier.html),
  [Create a table](https://www.servicenow.com/docs/r/platform-administration/table-administration-and-data-management/t_CreateATable.html).
  **Demo:** `js/schema.js` uses placeholder scope `x_ar`. The build replaces it with the real
  `x_<company>_ar` prefix. Do not invent a second naming scheme in docs or Why text.

### Extending vs custom tables

- Extend a platform table when you need its fields and behaviour (Task, Requested Item). Create a
  custom table when the record is new to the platform. Prefer a new App Engine app over stretching
  an unrelated product.
  [Create a table](https://www.servicenow.com/docs/r/platform-administration/table-administration-and-data-management/t_CreateATable.html),
  [Use App Engine instead of customizations](https://www.servicenow.com/docs/r/application-development/servicenow-studio-classic/use-app-engine-instead-of-customizations.html).
  **Demo:** `x_ar_request` extends Task (D4). BSU upload is an RITM on `sc_req_item` (D32). Customer
  name is read from platform `core_company` (D26). Other AR tables stay custom (D1). Do not add CSM
  or `ast_contract`.

### Reference fields

- A reference stores a link to one other table. Use a reference qualifier to limit the picker.
  Use ACLs, not qualifiers, to hide records from a role.
  [Reference field](https://www.servicenow.com/docs/r/platform-administration/c_ReferenceField.html),
  [Reference qualifiers](https://www.servicenow.com/docs/r/platform-administration/c_ReferenceQualifiers.html).
  **Demo:** Link Customer / Link Contract, allocation targets, and GL account / cost centre are
  references. Qualifiers already specified: contracts of the linked customer; issued invoices with
  amount due; deposits with money left.

### ACLs and roles

- Give each scoped table table-level and field-level ACLs. Roles live in the app scope. Cross-scope
  ACLs are limited (field-level, role only).
  [Explore ACLs](https://www.servicenow.com/docs/r/platform-security/access-control/exploring-access-control-list.html),
  [Cross-scope creation restrictions](https://www.servicenow.com/docs/r/application-development/r_CreationRestrsAcrossAppScopes.html).
  **Demo:** two roles, `x_ar.project_team` (portal) and `x_ar.ar_team` (workspace) (D3). The demo
  does not enforce ACLs. Specs should still name who can read and write each table.

### Record producers and catalog

- A record producer creates a task-based record from the catalog. Use a catalog item (not a
  producer) when the result should be a requested item. Catalog UI policies control show / hide /
  mandatory on the form.
  [Record producer](https://www.servicenow.com/docs/r/xanadu/servicenow-platform/service-catalog/c_RecordProducer.html),
  [Catalog UI policy](https://www.servicenow.com/docs/r/zurich/servicenow-platform/service-catalog/c_ServiceCatalogUIPolicy.html).
  **Demo:** each portal AR form is a record producer that creates `x_ar_request` (D4, D9). BSU
  upload is a catalog item that creates an RITM (D32). AR-xi and AR-xvi have no producer (D35).

### Flow Designer over scripts

- For new process automation, ServiceNow recommends Flow Designer (Workflow Studio) over legacy
  workflow, and over business rules except when logic must run in a set order with other rules,
  immediately around a database write, or as a Script Include call.
  [Flow Designer](https://www.servicenow.com/docs/r/application-development/flow-designer.html).
  **Demo:** BSU parse-and-save, daily invoice check, recon auto-create and reminders are specified
  as flows or scheduled jobs. Keep before-insert rules for numbering and stored totals (BSU
  decisions 18, 37). Do not add demo-only automation that the build cannot express as a flow.

### UI policies vs client scripts

- Use UI policies for read-only, mandatory and visible. Use client scripts for validation,
  calculation or async calls. Policies load faster.
  [Working with policies and rules](https://www.servicenow.com/docs/r/application-development/form-builder-glide-family-release/form-builder-policies-rules.html).
  **Demo:** portal show / hide (Expedited justification, recurring vs one-off, Collections type)
  maps to catalog UI policies. GST on billing lines is a calculated field, not a typed amount (D25).

### Workspace UI

- Configurable Workspace pages are built in UI Builder / Workspace Builder: one record page per
  table, related lists as tabs, form and related-list actions as declarative actions. Extending
  pages with declarative actions in the app scope is the upgrade-safe path.
  [Record page](https://www.servicenow.com/docs/r/zurich/application-development/workspace-builder/configure-record-page-workspace.html),
  [Declarative actions](https://www.servicenow.com/docs/r/zurich/platform-user-interface/declarative-actions-landing.html).
  **Demo:** workspace record pages follow Horizon (D17): header, ribbon, tabs, related lists, side
  bar. Matching stays on the deposit, invoice and case records (BSU decision 21). Flag any control
  Workspace cannot deliver; do not add it. Demo bar, Show IDs, Why, Diagram and Reset demo stay
  off the product screens.

### Low-code first; avoid baseline customisation

- Configure before scripting. Do not copy and deactivate baseline artefacts. A new scoped app is
  the right place for a process that is not an existing product’s job.
  [Customization vs configuration](https://www.servicenow.com/docs/r/application-development/servicenow-studio-classic/sn-studio-custom-vs-config.html),
  [Build form and business logic](https://www.servicenow.com/docs/r/yokohama/application-development/build-form-and-business-logic.html).
  **Demo:** every screen element maps to a table, field, producer, UI action, business rule, widget
  or flow. Do not propose a custom widget where a related list or declarative action is enough.

### Import sets and transform maps for uploads

- Stage file data in an import set, then transform it onto the target table. Coalesce on a stable
  key when a re-import should update rather than duplicate. Reference fields need a match column,
  not a raw sys_id.
  [Data sources](https://www.servicenow.com/docs/r/integrate-applications/system-import-sets/c_DataSources.html),
  [Transform maps](https://www.servicenow.com/docs/r/zurich/integrate-applications/system-import-sets/c_CreatingNewTransformMaps.html).
  **Demo:** BSU CSV layouts differ by bank (D6, BSU decision 31: one bank-line table). The spec
  allows a parser or one data source + transform map per bank (BSU decision 30). AR-ii / AR-x Excel
  rows become tasks through import set → transform. Duplicate file fingerprint already blocks a
  second save (BSU decision 33).

### Source control

- Link a custom scoped app to its own Git repository on a non-production instance. Source control
  plus the Application Repository is the preferred deploy path for a new scoped app.
  [Source control](https://www.servicenow.com/docs/r/zurich/application-development/servicenow-studio-classic/source-control-integration.html),
  [Guidelines](https://www.servicenow.com/docs/r/australia/application-development/best-practices-use-source-control.html).
  **Demo:** this repo is the requirements source of truth, not the ServiceNow app repo. The build
  still needs a dedicated app repository and instance source-control link.

### ATF testing

- Keep Automated Test Framework tests in the scoped app and in Git so a clone does not wipe them.
  Run them on a test instance, not in production.
  [Validate app functionality](https://www.servicenow.com/docs/r/application-development/validate-app-functionality.html).
  **Demo:** `node tools/check.mjs --ci` and the smoke tests cover the prototype only. The build
  pack should name ATF cases for producer submit, BSU upload, allocation caps, and coding confirm.

## 2. Accounts receivable in established ERPs

Practices below are common to SAP S/4HANA FI-AR, Oracle Fusion Receivables, Microsoft Dynamics 365
Finance, and NetSuite. This app is a ServiceNow workflow and invoice record, not a full ERP
subledger. Use the list to spot gaps; do not add ERP features unless the owner asks.

### Customer master and credit

- Keep one customer master with payment terms, dunning procedure and (where used) a credit limit.
  Credit data has its own change history.
  SAP: [Customer master](https://help.sap.com/docs/SAP_ERP/72b431fb78a649da9c8b46951e64fb88/17e8d353ca9f4408e10000000a174cb4.html),
  [Credit master data](https://help.sap.com/docs/PRODUCT_ID/918bca53037f408f91a2295d04ac16bc/d28dfecf79e7448cac3b20b410f62ba8.html).
  D365: [Credit management on the customer](https://learn.microsoft.com/en-us/dynamics365/finance/accounts-receivable/cm-add-credit-mgmt-information-customer).
  **Demo:** customer, contract, bill-to and documents are master data maintained by AR (D22, D31).
  There is no credit limit or credit check. Ask before adding one.

### Invoice lifecycle

- An invoice is a controlled document: draft or incomplete, issued / posted, then settled or
  credited. Posted invoices are not silently rewritten.
  **Demo:** invoice state is draft / issued / cancelled (D2). Issue needs an Approval date.
  Generate invoice drafts from the case (CCI decision 23). Payment status is a roll-up of
  allocations, not a typed field.

### Cash application and matching rules

- ERPs match receipts to open items with rules (document number, amount, customer) and leave the
  rest for a clerk. Suggestions are normal; silent auto-clear is a product choice.
  SAP: [Clear Incoming Payments](https://help.sap.com/docs/sap_s4hana_on-premise/3cb1182b4a184bdd93f8d62e3f1f0741/340f87546ccd9c62e10000000a445394.html),
  [SAP Cash Application](https://help.sap.com/docs/PRODUCT_ID/76882b4bdf70467da9c68359d55b62d9).
  Oracle: [Match Receipts By](https://docs.oracle.com/en/cloud/saas/financials/26a/fairp/receipt-application-using-the-match-receipts-by-rule.html),
  [AutoCash](https://docs.oracle.com/en/cloud/saas/financials/26d/fairp/how-is-an-autocash-rule-set-selected-and-used.html).
  D365: [Settlement](https://learn.microsoft.com/en-us/dynamics365/finance/cash-bank-management/settlement-overview).
  NetSuite: [Customer payments](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_N1285644.html).
  **Demo:** D5 forbids auto-matching. Suggested tabs rank candidates only; Release 1 matching is
  Allocations › New allocation (BSU decision 29). Do not add auto-apply.

### Bank statement processing and reconciliation

- Import the bank file, post or stage each line, then match lines to books. Unmatched lines stay
  in a work queue. Reconciliation compares statement and ledger, not only AR invoices.
  SAP: [Electronic bank statement](https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/3cb1182b4a184bdd93f8d62e3f1f0741/94c6440a9b80427d9292651d32634b0d.html).
  D365: [Advanced bank reconciliation](https://learn.microsoft.com/en-us/dynamics365/finance/cash-bank-management/reconcile-bank-statements-advanced-bank-reconciliation).
  NetSuite: [Automated Cash Application](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_2164712765.html).
  **Demo:** BSU loads yesterday’s CSV per account (D6). Credits become bank lines; withdrawals are
  skipped (BSU decision 3). AR-xvi is a bank-reconciliation *case*, not a statement-to-ledger
  match. Non-customer credits stay unmatched (BSU decision 10).

### Unapplied and on-account cash

- Cash that is not yet applied stays visible: unidentified (no customer), unapplied (customer
  known, not applied), or on-account (held as a customer credit).
  Oracle: [Unapplied receipts register](https://docs.oracle.com/en/cloud/saas/financials/faofc/unapplied-receipts-register.html),
  [Applying receipts](https://docs.oracle.com/en/cloud/saas/financials/faofc/guidelines-for-applying-receipts-and-on-account-credit-memos.html).
  SAP Clear Incoming Payments can post on account.
  **Demo:** unmatched amount stays on the bank line. There is no payments table and no on-account
  customer credit (D7). Collections cases cover some money without an invoice (D28, D29).

### Partial, over and under payments

- A partial apply leaves the invoice open for the rest. An overpayment stays on the receipt or
  becomes a customer credit / deposit. An underpayment stays due, or is written off within a
  tolerance.
  D365: [Settlement results](https://learn.microsoft.com/en-us/dynamics365/finance/cash-bank-management/settlement-overview).
  NetSuite: leftover payment can become a customer deposit
  ([Applying a payment](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_N1288824.html)).
  **Demo:** allocation cannot exceed unmatched deposit or line amount due (D39). Invoice becomes
  Part paid. Overpay leftover stays unmatched on the bank line (delta, BSU decision 22). No
  tolerance write-off. Refunds are separate AR-ii / AR-x cases.

### Write-offs and tolerances

- Uncollectible or tiny residual amounts post to a write-off account with a reason code, often
  under an approval limit.
  SAP: [Write Off Receivables](https://help.sap.com/docs/sap_s4hana_on-premise/3cb1182b4a184bdd93f8d62e3f1f0741/a63144fa617b492d894e053ef8c017be.html).
  Oracle: receipt write-off limits in
  [Using Receivables Credit to Cash](https://docs.oracle.com/en/cloud/saas/financials/26d/faofc/using-receivables-credit-to-cash.pdf).
  D365: write-off from Collections
  ([Collections concepts](https://learn.microsoft.com/en-us/dynamics365/finance/accounts-receivable/cm-collections-concepts)).
  NetSuite: [Write off bad debt](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/bridgehead_N1481661.html).
  **Demo:** write-offs are out of scope unless the owner asks (`AGENTS.md`). Residuals stay as
  amount due.

### Credit and debit memos

- A credit memo reduces the customer balance and is applied to an invoice or held on account. A
  debit memo increases it. Both post to AR and revenue / tax.
  SAP: [Posting credit memos](https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/3cb1182b4a184bdd93f8d62e3f1f0741/7d4bd953189a424de10000000a174cb4.html).
  Oracle: [Credit memo accounting](https://docs.oracle.com/en/cloud/saas/financials/faofc/receivables-accrual-accounting-entries.html).
  D365: [Credit notes and settlement](https://learn.microsoft.com/en-us/dynamics365/finance/accounts-receivable/settle-partial-customer-payment-discounts-credit-notes).
  **Demo:** no credit or debit memo table. Invoice cancel is the only reverse of a billed amount.
  Ask before adding memos.

### Dunning and collections

- Overdue items are aged, then chased with staged letters or collector work, with a pause when
  the customer disputes.
  SAP: dunning on the customer master (link above).
  Oracle: [Aging methods](https://docs.oracle.com/en/cloud/saas/financials/25d/fairp/aging-methods.html).
  D365: [Collections concepts](https://learn.microsoft.com/en-us/dynamics365/finance/accounts-receivable/cm-collections-concepts).
  NetSuite: [Dunning](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4026576646.html).
  **Demo:** landing page shows overdue invoices. There is no dunning run. Collections forms
  (AR-iii / iv / v) record money collected *without* an invoice (D28), which is a different job
  from chasing unpaid invoices.

### Aging

- Age open receivables by due date (or document date) into buckets such as current, 1–30, 31–60,
  61–90, 90+.
  SAP: [AR Overview aging](https://help.sap.com/docs/s4hana-cloud-best-practices/accounts-receivable-j59-us/accounts-receivable-overview).
  D365: [Aging snapshot](https://learn.microsoft.com/en-us/dynamics365/finance/accounts-receivable/customer-aging-snapshot).
  NetSuite: [A/R Aging Summary](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_N1531392.html).
  **Demo:** workspace landing has receivables aging. Confirm bucket labels with the owner before
  changing them.

### GL posting and subledger-to-GL reconciliation

- AR documents create accounting: invoice to receivables and revenue; receipt to cash and
  unapplied or receivables. Period close reconciles the AR subledger to the GL control account.
  Oracle: [Using Receivables Credit to Cash](https://docs.oracle.com/en/cloud/saas/financials/26d/faofc/using-receivables-credit-to-cash.pdf)
  (Receivables to General Ledger reconciliation).
  **Demo:** GL tags on the bank line (account code, cost centre, net and GST) are coding for a
  later export (D38). The app does not post journals or reconcile a control account.

### Period close

- Finish posting invoices, receipts and adjustments; hold or close the AR period; then close GL.
  Closed periods reject new AR entries.
  D365: [Close Accounts receivable](https://learn.microsoft.com/en-us/dynamics365/finance/accounts-receivable/close-accounts-receivable).
  NetSuite: [Accounting preferences / periods](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_N1385293.html).
  **Demo:** no accounting period. Issue, match and coding can happen on any date.

### Audit trail and segregation of duties

- Keep who changed what. Split duties that ERPs treat as conflicts: create customer vs enter
  receipt; enter invoice vs enter receipt; reconcile bank vs enter receipts.
  Oracle: [AR Manager segregated role](https://docs.oracle.com/en/cloud/saas/financials/26b/oafrm/Accounts_Receivable_Manager_Segregated_Role_job_roles.html),
  [Prevent self-approval](https://docs.oracle.com/en/cloud/saas/financials/faofc/control-of-transaction-completion-setup.html).
  ServiceNow: audit / history on tables; ACLs by role.
  **Demo:** Record history is specified (D18) and mocked. Removed allocations and GL tags are kept
  (BSU decision 37). Two roles only (D3). The same AR user can upload, match, code and issue.
  Invoice issue already needs an Approval date; who may approve is not a separate role yet.

## 3. Current demo vs these practices

Focus: bank lines (BSU) → allocation → GL coding. Standing decisions stay in force.

### Where the design aligns

- Bank file in, one line per credit, preview before save, duplicate file blocked: same shape as
  ERP bank-statement import and ServiceNow import sets.
- Manual apply of part of a receipt to an open item, with a cap at the remaining amounts: same as
  ERP settlement / receipt application. Partial pay leaves the invoice Part paid.
- One allocation record linking cash to the open item, kept when reversed: same idea as Oracle
  application rows and D365 settlement history.
- Coding (account, cost centre, GST split) captured when cash is applied: a workable precursor to
  ERP cash and revenue accounting, even though this app does not post the GL.
- Workspace record pages, related lists and row actions: fit Configurable Workspace.
- No auto-match: stricter than ERP defaults, and already decided (D5). Suggested ranking is the
  ERP “recommendation” pattern without auto-clear.

### Where it diverges — open questions for the owner

These are review questions, not proposed changes.

1. **Receipt vs bank line.** ERPs usually create a customer receipt (or payment) and then apply
   it. This design applies the bank line itself (D7). Should the build stay bank-line-to-invoice,
   or later introduce a receipt record?
2. **Unapplied and on-account cash.** ERPs keep unidentified, unapplied and on-account balances
   on the customer. Here leftover cash stays unmatched on the bank line. Is that enough for
   refunds (AR-ii / AR-x) and for customer statements?
3. **Overpayment.** Allocation cannot exceed amount due, so extra cash stays on the line. Should
   leftover become a customer credit, a refund case, or stay unmatched until AR decides?
4. **Underpayment and tolerance.** A short pay leaves amount due. ERPs often write off a small
   residual within a tolerance. Is any write-off or tolerance in scope?
5. **Auto-match.** ERPs auto-apply exact matches. D5 forbids that. Should Suggested matches stay
   a later ranking aid only (BSU decision 29)?
6. **Withdrawals and non-AR credits.** BSU keeps deposits only; interest and transfers stay
   unmatched (BSU decisions 3, 10). Is bank reconciliation (AR-xvi) meant to cover those lines?
7. **GL coding vs posting.** Tags are confirmed on the bank line; export is later (D38). Who
   posts to the GL, and how will AR prove the tags equal the bank line and the invoice lines?
8. **Invoice accounting.** Issue does not create AR / revenue entries in this app. Is a later
   export of issued invoices in scope, or does another system own the AR subledger?
9. **Credit memos.** Corrections today are cancel-and-rebill or a refund case. Are credit / debit
   memos needed for sign-off?
10. **Dunning vs Collections forms.** ERP collections chase unpaid invoices. AR-iii / iv / v
    record money received without an invoice. Should unpaid-invoice chasing be a later module?
11. **Credit control.** No credit limit or hold. Needed for this client, or out of scope?
12. **Period close.** No open / closed AR period. Can matches and coding be dated in a closed
    finance period?
13. **Segregation of duties.** One AR role can upload, match, code and issue. Should upload,
    match, coding confirm and invoice issue be split, and should invoice approval be a different
    person from the issuer?
14. **ServiceNow import path.** BSU mapping allows a Script Include parser or import sets /
    transform maps. Which one should Release 1 specify?
15. **Scope prefix.** Specs use `x_ar_`. Confirm the real application scope before build.

When a review finds a new gap, add it here as a question. Do not change the prototype to “catch
up” with an ERP unless the owner asks.
