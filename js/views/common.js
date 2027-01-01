// Shared view helpers: state chips, form fields from the schema, related lists, icons, build-note attributes.
import { ctrById, custById, invoiceUse, lineUse, vaseDue } from "../ledger.js";
import { caseRecurring, isARi, REQ_OPEN, REQ_STATE, displayOf, recById, userById } from "../records.js";
import { CODE, noteText } from "../notes.js";
import { whyText } from "../why.js";
import { directCoded, gstCodes } from "../gltags.js";
import { BANKS, COLLECTION_FORMS, TABLES } from "../schema.js";
import { S } from "../state.js";
import { DAY, esc, fmt, today } from "../util.js";

/** Show IDs attributes for a registered note ID (js/notes.js); the overlay shows "[ID] text" when Show IDs is on. */
export const sn = id => {
  const text = noteText(id);
  if (text === null) console.warn(`Unregistered build note ID: ${id}`);
  const lockedIx = S.ui.persona === "project" && S.ui.portal?.page === "form" && S.ui.portal?.formCode === "AR-ix";
  const why = S.ui.why && !lockedIx ? whyText(id, { notes: S.ui.notes }) : null;
  return ` data-snid="${esc(id)}" data-sn="${esc(text ?? "")}"${S.ui.notes ? ` title="${esc(`${id}: ${text ?? ""}`)}"` : ""}${why ? ` data-why="${esc(why)}" tabindex="0"` : ""}`;
};

const REQ_CHIP = { new: "c-accent", assigned: "c-accent", work_in_progress: "c-neutral", awaiting_requestor_info: "c-warn", closed_complete: "c-ok", closed_incomplete: "c-bad", cancelled: "c-neutral" };
export const reqChip = r => `<span class="chip ${REQ_CHIP[r.state] || "c-neutral"}">${esc(REQ_STATE[r.state] || r.state)}</span>`;

export function invMoney(i) {
  const use = invoiceUse();
  const applied = use.applied[i.id] || 0, reserved = use.reserved[i.id] || 0;
  const open = i.state === "cancelled" ? 0 : i.amount - applied;
  const late = i.state === "issued" && open > 0 && i.due && new Date(i.due) < today;
  const pay = i.state !== "issued" ? null : open <= 0 ? "Paid" : applied > 0 ? "Part paid" : "Unpaid";
  return { applied, reserved, open, late, pay };
}
export function invChip(i) {
  if (i.state === "draft") return `<span class="chip c-neutral">Draft</span>`;
  if (i.state === "cancelled") return `<span class="chip c-neutral strike">Cancelled</span>`;
  const m = invMoney(i);
  if (m.pay === "Paid") return `<span class="chip c-ok">Paid</span>`;
  if (m.late) return `<span class="chip c-bad">Overdue</span>`;
  if (m.pay === "Part paid") return `<span class="chip c-accent">Part paid</span>`;
  return `<span class="chip c-warn">Issued · unpaid</span>`;
}
/** applied = allocations; direct = coded without an allocation (D42); both count as matched. */
export function depositMoney(p) {
  const applied = S.allocations.filter(a => a.depositId === p.id && a.status === "accepted").reduce((s, a) => s + a.amount, 0);
  const direct = directCoded(p), matched = applied + direct, state = matched <= 0 ? "Unmatched" : matched >= p.amount ? "Matched" : "Part matched";
  return { applied, direct, matched, unapplied: p.amount - matched, state };
}
export const depositChip = p => { const s = depositMoney(p).state; return `<span class="chip ${s === "Matched" ? "c-ok" : s === "Part matched" ? "c-accent" : "c-warn"}">${s}</span>`; };

export function daysLabel(iso) {
  if (!iso) return "—";
  const d = Math.round((today - new Date(iso + "T00:00:00")) / DAY);
  return d > 0 ? `${d} day${d === 1 ? "" : "s"} overdue` : d === 0 ? "Due today" : `Due in ${-d} day${d === -1 ? "" : "s"}`;
}

