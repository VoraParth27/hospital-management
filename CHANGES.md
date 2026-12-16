# KrushnamCare – changes in this release
- Rebranded AvdCare → KrushnamCare (UI, emails, DB name `krushnamcare`, token keys, seed data, packages).
- Admin Doctors page: doctor profiles auto-created/synced on role change; edit form fixed; demoted users hidden.
- Patient management (doctor + receptionist): nested address handling fixed, safe server-side update, patient-only edits.
- Doctor queue fixed (wrong ID lookup); doctor can only edit own profile.
- New UI: navy doctor portal sidebar, orange receptionist accent, navy patient accent; missing CSS classes defined.
- New login/register/forgot pages with logo; added /reset-password page.
- Security: no password hash from /auth/me or /users; Google endpoint disabled (was unverified); short-lived reset tokens; receptionists can only create patients; OTP login patients-only; password no longer logged.
- Re-run `npm run seed` (new DB name and demo emails). Users must sign in again.
