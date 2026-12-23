# LAS VEGAS — مسار النشر على Apple من A إلى Z
**نسخة 1.0.0 · 23 ديسمبر 2026**

هذا الملف هو دليل التسليم لمشروع LAS VEGAS الأصلي (ليس صفحة معاينة الويب). جميع بيانات المتجر قابلة للتعديل في `store.config.json`، وأيقونة التطبيق موجودة في `assets/icon.png`. لا تُرسل أسرار أو مفاتيح Apple/Expo إلى المستودع العام أو المحادثة.

## 1. الحساب والملكية — يجب أن يكمله المالك
- عضوية Apple Developer Program مفعّلة: https://developer.apple.com/programs/enroll/
- الحساب باسم صاحب LAS VEGAS أو الكيان القانوني الذي يملك محتوى المطعم، ويمنح المطوّر صلاحية مناسبة. أهمّية ذلك أن قاعدة Apple 4.2.6 تخص تطبيقات القوالب التجارية؛ لا نضمن الموافقة النهائية.
- مراجعة ملكية الاسم، الشعار، الصور والمحتوى والحصول على موافقة المطعم على الإصدار. أيقونة 1024×1024 السوداء والذهبية جاهزة تقنيًا، لكنها تصميم مقترح يحتاج الاعتماد.
- قبول الاتفاقيات اللازمة في Apple Developer / App Store Connect: https://appstoreconnect.apple.com/
- إنشاء/تأكيد حساب Expo/EAS مع صلاحية العمل على المشروع: https://expo.dev/. يحتفظ المالك بكلمة السر والرموز؛ لا تضعها في GitHub أو المحادثة.
- لا نملك بعد Apple Team ID أو Apple App ID أو Expo Project ID؛ لا ينبغي توليد قيم وهمية أو تسجيل معرف باسم جهة غير معتمدة.

## 2. معلومات App Store Connect جاهزة للاستخدام
| الحقل | القيمة المقترحة |
|---|---|
| Platform | iOS |
| Bundle ID | com.ozaapex.lasvegas |
| SKU | LASVEGAS-IOS-100 |
| Version | 1.0.0 |
| Primary locale | Arabic (ar-SA); confirm when creating the app |
| Suggested name | LAS VEGAS Menu; الاسم النهائي يتوقف على التوفر وموافقة المطعم |
| Category | Food & Drink |
| Price | Free download; لا يوجد اشتراك أو دفع داخل التطبيق |
| Initial availability | Israel (القرار المقترح، يعتمد قبل النشر) |
| Release timing | Manual release after approval — لا نشر تلقائي |
| Device | iPhone (لا إصدار iPad مستقل) |
| Marketing / Support | https://ozaapex.github.io/TAFRIVO/las-vegas-app-store/ |
| Privacy policy | https://ozaapex.github.io/TAFRIVO/las-vegas-app-store/privacy.html |
| Privacy choices | نفس صفحة الخصوصية؛ رابط نموذج طلب بيانات وخيار حذف البيانات المحلية داخل التطبيق |
| Sign-in required | No |
| App purchases / IAP | No; food orders are prepared for the restaurant via WhatsApp |
| Copyright | **تعبئة اسم صاحب الحقوق القانوني بعد التأكد من الجهة المالكة** |

وصف وعنوان فرعي وكلمات بحث ومعلومات الدعم والخصوصية بثلاث لغات موجودة في `store.config.json`. اختر الاسم النهائي حسب المتاح. لا نضع اسمًا تجاريًا غير مؤكد أو بيانات التواصل الخاصة بالمراجعة في هذا المستودع العام.

## 3. البناء والتوقيع
من داخل مجلد `las-vegas-app` على جهاز صاحب الحساب أو بيئة مخوّلة:
```sh
npm ci
npm test
node release/validate-release.mjs
npx expo-doctor
npx expo install --check
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest build:configure --platform ios
npx eas-cli@latest build --platform ios --profile production
```
- وافق على ربط المشروع بحساب Expo الصحيح. احفظ `extra.eas.projectId` ومالك المشروع **فقط بعد** إنشاء المشروع الحقيقي. لا تضف بيانات اعتماد سرية إلى GitHub.
- أنشئ/سجّل معرف التطبيق لدى Apple ضمن الفريق المصرّح له. يمكن لـ EAS مساعدة المالك في إعداد شهادات التوزيع وملف التوقيع. لا نملكها قبل تفعيل الحساب.
- استخدم إصدار التوزيع الرسمي (store)، لا Simulator أو Android APK. ملف المحاكي غير قابل للتثبيت على الآيفون الحقيقي.
- راجع أي إعدادات/رسوم مزود البناء قبل بدء بناء مدفوع.

