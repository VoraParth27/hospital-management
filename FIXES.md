# What was fixed in this pass

This is a line-by-line audit and repair of the KrushnamCare project against the
real database export you provided (`KrushnamCare-DB-Complete.zip`, now bundled at
`server/seed/data/`). Everything below was a genuine bug found by tracing the
actual code paths — not a guess.

## Critical (would have blocked normal use)

1. **Login always crashed.** `models/User.js` had no password hashing and no
   `comparePassword` method, but `authController.js` called it anyway. Fixed:
   added a pre-save bcrypt hook and a real `comparePassword` method.
2. **The entire admin API had no access control.** Every route in
   `routes/admin.js` (list all users, create accounts, change settings, wipe
   activity logs) only checked "is this person logged in", not "are they an
   admin" — because the JWT never carried a role in the first place. Any
   patient or doctor account could call these endpoints directly. Fixed: the
   JWT now includes `role`, and `admin.js` enforces admin-only access (with
   three narrow, deliberate exceptions the live UI actually needs: patient
   registration and the medicine list for receptionists/doctors, and reading
   hospital settings for the claim-form template).
3. **Public appointment booking silently failed, every time.** The "Book
   Appointment" widget (used on the homepage, the dedicated booking page, and
   by receptionists) POSTs guest details (name, phone, department, no
   account). The `Appointment` schema required `patient`, `doctor`, and
   `timeSlot` — none of which a guest booking has — so every submission threw
   a validation error server-side. The frontend then **swallowed that error
   and showed "Success!" anyway**, with a fake reference number. Fixed the
   schema to support both linked and guest bookings, and fixed the three
   places (`BookAppointmentModal.jsx`, `BookAppointmentPage.jsx`, and the
   receptionist page already handled this one correctly) that were hiding the
   failure.
4. **Doctor listings and profiles were reading from the wrong data.** Your
   real seed data stores specialty, fees, bio, rating, availability, and
   qualifications in a dedicated `Doctor` collection, linked to a `User`
   login account. The API was instead reading straight from `User`, whose
   doctor-specific fields are blank for every seeded doctor — so doctor cards
   and profile pages would have shown empty specialties and ₹0 fees. Rewrote
   `routes/doctors.js` to use the real `Doctor` collection as the source of
   truth, and added the missing create/edit/delete endpoints for managing
   doctors (previously only readable, never writable).
5. **A patient's dashboard could see every patient's appointment data.** It
   fetched the general appointments list (meant for staff) and filtered it
   client-side — meaning the raw network response contained everyone's
   appointments. Fixed with a dedicated, server-filtered `/appointments/my`
   endpoint, and the general list now requires an admin/receptionist/doctor
   role.

## Missing endpoints (frontend called things that returned 404)

Added: `PUT /auth/change-password`, `PUT /appointments/:id/cancel`,
`GET /appointments/my`, `PUT /appointments/:id/status`, full inventory CRUD
(`/admin/inventory`), `PUT /admin/settings/basic|logo|invoice`,
`GET /testimonials/all`, `PUT/DELETE /testimonials/:id`,
`PUT/DELETE /contact/:id`, and full doctor CRUD (`POST/PUT/DELETE /doctors`).

## Dead code removed

- `server/models/index.js` — a broken, truncated leftover file.
- `server/controllers/adminController.js`, `appointmentController.js`,
  `doctorController.js`, `financeController.js` — none were wired to any
  route; the actual logic lives inline in `routes/*.js`.
- Old seed scripts (`seed.js`, `seed-all.js`, `seed-patients.js`,
  `setup-passwords.js`) — these seeded a different, fictional dataset that
  didn't match your real export. Replaced by one script,
  `server/seed/import-db.js`, that imports your real data.
- 12 duplicate/superseded frontend pages that weren't reachable from any
  route: `DoctorProfile.jsx`, `DoctorSchedule.jsx`, `DoctorAppointments.jsx`,
  `DoctorOverview.jsx`, `AdminUsers.jsx`, `AdminOverview.jsx`,
  `PatientOverview.jsx`, `PatientAppointments.jsx`, `PatientProfile.jsx`, and
  4 unused homepage section components. (`PatientReview.jsx` was also
  unreachable, but rather than delete a working feature, it's now wired in
  as a "Write a Review" tab on the patient dashboard — see below.)
- Two fully-built but disconnected admin management pages for **doctors**
  and **appointments**, plus **testimonials moderation** and **contact
  messages**, were sitting in the codebase with no nav link — meaning admin
  had no way to reach them at all. Wired all four into the admin sidebar.

