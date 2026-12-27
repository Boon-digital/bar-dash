# Personeelsplanner — grill decisions

_Grill session 2026-12-02. Every answer below is the recommended answer, auto-accepted (as asked)._
_Earlier decisions (2026-12-01: Week/Day tabs, draft shifts dashed, open-shift row, hatched unavailability, "Copy last week") still stand._

> **MVP change (later on 2026-12-02, asked by Ruben):** there is **no separate staff app**. Staff use the same web app with role `staff`. Sick, time off, can't make it and availability go to the manager in person, by phone, WhatsApp or email, and the manager enters them. The app only sends **email**. See **section N**. A line starting with **MVP →** shows what changed in an older decision.

Each item: **question** → answer. _Why_ in one line.

> **Availability made simpler (2026-12-02, grill with Ruben):** a standard week per person with exceptions below it, just like Opening hours. The manager enters everything. No availability link and no separate absences. See **section O**. It wins over every older decision about availability, absence, sick, time off and "can't work" (13–18, 29, 32–37, 40–45, 48, 64–69).

> **Planning made simpler (2026-12-02, asked by Ruben):** a shift is always **someone who is there**. There are no open shifts, no "Find cover" and no no-shows. One small dialog does everything with a shift. See **section P**. It wins over every older decision about open shifts, claiming, Find cover, no-shows and the edit sheet (4, 8, 12, 19, 20, 30, 31, 33, 35, 38, 41, 45, 46, 58, 66–68, 70).

> **One company, no locations (2026-12-03, grill with Ruben):** one bar per installation, no owner role, and a position belongs to a shift instead of a person. See **section Q**. It wins over every older decision about locations, the owner, memberships, positions per person and the "Call or WhatsApp Mark" line (3, 4, 7, 26, 34, 48, 53, 57, 58, 60, 62, 63, 89).

> **Shared tables for hours (2026-12-03, asked by Ruben):** opening hours and availability use the same two tables. See **section R**. It wins over the data model in 62 and over "nothing filled in = available" in 71.

> **The Company page (2026-12-03, grill with Ruben):** how the three tabs work and in which order we build them. See **section S**. For the bar it wins over 109 (two exceptions on one date). **Section T** replaces the tabs by one page, and **section V** is the final look.

> **Publishing and email are two things (2026-12-27, grill with Ruben):** you publish a whole week, and one separate button emails everyone whose week changed. See **section Z**. It wins over every older decision about publishing one shift and the email checkboxes (8, 9, 82, 85, 151, 174–176, 178–180, 187).

---

## A. Apps and people

1. **Where does the planner live?** → Manager: the desktop dashboard (page "Schedule"). Staff: a **mobile web app** (PWA, phone, portrait) that you add to your home screen.
   _Why: one codebase, no app store, and an installed PWA can still get push notifications (also on iPhone)._
   **MVP →** no PWA. Staff log in to the same web app, role `staff` (63, 64).
2. **Can staff see colleagues' shifts?** → Yes, a "Team" view of the published week: name, position, times. Never the reason someone is absent.
   _Why: in a bar you want to know who you work with; reasons are private._
3. **Owner?** → Same rights as a manager, on every location, plus an overview. The owner gets **no** planner alerts unless they switch them on.
   **MVP →** nobody gets planner alerts; the dashboard shows everything (68).
4. **Who may take which shift?** → New link **MEMBERSHIP_POSITION**: which positions a person can work (bar, floor, kitchen). Staff only see and claim open shifts for their own positions.
   _Why: a dishwasher shouldn't grab a bar shift._
   **MVP →** staff can't claim. Positions decide who "Find cover" suggests (67).

## B. Shifts

5. **Breaks?** → No break field in v1. _Why: no time tracking or labour costs in v1._
6. **Shift over midnight (18:00–02:00)?** → Normal: `starts_at`/`ends_at` are full date-times. A shift belongs to the day it starts.
7. **Staff working at two locations?** → One list in the staff app with a location label. A clash across locations is checked too.
8. **Changing a shift after the week is published?** → The change is live right away. The person gets a "Shift changed" message (old → new). The edit sheet has a **"Notify Lisa"** toggle (on by default).
   _Why: "once published, what you see is what staff see" is the easiest rule to understand._
   **MVP →** the message is an email. The checkbox is "Email Lisa about the change" (68).
9. **Adding or deleting shifts in a published week?** → Same rule: live right away, with notification. Deleted published shifts become `cancelled` (soft delete), so history and the calendar stay correct.
10. **Do staff have to accept a shift?** → No. Published = scheduled. If there's a problem they use "Can't make it".
    **MVP →** if there's a problem they call or WhatsApp the manager (66).
11. **History?** → New log table **SHIFT_CHANGE** (like the stock logbook): created, published, edited, assigned, released, claimed, cancelled, with who did it and from/to which person.
    _Why: "Lisa was sick, Sam took over" must stay visible, and messages need old → new._
    **MVP →** no `claimed` (nobody claims).
12. **Past shifts?** → Locked. You can only add a note or mark a **no-show**.

## C. Availability (how staff say when they can work)

13. **Model?** → Two layers in one table **AVAILABILITY**:
    - a **weekly pattern** (one row per weekday), and
    - **date exceptions** (one row for a specific date).
    A date row wins over the weekday row. No row = available.
14. **What can you say per day?** → One of three: **Available**, **Available from–to** (e.g. from 17:00), **Not available**. One window per day is enough.
    _Why: bar staff think in days and evenings, not in many small blocks._
15. **How does the manager collect availability for a week?** → Button **"Ask for availability"** in the planner, for one week, with a deadline (default: 7 days before the week starts).
    - Staff get a message and see a card on their home screen: "Fill in week 51 before Sun 23:59".
    - The week is pre-filled from their weekly pattern. They change what is different and tap **"Confirm week"**. They can add a short note ("Exams, max 2 shifts").
    - 24 hours before the deadline, people who didn't confirm get a reminder.
    - The manager sees "8 / 12 confirmed" and a ✓ per person.
    New tables **AVAILABILITY_REQUEST** and **AVAILABILITY_RESPONSE**.
    **MVP →** "Send availability link": an email with a personal link, or the manager enters it (65).
16. **Is the deadline hard?** → No. After the deadline staff can still change things; the manager just sees "late".
17. **Changing availability for a day you are already scheduled?** → Allowed, but the app warns: "You already work Fri 18:00. This does not cancel your shift. Use *Can't make it*." Availability never changes published shifts.
    **MVP →** the warning ends with "Call or WhatsApp Mark."
18. **Max shifts per week / contract hours?** → Not in v1. Use the note on the weekly confirmation.

## D. Publishing

