# Receivables Desk — ServiceNow AR prototype

Clickable prototype and requirements pack for an **accounts receivable app on ServiceNow** (custom scoped app, AR work in Workspace UI). Business users walk the demo to sign off requirements. It is a static browser demo: no backend, no build step, sample data only.

Live demo: https://veranzy.github.io/ServiceNowARdemo/

Two experiences, switched in the demo bar:

- **Project team · Portal** — catalogue of AR forms (AR-i … AR-xvi). Built forms include AR-i New AR request, refunds, Collections, GIRO, and imprest recoup / reconcile. Follow cases under My requests.
- **AR team · Workspace** — work cases, maintain customers and contracts, generate and issue invoices, upload daily bank CSVs (BSU), match deposits to invoice lines or collection items **manually**, and confirm GL coding.

Money received is always a **BSU deposit**. There is no payments table and no auto-matching.

## Quick start

ES modules do not load from a `file://` URL. Serve the repo root over HTTP:

```bash
python3 -m http.server 8000
```

Open http://localhost:8000

Useful hashes:

- Workspace: http://localhost:8000/#/ws
- Portal forms: http://localhost:8000/#/portal/forms
- AR-i: http://localhost:8000/#/portal/form/AR-i
- Bank statement upload: http://localhost:8000/#/ws/bsu
- End-to-end diagram: http://localhost:8000/diagram.html

Reload keeps the demo state. **Reset demo** in the top bar restores the sample data. Turn on **Why** to hover or focus a tagged control and read, in plain language, what it does and why the requirement exists.

There is no `npm install` and no compile step. The repo check is:

```bash
node tools/check.mjs
```

That command checks JS syntax, build-note IDs, generated docs, module folders, Markdown links, and Node smoke tests for cents, BSU CSV parsing, and allocation caps. CI runs `node tools/check.mjs --ci`.

## Docs

- [`AGENTS.md`](AGENTS.md) — start here for architecture, domain model, conventions, and owner rules
- [`SERVICENOW_MAPPING.md`](SERVICENOW_MAPPING.md) — tables and fields, generated from `js/schema.js`
- [`docs/BUILD_NOTES.md`](docs/BUILD_NOTES.md) — ID tags; turn on **Show IDs** in the demo bar
- [`docs/modules/`](docs/modules/README.md) — one folder per module; this index is the sign-off and lock checklist
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — cross-module decisions
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — domain model and code layout
- [`ROADMAP.md`](ROADMAP.md) — shipped work and open ideas

`CLAUDE.md` points at `AGENTS.md`.

## Deploy

Pushes to `main` run the Check workflow and deploy GitHub Pages. Do not deploy from a feature branch. The site is public: sample or anonymised data only.
