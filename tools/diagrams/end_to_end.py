"""End-to-end canvas source (D33). Layout + clean corporate style -> Excalidraw skeleton elements.
Usage: python3 tools/diagrams/end_to_end.py <out dir>
Writes skeleton.json (convert with tools/diagrams/convert.cjs) and view.json (the same canvas with camera moves,
ready for the Excalidraw connector create_view in chat). How to draw: docs/diagrams/README.md."""
import json, os, sys

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
DEMO = "./#"   # relative demo links: diagram.html sits next to index.html
C = [310, 560, 810, 1060, 1310, 1560]   # core flow column x (canvas 1960 wide)
W = 200

BLUE, GREEN, ORANGE, PURPLE, YELLOW, TEAL, RED = "#a5d8ff", "#b2f2bb", "#ffd8a8", "#d0bfff", "#fff3bf", "#c3fae8", "#ffc9c9"
STROKE = {BLUE: "#4a9eed", GREEN: "#22c55e", ORANGE: "#f59e0b", PURPLE: "#8b5cf6", YELLOW: "#f59e0b", TEAL: "#06b6d4", RED: "#ef4444"}

els, view = [], []
boxes = {}

def cam(x, y, w, h):
    view.append({"type": "cameraUpdate", "x": x, "y": y, "width": w, "height": h})

def add(e):
    els.append(e); view.append(e)

def zone(id, x, y, w, h, fill, stroke, title):
    add({"type": "rectangle", "id": id, "x": x, "y": y, "width": w, "height": h, "backgroundColor": fill,
         "fillStyle": "solid", "strokeColor": stroke, "strokeWidth": 1, "opacity": 35, "roundness": {"type": 3}})
    add({"type": "text", "id": id + "-t", "x": x + 16, "y": y + 8, "text": title, "fontSize": 22, "strokeColor": "#1e1e1e"})

def lane(id, y, h, title):
    add({"type": "rectangle", "id": id, "x": 10, "y": y, "width": 1940, "height": h, "backgroundColor": "transparent",
         "strokeColor": "#adb5bd", "strokeWidth": 1, "strokeStyle": "dashed", "roundness": {"type": 3}})
    add({"type": "text", "id": id + "-t", "x": 20, "y": y + 12, "text": title, "fontSize": 16, "strokeColor": "#495057"})

def box(id, col, y, text, fill, link=None, h=80, fs=16):
    e = {"type": "rectangle", "id": id, "x": C[col], "y": y, "width": W, "height": h, "backgroundColor": fill,
         "fillStyle": "solid", "strokeColor": STROKE[fill], "roundness": {"type": 3},
         "label": {"text": text, "fontSize": fs}}
    if link: e["link"] = DEMO + link
    boxes[id] = e; add(e)

def side(id, s):
    b = boxes[id]; x, y, w, h = b["x"], b["y"], b["width"], b["height"]
    return {"l": (x, y + h / 2), "r": (x + w, y + h / 2), "t": (x + w / 2, y), "b": (x + w / 2, y + h),
            "tr": (x + w * 0.8, y), "br": (x + w * 0.8, y + h), "tl": (x + w * 0.2, y), "bl": (x + w * 0.2, y + h)}[s]

def arrow(id, a, sa, b, sb, label=None, dashed=False, color="#1e1e1e"):
    (x1, y1), (x2, y2) = side(a, sa), side(b, sb)
    e = {"type": "arrow", "id": id, "x": x1, "y": y1, "width": abs(x2 - x1), "height": abs(y2 - y1),
         "points": [[0, 0], [x2 - x1, y2 - y1]], "endArrowhead": "arrow", "strokeColor": color}
    if dashed: e["strokeStyle"] = "dashed"
    if label: e["label"] = {"text": label, "fontSize": 14}
    add(e)

# ---------- title ----------
cam(530, -20, 800, 600)
add({"type": "text", "id": "title", "x": 790, "y": 0, "text": "Receivables Desk: end to end", "fontSize": 30, "strokeColor": "#1e1e1e"})
add({"type": "text", "id": "subtitle", "x": 670, "y": 42, "text": "Core flow (top) and data model (bottom). Click a box to open it in the demo.", "fontSize": 16, "strokeColor": "#757575"})

