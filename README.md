# Shiftak Pro — Deliver Hero Driver

تطبيق سائقين (PWA + Android عبر Capacitor) مبني على React 18 + TypeScript + Vite، مع Supabase كـ Backend (Auth + DB + RLS) وواجهة عربية RTL.

## المتطلبات
- Node.js 20+
- npm
- (اختياري) Android Studio + JDK 17 لبناء APK

## التشغيل المحلي
```bash
npm install
cp .env.example .env      # ثم املأ بيانات Supabase
npm run dev
```

## الأوامر
```bash
npm run dev        # تشغيل التطوير
npm run build      # بناء الإنتاج
npm run preview    # معاينة البناء
npm run test       # اختبارات Vitest
npm run typecheck  # فحص TypeScript
```

## بناء Android
```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
```

## قاعدة البيانات (Supabase)
- `supabase/migrations/001_enable_rls.sql` — تفعيل RLS والسياسات.
- `sql/rebuild-v2.sql` — سكربت إعادة بناء الجداول + Trigger إنشاء الملف الشخصي + الاشتراك التجريبي.
- شغّل السكربتات من SQL Editor أو `supabase db push`.

## المتغيرات
| المتغير | إلزامي | الوصف |
|---|---|---|
| `VITE_SUPABASE_URL` | نعم | رابط مشروع Supabase |
| `VITE_SUPABASE_ANON_KEY` | نعم | المفتاح العام (publishable) |
| `VITE_SUPER_ADMIN_EMAIL` | لا | بريد الأدمن الأعلى (fallback واجهة فقط) |
| `VITE_ADMIN_VODAFONE_CASH` / `VITE_ADMIN_INSTAPAY` | لا | بيانات استلام الدفع |
| `VITE_SENTRY_DSN` | لا | مراقبة الأخطاء |

> مفتاح `anon` عام بطبيعته، لكن **لا تضع أبدًا** `service_role` أو كلمة مرور قاعدة البيانات في متغيرات `VITE_*` أو داخل الكود.

## ملاحظات أمنية (قبل النشر)
1. **Trigger `handle_new_user`** يقرأ `raw_user_meta_data->>'role'` أثناء إنشاء الحساب — أي مستخدم يستطيع إرسال `role: admin` عند التسجيل. احذف هذا السطر واجعل الدور دائمًا `driver` ما لم يُحدَّد من خادم موثوق.
2. سياسات RLS التي تعتمد على `auth.jwt() ->> 'role'` لمطابقة `admin/super-admin` **لا تعمل** لأن `role` في JWT هو دور Postgres (`authenticated`)، وليس دور التطبيق. استخدم `EXISTS (SELECT 1 FROM profiles ...)`.
3. `checkCloudSubscription` ترجع `authenticated` عند أي خطأ شبكة (fail-open) — يجب أن تكون fail-closed.
4. `android.webContentsDebuggingEnabled: true` — اجعلها `false` في الإنتاج.
5. `xlsx@0.18.5` عليه ثغرات معروفة (prototype pollution/ReDoS) — راجع الإصدار أو استبدله.
6. لا ترفع `fix-auth.bat` أو `.env` أو `supabase/.temp/` (مستثناة في `.gitignore`).
7. غيّر كلمة مرور قاعدة البيانات إذا كانت قد ظهرت في أي ملف/سجل سابق.

## هيكل سريع
- `src/routes/` الصفحات (Login, Home, ShiftReport, VehicleHealth, AdminPanel, SuperAdmin...)
- `src/context/AuthContext.tsx` إدارة الجلسة والدور والاشتراك
- `src/api/queries/` استعلامات TanStack Query
- `src/lib/` Supabase client، تشفير محلي، تحقق، Rate limit
- `supabase/migrations/` سياسات RLS
