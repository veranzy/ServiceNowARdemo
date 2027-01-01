// Project team experience: Service Portal / Employee Center with the AR forms catalogue (AR-i … AR-xvi),
// AR-i New AR request (record producer), My requests list and the ticket page (conversation with AR).
import { ctrById, custById, rollup } from "../ledger.js";
import { gstOfCase, rowCalc, caseRecurring, giroPurposesFor, giroContracts, DOC_LABEL, GIRO_PURPOSE, LINE_TYPE, REQ_OPEN, activeGiroCase, billingMode, giroTarget, giroTypesFor, canViewReq, draftLine, draftPro, itemCalc, giroOnContractOf, ccEmails, contactFor, giroLabel, ctrLabel, docsOnFile, freqLabel, isShell, lineValue, linesLabel, linesSummary, me, needBillTo, periodDates, reqById, reqLines, shellFor, targetContract, validateARi, reconNeedsBankRecon } from "../records.js";
import { gstText, COLLECTION_TILES, COLLECTIONS_FORM, COLLECTIONS_NAME, IMPREST_TILES, IMPREST_NAMES, GIRO_PURPOSES, AR_FORMS, CONTRACT_OPTIONS, DOC_TYPES, GIRO_TYPES, NO_CUSTOMER_BILLING, ROLES, TABLES, WS_FORMS, fieldVisible } from "../schema.js";
import { CODE } from "../notes.js";
import { S } from "../state.js";
import { esc, fmt, nameSim } from "../util.js";
import { custName, ctrNo, fieldHtml, icon, initials, reqChip, reqCustName, sn } from "./common.js";

const P = () => S.ui.portal;
const myReqs = () => S.requests.filter(r => canViewReq(r)).sort((a, b) => String(b.updated || b.opened).localeCompare(String(a.updated || a.opened)));

export function portalView() {
  const p = P(), u = me();
  const page = p.page === "forms" ? catalogPage() : p.page === "form" ? formPage() : p.page === "confirm" ? confirmPage() : p.page === "requests" ? requestsPage() : p.page === "ticket" ? ticketPage() : homePage();
  return `<div class="portal">
    <header class="pt-head"${sn("PT-01")}>
      <div class="pt-inner">
        <button type="button" class="pt-brand" data-pnav="home"><span class="pt-logo" aria-hidden="true">FS</span><span>Finance Services</span></button>
        <nav class="pt-nav" aria-label="Portal">
          <button type="button" data-pnav="home" aria-current="${p.page === "home"}">Home</button>
          <button type="button" data-pnav="forms" aria-current="${p.page === "forms" || p.page === "form"}">AR forms</button>
          <button type="button" data-pnav="requests" aria-current="${p.page === "requests" || p.page === "ticket"}">My requests</button>
        </nav>
        <span class="pt-user"><span class="avatar" aria-hidden="true">${esc(initials(u.name))}</span><span class="pt-uname">${esc(u.name)}</span></span>
      </div>
    </header>
    <main class="pt-main">${page}</main>
  </div>`;
}

