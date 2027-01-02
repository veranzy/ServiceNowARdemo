// Node smoke tests for money logic. No test framework. Run: node tools/smoke.mjs
import assert from "node:assert/strict";

// matching.js imports the view layer; stub the browser before those modules load.
const noop = () => {};
globalThis.document = {
  getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
  addEventListener: noop, body: { classList: { toggle: noop }, dataset: {} },
  documentElement: { style: { setProperty: noop } }, activeElement: null, createElement: () => ({ style: {}, click: noop, remove: noop })
};
globalThis.window = { scrollY: 0, scrollTo: noop, innerWidth: 1200, addEventListener: noop };
globalThis.location = { hash: "", href: "http://localhost/" };
globalThis.history = { pushState: noop, replaceState: noop };
globalThis.CSS = { escape: s => String(s) };
const store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };

const { cents, fmt } = await import("../js/util.js");
const { parseCSV } = await import("../js/io.js");
const { parseStatement } = await import("../js/bsu.js");
const { allocate, amendAllocation, remainingToApply, removeAllocation } = await import("../js/matching.js");
const { matchOf } = await import("../js/allocations.js");
const { saveRecord } = await import("../js/records.js");
const { S } = await import("../js/state.js");

let failed = 0;
const test = (name, fn) => {
  try { fn(); console.log(`ok    ${name}`); }
  catch (e) { failed++; console.log(`FAIL  ${name}: ${e.message}`); }
};

test("cents keeps money as integer cents", () => {
  assert.equal(cents(12.34), 1234);
  assert.equal(cents("1,234.50"), 123450);
  assert.equal(cents("(10.00)"), -1000);
  assert.equal(cents("-2.5"), -250);
  assert.equal(cents(""), 0);
  assert.equal(Number.isInteger(cents("9.99")), true);
  assert.equal(fmt(123450), "1,234.50");
});

test("parseCSV reads quoted commas", () => {
  const rows = parseCSV('a,b\n"x,y",2\n');
  assert.deepEqual(rows, [["a", "b"], ["x,y", "2"]]);
});

// D40: GST given in three ways, rounded half up to the cent
const { gstCalc } = await import("../js/schema.js");
const { createRequest, generateInvoice, itemCalc } = await import("../js/records.js");
const { addManualTag, amendTag, currentRows, rebuildTags, codingOf, confirmCoding, directCoded, editRemainder, gstCodes, gstPart, invLinesOf, planTags } = await import("../js/gltags.js");

test("GST: added, none and included, at 7, 8 and 9%", () => {
  assert.deepEqual(gstCalc(100000, "before", "9"), { net: 100000, gst: 9000, total: 109000 });
  assert.deepEqual(gstCalc(100000, "before", "7"), { net: 100000, gst: 7000, total: 107000 });
  assert.deepEqual(gstCalc(100000, "none", "9"), { net: 100000, gst: 0, total: 100000 });
  assert.deepEqual(gstCalc(100000, "inclusive", "9"), { net: 91743, gst: 8257, total: 100000 });
  assert.deepEqual(gstCalc(100000, "inclusive", "8"), { net: 92593, gst: 7407, total: 100000 });
  assert.deepEqual(gstCalc(100000, "inclusive", "7"), { net: 93458, gst: 6542, total: 100000 });
  assert.equal(gstCalc(50, "before", "9").gst, 5);   // 4.5 cents rounds up
  assert.equal(itemCalc({ entered: 100000, gstOption: "inclusive", gstRate: "8" }).amount, 92593);
  assert.equal(gstPart(50000, { total: 100000, gst: 8257 }), 4129);
});

const gstFixture = () => { S.users = [{ id: "u1", name: "A", email: "" }]; S.requests = []; S.lines = []; S.invoices = []; S.invLines = []; S.schedules = []; S.colItems = []; S.refundTasks = []; S.refundReasons = []; S.ar10Payees = []; S.ar10Tasks = []; S.accountCodes = []; S.costCentres = []; S.uploads = []; };

