# App Store and Google Play listing

Everything the two store forms ask for, ready to paste. Bundle ID / package: `com.elcaptain.app` (can't change after the first upload).

## Basics

| Field | Value |
| --- | --- |
| App name | El Captain · الكابتن |
| Category | Health & Fitness |
| Age rating | 4+ (Apple), Everyone (Google): no violence, gambling or user chat |
| Price | Free. Sessions are real-world services paid by card (Paymob) or cash, so no in-app purchase is needed (App Store guideline 3.1.3(e)) |
| Support URL | https://el-captain.app/contact |
| Privacy policy URL | https://el-captain.app/privacy |
| Account deletion URL (Google) | https://el-captain.app/privacy (section "Your choices") |
| Marketing URL | https://el-captain.app |

## Text, English

**Subtitle (Apple, 30 max):** Book sports coaches in Egypt

**Short description (Google, 80 max):** Find group sessions and private coaching near you, and book in seconds.

**Promotional text (Apple, 170 max):** Yoga, circuit, spin, strength, boxing, padel and more. Find a session that fits your day, book your spot, and pay by card or cash.

**Description:**

El Captain connects you with sports coaches across Egypt.

• Explore group sessions by sport, day and coach
• Book a spot in seconds, and pay by card or in cash at the session
• Ask a coach for a private one-to-one session at a time that suits you
• Keep all your upcoming and past sessions in one place
• Cancel up to 2 hours before the start for a full refund

Coaches: set up your profile, add your sports, places and prices, and run your group and private sessions from one app. Every coach is reviewed before going live.

Available in English and Arabic.

**Keywords (Apple, 100 max):** fitness,coach,trainer,yoga,gym,workout,padel,boxing,spin,cairo,egypt,class,personal training

## Text, Arabic

**Subtitle:** احجز مع مدربين رياضة في مصر

**Short description:** لاقي تمرينات جماعية وتدريب خاص قريب منك، واحجز في ثواني.

**Promotional text:** يوجا وسيركت وسبين وقوة وبوكسنج وبادل وأكتر. لاقي تمرين يناسب يومك، احجز مكانك، وادفع بالكارت أو كاش.

**Description:**

الكابتن بيوصّلك بمدربين رياضة في كل مصر.

• استكشف التمرينات الجماعية حسب الرياضة واليوم والمدرب
• احجز مكانك في ثواني، وادفع بالكارت أو كاش في التمرين
• اطلب من مدرب تمرين خاص في الوقت اللي يناسبك
• كل تمريناتك الجاية والقديمة في مكان واحد
• الغي قبل البداية بساعتين وفلوسك ترجع كاملة

المدربين: اعمل بروفايلك، وضيف رياضاتك وأماكنك وأسعارك، وشغّل تمريناتك الجماعية والخاصة من تطبيق واحد. كل مدرب بيتراجع قبل ما يظهر.

متاح بالعربي والإنجليزي.

**Keywords:** رياضة,مدرب,جيم,يوجا,تمرين,بادل,بوكسنج,القاهرة,مصر,لياقة

## Apple App Privacy ("nutrition label")

Tracking: **No**. Every type below is **linked to the user** and used only for **App Functionality**.

| Category | Types |
| --- | --- |
| Contact Info | Name, Email Address, Phone Number |
| User Content | Photos or Videos (coaches), Other User Content (bio, certificates, session details) |
| Identifiers | User ID |
| Purchases | Purchase History |
| Other Data | Birth date, gender, favourite sports (optional) |

Not collected: location, contacts, health data, browsing history, card numbers (Paymob holds those), diagnostics, advertising data.

## Google Play Data safety

- Collected, not shared for advertising; all of it is required for app functionality except phone, birth date, gender and favourite sports (optional).
- Personal info: name, email, phone. Photos and videos: coach uploads. Financial info: purchase history. App activity: bookings.
- Encrypted in transit: **Yes**. Users can ask for deletion: **Yes** (in the app and on the web).
- Payment processing is by Paymob, which Google counts as a service provider, not "sharing".

## Review notes (both stores)

Reviewers need an account on el-captain.app to get past sign-in. `apps/web/prisma/seed-review.ts` makes both, with 16 open sessions (free yoga and paid circuit) by the demo coach "Captain Demo":

- Member: `appreview.member@el-captain.app`
- Coach: `appreview.coach@el-captain.app`

The password isn't in this repo (it's public); it's in the owner's password manager. Before each submission, top the sessions up: `REVIEW_PASSWORD=... npx tsx prisma/seed-review.ts` from `apps/web`.

Note for Apple: "Sessions are in-person sports classes run by independent coaches in Egypt. Payment is for these real-world services, by card through Paymob or in cash at the session, so In-App Purchase does not apply (guideline 3.1.3(e)). Account deletion: Profile → Settings → Delete account."

## Screenshots

- iPhone 6.9" (1320 × 2868) and 6.5" (1284 × 2778): 3 to 10 each. iPad isn't needed (`supportsTablet: false`).
- Google Play phone: 2 to 8, plus a 1024 × 500 feature graphic and the 512 × 512 icon.
- Suggested set: Explore, a session page, the pay sheet, My sessions, a coach profile, and the coach's sessions view, in English and Arabic.
