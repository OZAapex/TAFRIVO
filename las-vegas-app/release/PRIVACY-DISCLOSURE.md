# Draft App Store privacy responses — LAS VEGAS 1.0.0
Owner must validate actual retention, provider logs, restaurant processes, content, and SDK privacy report before saving answers. Do not use this as an automatic legal attestation.

| Data | Collects? | Linked to identity? | Tracking? | Purpose |
|---|---|---|---|---|
| Phone number | Yes, when optional Smart Pager ready message is selected | Yes, number linked to the order | No | App functionality |
| Purchase/order history | Yes, when Smart Pager is enabled; accepted order items, amounts, status | Yes conservatively because optional phone can accompany the order | No | App functionality |
| Other user content | Yes, optional order notes | Yes conservatively | No | App functionality |
| Other data types | Yes, order type, table number, random order reference and request time/security data | Yes conservatively | No | App functionality |
| Name/email/support content | Not requested in native menu; external TAFRIVO support form permits voluntary submission | Verify whether Apple considers the linked external support form in scope; disclose if required | No | App functionality (support) |
| Technical data/IP/request logs | Infrastructure providers may log technical requests | Owner must confirm actual logs, access and retention; disclose applicable category if collected beyond servicing the request | No advertising tracking | App functionality/security |
| Contacts, precise/coarse location | No native collection | — | No | — |
| Payment-card or financial data | No payment is processed in the native app | — | No | — |
| Advertising identifier, cross-app tracking | No advertising SDK in this app; no advertising tracking configured | — | No | — |
| Favorites and saved language | Stored on the device; current language is included with a Smart Pager request | See other order data | No | App functionality |

The application can run without account creation. The latest order's tracking token, language and favorites are stored in device secure storage; users can clear those locally. The app does not delete accepted restaurant records automatically. Data access/correction/deletion requests go through the linked privacy/support page. A request expires after ten minutes for confirmation; this is not a promise that its stored record is deleted immediately.

The app's native privacy manifest declares the four conservative core categories above with app functionality purpose and no advertising tracking. No SDK access purpose codes are invented; review generated iOS SDK manifests and Xcode Privacy Report to confirm actual required-reason API declarations before App Review.

**Age rating:** food menu, no gambling, no user public chat, no public user-generated content, no ads. Verify actual drink/food content, external links and age-rating questions as presented by Apple; do not submit an outdated questionnaire or promise an age rating. The currently published drinks were checked: no alcoholic drinks listed, but restaurant content can change. 
**Encryption:** HTTPS and OS secure storage plus random order token generation; no custom encryption implementation. The Account Holder must verify the applicable Apple export-compliance answers before upload; do not assert exemption without review.
**Privacy:** https://ozaapex.github.io/TAFRIVO/las-vegas-app-store/privacy.html
**Support:** https://ozaapex.github.io/TAFRIVO/las-vegas-app-store/
