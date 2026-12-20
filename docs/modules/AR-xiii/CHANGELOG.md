# AR-xiii — change log

One row per change, newest last. Quote build-note IDs added (`New IDs`) and retired (`Retired IDs`).

| Date | Change |
|---|---|
| 2026-12-20 | Module created (decisions 1–4, D34): one portal form *Imprest account* for AR-xiii (Recoup) and AR-xiv (Reconcile): General information, then Date of request, I'm here to ___ imprest Account, Imprest account, Subject, Description, all mandatory. Catalogue tile *AR-xiii · AR-xiv* active; `ar_form` gains IMP; workspace list All Imprest account and form view. New IDs: `PT-74`, `PT-75`, `LST-REQ-IMP`, `REQ-FV-IMP`, `REQ.request_date`, `REQ.imprest_action`, `REQ.imprest_account`, `REQ.imprest_subject`, `REQ.imprest_description`. Retired IDs: none. |
| 2026-12-20 | Recoup and Reconcile sections and acknowledgement (decisions 5–8): 3. Recoup (Imprest float number, Urgent request with mandatory explanation on Yes, template message with Download template, supervisor approval message, other supporting documents); 3. Reconcile (Cashbook and bank recon statement PDF mandatory, Excel version and Bank statements optional); 4. Acknowledgement. Workspace: Recoup / Reconcile sections on the form view, own ribbon (Action, Imprest account, Urgent request or recon statement), no Billing lines / Invoices tabs. New IDs: `PT-76`–`PT-79`, `REQ.imprest_float_number`, `REQ.urgent_request`, `REQ.doc_cashbook_recon`, `REQ.doc_recon_excel`, `REQ.doc_bank_statements`. Shared: `REQ.acknowledgement` (AR-x), `REQ.urgent_explanation` (AR-ii, AR-x), `UA-PT-xltemplate`, `PT-08`. Retired IDs: none. |
