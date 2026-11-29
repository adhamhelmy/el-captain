# Roadmap

Open work, grouped by area. Each area is ordered by priority.

## Store launch

Apple takes ~1 week, Google ~3–4 weeks. Start Google first.

- [ ] **Sign up for Google Play** ($25, one time) as an individual
- [ ] **Sign up for Apple Developer** ($99 a year) as an individual
- [ ] **Start Google's closed test.** 12+ testers for 14 days. The 14 days are the slow part.
- [ ] **Code changes first** (see below)
- [ ] **Store listings:** screenshots, descriptions, privacy forms
- [ ] **Test logins for the reviewers** (one user, one coach)
- [ ] **Submit to Apple**
- [ ] **Submit to Google** once the 14 days are up

**Code changes first:**

- [x] **Account deletion works.** Members, coaches and studios, in the app and on the web profile. Upcoming bookings and sessions are cancelled and refunded; personal details and files wiped.
- [x] **Privacy policy page** on the website, plus Terms and Refunds (`/privacy`, `/terms`, `/refunds`; `?lang=ar` for the app). Linked from the footer, sign-up and app Settings.
- [x] **App IDs in app.json**: `com.elcaptain.app` on both. Can never change after launch.
- [x] **Photo permission text** for iOS (why the app needs photos). Camera and microphone are switched off.
- [x] **eas.json + live server address.** `preview` and `production` builds point at https://el-captain.app; store builds get their own runtime version (`app.config.ts`), Expo Go updates for partners keep working.
- [ ] **Live Paymob keys** on Vercel once Paymob activates the account.
- [ ] **Store listing**: text, privacy answers and review notes are in `docs/store-listing.md`. Still to do: reviewer accounts on production, screenshots.
- [ ] **Check Arabic** in a real build (it crashes in Expo Go, see Mobile)

## Security

- **Rate limits** on login, sign-up, forgot-password and resend, per IP and per email. Store them in the DB so they work on Vercel.
- **Private Blob storage for coach certifications.** `@vercel/blob` 2.8 supports private access. Existing files need migrating.
- **Security scanning.** Add `npm audit`, an ESLint security plugin and Semgrep to the checks.

## Coach

- **Smart scheduling**
- **Automated reminders** for upcoming sessions
- **Payments**
  - **Embedded card checkout.** Replace the redirect to Paymob's page with Paymob Pixel inside our own pages. Same intention and webhook. Web: the card form in the booking panel. Mobile: our own Pixel page in an in-app WebView sheet (works in Expo Go). Later, Paymob's native iOS/Android SDKs for Apple Pay in the app; needs custom builds. Check Pixel is enabled on the Paymob account first.
  - **Saved cards** (Paymob card tokens) and **Apple Pay** (ask Paymob to enable it).
  - **InstaPay.** Dropped for now. A first version was built (manual transfer to El Captain's InstaPay with a reference, confirmed by an admin) and taken out before merging. Revisit with a bank API that confirms transfers automatically.
- **Packages** (session bundles)
- **Ratings and reviews.** Only members who have attended a session with a coach can rate them. The Explore card already accepts a rating, but nothing stores ratings yet.
- **Performance notes** per member ★
- **Monthly performance report** ★
- **Analytics:** member attendance and coach-member stats
- **Online coaching.** Let coaches offer remote sessions, with its own booking flow. Left out of onboarding until it exists.

## Member

- **Guardian accounts.** A parent supervises the account of a member under 16.
- **Private requests: check coach availability first.** Today a member can request any future time. A clash with the coach's other sessions is only caught when the coach accepts (`TIME_CONFLICT` in `api/private-requests/[id]/accept`). Check the time against the coach's sessions when the request is sent, and only offer free times in the request form.
- **Private requests flow: more to come.** Rework the rest of the flow. Details to be added.

## Platform

- **Messaging:** coach-member chat and coach group chats
- **Notifications**
- **Map view**
- **Social logins:** Apple, Google, Instagram, TikTok

## Mobile

- **Arabic needs a review.** Switching to Arabic crashes the app on its reload ("Cannot find native module 'ExpoAsset'" in Expo Go; reloading JS brings it back), and the layout still has issues once it's up. `supportsRTL` is now on in app.json; check mirroring, the crash, and every screen in a development build, not just Expo Go.
- **Guest home page.** Guests land straight on Explore and have only two tabs, Explore and Log in. Give them a home screen of their own.

## Admin

- **Coach page:** real stats and sessions

## Maintenance

- **Blob orphan cleanup job** for uploads that were never saved to a profile
- **Coach public profile tags:** sports and languages render as plain text, because `CoachProfile.tsx` uses `onb.chip`, a class that doesn't exist in `onboarding.module.css`

---

★ = flagged as important