/** Link that opens a record (workspace tab or portal page, decided by the click handler). */
export function refLink(table, id, label) {
  if (!id) return `<span class="muted">—</span>`;
  const rec = recById(table, id);
  return `<button type="button" class="linkish" data-open="${table}:${id}">${esc(label ?? displayOf(table, rec))}</button>`;
}

/** Reference choices without inactive master data (CCI decision 12); the record's current value is always kept. */
function refOptions(f, rec, formVals) {
  const cur = (formVals && f.key in formVals ? formVals[f.key] : rec?.[f.key]);
  return refOptionsAll(f, rec, formVals).filter(([id]) => id === cur || (Array.isArray(cur) && cur.includes(id)) || (S[f.ref] || []).find(x => x.id === id)?.active !== false);
}
function refOptionsAll(f, rec, formVals) {
  // BSU decision 21: New allocation offers only what can still be matched (reference qualifiers)
  if (f.qual && f.ref === "deposits") return S.deposits.filter(p => depositMoney(p).unapplied > 0).map(p => [p.id, `${p.number} · ${p.payer} · ${fmt(depositMoney(p).unapplied)} left`]);
  if (f.qual && f.ref === "invoices") return S.invoices.filter(i => i.state === "issued" && invMoney(i).open > 0).map(i => [i.id, `${i.number} · ${i.customer} · ${fmt(invMoney(i).open)} due`]);
  if (f.qual && f.ref === "requests") { const { applied } = invoiceUse();
    return S.requests.filter(r => COLLECTION_FORMS.includes(r.form) && REQ_OPEN.includes(r.state) && (r.amount || 0) - (applied[r.id] || 0) > 0).map(r => [r.id, `${r.number} · ${r.colType || r.form} · ${fmt(r.amount - (applied[r.id] || 0))} to match`]); }
  // BSU decision 39: the vases of the chosen invoice / Collections case that still have room
  if (f.qual && f.ref === "invLines") { const inv = formVals?.invoiceId ?? rec?.invoiceId, use = lineUse();
    return S.invLines.filter(l => l.invoiceId === inv && vaseDue(l, use) > 0).sort((a, b) => a.seq - b.seq).map(l => [l.id, `Line ${l.seq} · ${l.desc || ""} · ${fmt(vaseDue(l, use))} due`]); }
  if (f.qual && f.ref === "colItems") { const r = formVals?.requestId ?? rec?.requestId, use = lineUse();
    return S.colItems.filter(c => c.requestId === r && vaseDue(c, use) > 0).sort((a, b) => a.seq - b.seq).map(c => [c.id, `${c.number} · row ${c.seq} · ${fmt(vaseDue(c, use))} due`]); }
  if (f.ref === "bankAccounts") return S.bankAccounts.map(a => [a.id, `${BANKS[a.bank].name} · ${a.number} · ${a.name}`]);
  if (f.ref === "groups") return S.groups.map(g => [g.id, g.name]);
  if (f.ref === "reconAccounts") { const v = { ...rec, ...(formVals || {}) };   // D37 reference qualifier: accounts tagged to the form (AR-xi: of the chosen account type)
    return S.reconAccounts.filter(a => (a.forms || []).includes(v.form) && (v.form !== "AR-xi" || a.accountType === v.reconAcctType)).map(a => [a.id, `${a.name} · ${a.number}`]); }
  if (f.ref === "users") return S.users.filter(u => !f.refFilter || u.team === f.refFilter).map(u => [u.id, u.name]);
  if (f.ref === "companies") return S.companies.filter(co => co.id === rec.companyId || !S.customers.some(c => c.companyId === co.id)).sort((a, b) => a.name.localeCompare(b.name)).map(co => [co.id, co.name]);
  // Active GIRO case (contract): AR-ix cases on this contract (AR-ix decision 11)
  // Billing schedule "From AR request" (CCI decisions 8, 23): recurring AR-i cases on the schedule's contract
  if (f.name === "source_request") { const c = formVals?.contractId || rec.contractId; return S.requests.filter(r => isARi(r) && (!c || r.contractId === c) && caseRecurring(r)).map(r => [r.id, `${r.number} · ${r.title}`]); }
  if (f.key === "giroCaseId") return S.requests.filter(r => r.form === "AR-ix" && r.giroType === "add" && r.contractId === rec.id).map(r => [r.id, `${r.number} · ${r.title}`]);
  // D31 Link section: customers by UEN; contracts by Contract ID, of the linked customer (AR-i) or the case's customer (AR-ix)
  if (f.key === "linkCustomer") return S.customers.slice().sort((a, b) => String(a.uen || "~").localeCompare(String(b.uen || "~"))).map(c => [c.id, `${c.uen || "No UEN"} · ${c.name}`]);
  if (f.key === "linkContract") {
    const cust = rec.form === "AR-ix" ? rec.customerId : (formVals?.linkCustomer ?? rec.linkCustomer);
    return S.contracts.filter(k => cust && k.customerId === cust).map(k => [k.id, `${k.ctrId || "—"} · ${k.number} · ${k.title}`]);
  }
  // Collections (#9 §8, AC-10): active cost centres of the requesting department; active account codes
  if (f.ref === "costCentres") { const dep = formVals?.department ?? rec.department; return S.costCentres.filter(c => c.active && (!dep || c.department === dep)).map(c => [c.id, `${c.code} · ${c.name}`]); }
  if (f.key === "gstAccountCode") return gstCodes(rec.gstAccountCode).map(a => [a.id, `${a.code} · ${a.name}`]);   // D41
  if (f.ref === "accountCodes") return S.accountCodes.filter(a => a.active).map(a => [a.id, `${a.code} · ${a.name}`]);
  if (f.ref === "contracts") {
    const cust = formVals?.customerId ?? rec.customerId;
    return S.contracts.filter(k => !cust || k.customerId === cust).map(k => [k.id, `${k.number} · ${k.title}`]);
  }
  return (S[f.ref] || []).map(r => [r.id, displayOf(f.ref, r)]);
}