19. **What happens when a week is published?** → People **with** shifts get "Your schedule for week 51 is out: 3 shifts". People **without** shifts only get a message if there are open shifts for their positions.
    **MVP →** only people with shifts get an email. Nobody else gets one.
20. **Publishing with open shifts?** → Allowed. The publish dialog says "2 open shifts will be posted" with a toggle "Notify suitable staff".
    **MVP →** the dialog says "2 shifts are still open. Fill them with Find cover." (67).

## E. Notifications and channels

21. **Channels?** → In-app inbox (bell) + **push** + **email** for everything. **WhatsApp** only for **urgent** messages, and only if the person switched it on.
    _Why: WhatsApp Business costs money per message and needs approved message templates, so we keep it for what really can't wait._
22. **What is urgent?** → A sick report, a "can't make it" for a shift within 48 hours, an open shift within 48 hours, a change to a shift within 48 hours, and an open shift that is still empty 24 h and 3 h before it starts.
23. **Settings per person?** → Push on/off, email on/off, WhatsApp: off / urgent only, shift reminder (off / 1 h / 2 h / day before; default 2 h). Columns on **USER**.
24. **WhatsApp opt-in?** → You enter your phone number, we send a 6-digit code via WhatsApp, you type it in. We store `whatsapp_verified_at` as proof of consent.
25. **Can you reply to the WhatsApp message?** → No, messages are one-way with a link into the app. _Why: a two-way bot is a whole project on its own._
26. **Which managers get alerts?** → Every manager of that location with `planner_alerts` on (MEMBERSHIP). Owner: off by default.
27. **Quiet hours?** → Not in v1. People can switch push off.
28. **New tables?** → **NOTIFICATION** (inbox + log, with the channels it was sent on) and **PUSH_SUBSCRIPTION** (one per phone/browser).

**MVP → 21–28 are replaced by 68:** email only. No push, no WhatsApp, no inbox, no settings, no urgency levels. NOTIFICATION becomes EMAIL_LOG.

## F. "Can't make it" (not sick)

29. **Staff can't work a published shift (exam, family)?** → Shift → **"Can't make it"** → reason (Study, Personal, Other) + note → a request (ABSENCE type `cant_work`).
    - The manager gets a message (urgent if the shift is within 48 h).
    - **Approve** → the shift becomes an open shift; option "Notify suitable staff".
    - **Decline** → with a short note; the person stays scheduled.
    - While the request is open, the person is still scheduled.
    _Why: shift swaps are not in v1, but "release + open shift + first one claims it" gives almost the same result with control for the manager._
