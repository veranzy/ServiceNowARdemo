// BSU upload page actions.
import { acctById, fileHash, parseStatement, sameFile, sampleCSV, saveUpload } from "./bsu.js";
import { $, S } from "./state.js";
import { render, toast } from "./views/app.js";
import { showMain } from "./ws-nav.js";

// ---------- BSU ----------
export function parseCurrent() {
  const b = S.bsu, a = acctById(b.acctId); if (!a || !b.text) { b.parsed = null; return; }
  const r = parseStatement(b.text, a, b.date);
  if (r.error) { b.error = r.error; b.parsed = null; } else { b.error = ""; b.parsed = r; }
}
export function bsuAction(name) {
  const b = S.bsu, a = acctById(b.acctId);
  if (!a) return;
  const fname = `${a.bank}_${a.number.replace(/\D/g, "")}_${b.date.replace(/-/g, "")}.csv`;
  if (name === "sample") { b.text = sampleCSV(a, b.date); b.fileName = fname + " (sample)"; parseCurrent(); return render(); }
  if (name === "download") {
    const url = URL.createObjectURL(new Blob([sampleCSV(a, b.date)], { type: "text/csv" }));
    const l = document.createElement("a"); l.href = url; l.download = fname; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); return;
  }
  if (name === "discard") { Object.assign(b, { text: "", fileName: "", parsed: null, error: "", reason: "", reasonErr: "" }); return render(); }
  if (name === "save" && b.parsed) {
    if (sameFile(b.text)) return render();   // BSU decision 33: blocked, the notice says where it was uploaded
    const again = S.uploads.some(u => u.bankAccountId === a.id && u.statementDate === b.date);
    if (again && !(b.reason || "").trim()) { b.reasonErr = "Enter the reason for another upload."; render(); return $("bsuReason")?.focus(); }
    const up = saveUpload(a, b.date, b.fileName.replace(" (sample)", ""), b.parsed, { fileHash: fileHash(b.text), reuploadReason: again ? b.reason.trim() : "" });
    Object.assign(b, { text: "", fileName: "", parsed: null, error: "", reason: "", reasonErr: "" });
    toast(`${up.number} saved: ${up.depositCount} deposit${up.depositCount === 1 ? "" : "s"} added to bank statements.`);
    return showMain({ kind: "list", table: "uploads", filter: "all" });   // BSU decision 28: the Statement uploads list (one row per Deposit ID)
  }
}