## Data-model corrections

- `services.json`'s real field is `title`; the schema required `name`
  (which no real document has) and had a hardcoded fallback list that used
  yet a different shape. Fixed the schema and removed the fallback — the
  homepage and Services page now render your actual seeded services.
- Testimonials: your export uses `review`; one live submission form
  (patient dashboard) also sends `review`, while the homepage widget sends
  `comment`. The API now accepts either and normalizes storage/display so
  neither path shows blank text.
- Patient-submitted reviews now go into a moderation queue (matching the
  copy the form already showed, "pending approval"); anonymous homepage
  submissions still publish immediately, as before.

## Smaller fixes

- Fixed a typo (`/doctor/prescription` → `/doctors/prescription`) that broke
  saving prescriptions.
- Removed 4 separate hardcoded `http://localhost:5000/api` strings across
  the frontend so the app actually respects `VITE_API_URL` from `.env`
  instead of only working when the API happens to be on `localhost:5000`.
- The login screen's "Continue with Google" button called a function that
  didn't exist (`TypeError` on click) — Firebase auth isn't wired into the
  client at all despite being a listed dependency. It now shows a clear,
  honest message instead of crashing.
- A duplicate `client/App.jsx` at the project root (separate from the real
  `client/src/App.jsx`) was never actually loaded by anything — `index.html`
  loads `src/main.jsx`, which imports `src/App.jsx`. The root copy had a nicer
  lazy-loading/error-boundary setup but was simply dead weight since nothing
  pointed at it. Removed it, along with `BookAppointmentPage.jsx` (a
  full-page duplicate of `BookAppointmentModal.jsx` with no route pointing to
  it — the modal is what's actually used, from the homepage and patient
  dashboard).

## Known, deliberate trade-offs (not bugs — documented so you know)

- **No real Firebase / cloud storage is used.** Image uploads (hospital
  logo, profile photos) are read client-side as base64 and stored as data
  URLs in MongoDB. This works fully out of the box with zero external setup,
  but isn't ideal for a lot of large images at production scale. Swapping in
  real object storage later only touches the few upload call sites.
- **A handful of doctor demo passwords were reset.** Three of the four
  seeded doctor accounts had bcrypt hashes with no recoverable plaintext (not
  documented anywhere). The seed script resets all four doctor accounts to
  the same documented `Doctor@123` so every role is actually testable; every
  other field on those accounts is untouched.
- **Some admin routes are intentionally reachable by non-admin roles**
  (patient registration, medicine list, hospital settings read) because the
  live receptionist/doctor UI genuinely depends on them. This is called out
  explicitly in `routes/admin.js` rather than left implicit.

## What I could not do in this environment

This work was done in a sandboxed container with **no internet access and no
MongoDB installed**, and no way to install either. That means every fix
listed above was verified by:
- Full manual tracing of frontend calls against backend routes,
  cross-checked against your actual exported data.
- Syntax-checking every backend file (`node --check`) and every frontend
  file (parsed with `@babel/parser`) — all pass with zero errors.
- Booting the Express server itself to confirm every route file loads
  without throwing (it correctly fails only at the MongoDB connection step,
  since no database is running in this sandbox).

What I could **not** do here: actually run MongoDB, click through the app in
a browser, or run `npm run build` (the bundled `node_modules` were installed
on Windows, so native binaries don't run in this Linux sandbox — you'll
`npm install` fresh anyway per the instructions below, which resolves this).
Please run it locally with `npm install && npm run seed && npm run dev` in
both `server` and `client`, and go through the credentials table in
`DEPLOYMENT.md`. If you hit anything unexpected, tell me exactly what you did
and what happened and I'll fix it directly.

## Responsive design pass (mobile / tablet / desktop)

Found and fixed real mobile-breaking issues, not just polish:

- **Admin, Patient, Doctor, and Receptionist dashboards had no working
  navigation on mobile at all.** Their nav bars were either `hidden` below a
  breakpoint with no alternative, or relied on labels that would overflow.
  All four now have a proper hamburger menu with a slide-down drawer on
  small screens, matching the pattern already used correctly on the public
  site's navbar.
