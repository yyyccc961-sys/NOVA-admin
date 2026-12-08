# NOVA PRIME Admin

لوحة إدارة عربية RTL مستقلة لمشروع NOVA PRIME، مبنية بـ HTML/CSS/JavaScript وSupabase.

## الملفات
- `index.html`: واجهة لوحة الإدارة وتسجيل الدخول.
- `assets/config.js`: رابط Supabase والمفتاح العام.
- `assets/admin.js`: المصادقة وعمليات القراءة والإضافة والتعديل والحذف.
- `assets/style.css`: التصميم المتجاوب.

## الإعداد
1. افتح `assets/config.js`.
2. استبدل `PASTE_YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY_HERE` بمفتاح anon / publishable العام لمشروعك.
3. لا تضع `service_role` أو `secret key` في ملفات المتصفح.
4. تأكد أن Anonymous Sign-ins مفعّل في Supabase Authentication.
5. تأكد من نشر Edge Function باسم `nova-admin-login` وإضافة Secret باسم `NOVA_ADMIN_PIN`.
6. تأكد أن جداول `services`, `projects`, `testimonials`, `team_members`, `statistics`, `contact_messages`, `site_settings` موجودة، وأن سياسات RLS تسمح للمدير الموثق عبر `is_admin()` بالعمليات اللازمة.
7. ارفع محتويات المجلد إلى جذر مستودع NOVA-admin.

## ملاحظات أمنية مهمة
- الواجهة لا تحتوي على Service Role Key.
- يجب إضافة rate limiting لمحاولات رمز الدخول قبل الاستخدام الفعلي.
- لا تجعل سياسات الجداول تسمح بالكتابة العامة. اجعل الكتابة للمدير فقط.
- مستودع GitHub الخاص لا يجعل موقع الإدارة آمناً بحد ذاته؛ الحماية الفعلية من Supabase Auth وRLS.
- محرر JSON عام لأن أسماء الأعمدة الدقيقة يجب أن تطابق مخطط قاعدة البيانات لديك.
