# LAS VEGAS — Native app prototype
A separate Expo React Native client for the published LAS VEGAS restaurant in TAFRIVO. No changes to the existing site or database. Native menu, live prices, search, favorites, salad and bread customization, editable cart, Israel-local weekly opening hours (including overnight closing), WhatsApp orders and optional Smart Pager tracking. Loyalty opens the existing TAFRIVO club page. No online payments or background push.
## Run on your computer
Use Node 20.19+ (or the SDK-supported newer version). From this directory:
```sh
npm install
npx expo install --fix
npx expo-doctor
node order-utils.test.mjs
npx expo export --platform ios
npx expo start
```
Scan with a compatible Expo Go build or use a development build. Commit the generated lockfile after dependency verification.
## Release
The proposed bundle/package ID is com.ozaapex.lasvegas; confirm with the owner before first submission. Obtain final owner-approved app icon, splash, screenshots, support/privacy URL and store data disclosures. Set up EAS under the restaurant's account, run real-device tests on iOS and Android, then configure signing and store accounts. For Android internal testing: eas build --platform android --profile preview. For store builds: eas build --platform all --profile production. The app currently uses the existing public Supabase publishable key; never add any service-role key. Store submission is not completed.
## Acceptance checks
Load all published categories/items; switch language; verify favorite persistence; compare prices and sold-out items to the website; test wrap/baguette and cart quantities; confirm dine-in requires a table; test pickup with a consenting restaurant owner; ensure WhatsApp message is not treated as sent until user sends it; confirm no Smart Pager creation while disabled; when enabled, verify staff confirmation and native polling; check accessibility and network failure. Do not send a live order without the owner's consent.


## iPhone and TestFlight readiness (December 2026)
- No signed iPhone IPA, App Store submission or TestFlight invitation has been created yet. The Expo code is an app prototype.
- GitHub Actions now validates the iOS JavaScript bundle; that does not prove the native iOS app is signed or installable.
- The EAS simulator profile can produce an iOS Simulator-only build. It cannot install on the restaurant owner's iPhone.
- An authorized Apple Developer Program membership and Expo/EAS account, confirmed bundle ID com.ozaapex.lasvegas, final app icon, privacy disclosures and screenshots are required for the iPhone build.
- Under the approved accounts run: npm install; npx expo install --check; node order-utils.test.mjs; npx eas-cli login; npx eas-cli build:configure; npx eas-cli build --platform ios --profile production; npx eas-cli submit --platform ios --latest. Use App Store Connect to distribute through TestFlight after processing.
- Use only the public Supabase publishable key in this repository. Never commit credentials or signing files.
- Test on a real iPhone: open/closed menu, overnight Saturday shift, sold-out dish, baguette versus wrap, burger toppings, independent salad variants, editing cart without price changes, and WhatsApp checkout. Confirm that a WhatsApp draft does not count as a sent order.
- If Smart Pager is not enabled by the TAFRIVO super-admin, the app must not create a Smart Pager order.

## Release candidate 1.0.0 (2026-12-23)
- Added a provisional 1024×1024 LAS VEGAS wordmark app icon in black and gold; the restaurant owner must approve or replace it before store submission. The app targets iPhone (not an iPad-specific release).
- Added persisted language selection, the existing TAFRIVO privacy and support pages, stronger cart reconciliation, quantity and Smart Pager limit checks, and an optional WhatsApp-ready notification consent field. No new backend permissions, payments or activation settings were changed.
- The existing preview at https://ozaapex.github.io/TAFRIVO/las-vegas-preview/ is a safe browser demonstration, not the new native binary; it deliberately does not send real orders.
- Pinned npm dependencies with `package-lock.json`; use `npm ci`. Tests cover stale prices, invalid variants/removals, quantity preservation and pager limits. Native iOS simulator compilation is included in GitHub Actions; its unsigned `.app` cannot run on a physical iPhone. The actual device build and store submission remain gated on authorized Apple Developer access and Expo/EAS setup.
- Current public menu was checked without making a real order. Smart Pager and Loyalty were disabled by existing restaurant configuration at the time of testing, so their live order/notification flow still needs owner-authorized acceptance testing after activation.
- Expo SDK 57.0.34 / React Native 0.86.3 fixes the Hermes V1 regression found by Expo Doctor; the `expo-build-properties` scene lifecycle configuration is included for Xcode 27 / iOS 27 compatibility. The generated native iOS project is intentionally not committed (Expo Continuous Native Generation).

## App Store submission package
See [the complete release handoff](release/APP-STORE-HANDOFF.md), [draft privacy disclosure](release/PRIVACY-DISCLOSURE.md), [English review notes](release/REVIEW-NOTES.txt), and [localized store metadata](store.config.json). App Store notes, store metadata, the EAS production profile, black-and-gold startup screen, app-specific privacy and support links, local-data deletion and the native screenshot workflow are prepared. Actual screenshots must come from and be reviewed against the simulator/device; never upload mockup screenshots. Expo Metadata lint, Expo Doctor, order rules, metadata checks and iOS/Android JS exports were verified locally. Account ownership, authorized signing, TestFlight on a physical iPhone and Apple submission/approval still require the owner.

## Visual category navigation
The menu now opens with image category windows, using the same category photo priority and fallback atlas as the TAFRIVO website. Opening a window shows only that category. Search matches dish and category names in all three languages. The native UI uses the website’s cream, forest-green and gold palette, a compact hours disclosure and a persistent cart summary.

`npm run preview:build` builds the same React Native screens for the existing `/TAFRIVO/las-vegas-preview/` browser preview. Web-only dependencies are development dependencies. Secure device storage remains a native feature. The preview does not replace signed iPhone/TestFlight testing.

## Faster menu loading
Public menu reads start concurrently with a verified restaurant identity. A public-only local snapshot (maximum age one hour) is shown on repeat visits while fresh data loads; refresh never replaces a visible menu with a full-screen spinner. Checkout still calls the live API and reconciles prices, availability and hours. Category fallbacks render only when needed; photo components are memoized; meal lists load 12 cards at a time via Show more. No customer order or tracking data is stored in the menu cache.