# ---------- core flow ----------
zone("zone-flow", 0, 80, 1960, 560, "#dbe4ff", "#4a9eed", "Core flow")
cam(130, 60, 800, 600)
lane("lane-portal", 120, 110, "Portal\nproject team")
lane("lane-ws", 240, 250, "Workspace\nAR team")
lane("lane-bsu", 500, 125, "Bank\nstatements")

box("p1", 0, 135, "Submit AR-i\n(record producer)", BLUE, "/portal/form/AR-i")
box("w1", 0, 260, "AR request case\nARQ… (New)", PURPLE, "/ws/list/requests/new")
arrow("a-p1-w1", "p1", "b", "w1", "t", "submit")
box("w2", 1, 260, "Set up customer /\ncontract by hand (D22)", YELLOW, "/ws/list/customers/all")
arrow("a-w1-w2", "w1", "r", "w2", "l")
box("w3", 2, 260, "Link section: customer\n+ contract (D31)", PURPLE, "/ws/list/requests/open")
arrow("a-w2-w3", "w2", "r", "w3", "l")
box("w4", 3, 260, "Assign to me +\nState dropdown", PURPLE, "/ws/list/requests/open")
arrow("a-w3-w4", "w3", "r", "w4", "l")

cam(910, 60, 800, 600)
box("w5", 4, 260, "Generate invoice\n(draft, CCI 23)", GREEN, "/ws/list/invoices/all")
arrow("a-w4-w5", "w4", "r", "w5", "l")
box("w6", 5, 260, "Approval date\n-> Issue invoice", GREEN, "/ws/list/invoices/all")
arrow("a-w5-w6", "w5", "r", "w6", "l")
box("p2", 5, 135, "Ticket page: invoices\n+ schedule", BLUE, "/portal/requests")
arrow("a-w6-p2", "w6", "t", "p2", "b", "requester sees")
box("w7", 3, 390, "Billing schedule on\ncontract (2nd invoice+)", ORANGE, "/ws/list/schedules/all")
arrow("a-w4-w7", "w4", "b", "w7", "t", "recurring")
box("w8", 4, 390, "Daily job drafts next\nperiod (5 working days)", ORANGE, "/ws/list/invoices/all")
arrow("a-w7-w8", "w7", "r", "w8", "l")
arrow("a-w8-w6", "w8", "tr", "w6", "bl", "issue")

cam(130, 280, 1200, 900)
box("b1", 0, 520, "Upload CSV per bank\naccount (RITM, D32)", TEAL, "/ws/bsu")
box("b2", 2, 520, "BSU deposits\n(Deposit ID)", TEAL, "/ws/list/deposits/all")
arrow("a-b1-b2", "b1", "r", "b2", "l", "each morning")
box("b3", 4, 520, "Manual match only (D5);\nGL coding confirmed\non New allocation", RED, "/ws/list/deposits/coding")
arrow("a-b2-b3", "b2", "r", "b3", "l", "Suggested > Match")
box("b4", 5, 520, "Collections case\n(AR-iii / iv / v, D29)", PURPLE, "/ws/list/requests/open")
arrow("a-b3-b4", "b3", "r", "b4", "l")
arrow("a-b3-w6", "b3", "tr", "w6", "br", "issued invoice")

# ---------- data model: schema style (docs/diagrams/README.md → Data models) ----------
# Columns and types from js/schema.js. Card = header (table name) over a body of field lines in monospace.
# Arrows run from the referencing table to the referenced one (N : 1), on elbow routes that don't cross.
RAW = set()            # ids styled here, skipped by apply_theme
KIND = {"master": ("#dff3f6", "#00718f"), "case": ("#e1eaf0", "#102c40"), "invoice": ("#dff1e7", "#1d7a4f"),
        "schedule": ("#fbefd6", "#9a6200"), "rule": ("#f8e1de", "#b03a2e"), "platform": ("#eef0f2", "#5f6670")}
MC, CW, HH, LH, PAD = [30, 520, 1010, 1500], 430, 36, 20, 8     # card columns, width, header height, line height, body padding
cards = {}

def fields_text(fields):
    w = max([len(n) for k, n, t in fields if k == ""] + [0])
    out = []
    for k, n, t in fields:
        if k == "PK": out.append("PK " + n)
        elif k == "FK":
            opt, tgt = t.endswith("(opt)"), t.replace("(opt)", "").strip()
            out.append("FK " + n + ("" if tgt.startswith("(") else " -> " + tgt) + (" (opt)" if opt else ""))
        else: out.append("   " + n.ljust(w) + "  " + t)
    return "\n".join(out)