function homePage() {
  const mine = myReqs(), open = mine.filter(r => REQ_OPEN.includes(r.state)), waiting = mine.filter(r => r.state === "awaiting_requestor_info");
  return `<section class="pt-hero"${sn("PT-02")}>
      <div class="pt-inner"><h1>Finance Services</h1><p>Request customer invoices from Accounts Receivable and follow them through to issue.</p>
        <form class="pt-search" id="ptSearch" role="search">${icon("search", 18)}<input id="ptQ" type="search" placeholder="Find one of your requests by number or customer" aria-label="Search your requests"></form></div>
    </section>
    <div class="pt-inner pt-body">
      ${waiting.length ? `<div class="pt-alert" role="status"><b>${waiting.length} request${waiting.length === 1 ? " needs" : "s need"} your reply.</b> Accounts Receivable has asked for more information. ${waiting.map(r => `<button type="button" class="linkish" data-ticket="${r.id}">${esc(r.number)}</button>`).join(", ")}</div>` : ""}
      <div class="pt-tiles">
        <button type="button" class="pt-tile primary" data-pnav="forms"${sn("PT-03")}>${icon("doc", 26)}<b>AR forms</b><span>16 forms for Accounts Receivable. Start with AR-i New AR request for first, ad-hoc or recurring billing.</span></button>
        <button type="button" class="pt-tile" data-pnav="requests"${sn("PT-04")}>${icon("inbox", 26)}<b>My requests</b><span>${open.length} open · ${mine.length} in total</span></button>
      </div>
      <section class="pt-card">
        <header><h2>Recent requests</h2><button type="button" class="linkish small" data-pnav="requests">View all</button></header>
        ${mine.length ? `<ul class="mini">${mine.slice(0, 4).map(r => `<li><button type="button" class="mini-row" data-ticket="${r.id}"><span><b class="mono">${esc(r.number)}</b> ${esc(r.title)}<span class="desc">${esc(reqCustName(r))} · ${esc(r.form || "AR-i")} · ${esc(linesLabel(r))}${r.form === "AR-ix" ? (r.giroAmount ? ` · ${esc(r.giroAmount)}` : "") : ` · SGD ${fmt(r.amount)}`}</span></span>${reqChip(r)}</button></li>`).join("")}</ul>` : `<p class="empty small">You haven't submitted any requests yet.</p>`}
      </section>
    </div>`;
}

export function contractBox(d) {
  const k = ctrById(d.contractId); if (!k || isShell(k)) return "";
  const r = rollup(S.invoices.filter(i => i.contractId === k.id && i.state === "issued"));
  const pending = S.requests.filter(x => x.contractId === k.id && REQ_OPEN.includes(x.state)).reduce((s, x) => s + x.amount, 0);
  const left = (k.value || 0) - r.billed - pending;
  return `<div class="pt-info ctr-box"${sn("PT-07")}>
    <b>${esc(k.number)} · ${esc(k.title)}</b>
    <dl><div><dt>Contract value</dt><dd class="mono">${fmt(k.value || 0)}</dd></div><div><dt>Invoiced so far</dt><dd class="mono">${fmt(r.billed)}</dd></div>
      <div><dt>Requested, not yet invoiced</dt><dd class="mono">${fmt(pending)}</dd></div><div><dt>Remaining to bill</dt><dd class="mono${left < 0 ? " bad" : ""}">${fmt(left)}</dd></div>
      <div><dt>Billing</dt><dd>${esc(k.billing)} · Net ${esc(k.terms)}</dd></div></dl>
    ${(() => { const amt = d.id ? d.amount || 0 : lineValue(draftLine(d), draftPro(d)); return amt && left - amt < 0 && k.value ? `<p class="bad small">This request takes billing over the contract value by SGD ${fmt(amt - left)}. AR may ask for a change order.</p>` : ""; })()}
  </div>`;
}

function catalogPage() {
  return `<div class="pt-inner pt-body">
    <nav class="crumbs" aria-label="Breadcrumb"><button type="button" class="linkish" data-pnav="home">Home</button> › <span>AR forms</span></nav>
    <section${sn("PT-14")}>
      <h1 class="pt-h1">AR forms</h1>
      <p class="pt-lead">Choose the form for what you need from Accounts Receivable. Each form creates a case for the AR team.</p>
      <div class="pt-forms">${AR_FORMS.filter(f => !["AR-iv", "AR-v"].includes(f.code)).map(f => f.code === "AR-iii" ? { ...f, code: "AR-iii · AR-iv · AR-v" , open: "AR-iii" } : f).map(f => f.active
        ? `<button type="button" class="pt-form-tile on" data-pnav="form" data-form="${f.open || f.code}"${sn("PT-15")}><span class="ft-code">${esc(f.code)}</span><b>${esc(f.name)}</b><span>${esc(f.desc)}</span></button>`
        : `<div class="pt-form-tile off" aria-disabled="true"${sn(f.wsOnly ? "PT-81" : "PT-16")}><span class="ft-code">${esc(f.code)}</span><b>${esc(f.name)}</b><span>${esc(f.desc)}</span></div>`).join("")}</div>
    </section>
  </div>`;
}

const reqField = k => TABLES.requests.fields.find(f => f.key === k);
/** Finance coding variables (request level, all optional). */
export const FIN_KEYS = ["agencyType", "vag", "subBu", "typeOfBilling"];
/** AR-i customer details (D23), in form order after name / UEN / address. */
const CUST_KEYS = ["agencyType", "vag", "subBu", "pocName", "pocEmail"];
/** Finance coding fields that sit in Invoice details. */
const finText = r => FIN_KEYS.filter(k => (Array.isArray(r[k]) ? r[k].length : r[k]) && fieldVisible("requests", reqField(k), r)).map(k => { const fl = reqField(k); return `${fl.label}: ${Array.isArray(r[k]) ? `${r[k].length} file(s)` : (fl.choices?.find(c => c[0] === r[k]) || [, r[k]])[1]}`; }).join(" · ");

function docRow(t, d, onFile) {
  const key = { contract: "docContract", acra: "docAcra", billing_form: "docBillingForm" }[t];
  const f = reqField(key), err = P().errors?.[key], have = t === "contract" && d.contractOption !== "existing" ? null : onFile[t];
  // Signed contract / PO: only offered (optional) for a new contract; an existing one shows On file or Not needed
  const elsewhere = t === "contract" && d.contractOption !== "new";
  let status, ctl = "";
  if (have) status = `<span class="chip c-ok">On file</span> <span class="desc">${esc(have.fileName)} · received ${esc(have.received)}</span>`;
  else if (d[key]) status = `<span class="chip c-accent">Attached</span> <span class="desc">${esc(d[key])}</span>`;
  else if (elsewhere) status = `<span class="chip c-neutral">Not needed</span> <span class="desc">${d.contractOption === "none" ? "No contract required" : !d.contractOption ? "Choose the contract first" : "Not on file for this contract"}</span>`;
  else status = t === "contract" ? `<span class="chip c-neutral">Optional</span> <span class="desc">Attach the signed contract / PO if you have it</span>` : `<span class="chip c-warn">Needed</span>`;
  if (!have && !elsewhere) ctl = `<label class="btn small" for="pfDoc-${key}">${icon("clip", 14)} ${d[key] ? "Replace" : "Attach"}</label><input type="file" id="pfDoc-${key}" name="${key}" hidden>${d[key] ? ` <button type="button" class="linkish small" data-undoc="${key}">Remove</button>` : ""}`;
  return `<div class="docrow${err ? " has-err" : ""}"${sn(`REQ.${f.name}`)}><div><b>${esc(DOC_LABEL[t])}</b>${t === "billing_form" && d.department ? `<span class="desc">for ${esc(d.department)}</span>` : ""}<div>${status}</div>${err ? `<span class="ferr">${esc(err)}</span>` : ""}</div><div class="docctl">${ctl}</div></div>`;
}


/** Customer step (D14): search AR's customers; pick one, or add as new when not found. */
export function custResults(d) {
  const q = String(d.custQ || "").trim().toLowerCase(), ix = d.form === "AR-ix";
  // AR-ix decision 17 (E8.1): existing customers only; a missing customer is set up through an AR-i first
  const missing = `<p class="pt-hint"${sn("PT-48")}>Customer not found? Submit an AR-i to set up the customer first.</p>`;
  if (!q) return `<div id="pfCustResults"><p class="pt-hint">${ix ? "Start typing the company name or UEN." : "Start typing the company name or UEN. If AR doesn't have the customer yet, you can add it as a new customer."}</p>${ix ? missing : ""}</div>`;
  // CCI decision 12: inactive customers aren't offered (AR-ix; AR-i's portal form is locked and unchanged)
  const hits = S.customers.filter(c => d.form === "AR-i" || c.active !== false).map(c => ({ c, sc: Math.max(nameSim(q, c.name), c.name.toLowerCase().includes(q) ? 1 : 0, (c.uen || "").toLowerCase().includes(q) ? 1 : 0, ...(c.aliases || []).map(a => a.toLowerCase().includes(q) ? .8 : 0)) }))
    .filter(x => x.sc >= .5).sort((a, b) => b.sc - a.sc).slice(0, 6);
  return `<div id="pfCustResults">
    ${hits.length ? `<ul class="custhits" aria-label="Matching customers">${hits.map(({ c }) => `<li><button type="button" class="custhit" data-pickcust="${c.id}"><b>${esc(c.name)}</b><span class="desc">${esc(c.uen ? `UEN ${c.uen}` : "")}${c.parent ? ` · ${esc(c.parent)}` : ""}</span></button></li>`).join("")}</ul>` : `<p class="pt-hint">No customer at AR matches "${esc(d.custQ)}".</p>`}
    ${ix ? missing : `<button type="button" class="btn small" data-newcust${sn("UA-PT-newcust")}>+ Add "${esc(d.custQ)}" as a new customer</button>`}
  </div>`;
}

function customerStep(d, e, f, o = {}) {
  const show = k => fieldVisible("requests", reqField(k), d);
  if (d.customerId && !d.newCustomer) {
    const c = custById(d.customerId);
    if (!o.details) return `<div class="custpick"><div><span class="desc">Customer</span><b>${esc(c?.name)}</b></div><button type="button" class="linkish small" data-custclear>Change</button></div>`;
    // AR-i: every customer field read-only, from the customer master (D22, D23)
    const ro = (id, label, v) => `<div class="ffield${id === "CUS.registered_address" ? " wide" : ""}"${sn(id)}><span class="flabel">${esc(label)}</span><div class="fro">${v ? esc(v) : `<span class="muted">Not on file</span>`}</div></div>`;
    const lab = k => { const fl = reqField(k); return fl.choices ? (fl.choices.find(x => x[0] === d[k]) || [, d[k]])[1] : d[k]; };
    return `<div class="custpick"><div><span class="chip c-ok">Found</span> <span class="desc">Customer details come from AR's customer record and can't be changed here.</span></div><button type="button" class="linkish small" data-custclear>Change customer</button></div>
      <div class="fgrid custro"${sn("PT-39")}>${ro("CUS.company.name", "Customer name", c?.name)}${ro("CUS.uen", "Customer UEN", c?.uen)}${ro("CUS.registered_address", "Address", c?.address)}
        ${CUST_KEYS.filter(show).map(k => ro(`REQ.${reqField(k).name}`, reqField(k).label, lab(k))).join("")}</div>`;
  }
  if (d.newCustomer) return `<div class="custpick new"><div><span class="chip c-warn">New customer</span> <span class="desc">${esc(o.newLabel || "AR will verify and create it. This makes it a first request.")}</span></div><button type="button" class="linkish small" data-custclear>Search existing customers instead</button></div>
    <div class="fgrid">${f("newCustName", { mandatory: true, help: null, label: o.details ? "Customer name" : undefined })}${o.newFields === false ? "" : `${f("newCustUen", { label: "Customer UEN" })}${f("newCustAddress", { label: "Address" })}`}
      ${o.details ? CUST_KEYS.filter(show).map(k => f(k, { help: k === "subBu" ? "Free text" : k === "pocEmail" ? "Optional" : null })).join("") : ""}</div>`;
  return `<label class="ffield wide${e.customerId ? " has-err" : ""}" for="pfCustQ"${sn("REQ.customer")}><span class="flabel"><i class="req" aria-hidden="true">*</i>Find the customer</span>
      <input type="search" id="pfCustQ" value="${esc(d.custQ || "")}" placeholder="Company name or UEN" autocomplete="off"${e.customerId ? ` aria-invalid="true"` : ""}>${e.customerId ? `<span class="ferr">${esc(e.customerId)}</span>` : ""}</label>
    ${custResults(d)}`;
}

/** Contract step (D15, D16): existing contract, new contract, or No contract required (the customer's no-contract shell). Bill-to sits under it. */
function contractStep(d, e, f) {
  const opts = CONTRACT_OPTIONS.filter(([k]) => k !== "existing" || (!d.newCustomer && S.contracts.some(c => c.customerId === d.customerId && !isShell(c))));
  const ctrs = d.customerId && !d.newCustomer ? S.contracts.filter(k => k.customerId === d.customerId && !isShell(k)) : [];
  const tgt = targetContract(d), shell = d.contractOption === "none" && d.customerId && !d.newCustomer ? shellFor(d.customerId, d.department) : null;
  const optErr = e.contractOption;
  let body = "";
  if (d.contractOption === "existing") body = `<div class="fgrid"><label class="ffield wide${e.contractId ? " has-err" : ""}" for="pf-contractId"${sn("REQ.contract")}><span class="flabel"><i class="req" aria-hidden="true">*</i>Contract</span>
      <select id="pf-contractId" name="contractId"${e.contractId ? ` aria-invalid="true"` : ""}><option value="">-- Choose the contract --</option>${ctrs.map(k => `<option value="${k.id}"${k.id === d.contractId ? " selected" : ""}>${esc(k.number)} · ${esc(k.title)}${k.department ? ` (${esc(k.department)})` : ""}</option>`).join("")}</select>
      ${e.contractId ? `<span class="ferr">${esc(e.contractId)}</span>` : ""}</label></div>
      ${d.contractId ? `<p class="pt-hint">Contract details come from AR's contract record and can't be changed here.</p>${contractRo(ctrById(d.contractId))}` : ""}${contractBox(d)}`;
  else if (d.contractOption === "new") {
    const show = k => fieldVisible("requests", reqField(k), d);
    const fl = (k, o = {}) => show(k) ? f(k, { help: null, ...o }) : "";
    body = `<p class="pt-hint">AR creates the contract under ${esc(d.newCustomer ? d.newCustName || "the new customer" : custName(d.customerId))} from these details when it links the request.</p>
      <div class="fgrid"${sn("PT-40")}>${fl("newCtrType", { mandatory: true })}${fl("newCtrNumber", { mandatory: true })}${fl("newCtrRef")}${fl("newCtrPo")}${fl("newCtrTitle", { mandatory: true })}
        ${fl("newCtrStart", { mandatory: true })}${fl("newCtrEnd")}${fl("newCtrValue", { mandatory: true })}
        ${f("billToName", { mandatory: true, help: d.billToPrefilled ? `Prefilled from the ${d.department} department's usual bill-to person` : null, label: "Contract bill-to person" })}${f("billToEmail", { mandatory: true, label: "Contract bill-to email" })}${f("billToPhone", { label: "Contract bill-to phone number" })}
        ${fl("newCtrCycle")}${fl("newCtrCycleOther", { mandatory: true })}${fl("newCtrInvDate")}${fl("newCtrTerms")}${fl("newCtrTermsOther", { mandatory: true })}
        ${fl("newCtrProrate")}${fl("newCtrProFirst", { mandatory: true })}${fl("newCtrProLast", { mandatory: true })}
        </div>`;   // Type of billing moved to section 2 (AR-i decision 43); bulk upload removed
  }
  else if (d.contractOption === "none") body = `<div class="pt-info"${sn("PT-28")}><b>No contract required</b><p class="small">AR files this billing under ${shell ? `the customer's no-contract shell <b class="mono">${esc(shell.number)}</b>` : `a new no-contract shell for ${esc(d.department || "your department")}`}, so the customer › contract › billing lines › invoices hierarchy stays complete.</p></div>`;
  const bt = d.contractOption !== "none" ? "" : `<div class="pbill"${sn("PT-19")}><h3 class="small">Bill-to person${tgt ? ` on ${esc(tgt.number)}` : " for the no-contract shell"}</h3>
      ${tgt?.billToName ? `<div class="pt-info"><b>Invoices under this shell go to</b><p class="small">${esc(tgt.billToName)} · ${esc(tgt.billToEmail)}${tgt.billToPhone ? ` · ${esc(tgt.billToPhone)}` : ""}</p></div>`
        : `<p class="pt-hint">${d.billToPrefilled ? `Prefilled from the ${esc(d.department)} department's usual bill-to person.` : "Tell AR who to bill."}</p><div class="fgrid">${f("billToName", { mandatory: true, help: null })}${f("billToEmail", { mandatory: true })}${f("billToPhone")}</div>`}</div>`;
  return `<div class="ffield wide${optErr ? " has-err" : ""}"${sn("REQ.contract_option")}><span class="flabel"><i class="req" aria-hidden="true">*</i>Which contract does this bill under?</span>
      <div class="optcards" role="group" aria-label="Contract">${opts.map(([k, l]) => `<button type="button" class="optcard" data-ctropt="${k}" aria-pressed="${d.contractOption === k}">${esc(l)}<span>${k === "existing" ? `${ctrs.length} on file` : k === "new" ? "AR creates it" : "Ad-hoc billing"}</span></button>`).join("")}</div>
      ${optErr ? `<span class="ferr">${esc(optErr)}</span>` : ""}</div>
    ${body}${bt}${d.contractOption ? giroSub(d) : ""}`;
}

/** Existing contract: every contract detail read-only, in the owner's order (D22). */
function contractRo(k) {
  const F = key => TABLES.contracts.fields.find(x => x.key === key);
  const val = key => { const f = F(key), v = k[key]; if (v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length)) return "";
    return f.type === "Currency" ? `SGD ${fmt(v)}` : f.choices ? (f.choices.find(c => c[0] === v) || [, v])[1] : Array.isArray(v) ? `${v.length} file(s): ${v.join(", ")}` : v; };
  const vis = key => fieldVisible("contracts", F(key), k);
  const ro = (key, label) => vis(key) ? `<div class="ffield${["title"].includes(key) ? " wide" : ""}"${sn(`CON.${F(key).name}`)}><span class="flabel">${esc(label || F(key).label)}</span><div class="fro">${val(key) ? esc(val(key)) : `<span class="muted">Not on file</span>`}</div></div>` : "";
  return `<div class="fgrid custro"${sn("PT-41")}>${ro("category")}${ro("number", "Contract number")}${ro("reference")}${ro("poNumber")}${ro("title", "Contract title")}${ro("start", "Contract start date")}${ro("end", "Contract end date")}${ro("value", "Contract value (SGD)")}
    ${ro("billToName", "Contract bill-to person")}${ro("billToEmail", "Contract bill-to email")}${ro("billToPhone", "Contract bill-to phone number")}${ro("billingCycle")}${ro("billingCycleOther")}${ro("invoiceDate")}${ro("paymentTerms")}${ro("paymentTermsOther")}
    ${ro("prorate")}${ro("prorateFirst")}${ro("prorateLast")}${ro("typeOfBilling")}</div>`;
}

