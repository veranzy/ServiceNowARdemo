# AR-00 — change log

| Date | Change |
|---|---|
| 2026-11-12 | **Module created** in the restructure (D27) from the shared parts of the old ARF module (catalogue, ARF decisions 1 and 17, Context D22, open questions 4 and 11) and the old GIR module (CC on the portal, open question 5). Earlier history of these parts: [AR-i change log](../AR-i/CHANGELOG.md) (catalogue 2026-11-02, General information 2026-11-10, department sub-BU 2026-11-12) and [AR-ix change log](../AR-ix/CHANGELOG.md) (CC visibility 2026-11-10). No IDs added or retired. |
| 2026-11-16 | **Owner change (decision 4):** case states replaced (New / Work in progress / Awaiting requestor information / Closed complete / Closed incomplete / Cancelled); State is a dropdown on the Details tab, journalled on Save; **Substate** (Awaiting input / Awaiting comment) for Awaiting requestor information only, read-only otherwise, not on the portal; **Assignment group** (Accounts Receivable) above Assigned to. Case actions: Assign to me, Save (AR-i also Link to customer). Portal: closed incomplete / cancelled alert replaces the rejected alert. Demo CSV: `in_progress` → `work_in_progress`, `completed` → `closed_complete`; new columns `substate`, `assignment_group`. **Retired IDs:** `UA-REQ-info`, `UA-REQ-reject`, `UA-REQ-linkctr`, `UA-REQ-girocomplete`, `REQ-LINKCTR`. **New IDs:** `REQ.substate`, `REQ.assignment_group`. |
| 2026-11-16 | State Closed complete on an AR-i now also generates the 1st invoice (CCI decision 8) and is blocked until the case is linked to customer and contract. No IDs added or retired here. |
| 2026-11-17 | Form categories documented: Billing (AR-i), Collections (AR-iii, AR-iv, AR-v; D28), GIRO (AR-ix). No screen change. |
| 2026-11-17 | Catalogue: AR-iii, AR-iv and AR-v tiles active (name *Collections*, placeholder); each opens the one Collections form with the type preselected (D30). `ar_form` gains the choice COL. |
| 2026-11-17 | D31: Link to customer retired; AR-i and AR-ix cases get a Link section on Details. |
| 2026-11-25 | Catalogue: AR-ii tile active (*Refund request*, AR-ii module, #13); `ar_form` gains AR-ii; AR requests menu gains All AR-ii and Open AR2 tasks. |
| 2026-11-25 | Catalogue: AR-x tile active (*Refund (payment / journal)*, AR10, #14); `ar_form` gains AR-x; AR requests menu gains All AR-x and Open AR10 tasks. Shared Excel template upload (`PT-69`) for AR-ii and AR-x. |
| 2026-12-20 | Catalogue: one tile *AR-xiii · AR-xiv Imprest account* active (AR-xiii module, D34); `ar_form` gains IMP; AR requests menu gains All Imprest account. |