def card(id, col, y, name, kind, fields, link=None):
    """fields: ("PK","sys_id",""), ("FK", column, "<target table>[ (opt)]" or "(arrow)[ (opt)]"), ("", column, Type)"""
    fill, stroke = KIND[kind]; x = MC[col]; bh = PAD * 2 + LH * len(fields)
    hdr = {"type": "rectangle", "id": id, "x": x, "y": y, "width": CW, "height": HH, "backgroundColor": fill, "fillStyle": "solid",
           "strokeColor": stroke, "strokeWidth": 1.5, "roughness": 0, "roundness": None,
           "label": {"text": name, "fontSize": 16, "fontFamily": 2, "strokeColor": "#1b1e23"}}
    if link: hdr["link"] = DEMO + link
    body = {"type": "rectangle", "id": id + "-body", "x": x, "y": y + HH, "width": CW, "height": bh, "backgroundColor": "#ffffff",
            "fillStyle": "solid", "strokeColor": stroke, "strokeWidth": 1.5, "roughness": 0, "roundness": None}
    txt = {"type": "text", "id": id + "-fields", "x": x + 12, "y": y + HH + PAD, "text": fields_text(fields), "fontSize": 16,
           "fontFamily": 3, "strokeColor": "#1b1e23", "roughness": 0, "lineHeight": LH / 16}
    for e in (body, hdr, txt): RAW.add(e["id"]); add(e)
    cards[id] = {"x": x, "y": y, "h": HH + bh, "f": [n for k, n, t in fields]}

def fk_y(id, column):
    c = cards[id]; return c["y"] + HH + PAD + LH * c["f"].index(column) + LH / 2

def rel(id, pts, label="N : 1", dashed=False):
    x0, y0 = pts[0]
    e = {"type": "arrow", "id": id, "x": x0, "y": y0, "width": max(abs(p[0] - x0) for p in pts), "height": max(abs(p[1] - y0) for p in pts),
         "points": [[px - x0, py - y0] for px, py in pts], "strokeColor": GREY, "strokeWidth": 1.5, "roughness": 0, "roundness": None,
         "endArrowhead": "triangle", "startArrowhead": None, "label": {"text": label, "fontSize": 14, "fontFamily": 2, "strokeColor": GREY}}
    if dashed: e["strokeStyle"] = "dashed"
    RAW.add(id); add(e)

A, B, Cc, D = MC; R = lambda col: MC[col] + CW          # right edge of a column
MID = lambda col: MC[col] - 30                          # vertical lane in the gap left of a column
GREY = "#5f6670"
zone("zone-model", 0, 670, 1960, 1560, "#d3f9d8", "#22c55e", "Data model (schema; custom tables in the x_ar scope)")
cam(-20, 640, 1200, 900)
R1 = 730
card("m-company", 0, R1, "core_company (platform)", "platform", [("PK", "sys_id", ""), ("", "name", "String")])
card("m-customer", 1, R1, "x_ar_customer", "master", [("PK", "sys_id", ""), ("FK", "company", "(arrow)"), ("", "uen", "String"), ("", "active", "True/False")], "/ws/list/customers/all")
card("m-contacts", 2, R1, "x_ar_billing_contact", "master", [("PK", "sys_id", ""), ("", "contact_name", "String"), ("", "department", "Choice"),
     ("FK", "customer", "(arrow)"), ("FK", "source_request", "x_ar_request (opt)")], "/ws/list/contacts/all")
card("m-documents", 3, R1, "x_ar_customer_document", "master", [("PK", "sys_id", ""), ("", "number", "String"), ("FK", "customer", "(arrow) (opt)"),
     ("FK", "contract", "x_ar_contract (opt)"), ("FK", "source_request", "x_ar_request (opt)")], "/ws/list/documents/all")
R2 = R1 + max(cards[k]["h"] for k in ("m-company", "m-customer", "m-contacts", "m-documents")) + 90
card("m-schedule", 0, R2, "x_ar_billing_schedule", "schedule", [("PK", "sys_id", ""), ("", "number", "String"), ("FK", "contract", "(arrow)"),
     ("FK", "customer", "x_ar_customer (opt)"), ("FK", "source_request", "x_ar_request (opt)")], "/ws/list/schedules/all")
