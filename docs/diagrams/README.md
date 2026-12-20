# Diagrams

Excalidraw diagrams for the Receivables Desk (D33). The end-to-end canvas is
[`end-to-end.excalidraw`](end-to-end.excalidraw): core flow on top, data model below. View and share it at
<https://veranzy.github.io/ServiceNowARdemo/diagram.html>, with links `#core-flow`, `#data-model`, `#all` or a box id
(e.g. `#m-invoice`). Edit it there (**Edit**, then **Download .excalidraw**) or at excalidraw.com (**Open**), and
commit the file back here.

## Style: clean corporate (owner, 2026-12-20)

Use this style for the canvas and for every diagram drawn in a chat.

| Setting | Value |
|---|---|
| Lines | Straight: `roughness: 0` (Architect) |
| Font | Sans-serif: `fontFamily: 2` (Helvetica); labels 16, arrow labels 14, section titles 22, page title 30 |
| Boxes | Rounded corners (`roundness: {type: 3}`), stroke 1.5, soft tint fill, text `#1b1e23` |
| Arrows | `#5f6670`, stroke 1.5, triangle head; labels in the same grey |
| Sections | Fill `#f7f8fa`, stroke `#d0d7de`; lanes inside a section white with stroke `#e1e5ea` |
| Titles | Page and section titles `#102c40`; other free text `#5f6670` |
| Legend | None |

Box colours come from the demo's own tokens (`css/styles.css`), one per kind of step or table:

| Kind | Fill | Stroke |
|---|---|---|
| Portal (project team) | `#e3e9f6` | `#23458f` |
| AR case and AR team step | `#e1eaf0` | `#102c40` |
| Invoice | `#dff1e7` | `#1d7a4f` |
| Billing schedule and daily job | `#fbefd6` | `#9a6200` |
| Bank statements, master data tables | `#dff3f6` | `#00718f` |
| Rule to stress (e.g. no auto-match, D5), allocation | `#f8e1de` | `#b03a2e` |
| Manual step or platform table (`core_company`, `sc_req_item`) | `#eef0f2` | `#5f6670` |

Keep one kind per colour. A box that opens a demo screen gets a `link` (`./#/ws/…` or `./#/portal/…`).