test("GST: an AR-i without line items is invoiced with its GST", () => {
  for (const [gstOption, gstRate, net, gst, total] of [["before", "9", 100000, 9000, 109000], ["none", "", 100000, 0, 100000], ["inclusive", "9", 91743, 8257, 100000]]) {
    gstFixture(); S.contracts = [{ id: "k1", number: "K1", customerId: "c1", contractType: "contract", category: "ad_hoc", terms: 30 }]; S.customers = [{ id: "c1", name: "Acme" }];
    const r = createRequest({ form: "AR-i", title: "Work", perPeriod: 100000, gstOption, gstRate, customerId: "c1", contractOption: "existing", contractId: "k1", needItems: "no" }, { requestedBy: "u1" });
    Object.assign(r, { linkCustomer: "c1", linkContract: "k1", assignedTo: "u1" });
    assert.equal(r.amount, net);
    const inv = generateInvoice(r).opened, l = invLinesOf(inv)[0];
    assert.deepEqual([inv.amount, l.amount, l.gst, l.total], [total, net, gst, total]);
  }
});

test("GST: Collections, AR-ii and AR-x amounts carry their GST choice", () => {
  gstFixture();
  const col = createRequest({ form: "COL", colType: "AR-iii", colTx: [{ collectionType: "NETS", amount: 100000, gstOption: "before", gstRate: "8" }, { collectionType: "NETS", amount: 5000 }] }, { requestedBy: "u1" });
  assert.equal(col.amount, 113000);
  assert.deepEqual(S.colItems.map(x => [x.entered, x.net, x.gst, x.amount]), [[100000, 100000, 8000, 108000], [5000, 5000, 0, 5000]]);
  const bail = createRequest({ form: "COL", colType: "AR-v", colCategory: "cash_bail", bailAmount: 100000, gstOption: "inclusive", gstRate: "9" }, { requestedBy: "u1" });
  assert.equal(bail.amount, 100000);
  createRequest({ form: "AR-ii", gstOption: "inclusive", gstRate: "9", refundReasons: [], xlRows: [{ amount: 100000 }] }, { requestedBy: "u1" });
  assert.deepEqual([S.refundTasks[0].net, S.refundTasks[0].gst, S.refundTasks[0].total], [91743, 8257, 100000]);
  const x = createRequest({ form: "AR-x", ar10Payees: [{ payee: "P", amount: 100000, gstOption: "before", gstRate: "7" }] }, { requestedBy: "u1" });
  assert.equal(x.amount, 107000);
});

const acct = (bank, extra = {}) => ({ id: "b1", bank, number: "072-104521-6", ...extra });

test("BSU parse: Marina Bank credits become deposits, debits skipped", () => {
  S.paymentModes = [{ id: "pm1", bankAccountId: "b1", name: "FAST", prefix: "MBF", suffix: "AR", active: true }];
  const csv = [
    "Account Details For:,072-104521-6",
    "Transaction Date,Value Date,Transaction Code,Transaction Description 1,Transaction Description 2,Debit Amount,Credit Amount,Client Reference",
    "2 Oct 2026,2 Oct 2026,FAST,HARBOURLINE,INV 10041,,156.30,MB1",
    "2 Oct 2026,2 Oct 2026,CHG,SERVICE CHARGE,CHG TT,18.00,,MB2",
    "Total,,,,,,156.30,"
  ].join("\n");
  const r = parseStatement(csv, acct("MB"), "2026-10-02");
  assert.equal(r.error, undefined);
  assert.equal(r.deposits.length, 1);
  assert.equal(r.deposits[0].amount, 15630);
  assert.equal(r.deposits[0].depositId, "MBF-021026-AR");
  assert.equal(r.skipped.length, 1);
  assert.equal(r.ignored.length, 1);
});

test("BSU parse: wrong bank header is rejected", () => {
  const r = parseStatement("Date,Amount\n2026-10-02,10.00\n", acct("MB"), "2026-10-02");
  assert.match(r.error, /Marina Bank/);
});

test("BSU parse: Orchard and Union Straits layouts", () => {
  S.paymentModes = [];
  const ob = parseStatement("Transaction date,Value date,Txn Type,Description,Remarks,Withdrawals (SGD),Deposits (SGD)\n02/10/2026,02/10/2026,IBG,PAYER,REF,,50.00\n", acct("OB"), "2026-10-02");
  assert.equal(ob.deposits[0].amount, 5000);
  const us = parseStatement("Date,Transaction ID,Description,Reference,Deposit,Withdrawal,Ledger Balance\n2026-10-02,TT,PAYER,REF,75.25,,1000.00\n", acct("US"), "2026-10-02");
  assert.equal(us.deposits[0].amount, 7525);
});