card("m-contract", 1, R2, "x_ar_contract", "master", [("PK", "sys_id", ""), ("", "contract_id", "String"), ("", "contract_category", "Choice"),
     ("FK", "customer", "(arrow)"), ("FK", "giro_case", "x_ar_request (opt)")], "/ws/list/contracts/all")
card("m-request", 2, R2, "x_ar_request (AR case)", "case", [("PK", "sys_id", ""), ("", "number", "String"), ("", "ar_form", "Choice"), ("", "state", "Choice"),
     ("FK", "contract", "(arrow) (opt)"), ("FK", "customer", "x_ar_customer (opt)"), ("FK", "link_customer", "x_ar_customer (opt)"),
     ("FK", "link_contract", "x_ar_contract (opt)"), ("FK", "recon_account", "x_ar_recon_account (opt)"),
     ("FK", "bank_recon_account", "as above (opt)")], "/ws/list/requests/open")
card("m-lines", 3, R2, "x_ar_request_line (billing line)", "case", [("PK", "sys_id", ""), ("", "number", "String"), ("", "item_number", "Integer"),
     ("", "total_amount", "Currency"), ("FK", "ar_request", "(arrow) (opt)"), ("FK", "contract", "x_ar_contract (opt)"),
     ("FK", "account_code", "x_ar_account_code (opt)"), ("FK", "cost_center", "x_ar_cost_centre (opt)")])
R3 = R2 + max(cards[k]["h"] for k in ("m-schedule", "m-contract", "m-request", "m-lines")) + 90
card("m-invoice", 0, R3, "x_ar_invoice", "invoice", [("PK", "sys_id", ""), ("", "number", "String"), ("", "state", "Choice"),
     ("FK", "billing_schedule", "(arrow) (opt)"), ("FK", "ar_request", "(arrow) (opt)"), ("FK", "contract", "x_ar_contract (opt)"),
     ("FK", "customer", "x_ar_customer")], "/ws/list/invoices/all")
card("m-alloc", 1, R3, "x_ar_allocation", "rule", [("PK", "sys_id", ""), ("FK", "invoice", "(arrow) (opt)"), ("FK", "deposit", "(arrow)"),
     ("FK", "request", "(arrow) (opt)"), ("FK", "invoice_line", "(arrow) (opt)"), ("FK", "collection_item", "(x_ar_collection_item) (opt)"),
     ("", "amount", "Currency"), ("", "state", "Choice")])
card("m-deposit", 2, R3, "x_ar_bank_statement (BSU deposit)", "master", [("PK", "sys_id", ""), ("", "deposit_id", "String"), ("", "amount", "Currency"),
     ("", "value_date", "Date"), ("FK", "bsu", "(arrow) (opt)"), ("FK", "payment_mode", "(arrow) (opt)"), ("FK", "bank_account", "x_ar_bank_account (opt)"),
     ("", "coding_state", "Choice"), ("", "uncoded_amount", "Currency")],
     "/ws/list/deposits/all")
card("m-paymode", 3, R3, "x_ar_payment_mode", "master", [("PK", "sys_id", ""), ("", "name", "String"), ("FK", "bank_account", "(arrow)")], "/ws/list/paymentModes/all")
R4 = R3 + max(cards[k]["h"] for k in ("m-invoice", "m-alloc", "m-deposit", "m-paymode")) + 90
# BSU decision 38 / CCI decision 26: invoice lines and GL tags (tagging at bank line level, when AR saves a match)
card("m-invline", 0, R4, "x_ar_invoice_line", "invoice", [("PK", "sys_id", ""), ("FK", "invoice", "(arrow)"), ("", "amount_excl_gst", "Currency"),
     ("", "gst_amount", "Currency"), ("", "gst_coding", "Choice"), ("", "amount_due", "Currency"), ("FK", "account_code", "x_ar_account_code (opt)"), ("FK", "cost_centre", "x_ar_cost_centre (opt)"),
     ("FK", "billing_line", "x_ar_request_line (opt)")])
card("m-gltag", 1, R4, "x_ar_gl_tag (GL tag)", "rule", [("PK", "sys_id", ""), ("FK", "bank_statement", "(arrow)"), ("FK", "allocation", "(arrow) (opt)"),
     ("", "source_type", "Choice"), ("FK", "invoice_line", "(arrow) (opt)"), ("FK", "collection_item", "(x_ar_collection_item) (opt)"), ("FK", "account_code", "x_ar_account_code (opt)"), ("FK", "cost_centre", "x_ar_cost_centre (opt)"),
     ("", "amount", "Currency"), ("", "state", "Choice")], "/ws/list/deposits/coding")
