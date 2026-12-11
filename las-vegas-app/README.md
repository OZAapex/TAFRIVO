# LAS VEGAS — Native app prototype
A separate Expo React Native client for the published LAS VEGAS restaurant in TAFRIVO. No changes to the existing site or database. Native menu, live prices, search, saved favorites, bread choice, cart, WhatsApp checkout, and optional Smart Pager tracking. Loyalty opens the existing TAFRIVO club page. No online payments or background push.
## Run on your computer
Use Node 20.19+ (or the SDK-supported newer version). From this directory:
```sh
npm install
npx expo install --fix
npx expo-doctor
npx expo start
```
Scan with a compatible Expo Go build or use a development build. Commit the generated lockfile after dependency verification.
## Release
The proposed bundle/package ID is com.ozaapex.lasvegas; confirm with the owner before first submission. Obtain final owner-approved app icon, splash, screenshots, support/privacy URL and store data disclosures. Set up EAS under the restaurant's account, run real-device tests on iOS and Android, then configure signing and store accounts. For Android internal testing: eas build --platform android --profile preview. For store builds: eas build --platform all --profile production. The app currently uses the existing public Supabase publishable key; never add any service-role key. Store submission is not completed.
## Acceptance checks
Load all published categories/items; switch language; verify favorite persistence; compare prices and sold-out items to the website; test wrap/baguette and cart quantities; confirm dine-in requires a table; test pickup with a consenting restaurant owner; ensure WhatsApp message is not treated as sent until user sends it; confirm no Smart Pager creation while disabled; when enabled, verify staff confirmation and native polling; check accessibility and network failure. Do not send a live order without the owner's consent.