function fixture() {
  S.ui.persona = "ar";
  S.deposits = [{ id: "p1", number: "MBF-021026-AR", amount: 10000, payer: "ACME", reference: "INV-1" }];
  S.invoices = [{ id: "i1", number: "INV-10001", state: "issued", amount: 8000, customer: "Acme", customerId: "c1" }];
  S.invLines = [{ id: "l1", invoiceId: "i1", seq: 1, total: 8000, amount: 8000, gst: 0, accountCode: "ac1", costCentre: "cc1" }];
  S.allocations = [];
  S.glTags = [];
  S.requests = [];
  S.colItems = [];
  S.accountCodes = [{ id: "ac1", code: "4500", name: "Service income", active: true }, { id: "ac2", code: "4100", name: "Other income", active: true }];
  S.costCentres = [{ id: "cc1", code: "ENG", name: "Engineering", active: true }, { id: "cc2", code: "FIN", name: "Finance", active: true }];
}

test("allocation cannot exceed the bank line or the invoice line", () => {
  fixture();
  assert.equal(allocate("p1", "l1", 9000), "Only 80.00 is open on INV-10001 line 1.");
  assert.equal(allocate("p1", "l1", 8000), null);
  assert.equal(remainingToApply(S.deposits[0], matchOf("p1")), 2000);
  assert.equal(allocate("p1", "l1", 1), "INV-10001 line 1 has nothing left to match.");
  fixture();
  S.invLines[0].total = 20000; S.invoices[0].amount = 20000;
  assert.equal(allocate("p1", "l1", 10001), "Only 100.00 is left on MBF-021026-AR.");
  assert.equal(allocate("p1", "l1", 0), "Enter an amount above zero.");
});

test("a second allocation uses only what is left on the bank line", () => {
  fixture();
  S.invoices.push({ id: "i2", number: "INV-10002", state: "issued", amount: 5000, customer: "Acme", customerId: "c1" });
  S.invLines.push({ id: "l2", invoiceId: "i2", seq: 1, total: 5000, amount: 5000, gst: 0 });
  assert.equal(allocate("p1", "l1", 6000), null);
  assert.equal(allocate("p1", "l2", 5000), "Only 40.00 is left on MBF-021026-AR.");
  assert.equal(allocate("p1", "l2", 4000), null);
  assert.equal(S.allocations.filter(a => a.status === "accepted").length, 2);
});

test("New allocation save is blocked without confirmed GL codes", () => {
  fixture();
  const draft = { depositId: "p1", invoiceId: "i1", invLineId: "l1", amount: 8000, glRows: [{ accountCode: "ac1", costCentre: "cc1" }] };
  const noConfirm = saveRecord("allocations", "new1", draft);
  assert.equal(noConfirm.errors?.glCoding, "Confirm the GL coding before saving.");
  assert.equal(S.allocations.length, 0);
  const missing = saveRecord("allocations", "new1", { ...draft, glCodingConfirmed: true, glRows: [{ accountCode: "ac1", costCentre: null }] });
  assert.equal(missing.errors?.glCoding, "Every GL coding row needs an account code and a cost centre.");
  assert.equal(S.allocations.length, 0);
});

test("saving New allocation writes Confirmed GL tags with the codes AR chose", () => {
  fixture();
  const res = saveRecord("allocations", "new1", {
    depositId: "p1", invoiceId: "i1", invLineId: "l1", amount: 8000, glCodingConfirmed: true,
    glRows: [{ accountCode: "ac2", costCentre: "cc2" }]
  });
  assert.equal(res.errors, undefined);
  assert.equal(S.allocations.filter(a => a.status === "accepted").length, 1);
  const tags = S.glTags.filter(t => t.state !== "removed");
  assert.equal(tags.length, 1);
  assert.equal(tags[0].state, "confirmed");
  assert.equal(tags[0].accountCode, "ac2");
  assert.equal(tags[0].costCentre, "cc2");
  assert.equal(tags[0].amount, 8000);
});

