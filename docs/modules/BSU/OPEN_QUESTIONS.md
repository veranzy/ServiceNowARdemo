# BSU — open questions

1. Who may upload: any AR team member, or a named few?
2. Should an upload be deletable/re-uploadable if the wrong file was used? *(Now an RITM, decision 12: corrections could follow the RITM process.)*
3. Non-customer deposits stay in the to-match list (decision 10). Revisit if the list gets noisy?
4. ~~Cash application for Collections cases (D29): how the finder offers open cases and what an allocation records.~~ Built (decision 11).
5. ~~Can one BSU deposit be split across invoices and Collections cases together?~~ Yes (decision 15, 2026-11-18).
6. ~~Rename the finder labels?~~ Yes, proposed wording (decision 14, 2026-11-18).
7. ~~AR-iii cases have no amount, so they cannot be matched.~~ AR-iii rows now carry a Transaction Amount; the case is matched against its Total Amount (AR-iii decision 19, 2026-11-18).
8. How to track upload completeness (which bank accounts have no RITM for a statement day). Decided later (decision 16). (Owner)
9. Fallback Deposit ID for lines with no payment mode: `UNK-DDMMYY-XX` is a placeholder. What prefix and suffix? (Owner)
10. Deposit IDs repeat within a payment mode and day (decision 18). Is another unique reference needed when AR or the bank quotes a deposit? (Owner)
11. ~~Why do payment modes need an account code and a cost centre (decision 20)? E.g. default posting for deposits of that mode, or for Collections? Mandatory once confirmed?~~ **Answered 2026-12-20 (decision 38):** they code the unmatched part of the payment mode's bank lines (default remainder coding). (Owner)
12. Upload checks (decision 30): which ones block the upload and which only warn? Duplicate file now blocks and a same-day upload needs a reason (decision 33); the footer row is fixed (decision 32). Still open: wrong account at the same bank, dates outside the statement day. (Owner)
13. Real DBS, UOB and OCBC export layouts (sanitised: top lines, column row, sample rows, bottom lines) and file type (CSV or XLSX) per bank, to write the per-bank parse rules (decision 30). (Owner)
14. Which date is the bank line's date: value date (decision 18) or transaction date (what the prototype reads, labelled *Value date*)? (Owner)
15. Should later money movements that use a bank line (e.g. an AR-ii / AR-x refund of an overpayment) go through the same allocation table, with one more reference column per target, or get their own design? Decided later (decision 37). (Owner)
16. After decision 40, what should happen to GL tags already saved as Proposed on existing matches (demo localStorage is reset by persist version 3; a live instance would need a one-off confirm or rebuild)? (Owner)
17. *Match total* on the Deposit ID page (Future, decision 29) still saves without the New allocation coding step. Should that Future path open New allocation, or keep suggested codes Confirmed? (Owner)
18. ~~GST coding rows on New allocation use the same confirm checkbox as the net rows. Should a GST row be locked to the GST account, or stay editable like the other rows?~~ **Answered 2027-01-02 (decision 41):** not locked; the officer picks one of the GST codes. (Owner)
19. Which two GST codes does the finance team use (D41)? The demo has 2310 and a placeholder, 2320. (Owner)
20. Once GL coding is exported to the finance system, may AR still amend it here, or must a correction be a reversal and a new entry (D43)? Nothing is exported yet. (Owner)
