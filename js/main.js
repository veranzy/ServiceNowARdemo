// Entry point: delegated event handling for the demo bar, workspace and portal, then boot.
import { TEMPLATES, downloadTemplate, sampleRows } from "./excel.js";
import { startRouter } from "./router.js";
import { act, allocate, removeAllocation, targetById, vasesOf } from "./matching.js";
import { addManualTag, amendTag, confirmCoding, currentRows, editRemainder, editTag, rebuildTags, removeDirectTag, setCoding } from "./gltags.js";
import { invoiceState } from "./ledger.js";
import { depositMoney } from "./views/common.js";
import { custDetailsOf, gstRateOf, itemCalc, nextCycleDate, createRequest, journal, me, needBillTo, portalComment, recById, validateARi } from "./records.js";
import { clearDemo, persistReady, restoreDemo } from "./persist.js";
import { loadSample } from "./sample-data.js";
import { BILLING_KINDS, TABLES, clearHidden, fieldVisible } from "./schema.js";
import { $, S } from "./state.js";
import { cents, fmt } from "./util.js";
import { render, syncBarHeight, toast } from "./views/app.js";
import { depositGroups, listRows, splitPlan } from "./views/workspace.js";
import { activeTab, closeTab, newTab, openTab, P, saveActive, showMain, uiAction, W, wsSearch } from "./ws-nav.js";
import { coerce, colRowUpdated, contractChanged, invUpdated, itemUpdated, portalFieldUpdated, readXl, resetContract } from "./portal-form.js";
import { bsuAction, parseCurrent } from "./bsu-actions.js";

// ---------- events ----------
// Show IDs: Alt/Option+click an outlined element copies "<ID> - " so the owner can paste a change request.
document.addEventListener("click", e => {
  if (!S.ui.notes || !e.altKey) return;
  const n = e.target.closest("[data-snid]"); if (!n) return;
  e.preventDefault(); e.stopPropagation();
  const id = n.dataset.snid;
  navigator.clipboard?.writeText(`${id} - `).then(() => toast(`Copied ${id}. Paste it with your change.`), () => toast(`Build note ID: ${id}`)) ?? toast(`Build note ID: ${id}`);
}, true);

