"""End-to-end canvas source (D33). Layout + clean corporate style -> Excalidraw skeleton elements.
Usage: python3 tools/diagrams/end_to_end.py <out dir>
Writes skeleton.json (convert with tools/diagrams/convert.cjs) and view.json (the same canvas with camera moves,
ready for the Excalidraw connector create_view in chat). How to draw: docs/diagrams/README.md."""
import json, os, sys

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
DEMO = "./#"   # relative demo links: diagram.html sits next to index.html
C = [130, 380, 630, 880, 1130, 1380]   # column x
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
    add({"type": "rectangle", "id": id, "x": 10, "y": y, "width": 1580, "height": h, "backgroundColor": "transparent",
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
cam(380, -20, 800, 600)
add({"type": "text", "id": "title", "x": 470, "y": 0, "text": "Receivables Desk: end to end", "fontSize": 30, "strokeColor": "#1e1e1e"})
add({"type": "text", "id": "subtitle", "x": 440, "y": 42, "text": "Core flow (top) and data model (bottom). Click a box to open it in the demo.", "fontSize": 16, "strokeColor": "#757575"})

# ---------- core flow ----------
zone("zone-flow", 0, 80, 1600, 560, "#dbe4ff", "#4a9eed", "Core flow")
cam(-20, 60, 800, 600)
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

cam(760, 60, 800, 600)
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

cam(-20, 280, 1200, 900)
box("b1", 0, 520, "Upload CSV per bank\naccount (RITM, D32)", TEAL, "/ws/bsu")
box("b2", 2, 520, "BSU deposits\n(Deposit ID)", TEAL, "/ws/list/deposits/all")
arrow("a-b1-b2", "b1", "r", "b2", "l", "each morning")
box("b3", 4, 520, "Manual match only\n(no auto-match, D5)", RED, "/ws/list/deposits/all")
arrow("a-b2-b3", "b2", "r", "b3", "l", "Suggested > Match")
box("b4", 5, 520, "Collections case\n(AR-iii / iv / v, D29)", PURPLE, "/ws/list/requests/open")
arrow("a-b3-b4", "b3", "r", "b4", "l")
arrow("a-b3-w6", "b3", "tr", "w6", "br", "issued invoice")

# ---------- data model ----------
zone("zone-model", 0, 670, 1600, 490, "#d3f9d8", "#22c55e", "Data model (custom tables in x_ar scope)")
cam(-20, 640, 800, 600)
RA, RB, RC = 730, 880, 1040
box("m-company", 0, RA, "core_company\n(platform, D26)", YELLOW)
box("m-customer", 1, RA, "x_ar_customer\nCustomer", TEAL, "/ws/list/customers/all")
arrow("a-m1", "m-company", "r", "m-customer", "l")
box("m-contract", 2, RA, "x_ar_contract\nContract (CTR…)", TEAL, "/ws/list/contracts/all")
arrow("a-m2", "m-customer", "r", "m-contract", "l", "1..n")
box("m-contacts", 1, RB, "Billing contacts +\ncustomer documents", TEAL, "/ws/list/contacts/all")
arrow("a-m3", "m-customer", "b", "m-contacts", "t")
box("m-lines", 2, RB, "x_ar_request_line\nBilling lines (RQL…)", TEAL)
arrow("a-m4", "m-lines", "t", "m-contract", "b", "contract")
box("m-request", 3, RB, "x_ar_request\nAR request (ARQ…)", PURPLE, "/ws/list/requests/open")
arrow("a-m5", "m-request", "l", "m-lines", "r", "1..n")

cam(760, 640, 800, 600)
box("m-schedule", 3, RA, "x_ar_billing_schedule\nrecurring (SCH…)", ORANGE, "/ws/list/schedules/all")
arrow("a-m6", "m-contract", "r", "m-schedule", "l")
box("m-invoice", 4, RA, "x_ar_invoice\nInvoice (INV…)", GREEN, "/ws/list/invoices/all")
arrow("a-m7", "m-schedule", "r", "m-invoice", "l")
arrow("a-m8", "m-request", "tr", "m-invoice", "bl", "Generate invoice")
box("m-alloc", 5, RA, "x_ar_allocation\napplies a deposit", RED)
arrow("a-m9", "m-alloc", "l", "m-invoice", "r")
box("m-deposit", 5, RB, "x_ar_bank_statement\nBSU deposit (DEP…)", TEAL, "/ws/list/deposits/all")
arrow("a-m10", "m-deposit", "t", "m-alloc", "b")
arrow("a-m11", "m-alloc", "bl", "m-request", "r", "or Collections case", dashed=True)
box("m-ritm", 4, RC, "sc_req_item\nBSU upload (D32)", YELLOW, "/ws/list/uploads/all")
arrow("a-m12", "m-ritm", "tr", "m-deposit", "bl", "spins off")
box("m-bank", 3, RC, "x_ar_bank_account\nBank account", TEAL, "/ws/list/bankAccounts/all")
arrow("a-m13", "m-bank", "r", "m-ritm", "l")

cam(-20, -30, 1600, 1200)

# ---------- style (applied after layout) ----------
THEME = "corporate"   # owner, 2026-12-20; palette and settings: docs/diagrams/README.md
INK, NAVY, GREY = "#1b1e23", "#102c40", "#5f6670"
PALETTES = {   # role fill constant -> (fill, stroke), from the demo's own colour tokens (css/styles.css)
    "corporate": {BLUE: ("#e3e9f6", "#23458f"), PURPLE: ("#e1eaf0", NAVY), YELLOW: ("#eef0f2", GREY), GREEN: ("#dff1e7", "#1d7a4f"),
                  ORANGE: ("#fbefd6", "#9a6200"), TEAL: ("#dff3f6", "#00718f"), RED: ("#f8e1de", "#b03a2e")},
}
def apply_theme(e):
    if e.get("type") == "cameraUpdate": return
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