test("GST of a collection item gets its own GL row; the officer picks the GST code", () => {
  fixture();
  S.accountCodes.push({ id: "g1", code: "2310", name: "GST output tax", active: true, gstCode: true }, { id: "g2", code: "2320", name: "GST code 2", active: true, gstCode: true });
  assert.deepEqual(gstCodes().map(a => a.id), ["g1", "g2"]);
  S.requests = [{ id: "r1", number: "ARQ1", form: "COL", colCategory: "ar3" }];
  S.colItems = [{ id: "x1", number: "CLI1", requestId: "r1", seq: 1, itemType: "ar3", entered: 10000, net: 9174, gst: 826, amount: 10000, accountCode: "ac1", costCentre: "cc1" }];
  const a = { requestId: "r1", colItemId: "x1", amount: 10000 }, rows = planTags(a);
  assert.deepEqual(rows.map(t => [t.sourceType, t.amount, t.accountCode]), [["ar3", 9174, "ac1"], ["gst", 826, "g1"]]);
  assert.deepEqual(planTags({ ...a, amount: 5000 }).map(t => t.amount), [4587, 413]);
  rows[1].accountCode = "g2";
  const res = saveRecord("allocations", "new1", { depositId: "p1", ...a, glCodingConfirmed: true, glRows: rows });
  assert.equal(res.errors, undefined);
  assert.deepEqual(S.glTags.map(t => [t.amount, t.accountCode, t.state]), [[9174, "ac1", "confirmed"], [826, "g2", "confirmed"]]);
  S.requests = [{ id: "r2", number: "ARQ2", form: "COL", colCategory: "cash_bail", bailAmount: 10000, gstOption: "before", gstRate: "9", bailAccountCode: "ac1", bailCostCentre: "cc1" }];
  assert.deepEqual(planTags({ requestId: "r2", amount: 10900 }).map(t => t.amount), [10000, 900]);
});

test("money coded without an allocation counts as matched, and only while the coding holds", () => {
  fixture(); S.paymentModes = []; const p = S.deposits[0], left = () => remainingToApply(p, matchOf("p1"));
  assert.equal(allocate("p1", "l1", 8000), null);
  editRemainder("p1", "accountCode", "ac2"); confirmCoding("p1"); assert.equal(left(), 2000);   // no cost centre: still unmatched
  editRemainder("p1", "costCentre", "cc2"); assert.equal(left(), 2000);                        // not confirmed yet
  confirmCoding("p1"); assert.equal(left(), 0); assert.equal(directCoded(p), 2000); assert.equal(codingOf(p).state, "Coded");
  assert.match(allocate("p1", "l1", 1), /fully matched/);
  const un = () => S.glTags.find(t => !t.allocId && t.state === "confirmed");
  assert.equal(removeAllocation("p1", 0).amount, 8000); assert.equal(left(), 8000);            // the confirmation was for 20.00 only
  editRemainder("p1", "accountCode", "ac1"); editRemainder("p1", "costCentre", "cc1"); confirmCoding("p1"); assert.equal(left(), 0);
  assert.equal(amendTag(un().id, { accountCode: "ac1", costCentre: "cc2", amount: 500, reason: "Smaller part" }), null);
  assert.equal(left(), 1500); assert.equal(codingOf(p).rem, 1500);
});

test("a confirmed row AR added is taken: it can't be allocated as well, and too much coding can't be confirmed", () => {
  fixture(); S.paymentModes = []; const p = S.deposits[0], m = () => matchOf("p1");
  const add = () => { addManualTag("p1"); Object.assign(S.glTags.at(-1), { amount: 10000, accountCode: "ac2", costCentre: "cc2" }); };
  add(); confirmCoding("p1"); assert.equal(remainingToApply(p, m()), 0);
  assert.match(allocate("p1", "l1", 8000), /fully matched/); assert.equal(codingOf(p).coded, 10000);
  fixture(); add();   // not confirmed: the allocation goes first, then the added row is too much
  assert.equal(allocate("p1", "l1", 8000), null);
  assert.equal(confirmCoding("p1").over, 8000); assert.equal(directCoded(p), 0); assert.equal(remainingToApply(S.deposits[0], m()), 2000);
});

