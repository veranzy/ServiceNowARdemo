// Top-level render: the demo control bar (not part of the ServiceNow product) and the active persona's UI.
import { scheduleSave } from "../persist.js";
import { syncUrl } from "../router.js";
import { auditTick, me } from "../records.js";
import { ROLES } from "../schema.js";
import { $, S } from "../state.js";
import { esc } from "../util.js";
import { portalView } from "./portal.js";
import { workspaceView } from "./workspace.js";

let toastTimer = null;

export function setStatus(kind, text) { S.status = text ? { kind, text } : null; }

export function toast(text) {
  S.ui.toast = text;
  const el = $("toast"); if (el) { el.textContent = text; el.hidden = false; }
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { S.ui.toast = null; const t = $("toast"); if (t) t.hidden = true; }, 3800);
}

// D33: the demo bar's Diagram link opens the end-to-end Excalidraw canvas (diagram.html) at the part that matches
// the screen shown: a table's box in the data model, the BSU step, or the core flow. Demo tooling, not product.
const DIAGRAM_BOX = { requests: "m-request", invoices: "m-invoice", deposits: "m-deposit", uploads: "m-ritm", bankAccounts: "m-bank",
  schedules: "m-schedule", contacts: "m-contacts", documents: "m-documents", customers: "m-customer", contracts: "m-contract", paymentModes: "m-paymode" };
function diagramHash() {
  if (S.ui.persona === "project") return "#core-flow";
  const w = S.ui.ws, tab = w.active !== "main" ? w.tabs.find(t => t.key === w.active) : null;
  const table = tab ? tab.table : w.main.kind === "list" ? w.main.table : null;
  if (table) return `#${DIAGRAM_BOX[table] || "data-model"}`;
  return w.main.kind === "bsu" || w.main.kind === "depid" ? "#b1" : "#core-flow";
}

function demoBar() {
  const p = S.ui.persona, u = me();
  return `<div class="demobar" role="region" aria-label="Demo controls">
    <span class="db-tag">Prototype</span>
    <div class="seg db-seg" role="group" aria-label="View as">
      <button type="button" data-persona="ar" aria-pressed="${p === "ar"}">AR team · Workspace</button>
      <button type="button" data-persona="project" aria-pressed="${p === "project"}">Project team · Portal</button>
    </div>
    <span class="db-who">Signed in as <b>${esc(u?.name || "")}</b> <span class="db-role mono">${esc(ROLES[p].role)}</span></span>
    <span class="sp"></span>
    <label class="switch" title="Purple ID tags for change requests: write '<ID> - <change>'"><input type="checkbox" id="notesToggle"${S.ui.notes ? " checked" : ""}><span>Show IDs</span></label>
    ${S.ui.notes ? `<span class="db-hint">Alt/Option+click an element to copy its ID</span>` : ""}
    <label class="switch" title="Hover or focus a tagged element to see why it exists"><input type="checkbox" id="whyToggle"${S.ui.why ? " checked" : ""}><span>Why</span></label>
    ${S.ui.why ? `<span class="db-hint">Hover or Tab to a control for the decision behind it</span>` : ""}
    <a class="btn small ghost db-link" href="diagram.html${diagramHash()}" title="End-to-end diagram (Excalidraw): core flow and data model, opened at this screen">Diagram</a>
    <button type="button" class="btn small db-reset" id="resetDemo" title="Restore the sample data and clear saved demo state">Reset demo</button>
  </div>`;
}

export function render() {
  auditTick();
  const root = $("app");
  // keep window scroll stable across re-renders
  const y = window.scrollY, focusId = document.activeElement?.id;
  document.body.classList.toggle("sn-notes", S.ui.notes);
  document.body.classList.toggle("sn-why", !!S.ui.why);
  document.body.dataset.persona = S.ui.persona;
  root.innerHTML = demoBar() + (S.ui.persona === "ar" ? workspaceView() : portalView()) +
    `<div class="toast" id="toast" role="status" aria-live="polite"${S.ui.toast ? "" : " hidden"}>${esc(S.ui.toast || "")}</div>`;
  syncBarHeight();
  window.scrollTo(0, y);
  if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });
  syncUrl();   // UIX decision 14: the URL follows the screen
  scheduleSave();
}

/** The demo bar is pinned (position: sticky); other sticky elements sit below it via --db-h. */
export function syncBarHeight() {
  const bar = document.querySelector(".demobar");
  if (bar) document.documentElement.style.setProperty("--db-h", `${bar.offsetHeight}px`);
}
