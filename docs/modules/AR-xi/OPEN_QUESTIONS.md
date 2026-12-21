# AR-xi — open questions

Every question has an owner. Answered ones are struck through with the answer and the decision number;
parked ones link their GitHub issue (label `AR-xi`).

1. Wording to confirm: form name *Deposit / imprest account reconciliation*, section names *2. Reconciliation details*, *3. Attachments*, *4. Internal review*, field labels *Deposit or imprest account* and *Account*, list name *All AR-xi*, and the case short description *<account type> recon – <account> – <recon date>*. Is one dropdown (account type) enough, or is the specific account needed too (decision 2)? (Owner)
2. ~~The real deposit and imprest account lists, and how they are managed: a fixed choice list, or the Bank accounts table (type Deposit account) plus an imprest account list? (Client)~~ Answered: a new master table *Recon accounts*, deposit and imprest (decision 13, D37).
3. Attachments: which are mandatory? Is *Deposit recon statement (PDF and excel)* two files and *(pdf/excel)* one file of either type (decision 3)? Can an attachment take several files? (Owner)
4. Status: the case states are used for now (decision 4). Does the client need a review status (e.g. Pending endorsement, Endorsed, Returned)? (Client)
5. Date of endorsement: who endorses, and must it be set before Closed complete? (Client)
6. *Assignment officer* is shown with the standard label *Assigned to* (shared by every AR case). Keep it, or relabel on this form only? (Owner)
7. AR-xi Imprest account recon and AR-xiv (portal Reconcile) are separate (decision 6): when is each used, so the same recon is not filed twice? (Client)
8. Should the requester get an email when AR creates the case? (Owner)
9. Recon forms per account: which accounts get AR-xi, AR-xvi or both? Does AR-xvi reconcile the same deposit accounts, or the bank accounts used by BSU? (Client)
10. Reminder: calendar or working days? Once, or every 5 days while still Assigned (assumed)? Should the group manager be copied? (Client)
11. Advanced Work Assignment: queue, capacity and channels for unassigned auto-created cases; accepting a case sets Assigned (assumed). (Owner)
12. Is manual **New** still needed now that cases are auto-created (kept for ad hoc recons)? (Owner)
13. Auto-creation: on which day does the job run, how often (monthly assumed), and for which period (the previous month assumed)? (Client; owner to get back)
14. The real account list (about 10–11 deposit accounts mentioned) with assignment groups and processing officers, and the groups themselves (the demo has one group). (Client)