document.addEventListener("click", e => {
  const t = e.target.closest("button, [data-open], [data-ticket], tr[data-open]");
  if (!t) return;
  const d = t.dataset;
  if (d.persona) { S.ui.persona = d.persona; return render(); }
  if (t.id === "resetDemo") { clearDemo(); loadSample().then(() => { persistReady(); toast("Demo data reset."); }); return; }
  // portal
  if (d.pnav) { if (d.pnav === "form") P().formCode = d.form || "AR-i"; P().page = d.pnav; if (d.pnav !== "form") P().errors = {}; render(); return window.scrollTo(0, 0); }
  if (d.ticket) { P().page = "ticket"; P().id = d.ticket; render(); return window.scrollTo(0, 0); }
  if (d.preply) { const err = portalComment(d.preply, $("ptReply")?.value); if (err) return toast(err); toast("Comment sent to Accounts Receivable."); return render(); }
  if (d.undoc) { P().draft[d.undoc] = ""; return render(); }
  // AR-i customer step (D14)
  if (d.pickcust) { Object.assign(P().draft, { customerId: d.pickcust, newCustomer: false }, P().draft.form === "AR-i" ? custDetailsOf(S.customers.find(c => c.id === d.pickcust)) : {}); resetContract(P().draft); delete P().errors.customerId; return render(); }
  if (d.newcust !== undefined) { const dr = P().draft; Object.assign(dr, { newCustomer: true, newCustName: dr.custQ || "", customerId: null }, dr.form === "AR-i" ? custDetailsOf(null) : {}); resetContract(dr); delete P().errors.customerId; render(); return $("pf-newCustUen")?.focus(); }
  if (d.custclear !== undefined) { Object.assign(P().draft, { customerId: null, newCustomer: false }, P().draft.form === "AR-i" ? custDetailsOf(null) : {}); resetContract(P().draft); render(); return $("pfCustQ")?.focus(); }
  // AR-i contract step (D15)
  if (d.ctropt) { const dr = P().draft; dr.contractOption = d.ctropt; if (d.ctropt !== "existing") dr.contractId = null;
    if (d.ctropt === "new" && dr.form !== "AR-ix") { dr.newCtrTerms ||= "30"; dr.newCtrProrate ||= "no"; }
    contractChanged(dr); delete P().errors.contractOption; render();
    return (d.ctropt === "existing" ? $("pf-contractId") : d.ctropt === "new" ? (dr.form === "AR-ix" ? null : $("pf-newCtrType")) : null)?.focus(); }
  // AR-i billing line items (multi-row variable set, AR-i decision 32)
  // Collections multi-row sets (#9: AR3 collections, AR4 allocations)
  if (d.xlsample !== undefined) { const dr = P().draft; Object.assign(dr, { xlRows: sampleRows(dr.form), xlFile: TEMPLATES[dr.form].file.replace(".xlsx", "_sample.xlsx"), xlError: "" }); return render(); }
  if (d.xltemplate !== undefined) { downloadTemplate(P().draft.form).catch(err => toast(err.message)); return; }
  if (d.xlclear !== undefined) { Object.assign(P().draft, { xlRows: [], xlFile: "", xlError: "" }); return render(); }
  if (d.cradd !== undefined) { const dr = P().draft, k = d.cradd; (dr[k] ||= []).push(k === "refundReasons" ? { reason: "", casesCount: 1 } : { ...(k === "ar10Payees" ? { payee: "", amount: 0 } : k === "colTx" ? { collectionType: "", amount: 0 } : k === "ar5Lines" ? { caseNumber: "", amount: 0, caseStatus: "" } : { desc: "", amount: 0, costCentre: "", accountCode: "" }), gstOption: "none", gstRate: "" }); delete P().errors[k]; render(); return $(`cr-${k}-${dr[k].length - 1}-${k === "colTx" ? "collectionType" : k === "refundReasons" ? "reason" : k === "ar10Payees" ? "payee" : "desc"}`)?.focus(); }
  if (d.crdel !== undefined) { const [k, i] = d.crdel.split(":"); P().draft[k].splice(+i, 1); P().errors = Object.fromEntries(Object.entries(P().errors).filter(([x]) => !x.startsWith(`crow:${k}:`))); return render(); }
  if (d.iadd !== undefined) { const it = P().draft.items ||= []; it.push({ entered: 0, gstOption: "before", gstRate: "9", lpiRate: 0, accountCode: "", costCenter: "" }); delete P().errors.items; render(); return $(`pi${it.length - 1}-itemNo`)?.focus(); }
  if (d.tobok !== undefined) { delete P().tobNotice; return render(); }   // AR-i decision 43: Type of billing popup
  if (d.iremove !== undefined) { P().draft.items.splice(+d.iremove, 1); P().errors = Object.fromEntries(Object.entries(P().errors).filter(([k]) => !k.startsWith("item:"))); return render(); }
  if (d.unattach !== undefined) { P().draft.attachments.splice(+d.unattach, 1); return render(); }
  // workspace navigation
  if (d.rail) {
    if (d.rail === "list") { if (W().main.kind === "list") { W().active = "main"; return render(); } return showMain({ kind: "list", table: "requests", filter: "all_ari" }); }
    if (d.rail === "bsu") return showMain({ kind: "list", table: "uploads", filter: "all" });   // BSU decision 16: the BSU page is the list of upload RITMs
    return showMain({ kind: d.rail });
  }
  // Horizon list page: list menu beside the list
  if (d.lmtoggle !== undefined) { const open = W().lmOpen ?? (window.innerWidth >= 760); W().lmOpen = !open; return render(); }
  // Horizon record page: record tabs, ribbon, contextual side bar
  if (d.rtab && W().active === "main" && W().main.kind === "depid") { W().main.sub = d.rtab; return render(); }
  if (d.dmatch) { W().main.confirm = d.dmatch; return render(); }   // BSU decision 28: confirm the split
  if (d.dmcancel !== undefined) { delete W().main.confirm; return render(); }
  if (d.dmok !== undefined) { const m = W().main, [key, tid] = m.confirm.split("|"), g = depositGroups().find(x => x.id === key), t = targetById(tid), num = g.number;
    const plan = splitPlan(g, t); for (const [p, v] of plan) allocate(p.id, tid, v, `Matched by Deposit ID ${num} total`);
    delete m.confirm; m.sub = "RL-DEPID-ALC"; toast(`${num}: ${plan.length} line${plan.length === 1 ? "" : "s"} matched to ${t.number}.`); return render(); }
  if (d.rtab) { const tab = activeTab(); if (tab) { tab.sub = d.rtab; render(); document.querySelector(`[data-rtab="${CSS.escape(d.rtab)}"]`)?.focus({ preventScroll: true }); } return; }
  if (d.ribbon !== undefined) { const tab = activeTab(); if (tab) tab.ribbonClosed = !tab.ribbonClosed; return render(); }
  if (d.stab) { const tab = activeTab(); if (tab) { const sp = W().side, same = tab.side === d.stab || (!tab.side && t.getAttribute("aria-selected") === "true"); if (sp.open && same) sp.open = false; else { sp.open = true; tab.side = d.stab; } } return render(); }
  if (d.stoggle !== undefined) { W().side.open = !W().side.open; return render();
  }
  if (d.list) { const [table, filter] = d.list.split(":"); return showMain({ kind: "list", table, filter }); }
  if (d.open) { const [table, id] = d.open.split(":"); if (table === "depid") return showMain({ kind: "depid", id }); return openTab(table, id); }   // BSU decision 28
  if (d.printinv) {   // CCI decision 13: print the invoice preview (browser print → Save as PDF)
    const doc = $(`invdoc-${d.printinv}`); if (!doc) return;
    const w = window.open("", "_blank", "width=820,height=1000"); if (!w) return toast("Allow pop-ups to print the invoice.");
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${document.title}</title><link rel="stylesheet" href="${new URL("css/styles.css", location.href)}"></head><body class="invprint">${doc.outerHTML}</body></html>`);
    w.document.close(); w.onload = () => w.print(); return;
  }
  if (d.tab) { W().active = d.tab; render(); return window.scrollTo(0, 0); }
  if (d.closetab) return closeTab(d.closetab);
  // BSU decision 21: New allocation from a deposit, invoice or Collections case; Match on a suggested row
  // BSU decision 39: the allocation fills one invoice line or collection item; prefilled when the invoice / case has only one with room
  const oneVase = (k, id) => { const vs = vasesOf(id).filter(v => v.ok && v.open > 0); return vs.length === 1 ? { [k]: vs[0].a[k] } : {}; };
  if (d.new === "allocations") { const [tb, id] = (d.allocFrom || "").split(":"), l = tb === "invLines" && S.invLines.find(x => x.id === id), c = tb === "colItems" && S.colItems.find(x => x.id === id);
    return newTab("allocations", tb === "deposits" ? { depositId: id } : tb === "invoices" ? { invoiceId: id, ...oneVase("invLineId", id) } : tb === "requests" ? { requestId: id, ...oneVase("colItemId", id) }
      : l ? { invoiceId: l.invoiceId, invLineId: l.id } : c ? { requestId: c.requestId, colItemId: c.id } : null, d.allocFrom); }
  if (d.sugmatch) { const [pid, tid] = d.sugmatch.split(":"), t = targetById(tid);   // BSU decision 22: AR confirms the Allocation value
    const k = t.kind === "case" ? "colItemId" : "invLineId", one = oneVase(k, tid), v = one[k] && vasesOf(one[k])[0];
    const amt = Math.min(depositMoney(recById("deposits", pid)).unapplied, v ? v.open : invoiceState(t).open);
    return newTab("allocations", { depositId: pid, [t.kind === "case" ? "requestId" : "invoiceId"]: tid, ...one, amount: amt }, d.allocFrom); }
  // CCI decision 24: Add in the AR-i case's Billing lines / Billing schedule tabs; the new record gets the case and its contract
  if (d.new && d.prefillRequest) {
    const r = S.requests.find(x => x.id === d.prefillRequest), k = r?.contractId ? S.contracts.find(x => x.id === r.contractId) : null;
    if (d.new === "lines") return newTab("lines", { requestId: r?.id, contractId: k?.id || null });
    if (!k) return toast("Set Link Contract Reference first: a billing schedule sits under a contract.");
    return newTab("schedules", { contractId: k.id, customerId: k.customerId, department: r.department || k.department || "", requestId: r.id, desc: r.title, amount: r.perPeriod || 0, gstOption: r.gstOption, gstRate: r.gstRate, frequency: "monthly", firstDate: nextCycleDate(k) || k.start || "", lastDate: k.end || "" });
  }
  if (d.new && d.prefillContract) {   // New billing schedule (CCI decisions 8–9): contract, customer, monthly, first billing date on the next cycle day
    const k = S.contracts.find(x => x.id === d.prefillContract);
    return newTab(d.new, { contractId: k?.id, customerId: k?.customerId, department: k?.department || "", frequency: "monthly", firstDate: nextCycleDate(k), lastDate: k?.end || "" });
  }
  if (d.new === "uploads") return showMain({ kind: "bsu" });
  if (d.new === "requests" && d.prefillForm) return newTab("requests", { form: d.prefillForm, state: "new", assignmentGroup: "g_ar" });   // D35: New on a workspace-created form's list
  // #10: New billing line / invoice from the contract's tabs, prefilled with the contract (and its customer)
  if (d.new && d.prefillContractRef) { const k = S.contracts.find(x => x.id === d.prefillContractRef);
    return newTab(d.new, d.new === "invoices" ? { contractId: k?.id, customerId: k?.customerId } : { contractId: k?.id }); }   // New upload RITM: the upload form (BSU decision 16)
  if (d.new) return newTab(d.new, d.prefillCustomer ? { customerId: d.prefillCustomer } : d.prefillAccount ? { bankAccountId: d.prefillAccount } : null);
  if (d.ui) return uiAction(d.ui);
  if (d.ckind) { const tab = activeTab(); const c = W().composer[tab.id] ||= { kind: "work_note", text: "" }; c.kind = d.ckind; c.text = $("composer-" + tab.id)?.value || c.text; return render(); }
  // BSU
  if (d.bsuAcct) { Object.assign(S.bsu, { acctId: d.bsuAcct, text: "", fileName: "", parsed: null, error: "" }); return showMain({ kind: "bsu" }); }
  if (d.bsu) return bsuAction(d.bsu);
  // cash application
  if (d.act) return act(d.id, d.act);   // Remove match (deposit record)
  // BSU decision 38: Coding tab (bank line) and Set coding (Coding review list)
  if (d.glconfirm) { const res = confirmCoding(d.glconfirm); render();
    return toast(res.over ? `The GL tags are SGD ${fmt(res.over)} over the bank line. Lower an added row.` : res.missing ? `Coding confirmed where both codes are set. ${res.missing} row${res.missing === 1 ? " still needs" : "s still need"} an account code and a cost centre.` : "Coding confirmed."); }
  if (d.gladd) { addManualTag(d.gladd); return render(); }
  if (d.gldel) { removeDirectTag(d.gldel); return render(); }
  if (d.glrebuild) { const n = rebuildTags(d.glrebuild); render(); return toast(n ? `${n} GL tag${n === 1 ? "" : "s"} updated from the source lines. Codes you chose stay.` : "The GL tags already follow the source lines."); }
  // BSU decision 43: Amend a confirmed GL tag, or an applied allocation
  if (d.glamend) { const t = S.glTags.find(x => x.id === d.glamend); S.ui.glAmend = { id: t.id, accountCode: t.accountCode, costCentre: t.costCentre, amount: t.amount, reason: "" }; return render(); }
  if (d.glamno) { S.ui.glAmend = null; return render(); }
  if (d.glamok) { const a = S.ui.glAmend, e = amendTag(a.id, a); if (e) a.error = e; else S.ui.glAmend = null; render(); return e ? null : toast("GL coding amended. The old values are in its Record history."); }
  if (d.alcamend) { const a = S.allocations.find(x => x.id === d.alcamend); if (!a || a.status !== "accepted") return;
    const open = W().tabs.find(x => x.vals?.amendOf === a.id); if (open) { W().active = open.key; return render(); }
    return newTab("allocations", { amendOf: a.id, depositId: a.depositId, invoiceId: a.invoiceId, invLineId: a.invLineId, requestId: a.requestId, colItemId: a.colItemId, amount: a.amount, reason: a.reason, amendReason: "", glRows: currentRows(a) }, d.allocFrom); }
  if (d.setcoding) { const m = W().main, ac = $("scAcct")?.value || "", cc = $("scCost")?.value || "";
    if (!ac || !cc) return toast("Choose an account code and a cost centre first.");
    S.ui.setCoding = { accountCode: ac, costCentre: cc };
    const n = setCoding(listRows(m.table, m.filter).rows.map(p => p.id), ac, cc); render(); return toast(`Coding set on the unmatched part of ${n} line${n === 1 ? "" : "s"}. Confirm it on each line's Coding tab.`); }
  // BSU decision 35: remove one allocation, or all of a line, after a confirm click
  if (d.rmalloc) { S.ui.rmAlloc = d.rmalloc; return render(); }
  if (d.rmkeep !== undefined) { S.ui.rmAlloc = null; return render(); }
  if (d.rmok) { const [pid, idx] = d.rmok.split("|"); S.ui.rmAlloc = null;
    if (pid === "all") { act(idx, "remove"); return toast("All matches removed from the bank line."); }
    const p = S.deposits.find(x => x.id === pid), gone = removeAllocation(pid, +idx), t = gone && targetById(gone.invoiceId || gone.requestId);
    render(); return gone ? toast(`Match removed: SGD ${fmt(gone.amount)} of ${p?.number || "the bank line"} from ${t?.number || "the record"}.`) : null; }
});

// Horizon resizable pane: drag the handle between record tabs and the contextual side bar
let drag = null;
document.addEventListener("pointerdown", e => {
  const h = e.target.closest("[data-resize]"); if (!h) return;
  const pane = h.closest(".rpane"); drag = { pane, x: e.clientX, w: W().side.w }; h.setPointerCapture?.(e.pointerId); e.preventDefault();
});
document.addEventListener("pointermove", e => {
  if (!drag) return;
  const max = Math.max(300, drag.pane.clientWidth - 360), w = Math.max(300, Math.min(max, drag.w + (drag.x - e.clientX)));
  W().side.w = Math.round(w); drag.pane.style.setProperty("--side-w", `${W().side.w}px`);
});
document.addEventListener("pointerup", () => { drag = null; });

document.addEventListener("keydown", e => {
  if (e.key !== "Enter") return;
  const tr = e.target.closest("tr[data-open], tr[data-ticket]"); if (!tr || e.target !== tr) return;
  e.preventDefault(); tr.click();
});

document.addEventListener("change", e => {
  const el = e.target;
  if (el.id === "notesToggle") { S.ui.notes = el.checked; return render(); }
  if (el.id === "whyToggle") { S.ui.why = el.checked; return render(); }
  if (el.dataset.glt) { const [id, k] = el.dataset.glt.split(":"); editTag(id, k, k === "amount" ? cents(el.value) : el.value); return render(); }   // BSU decision 38
  if (el.dataset.glamf) { const a = S.ui.glAmend; if (a) a[el.dataset.glamf] = el.dataset.glamf === "amount" ? cents(el.value) : el.value; return; }   // no re-render: Save amendment may be the next click
  if (el.dataset.glrem) { const [pid, k] = el.dataset.glrem.split(":"); editRemainder(pid, k, el.value); return render(); }
  if (el.dataset.glalc) { const tab = activeTab(); if (!tab) return; const [i, k] = el.dataset.glalc.split(":"); const rows = (tab.vals?.glRows || []).map(r => ({ ...r }));
    if (rows[+i]) { rows[+i][k] = el.value || null; (tab.vals ||= {}).glRows = rows; tab.vals.glCodingConfirmed = false; } return render(); }
  if (el.dataset.glalcok !== undefined) { const tab = activeTab(); if (tab) (tab.vals ||= {}).glCodingConfirmed = el.checked; return render(); }
  if (el.dataset.linkctr) { const tab = W().tabs.find(x => x.key === el.dataset.linkctr); if (tab) tab.linkCtr = el.value || null; return; }
  if (el.id === "bsuAcct") { Object.assign(S.bsu, { acctId: el.value, text: "", fileName: "", parsed: null, error: "" }); return render(); }
  if (el.id === "bsuDate") { S.bsu.date = el.value; S.bsu.reasonErr = ""; parseCurrent(); return render(); }
  if (el.id === "bsuFile") { const f = el.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { S.bsu.text = String(r.result); S.bsu.fileName = f.name; parseCurrent(); render(); }; r.readAsText(f); el.value = ""; return; }
  if (el.id === "pfXl") { const f = el.files[0]; if (f) readXl(f); el.value = ""; return; }
  if (el.id === "pfAttach") { P().draft.attachments.push(...[...el.files].map(f => f.name)); return render(); }
  // portal AR form: billing line item fields
  if (el.closest("#arForm") && el.name?.startsWith("item:")) { const [, i, k] = el.name.split(":"); P().draft.items[+i][k] = coerce("lines", k, el); return itemUpdated(el, +i); }
  if (el.closest("#arForm") && el.name?.startsWith("crow:")) { const [, t, i, k] = el.name.split(":"); P().draft[t][+i][k] = t && TABLES[t].fields.find(x => x.key === k)?.type === "Integer" ? (el.value === "" ? 0 : Math.trunc(+el.value)) : coerce(t, k, el); return colRowUpdated(el, t); }
  // portal AR form: dependent fields re-render
  if (el.closest("#arForm") && el.name) {
    const d = P().draft; d[el.name] = coerce("requests", el.name, el);
    if (el.name === "customerId" && d.contractId && S.contracts.find(k => k.id === d.contractId)?.customerId !== d.customerId) d.contractId = null;
    if (el.name === "contractId" && d.contractId) { const k = S.contracts.find(x => x.id === d.contractId); if (k && !d.customerId) d.customerId = k.customerId;
      // AR-i decision 43: the contract's Type of billing wins; tell the requester when it replaces their choice
      if (d.form !== "AR-ix" && d.form !== "COL" && k?.typeOfBilling && k.typeOfBilling !== d.typeOfBilling) {
        const lab = v => BILLING_KINDS.find(c => c[0] === v)?.[1] || v;
        if (d.typeOfBilling) P().tobNotice = `The contract ${k.number} has Type of billing ${lab(k.typeOfBilling)}. Your choice ${lab(d.typeOfBilling)} has been replaced with ${lab(k.typeOfBilling)}.`;
        d.typeOfBilling = k.typeOfBilling; } }
    if (el.name === "department" && d.deptSubBu && !d.deptSubBu.startsWith(String(d.department).slice(0, 3).toUpperCase())) d.deptSubBu = "";
    if (el.name === "contractId" || el.name === "department") contractChanged(d);
    if (el.name === "needItems" && d.needItems === "yes" && !(d.items || []).length) d.items = [{ entered: 0, gstOption: "before", gstRate: "9", lpiRate: 0, accountCode: "" }];
    clearHidden("requests", d); if (el.name === "gstOption") d.gstRate = gstRateOf(d);   // D40: the rate returns to the default when GST applies again
    if (el.tagName === "SELECT" || ["checkbox", "radio", "file"].includes(el.type)) { const now = validateARi(d); for (const k of Object.keys(P().errors)) if (!now[k]) delete P().errors[k]; return render(); }
    portalFieldUpdated(el); return invUpdated();
  }
  // workspace record form: refilter dependent references
  const rf = el.closest("[data-rform]");
  if (rf && el.name) {
    const tab = W().tabs.find(x => x.key === rf.dataset.rform); if (!tab) return;
    (tab.vals ||= {})[el.name] = coerce(tab.table, el.name, el);
    if (el.type === "file") render();   // D35: show the attached file name
    if (el.name === "reconAcctType") { tab.vals.reconAccount = ""; render(); }   // D37: the account follows the account type
    if (el.name === "requestedFor") { const u = S.users.find(x => x.id === tab.vals.requestedFor); if (u?.department) Object.assign(tab.vals, { department: u.department, deptSubBu: "" }); render(); }   // D35: department defaults from the requester
    if (tab.table === "allocations" && !["reason", "amendReason"].includes(el.name)) {   // BSU decision 40: refresh GL coding (codes AR picked stay unless the target changes, D41); decision 39: a new invoice / case clears its line / item
      if (el.name === "invoiceId") tab.vals.invLineId = null; if (el.name === "requestId") tab.vals.colItemId = null;
      if (["invoiceId", "requestId", "invLineId", "colItemId"].includes(el.name)) delete tab.vals.glRows; tab.vals.glCodingConfirmed = false; render(); }
    if (el.name === "linkCustomer") { const cur = tab.vals.linkContract ?? recById(tab.table, tab.id)?.linkContract; if (cur && S.contracts.find(k => k.id === cur)?.customerId !== tab.vals.linkCustomer) tab.vals.linkContract = null; render(); }
    // CCI decision 23: billing schedule "From AR request" fills the empty schedule fields from the case; AR can change them
    if (tab.table === "schedules" && el.name === "requestId" && tab.vals.requestId) {
      const r = recById("requests", tab.vals.requestId), cur = { ...(tab.id.startsWith("new") ? {} : recById("schedules", tab.id)), ...tab.vals }, k = r && recById("contracts", r.contractId);
      if (r && !cur.amount) Object.assign(tab.vals, { gstOption: r.gstOption || "before", gstRate: gstRateOf(r) });   // D40: the amount and its GST choice come together
      if (r) { const fill = { desc: r.title, amount: r.perPeriod, frequency: "monthly", firstDate: k?.start, lastDate: k?.end, department: r.department };
        for (const [f, v] of Object.entries(fill)) if (!cur[f] && v) tab.vals[f] = v; }
      render();
    }
    if (el.name === "customerId") { const cur = tab.vals.contractId ?? recById(tab.table, tab.id)?.contractId; if (cur && S.contracts.find(k => k.id === cur)?.customerId !== tab.vals.customerId) tab.vals.contractId = null; render(); }
    // UI policy: a parent of showIf fields changed → blank the now-hidden children and redraw
    if (TABLES[tab.table].fields.some(f => f.choiceDependsOn === el.name)) {
      for (const f of TABLES[tab.table].fields.filter(x => x.choiceDependsOn === el.name)) { const cur = tab.vals[f.key] ?? recById(tab.table, tab.id)?.[f.key]; if (cur && !f.choices.some(c => c[0] === cur && c[2] === el.value)) tab.vals[f.key] = ""; }
      render();
    }
    if (TABLES[tab.table].fields.some(f => f.showIf?.key === el.name)) {
      const merged = { ...(tab.id.startsWith("new") ? {} : recById(tab.table, tab.id)), ...tab.vals };
      for (const k of clearHidden(tab.table, merged)) tab.vals[k] = "";
      if (el.name === "gstOption") tab.vals.gstRate = gstRateOf(merged);   // D40
      for (const f of TABLES[tab.table].fields) if (f.showIf && !fieldVisible(tab.table, f, merged) && recById(tab.table, tab.id)?.[f.key]) tab.vals[f.key] = "";
      render();
    }
  }
});

document.addEventListener("input", e => {
  const el = e.target;
  if (el.id === "listQ") { W().q = el.value; const m = W().main; const { rows, html } = listRows(m.table, m.filter); $("listBody").innerHTML = html; $("listCount").textContent = rows.length; return; }
  if (el.id === "bsuReason") { S.bsu.reason = el.value; if (S.bsu.reasonErr && el.value.trim()) { S.bsu.reasonErr = ""; el.removeAttribute("aria-invalid"); el.closest("label")?.classList.remove("has-err"); el.closest("label")?.querySelector(".ferr")?.remove(); } return; }
  if (el.dataset.composer) { const c = W().composer[el.dataset.composer] ||= { kind: "work_note", text: "" }; c.text = el.value; return; }
  if (el.id === "pfCustQ") { P().draft.custQ = el.value; const n = $("pfCustResults"); if (n) n.outerHTML = custResults(P().draft); return; }
  if (el.closest("#arForm") && el.name?.startsWith("item:")) { const [, i, k] = el.name.split(":"); const it = P().draft.items[+i]; it[k] = coerce("lines", k, el); if (k === "gstOption") { it.gstRate = gstRateOf(it); return render(); } return itemUpdated(el, +i); }
  if (el.closest("#arForm") && el.name?.startsWith("crow:")) { const [, t, i, k] = el.name.split(":"), row = P().draft[t][+i]; row[k] = t && TABLES[t].fields.find(x => x.key === k)?.type === "Integer" ? (el.value === "" ? 0 : Math.trunc(+el.value)) : coerce(t, k, el); if (k === "gstOption") row.gstRate = gstRateOf(row); if (k === "accountCode" || k === "gstOption") return render();   // AR-iii decision 20: Others shows the free text
    return colRowUpdated(el, t); }
  if (el.closest("#arForm") && el.name && el.tagName !== "SELECT") { P().draft[el.name] = coerce("requests", el.name, el); portalFieldUpdated(el); return invUpdated(); }
  const rf = el.closest("[data-rform]");
  if (rf && el.name && el.tagName !== "SELECT") { const tab = W().tabs.find(x => x.key === rf.dataset.rform); if (tab) (tab.vals ||= {})[el.name] = coerce(tab.table, el.name, el); }
});

document.addEventListener("submit", e => {
  const f = e.target; e.preventDefault();
  if (f.id === "wsSearch") return wsSearch($("wsQ").value);
  if (f.id === "ptSearch") {
    const q = $("ptQ").value.trim().toLowerCase(); if (!q) return;
    const hit = S.requests.filter(r => r.requestedBy === me().id).find(r => [r.number, r.title, S.customers.find(c => c.id === r.customerId)?.name].join(" ").toLowerCase().includes(q));
    if (hit) { P().page = "ticket"; P().id = hit.id; return render(); }
    return toast(`None of your requests match "${q}".`);
  }
  if (f.id === "arForm") {
    const d = P().draft, errors = validateARi(d);
    if (Object.keys(errors).length) { P().errors = errors; render(); return (document.querySelector("#arForm [aria-invalid], #arForm .has-err input, #arForm .has-err .btn"))?.focus(); }
    if (d.form === "AR-ii" || d.form === "AR-x") {   // AR-ii (#13, #15), AR-x (#14): Excel rows become tasks
      const { custQ, xlBusy, ...vals } = d;
      const r = createRequest(vals); P().draft = null; P().errors = {}; P().page = "confirm"; P().id = r.id;
      render(); return window.scrollTo(0, 0);
    }
    if (d.form === "AR-xiii" || d.form === "AR-xiv") {   // Imprest account forms (D36)
      const { custQ, ...vals } = d;
      const r = createRequest(vals); P().draft = null; P().errors = {}; P().page = "confirm"; P().id = r.id;
      render(); return window.scrollTo(0, 0);
    }
    if (d.form === "COL") {                       // Collections (D30): the tile is not stored on the case
      const { custQ, tile, ...vals } = d;
      const r = createRequest(vals); P().draft = null; P().errors = {}; P().page = "confirm"; P().id = r.id;
      render(); return window.scrollTo(0, 0);
    }
    if (d.form === "AR-ix") {
      const { custQ, applicantPrefilled, ...vals } = d;
      vals.newCtrRef = ""; if (vals.contractOption !== "existing") vals.contractId = null;   // AR-ix decision 25: no new-contract reference on AR-ix
      if (vals.newCustomer) vals.customerId = null; else vals.newCustName = "";
      const r = createRequest(vals); P().draft = null; P().errors = {}; P().page = "confirm"; P().id = r.id;
      render(); return window.scrollTo(0, 0);
    }
    const { custQ, billToPrefilled, attnPrefilled, ...vals } = d;
    if (vals.needItems !== "yes") vals.items = [];
    if (!needBillTo(vals)) Object.assign(vals, { billToName: "", billToEmail: "", billToPhone: "", billToAddress: "" });
    if (vals.contractOption !== "new") Object.assign(vals, { newCtrType: "", newCtrNumber: "", newCtrRef: "", newCtrPo: "", newCtrTitle: "", newCtrStart: "", newCtrEnd: "", newCtrValue: 0, newCtrCycle: "", newCtrCycleOther: "",
      newCtrInvDate: "", newCtrTerms: "", newCtrTermsOther: "", newCtrProrate: "", newCtrProFirst: 0, newCtrProLast: 0, typeOfBilling: "" });
    if (vals.contractOption !== "existing") vals.contractId = null;
    if (vals.newCustomer) vals.customerId = null; else { vals.newCustName = ""; vals.newCustUen = ""; vals.newCustAddress = ""; }
    const r = createRequest(vals); P().draft = null; P().errors = {}; P().page = "confirm"; P().id = r.id;
    render(); return window.scrollTo(0, 0);
  }
});

// boot: restore a matching saved snapshot, otherwise load the sample data; then route
const initialHash = location.hash;
const boot = restoreDemo() ? Promise.resolve() : loadSample();
boot.then(() => { persistReady(); startRouter(render, toast, initialHash); });
window.addEventListener("resize", syncBarHeight);
window.addEventListener("beforeunload", () => persistReady());
