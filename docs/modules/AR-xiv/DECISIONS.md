# AR-xiv — decisions

Numbers are stable: never renumber or reuse one. A changed decision gets a new row that says which one
it replaces, and the old row is struck through. Cross-module decisions go to `docs/DECISIONS.md` (D1, D2, …).

| # | Question | Decision | Date |
|---|---|---|---|
| 1 | Form and Expedited | **AR-xiv is the Imprest account reconcile form on its own** (D36). **No urgent / Expedited** (owner). | 2026-12-21 |
| 2 | Fields | Imprest account (dropdown, as AR-xiii); *Date of request* becomes **Month / year of reconcile** (month and year, mandatory); **Subject removed**; **Description becomes the shared optional Remarks** (owner). | 2026-12-21 |
| 3 | Uploads | All **PDF**. **SPS department: Cashbook, Bank recon statement and Bank statement. Other departments: Cashbook and Bank statement.** Decided by the requesting department in General information (owner). Each listed upload mandatory (assumed by Claude; open question 1). The Excel version is dropped. | 2026-12-21 |