card("m-ritm", 2, R4, "sc_req_item (BSU upload, D32)", "platform", [("PK", "sys_id", ""), ("", "number", "String"), ("", "statement_date", "Date"),
     ("FK", "bank_account", "(arrow) (opt)")], "/ws/list/uploads/all")
card("m-bank", 3, R4, "x_ar_bank_account", "master", [("PK", "sys_id", ""), ("", "bank", "Choice"), ("", "account_number", "String")], "/ws/list/bankAccounts/all")

H = lambda id: cards[id]["y"] + HH / 2                  # header middle
BOT = lambda id: cards[id]["y"] + cards[id]["h"]
# row 1
rel("r-customer-company", [(B, fk_y("m-customer", "company")), (MID(1), fk_y("m-customer", "company")), (MID(1), H("m-company")), (R(0), H("m-company"))])
rel("r-contact-customer", [(Cc, fk_y("m-contacts", "customer")), (MID(2), fk_y("m-contacts", "customer")), (MID(2), H("m-customer") - 6), (R(1), H("m-customer") - 6)])
rel("r-document-customer", [(D + 60, R1), (D + 60, R1 - 26), (B + 330, R1 - 26), (B + 330, R1)])
# row 2
rel("r-contract-customer", [(B + 215, R2), (B + 215, BOT("m-customer"))])
rel("r-schedule-contract", [(R(0), fk_y("m-schedule", "contract")), (MID(1), fk_y("m-schedule", "contract")), (MID(1), H("m-contract")), (B, H("m-contract"))])
rel("r-request-contract", [(Cc, fk_y("m-request", "contract")), (MID(2), fk_y("m-request", "contract")), (MID(2), H("m-contract")), (R(1), H("m-contract"))])
rel("r-line-request", [(D, fk_y("m-lines", "ar_request")), (MID(3), fk_y("m-lines", "ar_request")), (MID(3), H("m-request")), (R(2), H("m-request"))])
# row 3
rel("r-invoice-schedule", [(A + 215, R3), (A + 215, BOT("m-schedule"))])
rel("r-invoice-request", [(A + 370, R3), (A + 370, R3 - 50), (Cc + 120, R3 - 50), (Cc + 120, BOT("m-request"))])
rel("r-alloc-request", [(B + 370, R3), (B + 370, R3 - 24), (Cc + 280, R3 - 24), (Cc + 280, BOT("m-request"))], "N : 1 (Collections, D29)")
rel("r-alloc-invoice", [(B, fk_y("m-alloc", "invoice")), (MID(1), fk_y("m-alloc", "invoice")), (MID(1), H("m-invoice")), (R(0), H("m-invoice"))])
rel("r-alloc-deposit", [(R(1), fk_y("m-alloc", "deposit")), (MID(2), fk_y("m-alloc", "deposit")), (MID(2), H("m-deposit")), (Cc, H("m-deposit"))])
rel("r-deposit-paymode", [(R(2), fk_y("m-deposit", "payment_mode")), (MID(3), fk_y("m-deposit", "payment_mode")), (MID(3), H("m-paymode")), (D, H("m-paymode"))])
# row 4
rel("r-deposit-ritm", [(Cc + 215, BOT("m-deposit")), (Cc + 215, R4)])
rel("r-paymode-bank", [(D + 215, BOT("m-paymode")), (D + 215, R4)])
rel("r-invline-invoice", [(A + 215, R4), (A + 215, BOT("m-invoice"))])
rel("r-alloc-invline", [(B, fk_y("m-alloc", "invoice_line")), (MID(1) + 12, fk_y("m-alloc", "invoice_line")), (MID(1) + 12, R4 + HH / 2 + 8), (R(0), R4 + HH / 2 + 8)], "N : 1 (BSU 39)")
rel("r-gltag-alloc", [(B + 215, R4), (B + 215, BOT("m-alloc"))])
rel("r-gltag-invline", [(B, fk_y("m-gltag", "invoice_line")), (MID(1), fk_y("m-gltag", "invoice_line")), (MID(1), H("m-invline")), (R(0), H("m-invline"))])
rel("r-gltag-deposit", [(R(1), fk_y("m-gltag", "bank_statement")), (MID(2), fk_y("m-gltag", "bank_statement")), (MID(2), BOT("m-deposit") - 20), (Cc, BOT("m-deposit") - 20)])
rel("r-ritm-bank", [(R(2), fk_y("m-ritm", "bank_account")), (MID(3), fk_y("m-ritm", "bank_account")), (MID(3), H("m-bank")), (D, H("m-bank"))])
note = ("Arrows run from the table holding the reference (FK)\nto the table it points to: N records to 1.\n"
        "An FK line that names its table has no arrow.\n(opt) = the reference may be empty.\n"
        "References to users and groups are not shown.")
