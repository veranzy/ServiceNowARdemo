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
const { allocate, remainingToApply } = await import("../js/matching.js");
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

if (failed) { console.log(`\n${failed} smoke test(s) failed.`); process.exit(1); }
console.log("\nSmoke tests passed.");