test("amending an allocation updates the same record and its GL tags", () => {
  fixture(); S.paymentModes = []; const p = S.deposits[0];
  S.invoices.push({ id: "i2", number: "INV-10002", state: "issued", amount: 5000, customer: "Acme", customerId: "c1" });
  S.invLines.push({ id: "l2", invoiceId: "i2", seq: 1, total: 5000, amount: 5000, gst: 0, accountCode: "ac2", costCentre: "cc2" });
  assert.equal(allocate("p1", "l1", 8000), null); const a = S.allocations[0], tag = S.glTags[0];
  const save = o => saveRecord("allocations", "new1", { amendOf: a.id, depositId: "p1", invoiceId: "i1", invLineId: "l1", amount: 8000, amendReason: "Typo", glRows: currentRows(a), glCodingConfirmed: true, ...o });
  assert.match(save({ amendReason: "" }).errors.amendReason, /reason/); assert.match(save({ glCodingConfirmed: false }).errors.glCoding, /Confirm/);
  assert.equal(save({}).errors.amount, "Nothing was changed."); assert.match(save({ amount: 8001 }).errors.amount, /80.00 is open/);
  assert.deepEqual([a.status, a.amount, tag.amount], ["accepted", 8000, 8000]);                 // refused: nothing moved
  assert.equal(save({ amount: 6000 }).errors, undefined); assert.equal(remainingToApply(p, matchOf("p1")), 4000);
  assert.equal(save({ invoiceId: "i2", invLineId: "l2", amount: 5000, glRows: undefined }).errors, undefined);
  assert.equal(S.allocations.length, 1); assert.equal(S.glTags.length, 1);
  assert.deepEqual([a.status, a.invLineId, a.amount, a.amendReason], ["accepted", "l2", 5000, "Typo"]);
  assert.deepEqual([tag.accountCode, tag.amount, tag.state, tag.invLineId], ["ac2", 5000, "confirmed", "l2"]);
});

test("amending a Collections match: another value, then from a collection item to Cash Bail", () => {
  fixture(); S.paymentModes = []; const r = { form: "COL", state: "new", customerId: null };
  S.requests = [{ ...r, id: "r1", number: "ARQ1", amount: 10900 }, { ...r, id: "r2", number: "ARQ2", amount: 9000, colCategory: "cash_bail", bailAmount: 9000, gstOption: "none", bailAccountCode: "ac2", bailCostCentre: "cc2" }];
  S.colItems = [{ id: "ci1", number: "CLI1", requestId: "r1", seq: 1, itemType: "ar4", amount: 10900, net: 10000, gst: 900, accountCode: "ac1", costCentre: "cc1" }];
  S.accountCodes.push({ id: "g1", code: "2310", active: true, gstCode: true });
  assert.equal(allocate("p1", "ci1", 10000), null); const a = S.allocations[0];
  const save = o => saveRecord("allocations", "new1", { amendOf: a.id, depositId: "p1", amendReason: "Fix", glCodingConfirmed: true, ...o });
  assert.equal(save({ requestId: "r1", colItemId: "ci1", amount: 5450, glRows: currentRows(a) }).errors, undefined);
  assert.deepEqual(S.glTags.map(t => [t.amount, t.state]), [[5000, "confirmed"], [450, "confirmed"]]);
  assert.equal(save({ requestId: "r2", amount: 9000 }).errors, undefined);
  assert.deepEqual([a.requestId, a.colItemId, a.amount], ["r2", null, 9000]);
  assert.deepEqual(S.glTags.filter(t => t.state === "confirmed").map(t => [t.sourceType, t.accountCode, t.amount]), [["cash_bail", "ac2", 9000]]);
  assert.equal(save({ requestId: "r2", amount: 8000, glRows: currentRows(a) }).errors, undefined); assert.equal(a.amount, 8000);
});

test("amending a confirmed GL code keeps the record, the match and the suggestion; Rebuild keeps the officer's code", () => {
  fixture(); S.paymentModes = []; assert.equal(allocate("p1", "l1", 8000), null); const t = S.glTags[0];
  assert.match(amendTag(t.id, { accountCode: "ac2", costCentre: "cc1", reason: " " }), /reason/);
  assert.equal(amendTag(t.id, { accountCode: "ac2", costCentre: "cc1", amount: 1, reason: "Wrong account" }), null);
  assert.deepEqual([S.glTags.length, t.accountCode, t.sugAccountCode, t.amount, t.state, t.amendReason], [1, "ac2", "ac1", 8000, "confirmed", "Wrong account"]);
  S.invLines[0].costCentre = "cc2"; assert.equal(rebuildTags("p1"), 0); assert.deepEqual([t.accountCode, t.costCentre, t.state], ["ac2", "cc1", "confirmed"]);
  fixture(); allocate("p1", "l1", 8000); S.invLines[0].accountCode = "ac2"; assert.equal(rebuildTags("p1"), 1);
  assert.deepEqual([S.glTags.length, S.glTags[0].accountCode, S.glTags[0].state], [1, "ac2", "proposed"]);   // the officer had taken the suggestion, so it follows
});

if (failed) { console.log(`\n${failed} smoke test(s) failed.`); process.exit(1); }
console.log("\nSmoke tests passed.");