/** D40: what the GST choice makes of an amount, under the two GST dropdowns. */
export function gstSum(d, amt) {
  const g = gstOfCase(d, amt);
  return `<p class="lsum" id="pfGstSum"${sn("PT-86")}>${!(amt > 0) ? "Enter the amount to see its GST." : g.gst || d.gstRate ? `Amount (w/o GST) SGD ${fmt(g.net)} + GST (${esc(d.gstRate)}%) SGD ${fmt(g.gst)} = total <b>SGD ${fmt(g.total)}</b>` : `No GST: total <b>SGD ${fmt(g.total)}</b>`}</p>`;
}
const gstNote = d => d.gstRate ? `with ${d.gstRate}% GST` : "no GST";
/** AR-i Invoice details summary (AR-i decision 31): what AR will bill from the contract type and the amount per period. */
export function invSum(d) {
  const bm = billingMode(d), l = draftLine(d), pro = draftPro(d);
  let txt;
  if (!d.contractOption) txt = "Choose the contract first: a recurring contract is billed every period, anything else as one invoice.";
  else if (!bm.recurring) txt = `${bm.category ? "" : "The contract type isn't on file, so "}${bm.category ? "One invoice" : "this is billed as one invoice"}${d.perPeriod > 0 ? ` of SGD ${fmt(gstOfCase(d, d.perPeriod).total)} (${gstNote(d)})` : ""}${d.invoiceTiming === "expedited" ? ", <b>expedited</b>" : d.invoiceTiming === "per_cycle" ? ", raised per the billing cycle" : ""}.`;
  else {
    // AR-i decision 38: no invoice date on the form for a recurring contract; AR sets the schedule up in the workspace
    const pr = pro && (pro.firstAmount || pro.lastAmount);
    txt = !l.endDate ? "Recurring contract: the invoices run until the contract end date, which isn't set yet."
      : `Recurring contract: monthly invoices${d.perPeriod > 0 ? ` of SGD ${fmt(gstOfCase(d, d.perPeriod).total)} (${gstNote(d)})` : ""} until the contract ends on ${esc(l.endDate)}${pr ? `, first and last month per the contract proration` : ""}. Submit once; AR sets up the billing schedule and raises each invoice.`;
  }
  return `<p class="lsum" id="pfInvSum">${txt}</p>`;
}
const itemField = k => TABLES.lines.fields.find(f => f.key === k);   // CCI decision 23: PT-43 rows are saved as billing lines
/** Billing line items (multi-row variable set, AR-i decision 32). GST and total are calculated. */
function itemsTable(d, e) {
  const items = d.items || [];
  const inp = (i, k, it) => { const f = itemField(k), err = e[`item:${i}:${k}`], v = it[k];
    const ctl = f.type === "Currency" ? `<input type="number" step="0.01" min="0" inputmode="decimal" id="pi${i}-${k}" name="item:${i}:${k}" value="${v ? (v / 100).toFixed(2) : ""}"${err ? ` aria-invalid="true"` : ""} aria-label="${esc(f.label)}, item ${i + 1}">`
      : f.type === "Decimal" ? `<input type="number" step="0.01" min="0" id="pi${i}-${k}" name="item:${i}:${k}" value="${v ? esc(v) : ""}" aria-label="${esc(f.label)}, item ${i + 1}">`
      : k === "gstRate" && it.gstOption === "none" ? `<span class="muted" id="pi${i}-${k}">—</span>`
      : f.type === "Choice" ? `<select id="pi${i}-${k}" name="item:${i}:${k}" aria-label="${esc(f.label)}, item ${i + 1}">${f.choices.map(([v, l]) => `<option value="${v}"${v === (it[k] || f.default) ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`
      // Owner 2026-12-20 (AR-i unlocked): Account code and Cost center pick from master data (active records)
      : f.type === "Reference" ? `<select id="pi${i}-${k}" name="item:${i}:${k}" aria-label="${esc(f.label)}, item ${i + 1}"><option value="">-- None --</option>${(f.ref === "accountCodes" ? S.accountCodes.filter(a => a.active).map(a => [a.id, `${a.code} · ${a.name}`]) : S.costCentres.filter(c => c.active).map(c => [c.id, `${c.code} · ${c.name}`])).map(([x, l]) => `<option value="${esc(x)}"${x === v ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`
      : `<input type="text" id="pi${i}-${k}" name="item:${i}:${k}" value="${esc(v || "")}"${err ? ` aria-invalid="true"` : ""} aria-label="${esc(f.label)}, item ${i + 1}">`;
    return `<td data-label="${esc(f.label)}"${sn(`RQL.${f.name}`)}>${ctl}${err ? `<span class="ferr">${esc(err)}</span>` : ""}</td>`; };
  return `<div class="ffield wide${e.items ? " has-err" : ""}"${sn("PT-43")}><span class="flabel"><i class="req" aria-hidden="true">*</i>Billing line items</span>
    <div class="tablewrap"><table class="list mrvs" id="pfItems"><thead><tr><th>Item</th><th class="num">Amount</th><th>GST</th><th>GST rate</th><th class="num">Amount (w/o GST)</th><th class="num">GST amount</th><th class="num">Total amount</th><th>Late payment interest (%)</th><th>Account code</th><th>Cost center <span class="ftip" tabindex="0" role="img" aria-label="To be filled by GA" data-tip="To be filled by GA">i</span></th><th><span class="sr">Remove</span></th></tr></thead>
    <tbody>${items.map((it, i) => { const c = itemCalc(it); return `<tr><td class="mono" data-label="Item number" id="pfItemNo-${i}"${sn("RQL.item_number")}>${i + 1}</td>${inp(i, "entered", it)}${inp(i, "gstOption", it)}${inp(i, "gstRate", it)}<td class="num mono" data-label="Amount (w/o GST)" id="pfItemNet-${i}"${sn("RQL.amount_excl_gst")}>${fmt(c.amount)}</td><td class="num mono" data-label="GST amount" id="pfItemGst-${i}"${sn("RQL.gst_amount")}>${fmt(c.gst)}</td><td class="num mono" data-label="Total amount" id="pfItemTot-${i}"${sn("RQL.total_amount")}>${fmt(c.total)}</td>${inp(i, "lpiRate", it)}${inp(i, "accountCode", it)}${inp(i, "costCenter", it)}<td><button type="button" class="linkish small" data-iremove="${i}" aria-label="Remove item ${i + 1}">Remove</button></td></tr>`; }).join("")}</tbody>
    ${itemTotals(d)}</table></div>
    ${e.items ? `<span class="ferr">${esc(e.items)}</span>` : ""}
    <div class="row start"><button type="button" class="btn small" data-iadd${sn("UA-PT-additem")}>+ Add item</button><span class="fhelp">GST and total are calculated from the GST choice and rate of each item. Late payment interest is a rate in % (to be confirmed).</span></div></div>`;
}
export function itemTotals(d) {
  const t = (d.items || []).reduce((a, it) => { const c = itemCalc(it); return { amount: a.amount + c.amount, gst: a.gst + c.gst, total: a.total + c.total }; }, { amount: 0, gst: 0, total: 0 });
  return `<tfoot id="pfItemTotals"><tr><th scope="row">Total</th><td></td><td></td><td></td><td class="num mono" data-label="Amount (w/o GST)">${fmt(t.amount)}</td><td class="num mono" data-label="GST">${fmt(t.gst)}</td><td class="num mono" data-label="Total"><b>${fmt(t.total)}</b></td><td colspan="4"></td></tr></tfoot>`;
}

/** AR-i GIRO subsection inside Contract (D22): existing DDA? read-only, from the contract's GIRO status (set only by an AR-ix). */
function giroSub(d) {
  const v = giroOnContractOf(d), k = d.contractOption === "existing" && d.contractId ? ctrById(d.contractId) : null, cur = activeGiroCase(k);
  const grey = d.contractOption !== "existing";
  const tip = grey ? "This contract isn't set up yet. Once AR has created it, raise an AR-ix (GIRO authorisation) if it needs GIRO." : "GIRO (DDA) is set by an AR-ix (GIRO authorisation). Raise an AR-ix if this contract needs GIRO.";
  return `<div class="psub${grey ? " greyed" : ""}"${sn("PT-36")} title="${esc(tip)}"><h3 class="small">GIRO</h3>
    <div class="fgrid"><div class="ffield"${sn("REQ.giro_on_contract")}><span class="flabel">Is there an existing DDA? <span class="ftip" tabindex="0" role="img" aria-label="${esc(tip)}" data-tip="${esc(tip)}">i</span></span>
      <div class="seg giro-ro" role="group" aria-label="Existing DDA (read-only)"><button type="button" disabled aria-pressed="${v === "yes"}">Yes</button><button type="button" disabled aria-pressed="${v === "no" && !grey}">No</button></div></div>
      ${cur ? `<div class="ffield"><span class="flabel">AR-ix case</span><div class="fro mono">${esc(cur.number)}</div><span class="fhelp">${esc(giroLabel(cur))}</span></div>` : ""}</div>
    <p class="fhelp">${grey ? "Not available for a new contract or no-contract billing. After AR sets up the contract, raise an AR-ix if it needs GIRO." : cur ? "" : "No DDA on this contract. Raise an AR-ix (GIRO authorisation) from AR forms if it needs GIRO."}</p>
  </div>`;
}

/** Variable set "General information" (D19): first section of every AR form. */
function generalInfo(d, e, f) {
  return `<fieldset class="psec"${sn("PT-30")}><legend>1. General information</legend>
    <div class="fgrid">${f("requesterName", { mandatory: true, help: null })}
      <div class="ffield"${sn("REQ.requester_email")}><span class="flabel">Email</span><div class="fro">${esc(me().email || "")}</div><span class="fhelp">From your sign-in (SSO); can't be changed.</span></div>
      ${f("department")}${f("deptSubBu", { help: d.department ? null : "Choose the department first" })}${f("ccList", { help: "Emails separated by commas. These people can view this case on the portal." })}</div>
  </fieldset>`;
}

function formPage() {
  const p = P(), code = p.formCode || "AR-i", col = COLLECTION_TILES.includes(code), imp = IMPREST_TILES.includes(code), form = col ? COLLECTIONS_FORM : code;
  // Collections (D30): the AR-iii, AR-iv and AR-v tiles open one form with the type preselected
  if (!p.draft || p.draft.form !== form || (col && p.draft.tile !== code)) {
    const gen = { form, requesterName: me().name, requesterEmail: me().email || "", ccList: "", department: me().department || "", newCustomer: false, custQ: "", attachments: [] };
    p.draft = code === "AR-ix" ? { ...gen, contractOption: "", giroPurpose: "", giroType: "" }
      : col ? { ...gen, tile: code, colType: "", gstOption: "none", gstRate: "" }
      : imp ? { ...gen, impAccount: "", colRemarks: "", ar10Ack: false, attachments: [], ...(code === "AR-xiii" ? { recoupFrom: "", recoupTo: "", ar10Expedited: "no", urgentReason: "", docSupervisor: "" } : { reconMonth: "", impCashbook: "", impBankRecon: "", impBankStmt: "" }) }   // D36: two forms; Expedited defaults to No
      : code === "AR-ii" ? { ...gen, refundReasons: [{ reason: "", casesCount: 1 }], gstOption: "none", gstRate: "" }   // AR-ii decision 3: starts with one row
      : code === "AR-x" ? { ...gen, ar10Payees: [{ payee: "", amount: 0, gstOption: "none", gstRate: "" }], ar10Expedited: "no", ar10Ack: false }   // AR-x decision 4: Expedited defaults to No
      : { ...gen, needItems: "no", items: [], gstOption: "before", gstRate: "9" };
    p.errors = {};
  }
  if (code === "AR-ix") return giroFormPage();
  if (col) return colFormPage();
  if (imp) return impFormPage(code);
  if (code === "AR-ii") return refundFormPage();
  if (code === "AR-x") return ar10FormPage();
  const d = p.draft, e = p.errors || {};
  const f = (k, o = {}) => fieldHtml("requests", reqField(k), d, { prefix: "pf", errors: e, vals: d, ...o });
  const onFile = d.newCustomer ? {} : docsOnFile(d.customerId, d.contractId, d.department);
  const nErr = Object.keys(e).length;
  const haveCust = d.newCustomer || d.customerId;
  let sec = 1; const n = () => ++sec;   // AR-i decision 43: 2. Type of billing; Customer and Contract hidden for 5 / 6
  const noCust = NO_CUSTOMER_BILLING.includes(d.typeOfBilling);
  return `<div class="pt-inner pt-body">
    <nav class="crumbs" aria-label="Breadcrumb"><button type="button" class="linkish" data-pnav="home">Home</button> › <button type="button" class="linkish" data-pnav="forms">AR forms</button> › <span>AR-i</span></nav>
    <div class="pt-item">
      <form class="pt-form pt-card" id="arForm" novalidate${sn("PT-05")}>
        <div><span class="ft-code">AR-i</span><h1>New AR request</h1></div>
        <p class="pt-lead">Ask Accounts Receivable to bill a customer. Billing is contract level: choose the contract (or No contract required), then the invoice details. A recurring contract is billed every month until it ends, so you only submit once.</p>
        <div id="pfAlert">${formAlert(nErr)}</div>
        ${P().tobNotice ? `<div class="pt-modal" role="alertdialog" aria-modal="true" aria-labelledby="tobTitle"${sn("PT-63")}><div class="pt-modal-box"><h2 id="tobTitle">Type of billing changed</h2><p>${esc(P().tobNotice)}</p><button type="button" class="btn primary" data-tobok autofocus>OK</button></div></div>` : ""}

        ${generalInfo(d, e, f)}

        <fieldset class="psec"${sn("PT-62")}><legend>${n()}. Type of billing</legend>
          <div class="fgrid">${f("typeOfBilling", { help: null })}</div>
          ${noCust ? `<p class="pt-hint">Type of billing ${esc(d.typeOfBilling)}: no customer or contract needed.</p>` : ""}
        </fieldset>
        ${noCust ? "" : `
        <fieldset class="psec"${sn("PT-25")}><legend>${n()}. Customer</legend>
          ${customerStep(d, e, f, { details: true })}
        </fieldset>

        <fieldset class="psec"${sn("PT-20")}><legend>${n()}. Contract and bill-to</legend>
          ${haveCust ? contractStep(d, e, f) : `<p class="pt-hint">Select a customer above to see the contract options.</p>`}
        </fieldset>`}

        <fieldset class="psec"${sn("PT-37")}><legend>${n()}. Invoice details</legend>
          ${(() => { const bm = billingMode(d), k = targetContract(d); return d.contractOption ? `<p class="pt-hint">Billed under ${d.contractOption === "new" ? `new contract ${esc(d.newCtrNumber || "")}` : k ? esc(ctrLabel(k)) : d.contractOption === "none" ? "the no-contract shell" : "the chosen contract"}: ${bm.recurring ? "<b>recurring contract</b>, so the amount below is billed every month until the contract ends" : "<b>one invoice</b>"}.</p>` : ""; })()}
          <div class="fgrid">${f("title", { help: null })}${f("attnName", { help: d.attnPrefilled ? "Prefilled from the contract's bill-to person" : null })}${f("attnEmail", { help: null })}
            ${f("perPeriod", { label: billingMode(d).recurring ? "Amount billed per period (SGD)" : "Amount billed (SGD)", help: null })}
            ${gstPick(d, f)}
            ${billingMode(d).recurring ? "" : `${f("invoiceTiming", { help: null })}${d.invoiceTiming === "expedited" ? f("expediteReason", { help: null }) : ""}`}
            ${d.agencyType === "SB" && d.vag === "yes" ? f("poNumber", { help: null }) : ""}${f("needItems", { help: null })}</div>
          ${gstSum(d, d.perPeriod)}
          ${invSum(d)}
          ${d.needItems === "yes" ? itemsTable(d, e) : ""}
        </fieldset>

        <fieldset class="psec"${sn("PT-23")}><legend>${n()}. Customer documents</legend>
          <p class="pt-hint">${d.newCustomer ? "New customer: AR needs all three documents." : d.customerId ? "Documents AR already holds for this customer are marked On file." : "Find the customer to see which documents AR already holds."}</p>
          <div class="docs">${DOC_TYPES.map(([t]) => docRow(t, d, onFile)).join("")}</div>
          <div class="ffield wide"${sn("PT-08")}><span class="flabel">Other supporting documents</span>
            <div><label class="btn small" for="pfAttach">${icon("clip", 15)} Add attachment</label><input type="file" id="pfAttach" multiple hidden></div>
            ${d.attachments?.length ? `<ul class="attlist">${d.attachments.map((a, ix) => `<li>${esc(a)} <button type="button" class="linkish small" data-unattach="${ix}">Remove</button></li>`).join("")}</ul>` : `<span class="fhelp">For example the customer's acceptance email or timesheet.</span>`}
          </div>
          <div class="fgrid">${f("details")}</div>
        </fieldset>

      </form>
      <aside class="pt-side" id="pfSide">${formSide(d)}</aside>
    </div>
  </div>`;
}

/** The two GST dropdowns of a case amount (D40): how the amounts are given, then the rate (hidden for No GST). */
const gstPick = (d, f) => f("gstOption", { mandatory: true, help: null }) + (d.gstRate ? f("gstRate", { mandatory: true, help: null }) : "");
/** Collections form (AR-iii module, D30): one form for AR-iii, AR-iv and AR-v. Shell: General information, then the
 *  collection type (preselected from the tile). The rest of the form comes when the owner gives the fields. */
function colFormPage() {
  const p = P(), d = p.draft, e = p.errors || {};
  const f = (k, o = {}) => fieldHtml("requests", reqField(k), d, { prefix: "pf", errors: e, vals: d, ...o });
  return `<div class="pt-inner pt-body">
    <nav class="crumbs" aria-label="Breadcrumb"><button type="button" class="linkish" data-pnav="home">Home</button> › <button type="button" class="linkish" data-pnav="forms">AR forms</button> › <span>${esc(COLLECTIONS_NAME)}</span></nav>
    <div class="pt-item">
      <form class="pt-form pt-card" id="arForm" novalidate${sn("PT-49")}>
        <div><span class="ft-code">AR-iii · AR-iv · AR-v</span><h1>${esc(COLLECTIONS_NAME)}</h1></div>
        <p class="pt-lead">Money collected without an invoice. Choose the collection type first.</p>
        <div id="pfAlert">${formAlert(Object.keys(e).length)}</div>
        ${generalInfo(d, e, f)}
        <fieldset class="psec"${sn("PT-50")}><legend>2. Collection type</legend>
          <div class="fgrid">${f("colType", { mandatory: true, help: null, placeholder: "-- Choose the collection type --" })}</div>
        </fieldset>
        ${d.colType ? colDetails(d, e, f) : ""}
        ${d.colType ? `<fieldset class="psec"${sn("PT-64")}><legend>4. Remarks</legend>
          <div class="fgrid">${f("colRemarks", { help: null })}</div>
        </fieldset>` : ""}
        ${d.colType ? `<fieldset class="psec"${sn("PT-55")}><legend>5. Supporting Documents</legend>
          ${COL_DOCS[d.colType === "AR-v" ? d.colCategory : d.colType] ? `<p class="pt-hint"${sn("PT-54")}>Supporting-document guidance: ${COL_DOCS[d.colType === "AR-v" ? d.colCategory : d.colType].map(esc).join(" · ")}</p>` : ""}
          <div class="ffield wide"${sn("PT-08")}><span class="flabel">Supporting documents</span>
            <div><label class="btn small" for="pfAttach">${icon("clip", 15)} Add attachment</label><input type="file" id="pfAttach" multiple hidden></div>
            ${d.attachments?.length ? `<ul class="attlist">${d.attachments.map((a, ix) => `<li>${esc(a)} <button type="button" class="linkish small" data-unattach="${ix}">Remove</button></li>`).join("")}</ul>` : `<span class="fhelp">Optional.</span>`}
          </div>
        </fieldset>` : ""}
      </form>
      <aside class="pt-side" id="pfSide">${formSide(d)}</aside>
    </div>
  </div>`;
}

/** Imprest account forms (D36): AR-xiii recoup and AR-xiv reconcile, two forms. Labels in the owner's wording; form names placeholders. */
function impFormPage(code) {
  const p = P(), d = p.draft, e = p.errors || {}, recoup = code === "AR-xiii";
  const f = (k, o = {}) => fieldHtml("requests", reqField(k), d, { prefix: "pf", errors: e, vals: d, mandatory: true, help: null, ...o });
  const acct = f("impAccount", { placeholder: "-- Choose the imprest account --" }), remarks = `<div class="fgrid">${f("colRemarks", { mandatory: false })}</div>`;
  const body = recoup ? `
        <fieldset class="psec"${sn("PT-75")}><legend>2. Imprest account</legend>
          <div class="fgrid">${acct}${f("recoupFrom")}${f("recoupTo")}</div>
          ${remarks}
        </fieldset>
        <fieldset class="psec"${sn("PT-85")}><legend>3. Supporting documents</legend>
          <p class="callout small"${sn("PT-78")}>Please download the template, fill it in and attach it. <button type="button" class="linkish small" data-xltemplate${sn("UA-PT-xltemplate")}>Download template</button></p>
          ${otherDocs(d)}
        </fieldset>
        <fieldset class="psec"${sn("PT-83")}><legend>4. Expedited</legend>
          <p class="callout small"${sn("PT-79")}>Expedited requests need your supervisor's approval. Please attach it.</p>
          <div class="fgrid">${f("ar10Expedited", { mandatory: false })}</div>
          ${d.ar10Expedited === "yes" ? `<div class="fgrid">${f("urgentReason", { help: "To explain why this request is urgent" })}</div>${impDoc(d, e, "docSupervisor", "", true)}` : ""}
        </fieldset>` : `
        <fieldset class="psec"${sn("PT-82")}><legend>2. Imprest account</legend>
          <div class="fgrid">${acct}${f("reconMonth")}</div>
          ${remarks}
        </fieldset>
        <fieldset class="psec"${sn("PT-84")}><legend>3. Supporting documents</legend>
          ${impDoc(d, e, "impCashbook", ".pdf", true)}${reconNeedsBankRecon(d) ? impDoc(d, e, "impBankRecon", ".pdf", true) : ""}${impDoc(d, e, "impBankStmt", ".pdf", true)}
        </fieldset>`;
  return `<div class="pt-inner pt-body">
    <nav class="crumbs" aria-label="Breadcrumb"><button type="button" class="linkish" data-pnav="home">Home</button> › <button type="button" class="linkish" data-pnav="forms">AR forms</button> › <span>${esc(IMPREST_NAMES[code])}</span></nav>
    <div class="pt-item">
      <form class="pt-form pt-card" id="arForm" novalidate${sn(recoup ? "PT-74" : "PT-81")}>
        <div><span class="ft-code">${code}</span><h1>${esc(IMPREST_NAMES[code])}</h1></div>
        <p class="pt-lead">${recoup ? "Recoup an imprest account." : "Reconcile an imprest account."}</p>
        <div id="pfAlert">${formAlert(Object.keys(e).length)}</div>
        ${generalInfo(d, e, f)}${body}
        <fieldset class="psec"><legend>${recoup ? 5 : 4}. Acknowledgement</legend>
          <div class="fgrid">${f("ar10Ack", { mandatory: false })}</div>
        </fieldset>
      </form>
      <aside class="pt-side" id="pfSide">${formSide(d)}</aside>
    </div>
  </div>`;
}

/** Imprest account upload (AR-xiii decision 13, AR-xiv decision 3): one file per attachment variable. */
function impDoc(d, e, key, accept, mandatory) {
  const fl = reqField(key), err = e[key];
  return `<div class="docrow${err ? " has-err" : ""}"${sn(`REQ.${fl.name}`)}><div><b>${mandatory ? `<span class="req" aria-hidden="true">*</span> ` : ""}${esc(fl.label)}</b>
    <div>${d[key] ? `<span class="chip c-accent">Attached</span> <span class="desc">${esc(d[key])}</span>` : mandatory ? `<span class="chip c-warn">Needed</span>` : `<span class="chip c-neutral">Optional</span>`}</div>${err ? `<span class="ferr">${esc(err)}</span>` : ""}</div>
    <div><label class="btn small" for="pfDoc-${key}">${icon("clip", 14)} ${d[key] ? "Replace" : "Attach"}</label><input type="file" id="pfDoc-${key}" name="${key}"${accept ? ` accept="${accept}"` : ""} hidden>${d[key] ? ` <button type="button" class="linkish small" data-undoc="${key}">Remove</button>` : ""}</div></div>`;
}

/** AR-ii Refund request (AR-ii module, #13). Help texts in the client's wording. */
const REFUND_TABLE_HELP = `Select the reason for refund. If there are multiple refunds with different reason, click on "Add More". Select "Others" only if reason cannot be found in dropdown list. Volume should at least be 1, max is 5.`;
function refundFormPage() {
  const p = P(), d = p.draft, e = p.errors || {};
  const f = (k, o = {}) => fieldHtml("requests", reqField(k), d, { prefix: "pf", errors: e, vals: d, ...o });
  return `<div class="pt-inner pt-body">
    <nav class="crumbs" aria-label="Breadcrumb"><button type="button" class="linkish" data-pnav="home">Home</button> › <button type="button" class="linkish" data-pnav="forms">AR forms</button> › <span>AR-ii</span></nav>
    <div class="pt-item">
      <form class="pt-form pt-card" id="arForm" novalidate${sn("PT-65")}>
        <div><span class="ft-code">AR-ii</span><h1>Refund request</h1></div>
        <p class="pt-lead">Request refunds via the Excel template. Each row below becomes a task for Accounts Receivable.</p>
        <div id="pfAlert">${formAlert(Object.keys(e).length)}</div>
        ${generalInfo(d, e, f)}
        <fieldset class="psec"><legend>2. Reason for Refund</legend>
          ${colRows(d, e, "refundReasons", { min: 1, max: 5, total: false, id: "PT-66", label: "", help: REFUND_TABLE_HELP, add: "Add More",
            colHelp: { casesCount: "To indicate the volume of cases with the same refund reason" } })}
          <div class="fgrid">${f("urgentReason", { help: "To explain why this request is urgent" })}</div>
        </fieldset>
        <fieldset class="psec"${sn("PT-67")}><legend>3. Supporting documents</legend>
          ${xlUpload(d, "AR2 tasks")}
          <div class="fgrid">${gstPick(d, f)}</div>
          ${(() => { const t = (d.xlRows || []).map(x => gstOfCase(d, x.amount)).reduce((a, g) => ({ net: a.net + g.net, gst: a.gst + g.gst, total: a.total + g.total }), { net: 0, gst: 0, total: 0 });
            return t.total ? `<p class="lsum"${sn("PT-86")}>Excel rows: amount (w/o GST) SGD ${fmt(t.net)}, GST SGD ${fmt(t.gst)}, total <b>SGD ${fmt(t.total)}</b></p>` : ""; })()}
          ${otherDocs(d)}
        </fieldset>
      </form>
      <aside class="pt-side" id="pfSide">${formSide(d)}</aside>
    </div>
  </div>`;
}

/** Excel template upload (PT-69, AR-ii #15, AR-x #14): the file is read on the form; its rows become tasks when the form is submitted. */
function xlUpload(d, what) {
  const n = d.xlRows?.length || 0;
  return `<div class="ffield wide"${sn("PT-69")}><span class="flabel">Excel template</span>
    <div class="row start"><label class="btn small" for="pfXl">${icon("clip", 15)} Upload Excel</label><input type="file" id="pfXl" accept=".xlsx,.xls" hidden>
      <button type="button" class="btn small" data-xlsample${sn("UA-PT-xlsample")}>Use sample file</button>
      <button type="button" class="linkish small" data-xltemplate${sn("UA-PT-xltemplate")}>Download template</button></div>
    ${d.xlBusy ? `<span class="fhelp">Reading the file…</span>` : d.xlError ? `<span class="ferr" role="alert">${esc(d.xlError)}</span>`
      : n ? `<span class="fhelp ok-t" role="status">${esc(d.xlFile)}: ${n} row${n === 1 ? "" : "s"} read. ${n === 1 ? "It becomes" : "They become"} ${n} ${esc(what)} when you submit. <button type="button" class="linkish small" data-xlclear>Remove</button></span>`
      : `<span class="fhelp">Each filled row of the template becomes one of the ${esc(what)} for Accounts Receivable.</span>`}
  </div>`;
}
/** Other supporting documents (generic attachments). */
const otherDocs = d => `<div class="ffield wide"${sn("PT-08")}><span class="flabel">Other supporting documents</span>
    <div><label class="btn small" for="pfAttach">${icon("clip", 15)} Add attachment</label><input type="file" id="pfAttach" multiple hidden></div>
    ${d.attachments?.length ? `<ul class="attlist">${d.attachments.map((a, ix) => `<li>${esc(a)} <button type="button" class="linkish small" data-unattach="${ix}">Remove</button></li>`).join("")}</ul>` : `<span class="fhelp">Optional.</span>`}
  </div>`;

/** AR-x AR10 refund, payment or journal (AR-x module, #14). */
function ar10FormPage() {
  const p = P(), d = p.draft, e = p.errors || {};
  const f = (k, o = {}) => fieldHtml("requests", reqField(k), d, { prefix: "pf", errors: e, vals: d, ...o });
  return `<div class="pt-inner pt-body">
    <nav class="crumbs" aria-label="Breadcrumb"><button type="button" class="linkish" data-pnav="home">Home</button> › <button type="button" class="linkish" data-pnav="forms">AR forms</button> › <span>AR-x</span></nav>
    <div class="pt-item">
      <form class="pt-form pt-card" id="arForm" novalidate${sn("PT-70")}>
        <div><span class="ft-code">AR-x</span><h1>Refund (payment / journal)</h1></div>
        <p class="pt-lead">Refund by payment to a beneficiary / vendor, or by journal (forfeiture to state, reclassification). List the payees and amounts, and upload the AR10 Excel template: each Excel row becomes a task for Accounts Receivable.</p>
        <div id="pfAlert">${formAlert(Object.keys(e).length)}</div>
        ${generalInfo(d, e, f)}
        <fieldset class="psec"><legend>2. Payee and amount</legend>
          ${colRows(d, e, "ar10Payees", { min: 1, max: 99, total: ["total", "Total Amount", true], id: "PT-71", label: "" })}
        </fieldset>
        <fieldset class="psec"${sn("PT-72")}><legend>3. Expedited</legend>
          <div class="fgrid">${f("ar10Expedited", { help: null })}</div>
          ${d.ar10Expedited === "yes" ? `<div class="fgrid">${f("urgentReason", { mandatory: true, help: "To explain why this request is urgent" })}</div>` : ""}
        </fieldset>
        <fieldset class="psec"><legend>4. Remarks</legend>
          <div class="fgrid">${f("colRemarks", { help: null })}</div>
        </fieldset>
        <fieldset class="psec"><legend>5. Acknowledgement</legend>
          <div class="fgrid">${f("ar10Ack", { help: null })}</div>
        </fieldset>
        <fieldset class="psec"><legend>6. Supporting documents</legend>
          ${xlUpload(d, "AR10 tasks")}
          ${otherDocs(d)}
        </fieldset>
      </form>
      <aside class="pt-side" id="pfSide">${formSide(d)}</aside>
    </div>
  </div>`;
}

/** Supporting-document guidance (#9 §9): AR-v per category; AR-iii and AR-iv have none yet. */
const COL_DOCS = { cash_bail: ["G56", "Bailor identity document", "Bail Bond Form", "Bank-in slip or receipt"], seized: ["G56", "Case Property List", "Bank-in slip or receipt"], restitution: ["G56", "Case Property List", "Bank-in slip or receipt"] };
/** Collections section 3. Collection Details: the selected type's fields (#9 §7–9, AR-iii decisions 12–17). */
function colDetails(d, e, f) {
  const show = k => fieldVisible("requests", reqField(k), d);
  // AR-iii decision 19: AR-iv without Requesting Department Cost Centre; AR-v Cash Bail one bailor / accused set,
  // Seized Monies and Restitution case lines, then Forfeit to State / Court Order / Refund Required as Yes / No (decision 24; Yes: raise an AR10)
  const keys = { "AR-iii": ["colDate"], "AR-iv": ["colDate", "colRef"],
    "AR-v": ["colCategory", "ar5Date", "ar5Receipt", "bailAmount", "gstOption", "gstRate", "bailAccountCode", "bailCostCentre", "bailorName", "ibCase", "caseStatus", "ar5RefundTo", "accusedName"] }[d.colType] || [];
  const after = d.colType === "AR-v" ? ["ar5Forfeit", "ar5CourtOrder", "ar5RefundS", "ar5Invest", "ar5Refund"] : [];   // AR-iii decision 22 (#12): Forfeit to State, Court Order, Refund Required   // AR-iii decision 20: client order Refund, Forfeit to State, Court Order
  const lines = d.colType === "AR-v" && ["seized", "restitution"].includes(d.colCategory);
  const must = { gstOption: true, gstRate: true, colDate: d.colType === "AR-iii", colCategory: true, ar5Forfeit: true, ar5CourtOrder: true, ar5RefundS: true, ar5Refund: true, ar5Invest: true };   // decision 25: invested too   // AR-iii decision 24: Yes / No, mandatory, no default
  return `<fieldset class="psec"${sn("PT-51")}><legend>3. Collection Details</legend>
    <div class="fgrid">${keys.filter(show).filter(k => !["gstOption", "gstRate"].includes(k) || d.colCategory === "cash_bail").map(k => f(k, { mandatory: !!must[k], help: null, ...(k === "colCategory" ? { placeholder: "-- Choose the category --" } : {}), ...(k === "caseStatus" ? { placeholder: "-- Choose the case status --" } : {}) })).join("")}</div>
    ${d.colType === "AR-v" && d.colCategory === "cash_bail" ? gstSum(d, d.bailAmount) : ""}
    ${d.colType === "AR-iii" ? colRows(d, e, "colTx", { max: 99, total: ["total", "Total Amount", true], id: "PT-52" }) : ""}
    ${d.colType === "AR-iv" ? colRows(d, e, "colAlloc", { max: 10, total: ["total", "Allocation total", true], id: "PT-53" }) : ""}
    ${lines ? colRows(d, e, "ar5Lines", { min: 0, max: 99, total: ["total", "Total Amount", true], id: "PT-59" }) : ""}
    ${after.filter(show).length ? `<div class="fgrid">${after.filter(show).map(k => f(k, { mandatory: !!must[k], help: null, ...(must[k] ? { placeholder: "-- None --" } : {}) })).join("")}</div>` : ""}
    ${(show("ar5Refund") && d.ar5Refund === "yes") || (show("ar5RefundS") && d.ar5RefundS === "yes") ? `<p class="callout small"${sn("PT-60")}>Please raise a <a href="#/portal/form/AR-x">AR10</a></p>` : ""}
  </fieldset>`;
}
/** Multi-row variable set for Collections (AR3 collections, AR4 allocations). Rows live in the draft under the table key. */
const rowCols = k => TABLES[k].fields.filter(x => !["requestId", "seq"].includes(x.key) && x.inRow !== false);
export function colRows(d, e, k, o) {
  const t = TABLES[k], cols = rowCols(k), rows = d[k] || [];
  const cell = (r, i, fl) => { const nm = `crow:${k}:${i}:${fl.key}`, err = e[nm], v = r[fl.key], aria = `aria-label="${esc(fl.label)}, row ${i + 1}"${err ? ` aria-invalid="true"` : ""}`;
    const opts = fl.type === "Choice" ? (fl.choiceDependsOn ? fl.choices.filter(c => c[2] === d[fl.choiceDependsOn]) : fl.choices) : fl.ref === "costCentres" ? S.costCentres.filter(c => c.active && c.department === d.department).map(c => [c.id, `${c.code} · ${c.name}`]) : fl.ref === "accountCodes" ? S.accountCodes.filter(a => a.active).map(a => [a.id, `${a.code} · ${a.name}`]) : null;
    if (opts && fl.ref === "accountCodes" && t.fields.some(x => x.key === "accountCodeOther")) opts.push(["other", "Others"]);   // AR-iii decision 20 (#11 E11.6): AR4 only
    const other = fl.ref === "accountCodes" && v === "other" ? (() => { const of = t.fields.find(x => x.key === "accountCodeOther"), on = `crow:${k}:${i}:accountCodeOther`, oe = e[on];
      return `<input type="text" id="cr-${k}-${i}-accountCodeOther" name="${on}" value="${esc(r.accountCodeOther || "")}" placeholder="${esc(of.label)}" aria-label="${esc(of.label)}, row ${i + 1}"${oe ? ` aria-invalid="true"` : ""}${sn(`${CODE[k]}.${of.name}`)}>${oe ? `<span class="ferr">${esc(oe)}</span>` : ""}`; })() : "";
    if (fl.readonly) return `<td class="num mono" data-label="${esc(fl.label)}" id="cr-${k}-${i}-${fl.key}"${sn(`${CODE[k]}.${fl.name}`)}>${fmt(rowCalc(r)[fl.key])}</td>`;   // D40: calculated
    if (fl.key === "gstRate" && !r.gstRate) return `<td data-label="${esc(fl.label)}"><span class="muted">—</span></td>`;
    const ctl = opts ? `<select id="cr-${k}-${i}-${fl.key}" name="${nm}" ${aria}>${fl.default ? "" : `<option value="">-- Choose --</option>`}${opts.map(([x, l]) => `<option value="${esc(x)}"${x === (v || fl.default) ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`
      : fl.type === "Currency" ? `<input type="number" step="0.01" min="0" inputmode="decimal" id="cr-${k}-${i}-${fl.key}" name="${nm}" value="${v ? (v / 100).toFixed(2) : ""}" ${aria}>`
      : fl.type === "Integer" ? `<input type="number" step="1" min="1" id="cr-${k}-${i}-${fl.key}" name="${nm}" value="${v || ""}" ${aria}>`
      : `<input type="text" id="cr-${k}-${i}-${fl.key}" name="${nm}" value="${esc(v || "")}" ${aria}>`;
    return `<td data-label="${esc(fl.label)}"${sn(`${CODE[k]}.${fl.name}`)}>${ctl}${other}${err ? `<span class="ferr">${esc(err)}</span>` : ""}</td>`; };
  // AR-ii: o.label ("" hides the set label), o.help (help text above the table), o.colHelp (per-column help), o.add (button label), o.total false (no footer)
  const label = o.label ?? t.plural;
  return `<div class="ffield wide${e[k] ? " has-err" : ""}"${sn(o.id)}>${label ? `<span class="flabel">${o.min === 0 ? "" : `<i class="req" aria-hidden="true">*</i>`}${esc(label)}</span>` : ""}
    ${o.help ? `<span class="fhelp">${esc(o.help)}</span>` : ""}
    <div class="tablewrap"><table class="list mrvs"><thead><tr><th>Row</th>${cols.map(c => `<th${c.type === "Currency" || c.type === "Integer" ? ` class="num"` : ""}>${c.mandatory ? `<i class="req" aria-hidden="true">*</i>` : ""}${esc(c.label)}${o.colHelp?.[c.key] ? `<span class="desc">${esc(o.colHelp[c.key])}</span>` : ""}</th>`).join("")}<th><span class="sr">Remove</span></th></tr></thead>
    <tbody>${rows.map((r, i) => `<tr><td class="mono" data-label="Row">${i + 1}</td>${cols.map(c => cell(r, i, c)).join("")}<td><button type="button" class="linkish small" data-crdel="${k}:${i}">Remove</button></td></tr>`).join("")}</tbody>
    ${o.total === false ? "" : colTotal(d, k, o.total)}</table></div>
    ${e[k] ? `<span class="ferr">${esc(e[k])}</span>` : ""}
    <div class="row start">${rows.length < o.max ? `<button type="button" class="btn small" data-cradd="${k}"${sn({ colTx: "UA-PT-addcol", colAlloc: "UA-PT-addalloc", ar5Lines: "UA-PT-addcase", refundReasons: "UA-PT-addrefund", ar10Payees: "UA-PT-addpayee" }[k])}>${o.add ? esc(o.add) : "+ Add row"}</button>` : ""}<span class="fhelp">${o.min ?? 1} to ${o.max} rows.</span></div></div>`;
}
export function colTotal(d, k, [key, label, money] = k === "colAlloc" ? ["total", "Allocation total", true] : ["total", "Total Amount", true]) {
  const cols = rowCols(k), at = cols.findIndex(c => c.key === key);
  const n = (d[k] || []).reduce((s, r) => s + (key === "total" ? rowCalc(r).total : +r[key] || 0), 0);   // D40: with GST
  return `<tfoot id="pfTot-${k}"${sn({ colTx: "PT-56", colAlloc: "PT-57", ar5Lines: "PT-61", ar10Payees: "PT-71" }[k])}><tr><th scope="row" colspan="${at + 1}">${esc(label)}</th><td class="num mono"><b>${money ? fmt(n) : n}</b></td><td colspan="${cols.length - at}"></td></tr></tfoot>`;
}

/** AR-ix Type help text, owner's wording exactly (AR-ix decision 14). */
const GIRO_TYPE_HELP = "remove-ask payee to contact their bank to terminate, new-please inform payee to make payment until giro is up, officer will contact applicant to complete giro application form and to mail the bank endorsed completed form back";
/** AR-ix GIRO authorisation (AR-ix module). Select Customer, then Select Contract (prefills the applicant), then the GIRO details. */
function giroFormPage() {
  const p = P(), d = p.draft, e = p.errors || {};
  const f = (k, o = {}) => fieldHtml("requests", reqField(k), d, { prefix: "pf", errors: e, vals: d, ...o });
  const nErr = Object.keys(e).length, haveCust = d.customerId;
  const ctrs = giroContracts(d);   // AR-ix decision 22 (E8.5): the form's department, or contracts the requester owns
  // AR-ix decision 12: existing, new or no contract (the AR-i contract options, D15)
  const sub = { existing: `${ctrs.length} on file`, new: "AR links it later", none: "No-contract shell" };
  const opts = CONTRACT_OPTIONS.filter(([key]) => key !== "existing" || ctrs.length);
  const k = giroTarget(d), cur = activeGiroCase(k);
  const show = key => fieldVisible("requests", reqField(key), d);
  return `<div class="pt-inner pt-body">
    <nav class="crumbs" aria-label="Breadcrumb"><button type="button" class="linkish" data-pnav="home">Home</button> › <button type="button" class="linkish" data-pnav="forms">AR forms</button> › <span>AR-ix</span></nav>
    <div class="pt-item">
      <form class="pt-form pt-card" id="arForm" novalidate${sn("PT-31")}>
        <div><span class="ft-code">AR-ix</span><h1>GIRO authorisation</h1></div>
        <p class="pt-lead">Add or remove GIRO (direct debit) on a contract for rental, carpark or other charges. Choose the contract first; the customer details come from it.</p>
        <div id="pfAlert">${formAlert(nErr)}</div>

        ${generalInfo(d, e, f)}

        <fieldset class="psec"${sn("PT-44")}><legend>2. Select Customer</legend>
          ${customerStep(d, e, f)}
        </fieldset>

        <fieldset class="psec"${sn("PT-32")}><legend>3. Select Contract</legend>
          ${haveCust ? `<div class="ffield wide${e.contractOption ? " has-err" : ""}"${sn("REQ.contract_option")}><span class="flabel"><i class="req" aria-hidden="true">*</i>Which contract is the GIRO for?</span>
            <div class="optcards" role="group" aria-label="Contract">${opts.map(([key, l]) => `<button type="button" class="optcard" data-ctropt="${key}" aria-pressed="${d.contractOption === key}">${esc(l)}<span>${esc(sub[key])}</span></button>`).join("")}</div>
            ${e.contractOption ? `<span class="ferr">${esc(e.contractOption)}</span>` : ""}</div>
          ${d.contractOption === "existing" ? `<div class="fgrid"><label class="ffield wide${e.contractId ? " has-err" : ""}" for="pf-contractId"${sn("REQ.contract")}><span class="flabel"><i class="req" aria-hidden="true">*</i>Contract</span>
            <select id="pf-contractId" name="contractId"${e.contractId ? ` aria-invalid="true"` : ""}><option value="">-- Choose the contract --</option>${ctrs.map(c => `<option value="${c.id}"${c.id === d.contractId ? " selected" : ""}>${esc(c.number)} · ${esc(c.title)}</option>`).join("")}</select>
            ${e.contractId ? `<span class="ferr">${esc(e.contractId)}</span>` : ""}</label></div>` : ""}
          ${d.contractOption === "new" ? `<p class="pt-hint">AR links the GIRO to the contract once the contract is set up (AR processes its AR-i first).</p>` : ""}
          ${d.contractOption === "none" ? `<div class="pt-info"${sn("PT-45")}><b>No contract required</b><p class="small">${k ? `The GIRO goes on the customer's no-contract shell <b class="mono">${esc(k.number)}</b> (${esc(k.department)}).` : `AR links the GIRO to the customer's no-contract shell for ${esc(d.department || "your department")} once it is set up.`}</p></div>` : ""}
          ${k ? `<div class="pt-info"${sn("PT-34")}><b>GIRO on ${esc(k.number)}: ${cur ? "Active" : "Not active"}</b><p class="small">${cur ? `From ${esc(cur.number)} · ${esc(giroLabel(cur))}${cur.carplate ? ` ${esc(cur.carplate)}` : cur.giroLocation ? ` · ${esc(cur.giroLocation)}` : ""}${cur.giroAmount ? ` · ${esc(cur.giroAmount)}` : ""}. A contract can have only one active GIRO, so this form can only remove it.` : "You can add GIRO to this contract."}</p></div>` : ""}
          ` : `<p class="pt-hint">Select a customer above to see the contract options.</p>`}
        </fieldset>

        <fieldset class="psec"${sn("PT-33")}><legend>4. GIRO details</legend>
          ${(() => { const types = giroTypesFor(d), err = e.giroType;
            return `<div class="fgrid"><label class="ffield wide${err ? " has-err" : ""}" for="pf-giroType"${sn("REQ.giro_type")}><span class="flabel"><i class="req" aria-hidden="true">*</i>${esc(reqField("giroType").label)}</span>
              <select id="pf-giroType" name="giroType"${types.length ? "" : " disabled"}${err ? ` aria-invalid="true"` : ""}>${types.length ? "" : `<option value="">-- Choose the contract first --</option>`}${GIRO_TYPES.filter(([t]) => types.includes(t)).map(([t, l]) => `<option value="${t}"${t === d.giroType ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>
              <span class="fhelp">${esc(GIRO_TYPE_HELP)}</span>${err ? `<span class="ferr">${esc(err)}</span>` : ""}</label></div>`; })()}
          ${d.giroType === "remove" ? `<div class="fgrid">${f("giroReference", { help: null })}${f("giroEnd", { mandatory: true, help: null })}</div>` : ""}
          ${d.giroType === "add" ? `<div class="fgrid">${f("giroPurpose", { mandatory: true, help: null, placeholder: "-- Choose the purpose --", choices: GIRO_PURPOSES.filter(([x]) => giroPurposesFor(d).includes(x)) })}${show("giroReference") ? f("giroReference", { help: null }) : ""}${show("giroPurposeOther") ? f("giroPurposeOther", { mandatory: true, help: null }) : ""}${f("giroStart", { mandatory: true, help: null })}</div>
          <h3 class="small">Customer</h3>${d.applicantPrefilled ? `<p class="pt-hint">Prefilled from the bill-to on ${esc(k?.number || "the contract")}. Change it if the GIRO applicant is different.</p>` : ""}
          <div class="fgrid">${f("applicantName", { mandatory: true, help: null })}${f("applicantEmail", { mandatory: true, help: null })}${f("applicantMobile", { help: null })}${f("giroRemarks", { help: null })}</div>
          ${d.giroPurpose === "rental" ? `<h3 class="small">Rental</h3><div class="fgrid">${f("giroLocation", { mandatory: true, help: null })}${f("giroAmount", { help: null })}</div>` : ""}
          ${d.giroPurpose === "carpark" ? `<h3 class="small">Carpark</h3><div class="fgrid">${f("carplate", { mandatory: true, help: "One vehicle per form" })}${f("giroLocation", { mandatory: true, help: null })}${f("giroAmount", { help: null })}</div>` : ""}` : ""}
        </fieldset>

        <fieldset class="psec"${sn("PT-46")}><legend>5. Attachments</legend>
          <div class="ffield wide"${sn("PT-08")}><span class="flabel">Supporting documents</span>
            <div><label class="btn small" for="pfAttach">${icon("clip", 15)} Add attachment</label><input type="file" id="pfAttach" multiple hidden></div>
            ${d.attachments?.length ? `<ul class="attlist">${d.attachments.map((a, ix) => `<li>${esc(a)} <button type="button" class="linkish small" data-unattach="${ix}">Remove</button></li>`).join("")}</ul>` : `<span class="fhelp">${d.giroType === "remove" ? "Optional." : "For example the signed GIRO form or the tenancy agreement."}</span>`}
          </div>
        </fieldset>

      </form>
      <aside class="pt-side" id="pfSide">${formSide(d)}</aside>
    </div>
  </div>`;
}

const ctrSummary = d => d.contractOption === "existing" ? (d.contractId ? `Contract ${ctrById(d.contractId)?.number}` : "Existing contract (choose one)")
  : d.contractOption === "new" ? `New contract ${d.newCtrNumber || ""}`.trim() : d.contractOption === "none" ? "No contract required" : d.contractId ? ctrLabel(ctrById(d.contractId)) : "Contract not chosen yet";
export const formAlert = n => n ? `<div class="pt-alert err" role="alert">Please fix ${n} field${n === 1 ? "" : "s"} below.</div>` : "";

export function formSide(d) {
  if (d.form === "AR-ii" || d.form === "AR-x") {
    const ar2 = d.form === "AR-ii", set = ar2 ? "Reason for Refund" : "Payee and amount";
    const labels = [...new Set(Object.keys(validateARi(d)).map(k => k.startsWith("crow:") || k === "refundReasons" || k === "ar10Payees" ? set : reqField(k)?.label).filter(Boolean))], n = d.xlRows?.length || 0;
    return `<div class="pt-card sticky"><div class="side-info">
      <span class="ft-code">${esc(d.form)}</span><h2>Submit request</h2>
      <p class="small muted">Goes to the Accounts Receivable team as a case. You and the people on the CC list can follow it on My requests.</p>
      <p class="small"><b>${n ? `Excel: ${n} row${n === 1 ? "" : "s"}, ${n} ${ar2 ? "AR2" : "AR10"} task${n === 1 ? "" : "s"}` : "No Excel template uploaded yet"}</b></p>
      ${labels.length ? `<p class="small"><b>Still needed</b><br>${labels.map(esc).join(", ")}</p>` : `<p class="small ok-t">All required information provided.</p>`}
      </div><button type="submit" form="arForm" class="btn primary block"${sn("PT-09")}>Submit</button>
    </div>`;
  }
  if (d.form === "AR-xiii" || d.form === "AR-xiv") {
    const labels = [...new Set(Object.keys(validateARi(d)).map(k => reqField(k)?.label).filter(Boolean))];
    return `<div class="pt-card sticky"><div class="side-info">
      <span class="ft-code">${esc(d.form)}</span><h2>Submit request</h2>
      <p class="small muted">Goes to the Accounts Receivable team as a case. You and the people on the CC list can follow it on My requests.</p>
      ${d.impAccount ? `<p class="small"><b>${esc(reqField("impAccount").choices.find(c => c[0] === d.impAccount)?.[1] || d.impAccount)}</b>${d.ar10Expedited === "yes" ? `<br><span class="chip c-warn">Expedited</span>` : ""}</p>` : ""}
      ${labels.length ? `<p class="small"><b>Still needed</b><br>${labels.map(esc).join(", ")}</p>` : `<p class="small ok-t">All required information provided.</p>`}
      </div><button type="submit" form="arForm" class="btn primary block"${sn("PT-09")}>Submit</button>
    </div>`;
  }
  if (d.form === "COL") {
    const labels = [...new Set(Object.keys(validateARi(d)).map(k => { const t = k.startsWith("crow:") ? k.split(":")[1] : k; return TABLES[t]?.plural || reqField(k)?.label; }).filter(Boolean))];
    return `<div class="pt-card sticky"><div class="side-info">
      <span class="ft-code">Collections</span><h2>Submit request</h2>
      <p class="small muted">Goes to the Accounts Receivable team as a case. You and the people on the CC list can follow it on My requests.</p>
      <p class="small"><b>${esc(d.colType ? `Collection type ${d.colType}` : "Choose the collection type")}</b></p>
      ${labels.length ? `<p class="small"><b>Still needed</b><br>${labels.map(esc).join(", ")}</p>` : `<p class="small ok-t">All required information provided.</p>`}
      </div><button type="submit" form="arForm" class="btn primary block"${sn("PT-09")}>Submit</button>
    </div>`;
  }
  if (d.form === "AR-ix") {
    const labels = [...new Set(Object.keys(validateARi(d)).map(k => reqField(k)?.label).filter(Boolean))];
    return `<div class="pt-card sticky"><div class="side-info">
      <span class="ft-code">AR-ix</span><h2>Submit request</h2>
      <p class="small muted">Goes to the Accounts Receivable team as a case. You and the people on the CC list can follow it on My requests.</p>
      <p class="small"><b>${esc(d.newCustomer ? `${d.newCustName || "Customer"} (not at AR yet)` : d.customerId ? custName(d.customerId) : "No customer yet")}</b><br>${esc(d.contractOption === "existing" ? (d.contractId ? `Contract ${ctrById(d.contractId)?.number}` : "Choose the contract") : d.contractOption === "new" ? `New contract${d.giroReference ? ` ${d.giroReference}` : ""} · AR links it` : d.contractOption === "none" ? `No contract required${giroTarget(d) ? ` · ${giroTarget(d).number}` : " · AR links the shell"}` : "Contract not chosen yet")}<br>${esc(d.giroPurpose ? giroLabel(d) : "GIRO details to fill in")}${d.giroAmount ? ` · ${esc(d.giroAmount)}` : ""}</p>
      ${labels.length ? `<p class="small"><b>Still needed</b><br>${labels.map(esc).join(", ")}</p>` : `<p class="small ok-t">All required information provided.</p>`}
      </div><button type="submit" form="arForm" class="btn primary block"${sn("PT-09")}>Submit</button>
    </div>`;
  }
  const keys = Object.keys(validateARi(d));
  const labels = [...new Set(keys.map(k => k.startsWith("item:") || k === "items" ? "Billing line items" : reqField(k)?.label).filter(Boolean))];
  const l = draftLine(d), val = lineValue(l, draftPro(d));
  return `<div class="pt-card sticky"><div class="side-info">
    <span class="ft-code">AR-i</span>
    <h2>Submit request</h2>
    <p class="small muted">Goes to the Accounts Receivable team as a case. You'll get updates on My requests.</p>
    <p class="small"><b>${esc(d.newCustomer ? `${d.newCustName || "New customer"} (new)` : d.customerId ? custName(d.customerId) : "No customer yet")}</b><br>${esc(ctrSummary(d))}<br>${esc(l.lineType === "recurring" ? "Recurring, monthly" : "One invoice")} · SGD ${fmt(val)}</p>
    ${labels.length ? `<p class="small"><b>Still needed</b><br>${labels.map(esc).join(", ")}</p>` : `<p class="small ok-t">All required information provided.</p>`}
    </div><button type="submit" form="arForm" class="btn primary block"${sn("PT-09")}>Submit</button>
  </div>`;
}

function confirmPage() {
  const r = reqById(P().id); if (!r) return homePage();
  if (r.form === "AR-ii" || r.form === "AR-x") return `<div class="pt-inner pt-body"><section class="pt-card pt-done" role="status">
    <h1>Request submitted</h1>
    <p>Your ${esc(r.form)} refund request <b class="mono">${esc(r.number)}</b> (${esc(linesLabel(r))}) has been sent to Accounts Receivable.</p>
    ${ccEmails(r.ccList).length ? `<p class="small">CC: ${esc(ccEmails(r.ccList).join(", "))} can view this case.</p>` : ""}
    <div class="row"><button type="button" class="btn primary" data-ticket="${r.id}">View request</button><button type="button" class="btn" data-pnav="forms">Back to AR forms</button></div>
  </section></div>`;
  if (r.form === "AR-xiii" || r.form === "AR-xiv") return `<div class="pt-inner pt-body"><section class="pt-card pt-done" role="status">
    <h1>Request submitted</h1>
    <p>Your ${esc(IMPREST_NAMES[r.form].toLowerCase())} request <b class="mono">${esc(r.number)}</b> (${esc(linesLabel(r))}) has been sent to Accounts Receivable.</p>
    ${ccEmails(r.ccList).length ? `<p class="small">CC: ${esc(ccEmails(r.ccList).join(", "))} can view this case.</p>` : ""}
    <div class="row"><button type="button" class="btn primary" data-ticket="${r.id}">View request</button><button type="button" class="btn" data-pnav="forms">Back to AR forms</button></div>
  </section></div>`;
  if (r.form === "COL") return `<div class="pt-inner pt-body"><section class="pt-card pt-done" role="status">
    <h1>Request submitted</h1>
    <p>Your Collections request <b class="mono">${esc(r.number)}</b> (${esc(r.colType)}) has been sent to Accounts Receivable.</p>
    ${ccEmails(r.ccList).length ? `<p class="small">CC: ${esc(ccEmails(r.ccList).join(", "))} can view this case.</p>` : ""}
    <div class="row"><button type="button" class="btn primary" data-ticket="${r.id}">View request</button><button type="button" class="btn" data-pnav="forms">Back to AR forms</button></div>
  </section></div>`;
  if (r.form === "AR-ix") return `<div class="pt-inner pt-body"><section class="pt-card pt-done" role="status">
    <h1>Request submitted</h1>
    <p>Your AR-ix request <b class="mono">${esc(r.number)}</b> (${esc(giroLabel(r))}) for ${esc(reqCustName(r))} has been sent to Accounts Receivable.</p>
    ${r.contractId ? "" : r.contractOption === "none" ? `<p class="small">The customer's ${esc(r.department || "")} no-contract shell isn't on file yet. AR links this GIRO request to it once it is set up.</p>` : `<p class="small">Contract <b>${esc(r.newCtrRef)}</b> isn't on file yet. AR sets it up from its AR-i, then links this GIRO request to it.</p>`}
    ${ccEmails(r.ccList).length ? `<p class="small">CC: ${esc(ccEmails(r.ccList).join(", "))} can view this case.</p>` : ""}
    <div class="row"><button type="button" class="btn primary" data-ticket="${r.id}">View request</button><button type="button" class="btn" data-pnav="forms">Back to AR forms</button></div>
  </section></div>`;
  return `<div class="pt-inner pt-body"><section class="pt-card pt-done" role="status">
    <h1>Request submitted</h1>
    <p>Your ${esc(r.form)} request <b class="mono">${esc(r.number)}</b> (${esc(linesLabel(r))}, request value <b>SGD ${fmt(r.amount)}</b>) for ${esc(reqCustName(r))} has been sent to Accounts Receivable.</p>
    ${caseRecurring(r) ? `<p class="small">Recurring contract: AR sets up a billing schedule and raises each monthly invoice. You don't need to submit this form again.</p>` : ""}
    <p class="muted small">Automation after submission (assignment, notifications, approvals) is still to be defined and will be added here.</p>
    <div class="row"><button type="button" class="btn primary" data-ticket="${r.id}">View request</button><button type="button" class="btn" data-pnav="forms">Back to AR forms</button></div>
  </section></div>`;
}

function requestsPage() {
  const rows = myReqs();
  return `<div class="pt-inner pt-body">
    <nav class="crumbs" aria-label="Breadcrumb"><button type="button" class="linkish" data-pnav="home">Home</button> › <span>My requests</span></nav>
    <section class="pt-card"${sn("PT-10")}>
      <header><h1 class="h2">My requests</h1><button type="button" class="btn primary small" data-pnav="forms">AR forms</button></header>
      ${rows.length ? `<div class="tablewrap"><table class="list"><thead><tr><th>Number</th><th>Form</th><th>Request</th><th>Customer</th><th class="num">Amount</th><th>State</th><th>Updated</th></tr></thead><tbody>
        ${rows.map(r => `<tr data-ticket="${r.id}" tabindex="0"><td><button type="button" class="linkish mono" data-ticket="${r.id}">${esc(r.number)}</button>${r.requestedBy !== me().id && r.requestedFor !== me().id ? ` <span class="chip c-neutral" title="You are on the CC list">CC</span>` : ""}</td><td>${esc(r.form || "AR-i")}<span class="desc">${esc(linesLabel(r))}</span></td><td class="wrap">${esc(r.title)}</td><td>${esc(reqCustName(r))}</td><td class="num">${r.form === "AR-ix" ? esc(r.giroAmount || "—") : fmt(r.amount)}</td><td>${reqChip(r)}</td><td>${esc(r.updated || r.opened)}</td></tr>`).join("")}
      </tbody></table></div>` : `<p class="empty">No requests yet. Use AR-i to ask Accounts Receivable to bill a customer.</p>`}
    </section>
  </div>`;
}

/** AR-ii ticket page (PT-68) and AR-x (PT-73): the tasks made from the Excel, with their state. */
function taskTicketRows(k, id, title, ts, main, sub) {
  const lab = v => TABLES[k].fields.find(x => x.key === "state").choices.find(c => c[0] === v)?.[1] || v || "—";
  return `<div class="tklines"${sn(id)}><h2 class="small">${esc(title)}</h2>${ts.length ? `<ul>${ts.map(x => `<li><div><b>${esc(main(x))}</b><span class="desc">${esc(x.number)} · ${esc(sub(x))}</span></div>
    <div class="tkst"><span class="chip ${x.state === "closed_complete" ? "c-ok" : x.state === "closed_incomplete" ? "c-bad" : "c-neutral"}">${esc(lab(x.state))}</span></div></li>`).join("")}</ul>` : `<p class="small muted">No Excel rows were processed, so there are no tasks.</p>`}</div>`;
}
const tasksOf = (k, r) => S[k].filter(x => x.requestId === r.id).sort((a, b) => a.seq - b.seq);
const refundTicketRows = r => taskTicketRows("refundTasks", "PT-68", "AR2 tasks", tasksOf("refundTasks", r), x => x.payee || x.collectionRef || "—", x => `SGD ${fmt(x.total ?? x.amount)}${x.reason ? ` · ${x.reason}` : ""}`);
const ar10TicketRows = r => taskTicketRows("ar10Tasks", "PT-73", "AR10 tasks", tasksOf("ar10Tasks", r), x => x.payee || "Journal", x => `SGD ${fmt(x.amount)}`);

function ticketPage() {
  const r = reqById(P().id); if (!r || !canViewReq(r)) return requestsPage();
  const lines = reqLines(r);
  const feed = r.activity.filter(e => e.kind !== "work_note").slice().reverse();
  const open = REQ_OPEN.includes(r.state);
  const giro = r.form === "AR-ix", cur = giro && r.contractId ? activeGiroCase(ctrById(r.contractId)) : null;
  const kv = (k, v) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`;
  return `<div class="pt-inner pt-body">
    <nav class="crumbs" aria-label="Breadcrumb"><button type="button" class="linkish" data-pnav="home">Home</button> › <button type="button" class="linkish" data-pnav="requests">My requests</button> › <span>${esc(r.number)}</span></nav>
    <div class="pt-ticket">
      <section class="pt-card"${sn("PT-11")}>
        <header class="tk-head"><div><span class="mono muted">${esc(r.number)}</span><h1 class="h2">${esc(r.title)}</h1></div>${reqChip(r)}</header>
        ${r.state === "awaiting_requestor_info" ? `<div class="pt-alert" role="status"><b>Accounts Receivable needs more information.</b> Reply below. Your reply sends the request back to AR.</div>` : ""}
        ${giro ? `<div class="tklines"${sn("PT-35")}><h2 class="small">GIRO</h2><ul><li><div><b>${esc(giroLabel(r))}</b><span class="desc">${esc([r.carplate, r.giroLocation, r.giroAmount, r.giroStart ? `from ${r.giroStart}` : "", r.giroEnd ? `until ${r.giroEnd}` : ""].filter(Boolean).join(" · "))}</span></div>
          <div class="tkst">${r.state === "closed_complete" ? (cur?.id === r.id ? `<span class="chip c-ok">GIRO active</span><span class="desc">on ${esc(ctrNo(r.contractId))}</span>` : `<span class="chip c-ok">Closed complete</span>${r.contractId ? `<span class="desc">${esc(ctrNo(r.contractId))}</span>` : ""}`) : r.state === "rejected" ? `<span class="chip c-bad">Rejected</span>` : r.contractId ? `<span class="chip c-neutral">With AR</span>` : `<span class="chip c-warn">Contract to be linked</span><span class="desc">${esc(r.contractOption === "none" ? "No contract required" : r.newCtrRef || "")}</span>`}</div></li></ul></div>` : r.form === "COL" || r.form === "AR-xiii" || r.form === "AR-xiv" || WS_FORMS.includes(r.form) ? "" : r.form === "AR-ii" ? refundTicketRows(r) : r.form === "AR-x" ? ar10TicketRows(r) : `<div class="tklines"${sn("PT-27")}><h2 class="small">Billing</h2><ul>${(() => {   // CCI decision 23: the case's invoices and billing schedules (lines carry no status)
          const invs = S.invoices.filter(i => i.requestId === r.id && i.state !== "cancelled").sort((a, b) => String(a.date).localeCompare(String(b.date))), schs = S.schedules.filter(x => x.requestId === r.id);
          const rows = [...invs.map(inv => `<li><div><b>Invoice ${esc(inv.number)}</b><span class="desc">SGD ${fmt(inv.amount)}${inv.periodDate ? ` · period ${esc(inv.periodDate)}` : ""}</span></div>
            <div class="tkst">${inv.state === "issued" ? `<span class="chip c-ok">Invoiced</span><span class="desc">issued ${esc(inv.date)} · due ${esc(inv.due)}</span>` : `<span class="chip c-accent">Being invoiced</span>`}</div></li>`),
            ...schs.map(sch => `<li><div><b>Billing schedule ${esc(sch.number)}</b><span class="desc">${esc(freqLabel(sch.frequency).toLowerCase())} SGD ${fmt(gstOfCase(sch, sch.amount).total)} · ${esc(sch.firstDate)} to ${esc(sch.lastDate)}</span></div>
            <div class="tkst"><span class="chip c-ok">Scheduled</span><span class="desc">AR raises each invoice</span></div></li>`)];
          return rows.length ? rows.join("") : `<li><div><b>${esc(linesLabel(r))}</b><span class="desc">${lines.length} billing line${lines.length === 1 ? "" : "s"}</span></div><div class="tkst"><span class="chip c-neutral">With AR</span></div></li>`; })()}</ul></div>`}
        ${r.state === "closed_incomplete" || r.state === "cancelled" ? `<div class="pt-alert err" role="status"><b>This request is ${r.state === "cancelled" ? "cancelled" : "closed incomplete"}.</b> See the comments below. Submit a new AR form if needed.</div>` : ""}
        ${open ? `<div class="composer"><label class="flabel" for="ptReply">Add a comment</label><textarea id="ptReply" rows="3" placeholder="Message to Accounts Receivable"></textarea><div class="row"><span class="hint">Accounts Receivable sees your comment on the case.</span><button type="button" class="btn primary small" data-preply="${r.id}">Send</button></div></div>` : ""}
        <ol class="feed">${feed.map(e => { const u = S.users.find(x => x.id === e.by); const ar = u?.team === "ar";
          return `<li class="fe k-${e.kind}${ar ? " from-ar" : ""}"><span class="avatar sm" aria-hidden="true">${esc(ar ? "AR" : initials(u?.name))}</span><div><div class="fe-h"><b>${esc(e.kind === "system" ? "Update" : ar ? `${u.name}, Accounts Receivable` : u?.name || "")}</b><span class="muted">${esc(e.at.slice(0, 16).replace("T", " "))}</span></div><p>${esc(e.text)}</p></div></li>`; }).join("")}</ol>
      </section>
      <aside class="pt-card"${sn("PT-13")}>
        <h2>Details</h2>
        <dl class="kvlist">${kv("Form", esc(r.form || "AR-i"))}${kv("Requester", esc(r.requesterName || ""))}${ccEmails(r.ccList).length ? kv("CC", esc(ccEmails(r.ccList).join(", "))) : ""}${["COL", "AR-ii", "AR-x", "AR-xiii", "AR-xiv", ...WS_FORMS].includes(r.form) ? "" : kv("Customer", esc(reqCustName(r)))}${r.pocName || r.pocEmail ? kv("Customer POC", esc([r.pocName, r.pocEmail].filter(Boolean).join(" · "))) : ""}${kv("Department", esc([r.department || "—", reqField("deptSubBu").choices.find(c => c[0] === r.deptSubBu)?.[1]].filter(Boolean).join(" · ")))}${["COL", "AR-ii", "AR-x", "AR-xiii", "AR-xiv", ...WS_FORMS].includes(r.form) ? "" : kv("Contract", esc(r.contractId ? ctrLabel(ctrById(r.contractId)) : giro ? `${r.contractOption === "none" ? "No contract required" : r.newCtrRef || "—"} (to be linked)` : ctrSummary(r)))}
          ${giro ? `${kv("GIRO", esc(giroLabel(r)))}${["giroReference", "applicantName", "applicantEmail", "applicantMobile", "giroStart", "giroEnd", "giroAmount", "giroRemarks"].filter(x => r[x]).map(x => kv(reqField(x).label, esc(r[x]))).join("")}`
          : r.form === "AR-ii" ? kv("GST", esc(gstText(r))) + (r.urgentReason ? kv(reqField("urgentReason").label, esc(r.urgentReason)) : "")
          : r.form === "AR-x" ? kv("Expedited", r.ar10Expedited === "yes" ? "Yes" : "No") + (r.urgentReason ? kv(reqField("urgentReason").label, esc(r.urgentReason)) : "") + (r.colRemarks ? kv("Remarks", esc(r.colRemarks)) : "")
          : WS_FORMS.includes(r.form) ? ["reconAcctType", "reconAccount", "bankReconAccount", "reconPeriod", "reconDate", "reconDesc", ...TABLES.requests.fields.filter(f => f.wsUpload).map(f => f.key)].filter(x => r[x]).map(x => { const fl = reqField(x); return kv(fl.label, fl.ref === "reconAccounts" ? esc(S.reconAccounts.find(a => a.id === r[x])?.name || "—") : fl.type === "Month" ? esc(`${r[x].slice(5, 7)}/${r[x].slice(0, 4)}`) : esc(fl.choices?.find(c => c[0] === r[x])?.[1] || r[x])); }).join("")   // D35: no Internal review fields on the portal
          : r.form === "AR-xiii" || r.form === "AR-xiv" ? ["impAccount", "recoupFrom", "recoupTo", "reconMonth", "colRemarks", "impCashbook", "impBankRecon", "impBankStmt", "ar10Expedited", "urgentReason", "docSupervisor"].filter(x => r[x]).map(x => { const fl = reqField(x); return kv(fl.label, fl.type === "Month" ? esc(`${r[x].slice(5, 7)}/${r[x].slice(0, 4)}`) : esc(fl.choices?.find(c => c[0] === r[x])?.[1] || r[x])); }).join("")
          : r.form === "COL" ? kv(reqField("colType").label, esc(reqField("colType").choices.find(c => c[0] === r.colType)?.[1] || r.colType || "—")) + (r.colRemarks ? kv("Remarks", esc(r.colRemarks)) : "")
          : `${kv("Billing", esc(linesLabel(r)))}${r.attnName || r.attnEmail ? kv("Attention to", esc([r.attnName, r.attnEmail].filter(Boolean).join(" · "))) : ""}${r.perPeriod ? kv("Amount per period", `<span class="mono">SGD ${fmt(r.perPeriod)}</span> · ${esc(gstText(r))}<br><span class="small">Total SGD ${fmt(gstOfCase(r, r.perPeriod).total)}</span>`) : ""}${r.invoiceTiming ? kv("Preferred invoice date", `${esc(reqField("invoiceTiming").choices.find(c => c[0] === r.invoiceTiming)?.[1] || r.invoiceTiming)}${r.expediteReason ? `<br><span class="small">${esc(r.expediteReason)}</span>` : ""}`) : ""}${reqLines(r).length ? kv("Billing line items", reqLines(r).sort((a, b) => a.seq - b.seq).map(it => `Item ${esc(it.seq)}: SGD ${fmt(it.total)} (${esc(gstText(it))})`).join("<br>")) : ""}${r.giroOnContract ? kv("GIRO on contract", r.giroOnContract === "yes" ? "Yes" : "No") : ""}${finText(r) ? kv("Finance coding", esc(finText(r))) : ""}${kv("Request value", `<span class="mono">SGD ${fmt(r.amount)}</span>`)}`}
${r.poNumber ? kv("Customer PO", esc(r.poNumber)) : ""}${kv("Submitted", esc(r.opened))}</dl>
        ${r.details ? `<p class="small">${esc(r.details)}</p>` : ""}
        ${(() => { const docs = [["docContract", "Contract / PO"], ["docAcra", "ACRA"], ["docBillingForm", "Billing form"]].filter(([k]) => r[k]).map(([k, l]) => `${l}: ${r[k]}`).concat(r.attachments || []);
          return docs.length ? `<h3 class="small">Attachments</h3><ul class="attlist">${docs.map(a => `<li>${icon("clip", 14)} ${esc(a)}</li>`).join("")}</ul>` : ""; })()}
      </aside>
    </div>
  </div>`;
}
