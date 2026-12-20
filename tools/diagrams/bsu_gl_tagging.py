"""Proposal diagrams for BSU GL tagging (D33 style, data model in schema style).
Writes two Excalidraw skeletons; convert each with tools/diagrams/convert.cjs:
  python3 tools/diagrams/bsu_gl_tagging.py /tmp/gl
  node tools/diagrams/convert.cjs /tmp/gl/flow.json docs/diagrams/proposals/bsu-gl-tagging/flow.excalidraw
  node tools/diagrams/convert.cjs /tmp/gl/data-model.json docs/diagrams/proposals/bsu-gl-tagging/data-model.excalidraw
Status: proposal for client review, not decided (see that folder's README).
"""
import json, os, sys

GREY, TITLE, INK = "#5f6670", "#102c40", "#1b1e23"
KIND = {  # docs/diagrams/README.md colour table
    "ar": ("#e1eaf0", "#102c40"), "inv": ("#dff1e7", "#1d7a4f"), "bank": ("#dff3f6", "#00718f"),
    "rule": ("#f8e1de", "#b03a2e"), "plat": ("#eef0f2", "#5f6670"),
}
BASE = {"strokeWidth": 1.5, "roughness": 0}


def text(i, x, y, t, size=16, color=GREY, family=2):
    return {"type": "text", "id": i, "x": x, "y": y, "text": t, "fontSize": size, "fontFamily": family, "strokeColor": color}


def box(i, x, y, w, h, t, kind, dashed=False, round_=True):
    f, s = KIND[kind]
    e = {"type": "rectangle", "id": i, "x": x, "y": y, "width": w, "height": h, "backgroundColor": f,
         "fillStyle": "solid", "strokeColor": s, **BASE, "label": {"text": t, "fontSize": 16, "fontFamily": 2}}
    if round_: e["roundness"] = {"type": 3}
    if dashed: e["strokeStyle"] = "dashed"
    return e


def arrow(i, x, y, pts, label=None, dashed=False):
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    e = {"type": "arrow", "id": i, "x": x, "y": y, "width": max(xs) - min(xs), "height": max(ys) - min(ys),
         "points": pts, "strokeColor": GREY, **BASE, "endArrowhead": "triangle"}
    if label: e["label"] = {"text": label, "fontSize": 14, "fontFamily": 2}
    if dashed: e["strokeStyle"] = "dashed"
    return e


def table(i, x, y, w, name, fields, kind, dashed=False):
    """Schema-style table: header (36) over a white body, one field per line (monospace)."""
    f, s = KIND[kind]
    h = 20 * len(fields) + 20
    extra = {"strokeStyle": "dashed"} if dashed else {}
    return [
        {"type": "rectangle", "id": i + "-h", "x": x, "y": y, "width": w, "height": 36, "backgroundColor": f,
         "fillStyle": "solid", "strokeColor": s, **BASE, **extra, "label": {"text": name, "fontSize": 16, "fontFamily": 2}},
        {"type": "rectangle", "id": i + "-b", "x": x, "y": y + 36, "width": w, "height": h, "backgroundColor": "#ffffff",
         "fillStyle": "solid", "strokeColor": s, **BASE, **extra},
        text(i + "-f", x + 12, y + 46, "\n".join(fields), 16, INK, 3),
    ]