/** Protected identity numbers (Collections AR-v): show only the last 4 characters. */
export const maskId = v => { const s = String(v || ""); return s.length <= 4 ? "••••" : "•".repeat(s.length - 4) + s.slice(-4); };
function readValue(table, f, rec) {
  const v = rec[f.key];
  if (f.key === "linkCustomer") { const c = S.customers.find(x => x.id === v); return c ? refLink("customers", c.id, `${c.uen || "No UEN"} · ${c.name}`) : "—"; }
  if (f.key === "linkContract") { const k = S.contracts.find(x => x.id === v); return k ? refLink("contracts", k.id, `${k.ctrId || "—"} · ${k.number}`) : "—"; }
  if (f.type === "Reference") return f.ref === "groups" ? esc(S.groups.find(g => g.id === v)?.name || "—") : f.ref === "users" ? esc(userById(v)?.name || "—") : f.ref === "companies" ? esc(S.companies.find(co => co.id === v)?.name || "—") : refLink(f.ref, v);
  if (f.mask) return v ? esc(maskId(v)) : "—";   // protected identity numbers (#9 §9.4)
  if (f.type === "List") return (v || []).length ? (v || []).map(x => esc(f.ref === "users" ? userById(x)?.name || x : f.choices?.find(c => c[0] === x)?.[1] || x)).join(", ") : "—";
  if (f.type === "Choice") return esc((f.choices.find(c => c[0] === v) || [, v || "—"])[1]);
  if (f.type === "Currency") return v ? `<span class="mono">SGD ${fmt(v)}</span>` : "—";
  if (f.key === "aliases") return (v || []).length ? v.map(a => `<span class="ref">${esc(a)}</span>`).join(" ") : "—";
  if (f.type === "True/False") return v ? "Yes" : "No";
  if (f.type === "Month") return v ? esc(`${v.slice(5, 7)}/${v.slice(0, 4)}`) : "—";   // MM/YYYY
  if (f.type === "Attachment") return Array.isArray(v) ? (v.length ? v.map(x => `${icon("clip", 14)} ${esc(x)}`).join("<br>") : "—") : v ? `${icon("clip", 14)} ${esc(v)}` : "—";
  return esc(v === 0 ? "0" : v || "—");
}

