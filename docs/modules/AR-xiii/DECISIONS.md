# AR-xiii — decisions

Numbers are stable: never renumber or reuse one. A changed decision gets a new row that says which one
it replaces, and the old row is struck through. Cross-module decisions go to `docs/DECISIONS.md` (D1, D2, …).

| # | Question | Decision | Date |
|---|---|---|---|
| 1 | One form or two | **One form for AR-xiii and AR-xiv** (D34): the first section 2 question *I'm here to ___ imprest Account* picks **Recoup (AR-xiii)** or **Reconcile (AR-xiv)**. One catalogue tile *AR-xiii · AR-xiv*. The case records `ar_form = IMP` and the choice in `imprest_action`, like Collections (D30). Assumed by Claude from the owner's field list (owner did not answer; to confirm, open question 5). | 2026-12-20 |
| 2 | Fields | Section 2: Date of request, I'm here to ___ imprest Account (Recoup / Reconcile), Imprest account (dropdown), Subject (help *please enter in this format:<Imprest account - MM/YYYY>.*), Description (owner). | 2026-12-20 |
| 3 | Scope of this build | Portal form plus a basic case: list *All Imprest account* and a form view; no processing yet. No Excel, no tasks (assumed by Claude; owner did not answer). | 2026-12-20 |
| 4 | Mandatory and defaults | Every section 2 field **mandatory**, no defaults (assumed by Claude; to confirm, open question 5). | 2026-12-20 |