def flow():
    e = [text("t1", 20, 0, "GL tagging during BSU matching (proposal)", 30, TITLE),
         text("t2", 20, 44, "Tags are created when AR saves a match; AR confirms them later"),
         {"type": "rectangle", "id": "sec", "x": 0, "y": 90, "width": 340, "height": 490, "backgroundColor": "#f7f8fa",
          "fillStyle": "solid", "strokeColor": "#d0d7de", **BASE, "roundness": {"type": 3}},
         text("sect", 16, 102, "Where codes come from", 22, TITLE),
         box("s1", 20, 145, 300, 70, "Invoice lines\nnet and GST amounts with codes", "inv"),
         box("s2", 20, 230, 300, 70, "AR4 rows\nAmount for Each Account Code", "ar"),
         box("s3", 20, 315, 300, 70, "AR5 case lines\ncoding assumed (AR-iii OQ 22)", "ar"),
         box("s4", 20, 400, 300, 70, "AR3 rows: open (AR-iii OQ 21)\ne.g. lookup by collection type", "ar", dashed=True),
         box("s5", 20, 485, 300, 70, "Payment mode default\nfor the unmatched part", "bank"),
         box("m1", 420, 130, 330, 90, "1. AR saves a match\nNew allocation shows a\nGL tag preview before Save", "ar"),
         box("m2", 420, 260, 330, 170, "2. GL tagger\nbusiness rule on x_ar_allocation\nsplits the matched amount pro rata\nover the source lines; each line share\nsplits into net + GST (GST first, cents,\nno rounding up). GST: own tag or in\nthe line's tag (AR chooses per line)", "rule"),
         arrow("a12", 585, 220, [[0, 0], [0, 40]]),
         arrow("as1", 320, 180, [[0, 0], [100, 135]]),
         arrow("as2", 320, 265, [[0, 0], [100, 65]]),
         arrow("as3", 320, 350, [[0, 0], [100, -3]]),
         arrow("as4", 320, 435, [[0, 0], [100, -71]], dashed=True),
         box("m3", 420, 460, 330, 90, "3. GL tag rows on the bank line\nstate: Proposed", "bank"),
         arrow("a23", 585, 430, [[0, 0], [0, 30]]),
         arrow("as5", 320, 520, [[0, 0], [100, -5]], "remainder"),
         box("r1", 830, 460, 330, 90, "4. AR reviews and confirms\nCoding tab / Coding review list\nstate: Confirmed", "ar"),
         arrow("a34", 750, 505, [[0, 0], [80, 0]]),
         box("x1", 420, 630, 330, 90, "Remove match\nallocation and its tags -> Removed;\nremainder recalculated", "ar"),
         arrow("ax", 585, 630, [[0, 0], [0, -80]], dashed=True),
         text("ex1", 830, 110, "Partial match example: S$ 2,180 pays\n40% of a S$ 5,450 invoice\n(line 1: 3,000 + GST 270;\nline 2: 2,000 + GST 180)\n-> line 1 share 1,308 = net 1,200 + GST 108\n-> line 2 share 872 = net 800 + GST 72\nSeparate GST tags: four tags.\nIn line tags: 1,308 and 872."),
         text("lt", 830, 650, "Change a GL account: AR edits the tag\n(edited = true; history keeps old codes)\nExport to the external system: later")]
    return e


