// Hover context for the demo: why a screen, field or action exists. Texts are taken from the decision
// log, module decisions, schema notes and build notes. No invented rationale. Demo tooling only.
export const WHY = {
  "PT-05": { ref: "D4", text: "The project team raises the AR form as a record producer; it creates an AR request case worked in the workspace." },
  "PT-09": { ref: "D4", text: "Submit creates an AR request case. A form is a request and never changes master data by itself (D22)." },
  "PT-14": { ref: "D9", text: "The portal offers 16 AR forms, AR-i to AR-xvi; each built form is a record producer." },
  "PT-15": { ref: "D4", text: "Each active catalogue tile opens that form's record producer." },
  "PT-10": { ref: "D19", text: "My requests shows cases the user raised, was named requester of, or is CC'd on." },
  "PT-30": { ref: "D19", text: "Every AR form starts with General information: requester name, department, email from SSO (read-only) and a CC list." },
  "PT-25": { ref: "D14", text: "The customer is searched first; a new customer is added only when not found." },
  "REQ.customer": { ref: "D14", text: "The customer is searched first; a new customer is added only when not found." },
  "PT-20": { ref: "D15", text: "Billing is contract level: customer, contract, billing lines, invoices. Bill-to sits on the contract (D16)." },
  "PT-28": { ref: "D15", text: "Billing with no contract is filed under the customer's No contract record for that department, so the hierarchy always holds." },
  "PT-23": { ref: "D10", text: "Customer documents are filed on the customer once and reused by later requests. AR files them by hand (D31)." },
  "PT-43": { ref: "D13", text: "Each billing line items row is saved as a billing line linked to the case and the contract; it prints on the invoice and has no billing logic of its own." },
  "PT-50": { ref: "D30", text: "AR-iii, AR-iv and AR-v share one Collections form. Collection type is the first question after General information." },
  "PT-36": { ref: "D22", text: "Forms only read master data. AR-i shows the contract's GIRO status read-only; GIRO changes only through AR-ix." },
  "WS-01": { ref: "D17", text: "The AR workspace follows the Horizon Design System workspace templates. The portal keeps its own look." },
  "WS-03": { ref: "D3", text: "The AR team uses the workspace only; the project team uses the portal only." },
  "REQ.link_customer": { ref: "D31", text: "AR sets up the customer by hand, then links the case with Link Customer Reference. Nothing is created or copied automatically." },
  "REQ.link_contract": { ref: "D31", text: "AR sets up the contract by hand, then links the case with Link Contract Reference. AR-i Closed complete needs both links." },
  "UA-REQ-geninv": { ref: "D13", text: "AR drafts invoices with Generate invoice, one draft per click. Later recurring periods come from the billing schedule on the contract." },
  "UA-INV-issue": { ref: "D2", text: "The app is the system of record for invoices. Issue is blocked until Approval date is set." },
  "INV.payment_status": { ref: "D39", text: "Payment status (Unpaid / Part paid / Paid) is calculated from allocations to the invoice lines." },
  "BSU-01": { ref: "D32", text: "A bank statement upload is an RITM: one per bank account per statement day. Saving it creates the Bank statements rows." },
  "BSU-03": { ref: "D6", text: "Bank statements arrive as CSV exports, imported once a day for the previous day, deposits only." },
  "UA-BSU-save": { ref: "D7", text: "Money received is only ever a BSU deposit. There is no separate payments table." },
  "LST-DEP": { ref: "D7", text: "Bank lines are BSU deposits loaded from the daily CSV. Matching is done on the line, invoice or Collections case." },
  "UA-DEP-newalloc": { ref: "D5", text: "No auto-matching. AR matches deposits to invoices or Collections cases by hand." },
  "UA-INV-newalloc": { ref: "D5", text: "No auto-matching. AR matches deposits to invoices by hand from Allocations, New allocation." },
  "UA-REQ-newalloc": { ref: "D29", text: "A BSU deposit can be matched to an open Collections case as well as to an issued invoice. Still manual only (D5)." },
  "ALC.invoice_line": { ref: "D39", text: "An allocation pours an amount from one bank line into one invoice line. It cannot exceed the unmatched deposit or the line amount due." },
  "ALC.collection_item": { ref: "D39", text: "An allocation pours an amount from one bank line into one collection item. AR-v Cash Bail is still matched at case level." },
  "RL-DEP-GLT": { ref: "D38", text: "GL tagging is done at bank line level. Saving a match creates the line's GL tags; AR confirms them on the Coding tab." },
  "UA-GLT-confirm": { ref: "D38", text: "Confirm coding marks tags that have both an account code and a cost centre as Confirmed." },
  "REQ-GIRO": { ref: "D21", text: "There is no GIRO table. AR sets GIRO status and the active GIRO case on the contract by hand from the AR-ix case." },
  "CON.giro_status": { ref: "D22", text: "Forms only read master data. GIRO changes only through an AR-ix; AR updates the contract in the workspace." },
  "PT-81": { ref: "D35", text: "AR-xi and AR-xvi have no portal form. AR creates the case in the workspace and picks the requester." }
};

export const whyText = id => {
  const w = WHY[id];
  return w ? `${w.ref}: ${w.text}` : null;
};
