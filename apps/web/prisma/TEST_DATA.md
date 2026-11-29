# Test data

Everything `npm run db:seed:test` (`prisma/seed-test.ts`) adds to the database, so it can be removed later.
All test accounts use an `@test.elcaptain.com` email and the password `test1234`.

## Coaches

| Email | Name | Status | Also created |
| --- | --- | --- | --- |
| onboarding@test.elcaptain.com | Tamer Onboarding | INCOMPLETE | nothing yet |
| rejected@test.elcaptain.com | Rana Rejected | REJECTED | venue "Zamalek Gym", status events with a reason |
| pending@test.elcaptain.com | Omar Pending | PENDING | venue "Zamalek Gym", status event |
| suspended@test.elcaptain.com | Samy Suspended | SUSPENDED | venue "Zamalek Gym", status events with a reason |

Deleting these users removes their profiles, venues and status events (cascade).

## Members

member1@test.elcaptain.com … member8@test.elcaptain.com (Sara Mahmoud, Omar Khaled, Nour Hassan, Youssef Adel, Laila Farouk, Karim Samir, Hana Tarek, Mostafa Nabil).
Deleting them removes their bookings and private requests (cascade).

## Added to the seeded coach (coach@elcaptain.com)

- Venue "Test: Al-Azhar Park Lawn".
- 28 group sessions titled "Test: …" (Evening Circuit, Saturday Strength, Spin Express), three weeks back to three weeks ahead.
- One private session "Private yoga" for member5 and its accepted request; three pending and one declined private request.
- Sports Circuit, Strength and Spin added to the profile; city set to "Zamalek, Cairo" if it was empty.

## Open sessions to book (added 2026-11-29)

12 group sessions by coach@elcaptain.com titled "Test: Book me <sport> <n>", one a day from tomorrow, capacity 10, nobody booked: Circuit EGP 200, Strength EGP 300, Spin EGP 150, Yoga free. Every `npm run db:seed:test` tops them back up to 12 upcoming ones, so the booking flow can be tried again and again.

## Upcoming bookings for member1 (added 2026-11-29, by hand in SQL)

So the member dashboard shows "Your next session" and "Coming up":

- Session `test_upcoming_circuit` "Test: Evening Circuit" (Circuit, Tue Dec 1 2026, 6:00 PM Cairo) and session `test_upcoming_strength` "Test: Saturday Strength" (Strength, Sat Dec 5 2026, 8:00 AM Cairo), both group sessions by coach@elcaptain.com at "Test: Al-Azhar Park Lawn".
- Confirmed bookings `test_upcoming_b1` and `test_upcoming_b2` for member1@test.elcaptain.com (no payment rows).

They go away with the "Test: …" sessions in the cleanup below. Once those dates pass, the dashboard has no upcoming session again.

Cleanup: delete the `@test.elcaptain.com` users, then the sessions titled "Test: …" (including "Test: Book me …") and the "Private yoga" session (if not already gone with its member), then the "Test: Al-Azhar Park Lawn" venue.

## Deleted account (added 2026-11-29, by hand)

`deleted-cmx23uokp0000qtttqe2h6d9x@deleted.invalid` ("Deleted user"): made as delete-me@test.elcaptain.com with two bookings on "Test: Book me" sessions, then deleted through the account deletion code to check it. Its two bookings are cancelled. Cleanup: delete that user.

## App review accounts (added 2026-11-29, `seed-review.ts`)

`appreview.member@el-captain.app` and `appreview.coach@el-captain.app` ("Captain Demo", approved, venue "Demo Studio", 16 sessions titled "Morning Yoga" and "Evening Circuit"). They're for the store reviewers, so keep them until the apps are live. The password is not in the repo.