def data_model():
    e = [text("ti", 0, -30, "GL tagging: data model (proposal)", 30, TITLE)]
    e += table("t", 480, 80, 460, "x_ar_gl_tag  (NEW)", [
        "PK sys_id", "FK bank_statement -> x_ar_bank_statement", "FK allocation -> x_ar_allocation (opt)",
        "   source_type  Choice (net / GST)", "FK invoice_line -> x_ar_invoice_line", "FK ar4_row -> x_ar_collection_allocation",
        "FK ar5_line -> x_ar_collection_case_line", "FK ar3_row -> x_ar_collection_tx", "FK account_code -> x_ar_account_code",
        "FK cost_centre -> x_ar_cost_centre", "   amount  Currency", "   state  Proposed / Confirmed / Removed",
        "   edited  True/False"], "bank")
    e += table("b", 0, 80, 380, "x_ar_bank_statement (bank line)", [
        "PK sys_id", "   deposit_id  String", "FK bank_account", "FK bsu (upload RITM)", "   amount  Currency",
        "   unmatched_amount  Currency", " + coding_state  Choice", " + uncoded_amount  Currency"], "bank")
    e.append(arrow("e1", 480, 156, [[0, 0], [-100, -58]], "N : 1"))
    e += table("a", 0, 340, 380, "x_ar_allocation (match)", [
        "PK sys_id", "FK deposit -> x_ar_bank_statement", "FK invoice -> x_ar_invoice (opt)",
        "FK request -> x_ar_request (opt)", "   amount  Currency", "   state  Applied / Removed"], "rule")
    e.append(arrow("e2", 480, 176, [[0, 0], [-100, 182]], "N : 1"))
    e.append(arrow("e3", 190, 340, [[0, 0], [0, -44]]))
    e += table("p", 0, 570, 380, "x_ar_payment_mode", [
        "PK sys_id", "FK bank_account", "   name  String", "FK account_code  remainder default",
        "FK cost_centre  remainder default"], "bank")
    e += table("i", 0, 780, 380, "x_ar_invoice", ["PK sys_id", "   number  String", "   amount  Currency", "   amount_due  Currency"], "inv")
    e.append(arrow("e4", 0, 436, [[0, 0], [-30, 0], [-30, 362], [0, 362]]))
    e += table("r", 480, 780, 460, "x_ar_request (AR case)", [
        "PK sys_id", "   number  String", "   ar_form  Choice", "   amount  Currency",
        " + unmatched_amount  Currency", " + match_state  Choice"], "ar")
    e.append(arrow("e5", 380, 456, [[0, 0], [50, 0], [50, 342], [100, 342]]))
    e += table("k", 480, 480, 220, "x_ar_account_code", ["PK sys_id", "   code", "   description", "   gst_treatment", "   active"], "bank")
    e.append(arrow("e6", 590, 396, [[0, 0], [0, 84]], "N : 1"))
    e += table("c", 720, 480, 220, "x_ar_cost_centre", ["PK sys_id", "   code", "   name", "   department", "   active"], "bank")
    e.append(arrow("e7", 830, 396, [[0, 0], [0, 84]], "N : 1"))
    e += table("l", 1040, 80, 440, "x_ar_invoice_line  (NEW, CCI 25)", [
        "PK sys_id", "FK invoice -> x_ar_invoice", "   item_number  Integer", "   description  String",
        "   amount_excl_gst  Currency", "FK account_code", "FK cost_centre",
        "   gst_amount  Currency", "   gst_coding  Separate tag / In line tag", "FK gst_account_code  (if separate)", "FK gst_cost_centre  (if separate)",
        "FK billing_line -> x_ar_request_line"], "inv")
    e.append(arrow("e8", 940, 216, [[0, 0], [50, 0], [50, -118], [100, -118]], "N : 1"))
    e += table("ar4", 1040, 400, 440, "x_ar_collection_allocation (AR4 row)", [
        "PK sys_id", "FK ar_request", "   amount  Currency", "FK account_code", "FK cost_centre"], "ar")
    e.append(arrow("e9", 940, 236, [[0, 0], [80, 0], [80, 182], [100, 182]]))
    e += table("ar5", 1040, 600, 440, "x_ar_collection_case_line (AR5)", [
        "PK sys_id", "FK ar_request", "   case_number  String", "   amount  Currency",
        "+FK account_code  (OQ 22)", "+FK cost_centre  (OQ 22)"], "ar")
    e.append(arrow("e10", 940, 256, [[0, 0], [60, 0], [60, 362], [100, 362]]))
    e += table("ar3", 1040, 820, 440, "x_ar_collection_tx (AR3 row)", [
        "PK sys_id", "FK ar_request", "   collection_type  Choice", "   amount  Currency",
        "   coding: open (AR-iii OQ 21)"], "ar", dashed=True)
    e.append(arrow("e11", 940, 276, [[0, 0], [40, 0], [40, 562], [100, 562]], dashed=True))
    e.append(text("nt", 0, 1010, "Remove match sets the allocation and its tags to Removed; a GL account change is an edit (record history keeps old codes).\n"
                  "Each GST amount is tagged: AR chooses per invoice line, a separate GST tag (its GST account code and cost centre) or inside the line's tag. Export: later."))
    return e


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "/tmp/gl"
    os.makedirs(out, exist_ok=True)
    for name, els in (("flow", flow()), ("data-model", data_model())):
        with open(os.path.join(out, name + ".json"), "w") as fh:
            json.dump(els, fh)
        print(name, len(els), "elements")
