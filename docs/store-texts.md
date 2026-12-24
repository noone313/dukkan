# نصوص المتجر (Store Texts) — التوثيق

## الغرض
تمكين التاجر من تعديل نصوص واجهة المتجر (الواجهة الأمامية/storefront) باللغتين العربية والإنجليزية دون تعديل الكود، لكل ثيم على حدة، مع تطبيق فوري عند الحفظ.

## الكتالوج (`packages/shared/src/storefront-texts.ts`)
- مفاتيح منظمة ضمن مجموعات (header, footer, hero, home, product, cart, checkout, tracking, messages, search, filters, nav, info, general).
- كل مفتاح يحمل: القيمة الافتراضية بالعربية (`defaultAr`)، والقيمة الافتراضية بالإنجليزية (`defaultEn`)، الوصف (`descriptionAr`/`descriptionEn`)، الحد الأقصى للطول (`maxLength`)، المتغيرات المسموحة (`placeholders` مثل `{count}`/`{pct}`)، وهل يدعم عدة أسطر (`multiline`).
- `STOREFRONT_TEXT_GROUPS`: قائمة المجموعات المتاحة للتصفية في صفحة اللوحة.
- zod schema (`storefrontTextKeySchema`) لتأكيد المفتاح موجود في الكتالوج.

## قاعدة البيانات (`migrations/0011_store_text_overrides.sql`)
جدول `store_text_overrides`:
- `id` (uuid, PK)
- `store_id` (FK → stores، cascade، فهارس عادية)
- `locale` (ar/en)
- `key` (نص، المفتاح من الكتالوج)
- `value` (نص، القيمة المنقحة)
- `updated_by` (FK → users، من قام بالتعديل)
- `updated_at` (timestamp)
- فهرس فريد `(store_id, locale, key)` يُنشأ مباشرة في SQL المigration لضمان unicidade لكل متجر ولغة ومفتاح.

## API للتاجر (`apps/api/src/modules/merchant/misc/store-texts.controller.ts`)
جميع endpoints مقيّدة بـ `storeId` من الجلسة + `StoreAccessGuard` (عضو المتجر)، والكتابة للمالك فقط (`merchant_owner`):

- `GET /api/merchant/store-texts?locale=ar&store=<slug>` — يعرض الكتالوج مع القيم الحالية (تجاوز/افتراضي) للغة المحددة، مقيدة بالمتجر.
- `PUT /api/merchant/store-texts` —body: `[{key, value, locale}]`؛ التحقق: المفتاح موجود في الكتالوج، القيمة نص عادي بدون HTML، المتغيرات مسموحة فقط، الطول ضمن الحد؛ كتابة للمالك فقط؛ سجل تدقيق (audit log)؛ إبطال كاش المتجر بالتعديل.
- `DELETE /api/merchant/store-texts?key=<...>&locale=<...>` — إعادة تعيين مفتاح واحد للقيمة الافتراضية (المالك فقط).
- `POST /api/merchant/store-texts/reset` — body `{confirm: true}`؛ إعادة تعيين جميع النصوص للمتجر (المالك فقط).

## تطبيق النصوص بالمتجر
`apps/api/src/modules/storefront/storefront.service.ts` (`getStoreConfig`) يقرأ `storeTextOverrides` لكل طلب عبر `cache.wrap` بمفتاح المتجر، ويُدمج overrides فوق القيم الافتراضية من الكتالوج. عند التعديل يُبطل كاش المتجر (`cache.del` / `router.refresh` في الواجهة) بحيث ينعكس التغيير فوراً.

## واجهة التاجر (`apps/web/src/app/[locale]/dashboard/store-texts/`)
- الصفحة الخادم (`page.tsx`): تجلب البيانات الأولية وتمرّرها للعميل.
- المكون العميل (`store-texts-client.tsx`):
  - تبويبات العربية/الإنجليزية.
  - بحث بالنص (المفتاح، الوصف، القيمتان الافتراضيتان).
  - فلتر حسب المجموعة (الكل / مجموعة محددة).
  - جدول: المفتاح، الوصف، الافتراضي (عربي/إنجليزي)، القيمة الحالية (حقل تعديل)، شارة "معدَّل/غير معدل"، زر حفظ للسطر، زر إعادة تعيين للسطر.
  - حفظ مجمّع لجميع التعديلات المعلّقة.
  - إعادة تعيين الكل مع تأكيد.
  - تصدير JSON واستيراد JSON (مع التحقق من الصيغة).
  - زر "المالك فقط" يظهر للموظفين (الكتابة محمية بـ 403 من الـ API).

## حارس النصوص الصلبة (`packages/ui/src/themes/audit.test.ts`)
اختباران:
1. لا توجد نصوص صلبة (hardcoded strings) في مجلدات كل `THEME_IDS` تلقائياً (يتأكد أن لكل ثيم مجلداً مفحوصاً غير فارغ) ولا في `packages/ui/src/themes/*.tsx` ولا في مكوّنات المتجر المشتركة `apps/web/src/components/store`.
2. لا يبقى أي استدعاء بالنمط القديم `t(locale, 'ar', 'en')` في أي ملف.
`EXCEPTION_DIRS` فارغة: كل الثيمات محوّلة، وأي ثيم جديد بلا مفاتيح كتالوج يفشل الاختبار. يُستثنى فقط `meta.ts` (وصف الثيم في لوحة التاجر، ليس نص واجهة المتجر).

## المكوّنات المشتركة
سلة التسوق (الصفحات والدرج)، الدفع، صفحة الطلب والتتبع، استعادة السلة، البحث عن الطلب، القائمة والفلاتر، حساب العميل، 404: كل نصوصها من كتالوج `storefront.*` وتتأثر بتعديلات التاجر عبر `useTheme().t` (أو `createStorefrontTranslator` في المكوّنات الخادمية).

## السير API للمتجر العام
`apps/web/src/lib/i18n.ts` (`createStorefrontTranslator`): سلسلة الأولوية override → الكتالوج → i18n → المفتاح نفسه، بحيث يعرض المتجر القيمة المنقحة إذا وُجدت، وإلا القيمة الافتراضية من الكتالوج بلغة الزائر.
