# AR-xvi — change log

One row per change, newest last. Quote build-note IDs added (`New IDs`) and retired (`Retired IDs`).

| Date | Change |
|---|---|
| 2026-12-21 | Module created (decisions 1–5, D35): workspace-created case, no portal form, same pattern as AR-xi. List *All AR-xvi* with **New**; case form with 1. General information (Requester picked by AR), 2. Reconciliation details (Bank account, Recon date, Description), 3. Attachments (Control book, Bank recon statement, Bank statement, GL balance and activity/transaction reports), 4. Internal review. One demo case. New IDs: `LST-REQ-ARXVI`, `REQ-FV-ARXVI`, `UA-REQ-newarxvi`, `REQ.bank_recon_account`, `REQ.doc_control_book`, `REQ.doc_bank_recon_statement`, `REQ.doc_bank_statement`, `REQ.doc_gl_balance_activity`. Shared (AR-xi): `REQ.requested_for`, `REQ.recon_date`, `REQ.recon_description`, `REQ.endorsement_date`, `REQ.remarks`, `UA-REQ-insert`, `PT-81`. Retired IDs: none. |
| 2026-12-21 | Recon accounts and auto-creation (decisions 6–8, D37), as AR-xi: Bank account becomes a reference to the Recon accounts master table, read-only on auto-created cases; auto-created cases routed to the processing officer or by AWA; state Assigned and the 5-day reminder; requester selected by the officer. Demo case replaced by two auto-created cases. Changed IDs: `REQ.bank_recon_account` (Choice → Reference). New IDs: see AR-xi. Retired IDs: none. |
