// Hover context for business sign-off. Default text is plain language: what the control does and why
// the requirement exists. Decision and build-note IDs, and ServiceNow build terms, appear only when
// Show IDs is on. Texts are taken from the decision log and build notes. Demo tooling only.
export const WHY = {
  "PT-05": { ref: "D4", text: "This form is how the project team asks Accounts Receivable to bill a customer. Sending it opens a case for AR to work. The form itself does not change customer or contract records." },
  "PT-09": { ref: "D4", text: "Submit sends the request to Accounts Receivable as a new case. AR then checks the details and does the billing work." },
  "PT-14": { ref: "D9", text: "The catalogue lists the 16 AR forms. Each ready form opens its own request. Forms still marked to be defined are placeholders." },
  "PT-15": { ref: "D4", text: "Choosing a ready form opens that request so the project team can fill it in and send it to AR." },
  "PT-10": { ref: "D19", text: "My requests shows cases you raised, cases AR named you as requester of, and cases you were copied on." },
  "PT-30": { ref: "D19", text: "Every AR form starts with who is asking, their department, their email, and optional people to copy. Copied people can follow the case." },
  "PT-25": { ref: "D14", text: "Search for the customer first. Add a new customer only if the search finds none, so the same customer is not created twice." },
  "REQ.customer": { ref: "D14", text: "Search for the customer first. Add a new customer only if the search finds none." },
  "PT-20": { ref: "D15", text: "Billing sits under a contract. The bill-to person is kept on that contract, not typed fresh on every request unless the contract is new." },
  "PT-28": { ref: "D15", text: "If no contract is needed, billing is filed under that customer's No contract record for the department, so every invoice still has a home." },
  "PT-23": { ref: "D10", text: "Customer papers such as the signed contract and company registration are kept once on the customer and reused. AR files them; the form does not update the customer record by itself." },
  "PT-43": { ref: "D13", text: "Billing line items break the invoice into printed lines. They do not create extra invoices or change the billing schedule." },
  "PT-50": { ref: "D30", text: "AR-iii, AR-iv and AR-v share one Collections form. The first question after General information is the collection type." },
  "PT-36": { ref: "D22", text: "This form only shows whether GIRO is already on the contract. Changing GIRO is a separate AR-ix request; AR updates the contract afterwards." },
  "WS-01": { ref: "D17", text: "AR works in this workspace: lists, open records, and actions on the record. The project team stays on the portal." },
  "WS-03": { ref: "D3", text: "The AR team uses the workspace only. The project team uses the portal only. The two jobs stay separate." },
  "REQ.link_customer": { ref: "D31", text: "After AR has set up the customer, they link that customer to this case. The request does not create the customer automatically." },
  "REQ.link_contract": { ref: "D31", text: "After AR has set up the contract, they link it to this case. An AR-i case cannot be closed complete until both customer and contract are linked." },
  "UA-REQ-geninv": { ref: "D13", text: "Generate invoice drafts one invoice from this case. Each click makes another draft. Later months of a recurring contract come from the billing schedule, not from this button." },
  "UA-INV-issue": { ref: "D2", text: "This app is where invoices are issued. An invoice cannot be issued until an Approval date is entered." },
  "INV.payment_status": { ref: "D39", text: "Unpaid, Part paid and Paid are worked out from money matched to the invoice lines. Staff do not type this status." },
  "BSU-01": { ref: "D32", text: "Each bank-statement upload covers one bank account for one statement day. Saving it records the deposits from that file." },
  "BSU-03": { ref: "D6", text: "AR uploads yesterday's bank CSV once a day. Only incoming deposits are kept for matching." },
  "UA-BSU-save": { ref: "D7", text: "Money received is always a deposit from the bank statement. There is no separate payments list." },
  "LST-DEP": { ref: "D7", text: "Each row is one deposit from the bank file. AR matches that deposit to an invoice or a Collections case from the deposit, invoice or case." },
  "UA-DEP-newalloc": { ref: "D5", text: "Matching is always done by AR. The system never matches a deposit to an invoice on its own." },
  "UA-INV-newalloc": { ref: "D5", text: "From the invoice, AR chooses the deposit and the amount to match. Nothing is matched automatically." },
  "UA-REQ-newalloc": { ref: "D29", text: "A deposit can pay an open Collections case as well as an invoice. AR still makes the match by hand." },
  "ALC.invoice_line": { ref: "D39", text: "A match puts part of one deposit onto one invoice line. The amount cannot be more than what is left on the deposit or still due on that line." },
  "ALC.collection_item": { ref: "D39", text: "A match puts part of one deposit onto one collection item. Cash Bail is still matched to the case as a whole until its own lines are defined." },
  "ALC-GLPREV": { ref: "D38", text: "When AR matches a deposit, the matched amount is split into GL coding rows. Account code and cost centre are suggested from the invoice line or collection item. AR can change them before saving." },
  "ALC-GLCONF": { ref: "D38", text: "AR confirms the GL coding on this match before it can be saved. The codes saved are the ones AR accepted." },
  "RL-DEP-GLT": { ref: "D38", text: "The bank line keeps its GL coding here for review. AR can amend a confirmed code with a reason, code money that has no match, add a row, or rebuild from the matches. The old values stay in the record's history." },
  "UA-ALC-amend": { ref: "D43", text: "AR can correct a saved match without removing it. The same record is updated, a reason is required, and its history shows the old value, the new value, who changed it and when." },
  "UA-GLT-amend": { ref: "D43", text: "AR can correct confirmed GL coding. A reason is required, the coding stays confirmed, and the old codes stay in the record's history." },
  "UA-GLT-confirm": { ref: "D38", text: "Confirm coding accepts rows that already have both an account code and a cost centre. Use it after a later edit, or for the unmatched part of the line." },
  "REQ-GIRO": { ref: "D21", text: "GIRO lives on the contract. AR turns it on or off from the AR-ix case, then closes the case. A contract can have only one active GIRO." },
  "CON.giro_status": { ref: "D22", text: "The request form only shows GIRO status. AR changes GIRO on the contract after the AR-ix case is processed." },
  "PT-81": { ref: "D35", text: "AR-xi and AR-xvi are not raised on the portal. AR opens the case in the workspace and names the requester, who can then follow it in My requests." }
};

export function whyText(id, { notes } = {}) {
  const w = WHY[id];
  if (!w) return null;
  return notes ? `${w.ref} · ${id}: ${w.text}` : w.text;
}
