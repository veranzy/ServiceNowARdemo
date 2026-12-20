# AR-xiii — decisions

Numbers are stable: never renumber or reuse one. A changed decision gets a new row that says which one
it replaces, and the old row is struck through. Cross-module decisions go to `docs/DECISIONS.md` (D1, D2, …).

| # | Question | Decision | Date |
|---|---|---|---|
| 1 | One form or two | **One form for AR-xiii and AR-xiv** (D34): the first section 2 question *I'm here to ___ imprest Account* picks **Recoup (AR-xiii)** or **Reconcile (AR-xiv)**. One catalogue tile *AR-xiii · AR-xiv*. The case records `ar_form = IMP` and the choice in `imprest_action`, like Collections (D30). Assumed by Claude from the owner's field list (owner did not answer; to confirm, open question 5). | 2026-12-20 |
| 2 | Fields | Section 2: Date of request, I'm here to ___ imprest Account (Recoup / Reconcile), Imprest account (dropdown), Subject (help *please enter in this format:<Imprest account - MM/YYYY>.*), Description (owner). | 2026-12-20 |
| 3 | Scope of this build | Portal form plus a basic case: list *All Imprest account* and a form view; no processing yet. No Excel, no tasks (assumed by Claude; owner did not answer). | 2026-12-20 |
| 4 | Mandatory and defaults | Every section 2 field **mandatory**, no defaults (assumed by Claude; to confirm, open question 5). | 2026-12-20 |
| 5 | Recoup fields | ~~Urgent request in the Recoup section~~ (moved by decision 9). Section **3. Recoup** (shown for Recoup): *Imprest float number*, free-text reference, **mandatory**; *Urgent request* Yes / No, default No, **Yes shows the urgent explanation, mandatory** (like AR-x Expedited; owner); a message to download the template, with a *Download template* link; a message about supervisor approval; other supporting documents (optional). | 2026-12-20 |
| 6 | Reconcile uploads | Section **3. Reconcile** (shown for Reconcile): *Cashbook and bank recon statement (PDF)* **mandatory, PDF only**; *Excel version* optional (xlsx / xls); *Bank statements* optional (owner). | 2026-12-20 |
| 7 | Recoup messages and template | Placeholder wording until the owner gives it: *Please download the template, fill it in and attach it.* and *This request needs your supervisor's approval.*; the template is a placeholder file (owner). | 2026-12-20 |
| 8 | Acknowledgement | **4. Acknowledgement** at the end of the form (owner): the AR-x checkbox *I confirm the information above is correct.* (same variable `acknowledgement`), optional as on AR-x (assumed by Claude; to confirm, open question 9). | 2026-12-20 |
| 9 | Urgent request for both | **Urgent request moves to section 2, right after General information, for both Recoup and Reconcile** (owner; replaces the Urgent request part of decision 5). Yes / No, default No; Yes shows the urgent explanation, mandatory. Sections now: 1. General information, 2. Urgent request, 3. Imprest account, 4. Recoup or 4. Reconcile, 5. Acknowledgement. Answers open question 6. | 2026-12-20 |