## 4. سجل App Store Connect وTestFlight
1. سجّل تطبيق iOS جديدًا تحت الفريق الصحيح واختر Bundle ID أعلاه. إن ظهر اسم غير متاح، اعتمد الاسم البديل قبل المتابعة.
2. بعد إنشاء IPA موقّع، ارفع البناء إلى App Store Connect:
```sh
npx eas-cli@latest submit --platform ios --profile production --latest
```
3. بعد معالجة البناء، اختره في TestFlight. أضف صاحب المطعم كمختبر داخلي مخوّل أو استخدم اختبارًا خارجيًا حسب متطلبات Apple (قد يلزم Beta App Review). لا تعلن عن رابط قبل اكتمال الإعداد.
4. جرّب الآيفون الحقيقي باستخدام القائمة المباشرة: التنقل، اختيار اللغة، المفضلة، الخبز والإضافات، تعديل السلة، نوع الطلب، ساعات العمل، عدم الاتصال، الخصوصية وحذف البيانات المحلية. اطلب موافقة صاحب المطعم قبل إرسال طلب اختبار حقيقي.
5. Smart Pager ونادي الزبائن معطلان حاليًا من إعدادات المطعم; لا تفعل أي منهما دون موافقة. لا تعد بإشعارات تلقائية أو دفع إلكتروني.
6. بعد رفع البناء ومعالجته، يمكن رفع معلومات المتجر عبر:
```sh
npx eas-cli@latest metadata:lint
npx eas-cli@latest metadata:push
```
Expo Metadata خدمة beta؛ إذا تطلبت حقولًا إضافية، أكملها يدويًا في App Store Connect.

## 5. الصور
في GitHub Actions يتم إنشاء بناء محاكي غير موقّع ثم مسار Maestro لالتقاط خمس صور فعلية لكل لغة من التطبيق نفسه: الأقسام، المنيو، المفضلة، تعديل الوجبة، السلة.
- اجمع artifact: `LAS-VEGAS-AppStore-screenshots-review`.
- افحص الصور بصريًا واحدة واحدة؛ لا ترفع لقطة تحميل/خطأ أو بيانات حساسة. لا تُرسل طلبًا من المسار الآلي.
- iPhone مع Dynamic Island، مقاسات iPhone المقبولة مثل 1206×2622 أو 1179×2556. الصورة لا تحتوي Alpha. راجع متطلبات Apple وقت الرفع.
- لا تستعمل معاينة الويب أو تصميمًا وهميًا باعتباره لقطة تطبيق أصلية.
- بعض أسماء الوجبات غير مترجمة للإنجليزية في قاعدة بيانات المطعم، فتظهر باللغة المتوفرة. هذا ليس تعريب كامل للمحتوى. واجهة التطبيق نفسها مترجمة.

## 6. App Privacy ومراجعة Apple
راجع `PRIVACY-DISCLOSURE.md` و`REVIEW-NOTES.txt`. ملف الخصوصية داخل التطبيق مُعدّ. أجب عن استبيان العمر بناءً على المحتوى الفعلي، وأكد إفصاح التشفير وفق المكتبات المستخدمة وأجوبة Apple. هذا التطبيق ليس لعبة قمار؛ LAS VEGAS هو اسم المطعم. لا تعلن عن Tracking إعلاني أو تجميع غير موجود؛ لكن لا تختَر "No data collected" لمجرد عدم وجود تسجيل دخول، لأن Smart Pager الاختياري يتضمن بيانات طلبات ورقم هاتف.
- حقول جهة اتصال المراجعة (الاسم الكامل، الهاتف والبريد) يملؤها المالك داخل App Store Connect ببيانات صحيحة؛ لم نضع معلومات شخصية وهمية.
- راجع بيانات حقوق المحتوى واسم المطور، وسياسة التصدير، والإفصاح عن الخصوصية والتصنيف العمري قبل التقديم.
- أرسل للمراجعة بعد موافقة صاحب المطعم وفحص الآيفون. عند الموافقة، النشر يدوي.
- لا ضمان للموافقة؛ Apple قد ترفض تطبيق مطعم منفرد بسبب 4.2 أو 4.2.6، وفي هذه الحالة يكون خيار تطبيق TAFRIVO جامعًا للمطاعم بديلًا ممكنًا.

## مصادر رسمية
- Apple Review Guidelines: https://developer.apple.com/app-store/review/guidelines/
- App Privacy: https://developer.apple.com/app-store/app-privacy-details/
- Screenshots: https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/
- Expo Submit: https://docs.expo.dev/submit/ios/
- Expo Metadata: https://docs.expo.dev/eas/metadata/getting-started/
- Privacy manifests: https://docs.expo.dev/guides/apple-privacy/
