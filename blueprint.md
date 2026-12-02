# Bar-dash Blueprint

App for bars and restaurants, built in three phases: **Personeelsplanner** (staff planner), **Reservations** (embeddable widget), and **Stock & tabs** (no payments).

_Version 3 — 2026-12-02 (MVP: no separate staff app, email only). Diagrams are split per phase in `diagrams/`. Every diagram below is a copy of a `.mmd` file there (paste it in [mermaid.live](https://mermaid.live))._

---

## 1. Actors & roles

| Actor | Logs in? | Where | Can do |
|---|---|---|---|
| **Guest** | No | Widget, email | Book via widget, cancel via email link |
| **Staff** | Yes | Same web app as the manager, role `staff` (phone or desktop) + iPad for tabs | See own shifts and the team schedule (read-only), fill in own availability (via the link the manager sends), subscribe to own calendar, open/close tabs, report waste, count stock. Sick, time off and "can't make it" go to the manager in person, by phone, WhatsApp or email |
| **Manager** | Yes | Dashboard (desktop) | Everything Staff can + build & publish schedule, enter availability and absences, find cover, approve large bookings, manage stock, products, resources and opening hours |
| **Owner** | Yes | Dashboard | Everything, on all locations + create locations, invite users, overview |

**Role vs. position**
- **Role** (`MEMBERSHIP.role`) = what you may do in the app: `owner`, `manager`, `staff`.
- **Position** (`POSITION`) = what you do during a shift: bar, floor, kitchen, dishes… `MEMBERSHIP_POSITION` says which positions a person can work.

One user can work at several locations, with a different role per location (via `MEMBERSHIP`).

---

## 2. Phases

| # | Phase | Folder | Tables it adds |
|---|---|---|---|
| 1 | **Basis + Personeelsplanner** | `diagrams/1-personeelsplanner/` | ORGANIZATION, LOCATION, USER, MEMBERSHIP, POSITION, MEMBERSHIP_POSITION, OPENING_HOURS, OPENING_EXCEPTION, SHIFT, SHIFT_CHANGE, AVAILABILITY, AVAILABILITY_REQUEST, AVAILABILITY_RESPONSE, ABSENCE, EMAIL_LOG |
| 2 | **Reservations** | `diagrams/2-reserveringen/` | GUEST, RESOURCE_TYPE, RESOURCE, RESERVATION, RESERVATION_RESOURCE (+ widget fields on LOCATION, + `resource_type_id` on the opening-hours tables) |
| 3 | **Stock & tabs** | `diagrams/3-voorraad-en-tabs/` | CATEGORY, PRODUCT, RECIPE_LINE, STOCK_ITEM, STOCK_MOVEMENT, STOCK_COUNT, STOCK_COUNT_LINE, TAB, TAB_LINE (+ `MEMBERSHIP.pin_hash`) |

Each phase ERD shows its own tables in full. Tables from an earlier phase are shown short, and a field that a later phase adds to an older table is marked **"NEW in phase N"** (that is a migration).

> Audit fields ending in `_by` (`created_by`, `updated_by`, `saved_by`, …) all point to `USER`. Not every one of those lines is drawn.

---

## 3. Phase 1 · Basis + Personeelsplanner

All 62 decisions from the grill session (2026-12-02) are in [`diagrams/1-personeelsplanner/00-decisions.md`](diagrams/1-personeelsplanner/00-decisions.md). Section N there (decisions 63–70) is the **MVP change**: no separate staff app, the manager enters absences and availability, and the app only sends email. The diagrams below already follow the MVP.

### 3.1 ERD

```mermaid
erDiagram
    %% Phase 1 · Basis + Personeelsplanner (MVP)
    %% Staff use the same web app with role "staff". The app only sends email.
    %% Audit fields ending in _by all point to USER (not every line is drawn).

    %% ---------- Tenancy & users ----------
    ORGANIZATION ||--o{ LOCATION : owns
    ORGANIZATION ||--o{ MEMBERSHIP : has
    ORGANIZATION ||--o{ POSITION : defines
    USER ||--o{ MEMBERSHIP : has
    LOCATION |o--o{ MEMBERSHIP : "scoped to"
    MEMBERSHIP ||--o{ MEMBERSHIP_POSITION : "can work as"
    POSITION ||--o{ MEMBERSHIP_POSITION : "worked by"

    %% ---------- Opening hours (made in phase 1, used by planner and reservations) ----------
    LOCATION ||--o{ OPENING_HOURS : "open during"
    LOCATION ||--o{ OPENING_EXCEPTION : "closed or different on"

    %% ---------- Planner ----------
    LOCATION ||--o{ SHIFT : schedules
    POSITION ||--o{ SHIFT : "filled as"
    USER |o--o{ SHIFT : works
    SHIFT ||--o{ SHIFT_CHANGE : "history of"
    USER ||--o{ AVAILABILITY : "is available"
    LOCATION ||--o{ AVAILABILITY_REQUEST : "asks for"
    AVAILABILITY_REQUEST ||--o{ AVAILABILITY_RESPONSE : "one per person"
    USER ||--o{ AVAILABILITY_RESPONSE : "gets a link"
    USER ||--o{ ABSENCE : "is absent"
    SHIFT |o--o{ ABSENCE : "about (cant_work / no_show)"
    ABSENCE |o--o{ SHIFT_CHANGE : causes

    %% ---------- Email ----------
    USER ||--o{ EMAIL_LOG : "is emailed"

    %% ======================================================
    ORGANIZATION {
        uuid id PK
        string name
        datetime created_at
    }

    LOCATION {
        uuid id PK
        uuid organization_id FK
        string name
        string address "also used as LOCATION in the ICS feed"
        string timezone "e.g. Europe/Amsterdam"
        datetime created_at
    }

    USER {
        uuid id PK
        string name
        string email UK
        string phone "for the Call buttons and the staff banner"
        string password_hash
        string calendar_token UK "secret part of the ICS subscription link"
        datetime created_at
    }

    MEMBERSHIP {
        uuid id PK
        uuid user_id FK
        uuid organization_id FK
        uuid location_id FK "null = all locations (owner)"
        string role "owner / manager / staff (staff = read-only + own availability)"
        string status "invited / active / disabled"
        string invite_token UK
        datetime created_at
    }

    OPENING_HOURS {
        uuid id PK
        uuid location_id FK
        int day_of_week "0 = Mon ... 6 = Sun"
        time open_time
        time close_time "earlier than open_time = next day"
    }

    OPENING_EXCEPTION {
        uuid id PK
        uuid location_id FK
        date exception_date
        boolean is_closed
        time open_time "used when not closed"
        time close_time
        string reason "Christmas / private party / tournament"
    }

    POSITION {
        uuid id PK
        uuid organization_id FK
        string name "Bar / Floor / Kitchen"
        string color
    }

    MEMBERSHIP_POSITION {
        uuid id PK
        uuid membership_id FK
        uuid position_id FK
    }

    SHIFT {
        uuid id PK "also the UID in the ICS feed"
        uuid location_id FK
        uuid position_id FK
        uuid user_id FK "null = open shift"
        datetime starts_at
        datetime ends_at "can be after midnight"
        string status "draft / published / cancelled"
        text notes
        uuid created_by FK
        datetime published_at
        datetime updated_at "LAST-MODIFIED in the ICS feed"
    }

    SHIFT_CHANGE {
        uuid id PK
        uuid shift_id FK
        string type "created / published / edited / assigned / released / cancelled"
        uuid from_user_id FK "who had the shift before"
        uuid to_user_id FK "who has it now"
        uuid absence_id FK "set when released because of an absence"
        string summary "e.g. 17:00-01:00 to 18:00-01:00"
        boolean emailed "was the person emailed?"
        uuid changed_by FK
        datetime created_at
    }

    AVAILABILITY {
        uuid id PK
        uuid user_id FK
        int day_of_week "0 = Mon ... 6 = Sun, null for a date row"
        date date "null for a weekly-pattern row"
        string status "available / partly / unavailable"
        time start_time "only for partly: available from"
        time end_time "only for partly: available until"
        string note
        uuid updated_by FK "the person (via the link) or a manager"
        datetime updated_at
    }

    AVAILABILITY_REQUEST {
        uuid id PK
        uuid location_id FK
        date week_start "Monday of the week"
        datetime deadline_at "soft: late answers still count"
        boolean send_reminder "email 24 h before the deadline"
        datetime reminder_sent_at
        uuid created_by FK
        datetime created_at
    }

    AVAILABILITY_RESPONSE {
        uuid id PK
        uuid availability_request_id FK
        uuid user_id FK
        string link_token UK "personal login link in the email, works until the deadline"
        datetime sent_at
        datetime opened_at "null = not opened yet"
        datetime saved_at "null = not filled in yet"
        uuid saved_by FK "the person, or a manager (told in person)"
        string note "e.g. exams, max 2 shifts"
    }

    ABSENCE {
        uuid id PK
        uuid user_id FK
        string type "time_off / sick / cant_work / no_show"
        uuid shift_id FK "only for cant_work and no_show"
        date start_date
        date end_date
        string reason "Holiday / Study / Personal / Other (never medical)"
        text note "only visible to managers"
        uuid created_by FK "always a manager in the MVP"
        datetime created_at
        datetime updated_at
    }

    EMAIL_LOG {
        uuid id PK
        uuid user_id FK "who got the email"
        uuid location_id FK
        string type "invite / availability_link / availability_reminder / schedule_published / shift_changed / shift_cancelled / shift_assigned / open_shift"
        string subject
        uuid shift_id FK "for shift emails"
        uuid availability_request_id FK "for availability emails"
        string status "sent / failed / bounced"
        string provider_id "id from the email service"
        uuid created_by FK "the manager who triggered it, null = automatic"
        datetime sent_at
    }
```

### 3.2 Status flows

**Shift**

```mermaid
stateDiagram-v2
    %% Life of a SHIFT (MVP). "Open" = user_id is empty. Only managers change shifts.
    [*] --> draft : manager creates (or "Copy last week")
    draft --> published : "Publish week" (people with shifts get an email)
    draft --> [*] : manager deletes (drafts are really deleted)

    state published {
        [*] --> assigned
        [*] --> open
        open --> assigned : manager assigns via Find cover (email on by default)
        assigned --> open : manager adds an absence with "Make these shifts open" / membership disabled
        assigned --> assigned : manager edits time or person (email on by default)
    }

    published --> cancelled : manager deletes a published shift (person gets an email)
    cancelled --> [*]
```

**Absence** (time off, sick, can't make it, no-show · entered by the manager)

```mermaid
stateDiagram-v2
    %% ABSENCE has no status field in the MVP: no requests, no approval.
    %% Staff tell the manager (in person, phone, WhatsApp or email); only a manager adds, edits or deletes.
    %% Upcoming / current / past simply follow from the dates.
    [*] --> upcoming : manager adds it (starts later, e.g. time off)
    [*] --> current : manager adds it (starts today, e.g. sick)
    upcoming --> current : start date is reached
    current --> current : manager changes the end date (better sooner, still sick)
    current --> past : end date has passed
    upcoming --> [*] : manager deletes it (plans changed)
    past --> [*]
    note right of current
        On save, "Make these shifts open"
        releases the person's shifts in the period.
        Shifts are never given back automatically.
    end note
```

### 3.3 Customer journeys

> Scores (1–5) are first estimates of how the step feels. Validate them with real staff.

```mermaid
journey
    title Staff member · first time (MVP · same web app, role staff)
    section Invite
      Gets an invite email from the manager, with the calendar link (Email): 4: Staff
      Sets a password and logs in (Web app): 3: Staff
    section Look around
      Sees own shifts and the team schedule, read-only (Web app on phone): 4: Staff
      Adds the schedule to own calendar via the subscribe link (Calendar app): 4: Staff
    section Weekly pattern
      Tells the manager the usual days, for example never on Tuesday (In person): 4: Staff
      Or fills in the weekly pattern via the link the manager sent (Web app): 4: Staff
```

```mermaid
journey
    title Staff member · a normal week (MVP)
    section Availability round
      Gets "Fill in your availability for week 51" with a personal link (Email): 4: Staff
      Or sees the link the manager posted in the team group (WhatsApp): 3: Staff
      Opens the link, is logged in, the week is filled in from the weekly pattern (Web app): 5: Staff
      Changes one day and adds a note like exams, max 2 shifts (Web app): 4: Staff
      Taps Save week 51 (Web app): 5: Staff
      Gets a reminder 24h before the deadline if not saved (Email): 3: Staff
      Or just tells the manager at the bar, the manager enters it (In person): 4: Staff
    section Schedule is out
      Gets "Your schedule for week 51 is out, 3 shifts" (Email): 5: Staff
      Sees the shifts in own calendar automatically (Calendar app): 5: Staff
      Looks at who else works that night in the team schedule (Web app): 4: Staff
    section Changes
      Gets "Shift changed, Thu 17.00 is now 18.00" (Email): 3: Staff
      Own calendar updates by itself (Calendar app): 4: Staff
```

```mermaid
journey
    title Staff member · can't make a shift (not sick)
    section Tell the manager
      Calls, sends a WhatsApp or tells the manager in person (Phone or WhatsApp): 3: Staff
      Gets a yes or no right away in the conversation (Phone or WhatsApp): 4: Staff
    section If yes
      The shift disappears from own schedule (Web app): 4: Staff
      The shift disappears from own calendar (Calendar app): 4: Staff
    section If no
      Stays scheduled, nothing changes in the app (Web app): 2: Staff
```

```mermaid
journey
    title Staff member · calls in sick
    section Report
      Calls or sends a WhatsApp to the manager (Phone or WhatsApp): 3: Staff
      Is not asked what is wrong (Phone): 5: Staff
      The shifts disappear from own schedule after the manager enters it (Web app): 4: Staff
      The shifts disappear from own calendar (Calendar app): 4: Staff
    section Recover
      Tells the manager when better or still sick (Phone or WhatsApp): 3: Staff
      Gets a shift back only if the manager assigns it again (Email): 3: Staff
```

```mermaid
journey
    title Staff member · asks for time off
    section Ask
      Asks the manager in person, by WhatsApp or by email (In person): 4: Staff
      The manager checks the planner and says yes or no (In person): 4: Staff
    section If yes
      The shift in that period disappears from own schedule (Web app): 4: Staff
      Time off shows as an all-day event in own calendar (Calendar app): 4: Staff
    section Change of plans
      Tells the manager, who deletes the time off (In person): 3: Staff
```

```mermaid
journey
    title Manager · plans a week (MVP)
    section Setup (once)
      Sets opening hours and closed days like Christmas (Dashboard): 4: Manager
    section Collect availability
      Taps Send availability link for week 51 with a deadline (Dashboard): 4: Manager
      Also pastes the link in the team group (WhatsApp): 4: Manager
      Enters what people said in person in Availability of a person (Dashboard): 3: Manager
      Sees 5 of 8 filled in, who opened the link and who did not (Dashboard): 4: Manager
      Taps Remind 3 now, or the reminder goes out 24h before (Dashboard and Email): 4: Manager
    section Build
      Copies last week as drafts (Dashboard): 5: Manager
      Sees closed days greyed out, shift times suggested from opening hours (Dashboard): 5: Manager
      Moves and adds shifts, sees hatched unavailability (Dashboard): 3: Manager
      Sees a clash warning, decides anyway (Dashboard): 4: Manager
    section Publish
      Publishes the week, people with shifts get an email (Dashboard and Email): 5: Manager
      Fills the last open shifts with Find cover, call and assign (Dashboard and Phone): 3: Manager
    section After publishing
      Changes a published shift, Email Lisa about the change is on (Dashboard): 3: Manager
      Deletes a published shift, the person gets an email (Dashboard): 3: Manager
      Marks a no-show the next day (Dashboard): 2: Manager
```

```mermaid
journey
    title Manager · someone can't work (MVP · staff tell the manager, the manager enters it)
    section Sick call
      Tom calls or sends a WhatsApp, he is sick (Phone or WhatsApp): 2: Manager
      Adds absence Sick, today until Wed, Make these shifts open (Dashboard): 4: Manager
      Sees the alert, 2 Bar shifts are open, one starts in 2 hours (Dashboard): 2: Manager
      Opens Find cover, sees who can work Bar and is free (Dashboard): 4: Manager
      Calls Sanne, she says yes, taps Assign, she gets an email (Phone, Dashboard and Email): 4: Manager
      Or emails everyone who fits and waits for a call back (Email): 3: Manager
    section Better sooner or still sick
      Tom calls again, the manager changes the end date (Dashboard): 4: Manager
    section Can't make it
      Lisa sends a WhatsApp, she can't make Friday, exam (WhatsApp): 3: Manager
      Says yes, adds absence Can't work on that shift (Dashboard): 4: Manager
      Finds cover the same way (Dashboard and Phone): 3: Manager
    section Time off
      Lisa asks for 22 to 28 Dec at the bar (In person): 4: Manager
      Checks the planner, says yes, adds absence Time off (Dashboard): 4: Manager
```

```mermaid
journey
    title Owner · sets up the team and watches the planner
    section Setup
      Creates the organization and locations (Dashboard): 4: Owner
      Creates positions like Bar, Floor, Kitchen (Dashboard): 4: Owner
      Invites managers and staff, picks their role and positions (Dashboard and Email): 4: Owner
    section Overview
      Switches between locations (Dashboard): 5: Owner
      Sees open shifts, sick days this month and no-shows (Dashboard): 4: Owner
```

### 3.4 Scenario flows (who gets what, on which channel)

```mermaid
sequenceDiagram
    title Collecting availability for a week (MVP)
    actor M as Manager
    participant D as Dashboard
    participant A as Bar Dash (server)
    actor St as Staff member
    participant W as Web app (role staff)

    M->>D: Send availability link (week 51, deadline Sun 6 Dec 23.59)
    D->>A: AVAILABILITY_REQUEST + one AVAILABILITY_RESPONSE per person (link_token)
    A-->>St: Email "Fill in your availability for week 51" with a personal link (EMAIL_LOG)
    opt the manager also uses WhatsApp
        M->>D: Copy link for WhatsApp
        M-->>St: pastes it in the team group (general link, normal login)
    end
    St->>W: opens the personal link (the token logs in)
    W->>A: set opened_at, read weekly pattern + date rows (AVAILABILITY)
    A-->>W: week 51 filled in from the weekly pattern
    St->>W: Friday to "No", adds a note, Save week 51
    W->>A: date rows in AVAILABILITY (updated_by = staff) + saved_at
    A-->>D: "5 of 8 filled in"

    opt someone tells the manager in person
        St->>M: "I can't on Tuesdays this month"
        M->>D: Availability of a person, change it, Save
        D->>A: AVAILABILITY (updated_by = manager), saved_by = manager
    end

    Note over A: 24 hours before the deadline (if the box was ticked)
    A-->>St: reminder email to people who did not save yet
    Note over A: after the deadline answers still count, marked late
```

```mermaid
sequenceDiagram
    title Publishing a week and changing a published shift (MVP)
    actor M as Manager
    participant D as Dashboard
    participant A as Bar Dash (server)
    actor St as Staff member
    participant C as Calendar app

    M->>D: Publish week 49
    D->>A: SHIFT draft to published + SHIFT_CHANGE "published"
    A-->>St: Email "Your schedule for week 49 is out, 3 shifts" (only people with shifts)
    C->>A: refresh subscription link (calendar_token)
    A-->>C: ICS with the new shifts

    M->>D: change Thu 17.00 to 18.00, "Email Lisa about the change" on
    D->>A: update SHIFT (updated_at) + SHIFT_CHANGE "edited" (emailed = true)
    A-->>St: Email "Shift changed: Thu 3 Dec" (old and new time)
    C->>A: next refresh
    A-->>C: ICS with the changed time

    M->>D: delete a published shift
    D->>A: SHIFT status to cancelled + SHIFT_CHANGE "cancelled"
    A-->>St: Email "Your shift Sat 18.00 is cancelled"
    C->>A: next refresh
    A-->>C: ICS without that shift
```

```mermaid
sequenceDiagram
    title Open shift: the manager finds cover (staff can't claim in the MVP)
    actor M as Manager
    participant D as Dashboard
    participant A as Bar Dash (server)
    actor S1 as Sanne (staff)
    actor S2 as Mehmet (staff)

    M->>D: Find cover on Tue 1 Dec 12.00 Bar
    D->>A: who fits?
    Note over A: fits = can work Bar (MEMBERSHIP_POSITION),<br/>available (AVAILABILITY), not absent (ABSENCE),<br/>no overlapping SHIFT
    A-->>D: "Can work Bar and are free · 2" and "Not possible · 4" with the reason
    alt someone says yes on the phone
        M->>S1: Call (USER.phone)
        S1-->>M: "Yes, I'll come"
        M->>D: Assign Sanne ("Email the person I assign" on)
        D->>A: SHIFT.user_id = Sanne + SHIFT_CHANGE "assigned"
        A-->>S1: Email "You work Tue 1 Dec 12.00 Bar" (in her calendar on next refresh)
    else nobody picks up
        M->>D: Email 2 people
        A-->>S1: Email "Open shift Tue 12.00 Bar. Can you work? Call Mark."
        A-->>S2: same email
        S2->>M: calls back
        M->>D: Assign Mehmet
        A-->>S2: Email "You work Tue 1 Dec 12.00 Bar"
    end
```

```mermaid
sequenceDiagram
    title Can't make it (not sick, MVP)
    actor L as Lisa (staff)
    actor M as Manager
    participant D as Dashboard
    participant A as Bar Dash (server)

    L->>M: WhatsApp "I can't make Fri 18.00, I have an exam"
    alt the manager says yes
        M-->>L: "OK, I'll find someone"
        M->>D: Add absence, Can't work, Fri 4 Dec, Make these shifts open
        D->>A: ABSENCE type cant_work (shift_id, created_by = manager)
        A->>A: SHIFT.user_id empty + SHIFT_CHANGE "released"
        Note over L: the shift leaves Lisa's schedule and calendar
        M->>D: Find cover (see the open shift flow)
    else the manager says no
        M-->>L: "Sorry, we are short that night"
        Note over A: nothing changes in the app
    end
```

```mermaid
sequenceDiagram
    title Calling in sick (MVP · the manager enters it)
    actor T as Tom (staff)
    actor M as Manager
    participant D as Dashboard
    participant A as Bar Dash (server)
    actor O as Staff who fit

    T->>M: phone call or WhatsApp "I'm sick" (never ask what is wrong)
    M->>D: Add absence, Sick, today until Wed 2, Make these shifts open
    D->>A: ABSENCE type sick (created_by = manager)
    A->>A: every shift of Tom in that period: user_id empty + SHIFT_CHANGE "released"
    A-->>D: alert "Tom Bakker is sick, 2 Bar shifts are open" + Find cover
    M->>D: Find cover
    M->>O: calls someone who fits
    O-->>M: "Yes"
    M->>D: Assign (Email the person I assign on)
    A-->>O: Email "You work today 12.00 Bar"

    alt Tom is better sooner
        T->>M: "I'm better"
        M->>D: end date to today
        Note over A: released shifts are not given back automatically
    else Tom is still sick
        T->>M: "Still sick tomorrow"
        M->>D: move the end date (Make these shifts open again)
    end
```

```mermaid
sequenceDiagram
    title Time off (MVP · asked in person, entered by the manager)
    actor L as Lisa (staff)
    actor M as Manager
    participant D as Dashboard
    participant A as Bar Dash (server)
    participant C as Lisa's calendar

    L->>M: "Can I have 22 to 28 Dec off?" (in person, WhatsApp or email)
    M->>D: checks the planner for that week
    alt yes
        M-->>L: "Yes"
        M->>D: Add absence, Time off, 22 to 28 Dec, reason Holiday
        D->>A: read Lisa's shifts in that period
        A-->>D: "Shifts in this period · 1 · becomes open"
        M->>D: Add absence (Make these shifts open is on)
        D->>A: ABSENCE type time_off + SHIFT released + SHIFT_CHANGE
        C->>A: next refresh
        A-->>C: all-day "Time off" event, the shift is gone
    else no
        M-->>L: "Sorry, that week is too busy"
    end
    opt Lisa changes her mind
        L->>M: "I don't need it anymore"
        M->>D: delete the absence (shifts are not given back automatically)
    end
```

```mermaid
sequenceDiagram
    title Roster in your own calendar (ICS)
    actor St as Staff member
    participant W as Web app (role staff)
    participant A as Bar Dash (server)
    participant C as Calendar app (Apple / Google / Outlook)

    Note over St: the invite email already has the link
    St->>W: Schedule, Add to my calendar
    W->>A: get or create USER.calendar_token
    A-->>W: webcal://(our domain)/cal/abc123.ics
    St->>C: Subscribe in Calendar (one tap on iPhone, paste the link in Google)
    loop every refresh (Apple within an hour, Google up to 24 h)
        C->>A: GET /cal/abc123.ics (no login, the token is the key)
        A->>A: own published shifts (4 weeks back to the future) + time off
        A-->>C: VEVENT per shift (UID = SHIFT.id, LAST-MODIFIED = updated_at)
    end
    Note over C: cancelled shifts are left out, so they disappear
    opt link shared by accident
        St->>W: Reset link
        W->>A: new calendar_token
        A-->>C: the old link returns nothing
    end
    opt Download .ics
        St->>W: Download .ics
        A-->>St: one-time file (does not update)
    end
```

### 3.5 Emails (the only messages the app sends in the MVP)

```mermaid
flowchart LR
    %% MVP: the app only sends email. No push, no WhatsApp, no in-app inbox, no shift reminders.
    %% Every email is logged in EMAIL_LOG. S = staff, M = manager.
    %% Managers and the owner get no planner emails: staff contact them directly, the dashboard shows the rest.

    subgraph A["EMAIL · automatic"]
        direction TB
        A1["S · Invite: set password + calendar link"]
        A2["S · Availability reminder, 24 h before the deadline (if ticked)"]
        A1 ~~~ A2
    end

    subgraph B["EMAIL · after a manager action"]
        direction TB
        B1["S · Fill in your availability (personal link)"]
        B2["S · Your schedule for week N is out (only people with shifts)"]
        B3["S · Shift changed (checkbox, on by default)"]
        B4["S · Shift cancelled"]
        B5["S · You work ... (Assign in Find cover)"]
        B6["S · Open shift, call your manager if you can (optional)"]
        B7["S · Remind now (availability)"]
        B1 ~~~ B2 ~~~ B3 ~~~ B4 ~~~ B5 ~~~ B6 ~~~ B7
    end

    subgraph C["NOT IN THE APP · in person, phone, WhatsApp or email"]
        direction TB
        C1["S to M · I'm sick / I'm better / still sick"]
        C2["S to M · I can't make a shift"]
        C3["S to M · Can I have time off?"]
        C4["M to S · Availability link pasted in the team group"]
        C5["M to S · Calls to find cover"]
        C1 ~~~ C2 ~~~ C3 ~~~ C4 ~~~ C5
    end

    A ~~~ B ~~~ C
```

### 3.6 Touchpoints → tables

**Solid line = writes**, **dotted line = reads**.

```mermaid
flowchart LR
    subgraph Staff["Staff (same web app, role staff, desktop or phone)"]
        P1["Schedule: own shifts + team, read-only"]
        P2["Availability: week + weekly pattern"]
        P3["Add to my calendar: link, download, reset"]
        P4["Calendar app (ICS feed)"]
        P5["Personal link in the email (logs in)"]
    end
    subgraph Manager["Manager (dashboard)"]
        M1["Schedule editor (drafts, copy week)"]
        M2["Publish week / changes with email"]
        M3["Send availability link + answers"]
        M4["Availability of a person"]
        M5["Add absence: sick, time off, can't work, no-show"]
        M6["Find cover: call + assign"]
        M7["Opening hours and closed days"]
    end
    subgraph Owner["Owner (dashboard)"]
        O1["Organization, locations, positions"]
        O2["Invite users, role + positions"]
        O3["Planner overview"]
    end

    US[(USER)]
    ME[(MEMBERSHIP)]
    MP[(MEMBERSHIP_POSITION)]
    PO[(POSITION)]
    SH[(SHIFT)]
    SC[(SHIFT_CHANGE)]
    AV[(AVAILABILITY)]
    AR[(AVAILABILITY_REQUEST)]
    AS[(AVAILABILITY_RESPONSE)]
    AB[(ABSENCE)]
    EL[(EMAIL_LOG)]
    OH[(OPENING_HOURS)]
    OE[(OPENING_EXCEPTION)]

    P1 -.-> SH
    P2 --> AV
    P2 --> AS
    P2 -.-> SH
    P3 --> US
    P4 -.-> US
    P4 -.-> SH
    P4 -.-> AB
    P5 --> AS

    M1 --> SH
    M1 -.-> PO
    M1 -.-> MP
    M1 -.-> AV
    M1 -.-> AB
    M1 -.-> OH
    M1 -.-> OE
    M2 --> SH
    M2 --> SC
    M2 --> EL
    M3 --> AR
    M3 --> AS
    M3 --> EL
    M4 --> AV
    M4 --> AS
    M5 --> AB
    M5 --> SH
    M5 --> SC
    M6 -.-> MP
    M6 -.-> AV
    M6 -.-> AB
    M6 --> SH
    M6 --> SC
    M6 --> EL
    M7 --> OH
    M7 --> OE

    O1 --> PO
    O2 --> US
    O2 --> ME
    O2 --> MP
    O2 --> EL
    O3 -.-> SH
    O3 -.-> AB
```

### 3.7 Rules

**Staff role**
- Staff use the same web app as the manager. The role `staff` only shows: Schedule (own shifts + the team, read-only), Availability (only their own) and "Add to my calendar". On a phone the same pages are responsive.
- Staff only see `published` shifts. No drafts, no open shifts, no reasons why someone is off.
- Every staff page shows "Can't make a shift, or sick? Call or WhatsApp" with the manager's name and phone number.

**Shifts**
- Shifts are `draft` until the manager publishes the week.
- After publishing, every change is live right away. The person gets an email (checkbox "Email Lisa about the change", on by default). A deleted published shift becomes `cancelled`; drafts are really deleted.
- Every change is logged in `SHIFT_CHANGE` (like the stock logbook).
- A shift belongs to the day it starts (18:00–02:00 is a Friday shift).

**Open shifts**
- An open shift (`user_id = null`) is filled **only by the manager**, with "Find cover". Staff can't claim shifts in the MVP.
- Find cover lists who fits (right position, available, not absent, no overlapping shift) with Call and Assign, and who doesn't, with the reason. Optional: email everyone who fits ("call your manager if you can").
- Clashes with availability or absence are only a **warning** for the manager.

**Availability**
- Weekly pattern + date rows in `AVAILABILITY`. A date row wins over the weekday row. No row = available.
- The manager either enters it ("Availability of a person") or uses "Send availability link": one `AVAILABILITY_REQUEST` per week with a deadline, one `AVAILABILITY_RESPONSE` per person with a personal `link_token`. The emailed link logs the person in until the deadline. The deadline is soft (late answers count, marked late).
- Availability never changes a published shift.

**Absence**
- Staff tell the manager (in person, phone, WhatsApp or email). Only the manager adds, changes or deletes an `ABSENCE`. There are no requests and no approval.
- "Make these shifts open" (on by default) releases the person's shifts in that period. Shifts are not given back when someone is better early.
- Never ask or store medical information. The note is only visible to managers.

**Opening hours** (built in phase 1, reused in phase 2)
- One week grid + exceptions per location. Closed days are greyed out in the planner, and "Add shift" suggests times from the opening hours. A shift on a closed day is a warning, not a block.

**Emails**
- The app only sends email, and logs each one in `EMAIL_LOG`: invite, availability link + reminder, schedule published (only people with shifts), shift changed / cancelled, "you work …" after Assign, and the optional open-shift email.
- No push, no WhatsApp integration, no in-app inbox, no shift reminders. Managers get no planner emails; the dashboard shows everything.

**Calendar (ICS)**
- Personal subscription link with a secret `USER.calendar_token`. Contains own published shifts (4 weeks back to the future) and time off. UID = `SHIFT.id`, LAST-MODIFIED = `SHIFT.updated_at`, times in UTC.
- "Reset link" makes a new token. A disabled membership gets an empty feed.

---

## 4. Phase 2 · Reservations

### 4.1 ERD

```mermaid
erDiagram
    %% Phase 2 · Reservations
    %% Tables from phase 1 are shown short (only the fields this phase uses).
    %% Fields marked "NEW in phase 2" are added to an existing table in this phase.

    %% ---------- From phase 1 ----------
    ORGANIZATION ||--o{ LOCATION : owns
    ORGANIZATION ||--o{ GUEST : knows
    LOCATION ||--o{ OPENING_HOURS : "open during"
    LOCATION ||--o{ OPENING_EXCEPTION : has

    %% ---------- Reservations ----------
    LOCATION ||--o{ RESOURCE_TYPE : offers
    RESOURCE_TYPE ||--o{ RESOURCE : contains
    RESOURCE_TYPE |o--o{ OPENING_HOURS : "own hours (optional)"
    RESOURCE_TYPE |o--o{ OPENING_EXCEPTION : "limited to"
    LOCATION ||--o{ RESERVATION : receives
    GUEST |o--o{ RESERVATION : makes
    RESOURCE_TYPE ||--o{ RESERVATION : "booked as"
    RESERVATION ||--o{ RESERVATION_RESOURCE : "assigned to"
    RESOURCE ||--o{ RESERVATION_RESOURCE : "used in"
    USER |o--o{ RESERVATION : "creates (phone / walk-in)"

    %% ======================================================
    ORGANIZATION {
        uuid id PK
        string name
    }

    USER {
        uuid id PK
        string name
    }

    LOCATION {
        uuid id PK
        uuid organization_id FK
        string name
        string address
        string timezone "e.g. Europe/Amsterdam"
        string phone "NEW in phase 2: shown in widget and emails"
        string email "NEW in phase 2: reply-to for guest emails"
        string logo_url "NEW in phase 2"
        string widget_key UK "NEW in phase 2: public key to embed the widget"
        string widget_color "NEW in phase 2: button color in the widget"
        int booking_window_days "NEW in phase 2: book up to X days ahead"
        int min_notice_min "NEW in phase 2: last booking X min before start"
        int cancel_deadline_hours "NEW in phase 2: guest can cancel until X h before"
    }

    GUEST {
        uuid id PK
        uuid organization_id FK
        string name
        string email "used to recognise returning guests"
        string phone
        text notes
        datetime anonymized_at "GDPR: set when personal data is wiped"
        datetime created_at
    }

    RESOURCE_TYPE {
        uuid id PK
        uuid location_id FK
        string name "Dining table / Pool table / Darts / Karaoke room"
        string icon "lucide icon name"
        string booking_mode "per_person / per_resource"
        int default_duration_min
        int slot_interval_min "15 / 30 / 60"
        int min_party_size
        int max_party_size
        int approval_threshold "party size above this needs manager approval"
        boolean active
    }

    RESOURCE {
        uuid id PK
        uuid resource_type_id FK
        string name "Table 4 / Pool table 1"
        int min_capacity
        int max_capacity
        boolean combinable "can be joined with other resources"
        boolean active "never deleted, only switched off"
    }

    OPENING_HOURS {
        uuid id PK
        uuid location_id FK "from phase 1"
        uuid resource_type_id FK "NEW in phase 2: null = whole location"
        int day_of_week "0 = Mon ... 6 = Sun"
        time open_time
        time close_time "earlier than open_time = next day"
    }

    OPENING_EXCEPTION {
        uuid id PK
        uuid location_id FK
        uuid resource_type_id FK "NEW in phase 2: null = whole location"
        date exception_date
        boolean is_closed
        time open_time "used when not closed"
        time close_time
        string reason "Christmas / private party / tournament"
    }

    RESERVATION {
        uuid id PK
        uuid location_id FK
        uuid guest_id FK "null for anonymous walk-in"
        uuid resource_type_id FK
        int party_size
        datetime starts_at
        datetime ends_at
        string status "requested / confirmed / declined / arrived / completed / cancelled / no_show"
        string source "widget / phone / walk_in"
        string cancel_token UK "secret link for the guest"
        text notes
        datetime reminder_sent_at
        uuid created_by FK "null when booked via widget"
        datetime created_at
    }

    RESERVATION_RESOURCE {
        uuid id PK
        uuid reservation_id FK
        uuid resource_id FK
    }
```

### 4.2 Reservation status flow

```mermaid
stateDiagram-v2
    [*] --> requested : party size above approval_threshold
    [*] --> confirmed : otherwise (auto)
    requested --> confirmed : manager approves
    requested --> declined : manager declines
    confirmed --> arrived : staff marks arrival
    confirmed --> cancelled : guest (link) or staff
    confirmed --> no_show : staff
    arrived --> completed
    declined --> [*]
    cancelled --> [*]
    no_show --> [*]
    completed --> [*]
```

### 4.3 Customer journeys

```mermaid
journey
    title Guest books a table or game and visits
    section Discover
      Finds the bar website (Website): 4: Guest
    section Book
      Picks type, date, time and party size (Widget): 4: Guest
      Enters name, email and phone (Widget): 3: Guest
      Sees Confirmed or Requested (Widget): 5: Guest
    section Confirm
      Receives confirmation email with cancel link (Email): 5: Guest
      Receives reminder 24h before (Email): 4: Guest
    section Visit
      Arrives, staff marks Arrived (Web app): 5: Guest, Staff
      Orders, items go on a tab (Web app): 5: Guest, Staff
    section Leave
      Pays outside the app, tab is closed (POS / card): 4: Guest, Staff
    section Alternative
      Cancels via link in email (Cancel page): 3: Guest
```

```mermaid
journey
    title Staff member handles reservations during a shift
    section During shift
      Views today's reservations (Web app): 4: Staff
      Marks guest as Arrived (Web app): 5: Staff
```

```mermaid
journey
    title Manager runs reservations
    section Setup
      Manages resource types and resources (Dashboard): 3: Manager
      Gives a resource type its own hours, e.g. kitchen closes at 22.00 (Dashboard): 3: Manager
      Sets booking widget rules and color (Dashboard): 4: Manager
    section Daily
      Approves or declines large groups (Dashboard): 4: Manager
      Moves reservations between resources (Dashboard): 3: Manager
      Adds phone or walk-in booking (Dashboard): 4: Manager
      Marks no-shows (Dashboard): 3: Manager
```

```mermaid
journey
    title Owner sets up and monitors reservations
    section Setup
      Fills in company info and logo (Dashboard): 4: Owner
      Copies the widget code to the website (Dashboard): 3: Owner
    section Overview
      Views reservations and occupancy per location (Dashboard): 5: Owner
```

### 4.4 Touchpoints → tables

```mermaid
flowchart LR
    subgraph Guest
        W1["Widget: pick type, date, time"]
        W2["Widget: enter details and book"]
        E1["Email: confirmation"]
        E2["Email: reminder 24h"]
        C1["Cancel page (token link)"]
    end
    subgraph Staff_and_Manager["Staff / Manager"]
        S1["Today's reservations, mark arrived"]
        M1["Approve, move, phone or walk-in booking"]
        M2["Tables & games, opening hours, widget settings"]
    end
    subgraph Owner
        O1["Overview: reservations and occupancy"]
    end

    LOC[(LOCATION)]
    RT[(RESOURCE_TYPE)]
    RS[(RESOURCE)]
    OH[(OPENING_HOURS)]
    OE[(OPENING_EXCEPTION)]
    G[(GUEST)]
    R[(RESERVATION)]
    RR[(RESERVATION_RESOURCE)]

    W1 -.-> LOC
    W1 -.-> RT
    W1 -.-> OH
    W1 -.-> OE
    W1 -.-> RS
    W1 -.-> RR
    W2 --> G
    W2 --> R
    W2 --> RR
    E1 -.-> R
    E2 --> R
    C1 --> R
    S1 --> R
    M1 --> R
    M1 --> RR
    M1 --> G
    M2 --> RT
    M2 --> RS
    M2 --> OH
    M2 --> OE
    M2 --> LOC
    O1 -.-> R
    O1 -.-> RR
```

### 4.5 Rules

- The guest picks a resource type, not a specific resource. The app assigns free resources. A manager can move them.
- Large groups can get several resources via `RESERVATION_RESOURCE` (only resources with `combinable = true`).
- Opening hours come from phase 1 (per location). A resource type can get its own hours (the kitchen can close before the bar); a type without its own rows uses the location hours. An exception with an empty `resource_type_id` applies to the whole location.
- Auto-confirm unless `party_size > approval_threshold`.
- No deposits, no payments.
- The guest cancels via `cancel_token`. To change a booking: cancel and book again.
- Resources are never deleted, only switched off (`active = false`).

---

## 5. Phase 3 · Stock & tabs

### 5.1 ERD

```mermaid
erDiagram
    %% Phase 3 · Stock & tabs
    %% Tables from phase 1 and 2 are shown short (only the fields this phase uses).
    %% Fields marked "NEW in phase 3" are added to an existing table in this phase.

    %% ---------- From phase 1 and 2 ----------
    USER ||--o{ MEMBERSHIP : has
    LOCATION |o--o{ MEMBERSHIP : "scoped to"

    %% ---------- Stock ----------
    LOCATION ||--o{ STOCK_ITEM : stocks
    LOCATION ||--o{ CATEGORY : groups
    CATEGORY ||--o{ PRODUCT : contains
    LOCATION ||--o{ PRODUCT : sells
    PRODUCT ||--o{ RECIPE_LINE : "made of"
    STOCK_ITEM ||--o{ RECIPE_LINE : "used in"
    STOCK_ITEM ||--o{ STOCK_MOVEMENT : "changed by"
    USER ||--o{ STOCK_MOVEMENT : records
    LOCATION ||--o{ STOCK_COUNT : holds
    STOCK_COUNT ||--o{ STOCK_COUNT_LINE : contains
    STOCK_ITEM ||--o{ STOCK_COUNT_LINE : "counted in"
    STOCK_COUNT |o--o{ STOCK_MOVEMENT : causes

    %% ---------- Tabs ----------
    LOCATION ||--o{ TAB : has
    RESOURCE |o--o{ TAB : "seated at"
    RESERVATION |o--o{ TAB : "belongs to"
    USER ||--o{ TAB : opens
    TAB ||--o{ TAB_LINE : contains
    PRODUCT ||--o{ TAB_LINE : "ordered as"
    USER ||--o{ TAB_LINE : adds
    TAB_LINE |o--o{ STOCK_MOVEMENT : causes

    %% ======================================================
    LOCATION {
        uuid id PK
        string name
    }

    USER {
        uuid id PK
        string name
    }

    MEMBERSHIP {
        uuid id PK
        uuid user_id FK
        uuid location_id FK
        string role
        string pin_hash "NEW in phase 3: 4-digit PIN for the shared iPad"
    }

    RESOURCE {
        uuid id PK
        string name "from phase 2"
    }

    RESERVATION {
        uuid id PK
        string status "from phase 2"
    }

    STOCK_ITEM {
        uuid id PK
        uuid location_id FK
        string name "Gin / Tonic / Beer keg"
        string unit "ml / g / pcs (base unit)"
        decimal minimum_quantity "low-stock warning below this"
        decimal cost_per_unit "purchase price per base unit"
        boolean active
    }

    CATEGORY {
        uuid id PK
        uuid location_id FK
        string name "Beer / Wine / Soft drinks / Games"
        string color "tile color on the iPad"
        int sort_order
    }

    PRODUCT {
        uuid id PK
        uuid location_id FK
        uuid category_id FK
        string name "Gin-tonic / Beer / Pool per hour"
        decimal price
        int sort_order "position in the iPad grid"
        boolean show_in_quick "shown on the Quick tab"
        boolean active
    }

    RECIPE_LINE {
        uuid id PK
        uuid product_id FK
        uuid stock_item_id FK
        decimal quantity "in the stock item's base unit"
    }

    STOCK_MOVEMENT {
        uuid id PK
        uuid stock_item_id FK
        string type "delivery / sale / sale_reversal / waste / count_adjustment / correction"
        decimal quantity "positive = in, negative = out"
        uuid user_id FK
        uuid tab_line_id FK "set for sale / sale_reversal / waste from a cancelled line"
        uuid stock_count_id FK "set for count_adjustment"
        string note "e.g. bottle broken"
        datetime created_at
    }

    STOCK_COUNT {
        uuid id PK
        uuid location_id FK
        string status "open / completed"
        uuid started_by FK
        datetime started_at
        datetime completed_at
    }

    STOCK_COUNT_LINE {
        uuid id PK
        uuid stock_count_id FK
        uuid stock_item_id FK
        decimal expected_quantity "snapshot: sum of movements"
        decimal counted_quantity
    }

    TAB {
        uuid id PK
        uuid location_id FK
        int number "Tab 12: per location, restarts every day"
        string name "Jan / Group at pool 2 (optional)"
        uuid resource_id FK "optional"
        uuid reservation_id FK "optional"
        string status "open / closed / cancelled"
        uuid opened_by FK
        uuid closed_by FK
        datetime opened_at
        datetime closed_at
    }

    TAB_LINE {
        uuid id PK
        uuid tab_id FK
        uuid product_id FK
        int quantity "always 1: every tap is its own line"
        decimal price_per_unit "copied from PRODUCT at time of adding"
        string status "active / cancelled"
        uuid added_by FK
        datetime added_at
        uuid cancelled_by FK
        string cancel_reason "mis_tap / not_wanted / spilled / broken / sent_back"
        datetime cancelled_at
    }
```

### 5.2 Tab line status

```mermaid
stateDiagram-v2
    %% What happens to a TAB_LINE and to stock
    [*] --> active : staff taps a product (sale movement)
    active --> cancelled_not_made : Undo (10 s) / Mis-tap / Guest doesn't want it
    active --> cancelled_made : Spilled / Broken / Sent back
    cancelled_not_made --> [*] : sale_reversal movement (stock back)
    cancelled_made --> [*] : waste movement (stock stays gone)
    active --> [*] : tab closed ("Has the guest paid?")
```

| Table | Field | Values |
|---|---|---|
| `TAB` | `status` | `open` → `closed` / `cancelled` (an empty tab is cancelled) |
| `TAB_LINE` | `status` | `active` → `cancelled` |
| `STOCK_COUNT` | `status` | `open` → `completed` |

### 5.3 Customer journeys

```mermaid
journey
    title Staff member uses tabs and counts stock
    section During shift
      Unlocks the iPad with own PIN (iPad): 4: Staff
      Opens a tab (iPad): 5: Staff
      Adds products to a tab (iPad): 5: Staff
      Cancels a wrong line with reason (iPad): 3: Staff
      Closes the tab after payment (iPad): 4: Staff
      Reports waste (iPad): 3: Staff
    section End of shift
      Counts stock when a count is open (Web app): 2: Staff
```

```mermaid
journey
    title Manager runs stock
    section Stock
      Books in a delivery (Dashboard): 3: Manager
      Starts and completes a stock count (Dashboard): 2: Manager
      Sees low-stock warnings (Dashboard): 5: Manager
    section Setup
      Manages products, recipes and stock items (Dashboard): 2: Manager
      Rearranges the iPad grid with manager PIN (iPad): 4: Manager
```

```mermaid
journey
    title Owner monitors tabs and stock
    section Overview
      Views tab totals per day (Dashboard): 5: Owner
      Views waste in euros (Dashboard): 4: Owner
      Views low stock (Dashboard): 4: Owner
```

### 5.4 Touchpoints → tables

```mermaid
flowchart LR
    subgraph Staff
        T0["iPad: unlock with PIN"]
        T1["Open tab"]
        T2["Add product to tab"]
        T3["Cancel tab line"]
        T4["Close tab"]
        T5["Report waste"]
        T6["Count stock"]
    end
    subgraph Manager
        K1["Book in delivery"]
        K2["Start / complete stock count"]
        K3["Low-stock warnings"]
        K4["Menu, categories, recipes, stock items"]
        K5["iPad: edit grid (manager PIN)"]
    end
    subgraph Owner
        O1["Overview: tab totals, waste, low stock"]
    end

    ME[(MEMBERSHIP)]
    TABS[(TAB)]
    TL[(TAB_LINE)]
    CAT[(CATEGORY)]
    PR[(PRODUCT)]
    RCP[(RECIPE_LINE)]
    SI[(STOCK_ITEM)]
    SM[(STOCK_MOVEMENT)]
    SC[(STOCK_COUNT)]
    SCL[(STOCK_COUNT_LINE)]
    RS[(RESOURCE)]
    R[(RESERVATION)]

    T0 -.-> ME
    T1 --> TABS
    T1 -.-> RS
    T1 -.-> R
    T2 -.-> CAT
    T2 -.-> PR
    T2 -.-> RCP
    T2 --> TL
    T2 --> SM
    T3 --> TL
    T3 --> SM
    T4 --> TABS
    T5 --> SM
    T6 --> SCL
    K1 --> SM
    K2 --> SC
    K2 --> SM
    K3 -.-> SI
    K3 -.-> SM
    K4 --> CAT
    K4 --> PR
    K4 --> RCP
    K4 --> SI
    K5 --> PR
    O1 -.-> TABS
    O1 -.-> TL
    O1 -.-> SM
    O1 -.-> SI
```

### 5.5 Rules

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

**Tenancy**
- Every location belongs to one organization. Guests and positions are shared across the organization's locations. Products, stock items and resources are per location. Availability and absence are per person (they count for every location).

**Out of scope for v1**
- Planner: direct shift swaps, time tracking (clock in/out), breaks, contract hours and labour costs, staffing targets, a location-wide calendar feed.
- Planner, after the MVP: staff report sick, ask time off and "can't make it" in the app, claiming open shifts, push, WhatsApp, an in-app inbox, shift reminders (see decision 70).
- Stock: suppliers and purchase orders.
- Payments and deposits.

**Naming note**
- `user` is a reserved word in PostgreSQL. In the real database, use plural table names (`users`, `reservations`, …).
