# AR-xi — decisions

Numbers are stable: never renumber or reuse one. A changed decision gets a new row that says which one
it replaces, and the old row is struck through. Cross-module decisions go to `docs/DECISIONS.md` (D1, D2, …).

| # | Question | Decision | Date |
|---|---|---|---|
| 1 | How is the case created | **No portal form: created in the workspace** (D35). AR uses **New** on the list *All AR-xi* and picks the **Requester** in General information; the requester sees the case in My requests and on the ticket page (owner). | 2026-12-21 |
| 2 | Fields | General information (requester picked by AR), *Deposit or imprest account* dropdown, Recon date, Description (owner). The account dropdown is modelled as an account type (Deposit account / Imprest account) plus an *Account* dropdown filtered by type (assumed by Claude, open question 1). | 2026-12-21 |
| 3 | Attachments | **Deposit account:** GL activity report, Deposit recon statement (PDF), Deposit recon statement (Excel). **Imprest account:** Cash book recon statement (PDF / Excel), Bank recon statement (PDF / Excel), Bank statement (owner). Shown by account type. *PDF and excel* read as two files, *pdf/excel* as one file of either type (assumed by Claude, open question 3). | 2026-12-21 |
| 4 | Internal review | Section **4. Internal review**: Assignment group, Assigned to (the owner's *assignment officer*), Date of endorsement, State, Remarks. **Status is the case State** (the AR-00 states); to be discussed with the client (owner). | 2026-12-21 |
| 5 | Mandatory | Requester, Requesting department, Deposit or imprest account, Account, Recon date, Description and State mandatory; attachments, Date of endorsement and Remarks optional (assumed by Claude, open question 3). | 2026-12-21 |
| 6 | AR-xi imprest vs AR-xiv | **Kept separate** from AR-xiv (Reconcile on the portal Imprest account form) (owner). | 2026-12-21 |
| 7 | Account lists | ~~Placeholder accounts (Deposit account A, B; Imprest account A, B, C) until the client gives the lists (owner: ask the client).~~ Replaced by decision 13. | 2026-12-21 |
| 8 | Recon date | Replaced by **Recon period** (month and year) on AR-xi; AR-xvi keeps Recon date (owner). | 2026-12-21 |
| 9 | Assigned state | New state **Assigned** for AR-xi and AR-xvi only: New → Assigned when an officer is set (job, AWA, Assign to me, Assigned to); the officer changes it to Work in progress (owner). | 2026-12-21 |
| 10 | Reminder | A case still Assigned **5 days** (system property) after it was assigned gets a reminder to the processing officer (owner). Repeated every 5 days while still Assigned (assumed by Claude, open question 10). | 2026-12-21 |
| 11 | Account on auto-created cases | The account (and account type) is **read-only** when it comes from the master list (owner). | 2026-12-21 |
| 12 | Requester on auto-created cases | Empty when the job creates the case; the **officer selects** it (mandatory on Save) (owner). | 2026-12-21 |
| 13 | Account list | The **Recon accounts** master table (D37) feeds the Account reference and the auto-creation; it holds **deposit and imprest** accounts, each tagged to an assignment group and optionally a processing officer (owner). Manual New stays (assumed by Claude, open question 12). | 2026-12-21 |
