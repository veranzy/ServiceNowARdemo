# AR-xvi — decisions

Numbers are stable: never renumber or reuse one. A changed decision gets a new row that says which one
it replaces, and the old row is struck through. Cross-module decisions go to `docs/DECISIONS.md` (D1, D2, …).

| # | Question | Decision | Date |
|---|---|---|---|
| 1 | How is the case created | **No portal form: created in the workspace** (D35), like AR-xi: **New** on *All AR-xvi*, AR picks the **Requester**; the requester sees the case in My requests (owner). | 2026-12-21 |
| 2 | Fields | General information (requester picked by AR), Bank account dropdown, Recon date, Description; uploads Control book, Bank recon statement, Bank statement, GL balance and activity/transaction reports (owner). | 2026-12-21 |
| 3 | Bank account list | ~~Placeholder choices Bank account A, B, C until the client gives the list (owner: ask the client).~~ Replaced by decision 6. | 2026-12-21 |
| 4 | Internal review | As AR-xi decision 4: Assignment group, Assigned to, Date of endorsement, State (the case state, to discuss with the client), Remarks (owner). | 2026-12-21 |
| 5 | Mandatory | Requester, Requesting department, Bank account, Recon date, Description and State mandatory; uploads, Date of endorsement and Remarks optional (assumed by Claude, open question 3). | 2026-12-21 |
| 6 | Bank account list | The **Recon accounts** master table (D37): accounts tagged AR-xvi feed the Bank account reference and the auto-creation (owner). | 2026-12-21 |
| 7 | Bank account on auto-created cases | Read-only when it comes from the master list (owner). | 2026-12-21 |
| 8 | Assigned, reminder, requester | As AR-xi decisions 9, 10 and 12: state Assigned, reminder after 5 days still Assigned, requester selected by the officer (owner). | 2026-12-21 |