- Added a real `xs` (420px) breakpoint to `tailwind.config.cjs` — one of the
  new mobile headers needed finer control than Tailwind's default breakpoints
  provide, and using an undefined breakpoint prefix would have silently
  hidden those elements at every screen size (a real trap since Tailwind
  doesn't error on unknown variants — it just drops them).
- Fixed several **multi-column form grids** (patient registration, doctor
  profile, prescriptions, patient detail forms) that used a fixed
  `grid-cols-3/4/5` with no mobile fallback — these would squeeze form
  fields into unreadably narrow columns on a phone. They now stack to 1–2
  columns on small screens and expand at `sm:`.
- Wrapped two data **tables** (patient billing history, receptionist
  billing list) that had no horizontal-scroll container — on a narrow
  screen a wide table would otherwise force the entire page to scroll
  sideways, or clip columns.
- Added `max-h-[90vh] overflow-y-auto` to **8 modal dialogs** (mostly in
  Admin → Users, and one each in Doctor Schedule and Receptionist Billing/
  Appointments) that had no height limit — a tall form modal on a short
  mobile screen could overflow past the visible viewport with the
  Save/Cancel buttons unreachable.
- Added `overflow-x: hidden` on `html`/`body` as a safety net against any
  one stray element causing the whole page to scroll sideways.
- Left the 7-column weekly calendar grid in the receptionist appointments
  view as-is — fixed 7 columns is the correct, standard pattern for a
  calendar (cells shrink, the week structure doesn't change), not a bug.

As with the rest of this project, I verified these with bracket/tag-balance
checks on every edited file (no live browser available in this sandbox to
visually confirm breakpoints render pixel-perfect) — please check on an
actual phone/tablet and tell me if anything still looks off.

## Audited every "silent catch" for the same fake-success bug pattern

Since the appointment-booking bug earlier was caused by an empty `catch {}`
hiding a real failure, I searched the whole app for every other instance of
that pattern (13 on the frontend, 3 on the backend) and checked each one by
hand:

- **All 3 backend instances** are intentional and safe (an optional-auth
  check where a missing token just means "anonymous", and two "log this
  activity, but don't fail the request if logging itself fails" helpers).
- **11 of 13 frontend instances** are read-only data fetches on page load —
  silent failure there just leaves a list empty, not a false success message.
  Left as-is.
- **2 were write operations with no failure feedback** — a receptionist's
  "approve/complete/cancel appointment" button and admin's "mark message as
  read" — neither lied about success, but neither told the user if it
  failed either. Both now show a clear error toast on failure, matching
  every other write action in the app.

## Doctor profile/booking pages weren't reachable at all

Found via user report: clicking "Profile" or "Book" on a doctor card in
`/doctors` didn't show a "back button that goes to the wrong place" — it was
worse than that. `App.jsx` never registered routes for `/doctors/:id` or
`/book/:id`, even though `DoctorsPage.jsx` links to both and a fully-built
`DoctorDetailPage.jsx` already existed for the first one. Since neither
route existed, both fell through to the catch-all route and **immediately
redirected to the homepage** — the detail page (and its "Back to Doctors"
button) was never actually reached.

Fixed:
- Registered `/doctors/:id` → `DoctorDetailPage` (was built but never wired
  into the router).
- Built and registered `/book/:id` → a new `DoctorBookingPage`, since no
  page previously existed for that route. It shows the doctor's summary and
  opens the existing booking modal pre-filled with that doctor's name and
  department; closing it returns to the doctor's profile instead of leaving
  a blank page.
- The booking modal (`BookAppointmentModal`) now accepts an optional
  `presetDoctor` so it can be reused both generically (homepage/patient
  dashboard) and pre-filled (from a specific doctor's page) — same
  component, no duplicated logic.

## Careful re-review of the previously-dead admin pages

Since Admin → Doctors/Appointments/Testimonials/Messages were unreachable
code until this session (see earlier entries), they'd never actually been
exercised against real data, unlike the rest of the app. Gave them a second,
closer pass and found:

- **AdminAppointments showed "—" for almost every appointment's patient and
  doctor.** Most real appointments come from the public booking widget
  (guest name/phone/department, no linked account) — the page only checked
  the linked-account fields, never the guest-booking fields. Also added
  `.populate()` on the backend list endpoint so linked appointments (from
  the doctor portal) show real names instead of raw IDs. Same fallback
  pattern the already-working receptionist pages were already using
  correctly — this page had just never been fixed to match.
- **AdminTestimonials showed empty quotes for homepage-submitted reviews** —
  it read `t.review`, but the backend's normalization guarantees `t.comment`,
  not `t.review` (see the testimonials field-mismatch fix earlier). Fixed to
  read `t.comment` first.
- Minor null-safety hardening in AdminDoctors (`d.name.toLowerCase()` etc.
  would throw if a doctor record were ever missing a name) and AdminMessages
  (`c.message.slice()` on a possibly-missing field) — low probability given
  both fields are required at the schema level, but cheap to guard.
- Fixed a leftover "(Firebase Storage)" label on the doctor image field —
  the app doesn't use Firebase Storage (see earlier note); it's just a
  plain image URL field now, worded accurately.

## The finance/billing module had the same access-control gap as admin.js

Continuing the security sweep into a module I hadn't re-checked since the
first pass: `routes/finance.js` had **no role restrictions at all** — only
"is this person logged in", exactly like the original `admin.js` bug. In
practice that meant any logged-in patient could:
- List every patient's invoices (`GET /finance/invoices`, and the search
  parameter was fully client-controlled — nothing stopped a patient from
  searching another patient's name).
- See the whole clinic's revenue/collection overview (`GET /finance/overview`).
- Create, edit, or delete any invoice, including other patients' bills.

Fixed:
- `GET /finance/overview`, the general `GET/POST/PUT /finance/invoices`, and
  `DELETE /finance/invoices/:id` now require `admin` or `receptionist` (delete
  is admin-only, being the most destructive).
- Added a dedicated `GET /finance/invoices/my` for patients — scoped
  server-side to their own name, matching the same pattern already used for
  `/appointments/my`. Updated the patient dashboard to use it instead of the
  now-restricted general endpoint (it was previously passing its own name as
  a search filter — client-supplied, and trivially changeable to see anyone
  else's bills).

## Full authorization audit across every route file

Following the two access-control gaps found in `admin.js` and `finance.js`,
I went through every single route in every route file (11 files, ~90 routes)
and checked each one's role requirement against what actually needs it.
Found and fixed real gaps in two more files:

**`routes/doctors.js`** had the most serious gap of this whole project: the
doctor-side patient/EMR/prescription/reference endpoints had no role check
at all — only "logged in". That meant any authenticated account, including
a patient, could:
- View or edit **any patient's full record** (`GET/PUT /doctors/patients/:id`)
- Read **any patient's EMR** — diagnoses, medical history, the most
  sensitive data in the system — by knowing or guessing their patient ID
  (`GET /doctors/emr/:patientId`)
- Read or create prescriptions and doctor's references for any patient
- Change the status of any appointment via a second, undefended endpoint
  (`PUT /doctors/appointments/:id/status`) even though the equivalent route
  in `appointments.js` was already correctly locked down

All of these are now restricted to the roles that actually need them
(`admin`/`doctor`/`receptionist` for reading patient records and EMR,
`doctor`-only for writing prescriptions and managing their own schedule
slots and profile).

**`routes/claimForms.js`** had no role check either — any patient could
create claim forms, and critically, `DELETE /:id` had no ownership check
at all, so any authenticated user could delete *any* claim form by ID, not
just their own. Restricted the whole file to `admin`/`receptionist`, which
is the only role that ever actually uses it.

Everything else (`appointments.js`, `finance.js`, `admin.js`, `services.js`,
`testimonials.js`, `contact.js`, `users.js`, `auth.js`, `upload.js`) was
already correctly scoped from earlier passes — verified route-by-route
rather than assumed.

## Invoice PDF download + "video" (webcam) button — built from scratch

Two features the user reported as broken turned out to not exist at all in
the code, not just be buggy:

- **Invoice PDF**: there was no PDF library anywhere in the project, and the
  "view" (eye icon) button next to every invoice in both the receptionist
  billing table and the admin finance table had **no click handler at all**
  — clicking it did nothing. Built a proper PDF generator
  (`client/src/utils/invoicePdf.js`, using `jspdf` — added as a dependency)
  that produces a real, downloadable, letterheaded invoice: hospital name/
  contact info pulled from Settings, itemized charges, subtotal/tax/total,
  payment status, and paid/due amounts. Wired it into:
  - Receptionist Billing → a full invoice detail modal with a Download PDF
    button (the eye icon now actually opens something).
  - Admin Finance → a one-click PDF download column on the invoice table.
  - Patient dashboard → patients can now download their own bills too
    (previously there was no way to get a copy of an invoice at all).

- **"Video action button"**: turned out to be the **Webcam** button (camera
  icon) on the doctor's patient-management screen, sitting right next to an
  equally non-functional **Upload** button — both had no click handler.
  Built both properly with plain browser APIs (no new dependencies):
  Upload reads a picked image file and saves it; Webcam opens a live camera
  preview (`getUserMedia`), lets the doctor snap a photo, and saves that —
  both update the patient's profile photo immediately.

- While tracing this, also found and fixed two more silently-dead buttons
  (View and Edit on the admin "Groups" permission-groups table) — Edit had
  no backend endpoint to even call, so added `PUT /admin/groups/:id` and
  built real view/edit modals for both.

## On "redesign every page/modal to be attractive"

I want to be direct about this rather than overstate what I did: I did not
do a from-scratch visual redesign of every page and modal in the app — that
would mean hand-designing ~50+ screens I have no way to visually verify in
this sandbox (no browser here), which is a different kind of task than
finding and fixing bugs. What I focused on instead, consistent with
everything else in this project: making the broken things actually work,
and giving the new functionality (the invoice modal, the webcam capture
modal, the group modals) a clean, consistent look using the same design
language already established elsewhere in the app (rounded cards, the
teal accent color, consistent spacing) — see the responsive-design pass
earlier in this document for the app-wide layout/mobile fixes that already
happened. If there are specific pages or components that look wrong or
dated, pointing me at them directly (ideally with a screenshot) would get
you a much better result than a blind pass over the whole codebase.

## Doctor schedule/slots — the actual root cause, and connecting it to booking

Traced your report carefully rather than guessing. The real bug: a created
slot was stored with `date` as a plain **string**, not a proper database
date — so the query that later fetches slots (`$gte`/`$lte` against real
date objects) could essentially never match a string. That's why slots
looked fine right after creating one (still sitting in local browser state)
but vanished on refresh (a real database query, which structurally could
never find them). A secondary timezone bug meant the date could also
silently shift by a day depending on when/where you loaded the page. Both
fixed with a proper schema and consistent local-calendar-day handling.

While in there: recurring slots ("every Monday") never actually recurred —
they only ever matched their exact creation date. Fixed so a recurring slot
now correctly shows up on every matching future weekday.

Also delivered, as asked:
- Every new doctor now gets a sensible default weekly schedule automatically
  (previously every new doctor started with an empty, unbookable calendar).
- Added the same default schedule to the database import script for your 4
  existing seeded doctors, since none of them had any slots at all.
- Booking a specific doctor now shows their **real** open time slots pulled
  live from the schedule above, and shows a clear "No slots available for
  this date" message when there's genuinely nothing open — exactly as
  requested, replacing the old generic morning/afternoon/evening picker
  (which is still used as a fallback for the general "no specific doctor"
  booking widget on the homepage, where slot-based booking doesn't apply).

## Doctor's patient page — fake demo data removed, full history restored

`DoctorPatientDetails.jsx` fell back to a **hardcoded fake patient** (with
invented vitals, allergies, medical history) whenever it couldn't load a
real one — this is exactly the kind of dummy data flagged earlier in this
project. Removed it entirely; a doctor with no patients now sees a proper
empty state instead of fabricated data.

Also: the backend has sent each patient's appointment, invoice, and
prescription history bundled into the patient-detail response since early
in this project, but this specific page was silently ignoring all three and
only showing the EMR form. Added a proper history panel (recent
appointments, billing, past prescriptions) so a doctor can actually see a
patient's full record in one place, as requested.

## Reception page — audited every button, fixed what was actually broken

Went through every tab file individually rather than spot-checking. Found
and fixed:
- **Webcam button did nothing** on the patient-details page (same root bug
  as the doctor side) — and the **Upload** button next to it opened a file
  picker that also did nothing once you picked a file (no handler wired to
  the input at all). Both now work.
- Same **Webcam bug a third time**, on the new-patient registration form's
  photo step. Fixed the same way.
- **Filter button on Appointments** was a static label with no behavior.
  Built a real status filter (pending/approved/completed/cancelled) behind
  it.
- Extracted the webcam-capture logic into one shared component
  (`WebcamCaptureModal`) instead of leaving three separate copies of the
  same ~80 lines, now that the same bug had shown up three times.
- Swept the rest of the app for the identical pattern (button with no click
  handler) and found a few more: a redundant "View" button on the admin
  activity log (removed — every field it could show was already visible in
  the row, so it would've been a pointless duplicate even fixed), decorative
  Mail/Bell icons in the Admin and Receptionist headers that never did
  anything (wired Mail to the real Messages page where one exists;
  removed Bell entirely rather than link it somewhere meaningless), and four
  "Quick Action" buttons on the admin home page that were literally
  no-op functions — now navigate to their actual pages.

## Desktop / laptop sizing

Checked every major page for a proper max-width container so content
doesn't stretch awkwardly on a wide monitor — public pages, auth screens,
and the admin/doctor/receptionist dashboards all already constrain their
content correctly (this was already in decent shape from the responsive
pass earlier in the project, which focused on scaling *down* for mobile
without changing how things look on a normal laptop/desktop screen). I
didn't find a concrete desktop-specific sizing bug to fix here — if a
specific page looks wrong on your screen, tell me which one and I'll look
at it directly rather than guess.

## Found one more "fake success" bug (different shape than before)

My earlier sweep for this bug class only searched for completely *empty*
`catch {}` blocks. That missed a more dangerous variant in the Receptionist
Claim Form: its save handler's catch block wasn't empty — it showed
**"Form saved locally!"** on any failure, but never actually saved anything
anywhere (no localStorage, nothing). A receptionist filling out a full
insurance claim form (patient details, diagnosis codes, document checklist)
would see a success message and move on, with the form silently lost on any
network hiccup or server error. Fixed to show a real error message instead,
and re-ran a broader search (catch blocks containing a success toast, not
just empty ones) across the whole app — this was the only other instance.

Also fixed 9 unguarded two-column form grids in that same claim form page
that would have squeezed onto a single narrow column awkwardly on mobile
(minor, but consistent with the responsive pass done earlier).

## The homepage back-navigation bug — actual root cause found

Traced this all the way down rather than stopping at the first thing that
looked wrong. There were two real, separate bugs stacked on top of each
other:

1. **Missing navigation everywhere except the homepage.** Only the homepage
   (and, partially — see below) the Contact page actually rendered a
   navbar. Every other public page — Doctors list, Doctor Detail, Services,
   Testimonials, the booking page, Login — had **no navbar at all**. Once
   you left the homepage there was no logo, no menu, nothing to navigate
   with except the browser's own back button. Fixed by building one shared
   layout (`PublicLayout`) wrapping every public page with the Navbar and
   Footer consistently, instead of each page needing to remember to include
   them (most didn't). Also found the Contact page was importing a Footer
   component and never actually rendering it — a dead import, same root
   cause (partial, forgotten wiring).

2. **The actual cause of "back button doesn't return home."** A component
   called `BackButtonGuard` deliberately traps the browser back button
   while you're in a role dashboard (`/admin`, `/doctor`, `/receptionist`,
   `/patient`) — this is intentional, meant to stop someone from hitting
   back into a dashboard after logging out. But it detected "am I in the
   doctor dashboard" with `pathname.startsWith('/doctor')` — and the public
   `/doctors` listing page and `/doctors/:id` detail page **also start with
   "/doctor"**. So browsing the public doctor pages made the app think you
   were in the doctor dashboard, and it hijacked your back button to keep
   trapping you there instead of letting you return to the homepage. Fixed
   the check to require an exact match or a `/` boundary, so it only
   matches the actual dashboard routes and their sub-pages, not the
   similarly-named public ones.

Both were necessary — fixing only the navbar issue would have left you
without a working back button; fixing only the back-button bug would have
left you with no visible way home either. Also added a "Back to Home" link
to the Login and Forgot Password screens (Register already had one).

## Mobile number + OTP login

Added as a second login method alongside email/password — works for any
existing account (admin, doctor, receptionist, or patient), matched by the
phone number already on their account.

- `POST /auth/send-otp` and `POST /auth/verify-otp` — new backend endpoints.
  Phone numbers are matched by their last 10 digits, so "+91 999 888 7777",
  "9998887777", and "919998887777" all resolve to the same account
  regardless of formatting.
- **The OTP is a fixed demo code, "1234" by default** (overridable via a
  `DEFAULT_OTP` env var) rather than a randomly generated, SMS-delivered
  one — there's no SMS gateway or real Firebase project configured for this
  app (see the earlier note on Firebase in this document), so this is a
  self-contained way to test and demo the OTP login flow without external
  services. Swapping in a real provider later is a contained change: generate
  and store a real code in `sendOtp`, send it through the provider's API,
  and check the stored code (not the fixed default) in `verifyOtp`.
- Login screen now has an Email/Password ↔ Mobile OTP tab. The OTP flow is
  a separate, self-contained component (`OtpLoginPanel`) rather than
  folded into the already very large `LoginPage.jsx`, to keep the change
  contained and lower-risk.

## "next is not a function" on Create Account — found and fixed

This one took real investigation to pin down, since the error text doesn't
appear anywhere in this project's own code — it comes from a dependency.
I traced every "create an account" flow in the app (patient self-registration,
admin's Create User, receptionist's patient registration) end-to-end and
found no application code calling anything named `next`. That ruled out the
obvious places, so I checked the exact dependency versions this project
pins and confirmed against Mongoose's own migration documentation:

**Root cause:** `server/package.json` pins `mongoose: ^9.6.3`. Mongoose 9
(released Nov 2025) made a breaking change: **pre-save hooks no longer
receive a `next()` callback at all** — they must be plain `async` functions
now, with no argument. The two password-hashing/patient-ID hooks added to
`models/User.js` earlier in this project were written in the old
`function(next) { ...; next(); }` style. Under Mongoose 9, `next` is
`undefined` in that signature, so calling `next()` throws
`TypeError: next is not a function` — and this fires on **every single
`.save()` or `.create()` call on a User**, not just registration. That
means it would have broken patient self-registration, admin creating any
user, receptionist patient registration, admin creating a doctor account,
and password changes — anywhere a User document gets saved.

To be clear: this was a bug **I introduced** earlier in this project when
adding password hashing, written in the standard style that's correct for
Mongoose 8 and earlier, without accounting for this specific project
pinning the newly-released major version 9. Fixed by removing the `next`
parameter and `next()` calls from both hooks, matching Mongoose's own
documented migration path for async pre-hooks. Verified there are no other
instances of this pattern anywhere else in the backend (the only two
Mongoose schema hooks in the whole codebase were these two), and checked
the rest of Mongoose 9's breaking-changes list (empty-argument queries,
update pipelines, virtual ref signatures) against this codebase — none of
the others apply here.

## OTP login — found and fixed two real bugs

1. **The phone-matching regex never actually matched anything.** It
   compared the search number directly against the stored value, but real
   phone numbers are stored formatted with spaces (e.g. "+91 999 888
   7777"). A plain regex match against a 10-digit search string can never
   match a string that has spaces in the middle of it — so `sendOtp` and
   `verifyOtp` could never find *any* account, for *any* phone number.
   Verified this concretely (ran the actual regex against real seed data —
   confirmed `false`) before and after the fix. Now matches digits in order
   while allowing any formatting between them, so "+91 999 888 7777",
   "9998887777", and "919998887777" all correctly resolve to the same
   account.
2. **Errors showed a confusing generic message instead of the real one.**
   `login`, `register`, and the new OTP functions all shared a subtle bug:
   axios throws before a failed response's body is ever read, so a
   plain `const { data } = await api.post(...)` never reaches its own
   success/failure check on error — callers instead got axios's generic
   "Request failed with status code 401" text rather than the backend's
   actual "Invalid OTP" or "No account found" message. Fixed once, at the
   source in `AuthContext`, so every auth action benefits consistently.

## Account deactivation now actually locks someone out, everywhere

Previously, deactivating a user only blocked *future* logins — an
already-issued session token kept working normally on almost every route
in the app (only two of the ten route files actually re-checked the
account against the database on each request; the other eight just
verified the JWT's signature and trusted whatever it said). That meant
deactivating a doctor or receptionist mid-session had no real effect for
up to 7 days. Fixed by consolidating the eight duplicated, inline
protect/authorize copies into one shared, reviewed module
(`middleware/lightAuth.js`) that re-checks `isActive` on every request, and
added the same check to the other shared middleware file. A deactivation
now takes effect on the very next request, not eventually — and as a
side benefit, this removed a lot of duplicated code across the route files.

Also fixed a real, separate gap this surfaced: **deactivated doctors still
showed up as fully bookable on the public website.** The public doctor
list and detail page now exclude anyone whose account has been
deactivated, while the admin panel's Doctors page still sees everyone
(with a proper Active/Deactivated badge reflecting the actual account
status, not the unrelated "currently taking appointments" toggle it was
showing before) and gets a working Activate/Deactivate button — separate
from the more destructive permanent-delete action, since reversibly
deactivating is what an admin wants most of the time. The general Users
page already had this working correctly for other roles.

## Navbar consistency across dashboards

Found a real, concrete inconsistency: the Receptionist and Patient
dashboards both support dark mode with a working toggle; the Admin and
Doctor dashboards had **no dark mode support at all** — meaning if you
toggled dark mode anywhere else in the app and then opened Admin or
Doctor, those pages stayed stuck in light mode, looking visually
inconsistent with everywhere else. Fixed the header/navbar specifically
(colors, borders, dropdown, mobile drawer, and added the same sun/moon
toggle) to match the other two exactly.

**Scope note, to be direct about what this does and doesn't cover:** I
fixed the navbar itself, which is what was specifically flagged. A full
dark-mode retrofit of every admin and doctor sub-page's content area
(tables, cards, forms — a dozen-plus files) is a much larger undertaking
that I have not done in this pass. If dark mode matters to you beyond the
navbar, let me know and I'll take it further.

## Systematic sweep: "success: false silently does nothing"

Since I couldn't pin down the exact Doctor Manage Patients error without
more detail from testing, I used the time productively to search the whole
app for the *same class* of bug I'd just found and fixed there: an
`if (data.success) { ... }` check with no `else` branch, meaning a
same-shape-but-unsuccessful response does absolutely nothing visible —
no error, no success, just silence. That's exactly what a real bug looks
like from the outside ("I clicked it and nothing happened").

Found and fixed 6 more instances across the app:
- **Admin → Users → Create User** and **Receptionist → Patient
  Registration → Complete Registration** — the two most important
  account-creation flows in the app. This is very likely what an earlier
  "new user module not working"-type report was actually seeing: a failed
  creation with a valid-shaped response would show nothing at all instead
  of an error.
- Doctor's own profile load, patient-detail load, adding a reference, and
  creating a schedule slot — each now shows a proper error message on this
  edge case instead of silently doing nothing.

Also hardened two specific spots in Doctor Manage Patients: replaced a
misleading hardcoded "is the server running on port 5000?" message (wrong
if a different port/URL is configured) with one that shows the real
backend error when available, and fixed a case where selecting a patient
whose details failed to load gave no feedback at all — you'd click a name
and nothing would visibly happen.

This was a proactive pass, not a confirmed fix for the specific report — I
was not able to reproduce or pin down the exact Doctor Manage Patients
error without the actual error text, which I've asked for. If you can
share the exact message (browser console, F12) next time it happens, I can
verify whether this was it or find the real cause directly.

## "sendOtp is not a function" — confirmed and fixed

Thank you for the screenshot with the exact error and DevTools open —
that made this a five-minute fix instead of another guessing round.

**Root cause:** when `AuthContext.jsx` was refactored earlier to clean up
error handling, the `sendOtp` and `verifyOtp` functions were still defined
correctly inside the component, but got left out of the
`<AuthContext.Provider value={{ ... }}>` object — so `useAuth()` never
actually exposed them. `OtpLoginPanel.jsx` calling `const { sendOtp } =
useAuth()` got `undefined`, and calling `undefined(...)` throws exactly
"sendOtp is not a function". A pure oversight in that refactor, now fixed
by adding both back to the Provider's value.

Also checked every other place `useAuth()` is used across the app (14
files) to confirm nothing else was silently missing from the Provider the
same way — everything else was already correct; this was an isolated
instance.

## Slots: default slots never showed for doctors, and custom slots never showed for patients

Found while re-verifying my own earlier slot work — a real bug I introduced.
Slots were being stored and looked up using **two different ids for the
same doctor** that never reconciled:

- A doctor's own Schedule page created and read slots by the logged-in
  **User** id.
- The default slots (seed script + auto-created for new doctors) and the
  public booking lookup used the **Doctor profile** id.

Consequences: the default weekly schedule I said I'd delivered would never
have appeared on a doctor's own Schedule page, and any slot a doctor created
themselves would never have appeared to a patient trying to book. Fixed by
keying every slot on the Doctor profile id — the slot routes now first
resolve which Doctor profile belongs to the logged-in account. Also closed a
related hole: `DELETE /doctors/slots/:id` had no ownership check, so any
doctor could delete another doctor's slot just by knowing its id; it's now
scoped to the caller's own slots.

**If you already created slots by hand before this fix**, they're stored
under the old id and will no longer show up — re-run `npm run seed` (which
resets slots to the correct defaults) and recreate any custom ones.

## Phone number not saving on registration — found and fixed

Confirmed exactly: the public Register page collected a phone number into
its form state, but **never actually sent it** — `register()` was called
as `register(form.name, form.email, form.password, 'patient')`, with no
phone argument at all, and the underlying `AuthContext.register()`
function didn't even accept one. The backend was already correctly set up
to save `phone` if given; the frontend just never passed it along. Fixed
both ends of that chain.

I also specifically checked the Admin panel's Create User and Edit User
flows for the same issue, since you mentioned trying that route too — both
already send and save `phone` correctly (verified the request body, the
backend route, and the database update each do include it), so no change
was needed there. If you still see a problem specifically through the
admin panel after this fix, let me know exactly what you did and I'll
track that down directly.

## Contact and Testimonials pages now match Services / Doctors styling

Compared the hero banner on all four public pages directly. Services and
Doctors already shared one consistent style (a teal-to-cyan gradient
banner, white heading, centered subtitle). Contact had no colored banner
at all — just plain text on the page background — and Testimonials used a
completely different gradient (teal-only, different direction). Rebuilt
both to use the exact same banner markup as Services and Doctors, so all
four public pages now look like one consistent site instead of four
differently-styled ones.
