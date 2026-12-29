# BSU GL tagging (proposal)

**Status:** **decided by the owner on 2026-12-20** and built in the prototype: D38, BSU decision 38, CCI decision 26,
AR-i decision 44, AR-iii decision 26. **Amended 2026-12-30 (BSU decision 40):** GL coding is confirmed on New allocation
and tags are saved Confirmed; the Coding tab stays for review and later edits. These diagrams stay as the 2026-12-20
detailed view. The end-to-end canvas has the new tables.

| Diagram | View | What it shows |
|---|---|---|
| [`flow.excalidraw`](flow.excalidraw) | [Open](https://veranzy.github.io/ServiceNowARdemo/diagram.html?file=proposals/bsu-gl-tagging/flow.excalidraw) | Tagging on match: AR saves a match → GL tagger splits the allocation value over the source lines → GL tags (Proposed) on the bank line → AR confirms; Remove match sets tags to Removed |
| [`data-model.excalidraw`](data-model.excalidraw) | [Open](https://veranzy.github.io/ServiceNowARdemo/diagram.html?file=proposals/bsu-gl-tagging/data-model.excalidraw) | Schema: new `x_ar_gl_tag` and `x_ar_invoice_line`, new fields on the bank line, AR5 case lines and the AR case; AR3 coding open |

**Owner direction (2026-12-20):** all GL tagging is done at bank line level, when AR saves a match. Every GST amount is
tagged: per invoice line, AR chooses a separate GST tag (its GST account code and cost centre) or GST inside the line's
tag. On a partial match the matched amount is split over the lines pro rata, and each line's share into net and GST
(GST worked out first, kept at cents without rounding up, net = share − GST).

**Source:** [`tools/diagrams/bsu_gl_tagging.py`](../../../../tools/diagrams/bsu_gl_tagging.py) (convert with
`tools/diagrams/convert.cjs`, see [`../../README.md`](../../README.md)). Change the source, not the files by hand.

**Context and open points:** AR-iii open questions 21 (AR3 coding) and 22 (AR5 coding, working assumption), CCI
decision 25 and open question 21 (invoice lines), BSU open question 11 (payment mode default), GST coding options
(separate row or inside the line), export to the external system (later). Client review page: *Bank line coding*
(Claude artifact, owner's account).
