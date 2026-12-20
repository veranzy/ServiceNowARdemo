# Diagrams

Excalidraw diagrams for the Receivables Desk (D33). The end-to-end canvas is
[`end-to-end.excalidraw`](end-to-end.excalidraw): core flow on top, data model below. View and share it at
<https://veranzy.github.io/ServiceNowARdemo/diagram.html>, with links `#core-flow`, `#data-model`, `#all` or a box id
(e.g. `#m-invoice`). Edit it there (**Edit**, then **Download .excalidraw**) or at excalidraw.com (**Open**), and
commit the file back here.

## Folders and links

| Folder | What goes there |
|---|---|
| `docs/diagrams/` | The end-to-end canvas (`end-to-end.excalidraw`) and this README |
| `docs/diagrams/proposals/<module>-<topic>/` | Diagrams for a proposal not yet decided (e.g. `proposals/bsu-gl-tagging/`), with a `README.md` giving the status, the diagrams and their view links. Lower case, hyphens, module code first |

Any diagram in this folder opens in the viewer with `diagram.html?file=<path under docs/diagrams/>`, e.g.
<https://veranzy.github.io/ServiceNowARdemo/diagram.html?file=proposals/bsu-gl-tagging/data-model.excalidraw>. Each
proposal's diagrams are generated from its own source in `tools/diagrams/` (e.g. `bsu_gl_tagging.py`), converted with
`convert.cjs` like the canvas. When a proposal is agreed, record the decisions and move the parts that change the core
flow or table links into the canvas.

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

## Draw a diagram in a chat

1. Use the **Excalidraw connector**: call `read_me` once per chat, then `create_view` with a JSON array of elements.
2. Start the array with a `cameraUpdate` (sizes 4:3 only: 800×600, 1200×900 or 1600×1200). Add more camera moves to walk
   the reader through a large diagram; end on the whole picture.
3. Draw in reading order: section, then each box with its label, then its arrows, then the next box.
4. Apply the style above on every element: `roughness: 0`, `fontFamily: 2` (also inside `label`), the box colours by
   kind, arrows `#5f6670` with `endArrowhead: "triangle"`. Text 16 or larger (arrow labels 14).
5. Boxes 200 × 80 with at least 50 px between them; keep labels to two short lines (about 22 characters each) or the
   text spills out. Put a label on an arrow only when the arrow is long enough for it.
6. To change a diagram already drawn in the chat, start a new `create_view` with `{"type": "restoreCheckpoint", "id": …}`
   and add or `delete` elements.
7. For a **data model**, draw tables in the schema style (section *Data models: schema style* below), not as plain boxes.
8. To show the end-to-end canvas in a chat, run the generator (below) and pass its `view.json` to `create_view`.

## Update the end-to-end canvas

The canvas is generated, so layout and style stay consistent. Change the source, not the `.excalidraw` file by hand.

| File | What |
|---|---|
| [`../../tools/diagrams/end_to_end.py`](../../tools/diagrams/end_to_end.py) | The source: grid (6 columns, `C`), sections, lanes, boxes, arrows and the style. `box(id, column, y, text, kind, link)`, `arrow(id, from, side, to, side, label)` |
| [`../../tools/diagrams/convert.cjs`](../../tools/diagrams/convert.cjs) | Turns the generated skeleton into a real `.excalidraw` file with the Excalidraw library |
| [`end-to-end.excalidraw`](end-to-end.excalidraw) | The result, read by `diagram.html` |
| `../../diagram.html` | The viewer: sections `#core-flow` (zone `zone-flow`), `#data-model` (zone `zone-model`), any box id |
| `DIAGRAM_BOX` in [`../../js/views/app.js`](../../js/views/app.js) | Which box the demo bar's **Diagram** link opens for each workspace list |

Steps:

1. Edit `tools/diagrams/end_to_end.py`. **Box ids are stable** (they are shared links and used by `DIAGRAM_BOX`):
   `p…` portal steps, `w…` workspace steps, `b…` bank statement steps, `m-<table>` data model tables (the card's
   header; its body is `m-<table>-body`, its field lines `m-<table>-fields`; relationships `r-<child>-<parent>`). Add new ids;
   don't rename or reuse old ones. A box that opens a demo screen gets a link such as `"/ws/list/invoices/all"`.
2. Fetch the Excalidraw packages once per session:
   ```
   mkdir -p /tmp/excalidraw-npm && cd /tmp/excalidraw-npm
   npm pack @excalidraw/excalidraw@0.17.6 react@18.2.0 react-dom@18.2.0
   for f in *.tgz; do d=${f%.tgz}; mkdir -p $d && tar xzf $f -C $d; done
   ```
3. Generate and convert (from the repo root):
   ```
   python3 tools/diagrams/end_to_end.py /tmp/canvas
   NODE_PATH=$(npm root -g) node tools/diagrams/convert.cjs /tmp/canvas/skeleton.json docs/diagrams/end-to-end.excalidraw
   ```
4. Look at it: serve the repo (`python3 -m http.server`) and open `diagram.html#all`, `#core-flow`, `#data-model`.
   Check that no label spills out of its box and no arrow crosses a box. (`diagram.html` loads the library from
   unpkg; if that host is blocked, route it to `/tmp/excalidraw-npm` in Playwright.)
5. If a list's box changed, update `DIAGRAM_BOX`. Commit the source and the `.excalidraw` file together, in the same
   commit as the flow or table change (D33).

The owner may also edit the canvas by hand in `diagram.html` (**Edit**, **Download .excalidraw**). Then port the change
into `end_to_end.py` too, or the next generated version will undo it.

## Data models: schema style (owner, 2026-12-20)

Draw every data model (canvas and chat) so it reads like a database schema, not as boxes with prose.

| Setting | Value |
|---|---|
| Table | Two stacked rectangles, square corners (no `roundness`), stroke 1.5, `roughness: 0` |
| Header | Height 36, the kind's soft tint fill and stroke (colour table above); text = the table name (`x_ar_…`), plus a short role in brackets when it helps (`(NEW)`, `(AR4 row)`); `fontFamily: 2`, size 16 |
| Body | White fill (`#ffffff`), the kind's stroke; one field per line in monospace (`fontFamily: 3`), size 16, text `#1b1e23`, left-aligned 12 px inside the box, about 20 px per line |
| Field line | `PK sys_id` first; references as `FK <column> -> <table>` (the target may be left out when an arrow shows it); other columns as `   <column>  <Type>` (three spaces where PK / FK would be); a proposed new column on an existing table starts with `+`; optional references end with `(opt)`. List the columns that matter for the diagram, not every column |
| Relationship | Grey arrow (`#5f6670`, stroke 1.5, triangle head) from the referencing table (at the FK line where possible) to the referenced table's header; label `N : 1` (size 14) where it adds meaning. Use elbow routes (horizontal and vertical segments) and avoid crossing lines |
| Proposed or open | A table or relationship still open is dashed (`strokeStyle: "dashed"`) |
| Notes | Rules that don't fit a table (e.g. how undo works) go in one grey free-text note (`#5f6670`) under the diagram; no legend |

In the canvas, the data model follows this style through `card()` and `rel()` in `tools/diagrams/end_to_end.py`: list a card's
fields there with the types from `js/schema.js` (`("FK", column, "(arrow)")` when a `rel()` draws the reference, else the
target table; add ` (opt)` when the reference is not mandatory). Cards sit on a 4-column grid; routes run through the
gaps between cards and must not cross.
