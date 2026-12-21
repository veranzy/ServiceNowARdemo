# AR-00 — AR forms: shared parts

**Status:** In prototype
**Persona(s):** Project team (portal); AR team (workspace, case basics)
**Demo:** https://veranzy.github.io/ServiceNowARdemo/ → *Project team · Portal* → AR forms, My requests, any ticket

Files in this folder: this spec, [DECISIONS.md](DECISIONS.md), [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md),
[CHANGELOG.md](CHANGELOG.md).

## Purpose

The project team asks Accounts Receivable for work through a catalogue of **16 AR forms, AR-i to
AR-xvi**. This module holds what every form shares: the catalogue, the **General information** section,
the case they create, **My requests** and the **ticket page**. Each form then has its own module named
after its number: [AR-i](../AR-i/README.md) New AR request, [AR-ix](../AR-ix/README.md) GIRO
authorisation; AR-ii … AR-xvi get a module each when the owner defines them.

## Form categories (documentation only)

| Category | Forms | Meaning |
|---|---|---|
| Billing | AR-i | AR bills the customer with an invoice; BSU deposits are matched to the invoice. |
| Collections (D28, D30) | AR-iii, AR-iv, AR-v | Money collected **without an invoice**; one form, type chosen first; the BSU deposit is matched to the case (D29). |
| GIRO | AR-ix | Add or remove GIRO on a contract. |

The catalogue stays one flat list; categories are not a field or heading (D28).

## Context: AR forms and master data are separate on purpose (D22)

AR forms (AR-i, AR-ix, …) and customer / contract updates are **deliberately separate**. A form is a
request; it never changes customer or contract data by itself. AR changes the master data in the
workspace (by hand, then the Link section on the case, D31; customer and contract records, including GIRO on the contract). Each form only *reads* what the
master data says. This creates some scenarios the build must handle:

| Scenario | What happens |
|---|---|
| AR-i on a contract **with GIRO active** | AR-i shows GIRO = **Yes**, greyed out. It can't be changed on AR-i. |
| AR-i on a contract **without GIRO**, and the customer wants GIRO | AR-i shows GIRO = **No**, greyed out, with a tooltip: raise an **AR-ix**. The two forms are separate cases. |
| AR-i for a **new contract** or **no contract** | GIRO = No (a contract that doesn't exist yet can't have GIRO). After AR creates the contract from the AR-i, an AR-ix can add GIRO. |
| AR-ix for a contract **not on file yet** | AR processes the contract's **AR-i first**, then links the AR-ix to the new contract (AR-ix module). |
| GIRO changes **after** an AR-i is submitted | The AR-i keeps the value it had at submit (`giro_on_contract` is a snapshot); the contract shows the current status. |
| Bill-to or contract details change | Only through AR in the workspace (D16), never by editing a past form. |

## User stories

- As a project manager, I want one catalogue of AR forms, so that I know where to ask AR for anything.
- As a project manager, I want my name, email and department filled in on every form, so that I don't
  retype them.
- As a project manager, I want to CC colleagues on a request, so that they can follow it on the portal.
- As a project manager, I want to see my requests and the ones I'm CC'd on, and reply on the ticket, so
  that I can answer AR's questions in one place.

## Screens and flow

**Portal**
1. *AR forms* catalogue (`PT-14`): 16 tiles. Active forms: AR-i (`PT-15`), AR-iii, AR-iv and AR-v (all three open the Collections form, D30), AR-ix, AR-xiii and AR-xiv (one tile, the Imprest account form, D34). AR-xi and AR-xvi are greyed out with *Raised by Accounts Receivable in the workspace. No portal form.* (`PT-81`, D35). The rest show
   "To be defined" (`PT-16`).
2. Every form starts with **General information** (`PT-30`, D19): requester name (default: current user),
   email (SSO, read-only), requesting department (tooltip: change only when requesting for another
   department), **department sub-BU** (choices depend on the department; changing the department clears it),
   CC list (emails, comma-separated).
3. Submit (`PT-09`) creates one `x_ar_request` case (state New) and shows a confirmation.
4. **My requests** (`PT-10`): cases the user raised, **was named requester of by AR** (workspace-created forms, `requested_for`, D35) **or is CC'd on** (tagged *CC*).
5. **Ticket page** (`PT-11`, `PT-13`): read-only field summary, attachments and the conversation
   (comments only). A requester reply while *Awaiting requestor information* sets the case back to *Work in progress* (substate cleared). The portal shows the state only, never the substate. Each form
   adds its own block (AR-i: lines with their invoice / schedule; AR-ix: GIRO outcome `PT-35`).

**Workspace** (case basics shared by every form; form-specific actions are in each form's module)
- AR request case states (decision 4): **New**, **Work in progress**, **Awaiting requestor information**,
  **Closed complete**, **Closed incomplete**, **Cancelled**. AR sets the state with the **State dropdown** on AR-xi and AR-xvi also use **Assigned** (between New and Work in progress; AR-xi decision 9, D37); other forms never show it.
  the Details tab and **Save**; each change is journalled. **Substate** (only for Awaiting requestor
  information, optional): **Awaiting input**, **Awaiting comment**; cleared when the state changes; read-only
  for other states; AR only.
- **Assignment group** above *Assigned to*: one group, **Accounts Receivable**, set on every new case.
- Case actions: **Assign to me** (New → Work in progress) and **Save** only, on every form. Exception: AR-i
  had **Link to customer**, retired 2026-11-17 (D31: Link section on Details). *Request info*, *Reject*, *Link contract* and *Complete* are retired; AR posts
  the message to the requester as an additional comment. Nothing sets a closed state automatically.
- Activity stream with comments (visible on the portal), work notes (AR only) and system entries.

## ServiceNow mapping

| Item | Build |
|---|---|
| Portal catalogue | Service catalog category "AR forms" (`PT-14`) with 16 record producers (AR-i … AR-xvi) on `x_ar_request`; AR-ii … AR-xvi inactive until defined. Each producer sets `ar_form`. |
| General information | Variable set (`PT-30`) on every AR form producer: `requester_name`, `requester_email`, `department`, `department_sub_bu`, `cc_list`. The producer script copies `cc_list` to the case `watch_list`. |
| Case table | `x_ar_request`, field `ar_form` says which form raised it; `state` choices `new` New / `work_in_progress` Work in progress / `awaiting_requestor_info` Awaiting requestor information / `closed_complete` Closed complete / `closed_incomplete` Closed incomplete / `cancelled` Cancelled (State dropdown, editable by AR on open cases); `substate` (`awaiting_input` Awaiting input / `awaiting_comment` Awaiting comment; dependent on state = Awaiting requestor information); `assignment_group` → `sys_user_group` (Accounts Receivable, default); `assigned_to` (members of the group); journal fields `comments`, `work_notes`. Before-update business rule: journal a state change; clear `substate` unless state = Awaiting requestor information. |
| My requests | Portal list widget on `x_ar_request` where `opened_by = me` or `watch_list` contains me; CC'd cases tagged *CC*. |
| Ticket page | Standard ticket conversation widget (comments only), ticket fields widget, attachments. Business rule: requester comment while *Awaiting requestor information* → *Work in progress*, substate cleared. |
| ACL | Project team reads own cases; CC'd users (watch list) read the case and its comments; only the requester and AR edit. |
| Departments | 11 operational departments (`DEPARTMENTS` in `js/schema.js`); sub-BU list per department (mock until the client supplies it). |

## Out of scope / later

- AR-ii … AR-xvi content (each becomes its own module when defined).
- Automation after submission (assignment, notifications, SLAs): to be defined by the owner.
