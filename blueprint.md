# Bar-dash Blueprint

App for a bar or restaurant, built in three phases: **Personeelsplanner** (staff planner), **Reservations** (embeddable widget), and **Stock & tabs** (no payments).

_Version 4 — 2026-12-03 (one company, no locations). The diagrams are only in `diagrams/`, so there is one place to change them. Paste a `.mmd` file in [mermaid.live](https://mermaid.live) to see it._

---

## 1. Actors & roles

| Actor | Role in the code | Where | Can do |
|---|---|---|---|
| **Guest** | no login | Widget, email | Book via the widget, cancel via the email link |
| **Staff** | `user` | Web app (phone or desktop) + iPad for tabs | See own shifts and the team schedule (read-only), subscribe to own calendar, open/close tabs, report waste, count stock. Sick, time off and "can't make it" go to the manager in person, by phone, WhatsApp or email |
| **Manager** (also the owner) | `admin` | Dashboard | Everything in the bar: people, schedule, availability, company page, reservations, stock and the overviews |
| **Developer** | `developer` | Dashboard | Everything. Hidden from the others |

**Role vs. position**
- **Role** (`USER.role`) = what you may do in the app. What each role may do is in `shared/src/permissions.ts`.
- **Position** (`POSITION`) = what you do during a shift: bar, floor, kitchen, dishes… It belongs to the **shift**, so the same person can do Bar on Monday and Floor on Saturday.

---

## 2. Phases

One ERD for all phases: [`diagrams/01-erd.mmd`](diagrams/01-erd.mmd).

| # | Phase | Folder | Tables it adds |
|---|---|---|---|
| 1 | **Basis + Personeelsplanner** | [`diagrams/1-personeelsplanner/`](diagrams/1-personeelsplanner/) | COMPANY, USER, PASSWORD_TOKEN, POSITION, SCHEDULE_HOURS, SCHEDULE_EXCEPTION, SHIFT |
| 2 | **Reservations** | [`diagrams/2-reserveringen/`](diagrams/2-reserveringen/) | GUEST, RESOURCE_TYPE, RESOURCE, RESERVATION, RESERVATION_RESOURCE (+ contact and widget fields on COMPANY, + `resource_type_id` on the two hours tables) |
| 3 | **Stock & tabs** | [`diagrams/3-voorraad-en-tabs/`](diagrams/3-voorraad-en-tabs/) | PRODUCT, RECIPE_LINE, STOCK_ITEM, STOCK_MOVEMENT, STOCK_COUNT, STOCK_COUNT_LINE, TAB, TAB_LINE |

**Decided, but not in the ERD yet** (the older ERDs in `diagrams/_old/` show them):

| Phase | What | For |
|---|---|---|
| 1 | `USER.calendar_token` | the calendar link |
| 1 | SHIFT_CHANGE | the history of a shift |
| 2 | `RESOURCE_TYPE.icon` | the cards in Tables & games |
| 3 | CATEGORY, `PRODUCT.sort_order`, `PRODUCT.show_in_quick`, `TAB.number`, `pin_hash` (now on USER) | the iPad screens |

> Fields ending in `_by` (`created_by`, `opened_by`, …) all point to `USER`. Not every one of those lines is drawn.

---

## 3. Phase 1 · Basis + Personeelsplanner

- Every decision, with the reason: [`00-decisions.md`](diagrams/1-personeelsplanner/00-decisions.md). Later sections win over older ones.
- What a manager does: [`manager.mmd`](diagrams/1-personeelsplanner/manager.mmd)
- What an employee does: [`employee.mmd`](diagrams/1-personeelsplanner/employee.mmd)

### Rules

**Company page**
- One page: a card with the details and the positions on the left, the opening hours and exceptions on the right. You change things in a dialog. Every list that you click per row (Exceptions, Users) is the same table. Phase 2 adds Tables & games and Booking widget.
- Settings is only about yourself: language and appearance.

**Staff**
- Staff use the same web app as the manager. They only see the Schedule (own shifts + the team, read-only) and "Add to my calendar".
- Staff only see shifts of published weeks. No drafts, and no reasons why someone is off.

**Shifts**
- A shift always has a person. There are no open shifts.
- A week is a draft until the manager publishes it. That can't be undone, and from then on staff see every shift in it, also new ones.
- After publishing, every change is live right away. No email goes out until the manager clicks **Send updates**: then everyone whose week is different from their last email gets one. A deleted published shift becomes `cancelled`; drafts are really deleted.
- A shift belongs to the day it starts (Friday 18:00–02:00 is a Friday shift).
- The Schedule is one list of people, sorted by name. The colour of a shift shows the position, and the bottom row counts the people per position.

**Hours** (the bar and the staff use the same two tables)
- `SCHEDULE_HOURS` is the normal week, `SCHEDULE_EXCEPTION` is for certain dates. `user_id` empty = opening hours of the bar, filled = availability of that person.
- To know the hours on a date: look for an exception first. If there is one, it replaces the whole day. If not, use the normal week. No row for that weekday = closed or unavailable.
- An exception without times = closed or unavailable all day. With times = those hours. Never store only the difference ("1 hour less").
- All times are in `COMPANY.timezone`.
- Opening hours are public, but the reasons and notes of staff are not. So every query for the bar must ask for `user_id` empty.

**Availability**
- Each person has a normal week and exceptions (unavailable or other hours, with an optional reason from a list). It uses the same parts as the opening hours, with one row per person. A new person starts with "All day" on all seven days, so they are available until the manager changes it.
- Only the manager enters it. There are no requests and no approval.
- Availability never changes a shift. The planner only shows a warning, and the manager decides.
- "Mark sick" in a shift adds an exception with reason Sick for that day.
- Never ask or store medical information. Only managers see the reason and the note.

**Opening hours** (built in phase 1, reused in phase 2)
- One week + exceptions for the whole bar. The Week view shows the hours in the header of each day, the Day view makes the closed hours darker. A shift outside the opening hours is a warning, not a block.

**Emails**
- The app only sends email: an invite, and one kind of roster email with the person's whole week and what is different. Only **Send updates** sends it.
- No push, no WhatsApp integration, no in-app inbox, no shift reminders. Managers get no planner emails.

**Calendar (ICS)**
- Personal subscription link with a secret `USER.calendar_token`. It only has your own published shifts (4 weeks back to the future). UID = `SHIFT.id`, LAST-MODIFIED = `SHIFT.updated_at`, times in UTC.
- "Reset link" makes a new token. The link stops working when someone leaves.

---

## 4. Phase 2 · Reservations

- Status of a reservation: [`02-reservation-status.mmd`](diagrams/2-reserveringen/02-reservation-status.mmd)
- Journeys: [guest](diagrams/2-reserveringen/03-journey-guest.mmd), [staff](diagrams/2-reserveringen/04-journey-staff.mmd), [manager](diagrams/2-reserveringen/05-journey-manager.mmd)
- Which screen uses which table: [`07-touchpoints.mmd`](diagrams/2-reserveringen/07-touchpoints.mmd) (solid line = writes, dotted line = reads)

### Rules

- The guest picks a resource type, not a specific resource. The app assigns free resources. A manager can move them.
- Large groups can get several resources via `RESERVATION_RESOURCE` (only resources with `combinable = true`).
- A resource type can get its own opening hours (the kitchen can close before the bar). A type without its own rows uses the hours of the bar. An exception with an empty `resource_type_id` applies to the whole bar.
- Auto-confirm unless `party_size > approval_threshold`.
- No deposits, no payments.
- The guest cancels via `cancel_token`. To change a booking: cancel and book again.
- Resources are never deleted, only switched off (`active = false`).
- The widget needs no key: the web address already says which bar it is.

---

## 5. Phase 3 · Stock & tabs

- Status of a tab line: [`02-tab-status.mmd`](diagrams/3-voorraad-en-tabs/02-tab-status.mmd)
- Journeys: [staff](diagrams/3-voorraad-en-tabs/03-journey-staff.mmd), [manager](diagrams/3-voorraad-en-tabs/04-journey-manager.mmd)
- Which screen uses which table: [`06-touchpoints.mmd`](diagrams/3-voorraad-en-tabs/06-touchpoints.mmd) (solid line = writes, dotted line = reads)

| Table | Field | Values |
|---|---|---|
| `TAB` | `status` | `open` → `closed` / `cancelled` (an empty tab is cancelled) |
| `TAB_LINE` | `status` | `active` → `cancelled` |
| `STOCK_COUNT` | `status` | `open` → `completed` |

### Rules

**Stock**
- All quantities are stored in a base unit (ml, g, pcs).
- Current stock = `SUM(STOCK_MOVEMENT.quantity)` per stock item. Movements are never edited or deleted; mistakes are fixed with a counter-movement.
- A completed stock count creates one `count_adjustment` movement per item (counted − expected).

**Tabs**
- Every tap on the iPad is its own `TAB_LINE` (quantity 1). Stock is deducted **immediately** (one `sale` movement per recipe line).
- `TAB_LINE.price_per_unit` is a copy of the product price at that moment.
- Lines are never deleted, they are cancelled with a reason. Not made (Mis-tap, Guest doesn't want it) → `sale_reversal`. Made (Spilled, Broken, Sent back) → `waste`.
- "Closed" means "paid outside the app". The dashboard shows **Tab totals**, never "Revenue".

---

## 6. General

**One company**
- One bar per installation. `COMPANY` has exactly one row, and no other table has a `company_id`. A second bar gets its own copy of the app with its own database.

**Out of scope for v1**
- Planner: direct shift swaps, time tracking (clock in/out), breaks, contract hours and labour costs, staffing targets, a calendar feed for the whole bar.
- Planner, after the MVP: staff report sick, ask time off and "can't make it" in the app, claiming open shifts, push, WhatsApp, an in-app inbox, shift reminders (see decision 70).
- Stock: suppliers and purchase orders.
- Payments and deposits.

**Naming note**
- `user` is a reserved word in PostgreSQL. In the real database, use plural table names (`users`, `reservations`, …).