/** One form field from the schema. ctx: {prefix, readonly, errors, vals}. */
export function fieldHtml(table, f, rec, ctx = {}) {
  const id = `${ctx.prefix || "fld"}-${f.key}`;
  const ro = ctx.readonly || f.readonly || (f.type === "Attachment" && !f.wsUpload);   // D35: AR attaches files on workspace-created cases
  const err = ctx.errors?.[f.key];
  if (ctx.label || ctx.mandatory !== undefined || ctx.help !== undefined) f = { ...f, label: ctx.label ?? f.label, mandatory: ctx.mandatory ?? f.mandatory, help: ctx.help === undefined ? f.help : ctx.help };
  if (f.type === "True/False" && !ro) {
    return `<div class="ffield fcheckwrap${f.wide ? " wide" : ""}"${sn(`${CODE[table]}.${f.name}`)}><label class="fcheck" for="${id}"><input type="checkbox" id="${id}" name="${ctx.name || f.key}"${rec[f.key] ? " checked" : ""}> <span>${esc(f.label)}</span></label>${f.help ? `<span class="fhelp">${esc(f.help)}</span>` : ""}</div>`;
  }
  const tip = f.tooltip && !ro ? ` <span class="ftip" tabindex="0" role="img" aria-label="${esc(f.tooltip)}" data-tip="${esc(f.tooltip)}">i</span>` : "";
  const label = `<span class="flabel">${f.mandatory && !ro ? `<i class="req" aria-hidden="true">*</i>` : ""}${esc(f.label)}${tip}</span>`;
  let ctl;
  if (ro) ctl = `<div class="fro" id="${id}">${readValue(table, f, rec)}</div>`;
  else {
    const v = rec[f.key];
    const common = `id="${id}" name="${ctx.name || f.key}"${f.mandatory ? ` aria-required="true"` : ""}${err ? ` aria-invalid="true"` : ""}`;
    if (f.type === "List") ctl = `<select ${common} multiple size="${Math.min(4, (f.choices || refOptions(f, rec, ctx.vals)).length)}">${(f.choices || refOptions(f, rec, ctx.vals)).map(([k, l]) => `<option value="${esc(k)}"${(v || []).includes(k) ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
    else if (f.type === "Reference") ctl = `<select ${common}><option value="">-- None --</option>${refOptions(f, rec, ctx.vals).map(([k, l]) => `<option value="${esc(k)}"${k === v ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
    else if (f.type === "Choice" && f.radio) ctl = `<span class="radios" role="radiogroup" aria-label="${esc(f.label)}">${f.choices.map(([k, l]) => `<label class="fcheck"><input type="radio" id="${id}-${esc(k)}" name="${ctx.name || f.key}" value="${esc(k)}"${k === v ? " checked" : ""}> ${esc(l)}</label>`).join(" ")}</span>`;
    else if (f.type === "Choice") ctl = `<select ${common}>${ctx.placeholder ? `<option value="">${esc(ctx.placeholder)}</option>` : f.mandatory || f.noBlank ? "" : `<option value="">-- None --</option>`}${(ctx.choices || (f.choiceDependsOn ? f.choices.filter(c => c[2] === (ctx.vals || rec)[f.choiceDependsOn]) : f.choices)).map(([k, l]) => `<option value="${esc(k)}"${k === v ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
    else if (f.type.startsWith("String (")) ctl = `<textarea ${common} rows="3">${esc(f.key === "aliases" ? (v || []).join(", ") : v || "")}</textarea>`;
    else if (f.type === "Currency") ctl = `<div class="money-in"><span>SGD</span><input ${common} type="number" step="0.01" min="0" inputmode="decimal" value="${v ? (v / 100).toFixed(2) : ""}"></div>`;
    else if (f.type === "Attachment") ctl = `${v ? `<span class="fro">${icon("clip", 14)} ${esc(v)}</span>` : ""}<input ${common} type="file"${f.accept ? ` accept="${esc(f.accept)}"` : ""} aria-label="${esc(v ? `Replace ${f.label}` : f.label)}">`;
    else if (f.type === "Date") ctl = `<input ${common} type="date" value="${esc(v || "")}">`;
    else if (f.type === "Month") ctl = `<input ${common} type="month" value="${esc(v || "")}">`;   // AR-xiv: month and year
    else if (f.type === "Integer" || f.type === "Decimal") ctl = `<input ${common} type="number" step="${f.type === "Decimal" ? "0.1" : "1"}" value="${esc(v ?? "")}">`;
    else ctl = `<input ${common} type="text" value="${esc(f.key === "aliases" ? (v || []).join(", ") : v || "")}">`;
  }
  return `<label class="ffield${f.wide ? " wide" : ""}${err ? " has-err" : ""}" for="${id}"${sn(`${CODE[table]}.${f.name}`)}>${label}${ctl}${f.help && !ro ? `<span class="fhelp">${esc(f.help)}</span>` : ""}${err ? `<span class="ferr">${esc(err)}</span>` : ""}</label>`;
}

/** Compact related list table. cols: [label, fn(rec) → html, className?] */
export function relatedTable(title, table, rows, cols, opts = {}) {
  const t = TABLES[table];
  return `<section class="rel"${opts.id ? sn(opts.id) : ""}>
    <header><h3>${esc(title)} <span class="count">${rows.length}</span></h3>${opts.actions || ""}</header>
    ${opts.intro || ""}
    ${rows.length || opts.keepCols ? `<div class="tablewrap"><table><thead><tr>${cols.map(c => `<th class="${c[2] || ""}">${esc(c[0])}</th>`).join("")}</tr></thead>
      <tbody>${rows.length ? rows.map(r => `<tr>${cols.map(c => `<td class="${c[2] || ""}">${c[1](r)}</td>`).join("")}</tr>`).join("")
        : `<tr><td colspan="${cols.length}" class="empty small">${esc(opts.empty || `No ${t.plural.toLowerCase()}.`)}</td></tr>`}</tbody></table></div>`
      : `<p class="empty small">${esc(opts.empty || `No ${t.plural.toLowerCase()}.`)}</p>`}
  </section>`;
}

export function meterRow(label, a, b, color) {
  const pct = b > 0 ? Math.max(0, Math.min(100, a / b * 100)) : 0;
  return `<div class="meterrow"><div class="lbl"><span>${esc(label)}</span><span><span class="num">${fmt(a)}</span> of ${fmt(b)}${b > 0 ? ` · ${pct.toFixed(0)}%` : ""}</span></div>
    <div class="meter"><i style="width:${pct}%;background:${color}"></i></div></div>`;
}

export const custName = id => custById(id)?.name || "—";
export const reqCustName = r => r.customerId ? custName(r.customerId) : r.newCustName ? `${r.newCustName} (new)` : "—";
export const ctrNo = id => ctrById(id)?.number || "—";

const P = {
  home: '<path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4 15v4.5h16V15"/>',
  bank: '<path d="M3 9.5 12 4l9 5.5M5 10v7M9.5 10v7M14.5 10v7M19 10v7M3 20h18"/>',
  cash: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  inbox: '<path d="M3 13h5l1.5 3h5L16 13h5M5 5h14l2 8v6H3v-6z"/>',
  bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15zM10 20.5h4"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
  check: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="m3.5 6 1.2 1.2L7 5M3.5 12l1.2 1.2L7 11M3.5 18l1.2 1.2L7 17"/>',
  dots: '<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>',
  chev: '<path d="m6 9 6 6 6-6"/>',
  panel: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M14.5 4.5v15"/>',
  clip: '<path d="m20 11.5-8.2 8.2a5 5 0 0 1-7-7L13 4.5a3.3 3.3 0 0 1 4.7 4.7l-8.2 8.2a1.7 1.7 0 0 1-2.4-2.4l7.5-7.5"/>'
};
export const icon = (name, size = 18) => `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ""}</svg>`;
export const initials = name => String(name || "?").split(/\s+/).map(w => w[0]).slice(0, 2).join("").toUpperCase();