card("m-recon", 2, R4 + cards["m-ritm"]["h"] + 60, "x_ar_recon_account (D37)", "master", [("PK", "sys_id", ""), ("", "account_name", "String"), ("", "account_type", "Choice"),
     ("", "recon_forms", "List"), ("", "active", "True/False")], "/ws/list/reconAccounts/all")
# AR-iii decision 27: collection items (one table for AR-iii, AR-iv, AR-v rows; a case of its own, extends task)
card("m-colitem", 3, R4 + cards["m-bank"]["h"] + 60, "x_ar_collection_item (extends task)", "case", [("PK", "sys_id", ""), ("", "number", "String"),
     ("FK", "ar_request", "x_ar_request"), ("", "item_type", "Choice"), ("", "amount", "Currency"), ("", "amount_due", "Currency"), ("", "state", "Choice")], "/ws/list/colItems/open")
R5 = max(BOT(k) for k in ("m-invline", "m-gltag", "m-recon", "m-bank", "m-colitem")) + 40
add({"type": "text", "id": "m-note", "x": A, "y": R5, "text": note, "fontSize": 16, "fontFamily": 2, "strokeColor": GREY, "roughness": 0})
RAW.add("m-note")
cam(-20, 640, 1600, 1200)


# ---------- style (applied after layout) ----------
THEME = "corporate"   # owner, 2026-12-20; palette and settings: docs/diagrams/README.md
INK, NAVY, GREY = "#1b1e23", "#102c40", "#5f6670"
PALETTES = {   # role fill constant -> (fill, stroke), from the demo's own colour tokens (css/styles.css)
    "corporate": {BLUE: ("#e3e9f6", "#23458f"), PURPLE: ("#e1eaf0", NAVY), YELLOW: ("#eef0f2", GREY), GREEN: ("#dff1e7", "#1d7a4f"),
                  ORANGE: ("#fbefd6", "#9a6200"), TEAL: ("#dff3f6", "#00718f"), RED: ("#f8e1de", "#b03a2e")},
}
def apply_theme(e):
    if e.get("type") == "cameraUpdate" or e.get("id") in RAW: return
    e["roughness"] = 0
    if "fontSize" in e or e["type"] == "text": e["fontFamily"] = 2
    if "label" in e: e["label"]["fontFamily"] = 2
    pal = PALETTES[THEME]
    if e["type"] == "rectangle" and e["id"].startswith("zone-"):
        e.update(backgroundColor="#f7f8fa" if THEME == "corporate" else "transparent", strokeColor="#d0d7de", opacity=100, roundness={"type": 3})
    elif e["type"] == "rectangle" and e["id"].startswith("lane-"):
        e.update(strokeStyle="solid", strokeColor="#e1e5ea", backgroundColor="#ffffff" if THEME == "corporate" else "#f3f5f7", fillStyle="solid")
    elif e["type"] == "rectangle":
        fill, stroke = pal[e["backgroundColor"]]
        e.update(backgroundColor=fill, strokeColor=stroke, strokeWidth=1.5 if THEME == "corporate" else 1, roundness={"type": 3})
        e["label"]["strokeColor"] = INK if THEME == "corporate" else NAVY
    elif e["type"] == "arrow":
        e.update(strokeColor=GREY, strokeWidth=1.5, endArrowhead="triangle")
        if "label" in e: e["label"]["strokeColor"] = GREY
    elif e["type"] == "text":
        e["strokeColor"] = NAVY if e["id"] in ("title",) or e["id"].endswith("-t") and e["id"].startswith("zone") else GREY if e["id"] != "title" else NAVY
for e in els: apply_theme(e)

json.dump(els, open(f"{OUT}/skeleton.json", "w"), indent=1)
json.dump(view, open(f"{OUT}/view.json", "w"), separators=(",", ":"))
print(len(els), "elements")