30. **Claiming an open shift?** → Direct, first come first served. If two people tap at the same time, the second sees "Already taken". The manager gets an info message "Sam took Fri 18:00 Bar".
31. **Claiming a shift that overlaps your own shift?** → **Blocked** (you can't be in two places). Availability and time-off clashes stay warnings only (old rule).

**MVP → 29–31 are replaced by 66 and 67:** staff ask the manager directly, the manager adds a "Can't work" absence and fills the shift with Find cover. Find cover never suggests someone with an overlapping shift.

## G. Sick

32. **How do you call in sick?** → In the app: Home → **"Can't make it?"** → **"I'm sick"**. Choose **"Only today"** or **"Until …"** (pick a date). Optional note. No medical questions.
    _Why: in the Netherlands an employer may not ask what is wrong._
33. **What happens to the shifts?** → All your shifts in that period **become open right away** (visible to suitable staff in "Open shifts", without push). The manager gets an **urgent** message with a button **"Alert suitable staff"** (that sends the push/WhatsApp to them) or "I'll handle it".
    _Why: open right away = fastest cover; the manager still decides whether to wake everybody up._
34. **Shift starts within 2 hours?** → After reporting, the app also shows **"Please call your manager too"** with call buttons for the managers of that location.
    _Why: last-minute, a phone call is still the safest._
35. **Sick call by phone?** → The manager does it in the planner: shift menu → **"Mark sick"** (same result, `reported_by` = the manager).
36. **Better sooner?** → Staff tap **"I'm better"** → the sick period ends today. Released shifts are **not** given back automatically; the manager gets a message and can reassign.
37. **Still sick after the end date?** → Report again (the app asks on the last day: "Still sick tomorrow?").

**MVP → 32–37 are replaced by 66:** staff always call or WhatsApp the manager. The manager adds a "Sick" absence (35 becomes the only way), changes the end date when the person is better or still sick, and uses Find cover. Shifts are still not given back automatically. Still: never ask what is wrong.

38. **Who sees "sick"?** → Managers and owner. Colleagues only see an open shift. The note is only for managers.
39. **Sick during a shift (goes home)?** → Not tracked in v1 (no time tracking).

## H. Time off

40. **Whole days or hours?** → Whole days.
41. **Request overlaps a published shift?** → The request shows "You work Fri 18:00 Bar". When the manager approves, the app asks: "Lisa has 1 shift in this period. Make it open?" (default yes).
    **MVP →** the "Add absence" sheet lists the shifts in that period with "Make these shifts open" (on by default).
42. **Decline with a reason?** → Yes, `review_note`.
43. **Withdraw?** → Yes, any time before the start date. The manager gets an info message.
    **MVP → 42–43:** no requests, so no decline or withdraw. The manager says yes or no in person and deletes the absence if plans change.
44. **One table for all absences?** → Yes. **TIME_OFF becomes ABSENCE** with `type` = `time_off` / `sick` / `cant_work` / `no_show`. Sick and no-show are `approved` right away; the others start as `requested`.
    _Why: the planner shows them all the same way (a hatched block), and one table is simpler._
    **MVP →** one table stays, but without `status`: an absence exists or it doesn't (69).

## I. No-show and leaving

45. **Staff doesn't show up?** → The manager marks the shift **"No-show"** (ABSENCE type `no_show`). Used in the owner overview.
46. **Someone leaves the company?** → When their membership is disabled, their future shifts become open, managers get a message, and their calendar link stops working.
    **MVP →** no message; the open shifts show in the planner.

## J. Calendar (ICS)

47. **Subscribe or download?** → A personal **subscription link** (`webcal://…`) that updates by itself, plus a **"Download .ics"** button for a one-time file.
48. **What's in it?** → Only **your own published shifts** (all your locations), from 4 weeks ago to everything that's planned. Title "Bar · Café De Kroeg", the location address, notes and a link to the app. Approved time off as all-day events. No drafts, no open shifts, no sick days.
    **MVP →** "time off that the manager entered" (there is no approval anymore).
49. **Security?** → The link contains a secret **USER.calendar_token** (calendar apps can't log in). "Reset link" makes a new token and the old link stops working.
50. **Refresh speed?** → Apple Calendar refreshes often; Google Calendar can take up to 12–24 hours. The app says so under the link. The app and the messages stay the source of truth.
51. **Time zone?** → Times are written in UTC; calendar apps show them in local time.
52. **What needs to change in the ERD?** → `USER.calendar_token` (unique), `SHIFT.updated_at` (becomes LAST-MODIFIED), SHIFT `cancelled` status (so deleted shifts disappear from calendars). The shift `id` is the event UID.
53. **Feed for the whole location (managers)?** → Not in v1.

## K. Staff app (mobile)

54. **Navigation?** → Bottom bar with 5 tabs: **Home · Schedule · Open · Availability · Me**.
    - Home: next shift, "Can't make it?", cards for things to do (confirm week, answers).
    - Schedule: my shifts per week, toggle "Me / Team".
    - Open: open shifts I can take (badge with count).
    - Availability: weekly pattern + dates + "Confirm week".
    - Me: time off, calendar link, notifications, my locations, log out.
55. **First time?** → Invite email → set password → "Add to home screen" → allow notifications → add your calendar → fill in your weekly pattern. Every step can be skipped.
56. **Login?** → Email + password, stays logged in on your phone. Magic link as an extra option.

**MVP → 54–55 are replaced by 63 and 64:** two pages (Schedule, Availability) plus the calendar dialog. First time = invite email → set password → done. 56 stands; the availability email also has a personal link that logs you in.

## L. Manager and owner

57. **Required staff per day (targets)?** → Not in v1.
    **Changed by Ruben (2026-12-02) →** the footer of the Day view only shows how many people work per hour. No guests, no colours.
58. **Owner overview?** → Location switcher + tiles: open shifts this week, sick reports this month, requests waiting, no-shows.
    **MVP →** no "requests waiting" tile (there are no requests).
59. **Two managers editing at once?** → Last save wins per shift; the planner refreshes live.

## M. Opening hours (moved to phase 1, asked by Ruben)

60. **Why in phase 1?** → The planner needs them too, and the screen is shared. So we build it now; reservations reuse it in phase 2.
61. **What do opening hours do in the planner?** → Closed days and exceptions (e.g. "Closed · Christmas") are greyed out in the Week and Day view. A shift on a closed day gives a **warning**, not a block.
    **Changed by Ruben (2026-12-02) →** you always see the opening hours: in the **Week** view the times are in the header of each day, in the **Day** view the closed hours are darker. There are **no suggested shift times**.
62. **Data model?** → In phase 1, `OPENING_HOURS` and `OPENING_EXCEPTION` belong to the **location** (one week grid + exceptions). Phase 2 adds an optional `resource_type_id` (empty = whole location), so the kitchen or the pool tables can have their own hours. A type without its own rows uses the location hours.

## N. MVP change: no separate staff app (asked by Ruben, 2026-12-02)

_In a small bar, sick calls, time off and "I can't on Friday" already happen by phone and WhatsApp. So for the MVP the app only has to **hold the result**: the manager enters it. Staff can look things up and fill in their own availability._

63. **What do staff get?** → No separate app. Staff log in to the **same web app** as the manager, with role `staff`. They see only:
    - **Schedule**: own shifts and the team, only published shifts, read-only. No open shifts, no drafts, no reasons why someone is off.
    - **Availability**: only their own (week + weekly pattern).
    - **Add to my calendar**: the ICS link (47–53).
    Every staff page says: "Can't make a shift, or sick? Call or WhatsApp Mark (06 12 34 56 78)" (the manager of the location).
    _Why: one app to build and test. The role decides what you see._
64. **On a phone?** → The same pages are responsive. On a phone the sidebar becomes a top bar with two tabs: **Schedule · Availability**. No install, no push.
65. **How does availability get in?** → Two ways, both started by the manager:
    - **Availability of a person** (sheet in the planner): the manager changes someone's week or weekly pattern, e.g. after a chat at the bar.
    - **Send availability link** for one week, with a deadline (default 7 days before the week starts). Every chosen person gets an email with a **personal link** that logs them in and opens their week, filled in from their weekly pattern. They change what is different and tap **"Save week 51"**. They can add a note.
    - "Copy link for WhatsApp" copies a general link for the team group (that one asks for a normal login). Per person there is also "Send Lisa the link".
    - The personal link works until the deadline. After that, staff log in normally; late answers still count (shown as "late").
    - The manager sees per person: filled in · entered by you · opened, not saved · not opened. Button "Remind 3 now", and an optional reminder email 24 h before the deadline.
66. **Sick, time off, can't make it, no-show?** → Staff tell the manager in person, by phone, WhatsApp or email. The manager opens **"Add absence"**: person, what (**Sick / Time off / Can't work / No-show**), from–until, note (only managers see it). The sheet lists the person's shifts in that period with **"Make these shifts open"** (on by default).
    - No requests, no approval, no withdraw. The manager changes the dates or deletes the absence.
    - After a sick absence the planner shows an alert ("Tom Bakker is sick… 2 Bar shifts are open") with **"Find cover"**.
    - Never ask or write down what is wrong.
67. **Who fills open shifts?** → Only the manager, with **"Find cover"**:
    - "Can work Bar and are free": right position, available, not absent, no overlapping shift. Each with **Call** and **Assign**.
    - "Not possible": everyone else, with the reason (busy, not available, other position).
    - **Assign** gives the shift to that person. "Email the person I assign" is on by default.
    - Optional **"Email N people"**: everyone who fits gets "Open shift Tue 12:00 Bar. Can you work? Call Mark."
    Staff can't claim shifts in the MVP.
68. **Which messages does the app send?** → **Email only**:
    - invite (set password, with the calendar link),
    - availability link + reminder,
    - "Your schedule for week 49 is out" (only people with shifts),
    - "Shift changed" / "Shift cancelled" (checkbox, on by default),
    - "You work Tue 1 Dec 12:00 Bar" after Assign,
    - optional open-shift email from Find cover.
    No push, no WhatsApp integration, no in-app inbox, no shift reminders. Managers and the owner get **no** planner emails: staff contact them directly, and the dashboard shows the rest.
    _Why: email is free and works for everyone. WhatsApp stays on the manager's own phone._
69. **ERD?** → See "ERD changes from the MVP change" below.
70. **Later (after the MVP)?** → Staff report sick, ask time off and "can't make it" in the app; claiming open shifts; push; WhatsApp; in-app inbox; shift reminders. Decisions 15, 21–37 and 41–44 are the starting point for that.

## O. Availability like opening hours (grill with Ruben, 2026-12-02)

71. **What is it?** → Each person has a **standard week** (per day: all day, from–until, or not available) and a list of **exceptions** below it. Nothing filled in = available.
    _Why: it works the same as the Opening hours screen, so there is only one thing to learn._
72. **What is an exception?** → Always **Unavailable**, from–until, whole days. There are no types and no "different hours". If someone can work on a day they normally can't, the manager just plans the shift and ignores the warning.
73. **Reason?** → A short list: Sick, Holiday, School, Personal, Other. It **can be empty**. Plus an optional note that only managers see.
    _Why a list: you can count sick reports, and nobody types what is wrong with someone._
74. **Where?** → One page **Availability** (sidebar, under Team) for the whole team, with a filter: everyone or one person. The button **"Add exception"** is only on this page, not in the Schedule, and opens a small dialog.
75. **What happens to planned shifts?** → Nothing. Availability **never changes a shift**. The planner shows a warning and the manager decides (84). The shift stays with the person until the manager picks someone else. "Make these shifts open" is gone.
76. **Which exceptions do you see?** → Today and later. Past ones leave the list but stay saved (for the sick count). Changing the standard week counts from now on.
77. **What do staff see?** → Not this page. They tell the manager. Colleagues never see a reason. The staff calendar only has their shifts, no days off.
78. **No-show?** → We don't track it (86).
79. **Dropped:** the availability link with deadline and reminders, the answers overview, the staff Availability page and the "Fill in your availability" email.

## P. Planning and the shift dialog (asked by Ruben, 2026-12-02)

80. **What is a shift?** → **Someone who is there**: a shift always has a person. There are no open shifts. During opening hours the manager plans people freely. Outside opening hours there is only a warning (61).
    _Why: a shift without a person is not how the bar works._
81. **How do you add or change a shift?** → One small dialog in the centre of the screen. It opens when you click, drag or resize a shift, or tap "Add shift". It replaces the big side panels.
    - Top: Delete and Mark sick (not for a new shift).
    - Middle: person, position, date, start, end, note for staff (optional), history (closed until you tap it).
    - Bottom: Draft toggle, Cancel and Save.
82. **After dragging or resizing?** → The dialog first shows what changed ("Sat 5 Dec → Sun 6 Dec"). Cancel puts the shift back. If staff can already see the shift, "Email Joris about the change" is on by default.
    _Why: you notice it when you drag something by accident._
83. **Someone is sick?** → Open the shift and tap **"Mark sick"**. The shift then looks like "Unavailable", but with the word **Sick** and the shift times. It no longer counts in the planned hours or the number of people. Saving adds an exception with reason Sick for that day. Sick for more days: add the exception on the Availability page, and every shift in that period looks the same.
    _Why: sick is saved in one place, so you can count it._
84. **Who works instead?** → The manager sees in the planner who is available, calls someone, and picks that person in the shift. There is no "Find cover", no sick alert and no email that asks who can work.
85. **Delete?** → The app asks "Delete this shift?" first. If staff can already see it, "Email Joris that the shift is cancelled" is on by default.
86. **No-show?** → We don't track it.
87. **Someone leaves the company?** → Their future shifts get a warning. The manager picks someone else or deletes them. Their calendar link stops working.
88. **Which emails are left?** → Invite, "Your schedule is out", "Shift changed", "Shift cancelled" and "You work Tue 12:00 Bar".
89. **Owner overview?** → Location switcher and sick reports. No tiles for open shifts or no-shows.

## Q. One company, no locations (grill with Ruben, 2026-12-03)

_This section is about the whole app, not only the planner._

90. **What does "one company" mean?** → One bar per installation. `COMPANY` has exactly one row and no other table has a `company_id`. A second bar gets its own copy of the app with its own database.
    _Why: it is the simplest, and bars can never see each other's data. The downside: every copy is updated separately, and many bars in one app later is a lot of work._
91. **Which tables go?** → `ORGANIZATION`, `LOCATION` and `MEMBERSHIP`. The role and "switched off" are on the person (`role`, `deleted_at`), and an invite is a one-time password link (`PASSWORD_TOKEN`). The code already works like this.
92. **Is there an owner?** → No. The roles are `admin` (owner and managers), `user` (staff) and the hidden `developer`. "Manager" in the diagrams = `admin`, "staff" or "employee" = `user`.
    _Why: without locations there was hardly any difference left. The code asks for a right and not for a role, so adding a role later is easy._
93. **What do we store about the company?** → `name` (what guests and staff see), `legal_name` ("De Gouden Bal B.V."), `address` and `timezone`. Phase 2 adds phone, email, logo and the widget settings. No KvK or VAT number.
94. **Widget key?** → Gone. It said which bar a booking was for, and now the web address already does that.
95. **"Can't make a shift? Call or WhatsApp Mark"?** → Gone from the staff pages and the emails. Staff know who to call.
96. **Does a person have a position?** → No. A position belongs to a **shift**: Lisa does Bar on Monday and Floor on Saturday.
    _Why: people have to be able to take another position._
97. **How does the Schedule look then?** → One list of people sorted by name, without the groups Bar, Floor and Kitchen. Everyone has one row. The colour of a shift shows the position. The bottom row counts the people per position, and a 0 gets a warning sign. The Day view changes in the same way.
    _Why: you see all shifts, hours and unavailable days of a person together, and still see if a position is filled._
98. **Who is in the Schedule?** → Everyone in Users, except developers.
99. **Where do you set up the bar?** → On one page **Company**, with tabs: Details, Opening hours and Positions. Phase 2 adds Tables & games and Booking widget. It replaces the Opening hours page. **Settings** is only about yourself (language, appearance).
100. **Positions?** → A list you can edit, each with a name and a colour. A new bar starts with Bar, Floor and Kitchen. If you remove one, you can't pick it for new shifts, but old shifts keep it.
101. **Are positions the same as the groups in Tables & games?** → No, only the cards look the same. A position is what **staff** does, a group is what a **guest** can book. Nobody books the Kitchen.

## R. Shared tables for hours (asked by Ruben, 2026-12-03)

102. **Which tables?** → Two, for the bar and the staff together: **`SCHEDULE_HOURS`** (the normal week) and **`SCHEDULE_EXCEPTION`** (certain dates). They replace `OPENING_HOURS`, `OPENING_EXCEPTION`, `STAFF_AVAILABILITY` and `STAFF_ABSENCE`.
    _Why: the rules are the same for both, so we write and test them once. In the app they are still called "Opening hours" and "Availability"._
103. **Whose hours are they?** → `user_id` empty = the bar, `user_id` filled = that person. There is no `company_id`, because there is only one company (90).
104. **How do you find the hours on a date?** → Look for an exception on that date first. If there is one, it **replaces the whole day**. If not, use the normal week.
    _Example: the bar is normally open 16:00–01:00 and closes an hour early on 24 December. The exception is 16:00–00:00, not "1 hour less"._
105. **Closed or unavailable?** → In the normal week: no row for that day. In an exception: both times empty. There is no `is_closed` or `is_available`, so a row can never say two things at once. The database checks that both times are filled, or both are empty.
106. **A break in the middle of the day?** → Two rows for that day. In an exception you also enter both blocks, even if only one changed.
107. **A new person?** → Starts with "All day" on all seven days (`start_time` = `end_time` = 00:00). So everyone is still available until the manager changes it.
    _Why: "no row" now means unavailable, the same as closed for the bar._
108. **More days in a row?** → One exception with `start_date` and `end_date`, e.g. a holiday from 22 to 28 December.
109. **Two exceptions on the same date?** → For staff: the one without times wins, sick is sick. For the bar the app refuses them if they clash (127).
110. **Can everyone see these tables?** → No. Opening hours are public, but the reasons and notes of staff are only for managers (73, 77). So every query for the bar asks for `user_id` empty.

## S. The Company page (grill with Ruben, 2026-12-03)

**The page**

111. **In which order do we build it?** → One tab at a time: **Details**, then **Positions**, then **Opening hours**. A tab shows up when it works.
    _Why: every step is small enough to check and to learn from._
112. **Who can do what?** → The right `company` (it replaces `openingHours`) is for admins and developers: they see the page and can change it. Everyone who is logged in may **read** the company, the positions and the opening hours, because the Schedule needs them.
113. **Addresses?** → Every tab has its own: `/company/details`, `/company/positions`, `/company/opening-hours`. So reloading or sharing a link opens the right tab.

**Details**

114. **Where does the one row come from?** → The migration makes it: "My bar", Europe/Amsterdam. You can only read and change it, not add or remove one.
    _Why: the code never has to ask "what if there is no company yet?"_
115. **What must be filled in?** → Name and timezone. Legal name and address can be empty. The address is one text field. You pick the timezone from a list you can search in.
116. **Leaving without saving?** → The app asks "Discard changes?", also for another page or the Back button. Only if something really changed.

**Positions**

117. **Colour?** → One of 7 fixed colours: blue, green, violet, pink, teal, orange and dark. We save the word, not the colour itself. A new position starts with a colour that is still free. Two positions may have the same colour.
    _Why: every theme, light and dark, can then show a version you can read._
118. **Order?** → By name, on the cards, in the list for a shift and in the count rows.
119. **The same name twice?** → Not possible ("bar" = "Bar"). If you add one that was removed, the old one comes back with the colour you pick now.
    _Why: otherwise an old week could show two rows called "Dishes"._
120. **Removing one?** → Every shift that has it keeps it, also the planned ones. The app asks first. You can't remove the last one, because every shift needs a position.
121. **What does a new bar start with?** → Bar, Floor and Kitchen, in English. They are names someone typed, so they are not translated.

**Opening hours**

122. **A break in the normal week?** → Not in the screen yet: one opening and one closing time per day. The table can already store it (106).
123. **Before anyone fills them in?** → Closed on all seven days.
    _Why: example hours look real, so nobody notices that they are wrong._
124. **Picking a time?** → From a list, in steps of 15 minutes. Earlier than the opening time = the next night, and the list says "next day". The hours belong to the day you open. The same time twice is an error.
125. **From when does a change count?** → Right away, for every week, also when you look back.
126. **What is in an exception?** → From and Until (the same date = one day), a switch **Open / Closed** with the times, and a reason: free text, can be empty. Staff see the reason in the Schedule ("Closed · Christmas"). Under the times it says which normal hours they replace.
127. **Two exceptions on the same date?** → Fine, if they don't clash: 12:00–15:00 and 17:00–23:00 makes the bar open twice. Refused if the hours overlap, or if one of them is closed all day. The app says which one is in the way. This is only for the bar; for staff 109 stays.
128. **Which exceptions do you see?** → Today and later, the first one on top. A long one stays until its last day. Past ones stay in the database for the Schedule. You can't add one that is completely in the past. Removing one is a soft delete (133).

## T. One page instead of three tabs (Ruben, 2026-12-03)

This wins over 99, 111, 113 and 116.

129. **Tabs?** → No. Everything is on one page, `/company`: Details, Positions, Opening hours and Exceptions. Each one is its own card.
    _Why: it all fits on one screen, so you see everything without clicking._
130. **Changing something?** → You read on the page, and change in a dialog. Cancel or closing it throws away what you typed, without a question.
131. **Removing a position or an exception?** → In its dialog. With the last position, the button is off and the dialog says why.
132. **How does a card look?** → A low bar with the title in the color of the sidebar, the rest in the color of the page. No explanation texts in the bar.
133. **Is anything really deleted?** → Not what you may need later: people, positions and exceptions only get a date in `deleted_at`. Really gone: login sessions, used or old password links, and the old hours when you change the normal week (the new ones take their place).
134. **Do Opening hours and Exceptions look the same?** → Yes, they share the same parts. You see the hours as a button: filled in = the accent color with a clock, closed = a softer, muted color. Click it, and the dialog has the same switch and the same times. An exception only adds the dates, the reason and Remove.

## U. The Availability page (Ruben, 2026-12-03)

This wins over 72 and 74 (the filter of 74 is built, but with more than one person).

135. **How does it look?** → Exactly like Opening hours and Exceptions on the Company page, because it uses the same cards. Every row starts with a name: the bar on the Company page, a person on the Availability page. The page decides how many rows there are.
     _Why: one thing to learn, and one thing to build and fix._
136. **What can a person be on a day?** → Available all day, available from–until, or unavailable. "All day" is only for people: the bar always opens and closes.
137. **Other hours in an exception of a person?** → Yes, e.g. "only 12:00–18:00". The dialog is the same as the one of the bar, so this came for free. A new exception starts as Unavailable.
138. **Who is in the list?** → The same people as on the Users page, by name. At the top left, above the normal week, is a filter where you can pick one or more people. It works for both cards. Nobody picked = everyone.
139. **Two exceptions on the same date?** → Fine for a person when one of them is Unavailable (sick during a holiday, 109). Two different hours that overlap are refused, like for the bar (127).
140. **Reason?** → A list (73), so nobody types what is wrong with someone. The note for managers is not built yet.
141. **Where is Company in the menu?** → Below the Staff group, in its own group **Admin**. (At the bottom was tried and dropped.)

**Not now:** the phone number of a person (Users page), and contact details, logo and booking widget (later, with Tables & games).

---

## ERD changes from this grill

| Change | Why |
|---|---|
| `TIME_OFF` → **`ABSENCE`** (`type`, `shift_id`, `reason`, `note`, `status`, `reported_by`, `review_note`) | one table for time off, sick, can't work, no-show |
| New **`MEMBERSHIP_POSITION`** | which positions someone can work |
| `MEMBERSHIP.planner_alerts` _(undone in the MVP)_ | which managers/owners get planner alerts |
| `AVAILABILITY`: `date`, `status` (available / partly / unavailable), `day_of_week` nullable | weekly pattern + date exceptions |
| New **`AVAILABILITY_REQUEST`** + **`AVAILABILITY_RESPONSE`** | "Ask for availability" with deadline and confirmations |
| `SHIFT.status` adds `cancelled`; new `published_at`, `updated_at` | soft delete, ICS LAST-MODIFIED |
| New **`SHIFT_CHANGE`** | history and "old → new" in messages |
| `USER.calendar_token`, `notify_push`, `notify_email`, `whatsapp_mode`, `whatsapp_verified_at`, `shift_reminder_min` _(only `calendar_token` stays in the MVP)_ | ICS link and notification settings |
| New **`NOTIFICATION`** + **`PUSH_SUBSCRIPTION`** _(replaced in the MVP)_ | inbox, log and web push |
| **`OPENING_HOURS`** + **`OPENING_EXCEPTION`** move to phase 1 (per location) | closed days and shift times in the planner; phase 2 adds `resource_type_id` |

## ERD changes from the MVP change

| Change | Why |
|---|---|
| `ABSENCE`: drop `status`, `reviewed_by`, `reviewed_at`, `review_note`; `reported_by` → `created_by` | only the manager enters absences, no approval |
| `AVAILABILITY`: add `updated_by`, `updated_at` | see who entered it (the person via the link, or the manager) |
| `AVAILABILITY_REQUEST`: add `send_reminder` | the "email a reminder 24 h before" checkbox |
| `AVAILABILITY_RESPONSE`: add `link_token` (unique), `sent_at`, `opened_at`, `saved_by`; `confirmed_at` → `saved_at` | personal login link and the "opened / not opened" status |
| `USER`: drop `notify_push`, `notify_email`, `whatsapp_mode`, `whatsapp_verified_at`, `shift_reminder_min` | email only, no settings |
| `MEMBERSHIP`: drop `planner_alerts` | managers get no planner messages |
| `NOTIFICATION` → **`EMAIL_LOG`**; drop `PUSH_SUBSCRIPTION` | the app only sends email, and logs each one |
| `SHIFT_CHANGE`: drop type `claimed`; `notified` → `emailed` | staff can't claim; "told" now means "emailed" |

## ERD changes from section O (these win)

| Change | Why |
|---|---|
| `AVAILABILITY` → **`STAFF_AVAILABILITY`** = the standard week only (`day_of_week`, `is_available`, `start_time`, `end_time`) | same idea as `OPENING_HOURS` |
| New **`STAFF_ABSENCE`** (first called `AVAILABILITY_EXCEPTION`) (`start_date`, `end_date`, `reason`, `note`) replaces `TIME_OFF` and the planned `ABSENCE` | same idea as `OPENING_EXCEPTION`, no requests or approval |
| `AVAILABILITY_REQUEST` and `AVAILABILITY_RESPONSE` are not needed | there is no availability link |

## ERD changes from section P (these win)

| Change | Why |
|---|---|
| `SHIFT.user_id` is never empty | a shift always has a person |
| No field for sick on `SHIFT` | a shift is sick when its person has an exception with reason Sick on that day |

## ERD changes from section Q (these win)

| Change | Why |
|---|---|
| `ORGANIZATION` + `LOCATION` → **`COMPANY`** (one row) | one bar per installation |
| Every `organization_id` and `location_id` is gone | there is only one bar |
| `MEMBERSHIP` is gone; `USER` gets `role` and `deleted_at`; new **`PASSWORD_TOKEN`** | same as in the code |
| `MEMBERSHIP_POSITION` is not needed | a person has no fixed position |
| `POSITION.deleted_at` | old shifts keep a removed position |
| `OPENING_HOURS.resource_type_id` can be empty (= whole bar) | was already decided in 62 |

## ERD changes from section R (these win)

| Change | Why |
|---|---|
| `OPENING_HOURS` + `STAFF_AVAILABILITY` → **`SCHEDULE_HOURS`** (`user_id` empty = the bar) | same structure, same rules |
| `OPENING_EXCEPTION` + `STAFF_ABSENCE` → **`SCHEDULE_EXCEPTION`** (`user_id` empty = the bar) | same structure, same rules |
| `is_closed` and `is_available` are gone | no row or no times already says it |
| `open_time` / `close_time` → `start_time` / `end_time` | a person doesn't "open" |

## V. The final look of Company, Availability and Users (Ruben, 2026-12-04)

This is how it is built and how it is drawn in Figma. It wins over 129 and 132, and over what 134 and 135 say about the look.

142. **How is the Company page divided?** → In two parts. On the left (1/3) one card about the bar: the name as the title, the details with the label on the left and the value on the right, and the positions. On the right (2/3) the opening hours and the exceptions. They go below each other as soon as seven days do not fit next to the card.
143. **How do the tables look?** → There are two kinds, and they look different on purpose. Both have a header in the color of the sidebar, and lines between the rows.
     - **A list where you click a whole row** (Exceptions, Users): a border with rounded corners and a line below the header. The cells are plain text, and the row gets a color when you point at it.
     - **The normal week, where you click one day** (Opening hours, Normal week): no border and no line below the header. Every day is a button: filled in = the accent color with a clock, closed or unavailable = a softer color. The clock is left out when seven days only just fit.

     _Why: you see right away that it is another kind of table, so you know what you can click._
144. **The column with the name?** → Only on the Availability page. On the Company page the name of the bar is already on the card, and seven days need the room.
145. **Setting the same hours for all days at once?** → No. "Use these hours for every day" was built and dropped.
146. **Where is "All day"?** → In the dialog next to the switch "Available", because it says more about the same thing. Only for people (136).
147. **Where is the list of people who can log in?** → On the page **Users**, in the menu below Company, in the group **Admin**. (It was called People and was in the group Staff.)

## W. Building the Schedule (grill with Ruben, 2026-12-04)

This is how it is built. It wins over older decisions where they differ. Publish week and the emails are built (section X), Copy last week too (section Y). Not built yet: History and the calendar link.

148. **What can you drag?** → In the Week view a shift goes to another day (left and right) or another person (up and down). In the Day view it goes to another time or another person, and you pull its sides to make it longer or shorter. Times go in steps of 15 minutes. You can't drag to a day in the past, and a shift that is over can't move. While you drag, the mouse shows 🚫 where it can't go.
149. **How do you add a shift?** → Week: click an empty cell, and the person and the date are filled in. Day: click an empty hour and the start is filled in, or draw it and both times are filled in. Both views show a + where you point. Or the button **Add shift**. The app never suggests times.
     _Why: you plan in the place where you already look._
150. **Which position does a new shift start with?** → The last one of that person in the week you see. Nothing yet? Then you have to pick one.
151. **Draft or published?** → A new shift always starts as a draft. A published shift can't go back to draft, so the switch is gone then. **→ The switch is gone: 193.**
     _Why: the staff have already seen it. Delete it instead._
152. **Two shifts of one person at the same time?** → Only a warning, the same as for availability and opening hours. The API does not refuse it.
153. **Which hours does the Day view show?** → From 4 hours before opening until 2 hours after closing, and more if a shift falls outside that. Closed all day: 08:00–00:00.
154. **A shift past midnight?** → It belongs to the day it starts. So when you drag it, the start stops at 23:45, but the end can go past midnight.
155. **Someone can only work a part of the day?** → The Week view shows nothing in the empty cell. The Day view makes the other hours grey with lines. A shift outside these hours gets a warning in both.
156. **The rows with the number of people?** → Only numbers, without a warning or a color. This answers when the Day view warns about too few people: never.
157. **Someone is sick?** → The shift is grey with the word **Sick** and its times, and does not count. You mark someone sick in the shift dialog (169), or for more days with an exception with the reason Sick on the Availability page.
158. **What do staff see?** → The same page, but they can only look: no Add shift, no dragging, no dialog, no warnings and no numbers at the bottom. They see everyone who works that week, and their own row has a light color. They never see who is sick or unavailable.
159. **On an iPad?** → Dragging only works with a mouse. With your finger you tap a shift or an empty place, and use the dialog.
     _Why: with a finger the same movement scrolls the page._
160. **On a phone?** → It will work differently. That comes later.
161. **How many hours of the Day view fit on the screen?** → You pick 6, 12 or 18 next to the date. It starts with 12, and the browser remembers your choice. You scroll sideways for the other hours, and the day opens one hour before the bar does. When you drag something to the side, the table scrolls along. The Week view has no zoom: always 7 days.
162. **How do you see that you can scroll?** → The side where there is more fades out, the same as in the tables of Miceflow. Both views do this.
163. **Can you change the order of the rows?** → Yes: a manager drags a name up or down, in the Week and the Day view. The whole name cell is what you grab, and a ⋮⋮ appears left of the avatar when you point at the row. A line shows where the row will go, and it is saved straight away, without a dialog. Only with a mouse. The staff can't, and they see A–Z.
164. **Where is that order kept?** → Only in this browser, the same for everyone who logs in there (like the zoom). On another computer it starts with A–Z again. Someone new comes at the bottom. The Person field in the shift dialog follows the order. The Users and Availability pages stay A–Z. There is no button to go back to A–Z.
165. **Does the dialog say what you changed by dragging?** → No, that line is gone ("You changed: Lisa → Tom · …"). The roster already shows the shift in its new place, and the fields have the new values. Cancel still puts it back. This replaces the first part of 82.
166. **What does the top of the shift dialog have?** → A band in the color of the sidebar, a bit darker than the dialog, with a line below it. Left the title. Right the choice **Draft | Published** (both words, so you see what the other choice is), then two small icons for a shift that already exists: **Mark sick** and **Delete**. Their name only shows when you point at them (designed in Figma on 5 Dec, version "Chosen"). Below that the warnings (the bar is closed, two shifts overlap, someone is not available), so you see them before you save. At the bottom Cancel and Save, and later History on the left.
    _Why: the dialog was getting full. You seldom need Delete and Mark sick, so they don't need words._
167. **A day on which the bar is closed all day?** → In the Week view the whole column is darker: the header, every row and the numbers at the bottom. The same color as the closed hours in the Day view. You can still plan a shift there, but it gets a warning.
168. **How do you find someone who can work?** → The Person list has two groups. First **Available**, with a green dot: the people without a warning about them on that day and at those times (they can work then, are not sick, did not leave and have no other shift then). Below that **Not available**, with a red dot and a grey name. Without times it only looks at the day. Both groups follow the order of the rows.
    _Why: you see everyone, and still see at once who can work. A switch that hides people was one more thing in the dialog._
169. **How do you mark someone sick?** → In the shift dialog of a shift that is not over yet: the thermometer icon. A yellow block says "Lisa will be marked sick on Fri 4 Dec. The shift stays with Lisa until you pick someone else." The icon becomes **Undo sick**, so you can take it back. Only **Save** does it: it saves the shift and adds an exception with the reason Sick for that one day to the person of the shift. Already sick that day? Then there is no icon: change that on the Availability page.
170. **"Next day" under the end time?** → No, only in the list of times ("02:00 (next day)"). That keeps the field one line high, so the fields next to it stay in line. The same in every dialog with an end time.
171. **Colors on the Availability and Company pages?** → Each day of the normal week: a green dot for **All day**, a green clock for set hours ("12:00–22:00"), a red dot for **Unavailable**. The same green and red as the dots in the Person list of the shift dialog. The opening hours on the Company page look the same: a green clock for the hours the bar is open, a red dot for **Closed** (asked by Ruben on 6 Dec). When seven days only just fit, the clock is hidden (there is no room), the dots stay. Designed in Figma on 5 Dec (variant B).
    _Why: you see at a glance who can work, without a page full of color._

## X. Publishing and the emails (grill with Ruben, 2026-12-08)

Before this grill we looked at Deputy, 7shifts, When I Work, Sling, Planday, Eitje, Teams Shifts and Connecteam, and at the Dutch rules (horeca CAO: the roster at least 2 weeks ahead, a change at least 4 days ahead unless the employee agrees; on-call workers 24 hours). It wins over older decisions where they differ: it replaces 88 and the schedule emails of 68.

172. **Do we need publishing?** → Yes. Drafts stay hidden from staff, and publishing is the moment they are told.
     _Why: you plan a week over several days. Staff should not see a half plan, and every tool works like this._
173. **You change a published shift. When do staff see it?** → Right away, when you click Save (as 8 and 9). There is no "Publish changes" step.
     _Why: a shift stays one row in the database, and you can't forget to publish a change for tonight._
174. **How do you publish?** → Two ways. The button **Publish** at the top right publishes all drafts of the week you see, also from the Day view (then the week of that day). The switch **Draft | Published** in the shift dialog publishes one shift. **→ Replaced by 192 and 193.**
175. **How do you see what is not published yet?** → The button says **Publish (5)**. When everything is published it is grey, says **Published ✓**, and you can't click it. **→ Replaced by 201.**
     _Why: you see at a glance if the week is done, and a forgotten draft shows up._
176. **What happens when you click Publish?** → A small dialog: "Publish week 51? 5 shifts for 3 people", with **Email these 3 people** (on). Then Cancel or Publish. Publishing one shift with the switch has the same checkbox in the shift dialog. **→ Replaced by 194 and 196.**
177. **What does an email look like?** → There is one kind of email: the person's **whole week**, with marks on what is different: **New**, **Changed (was 18:00)** or **Cancelled**. The subject says what happened, e.g. "Week 51 – your Friday shift changed".
     _Why: one template to build, and the newest email is always the whole truth for that week._
178. **When is "Email Lisa about the change" on?** → When the date, the times, the person or the position change. Not when only the note changes. You can always turn it on or off yourself. The same for Delete (85). **→ Replaced by 196 and 197.**
179. **The shift goes to someone else (Lisa → Tom)?** → Both get an email: Lisa sees it as Cancelled, Tom as New. One checkbox: "Email Lisa and Tom". When you also mark Lisa sick in that dialog, only Tom gets one: she told you herself. **→ Replaced by 196 and 198.**
180. **When does an email go out?** → Right away, when you click Save or Publish. No waiting, no summary once a day. **→ Replaced by 196.**
181. **A warning for a late change (less than 4 days, or 24 hours)?** → No.
     _Why: most changes in a bar are for this week, so it would always be there, and you call the person first anyway._
182. **How do you know later when someone was told?** → Every email gets a row in **EMAIL_LOG** (to whom, when, which week, the subject, what was in it), and a shift gets **published_at**. There is no screen for it yet: History shows it later.
183. **Do staff see what changed in the app?** → No, only the email says it.
184. **Who gets an email?** → Everyone with a shift in it, **also the manager who clicked**. (Ruben chose this; the recommendation was not to email yourself.)
185. **In which language?** → The language the person chose. Nothing chosen: Dutch.

## Y. Copy last week (Ruben, 2026-12-08)

186. **Where is the button?** → In the row above the roster, in one button group with **Add shift**. Only for managers, only in the **Week** view, and only in a week that is not over yet. Also in a week that already has shifts.
187. **What is copied?** → All shifts of the week before (drafts and published), to the same day one week later, with the same person, position, times and note. The copies are always **drafts**, so nobody gets an email until you publish. **→ In a published week the copies are visible right away: 193.**
188. **Which shifts are not copied?** → A shift is skipped when the person already works then, is not available (also when only for a part of the shift, and also when sick), has left, when the position is removed, when the bar is closed that day, or when that day is over. A shift that is only partly outside the opening hours **is** copied. When two copies get in each other's way, the first one is copied.
     _Why: the same rules as the warnings, so you never copy a shift that the roster then marks as a mistake. Clicking twice copies nothing the second time._
189. **What does the dialog say?** → "Copy week 49 to week 50?", how many shifts will be copied, and a list of the shifts that won't be copied: the person, the day, the times and why. Then Cancel or **Copy 12 shifts**. When nothing can be copied there is only Close.
     _Why: you see right away who you still have to plan by hand._
190. **And a day of this week that is over?** → Not copied, and it is in the list with "This day is already over", so the numbers always add up to last week.
191. **How is it built?** → The browser decides which shifts can be copied, with the same code as the warnings. The API gets the list and saves all of them as drafts in one go (`POST /api/shifts/batch`), or none when one is wrong.
     _Why: the warning rules live in one place. The other design, the API deciding, would mean writing the availability rules a second time on the server._

## Z. Publish a week, and send updates (grill with Ruben, 2026-12-27)

Publish did too much: it made shifts visible **and** sent email, and Save and Delete did the same. Now every button has one job. Everything in this section is built.

192. **What do you publish?** → The whole week, with one button. A week is a draft or published, a single shift is not.
193. **You add, change or delete a shift in a published week?** → It is live right away, also a new shift and the shifts of Copy last week. The switch **Draft | Published** in the shift dialog is gone.
     _Why: one rule. An unpublished week is hidden, a published week is live._
194. **What does Publish do?** → It asks first ("Publish week 51? 5 shifts for 3 people"), and then staff can see the week. It sends no email. An empty week can't be published, because there is no way back.
195. **Can you unpublish a week?** → No. You can still change every single shift.
     _Why: staff may have seen it already, and then they don't know if they still have to work._
196. **When does an email go out?** → Only when you click **Send updates (3)**. Publish, Save and Delete never send one, and have no checkbox.
     _Why: one place to think about email, and three changes are one email. The other designs were a locked week and hiding changes until you publish again._
197. **Who is in the count?** → Everyone whose week is different from their last sent email. Changed and changed back is no difference. A changed note counts, a shift that is over does not. When sending fails, nobody counts as told.
     _Why: staff care about what they know and what is true now, not about the steps in between._
198. **What does the dialog show?** → Who gets an email and what is different for them. Then only Cancel or Send: you can't skip someone. So Lisa also gets an email when you mark her sick and give her shift to Tom.
     _Why: skipping someone needs an extra "already told her" state._
199. **A shift moves to another week?** → In the old week it counts as cancelled, in the new week as new (as soon as staff can see it there).
200. **A warning when another week still has updates to send?** → No. You only see it on the week itself.
     _Why: keep it simple (Ruben)._
201. **Which buttons do you see?** → In the Week view always both, in the Day view none: they are about the whole week. **Publish week** with an open lock, which becomes a green **Published** with a closed lock. Next to it, in the same button group, **Send updates (3)** in the main color: faded until the week is published, and a green **Up to date** when everyone knows their week. (Ruben, while building: first it was one button that changed.)
202. **How do you see that a shift is published?** → A small lock at the top right of the shift, in the Week and the Day view, only for managers. When someone is sick it is next to that icon. You can still change the shift. It is very small, so the end time stays readable.

**How publishing is built:** the table **PUBLISHED_WEEK** has a row for every published week, and a shift is a draft or published because of its week. The other design, a status on every shift, could disagree with the week. A shift only keeps **cancelled_at**. A week from before this change with both drafts and published shifts became published (Ruben).

**How the updates are built:** the table **TOLD_WEEK** keeps, per person and week, a copy of the shifts in their last sent email. The API compares that copy with the shifts of now. Saving a shift knows nothing about email. The other design, marking a person at every save, would also count a change that you undo. The first email about a week has the subject "Your schedule for week 51", later ones say what changed.
